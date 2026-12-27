import type { Drawing } from './drawings';
import { money, tl } from './harcama';
import { between } from './konu';
import { Pad, RED, end, mid, settings } from './panels';
import type { Rates } from './rates';
import { dayKey, within, type State, type Want } from './store';
import { box, fill, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';

/**
 * Kurlar'ın “Etiket” görünümü: almak istediği şey, ipinde sallanan bir fiyat etiketidir. Yazdığı satır “Motor 46 $” gibidir; TL'si günün kuruyla durur.
 */

/** Kurlar'ın kaçıncı görünümü (LOOKS) */
export const TAG = 3;
export const SIGNS: Record<Want['unit'], string> = { usd: '$', eur: '€', tl: 'TL' };

// ---- Yazılan satır
/** Boşlukla ayrılan binlik okunmaz: “DJI Mini 4 750 $” adıyla 4.750 $ olurdu */
const SUM = String.raw`\d+(?:[.,]\d+)*(?: ?bin(?![a-zçğıöşü]))?`;
/** Sırayla denenir: “$46”, “46 $” ve “46 dolara”, “USD 46”. Adın içindeki sayı (2306 motor) fiyat sayılmasın diye para sözü sayının yanında aranır */
const PRICES = [`[$€₺]${SUM}`, String.raw`${SUM} ?(?:[$€₺]|usd|dolar|euro?|avro|tl|l[iıİ]ra)(?:['’]?[a-zçğıöşü]{1,4})?(?![a-zçğıöşü])`, String.raw`(?:[$€₺]|\b(?:usd|euro?|tl)) ?${SUM}`].map(x => new RegExp(x, 'i'));
/** "46,90", "1.250", "1,299.99", "12 bin": ardında üç basamak olan ayraç binliktir */
const valueOf = (v: string) => {
  const q = v.replace(/ ?bin$/i, '');
  return Number((q.startsWith('0') ? q : q.replace(/[.,](?=\d{3}(?!\d))/g, '')).replace(',', '.')) * (/bin$/i.test(v) ? 1000 : 1);
};
/** Adı ve fiyatı; fiyatı okunamadıysa price 0 */
export function readWant(line: string): Pick<Want, 'name' | 'price' | 'unit'> {
  const m = PRICES.map(x => x.exec(line)).find(x => x);
  const value = m ? valueOf(m[0].match(new RegExp(SUM, 'i'))![0]) : 0;
  const price = value > 0 && value < 1e7 ? value : 0;
  const rest = price ? `${line.slice(0, m!.index)} ${line.slice(m!.index + m![0].length)}` : line;
  return { name: rest.replace(/[([]\s*[)\]]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–:,=.]+|[\s\-–:,=]+$/g, ''), price, unit: /\$|usd|dolar/i.test(m?.[0] ?? '') ? 'usd' : /€|eur|avro/i.test(m?.[0] ?? '') ? 'eur' : 'tl' };
}

// ---- Fiyatı
const rateOf = (r: Rates | null, unit: Want['unit']) => (unit === 'tl' ? 1 : r?.[unit].at(-1) ?? 0);
/** Bugünkü TL'si, binden azsa kuruşuyla. Kur daha gelmediyse 0 */
export function priceOf(w: Pick<Want, 'price' | 'unit'>, r: Rates | null): number {
  const v = w.price * rateOf(r, w.unit);
  return v >= 1000 ? Math.round(v) : Math.round(v * 100) / 100;
}
/** Asıldığından beri kaç TL oynadı */
export const movedBy = (w: Want, r: Rates | null) => Math.round(w.rate && rateOf(r, w.unit) ? w.price * (rateOf(r, w.unit) - w.rate) : 0);
/** Eski kurla asılan da ilk yeni kurdan saymaya başlar: yoksa daha ilk gün oynamış görünürdü */
export const addWant = (w: Pick<Want, 'name' | 'price' | 'unit'>, now = Date.now()) => (s: State): State => ({ ...s, next: s.next + 1, want: s.wants.length, wants: [...s.wants, { ...w, id: s.next, day: dayKey(now), rate: w.unit === 'tl' || (s.rates && within(s.rates.got, 2 * DAY, now)) ? rateOf(s.rates, w.unit) : 0 }] });
/** Yeni kur. Kur yokken asılmış etiket oynamayı ondan saymaya başlar */
export const setRates = (rates: Rates) => (s: State): State => ({ ...s, rates, wants: s.wants.map(w => (w.rate ? w : { ...w, rate: rateOf(rates, w.unit) })) });

// ---- Çizimi
const DAY = 24 * 3600000;
/** Zeminin köşesiyle aynı görünen yuvarlaklık; TL'nin, sayının boyuna oranı */
const [ROUND, UNIT] = [28, 0.42];
type Corner = [x: number, y: number, r: number];
/** Köşeleri yuvarlatılmış çokgen, saat yönünde */
const outline = (list: Corner[]) =>
  list.map(([x, y, r], i) => {
    const to = ([a, b]: Corner) => { const k = r / Math.hypot(a - x, b - y); return `${n(x + (a - x) * k)} ${n(y + (b - y) * k)}`; };
    return `${i ? 'L' : 'M'}${to(list.at(i - 1)!)}Q${n(x)} ${n(y)} ${to(list[(i + 1) % list.length])}`;
  }).join('') + 'Z';

/** Delikten uca giden ip halkası */
function cord(hx: number, hy: number, ex: number, ey: number): string {
  const long = Math.hypot(ex - hx, ey - hy);
  const [dx, dy] = [(ex - hx) / long, (ey - hy) / long];
  const by = (part: number, side: number) => `${n(hx + dx * long * part - dy * side * 8)} ${n(hy + dy * long * part + dx * side * 8)}`;
  return `M${n(hx)} ${n(hy)}C${by(0.45, 1)} ${by(1, 1)} ${n(ex)} ${n(ey)}C${by(1, -1)} ${by(0.45, -1)} ${n(hx)} ${n(hy)}Z`;
}

/** Etiketin üstündeki bir satır. high: harflerin boyu; near: üsttekine yakın durur */
type Row = { high: number; near?: boolean; draw: (y: number) => void };

export function priceTag(s: State, W: number, H: number, now: number): Drawing {
  const p = new Pad(themeOf(s.theme), W, H, W, H, 1);
  const { t } = p;
  const [wide, low, tiny, big] = [W / H >= 1.4, H < 130, W < 130 || (H < 130 && W < 182), W >= 230 && W / H < 1.4];
  const w: Want | undefined = s.wants[s.want % (s.wants.length || 1)];
  const more = s.wants.length > 1;
  const [by, today] = w ? [movedBy(w, s.rates), priceOf(w, s.rates)] : [0, 0];
  const tone = by > 0 ? RED : t.accent;

  // Genişte etiket yan yatar, deliği soldadır; ötekilerde ipin ucunda dik durur. Birkaç taneyse arkasından ötekinin kenarı görünür
  const [R, B] = [W - (wide && more ? 7 : 0), H - (!wide && more ? 7 : 0)];
  const [cx, cy] = wide ? [Math.min(58, H * 0.34), Math.min(62, H * 0.33)] : [W * 0.27, Math.min(70, W * 0.24, H * 0.24)];
  const rope = wide ? 0 : H > 300 ? 46 : low ? 12 : 24;
  const shape = outline(wide ? [[cx, 0, 12], [R, 0, ROUND], [R, H, ROUND], [cx, H, 12], [0, H - cy, 14], [0, cy, 14]] : [[cx, rope, 12], [W - cx, rope, 12], [W, rope + cy, 14], [W, B, ROUND], [0, B, ROUND], [0, rope + cy, 14]]);
  const hole = low ? 5.5 : 7.5;
  const [hx, hy] = wide ? [cx * 0.52 + 3, H / 2] : [W / 2, rope + hole * 2.2];

  p.put(`<defs><linearGradient id="boya" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tone}" stop-opacity="0.28"/><stop offset="0.7" stop-color="${tone}" stop-opacity="0.02"/></linearGradient></defs>`, t.opacity ? box(0, 0, W, H, 0, 'url(#boya)') : '');
  const [left, right] = wide ? [cx + (low ? 6 : 10), R - 18] : [tiny ? 9 : 15, W - (tiny ? 9 : 15)];
  const [top, foot, room] = [wide ? (low ? 6 : 10) : hy + hole, B - (low ? 6 : 10), right - left];
  const [x, at] = wide ? [left, {}] : [W / 2, mid];
  const line = (v: string, most: number, color: string, bold = false, near = false): Row => {
    const size = Math.min(most, room / widthOf(v, 1, bold));
    return { high: size * 0.74, near, draw: y => p.put(text(v, x, y, size, color, { ...at, bold })) };
  };
  const rows: Row[] = [];
  const add = settings('KurWidget');
  p.tap(0, 0, W, H, w ? { ...(more ? { action: 'NEXT_WANT' } : add), label: `${w.name}, ${tl(today)}. ${more ? 'Sıradaki' : 'Ayarla'}` } : add);
  if (!w) {
    const r = low ? 15 : 22;
    rows.push(line('Ne alacaksın?', big ? 38 : wide ? 28 : 21, t.ink, true));
    if (wide) p.round('plus', right - r, H / 2, r, true, add);
    else rows.push({ high: 2 * r, near: true, draw: y => p.round('plus', W / 2, y - r, r, true, add) });
  } else {
    const orig = `${money(w.price)} ${SIGNS[w.unit]}`;
    const old = !!today && w.unit !== 'tl' && !within(s.rates!.got, 2 * DAY, now);
    // Kendi parasıyla fiyatı: genişte adın sağında, ötekilerde yer varsa TL'sinin altında
    const [note, ink] = old ? ['eski kur', RED] : [today && w.unit !== 'tl' ? orig : '', t.soft];
    const small = low ? 14.5 : big ? 22 : 16.5;
    const beside = wide && !tiny ? note : '';
    const free = room - (beside ? widthOf(beside, small) + 14 : 0);
    const most = tiny ? 14.5 : low ? 18 : big ? 34 : 24;
    const least = tiny ? 12.5 : low ? 14 : 15;
    // Boyuna göre bir, iki, uzun etikette üç satır
    const name = fill(w.name, free / 1.06, Math.min(most * 2.5, least * 1.24 * (H < 170 ? 1.9 : H > 300 ? 3.9 : 2.9)), most, least);
    const step = name.size * 1.12;
    const first = step * (name.lines.length - 1);
    rows.push({ high: name.size * 0.74 + first, draw: y => p.put(...name.lines.map((l, i) => text(l, x, y - first + i * step, name.size, t.ink, { ...at, bold: true })), beside ? text(beside, right, y - first, small, ink, end) : '') });
    const [value, unit] = today ? [money(today), 'TL'] : [money(w.price), SIGNS[w.unit]];
    const long = widthOf(value, 1, true) + 0.04 + widthOf(unit, UNIT);
    const size = Math.min((room - 2) / long, (foot - top) * (wide ? 0.46 : low ? 0.42 : 0.3), 86);
    const from = wide ? left : (W - long * size) / 2;
    rows.push({ high: size * 0.74, draw: y => p.put(text(value, from, y, size, t.ink, { bold: true }), text(unit, from + (widthOf(value, 1, true) + 0.04) * size, y, size * UNIT, t.soft)) });
    if (note && !wide && !tiny && (old || H > 230 || (!by && !first))) rows.push(line(note, small, ink, false, true));
    const days = between(w.day, dayKey(now));
    const said = !today ? 'Kur geliyor…' : by ? `${tl(Math.abs(by))} ${by > 0 ? 'arttı' : 'düştü'}` : days > 0 ? `${days} gündür asılı` : 'Bugün astın';
    const us = tiny ? 13 : low ? 14.5 : big ? 24 : wide ? 18 : H > 300 ? 17 : 15.5;
    if (by && wide && !tiny) rows.push(line(`Astığından beri ${said}`, us, tone, true));
    // En küçükte yer yoktur: eski kuru söylemek, oynamasını söylemekten önce gelir
    else if (tiny && old) rows.push(line(note, us, ink, true));
    else rows.push(...(by && !tiny ? [line('Astığından beri', us, t.soft)] : []), line(said, us, by ? tone : t.soft, !!by, !!by && !tiny));
  }
  // Artan boşluk satırların arasına dağılır, yakın duranlara yarısı düşer
  const gap = (foot - top - rows.reduce((sum, r) => sum + r.high, 0)) / (1 + rows.reduce((sum, r) => sum + (r.near ? 0.55 : 1), 0));
  rows.reduce((y, r) => {
    const to = y + gap * (r.near ? 0.55 : 1) + r.high;
    r.draw(to);
    return to;
  }, top);

  const d = p.done();
  const [open] = /^<svg[^>]*>/.exec(d.svg)!;
  // Camın kendisi etiket biçiminde kesilir, deliği de gerçektir: ters yönde çizilen halka deler
  const ring = `M${n(hx - hole)} ${n(hy)}a${hole} ${hole} 0 1 0 ${2 * hole} 0a${hole} ${hole} 0 1 0 ${-2 * hole} 0Z`;
  const edge = (line: string) => path(line, '#FFFFFF', 2, 'stroke-opacity="0.4"');
  const back = !more ? '' : wide ? edge(`M${W - 14} 9Q${W - 1} 13 ${W - 1} 32V${H - 32}Q${W - 1} ${H - 13} ${W - 14} ${H - 9}`) : edge(`M9 ${H - 14}Q13 ${H - 1} 32 ${H - 1}H${W - 32}Q${W - 13} ${H - 1} ${W - 9} ${H - 14}`);
  return { ...d, svg: `${open}<defs><clipPath id="askili"><path d="${shape}${ring}"/></clipPath></defs>${back}<g clip-path="url(#askili)">${d.svg.slice(open.length, -'</svg>'.length)}<path d="${shape}" fill="none" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2"/></g>${path(ring, t.sun, 2.6)}${path(cord(hx, hy, wide ? 10 : hx, wide ? 3 : 2), t.ink, 1.8, 'stroke-opacity="0.85"')}</svg>` };
}
