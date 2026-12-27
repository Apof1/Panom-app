package expo.modules.panom

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * The pet's posture from the clock, line by line the same as live(), play() and pick() in src/core/canli.ts and
 * limbs() in src/core/iskelet.ts. The personality numbers are not here: JavaScript sends its own table (numbersOf),
 * and Doku.java compares both sides for the same inputs. Change the two together.
 */
internal const val SX = 0
internal const val SY = 1
internal const val TURN = 2
internal const val DX = 3
internal const val DY = 4
internal const val BEND = 5
internal const val TAIL = 6
internal const val BLINK = 7
internal const val ALT = 8
internal const val WALK = 9
private const val LAG = 10
private const val LAST = 11
private const val ACT = 12
internal const val CODE = 22
private const val PHASE = 23
private const val PAIR = 24
/** From here on what limbs() writes, in the order of iskelet.ts. JavaScript names a part's angle by its place here */
internal const val LIMB = 25
/** How many numbers of limbs() a part may point at: room for those a later update of the screen code names */
internal const val LIMB_ROOM = 30
private const val ARM_L = 0
private const val ARM_R = 1
private const val HEAD = 2
private const val WAVE = 3
private const val WAVE_TURN = 4
private const val MOUTH = 5
internal const val ARM_R_ON = 6
private const val LEG_L = 7
private const val LEG_R = 8
private const val HIND_L = 9
private const val HIND_R = 10
private const val WAG = 11
private const val PAW = 12
private const val PAW_UP = 13
// Only here, behind everything JavaScript may ever write: the memory of limbs(), and how much of SY is breath,
// so that the mesh can put it into the chest alone
private const val SWING = 60
private const val SWUNG = 61
internal const val BREATH = 62
internal const val POSTURE = 64

// Where numbersOf() puts each number
private const val N_BREATH = 0
private const val N_DEEP = 1
private const val N_SWAY = 2
private const val N_SWAY_MS = 3
private const val N_SHIFT = 4
private const val N_LEAN = 5
private const val N_BLINK = 6
private const val N_LID = 7
private const val N_TWICE = 10
private const val N_EVERY = 11
private const val N_TAIL = 12
private const val N_WAG = 13
private const val N_HOP = 14
private const val N_BOUNCE = 15
private const val N_PACE = 16
private const val N_FOOT = 17
private const val N_MATE_MS = 18
private const val N_MATE_LEN = 19
internal const val NUMBERS = 20

private const val TAU = Math.PI * 2
internal const val CLAUDE = 0
internal const val KEDI = 1
internal const val YAK = 2

/** n: the numbers of this pet; acts: how often it does each thing by itself; len: how long each lasts. All three from JavaScript */
class Who(val kind: Int, val pose: String, val roam: Double, val mate: Double, val greet: Boolean, val sleepy: Boolean, val tiny: Boolean, val more: Boolean, val rig: Boolean, val n: DoubleArray, val acts: DoubleArray, val len: DoubleArray)

// StrictMath is the same fdlibm as JavaScript's: the result is multiplied by tens of thousands, so the last bit counts
private fun rnd(n: Double, salt: Double): Double {
  val x = StrictMath.sin((n % 100003) * 127.1 + salt * 311.7) * 43758.5453
  return x - floor(x)
}

private fun ease(u: Double): Double {
  val c = if (u < 0) 0.0 else if (u > 1) 1.0 else u
  return c * c * (3 - 2 * c)
}

private fun bump(u: Double, rise: Double, fall: Double) = if (u <= 0 || u >= 1) 0.0 else if (u < rise) ease(u / rise) else if (u > 1 - fall) ease((1 - u) / fall) else 1.0

private fun hill(u: Double, c: Double, w: Double): Double {
  val d = (u - c) / w
  return exp(-d * d)
}

private fun hopY(u: Double): Double {
  val a = (u - 0.17) / 0.46
  return if (a <= 0 || a >= 1) 0.0 else 4 * a * (1 - a)
}

private fun hopS(u: Double): Double {
  if (u <= 0 || u >= 1) return 0.0
  return (-hill(u, 0.1, 0.07) + 0.6 * hill(u, 0.25, 0.06) + 0.5 * hill(u, 0.56, 0.05) - 1.1 * hill(u, 0.68, 0.055) + 0.35 * hill(u, 0.8, 0.05)) * min(1.0, min(u / 0.05, (1 - u) / 0.1))
}

private fun side(n: Double): Double {
  val r = rnd(n, 3.0)
  return if (r < 0.36) -1.0 else if (r < 0.72) 1.0 else 0.0
}

private fun clamp(u: Double) = if (u < 0) 0.0 else if (u > 1) 1.0 else u

private fun settle(u: Double) = if (u <= 0 || u >= 1) 0.0 else sin(u * TAU * 1.5) * (1 - u) * (1 - u)

private fun lid(ms: Double, n: DoubleArray): Double {
  val a = n[N_LID]
  val b = n[N_LID + 1]
  val c = n[N_LID + 2]
  return if (ms <= 0) 0.0 else if (ms < a) ms / a else if (ms < a + b) 1.0 else clamp(1 - (ms - a - b) / c)
}

private fun stride(p: Double, n: Double): Double {
  if (p <= 0 || p >= 1) return if (p <= 0) 0.0 else 1.0
  val i = floor(p * n)
  return (i + ease((p * n - i - 0.15) / 0.7)) / n
}

private fun air(p: Double, n: Double): Double {
  if (p <= 0 || p >= 1) return 0.0
  val i = floor(p * n)
  return sin(Math.PI * clamp((p * n - i - 0.1) / 0.8)) * (if (i % 2 != 0.0) 1 else -1)
}

fun pick(w: Double, who: Who): Int {
  val a = who.acts
  val dozes = if (who.sleepy) 12.0 else 0.0
  val greets = if (who.greet) 2.0 else 0.0
  val roams = if (who.roam != 0.0 && who.kind != KEDI) 3.0 else 0.0
  var all = dozes + greets + roams
  for (i in 0 until 13) all += a[i]
  val special = if (who.more) a[13] else 0.0
  all += special
  var at = rnd(w, 5.0) * all
  for (i in 1 until 14) {
    at -= if (i == 13) special else a[i] + (if (i == 7) dozes else if (i == 8) greets else if (i == 9) roams else 0.0)
    if (at < 0) return i
  }
  return 0
}

fun play(v: DoubleArray, code: Int, u: Double, way: Double, amp: Double, who: Who, t: Double) {
  val n = who.n
  val kind = who.kind
  var sx = 0.0
  var sy = 0.0
  var turn = 0.0
  var dx = 0.0
  var dy = 0.0
  var bend = 0.0
  var tail = 0.0
  var blink = 0.0
  var alt = 0.0
  var walk = 0.0
  when (code) {
    1 -> if (kind == KEDI) {
      val b = bump(u, 0.3, 0.3)
      bend = way * 0.036 * b
      turn = -way * 0.6 * b
      blink = bump((u - 0.3) / 0.5, 0.35, 0.35)
      tail = 5 * sin(u * TAU * 4) * bump((u - 0.7) / 0.3, 0.3, 0.5)
    } else if (kind == CLAUDE) {
      val again = bump((u - 0.44) / 0.56, 0.2, 0.3)
      val b = 0.6 * bump(u / 0.4, 0.3, 0.35) + 1.25 * again
      bend = way * 0.038 * amp * b
      turn = -way * 0.8 * b
      sy = 0.012 * again - 0.006 * hill(u, 0.43, 0.02)
      blink = hill(u, 0.45, 0.014)
    } else {
      val b = bump(u / 0.46, 0.3, 0.3) - 1.2 * bump((u - 0.5) / 0.5, 0.3, 0.3)
      bend = way * 0.034 * amp * b
      turn = -way * 0.9 * b
    }
    2 -> {
      val up = bump((u - 0.12) / 0.7, 0.35, 0.14)
      sy = 0.036 * amp * up - 0.014 * hill(u, 0.07, 0.05) - 0.012 * settle((u - 0.8) / 0.2)
      sx = -0.02 * up
      turn = if (kind == YAK) 0.7 * up * sin(t * 0.055) else 0.0
      tail = 8 * up
      blink = bump((u - 0.25) / 0.5, 0.25, 0.25)
      if (kind == KEDI && who.more) {
        alt = if (u > 0.14 && u < 0.82) 1.0 else 0.0
        sy = -0.05 * (hill(u, 0.14, 0.025) + hill(u, 0.82, 0.025)) + 0.02 * bump((u - 0.2) / 0.55, 0.3, 0.3)
        sx = 0.0
        tail = 0.0
      }
    }
    3 -> {
      val k = if (kind == YAK) (u * 2) % 1 else u
      dy = -n[N_HOP] * 0.55 * amp * hopY(k)
      sy = n[N_BOUNCE] * 0.7 * hopS(k)
      turn = if (kind == YAK) way * 2.6 * settle((u - 0.82) / 0.18) else 0.0
    }
    4 -> {
      val e = bump((u - 0.18) / 0.66, 0.12, 0.6)
      bend = 0.03 * amp * sin(u * TAU * 7) * e
      turn = -1.3 * sin(u * TAU * 7 - 0.9) * e
      sy = -0.022 * hill(u, 0.12, 0.06) + 0.012 * settle((u - 0.8) / 0.2)
      blink = bump((u - 0.14) / 0.6, 0.12, 0.3)
    }
    5 -> {
      val r = bump(u, 0.3, 0.3)
      tail = (if (way > 0) 11 else -6) * amp * r + 6 * r * sin((u - 0.4) * TAU * 6) * bump((u - 0.4) / 0.34, 0.2, 0.4)
    }
    6 -> {
      turn = way * (5.5 * hill(u, 0.22, 0.1) - 2.6 * hill(u, 0.48, 0.09) + 1 * hill(u, 0.7, 0.08))
      dx = way * 0.03 * bump(u, 0.2, 0.6)
      sy = -0.02 * hill(u, 0.3, 0.1)
      blink = hill(u, 0.62, 0.025) + hill(u, 0.76, 0.025)
    }
    7 -> {
      val down = if (u < 0.72) ease(u / 0.72) else 1 - ease((u - 0.72) / 0.07)
      sy = -0.03 * down + 0.014 * settle((u - 0.76) / 0.24)
      turn = 2.4 * down
      bend = 0.022 * down
      blink = if (u < 0.73) ease((u - 0.12) / 0.3) else 1 - ease((u - 0.73) / 0.03)
    }
    8 -> {
      if (who.rig) {
        sy = 0.006 * bump((u - 0.1) / 0.76, 0.13, 0.13)
        blink = hill(u, 0.5, 0.02)
      } else {
        alt = if (u > 0.1 && u < 0.86) 1.0 else 0.0
        sy = 0.018 * bump((u - 0.14) / 0.68, 0.3, 0.3) - 0.05 * (hill(u, 0.1, 0.03) + hill(u, 0.86, 0.03))
      }
    }
    9 -> {
      val steps = if (kind == YAK) 3.0 else 4.0
      val out = (u - 0.04) / 0.3
      val back = (u - 0.66) / 0.3
      val lift = air(out, steps) - air(back, steps)
      walk = way * who.roam * (stride(out, steps) - stride(back, steps))
      dy = -(if (kind == YAK) 0.03 else 0.012) * abs(lift)
      turn = (if (kind == YAK) 1.6 else 2.4) * lift
      sy = if (kind == YAK) 0.012 * abs(lift) else 0.0
      bend = way * 0.022 * bump((u - 0.36) / 0.28, 0.3, 0.3)
    }
    10 -> {
      val e = bump(u, 0.2, 0.3)
      val s = sin(u * TAU * 3)
      turn = 2.1 * amp * s * e
      bend = -0.021 * amp * s * e
      sy = 0.005 * e * (1 - cos(u * TAU * 6))
      blink = bump((u - 0.1) / 0.8, 0.1, 0.1)
    }
    11 -> {
      blink = bump(u, 0.3, 0.36)
      sy = -0.005 * blink
      bend = way * 0.008 * blink
    }
    12 -> {
      val e = bump((u - 0.15) / 0.68, 0.15, 0.25)
      val s = sin(((u - 0.15) / 0.68) * TAU * 2.5)
      turn = way * 3.4 * amp * s * e
      dy = -0.012 * e * abs(s)
      sy = -0.02 * hill(u, 0.1, 0.05) - 0.008 * e + 0.012 * settle((u - 0.83) / 0.17)
    }
    13 -> {
      alt = if (u > 0.08 && u < 0.9) 1.0 else 0.0
      val in0 = (u - 0.08) / 0.82
      sy = -0.05 * (hill(u, 0.08, 0.015) + hill(u, 0.9, 0.015))
      if (kind == KEDI) sy += 0.012 * sin(u * TAU * 11) * bump(in0, 0.12, 0.12) else {
        sy += -0.05 * settle(in0 / 0.25) - 0.02 * hill(u, 0.84, 0.03)
        turn = way * 1.5 * sin(u * TAU * 2) * bump(in0, 0.3, 0.3)
      }
    }
  }
  val edge = min(1.0, min(u * 30, (1 - u) * 30))
  v[ACT + SX] = sx * edge
  v[ACT + SY] = sy * edge
  v[ACT + TURN] = turn * edge
  v[ACT + DX] = dx * edge
  v[ACT + DY] = min(0.0, dy) * edge
  v[ACT + BEND] = bend * edge
  v[ACT + TAIL] = tail * edge
  v[ACT + BLINK] = clamp(blink) * edge
  v[ACT + ALT] = alt
  v[ACT + WALK] = walk
}

fun live(v: DoubleArray, t: Double, who: Who, lean: Double, squash: Double, tickle: Double, near: Double, stroke: Double, gain: Double) {
  val n = who.n
  val pose = who.pose
  val kind = who.kind
  var sx = 1.0
  var sy = 1.0
  var turn = 0.0
  var dx = 0.0
  var dy = 0.0
  var bend = 0.0
  var tail = 0.0
  var blink = 0.0
  var alt = 0.0
  var walk = 0.0
  var breath = 0.0
  v[CODE] = 0.0
  v[PHASE] = 0.0
  v[PAIR] = 0.0
  if (pose != "gezi") {
    val asleep = pose == "uyu"
    val cycle = n[N_BREATH] * (if (asleep) 1.5 else if (pose == "yorgun") 1.25 else 1.0)
    val p = (t % cycle) / cycle
    breath = (if (p < 0.42) ease(p / 0.42) else 1 - ease((p - 0.42) / 0.58)) * n[N_DEEP] * (if (asleep) 2.2 else 1.0)
    sy += breath
    sx -= breath * 0.35
    if (!asleep) {
      if (n[N_TAIL] != 0.0) {
        val ti = floor(t / 4700)
        val calm = rnd(ti, 13.0) + (rnd(ti + 1, 13.0) - rnd(ti, 13.0)) * ease((t - ti * 4700) / 4700)
        tail = n[N_TAIL] * (0.08 + 1.5 * calm * calm) * (sin((t * TAU) / n[N_WAG]) + 0.4 * sin((t * TAU) / (n[N_WAG] * 0.37)))
      }
      if (!who.tiny) {
        turn += n[N_SWAY] * sin((t * TAU) / n[N_SWAY_MS])
        bend += 0.004 * n[N_LEAN] * sin((t * TAU) / (n[N_SWAY_MS] * 0.62) + 1)
      }
    }
    val still = pose == "dur" || pose == "semsiye" || pose == "ac" || pose == "mektup" || pose == "ic"
    if (still) {
      val shift = n[N_SHIFT]
      val wi = floor(t / shift)
      val from = side(wi - 1)
      val on = (from + (side(wi) - from) * ease((t - wi * shift - rnd(wi, 4.0) * (shift - 1500)) / 1300)) * n[N_LEAN]
      turn += 0.9 * on
      dx += if (who.rig) 0.0 else 0.012 * on
      bend -= 0.014 * on
      val bi = floor(t / n[N_BLINK])
      val all = n[N_LID] + n[N_LID + 1] + n[N_LID + 2]
      val bt = t - bi * n[N_BLINK] - rnd(bi, 1.0) * (n[N_BLINK] - 2 * all - 300)
      blink = max(lid(bt, n), if (rnd(bi, 2.0) < n[N_TWICE]) lid(bt - all - 90, n) else 0.0)
    }
    if (pose == "dur") {
      val mateMs = n[N_MATE_MS]
      val mateLen = n[N_MATE_LEN]
      val mi = floor(t / mateMs)
      val mu = if (who.mate != 0.0 && rnd(mi, 9.0) < 0.6) (t - mi * mateMs - 700 - rnd(mi, 11.0) * (mateMs - mateLen - 2100) - (if (who.mate < 0) 380 else 0)) / mateLen else -1.0
      if (mu > 0 && mu < 1) {
        if (kind == KEDI) {
          val m = bump((mu - 0.12) / 0.88, 0.3, 0.3)
          v[PAIR] = who.mate * m
          bend = if (who.rig) bend * (1 - m) else bend + who.mate * 0.03 * m
          turn = if (who.rig) turn * (1 - m) else turn + who.mate * 1.1 * m
          blink = max(blink, bump((mu - 0.4) / 0.45, 0.35, 0.35))
          tail += 7 * sin(mu * TAU * 3) * bump((mu - 0.3) / 0.6, 0.2, 0.4)
        } else {
          val m = bump(mu, 0.22, 0.25)
          v[PAIR] = who.mate * m
          bend = if (who.rig) bend * (1 - m) else bend + who.mate * 0.04 * m
          turn = if (who.rig) turn * (1 - m) else turn + who.mate * 2.2 * m
          val k = if (kind == YAK) (if (mu < 0.56) (mu / 0.28) % 1 else 0.0) else mu * 3.2
          dy -= if (who.rig) 0.0 else n[N_HOP] * (if (kind == YAK) 0.45 else 0.3) * hopY(k)
          sy += if (kind == YAK && !who.rig) n[N_BOUNCE] * 0.4 * hopS(k) else 0.0
          blink = max(blink, lid((mu - 0.45) * mateLen, n))
        }
      }
      val every = n[N_EVERY]
      val w = floor(t / every)
      var code = if (mu > 0 && mu < 1) 0 else pick(w, who)
      if (code != 0 && code == pick(w - 1, who)) code = 0
      val len = who.len[code] * (if (code < 3) n[N_PACE] else if (code == 3 && kind == YAK) 1.6 else 1.0)
      val u = if (code != 0) (t - w * every - rnd(w, 7.0) * (every - len - 300)) / len else -1.0
      val busy = max(max(near, stroke), max(tickle, max(abs(lean), min(1.0, squash))))
      val free = (if (who.mate == 0.0 || mu <= -0.2 || mu >= 1.2) 1.0 else if (mu < 0) ease(-mu / 0.2) else if (mu > 1) ease((mu - 1) / 0.2) else 0.0) * clamp(1 - 2 * busy)
      if (u > 0 && u < 1 && free > 0) {
        play(v, code, u, if (rnd(w, 8.0) < 0.5) -1.0 else 1.0, 0.8 + 0.4 * rnd(w, 12.0), who, t)
        v[CODE] = code.toDouble()
        v[PHASE] = u
        for (i in ACT until ACT + 10) if (i != ACT + ALT) v[i] *= free
        if (code == 8 && who.rig) {
          val hold = 1 - clamp(v[ACT + SY] / 0.006)
          turn *= hold
          bend *= hold
        }
        sx += v[ACT + SX]
        sy += v[ACT + SY]
        turn += v[ACT + TURN]
        dx += v[ACT + DX]
        dy += v[ACT + DY]
        bend += v[ACT + BEND]
        tail += v[ACT + TAIL]
        blink = max(blink, v[ACT + BLINK])
        alt = if (free < 1) 0.0 else v[ACT + ALT]
        walk = v[ACT + WALK]
      }
    } else if (pose == "sevin") {
      val ms = if (kind == KEDI) 2400.0 else if (kind == YAK) 860.0 else 1000.0
      val i = floor(t / ms)
      val u = ((t - i * ms) / ms) * (if (kind == KEDI) 2.4 else 1.0)
      if (kind != CLAUDE || i % 3 < 2) {
        dy -= n[N_HOP] * hopY(u)
        sy += n[N_BOUNCE] * hopS(u)
      }
      tail += if (kind == KEDI) 9 else 0
    } else if (pose == "dans") {
      val beat = if (kind == KEDI) 760.0 else if (kind == YAK) 480.0 else 560.0
      val a = (t * Math.PI) / beat
      dy -= n[N_HOP] * 0.2 * abs(sin(a))
      sy -= 0.014 * (1 - abs(sin(a)))
    } else if (pose == "ye") {
      val ms = 2600 * n[N_PACE]
      val u = (t % ms) / ms
      val chew = bump(u / 0.62, 0.1, 0.1)
      sy -= n[N_BOUNCE] * 0.3 * chew * (0.5 - 0.5 * cos((u / 0.62) * TAU * 4))
      turn += 1.6 * n[N_LEAN] * sin(((u - 0.64) / 0.36) * TAU * 2) * bump((u - 0.64) / 0.36, 0.2, 0.4)
    } else if (pose == "sevgi") {
      val a = (t * TAU) / (1900 * n[N_PACE])
      turn += 1.7 * sin(a)
      bend -= 0.012 * sin(a - 0.6)
      sy -= 0.006 * (1 + sin(a * 2))
      tail += if (kind == KEDI) 7 else 0
    } else if (pose == "oku") {
      val u = (t % 6400) / 6400
      sy -= 0.006 * hill(u, 0.5, 0.03)
      bend += 0.005 * sin((t * TAU) / 2300)
    } else if (pose == "yorgun") {
      val u = (t % 5600) / 5600
      val down = if (u < 0.72) ease(u / 0.72) else 1 - ease((u - 0.72) / 0.08)
      sy -= 0.008 + 0.022 * down
      turn += 1.2 * sin((t * TAU) / 5200) + 1.6 * down
      bend += 0.016 * down
    }
    if (pose == "ac") {
      val u = (t % 4200) / 520
      sy -= 0.008
      turn += 0.8 * sin(t * 0.085) * bump(u, 0.2, 0.5)
    } else if (pose == "mektup") {
      val u = (t % 3400) / 900
      dy -= n[N_HOP] * 0.3 * hopY((u * 2) % 1) * (if (u < 1) 1 else 0)
    } else if (pose == "semsiye") {
      bend += 0.008 * sin((t * TAU) / 2900) * (1 + sin((t * TAU) / 7100))
    }
    val eager = if (kind == KEDI) 0.5 else if (kind == YAK) 1.15 else 1.0
    bend += (0.05 * eager + 0.014 * stroke) * lean
    turn += 2.4 * lean * eager
    dx += 0.012 * lean
    val press = min(1.2, squash)
    sy -= 0.08 * press + 0.022 * near * eager
    sx += 0.05 * press + 0.012 * near * eager
    val giggle = sin((t * TAU) / 90) * (0.6 + 0.4 * sin((t * TAU) / 330))
    turn += (if (kind == KEDI) 1.2 else 3.2) * tickle * giggle
    bend += 0.012 * tickle * sin((t * TAU) / 61)
    sy -= 0.02 * tickle * (1 + 0.5 * sin((t * TAU) / 165))
    dy -= if (kind == YAK) 0.022 * tickle * abs(sin((t * TAU) / 330)) else 0.0
    if (kind == KEDI) {
      tail += 15 * tickle * sin((t * TAU) / 260) + 9 * stroke + 12 * min(1.0, squash) + 8 * near * sin((t * TAU) / 420)
      sy += 0.012 * stroke
    } else {
      dy -= 0.014 * eager * near * abs(sin((t * TAU) / 520))
      turn += if (kind == YAK) 1.3 * stroke * sin((t * TAU) / 240) else 0.0
    }
    blink = max(max(blink, stroke), max(clamp((squash - 0.4) * 4), if (kind == KEDI) 0.0 else clamp(tickle * 2.5)))
  }
  val lag = v[LAG] + (turn - v[LAG]) * min(1.0, max(0.0, (t - v[LAST]) / 170))
  bend -= 0.007 * (turn - lag)
  tail -= 1.6 * (turn - lag)
  dy -= n[N_FOOT] * 0.8 * abs(sin(turn * 0.01745))
  v[SX] = 1 + (sx - 1) * gain
  v[SY] = 1 + (sy - 1) * gain
  v[TURN] = turn * gain
  v[DX] = dx * gain
  v[DY] = min(0.0, dy) * gain
  v[BEND] = max(-0.1, min(0.1, bend)) * gain
  v[TAIL] = tail * gain
  v[BLINK] = if (gain <= 0.5) 0.0 else if (kind == KEDI) min(1.0, blink) else clamp((blink - 0.3) * 2.5)
  v[ALT] = if (gain > 0.5) alt else 0.0
  v[WALK] = walk * gain
  v[LAG] = lag
  v[LAST] = t
  v[BREATH] = breath * gain
}

private fun within(x: Double, lo: Double, hi: Double) = if (x < lo) lo else if (x > hi) hi else x

/** The angles of the puppet's parts at t, written after v[LIMB]. live() must have run just before on the same v, t, who and touches */
fun limbs(v: DoubleArray, t: Double, who: Who, lean: Double, squash: Double, tickle: Double, near: Double, stroke: Double, gain: Double, talk: Double) {
  val turn = v[TURN]
  val swing = v[SWING] + (turn - v[SWING]) * within((t - v[SWUNG]) / 240, 0.0, 1.0)
  val hang = -0.7 * turn - 1.6 * (turn - swing)
  val open = 110 * max(0.0, v[SY] - 1) + 320 * -v[DY]
  var left = hang + open
  var right = -hang + open
  val fade = within(gain * 1.5, 0.0, 1.0)
  var wave = 0.0
  var waving = 0.0
  var mouth = 0.0
  var spread = 150 * -v[DY]
  val code = v[CODE]
  val u = v[PHASE]
  val greet = if (code == 8.0) within(v[ACT + SY] / 0.006, 0.0, 1.0) else 0.0
  if (who.kind == CLAUDE) {
    if (code == 2.0) {
      val up = within(v[ACT + SY] / 0.03, 0.0, 1.0)
      left += 80 * up
      right += 80 * up
    } else if (code == 9.0) {
      val lift = v[ACT + TURN] / 2.4
      spread += 7 * abs(lift)
      left += 16 * max(0.0, -lift)
      right += 16 * max(0.0, lift)
    } else if (code == 1.0) {
      val again = within(v[ACT + SY] / 0.012, 0.0, 1.0)
      if (v[ACT + BEND] > 0) right += 16 * again else left += 16 * again
    } else if (code == 10.0) {
      left += 6
      right += 6
    }
    val hello = if (code == 8.0) greet else within(abs(v[PAIR]) * 1.6, 0.0, 1.0)
    waving = 14 * sin((t * 6.2832) / 420) * hello
    if (who.more) {
      right += 45 * hello
      wave = if (hello * gain > 0.7) 1.0 else 0.0
      mouth = if (tickle * gain > 0.12 && wave == 0.0) 1.0 else 0.0
    } else {
      right += (105 + waving) * hello + (10 - 14 * sin((t * 6.2832) / 180)) * tickle * gain
    }
    left += (10 + 14 * sin((t * 6.2832) / 180)) * tickle * gain
    val say = talk * gain
    right += say * (16 + 9 * sin((t * 6.2832) / 640) + 4 * sin((t * 6.2832) / 230))
    left += say * 7 * max(0.0, sin((t * 6.2832) / 1700))
  }
  var hindL = 0.0
  var hindR = 0.0
  var paw = 0.0
  var legL = spread
  var legR = -spread
  if (who.kind == YAK) {
    hindL = 0.6 * spread
    hindR = -0.6 * spread
    if (code == 9.0) {
      val lift = v[ACT + TURN] / 1.6
      legL += 12 * lift
      legR += 12 * lift
      hindL -= 12 * lift
      hindR -= 12 * lift
    } else if (code == 12.0) {
      val stamp = v[ACT + TURN] / 3.4
      legL += 14 * max(0.0, stamp)
      legR -= 14 * max(0.0, -stamp)
    } else if (code == 6.0) {
      val lost = abs(v[ACT + TURN]) / 5.5
      legL += 9 * lost * sin(t / 45)
      legR += 9 * lost * sin(t / 45 + 2)
      hindL += 6 * lost * sin(t / 45 + 4)
    }
    legL += 10 * tickle * gain * max(0.0, sin((t * 6.2832) / 200))
    legR -= 10 * tickle * gain * max(0.0, -sin((t * 6.2832) / 200))
  } else if (who.kind == KEDI) {
    paw = abs(v[PAIR]) + (0.3 * stroke * (0.5 + 0.5 * sin((t * 6.2832) / 700)) + tickle * abs(sin((t * 6.2832) / 240))) * gain
  }
  val held = within(squash / 0.9, 0.0, 1.0)
  val hug = (34 * sin(Math.PI * held) - 18 * held * held) * gain
  val reach = 55 * near * gain
  left += hug + 5 * stroke * gain + (if (lean < 0) reach else 0.2 * reach)
  right += hug + 5 * stroke * gain + (if (lean < 0) 0.2 * reach else reach)
  v[LIMB + ARM_L] = within(left * fade, -20.0, 150.0)
  v[LIMB + ARM_R] = within(right * fade, -20.0, 150.0)
  v[LIMB + HEAD] = within(75 * v[BEND] - 0.35 * turn + (if (who.kind == CLAUDE) 5 else 7) * greet * gain + 8 * v[PAIR] * gain + (if (who.kind == YAK) 3 * talk * gain * sin((t * 6.2832) / 520) else 0.0), -14.0, 14.0)
  v[LIMB + WAVE] = wave
  v[LIMB + WAVE_TURN] = waving
  v[LIMB + MOUTH] = mouth
  v[LIMB + ARM_R_ON] = if (wave != 0.0 || mouth != 0.0) 0.0 else 1.0
  v[LIMB + LEG_L] = within(legL * fade, -16.0, 16.0)
  v[LIMB + LEG_R] = within(legR * fade, -16.0, 16.0)
  v[LIMB + HIND_L] = within(hindL * fade, -16.0, 16.0)
  v[LIMB + HIND_R] = within(hindR * fade, -16.0, 16.0)
  v[LIMB + WAG] = within(v[TAIL] + (if (who.kind == KEDI) 5 * talk * gain * sin((t * 6.2832) / 380) else 0.0), -40.0, 40.0)
  v[LIMB + PAW] = within(9 * paw * fade, 0.0, 40.0)
  v[LIMB + PAW_UP] = within(0.055 * paw * fade, 0.0, 0.08)
  v[SWING] = swing
  v[SWUNG] = t
}
