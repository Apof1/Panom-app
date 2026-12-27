package expo.modules.panom

import android.app.Activity
import android.graphics.Rect
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.WindowInsets
import android.view.WindowInsetsController

/**
 * Between top and bottom (dp in the window) a stroke that starts at the edge of the screen is a stroke, not the way back; both 0 ends that.
 * Android grants only the lowest 200 dp of it, unless the navigation bar is hidden and returns with a swipe. The bar comes back at the end.
 */
fun holdEdges(activity: Activity, top: Double, bottom: Double) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
  val decor = activity.window.decorView
  val bars = activity.window.insetsController ?: return
  if (bottom <= top) {
    decor.systemGestureExclusionRects = emptyList()
    bars.show(WindowInsets.Type.navigationBars())
    return
  }
  val dp = activity.resources.displayMetrics.density
  decor.systemGestureExclusionRects = listOf(Rect(0, (top * dp).toInt(), decor.width, (bottom * dp).toInt()))
  // A bar as high as a finger has buttons: that phone knows no such gesture, and its buttons stay
  if ((decor.rootWindowInsets?.getInsets(WindowInsets.Type.navigationBars())?.bottom ?: 0) > 40 * dp) return
  bars.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
  bars.hide(WindowInsets.Type.navigationBars())
}

/** A small touch under the finger. It needs no permission and stays away if the owner switched such touches off. kind: onay, uyari, tut (held), yakala (caught), else a choice */
fun tick(activity: Activity, kind: String) {
  val old = Build.VERSION.SDK_INT < Build.VERSION_CODES.R
  activity.window.decorView.performHapticFeedback(
    when (kind) {
      "onay" -> if (old) HapticFeedbackConstants.VIRTUAL_KEY else HapticFeedbackConstants.CONFIRM
      "uyari" -> if (old) HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.REJECT
      "tut" -> HapticFeedbackConstants.LONG_PRESS
      "yakala" -> HapticFeedbackConstants.CLOCK_TICK
      else -> HapticFeedbackConstants.CONTEXT_CLICK
    }
  )
}
