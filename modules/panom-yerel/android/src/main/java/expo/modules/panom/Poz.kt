package expo.modules.panom

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Poses of the puppet as pictures, for the frames of the home screen: there a pet is a row of bitmaps, and until now
 * each was the one whole picture stretched or turned. JavaScript names the postures (src/core/poz.ts), this draws them
 * once with the same warp as the living view and keeps them as files; the widget library reads them like any picture.
 */
internal val poseTrial = Trial("panom_poz")

object Poses {
  private val worker = Executors.newSingleThreadExecutor()
  /** The system may empty this folder: the pictures are then drawn again */
  private const val MOST = 24L shl 20

  private fun dir(context: Context) = File(context.cacheDir, "poz")
  private fun file(context: Context, key: String, i: Int) = File(dir(context), "${key}_$i.png")

  /** The addresses of a set that is complete, else nothing */
  fun files(context: Context, key: String, count: Int): List<String> = runCatching {
    (0 until count).map { file(context, key, it) }.takeIf { all -> all.all { it.length() > 0 } }?.map { "file://${it.path}" }
  }.getOrNull() ?: emptyList()

  /**
   * The phone freezes and kills the process soon after a widget's task: a set may be started again and again. What
   * is drawn stays, so each try gets further; and a set that was started twice without an end waits before the
   * third try, four times longer before each one after, at most six hours
   */
  private fun mayTry(context: Context, key: String): Boolean {
    val s = context.getSharedPreferences("panom_poz_tries", Context.MODE_PRIVATE)
    val tries = s.getInt("n$key", 0)
    val now = System.currentTimeMillis()
    val since = now - s.getLong("t$key", 0)
    if (tries >= 2 && since >= 0 && since < minOf(6 * 3600000L, 600000L shl (2 * minOf(tries - 2, 4)))) return false
    // On the disk at once: the kill does not wait
    s.edit().putInt("n$key", tries + 1).putLong("t$key", now).commit()
    return true
  }

  /**
   * look: as for PetView, its box in pixels. frames: for each pose the posture as live() and limbs() write it, then
   * breath and the lag of the hair sideways and down. tag: the update that is running
   */
  fun draw(context: Context, key: String, look: Map<String, Any?>, frames: List<List<Double>>, tag: String, then: (List<String>) -> Unit) {
    val app = context.applicationContext
    worker.execute {
      // An error too, such as no memory: the widget then keeps its old frames. A crash would come back with every
      // drawing of the widget, so the watchman of the living views (Trial.kt) stands here as well; a new update tries again
      val done = try {
        if (!poseTrial.allows(app, tag) || !mayTry(app, key)) emptyList() else {
          poseTrial.begin(app)
          paint(app, key, look, frames)
          files(app, key, frames.size).also { if (it.isNotEmpty()) app.getSharedPreferences("panom_poz_tries", Context.MODE_PRIVATE).edit().remove("n$key").remove("t$key").apply() }
        }
      } catch (e: Throwable) {
        emptyList()
      }
      poseTrial.end(app)
      then(done)
    }
  }

  private fun paint(context: Context, key: String, map: Map<String, Any?>, frames: List<List<Double>>) {
    val l = Look(map)
    val wide = l.box[2].roundToInt()
    val high = l.box[3].roundToInt()
    require(wide in 16..1024 && high in 16..1280 && frames.size in 1..40 && key.all { it.isLetterOrDigit() })
    val count = max(1, l.parts.size)
    val arts = (0 until count).map { i -> Arts.now(context, l.parts.getOrNull(i)?.uri ?: l.art, wide, l.parts.getOrNull(i)?.cut) ?: throw IllegalStateException("art") }
    val winks = (0 until count).map { i ->
      val part = l.parts.getOrNull(i)
      (if (part == null) l.wink else part.wink).takeIf { it.isNotEmpty() }?.let { Arts.now(context, it, wide, part?.cut ?: floatArrayOf(l.shape[9].toFloat(), l.shape[10].toFloat())) }
    }
    // Finer than on the living view: nobody waits for these, and each is looked at for seconds
    val cell = max(wide / 28f, 8f)
    val meshes = arts.mapIndexed { i, art -> Mesh(art, if (l.parts.isEmpty()) -1 else i, cell, wide.toFloat(), high.toFloat()) }
    val lids = winks.mapIndexed { i, art -> art?.let { Mesh(it, meshes[i].part, cell, wide.toFloat(), high.toFloat()) } }
    val v = DoubleArray(POSTURE)
    val bend = Bend(v, 1f)
    val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
    val folder = dir(context).apply { mkdirs() }
    prune(folder)
    frames.forEachIndexed { n, frame ->
      // Left by a try that did not live to its end
      if (file(context, key, n).length() > 0) return@forEachIndexed
      val own = frame.size - 3
      require(own in 10..BREATH)
      v.fill(0.0)
      for (i in 0 until own) v[i] = frame[i]
      v[BREATH] = frame[own]
      bend.lagX = frame[own + 1]
      bend.lagY = frame[own + 2]
      bend.tailMid = v[TAIL]
      bend.tailTip = v[TAIL]
      val bitmap = Bitmap.createBitmap(wide, high, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      for (i in meshes.indices) {
        // A frame stands for a quarter of a second: a part is there or it is not
        if ((l.parts.getOrNull(i)?.show ?: -1).let { it >= 0 && v[LIMB + it] < 0.5 }) continue
        val m = meshes[i]
        bend.fill(l, m)
        paint.alpha = 255
        canvas.drawBitmapMesh(m.art.bitmap, m.cols, m.rows, m.next, 0, null, 0, paint)
        lids[i]?.takeIf { v[BLINK] > 0 }?.let { lid ->
          bend.fill(l, lid)
          paint.alpha = (v[BLINK].coerceIn(0.0, 1.0) * 255).roundToInt()
          canvas.drawBitmapMesh(lid.art.bitmap, lid.cols, lid.rows, lid.next, 0, null, 0, paint)
        }
      }
      // Whole or not at all: a reader never finds half a picture
      val half = File(folder, "${key}_$n.yarim")
      half.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
      bitmap.recycle()
      if (!half.renameTo(file(context, key, n))) throw IllegalStateException("file")
    }
  }

  /** Sets of outfits that are no longer worn pile up: the oldest files go first */
  private fun prune(folder: File) {
    val all = folder.listFiles()?.sortedBy { it.lastModified() } ?: return
    var sum = all.sumOf { it.length() }
    for (f in all) {
      if (sum <= MOST) break
      sum -= f.length()
      f.delete()
    }
  }
}
