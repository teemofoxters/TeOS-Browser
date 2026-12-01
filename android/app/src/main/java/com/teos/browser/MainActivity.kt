package com.teos.browser

import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebStorage
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.PopupMenu
import android.widget.TextView
import android.widget.Toast
import android.net.http.SslError
import java.io.ByteArrayInputStream
import java.net.URI

/** A native Android/WebView companion port. The macOS/Windows desktop remains Electron/Chromium. */
class MainActivity : Activity() {
    private data class BrowserTab(val web: WebView, var title: String = "Новая вкладка", var url: String = "")

    private val tabs = mutableListOf<BrowserTab>()
    private var selected = -1
    private lateinit var browserHost: FrameLayout
    private lateinit var address: EditText
    private lateinit var tabsStrip: LinearLayout
    private lateinit var root: LinearLayout
    private val prefs by lazy { getSharedPreferences("linos-browser", Context.MODE_PRIVATE) }
    private var searchEngine = "DuckDuckGo"
    private var adBlockEnabled = true

    private val blockedDomains = listOf(
        "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com",
        "adnxs.com", "adsrvr.org", "criteo.com", "taboola.com", "outbrain.com",
        "scorecardresearch.com", "amazon-adsystem.com", "rubiconproject.com", "pubmatic.com",
        "openx.net", "casalemedia.com", "quantserve.com", "hotjar.com", "segment.io",
        "mixpanel.com", "analytics.tiktok.com"
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "TeOS Browser"
        window.statusBarColor = Color.rgb(232, 240, 248)
        window.navigationBarColor = Color.rgb(232, 240, 248)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        searchEngine = prefs.getString("search", "DuckDuckGo") ?: "DuckDuckGo"
        adBlockEnabled = prefs.getBoolean("adblock", true)
        buildInterface()
        openTab()
    }

    private fun buildInterface() {
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(244, 248, 252))
        }
        val toolbar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(7), dp(8), dp(7))
            setBackgroundColor(Color.rgb(232, 240, 248))
        }
        toolbar.addView(actionButton("‹") { currentWeb()?.let { if (it.canGoBack()) it.goBack() } })
        toolbar.addView(actionButton("›") { currentWeb()?.let { if (it.canGoForward()) it.goForward() } })
        toolbar.addView(actionButton("↻") { currentWeb()?.reload() })
        address = EditText(this).apply {
            singleLine = true
            textSize = 14f
            hint = "Адрес или поиск · DuckDuckGo"
            imeOptions = EditorInfo.IME_ACTION_GO
            setPadding(dp(12), 0, dp(8), 0)
            setBackgroundColor(Color.WHITE)
            setSelectAllOnFocus(true)
            setOnEditorActionListener { _, action, event ->
                if (action == EditorInfo.IME_ACTION_GO || action == EditorInfo.IME_ACTION_SEARCH || event?.keyCode == KeyEvent.KEYCODE_ENTER) {
                    loadAddress(text.toString()); true
                } else false
            }
        }
        toolbar.addView(address, LinearLayout.LayoutParams(0, dp(42), 1f).apply { setMargins(dp(4), 0, dp(4), 0) })
        toolbar.addView(actionButton("↵") { loadAddress(address.text.toString()) })
        toolbar.addView(actionButton("＋") { openTab() })
        toolbar.addView(actionButton("⋮") { showMenu(it) })
        root.addView(toolbar)

        val tabScroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            setBackgroundColor(Color.rgb(223, 234, 245))
        }
        tabsStrip = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(6), dp(4), dp(6), dp(4))
        }
        tabScroll.addView(tabsStrip)
        root.addView(tabScroll, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)))
        browserHost = FrameLayout(this).apply { setBackgroundColor(Color.WHITE) }
        root.addView(browserHost, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
    }

    private fun actionButton(label: String, action: (View) -> Unit): Button = Button(this).apply {
        text = label
        textSize = 19f
        minWidth = dp(38)
        minimumWidth = dp(38)
        minHeight = dp(40)
        minimumHeight = dp(40)
        setPadding(dp(5), 0, dp(5), 0)
        setTextColor(Color.rgb(28, 74, 112))
        setBackgroundColor(Color.TRANSPARENT)
        setOnClickListener { view -> action(view) }
    }

    private fun openTab(url: String? = null) {
        val web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.javaScriptCanOpenWindowsAutomatically = false
        web.settings.setSupportMultipleWindows(false)
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        val originalUa = web.settings.userAgentString
        if (!originalUa.contains("TeOSBrowser/")) web.settings.userAgentString = "$originalUa TeOSBrowser/0.6.0"
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val scheme = request.url.scheme?.lowercase()
                return scheme != "http" && scheme != "https" && scheme != "about"
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (adBlockEnabled && isBlocked(request.url.host.orEmpty())) {
                    return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                val tab = tabs.firstOrNull { it.web === view } ?: return
                tab.url = url
                if (selectedWeb() === view) address.setText(url.takeUnless { it == "about:blank" }.orEmpty())
            }

            override fun onPageFinished(view: WebView, url: String) {
                val tab = tabs.firstOrNull { it.web === view } ?: return
                tab.url = url
                if (selectedWeb() === view) address.setText(url.takeUnless { it == "about:blank" }.orEmpty())
            }

            override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
                handler.cancel()
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView, title: String?) {
                tabs.firstOrNull { it.web === view }?.let { it.title = title?.take(48) ?: "Страница"; renderTabs() }
            }
        }
        web.setDownloadListener { downloadUrl, userAgent, contentDisposition, mimeType, _ ->
            try {
                val filename = URLUtil.guessFileName(downloadUrl, contentDisposition, mimeType)
                val request = DownloadManager.Request(Uri.parse(downloadUrl))
                    .setTitle(filename)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                if (!userAgent.isNullOrBlank()) request.addRequestHeader("User-Agent", userAgent)
                CookieManager.getInstance().getCookie(downloadUrl)?.let { request.addRequestHeader("Cookie", it) }
                (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
                toast("Загрузка началась")
            } catch (_: Exception) { toast("Не удалось начать загрузку") }
        }
        val tab = BrowserTab(web)
        tabs.add(tab)
        browserHost.addView(web, FrameLayout.LayoutParams(-1, -1))
        selectTab(tabs.lastIndex)
        if (url == null) showHome(web) else web.loadUrl(url)
    }

    private fun showHome(web: WebView) {
        val html = """<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:32px 22px;font:16px system-ui;background:#f4f8fc;color:#19354b}h1{font-size:30px;font-weight:500}p{color:#61788a}a{display:inline-flex;margin:8px 8px 0 0;padding:14px 18px;min-width:108px;min-height:68px;align-items:center;box-sizing:border-box;border-radius:8px;background:#0878d7;color:white;text-decoration:none}small{display:block;margin-top:28px;color:#678096}</style><h1>TeOS Browser</h1><p>Ваше пространство для интернета</p><a href="https://duckduckgo.com">Поиск</a><a href="https://www.youtube.com">Видео</a><a href="https://music.youtube.com">Музыка</a><a href="https://read.readwise.io">Чтение</a><small>Работает на Android System WebView</small></html>"""
        web.loadDataWithBaseURL("https://linos.local/", html, "text/html", "UTF-8", null)
    }

    private fun loadAddress(input: String) {
        val value = input.trim()
        if (value.isEmpty()) return
        val url = try {
            val parsed = URI(value)
            if (parsed.scheme == "http" || parsed.scheme == "https") value
            else if (parsed.scheme == null && !value.contains(' ') && value.contains('.')) "https://$value"
            else searchUrl(value)
        } catch (_: Exception) { searchUrl(value) }
        currentWeb()?.loadUrl(url)
        address.clearFocus()
    }

    private fun searchUrl(query: String): String = when (searchEngine) {
        "Google" -> "https://www.google.com/search?q=${Uri.encode(query)}"
        "Bing" -> "https://www.bing.com/search?q=${Uri.encode(query)}"
        "Yahoo" -> "https://search.yahoo.com/search?p=${Uri.encode(query)}"
        else -> "https://duckduckgo.com/?q=${Uri.encode(query)}"
    }

    private fun showMenu(anchor: View) {
        val menu = PopupMenu(this, anchor)
        menu.menu.add("Новая вкладка").setOnMenuItemClickListener { openTab(); true }
        menu.menu.add("Добавить в закладки").setOnMenuItemClickListener { saveBookmark(); true }
        menu.menu.add("Закладки").setOnMenuItemClickListener { showBookmarks(); true }
        menu.menu.add("Поиск: $searchEngine").setOnMenuItemClickListener { chooseSearchEngine(); true }
        menu.menu.add(if (adBlockEnabled) "Отключить блокировку рекламы" else "Включить блокировку рекламы")
            .setOnMenuItemClickListener { adBlockEnabled = !adBlockEnabled; prefs.edit().putBoolean("adblock", adBlockEnabled).apply(); toast(if (adBlockEnabled) "Блокировка включена" else "Блокировка отключена"); true }
        menu.menu.add("Очистить данные сайтов").setOnMenuItemClickListener { clearSiteData(); true }
        menu.show()
    }

    private fun saveBookmark() {
        val url = currentWeb()?.url ?: return
        val old = prefs.getStringSet("bookmarks", emptySet())?.toMutableSet() ?: mutableSetOf()
        old.add(url)
        prefs.edit().putStringSet("bookmarks", old).apply()
        toast("Закладка сохранена")
    }

    private fun showBookmarks() {
        val urls = prefs.getStringSet("bookmarks", emptySet()).orEmpty().toList()
        if (urls.isEmpty()) { toast("Закладок пока нет"); return }
        android.app.AlertDialog.Builder(this).setTitle("Закладки").setItems(urls.toTypedArray()) { _, which -> currentWeb()?.loadUrl(urls[which]) }.setNegativeButton("Закрыть", null).show()
    }

    private fun chooseSearchEngine() {
        val engines = arrayOf("DuckDuckGo", "Google", "Bing", "Yahoo")
        android.app.AlertDialog.Builder(this).setTitle("Поисковая система").setSingleChoiceItems(engines, engines.indexOf(searchEngine)) { dialog, which ->
            searchEngine = engines[which]; prefs.edit().putString("search", searchEngine).apply(); dialog.dismiss(); address.hint = "Адрес или поиск · $searchEngine"
        }.setNegativeButton("Отмена", null).show()
    }

    private fun clearSiteData() {
        CookieManager.getInstance().removeAllCookies(null)
        CookieManager.getInstance().flush()
        WebStorage.getInstance().deleteAllData()
        tabs.forEach { it.web.clearCache(true); it.web.clearHistory(); it.web.clearFormData() }
        toast("Данные сайтов очищены")
    }

    private fun selectTab(index: Int) {
        if (index !in tabs.indices) return
        selected = index
        tabs.forEachIndexed { i, tab -> tab.web.visibility = if (i == index) View.VISIBLE else View.GONE }
        tabs[index].url.takeUnless { it == "about:blank" }?.let { address.setText(it) } ?: address.setText("")
        renderTabs()
    }

    private fun renderTabs() {
        if (!::tabsStrip.isInitialized) return
        tabsStrip.removeAllViews()
        tabs.forEachIndexed { index, tab ->
            val item = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setBackgroundColor(if (index == selected) Color.rgb(0, 120, 215) else Color.rgb(238, 245, 250))
            }
            val button = Button(this).apply {
                text = (if (index == selected) "● " else "") + tab.title.take(18)
                textSize = 11f
                minHeight = dp(34); minimumHeight = dp(34)
                setPadding(dp(8), 0, dp(6), 0)
                setTextColor(if (index == selected) Color.WHITE else Color.rgb(40, 71, 96))
                setBackgroundColor(Color.TRANSPARENT)
                setOnClickListener { selectTab(index) }
            }
            item.addView(button, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(34), 1f))
            item.addView(actionButton("×") { closeTab(index) }.apply {
                textSize = 15f
                setTextColor(if (index == selected) Color.WHITE else Color.rgb(40, 71, 96))
                minWidth = dp(30); minimumWidth = dp(30)
            })
            tabsStrip.addView(item, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(34)).apply { setMargins(dp(3), 0, dp(3), 0) })
        }
    }

    private fun closeTab(index: Int) {
        if (index !in tabs.indices) return
        tabs.removeAt(index).web.apply { stopLoading(); loadUrl("about:blank"); clearHistory(); destroy() }
        if (tabs.isEmpty()) { selected = -1; openTab() }
        else selectTab((if (index <= selected) selected - 1 else selected).coerceIn(0, tabs.lastIndex))
    }

    private fun currentWeb(): WebView? = tabs.getOrNull(selected)?.web
    private fun selectedWeb(): WebView? = currentWeb()
    private fun isBlocked(host: String): Boolean = blockedDomains.any { host.equals(it, true) || host.endsWith(".$it", true) }
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    @Deprecated("Use the system back dispatcher")
    override fun onBackPressed() {
        val web = currentWeb()
        if (web?.canGoBack() == true) web.goBack() else super.onBackPressed()
    }

    override fun onPause() { tabs.forEach { it.web.onPause() }; super.onPause() }
    override fun onResume() { super.onResume(); tabs.forEach { it.web.onResume() } }
    override fun onDestroy() {
        tabs.forEach { it.web.apply { stopLoading(); loadUrl("about:blank"); destroy() } }
        tabs.clear()
        super.onDestroy()
    }
}
