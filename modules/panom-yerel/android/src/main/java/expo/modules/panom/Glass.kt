package expo.modules.panom

import android.app.Activity
import android.app.ActivityManager
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.Shader
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.view.View
import android.view.ViewTreeObserver
import android.view.WindowManager
import expo.modules.kotlin.AppContext
import kotlin.math.ceil
import kotlin.math.roundToInt

// Both lists live on the screen's thread
private val pages = mutableListOf<GlassPage>()
private val panes = mutableListOf<GlassPane>()

/**
 * A page that glass can show blurred. It draws as usual, only through a node of its own, and the glass draws that
 * node a second time: nothing is copied, and a scroll reaches both in the same frame.
 * Every page lives in one all the time (cam.tsx); while there is no glass it is a container like any other.
 */
class GlassPage(context: Context, appContext: AppContext) : TrialView(context, appContext, glassTrial) {
  internal val node = RenderNode("page")

  override fun dispatchDraw(canvas: Canvas) {
    if (panes.isEmpty() || !canvas.isHardwareAccelerated) return super.dispatchDraw(canvas)
    node.setPosition(0, 0, width, height)
    val own = node.beginRecording()
    try {
      super.dispatchDraw(own)
    } finally {
      node.endRecording()
    }
    canvas.drawRenderNode(node)
  }

  // React Native places the children itself
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) = setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {}

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    panes.forEach { it.invalidate() }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    pages.add(this)
    panes.forEach { it.invalidate() }
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    pages.remove(this)
    node.discardDisplayList()
    panes.forEach { it.invalidate() }
  }
}

/** Drawn at a quarter of the size: the phone blurs it again in every frame of a scroll, and the blur hides the difference */
private const val SMALL = 4f

/** Frosted glass over the page opened last. Without such a page it draws nothing, and the plain ground under it is seen */
class GlassPane(context: Context, appContext: AppContext) : TrialView(context, appContext, glassTrial), ViewTreeObserver.OnPreDrawListener {
  /** Radius in dp */
  var blur = 0f
    set(value) {
      field = value
      invalidate()
    }

  /** Under the blurred page, in place of the sharp one. Where it is see-through, so is the glass: the wallpaper shows */
  var base = 0
    set(value) {
      field = value
      invalidate()
    }

  private val node = RenderNode("glass")
  private val mine = IntArray(2)
  private val its = IntArray(2)
  /** Where the glass was on the page when it was drawn last */
  private var lastX = 0
  private var lastY = 0

  init {
    setWillNotDraw(false)
  }

  /** One that holds the glass itself would draw itself without end */
  private fun under() = pages.lastOrNull { page -> page.rootView === rootView && generateSequence(parent) { it.parent }.none { it === page } }

  private fun locate(page: View) {
    getLocationInWindow(mine)
    page.getLocationInWindow(its)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val page = under()
    if (page == null || blur <= 0 || !canvas.isHardwareAccelerated) return
    locate(page)
    lastX = mine[0] - its[0]
    lastY = mine[1] - its[1]
    val r = blur * resources.displayMetrics.density
    // What lies just outside the glass shines in at its edges
    val left = maxOf(lastX - r, 0f)
    val top = maxOf(lastY - r, 0f)
    val right = minOf(lastX + width + r, page.width.toFloat())
    val bottom = minOf(lastY + height + r, page.height.toFloat())
    if (right <= left || bottom <= top) return
    node.setPosition(0, 0, ceil((right - left) / SMALL).toInt(), ceil((bottom - top) / SMALL).toInt())
    node.setRenderEffect(RenderEffect.createBlurEffect(r / SMALL, r / SMALL, Shader.TileMode.CLAMP))
    val small = node.beginRecording()
    small.scale(1 / SMALL, 1 / SMALL)
    small.translate(-left, -top)
    small.drawRenderNode(page.node)
    node.endRecording()
    canvas.save()
    canvas.clipRect(0, 0, width, height)
    canvas.drawColor(base, PorterDuff.Mode.SRC)
    canvas.translate(left - lastX, top - lastY)
    canvas.scale(SMALL, SMALL)
    canvas.drawRenderNode(node)
    canvas.restore()
  }

  /** The glass slides over the page, as a sheet does while it opens */
  override fun onPreDraw(): Boolean {
    under()?.let { locate(it) } ?: return true
    if (mine[0] - its[0] != lastX || mine[1] - its[1] != lastY) invalidate()
    return true
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    panes.add(this)
    pages.forEach { it.invalidate() }
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    panes.remove(this)
    node.discardDisplayList()
    super.onDetachedFromWindow()
  }
}

/**
 * Three colours from top to bottom. They replace what is there instead of covering it: the renderer of a window that
 * became see-through later does not clear its frames, and the old ones would pile up.
 */
private class Veil(private val colors: IntArray) : Drawable() {
  private val paint = Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC) }

  override fun onBoundsChange(bounds: Rect) {
    paint.shader = LinearGradient(0f, 0f, 0f, bounds.height().toFloat(), colors, floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
  }

  override fun draw(canvas: Canvas) = canvas.drawPaint(paint)
  override fun setAlpha(alpha: Int) {}
  override fun setColorFilter(filter: ColorFilter?) {}
  @Deprecated("Deprecated in Java")
  override fun getOpacity() = PixelFormat.TRANSLUCENT
}

/** The lightest of the wallpaper's main colours. White when the phone does not tell: text stays readable on any */
private fun paperOf(context: Context): Int = wallpaperOf(context).map { Color.parseColor(it) }.maxByOrNull { Color.luminance(it) } ?: Color.WHITE

/** What has to lie on the paper, hiding cover of it, for the eye to see want there. Keeps some of want: over dark corners of the paper it would turn black */
private fun veilFor(want: Int, paper: Int, cover: Float): Int {
  fun part(shift: Int): Int {
    val w = want shr shift and 255
    return ((w - (1 - cover) * (paper shr shift and 255)) / cover).coerceIn(0.4f * w, 255f).roundToInt() shl shift
  }
  return ((cover * 255).roundToInt() shl 24) or part(16) or part(8) or part(0)
}

/** The phone's wallpaper behind the app. ground: its three colours from top to bottom, cover: how much they hide; 1 hides all, as in every other app */
fun showWallpaper(activity: Activity, ground: List<Int>, cover: Float) {
  val window = activity.window
  if (cover < 1) {
    // It comes back at every start, as the page and the glass do
    glassTrial.begin(activity)
    val paper = paperOf(activity)
    window.setBackgroundDrawable(Veil(ground.map { veilFor(it, paper, cover) }.toIntArray()))
    window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WALLPAPER)
  } else {
    window.clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WALLPAPER)
    window.setBackgroundDrawable(ColorDrawable(ground.last()))
  }
  // The list of recent apps has no wallpaper behind the picture of a window
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
    activity.setTaskDescription(ActivityManager.TaskDescription.Builder().setBackgroundColor(ground.last()).build())
  }
}
