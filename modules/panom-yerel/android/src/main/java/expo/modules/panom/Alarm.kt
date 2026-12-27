package expo.modules.panom

import android.app.Activity
import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.provider.AlarmClock

private const val LABEL = 60

/** When an alarm clock rings next, whichever app set it; null if none is set. One of our own would wake nobody up and does not count */
internal fun nextAlarm(context: Context): Double? =
  context.getSystemService(AlarmManager::class.java).nextAlarmClock?.takeIf { it.showIntent?.creatorPackage != context.packageName }?.triggerTime?.toDouble()

/**
 * Asks the phone's clock app for an alarm that rings once, the next time it is hour:minute, without opening its screen.
 * It is simply tried: Android starts a clock that it would not let us see beforehand
 */
internal fun setAlarm(activity: Activity?, hour: Int, minute: Int, label: String): Boolean {
  if (activity == null || hour !in 0..23 || minute !in 0..59) return false
  val alarm = Intent(AlarmClock.ACTION_SET_ALARM)
    .putExtra(AlarmClock.EXTRA_HOUR, hour)
    .putExtra(AlarmClock.EXTRA_MINUTES, minute)
    .putExtra(AlarmClock.EXTRA_MESSAGE, label.take(LABEL))
    .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
  return runCatching { activity.startActivity(alarm) }.isSuccess
}
