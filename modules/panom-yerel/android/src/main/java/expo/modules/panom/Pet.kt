package expo.modules.panom

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.os.Handler
import android.os.Looper
import android.util.LruCache
import android.view.Choreographer
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** A picture ready to draw, cut down to what is not see-through. The sides say where it sits in its frame, as parts of the frame */
class Art(val bitmap: Bitmap, val left: Float, val top: Float, val right: Float, val bottom: Float)

/** Pictures at the size they are shown, read away from the screen's thread and shared between all pets */
object Arts {
  private val reader = Executors.newFixedThreadPool(2)
  private val main = Handler(Looper.getMainLooper())
  private val cache = object : LruCache<String, Art>(min(32L shl 20, Runtime.getRuntime().maxMemory() / 8).toInt()) {
    override fun sizeOf(key: String, value: Art) = value.bitmap.allocationByteCount
  }

  /**
   * wide: the frame's width on the screen in pixels. rows: two numbers keep only that band of the frame, top and bottom
   * as parts of it; four say that the picture is a piece of the frame and where (left, top, width, height); without
   * them the picture is the frame, and its empty margin is cut off
   */
  fun load(context: Context, uri: String, wide: Int, rows: FloatArray?, then: (Art?) -> Unit) {
    val key = "$uri@$wide@${rows?.joinToString()}"
    cache.get(key)?.let { return then(it) }
    val app = context.applicationContext
    reader.execute {
      val art = cache.get(key) ?: runCatching { read(app, uri, wide, rows) }.getOrNull()?.also { cache.put(key, it) }
      main.post { then(art) }
    }
  }

  /** The same, waited for: for one who is on a thread of its own already */
  fun now(context: Context, uri: String, wide: Int, rows: FloatArray?): Art? {
    val key = "$uri@$wide@${rows?.joinToString()}"
    return cache.get(key) ?: runCatching { read(context.applicationContext, uri, wide, rows) }.getOrNull()?.also { cache.put(key, it) }
  }

  /** The name of a resource in a built app, a file once an update brought the picture, an address while developing */
  private fun bytes(context: Context, uri: String): ByteArray = when {
    uri.startsWith("http") -> fetchBytes(uri)
    // The picture itself: how the trial on the computer hands it over
    uri.startsWith("data:") -> android.util.Base64.decode(uri.substringAfter("base64,"), android.util.Base64.DEFAULT)
    uri.startsWith("file:///android_asset/") -> context.assets.open(uri.substring(22)).use { it.readBytes() }
    uri.startsWith("file:") -> java.io.File(java.net.URI(uri)).readBytes()
    uri.startsWith("asset:/") -> context.assets.open(uri.substring(7).trimStart('/')).use { it.readBytes() }
    else -> {
      val id = listOf("drawable", "raw").firstNotNullOf { kind -> context.resources.getIdentifier(uri, kind, context.packageName).takeIf { it != 0 } }
      context.resources.openRawResource(id).use { it.readBytes() }
    }
  }

  private fun read(context: Context, uri: String, wide: Int, rows: FloatArray?): Art? {
    val data = bytes(context, uri)
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(data, 0, data.size, size)
    if (size.outWidth <= 0) return null
    val piece = rows?.takeIf { it.size == 4 }
    val want = min(size.outWidth, max((wide * (piece?.get(2) ?: 1f)).roundToInt(), 16))
    val half = BitmapFactory.Options().apply { inSampleSize = Integer.highestOneBit(max(1, size.outWidth / want)) }
    val rough = BitmapFactory.decodeByteArray(data, 0, data.size, half) ?: return null
    val full = if (rough.width > want) Bitmap.createScaledBitmap(rough, want, max(1, (rough.height.toLong() * want / rough.width).toInt()), true) else rough
    if (piece != null) return Art(full, piece[0], piece[1], piece[0] + piece[2], piece[1] + piece[3])
    val (w, h) = full.width to full.height
    var (l, t, r, b) = intArrayOf(0, 0, w, h)
    if (rows != null) {
      t = (rows[0] * h).roundToInt().coerceIn(0, h - 1)
      b = (rows[1] * h).roundToInt().coerceIn(t + 1, h)
    } else {
      val px = IntArray(w * h)
      full.getPixels(px, 0, w, 0, 0, w, h)
      l = w; t = h; r = 0; b = 0
      for (y in 0 until h) for (x in 0 until w) if (px[y * w + x] ushr 24 > 6) {
        if (x < l) l = x
        if (x >= r) r = x + 1
        if (y < t) t = y
        if (y >= b) b = y + 1
      }
      if (r <= l || b <= t) return null
      // One see-through pixel stays around it: the edge of the mesh melts into nothing
      l = max(0, l - 1); t = max(0, t - 1); r = min(w, r + 1); b = min(h, b + 1)
    }
    val cut = if (l == 0 && t == 0 && r == w && b == h) full else Bitmap.createBitmap(full, l, t, r - l, b - t)
    return Art(cut, l / w.toFloat(), t / h.toFloat(), r / w.toFloat(), b / h.toFloat())
  }
}

/**
 * A part of the puppet, as src/core/iskelet.ts describes it. turn and show: which of the numbers of limbs() gives its
 * angle and whether it is seen, -1 for none. soft, elbow, share: how the turn spreads along the part (doku.ts)
 */
internal class Part(private val p: Map<*, *>) {
  private fun list(key: String) = (p[key] as? List<*>)?.map { (it as? Number)?.toDouble() ?: 0.0 } ?: emptyList()
  // A later update of the screen code may name a number this APK does not write: such a part stands still and stays seen
  private fun int(key: String) = (p[key] as? Number)?.toInt()?.takeIf { it in 0 until LIMB_ROOM } ?: -1
  val uri = p["art"] as? String ?: ""
  val wink = p["wink"] as? String ?: ""
  val cut = list("cut").map { it.toFloat() }.toFloatArray().takeIf { it.size == 4 }
  val jx = list("joint").getOrElse(0) { 0.5 }
  val jy = list("joint").getOrElse(1) { 0.96 }
  val lo = list("range").getOrElse(0) { 0.0 }
  val hi = list("range").getOrElse(1) { 0.0 }
  val turn = int("turn")
  val way = (p["way"] as? Number)?.toDouble() ?: 1.0
  val show = int("show")
  /** Which number lifts it, as a part of the height */
  val lift = int("lift")
  val soft = list("bend").getOrElse(0) { 0.0 }
  val elbow = list("bend").getOrElse(1) { 0.0 }
  val share = list("bend").getOrElse(2) { 0.0 }
}

/** Everything JavaScript says about the pet to show; the pictures arrive later */
internal class Look(private val m: Map<String, Any?>) {
  private fun num(key: String) = (m[key] as? Number)?.toDouble() ?: 0.0
  private fun list(key: String) = (m[key] as? List<*>)?.map { (it as? Number)?.toDouble() ?: 0.0 }?.toDoubleArray() ?: DoubleArray(0)
  private fun text(key: String) = m[key] as? String ?: ""
  val art = text("art")
  val wink = text("wink")
  /** Whole pictures that stand in while ALT is 1: which act of live() each belongs to, and how much larger it is drawn from the line of the feet */
  val alts = (m["alts"] as? List<*>).orEmpty().mapNotNull { it as? Map<*, *> }.filter { it["art"] is String }
  val altCodes = alts.map { (it["code"] as? Number)?.toDouble() ?: 0.0 }
  val ground = m["ground"] == true
  /** Where the picture's frame lies inside the view, dp: the view is larger, a jump or a walk leaves the frame */
  val box = list("box").let { if (it.size == 4) it else doubleArrayOf(0.0, 0.0, 1.0, 1.0) }
  val shape = list("shape").let { if (it.size == 12) it else doubleArrayOf(0.96, 0.7, 0.5, 0.5, 0.3, 0.3, 0.2, 0.62, 0.08, 0.2, 0.45, 0.0) }
  val lag = list("lag")
  val tail = list("tail")
  val parts = (m["parts"] as? List<*>).orEmpty().mapNotNull { it as? Map<*, *> }.map { Part(it) }
  val who = Who(
    when (text("kind")) { "kedi" -> KEDI; "yak" -> YAK; else -> CLAUDE },
    text("pose"), num("roam"), num("mate"), m["greet"] == true, m["sleepy"] == true, m["tiny"] == true, m["more"] == true, m["rig"] == true,
    list("numbers").let { if (it.size >= NUMBERS) it else throw IllegalArgumentException("numbers") },
    list("acts").let { if (it.size >= 14) it else throw IllegalArgumentException("acts") },
    // An act this APK cannot play is never picked; its length is still looked up
    list("len").let { if (it.size >= 14) it else throw IllegalArgumentException("len") }
  )
  /** Back to front; a pet without parts is one picture */
  var arts: List<Art> = emptyList()
  /** The closed eyes: of the whole picture only the band of the eyes, of a puppet the picture of each part that has them */
  var winks: List<Art?> = emptyList()
  var altArts: List<Art?> = emptyList()
  val same get() = "$art|${who.pose}|${who.kind}"
}

/** One picture as a grid of points. rest: where each lies in the frame; next: computed last; now: on the screen */
internal class Mesh(val art: Art, val part: Int, cell: Float, w: Float, h: Float, val grow: Double = 1.0) {
  val cols = ceil((art.right - art.left) * w / cell).toInt().coerceIn(1, 40)
  val rows = ceil((art.bottom - art.top) * h / cell).toInt().coerceIn(1, 50)
  val rest = FloatArray((cols + 1) * (rows + 1) * 2)
  val next = FloatArray(rest.size)
  val now = FloatArray(rest.size)

  init {
    var i = 0
    for (r in 0..rows) for (c in 0..cols) {
      rest[i++] = art.left + (art.right - art.left) * c / cols
      rest[i++] = art.top + (art.bottom - art.top) * r / rows
    }
  }
}

private const val DAY = 86400000L

internal fun step(u: Double): Double {
  val c = if (u < 0) 0.0 else if (u > 1) 1.0 else u
  return c * c * (3 - 2 * c)
}

/**
 * The warp itself: from a place in the picture to a pixel, for the posture in v. The living view uses it in every
 * frame, the still poses of the home screen (Poz.kt) once for each
 */
internal class Bend(private val v: DoubleArray, private val density: Float) {
  // Hair and ears lag behind the head by this much, as parts of the width and height
  var lagX = 0.0
  var lagY = 0.0
  // The middle and the tip of the tail come after its root
  var tailMid = 0.0
  var tailTip = 0.0
  // The point being warped: no object is made for each of several hundred points in every frame
  private var ox = 0.0
  private var oy = 0.0

  fun fill(l: Look, m: Mesh) {
    val aspect = l.box[3] / l.box[2]
    var i = 0
    while (i < m.rest.size) {
      ox = m.rest[i].toDouble()
      oy = m.rest[i + 1].toDouble()
      if (m.grow != 1.0) {
        ox = 0.5 + (ox - 0.5) * m.grow
        oy = 0.923 + (oy - 0.923) * m.grow
      }
      val part = l.parts.getOrNull(m.part)
      val a = if (part == null || part.turn < 0) 0.0 else v[LIMB + part.turn].coerceIn(part.lo, part.hi) * part.way
      if (part != null && a != 0.0) {
        val dx = ox - part.jx
        val dy = (oy - part.jy) * aspect
        val far = sqrt(dx * dx + dy * dy)
        // Nothing turns at the joint itself, most of it a little further on, the rest beyond the elbow: a soft arm instead of a hinge
        val turn = Math.toRadians(a) * (if (part.soft > 0) (1 - part.share) * step(far / part.soft) + part.share * step((far - part.elbow) / (2 * part.soft) + 0.5) else 1.0)
        ox = part.jx + dx * cos(turn) - dy * sin(turn)
        oy = part.jy + (dx * sin(turn) + dy * cos(turn)) / aspect
      }
      if (part != null && part.lift >= 0) oy -= v[LIMB + part.lift]
      warp(l, aspect)
      m.next[i] = ox.toFloat()
      m.next[i + 1] = oy.toFloat()
      i += 2
    }
  }

  /** From a place in the frame (ox, oy as parts of it) to a pixel of the view */
  private fun warp(l: Look, aspect: Double) {
    val s = l.shape
    val feet = s[0]
    val waist = s[1]
    val neck = s[2]
    val u0 = ox
    val v0 = oy
    val tail = l.tail
    if (tail.size == 7) {
      val side = ox - (tail[4] + tail[6] * (oy - tail[5]))
      if (side > 0 && oy > tail[5] - 0.05) {
        // Only what lies beyond the line between body and tail, and more of it towards the tip: the root stays on the body
        val weight = step(side / 0.03) * step((oy - tail[5] + 0.05) / 0.04)
        val dx = ox - tail[0]
        val dy = (oy - tail[1]) * aspect
        val tx = tail[2] - tail[0]
        val ty = (tail[3] - tail[1]) * aspect
        val along = ((dx * tx + dy * ty) / (tx * tx + ty * ty)).coerceIn(0.0, 1.2)
        val turn = Math.toRadians((v[TAIL] * (1 - along) + (if (along < 0.5) tailMid else tailTip) * along) * (0.35 + 0.9 * along.pow(1.2)) * weight)
        ox = tail[0] + dx * cos(turn) - dy * sin(turn)
        oy = tail[1] + (dx * sin(turn) + dy * cos(turn)) / aspect
      }
    }
    // Breath lifts what is above the chest and widens the chest itself; the legs do not grow
    val breath = v[BREATH]
    oy -= breath * (feet - s[7]) * step((s[7] + s[8] - oy) / (2 * s[8]))
    val chest = (oy - s[7]) / s[8]
    ox += (ox - 0.5) * breath * 2.2 * exp(-chest * chest)
    // Pressed down it spreads at the belly and the cheeks, hardly at the feet: they do not slide
    val cheek = (oy - s[4]) / s[6]
    val spread = 0.3 + 0.95 * step((feet - oy) / (feet - waist)) + 0.25 * exp(-cheek * cheek) - 0.35 * step((s[4] - oy) / s[6] - 0.5)
    ox = 0.5 + (ox - 0.5) * (1 + (v[SX] + 0.35 * breath - 1) * spread)
    oy = feet + (oy - feet) * (v[SY] - breath)
    // The spine leans from the waist up, the head tilts a little further around the neck
    val bend = v[BEND]
    val up = max(0.0, (waist - v0) / waist)
    val neckUp = max(0.0, (waist - neck) / waist)
    // The head of a puppet turns as a part of its own
    val tilt = if (l.parts.isEmpty()) bend * 1.3 * step((neck - v0) / 0.1) else 0.0
    val nx = ox - 0.5
    ox += bend * up * up + tilt * (neck - oy) * aspect
    oy += tilt * (nx - bend * neckUp * neckUp) / aspect
    // Turning its head: the face slides further than the outline of the hair
    val fx = (u0 - s[3]) / (0.6 * s[5])
    val fy = (v0 - s[4]) / (0.6 * s[6])
    ox += bend * s[11] * exp(-fx * fx - fy * fy)
    if (lagX != 0.0 || lagY != 0.0) {
      var soft = 0.0
      var k = 0
      while (k + 4 < l.lag.size) {
        val dx = (u0 - l.lag[k]) / l.lag[k + 2]
        val dy = (v0 - l.lag[k + 1]) / l.lag[k + 3]
        soft += l.lag[k + 4] * exp(-dx * dx - dy * dy)
        k += 5
      }
      soft = min(1.0, soft)
      ox += lagX * soft
      oy += lagY * soft * 0.7
    }
    // The whole pet, around its feet
    val w = l.box[2] * density
    val h = l.box[3] * density
    val px = (ox - 0.5) * w
    val py = (oy - feet) * h
    val turn = Math.toRadians(v[TURN])
    ox = (l.box[0] + (0.5 + v[DX] + v[WALK]) * l.box[2]) * density + px * cos(turn) - py * sin(turn)
    oy = (l.box[1] + (feet + v[DY]) * l.box[3]) * density + px * sin(turn) + py * cos(turn)
  }
}

/**
 * The living pet as one view. The whole picture is a mesh that is warped in every frame: the spine bends, the head
 * tilts and the face slides over the hair, the chest breathes, cheeks and belly squash, hair and ears come after and
 * settle, the tail curls along its length. A pet with layers is a small skeleton: every part is a mesh of its own
 * that turns softly around its joint and then goes through the same warp, so nothing comes apart.
 * The posture is computed here from the clock (Canli.kt); JavaScript only says which pet, and where the finger is.
 */
class PetView(context: Context, appContext: AppContext) : TrialView(context, appContext, petTrial), Choreographer.FrameCallback {
  private val onFail by EventDispatcher<Map<String, Any>>()
  private val density = resources.displayMetrics.density

  private var wanted: Look? = null
  private var look: Look? = null
  /** Waits for the most squashed moment of a small bounce: the picture changes there */
  private var pending: Look? = null
  private var popAt = -1.0
  private var meshes: List<Mesh> = emptyList()
  private var winkMeshes: List<Mesh?> = emptyList()
  private var altMeshes: List<Mesh?> = emptyList()
  /** Which of them is seen, or was last */
  private var altAt = 0
  private var told: Map<String, Any?>? = null
  private var broken = false
  private var soon: List<String> = emptyList()
  val ready get() = look != null

  // As REST in canli.ts: the straight right arm is seen before the first posture
  private val v = DoubleArray(POSTURE).also { it[SX] = 1.0; it[SY] = 1.0; it[LIMB + ARM_R_ON] = 1.0 }
  /** How much of each part is seen: one shape of an arm fades into the other instead of jumping */
  private var seenParts = DoubleArray(0)
  private var shownParts = 0.0
  /** Lean, squash, tickle, cookie near, stroke, talking */
  private val feel = DoubleArray(6)
  private var gain = 0.0
  private var mix = 0.0
  private var last = 0.0
  // Hair and ears: a spring that follows the head
  private var hairX = 0.0
  private var hairY = 0.0
  private var speedX = 0.0
  private var speedY = 0.0
  private var shownBlink = 0.0
  private var shownMix = 0.0

  private var running = false
  private var seen = false
  private var ticking = false
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
  private val shade = Paint(Paint.ANTI_ALIAS_FLAG)
  private val rect = RectF()
  private val bend = Bend(v, density)

  init {
    setWillNotDraw(false)
    shade.shader = RadialGradient(0f, 0f, 1f, 0x52000000, 0, Shader.TileMode.CLAMP)
  }

  fun show(map: Map<String, Any?>) {
    // The same description again, as when another prop of the view changed: nothing to read or build
    if (map == told) return
    told = map
    val next = try { Look(map) } catch (e: Exception) { return fail("look") }
    wanted = next
    val wide = (next.box[2] * density).roundToInt()
    val count = max(1, next.parts.size)
    var left = 2 * count + next.alts.size
    val alts = arrayOfNulls<Art>(next.alts.size)
    val arts = arrayOfNulls<Art>(count)
    val winks = arrayOfNulls<Art>(count)
    val done = {
      if (--left == 0 && wanted === next) {
        if (arts.any { it == null }) fail(next.art) else {
          next.arts = arts.filterNotNull()
          next.winks = winks.toList()
          next.altArts = alts.toList()
          arrive(next)
        }
      }
    }
    // A missing blink or greeting picture is no failure
    for (i in 0 until count) {
      val part = next.parts.getOrNull(i)
      val wink = if (part == null) next.wink else part.wink
      Arts.load(context, part?.uri ?: next.art, wide, part?.cut) { arts[i] = it; done() }
      if (wink.isEmpty()) done() else Arts.load(context, wink, wide, part?.cut ?: floatArrayOf(next.shape[9].toFloat(), next.shape[10].toFloat())) { winks[i] = it; done() }
    }
    next.alts.forEachIndexed { i, alt -> Arts.load(context, alt["art"] as String, wide, null) { alts[i] = it; done() } }
    // Whichever of the two comes first from JavaScript
    warm(soon)
  }

  private fun arrive(next: Look) {
    val old = look
    if (old != null && old.same != next.same && gain > 0.5) {
      pending = next
      if (popAt < 0) popAt = last
    } else put(next)
  }

  private fun put(next: Look) {
    try {
      look = next
      pending = null
      build()
      compute()
      commit()
      tick()
    } catch (e: Exception) {
      fail("put")
    }
  }

  /** Pictures that will be shown soon: read now, so the change does not wait for them */
  fun warm(uris: List<String>) {
    soon = uris
    val wide = ((wanted?.box?.get(2) ?: return) * density).roundToInt()
    uris.forEach { Arts.load(context, it, wide, null) {} }
  }

  fun feel(values: List<Double>) {
    for (i in 0 until min(feel.size, values.size)) feel[i] = values[i]
  }

  fun run(on: Boolean) {
    running = on
    tick()
  }

  private fun fail(what: String) {
    broken = true
    runCatching { onFail(mapOf("what" to what)) }
    invalidate()
  }

  private fun build() {
    val l = look ?: return
    val w = (l.box[2] * density).toFloat()
    val h = (l.box[3] * density).toFloat()
    // Fine enough for a tail to curl, never finer than a fingertip of pixels: a small pet needs fewer points
    val cell = max(w / 22, 12f)
    meshes = l.arts.mapIndexed { i, art -> Mesh(art, if (l.parts.isEmpty()) -1 else i, cell, w, h) }
    winkMeshes = l.winks.mapIndexed { i, art -> art?.let { Mesh(it, meshes[i].part, cell, w, h) } }
    // What limbs() said last, or the pet at rest: of an arm with three shapes only the straight one is seen
    seenParts = DoubleArray(meshes.size) { i -> l.parts.getOrNull(i)?.show?.takeIf { it >= 0 }?.let { v[LIMB + it] } ?: 1.0 }
    altMeshes = l.altArts.mapIndexed { i, art -> art?.let { Mesh(it, -1, cell, w, h, (l.alts[i]["grow"] as? Number)?.toDouble() ?: 1.0) } }
    altAt = 0
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (look != null) try {
      compute()
      commit()
    } catch (e: Exception) {
      fail("size")
    }
  }

  // ---- The clock

  override fun onVisibilityAggregated(isVisible: Boolean) {
    super.onVisibilityAggregated(isVisible)
    seen = isVisible
    tick()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    tick()
  }

  override fun onDetachedFromWindow() {
    Choreographer.getInstance().removeFrameCallback(this)
    ticking = false
    super.onDetachedFromWindow()
  }

  /** Runs while the pet is seen and moving, and a moment longer until it stands straight again */
  private fun tick() {
    if (ticking || look == null || !isAttachedToWindow || !seen || (!running && gain <= 0.0)) return
    ticking = true
    Choreographer.getInstance().postFrameCallback(this)
  }

  override fun doFrame(frameTimeNanos: Long) {
    ticking = false
    try {
      // The clock of JavaScript: two pets, and the pet on another phone, turn to each other at the same moment
      val t = (System.currentTimeMillis() % DAY).toDouble()
      // Sixty postures a second are enough; on a 120 Hz screen every other frame is skipped
      if (abs(t - last) >= 14) at(t)
    } catch (e: Exception) {
      fail("frame")
      return
    }
    tick()
  }

  /** The posture at t, milliseconds of the day; drawn only if something moved by a pixel */
  fun at(t: Double) {
    val l = look ?: return
    val dt = (t - last).let { if (it <= 0 || it > 250) 16.0 else it }
    val fresh = last == 0.0 || abs(t - last) > 250
    last = t
    gain = if (running) min(1.0, gain + dt / 500) else max(0.0, gain - dt / 180)
    var pop = 0.0
    if (popAt >= 0) {
      val e = t - popAt
      pop = if (e < 0 || e > 700) 0.0 else if (e < 70) 0.7 * e / 70 else 0.7 * exp(-(e - 70) / 120) * cos((e - 70) * Math.PI * 2 / 300)
      val next = pending
      if (next != null && (e < 0 || e >= 70)) {
        look = next
        pending = null
        build()
        return at(t)
      }
      if (e < 0 || e > 700) popAt = -1.0
    }
    live(v, t, l.who, feel[0], feel[1] + pop, feel[2], feel[3], feel[4], gain)
    if (l.parts.isNotEmpty()) {
      limbs(v, t, l.who, feel[0], feel[1] + pop, feel[2], feel[3], feel[4], gain, feel[5])
      for (i in l.parts.indices) {
        val want = l.parts[i].show.let { if (it < 0) 1.0 else v[LIMB + it] }
        seenParts[i] = if (fresh) want else if (want > seenParts[i]) min(want, seenParts[i] + dt / 90) else max(want, seenParts[i] - dt / 90)
      }
    }
    if (v[ALT] > 0) l.altCodes.indexOf(v[CODE]).let { if (it >= 0) altAt = it }
    val alt = if (altMeshes.getOrNull(altAt) != null && (v[ALT] <= 0 || l.altCodes[altAt] == v[CODE])) v[ALT] else 0.0
    mix = if (alt > mix) min(alt, mix + dt / 90) else max(alt, mix - dt / 90)

    val s = l.shape
    val aspect = l.box[3] / l.box[2]
    val headX = v[DX] + v[WALK] + v[BEND] + sin(Math.toRadians(v[TURN])) * (s[0] - s[4]) * aspect
    val headY = v[DY] + (v[SY] - 1) * (s[4] - s[0])
    if (fresh) {
      hairX = headX; hairY = headY; speedX = 0.0; speedY = 0.0
      bend.tailMid = v[TAIL]; bend.tailTip = v[TAIL]
    }
    // 2.3 swings a second, dying out in about three
    var left = dt
    while (left > 0) {
      val d = min(left, 8.0) / 1000
      speedX += (-210 * (hairX - headX) - 8 * speedX) * d
      speedY += (-210 * (hairY - headY) - 8 * speedY) * d
      hairX += speedX * d
      hairY += speedY * d
      left -= 8
    }
    bend.lagX = (hairX - headX).coerceIn(-0.06, 0.06) * gain
    bend.lagY = (hairY - headY).coerceIn(-0.04, 0.04) * gain
    bend.tailMid += (v[TAIL] - bend.tailMid) * min(1.0, dt / 80)
    bend.tailTip += (bend.tailMid - bend.tailTip) * min(1.0, dt / 130)

    compute()
    var moved = 0f
    for (m in meshes) for (i in m.next.indices) moved = max(moved, abs(m.next[i] - m.now[i]))
    altMeshes.getOrNull(altAt)?.takeIf { mix > 0 }?.let { m -> for (i in m.next.indices) moved = max(moved, abs(m.next[i] - m.now[i])) }
    // The lid comes down in five steps: not every value in between is worth a frame
    val lids = v[BLINK] != shownBlink && (v[BLINK] == 0.0 || v[BLINK] == 1.0 || abs(v[BLINK] - shownBlink) >= 0.2)
    if (moved >= 0.75f || lids || mix != shownMix || seenParts.sum() != shownParts) commit()
  }

  private fun commit() {
    for (m in meshes) System.arraycopy(m.next, 0, m.now, 0, m.next.size)
    for (m in winkMeshes) m?.let { System.arraycopy(it.next, 0, it.now, 0, it.next.size) }
    shownParts = seenParts.sum()
    altMeshes.getOrNull(altAt)?.let { System.arraycopy(it.next, 0, it.now, 0, it.next.size) }
    shownBlink = v[BLINK]
    shownMix = mix
    invalidate()
  }

  // ---- The warp

  private fun compute() {
    val l = look ?: return
    for (m in meshes) bend.fill(l, m)
    for (m in winkMeshes) m?.let { bend.fill(l, it) }
    altMeshes.getOrNull(altAt)?.let { bend.fill(l, it) }
  }

  // ---- Drawing

  private fun plain(canvas: Canvas, l: Look, art: Art) {
    val d = density
    rect.set(((l.box[0] + art.left * l.box[2]) * d).toFloat(), ((l.box[1] + art.top * l.box[3]) * d).toFloat(), ((l.box[0] + art.right * l.box[2]) * d).toFloat(), ((l.box[1] + art.bottom * l.box[3]) * d).toFloat())
    canvas.drawBitmap(art.bitmap, null, rect, paint)
  }

  private fun mesh(canvas: Canvas, m: Mesh, alpha: Double) {
    paint.alpha = (alpha * 255).roundToInt().coerceIn(0, 255)
    canvas.drawBitmapMesh(m.art.bitmap, m.cols, m.rows, m.now, 0, null, 0, paint)
    paint.alpha = 255
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val l = look ?: return
    if (!broken) try {
      if (l.ground) shadow(canvas, l)
      // Another whole picture comes in over the usual one, and is whole before that one thins out: at no moment does
      // the ground show through both. Several see-through parts are faded together, as one
      val usual = min(1.0, (1 - shownMix) / 0.4)
      if (usual > 0) {
        val layer = usual < 1 && meshes.size > 1
        if (layer) canvas.saveLayerAlpha(null, (usual * 255).roundToInt())
        val all = if (layer) 1.0 else usual
        for (i in meshes.indices) {
          // The same between two shapes of an arm
          val part = min(1.0, seenParts.getOrElse(i) { 1.0 } / 0.4) * all
          if (part <= 0) continue
          mesh(canvas, meshes[i], part)
          winkMeshes.getOrNull(i)?.takeIf { shownBlink > 0 }?.let { mesh(canvas, it, shownBlink * part) }
        }
        if (layer) canvas.restore()
      }
      altMeshes.getOrNull(altAt)?.takeIf { shownMix > 0 }?.let { mesh(canvas, it, min(1.0, shownMix / 0.4)) }
      return
    } catch (e: Exception) {
      fail("draw")
    }
    // Whatever went wrong, the plain picture stays
    runCatching { l.arts.forEach { plain(canvas, l, it) } }
  }

  /** Under the feet: smaller and paler in the air, wider when pressed down */
  private fun shadow(canvas: Canvas, l: Look) {
    val d = density
    val w = (l.box[2] * d).toFloat()
    val h = (l.box[3] * d).toFloat()
    val wide = (0.36f * w * (v[SX] + v[DY] * 3)).toFloat()
    val high = 0.0425f * h
    if (wide <= 0) return
    val cx = ((l.box[0] + (0.5 + v[DX] + v[WALK]) * l.box[2]) * d).toFloat()
    val cy = (l.box[1] * d).toFloat() + 0.9575f * h
    shade.alpha = ((1 + v[DY] * 5).coerceIn(0.0, 1.0) * 255).roundToInt()
    canvas.save()
    canvas.translate(cx, cy)
    canvas.scale(wide, high)
    canvas.drawCircle(0f, 0f, 1f, shade)
    canvas.restore()
  }
}
