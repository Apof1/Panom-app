import { fallOf } from './scenes';
import { dayKey, fromKey, type Place, type State, within } from './store';
import { HOUR, clockOf, get, type Weather } from './weather';

/**
 * İlk kar: uzun aradan sonra gelen ilk kar önceki akşam ya da başlarken bir kez haber verilir, pet o gün sevinçten durmaz.
 * Tahmin iki günlüktür ve geçmişi bilmez: tahminde kar görününce son üç ayın karı aynı servise sorulur.
 */
const DAY = 24 * HOUR;
/** Günde bundan az kar (cm) serpintidir, kar yağdı denmez */
const SOME = 0.5;
/** Son kardan beri bu kadar geçmediyse yenisi haber değildir */
const PAUSE = 30 * DAY;
/** Haberin saatinde tahmin bundan eskiyse susulur */
const OLD = 12 * HOUR;

/** 2027 Şubat'ı 2026 kışıdır */
const winterOf = (ms: number) => new Date(ms).getFullYear() - (new Date(ms).getMonth() < 6 ? 1 : 0);
const startOf = (ms: number) => fromKey(dayKey(ms)).getTime();
const fresh = (w: Weather | null, ring: number) => !!w && ring - w.got < OLD;
/** Tahminde karın başlayacağı saat, yoksa 0 */
export const snowStart = (w: Weather | null, now: number) => w?.hours.find(h => h.at > now - HOUR && fallOf(h.code) === 'Kar')?.at ?? 0;

/** Günün başı ve o günün karı, cm */
export type Snows = [day: number, cm: number][];
/** Son 92 gün ve önümüzdeki üç gün */
export async function fetchSnows(p: Pick<Place, 'lat' | 'lon'>): Promise<Snows> {
  const d = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&daily=snowfall_sum&past_days=92&forecast_days=3&timezone=auto&timeformat=unixtime`);
  return d.daily.time.map((t: number, i: number) => [t * 1000, Number(d.daily.snowfall_sum[i]) || 0]);
}
/** Başlayacak karın haberdeki adı; serpintiyse ya da yakında yağdıysa boş, haber edilmez. Kışın başında yağmış kara ocakta “ilk kar” denmez, yılın ilkidir */
export function nameOf(days: Snows, at: number): string {
  const today = startOf(at);
  if (days.reduce((sum, [t, cm]) => sum + (t >= today && t < today + 2 * DAY ? cm : 0), 0) < SOME) return '';
  const last = days.findLast(([t, cm]) => t < today && cm >= SOME)?.[0];
  return !last ? 'İlk kar' : at - last < PAUSE && last <= at ? '' : new Date(last).getFullYear() < new Date(at).getFullYear() ? 'Yılın ilk karı' : 'Kar';
}
/** Haberin saati: önceki akşam sekiz; geçtiyse başlamadan bir saat önce. Gece çalmaz, sabah sekizi bekler */
export function ringOf(at: number, now: number): number {
  const eve = startOf(at) - 4 * HOUR;
  if (eve > now) return eve;
  const soon = Math.max(now + 60000, at - HOUR);
  const hour = new Date(soon).getHours();
  return hour > 7 && hour < 22 ? soon : startOf(soon) + (hour < 8 ? 8 : 32) * HOUR;
}

/** Haberin saati geçti: bu kışınki verildi. O saatte tahmin eskimişse çalmamıştır, yeni tahmin baştan kurar */
export const tellSnow = (now = Date.now()) => (s: State): State => {
  const { snow } = s;
  if (!snow.ring || now < snow.ring || snow.told === winterOf(snow.ring)) return s;
  return { ...s, snow: fresh(s.weather, snow.ring) ? { ...snow, told: winterOf(snow.ring) } : { ...snow, at: 0, ring: 0 } };
};
/** Bu kışınki daha haber edilmedi mi */
export const untold = (snow: State['snow'], now: number) => snow.told !== winterOf(now);
/** Yeni tahminden sonra; değişen yoksa aynı nesne döner. at: karın başlayacağı saat ya da 0, name: haberdeki adı */
export function nextSnow(snow: State['snow'], at: number, name: string, now: number): State['snow'] {
  // Haber sayfa açıkken çaldıysa tellSnow daha görmemiştir: ikincisi kurulmasın
  if (snow.ring && now >= snow.ring && untold(snow, snow.ring)) snow = { ...snow, told: winterOf(snow.ring) };
  // Başlayan kar artık değişmez: pet o gün sevinir
  if (snow.at && snow.at <= now && now < snow.at + DAY) return snow;
  // Haber edilen kar gecikirse ya da caymışsa yalnız saati izlenir
  if (!untold(snow, now)) return at === snow.at || now > snow.ring + 2 * DAY ? snow : { ...snow, at };
  if (!at || !name) return snow.ring ? { ...snow, at: 0, ring: 0 } : snow;
  const ring = ringOf(at, now);
  return at === snow.at && ring === snow.ring && name === snow.name ? snow : { ...snow, at, name, ring };
}
/** Kurulacak haber. Çaldıktan sonra bir saat daha listede durur: telefon, çalarken listede olmayanı susturur */
export function snowBell(s: State, now: number): { at: number; title: string; body: string } | undefined {
  const { on, at, ring, name } = s.snow;
  if (!on || !at || !ring || now > ring + HOUR || !fresh(s.weather, ring)) return undefined;
  if (at <= ring) return { at: ring, title: `${name} düştü`, body: `Pencereden bak, ${s.pet.name} çoktan orada.` };
  const when = dayKey(at) === dayKey(ring) ? '' : new Date(at).getHours() < 6 ? 'Bu gece ' : 'Yarın ';
  return { at: ring, title: `${name} geliyor`, body: `${when}${clockOf(at)} gibi. ${s.pet.name} pencereden ayrılmıyor.` };
}
/** Petin kar sevinci: 'gelir' başlamadan on iki saat önceden, 'kar' başladıktan on sekiz saat sonraya kadar */
export function snowJoy(s: State, now: number): 'gelir' | 'kar' | '' {
  const { at } = s.snow;
  if (!at || now < at - 12 * HOUR || now > at + 18 * HOUR || !s.weather || !within(s.weather.got, DAY, now)) return '';
  return now < at ? 'gelir' : 'kar';
}
