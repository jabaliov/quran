package io.github.jabaliov.quran

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.UiModeManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.speech.RecognizerIntent
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

/** غلاف خفيف للشاشة والتابلت والجوال: يفتح الواجهة من الإنترنت، فالجديد يوصل بدون إعادة تثبيت */
class MainActivity : Activity() {
    private lateinit var web: WebView; private lateinit var update: Update; private var phone: Phone? = null; private var files: ValueCallback<Array<Uri>>? = null
    @Volatile private var typing = false; @Volatile private var sound = false; private val pics = ConcurrentHashMap<String, ByteArray>()
    private val home: Uri = Uri.parse(BuildConfig.HOME)
    @Volatile private var tv = false; private val memo by lazy { getPreferences(MODE_PRIVATE) }
    // صناديق رخيصة ما تعرّف نفسها تلفازًا: نعرفها من غياب شاشة اللمس، أو من زر أوكي في الريموت
    private fun isTv() = memo.getBoolean("tv", false) || (getSystemService(UI_MODE_SERVICE) as UiModeManager).currentModeType == Configuration.UI_MODE_TYPE_TELEVISION || packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK) || !packageManager.hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN)

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state); tv = isTv(); web = WebView(this); web.setBackgroundColor(0)
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; setSupportZoom(false); allowFileAccess = false; allowContentAccess = true }
        web.isVerticalScrollBarEnabled = false; web.isHorizontalScrollBarEnabled = false; web.addJavascriptInterface(Bridge(), "QuranTV"); if (BuildConfig.INSPECT) WebView.setWebContentsDebuggingEnabled(true)
        update = Update(this) { _, e, n -> js("quranApp&&quranApp('$e',$n)") }; update.start(); Sound.tell = { s -> js("quranKey&&quranKey('$s')") }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { if (!r.isForMainFrame || ours(r.url)) return false; open(Intent(Intent.ACTION_VIEW, r.url)); return true }
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? { val id = r.url.lastPathSegment ?: return null; if (!ours(r.url) || !r.url.path.orEmpty().contains("/__pic/")) return null; val b = pics.remove(id) ?: return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream()); return WebResourceResponse("image/jpeg", null, b.inputStream()) }
            override fun onPageCommitVisible(v: WebView, url: String) = v.setBackgroundColor(getColor(R.color.night))
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { v.post { recreate() }; return true }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) say("ما فيه اتصال بالإنترنت", "تأكد من الشبكة ثم اضغط الزر.", BuildConfig.HOME to "جرّب مرة ثانية") }
        }
        web.webChromeClient = object : WebChromeClient() { override fun onShowFileChooser(v: WebView, c: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean { files?.onReceiveValue(null); files = c; return try { @Suppress("DEPRECATION") startActivityForResult(p.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true), FILES); true } catch (_: ActivityNotFoundException) { files = null; false } } }
        setContentView(web); if (tv) full(true) else { window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN); @Suppress("DEPRECATION") run { window.statusBarColor = getColor(R.color.night); window.navigationBarColor = getColor(R.color.night) } }; web.requestFocus()
        if (engine() in 1..87) say("جهازك يحتاج تحديثًا صغيرًا", "افتح المتجر وحدّث Android System WebView، ثم ارجع للتطبيق.", "https://play.google.com/store/apps/details?id=com.google.android.webview" to "افتح المتجر", BuildConfig.HOME to "كمّل بدونه") else web.loadUrl(link(intent) ?: BuildConfig.HOME)
    }
    private fun ours(u: Uri) = u.host == home.host && u.path.orEmpty().startsWith(home.path.orEmpty())
    @Suppress("DEPRECATION") private fun full(on: Boolean) { web.systemUiVisibility = if (on) View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_FULLSCREEN else 0 }
    private fun js(s: String) = web.post { web.evaluateJavascript("window.$s", null) }
    private fun engine(): Int = Regex("Chrome/(\\d+)").find(web.settings.userAgentString)?.groupValues?.get(1)?.toInt() ?: 0
    private fun link(i: Intent?): String? = i?.data?.takeIf { i.action == Intent.ACTION_VIEW && ours(it) }?.toString()
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); link(i)?.let { web.loadUrl(it) } }
    private fun say(title: String, text: String, vararg links: Pair<String, String>) = web.loadDataWithBaseURL(null, """<html dir="rtl"><meta name="viewport" content="width=device-width"><body style="margin:0;padding:20px;box-sizing:border-box;background:#121B3D;color:#F3ECDC;font:20px sans-serif;display:grid;place-content:center;height:100vh;text-align:center"><style>a{display:inline-block;margin:8px;background:#1F2B58;color:#F3ECDC;padding:14px 30px;border-radius:6px;text-decoration:none}a:focus{outline:0;background:#E2C58B;color:#1B1A14}</style><h1>$title</h1><p>$text</p><p>${links.mapIndexed { i, (u, l) -> "<a ${if (i == 0) "autofocus" else ""} href=${JSONObject.quote(u)}>$l</a>" }.joinToString("")}</p></body></html>""", "text/html", "utf-8", null)
    private fun open(i: Intent) = try { startActivity(i); true } catch (_: ActivityNotFoundException) { false }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) web.evaluateJavascript("window.quranBack?(quranBack(),true):false") { if (it != "true") finish() }; return true }
        if (!tv && e.keyCode == KeyEvent.KEYCODE_DPAD_CENTER) { tv = true; memo.edit().putBoolean("tv", true).apply(); full(true); js("quranTV&&quranTV()") }
        if (typing && tv && (e.keyCode == KeyEvent.KEYCODE_DPAD_CENTER || e.keyCode == KeyEvent.KEYCODE_ENTER)) { if (e.action == KeyEvent.ACTION_UP) web.evaluateJavascript("window.quranEdit&&quranEdit()") { web.postDelayed({ @Suppress("DEPRECATION") if (typing) (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).showSoftInput(web, InputMethodManager.SHOW_FORCED) }, 80) }; return true }
        val key = when (e.keyCode) { KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> "toggle"; KeyEvent.KEYCODE_MEDIA_PLAY -> "play"; KeyEvent.KEYCODE_MEDIA_PAUSE, KeyEvent.KEYCODE_MEDIA_STOP -> "pause"; KeyEvent.KEYCODE_MEDIA_NEXT, KeyEvent.KEYCODE_CHANNEL_UP -> "next"; KeyEvent.KEYCODE_MEDIA_PREVIOUS, KeyEvent.KEYCODE_CHANNEL_DOWN -> "prev"; KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> "forward"; KeyEvent.KEYCODE_MEDIA_REWIND -> "rewind"; else -> null }
        if (key != null) { if (e.action == KeyEvent.ACTION_DOWN) js("quranKey&&quranKey('$key')"); return true }
        return super.dispatchKeyEvent(e)
    }
    @Deprecated("واجهة قديمة تكفينا بدون مكتبات")
    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        super.onActivityResult(code, result, data)
        if (code == FILES) { val c = data?.clipData; files?.onReceiveValue(if (result != RESULT_OK) null else if (c != null) Array(c.itemCount) { c.getItemAt(it).uri } else data?.data?.let { arrayOf(it) }); files = null; return }
        val text = data?.takeIf { code == LISTEN && result == RESULT_OK }?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() ?: return; js("quranHeard&&quranHeard(${JSONObject.quote(text)})")
    }
    private fun voice() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA").putExtra(RecognizerIntent.EXTRA_PROMPT, "قل اسم السورة أو القارئ")
    // التلاوة تكمّل إذا قفل الجوال أو فتح تطبيقًا ثانيًا. وإذا ما فيه تلاوة، نوقف الصفحة عشان البطارية
    // وعلى التلفاز نوقفها إذا طلع لتطبيق ثاني، عشان ما يتداخل صوتان
    private var away = false
    override fun onPause() { away = true; web.evaluateJavascript("dispatchEvent(new Event('quranpause'));${if (tv) "window.quranKey&&quranKey('pause')" else ""}") { if (away && (tv || !sound)) web.onPause() }; super.onPause() }
    override fun onResume() { away = false; super.onResume(); web.onResume(); web.requestFocus(); web.evaluateJavascript("window.quranWake&&quranWake()", null); update.back() }
    override fun onDestroy() { Sound.tell = null; stopService(Intent(this, Sound::class.java)); phone?.stop(); update.stop(); web.destroy(); super.onDestroy() }

    inner class Bridge {
        @JavascriptInterface fun tv(): Boolean = tv
        @JavascriptInterface fun exit() = runOnUiThread { runCatching { stopLockTask() }; finish() }
        /** تثبيت الشاشة من النظام: يمنع زر البيت، والنظام نفسه يسأل صاحب الجهاز أول مرة */
        @JavascriptInterface fun pin(on: Boolean) = runOnUiThread { runCatching { if (on) startLockTask() else stopLockTask() } }
        @JavascriptInterface fun awake(on: Boolean) = runOnUiThread { if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        @JavascriptInterface fun full(on: Boolean) = runOnUiThread { if (!tv) this@MainActivity.full(on) }
        @JavascriptInterface fun playing(t: String, w: String, on: Boolean) = runOnUiThread { if (on && Build.VERSION.SDK_INT >= 33 && !tv && !asked && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) { asked = true; requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 3) }; if (on || sound) Sound.show(this@MainActivity, t.take(200), w.take(200), on); sound = on }
        @JavascriptInterface fun share(t: String) = runOnUiThread { open(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), "شارك التلاوة")) }
        @JavascriptInterface fun canListen(): Boolean = voice().resolveActivity(packageManager) != null
        @Suppress("DEPRECATION") @JavascriptInterface fun listen() = runOnUiThread { try { startActivityForResult(voice(), LISTEN) } catch (_: ActivityNotFoundException) { } }
        @JavascriptInterface fun typing(on: Boolean) { typing = on }
        @JavascriptInterface @Synchronized fun phone(token: String): String {
            if (!tv || !Regex("[a-f0-9]{32}").matches(token)) return ""; if (phone?.token == token) return phone?.address ?: ""; phone?.stop(); val page = assets.open("phone.html").readBytes().decodeToString().replace("@NAME@", getString(R.string.app_name)).replace("@INK@", "#121B3D")
            phone = runCatching { Phone(8868, page.toByteArray(), token, { b -> if (pics.size < 12) { val id = "${System.nanoTime()}"; pics[id] = b; js("quranPic&&quranPic('$id')") } }) { t -> js("quranPhone&&quranPhone(${JSONObject.quote(t)})") } }.getOrNull(); return phone?.address ?: ""
        }
        @JavascriptInterface fun update() = runOnUiThread { update.get("quran", "quran.apk", packageName) }
        @JavascriptInterface fun version(): String = BuildConfig.VERSION_NAME
        /** يسأل صفحة القناة في يوتيوب عن رقم بثها الحالي */
        @JavascriptInterface fun live(ch: String) { if (!Regex("UC[\\w-]{22}").matches(ch)) return; kotlin.concurrent.thread { val id = runCatching {
            val c = (java.net.URL("https://www.youtube.com/channel/$ch/live").openConnection() as java.net.HttpURLConnection).apply { connectTimeout = 6000; readTimeout = 8000; setRequestProperty("User-Agent", "Mozilla/5.0"); setRequestProperty("Accept-Language", "ar") }
            val t = c.inputStream.bufferedReader().use { it.readText() }; if ("\"isLive\":true" in t) Regex("rel=\"canonical\" href=\"https://www\\.youtube\\.com/watch\\?v=([\\w-]{11})\"").find(t)?.groupValues?.get(1) else null }.getOrNull() ?: ""; js("quranLive&&quranLive('$ch','$id')") } }
    }
    private var asked = false
    private companion object { const val LISTEN = 7; const val FILES = 8 }
}
