package expo.modules.panom

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock

/** As much of a shared text as a note holds */
private const val MOST = 2000

/** The add sheet with the shared text in it. Browsers send the title of the page as the subject, its address as the text */
fun shareLink(subject: String?, text: String?): Uri {
  val parts = listOf(subject, text).mapNotNull { it?.trim()?.takeIf(String::isNotEmpty) }.distinct()
  val whole = if (parts.size == 2 && parts[1].contains(parts[0])) parts[1] else parts.joinToString("\n")
  return Uri.parse("panom://ekle?tur=not&metin=" + Uri.encode(whole.take(MOST)))
}

/** When the owner last picked Panom in a share menu. A link on a web page opens the same address, but never sets this */
private var sharedAt = 0L

/** True once, right after sharing */
fun takeShared(): Boolean {
  val fresh = sharedAt > 0 && SystemClock.elapsedRealtime() - sharedAt < 60_000
  sharedAt = 0
  return fresh
}

/** Shown in the share menu of other apps; hands over to the app and is gone */
class ShareActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    sharedAt = SystemClock.elapsedRealtime()
    val link = shareLink(intent.getStringExtra(Intent.EXTRA_SUBJECT), intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString())
    startActivity(Intent(Intent.ACTION_VIEW, link).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }
}

/** What a long press on the app's icon offers */
fun putShortcuts(context: Context) {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N_MR1) return
  val list = listOf(
    Triple("is", "İş ekle", "panom://ekle?tur=is") to R.drawable.panom_kisa_is,
    Triple("not", "Not ekle", "panom://ekle?tur=not") to R.drawable.panom_kisa_not,
    Triple("su", "Bardak su", "panom://?su=1") to R.drawable.panom_kisa_su,
  ).map { (what, icon) ->
    val (id, label, uri) = what
    ShortcutInfo.Builder(context, id)
      .setShortLabel(label)
      .setIcon(Icon.createWithResource(context, icon))
      .setIntent(Intent(Intent.ACTION_VIEW, Uri.parse(uri)).setPackage(context.packageName))
      .build()
  }
  context.getSystemService(ShortcutManager::class.java)?.dynamicShortcuts = list
}

/** A tap that works in the widget and opens another app as well: passes the tap on, starts the app, is gone */
class TapActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    val app = intent.getStringExtra("open")
    val widget = intent.getStringExtra("provider")
    if (app != null && widget != null) {
      sendBroadcast(Intent("$packageName.WIDGET_CLICK").setClassName(this, widget).setData(intent.data).putExtras(intent))
      val page = intent.getStringExtra("page")?.let { Intent(Intent.ACTION_VIEW, Uri.parse(it)) }
      // The page in that app, else the app itself; without the app a web page still opens in the browser
      val open = page?.let { Intent(it).setPackage(app) }?.takeIf { it.resolveActivity(packageManager) != null }
        ?: packageManager.getLaunchIntentForPackage(app)
        ?: page?.takeIf { it.data?.scheme == "https" }
      if (open != null) runCatching { startActivity(open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
    finish()
  }
}
