import type { Drawing } from './drawings';
import { CALENDAR, CLOCK, Pad, end, fit, flightVerdict, isLow, mid, moon, page } from './panels';
import { addDays } from './plan';
import { airOf, fallOf, outlook, rnd } from './scenes';
import { moonAngle, sunSeen, sunTimes } from './sky';
import { dayKey, fromKey, type State } from './store';
import { CLOUD, box, clockEm, mix, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { HOUR, clockOf, deg, hoursOf, isOld, longDate, nowOf, shortDate, shortDay, wordOf } from './weather';

/** Göğün çeşidi: hepsinin rengi ve çizimi başkadır */
type Kind = 'acik' | 'parcali' | 'kapali' | 'sis' | 'yagmur' | 'firtina' | 'kar';
const kindOf = (code: number): Kind => (fallOf(code) === 'Kar' ? 'kar' : code >= 95 ? 'firtina' : code >= 51 ? 'yagmur' : code > 3 ? 'sis' : code === 3 ? 'kapali' : code === 2 ? 'parcali' : 'acik');
/** Bir gün ve göğü. night: bugünün göğü şu ankidir, geceyse ay vardır. faint: kaba ya da eski tahmin. fly: gündüzünde uçuşa uygun en uzun aralık, saat; from: başladığı an; wind: o aralığın rüzgârı */
export type Sky = { key: string; code: number; kind: Kind; hi: number; night: boolean; faint: boolean; fly: number; from: number; wind: number };

/** Bugünden başlayarak günler; tahmini olmayan gün null. Göğü ve uçuşu, gün seçilince Bugün'ün tepesinde yazanla aynıdır (outlook) */
export function skiesOf(s: State, now: number, count: number): (Sky | null)[] {
  const { weather: w, place } = s;
  const hours = w ? hoursOf(w) : [];
  return Array.from({ length: count }, (_, i) => {
    const key = addDays(dayKey(now), i);
    const { at, day, code: shown, note } = outlook(s, key, now);
    if (!day) return null;
    const here = i ? undefined : nowOf(w, now);
    const code = here?.code ?? shown;
    const midnight = fromKey(key).getTime();
    const dusk = sunTimes(at, place.lat, place.lon)?.set ?? midnight + 24 * HOUR;
    let [fly, from, wind, run, start, sum] = [0, 0, 0, 0, 0, 0];
    // Yağışlı günde ve eski tahminle uçuşa uygun denmez
    if (!fallOf(day.code) && !isOld(w!, now))
      hours.forEach((h, j) => {
        const long = (Math.min(hours[j + 1]?.at ?? h.at + HOUR, dusk) - Math.max(h.at, now)) / HOUR;
        const v = h.day && h.at >= midnight && long > 0 ? flightVerdict(s, h) : null;
        if (!v || v.level) return void ([run, sum] = [0, 0]);
        if (!run) start = Math.max(h.at, now);
        [run, sum] = [run + long, sum + long * v.wind!];
        if (run > fly) [fly, from, wind] = [run, start, sum / run];
      });
    return { key, code, kind: kindOf(code), hi: day.hi, night: !!here && !here.day, faint: !!note, fly, from, wind };
  });
}
/** Drone için en iyi gün: uygun aralığı en uzun olan (altı saatten ötesi aynı sayılır), eşitlerde rüzgârı az olan. Üç saatten kısası yetmez, o zaman boş */
export const bestOf = (list: (Sky | null)[]): string => list.flatMap(x => (x && x.fly >= 3 ? x : [])).sort((a, b) => Math.min(6, b.fly) - Math.min(6, a.fly) || a.wind - b.wind)[0]?.key ?? '';

/** Öğleden sonranın gerçek rengi (airOf) bu renge bu kadar çekilir: gökler yan yana dururken birbirinden ayrılsın */
const TINT: Record<Kind, [color: string, share: number]> = { acik: ['#1E86CC', 0.42], parcali: ['#2F86BC', 0.3], kapali: ['#64798A', 0.35], sis: ['#93A3A3', 0.5], yagmur: ['#28485A', 0.5], firtina: ['#1C3036', 0.7], kar: ['#C4D3D8', 0.45] };
const CODE: Record<Kind, number> = { acik: 0, parcali: 2, kapali: 3, sis: 45, yagmur: 61, firtina: 95, kar: 73 };
/** Göğün üstü ve altı. Bugünün göğü şu ankidir, geceyse gece; ötekiler öğleden sonra birdeki hâliyle durur */
function toneOf({ place: { lat, lon } }: State, sky: Sky, now: number): [string, string] {
  // Gece mavisi yanındaki gündüzlerin arasında kapkara durmasın
  if (sky.night) return airOf(sunSeen(now, lat, lon).alt, CODE[sky.kind]).map(c => mix(c, '#24506A', 0.34)) as [string, string];
  const [a, b] = airOf(sunSeen(fromKey(dayKey(now)).getTime() + 13 * HOUR, lat, lon).alt, CODE[sky.kind]);
  const [to, k] = TINT[sky.kind];
  return [mix(a, to, k), mix(b, to, k * 0.8)];
}
const GOLD = '#FFD58A';
const air = (id: string, [a, b]: [string, string]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const cloud = (x: number, y: number, k: number, alpha: number, color = '#FFFFFF') => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(k)})" d="${CLOUD}" fill="${color}" fill-opacity="${alpha}"/>`;
/** Tek yolda bütün damlalar. side: yalnız iki kenarda bu kadar yerde, ortadaki yazıya değmez */
const rain = (x: number, y: number, w: number, h: number, many: number, long: number, seed: number, alpha: number, side = w) =>
  path(Array.from({ length: many }, (_, i) => `M${n(x + (side < w && i % 2 ? w - side : 0) + (0.08 + rnd(i, seed) * 0.92) * side)} ${n(y + rnd(i, seed + 3) * (h - long))}l${n(-long * 0.3)} ${n(long * (0.75 + 0.5 * rnd(i, seed + 5)))}`).join(''), '#E4F0F4', 1.15, `stroke-opacity="${alpha}"`);
/** Tek yolda bütün taneler: boyu sıfıra yakın çizgi, yuvarlak ucuyla nokta olur */
const flakes = (x: number, y: number, w: number, h: number, many: number, seed: number, alpha: number, size = 2.3) => path(Array.from({ length: many }, (_, i) => `M${n(x + rnd(i, seed) * w)} ${n(y + rnd(i, seed + 2) * h)}h0.01`).join(''), '#FFFFFF', size, `stroke-opacity="${alpha}"`);
const stars = (x: number, y: number, w: number, h: number, many: number) => flakes(x, y, w, h, many, 4, 0.55, 1.3);
const BOLT = 'M5 0L-6 15L1 15L-4 29L10 10L3 10Z';

/** Bugün'ün şeridi: her günün camının ardında o günün göğü. Yazı önde kalsın diye koyudur; güneş köşede, taneler yanlarda durur. Bütün şerit tek resimdir */
export function skyStrip(s: State, now: number, list: (Sky | null)[], w: number, gap: number, h: number): string {
  const [W, step] = [list.length * (w + gap) - gap, w + gap];
  const dark = (c: string, kind: Kind) => mix(c, '#0B2226', kind === 'kar' || kind === 'sis' ? 0.42 : 0.26);
  // Hiçbir şey iki kartın arasındaki boşluktan öteye taşmaz: yanındaki gün soluksa altından görünür
  const art = ({ kind, night }: Sky, seed: number): string => {
    if (night && (kind === 'acik' || kind === 'parcali')) return stars(4, 6, w - 8, h - 16, 9) + moon(w - 13, h - 15, 6, moonAngle(now)) + (kind === 'parcali' ? cloud(-9, h - 21, 1.3, 0.2) : '');
    if (kind === 'acik' || kind === 'parcali') return box(0, 0, w, h, 0, 'url(#gunes)') + `<circle cx="${w - 5}" cy="5" r="12.5" fill="${GOLD}"/>` + (kind === 'parcali' ? cloud(-9, h - 22, 1.35, 0.34) + cloud(w - 25, h - 19, 1.25, 0.28) : '');
    if (kind === 'kapali') return cloud(-8, h - 24, 1.4, 0.24) + cloud(w - 27, h - 23, 1.45, 0.3);
    if (kind === 'sis') return [[-3, 6, 29], [26, 28, w - 23], [-3, h - 17, 19], [23, h - 8, w - 20]].map(([x, y, long]) => box(x, y, long, 3.4, 1.7, '#FFFFFF', 'fill-opacity="0.3"')).join('');
    if (kind === 'kar') return [2, w - 14].map((x, i) => flakes(x, 8, 12, h - 24, 7, seed + i, 0.75)).join('') + `<path d="M0 ${n(h)}V${n(h - 6)}Q${n(w * 0.4)} ${n(h - 11)} ${w} ${n(h - 4)}V${n(h)}Z" fill="#EEF4F5" fill-opacity="0.85"/>`;
    return rain(0, 2, w, h - 4, kind === 'firtina' ? 18 : 13, 11, seed, 0.5, 15) + (kind === 'firtina' ? `<path transform="translate(${w - 10} 4) scale(0.5)" d="${BOLT}" fill="${GOLD}"/>` : '');
  };
  // Aynı gök bir kez yazılır; yağmur ve kar yan yana iki günde aynı görünmesin diye ikişerdir
  const seen = new Map<string, string>();
  const idOf = (x: Sky, i: number) => {
    const id = `${x.night ? 'gece' : x.kind}${i % 2}`;
    if (!seen.has(id)) seen.set(id, air(`gok_${id}`, toneOf(s, x, now).map(c => dark(c, x.kind)) as [string, string]) + `<g id="${id}">${box(0, 0, w, h, 0, `url(#gok_${id})`)}${art(x, 3 + (i % 2) * 20)}</g>`);
    return id;
  };
  const uses = (faint: boolean) => list.map((x, i) => (x?.faint === faint ? `<use xlink:href="#${idOf(x, i)}" transform="translate(${i * step} 0)"/>` : '')).join('');
  // Soluk günler tek katmanda solar: her birine ayrı katman, çizimin süresini ikiye katlıyordu
  const [skies, soft] = [uses(false), uses(true)];
  const cards = list.map((x, i) => (x ? box(i * step, 0, w, h, 22, '#FFFFFF') : '')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}"><defs><radialGradient id="gunes" gradientUnits="userSpaceOnUse" cx="${w - 5}" cy="5" r="${n(w * 0.8)}"><stop offset="0" stop-color="#FFE3A6" stop-opacity="0.62"/><stop offset="1" stop-color="#FFE3A6" stop-opacity="0"/></radialGradient>${[...seen.values()].join('')}<clipPath id="gunler">${cards}</clipPath></defs><g clip-path="url(#gunler)">${skies}${soft && `<g opacity="0.5">${soft}</g>`}</g></svg>`;
}

/** Uçuş düğmelerindeki gibi, dört pervaneli */
const drone = (cx: number, cy: number, z: number, color: string) => {
  const q = z * 0.33;
  const arms = [[-q, -q], [q, -q], [-q, q], [q, q]];
  const ring = (a: number, b: number, r: number) => `M${n(cx + a - r)} ${n(cy + b)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
  return path(arms.map(([a, b]) => `M${n(cx)} ${n(cy)}L${n(cx + a)} ${n(cy + b)}`).join('') + arms.map(([a, b]) => ring(a, b, z * 0.19)).join(''), color, z * 0.09) + box(cx - z * 0.14, cy - z * 0.14, z * 0.28, z * 0.28, z * 0.08, color);
};

/** Saat ve hava'nın “Yedi gök” görünümü: her gün aynı tepelerin üstünde kendi göğüyle bir pencere. Güneş ve bulut gün ne kadar sıcaksa o kadar yüksektedir */
export function sevenSkies(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const [wide, low, tall, tiny] = [W >= 250, isLow(W, H), H >= 280, W < 250 && H < 130];
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 100 : tiny ? 120 : 150, 1);
  const { t } = p;
  const M = 10;
  const hour = nowOf(s.weather, now);
  p.tap(0, 0, p.w, p.h, page('panom://hava', 'Hava durumunu aç'));

  // Saat solda; tarih ve şu anki derece genişte sağda, darda altında. Basık yerde pencereler saatin yanındadır
  const size = low ? 40 : tall ? (wide ? 64 : Math.min(54, (p.w - 2 * M - 8) / clockEm())) : 46;
  const base = low ? p.h / 2 + 4 : M + size * 0.86;
  const right = wide && !low;
  const clock = { x: Math.round((M + 4) * p.k), y: Math.round((base - size * 0.93) * p.k), w: Math.round((size * clockEm() + 6) * p.k), h: Math.round(size * 1.15 * p.k), size: Math.round(size * p.k), color: t.ink };
  if (preview) p.put(text(clockOf(now), M + 4, base, size, t.ink, { bold: true }));
  const temp = hour ? deg(hour.temp) : '';
  const under = right || tiny ? base : base + (tall ? 26 : 21);
  if (right) {
    const date = longDate(now);
    p.put(text(date, p.w - M - 4, base, fit(date, p.w - 2 * M - 30 - size * clockEm(), tall ? 15 : 13.5, 10), t.soft, end), text(temp || 'Hava geliyor…', p.w - M - 4, base - (tall ? 24 : 19), temp ? (tall ? 38 : 25) : 13.5, temp ? t.ink : t.soft, { ...end, bold: !!temp }));
  } else if (!tiny) p.put(text(temp || low ? shortDate(now) : 'Hava geliyor…', M + 5, under, tall ? 15 : 13.5, t.soft), low ? '' : text(temp, p.w - M - 4, under, tall ? 17 : 15, t.ink, { ...end, bold: true }));
  p.tap(0, 0, M + size * clockEm() + 14, base + 5, CLOCK);
  if (!tiny) p.tap(right ? p.w * 0.55 : 0, under - 15, right ? p.w * 0.45 : low ? 118 : 96, 21, CALENDAR);

  // Pencereler. Bugününki geniştir: adı kenarlara değmez. Dar ve uzunda bugün tek başına üstte, ötekiler altında ikişer ikişer
  const area = low ? { x: M + size * clockEm() + 18, y: M + 8 } : { x: M, y: under + (tiny ? 14 : 19) };
  const [aw, ah] = [p.w - M - area.x, p.h - M - area.y];
  const [gap, more, tower] = [5, wide ? 1.36 : 1.2, tall && !wide];
  const count = tower ? 7 : Math.max(3, Math.min(7, Math.floor((aw + gap) / (wide ? 41 : 40) - (more - 1))));
  const rows = tower ? [[0], [1, 2], [3, 4], [5, 6]] : [Array.from({ length: count }, (_, i) => i)];
  const h = (ah - (rows.length - 1) * gap) / rows.length;
  const spots = rows.flatMap((row, j) => {
    const [first, all] = [tower ? 1 : more, tower ? row.length : row.length - 1 + more];
    const cw = (aw - (row.length - 1) * gap) / all;
    return row.map((_, i) => ({ x: area.x + (i ? cw * first + gap + (i - 1) * (cw + gap) : 0), y: area.y + j * (h + gap), w: i ? cw : cw * first }));
  });
  // Drone haftanın en iyi günündedir, dar yerde o gün görünmüyorsa hiç konmaz: Bugün'ün şeridiyle aynı günü söyler
  const week = skiesOf(s, now, 7);
  const [list, best] = [week.slice(0, count), bestOf(week)];
  const his = list.flatMap(x => x?.hi ?? []);
  const [cold, warm] = [Math.min(...his), Math.max(...his)];
  const big = tall && wide;
  const r = Math.min(15, spots[count - 1].w * 0.38);
  /** Pencerenin tepesinden yazıların üstüne kadar gök; kulede ad ile derece aynı satırdadır */
  const sky = h - (big ? 62 : tiny || tower ? 28 : 41);
  const dayAt = (i: number) => fromKey(addDays(dayKey(now), i)).getTime() + 12 * HOUR;
  const nameAt = (i: number) => (i ? shortDay(dayAt(i)) : 'Bugün');
  // Bütün dereceler aynı boydadır, en uzunu penceresine sığar. Derece işareti rakamdan dardır
  const warmth = Math.max(11, Math.min(big ? 23 : tower ? 16 : 18.5, ...list.map((x, i) => (spots[i].w - (tower ? 18 + widthOf(nameAt(i), 11.8) : 5)) / (widthOf(deg(x?.hi).replace('°', ''), 1, true) + 0.42))));
  /** Tepeler bütün pencerelerin ardında birdir */
  const hill = (y0: number, up: number, high: number, seed: number) => `M${n(area.x)} ${n(y0 + h)}V${n(y0 + sky - up)}${Array.from({ length: Math.ceil(aw / 9) + 1 }, (_, i) => `L${n(area.x + i * 9)} ${n(y0 + sky - up - high * (Math.sin(i * 0.42 + seed) + 0.5 * Math.sin(i * 0.93 + seed * 2)))}`).join('')}V${n(y0 + h)}Z`;
  const land = (a: string, b: string) => [a, b].map((color, i) => `<path d="${rows.map((_, j) => hill(area.y + j * (h + gap), i ? -5 : 5, i ? (big ? 6 : 3.6) : big ? 8 : 5, (i ? 0.4 : 2.1) + j * 1.7)).join('')}" fill="${color}"/>`).join('');
  let [defs, skies, front] = ['', '', ''];
  list.forEach((x, i) => {
    const { x: x0, y: y0, w } = spots[i];
    const [cx, near, foot] = [x0 + w / 2, y0 + sky, y0 + h - (tiny ? 8 : 9)];
    const snow = x?.kind === 'kar';
    const ink = !x ? t.soft : snow ? '#17323A' : '#FFFFFF';
    const name = nameAt(i);
    front += box(x0 + 0.5, y0 + 0.5, w - 1, h - 1, r - 0.5, x ? 'none' : 'url(#pane)', i ? 'stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="1"' : `stroke="${t.accent}" stroke-width="1.8"`);
    front += tower
      ? text(name, x0 + 8, foot, i ? 11.8 : 13, ink, { bold: !i }) + text(deg(x?.hi), x0 + w - 6, foot + 1, warmth, ink, { ...end, bold: true })
      : text(deg(x?.hi), cx + 1.5, tiny ? foot : foot - (big ? 18 : 15.6), warmth, ink, { ...mid, bold: true }) + (tiny ? '' : text(name, cx, foot, fit(name, w - (i ? 5 : 14), big ? 15 : 12.6, 10), ink, { ...mid, bold: !i }));
    if (x?.key === best) front += `<circle cx="${n(cx)}" cy="${n(y0)}" r="10.5" fill="${t.accent}" stroke="${t.ground[1]}" stroke-width="1.6"/>` + drone(cx, y0, 15, t.onAccent);
    p.tap(x0 - gap / 2, y0, w + gap, h, page(i && x ? `panom://hava?gun=${x.key}` : 'panom://hava', `${i ? longDate(dayAt(i)) : 'Bugün'}${x ? `, ${wordOf(x.code)}, ${deg(x.hi)}${x.key === best ? ', uçuş için en iyi gün' : ''}` : ''}`));
    if (!x) return;
    const q = Math.min(w, 46, sky * 1.15);
    const high = y0 + (tiny ? 3 : 9) + q * 0.3 + (x.key === best ? 5 : 0);
    // En soğuk günde bile bulutun altında yağışına yer kalır
    const deep = near - q * (fallOf(x.code) ? 0.68 : 0.36);
    const cy = high + (1 - (warm > cold ? (x.hi - cold) / (warm - cold) : 0.5)) * Math.max(0, deep - high);
    let art = '';
    if (x.night && x.kind !== 'sis') art += stars(x0 + 3, y0 + 6, w - 6, sky - 14, 12);
    if (x.kind === 'acik' || x.kind === 'parcali') {
      const [sx, sy] = x.kind === 'parcali' ? [cx + q * 0.12, cy - q * 0.06] : [cx, cy];
      art += x.night ? moon(sx, sy, q * 0.24, moonAngle(now)) : `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(q * 0.4)}" fill="#FFE3A6" fill-opacity="0.24"/><circle cx="${n(sx)}" cy="${n(sy)}" r="${n(q * 0.24)}" fill="${GOLD}"/>`;
    }
    if (x.kind === 'parcali') art += cloud(cx - q * 0.46, cy - q * 0.14, (q * 0.68) / 24, 0.95);
    if (x.kind === 'sis') art += [0, 1, 2, 3].map(j => box(x0 + (j % 2 ? w * 0.26 : -4), cy - q * 0.22 + j * 8, w * 0.8, 3.4, 1.7, '#FFFFFF', 'fill-opacity="0.55"')).join('');
    const room = w * (near - cy);
    if (snow) art += flakes(x0 + 2, cy + q * 0.2, w - 4, near - cy - q * 0.1, Math.round(room / 130) + 3, i + 2, 0.92);
    else if (x.kind === 'yagmur' || x.kind === 'firtina') art += rain(x0, cy + q * 0.16, w, near - cy + 2, Math.round(room / (x.kind === 'firtina' ? 110 : 150)) + 3, 9, i + 2, 0.6);
    if (x.kind === 'firtina') art += `<path transform="translate(${n(cx - 1)} ${n(cy + q * 0.12)}) scale(${n(Math.min(q / 50, (near - cy - q * 0.08) / 30))})" d="${BOLT}" fill="${GOLD}"/>`;
    if (!['acik', 'parcali', 'sis'].includes(x.kind)) art += cloud(cx - q * 0.44, cy - q * 0.44, (q * 0.88) / 24, 0.94, x.kind === 'kapali' ? '#FFFFFF' : x.kind === 'firtina' ? '#9FB0B8' : snow ? '#EDF3F5' : '#CFDBDF');
    defs += air(`gok${i}`, toneOf(s, x, now));
    skies += box(x0, y0, w, h, 0, `url(#gok${i})`, x.faint ? 'fill-opacity="0.75"' : '') + art;
  });
  const clip = (id: string, some: (x: Sky | null) => boolean) => `<clipPath id="${id}">${spots.map(({ x, y, w }, i) => (some(list[i]) ? box(x, y, w, h, r, '#FFFFFF') : '')).join('')}</clipPath>`;
  const white = list.some(x => x?.kind === 'kar');
  if (his.length) p.put(`<defs>${defs}${clip('gunler', x => !!x)}${white ? clip('karli', x => x?.kind === 'kar') : ''}</defs><g clip-path="url(#gunler)">${skies}${land(mix('#3F8F75', t.ground[0], 0.42), mix('#1A4A3F', t.ground[2], 0.35))}</g>`, white ? `<g clip-path="url(#karli)">${land('#C3D3D9', '#EEF4F5')}</g>` : '');
  p.put(front);
  return { ...p.done(), clock };
}
