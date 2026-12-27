package expo.modules.panom

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** So many early deaths in a row are enough, whatever caused them. A crash is enough by itself */
private const val ENOUGH = 3

/** After this long in sight, in milliseconds, it has shown that it holds */
private const val LASTS = 8000L

/**
 * Something new on the screen must not lock its owner out: the screen code of an update only comes after a start that survives.
 * While it is in sight for the first seconds of a process, that process is noted on the disk. The next one that finds the note of
 * a dead process asks Android how it ended, and after a crash the app goes without. A new update or a new APK tries once more.
 */
class Trial(private val name: String) {
  private val clock = Handler(Looper.getMainLooper())
  private var open = false
  /** It has held in this process */
  private var held = false

  private fun store(context: Context) = context.getSharedPreferences(name, Context.MODE_PRIVATE)

  /** May it be shown? JavaScript asks when it starts. tag: the update that is running */
  @Synchronized
  fun allows(context: Context, tag: String): Boolean = runCatching {
    val s = store(context)
    val me = Process.myPid()
    val era = "${context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime} $tag"
    // The app may take on an update while it runs: its own note stays, and the new screen code has yet to show that it holds
    if (s.getString("era", null) != era) {
      held = false
      s.edit().clear().putString("era", era).putInt("pid", if (open) me else 0).commit()
    }
    val pid = s.getInt("pid", 0)
    if (pid != 0 && pid != me) s.edit().putInt("pid", 0).putInt("deaths", s.getInt("deaths", 0) + if (crashed(context, pid)) ENOUGH else 1).commit()
    s.getInt("deaths", 0) < ENOUGH
  }.getOrDefault(false)

  /** It comes in sight */
  @Synchronized
  fun begin(context: Context) {
    if (open || held) return
    open = true
    // On the disk before the first frame: a crash does not wait
    runCatching { store(context).edit().putInt("pid", Process.myPid()).commit() }
    clock.postDelayed({
      held = true
      end(context)
    }, LASTS)
  }

  /** It has held, or its owner has left in the usual way */
  @Synchronized
  fun end(context: Context) {
    if (!open) return
    open = false
    clock.removeCallbacksAndMessages(null)
    // Right after its owner has left, the process may be frozen and then killed: it would not get to write this later
    runCatching { store(context).edit().putInt("pid", 0).putInt("deaths", 0).run { if (held) apply() else commit() } }
  }
}

/** Android remembers how a process ended, since version 11. Where it does not know, the worst is assumed */
private fun crashed(context: Context, pid: Int): Boolean {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return true
  val end = (context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getHistoricalProcessExitReasons(context.packageName, pid, 1).firstOrNull() ?: return true
  return when (end.reason) {
    ApplicationExitInfo.REASON_SIGNALED -> end.status != Process.SIGNAL_KILL
    ApplicationExitInfo.REASON_UNKNOWN, ApplicationExitInfo.REASON_CRASH, ApplicationExitInfo.REASON_CRASH_NATIVE, ApplicationExitInfo.REASON_ANR, ApplicationExitInfo.REASON_INITIALIZATION_FAILURE -> true
    else -> false
  }
}

/** Every tab page (GlassPage), the glass and the wallpaper behind the app */
internal val glassTrial = Trial("panom_glass")
internal val petTrial = Trial("panom_pet")

/** A view that is on trial while it is new on the screen */
abstract class TrialView(context: Context, appContext: AppContext, private val trial: Trial) : ExpoView(context, appContext) {
  init {
    trial.begin(context)
  }

  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(visibility)
    if (visibility == VISIBLE) trial.begin(context)
    // A view hears the same when only its page leaves the window
    else if (windowVisibility != VISIBLE) trial.end(context)
  }

  /** Comes before the window is hidden: swiped off the list of recent apps, the process may not live to hear that */
  override fun onWindowFocusChanged(hasWindowFocus: Boolean) {
    super.onWindowFocusChanged(hasWindowFocus)
    if (hasWindowFocus) trial.begin(context) else trial.end(context)
  }
}
