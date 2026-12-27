import { cardOf, openKinds } from './daily';
import type { Drawing } from './drawings';
import { bornOn, memoryOf, type Bit } from './ogun';
import { Pad, end, isLow, mid, quoteOf } from './panels';
import { rnd } from './scenes';
import { sunSeen, sunTimes } from './sky';
import { dayKey, fromKey, type State } from './store';
import { box, cut, fill, mix, n, path, text, widthOf, wrap } from './svg';
import { holidayOf } from './tatil';
import { themeOf } from './themes';
import { DAYS, HOUR, MONTHS, clockOf, longDate } from './weather';

/**
 * Yaprak: mutfaktaki koparmalı takvim. Takvim widget'ının görünümü ve sabah Bugün'ün göğünde asılı duran dünün yaprağı (ui/yaprak.tsx).
 * Bloğun kalınlığı yılda kalan gündür.
 */
/** Sayının altına bir daha “23 Nisan” yazılmaz, bayramın adı yazılır */
const FEASTS: Record<string, string> = { '23 Nisan': 'Çocuk Bayramı', '1 Mayıs': 'İşçi Bayramı', '19 Mayıs': 'Gençlik Bayramı', '15 Temmuz': 'Millî Birlik Günü', '30 Ağustos': 'Zafer Bayramı', '29 Ekim': 'Cumhuriyet Bayramı' };
/** left: yılda kalan yaprak. red: pazar ve resmî tatil */
type Page = { day: number; name: string; month: string; year: number; off?: string; red: boolean; left: number };
export function pageOf(key: string): Page {
  const d = fromKey(key);
  const off = holidayOf(key);
  const left = Math.round((new Date(d.getFullYear(), 11, 31, 12).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime()) / (24 * HOUR));
  return { day: d.getDate(), name: DAYS[d.getDay()], month: MONTHS[d.getMonth()], year: d.getFullYear(), off: off && (FEASTS[off] ?? off), red: !!off || !d.getDay(), left };
}
const leftText = (q: Page) => (q.left ? `${q.left} yaprak kaldı` : 'Son yaprak');
/** Yaprağı çevirir. Dokunuş dünkü çizimden geldiyse çevirmez: altından bugünün önü çıkar */
export const turnLeaf = (day: string, on: boolean, now = Date.now()) => (s: State): State => ({ ...s, leaf: { ...s.leaf, back: on && day === dayKey(now) ? day : '' } });
/** Bugün'de dünün yaprağı asılır mı: sabah beşten sonra, o gün daha koparılmadıysa. Panom'la ilk günün dünü yoktur */
export const hangs = (s: State, now: number) => s.leaf.on && s.leaf.torn !== dayKey(now) && new Date(now).getHours() >= 5 && bornOn(s, now) < dayKey(now);

/** Kâğıt camın üstündeki en aydınlık şeydir: güneş batınca söner */
const [DAY, NIGHT] = [['#FBF3E2', '#F1E6D0', '#C24B3A', '#2B1E18', '#75604F'], ['#DDD2BD', '#D2C6AE', '#A9402F', '#261A14', '#604D3E']];
export function tonesOf(s: State, now: number) {
  const k = Math.min(1, Math.max(0, -sunSeen(now, s.place.lat, s.place.lon).alt / 8));
  const [paper, back, red, ink, faded] = DAY.map((x, i) => mix(x, NIGHT[i], k));
  return { paper, back, red, ink, faded, onRed: '#FFF3E4' };
}
type Tones = ReturnType<typeof tonesOf>;
/** Delikli yerinden kopmuş kenar, soldan sağa */
const ragged = (x: number, y: number, w: number, seed: number, deep: number) => {
  const teeth = Math.round(w / 3.2);
  return Array.from({ length: teeth + 1 }, (_, i) => `L${n(x + (i / teeth) * w)} ${n(y + (i % 2 ? deep : 0) * (0.45 + 0.55 * rnd(i, seed)))}`).join('');
};
/** Yumuşak gölge: bulanıklık yerine üst üste ince katlar */
const shade = (x: number, y: number, w: number, h: number) => [5, 3, 1].map(i => box(x - i + 1, y + 3 - i / 3, w + 2 * i - 2, h + i, 6 + i, '#000000', 'fill-opacity="0.075"')).join('');
/** Altta kalan yaprakların kenarı: ayda bir çizgi */
const EDGE = 1.45;
const edges = (q: Page) => Math.min(12, Math.ceil(q.left / 30));
/** Bloğun gölgesi ve alttaki yaprakları, üstteki kâğıt olmadan */
const block = (q: Page, c: Tones, x: number, y: number, w: number, h: number) => {
  const stack = edges(q);
  return shade(x, y, w, h + stack * EDGE) + Array.from({ length: stack }, (_, i) => stack - i).map(i => box(x + 1.2, y + 6, w - 2.4, h - 6 + i * EDGE, 5, mix(c.paper, c.ink, i % 2 ? 0.2 : 0.07))).join('');
};

/** Blokta duran yaprağın önü. h: kâğıdın boyu, kenarlar altından taşar. Dar olanda yalnız ay ve sayı vardır */
function leafFront(q: Page, c: Tones, x: number, y: number, w: number, h: number): string {
  const narrow = w < 90;
  const band = Math.max(20, h * 0.15);
  const color = q.red ? c.red : c.ink;
  const free = h - band;
  const foot = !narrow && free > 84;
  const title = q.off ?? q.name;
  const nz = narrow ? 0 : Math.min(w * 0.135, 26, (w - 14) / widthOf(title, 1, true));
  const z = Math.min((free - nz * 1.2 - (foot ? 35 : 15)) / 0.74, (w - 16) / widthOf('28', 1, true));
  // Sayı ile adı, bantla dipnot arasında ortalanır
  const room = free - 8 - (foot ? 20 : 4);
  const ny = y + band + 8 + (room - z * 0.72 - nz * 1.25) / 2 + z * 0.72;
  const last = q.off && q.left ? `${q.name}, ${q.left} yaprak` : leftText(q);
  const mz = band * 0.52;
  return (
    block(q, c, x, y, w, h) + box(x, y, w, h, 5, c.paper) +
    `<path d="M${n(x)} ${n(y + band)}V${n(y + 5)}A5 5 0 0 1 ${n(x + 5)} ${n(y)}H${n(x + w - 5)}A5 5 0 0 1 ${n(x + w)} ${n(y + 5)}V${n(y + band)}Z" fill="${c.red}"/>` +
    path(`M${n(x + 4)} ${n(y + band + 4.5)}H${n(x + w - 4)}`, c.faded, 1, 'stroke-dasharray="0.1 3.4" stroke-opacity="0.7"') +
    (narrow ? text(q.month, x + w / 2, y + band * 0.69, Math.min(mz, (w - 8) / widthOf(q.month, 1, true)), c.onRed, { ...mid, bold: true }) : text(q.month, x + 9, y + band * 0.69, mz, c.onRed, { bold: true }) + text(String(q.year), x + w - 9, y + band * 0.69, mz, c.onRed, { bold: true, ...end })) +
    text(String(q.day), x + w / 2, ny, z, color, { ...mid, bold: true }) + (narrow ? '' : text(title, x + w / 2, ny + nz * 1.15, nz, color, { ...mid, bold: true })) +
    (foot ? text(last, x + w / 2, y + h - 8.5, Math.min(12.6, (w - 12) / widthOf(last, 1, !q.left)), q.left ? c.faded : c.red, { ...mid, bold: !q.left }) : '')
  );
}

/** Yaprağın arkasında yazanlar. most: yeri çoksa, least: darsa */
type Note = { over: string; most: string; least: string };
/** Söz, yemek ve tarihte bugün; her gün başka biri öne geçer. Günün önerilerinden gizlenen burada da yoktur */
export function notesOf(s: State, now: number): Note[] {
  const open = openKinds(s);
  const [food, past] = (['yemek', 'tarih'] as const).map(kind => (open.includes(kind) ? cardOf(kind, s, now) : null));
  const saying = quoteOf(s, now);
  const all = [{ over: s.quotes.length ? 'Günün sözü' : 'Atasözü', most: saying, least: saying }, food && { over: food.over, most: `${food.title}. ${food.note}`, least: food.title }, past && { over: past.over, most: `${past.title}: ${past.note}`, least: `${past.title}: ${past.note}` }].filter((x): x is Note => !!x);
  const turn = Math.round(fromKey(dayKey(now)).getTime() / (24 * HOUR)) % all.length;
  return [...all.slice(turn), ...all.slice(0, turn)];
}
/** Notlardan okunur boyda sığan ilk `count` tanesi, başlıklarıyla; yalnız biri sığıyorsa o büyür. most: en büyük yazı. used: yazılanlar */
function told(list: Note[], x: number, y: number, w: number, h: number, most: number, over: string, ink: string, count = 3): { svg: string; used: Note[] } {
  const [HEAD, SPACE] = [18, 11];
  /** Hepsi bu boylardan birinde bütünüyle sığıyorsa çizimi */
  const fit = (all: { over: string; text: string }[], from: number, to: number): string => {
    for (let z = from; z >= to; z -= 0.5) {
      const rows = all.map(q => ({ over: q.over, ...wrap(q.text, w / 1.05, z, 12) }));
      if (!rows.every(q => q.whole && !q.split) || rows.reduce((sum, q) => sum + HEAD + q.lines.length * z * 1.24, (all.length - 1) * SPACE) > h) continue;
      let at = y;
      return rows.map(q => {
        const own = text(q.over, x, at + 12, 13, over, { bold: true }) + q.lines.map((l, i) => text(l, x, at + HEAD + z * (0.98 + i * 1.24), z, ink)).join('');
        at += HEAD + q.lines.length * z * 1.24 + SPACE;
        return own;
      }).join('');
    }
    return '';
  };
  const together = (all: Note[]) => fit(all.map(q => ({ over: q.over, text: q.least })), Math.min(most, 17), 13);
  const alone = (q: Note) => fit([{ over: q.over, text: q.most }], most, 11.5) || fit([{ over: q.over, text: q.least }], most, 11.5);
  const good = list.filter(alone);
  const used = good.slice(0, 1);
  for (const q of good.slice(1)) if (used.length < count && together([...used, q])) used.push(q);
  return { used, svg: used.length > 1 ? together(used) : used.map(alone).join('') };
}

/** Takvim widget'ının “Yaprak” görünümü. Dokununca yaprak döner, gece yarısından sonra yine öndedir */
export function leaf(s: State, W: number, H: number, now: number): Drawing {
  const key = dayKey(now);
  const [q, c, t] = [pageOf(key), tonesOf(s, now), themeOf(s.theme)];
  const back = s.leaf.back === key;
  const low = isLow(W, H);
  const wide = !low && W >= 250 && W / H >= 1.5;
  const large = !low && !wide && W >= 250;
  const p = low ? new Pad(t, W, H, 300, 96) : wide ? new Pad(t, W, H, 300, 140, 1) : new Pad(t, W, H, 110, 90, 1);
  p.tap(0, 0, p.w, p.h, { action: 'LEAF', data: { day: key, on: !back }, label: back ? 'Yaprağın önünü çevir' : `${longDate(now)}, ${leftText(q)}. Arkasını çevir` });
  const notes = notesOf(s, now);
  if (low) {
    // Tek sırada yaprağın arkasına yazı sığmaz: çevrilince yanındaki yazı değişir
    p.put(leafFront({ ...q, left: Math.min(q.left, 100) }, c, 14, 9, 66, p.h - 19 - Math.min(4, edges(q)) * EDGE));
    const [x, room] = [98, p.w - 98 - 16];
    if (back) p.put(told(notes, x, 11, room, p.h - 20, 17, t.sun, t.ink).svg);
    else {
      const title = q.off ?? q.name;
      p.put(text(title, x, p.h / 2 - 8, Math.min(24, room / widthOf(title, 1, true)), q.red ? t.sun : t.ink, { bold: true }), text(`${q.off ? `${q.name}, ` : ''}${q.month} ${q.year}`, x, p.h / 2 + 13, 15, t.soft), text(leftText(q), x, p.h / 2 + 33, 14, t.soft));
    }
    return p.done();
  }
  const small = p.w < 140 || p.h < 130;
  const M = small ? 8 : 12;
  const page = small ? { ...q, off: undefined, left: Math.min(q.left, 90) } : q;
  const thick = edges(page) * EDGE;
  // Kâğıt parlaktır: büyük widget'ta da büyüklüğü sınırlı kalır
  const w = wide ? Math.min(146, (p.h - 2 * M) * 0.86) : large ? 184 : p.w - 2 * M;
  const h = (wide ? p.h - 2 * M : Math.min(p.h - 2 * M, w * 1.22)) - thick - 3;
  const x = large ? (p.w - w) / 2 : M;
  /** Yaprağın yanında ya da altında kalan yer */
  const side = wide ? { x: M + w + 17, y: M + 5, w: p.w - w - 2 * M - 21, h: p.h - 2 * M - 8 } : { x: M + (large ? 12 : 4), y: M + h + thick + 18, w: p.w - 2 * M - (large ? 24 : 8), h: p.h - h - thick - 2 * M - 22 };
  // Yanında yazan, yaprak dönünce değişmez; arkasında ötekiler vardır
  const beside = side.h > 60 ? told(notes, side.x, side.y, side.w, side.h, wide ? 23 : large ? 22 : 18, t.sun, t.ink, wide || large ? 1 : Math.max(1, notes.length - 1)) : null;
  if (beside) p.put(beside.svg);
  if (back) {
    p.put(block(page, c, x, M, w, h), box(x, M, w, h, 5, c.back));
    const saying = quoteOf(s, now);
    if (small) {
      const f = fill(saying, (w - 14) / 1.05, h - 10, 15, 9.5);
      f.lines.forEach((l, i) => p.put(text(l, x + 8, M + (h - f.lines.length * f.size * 1.24) / 2 + f.size * (0.95 + i * 1.24), f.size, c.ink)));
    } else {
      const sun = sunTimes(fromKey(key).getTime() + 12 * HOUR, s.place.lat, s.place.lon);
      const line = sun ? `Güneş ${clockOf(sun.rise)} – ${clockOf(sun.set)}` : '';
      const behind = (list: Note[]) => told(list, x + 11, M + 10, w - 21, h - 22 - (line ? 18 : 0), large ? 20 : 17, c.red, c.ink).svg;
      p.put(behind(notes.filter(q => !beside?.used.includes(q))) || behind(notes));
      if (line) p.put(text(line, x + 11, M + h - 9, Math.min(12, (w - 20) / widthOf(line, 1)), c.faded));
    }
  } else p.put(leafFront(page, c, x, M, w, h));
  return p.done();
}

/** Çıkartmanın yapraktaki sözü. Harcama ve mektup yaprağa yazılmaz */
const wordOf = ({ kind, title, weight }: Bit) => (kind === 'bilet' && weight > 100 ? `${title} konseri` : kind === 'damga' ? `${title} uçuşu` : kind === 'sarki' ? `“${title}”` : kind === 'harcama' || kind === 'mektup' ? '' : title);
/** Dünün yaprağında yazanlar: o günden kalanların en güzeli önce, en çok üç. Bir şey yoksa günün sözü */
export function leafWords(s: State, key: string, now: number): { lines: string[]; saying: boolean } {
  // Tatilin adı kâğıtta zaten yazar; “Yılbaşı” geri sayımda da olabilir
  const { off } = pageOf(key);
  const lines = memoryOf(s, key, now).bits.map(wordOf).filter(v => v && v !== off).slice(0, 3);
  return lines.length ? { lines, saying: false } : { lines: [quoteOf(s, fromKey(key).getTime() + 12 * HOUR)], saying: true };
}
/** Bugün'de asılı yaprak: bant duvarda kalır, altındaki kâğıt kopar. RIM: çizimin iki yanında gölgeye ayrılan yer */
export const [BAND, RIM] = [26, 6];
/** Kâğıdın sağ alt köşesi kıvrıktır: çekilmeyi bekler */
const FOLD = 17;
const framed = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * RIM}" height="${h}" viewBox="0 0 ${w + 2 * RIM} ${h}"><g transform="translate(${RIM} 0)">${body}</g></svg>`;
/** Bandın kendisi, altı dişli */
const bandAt = (q: Page, c: Tones, w: number) => {
  const edge = ragged(0, 0, w, q.day + 3, 2.6).split('L').filter(Boolean).reverse().map(v => { const [x, y] = v.split(' ').map(Number); return `L${n(x)} ${n(BAND - 1 + y)}`; }).join('');
  return shade(0, 0, w, BAND - 5) + `<path d="M0 ${BAND - 1}V5A5 5 0 0 1 5 0H${w - 5}A5 5 0 0 1 ${w} 5V${BAND - 1}${edge}Z" fill="${c.red}"/>` + text(q.month, 14, 18, 14, c.onRed, { bold: true }) + text(String(q.year), w - 14, 18, 14, c.onRed, { bold: true, ...end });
};
/** Kâğıdın üstündekiler: sayı solda, günün adı ve satırlar sağında, sayıyla aynı ortada. b: kâğıdın boyu */
function written(q: Page, words: { lines: string[]; saying?: boolean }, c: Tones, w: number, b: number): string {
  const color = q.red ? c.red : c.ink;
  const z = Math.min(b * 0.62, w * 0.27);
  const number = widthOf('28', z, true);
  const x = 15 + number + 13;
  const room = w - x - 10;
  const name = Math.min(22, room / widthOf(q.name, 1, true));
  // Tatilin adı ve "Son yaprak" günden kalanlardan önce gelir
  const first = [...(q.off ? wrap(q.off, room / 1.09, 14.5, 2).lines : []), ...(q.left ? [] : ['Son yaprak'])];
  const filled = words.saying ? fill(words.lines[0], room / 1.05, b - 20 - name - first.length * 19, 15, 11.5) : null;
  // Tatil adının yanına sığmayan söz yarım yazılmaz
  const said = first.length && filled?.lines.at(-1)?.endsWith('…') ? { ...filled, lines: [] } : filled;
  const row = (v: string, ink: string, bold = false) => ({ v, z: Math.max(11, Math.min(14.5, room / widthOf(v, 1, bold))), ink, bold });
  const rows = first.map(v => row(v, c.red, true));
  if (said) rows.push(...said.lines.map(v => ({ v, z: said.size, ink: c.faded, bold: false })));
  else
    words.lines.slice(0, 3 - first.length).forEach((v, i, all) => {
      // Ötekilere yer kalıyorsa uzun olan küçülmez, alta iner
      const free = 3 - rows.length - (all.length - i - 1);
      rows.push(...(free > 1 && widthOf(v, 14.5) > room ? wrap(v, room / 1.05, 14.5, free).lines : [v]).map(x => row(x, c.ink)));
    });
  const step = said ? 1.26 : 1.34;
  let y = (b + 4 - name * 1.2 - rows.reduce((sum, r) => sum + r.z * step, 0)) / 2 + name * 0.85;
  let svg = text(String(q.day), 15 + number / 2, (b + 2) / 2 + z * 0.36, z, color, { ...mid, bold: true }) + text(q.name, x, y, name, color, { bold: true });
  y += name * 0.3;
  for (const r of rows) svg += text(cut(r.v, room, r.z, r.bold), x, (y += r.z * step), r.z, r.ink, { bold: r.bold });
  return svg;
}
export function hanging(q: Page, words: ReturnType<typeof leafWords>, c: Tones, w: number, h: number): { band: string; paper: string } {
  const b = h - BAND;
  return {
    band: framed(w, BAND + 6, bandAt(q, c, w)),
    paper: framed(w, b + 8, shade(0, 2, w, b - 4) + `<path d="M0 8${ragged(0, 1, w, q.day, 3.4)}V${b - FOLD}L${w - FOLD} ${b}H5A5 5 0 0 1 0 ${b - 5}Z" fill="${c.paper}"/><path d="M${w} ${b - FOLD}L${w - FOLD} ${b}L${w - FOLD + 2} ${b - FOLD + 2}Z" fill="${mix(c.back, c.ink, 0.14)}"/>` + written(q, words, c, w, b)),
  };
}
/** Eski yılın son yaprağının altından çıkan yeni blok: aynı büyüklükte, kalınlığı altındadır */
export function newBlock(year: number, c: Tones, w: number, h: number): string {
  const q = pageOf(`${year}-01-01`);
  const high = h - edges(q) * EDGE;
  return framed(w, h + 8, block(q, c, 0, 0, w, high) + box(0, 4, w, high - 4, 5, c.paper) + `<g transform="translate(0 ${BAND})">${written(q, { lines: [leftText(q)] }, c, w, high - BAND)}</g>` + bandAt(q, c, w));
}
