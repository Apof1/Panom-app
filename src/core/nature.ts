import { BEAT } from './character';
import { skyColors } from './drawings';
import { BIRDS, birdsOf, flock, type Area, type Twig } from './kuslar';
import { Pad, end, fit, isLow, isWide, mid, moon, page, settings, span, type Panel } from './panels';
import { fallOf, ground, openWeather, rnd, scenery } from './scenes';
import { moonAngle, moonName, sunSeen, sunTimes, toFullMoon } from './sky';
import { dayKey, type State } from './store';
import { box, cut, fill, mix, n, path, polar, text, widthOf } from './svg';
import { themeOf } from './themes';
import { FROM, HOUR, MONTHS, clockOf, eighth, nowOf, type Hour } from './weather';

const DAY = 24 * HOUR;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** a'da 0, b'de 1 */
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const LIGHT = { ink: '#FFFFFF', soft: '#E6EEF5', opacity: 0 };

// ---- Rüzgâr
/** m/s */
export const windWord = (v: number) => (v < 1 ? 'Sakin' : v < 3.4 ? 'Hafif esiyor' : v < 5.5 ? 'Tatlı esiyor' : v < 8 ? 'Orta esiyor' : v < 10.8 ? 'Sert esiyor' : v < 17.2 ? 'Kuvvetli esiyor' : 'Fırtına');

/** look 0: yön ve hız, 1: yalnız akış */
export const wind: Panel = (s, W, H, now, _live, preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, isLow(W, H) ? 110 : wide ? 120 : 172, 1.8);
  const { t } = p;
  const h = nowOf(s.weather, now);
  p.tap(0, 0, p.w, p.h, openWeather);
  if (!h || h.wind == null) {
    p.put(text('Hava geliyor…', p.w / 2, p.h / 2 + 5, 14, t.soft, mid));
    return p.done();
  }
  const from = eighth(h.dir ?? 0);
  const calm = h.wind < 1;
  const speed = String(Math.round(h.wind));
  // Tek sırada akış solda bütün yüksekliği alır, hızı yanında büyür
  const beside = look === 1 && isLow(W, H);
  const r = beside ? p.h / 2 - 10 : look ? Math.min(p.w - 20, p.h - 42) / 2 : wide ? p.h / 2 - 14 : Math.min(p.w / 2 - 18, (p.h - 74) / 2);
  const [cx, cy] = beside ? [(p.w - 24 - widthOf(`${speed} m/s`, 36, true)) / 2, p.h / 2] : look ? [p.w / 2, (p.h - 26) / 2] : wide ? [p.w - r - 18, p.h / 2] : [p.w / 2, 12 + r + Math.max(0, (p.h - 74 - 2 * r) / 2)];
  // Çizgiler rüzgârın gittiği yöne uzanır; ana ekranda kareleri akar
  const turn = from * 45 + 90;
  const lines = [-0.68, -0.36, 0, 0.36, 0.68].map(o => {
    const half = Math.sqrt(1 - o * o) * r * 0.94;
    return { d: `M${n(-half)} ${n(o * r)}C${n(-half / 3)} ${n(o * r - r * 0.12)} ${n(half / 3)} ${n(o * r + r * 0.12)} ${n(half)} ${n(o * r)}`, half };
  });
  const live = s.motion && !preview && !calm;
  /** Çizgi boyunca giden parlak parça; at: 0-1 yolun neresinde */
  const streak = ({ d, half }: (typeof lines)[number], at: number) => path(d, t.ink, 2.4, `stroke-opacity="${n(0.85 * Math.min(1, at * 5, (1 - at) * 5))}" stroke-dasharray="${n(half * 0.6)} ${n(half * 4)}" stroke-dashoffset="${n(half * (0.6 - at * 2.6))}"`);
  p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#FFFFFF" fill-opacity="0.07"/>`, `<g transform="translate(${n(cx)} ${n(cy)}) rotate(${turn})">`);
  lines.forEach((l, i) => {
    p.put(path(l.d, t.ink, 1.4, `stroke-opacity="${calm ? 0.3 : 0.16}"`));
    if (!live && !calm) p.put(streak(l, 0.3 + rnd(i, 31) * 0.4));
  });
  p.put('</g>');
  if (live) {
    // Hızlı esince çizgiler sık değil, uzun atlar
    const count = h.wind < 6 ? 8 : 5;
    p.native('FLIP', cx - r, cy - r, 2 * r, 2 * r, {
      every: BEAT,
      side: 240,
      frames: Array.from({ length: count }, (_, k) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(-r)} ${n(-r)} ${n(2 * r)} ${n(2 * r)}"><g transform="rotate(${turn})">${lines.map((l, i) => streak(l, (k / count + rnd(i, 31)) % 1)).join('')}</g></svg>` })),
    });
  }
  const gust = h.gust != null && h.gust > h.wind + 2 ? `${FROM[from]}, hamle ${Math.round(h.gust)}` : '';
  const words = calm ? 'Yaprak oynamıyor' : gust && widthOf(gust, 12.5) <= (wide ? cx - r - 34 : p.w - 28) ? gust : FROM[from];
  if (look) {
    p.put(beside ? text(`${speed} m/s`, cx + r + 24, cy + 13, 36, t.ink, { bold: true }) : text(`${speed} m/s`, cx, p.h - 13, 15, t.ink, { ...mid, bold: true }));
  } else {
    // Kuzey işareti: çizgilerin yönü ona göre okunur
    p.put(text('K', cx, cy - r + 13, p.read(11), t.sun, { ...mid, bold: true }));
    if (wide) {
      const w = cx - r - 34;
      const y = p.h / 2;
      p.put(text(windWord(h.wind), 18, y - 30, fit(windWord(h.wind), w, 15.5, 11), t.ink, { bold: true }), text(speed, 17, y + 15, 42, t.ink, { bold: true }), text('m/s', 22 + widthOf(speed, 42, true), y + 15, 14, t.soft), text(cut(words, w, fit(words, w, 13, 10)), 18, y + 40, fit(words, w, 13, 10), t.soft));
    } else {
      p.put(text(speed, 16, p.h - 32, 28, t.ink, { bold: true }), text('m/s', 20 + widthOf(speed, 28, true), p.h - 32, 12.5, t.soft), text(cut(words, p.w - 28, 12.5), 17, p.h - 14, 12.5, t.soft));
    }
  }
  return p.done();
};

// ---- Mevsim ağacı
const SEASONS: [number, number, string, string][] = [
  [2, 21, 'İlkbahar', 'İlkbahara'],
  [5, 21, 'Yaz', 'Yaza'],
  [8, 23, 'Sonbahar', 'Sonbahara'],
  [11, 21, 'Kış', 'Kışa'],
];
/** Kuzey yarımkürede mevsim ve sıradakine kalan gün. Günler yaklaşıktır. */
export function seasonOf(now: number): { name: string; next: string; left: number } {
  const d = new Date(now);
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const all = [-1, 0, 1].flatMap(k => SEASONS.map(([m, day, name, to]) => ({ at: Date.UTC(d.getFullYear() + k, m, day), name, to })));
  const i = all.findIndex(x => x.at > today);
  return { name: all[i - 1].name, next: all[i].to, left: Math.round((all[i].at - today) / DAY) };
}

/** Yılın gününe göre: yaprak doluluğu, sararma, çiçek, yere düşen */
export function leavesOf(now: number) {
  const d = new Date(now);
  const day = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / DAY;
  return { full: Math.min(ramp(day, 85, 135), 1 - ramp(day, 285, 345)), gold: ramp(day, 250, 300), bloom: ramp(day, 74, 95) * (1 - ramp(day, 112, 130)), fallen: day > 200 ? ramp(day, 280, 330) : 1 - ramp(day, 5, 45) };
}

const SUMMER = ['#4F9A63', '#3E8556', '#72B87D'];
const AUTUMN = ['#E3A73E', '#DB7A33', '#BE4F33'];
const BLOOM = ['#F6C9D6', '#FFE6EC', '#EFA9BF'];

/** Yılbaşı ışıkları 20 Aralık'tan 6 Ocak'a yanar. Yeni yıla kalan gün, geçtiyse 0; başka zaman null */
export const partyDays = (now: number): number | null => {
  const [m, d] = [new Date(now).getMonth(), new Date(now).getDate()];
  return m === 11 && d >= 20 ? 32 - d : m === 0 && d <= 6 ? 0 : null;
};
const BULBS = ['#FFD58A', '#FF8B74', '#7FE0D0', '#FFF3CF'];
/** look 0: gökyüzü, 1: tema zemini, 2: manzara, 3: kuşlar */
export const tree: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const view = look === 2;
  const plain = look === 1 || look === BIRDS;
  const p = new Pad(plain ? themeOf(s.theme) : { ...themeOf(s.theme), ...LIGHT }, W, H, wide ? 260 : 150, isLow(W, H) ? 112 : wide ? 130 : 164, 1.7);
  const { t } = p;
  const { place } = s;
  const hour = nowOf(s.weather, now);
  const snow = fallOf(hour?.code ?? 0) === 'Kar';
  const { full, gold, bloom, fallen } = leavesOf(now);
  if (!look) p.put(ground(p, skyColors(hour, now, place.lat, place.lon)));
  const floor = p.h - (wide ? (view ? 24 : 34) : 50);
  // Genişte yazı soldaki alçak yamaçta, ağaç sağdaki düzlükte
  p.put(view ? scenery(t, p.w, p.h, 24 / p.k, s, now, { near: floor, far: floor - (wide ? 22 : 16), ...(wide ? { side: p.w * 0.46, crest: p.h - 62 } : {}) }) : `<defs><clipPath id="card">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath></defs>`, '<g clip-path="url(#card)">');
  const x0 = wide ? p.w * 0.7 : p.w / 2;
  const land = snow ? '#DCE8EC' : mix(mix('#2F7D66', t.ground[1], 0.45), '#8A6A3A', gold * full * 0.35);
  if (!view) p.put(`<path d="M0 ${n(floor + 8)}Q${n(x0 * 0.6)} ${n(floor - 4)} ${n(x0)} ${n(floor)}T${n(p.w)} ${n(floor + 7)}L${n(p.w)} ${n(p.h)}L0 ${n(p.h)}Z" fill="${land}"/>`);

  const high = Math.min(floor - 12, wide ? p.w * 0.5 : p.w * 0.88);
  const branches: string[] = Array(8).fill('');
  const tips: [number, number][] = [];
  const twigs: Twig[] = [];
  const thick = (k: number) => (0.8 + k * k * 0.14 + k * 0.25) * (high / 130);
  let i = 0;
  const grow = (x: number, y: number, a: number, len: number, left: number) => {
    const [x2, y2] = [x + Math.sin(a) * len, y - Math.cos(a) * len];
    branches[left] += `M${n(x)} ${n(y)}L${n(x2)} ${n(y2)}`;
    if (left < 3) tips.push([x2, y2]);
    if (left < 5) twigs.push({ x, y, x2, y2, wide: thick(left) });
    if (!left) return;
    for (const side of [-1, 1]) grow(x2, y2, a * 0.92 + side * (0.24 + rnd(i++, 41) * 0.32), len * (0.7 + rnd(i++, 42) * 0.16), left - 1);
  };
  grow(x0, floor + 3, 0.03, high * 0.25, 7);
  const bark = mix(plain ? '#A08468' : '#5B4636', t.ground[2], 0.25);
  branches.forEach((d, k) => p.put(path(d, bark, thick(k))));
  if (snow) p.put(path(branches[3] + branches[4] + branches[5], '#FFFFFF', 1.1 * (high / 130), 'stroke-opacity="0.75" transform="translate(0 -1.2)"'));

  // Aynı renkteki yapraklar tek parça çizilir
  const spots = (color: string, list: [number, number, number][], o = 0.92) => {
    if (list.length) p.put(`<path d="${list.map(([x, y, r]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`).join('')}" fill="${color}" fill-opacity="${o}"/>`);
  };
  const q = high / 130;
  for (let c = 0; c < 3; c++) {
    const own = tips.filter((_, k) => k % 3 === c);
    spots(mix(SUMMER[c], AUTUMN[c], gold), own.flatMap(([x, y], k): [number, number, number][] => (rnd(k * 3 + c, 43) < full ? [[x + (rnd(k, 44 + c) - 0.5) * 7 * q, y + (rnd(k, 47 + c) - 0.5) * 7 * q, (2.3 + rnd(k, 50 + c) * 2.4) * q]] : [])));
    spots(BLOOM[c], own.flatMap(([x, y], k): [number, number, number][] => (rnd(k * 3 + c, 53) < bloom * 0.85 ? [[x, y, (1.6 + rnd(k, 54) * 1.5) * q]] : [])));
    if (!snow) spots(AUTUMN[c], Array.from({ length: Math.round(fallen * 12) }, (_, k) => [x0 + (rnd(k, 56 + c) - 0.5) * high * 1.05, floor + 3 + rnd(k, 59 + c) * 8, 1.5 * q]), 0.8);
  }
  if (gold > 0.6 && full > 0.05) spots(AUTUMN[1], [0, 1, 2, 3].map(k => [x0 + (rnd(k, 61) - 0.5) * high, floor - rnd(k, 62) * high * 0.45, 1.8 * q]));
  // Kuşlar da kar taneleri de sözün üstüne gelmez
  const words: Area = [0, wide ? floor - 48 : p.h, wide ? 152 : 0, p.h];
  const flakes = Array.from({ length: 34 }, (_, k): [number, number, number] => [rnd(k, 63) * p.w, rnd(k, 64) * floor, 0.8 + rnd(k, 65) * 0.9]);
  if (snow && !view) spots('#FFFFFF', look === BIRDS ? flakes.filter(([x, y]) => x > words[2] || y < words[1]) : flakes, 0.85);
  const party = partyDays(now);
  if (party != null) {
    const night = sunSeen(now, place.lat, place.lon).alt < 1;
    const [tx, ty] = tips.reduce((a, b) => (b[1] < a[1] ? b : a));
    const top = Math.max(8 * q, ty - 3 * q);
    // Dalların ucunda, birbirinden, yıldızdan ve yazıdan uzakta. Durur: her kare bütün ana ekranı çizdirirdi
    const lamps = twigs
      .filter((b, k) => k % 2 === 0 && rnd(k >> 1, 72) < 0.62 && b.y2 > 6 && Math.hypot(b.x2 - tx, b.y2 - top) > 11 * q && (b.x2 > words[2] || b.y2 < words[1]))
      .reduce<[number, number][]>((all, { x2, y2 }) => (all.every(([x, y]) => Math.hypot(x - x2, y - y2) > 8.4 * q) ? [...all, [x2, y2]] : all), []);
    BULBS.forEach((color, c) => {
      const own = lamps.filter((_, k) => Math.floor(rnd(k, 71) * 4) === c);
      for (const [r, o] of night ? [[6.2, 0.17], [3.6, 0.3], [1.75, 1]] : [[1.9, 1]]) spots(color, own.map(([x, y]) => [x, y, r * q]), o);
    });
    if (night) spots('#FFD58A', [[tx, top, 13 * q]], 0.2);
    p.put(`<path d="${Array.from({ length: 10 }, (_, k) => polar(tx, top, (k % 2 ? 2.9 : 6.8) * q, k * 36).map(n).join(' ')).map((v, k) => `${k ? 'L' : 'M'}${v}`).join('')}Z" fill="#FFD58A"/>`);
  }
  const count = look === BIRDS ? birdsOf(s, now) : 0;
  // Turuncu göğüslüler sararmış yaprakta kaybolur
  if (count) flock(p, twigs, Math.max(0.74 * q, 0.46 / p.k), words, count, now, s.motion && !!live.lands, gold * full > 0.2 ? 3 : undefined);
  p.put('</g>');

  const { name: season, next, left } = seasonOf(now);
  // Boş dalların sözü en uzunudur: arkasında saklanan pete yer varsa kuşlar gelince de vardır
  const name = look !== BIRDS ? season : count ? `${count} iş bitti` : 'İlk iş, ilk kuş';
  const size = look === BIRDS ? fit(name, 132, 26) : 26;
  const wait = party ? (party > 1 ? `Yeni yıla ${party} gün` : 'Yarın yeni yıl') : `${next} ${left} gün`;
  const [ink, soft] = snow && !view ? ['#16343A', '#2E5058'] : ['#FFFFFF', '#E3EEE9'];
  if (wide && view) p.put(text(name, 17, p.h - 29, 24, ink, { bold: true }), text(wait, 18, p.h - 11, 13, soft));
  else if (wide && !snow) p.put(text(name, 18, floor - 26, size, t.ink, { bold: true }), text(wait, 18, floor - 7, 13.5, t.soft));
  else if (wide) p.put(text(name, 18, floor - 14, size, t.ink, { bold: true }), text(wait, 18, p.h - 11, 13.5, soft));
  else p.put(text(name, 16, p.h - 25, 16, ink, { bold: true }), text(wait, 16, p.h - 9, 12.5, soft));
  // Dokunma alanlarının sayısı değişince ana ekran oynatıcıyı baştan kurar: art arda gelen ikinci kuş da baştan uçar
  const tap = look === BIRDS ? page('panom://', `${name}. ${wait}. İşlerini aç`) : { ...settings('AgacWidget'), label: `${name}. ${wait}` };
  if (live.lands && count % 2) p.tap(0, 0, 21 / p.k, 21 / p.k, tap);
  p.tap(0, 0, p.w, p.h, tap);
  return p.done();
};

// ---- Gün batımı notu
/** 0-100: orta ve yüksek bulut boyanır, alçak bulut ve yağış kapatır. Kaba bir tahmindir. */
export function duskScore(h: Hour | undefined): number | null {
  if (!h || h.low == null || h.mid == null || h.high == null) return null;
  if (h.code >= 45) return 5;
  const canvas = Math.max(h.high, h.mid * 0.9);
  const paint = canvas < 50 ? 0.38 + 0.62 * ramp(canvas, 0, 50) : 1 - 0.55 * ramp(canvas, 70, 100);
  return Math.round(100 * paint * (1 - 0.9 * (h.low / 100)));
}

/** Sıradaki gün batımı ve notu */
export function duskOf(s: State, now: number) {
  const { lat, lon } = s.place;
  const set = [now, now + DAY].map(d => sunTimes(d, lat, lon)?.set).find(x => x != null && x > now - 20 * 60000);
  if (set == null) return null;
  const hour = (s.weather?.hours ?? []).reduce<Hour | undefined>((a, h) => (Math.abs(h.at - set) <= HOUR && (!a || Math.abs(h.at - set) < Math.abs(a.at - set)) ? h : a), undefined);
  const score = duskScore(hour);
  const day = dayKey(set) === dayKey(now) ? 'Bu akşam' : 'Yarın akşam';
  const said = score == null ? 'Hava geliyor…' : score >= 72 ? `${day} kaçırma.` : score >= 48 ? `${day} güzel olabilir.` : score >= 25 ? `${day} sade bir batış.` : `${day} bulut kapatır.`;
  return { set, score, said };
}

/** look 0: manzara, 1: tema zemini */
export const dusk: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(look ? themeOf(s.theme) : { ...themeOf(s.theme), ...LIGHT, sun: '#FFD58A' }, W, H, wide ? 290 : 150, low ? (look ? 96 : 110) : wide ? 126 : 160, 1.7);
  const { t } = p;
  p.tap(0, 0, p.w, p.h, openWeather);
  const g = duskOf(s, now);
  if (!g) {
    p.put(text('Bugün gün batımı yok', p.w / 2, p.h / 2 + 5, 13, themeOf(s.theme).ink, mid));
    return { ...p.done() };
  }
  const k = (g.score ?? 40) / 100;
  const foot = p.h - 34;
  // Tek sırada tema zeminindeki güneş sağda durur, söz soluna sığar; manzarada söz tek satırdır
  const { lines, size } = fill(g.said, p.w - (look && low ? 114 : 34), look ? p.h - (low ? 52 : 84) : low ? 33 : foot * 0.62, wide ? 26 : 22, 12);
  if (!look) {
    p.put(ground(p, [mix('#4A5A68', '#2B5367', k), mix('#93A0A6', '#F07F45', k)]), `<defs><clipPath id="card">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath><clipPath id="above">${box(0, 0, p.w, foot, 0, '#FFFFFF')}</clipPath></defs><g clip-path="url(#above)">`);
    const [sx, r] = [wide ? p.w * 0.72 : p.w / 2, Math.min(30, p.h * 0.17)];
    for (const [q, o] of [[2.6, 0.12], [1.8, 0.18], [1, 0.95]]) p.put(`<circle cx="${n(sx)}" cy="${n(foot)}" r="${n(r * q)}" fill="#FFD98F" fill-opacity="${n(o * (0.35 + 0.65 * k))}"/>`);
    p.put('</g><g clip-path="url(#card)">');
    // Bulutlar yazının altından başlar
    const from = 22 + lines.length * size * 1.24;
    for (let i = 0; i < 7; i++) {
      const w = p.w * (0.22 + rnd(i, 71) * 0.4);
      p.put(box(rnd(i, 72) * (p.w + 40) - w / 2, from + (i / 7) * (foot - from), w, 3 + rnd(i, 73) * 4, 3.5, mix('#C9D2D6', i % 2 ? '#FFC08A' : '#F58A66', k), `fill-opacity="${n(0.3 + 0.4 * k)}"`));
    }
    p.put(`<path d="M0 ${n(foot + 3)}Q${n(p.w * 0.25)} ${n(foot - 7)} ${n(p.w * 0.5)} ${n(foot)}T${n(p.w)} ${n(foot - 2)}L${n(p.w)} ${n(p.h)}L0 ${n(p.h)}Z" fill="${mix('#1D3A3A', '#183038', k)}"/></g>`);
  }
  lines.forEach((l, i) => p.put(text(l, 17, 14 + size * (0.95 + i * 1.24), size, t.ink)));
  if (look) {
    // Ufka inen tek güneş: not ışınında ve parlaklığındadır
    const y = p.h - (low ? 33 : 37);
    const free = y - (low ? 14 : 18 + lines.length * size * 1.24);
    const r = Math.min(free / 1.5, wide ? 30 : p.w * 0.19);
    const x = low ? p.w - 56 : wide ? p.w * 0.76 : p.w / 2;
    const rays = k < 0.25 ? 0 : k < 0.72 ? 3 : 5;
    p.put(path(`M17 ${n(y)}L${n(p.w - 17)} ${n(y)}`, t.ink, 1.2, 'stroke-opacity="0.35"'), `<path d="M${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z" fill="${t.sun}" fill-opacity="${rays ? 1 : 0.4}"/>`);
    for (let i = 0; i < rays; i++) {
      const at = [1.2, 1.48].map(q => polar(x, y, r * q, (i - (rays - 1) / 2) * (rays > 3 ? 32 : 42)).map(n).join(' '));
      p.put(path(`M${at[0]}L${at[1]}`, t.sun, Math.max(1.6, r * 0.075)));
    }
  }
  const left = g.set - now;
  const a = clockOf(g.set);
  const free = p.w - 44 - widthOf(a, 15, true);
  const b = left <= 0 ? 'Batıyor' : widthOf(`${span(left)} sonra`, 13) <= free ? `${span(left)} sonra` : span(left);
  const z = fit(b, free, 13, 11);
  p.put(text(a, 17, p.h - 13, 15, t.ink, { bold: true }), text(cut(b, free, z), p.w - 17, p.h - 13, z, t.soft, end));
  return p.done();
};

// ---- Ay takvimi
/** look 0: bütün ay, 1: bir hafta */
export const moons: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, isLow(W, H) ? 110 : wide ? 124 : 172, 1.7);
  const { t } = p;
  const d = new Date(now);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const [from, count] = look ? [d.getDate(), 7] : [1, last];
  const tall = p.h > p.w * 1.6;
  const cols = look ? (wide ? 7 : tall ? 2 : 4) : wide ? 11 : tall ? 4 : 7;
  const rows = Math.ceil(count / cols);
  const angle = moonAngle(now);
  const full = Math.round(toFullMoon(now) / DAY);
  const right = full ? `Dolunaya ${full} gün` : 'Bu gece dolunay';
  p.put(text(cut(moonName(angle), p.w - 30, 15.5, true), 17, 28, 15.5, t.ink, { bold: true }));
  if (wide) p.put(text(right, p.w - 17, 28, 13, t.soft, end));
  else p.put(text(cut(right, p.w - 30, 12.5), 17, 45, 12.5, t.soft));
  const [top, x0] = [wide ? 38 : 52, 12];
  const [cw, ch] = [(p.w - 24) / cols, (p.h - top - 10) / rows];
  const label = ch >= 27;
  const lz = Math.min(p.read(10.5), cw * 0.4);
  // Uzun boyda alttaki sıranın altın halkası üsttekinin sayısına değmesin
  const r = Math.min(cw * (look ? 0.42 : 0.38), (ch - (label ? lz + (tall && !look ? 5.5 : 2.5) : 4)) / 2, 30);
  for (let i = 0; i < count; i++) {
    const at = new Date(d.getFullYear(), d.getMonth(), from + i, 21);
    // Haftanın eksik kalan sırası ortalanır
    const free = look && i >= cols * (rows - 1) ? (cols * rows - count) / 2 : 0;
    const [x, y] = [x0 + ((i % cols) + 0.5 + free) * cw, top + (Math.floor(i / cols) + 0.5) * ch - (label ? 6 : 0)];
    const here = from + i === d.getDate();
    if (here) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 2.2)}" fill="none" stroke="${t.sun}" stroke-width="1.6"/>`);
    p.put(moon(x, y, r, moonAngle(at.getTime())));
    if (label) p.put(text(String(at.getDate()), x, y + r + Math.max(11, lz + 0.5), lz, here ? t.sun : t.soft, { ...mid, bold: here }));
  }
  p.tap(0, 0, p.w, p.h, { ...settings('AyTakvimiWidget'), label: `${MONTHS[d.getMonth()]}, ${moonName(angle)}. ${right}` });
  return p.done();
};
