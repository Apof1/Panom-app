import { moonSeen, sunSeen, sunTimes } from './sky';
import type { Place } from './store';

/**
 * Işık pusulası: güneşin günlük yolu ve o andaki ışık. Hava ve internet istemez, hepsi telefonda hesaplanır.
 * Kadranda ortası başucu, kenarı ufuktur (istasyonun yoluyla aynı).
 */
export type Step = { at: number; az: number; alt: number };
/** rise, set: yolun iki ucu. Gece yarısı güneşinde günün başı ve sonudur (whole) */
export type Path = { rise: number; set: number; points: Step[]; whole?: boolean };
type Spot = Pick<Place, 'lat' | 'lon'>;

const [MIN, DAY] = [60000, 86400000];
/** Güneşin üst kenarı ufukta: doğuş ve batış sayılan yükseklik */
const UP = -0.833;
/** Bu yüksekliğin altında ışık altındır */
export const GOLD = 6;
const dayStart = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** Güneşin o andaki yeri */
export const sunStep = (p: Spot, at: number): Step => { const v = sunSeen(at, p.lat, p.lon); return { at, az: v.az, alt: v.alt }; };

/** O günün yolu, on dakikada bir nokta; güneş hiç doğmuyorsa null */
function dayPath(p: Spot, start: number): Path | null {
  const up = Array.from({ length: 145 }, (_, i) => sunStep(p, start + i * 10 * MIN)).filter(x => x.alt > UP);
  if (!up.length) return null;
  const times = sunTimes(start + DAY / 2, p.lat, p.lon);
  // Kutup yazında doğuş da batış da yoktur: yol günün tamamıdır
  const whole = !times;
  const [rise, set] = times ? [times.rise, times.set] : [up[0].at, up[up.length - 1].at];
  const inner = up.filter(x => x.at > rise && x.at < set);
  return { rise, set, whole, points: whole ? up : [sunStep(p, rise), ...inner, sunStep(p, set)] };
}
/** at anında bakılan yol: gün batmışsa yarınınki. Kutup gecesinde (iki gün de doğmuyorsa) null */
export function sunPath(p: Spot, at: number): Path | null {
  const today = dayPath(p, dayStart(at));
  if (today && at <= today.set) return today;
  // Yaz saati gününde de ertesi günün başına düşsün
  return dayPath(p, dayStart(dayStart(at) + DAY + 6 * 3600000));
}
/** Gece ayın gökteki yolu: at çevresinde ufkun üstünde kaldığı kesintisiz süre, yirmi dakikada bir. Ay batmışsa sıradaki doğuşu; bir gün içinde doğmuyorsa null */
export function moonPath(p: Spot, at: number): Step[] | null {
  const all = Array.from({ length: 73 }, (_, i) => { const t = at + (i - 36) * 20 * MIN; const v = moonSeen(t, p.lat, p.lon); return { at: t, az: v.az, alt: v.alt }; });
  const runs: Step[][] = [];
  for (const x of all) {
    if (x.alt <= 0) runs.push([]);
    else (runs[runs.length - 1] ?? runs[runs.push([]) - 1]).push(x);
  }
  const full = runs.filter(r => r.length > 1);
  return full.find(r => r[r.length - 1].at >= at) ?? null;
}

/** Gölgenin boya oranı; güneş ufuktayken sonsuz */
export const shadowOf = (alt: number) => (alt > 0.5 ? 1 / Math.tan((alt * Math.PI) / 180) : Infinity);
export function shadowWord(alt: number): string {
  const k = shadowOf(alt);
  return k > 12 ? 'Gölge çok uzun' : k >= 1.5 ? `Gölge ${Math.round(k)} kat` : k >= 0.75 ? 'Gölge boyun kadar' : 'Gölge kısa';
}
