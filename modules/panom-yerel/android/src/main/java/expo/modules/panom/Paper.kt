package expo.modules.panom

import android.animation.ValueAnimator
import android.app.WallpaperColors
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Point
import android.graphics.Shader
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.SystemClock
import android.service.wallpaper.WallpaperService
import android.util.Log
import android.view.Display
import android.view.SurfaceHolder
import com.caverock.androidsvg.SVG
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors

/** The old sky takes this long to turn into the new one, in milliseconds */
private const val FADE = 600f

/** Draws and fades, one after the other, away from the screen's thread */
private val painter = Executors.newSingleThreadExecutor()

/** The skies that are up: home screen, lock screen, the phone's own preview */
private val skies = CopyOnWriteArrayList<Paper.Sky>()

private fun memoryOf(context: Context) = context.getSharedPreferences("panom.gok", Context.MODE_PRIVATE)

/** The last picture; null before the first, or when some cleaner took it away */
private fun newest(context: Context): File? = memoryOf(context).getString("resim", null)?.let { File(context.noBackupFilesDir, it) }?.takeIf { it.exists() }

/** One that cannot be read, cut off when the phone went out, is thrown away: a new one is asked for */
private fun read(file: File): Bitmap? = runCatching { file.inputStream().use { BitmapFactory.decodeStream(it) } }.getOrNull() ?: null.also { file.delete() }

/** A clear day, the colour that says most first */
private val CLEAR = listOf(0xFF3B86AA.toInt(), 0xFF1C6493.toInt(), 0xFF67A6B7.toInt())

/** The three colours of the last sky */
private fun coloursOf(context: Context): List<Int> =
  runCatching { memoryOf(context).getString("renk", null)!!.split(",").map { Color.parseColor(it) }.also { check(it.size == 3) } }.getOrDefault(CLEAR)

/** The same, for what wears the colours of the wallpaper; null if another one stands on the home screen */
internal fun skyColours(context: Context): List<Int>? =
  if (runCatching { WallpaperManager.getInstance(context).wallpaperInfo?.component == ComponentName(context, Paper::class.java) }.getOrDefault(false)) coloursOf(context) else null

/** The home screen as it was last seen, in pixels; before that the screen, upright */
private fun sizeOf(context: Context): Point {
  val memory = memoryOf(context)
  if (memory.contains("en")) return Point(memory.getInt("en", 0), memory.getInt("boy", 0))
  val screen = Point()
  @Suppress("DEPRECATION") // The new way needs a window
  (context.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager).getDisplay(Display.DEFAULT_DISPLAY).getRealSize(screen)
  return Point(minOf(screen.x, screen.y), maxOf(screen.x, screen.y))
}

/** Has the owner chosen this wallpaper, for the home screen or the lock screen? */
private fun isChosen(context: Context): Boolean = runCatching {
  val manager = WallpaperManager.getInstance(context)
  val now = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) listOf(manager.wallpaperInfo) else listOf(manager.getWallpaperInfo(WallpaperManager.FLAG_SYSTEM), manager.getWallpaperInfo(WallpaperManager.FLAG_LOCK))
  now.any { it?.component == ComponentName(context, Paper::class.java) }
}.getOrDefault(false)

/** on: is it in use; also while a sky waits for its very first picture, chosen in the phone's own list. key: which sky the last picture shows, "" without one */
internal fun paperNow(context: Context): Map<String, Any> {
  val none = newest(context) == null
  val size = sizeOf(context)
  return mapOf(
    "on" to (skies.any { none || !it.isPreview } || isChosen(context)),
    "key" to if (none) "" else memoryOf(context).getString("anahtar", "")!!,
    "width" to size.x,
    "height" to size.y,
  )
}

/** Android's own confirmation for this wallpaper, else its list of live wallpapers. False: the phone has neither */
internal fun choosePaper(context: Context): Boolean = listOf(
  Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(context, Paper::class.java)),
  Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER),
).any { runCatching { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess }

private fun render(svg: String): Bitmap {
  val drawing = SVG.getFromString(svg)
  val picture = Bitmap.createBitmap(drawing.documentWidth.toInt(), drawing.documentHeight.toInt(), Bitmap.Config.ARGB_8888)
  // Over a whole screen a soft gradient would show its steps
  drawing.renderToCanvas(object : Canvas(picture) {
    override fun drawPath(path: Path, paint: Paint) = super.drawPath(path, paint.also { it.isDither = true })
  })
  return picture
}

/**
 * A new sky from JavaScript, in pixels of the screen: drawn once and kept as a picture, so the service has it at once after the
 * phone has stopped it. colours change only with the mood of the day: then the widgets that wear them are drawn anew.
 */
internal fun keepPaper(context: Context, svg: String, key: String, colours: String, done: () -> Unit) = painter.execute {
  try {
    val memory = memoryOf(context)
    val file = File(context.noBackupFilesDir, "gok-${System.currentTimeMillis()}")
    val picture = render(svg)
    // Without loss: JPEG, at any quality, takes the dithering away and the sky shows its steps. WebP is written three times as fast as PNG
    val (form, effort) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) Bitmap.CompressFormat.WEBP_LOSSLESS to 0 else Bitmap.CompressFormat.PNG to 100
    check(file.outputStream().use { picture.compress(form, effort, it) })
    picture.recycle()
    val turned = colours != memory.getString("renk", null)
    // Only now: a half-written picture is never the newest
    memory.edit().putString("resim", file.name).putString("anahtar", key).putString("renk", colours).commit()
    skies.forEach { it.renew() }
    if (turned) comparePaint(context)
    // One may still stand on a hidden screen: it is needed when that comes back
    val needed = skies.mapNotNull { it.shown } + file
    context.noBackupFilesDir.listFiles { x -> x.name.startsWith("gok-") && x !in needed }?.forEach { it.delete() }
  } catch (e: Throwable) {
    // No room for it, in memory or on the phone: the old sky stays, the next wake tries again
    Log.e("Panom", "sky", e)
  } finally {
    done()
  }
}

/** Fills the surface with the picture, whatever its shape */
private fun cover(canvas: Canvas, picture: Bitmap, alpha: Int) {
  val k = maxOf(canvas.width / picture.width.toFloat(), canvas.height / picture.height.toFloat())
  val place = Matrix().apply {
    setScale(k, k)
    postTranslate((canvas.width - picture.width * k) / 2, (canvas.height - picture.height * k) / 2)
  }
  canvas.drawBitmap(picture, place, Paint(Paint.FILTER_BITMAP_FLAG).also { it.alpha = alpha })
}

/** Dark above, light at the horizon */
private fun plain(canvas: Canvas, colours: List<Int>) {
  val paint = Paint(Paint.DITHER_FLAG)
  paint.shader = LinearGradient(0f, 0f, 0f, canvas.height.toFloat(), colours.sortedBy { Color.luminance(it) }.toIntArray(), null, Shader.TileMode.CLAMP)
  canvas.drawPaint(paint)
}

/**
 * The real sky as the phone's wallpaper. JavaScript hands over a picture when a widget wakes anyway (src/core/kagit.ts); here
 * nothing runs by itself: no clock, no sensor. The surface keeps what was drawn on it, so the way home costs nothing. Only when
 * a newer picture waits does the old one turn into it, once.
 */
class Paper : WallpaperService() {
  override fun onCreateEngine(): Engine = Sky()

  inner class Sky : Engine() {
    /** What stands on the surface; null: nothing yet, or only colours */
    @Volatile var shown: File? = null
      private set
    @Volatile private var seen = false
    private var up = false

    override fun onCreate(holder: SurfaceHolder) {
      super.onCreate(holder)
      // Otherwise every swipe between home screens wakes it
      setOffsetNotificationsEnabled(false)
      skies.add(this)
    }

    override fun onDestroy() {
      skies.remove(this)
      super.onDestroy()
    }

    /** After it returns nobody may draw: waits for the frame that is being drawn */
    @Synchronized
    override fun onSurfaceDestroyed(holder: SurfaceHolder) {
      up = false
      shown = null
      super.onSurfaceDestroyed(holder)
    }

    /** Android shows the surface only after this: the last picture comes at once, nothing black before it */
    override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) {
      super.onSurfaceRedrawNeeded(holder)
      synchronized(this) { up = true }
      val file = newest(this@Paper)
      val picture = file?.let { read(it) }
      draw(file.takeIf { picture != null }) { if (picture != null) cover(it, picture, 255) else plain(it, coloursOf(this@Paper)) }
      picture?.recycle()
      // Never drawn, or cleaned away: the next widget brings it, so one is woken now
      if (picture == null) placedWidget(this@Paper)?.let { refreshWidget(this@Paper, it.className.substringAfterLast('.')) }
    }

    override fun onVisibilityChanged(visible: Boolean) {
      super.onVisibilityChanged(visible)
      seen = visible
      if (!visible) return
      // Kept only while it is seen: an app that turns the screen turns the hidden wallpaper too
      val size = surfaceHolder.surfaceFrame
      if (!isPreview && !size.isEmpty) memoryOf(this@Paper).edit().putInt("en", size.width()).putInt("boy", size.height()).apply()
      renew()
    }

    /** Always the same: where the palette of the phone comes from the wallpaper, every change of it starts all open apps anew. Ours are told what the sky looks like by skyColours */
    override fun onComputeColors(): WallpaperColors {
      val (first, second, third) = CLEAR.map { Color.valueOf(it) }
      return WallpaperColors(first, second, third)
    }

    fun renew() {
      if (seen && newest(this@Paper) != shown) painter.execute { runCatching { turn() } }
    }

    private fun turn() {
      val next = newest(this@Paper)?.takeIf { it != shown } ?: return
      val new = read(next) ?: return
      val old = shown?.let { read(it) }
      val from = SystemClock.uptimeMillis()
      do {
        // Without animations, or once nobody looks, it is there at once
        val part = if (!seen || Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ValueAnimator.areAnimatorsEnabled()) 1f else minOf(1f, (SystemClock.uptimeMillis() - from) / FADE)
        val drawn = synchronized(this) {
          // Android may have asked for the new one itself in the meantime
          shown != next && draw(if (part < 1) shown else next) {
            if (part < 1) if (old != null) cover(it, old, 255) else plain(it, coloursOf(this@Paper))
            cover(it, new, (part * 255).toInt())
          }
        }
        if (part < 1) Thread.sleep(16)
      } while (drawn && part < 1)
      old?.recycle()
      new.recycle()
    }

    /** then: what stands on the surface afterwards. False: the surface is gone */
    @Synchronized
    private fun draw(then: File?, job: (Canvas) -> Unit): Boolean {
      val canvas = (if (up) surfaceHolder.lockCanvas() else null) ?: return false
      try {
        job(canvas)
        shown = then
      } finally {
        surfaceHolder.unlockCanvasAndPost(canvas)
      }
      return true
    }
  }
}
