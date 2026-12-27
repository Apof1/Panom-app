import { fontOf } from './fonts';
import type { Theme } from './themes';

let font = fontOf('');
/** Çizimden hemen önce çağrılır. Çizim eşzamanlıdır, araya başka widget giremez. */
export const setFont = (id: string) => { font = fontOf(id); };
/** Saat yazısının genişliği, yazı boyunun katı */
export const clockEm = () => font.clock;
/** Yazının istenen boyunun ne kadarı çizilir (fonts.ts). Çizimden okunan boy widthOf'a verilirken buna bölünür */
export const shareOf = () => font.z ?? 1;

/** Cama vuran ışık (isik.ts). side: geldiği yön, derece; 0 yukarı, eksi sol. rim: kenarın, glow: camın içinin rengi. power: 0-1 */
export type Light = { side: number; rim: string; glow: string; power: number };
let light: Light | null = null;
/** setFont gibi, çizimden hemen önce. null: ışık hep aynı durur */
export const setLight = (l: Light | null) => { light = l; };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const n = (v: number) => String(Math.round(v * 100) / 100);

/** a'dan b'ye k kadar */
export const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** Yazının yaklaşık genişliği. Geniş tutulur: MiSans, Roboto'dan biraz geniştir. */
export const widthOf = (s: string, size: number, bold = false) =>
  [...s].reduce((w, c) => w + (font.each && c.codePointAt(0)! <= 0x2e7f ? font.each : /[ıiİljt.,:;'’!|()\[\] fr]/.test(c) ? 0.33 : /[mwMW@%]/.test(c) ? 0.9 : /[A-ZÇĞÖŞÜ]/.test(c) ? 0.69 : /[0-9]/.test(c) ? 0.58 : c.codePointAt(0)! > 0x2e7f ? 1.1 : 0.56), 0) * size * font.k * shareOf() * (bold && !font.each ? 1.06 : 1);

/** Bu genişliğe sığabilecek en çok harf: en dar harf bile yazı boyunun üçte biridir. Gerisi hiç ölçülmez, uzun yazı ekranı dondurmasın */
const mostIn = (room: number, size: number) => Math.ceil(room / (size * 0.25));

export function cut(s: string, room: number, size: number, bold = false): string {
  // Yere göre boyu seçilmiş yazı tam sığar, yuvarlama kestirmesin
  if (widthOf(s, size, bold) <= room + 0.01) return s;
  const letters = [...s].slice(0, mostIn(room, size));
  while (letters.length && widthOf(letters.join('') + '…', size, bold) > room) letters.pop();
  return letters.join('').trimEnd() + '…';
}

export function wrap(text: string, room: number, size: number, most: number): { lines: string[]; whole: boolean; split: boolean } {
  const lines: string[] = [];
  let split = false;
  for (const part of text.split('\n')) {
    if (lines.length > most) break;
    let row = '';
    const from = lines.length;
    for (const word of part.split(/\s+/)) {
      // Sığmadığı belli olan uzun yazının gerisi ölçülmez
      if (lines.length > most) break;
      let rest = word;
      const next = row ? row + ' ' + rest : rest;
      if (widthOf(next, size) <= room) {
        row = next;
        continue;
      }
      if (row) lines.push(row);
      while (lines.length <= most && widthOf(rest, size) > room && rest.length > 1) {
        split = true;
        const letters = [...rest];
        let k = Math.min(letters.length, mostIn(room, size));
        while (k > 1 && widthOf(letters.slice(0, k).join(''), size) > room) k--;
        lines.push(letters.slice(0, k).join(''));
        rest = letters.slice(k).join('');
      }
      row = rest;
    }
    // Sondaki sayı alt satırda tek başına kalmaz, sözünü de indirir: “değerlendirme 1”. Yan yana sığmıyorlarsa bölünmüş sayılır, yazı biraz küçülür
    if (lines.length > from && /^\d{1,3}$/.test(row)) {
      const words = lines[lines.length - 1].split(' ');
      const pair = `${words.pop()} ${row}`;
      if (widthOf(pair, size) > room) split = true;
      else {
        lines.splice(-1, 1, ...(words.length ? [words.join(' ')] : []));
        row = pair;
      }
    }
    lines.push(row);
  }
  if (lines.length <= most) return { lines, whole: true, split };
  const kept = lines.slice(0, most);
  kept[most - 1] = cut(kept[most - 1] + ' ' + lines[most] + ' …', room, size);
  return { lines: kept, whole: false, split };
}

/** Alana sığan en büyük yazı. Satır aralığı 1.24 */
export function fill(text: string, room: number, high: number, most: number, least: number): { lines: string[]; size: number } {
  const at = (size: number) => wrap(text, room, size, Math.max(1, Math.floor(high / (size * 1.24))));
  let size = most;
  let f = at(size);
  while ((!f.whole || f.split) && size > least) f = at((size -= 0.5));
  return { lines: f.lines, size };
}

type TextOptions = { bold?: boolean; anchor?: 'start' | 'middle' | 'end'; strike?: boolean };
/** y: yazının taban çizgisi */
export const text = (s: string, x: number, y: number, size: number, color: string, { bold, anchor = 'start', strike }: TextOptions = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${font.svg}" font-size="${n(size * shareOf())}" font-weight="${bold ? 700 : 400}" fill="${color}" text-anchor="${anchor}"${strike ? ' text-decoration="line-through"' : ''}>${esc(s)}</text>`;
/** Tek satırlık ad: önce least boya kadar küçülür, orada da sığmıyorsa kesilir */
export const snug = (s: string, room: number, most: number, least: number, x: number, y: number, color: string, more: TextOptions = {}) => {
  const size = Math.max(least, Math.min(most, room / widthOf(s, 1, more.bold)));
  return text(cut(s, room, size, more.bold), x, y, size, color, more);
};

export const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" rx="${n(r)}" ry="${n(r)}" fill="${fill}" ${more}/>`;

export const pane = (t: Theme, x: number, y: number, w: number, h: number, r = 18) =>
  box(x, y, w, h, r, 'url(#pane)') + box(x + 0.5, y + 0.5, w - 1, h - 1, r - 0.5, 'none', `stroke="#FFFFFF" stroke-opacity="${t.pane * 1.9}" stroke-width="1"`);

const ICONS = {
  plus: 'M12 5L12 19M5 12L19 12',
  step: 'M8 3.5C10 3.5 10.7 5.4 10.4 7.7C10.2 9.8 9.6 11 8 11C6.4 11 5.8 9.8 5.6 7.7C5.3 5.4 6 3.5 8 3.5ZM6.2 13.5H9.8V15.2A1.8 1.8 0 0 1 6.2 15.2ZM16 7.5C18 7.5 18.7 9.4 18.4 11.7C18.2 13.8 17.6 15 16 15C14.4 15 13.8 13.8 13.6 11.7C13.3 9.4 14 7.5 16 7.5ZM14.2 17.5H17.8V19.2A1.8 1.8 0 0 1 14.2 19.2Z',
  check: 'M19 7L10 17L5 12',
  play: 'M8 5.5L18.5 12L8 18.5Z',
  trash: 'M4 7L20 7M9 7L9 4.5L15 4.5L15 7M6 7L7 20L17 20L18 7M10 11L10 16M14 11L14 16',
  undo: 'M9 14L4 9L9 4M4 9L14.5 9C17.5 9 20 11.5 20 14.5C20 17.5 17.5 20 14.5 20L11 20',
  clear: 'M3 6L16 6M3 12L11 12M3 18L11 18M15 13L21 19M21 13L15 19',
  swap: 'M7 4L3 8L7 12M3 8L17 8M17 12L21 16L17 20M21 16L7 16',
  minus: 'M5 12L19 12',
  heart: 'M12 20C6.8 15.9 3.6 12.9 3.6 9.3C3.6 6.8 5.5 5 7.9 5C9.5 5 11 5.8 12 7.2C13 5.8 14.5 5 16.1 5C18.5 5 20.4 6.8 20.4 9.3C20.4 12.9 17.2 15.9 12 20Z',
  camera: 'M4 8.2H7.4L9 5.8H15L16.6 8.2H20C20.6 8.2 21 8.6 21 9.2V18C21 18.6 20.6 19 20 19H4C3.4 19 3 18.6 3 18V9.2C3 8.6 3.4 8.2 4 8.2ZM15.4 13.3A3.4 3.4 0 1 1 8.6 13.3A3.4 3.4 0 1 1 15.4 13.3Z',
  pencil: 'M4 20L4.8 16L15.5 5.3C16.4 4.4 17.8 4.4 18.7 5.3C19.6 6.2 19.6 7.6 18.7 8.5L8 19.2ZM13.4 7.4L16.6 10.6',
  board: 'M7 5.5H17A4.5 4.5 0 0 1 21.5 10V14A4.5 4.5 0 0 1 17 18.5H7A4.5 4.5 0 0 1 2.5 14V10A4.5 4.5 0 0 1 7 5.5ZM7.6 9.8L7.61 9.8M12 9.8L12.01 9.8M16.4 9.8L16.41 9.8M7.6 14.2L7.61 14.2M12 14.2L12.01 14.2M16.4 14.2L16.41 14.2',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  photo: 'M4 6L20 6L20 19L4 19ZM4 16L9 11L13 15L16 12.5L20 16',
  bell: 'M6 16L6 11C6 7.5 8.5 5 12 5C15.5 5 18 7.5 18 11L18 16L20 18L4 18ZM10 21L14 21',
  torch: 'M8 3L16 3L16 7L14 11L14 21L10 21L10 11L8 7ZM12 14L12 16',
  food: 'M4.5 3.5V8A3 3 0 0 0 10.5 8V3.5M7.5 3.5V20.5M18.5 20.5V3.5C15.8 4.9 14.5 7.7 14.5 11V14H18.5',
  cart: 'M3 5H5.4L7.6 15H17.4L19.6 8H6.2M9.8 19A1.1 1.1 0 1 1 7.6 19A1.1 1.1 0 1 1 9.8 19ZM17.4 19A1.1 1.1 0 1 1 15.2 19A1.1 1.1 0 1 1 17.4 19Z',
  bus: 'M7 4.5H17C18.4 4.5 19 5.3 19 6.5V17H5V6.5C5 5.3 5.6 4.5 7 4.5ZM5 12H19M7.5 17V19.5M16.5 17V19.5M8.2 14.5H8.3M15.7 14.5H15.8',
  ticket: 'M3 6.5H21V10A2 2 0 0 0 21 14V17.5H3V14A2 2 0 0 0 3 10ZM14.5 9.4V9.5M14.5 12V12.1M14.5 14.5V14.6',
  dots: 'M6.6 12A0.8 0.8 0 1 1 5 12A0.8 0.8 0 1 1 6.6 12ZM12.8 12A0.8 0.8 0 1 1 11.2 12A0.8 0.8 0 1 1 12.8 12ZM19 12A0.8 0.8 0 1 1 17.4 12A0.8 0.8 0 1 1 19 12Z',
  calendar: 'M4 6.5H20V20H4ZM4 11H20M8.5 4V8M15.5 4V8M8.5 15.4H8.6M12 15.4H12.1M15.5 15.4H15.6',
  cap: 'M12 5L22 9.6L12 14.2L2 9.6ZM6 11.6V16.2C7.5 18 9.6 18.9 12 18.9C14.4 18.9 16.5 18 18 16.2V11.6M22 9.6V15.4',
  letter: 'M3 6H21V18.5H3ZM3.4 7L12 13.6L20.6 7',
  shuffle: 'M3 7H6C9.4 7 10.6 9.2 12 12C13.4 14.8 14.6 17 18 17H20.6M3 17H6C8 17 9.2 16.2 10.2 14.9M13.8 9.1C14.8 7.8 16 7 18 7H20.6M17.8 3.8L21 7L17.8 10.2M17.8 13.8L21 17L17.8 20.2',
  grid: 'M4 4L10 4L10 10L4 10ZM14 4L20 4L20 10L14 10ZM4 14L10 14L10 20L4 20ZM14 14L20 14L20 20L14 20Z',
  bolt: 'M13 2L5 14L11 14L10 22L19 9L13 9Z',
  battery: 'M5 7.5H16.5C17.6 7.5 18.5 8.4 18.5 9.5V14.5C18.5 15.6 17.6 16.5 16.5 16.5H5C3.9 16.5 3 15.6 3 14.5V9.5C3 8.4 3.9 7.5 5 7.5ZM21.2 10.6V13.4',
  drop: 'M12 3C12 3 5.5 10 5.5 14.5C5.5 18 8.4 20.5 12 20.5C15.6 20.5 18.5 18 18.5 14.5C18.5 10 12 3 12 3Z',
  quiet: 'M4 9.5L7.5 9.5L12 5.5L12 18.5L7.5 14.5L4 14.5ZM16 12L21 12',
  loud: 'M4 9.5L7.5 9.5L12 5.5L12 18.5L7.5 14.5L4 14.5ZM16 12L21 12M18.5 9.5L18.5 14.5',
  note: 'M9 18L9 5L19 3L19 16M9 18C9 19.7 7.7 21 6 21C4.3 21 3 19.7 3 18C3 16.3 4.3 15 6 15C7.7 15 9 16.3 9 18ZM19 16C19 17.7 17.7 19 16 19C14.3 19 13 17.7 13 16C13 14.3 14.3 13 16 13C17.7 13 19 14.3 19 16Z',
};
export const icon = (name: keyof typeof ICONS, cx: number, cy: number, size: number, color: string, width = 2) =>
  `<path transform="translate(${n(cx - size / 2)} ${n(cy - size / 2)}) scale(${n(size / 24)})" d="${ICONS[name]}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const CLOUD = 'M7 19C4.2 19 2 16.9 2 14.2C2 11.7 3.8 9.7 6.2 9.4C7.1 6.8 9.5 5 12.3 5C15.8 5 18.6 7.7 18.8 11.1C20.7 11.4 22 13 22 15C22 17.2 20.2 19 18 19Z';
const MOON = 'M20 14.5C18.9 15.1 17.7 15.4 16.4 15.4C12.1 15.4 8.6 11.9 8.6 7.6C8.6 6.3 8.9 5.1 9.5 4C6.1 5.1 3.6 8.3 3.6 12.1C3.6 16.7 7.3 20.4 11.9 20.4C15.7 20.4 18.9 17.9 20 14.5Z';
const swing = (p: number, times = 1, off = 0) => Math.sin(2 * Math.PI * (p * times + off));
/** Gökyüzü simgesi, 24 birimlik kare. p: hareketin neresinde, 0-1; sonu başına bağlanır. Verilmezse durağan hâli */
function skyArt(t: Theme, code: number, day: boolean, p?: number): string {
  const q = p ?? 0;
  const cloud = (dx: number, dy: number, k: number, o = 1) => `<path transform="translate(${n(dx)} ${n(dy)}) scale(${k})" d="${CLOUD}" fill="${t.ink}" fill-opacity="${o}"/>`;
  const star = (x: number, y: number, r: number, off: number) => `<path d="M${x} ${n(y - r)}Q${x} ${y} ${n(x + r)} ${y}Q${x} ${y} ${x} ${n(y + r)}Q${x} ${y} ${n(x - r)} ${y}Q${x} ${y} ${x} ${n(y - r)}Z" fill="${t.sun}" fill-opacity="${n(p == null ? 0.85 : 0.55 + 0.45 * swing(q, 1, off))}"/>`;
  const sun = (cx: number, cy: number, r: number) =>
    `<circle cx="${cx}" cy="${cy}" r="${n(r * (1 + 0.03 * swing(q)))}" fill="${t.sun}"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const a = ((i + q) * Math.PI) / 4;
      const [c, z, far] = [Math.cos(a), Math.sin(a), 1.9 + 0.12 * swing(q, 1, i % 2 ? 0 : 0.5)];
      return `<path d="M${n(cx + c * r * 1.45)} ${n(cy + z * r * 1.45)}L${n(cx + c * r * far)} ${n(cy + z * r * far)}" stroke="${t.sun}" stroke-width="1.7" stroke-linecap="round"/>`;
    }).join('');
  const moon = (dx: number, dy: number, k: number) => `<path transform="translate(${dx} ${dy}) scale(${k}) rotate(${n(5 * swing(q))} 12 12)" d="${MOON}" fill="${t.sun}"/>`;
  const drift = 0.8 * swing(q);
  if (code === 0) return day ? sun(12, 12, 5.4) : moon(0, 0, 1) + star(17.5, 5, 2.1, 0) + star(20.6, 9.6, 1.3, 0.4);
  if (code <= 2) return (day ? sun(15.6, 8.4, 4) : moon(9.5, -1.5, 0.62)) + cloud(drift, 5.4, 0.8);
  if (code === 3) return cloud(8.2 - drift, -1.6, 0.66, 0.5) + cloud(drift * 0.7 - 0.6, 1.6, 0.94);
  const top = cloud(1.2 + drift * 0.4, -2.6, 0.9);
  if (code <= 48) return top + [[5, 18.4, 14, 1], [7.5, 21.8, 9, -1]].map(([x, y, w, dir]) => `<path d="M${n(x + dir * 1.7 * swing(q))} ${y}l${w} 0" stroke="${t.ink}" stroke-width="1.8" stroke-linecap="round"/>`).join('');
  /** Düşen damla ya da tane: sırayla kopar, inerken söner */
  const fall = (i: number, count: number, times: number) => (p == null ? null : (q * times + i / count) % 1);
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return top + [[7, 18.6], [12, 18.6], [17, 18.6], [9.5, 22], [14.5, 22]].map(([x, y], i) => {
      const f = fall(i * 3, 5, 1);
      return `<circle cx="${n(f == null ? x : x + 0.9 * swing(f, 1, i / 5))}" cy="${n(f == null ? y : 16.6 + f * 7)}" r="1.15" fill="${t.ink}" fill-opacity="${n(f == null ? 1 : Math.min(1, f * 6, (1 - f) * 3))}"/>`;
    }).join('');
  const long = code > 57;
  const rain = (xs: number[]) => xs.map((x, i) => {
    const f = fall(i * 2, 3, long ? 3 : 2);
    const [y, h] = [f == null ? 18.2 : 15.6 + f * 6.6, long ? 4.2 : 1.6];
    return `<path d="M${n(x - (y - 18.2) * 0.38)} ${n(y)}l${n(-h * 0.38)} ${h}" stroke="${t.water ?? t.accent}" stroke-width="1.8" stroke-linecap="round" stroke-opacity="${n(f == null ? 1 : Math.min(1, f * 5, (1 - f) * 2.5))}"/>`;
  }).join('');
  // Şimşek iki kez çakar, arada soluk durur
  if (code >= 95) return (p == null ? '' : rain([6.5, 18.5])) + top + `<path d="M13 14.5L9 19.2L12 19.2L10.8 23.4L15.4 18L12.3 18Z" fill="${t.sun}" fill-opacity="${p == null || q < 0.12 || (q > 0.2 && q < 0.34) ? 1 : 0.22}"/>`;
  return rain([7.5, 12, 16.5]) + top;
}
/** Sol üst köşesinden, z kadar geniş ve yüksek */
export const sky = (t: Theme, code: number, day: boolean, x: number, y: number, z: number): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(z / 24)})">${skyArt(t, code, day)}</g>`;
/**
 * Aynı simgenin uygulamadaki kareleri (SvgView). Her simge kendi saatiyle döner ve sayfayı çizdirir: aralıklar birbirinin katıdır ki toplanmasın,
 * yağıştan başkası iki kat seyrektir. Yarım kare kayıktır: salınımın dönüşünde yan yana iki kare aynı olurdu
 */
export const skyMoves = (t: Theme, code: number, day: boolean) => ({
  every: code >= 51 ? 240 : 480,
  frames: Array.from({ length: 10 }, (_, i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${skyArt(t, code, day, (i + 0.5) / 10)}</svg>`),
});

/** Ana ekrandaki kareleri: üç tane, seyrek, çünkü her kare bütün ana ekranı baştan çizdirir. Düşen damla her karede yolunun üçte birini iner, şimşek birinde çakar */
export const skyBeats = (t: Theme, code: number, day: boolean) => {
  const rain = code >= 51 && !((code >= 71 && code <= 77) || code === 85 || code === 86);
  const step = !rain ? 1 / 3 : code > 57 ? 4 / 9 : 2 / 3;
  return { every: code >= 51 ? 900 : 1300, side: 170, frames: [0, 1, 2].map(i => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${skyArt(t, code, day, i * step + 0.07)}</svg>` })) };
};

const defs = (t: Theme) =>
  `<defs><linearGradient id="ground" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.ground[0]}"/><stop offset="0.5" stop-color="${t.ground[1]}"/><stop offset="1" stop-color="${t.ground[2]}"/></linearGradient>` +
  `<linearGradient id="pane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${t.pane * 1.25}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="${t.pane * 0.55}"/></linearGradient>` +
  `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity="0.42"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0.04"/></linearGradient></defs>`;

/** Işığın geldiği yandaki parıltı ve oradan sönerek dolanan kenar. Ölçüler zeminin katıdır, her boyda aynıdır */
function shine({ side, rim, glow, power }: Light, w: number, h: number): string {
  const [x, y] = [Math.sin((side * Math.PI) / 180) / 2, -Math.cos((side * Math.PI) / 180) / 2];
  const stops = (color: string, ...list: [number, number][]) => list.map(([at, o]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${n(o * power)}"/>`).join('');
  return (
    `<defs><radialGradient id="isik" cx="0" cy="0" r="1" gradientTransform="translate(${n(0.5 + x)} ${n(0.5 + y)}) scale(0.8 1.15)">${stops(glow, [0, 0.5], [0.3, 0.38], [0.6, 0.17], [0.8, 0.06], [1, 0])}</radialGradient>` +
    `<linearGradient id="kenar" x1="${n(0.5 - x)}" y1="${n(0.5 - y)}" x2="${n(0.5 + x)}" y2="${n(0.5 + y)}">${stops(rim, [0, 0], [0.25, 0.05], [0.5, 0.22], [0.75, 0.53], [1, 0.95])}</linearGradient></defs>` +
    box(0, 0, w, h, 24, 'url(#isik)') + box(0.5, 0.5, w - 1, h - 1, 23.5, 'none', 'stroke="url(#kenar)" stroke-width="1"')
  );
}

/** 3 kat büyük çizilir, telefonda keskin kalsın */
export const sheet = (t: Theme, w: number, h: number, body: string, ground = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}">${defs(t)}` +
  (ground && t.opacity ? box(0, 0, w, h, 24, 'url(#ground)', `fill-opacity="${t.opacity}"`) + box(0.5, 0.5, w - 1, h - 1, 23.5, 'none', `stroke="#FFFFFF" stroke-opacity="${t.opacity < 1 ? 0.2 : 0.08}" stroke-width="1"`) + (light ? shine(light, w, h) : '') : '') +
  body +
  '</svg>';

export const path = (d: string, color: string, width = 2, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** Açı: 0 yukarı, saat yönünde */
export const polar = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
export function arc(cx: number, cy: number, r: number, from: number, to: number, color: string, width: number, more = ''): string {
  if (to - from >= 359.9) return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${color}" stroke-width="${n(width)}" ${more}/>`;
  if (to - from < 0.5) return '';
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  return path(`M${n(x1)} ${n(y1)}A${n(r)} ${n(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${n(x2)} ${n(y2)}`, color, width, more);
}
export const track = (cx: number, cy: number, r: number, width: number) => arc(cx, cy, r, 0, 360, '#FFFFFF', width, 'stroke-opacity="0.14"');
