package io.github.jabaliov.quran

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/** يبقي التلاوة شغالة والشاشة مقفولة، ومعها أزرار في الإشعار وشاشة القفل والسماعة */
class Sound : Service() {
    private lateinit var media: MediaSession; private lateinit var cpu: PowerManager.WakeLock; private lateinit var wifi: WifiManager.WifiLock
    override fun onBind(i: Intent?): IBinder? = null
    override fun onCreate() {
        super.onCreate(); cpu = (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "quran:sound").apply { setReferenceCounted(false) }
        @Suppress("DEPRECATION") run { wifi = (applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager).createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "quran").apply { setReferenceCounted(false) } }
        media = MediaSession(this, "quran").apply { setCallback(object : MediaSession.Callback() { override fun onPlay() = say("play"); override fun onPause() = say("pause"); override fun onSkipToNext() = say("next"); override fun onSkipToPrevious() = say("prev"); override fun onStop() = say("pause") }); isActive = true }
        if (Build.VERSION.SDK_INT >= 26) getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(ID, "التلاوة الشغالة", NotificationManager.IMPORTANCE_LOW))
    }
    private fun say(s: String) { tell?.invoke(s) }
    override fun onStartCommand(i: Intent?, f: Int, n: Int): Int {
        i?.action?.let { say(it); if (it != "show") return START_NOT_STICKY }
        val on = i?.getBooleanExtra("on", true) ?: false; val t = i?.getStringExtra("t").orEmpty(); val w = i?.getStringExtra("w").orEmpty()
        media.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, t).putString(MediaMetadata.METADATA_KEY_ARTIST, w).build())
        media.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS).setState(if (on) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f).build())
        val note = note(t, w, on)
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(1, note)
        if (on) { cpu.acquire(6 * 3600_000L); wifi.acquire() } else { free(); @Suppress("DEPRECATION") if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_DETACH) else stopForeground(false) }
        return START_NOT_STICKY
    }
    private fun free() { if (cpu.isHeld) cpu.release(); if (wifi.isHeld) wifi.release() }
    private fun act(a: String, icon: Int, name: String) = Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this, icon), name, PendingIntent.getService(this, a.hashCode(), Intent(this, Sound::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE)).build()
    private fun note(t: String, w: String, on: Boolean): Notification {
        @Suppress("DEPRECATION") val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, ID) else Notification.Builder(this)
        return b.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(t).setContentText(w).setOngoing(on).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            .addAction(act("prev", android.R.drawable.ic_media_previous, "السابق")).addAction(if (on) act("pause", android.R.drawable.ic_media_pause, "وقّف") else act("play", android.R.drawable.ic_media_play, "شغّل")).addAction(act("next", android.R.drawable.ic_media_next, "التالي"))
            .setStyle(Notification.MediaStyle().setMediaSession(media.sessionToken).setShowActionsInCompactView(0, 1, 2)).build()
    }
    override fun onTaskRemoved(i: Intent?) { stopSelf() }
    override fun onDestroy() { free(); media.release(); getSystemService(NotificationManager::class.java).cancel(1); super.onDestroy() }
    companion object { private const val ID = "sound"; @Volatile var tell: ((String) -> Unit)? = null
        fun show(c: Context, t: String, w: String, on: Boolean) { val i = Intent(c, Sound::class.java).setAction("show").putExtra("t", t).putExtra("w", w).putExtra("on", on); runCatching { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i) } } }
}
