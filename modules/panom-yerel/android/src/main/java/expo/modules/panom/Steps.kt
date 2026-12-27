package expo.modules.panom

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.Looper

private const val PATIENCE = 2500L

/**
 * Steps since the phone was switched on, from the counter it keeps anyway. Nothing stays listening: one value and out.
 * null without the permission or the sensor, or when Android keeps it from an app in the background; no step is lost by that.
 */
fun stepsNow(context: Context, done: (Double?) -> Unit) {
  val manager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
  val sensor = manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
  val may = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || context.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED
  if (sensor == null || !may) return done(null)
  val handler = Handler(Looper.getMainLooper())
  val once = object : SensorEventListener {
    private var open = true
    fun end(value: Double?) {
      if (!open) return
      open = false
      manager.unregisterListener(this)
      handler.removeCallbacksAndMessages(null)
      done(value)
    }
    override fun onSensorChanged(event: SensorEvent) = end(event.values[0].toDouble())
    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
  }
  handler.postDelayed({ once.end(null) }, PATIENCE)
  if (!manager.registerListener(once, sensor, SensorManager.SENSOR_DELAY_NORMAL, handler)) once.end(null)
}
