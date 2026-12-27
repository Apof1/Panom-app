package expo.modules.panom

import android.Manifest
import android.app.Activity
import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.WallpaperManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Xiaomi wakes an app in the background only after its owner allows "autostart". Other phones have no such class. */
private fun mayStart(context: Context): Boolean = try {
  val ask = Class.forName("android.miui.AppOpsUtils").getMethod("getApplicationAutoStart", Context::class.java, String::class.java)
  ask.invoke(null, context, context.packageName) == AppOpsManager.MODE_ALLOWED
} catch (e: ReflectiveOperationException) {
  true
}

private fun hex(color: Int) = String.format("#%06X", 0xFFFFFF and color)

/** The colours of the picture on the home screen itself, the strongest first. They need no permission; empty before Android 8.1 or if it has none. Our own sky says its own: the phone only knows a quiet day (Paper.kt) */
internal fun wallpaperOf(context: Context): List<String> {
  skyColours(context)?.let { sky -> return sky.map { hex(it) } }
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) return emptyList()
  val found = runCatching { WallpaperManager.getInstance(context).getWallpaperColors(WallpaperManager.FLAG_SYSTEM) }.getOrNull() ?: return emptyList()
  return listOfNotNull(found.primaryColor, found.secondaryColor, found.tertiaryColor).map { hex(it.toArgb()) }
}

/** The same, or the last ones known: a phone that has just started may not tell yet, and its palette may be a preset that has nothing to do with the picture */
internal fun lastWallpaperOf(context: Context): List<String> {
  val memory = context.getSharedPreferences("panom.kagit", Context.MODE_PRIVATE)
  val now = wallpaperOf(context)
  if (now.isEmpty()) return memory.getString("renk", null)?.split(",").orEmpty()
  memory.edit().putString("renk", now.joinToString(",")).apply()
  return now
}

/** The colours of the system, null before Android 12. Usually made from the wallpaper, but the owner may have picked a preset */
internal fun paletteOf(context: Context): Map<String, String>? =
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) null
  else mapOf(
    "ink" to android.R.color.system_accent1_10,
    "soft" to android.R.color.system_accent1_100,
    "accent" to android.R.color.system_accent1_200,
    "top" to android.R.color.system_accent1_700,
    "mid" to android.R.color.system_accent1_800,
    "low" to android.R.color.system_accent1_900,
    "sun" to android.R.color.system_accent3_200,
  ).mapValues { hex(context.getColor(it.value)) }

class PanomModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("Panom")

    // A launcher that refuses shortcuts must not keep the app from starting
    OnCreate { runCatching { appContext.reactContext?.let { putShortcuts(it) } } }

    Function("battery") {
      val i = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
      val scale = i?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
      val status = i?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
      mapOf(
        "level" to (i?.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) ?: 0) * 100 / maxOf(1, scale),
        "charging" to (status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL),
        "heat" to (i?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10.0,
      )
    }

    Function("palette") { paletteOf(context) }
    Function("wallpaper") { lastWallpaperOf(context) }

    // May they be shown, or did the app crash with them? See Trial.kt
    Function("glass") { tag: String -> glassTrial.allows(context, tag) }
    Function("pets") { tag: String -> petTrial.allows(context, tag) }
    /** The colours are ARGB. Without a screen there is nothing to paint: it asks again when one opens */
    AsyncFunction("paperBehind") { ground: List<Int>, cover: Double ->
      appContext.currentActivity?.let { showWallpaper(it, ground, cover.toFloat()) }
    }.runOnQueue(Queues.MAIN)

    // The sky as the phone's wallpaper, see Paper.kt
    Function("paper") { paperNow(context) }
    AsyncFunction("setPaper") { svg: String, key: String, colours: String, done: Promise -> keepPaper(context, svg, key, colours) { done.resolve(null) } }
    Function("choosePaper") { choosePaper(appContext.currentActivity ?: context) }

    Function("hasMediaAccess") { hasMediaAccess(context) }
    Function("mayStart") { mayStart(context) }
    // The list of all apps: the page of a single app no longer has this switch (HyperOS 4)
    Function("openAutostart") { open(Intent().setClassName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")) }
    Function("openMediaAccess") { open(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
    Function("openAppInfo") {
      open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
    }
    Function("media") { mediaInfo(context) }

    Function("poseFiles") { key: String, count: Int -> Poses.files(context, key, count) }
    AsyncFunction("drawPoses") { key: String, look: Map<String, Any?>, frames: List<List<Double>>, tag: String, done: Promise -> Poses.draw(context, key, look, frames, tag) { done.resolve(it) } }
    AsyncFunction("events") { from: Double, to: Double -> eventsBetween(context, from.toLong(), to.toLong()) }
    AsyncFunction("calendars") { calendarsOf(context) }
    AsyncFunction("saveEvent") { id: String?, calendar: String, title: String, begin: Double, allDay: Boolean, rule: String? ->
      saveEvent(context, id, calendar, title, begin.toLong(), allDay, rule)
    }
    AsyncFunction("dropEvent") { id: String -> dropEvent(context, id) }

    AsyncFunction("apps") {
      val pm = context.packageManager
      pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .map { mapOf("id" to it.activityInfo.packageName, "name" to it.loadLabel(pm).toString()) }
        .filter { it["id"] != context.packageName }
        .distinctBy { it["id"] }
    }

    AsyncFunction("appIcon") { id: String ->
      try {
        val icon = context.packageManager.getApplicationIcon(id)
        val bitmap = Bitmap.createBitmap(144, 144, Bitmap.Config.ARGB_8888)
        icon.setBounds(0, 0, 144, 144)
        icon.draw(Canvas(bitmap))
        toBase64(bitmap, 144, Bitmap.CompressFormat.PNG, 100)
      } catch (e: PackageManager.NameNotFoundException) {
        null
      }
    }

    /** Upright, at most max pixels wide or high, as base64 JPEG */
    AsyncFunction("shrinkPhoto") { uri: String, max: Int -> toBase64(load(Uri.parse(uri), max), max, Bitmap.CompressFormat.JPEG, 84) }
    /** The middle square, upright, side pixels wide, as base64 JPEG */
    AsyncFunction("squarePhoto") { uri: String, side: Int ->
      val whole = load(Uri.parse(uri), side * 2)
      val a = minOf(whole.width, whole.height)
      toBase64(Bitmap.createBitmap(whole, (whole.width - a) / 2, (whole.height - a) / 2, a, a), side, Bitmap.CompressFormat.JPEG, 82)
    }

    /** A picture from the web, at most max pixels wide or high, as base64 JPEG; null if it does not come. On its own thread: a slow server would hold up the reminders and every other Expo module */
    AsyncFunction("fetchPicture") { url: String, max: Int, done: Promise ->
      Thread { done.resolve(runCatching { decodeFor(fetchBytes(url), max)?.let { toBase64(it, max, Bitmap.CompressFormat.JPEG, 84) } }.getOrNull()) }.start()
    }

    /** A question to a card at home, see Card.kt. On its own thread: it may take seconds */
    AsyncFunction("askCard") { host: String, port: Int, path: String, body: String?, done: Promise ->
      val here = context
      Thread { done.resolve(askCard(here, host, port, path, body)) }.start()
    }
    Function("copy") { text: String -> context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Panom", text)) }

    Function("wakePlayer") { app: String -> wakePlayer(context, app) }

    Function("refreshLater") { widget: String, at: Double, exact: Boolean -> refreshLater(context, widget, at.toLong(), exact) }

    /** JSON list of { id, at, title, body }. Async: dozens of alarms would hold up the screen */
    AsyncFunction("setReminders") { json: String -> setReminders(context, json) }

    // The phone's alarm clock, see Alarm.kt
    Function("nextAlarm") { nextAlarm(context) }
    Function("setAlarm") { hour: Int, minute: Int, label: String -> setAlarm(appContext.currentActivity, hour, minute, label) }

    Function("notify") { title: String, body: String, uri: String -> notify(title, body, uri) }

    /** The water in the widgets swings and follows the phone for a few seconds */
    Function("slosh") { Slosh.start(context, 90f) }

    Function("takeShared") { takeShared() }

    /** The page asked for last; expo-linking only knows the one the screen was created with (plugins/adres.js) */
    Function("takeAddress") { appContext.currentActivity?.intent?.let { i -> i.dataString.also { i.data = null } } }

    /** See Touch.kt; both 0 gives the edges back */
    Function("holdEdges") { top: Double, bottom: Double -> onScreen { holdEdges(it, top, bottom) } }
    Function("tick") { kind: String -> onScreen { tick(it, kind) } }

    /** Steps since the phone was switched on */
    AsyncFunction("steps") { done: Promise -> stepsNow(context) { done.resolve(it) } }

    /** Ends when the picture rests. On its own thread: every Expo module shares the usual one */
    AsyncFunction("turn") { widget: String, from: Double, to: Double, ms: Int, done: Promise ->
      Thread {
        try {
          turnWidget(context, widget, from.toFloat(), to.toFloat(), ms)
        } finally {
          done.resolve(null)
        }
      }.start()
    }

    View(SvgView::class) {
      Prop("frames") { view: SvgView, frames: List<String> -> view.show(frames) }
      Prop("every") { view: SvgView, every: Double -> view.every = every.toInt() }
    }
    // Asked for by name; the first view stays the one without. Written out: a shrunk build renames the classes
    View(GlassPage::class) { Name("GlassPage") }
    View(GlassPane::class) {
      Name("GlassPane")
      Prop("blur") { view: GlassPane, blur: Float -> view.blur = blur }
      Prop("base") { view: GlassPane, base: Int -> view.base = base }
    }
    View(PetView::class) {
      Name("PetView")
      Events("onFail")
      Prop("show") { view: PetView, show: Map<String, Any?> -> view.show(show) }
      Prop("warm") { view: PetView, uris: List<String> -> view.warm(uris) }
      Prop("feel") { view: PetView, feel: List<Double> -> view.feel(feel) }
      Prop("running") { view: PetView, on: Boolean -> view.run(on) }
    }
  }

  private fun onScreen(job: (Activity) -> Unit) {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread { job(activity) }
  }

  private fun open(intent: Intent) {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  private fun load(uri: Uri, max: Int): Bitmap =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val k = max.toFloat() / maxOf(info.size.width, info.size.height)
        if (k < 1f) decoder.setTargetSize(maxOf(1, (info.size.width * k).toInt()), maxOf(1, (info.size.height * k).toInt()))
      }
    } else {
      context.contentResolver.openInputStream(uri).use { BitmapFactory.decodeStream(it) } ?: throw IllegalArgumentException("Fotoğraf okunamadı")
    }

  private fun notify(title: String, body: String, uri: String) {
    if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(NotificationChannel("odak", "Odak sayacı", NotificationManager.IMPORTANCE_HIGH))
    }
    val tap = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).setPackage(context.packageName)
    manager.notify(
      1,
      NotificationCompat.Builder(context, "odak")
        .setSmallIcon(R.drawable.panom_bildirim)
        .setContentTitle(title)
        .setContentText(body)
        .setAutoCancel(true)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setDefaults(NotificationCompat.DEFAULT_ALL)
        .setContentIntent(PendingIntent.getActivity(context, 1, tap, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        .build()
    )
  }
}
