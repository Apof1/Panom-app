/**
 * Cam kenarı: odak uçuşunda uçağın penceresinden görünen. O saatin gerçek göğü, güneşi, ayı ve yıldızları; altında bulut denizi, kanat.
 * Her parça ayrı bir resimdir ve üst üste konur (src/ui/pencere.tsx): gök durur, bulut katmanları ayrı hızda kayar, duvar oval deliğiyle
 * hepsinin üstüne tek hazır resim olarak iner. Oynayan hiçbir şey yuvarlak köşeyle kesilmez.
 */
import { moon } from './panels';
import { rnd } from './scenes';
import { moonAngle, moonSeen, sunSeen } from './sky';
import type { State } from './store';
import { mix, n } from './svg';
import { themeOf } from './themes';
import { figures, starry } from './yildiz';

export type Win = { x: number; y: number; w: number; h: number; r: number };
/** Pencerenin ekrandaki yeri. wide: yan yatmış telefonda (Masa saati) sağda, yazılar solunda */
export function windowOf(W: number, H: number, top: number, wide = false): Win {
  if (wide) {
    const h = H * 0.8;
    const w = Math.min(W * 0.56, h * 1.5);
    return { x: W - w - H * 0.12, y: H * 0.1, w, h, r: h * 0.44 };
  }
  const w = Math.min(W * 0.7, (H - top) * 0.33, 300);
  // Altında dakikaya, şehre ve bir satıra yer kalır
  return { x: (W - w) / 2, y: top + Math.max(24, (H - top - w * 1.4 - 190) * 0.5), w, h: w * 1.4, r: w * 0.45 };
}

/** Bulut denizinin üstü, pencerenin boyunun katı */
export const DECK = 0.6;
/** Uçuşun neresinde ne kadar yüksekte: ilk onda birde bulutların içinden çıkar, son onda birde içine iner. 0 içinde, 1 üstünde */
export function climbOf(part: number): number {
  'worklet';
  const k = Math.max(0, Math.min(1, part / 0.1, (1 - part) / 0.1));
  return k * k * (3 - 2 * k);
}
/** Tırmanırken bulut denizi pencerenin boyunun bu kadar katı yukarıdan iner */
export const LIFT = 0.4;
/** Tırmanışın görünüşü: bulut denizi ne kadar yukarıda (-1 pencerenin üstünde, 0 yerinde), camı kaplayan parlak pus, yanından geçen iri bulutlar (0-1) */
export function poseOf(part: number): [number, number, number] {
  'worklet';
  const c = climbOf(part);
  const mist = Math.max(0, Math.min(1, (0.5 - c) / 0.45));
  const past = Math.max(0, Math.min(1, (0.8 - c) / 0.4));
  return [c - 1, mist * mist * (3 - 2 * mist), Math.min(1, c * 7) * past];
}

const part = (v: number) => Math.max(0, Math.min(1, v));
/**
 * Güneşin yüksekliğine göre renkler: göğün üstü, ortası, ufku; bulutun kendisi, gölgesi, ışık alan yanı.
 * Batarken mavi ile bakır arasına mor girmez: orta kuşak soluk yeşil-gridir, gölgeler sıcak gridir.
 */
const KEYS: [number, ...string[]][] = [
  [-14, '#050B19', '#0A152C', '#13233F', '#1B273E', '#0D1626', '#34445F'],
  [-9, '#07132A', '#102645', '#284862', '#26354B', '#131E31', '#586A84'],
  [-4, '#0B2145', '#2F5268', '#DC8344', '#5F6C78', '#36434F', '#F09A66'],
  [-0.5, '#12305A', '#7B978F', '#F4914F', '#DDB497', '#8F7F78', '#FFBE85'],
  [1.5, '#194072', '#A4B49B', '#F8AA62', '#F2D2B3', '#A79388', '#FFD8A2'],
  [6, '#22588E', '#C6D0B2', '#F9CC8C', '#F8E6CE', '#B5ADA4', '#FFF1D2'],
  [12, '#2A6CA6', '#A6CDD1', '#F4E3C0', '#F6F1E8', '#B2BFCA', '#FFFCF2'],
  [25, '#2B76B0', '#8DC3D6', '#DCEDF0', '#F2F6FA', '#A7BCD0', '#FFFFFF'],
  [45, '#2473B4', '#7CB8D8', '#D1E8F2', '#F2F6FA', '#A7BCD0', '#FFFFFF'],
];
function tonesAt(alt: number): string[] {
  const i = KEYS.findIndex(([a]) => a > alt);
  if (i === 0) return KEYS[0].slice(1) as string[];
  const [a, b] = i < 0 ? [KEYS[KEYS.length - 1], KEYS[KEYS.length - 1]] : [KEYS[i - 1], KEYS[i]];
  const k = a === b ? 0 : (alt - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((c, j) => mix(c as string, b[j + 1] as string, k));
}
/** O anın ışığı. night, warm: 0-1 gece ve gün batımı; sun, moon: pencerenin içindeki yerleri (0-1), görünmüyorsa boş; side: ışığın geldiği yan */
export function lightAt(s: State, now: number) {
  const { lat, lon } = s.place;
  const sun = sunSeen(now, lat, lon);
  const luna = moonSeen(now, lat, lon);
  const night = part((-3 - sun.alt) / 8);
  const warm = part(1 - Math.abs(sun.alt - 1) / 11);
  const spot = (q: { alt: number; ha: number }): [number, number] => [0.5 + Math.max(-0.33, Math.min(0.33, q.ha / 110)), Math.max(0.1, DECK * (1 - q.alt / 58))];
  const moon = night > 0.15 && luna.alt > 3 ? spot(luna) : null;
  const [top, mid, low, base, shade, lit0] = tonesAt(sun.alt);
  // Ay varsa bulutların kenarı gümüşlenir; yoksa yalnız yıldız ışığı
  const lit = moon ? mix(lit0, '#A9BBD6', night * 0.7) : lit0;
  const at = sun.alt > -2 ? spot(sun) : null;
  return { alt: sun.alt, night, warm, top, mid, low, base, shade, lit, tint: lit, sun: at, moon, side: (at ?? moon ?? [0.3])[0] < 0.5 ? -1 : 1 };
}
type Light = ReturnType<typeof lightAt>;

const svg = (w: number, h: number, inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}">${inner}</svg>`;
const stops = (list: [number, string, number?][]) => list.map(([at, color, o = 1]) => `<stop offset="${n(at)}" stop-color="${color}" stop-opacity="${n(o)}"/>`).join('');
/** Ufuktaki pusun rengi: uzak bulutlar ona karışır */
const hazeOf = (l: Light) => mix(mix(l.low, l.base, 0.45), '#FFFFFF', 0.12 * (1 - l.night) * (1 - l.warm));

/** Gök: yukarıda koyu mavi, ufka doğru ılık bir kuşak; güneşin çevresinde geniş bir aydınlık. Güneş bulutların ardına gerçekten batar */
export function skyOf(s: State, now: number, w: number, h: number): string {
  const l = lightAt(s, now);
  const band = mix(mix(l.mid, l.low, 0.6), '#FFD48A', l.warm * 0.3);
  const glow = mix(mix('#FFFFFF', '#FFE7B4', Math.min(1, l.warm * 3)), '#FF9E58', l.warm * 0.75);
  let q =
    `<defs><linearGradient id="gok" x1="0" y1="0" x2="0" y2="1">${stops([[0, l.top], [DECK * 0.52, l.mid], [DECK * 0.82, band], [DECK, l.low], [1, l.low]])}</linearGradient>` +
    `<radialGradient id="hale" cx="0.5" cy="0.5" r="0.5">${stops([[0, '#FFF8E2', 0.9], [0.07, '#FFF3D0', 0.75], [0.14, mix('#FFF0C8', glow, 0.5), 0.42], [0.5, glow, 0.16 + 0.1 * l.warm], [1, glow, 0]])}</radialGradient>` +
    `<radialGradient id="kizil" cx="0.5" cy="0.5" r="0.5">${stops([[0, mix(glow, '#FFD9A0', 0.4), 0.85], [0.5, glow, 0.35], [1, glow, 0]])}</radialGradient></defs><rect width="${n(w)}" height="${n(h)}" fill="url(#gok)"/>`;
  if (l.night > 0.05) {
    const slot = Math.floor(now / 300000) * 300000;
    const k = Math.sqrt(((w / 110) * (h * DECK)) / 58);
    q += starry(figures(slot, s.place.lat, s.place.lon, v => [w * (0.5 + v.ha / 110), h * DECK * (1 - v.alt / 58)], k), w, k, l.night, () => 0.6);
    // Yükseklerde gök daha kalabalıktır: adı olmayan sönük yıldızlar; ay yokken daha çok görünür
    const many = l.moon ? 46 : 90;
    for (let i = 0; i < many; i++) q += `<circle cx="${n(rnd(i, 71) * w)}" cy="${n(rnd(i, 72) * h * DECK)}" r="${n(0.35 + rnd(i, 73) * 0.6)}" fill="#FFFFFF" fill-opacity="${n(l.night * (0.12 + rnd(i, 74) * (l.moon ? 0.3 : 0.5)))}"/>`;
  }
  // Batarken ve battıktan sonra ufuk boyunca yayılan kızıllık
  const [gx, deck] = [(l.sun ?? [0.5 + 0.33 * l.side])[0] * w, h * DECK];
  const ember = l.warm * (l.sun ? 0.7 : 1) * (1 - l.night * 0.4);
  if (ember > 0.03) q += `<ellipse cx="${n(gx)}" cy="${n(deck)}" rx="${n(w * 1.1)}" ry="${n(h * (0.1 + 0.08 * l.warm))}" fill="url(#kizil)" fill-opacity="${n(ember)}"/>`;
  if (l.sun) {
    const [x, y] = [l.sun[0] * w, l.sun[1] * h];
    // Aydınlık yana yayılır, tepeye çıkmaz: mavinin üstüne binen turuncu griye döner
    const r = w * (0.62 + 0.5 * l.warm);
    q += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(Math.min(r, h * 0.34) * (1 - 0.3 * l.warm))}" fill="url(#hale)"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(unitOf({ w, h }) * 0.05)}" fill="${mix('#FFFEF4', '#FFEFC4', l.warm)}"/>`;
  }
  if (l.moon) {
    const [x, y] = [l.moon[0] * w, l.moon[1] * h];
    q += `<defs><radialGradient id="ayla" cx="0.5" cy="0.5" r="0.5">${stops([[0, '#C9D8EE', 0.22], [1, '#C9D8EE', 0]])}</radialGradient></defs><circle cx="${n(x)}" cy="${n(y)}" r="${n(w * 0.34)}" fill="url(#ayla)"/>` + moon(x, y, w * 0.045, moonAngle(now));
  }
  // Ufuktaki pus: bulutların bittiği yer belli olmaz
  const haze = hazeOf(l);
  q += `<defs><linearGradient id="pus" x1="0" y1="0" x2="0" y2="1">${stops([[0, haze, 0], [1, haze, 0.7]])}</linearGradient></defs><rect y="${n(h * (DECK - 0.08))}" width="${n(w)}" height="${n(h * 0.08)}" fill="url(#pus)"/><rect y="${n(deck)}" width="${n(w)}" height="${n(h - deck)}" fill="${haze}"/>`;
  return svg(w, h, q);
}

/**
 * Katmanlar uzaktan yakına: boyu (pencerenin ölçüsünün katı), üstünün yeri (boyunun katı, bulut denizinden aşağı), basıklığı, saniyede kaç piksel kaydığı.
 * Ufuktakiler küçük ve yassıdır, yakındakiler iri ve yumuşak kenarlıdır
 */
export const LAYERS = [
  { size: 0.028, at: -0.012, flat: 0.42, speed: 0.6 },
  { size: 0.06, at: 0.022, flat: 0.6, speed: 1.6 },
  { size: 0.12, at: 0.085, flat: 0.74, speed: 4 },
  { size: 0.25, at: 0.21, flat: 0.82, speed: 8 },
];
/** Pencerenin ölçüsü: yan yatmışken bulutlar ene göre büyümesin */
const unitOf = (win: { w: number; h: number }) => Math.min(win.w, win.h * 0.72);
/** Kayan şeridin eni: en sola kaydığında da camı doldurur, uçak yatarken kenarı görünmez */
export const reach = (span: number, win: Win) => span + Math.ceil(win.w) + 8;

/**
 * Bir bulut katmanı: span boyunda kendini tekrar eden şerit, camın eni kadar uzun. Her yığın üst üste binen birkaç yuvarlaktır;
 * önce gölge rengiyle, sonra güneşe doğru kaydırılıp kendi rengiyle, en üstte ışık alan sırtlarıyla çizilir: gölge yalnız güneşin öte yanında kalır
 */
export function cloudsOf(s: State, now: number, layer: number, win: Win, span: number): { xml: string; w: number; h: number; top: number } {
  const l = lightAt(s, now);
  const { size, at, flat } = LAYERS[layer];
  const deep = layer / (LAYERS.length - 1);
  const z = unitOf(win) * size;
  const haze = hazeOf(l);
  const far = (1 - deep) ** 1.5;
  const [base, shade, lit] = [mix(l.base, haze, far * 0.7), mix(l.shade, haze, far * 0.75), mix(l.lit, haze, far * 0.5)];
  const head = z * 1.7;
  const h = Math.ceil(head + win.h * (1 - DECK - at) + win.h * 0.66);
  const count = Math.max(3, Math.round(span / (z * 2.1)));
  // Yakındaki odak dışıdır: kenarı birkaç soluk halkayla yumuşar
  const soft = layer === LAYERS.length - 1 ? [1.16, 1.08, 1] : [1];
  let [dark, body, bright] = ['', '', ''];
  for (let i = 0; i < count; i++) {
    const seed = layer * 17 + i * 5;
    const cx = ((i + rnd(seed, 11) * 0.8) / count) * span;
    const r = z * (0.7 + rnd(seed, 13) * 0.6);
    const cy = head + rnd(seed, 15) * z * 0.3;
    /** Yığının yuvarlakları: ortadaki, iki yanı, tepeleri */
    const lumps: [number, number, number][] = [[0, 0, 1], [-0.95, 0.22, 0.66], [0.9, 0.18, 0.72], [0.3, -0.5, 0.62], [-0.4, -0.34, 0.54], [1.6, 0.34, 0.44], [-1.55, 0.36, 0.4]];
    // Şeride değmeyen tekrarlar çizilmez
    for (const x of [cx - span, cx, cx + span, cx + 2 * span].filter(v => v + 2.6 * r > 0 && v - 2.6 * r < reach(span, win)))
      lumps.forEach(([dx, dy, k], j) => {
        const [px, py, pr] = [x + (dx + (rnd(seed + j, 21) - 0.5) * 0.2) * r, cy + dy * r * flat, k * r * (0.9 + rnd(seed + j, 23) * 0.25)];
        const one = (ox: number, oy: number, q: number, o?: number) => `<ellipse cx="${n(px + ox * pr)}" cy="${n(py + oy * pr)}" rx="${n(pr * q)}" ry="${n(pr * q * flat)}"${o ? ` fill-opacity="${o}"` : ''}/>`;
        soft.forEach((grow, g) => {
          dark += one(-l.side * 0.05, 0.06, 1.03 * grow, g < soft.length - 1 ? 0.3 : undefined);
          body += one(l.side * 0.1, -0.07, 0.95 * grow, g < soft.length - 1 ? 0.3 : undefined);
        });
        if (j < 5) bright += one(l.side * 0.26, -0.22, 0.7, 0.45) + one(l.side * 0.32, -0.28, 0.46, 0.6);
      });
  }
  const w = reach(span, win);
  const floor = head + z * 0.2;
  const seen = win.h * (1 - DECK - at);
  const xml = svg(
    w,
    h,
    `<defs><linearGradient id="dip" gradientUnits="userSpaceOnUse" x1="0" y1="${n(floor)}" x2="0" y2="${n(floor + seen)}">${stops([[0, mix(base, shade, 0.12)], [1, mix(base, shade, 0.4)]])}</linearGradient></defs>` +
      `<g fill="${shade}">${dark}</g><rect y="${n(floor)}" width="${n(w)}" height="${n(h - floor)}" fill="url(#dip)"/><g fill="${base}">${body}</g><g fill="${lit}" opacity="${n((0.75 + 0.2 * l.warm - (l.moon ? 0.45 : 0.6) * l.night) * (l.sun || l.night > 0.5 ? 1 : far))}">${bright}</g>`,
  );
  return { xml, w, h, top: win.h * (DECK + at) - head };
}

/** Bulutun içindeyken camı kaplayan parlak pus: güneş ardında bir aydınlık olarak kalır */
export function mistOf(s: State, now: number, w: number, h: number): string {
  const l = lightAt(s, now);
  const [up, down] = [mix(l.base, l.lit, 0.55), mix(l.base, l.shade, 0.3)];
  const at = l.sun ?? l.moon;
  return svg(
    w,
    h,
    `<defs><linearGradient id="sis" x1="0" y1="0" x2="0" y2="1">${stops([[0, up], [1, down]])}</linearGradient><radialGradient id="ardi" cx="0.5" cy="0.5" r="0.5">${stops([[0, mix(l.lit, '#FFFFFF', 0.7 * (1 - l.night)), 0.95], [0.35, l.lit, 0.5], [1, l.lit, 0]])}</radialGradient></defs><rect width="${n(w)}" height="${n(h)}" fill="url(#sis)"/>` +
      (at ? `<circle cx="${n(at[0] * w)}" cy="${n(Math.min(at[1], 0.42) * h)}" r="${n(w * 0.8)}" fill="url(#ardi)" fill-opacity="${n(l.sun ? 1 : 0.5)}"/>` : ''),
  );
}
/** Bulutun içinden geçerken camın önünden akan iri, yumuşak yığınlar: onlar da span boyunda tekrar eder */
export function wispsOf(s: State, now: number, win: Win, span: number): string {
  const l = lightAt(s, now);
  const z = unitOf(win);
  let [dark, bright] = ['', ''];
  for (let i = 0; i < 7; i++) {
    const [cx, cy, r] = [((i + rnd(i, 81) * 0.7) / 7) * span, win.h * (0.12 + rnd(i, 83) * 0.8), z * (0.3 + rnd(i, 85) * 0.3)];
    // Halkalar sık ve soluk: aralarındaki basamak görünmez. Renk geçişi denendi, çizimi üç kat yavaşlatıyor
    for (const x of [cx - span, cx, cx + span, cx + 2 * span].filter(v => v + 2.72 * r > 0 && v - 2.72 * r < reach(span, win)))
      for (const [grow, o] of Array.from({ length: 15 }, (_, k) => [1.6 - k * 0.075, 0.03 + k * 0.003])) {
        const one = `<ellipse cx="${n(x)}" cy="${n(cy)}" rx="${n(r * 1.7 * grow)}" ry="${n(r * 0.62 * grow)}" fill-opacity="${o}"/>`;
        if (i % 3 === 2) dark += one;
        else bright += one;
      }
  }
  return svg(reach(span, win), win.h, `<g fill="${mix(l.lit, '#FFFFFF', 0.5 * (1 - l.night))}">${bright}</g><g fill="${mix(l.shade, l.base, 0.35)}">${dark}</g>`);
}

/** Kanadın köşeleri, pencerenin katı: kök üstü, kök altı, uç altı, kanatçığın tepesi (iki nokta), uç üstü. Yan yatan geniş pencerenin kendi kanadı vardır */
const WING = {
  tall: [[1.1, 0.74], [1.1, 0.96], [0.3, 0.662], [0.232, 0.556], [0.268, 0.552], [0.362, 0.634]],
  wide: [[1.06, 0.69], [1.06, 1.02], [0.515, 0.668], [0.468, 0.548], [0.492, 0.545], [0.558, 0.642]],
};
/** Çakan ışığın kanattaki yeri, pencerenin katı */
export const strobeOf = (wide: boolean): [number, number] => (wide ? [0.535, 0.652] : [0.33, 0.648]);
/** Kanat: pencerenin sağ altından uzağa. Bulutlardan ayrılsın diye altı soğuk ve koyu, ön kenarı ince bir parlaklık; bulutlara yumuşak gölgesi düşer. Ucunda yeşil seyir ışığı */
export function wingOf(s: State, now: number, w: number, h: number, wide = false): string {
  const l = lightAt(s, now);
  const day = 1 - l.night;
  // Buluttan bir ton koyu, biraz daha soğuk; batarken güneşin rengini alır
  const top = mix(mix(mix('#C5D0DA', l.lit, 0.3 + 0.3 * l.warm), '#3B4C63', l.night * 0.86), l.shade, 0.12);
  const under = mix(mix('#5F7388', l.shade, 0.3), '#141F30', l.night * 0.8);
  const edge = mix(mix('#FFFFFF', l.lit, 0.6), '#9FB3CC', l.night * 0.6);
  const [ru, rd, td, wa, wb, tu] = (wide ? WING.wide : WING.tall).map(([x, y]) => [x * w, y * h]);
  const P = ([x, y]: number[]) => `${n(x)} ${n(y)}`;
  const on = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const drop = h * 0.035;
  const shadow = (grow: number, o: number) => `<path d="M${P([rd[0], rd[1] + drop * (1 + grow)])}L${P([td[0] + w * 0.02, td[1] + drop * 0.5])}L${P([tu[0] + w * 0.02, tu[1] + drop * (0.4 - grow)])}L${P([ru[0], ru[1] + drop * (1.4 - grow)])}Z" fill="${mix(l.shade, '#0A1622', 0.5)}" fill-opacity="${n(o)}"/>`;
  // Arka kenar boyunca gölgede kalan şerit ve kanatçık çizgileri
  const [bu, bt] = [on(ru, rd, 0.62), on(tu, td, 0.55)];
  const flap = (k: number) => `<path d="M${P(on(on(tu, ru, k), on(td, rd, k), 0.58))}L${P(on(td, rd, k))}" fill="none" stroke="#0A1622" stroke-opacity="${n(0.22 + 0.1 * day)}" stroke-width="1"/>`;
  return svg(
    w,
    h,
    `<defs><linearGradient id="kanat" gradientUnits="userSpaceOnUse" x1="${n(rd[0])}" y1="${n(rd[1])}" x2="${n(tu[0])}" y2="${n(tu[1])}">${stops([[0, mix(top, under, 0.3)], [0.55, top], [1, mix(top, edge, 0.35)]])}</linearGradient></defs>` +
      shadow(0.5, 0.07 + 0.05 * day) +
      shadow(0, 0.1 + 0.08 * day) +
      `<path d="M${P(rd)}L${P(td)}L${P(wa)}L${P(wb)}L${P(tu)}L${P(ru)}Z" fill="url(#kanat)"/>` +
      `<path d="M${P(rd)}L${P(td)}L${P(bt)}L${P(bu)}Z" fill="${under}" fill-opacity="${n(0.5 + 0.2 * day)}"/>` +
      `<path d="M${P(td)}L${P(wa)}L${P(on(wa, wb, 0.4))}L${P(on(td, tu, 0.45))}Z" fill="${under}" fill-opacity="0.45"/>` +
      flap(0.3) +
      flap(0.52) +
      flap(0.76) +
      `<path d="M${P(wb)}L${P(tu)}L${P(ru)}" fill="none" stroke="${edge}" stroke-width="1.6" stroke-opacity="${n(0.55 + 0.4 * day)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="${n(wa[0] + w * 0.012)}" cy="${n(wa[1] + h * 0.002)}" r="${n(w * (wide ? 0.012 : 0.022))}" fill="#7CF0A0" fill-opacity="${n(0.06 + 0.12 * l.night)}"/><circle cx="${n(wa[0] + w * 0.012)}" cy="${n(wa[1] + h * 0.002)}" r="${n(Math.max(1.6, w * (wide ? 0.005 : 0.01)))}" fill="${mix('#FFFFFF', '#7CF0A0', 0.3 + 0.7 * l.night)}"/>`,
  );
}

const round = ({ x, y, w, h, r }: Win, grow = 0) => {
  const [a, b, c, d, q] = [x - grow, y - grow, x + w + grow, y + h + grow, r + grow];
  return `M${n(a + q)} ${n(b)}H${n(c - q)}A${n(q)} ${n(q)} 0 0 1 ${n(c)} ${n(b + q)}V${n(d - q)}A${n(q)} ${n(q)} 0 0 1 ${n(c - q)} ${n(d)}H${n(a + q)}A${n(q)} ${n(q)} 0 0 1 ${n(a)} ${n(d - q)}V${n(b + q)}A${n(q)} ${n(q)} 0 0 1 ${n(a + q)} ${n(b)}Z`;
};
/** Kabinin duvarı, ortasında pencerenin oval deliği: oynayanların üstüne tek resim olarak konur. Pencereden giren ışık duvara güneşin rengiyle vurur */
export function wallOf(s: State, now: number, W: number, H: number, win: Win): string {
  const l = lightAt(s, now);
  const t = themeOf(s.theme);
  // Yazı öğlen de okunsun: duvar hangi temada olursa olsun koyudur
  const wall = t.ground.map(c => mix(c, '#050D10', 0.38));
  const hole = round(win);
  const [cx, cy] = [win.x + win.w / 2, win.y + win.h / 2];
  const reach = Math.max(win.w, win.h) * 1.25;
  const power = 0.13 * (1 - l.night) + 0.07 * l.warm + 0.05;
  const rim = mix(wall[0], '#FFFFFF', 0.13);
  return svg(
    W,
    H,
    `<defs><linearGradient id="duvar" x1="0" y1="0" x2="1" y2="1">${stops([[0, wall[0]], [0.5, wall[1]], [1, wall[2]]])}</linearGradient>` +
      `<radialGradient id="vuran" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(reach)}">${stops([[0.3, l.tint, power], [0.62, l.tint, power * 0.3], [1, l.tint, 0]])}</radialGradient>` +
      `<linearGradient id="cerceve" x1="0" y1="0" x2="0.4" y2="1">${stops([[0, mix(rim, l.tint, 0.18)], [1, mix(wall[1], '#000000', 0.2)]])}</linearGradient></defs>` +
      `<path d="M0 0H${n(W)}V${n(H)}H0Z${hole}" fill="url(#duvar)" fill-rule="evenodd"/><path d="M0 0H${n(W)}V${n(H)}H0Z${hole}" fill="url(#vuran)" fill-rule="evenodd"/>` +
      // Çerçeve, iç contası ve camın kenarındaki ince parlaklık
      `<path d="${round(win, 15)}${hole}" fill="url(#cerceve)" fill-rule="evenodd"/><path d="${round(win, 15)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1.2"/>` +
      `<path d="${round(win, 5)}${hole}" fill="#02090B" fill-opacity="0.62" fill-rule="evenodd"/><path d="${round(win, 0.5)}" fill="none" stroke="${l.tint}" stroke-opacity="${n(0.2 + 0.25 * (1 - l.night))}" stroke-width="1.4"/>`,
  );
}

/** Perde: kaburgalı, altında tutacağı. Açıkken yalnız tutacağı pencerenin tepesinde görünür */
export function shadeOf(s: State, w: number, h: number): string {
  const t = themeOf(s.theme);
  const [a, b] = [mix(mix(t.ground[0], '#050D10', 0.3), '#FFFFFF', 0.16), mix(mix(t.ground[1], '#050D10', 0.3), '#FFFFFF', 0.1)];
  let ribs = '';
  for (let y = 10; y < h - LIP - 6; y += 11) ribs += `M0 ${y}H${n(w)}`;
  return svg(w, h, `<defs><linearGradient id="perde" x1="0" y1="0" x2="0" y2="1">${stops([[0, a], [1, b]])}</linearGradient></defs><rect width="${n(w)}" height="${n(h)}" fill="url(#perde)"/><path d="${ribs}" fill="none" stroke="#000000" stroke-opacity="0.14"/><rect y="${n(h - LIP)}" width="${n(w)}" height="${LIP}" fill="${mix(a, '#FFFFFF', 0.14)}"/><rect x="${n(w / 2 - 22)}" y="${n(h - LIP / 2 - 2)}" width="44" height="4" rx="2" fill="#FFFFFF" fill-opacity="0.6"/>`);
}
/** Perdenin açıkken görünen tutacağının boyu */
export const LIP = 14;

/** Camdaki yansıma: uçak hafifçe yattıkça camın üstünde gezer */
export const glintOf = (w: number, h: number, power = 1) =>
  svg(w, h, `<defs><linearGradient id="yansi" x1="0" y1="0" x2="1" y2="0">${stops([[0, '#FFFFFF', 0], [0.45, '#FFFFFF', 0.12 * power], [0.55, '#FFFFFF', 0.12 * power], [1, '#FFFFFF', 0]])}</linearGradient></defs><path d="M${n(w * 0.5)} 0H${n(w)}L${n(w * 0.5)} ${n(h)}H0Z" fill="url(#yansi)"/>`);
