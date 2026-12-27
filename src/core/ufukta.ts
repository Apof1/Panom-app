import { aheadOf, alike, dayOf, isBig, isShow, nameOf, nextUp } from './ders';
import { LETTER_HOUR, letterOf } from './mektup';
import { openEvent, placeOf, upcoming, type DayEvent, type Live, type Pad } from './panels';
import { addDays, timeOn } from './plan';
import { sunSeen, sunTimes } from './sky';
import { dayKey, fromKey, type State } from './store';
import { n, path, text } from './svg';
import { HOUR, clockOf } from './weather';
import { bestOf, skiesOf } from './yedi-gok';

/**
 * Ufuk'un “Ufukta ne var” görünümü: önündeki günler tepelerin üstündedir. Yakın tepe bugün, arkadaki yarın, en uzaktaki iki haftadır; güneş batınca yarın öne gelir.
 * Yakın iki tepede yer saattir: iş, güneşin o saatte olacağı yerin altında durur, güneş ona varınca başlar. En uzakta yer gündür: yaklaşan sola gelir ve büyür.
 */

/** Ufuk'un kaçıncı görünümü (LOOKS); horizon'da 3 ve 4 uygulamanın gökleridir, bununki 5 */
export const AHEAD = 3;
/** En uzak tepede kaç gün görünür */
const FAR = 14;
const DAY = 24 * HOUR;

type What = 'is' | 'ders' | 'sinav' | 'konser' | 'ucus' | 'yil' | 'mektup' | 'kapsul' | 'gun';
/** day: 0 yakın tepe, 1 arkası, ötesi uzak tepe */
export type Mark = { what: What; at: number; day: number; title: string; event?: DayEvent };
export const whatOf = (e: DayEvent): What => (e.id.startsWith('ders:') ? 'ders' : isShow(e.title) ? (/konser/i.test(e.title) ? 'konser' : 'sinav') : isBig(e) ? 'sinav' : /drone|uçuş|uçur/i.test(e.title) ? 'ucus' : 'is');

/** Tepelerde duranlar, saat sırasıyla: ne varsa kayıtta ondan, yeni bir şey sorulmaz */
export function marksOf(s: State, now: number, events?: DayEvent[] | null): Mark[] {
  const today = dayKey(now);
  const d = new Date(now);
  const start = fromKey(today).getTime();
  const shift = isDark(s, now) ? 1 : 0;
  const list: Mark[] = [];
  /** Günün kendisi işi olan (yılbaşı, kapsül) o gün boyunca yerinde durur */
  const put = (what: What, key: string, at: number, title: string, event?: DayEvent) => {
    const days = Math.round((fromKey(key).getTime() - start) / DAY);
    const day = Math.max(0, days - shift);
    if (days < 0 || days > FAR || (event && !event.allDay && at <= now) || (event && day > 1 && !isBig(event))) return;
    if (!event && list.some(x => dayKey(x.at) === key && alike(x.title, title))) return;
    list.push({ what, at, day, title, event });
  };
  for (const e of aheadOf(s, now, events, FAR + 1)) if (!e.allDay || isBig(e)) put(whatOf(e), dayOf(e), e.allDay ? timeOn(dayOf(e), '12:00') : e.begin, nameOf(e.title)[0], e);
  if (s.pair.stage === 'bagli' && s.pair.meet?.day) put('gun', s.pair.meet.day, timeOn(s.pair.meet.day, '12:00'), 'Kavuşma');
  for (const w of s.waits) put('gun', w.day, timeOn(w.day, '12:00'), w.name);
  for (const c of upcoming(s, now)) {
    const key = dayKey(c.date + 12 * HOUR);
    // Yılbaşının kendi tabelası var
    if (!key.endsWith('-01-01')) put('gun', key, timeOn(key, '12:00'), c.name);
  }
  for (const c of s.capsules) put('kapsul', c.date, timeOn(c.date, '12:00'), 'Zaman kapsülü');
  // Haftanın mektubu: pazar 19:00'a kadar yolda, sonra okunana kadar kutuda (mektup.ts)
  const sunday = addDays(today, (7 - d.getDay()) % 7);
  if (letterOf(s, now)) put('mektup', today, timeOn(today, '19:00'), 'Haftanın mektubu');
  else if (s.letter.on && (d.getDay() === 6 || (!d.getDay() && d.getHours() < LETTER_HOUR))) put('mektup', sunday, timeOn(sunday, '19:00'), 'Haftanın mektubu');
  // Yeni yıl gece yarısı gelir: 31 Aralık'ın en sağındadır, 1 Ocak'ta tepenin ortasında
  const year = d.getFullYear();
  const left = 31 - d.getDate();
  if (today.endsWith('-01-01')) list.push({ what: 'yil', at: start + 14 * HOUR, day: 0, title: String(year) });
  else if (d.getMonth() === 11 && left <= FAR) list.push({ what: 'yil', at: timeOn(`${year}-12-31`, '23:59'), day: Math.max(0, left - shift), title: String(year + 1) });
  return list.sort((a, b) => a.at - b.at);
}
/** Güneş battı: bugün bitti, yarın öne gelir */
const isDark = (s: State, now: number) => now > (sunTimes(now, s.place.lat, s.place.lon)?.set ?? Infinity);

/** Sağ altta yazan sıradaki: bütün widget'ların söylediği (nextUp), o susuyorsa yakın tepedeki ilk iş; yoksa boş */
export function aheadWords(s: State, now: number, events: DayEvent[] | null | undefined, marks: Mark[]): { when: string; soon: boolean; name: string } | undefined {
  const e = nextUp(s, now, events) ?? marks.find(m => !m.day && m.event)?.event;
  const eve = marks.find(m => m.what === 'yil' && !m.day && dayKey(now).endsWith('-12-31'));
  if (eve && (!e || e.begin > eve.at)) return { when: '00:00', soon: false, name: 'Yeni yıl' };
  // Beklenen günün kendisi: doğum günü, açılan kapsül
  const here = marks.find(m => (m.what === 'gun' || m.what === 'kapsul') && dayKey(m.at) === dayKey(now));
  if (!e) return here && { when: 'Bugün', soon: false, name: here.title };
  const soon = dayOf(e) > dayKey(now);
  return { when: e.allDay ? (soon ? 'Yarın' : 'Bugün') : clockOf(e.begin), soon: soon && !e.allDay, name: `${nameOf(e.title)[0]}${placeOf(e)}` };
}

// ---- Yerleri
export type Spot = Mark & { x: number; k: number; half: number; hill: 0 | 1 | 2 };
/** Yarı enleri, birim */
const HALF: Record<What, number> = { is: 13, ders: 16, sinav: 18, konser: 18, ucus: 18, yil: 33, mektup: 11, kapsul: 14, gun: 10 };
/** Boyları, birim */
const TALL: Record<What, number> = { is: 30, ders: 33, sinav: 34, konser: 26, ucus: 37, yil: 20, mektup: 27, kapsul: 17, gun: 36 };
/** Güneşin o saatteki yeri (scenes.ts, spotOn). Hava karardıktan sonrası sağ uçta toplanır */
const placeAt = (s: State, w: number, at: number) => w * (0.5 + Math.max(-92, Math.min(94, sunSeen(at, s.place.lat, s.place.lon).ha)) / 230);
/** Uzak tepede günün yeri: yarından sonraki gün solda, iki hafta sonrası sağda */
const dayAt = (w: number, day: number) => w * (0.1 + (0.82 * (day - 2)) / (FAR - 1));
/** Drone'un durduğu yer; lane: bugünün uygun saatleri, boyunca pist ışıkları yanar */
export type Air = { hill: 0 | 1 | 2; x?: number; k: number; up: number; lane?: [number, number] };
/**
 * Uçulacak gün, tek drone: bugün (hava karardıysa yarın) uçuluyorsa yakın tepede, pist ışıklarının üstünde; değilse haftanın en iyi gününün tepesinde.
 * İşlerin arasında zaten uçuş varsa drone odur, yalnız ışıklar yanar
 */
function airOf(p: Pad, s: State, now: number, marks: Mark[], near: Spot[], z: number, lit: boolean): Air | undefined {
  const week = skiesOf(s, now, 7);
  const shift = isDark(s, now) ? 1 : 0;
  const today = week[shift];
  const mine = marks.some(q => q.what === 'ucus');
  if (today && today.fly >= 3) {
    const [a, b] = [placeAt(s, p.w, today.from), placeAt(s, p.w, today.from + today.fly * HOUR)];
    // Aralığın içinde güneşten ve duranlardan en uzak yer
    const others = [...near.map(q => [q.x, q.half]), ...(lit ? [] : [[placeAt(s, p.w, now), 12 * z]])];
    const far = (x: number) => Math.min(48 * z, ...others.map(([o, half]) => Math.abs(o - x) - half)) - Math.abs(x - (a + b) / 2) * 0.15;
    const x = mine ? undefined : Array.from({ length: 21 }, (_, i) => a + ((b - a) * (i + 1)) / 22).filter(q => q > 18 * z && q < p.w - 42 * z).sort((q, r) => far(r) - far(q))[0];
    return { hill: 0, x, k: 0.95 * z, up: 33 * z, lane: [a, b] };
  }
  const best = week.findIndex(x => x?.key === bestOf(week)) - shift;
  if (mine || best < 1) return;
  // Uzaktaki, altındakilerin bayraklarına değmeden uçar
  if (best > 1) return { hill: 2, x: dayAt(p.w, best + 0.5), k: 0.5 * z, up: 26 * z };
  return { hill: 1, x: p.w * ([0.5, 0.58, 0.42, 0.66, 0.34].find(q => near.every(o => Math.abs(o.x - q * p.w) > 34 * z)) ?? 0.5), k: 0.68 * z, up: 25 * z };
}
/** lo ile hi arasında, kapalı yerlere girmeden want'a en yakın yer */
const nearest = (want: number, lo: number, hi: number, half: number, shut: number[][]): number | undefined =>
  [Math.max(lo, Math.min(hi, want)), ...shut.flatMap(([a, b]) => [a - half, b + half])]
    .filter(x => x >= lo && x <= hi && !shut.some(([a, b]) => x + half > a + 0.01 && x - half < b - 0.01))
    .sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
/** Uzaktakileri dizer: ona kapalı yerlere girmeden, günlerin sırasını bozmadan. Yakındaki önce yer tutar, sığmayan görünmez */
function lineUp(row: Spot[], w: number, z: number, shutTo: (m: Spot) => number[][]): Spot[] {
  const step = (a: Spot, b: Spot) => a.half + b.half + 2 * z;
  /** Her birinin en sağda durabileceği yer; biri sığmazsa yok */
  const ends = (list: Spot[]) => {
    const out: number[] = [];
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      const x = nearest(w, m.half + 6 * z, i < list.length - 1 ? out[0] - step(m, list[i + 1]) : w - m.half - 8 * z, m.half, shutTo(m));
      if (x == null) return;
      out.unshift(x);
    }
    return out;
  };
  const kept = row.reduce<Spot[]>((list, m) => (ends([...list, m]) ? [...list, m] : list), []);
  const end = ends(kept) ?? [];
  kept.forEach((m, i) => (m.x = nearest(m.x, i ? kept[i - 1].x + step(kept[i - 1], m) : m.half + 6 * z, end[i], m.half, shutTo(m)) ?? end[i]));
  return kept;
}
/**
 * Herkesin yeri. Bugünün ve yarınınkiler birbirini örtmez, üst üste gelen sola kayar.
 * Uzaktakiler, tepesi onlara değen öndekilerin (kapı, bayrak, balon, drone) arkasında durmaz
 */
export function spotsOf(p: Pad, s: State, now: number, marks: Mark[], z: number, ridges: Ridge[], lit: boolean): { spots: Spot[]; air?: Air } {
  const row = (hill: 0 | 1 | 2) =>
    marks.filter(m => Math.min(2, m.day) === hill).slice(0, hill ? 6 : 5).map((m): Spot => {
      const own = z * (hill === 2 ? 0.58 - 0.02 * Math.min(FAR, m.day) : hill ? 0.68 : m.what === 'yil' ? 1.12 : 1);
      // Yılın tabelası uzakta da okunur boydadır (27 birimlik yazı)
      const k = m.what === 'yil' ? Math.max(own, 12 / 27 / p.k) : own;
      const half = HALF[m.what] * k;
      return { ...m, x: Math.max(half + 6 * z, Math.min(p.w - half - 8 * z, hill === 2 ? dayAt(p.w, m.day + new Date(m.at).getHours() / 24) : placeAt(s, p.w, m.at))), k, half, hill };
    });
  const spots: Spot[] = [];
  // Sondan başlar: akşamın son işi en sağdadır
  for (const m of [...row(0).reverse(), ...row(1).reverse()]) {
    for (const o of [...spots].sort((a, b) => b.x - a.x)) if (Math.abs(o.x - m.x) < o.half + m.half + 2 * z) m.x = o.x - o.half - m.half - 2 * z;
    if (m.x > m.half) spots.push(m);
  }
  const air = airOf(p, s, now, marks, spots, z, lit);
  const shut = spots.filter(q => ridges[q.hill](q.x) - TALL[q.what] * q.k < Math.max(...[q.x - q.half, q.x, q.x + q.half].map(ridges[2])) - 1).map(q => [q.x - q.half - 2 * z, q.x + q.half + 2 * z]);
  // Drone'un arkası ancak başka yer kalmayınca kullanılır; yılın yazısı orada hiç durmaz
  const wall = air?.x && air.hill < 2 ? [...shut, [air.x - 19 * air.k, air.x + 19 * air.k]] : shut;
  const [apart, all] = [lineUp(row(2), p.w, z, () => wall), lineUp(row(2), p.w, z, m => (m.what === 'yil' ? wall : shut))];
  return { spots: [...spots, ...(all.length > apart.length ? all : apart)], air };
}

// ---- Çizimi
const [CREAM, DARK, GOLD, RED, MINT] = ['#FFF6E2', '#1B302E', '#FFD58A', '#E9705A', '#7FE0D0'];
const EDGE = `stroke="${DARK}" stroke-opacity="0.4" stroke-width="1"`;
/** Yandan görünen drone, ortası x, y'de. lit: gece, ışıkları yanar */
export const drone = (x: number, y: number, z: number, lit: boolean): string => {
  const lamp = (at: number, color: string) => `<circle cx="${at}" cy="-2" r="3.4" fill="${color}" fill-opacity="0.3"/><circle cx="${at}" cy="-2" r="1.6" fill="${color}"/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(z)})"><path d="M-18.6 -5.6a7.6 1.5 0 1 0 15.2 0a7.6 1.5 0 1 0 -15.2 0ZM3.4 -5.6a7.6 1.5 0 1 0 15.2 0a7.6 1.5 0 1 0 -15.2 0Z" fill="#FFFFFF" fill-opacity="0.75"/><path d="M-11 -5V-1.4H11V-5M-5 2L-7.4 6M5 2L7.4 6" fill="none" stroke="${DARK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-6 -4.4H6L4.4 1.6H-4.4Z" fill="${CREAM}" stroke="${DARK}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="0" cy="-0.6" r="1.5" fill="${RED}"/>${lit ? lamp(-11, RED) + lamp(11, MINT) : ''}</g>`;
};
/** Damalı kuşak: iki sıra, sekizer kare. Dosyanın başında başka dosyanın işlevi çağrılmaz: içe aktarma döngüsü açılışta çökertirdi */
const CHECKS = [-28, -24.3].flatMap((y, row) => [0, 1, 2, 3].map(i => `M${-14 + i * 7 + row * 3.5} ${y}h3.5v3.7h-3.5Z`)).join('');
/** Ayağı 0,0'da, boyu yaklaşık 28 birim. Gece hepsinin ışığı yanar (id: lamba) */
const THINGS: Record<Exclude<What, 'yil'>, (lit: boolean) => string> = {
  is: () => `<path d="M0 0V-28" stroke="${DARK}" stroke-opacity="0.45" stroke-width="3.6" stroke-linecap="round"/><path d="M0 0V-28" stroke="${CREAM}" stroke-width="2.1" stroke-linecap="round"/><path d="M1 -27.6Q7 -30.6 11 -27T20 -25.6L16.4 -20.6L19.4 -15.6Q13 -13.6 9.6 -16.4T1 -16.6Z" fill="${GOLD}" ${EDGE}/>`,
  // Bayraklı okul
  ders: lit => `<path d="M0 -24V-33" stroke="${DARK}" stroke-width="1.3"/><path d="M0 -33L8.5 -30.4L0 -27.8Z" fill="${RED}"/><path d="M-15 0V-11H-8V-14.5L0 -24L8 -14.5V-11H15V0Z" fill="${CREAM}" ${EDGE}/><path d="M-9.4 -14L0 -25.2L9.4 -14" fill="none" stroke="${RED}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M-2.4 0V-6.4H2.4V0Z" fill="${DARK}" fill-opacity="0.75"/><path d="M-12.6 -8.4h3.2v4h-3.2ZM-7 -8.4h3.2v4h-3.2ZM3.8 -8.4h3.2v4h-3.2ZM9.4 -8.4h3.2v4h-3.2ZM-1.6 -14.6h3.2v3.6h-3.2Z" fill="${lit ? GOLD : '#7FA9B4'}"/>`,
  // Bitiş takı
  sinav: () => `<path d="M-13 0V-27M13 0V-27" stroke="${DARK}" stroke-opacity="0.45" stroke-width="4.4"/><path d="M-13 0V-27M13 0V-27" stroke="${CREAM}" stroke-width="2.8"/><path d="M-15 -29H15V-19.6H-15Z" fill="${CREAM}" ${EDGE}/><path d="${CHECKS}" fill="${DARK}"/><path d="M-13 -29V-34L-6.5 -31.8L-13 -29.8M13 -29V-34L19.5 -31.8L13 -29.8" fill="${GOLD}" stroke="${GOLD}" stroke-width="0.8" stroke-linejoin="round"/>`,
  konser: lit => `<path d="M-8 -17L-19 -42L-8 -45Z" fill="${GOLD}" fill-opacity="${lit ? 0.32 : 0.16}"/><path d="M8 -17L19 -42L8 -45Z" fill="${MINT}" fill-opacity="${lit ? 0.32 : 0.16}"/><path d="M-16 0V-3.6H16V0Z" fill="${DARK}"/><path d="M-14 -3.6V-15Q0 -26 14 -15V-3.6Z" fill="${CREAM}" ${EDGE}/><path d="M-10.6 -3.6V-13Q0 -20.6 10.6 -13V-3.6Z" fill="${lit ? '#5B2F2A' : '#4B6E70'}"/><circle cx="0" cy="-9.6" r="1.7" fill="${CREAM}"/><path d="M-2 -3.6V-7.2H2V-3.6Z" fill="${CREAM}"/>`,
  // İniş pisti, üstünde drone
  ucus: lit => `<ellipse cx="0" cy="-0.6" rx="12" ry="2.6" fill="${GOLD}"/><path d="M-3 -2.2V1M3 -2.2V1M-3 -0.6H3" stroke="${DARK}" stroke-width="1.1"/>${drone(0, -30, 1, lit)}`,
  mektup: () => `<path d="M0 0V-11" stroke="${DARK}" stroke-opacity="0.8" stroke-width="2.6"/><path d="M-9 -10.6V-17A5 5 0 0 1 -4 -22H5A5 5 0 0 1 10 -17V-10.6Z" fill="${RED}" ${EDGE}/><path d="M-9 -10.6V-17A5 5 0 0 1 1 -17V-10.6Z" fill="${CREAM}"/><path d="M7 -18V-27H11.4V-23.6H7" fill="${GOLD}"/>`,
  kapsul: () => `<path d="M-13 0V-17H13V0Z" fill="${CREAM}" ${EDGE}/><path d="M-13 -17L0 -6.6L13 -17" fill="none" stroke="${DARK}" stroke-opacity="0.45" stroke-width="1.2"/><circle cx="0" cy="-7" r="3.6" fill="${RED}"/>`,
  // Beklenen gün: balon
  gun: () => `<path d="M0 0Q-2.4 -7 0 -14" fill="none" stroke="${CREAM}" stroke-width="1.1"/><path d="M0 -13.4C-7 -17 -9.6 -21.6 -9.6 -26A9.6 9.8 0 0 1 9.6 -26C9.6 -21.6 7 -17 0 -13.4Z" fill="${RED}" ${EDGE}/><path d="M-5 -28.4Q-4 -32.4 -0.6 -33" fill="none" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1.6" stroke-linecap="round"/>`,
};
/** Çevresi koyu yazı: göğün ve bulutun önünde de okunur */
export const sign = (v: string, x: number, y: number, size: number, color: string, anchor: 'middle' | 'end') =>
  text(v, x, y, size, DARK, { anchor, bold: true }).replace('<text ', '<text stroke="#0A1C20" stroke-opacity="0.42" stroke-width="2.8" stroke-linejoin="round" fill-opacity="0.35" ') + text(v, x, y, size, color, { anchor, bold: true });

type Ridge = (x: number) => number;
/** Gece ışığı; çizimin başına bir kez konur */
export const LAMP = `<defs><radialGradient id="lamba" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${GOLD}" stop-opacity="0.5"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient></defs>`;
/** Bir tepenin üstündekiler. Yılın tabelası yazıdır, yerinde çizilir: ölçekli grubun içindeki yazıyı saklambaç ve sınamalar göremez */
export const standing = (p: Pad, spots: Spot[], hill: 0 | 1 | 2, ridge: Ridge, lit: boolean): void =>
  spots.filter(q => q.hill === hill).forEach(({ what, x, k, title }) => {
    const y = ridge(x) + 1.5;
    if (lit && what !== 'ucus') p.put(`<ellipse cx="${n(x)}" cy="${n(y - 12 * k)}" rx="${n((what === 'yil' ? 46 : 24) * k)}" ry="${n(24 * k)}" fill="url(#lamba)"/>`);
    p.put(what === 'yil' ? sign(title, x, y - k, 27 * k, lit ? '#FFE9B8' : CREAM, 'middle') : `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${THINGS[what](lit)}</g>`);
  });
/** Yakın iki tepedekiler dokununca açılır; bütün kartın dokunuşundan sonra eklenir ki üstte kalsın */
export const openings = (p: Pad, spots: Spot[], ridges: Ridge[]): void => spots.forEach(q => q.event && q.hill < 2 && p.tap(q.x - q.half - 5, ridges[q.hill](q.x) - 38 * q.k, 2 * q.half + 10, 42 * q.k, openEvent(q.event, `${q.title}, ${q.event.allDay ? '' : clockOf(q.at)}`)));

/** Güneşin batana kadar yürüyeceği yol, noktalarla. spot: güneşin çizimdeki yeri */
export function sunRoad(s: State, now: number, spot: (q: { alt: number; ha: number }) => [number, number]): string {
  const sun = sunTimes(now, s.place.lat, s.place.lon);
  if (!sun || now > sun.set) return '';
  let d = '';
  for (let at = Math.max(sun.rise, now + 34 * 60000); at < sun.set; at += 26 * 60000) d += `M${spot(sunSeen(at, s.place.lat, s.place.lon)).map(n).join(' ')}h0.01`;
  return d && path(d, '#FFFFFF', 2, 'stroke-opacity="0.55"');
}
/** Drone ve altındaki pist ışıkları (`airOf`) */
export function flying(p: Pad, air: Air | undefined, ridges: Ridge[], z: number, lit: boolean, hill: 0 | 1 | 2): void {
  if (air?.hill !== hill) return;
  const ridge = ridges[hill];
  if (air.lane) {
    const [a, b] = air.lane;
    const count = Math.max(2, Math.round((b - a) / (7 * z)));
    p.put(path(Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count).map(x => `M${n(x)} ${n(ridge(x) + 3.4)}h0.01`).join(''), GOLD, 2.6 * z, 'stroke-opacity="0.95"'));
  }
  if (air.x) p.put(drone(air.x, Math.max(9 * z, ridge(air.x) - air.up), air.k, lit));
}
