import type { Place } from './store';

/** wind ve gust m/s, w80 ve w120 80 ve 120 metredeki rüzgâr (yedek servis vermez), dir rüzgârın geldiği yön, sight km, rain yağış olasılığı %, low mid high alçak, orta, yüksek bulut % */
export type Hour = { at: number; temp: number; code: number; day: boolean; wind?: number; w80?: number; w120?: number; gust?: number; dir?: number; sight?: number; rain?: number; low?: number; mid?: number; high?: number };
export type Day = { at: number; hi: number; lo: number; code: number };
/** hours ilk iki gün saat saat; far sonrası, on altıncı güne kadar üç saatte bir (eski kayıtta yoktur) */
export type Weather = { got: number; hours: Hour[]; days: Day[]; far?: Hour[] };

export const HOUR = 3600000;
/** Yazısı ekranda aynen gösterilebilecek hata. Ötekilerin yazısı İngilizce ya da tekniktir, hiç gösterilmez */
export class Told extends Error {}

/** Uçuşun seçilebilen yükseklikleri, metre. 120 yasal sınırdır, üstü bilerek yok */
export const HEIGHTS = [10, 80, 120] as const;
export type Height = (typeof HEIGHTS)[number];
/** Yön, kuzeyden derece: sekizde biri ve adı */
export const eighth = (dir: number) => Math.round((((dir % 360) + 360) % 360) / 45) % 8;
export const FROM = ['Kuzeyden', 'Kuzeydoğudan', 'Doğudan', 'Güneydoğudan', 'Güneyden', 'Güneybatıdan', 'Batıdan', 'Kuzeybatıdan'];
/** Bakılan ya da gidilen yan */
export const TOWARD = ['kuzeye', 'kuzeydoğuya', 'doğuya', 'güneydoğuya', 'güneye', 'güneybatıya', 'batıya', 'kuzeybatıya'];
export const windAt = (h: Hour | undefined, high: Height) => (high === 10 ? h?.wind : high === 80 ? h?.w80 : h?.w120);

/** 12 saniyede bitmezse vazgeçer. Gövde de bu süreye girer: başlığı gelip gerisi gelmeyen cevap sonsuza kadar bekletirdi */
export async function send(url: string, init: RequestInit = {}, most = 12000): Promise<Response> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), most);
  try {
    const r = await fetch(url, { ...init, signal: stop.signal });
    return new Response((await r.text()) || null, { status: r.status, headers: r.headers });
  } finally {
    clearTimeout(timer);
  }
}
export async function get(url: string): Promise<any> {
  // MET Norway kimlik ister; Open-Meteo bunu yok sayar.
  const r = await send(url, { headers: { 'User-Agent': 'Panom/1.0 (kisisel widget uygulamasi)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function openMeteo(p: Place): Promise<Omit<Weather, 'got'>> {
  const d = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}` +
      '&wind_speed_unit=ms&hourly=temperature_2m,weather_code,is_day,wind_speed_10m,wind_speed_80m,wind_speed_120m,wind_gusts_10m,wind_direction_10m,visibility,precipitation_probability,cloud_cover_low,cloud_cover_mid,cloud_cover_high&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=16&timezone=auto&timeformat=unixtime',
  );
  return {
    hours: d.hourly.time.map((t: number, i: number) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] === 1,
      wind: d.hourly.wind_speed_10m?.[i] ?? undefined, w80: d.hourly.wind_speed_80m?.[i] ?? undefined, w120: d.hourly.wind_speed_120m?.[i] ?? undefined, gust: d.hourly.wind_gusts_10m?.[i] ?? undefined, dir: d.hourly.wind_direction_10m?.[i] ?? undefined,
      sight: d.hourly.visibility?.[i] == null ? undefined : d.hourly.visibility[i] / 1000, rain: d.hourly.precipitation_probability?.[i] ?? undefined,
      low: d.hourly.cloud_cover_low?.[i] ?? undefined, mid: d.hourly.cloud_cover_mid?.[i] ?? undefined, high: d.hourly.cloud_cover_high?.[i] ?? undefined })),
    days: d.daily.time.map((t: number, i: number) => ({ at: t * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })),
  };
}

const codeOf = (s: string) =>
  /thunder/.test(s) ? 95 : /snow|sleet/.test(s) ? 73 : /showers/.test(s) ? 80 : /rain/.test(s) ? 61 : /fog/.test(s) ? 45 : /partlycloudy/.test(s) ? 2 : /cloudy/.test(s) ? 3 : /fair/.test(s) ? 1 : 0;

/** Yedek kaynak: MET Norway */
export function fromMet(d: any): Omit<Weather, 'got'> {
  const days = new Map<string, Day & { gap: number }>();
  const hours: Hour[] = d.properties.timeseries.map((t: any) => {
    const when = new Date(t.time);
    const s: string = (t.data.next_1_hours ?? t.data.next_6_hours)?.summary?.symbol_code ?? 'cloudy';
    const h = when.getHours();
    const hour: Hour = { at: when.getTime(), temp: t.data.instant.details.air_temperature, code: codeOf(s), day: /_day/.test(s) || (!/_night/.test(s) && h >= 7 && h < 18), wind: t.data.instant.details.wind_speed, gust: t.data.instant.details.wind_speed_of_gust, dir: t.data.instant.details.wind_from_direction, low: t.data.instant.details.cloud_area_fraction_low, mid: t.data.instant.details.cloud_area_fraction_medium, high: t.data.instant.details.cloud_area_fraction_high };
    const key = when.toDateString();
    const day = days.get(key) ?? { at: new Date(when.getFullYear(), when.getMonth(), when.getDate()).getTime(), hi: -99, lo: 99, code: hour.code, gap: 99 };
    day.hi = Math.max(day.hi, hour.temp);
    day.lo = Math.min(day.lo, hour.temp);
    if (Math.abs(h - 13) < day.gap) {
      day.gap = Math.abs(h - 13);
      day.code = hour.code;
    }
    days.set(key, day);
    return hour;
  });
  return { hours, days: [...days.values()].slice(0, 10).map(({ at, hi, lo, code }) => ({ at, hi, lo, code })) };
}

const met = async (p: Place) => fromMet(await get(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${p.lat.toFixed(2)}&lon=${p.lon.toFixed(2)}`));

/** Uzak saatler üç saatte bire iner; ilki, saat saat olanların bittiği yerdir. Her adım kendi üç saatinin en kötüsünü taşır: arada kalan hamle ya da yağmur, uçuşa uygun denen yerde kaybolmaz */
export const farOf = (hours: Hour[]): Hour[] =>
  hours.filter((h, i) => !i || new Date(h.at).getHours() % 3 === 0).map(h => {
    const span = hours.filter(x => x.at >= h.at && x.at < h.at + 3 * HOUR);
    const worst = (key: 'wind' | 'w80' | 'w120' | 'gust' | 'rain' | 'sight', pick = Math.max) => {
      const all = span.flatMap(x => x[key] ?? []);
      return all.length ? pick(...all) : undefined;
    };
    return { ...h, code: Math.max(h.code, ...span.map(x => x.code).filter(c => c > 50)), wind: worst('wind'), w80: worst('w80'), w120: worst('w120'), gust: worst('gust'), rain: worst('rain'), sight: worst('sight', Math.min) };
  });

export async function fetchWeather(p: Place, now = Date.now()): Promise<Weather> {
  let w: Omit<Weather, 'got'>;
  try {
    w = await openMeteo(p);
  } catch {
    w = await met(p);
  }
  const hours = w.hours.filter(h => h.at > now - HOUR);
  return { got: now, hours: hours.slice(0, 48), far: farOf(hours.slice(48)), days: w.days };
}

export async function searchPlaces(name: string): Promise<(Place & { id: string; area: string })[]> {
  const d = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=tr&format=json`);
  return (d.results ?? []).map((r: any) => ({ id: 'g' + r.id, name: r.name, lat: r.latitude, lon: r.longitude, area: [r.admin1, r.country].filter(Boolean).join(', ') }));
}

export const wordOf = (c: number) =>
  c === 0 ? 'Açık' : c === 1 ? 'Az bulutlu' : c === 2 ? 'Parçalı bulutlu' : c === 3 ? 'Kapalı' : c <= 48 ? 'Sisli' : [56, 57, 66, 67].includes(c) ? 'Dondurucu yağmur' : c <= 57 ? 'Çiseliyor' : c <= 67 ? 'Yağmurlu' : c <= 77 ? 'Kar yağışlı' : c <= 82 ? 'Sağanak yağış' : c <= 86 ? 'Kar sağanağı' : 'Gök gürültülü';

export const deg = (c: number | undefined) => (c == null ? '–' : `${Math.round(c) || 0}°`);
/** Bu kadar zamandır yenilenemeyen tahmine göre uçuşa uygun denmez */
export const isOld = (w: Weather | null, now: number) => !!w && now - w.got > 12 * HOUR;
/** Sırayla bütün saatler: ilk iki gün saat saat, sonrası üç saatte bir */
export const hoursOf = (w: Weather): Hour[] => [...w.hours, ...(w.far ?? [])];
export const nowOf = (w: Weather | null, now: number): Hour | undefined => w ? (w.far?.filter(h => h.at <= now).pop() ?? w.hours.filter(h => h.at <= now).pop() ?? w.hours[0]) : undefined;
export const todayOf = (w: Weather | null, now: number): Day | undefined => w ? (w.days.filter(d => d.at <= now).pop() ?? w.days[0]) : undefined;

export const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const longDate = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`; };
export const shortDate = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${SHORT[d.getDay()]}`; };
export const shortDay = (ms: number) => SHORT[new Date(ms).getDay()];
/** Tahminin günü, adı ve tarihi okunurken: yerin gece yarısında başlar, yurt dışında ve saat değişiminde bu telefonda önceki güne düşebilir */
export const middayOf = (d: Day) => d.at + 12 * HOUR;
const AT: Record<number, string> = { 0: 'da', 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da', 10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de' };
const TO: Record<number, string> = { 0: 'a', 1: 'e', 2: 'ye', 3: 'e', 4: 'e', 5: 'e', 6: 'ya', 7: 'ye', 8: 'e', 9: 'a', 10: 'a', 20: 'ye', 30: 'a', 40: 'a', 50: 'ye' };
/** Ek, okunuşun sonundaki sayıya uyar */
const ended = (ms: number, ends: Record<number, string>) => {
  const d = new Date(ms);
  const last = d.getMinutes() || d.getHours();
  return `${clockOf(ms)}’${ends[last % 10 || last]}`;
};
/** 16:40’ta */
export const clockAt = (ms: number) => ended(ms, AT);
/** 16:40’a */
export const clockTo = (ms: number) => ended(ms, TO);
export const clockOf = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
