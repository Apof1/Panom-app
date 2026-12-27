package expo.modules.panom

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * What stands at an address on the web. Java by itself waits without end; this gives up on a server that does not answer, sends
 * more than most bytes, or only drips. patience: for one answer, in milliseconds; the whole may take three times as long.
 * The largest that is asked for are photos of 960 pixels, a few megabytes at worst.
 */
fun fetchBytes(address: String, patience: Int = 12000, most: Int = 8 shl 20): ByteArray {
  val line = URL(address).openConnection()
  line.connectTimeout = minOf(8000, patience)
  line.readTimeout = patience
  val start = System.nanoTime()
  try {
    return line.getInputStream().use { from ->
      val all = ByteArrayOutputStream()
      val part = ByteArray(16384)
      var n = from.read(part)
      while (n >= 0) {
        all.write(part, 0, n)
        check(all.size() <= most && System.nanoTime() - start < 3_000_000L * patience) { "Too much, or too slow" }
        n = from.read(part)
      }
      all.toByteArray()
    }
  } finally {
    // Closes the line after an error page too, whose stream was never handed out
    (line as? HttpURLConnection)?.disconnect()
  }
}

/** Read no larger than it takes to be shown max pixels wide or high: a small file may hold an enormous picture. Null: it is none */
fun decodeFor(data: ByteArray, max: Int): Bitmap? {
  val how = BitmapFactory.Options().apply { inJustDecodeBounds = true }
  BitmapFactory.decodeByteArray(data, 0, data.size, how)
  how.inSampleSize = Integer.highestOneBit(maxOf(1, maxOf(how.outWidth, how.outHeight) / max))
  how.inJustDecodeBounds = false
  return BitmapFactory.decodeByteArray(data, 0, data.size, how)
}
