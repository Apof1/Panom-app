package expo.modules.panom

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject

private const val STORE = "panom.hatirlatma"
private const val LIST = "liste"
private const val CHANNEL = "hatirlatma"
private const val EXTRA_REMINDER = "reminder"
internal const val SNOOZE_MINUTES = 10

private fun stored(context: Context): JSONArray =
  JSONArray(context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(LIST, null) ?: "[]")

private fun alarmOf(context: Context, reminder: JSONObject, scheme: String = "panom-hatirlat"): PendingIntent = PendingIntent.getBroadcast(
  context,
  0,
  Intent(context, PanomReceiver::class.java)
    .setData(Uri.parse("$scheme://${reminder.getInt("id")}"))
    .putExtra(EXTRA_COMMAND, "remind")
    .putExtra(EXTRA_REMINDER, reminder.toString()),
  PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
)

private fun arm(context: Context, at: Long, pending: PendingIntent) {
  val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
  try {
    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
  } catch (e: SecurityException) {
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
  }
}

/** The new list replaces the old one. It is kept, because alarms do not survive a restart of the phone. */
internal fun setReminders(context: Context, json: String) {
  val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
  val old = stored(context)
  for (i in 0 until old.length()) alarms.cancel(alarmOf(context, old.getJSONObject(i)))
  context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString(LIST, json).apply()
  armReminders(context)
}

internal fun armReminders(context: Context) {
  val list = stored(context)
  val now = System.currentTimeMillis()
  for (i in 0 until list.length()) {
    val reminder = list.getJSONObject(i)
    if (reminder.getLong("at") > now) arm(context, reminder.getLong("at"), alarmOf(context, reminder))
  }
}

internal fun showReminder(context: Context, intent: Intent) {
  val text = intent.getStringExtra(EXTRA_REMINDER) ?: return
  val reminder = JSONObject(text)
  val id = reminder.getInt("id")
  // Done or deleted since it was snoozed: do not ring again
  val open = stored(context)
  if ((0 until open.length()).none { open.getJSONObject(it).getInt("id") == id }) return
  if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
  val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
    manager.createNotificationChannel(NotificationChannel(CHANNEL, "Hatırlatmalar", NotificationManager.IMPORTANCE_HIGH))
  }
  val tap = Intent(Intent.ACTION_VIEW, Uri.parse(reminder.optString("uri", "panom://plan"))).setPackage(context.packageName)
  val later = Intent(context, PanomReceiver::class.java)
    .setData(Uri.parse("panom-ertele://$id"))
    .putExtra(EXTRA_COMMAND, "snooze")
    .putExtra(EXTRA_REMINDER, text)
  val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  manager.notify(
    CHANNEL,
    id,
    NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.panom_bildirim)
      .setContentTitle(reminder.getString("title"))
      .setContentText(reminder.getString("body"))
      .setAutoCancel(true)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setContentIntent(PendingIntent.getActivity(context, 3, tap, flags))
      // Only tasks can wait: they open the plan
      .apply { if (!reminder.has("uri")) addAction(0, "$SNOOZE_MINUTES dk sonra", PendingIntent.getBroadcast(context, 0, later, flags)) }
      .build()
  )
}

internal fun snoozeReminder(context: Context, intent: Intent) {
  val reminder = JSONObject(intent.getStringExtra(EXTRA_REMINDER) ?: return)
  (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(CHANNEL, reminder.getInt("id"))
  // Its own address: the next setReminders cancels only the alarms of the list, not this one
  arm(context, System.currentTimeMillis() + SNOOZE_MINUTES * 60000L, alarmOf(context, reminder, "panom-yine"))
}
