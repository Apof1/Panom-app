import { sunSeen } from './sky';
import { dayKey, fromKey, type State, within } from './store';
import { FROM, HOUR, eighth, nowOf, send, type Weather } from './weather';

/*
 * Uluslararası Uzay İstasyonu'nun geçişleri. Yalnız yörüngesi iner (CelesTrak, günde en çok bir kez), gerisi telefonda hesaplanır: yer hiçbir yere gitmez.
 * CelesTrak'ın koşulu: veri kullanılacaksa ve yenilendiyse istenir, 200 dışında bir cevap gelince istekler durur.
 */
const ORBIT = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=CSV';

const R = Math.PI / 180;
const DAY = 24 * HOUR;
/** Dünya: ekvator yarıçapı km, çekim, basıklığın çekime ve yüzeye etkisi */
const [EARTH, PULL, J2, FLAT] = [6378.137, 398600.4418, 1.08262668e-3, 0.00669438];

/** t0 ölçüldüğü an; n günde kaç tur; açılar derece; drag günde tur olarak hızlanmasının yarısı */
export type Orbit = { t0: number; n: number; e: number; i: number; node: number; peri: number; m: number; drag: number };
/** from, to: görünmeye başladığı ve kaybolduğu an; top: en yüksekte olduğu an; high: oradaki yüksekliği, derece */
export type Pass = { from: number; to: number; top: number; high: number };

/** Gelen satır; eksik ya da olmayacak bir sayı varsa null */
export function readOrbit(csv: string): Orbit | null {
  const [names, row = []] = csv.trim().split(/\r?\n/).map(line => line.split(','));
  const pick = (name: string, low: number, high: number) => {
    const value = row[names.indexOf(name)];
    return value && Number(value) >= low && Number(value) <= high ? Number(value) : NaN;
  };
  const angle = (name: string) => pick(name, 0, 360);
  const orbit = {
    // Saniyenin üç basamağından fazlasını her motor okumaz
    t0: Date.parse(`${row[names.indexOf('EPOCH')]?.slice(0, 23)}Z`),
    n: pick('MEAN_MOTION', 14, 17), e: pick('ECCENTRICITY', 0, 0.05), i: pick('INCLINATION', 40, 60),
    node: angle('RA_OF_ASC_NODE'), peri: angle('ARG_OF_PERICENTER'), m: angle('MEAN_ANOMALY'), drag: pick('MEAN_MOTION_DOT', -0.1, 0.1),
  };
  return Object.values(orbit).every(Number.isFinite) ? orbit : null;
}

/** wait: bu kadar yeniden sorulmaz, reddedilince bir hafta. Cevap anlaşılmazsa orbit null; bağlantı yoksa hata verir */
export async function fetchOrbit(): Promise<{ orbit: Orbit | null; wait: number }> {
  const r = await send(ORBIT, { credentials: 'omit', headers: { 'User-Agent': 'okhttp' } });
  return r.status === 200 ? { orbit: readOrbit(await r.text()), wait: DAY } : { orbit: null, wait: 7 * DAY };
}

/** Yerden görünüşü, derece. far: başucundan Dünya'nın merkezinde ölçülen uzaklığı; seen: ufuktan yeterince yüksek, güneş ona vuruyor ve burada hava karanlık */
export function lookAt(o: Orbit, ms: number, lat: number, lon: number): { alt: number; az: number; far: number; seen: boolean } {
  const s = (ms - o.t0) / 1000;
  const n = (o.n * 2 * Math.PI) / 86400;
  const size = (PULL / n ** 2) ** (1 / 3);
  // Dünya'nın basıklığı yörüngeyi yavaşça döndürür
  const turn = 1.5 * J2 * (EARTH / size) ** 2 * n;
  const [ci, si] = [Math.cos(o.i * R), Math.sin(o.i * R)];
  const m = o.m * R + n * s + (o.drag * 2 * Math.PI * s * s) / 86400 ** 2;
  const u = m + 2 * o.e * Math.sin(m) + o.peri * R + turn * (2 - 2.5 * si * si) * s;
  const r = size * (1 - o.e * Math.cos(m));
  // Yükselen düğüm ile buranın boylamı arasındaki açı
  const node = (o.node - 280.46062 - (360.98564737 * (ms - Date.UTC(2000, 0, 1, 12))) / DAY - lon) * R - turn * ci * s;
  const [cu, su, cn, sn] = [Math.cos(u), Math.sin(u), Math.cos(node), Math.sin(node)];
  const [ahead, east, z] = [r * (cn * cu - sn * su * ci), r * (sn * cu + cn * su * ci), r * su * si];
  const [c, q] = [Math.cos(lat * R), Math.sin(lat * R)];
  const here = EARTH / Math.sqrt(1 - FLAT * q * q);
  const [dx, dz] = [ahead - here * c, z - here * (1 - FLAT) * q];
  const [up, north] = [c * dx + q * dz, c * dz - q * dx];
  const alt = Math.atan2(up, Math.hypot(east, north)) / R;
  const view = { alt, az: (Math.atan2(east, north) / R + 360) % 360, far: Math.acos((c * ahead + q * z) / r) / R };
  if (alt < LOW) return { ...view, seen: false };
  const sun = sunSeen(ms, lat, lon);
  if (sun.alt > DARK) return { ...view, seen: false };
  // Güneşin tersinde Dünya'nın gölgesi kadar geniş bir boru uzanır
  const level = Math.cos(sun.alt * R);
  const along = (c * ahead + q * z) * Math.sin(sun.alt * R) + (east * Math.sin(sun.az * R) + (c * z - q * ahead) * Math.cos(sun.az * R)) * level;
  return { ...view, seen: along > 0 || r * r - along * along > EARTH ** 2 };
}
/** Bundan alçakta binaların arkasında kalır */
const LOW = 10;
/** Güneş bundan alçaktayken istasyon parlar */
const DARK = -4;
/** Bu kadar yükselmeyen geçiş anılmaz */
const GOOD = 40;
const STEP = 10000;

export type Sky = Pick<State, 'station' | 'place'>;
/** Onda bir derece: konumun oynaması geçişin saatini değiştirmesin */
const near = (v: number) => Math.round(v * 10) / 10;
export const viewOf = (s: Sky, ms: number) => lookAt(s.station.orbit!, ms, near(s.place.lat), near(s.place.lon));
/** İstasyon ayda bir yükseltilir: bir haftadan eski yörünge dakikalarca yanılabilir, kullanılmaz */
const fresh = (s: Sky, now: number) => !!s.station.orbit && now - s.station.orbit.t0 < 7 * DAY;

/** Hesaplanan günler */
const known = new Map<string, Pass[]>();
/** O gün başlayan iyi geçişler */
function passesOn(day: string, s: Sky): Pass[] {
  const key = [day, s.station.orbit!.t0, near(s.place.lat), near(s.place.lon)].join();
  const old = known.get(key);
  if (old) return old;
  const list: Pass[] = [];
  const end = fromKey(day).getTime() + DAY;
  let t = end - DAY;
  while (t < end) {
    const { seen, far } = viewOf(s, t);
    if (!seen) {
      // Buraya göre dakikada en çok 4,2 derece yürür: uzaktayken boşuna bakılmaz
      t += Math.max(1, Math.floor((far - 14) / 4.2)) * 60000;
      continue;
    }
    while (viewOf(s, t - STEP).seen) t -= STEP;
    const p = { from: t, to: t, top: t, high: 0 };
    for (let v = viewOf(s, t); v.seen; v = viewOf(s, (t += STEP))) {
      p.to = t;
      if (v.alt > p.high) [p.top, p.high] = [t, v.alt];
    }
    if (p.high >= GOOD && dayKey(p.from) === day) list.push(p);
  }
  if (known.size > 60) known.clear();
  known.set(key, list);
  return list;
}
const noonOf = (now: number) => fromKey(dayKey(now)).getTime() + DAY / 2;

/** Sıradaki iyi geçiş. On gün içinde yoksa ya da yörünge eskiyse yoktur */
export function nextPass(s: Sky, now: number, days = 10): Pass | undefined {
  for (let i = 0; i < days && fresh(s, now); i++) {
    const pass = passesOn(dayKey(noonOf(now) + i * DAY), s).find(p => p.to > now);
    if (pass) return pass;
  }
  return undefined;
}
/** Haber bu kadar önce gelir, ms */
const AHEAD = 10 * 60000;
/** Sabah geçişi telefonu uyandırmaz: bir akşam önce, öğleden bu kadar sonra (21:00) söylenir, isteyen alarmını kurar */
const EVE = 9 * HOUR;
/** Geçiş günün neresinde. Gece olanı ekranda yazar, haber edilmez */
export const partOfDay = (at: number): 'sabah' | 'aksam' | 'gece' => {
  const hour = new Date(at).getHours();
  return hour >= 12 && hour < 23 ? 'aksam' : hour >= 5 && hour < 12 ? 'sabah' : 'gece';
};
/** Haber edilecek geçiş ve haberin saati: bugünün ya da yarının akşamında en yükseğe çıkan, o akşam yoksa ertesi sabahınki; gök açık görünüyorsa. Akşamda bir taneden çok haber gelmez. Haberin saati geçince de geçiş başlayana kadar durur: telefon, çalarken listede olmayanı susturur, saati geçeni yeniden kurmaz */
export function bellOf(s: Pick<State, 'station' | 'place' | 'weather'>, now: number): { pass: Pass; at: number } | undefined {
  if (!fresh(s, now)) return undefined;
  const best = (day: number, part: string) => passesOn(dayKey(day), s).filter(p => partOfDay(p.from) === part).sort((a, b) => b.high - a.high)[0];
  return [noonOf(now), noonOf(now) + DAY]
    .flatMap(noon => {
      const tonight = best(noon, 'aksam');
      const pass = tonight ?? best(noon + DAY, 'sabah');
      return pass ? [{ pass, at: tonight ? pass.from - AHEAD : noon + EVE }] : [];
    })
    .find(x => x.pass.from > now && isClear(s.weather, x.pass.from, now));
}
/** O saatin havası, WMO kodu. Tahmin bir günden eskiyse ya da o saate yetişmiyorsa bilinmez */
export function codeAt(w: Weather | null, at: number, now: number): number | undefined {
  const hour = w && within(w.got, DAY, now) ? nowOf(w, at) : undefined;
  return hour && at - hour.at < HOUR ? hour.code : undefined;
}
export const isClear = (w: Weather | null, at: number, now: number) => (codeAt(w, at, now) ?? 9) < 2;
/** Göründüğü yan: "Kuzeybatıdan". Sabahları gölgeden yüksekte çıkar: o zaman ufka bakılmasın */
export function comesFrom(s: Sky, p: Pass): string {
  const { alt, az } = viewOf(s, p.from);
  return alt > 45 ? 'Tepeden' : FROM[eighth(az)];
}
