package expo.modules.panom

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper

internal const val EXTRA_COMMAND = "command"
internal const val EXTRA_WIDGET = "widget"

/** The widget plugin always uses this name. Asking Android for it means reading the widgets of every app on the phone. */
internal fun providerOf(context: Context, widget: String) = ComponentName(context.packageName, "${context.packageName}.widget.$widget")

/** Any widget that is on the home screen: something for all of them is told once, through this one */
internal fun placedWidget(context: Context): ComponentName? {
  val manager = AppWidgetManager.getInstance(context)
  // Android 7 only knows the widgets of all apps
  val ours = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) manager.getInstalledProvidersForPackage(context.packageName, null) else manager.installedProviders.filter { it.provider.packageName == context.packageName }
  return ours.firstOrNull { manager.getAppWidgetIds(it.provider).isNotEmpty() }?.provider
}

/** Asks the widget's provider to draw again, as Android itself does every 30 minutes */
internal fun refreshWidget(context: Context, widget: String) {
  val provider = providerOf(context, widget)
  val ids = AppWidgetManager.getInstance(context).getAppWidgetIds(provider)
  if (ids.isEmpty()) return
  context.sendBroadcast(
    Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
      .setComponent(provider)
      .addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
      .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
  )
}

/** at = 0 cancels. exact also wakes the phone; it is only for the focus timer. */
internal fun refreshLater(context: Context, widget: String, at: Long, exact: Boolean) {
  val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
  val intent = Intent(context, PanomReceiver::class.java)
    .setData(Uri.parse("panom-alarm://$widget"))
    .putExtra(EXTRA_COMMAND, "refresh")
    .putExtra(EXTRA_WIDGET, widget)
  val pending = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  alarms.cancel(pending)
  if (at <= 0L) return
  try {
    if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    else alarms.set(AlarmManager.RTC, at, pending)
  } catch (e: SecurityException) {
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
  }
}

private fun toggleTorch(context: Context, done: () -> Unit) {
  val manager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
  val handler = Handler(Looper.getMainLooper())
  val camera = try {
    manager.cameraIdList.firstOrNull { manager.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
  } catch (e: Exception) {
    null
  }
  if (camera == null) {
    done()
    return
  }
  var finished = false
  lateinit var callback: CameraManager.TorchCallback
  val finish = {
    if (!finished) {
      finished = true
      manager.unregisterTorchCallback(callback)
      done()
    }
  }
  // Android calls back at once with the present state of the torch
  callback = object : CameraManager.TorchCallback() {
    override fun onTorchModeChanged(cameraId: String, enabled: Boolean) {
      if (cameraId != camera || finished) return
      try {
        manager.setTorchMode(camera, !enabled)
      } catch (e: Exception) {
        // The camera is in use
      }
      finish()
    }

    override fun onTorchModeUnavailable(cameraId: String) {
      if (cameraId == camera) finish()
    }
  }
  manager.registerTorchCallback(callback, handler)
  handler.postDelayed({ finish() }, 2000)
}

/** Taps that need no JavaScript, and alarms */
class PanomReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val app = context.applicationContext
    when (intent.action) {
      // Alarms are gone after a restart and wrong after the clock was changed
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> {
        // The music keys of 1.3.0 to 1.5.0 were a notification that stays; it leaves together with its channel
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          (app.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).deleteNotificationChannel("muzik")
        }
        armReminders(app)
        return
      }
    }
    val command = intent.getStringExtra(EXTRA_COMMAND) ?: return
    when (command) {
      "refresh" -> intent.getStringExtra(EXTRA_WIDGET)?.let { refreshWidget(app, it) }
      "remind" -> showReminder(app, intent)
      "snooze" -> snoozeReminder(app, intent)
      "torch" -> {
        val pending = goAsync()
        toggleTorch(app) { pending.finish() }
      }
      "slosh" -> Slosh.start(app, 90f)
      "play", "next", "previous", "louder", "quieter", "volume" -> mediaCommand(app, command)
      else -> if (command.startsWith("like:") || command.startsWith("unlike:")) mediaLike(app, command.substringAfter(':'), command.startsWith("like:"))
    }
  }
}
