import type { Drawing } from './drawings';
import { ON_GLASS, taken, type Box } from './saklan';
import { fallOf, rnd } from './scenes';
import type { State } from './store';
import { box, mix, n } from './svg';
import { themeOf } from './themes';
import { HOUR, nowOf, type Weather } from './weather';

/**
 * Camda hava: yağmurda damla, sıfırın altında köşelerden büyüyen buz, karda kenarda biriken kar, siste buğu. Kuru ve ılık günde cam olduğu gibidir.
 * Çizimin en üstüne eklenir ama yazının, düğmenin, simgenin ve Android'in parçalarının yerini bilir: hiçbirinin önüne gelmez.
 */
export type Glass = { wet: number; frost: number; snow: number; fog: number };

/** O saatin havası camda ne bırakır, 0-1. Bırakmıyorsa, tahmin yoksa ya da bayatsa null */
export function glassOf(w: Weather | null, now: number): Glass | null {
  const hour = nowOf(w, now);
  // Uzak tahmin üç saatte birdir
  if (!hour || now - hour.at > 4 * HOUR) return null;
  const { code, temp } = hour;
  const falls = fallOf(code);
  const hard = [51, 56, 61, 66, 71, 77, 80, 85].includes(code) ? 0.5 : [53, 63, 73, 81].includes(code) ? 0.75 : 1;
  const [wet, snow] = falls === 'Kar' ? [0, hard] : [falls ? hard : 0, 0];
  // Yağış varken buz çizilmez: cam tek şey söyler
  const frost = temp < 0 && !falls ? Math.min(1, 0.3 - temp * 0.07) : 0;
  const fog = code === 45 || code === 48 ? 1 : 0;
  return wet || snow || frost || fog ? { wet, snow, frost, fog } : null;
}

/** Camda ne göründüğü, miktarı değil: değişince bütün widget'lar birlikte çizilir */
export const seenOn = (w: Weather | null, now: number) => Object.values(glassOf(w, now) ?? {}).map(v => v > 0).join();

/** Çizilecek cam. all: dolu yerler, rand: widget'ın kendi deseni */
type Pane = { W: number; H: number; all: Box[]; rand: (i: number, v: number) => number };
/** side: yanlarda bırakılan pay */
const free = (all: Box[], x: number, y: number, r: number, side = 0) => all.every(([l, t, q, b]) => x + r + side < l || x - r - side > q || y + r < t || y - r > b);
const use = (id: string, x: number, y: number, more: string) => `<use xlink:href="#${id}" transform="translate(${n(x)} ${n(y)}) ${more}"/>`;

/** Tüyün ucu bu kadar kıvrılır, boyunun katı */
const BEND = 0.11;
/** Omurganın neresinde ne kadar geniş, boyunun katı */
const WIDTHS = [[0.32, 0.36], [0.12, 0.1], [0.5, 0.29], [0.7, 0.18], [0.9, 0.07], [1, 0.02]];
/** Buz tüyü, 100 birim uzun: omurga, altmış derecelik dallar, dallarda kılçıklar. Bir kez yazılır, <use> ile çoğalır: her tüy ayrı çizilince buz on kat ağırdı */
function fern(): string {
  let twigs = '';
  const line = (x: number, y: number, a: number, long: number) => [x, y, Math.cos(a) * long, Math.sin(a) * long].map(v => Math.round(v * 10) / 10);
  const put = ([x, y, dx, dy]: number[]) => { twigs += `M${x} ${y}l${dx} ${dy}`; };
  for (let i = 1; i < 12; i++) {
    const q = i / 12.4;
    const lean = 2 * BEND * q;
    for (const side of [-1, 1]) {
      const long = 44 * (1 - q) ** 0.9 * (0.6 + 0.55 * rnd(i, 3 + side));
      const twig = line(100 * q, 100 * BEND * q * q, lean + side * 1.03, long);
      put(twig);
      const [x, y, dx, dy] = twig;
      if (long > 8) for (const p of long > 20 ? [0.3, 0.52, 0.74] : [0.4, 0.7]) for (const a of [lean, lean + side * 2.06]) put(line(x + dx * p, y + dy * p, a, long * 0.32 * (1.1 - p)));
    }
  }
  return `<path d="M0 0Q50 0 100 ${100 * BEND}" stroke-width="1.7"/><path d="${twigs}" stroke-width="1.05" stroke-opacity="0.72"/>`;
}
let feather = '';

function frosted({ W, H, all, rand }: Pane, power: number): string {
  feather ||= fern();
  let art = `<defs><g id="cam_tuy" fill="none" stroke="#F1F9FC" stroke-linecap="round">${feather}</g><radialGradient id="cam_kiragi" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#EAF6FA" stop-opacity="0.42"/><stop offset="0.5" stop-color="#EAF6FA" stop-opacity="0.14"/><stop offset="1" stop-color="#EAF6FA" stop-opacity="0"/></radialGradient></defs>`;
  // Küçük kartta ince kalır; telefon boyu daha bildirmediyse kart 40 dp'dir, sıfıra bölünmesin
  const reach = (Math.max(60, Math.sqrt(W * H)) - 40) * 0.22 * (0.6 + 0.65 * power);
  /** Hangi çaprazın iki köşesi büyük */
  const main = rand(0, 90) < 0.5;
  [[0, H], [W, 0], [W, H], [0, 0]].forEach(([cx, cy], c) => {
    const R = reach * (c < 2 === main ? 1 : 0.6);
    const [ix, iy] = [cx ? -1 : 1, cy ? -1 : 1];
    const near = all.filter(([l, t, q, b]) => (cx ? W - q : l) < R * 1.35 + 60 && (cy ? H - b : t) < R * 1.1 + 60);
    // Tüylerin altındaki pus, ilk yazıya varınca sönmüş olur
    const haze = Math.min(1, ...near.map(([l, t, q, b]) => 1.6 * Math.hypot((cx ? W - q : l) / (R * 1.5), (cy ? H - b : t) / (R * 1.1))));
    art += `<ellipse cx="${cx}" cy="${cy}" rx="${n(R * 1.5 * haze)}" ry="${n(R * 1.1 * haze)}" fill="url(#cam_kiragi)"/>`;
    const many = Math.round(4 + R / 8);
    for (let i = 0; i < many; i++) {
      const k = (v: number) => rand(i, c * 10 + v);
      const along = (i / many) * R * 1.35;
      const flat = i % 2 === 0;
      const [x, y] = flat ? [cx + ix * along, cy] : [cx, cy + iy * along * 0.8];
      // Kenardan içeri, köşeden uzağa bakar
      const lean = i ? 0.56 + k(1) * 0.63 : 0.79;
      const [dx, dy] = flat ? [ix * Math.cos(lean), iy * Math.sin(lean)] : [ix * Math.sin(lean), iy * Math.cos(lean)];
      const flip = k(3) < 0.5 ? -1 : 1;
      let long = Math.min(54, R * (1 - along / (R * 1.9)) + 5) * (0.75 + 0.45 * k(2));
      // Yer yoksa küçülür, hiç yoksa çizilmez
      while (long > 7 && !WIDTHS.every(([q, w]) => free(near, x + (dx * q - dy * flip * BEND * q * q) * long, y + (dy * q + dx * flip * BEND * q * q) * long, 1 + long * w))) long *= 0.75;
      if (long > 7) art += use('cam_tuy', x, y, `rotate(${n((Math.atan2(dy, dx) * 180) / Math.PI)}) scale(${n(long / 100)} ${n((flip * long) / 100)})`);
    }
  });
  return art;
}

function rained({ W, H, all, rand }: Pane, power: number, dark: string, hour: number): string {
  // Damla mercektir: üstü koyu, altı aydınlık, sol üstünde parıltı
  let art =
    `<defs><linearGradient id="cam_mercek" x1="0.35" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="${dark}" stop-opacity="0.5"/><stop offset="0.45" stop-color="#DDEFF3" stop-opacity="0.12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.7"/></linearGradient><linearGradient id="cam_iz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.3"/></linearGradient>` +
    '<g id="cam_damla"><ellipse rx="1" ry="1.12" fill="url(#cam_mercek)"/><ellipse cx="-0.3" cy="-0.44" rx="0.27" ry="0.2" fill="#FFFFFF" fill-opacity="0.95"/></g>' +
    `<g id="cam_akan"><path d="M0.1 -13C0.5 -10.5 -0.4 -8.5 0 -6S0.35 -2.5 0.62 0H-0.62C-0.3 -2.5 -0.45 -4 -0.3 -6S-0.6 -10.5 0.1 -13Z" fill="url(#cam_iz)"/>${use('cam_damla', -0.1, -9.4, 'scale(0.36)')}${use('cam_damla', 0.1, -5.2, 'scale(0.28)')}${use('cam_damla', 0, 0, 'scale(1)')}</g></defs>`;
  const laid: [number, number, number][] = [];
  const area = (W * H) / 1000;
  // Damlalar saatte bir yer değiştirir
  const k = (i: number, v: number) => rand(i, hour * 10 + v);
  // Süzülenler, arkalarında iz
  for (let i = 0; i < Math.min(4, area * 0.06 * power); i++) {
    const [x, y, r] = [8 + k(i, 1) * (W - 16), H * (0.35 + 0.55 * k(i, 2)), 2.6 + k(i, 3)];
    if (![0, 4, 7, 11].every(q => free(all, x, y - q * r, r + 2, 4))) continue;
    laid.push([x, y, r], [x, y - 5 * r, r], [x, y - 9 * r, r]);
    art += use('cam_akan', x, y, `scale(${n(r)})`);
  }
  for (let i = 0; i < Math.min(100, area * (0.4 + 0.9 * power)); i++) {
    const [x, y, r] = [k(i, 4) * W, k(i, 5) * H, i < Math.min(30, area * 0.35) ? 1.7 + k(i, 6) * 1.6 : 0.8 + k(i, 6) * 0.8];
    // Rakamın yanındaki küçük damla nokta gibi okunurdu: yanlarda geniş pay
    if (!free(all, x, y, r + 3, 10) || laid.some(([a, b, q]) => Math.hypot(a - x, b - y) < q + r + 1.2)) continue;
    laid.push([x, y, r]);
    art += use('cam_damla', x, y, `scale(${n(r)})`);
  }
  return art;
}

function snowed({ W, H, all, rand }: Pane, power: number, hour: number): string {
  const big = (Math.sqrt(W * H) / 200) * (0.6 + 0.4 * power);
  /** Kenar boyunca yumuşak bir çizgi. high: kalınlığı, at soldan sağa 0-1; yazıya varınca incelir */
  const lay = (x0: number, up: boolean, high: (at: number, i: number) => number) => {
    const steps = Math.round((W - 2 * x0) / 17);
    const w = (W - 2 * x0) / steps;
    const x = (i: number) => n(x0 + i * w);
    const y = Array.from({ length: steps + 1 }, (_, i) => {
      const room = Math.min(...all.map(([l, t, q, b]) => (q < x0 + (i - 1) * w || l > x0 + (i + 1) * w ? H : up ? t : H - b))) - 1.5;
      return n(Math.abs((up ? 0 : H) - Math.max(0, Math.min(room, high(i / steps, i)))));
    });
    const edge = up ? 0 : H;
    return `M${x(0)} ${edge}V${y[0]}${y.slice(1).map((v, i) => `C${x(i + 0.45)} ${y[i]} ${x(i + 0.55)} ${v} ${x(i + 1)} ${v}`).join('')}V${edge}Z`;
  };
  // Üstte ince bir şapka, altta köşelere doğru yükselen iki kat yığın
  const cap = lay(10, true, (at, i) => 3 + (at % 1 ? (1.5 + 5 * rand(i, 91)) * big : 0));
  const pile = (v: number, low: number, side: number, wave: number) => lay(0, false, (at, i) => (low + side * (0.4 + 0.6 * rand(at < 0.5 ? 1 : 2, 92)) * Math.abs(2 * at - 1) ** 2.2 + wave * rand(i, v)) * big);
  let art =
    '<defs><linearGradient id="cam_kar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D3E3EA"/></linearGradient></defs>' +
    `<path transform="translate(0 1.4)" d="${cap}" fill="#0B2126" fill-opacity="0.28"/><path d="${cap}" fill="url(#cam_kar)"/><path d="${pile(93, 5, 17, 6)}" fill="#EAF4F8" fill-opacity="0.38"/><path d="${pile(94, 2.5, 13, 4)}" fill="url(#cam_kar)"/>`;
  for (let i = 0; i < ((W * H) / 2000) * power; i++) {
    const [x, y, r] = [rand(i, hour * 10 + 7) * W, 12 + rand(i, hour * 10 + 8) * (H - 34), 0.7 + rand(i, 95) * 1.1];
    if (free(all, x, y, r + 5, 10)) art += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#FFFFFF" fill-opacity="0.8"/>`;
  }
  return art;
}

/** Ortası açık, kenarları buğulu: yazıların durduğu yerde ancak yüzde yedi, okunurluk düşmesin */
const FOG = `<defs><radialGradient id="cam_bugu" cx="0.5" cy="0.45" r="0.75">${[[0, 0.04], [0.72, 0.07], [1, 0.32]].map(([at, o]) => `<stop offset="${at}" stop-color="#EEF5F6" stop-opacity="${o}"/>`).join('')}</radialGradient></defs>`;

/** Kartın kendi camı (sheet, svg.ts). Zemini resim, manzara ya da duvar kâğıdı olanda yoktur */
const GROUND = 'rx="24" ry="24" fill="url(#ground)"';
/** Zemini cam olsa da havasını kendisi çizer: toprağına kar yağar */
const TREE = 'AgacWidget';

/** Havayı widget'ın camına ekler. Desen widget'ın adından ve saatten gelir: aynı havada her çizimde aynıdır */
export function onGlass(d: Drawing, s: Pick<State, 'weather' | 'theme'>, name: string, W: number, H: number, now: number): Drawing {
  const air = glassOf(s.weather, now);
  if (!air || name === TREE) return d;
  // Su oynarken cam onun altındaki parçadadır. Kartın tamamını tutan öteki parçalar resimdir: oda, uçuş haritası, oynatıcı
  const parts = d.natives ?? [];
  const water = parts.find(v => v.action === 'LIQUID');
  if (!(d.svg + (water?.data.ground ?? '')).includes(GROUND) || parts.some(v => v !== water && v.w * v.h > W * H * 0.97)) return d;
  const { boxes, discs, cover } = taken(d, W, H, 0);
  if (cover) return d;
  const all: Box[] = [
    ...boxes,
    ...discs.filter(c => !c.ring).map(({ x, y, r }): Box => [x - r * 0.88, y - r * 0.88, x + r * 0.88, y + r * 0.88]),
    ...parts.filter(v => v.action === 'ANALOG').map((v): Box => [v.x, v.y, v.x + v.w, v.y + v.h]),
  ];
  const seed = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 7);
  const pane: Pane = { W, H, all, rand: (i, v) => rnd(i, seed + v * 1.37) };
  const hour = Math.floor(now / HOUR) % 24;
  // Küçük yerde bütün çizim küçülür (shrink, drawings.ts): köşesi de
  const k = Number(/viewBox="0 0 ([\d.]+)/.exec(d.svg)?.[1] ?? W) / W;
  const corners = (fill: string) => box(0, 0, W, H, 24 / k, fill);
  // Kesilerek boyanan yavaştır: buğu kendi köşesiyle çizilir, dışarıda kalır
  const mist = air.fog ? FOG + corners('url(#cam_bugu)') : '';
  const art =
    (air.frost ? frosted(pane, air.frost) : '') +
    (air.wet ? rained(pane, air.wet, mix(themeOf(s.theme).ground[2], '#000000', 0.35), hour) : '') +
    (air.snow ? snowed(pane, air.snow, hour) : '');
  // Biletin (bilet-is.ts) ve asılı etiketin (etiket.ts) biçimi kendi kesiğidir: deliklerine kar dolmaz
  const shape = /<clipPath id="(bilet|askili)">/.exec(d.svg)?.[1];
  const cut = art && (shape ? art : `<defs><clipPath id="cam_kose">${corners('#FFFFFF')}</clipPath></defs><g clip-path="url(#cam_kose)">${art}</g>`);
  const glass = shape ? `<g clip-path="url(#${shape})">${mist}${cut}</g>` : mist + cut;
  const end = d.svg.lastIndexOf('</svg>');
  return { ...d, svg: `${d.svg.slice(0, end)}${ON_GLASS} transform="scale(${k.toFixed(4)})">${glass}</g></svg>` };
}
