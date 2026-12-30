package com.teos.browser

import android.app.Activity
import android.app.ActivityManager
import android.app.AlertDialog
import android.app.DownloadManager
import android.app.PictureInPictureParams
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Debug
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.UUID

/**
 * Full Android port of TeOS Browser 1.0 X Remake.
 *
 * Mirrors the desktop Electron architecture:
 * - uiWebView renders the exact desktop HTML/CSS/JS shell (all 14 themes, MD3 Expressive,
 *   iOS 26 Liquid Glass, TeOS Legacy / linOS 1.0, 5 languages, media player, admin panel)
 *   served from https://teos-ui.local/ with mobile responsive adaptations.
 * - contentHost stacks native Chromium WebView tabs directly below #chrome.
 * - AndroidLin @JavascriptInterface implements the window.lin IPC contract.
 */
class MainActivity : Activity() {

    private data class BrowserTab(
        val id: String,
        val web: WebView,
        var title: String = "Новая вкладка",
        var url: String = "",
        var favicon: String = "",
        var pinned: Boolean = false,
        var group: String = "",
        val isPrivate: Boolean = false,
        var loading: Boolean = false,
        var muted: Boolean = false,
        var zoom: Int = 100
    )

    companion object {
        private const val UI_ORIGIN = "https://teos-ui.local"
        private const val UI_HOST = "teos-ui.local"
        private const val APP_VERSION = "1.0.1"
        private const val DISPLAY_VERSION = "1.0 X Remake"
        private const val PRODUCT_NAME = "TeOS Browser"
        private const val BUILD_CODENAME = "TeOS_X_1.0"
        private const val REQ_FILE_CHOOSER = 1001
        private const val ADMIN_PASSWORD = "TeOSBrowserPreview"
        private const val STATE_FILE = "teos-browser-v1.json"

        private val AD_HOSTS = listOf(
            "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com",
            "adnxs.com", "adsrvr.org", "criteo.com", "taboola.com", "outbrain.com",
            "scorecardresearch.com", "amazon-adsystem.com", "rubiconproject.com", "pubmatic.com",
            "openx.net", "casalemedia.com", "quantserve.com", "hotjar.com", "segment.io",
            "mixpanel.com", "analytics.tiktok.com"
        )

        private val EASTER_EGG_URLS = setOf(
            "teos://credits", "teos://about", "teos://admin", "teos://legacy", "lin://legacy",
            "teos://whats-new", "teos://party", "teos://barrel", "teos://matrix", "teos://crt",
            "teos://gravity", "teos://hack", "teos://panic", "teos://bsod", "teos://linux-panic",
            "teos://delete-system", "teos://todo", "teos://time", "teos://sheet", "teos://login",
            "teos://modal", "teos://loader", "teos://say-yes"
        )

        private val MEDIA_PROBE_SCRIPT = """
            (() => {
              try {
                const pool = window.__teosMediaPool ? [...window.__teosMediaPool] : [];
                const dom = [...document.querySelectorAll('video, audio')];
                const els = [...new Set([...pool, ...dom])];
                const playingEl = els.find(el => el && !el.paused && !el.ended && (el.readyState > 0 || el.currentTime > 0));
                const readyEl = playingEl || els.find(el => el && ((Number.isFinite(el.duration) && el.duration > 0) || el.readyState >= 2 || el.currentTime > 0));
                const ms = navigator.mediaSession && navigator.mediaSession.metadata;
                if (!readyEl && !(ms && ms.title)) return null;
                let cover = '';
                if (ms && Array.isArray(ms.artwork) && ms.artwork.length) {
                  cover = ms.artwork[ms.artwork.length - 1].src || ms.artwork[0].src || '';
                }
                if (!cover && /youtube\.com$/i.test(location.hostname)) {
                  const v = new URLSearchParams(location.search).get('v');
                  if (v) cover = 'https://i.ytimg.com/vi/' + encodeURIComponent(v) + '/hqdefault.jpg';
                }
                if (!cover) {
                  const og = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
                  if (og && og.content) cover = og.content;
                }
                const rawTitle = (ms && ms.title) || document.title.replace(/\s*[-–|·]\s*(YouTube|Spotify|SoundCloud|VK|Twitch).*$/i, '').trim() || location.hostname;
                const artist = (ms && (ms.artist || ms.album)) || location.hostname.replace(/^www\./, '');
                const duration = readyEl && Number.isFinite(readyEl.duration) && readyEl.duration > 0 ? readyEl.duration : 0;
                const currentTime = readyEl && Number.isFinite(readyEl.currentTime) ? readyEl.currentTime : 0;
                const playing = readyEl ? (!readyEl.paused && !readyEl.ended) : (navigator.mediaSession && navigator.mediaSession.playbackState === 'playing');
                const muted = readyEl ? !!readyEl.muted : false;
                return {
                  active: true,
                  title: rawTitle,
                  artist,
                  cover,
                  playing: !!playing,
                  currentTime,
                  duration,
                  muted,
                  isVideo: !!(readyEl && readyEl.tagName === 'VIDEO')
                };
              } catch (e) { return null; }
            })()
        """.trimIndent()
    }

    private lateinit var rootLayout: FrameLayout
    private lateinit var uiWebView: WebView
    private lateinit var contentHost: FrameLayout
    private lateinit var fullscreenContainer: FrameLayout

    private var customFullscreenView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val tabs = mutableListOf<BrowserTab>()
    private val closedTabs = mutableListOf<JSONObject>()
    private var selectedId: String = ""
    private var historyList = JSONArray()
    private var downloadsList = JSONArray()
    private var prefs = JSONObject()
    private var profilesList = JSONArray()
    private var activeProfileId = "default"
    private var activeProfileName = "Мой профиль"
    private var activeProfileGuest = false
    private var localAccounts = JSONArray()
    private var accountObj = JSONObject().put("authenticated", false).put("local", false)

    private var uiReady = false
    private var chromeHeightDp = 112
    private var topInsetDp = 0
    private var overlayActive = false
    private var isAppFullscreen = false
    private var dynamicBarColor: Int? = null
    private var dynamicBarLightIcons: Boolean? = null
    private var defaultUserAgent = ""
    private var pendingIntentUrl: String? = null
    private var materialUnlockFailures = 0
    private var materialUnlockUntil = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = PRODUCT_NAME
        loadPersistedState()
        defaultUserAgent = try {
            WebSettings.getDefaultUserAgent(this) + " TeOSBrowser/$APP_VERSION"
        } catch (_: Exception) {
            "Mozilla/5.0 (Linux; Android ${Build.VERSION.RELEASE}) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 TeOSBrowser/$APP_VERSION"
        }

        buildViews()
        applySystemBarColors()

        val startUrl = intent?.dataString?.takeIf { it.startsWith("http://") || it.startsWith("https://") } ?: ""
        createTab(startUrl, isPrivate = false, emit = false)
        uiWebView.loadUrl("$UI_ORIGIN/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val url = intent.dataString ?: return
        if (url.startsWith("http://") || url.startsWith("https://")) {
            if (uiReady) {
                createTab(url, isPrivate = false, emit = true)
            } else {
                pendingIntentUrl = url
            }
        }
    }

    private fun buildViews() {
        rootLayout = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#f2f0e9"))
        }

        uiWebView = WebView(this).apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                textZoom = 100
                useWideViewPort = true
                loadWithOverviewMode = true
            }
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            setBackgroundColor(Color.TRANSPARENT)
            addJavascriptInterface(AndroidBridge(), "AndroidLin")
            webViewClient = UiWebViewClient()
            webChromeClient = UiWebChromeClient()
        }

        contentHost = FrameLayout(this).apply {
            setBackgroundColor(Color.WHITE)
            visibility = View.GONE
        }

        fullscreenContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            visibility = View.GONE
        }

        rootLayout.addView(
            uiWebView,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        rootLayout.addView(
            contentHost,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            ).apply {
                topMargin = dp(chromeHeightDp + topInsetDp)
            }
        )
        rootLayout.addView(
            fullscreenContainer,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )

        rootLayout.setOnApplyWindowInsetsListener { view, insets ->
            if (isAppFullscreen || customFullscreenView != null) {
                view.setPadding(0, 0, 0, 0)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val sys = insets.getInsets(
                    WindowInsets.Type.systemBars() or
                        WindowInsets.Type.displayCutout() or
                        WindowInsets.Type.ime()
                )
                view.setPadding(sys.left, sys.top, sys.right, sys.bottom)
            } else {
                @Suppress("DEPRECATION")
                view.setPadding(
                    insets.systemWindowInsetLeft,
                    insets.systemWindowInsetTop,
                    insets.systemWindowInsetRight,
                    insets.systemWindowInsetBottom
                )
            }
            insets
        }

        setContentView(rootLayout)
        rootLayout.requestApplyInsets()
    }

    private fun defaultPrefs(): JSONObject = JSONObject()
        .put("lang", "ru")
        .put("engine", "DuckDuckGo")
        .put("theme", "blend")
        .put("dark", false)
        .put("legacyMode", false)
        .put("seenWhatsNewX", false)
        .put("classicBanner", "Windows 2000 Pro")
        .put("md3Palette", "violet")
        .put("ios26IconMode", "default")
        .put("ios26IconTint", "#38bdf8")
        .put("home", "teos://home")
        .put("restore", true)
        .put("accountServer", "")
        .put("spoofPlatform", "")
        .put("spoofVersion", "")
        .put("tileTargets", JSONObject())
        .put("tileAppearance", JSONObject())
        .put("themeBackgrounds", JSONObject())
        .put("tileOrder", JSONObject())
        .put("tileSizes", JSONObject())
        .put("folders", JSONObject())
        .put("hiddenTiles", JSONObject())
        .put("customTiles", JSONArray())
        .put("blockAds", true)

    private fun loadPersistedState() {
        prefs = defaultPrefs()
        profilesList = JSONArray().put(JSONObject().put("id", "default").put("name", "Мой профиль"))
        try {
            val file = File(filesDir, STATE_FILE)
            if (!file.exists()) return
            val root = JSONObject(file.readText(Charsets.UTF_8))
            val savedPrefs = root.optJSONObject("prefs")
            if (savedPrefs != null) {
                val keys = savedPrefs.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    prefs.put(k, savedPrefs.get(k))
                }
            }
            root.optJSONArray("history")?.let { historyList = it }
            root.optJSONArray("downloads")?.let { downloadsList = it }
            root.optJSONArray("profiles")?.takeIf { it.length() > 0 }?.let { profilesList = it }
            root.optJSONArray("localAccounts")?.let { localAccounts = it }
            activeProfileId = root.optString("activeProfileId", "default")
            activeProfileName = root.optString("activeProfileName", "Мой профиль")
            root.optJSONObject("account")?.let { accountObj = it }
        } catch (_: Exception) {}
    }

    private fun savePersistedState() {
        if (activeProfileGuest) return
        try {
            val root = JSONObject()
                .put("prefs", prefs)
                .put("history", trimJsonArray(historyList, 60))
                .put("downloads", trimJsonArray(downloadsList, 30))
                .put("profiles", profilesList)
                .put("localAccounts", localAccounts)
                .put("activeProfileId", activeProfileId)
                .put("activeProfileName", activeProfileName)
                .put("account", accountObj)
            val tmp = File(filesDir, "$STATE_FILE.tmp")
            tmp.writeText(root.toString(), Charsets.UTF_8)
            tmp.renameTo(File(filesDir, STATE_FILE))
        } catch (_: Exception) {}
    }

    private fun trimJsonArray(arr: JSONArray, max: Int): JSONArray {
        val out = JSONArray()
        val limit = minOf(arr.length(), max)
        for (i in 0 until limit) out.put(arr.get(i))
        return out
    }

    private fun effectiveVersionInfo(): Triple<String, String, String> {
        return when (val spoof = prefs.optString("spoofVersion", "")) {
            "0.9" -> Triple("0.9.0", "0.9 Release", spoof)
            "1.0(X)" -> Triple("1.0.0", "1.0 (X)", spoof)
            "X SP1" -> Triple("1.1.0", "X SP1", spoof)
            else -> Triple(APP_VERSION, DISPLAY_VERSION, "")
        }
    }

    private fun buildStateJson(): JSONObject {
        val current = selectedTab()
        val (semver, display, spoofedVer) = effectiveVersionInfo()
        val tabsArr = JSONArray()
        for (t in tabs) {
            tabsArr.put(
                JSONObject()
                    .put("id", t.id)
                    .put("title", t.title)
                    .put("url", t.url)
                    .put("favicon", t.favicon)
                    .put("pinned", t.pinned)
                    .put("group", t.group)
                    .put("isPrivate", t.isPrivate)
                    .put("loading", t.loading)
                    .put("muted", t.muted)
            )
        }
        val spoofPlat = prefs.optString("spoofPlatform", "")
        return JSONObject()
            .put("productName", PRODUCT_NAME)
            .put("version", display)
            .put("semver", semver)
            .put("spoofVersion", spoofedVer)
            .put("releaseLabel", "$PRODUCT_NAME $display")
            .put("buildCodename", BUILD_CODENAME)
            .put("platform", if (spoofPlat.isNotEmpty()) spoofPlat else "android")
            .put("realPlatform", "android")
            .put("spoofPlatform", spoofPlat)
            .put("tabs", tabsArr)
            .put("selectedId", selectedId)
            .put("address", current?.url ?: "")
            .put("canGoBack", current?.let { it.web.canGoBack() || it.url.isNotEmpty() } ?: false)
            .put("canGoForward", current?.web?.canGoForward() ?: false)
            .put("canReopen", closedTabs.isNotEmpty())
            .put("zoom", current?.zoom ?: 100)
            .put("title", current?.title ?: "")
            .put("history", trimJsonArray(historyList, 40))
            .put("downloads", trimJsonArray(downloadsList, 25))
            .put("prefs", prefs)
            .put("account", accountObj)
            .put(
                "profile",
                JSONObject()
                    .put("id", activeProfileId)
                    .put("name", activeProfileName)
                    .put("guest", activeProfileGuest)
            )
            .put("profiles", profilesList)
    }

    private fun sendEvent(channel: String, payload: Any?) {
        val json = when (payload) {
            null -> "null"
            is JSONObject, is JSONArray -> payload.toString()
            is Boolean, is Number -> payload.toString()
            else -> JSONObject.quote(payload.toString())
        }
        val script = "window.__teosReceiveEvent && window.__teosReceiveEvent(${JSONObject.quote(channel)}, ${JSONObject.quote(json)});"
        runOnUiThread {
            if (::uiWebView.isInitialized) {
                uiWebView.evaluateJavascript(script, null)
            }
        }
    }

    private fun resolveInvoke(reqId: String, payload: Any?) {
        val json = when (payload) {
            null -> "null"
            is JSONObject, is JSONArray -> payload.toString()
            is Boolean, is Number -> payload.toString()
            else -> JSONObject.quote(payload.toString())
        }
        val script = "window.__teosResolveInvoke && window.__teosResolveInvoke(${JSONObject.quote(reqId)}, ${JSONObject.quote(json)});"
        runOnUiThread {
            if (::uiWebView.isInitialized) {
                uiWebView.evaluateJavascript(script, null)
            }
        }
    }

    private fun sendState() {
        applySystemBarColors()
        if (uiReady) {
            sendEvent("browser:state", buildStateJson())
        }
    }

    private fun updateContentBounds() {
        runOnUiThread {
            val current = selectedTab()
            val showPage = !overlayActive && current != null && current.url.isNotEmpty() && current.url != "about:blank"
            val lp = contentHost.layoutParams as FrameLayout.LayoutParams
            val targetTop = if (customFullscreenView != null || isAppFullscreen) 0 else dp(chromeHeightDp + topInsetDp)
            if (lp.topMargin != targetTop) {
                lp.topMargin = targetTop
                contentHost.layoutParams = lp
            }
            contentHost.visibility = if (showPage && customFullscreenView == null && !isAppFullscreen) View.VISIBLE else View.GONE
            for (t in tabs) {
                t.web.visibility = if (t.id == selectedId && showPage) View.VISIBLE else View.GONE
            }
        }
    }

    private fun applySystemBarColors() {
        runOnUiThread {
            val dark = prefs.optBoolean("dark", false)
            val theme = prefs.optString("theme", "blend")
            val barColor = dynamicBarColor ?: when {
                dark -> Color.parseColor("#18181f")
                theme == "classic" -> Color.parseColor("#c0c0c0")
                theme == "serenity" -> Color.parseColor("#d4d0c8")
                theme == "macos9" -> Color.parseColor("#dcdcdc")
                theme == "material" -> Color.parseColor("#eee8f5")
                theme == "ios7" -> Color.parseColor("#e8f3f5")
                theme == "ios26" -> Color.parseColor("#dbe7f7")
                theme == "aero" -> Color.parseColor("#cfe3f5")
                theme == "windows8" -> Color.parseColor("#0b2447")
                theme == "windows8-reborn" -> Color.parseColor("#e3edf8")
                theme == "fluent" -> Color.parseColor("#eef3fa")
                else -> Color.parseColor("#e9e7df")
            }
            val lightIcons = dynamicBarLightIcons ?: (dark || theme == "windows8")
            window.statusBarColor = barColor
            window.navigationBarColor = barColor
            if (::rootLayout.isInitialized) {
                rootLayout.setBackgroundColor(barColor)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                window.insetsController?.setSystemBarsAppearance(if (lightIcons) 0 else mask, mask)
            } else {
                @Suppress("DEPRECATION")
                var flags = window.decorView.systemUiVisibility
                @Suppress("DEPRECATION")
                flags = if (lightIcons) {
                    flags and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
                } else {
                    flags or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                }
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = flags
            }
        }
    }

    private fun setImmersiveFullscreen(enabled: Boolean) {
        isAppFullscreen = enabled
        runOnUiThread {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val controller = window.insetsController
                if (enabled) {
                    controller?.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                    controller?.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                } else {
                    controller?.show(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                }
            } else {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = if (enabled) {
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                        View.SYSTEM_UI_FLAG_FULLSCREEN or
                        View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                        View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                        View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
                        View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                } else {
                    View.SYSTEM_UI_FLAG_VISIBLE
                }
            }
            if (::rootLayout.isInitialized) rootLayout.requestApplyInsets()
            updateContentBounds()
        }
    }

    private fun targetUserAgent(): String {
        val chromeVer = try {
            WebView.getCurrentWebViewPackage()?.versionName ?: "130.0.0.0"
        } catch (_: Exception) {
            "130.0.0.0"
        }
        return when (prefs.optString("spoofPlatform", "")) {
            "darwin" -> "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$chromeVer Safari/537.36 TeOSBrowser/$APP_VERSION"
            "win32" -> "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$chromeVer Safari/537.36 TeOSBrowser/$APP_VERSION"
            "linux" -> "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$chromeVer Safari/537.36 TeOSBrowser/$APP_VERSION"
            else -> defaultUserAgent
        }
    }

    private fun createTabWebView(tabId: String, isPrivate: Boolean): WebView {
        val wv = WebView(this)
        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = !isPrivate
            databaseEnabled = !isPrivate
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            userAgentString = targetUserAgent()
            if (isPrivate) {
                cacheMode = WebSettings.LOAD_NO_CACHE
            }
        }
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(wv, !isPrivate)

        wv.setFindListener { activeMatchOrdinal, numberOfMatches, _ ->
            sendEvent(
                "browser:find-result",
                JSONObject()
                    .put("activeMatchOrdinal", if (numberOfMatches > 0) activeMatchOrdinal + 1 else 0)
                    .put("matches", numberOfMatches)
            )
        }

        wv.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            try {
                val filename = URLUtil.guessFileName(url, contentDisposition, mimeType)
                val req = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimeType)
                    addRequestHeader("User-Agent", userAgent)
                    setTitle(filename)
                    setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                }
                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(req)
                val entry = JSONObject()
                    .put("id", newId())
                    .put("name", filename)
                    .put("path", "${Environment.DIRECTORY_DOWNLOADS}/$filename")
                    .put("received", 0)
                    .put("total", 0)
                    .put("state", "Загружается")
                downloadsList = prependJson(downloadsList, entry, 30)
                savePersistedState()
                sendState()
                toast("Загрузка: $filename")
            } catch (_: Exception) {
                toast("Не удалось начать загрузку")
            }
        }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                val host = request?.url?.host ?: return null
                if (prefs.optBoolean("blockAds", true) && isBlockedHost(host)) {
                    return WebResourceResponse("text/plain", "UTF-8", 204, "Blocked", emptyMap(), ByteArrayInputStream(ByteArray(0)))
                }
                return null
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: ""
                if (scheme == "http" || scheme == "https" || scheme == "about") return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    true
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                val tab = tabs.find { it.id == tabId } ?: return
                tab.loading = true
                if (!url.isNullOrBlank() && url != "about:blank") {
                    tab.url = url
                }
                updateContentBounds()
                sendState()
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                val tab = tabs.find { it.id == tabId } ?: return
                tab.loading = false
                if (!url.isNullOrBlank() && url != "about:blank") {
                    tab.url = url
                    tab.title = view?.title?.takeIf { it.isNotBlank() } ?: url
                    if (!tab.isPrivate) {
                        recordHistory(tab.title, url)
                    }
                    if (tab.muted) applyMuteToWebView(tab.web, true)
                }
                updateContentBounds()
                sendState()
            }

            override fun onReceivedSslError(view: WebView?, handler: SslErrorHandler?, error: SslError?) {
                handler?.cancel()
            }
        }

        wv.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView?, title: String?) {
                val tab = tabs.find { it.id == tabId } ?: return
                if (tab.url.isNotEmpty() && !title.isNullOrBlank()) {
                    tab.title = title
                    sendState()
                }
            }

            override fun onReceivedIcon(view: WebView?, icon: Bitmap?) {
                val tab = tabs.find { it.id == tabId } ?: return
                if (icon != null) {
                    try {
                        val bos = ByteArrayOutputStream()
                        val scaled = Bitmap.createScaledBitmap(icon, 32, 32, true)
                        scaled.compress(Bitmap.CompressFormat.PNG, 90, bos)
                        tab.favicon = "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
                        sendState()
                    } catch (_: Exception) {}
                }
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (view == null) return
                customFullscreenView?.let { fullscreenContainer.removeView(it) }
                customFullscreenView = view
                customViewCallback = callback
                fullscreenContainer.addView(
                    view,
                    FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                )
                fullscreenContainer.visibility = View.VISIBLE
                setImmersiveFullscreen(true)
            }

            override fun onHideCustomView() {
                exitCustomFullscreen()
            }
        }

        return wv
    }

    private fun exitCustomFullscreen() {
        customFullscreenView?.let { fullscreenContainer.removeView(it) }
        customFullscreenView = null
        fullscreenContainer.visibility = View.GONE
        customViewCallback?.onCustomViewHidden()
        customViewCallback = null
        setImmersiveFullscreen(false)
    }

    private fun createTab(initialUrl: String = "", isPrivate: Boolean = false, emit: Boolean = true) {
        val tabId = newId()
        val wv = createTabWebView(tabId, isPrivate)
        val tab = BrowserTab(
            id = tabId,
            web = wv,
            title = if (isPrivate) "Приватная вкладка" else "Новая вкладка",
            url = "",
            isPrivate = isPrivate
        )
        tabs.add(tab)
        selectedId = tabId
        contentHost.addView(
            wv,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        if (initialUrl.isNotBlank() && initialUrl != "teos://home" && initialUrl != "about:blank") {
            navigate(initialUrl)
        } else {
            updateContentBounds()
            if (emit) sendState()
        }
    }

    private fun selectTab(tabId: String) {
        if (tabs.none { it.id == tabId }) return
        selectedId = tabId
        updateContentBounds()
        sendState()
    }

    private fun closeTab(tabId: String) {
        val idx = tabs.indexOfFirst { it.id == tabId }
        if (idx < 0) return
        val tab = tabs.removeAt(idx)
        if (tab.url.isNotEmpty()) {
            closedTabs.add(JSONObject().put("url", tab.url).put("title", tab.title))
            if (closedTabs.size > 15) closedTabs.removeAt(0)
        }
        contentHost.removeView(tab.web)
        tab.web.stopLoading()
        tab.web.loadUrl("about:blank")
        tab.web.destroy()
        if (tabs.isEmpty()) {
            createTab("", isPrivate = false, emit = true)
            return
        }
        if (selectedId == tabId) {
            val nextIdx = idx.coerceAtMost(tabs.lastIndex)
            selectedId = tabs[nextIdx].id
        }
        updateContentBounds()
        sendState()
    }

    private fun closeOtherTabs(keepId: String) {
        val toRemove = tabs.filter { it.id != keepId }
        for (t in toRemove) {
            contentHost.removeView(t.web)
            t.web.stopLoading()
            t.web.destroy()
            tabs.remove(t)
        }
        selectedId = keepId
        updateContentBounds()
        sendState()
    }

    private fun resolveInputToUrl(rawInput: String): String {
        val raw = rawInput.trim()
        if (raw.isEmpty()) return ""
        if (raw.startsWith("http://", true) || raw.startsWith("https://", true) || raw.startsWith("about:", true)) {
            return raw
        }
        val looksLikeDomain = !raw.contains(' ') && raw.contains('.') && !raw.startsWith(".") && !raw.endsWith(".")
        if (looksLikeDomain) {
            return "https://$raw"
        }
        val q = URLEncoder.encode(raw, "UTF-8")
        return when (prefs.optString("engine", "DuckDuckGo")) {
            "Google" -> "https://www.google.com/search?q=$q"
            "Bing" -> "https://www.bing.com/search?q=$q"
            "Yahoo" -> "https://search.yahoo.com/search?p=$q"
            else -> "https://duckduckgo.com/?q=$q"
        }
    }

    private fun navigate(input: String) {
        val tab = selectedTab() ?: return
        val raw = input.trim()
        val lower = raw.lowercase()
        if (EASTER_EGG_URLS.contains(lower)) {
            val egg = if (lower.startsWith("lin://")) lower.substring(6) else lower.substring(7)
            sendEvent("browser:easter-egg", egg)
            return
        }
        if (lower == "teos://home" || lower == "lin://home" || lower == "about:blank" || raw.isEmpty()) {
            tab.web.stopLoading()
            tab.url = ""
            tab.title = if (tab.isPrivate) "Приватная вкладка" else "Новая вкладка"
            tab.favicon = ""
            tab.loading = false
            tab.web.loadUrl("about:blank")
            updateContentBounds()
            sendState()
            return
        }
        val target = resolveInputToUrl(raw)
        if (target.isNotEmpty()) {
            tab.url = target
            tab.loading = true
            tab.web.loadUrl(target)
            updateContentBounds()
            sendState()
        }
    }

    private fun applyMuteToWebView(web: WebView, muted: Boolean) {
        val js = "document.querySelectorAll('audio,video').forEach(e=>{e.muted=$muted;});"
        web.evaluateJavascript(js, null)
    }

    private fun recordHistory(title: String, url: String) {
        val next = JSONArray()
        next.put(
            JSONObject()
                .put("title", title.ifBlank { url })
                .put("url", url)
                .put("time", System.currentTimeMillis())
        )
        for (i in 0 until historyList.length()) {
            val item = historyList.optJSONObject(i) ?: continue
            if (item.optString("url") != url) next.put(item)
            if (next.length() >= 60) break
        }
        historyList = next
        savePersistedState()
    }

    private fun prependJson(arr: JSONArray, item: JSONObject, max: Int): JSONArray {
        val out = JSONArray()
        out.put(item)
        for (i in 0 until minOf(arr.length(), max - 1)) out.put(arr.get(i))
        return out
    }

    private fun captureActiveTabSnapshot() {
        val current = selectedTab()
        if (current == null || current.url.isEmpty() || current.url == "about:blank" || current.web.width <= 0 || current.web.height <= 0) {
            sendEvent("browser:page-snapshot", "")
            return
        }
        try {
            val scale = 0.35f
            val bw = maxOf(1, (current.web.width * scale).toInt())
            val bh = maxOf(1, (current.web.height * scale).toInt())
            val bmp = Bitmap.createBitmap(bw, bh, Bitmap.Config.RGB_565)
            val canvas = Canvas(bmp)
            canvas.scale(scale, scale)
            current.web.draw(canvas)
            val bos = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 70, bos)
            bmp.recycle()
            val dataUrl = "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
            sendEvent("browser:page-snapshot", dataUrl)
        } catch (_: Exception) {
            sendEvent("browser:page-snapshot", "")
        }
    }

    private fun handleCommand(payload: JSONObject) {
        val type = payload.optString("type", "")
        val tab = selectedTab()
        when (type) {
            "overlay-state" -> {
                val nextActive = payload.optBoolean("active", false)
                val nextInset = payload.optInt("topInset", 0).coerceIn(0, 120)
                val wasActive = overlayActive
                topInsetDp = nextInset
                if (nextActive && !wasActive) {
                    captureActiveTabSnapshot()
                } else if (!nextActive) {
                    sendEvent("browser:page-snapshot", "")
                }
                overlayActive = nextActive
                updateContentBounds()
            }
            "navigate" -> navigate(payload.optString("value", ""))
            "new-tab" -> createTab("", isPrivate = false, emit = true)
            "new-private" -> createTab("", isPrivate = true, emit = true)
            "reopen-tab" -> {
                if (closedTabs.isNotEmpty()) {
                    val last = closedTabs.removeAt(closedTabs.lastIndex)
                    createTab(last.optString("url", ""), isPrivate = false, emit = true)
                }
            }
            "duplicate-tab" -> {
                val target = tabs.find { it.id == payload.optString("id") } ?: tab
                if (target != null) createTab(target.url, isPrivate = target.isPrivate, emit = true)
            }
            "close-other-tabs" -> {
                val keepId = payload.optString("id").ifBlank { tab?.id ?: "" }
                if (keepId.isNotEmpty()) closeOtherTabs(keepId)
            }
            "toggle-mute" -> {
                val target = tabs.find { it.id == payload.optString("id") } ?: tab
                if (target != null) {
                    target.muted = !target.muted
                    applyMuteToWebView(target.web, target.muted)
                    sendState()
                }
            }
            "tab-context-menu" -> {
                val target = tabs.find { it.id == payload.optString("id") } ?: tab ?: return
                showTabContextMenu(target)
            }
            "picture-in-picture" -> {
                var entered = false
                try {
                    val params = PictureInPictureParams.Builder().build()
                    entered = enterPictureInPictureMode(params)
                } catch (_: Exception) {}
                sendEvent("browser:pip-result", entered)
            }
            "create-profile" -> {
                val name = payload.optString("name", "").trim().take(32)
                if (name.isNotEmpty()) {
                    val pId = "profile-${newId()}"
                    profilesList.put(JSONObject().put("id", pId).put("name", name))
                    activeProfileId = pId
                    activeProfileName = name
                    activeProfileGuest = false
                    savePersistedState()
                    sendState()
                }
            }
            "switch-profile" -> {
                val targetId = payload.optString("id", "")
                for (i in 0 until profilesList.length()) {
                    val p = profilesList.optJSONObject(i) ?: continue
                    if (p.optString("id") == targetId) {
                        activeProfileId = targetId
                        activeProfileName = p.optString("name", "Мой профиль")
                        activeProfileGuest = false
                        savePersistedState()
                        sendState()
                        break
                    }
                }
            }
            "guest-profile" -> {
                activeProfileId = "guest-${newId()}"
                activeProfileName = "Гость"
                activeProfileGuest = true
                sendState()
            }
            "select-tab" -> selectTab(payload.optString("id", ""))
            "close-tab" -> closeTab(payload.optString("id", ""))
            "back" -> {
                if (tab != null) {
                    if (tab.web.canGoBack()) tab.web.goBack()
                    else if (tab.url.isNotEmpty()) navigate("teos://home")
                    sendState()
                }
            }
            "forward" -> {
                if (tab != null && tab.web.canGoForward()) tab.web.goForward()
                sendState()
            }
            "reload" -> tab?.web?.reload()
            "stop" -> tab?.web?.stopLoading()
            "home" -> navigate(prefs.optString("home", "teos://home"))
            "zoom-in" -> adjustZoom(tab, 10, false)
            "zoom-out" -> adjustZoom(tab, -10, false)
            "zoom-reset" -> adjustZoom(tab, 100, true)
            "find-in-page" -> {
                val text = payload.optString("text", "")
                if (tab != null && tab.url.isNotEmpty() && text.isNotEmpty()) {
                    if (payload.optBoolean("findNext", false)) {
                        tab.web.findNext(payload.optBoolean("forward", true))
                    } else {
                        tab.web.findAllAsync(text)
                    }
                } else {
                    tab?.web?.clearMatches()
                }
            }
            "stop-find" -> tab?.web?.clearMatches()
            "bookmark" -> {
                sendEvent(
                    "browser:bookmark-request",
                    JSONObject()
                        .put("title", tab?.title ?: "")
                        .put("url", tab?.url ?: "")
                )
            }
            "prefs" -> {
                val keys = payload.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    if (k != "type") prefs.put(k, payload.get(k))
                }
                savePersistedState()
                sendState()
            }
            "clear-history" -> {
                historyList = JSONArray()
                savePersistedState()
                sendState()
            }
            "toggle-pin" -> {
                val target = tabs.find { it.id == payload.optString("id") } ?: tab
                if (target != null) {
                    target.pinned = !target.pinned
                    sendState()
                }
            }
            "set-group" -> {
                val target = tabs.find { it.id == payload.optString("id") } ?: tab
                if (target != null) {
                    target.group = payload.optString("value", "").trim().take(28)
                    sendState()
                }
            }
            "admin-panel" -> showFakeAdminDialog()
            "set-fullscreen" -> setImmersiveFullscreen(payload.optBoolean("value", false))
            "verify-admin-password" -> {
                val ok = payload.optString("password", "") == ADMIN_PASSWORD
                sendEvent("browser:admin-unlock", JSONObject().put("ok", ok))
            }
            "set-spoof-platform" -> {
                val next = payload.optString("value", "")
                prefs.put("spoofPlatform", if (next in listOf("darwin", "win32", "linux")) next else "")
                val ua = targetUserAgent()
                for (t in tabs) t.web.settings.userAgentString = ua
                savePersistedState()
                sendState()
            }
            "set-spoof-version" -> {
                val next = payload.optString("value", "")
                prefs.put("spoofVersion", if (next in listOf("0.9", "1.0(X)", "X SP1")) next else "")
                savePersistedState()
                sendState()
            }
            "get-system-stats" -> emitSystemStats()
            "unlock-material" -> handleUnlockMaterial(payload.optString("password", ""))
            "account-local-register" -> handleLocalAccountRegister(payload)
            "account-local-login" -> handleLocalAccountLogin(payload)
            "account-logout" -> {
                accountObj = JSONObject().put("authenticated", false).put("local", false)
                savePersistedState()
                sendEvent("browser:account-result", JSONObject().put("ok", true).put("action", "logout"))
                sendState()
            }
            "account-register", "account-login", "account-verify", "account-sync-get", "account-sync-put" -> {
                sendEvent(
                    "browser:account-result",
                    JSONObject()
                        .put("ok", false)
                        .put("error", "Используйте локальный аккаунт на Android или укажите сервер синхронизации.")
                )
            }
        }
    }

    private fun handleUnlockMaterial(password: String) {
        if (System.currentTimeMillis() < materialUnlockUntil) {
            sendEvent(
                "browser:material-unlock-result",
                JSONObject().put("ok", false).put("error", "Слишком много попыток. Подождите 30 секунд.")
            )
            return
        }
        val ok = password.isNotEmpty() && password == ADMIN_PASSWORD
        if (ok) {
            materialUnlockFailures = 0
        } else if (++materialUnlockFailures >= 5) {
            materialUnlockFailures = 0
            materialUnlockUntil = System.currentTimeMillis() + 30_000L
        }
        sendEvent(
            "browser:material-unlock-result",
            JSONObject().put("ok", ok).put("error", if (ok) "" else "Пароль не подошёл.")
        )
    }

    private fun sha256Hex(input: String): String {
        val md = MessageDigest.getInstance("SHA-256")
        return md.digest(input.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
    }

    private fun handleLocalAccountRegister(payload: JSONObject) {
        val nickname = payload.optString("nickname", "").trim()
        val email = payload.optString("email", "").trim().lowercase()
        val password = payload.optString("password", "")
        if (nickname.isEmpty() || email.isEmpty() || password.length < 12) {
            sendEvent(
                "browser:account-result",
                JSONObject().put("ok", false).put("error", "Заполните все поля (пароль от 12 символов).")
            )
            return
        }
        val saltBytes = ByteArray(16)
        SecureRandom().nextBytes(saltBytes)
        val salt = Base64.encodeToString(saltBytes, Base64.NO_WRAP)
        val hash = sha256Hex("$salt:$password")
        localAccounts.put(
            JSONObject()
                .put("nickname", nickname)
                .put("email", email)
                .put("salt", salt)
                .put("hash", hash)
        )
        accountObj = JSONObject()
            .put("authenticated", true)
            .put("nickname", nickname)
            .put("email", email)
            .put("local", true)
        savePersistedState()
        sendEvent(
            "browser:account-result",
            JSONObject().put("ok", true).put("action", "register").put("data", JSONObject().put("user", accountObj))
        )
        sendState()
    }

    private fun handleLocalAccountLogin(payload: JSONObject) {
        val email = payload.optString("email", "").trim().lowercase()
        val password = payload.optString("password", "")
        for (i in 0 until localAccounts.length()) {
            val acc = localAccounts.optJSONObject(i) ?: continue
            if (acc.optString("email") == email) {
                val expected = acc.optString("hash")
                val actual = sha256Hex("${acc.optString("salt")}:$password")
                if (expected == actual) {
                    accountObj = JSONObject()
                        .put("authenticated", true)
                        .put("nickname", acc.optString("nickname"))
                        .put("email", email)
                        .put("local", true)
                    savePersistedState()
                    sendEvent(
                        "browser:account-result",
                        JSONObject().put("ok", true).put("action", "login").put("data", JSONObject().put("user", accountObj))
                    )
                    sendState()
                    return
                }
            }
        }
        sendEvent("browser:account-result", JSONObject().put("ok", false).put("error", "Неверный email или пароль."))
    }

    private fun adjustZoom(tab: BrowserTab?, deltaOrVal: Int, absolute: Boolean) {
        if (tab == null) return
        val next = if (absolute) deltaOrVal else (tab.zoom + deltaOrVal)
        tab.zoom = next.coerceIn(50, 200)
        tab.web.settings.textZoom = tab.zoom
        sendState()
    }

    private fun showFakeAdminDialog() {
        val lang = prefs.optString("lang", "ru")
        val (dlgTitle, msg, detail) = when (lang) {
            "en" -> Triple("TeOS Admin Panel", "Oops, you are not an admin", "Access to the secret TeOS Admin Panel is denied. (Even if you really are an admin 😉)")
            "uk" -> Triple("Адмін панель TeOS", "Упс, ви не адмін", "Доступ до секретної панелі адміністратора TeOS заборонено. (Навіть якщо ви справді адмін 😉)")
            "zh" -> Triple("TeOS 管理员面板", "哎呀，您不是管理员", "无权访问 TeOS 秘密管理员面板。（就算您真的是管理员也不行 😉）")
            "ja" -> Triple("TeOS 管理者パネル", "おっと、管理者ではありません", "秘密の TeOS 管理者パネルへのアクセスは拒否されました。（本当に管理者でもダメです 😉）")
            else -> Triple("Админ панель TeOS", "Упс, вы не админ", "Доступ к секретной панели администратора TeOS запрещён. (Даже если вы правда админ 😉)")
        }
        AlertDialog.Builder(this)
            .setTitle(dlgTitle)
            .setMessage("$msg\n\n$detail")
            .setPositiveButton("OK", null)
            .show()
    }

    private fun showTabContextMenu(tab: BrowserTab) {
        val items = arrayOf(
            if (tab.pinned) "Открепить вкладку" else "Закрепить вкладку",
            "Назначить группу…",
            "Дублировать вкладку",
            if (tab.muted) "Включить звук" else "Выключить звук",
            "Закрыть другие вкладки",
            "Закрыть вкладку"
        )
        AlertDialog.Builder(this)
            .setTitle(tab.title.take(36))
            .setItems(items) { _, which ->
                when (which) {
                    0 -> { tab.pinned = !tab.pinned; sendState() }
                    1 -> sendEvent("browser:prompt-group", JSONObject().put("id", tab.id).put("group", tab.group))
                    2 -> createTab(tab.url, isPrivate = tab.isPrivate, emit = true)
                    3 -> { tab.muted = !tab.muted; applyMuteToWebView(tab.web, tab.muted); sendState() }
                    4 -> closeOtherTabs(tab.id)
                    5 -> closeTab(tab.id)
                }
            }
            .setNegativeButton("Отмена", null)
            .show()
    }

    private fun emitSystemStats() {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val mi = ActivityManager.MemoryInfo()
        am.getMemoryInfo(mi)
        val dm = Debug.MemoryInfo()
        Debug.getMemoryInfo(dm)
        val ramMB = dm.totalPss / 1024
        val totalGB = String.format("%.1f", mi.totalMem / (1024.0 * 1024.0 * 1024.0))
        val freeGB = String.format("%.1f", mi.availMem / (1024.0 * 1024.0 * 1024.0))
        val chromeVer = try {
            WebView.getCurrentWebViewPackage()?.versionName ?: "System WebView"
        } catch (_: Exception) {
            "System WebView"
        }
        val stats = JSONObject()
            .put("browserRamMB", ramMB)
            .put("processCount", 1 + tabs.size)
            .put("browserCpuPct", 0.0)
            .put("tabCount", tabs.size)
            .put("cpuModel", "${Build.MANUFACTURER} ${Build.MODEL}")
            .put("cpuCores", Runtime.getRuntime().availableProcessors())
            .put("totalMemGB", totalGB)
            .put("freeMemGB", freeGB)
            .put("realPlatform", "android")
            .put("arch", Build.SUPPORTED_ABIS.firstOrNull() ?: "arm64-v8a")
            .put("osRelease", "Android ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})")
            .put("hostname", Build.DEVICE)
            .put("electronVersion", "Android WebView")
            .put("chromeVersion", chromeVer)
            .put("nodeVersion", "Kotlin/JVM")
            .put("spoofPlatform", prefs.optString("spoofPlatform", ""))
        sendEvent("browser:system-stats", stats)
    }

    private fun handleInvoke(reqId: String, channel: String, payload: JSONObject) {
        when (channel) {
            "media:state" -> handleMediaState(reqId)
            "media:control" -> handleMediaControl(reqId, payload)
            "updates:check" -> handleUpdatesCheck(reqId)
            else -> resolveInvoke(reqId, JSONObject().put("ok", false))
        }
    }

    private fun handleMediaState(reqId: String) {
        val current = selectedTab()
        val ordered = mutableListOf<BrowserTab>()
        if (current != null && current.url.startsWith("http")) ordered.add(current)
        for (t in tabs) {
            if (t.id != current?.id && t.url.startsWith("http")) ordered.add(t)
        }
        if (ordered.isEmpty()) {
            resolveInvoke(reqId, JSONObject().put("active", false))
            return
        }
        probeTabMediaRecursive(reqId, ordered, 0, null)
    }

    private fun probeTabMediaRecursive(reqId: String, list: List<BrowserTab>, index: Int, fallback: JSONObject?) {
        if (index >= list.size) {
            resolveInvoke(reqId, fallback ?: JSONObject().put("active", false))
            return
        }
        val tab = list[index]
        tab.web.evaluateJavascript(MEDIA_PROBE_SCRIPT) { raw ->
            try {
                if (!raw.isNullOrBlank() && raw != "null") {
                    val info = JSONObject(raw)
                    if (info.optBoolean("active", false)) {
                        info.put("tabId", tab.id).put("tabTitle", tab.title)
                        if (info.optBoolean("playing", false)) {
                            resolveInvoke(reqId, info)
                            return@evaluateJavascript
                        }
                        probeTabMediaRecursive(reqId, list, index + 1, fallback ?: info)
                        return@evaluateJavascript
                    }
                }
            } catch (_: Exception) {}
            probeTabMediaRecursive(reqId, list, index + 1, fallback)
        }
    }

    private fun handleMediaControl(reqId: String, payload: JSONObject) {
        val tabId = payload.optString("tabId", "")
        val action = payload.optString("action", "")
        val safeVal = payload.optDouble("value", 0.0).takeIf { it.isFinite() } ?: 0.0
        val tab = tabs.find { it.id == tabId } ?: selectedTab()
        if (tab == null) {
            resolveInvoke(reqId, JSONObject().put("ok", false))
            return
        }
        val script = """
            (() => {
              const pool = window.__teosMediaPool ? [...window.__teosMediaPool] : [];
              const dom = [...document.querySelectorAll('video, audio')];
              const els = [...new Set([...pool, ...dom])];
              const el = els.find(e => e && !e.paused && !e.ended && (e.readyState > 0 || e.currentTime > 0))
                || els.find(e => e && ((Number.isFinite(e.duration) && e.duration > 0) || e.readyState >= 2 || e.currentTime > 0))
                || els[0];
              const act = ${JSONObject.quote(action)};
              if (act === 'toggle') {
                if (el) { if (el.paused) el.play().catch(() => {}); else el.pause(); return true; }
                const btn = document.querySelector('[data-testid="control-button-playpause"], .ytp-play-button, button[aria-label*="Play" i], button[aria-label*="Pause" i]');
                if (btn) { btn.click(); return true; }
                return false;
              }
              if (act === 'mute') { if (el) { el.muted = !el.muted; return true; } return false; }
              if (act === 'seek' && el && Number.isFinite(el.duration) && el.duration > 0) {
                el.currentTime = Math.max(0, Math.min(el.duration, $safeVal * el.duration));
                return true;
              }
              if (act === 'prev') {
                const btn = document.querySelector('.ytp-prev-button, [data-testid="control-button-skip-back"], button[aria-label*="Previous" i]');
                if (btn && btn.offsetParent !== null) { btn.click(); return true; }
                if (el) { el.currentTime = Math.max(0, (el.currentTime || 0) - 10); return true; }
                return false;
              }
              if (act === 'next') {
                const btn = document.querySelector('.ytp-next-button, [data-testid="control-button-skip-forward"], button[aria-label*="Next" i]');
                if (btn && btn.offsetParent !== null) { btn.click(); return true; }
                if (el) { el.currentTime = Math.min(el.duration || 1e9, (el.currentTime || 0) + 10); return true; }
                return false;
              }
              return false;
            })()
        """.trimIndent()
        tab.web.evaluateJavascript(script) { res ->
            resolveInvoke(reqId, JSONObject().put("ok", res == "true"))
        }
    }

    private fun handleUpdatesCheck(reqId: String) {
        val (currentSemver, currentDisplay, _) = effectiveVersionInfo()
        Thread {
            try {
                val conn = (URL("https://api.github.com/repos/teemofoxters/TeOS-Browser/releases/latest").openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 5000
                    readTimeout = 5000
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("User-Agent", "TeOS-Browser/$currentSemver")
                }
                val code = conn.responseCode
                if (code !in 200..299) throw RuntimeException("GitHub API $code")
                val body = conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                conn.disconnect()
                val data = JSONObject(body)
                val latestTag = data.optString("tag_name", "v1.0.0")
                val latestName = data.optString("name", latestTag)
                val cmp = compareSemver(currentSemver, latestTag)
                val status = when {
                    cmp < 0 -> "outdated"
                    cmp > 0 -> "ahead"
                    else -> "latest"
                }
                resolveInvoke(
                    reqId,
                    JSONObject()
                        .put("ok", true)
                        .put("status", status)
                        .put("currentDisplay", currentDisplay)
                        .put("currentSemver", currentSemver)
                        .put("latestTag", latestTag)
                        .put("latestName", latestName)
                        .put("changelog", data.optString("body", "").trim())
                        .put("url", data.optString("html_url", "https://github.com/teemofoxters/TeOS-Browser/releases"))
                )
            } catch (err: Exception) {
                resolveInvoke(
                    reqId,
                    JSONObject()
                        .put("ok", false)
                        .put("status", "error")
                        .put("error", err.message ?: "Network error")
                        .put("currentDisplay", currentDisplay)
                        .put("currentSemver", currentSemver)
                )
            }
        }.start()
    }

    private fun compareSemver(a: String, b: String): Int {
        val pa = a.removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val pb = b.removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val len = maxOf(pa.size, pb.size, 3)
        for (i in 0 until len) {
            val da = pa.getOrElse(i) { 0 }
            val db = pb.getOrElse(i) { 0 }
            if (da > db) return 1
            if (da < db) return -1
        }
        return 0
    }

    private fun saveExportDataUrl(filename: String, dataUrl: String) {
        try {
            val safeName = filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "teos-export.json" }
            val comma = dataUrl.indexOf(',')
            val bytes = if (comma >= 0) {
                val meta = dataUrl.substring(0, comma)
                val body = dataUrl.substring(comma + 1)
                if (meta.contains(";base64")) Base64.decode(body, Base64.DEFAULT)
                else Uri.decode(body).toByteArray(Charsets.UTF_8)
            } else {
                dataUrl.toByteArray(Charsets.UTF_8)
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, "application/json")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                }
            } else {
                @Suppress("DEPRECATION")
                val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                if (!dir.exists()) dir.mkdirs()
                FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
            }

            val entry = JSONObject()
                .put("id", newId())
                .put("name", safeName)
                .put("path", "${Environment.DIRECTORY_DOWNLOADS}/$safeName")
                .put("received", bytes.size)
                .put("total", bytes.size)
                .put("state", "Готово")
            downloadsList = prependJson(downloadsList, entry, 30)
            savePersistedState()
            sendState()
            toast("Сохранено в Загрузки: $safeName")
        } catch (_: Exception) {
            toast("Не удалось сохранить файл")
        }
    }

    private inner class AndroidBridge {
        @JavascriptInterface
        fun ready() {
            runOnUiThread {
                uiReady = true
                sendState()
                pendingIntentUrl?.let { url ->
                    pendingIntentUrl = null
                    navigate(url)
                }
            }
        }

        @JavascriptInterface
        fun command(jsonStr: String) {
            runOnUiThread {
                try {
                    handleCommand(JSONObject(jsonStr))
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun invoke(reqId: String, channel: String, jsonStr: String) {
            runOnUiThread {
                val payload = try { JSONObject(jsonStr) } catch (_: Exception) { JSONObject() }
                handleInvoke(reqId, channel, payload)
            }
        }

        @JavascriptInterface
        fun saveBookmark(jsonStr: String) {
            runOnUiThread {
                try {
                    sendEvent("browser:bookmark-save", JSONObject(jsonStr))
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun setChromeHeight(heightCssPx: Int) {
            val h = heightCssPx.coerceIn(44, 220)
            if (h != chromeHeightDp) {
                chromeHeightDp = h
                updateContentBounds()
            }
        }

        @JavascriptInterface
        fun setSystemBarColor(r: Int, g: Int, b: Int, lightIcons: Boolean) {
            dynamicBarColor = Color.rgb(r.coerceIn(0, 255), g.coerceIn(0, 255), b.coerceIn(0, 255))
            dynamicBarLightIcons = lightIcons
            applySystemBarColors()
        }

        @JavascriptInterface
        fun saveExportFile(filename: String, dataUrl: String) {
            runOnUiThread {
                saveExportDataUrl(filename, dataUrl)
            }
        }
    }

    private inner class UiWebViewClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
            val uri = request?.url ?: return null
            if (uri.host != UI_HOST) return null
            val rawPath = (uri.path ?: "/index.html").trimStart('/').ifEmpty { "index.html" }
            if (rawPath.contains("..")) return null
            val assetPath = "ui/$rawPath"
            return try {
                val stream = assets.open(assetPath)
                WebResourceResponse(guessMimeType(rawPath), "UTF-8", stream)
            } catch (_: Exception) {
                WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
            }
        }

        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
            val uri = request?.url ?: return false
            if (uri.host == UI_HOST) return false
            if (uri.scheme == "http" || uri.scheme == "https") {
                navigate(uri.toString())
                return true
            }
            return true
        }
    }

    private inner class UiWebChromeClient : WebChromeClient() {
        override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean = true

        override fun onShowFileChooser(
            webView: WebView?,
            filePathCallback: ValueCallback<Array<Uri>>?,
            fileChooserParams: FileChooserParams?
        ): Boolean {
            this@MainActivity.filePathCallback?.onReceiveValue(null)
            this@MainActivity.filePathCallback = filePathCallback
            return try {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                }
                startActivityForResult(intent, REQ_FILE_CHOOSER)
                true
            } catch (_: Exception) {
                this@MainActivity.filePathCallback = null
                false
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE_CHOOSER) {
            val result = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            filePathCallback?.onReceiveValue(result)
            filePathCallback = null
        }
    }

    @Deprecated("Use the system back dispatcher")
    override fun onBackPressed() {
        if (customFullscreenView != null) {
            exitCustomFullscreen()
            return
        }
        if (isAppFullscreen) {
            uiWebView.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));", null)
            setImmersiveFullscreen(false)
            return
        }
        if (overlayActive) {
            uiWebView.evaluateJavascript(
                "(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){d.close();return;}window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));})()",
                null
            )
            return
        }
        val current = selectedTab()
        if (current != null && current.web.canGoBack()) {
            current.web.goBack()
            return
        }
        if (current != null && current.url.isNotEmpty()) {
            navigate("teos://home")
            return
        }
        super.onBackPressed()
    }

    private fun guessMimeType(path: String): String = when {
        path.endsWith(".html", true) -> "text/html"
        path.endsWith(".css", true) -> "text/css"
        path.endsWith(".js", true) || path.endsWith(".cjs", true) -> "application/javascript"
        path.endsWith(".json", true) -> "application/json"
        path.endsWith(".svg", true) -> "image/svg+xml"
        path.endsWith(".png", true) -> "image/png"
        path.endsWith(".jpg", true) || path.endsWith(".jpeg", true) -> "image/jpeg"
        path.endsWith(".webp", true) -> "image/webp"
        else -> "application/octet-stream"
    }

    private fun isBlockedHost(host: String): Boolean {
        return AD_HOSTS.any { host.equals(it, true) || host.endsWith(".$it", true) }
    }

    private fun selectedTab(): BrowserTab? = tabs.find { it.id == selectedId } ?: tabs.firstOrNull()
    private fun newId(): String = UUID.randomUUID().toString().replace("-", "").take(10)
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    override fun onPause() {
        tabs.forEach { it.web.onPause() }
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        tabs.forEach { it.web.onResume() }
    }

    override fun onDestroy() {
        savePersistedState()
        tabs.forEach {
            it.web.stopLoading()
            it.web.loadUrl("about:blank")
            it.web.destroy()
        }
        tabs.clear()
        if (::uiWebView.isInitialized) {
            uiWebView.destroy()
        }
        super.onDestroy()
    }
}
