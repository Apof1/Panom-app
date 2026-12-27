package expo.modules.panom

import android.content.Context
import android.graphics.Canvas
import android.graphics.Picture
import android.graphics.Typeface
import android.os.SystemClock
import android.util.LruCache
import com.caverock.androidsvg.SVG
import com.caverock.androidsvg.SVGExternalFileResolver
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.util.concurrent.Executors

/**
 * Shows a drawing of JavaScript, or several in turn, as a single view: the same text as on the home screen, read
 * away from the screen's thread. As separate views the first page of the gallery alone was about 400 pieces.
 */
class SvgView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private var wanted: List<String> = emptyList()
  private var pictures: List<Picture> = emptyList()
  private val step = Runnable { invalidate() }

  /** Milliseconds per drawing; 0 stands still */
  var every = 0
    set(value) {
      field = value
      invalidate()
    }

  init {
    setWillNotDraw(false)
  }

  fun show(frames: List<String>) {
    if (frames == wanted) return
    wanted = frames
    val known = frames.mapNotNull { cache.get(it) }
    if (known.size == frames.size) {
      put(known)
      return
    }
    reader.execute {
      val made = frames.mapNotNull { cache.get(it) ?: read(it)?.also { picture -> cache.put(it, picture) } }
      // The old drawing stays until the new one is ready, so nothing flickers
      post { if (wanted === frames) put(made) }
    }
  }

  private fun put(list: List<Picture>) {
    pictures = list
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    removeCallbacks(step)
    if (pictures.isEmpty()) return
    // One clock for all: a page full of icons moves in the same frame instead of redrawing the screen for each
    val now = SystemClock.uptimeMillis()
    val moving = every > 0 && pictures.size > 1
    val picture = pictures[if (moving) (now / every % pictures.size).toInt() else 0]
    canvas.save()
    canvas.scale(width / picture.width.toFloat(), height / picture.height.toFloat())
    canvas.drawPicture(picture)
    canvas.restore()
    // Asked for from here, so a view that is scrolled away stops by itself
    if (moving) postDelayed(step, every - now % every)
  }

  companion object {
    private val reader = Executors.newFixedThreadPool(2)
    // Counted by the length of the text: a photo inside a drawing weighs as much as hundreds of plain ones
    private val cache = object : LruCache<String, Picture>(12_000_000) {
      override fun sizeOf(key: String, value: Picture) = key.length
    }

    init {
      // As in the widget library: "android-x" asks for the system family x
      SVG.registerExternalFileResolver(object : SVGExternalFileResolver() {
        override fun resolveFont(fontFamily: String, fontWeight: Int, fontStyle: String): Typeface? =
          if (fontFamily.startsWith("android-")) Typeface.create(fontFamily.substring(8), if (fontWeight > 500) Typeface.BOLD else Typeface.NORMAL) else null
      })
    }

    private fun read(text: String): Picture? = try {
      SVG.getFromString(text).renderToPicture()
    } catch (e: Exception) {
      null
    }
  }
}
