import groovy.json.JsonSlurper
import java.net.URI
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
val v = (JsonSlurper().parse(rootDir.resolve("../package.json")) as Map<*, *>)["version"].toString()
android {
    namespace = "io.github.jabaliov.quran"; compileSdk = 34
    defaultConfig {
        applicationId = "io.github.jabaliov.quran"; minSdk = 23; targetSdk = 34
        versionName = v; versionCode = v.split(".").fold(0) { a, p -> a * 100 + p.toInt() }
        resValue("string", "app_name", "قرآن"); resValue("color", "night", "#121B3D")
        // للتجربة فقط: يسمح بفحص الواجهة من الكمبيوتر
        manifestPlaceholders["clear"] = (findProperty("inspect") != null).toString(); buildConfigField("boolean", "INSPECT", (findProperty("inspect") != null).toString())
        val home = (findProperty("home") ?: "https://jabaliov.github.io/quran/").toString(); buildConfigField("String", "HOME", "\"$home\"")
        URI(home).let { manifestPlaceholders["linkHost"] = it.host; manifestPlaceholders["linkPath"] = it.path }
    }
    buildFeatures.buildConfig = true
    val store = System.getenv("FONOON_KEYSTORE")
    if (store != null) signingConfigs.create("release") { storeFile = file(store); storeType = "PKCS12"; keyAlias = "fonoon"; storePassword = System.getenv("FONOON_KEYSTORE_PASSWORD"); keyPassword = storePassword }
    buildTypes.getByName("release") { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "keep.pro"); signingConfig = signingConfigs.findByName("release") }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions.jvmTarget = "17"
}
