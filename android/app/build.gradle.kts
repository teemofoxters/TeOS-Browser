plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val generatedUiAssets = layout.buildDirectory.dir("generated/teosUi")

val syncTeosUi by tasks.registering {
    val electronDir = rootProject.layout.projectDirectory.dir("../electron")
    val outUiDir = generatedUiAssets.map { it.dir("ui") }
    inputs.dir(electronDir)
    outputs.dir(generatedUiAssets)

    doLast {
        val src = electronDir.asFile
        val dst = outUiDir.get().asFile
        if (dst.exists()) dst.deleteRecursively()
        dst.mkdirs()

        listOf("styles.css", "extras.css", "renderer.js", "i18n.js", "player.js", "extras.js").forEach { name ->
            val f = src.resolve(name)
            if (f.exists()) f.copyTo(dst.resolve(name), overwrite = true)
        }

        val vendorSrc = src.resolve("vendor")
        if (vendorSrc.exists()) {
            vendorSrc.copyRecursively(dst.resolve("vendor"), overwrite = true)
        }

        val htmlFile = src.resolve("index.html")
        var html = htmlFile.readText(Charsets.UTF_8)
        html = html.replace(
            "<link rel=\"stylesheet\" href=\"extras.css\">",
            "<link rel=\"stylesheet\" href=\"extras.css\">\n  <link rel=\"stylesheet\" href=\"android-mobile.css\">"
        )
        html = html.replace(
            "<script src=\"vendor/liquid-glass.min.js\"></script>",
            "<script src=\"android-bridge.js\"></script>\n  <script src=\"vendor/liquid-glass.min.js\"></script>"
        )
        // Ensure viewport covers notched displays cleanly on Android
        html = html.replace(
            "content=\"width=device-width,initial-scale=1\"",
            "content=\"width=device-width,initial-scale=1,viewport-fit=cover\""
        )
        dst.resolve("index.html").writeText(html, Charsets.UTF_8)
    }
}

android {
    namespace = "com.teos.browser"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.teos.browser"
        minSdk = 26
        targetSdk = 35
        versionCode = 101
        versionName = "1.0.1"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(generatedUiAssets)
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Sign with debug key so the APK can be installed directly on Android devices
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

tasks.named("preBuild").configure {
    dependsOn(syncTeosUi)
}
