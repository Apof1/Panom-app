import { codeAt } from './istasyon';
import { moonAngle, moonSeen, skyAt, sunSeen } from './sky';
import { dayKey, fromKey, type State } from './store';
import { HOUR, TOWARD, clockAt, eighth } from './weather';

/*
 * Göktaşı geceleri: yılın sekiz büyük yağmuru. Zirveler (2027, UT), çıkış noktaları ve sayılar Uluslararası Meteor Örgütü'nün takviminden,
 * tablo 5 (24 Aralık 2026'da bakıldı): https://www.imo.net/files/meteor-shower/cal2027.pdf
 * Delta Kova ile Avcı'nın yalnız günü yazar, saatleri aynı tablodaki Güneş boylamından. Adlar TÜBİTAK'ın yıllığındaki gibi, yalnız Lir gökteki adıyla: Çalgı.
 */
const DAY = 24 * HOUR;
/** Dünya'nın yörüngesinde aynı yere dönmesi: öbür yılların zirvesi bununla bulunur */
const YEAR = 365.25636 * DAY;
/** ra, dec: göktaşlarının çıktığı nokta, derece; many: o nokta tepedeyken karanlık gökte saatte kaç tane */
const SHOWERS: [name: string, peak: string, ra: number, dec: number, many: number][] = [
  ['Dörtlük', '01-04T03:25', 230, 49, 80],
  ['Çalgı', '04-23T01:40', 271, 34, 18],
  ['Eta Kova', '05-06T09:00', 338, -1, 50],
  ['Delta Kova', '07-31T19:00', 340, -16, 25],
  ['Perse', '08-13T08:00', 48, 58, 110],
  ['Avcı', '10-22T00:00', 95, 16, 20],
  ['Aslan', '11-18T06:00', 152, 22, 15],
  ['İkizler', '12-14T20:00', 112, 33, 150],
];
/** Saatte bu kadar bile görülmeyecekse anılmaz: ay ışığı silmiştir ya da çıkış noktası alçaktadır */
const LEAST = 10;

/** dusk, dawn: karanlığın başı ve sonu; from: iyice görünmeye başladığı saat, best: en çok göründüğü; many: o saatte kaç tane; side: bakılacak yan, "kuzeydoğuya" */
export type MeteorNight = { name: string; ra: number; dec: number; dusk: number; dawn: number; from: number; best: number; many: number; side: string };

/** O gün akşam başlayan gece */
function nightOn(day: string, lat: number, lon: number): MeteorNight | null {
  const start = fromKey(day).getTime() + 17 * HOUR;
  for (const [name, peak, ra, dec, most] of SHOWERS) {
    const first = Date.parse(`2027-${peak}:00Z`);
    if (first + Math.ceil((start - first) / YEAR) * YEAR >= start + DAY) continue;
    const dark = Array.from({ length: 16 }, (_, i) => start + i * HOUR).filter(t => sunSeen(t, lat, lon).alt < -12);
    // Ay gökteyse aydınlığı kadarını siler, dolunay beşte birini bırakır
    const rate = (t: number) => most * Math.max(0, Math.sin((skyAt(t, lat, lon, ra, dec).alt * Math.PI) / 180)) * (moonSeen(t, lat, lon).alt > 0 ? 1 - 0.4 * (1 - Math.cos((moonAngle(t) * Math.PI) / 180)) : 1);
    const best = dark.reduce((a, b) => (rate(b) > rate(a) ? b : a), dark[0]);
    if (!dark.length || rate(best) < LEAST) return null;
    const from = dark.find(t => rate(t) > rate(best) * 0.35)!;
    const { alt, az } = skyAt((from + best) / 2, lat, lon, ra, dec);
    return { name, ra, dec, dusk: dark[0], dawn: dark[dark.length - 1] + HOUR / 2, from, best, many: Math.round(rate(best) / 10) * 10, side: alt > 60 ? 'tepeye' : TOWARD[eighth(az)] };
  }
  return null;
}
/** Hesaplanan geceler */
const known = new Map<string, MeteorNight | null>();
/** Bu gece göktaşı gecesiyse; sabah sekizden gecenin sonuna kadar. Gece yarısından sonrası akşamın gecesidir */
export function meteorNight(place: Pick<State['place'], 'lat' | 'lon'>, now: number): MeteorNight | null {
  const [lat, lon] = [place.lat, place.lon].map(v => Math.round(v * 10) / 10);
  const key = [dayKey(now - 8 * HOUR), lat, lon].join();
  if (known.size > 60) known.clear();
  if (!known.has(key)) known.set(key, nightOn(dayKey(now - 8 * HOUR), lat, lon));
  const night = known.get(key)!;
  return night && now < night.dawn ? night : null;
}
/** Gecenin kalanında göğün olağan hâli, WMO kodu: tek bulutlu saat bütün geceyi susturmaz, tek açık saat de söyletmez. Tahmin eskiyse bilinmez */
export function nightCode(w: State['weather'], q: MeteorNight, now: number): number | undefined {
  const codes = [];
  for (let t = Math.max(now, q.from); t < q.dawn; t += HOUR) codes.push(codeAt(w, t, now));
  return codes.includes(undefined) ? undefined : (codes as number[]).sort((a, b) => a - b)[Math.floor(codes.length / 2)];
}
/** Günün cümlesi */
export const meteorLine = (q: MeteorNight, now: number) => (now < q.from ? `Bu gece göktaşı gecesi, ${clockAt(q.from)}n sonra ${q.side} bak.` : `Şu an ${q.side} bak, göktaşı gecesi.`);
/** Akşamdan haberi: 21.30'da, daha önce başlıyorsa ondan yarım saat önce. Gök açık görünmüyorsa yoktur; gece yarısı kimse uyandırılmaz */
export function meteorBell(s: Pick<State, 'place' | 'weather'>, now: number): { at: number; night: MeteorNight } | undefined {
  const night = [now, now + DAY].map(t => meteorNight(s.place, t)).find(q => q && q.from > now && (nightCode(s.weather, q, now) ?? 9) < 2);
  return night ? { at: Math.min(fromKey(dayKey(night.dusk)).getTime() + 21.5 * HOUR, night.from - HOUR / 2), night } : undefined;
}
