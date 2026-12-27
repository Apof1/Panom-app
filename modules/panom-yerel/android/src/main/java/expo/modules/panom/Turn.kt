package expo.modules.panom

import android.appwidget.AppWidgetManager
import android.content.Context
import android.os.SystemClock
import android.widget.RemoteViews

/**
 * Turns the picture of a widget (rn_widget_turn, in patches/) with small updates, fast at first and slower to the end.
 * Comes back when it rests. What it leaves behind is the last angle, so nothing spins again when the home screen restarts.
 */
fun turnWidget(context: Context, widget: String, from: Float, to: Float, ms: Int) {
  val provider = providerOf(context, widget)
  val manager = AppWidgetManager.getInstance(context)
  val ids = manager.getAppWidgetIds(provider)
  val layout = context.resources.getIdentifier("rn_widget", "layout", context.packageName)
  val picture = context.resources.getIdentifier("rn_widget_turn", "id", context.packageName)
  if (ids.isEmpty() || layout == 0 || picture == 0) return
  val start = SystemClock.uptimeMillis()
  while (true) {
    val t = minOf(1f, (SystemClock.uptimeMillis() - start) / ms.toFloat())
    val left = 1 - t
    val views = RemoteViews(context.packageName, layout)
    views.setFloat(picture, "setRotation", from + (to - from) * (1 - left * left * left * left))
    manager.partiallyUpdateAppWidget(ids, views)
    if (t >= 1f) return
    Thread.sleep(32)
  }
}
