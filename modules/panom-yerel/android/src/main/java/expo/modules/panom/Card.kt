package expo.modules.panom

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import java.io.ByteArrayOutputStream
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.Socket
import java.net.SocketTimeoutException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit

/** For the connection, and once more for the answer */
private const val ANSWER_MS = 1500L
/** Android asks for a name.local over IPv6 first and waits two seconds before it tries IPv4, the only one these cards speak */
private const val NAME_MS = 4500L
private const val KNOWN_MS = 3600_000L
private const val MOST = 4096

private val GAP = Regex("\r?\n\r?\n")
private val FINE = Regex("^HTTP/1\\.[01] 2\\d\\d[ \r\n]")
private val LENGTH = Regex("(?im)^content-length:[ \t]*(\\d{1,9})[ \t]*$")

/** Where a name was last found and when, so that a button does not wait for the search */
private val known = ConcurrentHashMap<String, Pair<InetAddress, Long>>()
/** On which connection: when the router restarts, two cards may swap addresses, and the wrong relay would switch */
private var knownOn: Network? = null

/** Why there is no answer, in the words devre.ts knows: wifi, ad (no such name), uzak (not at home), baska (another network), yok (no one there), sessiz (there, but silent), bozuk (not an answer) */
class NoAnswer(val why: String) : Exception(why)

/** 10/8, 172.16/12 and 192.168/16: they lead nowhere outside a home */
fun atHome(at: InetAddress) = at is Inet4Address && at.isSiteLocalAddress

/**
 * One question to a card at home: the owner's own ESP32, or a lamp. Plain HTTP over a bare socket, so the app as a whole keeps refusing
 * unencrypted traffic. The address was typed by hand and the answer may come from anyone: only to a private IPv4 address, once (a relay
 * must not switch twice), no redirects, a short wait, a short answer. Nothing in it tells who asks.
 * find, open and near are the phone's; the test brings its own, and its own patience. near: is it on the network the phone is on
 */
class Way(private val find: (String) -> Array<InetAddress>, private val open: () -> Socket, private val near: (InetAddress) -> Boolean, private val home: (InetAddress) -> Boolean = ::atHome, private val nameMs: Long = NAME_MS, private val knownMs: Long = KNOWN_MS) {
  /** body: posted, else it only asks */
  fun ask(host: String, port: Int, path: String, body: String?): String {
    val old = known.remove(host)
    val fresh = old?.takeIf { System.nanoTime() - it.second < knownMs * 1_000_000 }
    var at = fresh?.first ?: try {
      look(host)
    } catch (e: NoAnswer) {
      // The search goes out once, over the air, and gets lost easily: then it is still where it was
      if (old == null || e.why != "ad") throw e
      old.first
    }
    val socket = try {
      reach(at, port)
    } catch (e: NoAnswer) {
      // The router may have given it another address since. Nothing was sent yet
      if (fresh == null) throw e
      at = look(host)
      if (at == fresh.first) throw e
      reach(at, port)
    }
    val text = socket.use { talk(it, if (port == 80) host else "$host:$port", path, body) }
    known[host] = Pair(at, fresh?.second?.takeIf { at == fresh.first } ?: System.nanoTime())
    return text
  }

  private fun look(host: String): InetAddress {
    val search = FutureTask { find(host) }
    Thread(search).start()
    val all = try { search.get(nameMs, TimeUnit.MILLISECONDS) } catch (e: Exception) { throw NoAnswer("ad") }
    return all.firstOrNull(home) ?: throw NoAnswer("uzak")
  }

  private fun reach(at: InetAddress, port: Int): Socket {
    val socket = open()
    try {
      socket.connect(InetSocketAddress(at, port), ANSWER_MS.toInt())
      // What counts is who is really at the other end
      if (!home(socket.inetAddress)) throw NoAnswer("uzak")
      return socket
    } catch (e: Exception) {
      socket.close()
      throw e as? NoAnswer ?: NoAnswer(if (near(at)) "yok" else "baska")
    }
  }

  private fun talk(socket: Socket, host: String, path: String, body: String?): String {
    val until = System.nanoTime() + ANSWER_MS * 1_000_000
    val all = ByteArrayOutputStream()
    var start = -1
    var length = -1
    try {
      val data = body?.toByteArray() ?: ByteArray(0)
      // 1.0: then the answer comes in one piece, not in chunks
      val head = "${if (body == null) "GET" else "POST"} $path HTTP/1.0\r\nHost: $host\r\n" +
        if (body == null) "\r\n" else "Content-Type: application/${if (body.startsWith("{")) "json" else "x-www-form-urlencoded"}\r\nContent-Length: ${data.size}\r\n\r\n"
      socket.getOutputStream().write(head.toByteArray() + data)
      val from = socket.getInputStream()
      val part = ByteArray(1024)
      while (start < 0 || length < 0 || all.size() < start + length) {
        val left = (until - System.nanoTime()) / 1_000_000
        if (left < 1) throw SocketTimeoutException()
        socket.soTimeout = left.toInt()
        val n = from.read(part)
        if (n < 0) break
        all.write(part, 0, n)
        if (all.size() > MOST) throw NoAnswer("bozuk")
        if (start >= 0) continue
        // One character per byte, so that lengths stay true
        val text = all.toString("ISO-8859-1")
        start = (GAP.find(text) ?: continue).range.last + 1
        if (!FINE.containsMatchIn(text)) throw NoAnswer("bozuk")
        length = LENGTH.find(text.substring(0, start))?.groupValues?.get(1)?.toInt() ?: -1
      }
    } catch (e: java.io.IOException) {
      throw NoAnswer("sessiz")
    }
    val came = all.size() - start
    if (start < 0 || came < length) throw NoAnswer(if (all.size() == 0) "sessiz" else "bozuk")
    return String(all.toByteArray(), start, if (length < 0) came else length, Charsets.UTF_8)
  }
}

private fun wifiOf(context: Context): Way {
  val all = context.getSystemService(ConnectivityManager::class.java)
  // A VPN over Wi-Fi counts as Wi-Fi too, but it does not lead home
  val net = all.allNetworks.firstOrNull { n -> all.getNetworkCapabilities(n)?.run { hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !hasTransport(NetworkCapabilities.TRANSPORT_VPN) } == true } ?: throw NoAnswer("wifi")
  synchronized(known) {
    if (net != knownOn) known.clear()
    knownOn = net
  }
  val routes = all.getLinkProperties(net)?.routes.orEmpty()
  return Way({ net.getAllByName(it) }, { Socket(Proxy.NO_PROXY).also { s -> net.bindSocket(s) } }, { at -> routes.isEmpty() || routes.any { it.gateway?.isAnyLocalAddress != false && it.matches(at) } })
}

/**
 * text: the answer; why: the reason if there is none, else empty. Without Wi-Fi nothing is sent at all.
 * While the app targets Android 16 this needs no permission of its own. From 37 on: ACCESS_LOCAL_NETWORK, in the manifest and asked for on screen; without it every question ends as "yok"
 */
fun askCard(context: Context, host: String, port: Int, path: String, body: String?): Map<String, String> = try {
  mapOf("text" to wifiOf(context).ask(host, port, path, body), "why" to "")
} catch (e: Exception) {
  mapOf("text" to "", "why" to ((e as? NoAnswer)?.why ?: "yok"))
}
