package expo.modules.panom

import android.app.Notification
import android.app.PendingIntent
import android.app.WallpaperManager
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.Rating
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.text.format.DateUtils
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Base64
import android.util.TypedValue
import android.view.KeyEvent
import android.view.View
import android.widget.RemoteViews
import androidx.core.content.ContextCompat
import java.io.ByteArrayOutputStream

internal const val MUSIC_WIDGET = "MuzikWidget"

internal fun hasMediaAccess(context: Context): Boolean {
  val mine = ComponentName(context, MediaWatch::class.java)
  val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners") ?: return false
  return enabled.split(":").any { ComponentName.unflattenFromString(it) == mine }
}

private fun playing(c: MediaController) =
  c.playbackState?.state == PlaybackState.STATE_PLAYING || c.playbackState?.state == PlaybackState.STATE_BUFFERING

private fun sessionsOf(context: Context): List<MediaController> {
  if (!hasMediaAccess(context)) return emptyList()
  return try {
    val manager = context.getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
    manager.getActiveSessions(ComponentName(context, MediaWatch::class.java))
  } catch (e: SecurityException) {
    emptyList()
  }
}

/** The session that plays now, else the most recent one */
internal fun currentMedia(context: Context): MediaController? {
  val all = sessionsOf(context)
  return all.firstOrNull { playing(it) } ?: all.firstOrNull { it.metadata != null }
}

/** Same as a button of a headset: goes to the player that was used last */
private fun pressKey(context: Context, key: Int) {
  val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key))
  audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, key))
}

internal fun wakePlayer(context: Context, app: String) {
  val own = sessionsOf(context).firstOrNull { it.packageName == app }
  if (own != null) own.transportControls.play() else pressKey(context, KeyEvent.KEYCODE_MEDIA_PLAY)
}

internal fun toBase64(bitmap: Bitmap, max: Int, format: Bitmap.CompressFormat, quality: Int): String {
  val scale = minOf(1f, max.toFloat() / maxOf(bitmap.width, bitmap.height))
  val small = if (scale < 1f) {
    Bitmap.createScaledBitmap(bitmap, maxOf(1, (bitmap.width * scale).toInt()), maxOf(1, (bitmap.height * scale).toInt()), true)
  } else {
    bitmap
  }
  val out = ByteArrayOutputStream()
  small.compress(format, quality, out)
  return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
}

private fun titleOf(m: MediaMetadata): String? =
  m.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE) ?: m.getString(MediaMetadata.METADATA_KEY_TITLE)

private fun artistOf(m: MediaMetadata): String? =
  m.getString(MediaMetadata.METADATA_KEY_ARTIST)
    ?: m.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
    ?: m.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE)

private fun artOf(m: MediaMetadata): Bitmap? =
  m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
    ?: m.getBitmap(MediaMetadata.METADATA_KEY_ART)
    ?: m.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)

private fun songOf(c: MediaController): String? {
  val m = c.metadata ?: return null
  return "${titleOf(m)}|${artistOf(m)}"
}

/**
 * Length of the current song. Kept, because every question for the metadata brings the cover along,
 * and the bar of the widget moves every second.
 */
@Volatile
private var length = 0L

private fun measure(m: MediaMetadata?) {
  length = maxOf(0L, m?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L)
}

/** Where the song is now. Players report it only now and then, the rest is counted. */
private fun positionOf(c: MediaController): Long {
  val s = c.playbackState ?: return 0L
  val since = if (playing(c) && s.lastPositionUpdateTime > 0L) SystemClock.elapsedRealtime() - s.lastPositionUpdateTime else 0L
  val at = maxOf(0L, s.position + (since * s.playbackSpeed).toLong())
  return if (length > 0L) minOf(at, length) else at
}

/** Four soft colour fields from the cover. The widget fades from one to the next, so the colours seem to flow. */
private fun flowOf(art: Bitmap): List<String> {
  // Halving again and again averages the picture; one big step would pick single pixels
  var seed = art.copy(Bitmap.Config.ARGB_8888, false)
  while (seed.width > 8 || seed.height > 8) {
    seed = Bitmap.createScaledBitmap(seed, maxOf(5, seed.width / 2), maxOf(5, seed.height / 2), true)
    if (seed.width == 5 && seed.height == 5) break
  }
  var light = 0.0
  for (x in 0 until seed.width) {
    for (y in 0 until seed.height) {
      val p = seed.getPixel(x, y)
      light += (0.299 * Color.red(p) + 0.587 * Color.green(p) + 0.114 * Color.blue(p)) / 255
    }
  }
  light /= seed.width * seed.height
  // White writing has to stay readable on a bright cover
  val dim = minOf(0.85, 0.34 / maxOf(light, 0.05)).toFloat()
  // Growing in small steps keeps the few pixels soft
  var soft = seed
  for (side in intArrayOf(16, 32, 64)) soft = Bitmap.createScaledBitmap(soft, side, side, true)
  val colors = ColorMatrix()
  colors.setSaturation(1.45f)
  val darker = ColorMatrix()
  darker.setScale(dim, dim, dim, 1f)
  colors.postConcat(darker)
  val paint = Paint(Paint.FILTER_BITMAP_FLAG)
  paint.colorFilter = ColorMatrixColorFilter(colors)
  return listOf(0f, 90f, 180f, 270f).map { turn ->
    val frame = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(frame)
    canvas.rotate(turn, 32f, 32f)
    canvas.drawBitmap(soft, 0f, 0f, paint)
    toBase64(frame, 64, Bitmap.CompressFormat.JPEG, 90)
  }
}

private const val MEMORY = "panom.muzik"
private const val LIKED = "begeni"
private const val RATING = "puan"
private const val PAINT = "renk"
/** Buttons that exist only on the player's own notification */
private const val SHOWN = "dugme:"

/**
 * What the player offers besides the usual keys: like, shuffle and so on. JavaScript finds the heart by its name,
 * so a new name in some player needs no new APK.
 */
private fun extrasOf(c: MediaController): List<Map<String, String>> {
  val found = mutableListOf<Map<String, String>>()
  c.playbackState?.customActions?.forEach { found += mapOf("id" to it.action, "name" to it.name.toString()) }
  MediaWatch.live?.buttonsOf(c.packageName)?.forEach { button ->
    val name = button.title?.toString() ?: ""
    if (name.isNotEmpty() && found.none { it["name"] == name }) found += mapOf("id" to SHOWN + name, "name" to name)
  }
  val canRate = ((c.playbackState?.actions ?: 0L) and PlaybackState.ACTION_SET_RATING) != 0L
  if (canRate && (c.ratingType == Rating.RATING_HEART || c.ratingType == Rating.RATING_THUMB_UP_DOWN)) {
    found += mapOf("id" to RATING, "name" to if (isRated(c)) "remove like" else "add like")
  }
  return found
}

private fun isRated(c: MediaController): Boolean {
  val mine = c.metadata?.getRating(MediaMetadata.METADATA_KEY_USER_RATING) ?: return false
  return mine.isRated && (if (mine.ratingStyle == Rating.RATING_HEART) mine.hasHeart() else mine.isThumbUp)
}

/** The pictures of one song are made once: the widget, the pet and the app ask for them again and again */
private class Pictures(val key: String, val app: String, val art: String?, val flow: List<String>)
private var pictures: Pictures? = null

/** Android may not come back for the service after an update. It listens to a request only after it was let go. */
private var asked = -60_000L
private fun reconnect(context: Context) {
  val now = SystemClock.elapsedRealtime()
  if (MediaWatch.live != null || now - asked < 30_000 || !hasMediaAccess(context)) return
  asked = now
  val me = ComponentName(context, MediaWatch::class.java)
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) NotificationListenerService.requestUnbind(me)
  NotificationListenerService.requestRebind(me)
}

internal fun mediaInfo(context: Context): Map<String, Any?>? {
  reconnect(context)
  val c = currentMedia(context) ?: return null
  val m = c.metadata ?: return null
  val title = titleOf(m) ?: return null
  measure(m)
  val art = artOf(m)
  val key = "${songOf(c)}|${art?.width}"
  val made = when {
    pictures?.key == key -> pictures!!
    // The cover of a new song comes later than its name: the old colours stay until then, the widget does not go dark in between
    art == null -> Pictures(key, c.packageName, null, pictures?.takeIf { it.app == c.packageName }?.flow ?: emptyList())
    else -> try {
      Pictures(key, c.packageName, toBase64(art, 360, Bitmap.CompressFormat.JPEG, 82), flowOf(art))
    } catch (e: Exception) {
      Pictures(key, c.packageName, null, emptyList())
    }
  }
  pictures = made
  MediaWatch.live?.follow()
  return mapOf(
    "id" to m.getString(MediaMetadata.METADATA_KEY_MEDIA_ID),
    "title" to title,
    "artist" to (artistOf(m) ?: ""),
    "playing" to playing(c),
    "app" to c.packageName,
    "art" to made.art,
    "flow" to made.flow,
    "length" to length.toDouble(),
    "at" to positionOf(c).toDouble(),
    "extras" to extrasOf(c),
    "liked" to (context.getSharedPreferences(MEMORY, Context.MODE_PRIVATE).getString(LIKED, null) == songOf(c)),
  )
}

/**
 * Moves the parts of the music widget in place, without JavaScript. Their ids are in the widget library (patches/).
 * change adds more than the song's position.
 */
private fun pushMusic(context: Context, c: MediaController, change: (RemoteViews, (String, String) -> Int) -> Unit) {
  val manager = AppWidgetManager.getInstance(context)
  val ids = manager.getAppWidgetIds(providerOf(context, MUSIC_WIDGET))
  if (ids.isEmpty()) return
  val find = { name: String, type: String -> context.resources.getIdentifier("rn_widget$name", type, context.packageName) }
  val views = RemoteViews(context.packageName, find("", "layout"))
  val room = context.getSharedPreferences(MEMORY, Context.MODE_PRIVATE).getFloat("cubuk", 0f)
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && length > 0L) {
    views.setViewLayoutWidth(find("_music_done", "id"), room * positionOf(c) / length, TypedValue.COMPLEX_UNIT_DIP)
  }
  change(views, find)
  manager.partiallyUpdateAppWidget(ids, views)
}

private fun pushState(context: Context, c: MediaController) = pushMusic(context, c) { views, find ->
  val on = playing(c)
  val now = SystemClock.elapsedRealtime()
  val at = positionOf(c)
  // Not known yet for the new song: the redraw that follows brings the times
  if (length > 0L) {
    views.setChronometer(find("_music_past", "id"), now - at, null, on)
    views.setChronometer(find("_music_left", "id"), now + length - at, "-%s", on)
    // A resting clock counts on whenever the launcher draws the widget again; plain text stays
    if (!on) {
      views.setTextViewText(find("_music_past", "id"), DateUtils.formatElapsedTime(at / 1000))
      views.setTextViewText(find("_music_left", "id"), "-" + DateUtils.formatElapsedTime((length - at) / 1000))
    }
  }
  // The played part waves while the song runs and lies flat when it rests. A widget drawn at rest has no wave: the redraw brings it
  val memory = context.getSharedPreferences(MEMORY, Context.MODE_PRIVATE)
  val moves = on && memory.getBoolean("oynar", true) && memory.getBoolean("dalgali", true)
  views.setViewVisibility(find("_music_wavy", "id"), if (moves) View.VISIBLE else View.GONE)
  views.setViewVisibility(find("_music_flat", "id"), if (moves) View.GONE else View.VISIBLE)
  views.setViewVisibility(find("_music_beat", "id"), if (moves) View.VISIBLE else View.INVISIBLE)
  views.setImageViewResource(find("_music_key", "id"), find(if (on) "_music_pause" else "_music_play", "drawable"))
}

/**
 * Has the wallpaper, or the palette of the system, really changed? Away from the screen's thread: older phones read the picture
 * only now. It runs without the screen code, soon after every start of the phone: whatever goes wrong here must not end the app.
 */
@Synchronized
internal fun comparePaint(context: Context) {
  runCatching {
    val own = wallpaperOf(context).ifEmpty {
      Thread.sleep(1500)
      wallpaperOf(context)
    }
    val now = "$own ${paletteOf(context)}"
    val memory = context.getSharedPreferences(MEMORY, Context.MODE_PRIVATE)
    if (now == memory.getString(PAINT, null)) return
    memory.edit().putString(PAINT, now).apply()
    // JavaScript knows which widgets wear these colours
    placedWidget(context)?.let { tellWidget(context, it, "TINT") }
  }
}

/** Hands a tap on to JavaScript in the form the widget library uses for its own taps */
private fun tellWidget(context: Context, provider: ComponentName, action: String, data: Bundle = Bundle()) {
  val widget = AppWidgetManager.getInstance(context).getAppWidgetIds(provider).firstOrNull() ?: return
  context.sendBroadcast(
    Intent("${context.packageName}.WIDGET_CLICK").setComponent(provider)
      .putExtra("widgetId", widget)
      .putExtra("clickAction", action)
      .putExtra("clickActionData", data)
  )
}

/**
 * Presses the player's own like button, named by JavaScript, and shows the heart at once.
 * With a Spotify account the name is the address of the song and JavaScript asks Spotify itself.
 */
internal fun mediaLike(context: Context, id: String, on: Boolean) {
  val c = currentMedia(context) ?: return
  val account = id.startsWith("spotify:")
  when {
    account -> Unit
    id == RATING -> c.transportControls.setRating(if (c.ratingType == Rating.RATING_HEART) Rating.newHeartRating(on) else Rating.newThumbRating(on))
    id.startsWith(SHOWN) -> MediaWatch.live?.press(c.packageName, id.removePrefix(SHOWN))
    else -> c.playbackState?.customActions?.firstOrNull { it.action == id }?.let { c.transportControls.sendCustomAction(it, it.extras) }
  }
  context.getSharedPreferences(MEMORY, Context.MODE_PRIVATE).edit().putString(LIKED, if (on) songOf(c) else null).apply()
  pushMusic(context, c) { views, find ->
    views.setImageViewResource(find("_music_heart", "id"), find(if (on) "_music_heart_on" else "_music_heart", "drawable"))
    views.setDisplayedChild(find("_music_pop", "id"), 0)
    views.setViewVisibility(find("_music_pop", "id"), if (on) View.VISIBLE else View.GONE)
  }
  // The burst has eight pictures, then it is gone
  val main = Handler(Looper.getMainLooper())
  if (on) for (k in 1..8) main.postDelayed({
    pushMusic(context, c) { views, find -> if (k < 8) views.setDisplayedChild(find("_music_pop", "id"), k) else views.setViewVisibility(find("_music_pop", "id"), View.GONE) }
  }, k * 70L)
  if (account) {
    tellWidget(context, providerOf(context, MUSIC_WIDGET), "LIKE", Bundle().apply { putString("uri", id); putBoolean("on", on) })
  } else {
    MediaWatch.live?.lookAgain()
  }
}

internal fun mediaCommand(context: Context, command: String) {
  val step = when (command) {
    "louder" -> AudioManager.ADJUST_RAISE
    "quieter" -> AudioManager.ADJUST_LOWER
    "volume" -> AudioManager.ADJUST_SAME
    else -> null
  }
  if (step != null) {
    // The phone's own volume bar shows the level
    (context.getSystemService(Context.AUDIO_SERVICE) as AudioManager).adjustStreamVolume(AudioManager.STREAM_MUSIC, step, AudioManager.FLAG_SHOW_UI)
    return
  }
  val main = Handler(Looper.getMainLooper())
  // Without the service nobody reports what came of the tap
  if (MediaWatch.live == null) main.postDelayed({ refreshWidget(context, MUSIC_WIDGET) }, 1500)
  val c = currentMedia(context)
  if (c == null) {
    pressKey(
      context,
      when (command) {
        "next" -> KeyEvent.KEYCODE_MEDIA_NEXT
        "previous" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
        else -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
      }
    )
    return
  }
  when (command) {
    "next" -> c.transportControls.skipToNext()
    "previous" -> c.transportControls.skipToPrevious()
    else -> {
      val on = !playing(c)
      if (on) c.transportControls.play() else c.transportControls.pause()
      // A player that sleeps takes seconds to answer. The key turns at once, and back again if nothing came of it
      pushMusic(context, c) { views, find -> views.setImageViewResource(find("_music_key", "id"), find(if (on) "_music_pause" else "_music_play", "drawable")) }
      main.postDelayed({ currentMedia(context)?.let { pushState(context, it) } }, 6000)
    }
  }
}

/**
 * Android gives access to the playing song only through this service. Of the notifications it looks at one: that of
 * the player, and there only at the names of its buttons.
 */
class MediaWatch : NotificationListenerService() {
  private val handler = Handler(Looper.getMainLooper())
  private var watched: List<MediaController> = emptyList()
  private var last = ""
  private var played: Boolean? = null
  private val awake: Boolean
    get() = (getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive

  private val callback = object : MediaController.Callback() {
    override fun onMetadataChanged(metadata: MediaMetadata?) = changed()
    override fun onPlaybackStateChanged(state: PlaybackState?) = changed()
    override fun onSessionDestroyed() = soon()
  }

  private val sessions = MediaSessionManager.OnActiveSessionsChangedListener { list ->
    watch(list ?: emptyList())
    changed()
  }

  private val refresh = Runnable {
    // Nobody sees it: many songs may go by, the screen coming on asks once
    if (!awake) return@Runnable
    val c = currentMedia(this)
    val m = c?.metadata
    // Players report their position all the time. Only a new song, artist or state redraws the widget.
    val now = listOf(
      c?.packageName,
      m?.getString(MediaMetadata.METADATA_KEY_TITLE),
      m?.getString(MediaMetadata.METADATA_KEY_ARTIST),
      // Some players send the length a moment after the name: without it there is no bar and no times
      m?.getLong(MediaMetadata.METADATA_KEY_DURATION),
      m?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART) != null || m?.getBitmap(MediaMetadata.METADATA_KEY_ART) != null,
      c?.let { playing(it) },
      // The heart of the player changes its name or its picture when it is pressed
      c?.playbackState?.customActions?.joinToString { "${it.action}${it.name}${it.icon}" },
      liking,
    ).joinToString("|")
    if (now != last) {
      last = now
      refreshWidget(this, MUSIC_WIDGET)
      // The pet dances while music plays, whatever the song
      val plays = c != null && playing(c)
      if (plays != played) refreshWidget(this, "PetWidget")
      played = plays
    }
  }

  private fun soon() {
    // Name, cover and length of a new song come one after the other: wait just long enough for most of them
    handler.removeCallbacks(refresh)
    handler.postDelayed(refresh, 120)
  }

  private var liking = 0
  /** After a tap on the heart: shows what the player made of it, also if it reports nothing */
  fun lookAgain() {
    handler.postDelayed({
      liking++
      soon()
    }, 1200)
  }

  private val tick = Runnable { move(false) }

  /** Moves the bar every second while the song plays and the screen is on; all: the times and the keys too. The screen coming on starts it again */
  private fun move(all: Boolean) {
    handler.removeCallbacks(tick)
    if (!getSharedPreferences(MEMORY, Context.MODE_PRIVATE).getBoolean("canli", false)) return
    if (!awake) return
    val c = currentMedia(this) ?: return
    if (all) {
      measure(c.metadata)
      pushState(this, c)
    } else {
      pushMusic(this, c) { _, _ -> }
    }
    if (playing(c)) handler.postDelayed(tick, 1000)
  }

  private fun changed() {
    move(true)
    soon()
  }

  /** The widget was just drawn: keep it moving */
  fun follow() {
    handler.removeCallbacks(tick)
    handler.postDelayed(tick, 1500)
  }

  fun buttonsOf(app: String): List<Notification.Action> {
    val all: Array<StatusBarNotification>? = try {
      activeNotifications
    } catch (e: RuntimeException) {
      null
    }
    val player = all?.firstOrNull { it.packageName == app && it.notification.extras.containsKey(Notification.EXTRA_MEDIA_SESSION) }
    return player?.notification?.actions?.toList() ?: emptyList()
  }

  fun press(app: String, name: String) {
    try {
      buttonsOf(app).firstOrNull { it.title?.toString() == name }?.actionIntent?.send()
    } catch (e: PendingIntent.CanceledException) {
      return
    }
  }

  private fun watch(list: List<MediaController>) {
    watched.forEach { it.unregisterCallback(callback) }
    watched = list
    watched.forEach { it.registerCallback(callback, handler) }
  }

  private val paint = Runnable { Thread { comparePaint(this) }.start() }

  /** One wallpaper may report several times, and the palette follows a moment later */
  private fun lookAtPaint() {
    // An older phone tells no colours
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) return
    handler.removeCallbacks(paint)
    handler.postDelayed(paint, 1500)
  }

  /** Made when it is first needed: Android 7 and 8.0 do not know this class */
  private val repainted by lazy {
    WallpaperManager.OnColorsChangedListener { _, which -> if ((which and WallpaperManager.FLAG_SYSTEM) != 0) lookAtPaint() }
  }

  /** The palette of the system comes this way, once it is in place: after the wallpaper's own report, sometimes long after */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    lookAtPaint()
  }

  /** This service lives as long as the phone runs, so it also sees the unlock and the way home: the water moves when somebody looks */
  private val unlock = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = when (intent.action) {
      Intent.ACTION_SCREEN_ON -> changed()
      Intent.ACTION_USER_PRESENT -> Slosh.start(context, 45f)
      // The key says homekey, the swipe up on Xiaomi fs_gesture
      else -> if (intent.getStringExtra("reason") in setOf("homekey", "fs_gesture")) Slosh.start(context, 30f, 4500) else Unit
    }
  }
  private var watching = false

  override fun onListenerConnected() {
    if (!watching) {
      val moments = IntentFilter(Intent.ACTION_USER_PRESENT)
      moments.addAction(Intent.ACTION_SCREEN_ON)
      @Suppress("DEPRECATION") // Apps may no longer send it, the system still does
      moments.addAction(Intent.ACTION_CLOSE_SYSTEM_DIALOGS)
      ContextCompat.registerReceiver(this, unlock, moments, ContextCompat.RECEIVER_NOT_EXPORTED)
      // Colours are no reason to end the app at every start of the phone
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) runCatching { WallpaperManager.getInstance(this).addOnColorsChangedListener(repainted, handler) }
    }
    watching = true
    try {
      val manager = getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
      val me = ComponentName(this, MediaWatch::class.java)
      manager.removeOnActiveSessionsChangedListener(sessions)
      manager.addOnActiveSessionsChangedListener(sessions, me, handler)
      watch(manager.getActiveSessions(me))
    } catch (e: SecurityException) {
      return
    }
    live = this
    changed()
    lookAtPaint()
  }

  override fun onListenerDisconnected() {
    if (watching) {
      unregisterReceiver(unlock)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) runCatching { WallpaperManager.getInstance(this).removeOnColorsChangedListener(repainted) }
    }
    watching = false
    live = null
    handler.removeCallbacks(tick)
    (getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager).removeOnActiveSessionsChangedListener(sessions)
    watch(emptyList())
  }

  companion object {
    /** The connected service; null while Android has it switched off */
    @Volatile
    var live: MediaWatch? = null
      private set
  }
}
