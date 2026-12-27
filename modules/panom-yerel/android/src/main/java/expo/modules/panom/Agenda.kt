package expo.modules.panom

import android.Manifest
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.provider.CalendarContract.Calendars
import android.provider.CalendarContract.Events
import android.provider.CalendarContract.Instances
import java.util.TimeZone

private fun may(context: Context, permission: String) = context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

/** What the phone's calendars hold between two moments. Without what Panom wrote there itself: those are its own tasks */
fun eventsBetween(context: Context, from: Long, to: Long): List<Map<String, Any?>>? {
  if (!may(context, Manifest.permission.READ_CALENDAR)) return null
  val uri = Instances.CONTENT_URI.buildUpon().also {
    ContentUris.appendId(it, from)
    ContentUris.appendId(it, to)
  }.build()
  val columns = arrayOf(Instances.EVENT_ID, Instances.TITLE, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.DISPLAY_COLOR)
  val foreign = "${Instances.VISIBLE} = 1 AND (${Instances.CUSTOM_APP_PACKAGE} IS NULL OR ${Instances.CUSTOM_APP_PACKAGE} != ?)"
  val found = mutableListOf<Map<String, Any?>>()
  context.contentResolver.query(uri, columns, foreign, arrayOf(context.packageName), "${Instances.BEGIN} ASC")?.use { c ->
    while (c.moveToNext() && found.size < 40) {
      found += mapOf(
        "id" to c.getLong(0).toString(),
        "title" to (c.getString(1) ?: ""),
        "begin" to c.getLong(2).toDouble(),
        "end" to c.getLong(3).toDouble(),
        "allDay" to (c.getInt(4) == 1),
        "color" to String.format("#%06X", 0xFFFFFF and c.getInt(5)),
      )
    }
  }
  return found
}

/** Calendars that may be written to, the owner's main Google calendar first; null without permission */
fun calendarsOf(context: Context): List<Map<String, String>>? {
  if (!may(context, Manifest.permission.WRITE_CALENDAR) || !may(context, Manifest.permission.READ_CALENDAR)) return null
  val columns = arrayOf(Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE, Calendars.IS_PRIMARY)
  val found = mutableListOf<Pair<Int, Map<String, String>>>()
  context.contentResolver.query(Calendars.CONTENT_URI, columns, "${Calendars.VISIBLE} = 1 AND ${Calendars.CALENDAR_ACCESS_LEVEL} >= ${Calendars.CAL_ACCESS_CONTRIBUTOR}", null, "${Calendars._ID} ASC")?.use { c ->
    while (c.moveToNext()) {
      val rank = (if (c.getString(3) == "com.google") 0 else 1) + (if (c.getInt(4) == 1) 0 else 2)
      found += rank to mapOf("id" to c.getLong(0).toString(), "name" to (c.getString(1) ?: ""), "account" to (c.getString(2) ?: ""))
    }
  }
  return found.sortedBy { it.first }.map { it.second }
}

/** Changes the event with this id; writes a new one if there is none or it is gone. Returns its id */
fun saveEvent(context: Context, id: String?, calendar: String, title: String, begin: Long, allDay: Boolean, rule: String?): String {
  val values = ContentValues()
  values.put(Events.TITLE, title)
  values.put(Events.DTSTART, begin)
  values.put(Events.ALL_DAY, if (allDay) 1 else 0)
  values.put(Events.EVENT_TIMEZONE, if (allDay) "UTC" else TimeZone.getDefault().id)
  // Android wants a length for an event that repeats and an end for one that does not, never both
  values.put(Events.RRULE, rule)
  values.put(Events.DURATION, if (rule == null) null else if (allDay) "P1D" else "P3600S")
  values.put(Events.DTEND, if (rule != null) null else begin + if (allDay) 86400000L else 3600000L)
  val events = context.contentResolver
  if (id != null && events.update(ContentUris.withAppendedId(Events.CONTENT_URI, id.toLong()), values, null, null) > 0) return id
  values.put(Events.CALENDAR_ID, calendar.toLong())
  values.put(Events.CUSTOM_APP_PACKAGE, context.packageName)
  values.put(Events.CUSTOM_APP_URI, "panom://plan")
  return events.insert(Events.CONTENT_URI, values)?.lastPathSegment ?: throw IllegalStateException("Takvime yazılamadı")
}

fun dropEvent(context: Context, id: String) {
  context.contentResolver.delete(ContentUris.withAppendedId(Events.CONTENT_URI, id.toLong()), null, null)
}
