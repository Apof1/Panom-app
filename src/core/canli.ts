/**
 * Uygulamadaki petin canlı hâli: duruşu yalnızca saatin fonksiyonudur, React'e hiç uğramadan her karede hesaplanır
 * (src/ui/canli.tsx). Nefes, göz kırpma, ağırlık aktarma ve arada kendi kendine yaptıkları saatten türeyen
 * rastgelelikle sıralanır: iki pet aynı saate baktığı için birbirine aynı anda döner.
 * Ana ekrandaki kareler burada değil, character.ts içindedir.
 */
import type { Kind, Pose } from './character';

/**
 * Bir duruş: ölçek, ayak çevresinde derece, genişlik ve yüksekliğin katı kayma, tepenin yana bükülmesi (genişliğin katı), kuyruk derecesi,
 * göz kapağı (0 açık, 1 kapalı), öteki resim, yürüdüğü yol (genişliğin katı). Sonda kendi hafızası, ACT'ten sonra da o anki hareketin katkısı
 */
export const [SX, SY, TURN, DX, DY, BEND, TAIL, BLINK, ALT, WALK, LAG, LAST, ACT] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** Kuklanın okudukları (iskelet.ts): o anki hareket ve neresinde olduğu, yanındakine dönüşü (-1 ile 1 arası, yönüyle); LIMB'den sonra kuklanın açıları */
export const [CODE, PHASE, PAIR, LIMB] = [22, 23, 24, 25];
export const REST = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
// Kuklanın düz sağ kolu durduğu yerde de görünür (iskelet.ts, ARM_R_ON)
REST[LIMB + 6] = 1;

export type Who = { kind: Kind; pose: Pose; /** Arada bu kadar yürür, genişliğinin katı */ roam: number; /** Yanındaki pet hangi yanda: -1 sol, 1 sağ, 0 yok */ mate: number; /** Arada selam verir (sevin resmiyle) */ greet: boolean; /** Gece yaklaşırken uyuklar */ sleepy: boolean; /** Küçük çizilir: bir pikselin altındaki salınım titreme olur, yapılmaz */ tiny: boolean; /** Bu kıyafette öteki resimleri de var (iskelet.ts, SWAPS): kedi patisini yalar ve boylu boyunca gerinir, yak oturur */ more?: boolean; /** Kukla olarak çizilir (iskelet.ts, RIGS): selam verirken ve yanındakine dönerken gövdesi yerinde durur, kolu ve başı oynar */ rig?: boolean };

/**
 * Üç ayrı huy. Claude sıcak ve kitap kurdu: yumuşak salınır, bir şeye iki kez bakar, mırıldanarak sallanır. Kedi ağır ve kibirli:
 * neredeyse kıpırdamaz, ağır ağır kırpar, başını çevirip gözünü yumar, kuyruğu konuşur. Yak sakar ve coşkulu: hızlı solur, zıplayıp
 * dengesini kaçırır, silkelenir, tepinir, sendeler.
 * every: iki kendiliğinden hareket arası; acts: ACTS sırasıyla ağırlıklar; foot: ayakların ortadan uzaklığı, genişliğin katı;
 * lid: göz kapağının inmesi, kapalı kalması, kalkması
 */
export const WHO = {
  claude: { breath: 3400, deep: 0.011, sway: 0.45, swayMs: 7300, shift: 5600, lean: 1, blink: 3900, lid: [60, 70, 110], twice: 0.22, every: 8200, acts: [5, 4, 2, 1, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0], tail: 0, wag: 1, hop: 0.07, bounce: 0.06, pace: 1, foot: 0.09 },
  kedi: { breath: 4700, deep: 0.007, sway: 0.12, swayMs: 9100, shift: 9800, lean: 0.35, blink: 5600, lid: [150, 170, 280], twice: 0.04, every: 12500, acts: [5, 3, 2, 0, 0, 4, 0, 0, 0, 0, 0, 4, 0, 3], tail: 5, wag: 3900, hop: 0.035, bounce: 0.03, pace: 1.4, foot: 0.19 },
  yak: { breath: 2700, deep: 0.014, sway: 0.8, swayMs: 5300, shift: 4300, lean: 1.3, blink: 3100, lid: [50, 60, 90], twice: 0.4, every: 6100, acts: [2, 2, 1, 3, 3, 0, 2, 0, 0, 0, 0, 0, 3, 2], tail: 0, wag: 1, hop: 0.1, bounce: 0.075, pace: 0.8, foot: 0.2 },
};
/** Kendiliğinden hareketler; uyukla, selam ve yürü petin nerede durduğuna bağlıdır */
/** Sonuncusu başka bir resimle yapılır (more): kedi patisini yalar, yak pat diye oturur */
export const ACTS = ['', 'bakın', 'gerin', 'zıpla', 'silkelen', 'kuyruk', 'sendele', 'uyukla', 'selam', 'yürü', 'mırıldan', 'ağır kırp', 'tepin', 'resim'];
export const LEN = [0, 2600, 2400, 1000, 1500, 2600, 1500, 4200, 2200, 5200, 4200, 2600, 1700, 5200];
/** İki pet birbirine bu aralıkla döner, kimin olduğuna bakmadan aynı anda */
export const [MATE_MS, MATE_LEN] = [17000, 3000];
const TAU = Math.PI * 2;
/** Ayakların ortadan uzaklığı, genişliğin katı */
export const footOf = (kind: Kind) => WHO[kind].foot;

/** n için hep aynı, 0 ile 1 arası sayı */
export function rnd(n: number, salt: number): number {
  'worklet';
  const x = Math.sin((n % 100003) * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function ease(u: number): number {
  'worklet';
  const c = u < 0 ? 0 : u > 1 ? 1 : u;
  return c * c * (3 - 2 * c);
}
/** 0'dan 1'e çıkar, durur, iner: rise ve fall uçlardaki payı */
function bump(u: number, rise: number, fall: number): number {
  'worklet';
  return u <= 0 || u >= 1 ? 0 : u < rise ? ease(u / rise) : u > 1 - fall ? ease((1 - u) / fall) : 1;
}
/** c çevresinde w genişliğinde tek tümsek */
function hill(u: number, c: number, w: number): number {
  'worklet';
  const d = (u - c) / w;
  return Math.exp(-d * d);
}
/** Zıplamanın yüksekliği: havada geçen kısım */
function hopY(u: number): number {
  'worklet';
  const a = (u - 0.17) / 0.46;
  return a <= 0 || a >= 1 ? 0 : 4 * a * (1 - a);
}
/** Zıplarken boyu: çömelip hazırlanır, fırlarken uzar, inince ezilir, toparlanır */
function hopS(u: number): number {
  'worklet';
  if (u <= 0 || u >= 1) return 0;
  return (-hill(u, 0.1, 0.07) + 0.6 * hill(u, 0.25, 0.06) + 0.5 * hill(u, 0.56, 0.05) - 1.1 * hill(u, 0.68, 0.055) + 0.35 * hill(u, 0.8, 0.05)) * Math.min(1, u / 0.05, (1 - u) / 0.1);
}
/** Ağırlığını verdiği yan: sol, sağ ya da ortada */
function side(n: number): number {
  'worklet';
  const r = rnd(n, 3);
  return r < 0.36 ? -1 : r < 0.72 ? 1 : 0;
}
function clamp(u: number): number {
  'worklet';
  return u < 0 ? 0 : u > 1 ? 1 : u;
}
/** Bırakınca yaylanıp durulma: 0'da ve 1'de sıfır */
function settle(u: number): number {
  'worklet';
  return u <= 0 || u >= 1 ? 0 : Math.sin(u * TAU * 1.5) * (1 - u) * (1 - u);
}
/** Göz kapağı: iner, kapalı kalır, kalkar */
function lid(ms: number, shut: number[]): number {
  'worklet';
  return ms <= 0 ? 0 : ms < shut[0] ? ms / shut[0] : ms < shut[0] + shut[1] ? 1 : clamp(1 - (ms - shut[0] - shut[1]) / shut[2]);
}
/** n adımda gidilen yol: ayak yerdeyken ilerlemez */
function stride(p: number, n: number): number {
  'worklet';
  if (p <= 0 || p >= 1) return p <= 0 ? 0 : 1;
  const i = Math.floor(p * n);
  return (i + ease((p * n - i - 0.15) / 0.7)) / n;
}
/** Adımın havada geçen kısmı; işareti hangi ayağın kalktığı */
function air(p: number, n: number): number {
  'worklet';
  if (p <= 0 || p >= 1) return 0;
  const i = Math.floor(p * n);
  return Math.sin(Math.PI * clamp((p * n - i - 0.1) / 0.8)) * (i % 2 ? 1 : -1);
}

/** w'inci aralıkta ne yapacağı */
export function pick(w: number, who: Who): number {
  'worklet';
  const a = WHO[who.kind].acts;
  // Kedi oturur: yürümez
  const dozes = who.sleepy ? 12 : 0;
  const greets = who.greet ? 2 : 0;
  const roams = who.roam && who.kind !== 'kedi' ? 3 : 0;
  let all = dozes + greets + roams;
  for (let i = 0; i < 13; i++) all += a[i];
  const special = who.more ? a[13] : 0;
  all += special;
  let at = rnd(w, 5) * all;
  for (let i = 1; i < 14; i++) {
    at -= i === 13 ? special : a[i] + (i === 7 ? dozes : i === 8 ? greets : i === 9 ? roams : 0);
    if (at < 0) return i;
  }
  return 0;
}

/**
 * Kendiliğinden bir hareketin u anındaki (0 ile 1 arası) katkısını v'nin ACT'ten sonrasına, duruşla aynı sırada yazar.
 * Her hareket hazırlanır, yapar, durulur: başında ve sonunda katkısı sıfırdır. way: yönü, amp: bu seferki büyüklüğü
 */
export function play(v: number[], code: number, u: number, way: number, amp: number, who: Who, t: number): void {
  'worklet';
  const c = WHO[who.kind];
  const kind = who.kind;
  let sx = 0;
  let sy = 0;
  let turn = 0;
  let dx = 0;
  let dy = 0;
  let bend = 0;
  let tail = 0;
  let blink = 0;
  let alt = 0;
  let walk = 0;
  if (code === 1) {
    if (kind === 'kedi') {
      // Başını ağır ağır çevirir, gözünü yumup öyle kalır: görmezden gelir
      const b = bump(u, 0.3, 0.3);
      bend = way * 0.036 * b;
      turn = -way * 0.6 * b;
      blink = bump((u - 0.3) / 0.5, 0.35, 0.35);
      tail = 5 * Math.sin(u * TAU * 4) * bump((u - 0.7) / 0.3, 0.3, 0.5);
    } else if (kind === 'claude') {
      // Bir şey gözüne çarpar: bakar, döner gibi olur, parmak ucunda bir daha, daha uzun bakar
      const again = bump((u - 0.44) / 0.56, 0.2, 0.3);
      const b = 0.6 * bump(u / 0.4, 0.3, 0.35) + 1.25 * again;
      bend = way * 0.038 * amp * b;
      turn = -way * 0.8 * b;
      sy = 0.012 * again - 0.006 * hill(u, 0.43, 0.02);
      blink = hill(u, 0.45, 0.014);
    } else {
      // İki yana da bakar, ikincisinde fazla kaçırır
      const b = bump(u / 0.46, 0.3, 0.3) - 1.2 * bump((u - 0.5) / 0.5, 0.3, 0.3);
      bend = way * 0.034 * amp * b;
      turn = -way * 0.9 * b;
    }
  } else if (code === 2) {
    // Gerinir: önce toplanır, gözünü yumup uzar, bırakınca yaylanır
    const up = bump((u - 0.12) / 0.7, 0.35, 0.14);
    sy = 0.036 * amp * up - 0.014 * hill(u, 0.07, 0.05) - 0.012 * settle((u - 0.8) / 0.2);
    sx = -0.02 * up;
    turn = kind === 'yak' ? 0.7 * up * Math.sin(t * 0.055) : 0;
    tail = 8 * up;
    blink = bump((u - 0.25) / 0.5, 0.25, 0.25);
    if (kind === 'kedi' && who.more) {
      // Kedi boylu boyunca gerinir: o resme ezilirken geçer, ezilirken döner
      alt = u > 0.14 && u < 0.82 ? 1 : 0;
      sy = -0.05 * (hill(u, 0.14, 0.025) + hill(u, 0.82, 0.025)) + 0.02 * bump((u - 0.2) / 0.55, 0.3, 0.3);
      sx = 0;
      tail = 0;
    }
  } else if (code === 3) {
    // Yerinde zıplar: yak iki kez, inince dengesini bulamaz
    const k = kind === 'yak' ? (u * 2) % 1 : u;
    dy = -c.hop * 0.55 * amp * hopY(k);
    sy = c.bounce * 0.7 * hopS(k);
    turn = kind === 'yak' ? way * 2.6 * settle((u - 0.82) / 0.18) : 0;
  } else if (code === 4) {
    // Silkelenir: toplanır, gözünü yumup başından başlayarak sallanır, gövdesi arkadan gelir
    const e = bump((u - 0.18) / 0.66, 0.12, 0.6);
    bend = 0.03 * amp * Math.sin(u * TAU * 7) * e;
    turn = -1.3 * Math.sin(u * TAU * 7 - 0.9) * e;
    sy = -0.022 * hill(u, 0.12, 0.06) + 0.012 * settle((u - 0.8) / 0.2);
    blink = bump((u - 0.14) / 0.6, 0.12, 0.3);
  } else if (code === 5) {
    // Kuyruğu konuşur: ağır ağır açılır, ucu iki üç kez seğirir, iner. İçe doğru gövdenin arkasında kalır, az gider
    const r = bump(u, 0.3, 0.3);
    tail = (way > 0 ? 11 : -6) * amp * r + 6 * r * Math.sin((u - 0.4) * TAU * 6) * bump((u - 0.4) / 0.34, 0.2, 0.4);
  } else if (code === 6) {
    // Sendeler, toparlanır, şaşkın şaşkın kırpar
    turn = way * (5.5 * hill(u, 0.22, 0.1) - 2.6 * hill(u, 0.48, 0.09) + 1 * hill(u, 0.7, 0.08));
    dx = way * 0.03 * bump(u, 0.2, 0.6);
    sy = -0.02 * hill(u, 0.3, 0.1);
    blink = hill(u, 0.62, 0.025) + hill(u, 0.76, 0.025);
  } else if (code === 7) {
    // Uyuklar: gözü kapanır, başı yavaşça düşer, irkilip doğrulur
    const down = u < 0.72 ? ease(u / 0.72) : 1 - ease((u - 0.72) / 0.07);
    sy = -0.03 * down + 0.014 * settle((u - 0.76) / 0.24);
    turn = 2.4 * down;
    bend = 0.022 * down;
    blink = u < 0.73 ? ease((u - 0.12) / 0.3) : 1 - ease((u - 0.73) / 0.03);
  } else if (code === 8) {
    // Selam bir koldur, sallanan bir gövde değil: ayaklar yerde kalır, gövde dönmez. Kukla kolunu ve başını oynatır (iskelet.ts),
    // omuzları başta hafifçe kalkar, bir kez kırpar. Kuklası olmayan, sevinen resmine ezilirken geçer ve o resimde hafifçe uzanır
    if (who.rig) {
      // Omuzların kalkışı selamın ne kadar sürdüğünü de söyler: kukla onu okur, yarıda kesilen selam yumuşak biter
      sy = 0.006 * bump((u - 0.1) / 0.76, 0.13, 0.13);
      blink = hill(u, 0.5, 0.02);
    } else {
      alt = u > 0.1 && u < 0.86 ? 1 : 0;
      sy = 0.018 * bump((u - 0.14) / 0.68, 0.3, 0.3) - 0.05 * (hill(u, 0.1, 0.03) + hill(u, 0.86, 0.03));
    }
  } else if (code === 9) {
    // Birkaç adım gider, bakar, döner. Yak hoplayarak, Claude ağırlığını bir ayağından ötekine vererek
    const n = kind === 'yak' ? 3 : 4;
    const out = (u - 0.04) / 0.3;
    const back = (u - 0.66) / 0.3;
    const lift = air(out, n) - air(back, n);
    walk = way * who.roam * (stride(out, n) - stride(back, n));
    dy = -(kind === 'yak' ? 0.03 : 0.012) * Math.abs(lift);
    turn = (kind === 'yak' ? 1.6 : 2.4) * lift;
    sy = kind === 'yak' ? 0.012 * Math.abs(lift) : 0;
    bend = way * 0.022 * bump((u - 0.36) / 0.28, 0.3, 0.3);
  } else if (code === 10) {
    // Mırıldanarak sallanır: gözü kapalı, başı düz kalır, kalçası gider gelir
    const e = bump(u, 0.2, 0.3);
    const s = Math.sin(u * TAU * 3);
    turn = 2.1 * amp * s * e;
    bend = -0.021 * amp * s * e;
    sy = 0.005 * e * (1 - Math.cos(u * TAU * 6));
    blink = bump((u - 0.1) / 0.8, 0.1, 0.1);
  } else if (code === 11) {
    // Ağır ağır gözünü yumar, açar: kedinin sevgisi
    blink = bump(u, 0.3, 0.36);
    sy = -0.005 * blink;
    bend = way * 0.008 * blink;
  } else if (code === 12) {
    // Tepinir: çöker, bir o toynağına bir bu toynağına basar, durulur
    const e = bump((u - 0.15) / 0.68, 0.15, 0.25);
    const s = Math.sin(((u - 0.15) / 0.68) * TAU * 2.5);
    turn = way * 3.4 * amp * s * e;
    dy = -0.012 * e * Math.abs(s);
    sy = -0.02 * hill(u, 0.1, 0.05) - 0.008 * e + 0.012 * settle((u - 0.83) / 0.17);
  } else if (code === 13) {
    // Öteki resim: ezilirken geçilir. Kedi yalanırken başı gidip gelir; yak oturunca yaylanır, kalkmadan önce toplanır
    alt = u > 0.08 && u < 0.9 ? 1 : 0;
    const in0 = (u - 0.08) / 0.82;
    sy = -0.05 * (hill(u, 0.08, 0.015) + hill(u, 0.9, 0.015));
    if (kind === 'kedi') sy += 0.012 * Math.sin(u * TAU * 11) * bump(in0, 0.12, 0.12);
    else {
      sy += -0.05 * settle(in0 / 0.25) - 0.02 * hill(u, 0.84, 0.03);
      turn = way * 1.5 * Math.sin(u * TAU * 2) * bump(in0, 0.3, 0.3);
    }
  }
  // Tümsekler uçlarda tam sıfır değildir
  const edge = Math.min(1, u * 30, (1 - u) * 30);
  v[ACT + SX] = sx * edge;
  v[ACT + SY] = sy * edge;
  v[ACT + TURN] = turn * edge;
  v[ACT + DX] = dx * edge;
  v[ACT + DY] = Math.min(0, dy) * edge;
  v[ACT + BEND] = bend * edge;
  v[ACT + TAIL] = tail * edge;
  v[ACT + BLINK] = clamp(blink) * edge;
  v[ACT + ALT] = alt;
  v[ACT + WALK] = walk;
}

/**
 * t anındaki duruşu v'nin içine yazar. lean: parmağa ya da kurabiyeye yaslanma (-1 sol, 1 sağ), squash: bastırılma,
 * tickle: gıdıklanma, near: kurabiye yaklaştı, stroke: okşanıyor; hepsi 0 ile 1 arası. gain: 0 iken dümdüz durur
 */
export function live(v: number[], t: number, who: Who, lean: number, squash: number, tickle: number, near: number, stroke: number, gain: number): void {
  'worklet';
  const c = WHO[who.kind];
  const pose = who.pose;
  const kind = who.kind;
  let sx = 1;
  let sy = 1;
  let turn = 0;
  let dx = 0;
  let dy = 0;
  let bend = 0;
  let tail = 0;
  let blink = 0;
  let alt = 0;
  let walk = 0;
  v[CODE] = 0;
  v[PHASE] = 0;
  v[PAIR] = 0;
  if (pose !== 'gezi') {
    const asleep = pose === 'uyu';
    // Nefes: alması vermesinden kısa
    const cycle = c.breath * (asleep ? 1.5 : pose === 'yorgun' ? 1.25 : 1);
    const p = (t % cycle) / cycle;
    const breath = (p < 0.42 ? ease(p / 0.42) : 1 - ease((p - 0.42) / 0.58)) * c.deep * (asleep ? 2.2 : 1);
    sy += breath;
    sx -= breath * 0.35;
    if (!asleep) {
      if (c.tail) {
        // Kuyruk bir süre neredeyse durur, sonra canlanır
        const ti = Math.floor(t / 4700);
        const calm = rnd(ti, 13) + (rnd(ti + 1, 13) - rnd(ti, 13)) * ease((t - ti * 4700) / 4700);
        tail = c.tail * (0.08 + 1.5 * calm * calm) * (Math.sin((t * TAU) / c.wag) + 0.4 * Math.sin((t * TAU) / (c.wag * 0.37)));
      }
      if (!who.tiny) {
        // Hiç tam durmaz: iki ayrı hızda hafif salınım
        turn += c.sway * Math.sin((t * TAU) / c.swayMs);
        bend += 0.004 * c.lean * Math.sin((t * TAU) / (c.swayMs * 0.62) + 1);
      }
    }
    const still = pose === 'dur' || pose === 'semsiye' || pose === 'ac' || pose === 'mektup' || pose === 'ic';
    if (still) {
      // Ağırlığını bir ayağından ötekine verir, her seferinde başka bir anda; kalça bir yana, baş öbür yana
      const wi = Math.floor(t / c.shift);
      const from = side(wi - 1);
      const on = (from + (side(wi) - from) * ease((t - wi * c.shift - rnd(wi, 4) * (c.shift - 1500)) / 1300)) * c.lean;
      turn += 0.9 * on;
      // Kuklanın ayakları yerdedir: ağırlık aktarırken kalçası döner, bütün resim yana kaymaz
      dx += who.rig ? 0 : 0.012 * on;
      bend -= 0.014 * on;
      const bi = Math.floor(t / c.blink);
      const all = c.lid[0] + c.lid[1] + c.lid[2];
      const bt = t - bi * c.blink - rnd(bi, 1) * (c.blink - 2 * all - 300);
      blink = Math.max(lid(bt, c.lid), rnd(bi, 2) < c.twice ? lid(bt - all - 90, c.lid) : 0);
    }
    if (pose === 'dur') {
      // İki pet birbirine döner: soldaki önce, sağdaki biraz sonra karşılık verir. Aralığın uçlarına gelmez: yarım kalan hareketin sönmesine yer kalır
      const mi = Math.floor(t / MATE_MS);
      const mu = who.mate && rnd(mi, 9) < 0.6 ? (t - mi * MATE_MS - 700 - rnd(mi, 11) * (MATE_MS - MATE_LEN - 2100) - (who.mate < 0 ? 380 : 0)) / MATE_LEN : -1;
      if (mu > 0 && mu < 1) {
        if (kind === 'kedi') {
          // Kedi geç ve az döner, zıplamaz: ağır ağır kırpar, kuyruğunun ucu oynar
          const m = bump((mu - 0.12) / 0.88, 0.3, 0.3);
          v[PAIR] = who.mate * m;
          // Kuklanın yalnız başı döner (iskelet.ts): gövdesi yerinde durur, ağırlık aktarması ve salınımı da o sürece diner
          bend = who.rig ? bend * (1 - m) : bend + who.mate * 0.03 * m;
          turn = who.rig ? turn * (1 - m) : turn + who.mate * 1.1 * m;
          blink = Math.max(blink, bump((mu - 0.4) / 0.45, 0.35, 0.35));
          tail += 7 * Math.sin(mu * TAU * 3) * bump((mu - 0.3) / 0.6, 0.2, 0.4);
        } else {
          const m = bump(mu, 0.22, 0.25);
          v[PAIR] = who.mate * m;
          bend = who.rig ? bend * (1 - m) : bend + who.mate * 0.04 * m;
          turn = who.rig ? turn * (1 - m) : turn + who.mate * 2.2 * m;
          // Claude bir kez hafifçe yükselir, yak sevinçten iki kez zıplar; kukla ayağını yerden kesmez
          const k = kind === 'yak' ? (mu < 0.56 ? (mu / 0.28) % 1 : 0) : mu * 3.2;
          dy -= who.rig ? 0 : c.hop * (kind === 'yak' ? 0.45 : 0.3) * hopY(k);
          sy += kind === 'yak' && !who.rig ? c.bounce * 0.4 * hopS(k) : 0;
          blink = Math.max(blink, lid((mu - 0.45) * MATE_LEN, c.lid));
        }
      }
      const w = Math.floor(t / c.every);
      let code = mu > 0 && mu < 1 ? 0 : pick(w, who);
      // Aynı şeyi üst üste yapmaz
      if (code && code === pick(w - 1, who)) code = 0;
      const len = LEN[code] * (code < 3 ? c.pace : code === 3 && kind === 'yak' ? 1.6 : 1);
      const u = code ? (t - w * c.every - rnd(w, 7) * (c.every - len - 300)) / len : -1;
      // Birbirlerine dönerken yarım kalan hareket söner
      // Parmak ya da kurabiye gelince de söner: ilgisi ondadır
      const busy = Math.max(near, stroke, tickle, Math.abs(lean), Math.min(1, squash));
      const free = (!who.mate || mu <= -0.2 || mu >= 1.2 ? 1 : mu < 0 ? ease(-mu / 0.2) : mu > 1 ? ease((mu - 1) / 0.2) : 0) * clamp(1 - 2 * busy);
      if (u > 0 && u < 1 && free > 0) {
        play(v, code, u, rnd(w, 8) < 0.5 ? -1 : 1, 0.8 + 0.4 * rnd(w, 12), who, t);
        v[CODE] = code;
        v[PHASE] = u;
        // Sönerken katkının kendisi küçülür: kukla da (iskelet.ts) sönmüş hâlini okur
        for (let i = ACT; i < ACT + 10; i++) v[i] *= i === ACT + ALT ? 1 : free;
        if (code === 8 && who.rig) {
          // El sallarken dimdik durur: salınım ve ağırlık aktarması selam boyunca diner
          const hold = 1 - clamp(v[ACT + SY] / 0.006);
          turn *= hold;
          bend *= hold;
        }
        sx += v[ACT + SX];
        sy += v[ACT + SY];
        turn += v[ACT + TURN];
        dx += v[ACT + DX];
        dy += v[ACT + DY];
        bend += v[ACT + BEND];
        tail += v[ACT + TAIL];
        blink = Math.max(blink, v[ACT + BLINK]);
        alt = free < 1 ? 0 : v[ACT + ALT];
        walk = v[ACT + WALK];
      }
    } else if (pose === 'sevin') {
      const ms = kind === 'kedi' ? 2400 : kind === 'yak' ? 860 : 1000;
      const n = Math.floor(t / ms);
      const u = ((t - n * ms) / ms) * (kind === 'kedi' ? 2.4 : 1);
      // Claude üçüncüde soluklanır, kedi arada bir kez, yak hiç durmaz
      if (kind !== 'claude' || n % 3 < 2) {
        dy -= c.hop * hopY(u);
        sy += c.bounce * hopS(u);
      }
      tail += kind === 'kedi' ? 9 : 0;
    } else if (pose === 'dans') {
      const beat = kind === 'kedi' ? 760 : kind === 'yak' ? 480 : 560;
      const a = (t * Math.PI) / beat;
      // Kolu havada duran resim sarkaç gibi dönmez: tempoyu dizleri tutar
      dy -= c.hop * 0.2 * Math.abs(Math.sin(a));
      sy -= 0.014 * (1 - Math.abs(Math.sin(a)));
    } else if (pose === 'ye') {
      // Üç dört lokma çiğner, sonra keyifle sallanır
      const ms = 2600 * c.pace;
      const u = (t % ms) / ms;
      const chew = bump(u / 0.62, 0.1, 0.1);
      sy -= c.bounce * 0.3 * chew * (0.5 - 0.5 * Math.cos((u / 0.62) * TAU * 4));
      turn += 1.6 * c.lean * Math.sin(((u - 0.64) / 0.36) * TAU * 2) * bump((u - 0.64) / 0.36, 0.2, 0.4);
    } else if (pose === 'sevgi') {
      const a = (t * TAU) / (1900 * c.pace);
      turn += 1.7 * Math.sin(a);
      bend -= 0.012 * Math.sin(a - 0.6);
      sy -= 0.006 * (1 + Math.sin(a * 2));
      tail += kind === 'kedi' ? 7 : 0;
    } else if (pose === 'oku') {
      // Sayfa çevirirken küçük bir baş hareketi
      const u = (t % 6400) / 6400;
      sy -= 0.006 * hill(u, 0.5, 0.03);
      bend += 0.005 * Math.sin((t * TAU) / 2300);
    } else if (pose === 'yorgun') {
      const u = (t % 5600) / 5600;
      const down = u < 0.72 ? ease(u / 0.72) : 1 - ease((u - 0.72) / 0.08);
      sy -= 0.008 + 0.022 * down;
      turn += 1.2 * Math.sin((t * TAU) / 5200) + 1.6 * down;
      bend += 0.016 * down;
    }
    if (pose === 'ac') {
      // Karnı guruldar
      const u = (t % 4200) / 520;
      sy -= 0.008;
      turn += 0.8 * Math.sin(t * 0.085) * bump(u, 0.2, 0.5);
    } else if (pose === 'mektup') {
      const u = (t % 3400) / 900;
      dy -= c.hop * 0.3 * hopY((u * 2) % 1) * (u < 1 ? 1 : 0);
    } else if (pose === 'semsiye') {
      bend += 0.008 * Math.sin((t * TAU) / 2900) * (1 + Math.sin((t * TAU) / 7100));
    }
    // Dokunuşlar
    const eager = kind === 'kedi' ? 0.5 : kind === 'yak' ? 1.15 : 1;
    bend += (0.05 * eager + 0.014 * stroke) * lean;
    turn += 2.4 * lean * eager;
    dx += 0.012 * lean;
    // Sarılma poz değişirken gelirse ikisi üst üste biner
    const press = Math.min(1.2, squash);
    sy -= 0.08 * press + 0.022 * near * eager;
    sx += 0.05 * press + 0.012 * near * eager;
    // Kıkırdama düz titreme değildir: nöbet nöbet gelir
    const giggle = Math.sin((t * TAU) / 90) * (0.6 + 0.4 * Math.sin((t * TAU) / 330));
    turn += (kind === 'kedi' ? 1.2 : 3.2) * tickle * giggle;
    bend += 0.012 * tickle * Math.sin((t * TAU) / 61);
    sy -= 0.02 * tickle * (1 + 0.5 * Math.sin((t * TAU) / 165));
    dy -= kind === 'yak' ? 0.022 * tickle * Math.abs(Math.sin((t * TAU) / 330)) : 0;
    if (kind === 'kedi') {
      // Kedi gıdıklanmaktan hoşlanmaz, kuyruğunu çarpar; okşanınca ele doğru yükselir, kuyruğu dikilir; sıkılınca kuyruğu gerilir.
      // Kurabiyeyi belli etmez, kuyruğu hızlanır
      tail += 15 * tickle * Math.sin((t * TAU) / 260) + 9 * stroke + 12 * Math.min(1, squash) + 8 * near * Math.sin((t * TAU) / 420);
      sy += 0.012 * stroke;
    } else {
      // Kurabiye yaklaşınca yerinde duramaz; yak okşanırken kıpır kıpırdır
      dy -= 0.014 * eager * near * Math.abs(Math.sin((t * TAU) / 520));
      turn += kind === 'yak' ? 1.3 * stroke * Math.sin((t * TAU) / 240) : 0;
    }
    // Okşanırken, sıkıca sarılınca ve kıkırdarken gözünü yumar
    blink = Math.max(blink, stroke, clamp((squash - 0.4) * 4), kind === 'kedi' ? 0 : clamp(tickle * 2.5));
  }
  // Saç ve kuyruk gövdenin arkasından gelir
  const lag = v[LAG] + (turn - v[LAG]) * Math.min(1, Math.max(0, (t - v[LAST]) / 170));
  bend -= 0.007 * (turn - lag);
  tail -= 1.6 * (turn - lag);
  // Yana yatarken alçalan ayağının üstünde döner: ayak yere girmez
  dy -= c.foot * 0.8 * Math.abs(Math.sin(turn * 0.01745));
  v[SX] = 1 + (sx - 1) * gain;
  v[SY] = 1 + (sy - 1) * gain;
  v[TURN] = turn * gain;
  v[DX] = dx * gain;
  v[DY] = Math.min(0, dy) * gain;
  // Dilimler en çok bu kadar bükülünce aralarında çizgi açılmaz (canli.tsx, OVER)
  v[BEND] = Math.max(-0.1, Math.min(0.1, bend)) * gain;
  v[TAIL] = tail * gain;
  // İki resmin arası kedide kısık göz gibi durur; ötekilerde gözün üstünde hayalet olur, o yüzden kapak çabuk iner
  v[BLINK] = gain <= 0.5 ? 0 : kind === 'kedi' ? Math.min(1, blink) : clamp((blink - 0.3) * 2.5);
  v[ALT] = gain > 0.5 ? alt : 0;
  v[WALK] = walk * gain;
  v[LAG] = lag;
  v[LAST] = t;
}
