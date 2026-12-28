package io.github.jabaliov.quran

import java.io.InputStream
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.Executors

/** صفحة صغيرة يفتحها الجوال على نفس الشبكة عشان يكتب بدل الريموت. تشتغل طول ما التطبيق مفتوح، وما تقبل إلا جوال مسح الرمز */
class Phone(port: Int, private val page: ByteArray, val token: String, private val pic: (ByteArray) -> Unit, private val got: (String) -> Unit) {
    private val server = listOf(port, 0).firstNotNullOf { runCatching { ServerSocket().apply { reuseAddress = true; bind(java.net.InetSocketAddress(it)) } }.getOrNull() }
    private val pool = Executors.newFixedThreadPool(3)
    init { pool.execute { while (!server.isClosed) { val s = runCatching { server.accept() }.getOrNull() ?: break; runCatching { pool.execute { runCatching { s.use(::serve) } } } } } }
    val address: String? get() = ip()?.let { "http://$it:${server.localPort}/" }
    fun stop() { runCatching { server.close() }; pool.shutdownNow() }

    private fun line(i: InputStream): String { val b = StringBuilder(); while (true) { val c = i.read(); if (c < 0 || c == 10) return b.toString().trimEnd('\r'); if (b.length < 4096) b.append(c.toChar()) } }
    private fun serve(s: Socket) {
        s.soTimeout = 8000; val i = s.getInputStream().buffered(); val first = line(i).split(" "); var n = 0; var key = ""
        for (k in 0 until 60) { val h = line(i); if (h.isEmpty()) break; val v = h.substringAfter(':').trim(); when (h.substringBefore(':').lowercase()) { "content-length" -> n = v.toIntOrNull() ?: 0; "x-key" -> key = v } }
        val path = first.getOrNull(1)?.substringBefore('?')
        when {
            first[0] == "GET" && path == "/" -> out(s, "200 OK", page)
            first[0] == "POST" && path == "/send" && n in 1..8192 && java.security.MessageDigest.isEqual(key.toByteArray(), token.toByteArray()) -> {
                val b = ByteArray(n); var at = 0; while (at < n) { val r = i.read(b, at, n - at); if (r < 0) return; at += r }
                got(String(b)); out(s, "204 No Content", ByteArray(0))
            }
            // صورة للشاشة: الجوال يصغّرها قبل ما يرسلها
            first[0] == "POST" && path == "/pic" && n in 100..4_000_000 && java.security.MessageDigest.isEqual(key.toByteArray(), token.toByteArray()) -> {
                s.soTimeout = 30000; val b = ByteArray(n); var at = 0; while (at < n) { val r = i.read(b, at, n - at); if (r < 0) return; at += r }
                if (b[0] == 0xFF.toByte() && b[1] == 0xD8.toByte()) { pic(b); out(s, "204 No Content", ByteArray(0)) } else out(s, "415 Unsupported Media Type", ByteArray(0))
            }
            else -> out(s, if (first[0] == "POST") "403 Forbidden" else "404 Not Found", ByteArray(0))
        }
    }
    private fun out(s: Socket, code: String, b: ByteArray) { s.getOutputStream().apply { write("HTTP/1.1 $code\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: ${b.size}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\nConnection: close\r\n\r\n".toByteArray()); write(b); flush() } }
    private fun ip(): String? = runCatching {
        NetworkInterface.getNetworkInterfaces().toList().filter { it.isUp && !it.isLoopback && !it.isPointToPoint }.sortedBy { if (Regex("^(eth|wlan)").containsMatchIn(it.name)) 0 else 1 }
            .flatMap { it.inetAddresses.toList() }.firstOrNull { it is Inet4Address && it.isSiteLocalAddress }?.hostAddress
    }.getOrNull()
}
