plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.teos.browser"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.teos.browser"
        minSdk = 26
        targetSdk = 35
        versionCode = 6
        versionName = "0.6.0"
    }

    buildTypes {
        release { isMinifyEnabled = false }
    }
}
