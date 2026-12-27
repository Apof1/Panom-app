package expo.modules.panom

import android.appwidget.AppWidgetManager
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.pow

/**
 * The water in the widgets (rn_widget_liquid, in patches/) follows the phone for a few seconds after a tap, an unlock or the
 * way home: it stays level while the phone tilts, swings over and calms down. The home screen cannot read the sensor by itself.
 * Afterwards it stands still. Water that never rests makes the whole home screen draw 120 times a second.
 */
object Slosh : SensorEventListener {
  private const val LASTS = 7000L
  private const val RISES = 900f

  @Volatile private var until = 0L
  @Volatile private var push = 0f
  /** Where level water would stand, in degrees */
  @Volatile private var level = 0f
  private var running = false

  /** kick: a swing of its own, so the water moves even when the phone lies still */
  @Synchronized
  fun start(context: Context, kick: Float, lasts: Long = LASTS) {
    until = maxOf(until, SystemClock.uptimeMillis() + lasts)
    push += kick
    if (running) return
    running = true
    Thread {
      try {
        follow(context.applicationContext)
      } finally {
        synchronized(this) { running = false }
      }
    }.start()
  }

  private fun follow(context: Context) {
    // Written while drawing (RNWidget.addLiquid): the widgets that hold water, and how far each still has to rise
    val waters = context.getSharedPreferences("panom.sivi", Context.MODE_PRIVATE)
    val manager = AppWidgetManager.getInstance(context)
    val layout = context.resources.getIdentifier("rn_widget", "layout", context.packageName)
    val (sea, calm, moving) = listOf("sea", "calm", "moving").map { context.resources.getIdentifier("rn_widget_liquid_$it", "id", context.packageName) }
    val widgets = waters.all.keys.map { it to manager.getAppWidgetIds(providerOf(context, it)) }.filter { it.second.isNotEmpty() }
    if (widgets.isEmpty() || layout == 0 || sea == 0) return
    val sensors = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    level = 0f
    sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { sensors.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
    try {
      /** Per widget: from which height it rises, and since when */
      val rises = HashMap<String, Pair<Float, Long>>()
      var angle = 0f
      var pace = 0f
      var shown = 0f
      /** From the standing water, 0, to the moving, 1 */
      var stir = 0f
      var last = SystemClock.uptimeMillis()
      while (true) {
        val now = SystemClock.uptimeMillis()
        val step = minOf(0.05f, (now - last) / 1000f)
        last = now
        pace += push
        push = 0f
        // A weak spring: the water swings over a few times
        val over = now >= until
        pace += (52 * ((if (over) 0f else level) - angle) - (if (over) 9f else 2.6f) * pace) * step
        angle = (angle + pace * step).coerceIn(-48f, 48f)
        stir = (stir + if (over && abs(angle) < 4f && abs(pace) < 20f) -step / 0.9f else step / 0.3f).coerceIn(0f, 1f)
        val rests = over && stir == 0f && abs(angle) < 0.5f && abs(pace) < 5f
        for ((name, ids) in widgets) {
          val rise = waters.getFloat(name, 0f)
          if (rise != 0f) {
            rises[name] = rise to now
            waters.edit().putFloat(name, 0f).apply()
          }
          val climbs = rises[name]
          if (!rests && climbs == null && stir == 1f && abs(angle - shown) < 0.2f) continue
          val views = RemoteViews(context.packageName, layout)
          views.setFloat(sea, "setRotation", if (rests) 0f else angle)
          views.setFloat(calm, "setAlpha", 1 - stir)
          views.setFloat(moving, "setAlpha", stir)
          views.setViewVisibility(moving, if (rests) View.GONE else View.VISIBLE)
          if (climbs != null) {
            val left = (1 - (now - climbs.second) / RISES).coerceIn(0f, 1f)
            views.setFloat(sea, "setTranslationY", climbs.first * left.pow(3))
            if (left == 0f) rises.remove(name)
          }
          manager.partiallyUpdateAppWidget(ids, views)
        }
        shown = angle
        if (rests && rises.isEmpty()) return
        Thread.sleep(32)
      }
    } finally {
      sensors.unregisterListener(this)
    }
  }

  override fun onSensorChanged(event: SensorEvent) {
    val (x, y) = event.values
    // Lying flat the phone has no down side: the direction fades out
    val sure = ((hypot(x, y) - 1.5f) / 3.5f).coerceIn(0f, 1f)
    val aim = (Math.toDegrees(atan2(x, y).toDouble()).toFloat() * sure).coerceIn(-42f, 42f)
    level += (aim - level) * 0.4f
  }

  override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {}
}
