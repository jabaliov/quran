package io.github.jabaliov.quran

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/** يحدّث التطبيق نفسه بضغطة. ما يقبل إلا ملفنا، وموقّعًا بنفس توقيعه */
class Update(private val a: Activity, private val tell: (String, String, Int) -> Unit) {
    private val busy = AtomicBoolean(false); private var now = ""; private var after: Triple<String, String, String>? = null
    private fun info(pkg: String): PackageInfo? = runCatching { a.packageManager.getPackageInfo(pkg, 0) }.getOrNull()
    /** نسخة التطبيق المثبت، أو فاضي */
    fun version(pkg: String): String = if (OURS.matches(pkg)) info(pkg)?.versionName ?: "" else ""
    fun open(pkg: String): Boolean { if (!OURS.matches(pkg)) return false; val m = a.packageManager; val i = m.getLeanbackLaunchIntentForPackage(pkg) ?: m.getLaunchIntentForPackage(pkg) ?: return false; return runCatching { a.startActivity(i) }.isSuccess }

    fun get(repo: String, file: String, pkg: String) {
        if (!REPO.matches(repo) || !FILE.matches(file) || !OURS.matches(pkg)) return tell(pkg, "fail", 0)
        // النظام يطلب السماح مرة وحدة. نفتح له مكانه، ونكمّل لحالنا لما يرجع
        if (Build.VERSION.SDK_INT >= 26 && !a.packageManager.canRequestPackageInstalls() && after?.third != pkg) {
            after = Triple(repo, file, pkg); val me = Uri.parse("package:${a.packageName}")
            if (listOf(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, me), Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES)).any { runCatching { a.startActivity(it) }.isSuccess }) return tell(pkg, "allow", 0)
        }
        after = null; if (!busy.compareAndSet(false, true)) return; now = pkg; tell(pkg, "load", 0)
        thread { try {
            val f = File(a.cacheDir, "app.apk"); val c = (URL("https://github.com/jabaliov/$repo/releases/latest/download/$file").openConnection() as HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 30000 }
            if (c.responseCode != 200) error("${c.responseCode}"); val all = c.contentLength.toLong(); var n = 0L; var said = 0
            c.inputStream.use { i -> f.outputStream().use { o -> val b = ByteArray(65536); while (true) { val r = i.read(b); if (r < 0) break; o.write(b, 0, r); n += r; val p = if (all > 0) (n * 100 / all).toInt() else 0; if (p != said) { said = p; tell(pkg, "load", p) } } } }
            if (all > 0 && n != all) error("short"); if (!same(f, pkg)) error("wrong file"); tell(pkg, "ask", 0); commit(f, pkg)
        } catch (_: Exception) { tell(pkg, "fail", 0) } finally { busy.set(false) } }
    }
    @Suppress("DEPRECATION")
    private fun signers(p: PackageInfo?): Set<String> = p?.let { if (Build.VERSION.SDK_INT >= 28) it.signingInfo?.apkContentsSigners else it.signatures }?.map { it.toCharsString() }?.toSet() ?: emptySet()
    @Suppress("DEPRECATION")
    private fun same(f: File, pkg: String): Boolean { val m = a.packageManager; val k = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
        val x = m.getPackageArchiveInfo(f.path, k) ?: return false; if (x.packageName != pkg) return false; val s = signers(x)
        // أنظمة قديمة ما تقرأ توقيع ملف قبل تثبيته. النظام نفسه يرفض التحديث بتوقيع غير توقيعنا
        return if (s.isEmpty()) Build.VERSION.SDK_INT < 30 else s == signers(m.getPackageInfo(a.packageName, k)) }
    private fun commit(f: File, pkg: String) {
        val pi = a.packageManager.packageInstaller; val o = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply { setAppPackageName(pkg); if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED) }
        pi.openSession(pi.createSession(o)).use { s ->
            s.openWrite("app", 0, f.length()).use { w -> f.inputStream().use { it.copyTo(w) }; s.fsync(w) }
            s.commit(PendingIntent.getBroadcast(a, 1, Intent(done).setPackage(a.packageName), PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0).intentSender)
        }
    }
    private val done = "${a.packageName}.INSTALLED"
    private val got = object : BroadcastReceiver() { override fun onReceive(x: Context, i: Intent) { when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1)) {
        PackageInstaller.STATUS_PENDING_USER_ACTION -> { @Suppress("DEPRECATION") val ask = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT); if (ask == null || runCatching { a.startActivity(ask) }.isFailure) tell(now, "fail", 0) }
        PackageInstaller.STATUS_SUCCESS -> tell(now, "done", 0); PackageInstaller.STATUS_FAILURE_ABORTED -> tell(now, "no", 0); else -> tell(now, "fail", 0)
    } } }
    fun start() { val f = IntentFilter(done); if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(got, f, Context.RECEIVER_NOT_EXPORTED) else @Suppress("UnspecifiedRegisterReceiverFlag") a.registerReceiver(got, f, null, null); File(a.cacheDir, "app.apk").delete() }
    fun stop() { runCatching { a.unregisterReceiver(got) } }
    /** رجع من صفحة السماح */
    fun back() { val (r, f, p) = after ?: return; if (Build.VERSION.SDK_INT >= 26 && a.packageManager.canRequestPackageInstalls()) get(r, f, p) else { after = null; tell(p, "no", 0) } }
    private companion object { val REPO = Regex("quran"); val FILE = Regex("quran\\.apk"); val OURS = Regex("io\\.github\\.jabaliov\\.quran") }
}
