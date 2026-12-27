import type { Drawing } from './drawings';
import { box, mix, n, sheet } from './svg';
import type { Theme } from './themes';

/** Yüzeyin bir tepesi ve bir çukuru w genişliğinde; x'ten başlar, end'e kadar sürer */
const crest = (x: number, end: number, w: number, high: number): number[][] => {
  const all: number[][] = [[x, 0]];
  // Sinüse çok yakın eğri: denetim noktaları çeyrek boyun yüzde 36'sında
  for (let up = -1; x < end; x += w / 2, up = -up) all.push([x + w * 0.18, up * high * 1.36, x + w * 0.32, up * high * 1.36, x + w / 2, 0]);
  return all;
};
const waves = (W: number) => [
  { length: W * 0.74, high: 4.6, up: 2.5, alpha: 0.24 },
  { length: W * 0.96, high: 5.4, up: 0, alpha: 0.4 },
];
const depthOf = (H: number, part: number) => (part >= 1 ? -14 : H * (1 - part));

/** Duran su; taşanı kesmek çağırana kalır. thick: ne kadar koyu */
export function pool(W: number, H: number, part: number, color: string, thick = 1): string {
  const y = depthOf(H, part);
  return waves(W).map(({ length, high, up, alpha }) => {
    const [first, ...rest] = crest(-length * 0.2, W, length, high);
    return `<path transform="translate(0 ${n(y - up)})" d="M${first.map(n).join(' ')}${rest.map(p => 'C' + p.map(n).join(' ')).join('')}L${n(W + length)} ${n(H - y + 20)}L${n(-length)} ${n(H - y + 20)}Z" fill="${color}" fill-opacity="${n(alpha * thick)}"/>`;
  }).join('');
}
/** Kartın durağan suyu: uygulamadaki örnek ve hareket kapalıyken */
export const still = (W: number, H: number, part: number, color: string, r: number): string =>
  `<defs><clipPath id="su">${box(0, 0, W, H, r, '#FFFFFF')}</clipPath></defs><g clip-path="url(#su)">${pool(W, H, part, color)}</g>`;

/** Telefonda duran suyun iki yuvarlağı (yamadaki addLiquid), 440 dp'lik kareler: köşe yarıçapı, dönüklüğü, yüzeyin ne kadar altında durduğu, saydamlığı */
const ROUNDS = [[176, 76.5, 4, 0.24], [184.8, 13.5, 8, 0.4]];
const stretch = (W: number) => Math.max(1, W / (440 * 0.38));
/** Öndeki yuvarlağın üst kenarı, soldan sağa, dp */
function brim(W: number, y: number): number[][] {
  const [r, turn, down] = ROUNDS[1];
  const [a, c, s] = [220 - r, Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return Array.from({ length: 41 }, (_, i) => {
    const q = ((-170 + i * 4 - turn) * Math.PI) / 180;
    const [px, py] = [Math.sign(Math.cos(q)) * a + r * Math.cos(q), Math.sign(Math.sin(q)) * a + r * Math.sin(q)];
    return [W / 2 + stretch(W) * (px * c - py * s), y + down + 220 + px * s + py * c];
  });
}
/** Soluk rengin canlısı: griden uzaklaşır, zaten canlı olan değişmez. light: aydınlığının katı */
function vivid(color: string, light = 1): string {
  const q = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  const mean = (q[0] + q[1] + q[2]) / 3;
  const k = Math.max(1, Math.min(2.3, 62 / (Math.max(...q) - Math.min(...q) || 1)));
  return '#' + q.map(v => Math.round(Math.max(0, Math.min(255, mean * light + (v - mean) * k))).toString(16).padStart(2, '0')).join('');
}
/**
 * Parlak su. Telefondaki suyun iki katı da saydamdır ve tek renktir (yamadaki addLiquid): aydınlığı altındaki zeminden gelir (under). O ışık yüzeyde yoktur,
 * derine indikçe artar: su çalkalanırken yerinde durduğu görülmesin. Tepedeki parıltı da kenarlara doğru söner: su ortasından döner, orada çizgiden az ayrılır.
 * clips: duran suyun üstü (hava) ve içi (icinde); yazı ikisinde ayrı renktedir. k: çizimin bir birimi kaç dp. deep: aynı suyun derin ve koyusu, üstünde açık yazı okunur.
 */
export function shiny(t: Theme, W: number, H: number, part: number, base: string, k: number, deep = false) {
  const y = depthOf(H, part);
  const tone = vivid(base, deep ? 0.42 : 1);
  const [color, light] = deep ? [tone, tone] : [mix(tone, '#FFFFFF', 0.5), mix(tone, '#FFFFFF', 0.12)];
  const long = Math.max(H - y, 64);
  const stop = (at: number, c: string, o: number) => `<stop offset="${n(Math.min(1, at / long))}" stop-color="${c}" stop-opacity="${o}"/>`;
  const line = (q: number) => brim(W, y).map(([a, b], i) => `${i ? 'L' : 'M'}${n(a / q)} ${n(b / q)}`).join('');
  const under = part > 0 ? `<defs><linearGradient id="isilti" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y)}" x2="0" y2="${n(y + long)}">${stop(0, light, 0)}${stop(9, light, 0.42)}${stop(26, light, 0.8)}${stop(long, mix(tone, t.ground[0], 0.36), 0.94)}</linearGradient><linearGradient id="parilti" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n(W)}" y2="0">${[[0.04, 0], [0.28, 0.95], [0.52, 0.95], [0.86, 0]].map(([at, o]) => `<stop offset="${at}" stop-color="#FFFFFF" stop-opacity="${o}"/>`).join('')}</linearGradient><clipPath id="kart">${box(0, 0, W, H, 24, '#FFFFFF')}</clipPath></defs><path clip-path="url(#kart)" d="${line(1)}V${n(H + 9)}H-900Z" fill="url(#isilti)"/><path clip-path="url(#kart)" d="${line(1)}" fill="none" stroke="url(#parilti)" stroke-width="2.2"/>` : '';
  const rounds = ROUNDS.map(([r, turn, down, o]) => `<rect x="-220" y="-220" width="440" height="440" rx="${r}" ry="${r}" transform="translate(${n(W / 2)} ${n(y + down + 220)}) scale(${n(stretch(W))} 1) rotate(${turn})" fill="${color}" fill-opacity="${o}"/>`).join('');
  return {
    color,
    under,
    clips: `<defs><clipPath id="hava"><path d="${line(k)}V-40H${n(-900 / k)}Z"/></clipPath><clipPath id="icinde"><path d="${line(k)}V${n(H / k + 40)}H${n(-900 / k)}Z"/></clipPath></defs>`,
    /** Oynamadığı yerde aynı suyun çizimi */
    still: part <= 0 ? '' : `<g transform="scale(${n(1 / k)})"><defs><clipPath id="su">${box(0, 0, W, H, 24, '#FFFFFF')}</clipPath></defs><g clip-path="url(#su)">${under}${rounds}</g></g>`,
  };
}

/**
 * Oynayan su: yüzeyi Android'in kendi döndürdüğü iki yuvarlaktır (yamadaki addLiquid), eğime Slosh.kt uydurur.
 * d: zemini çizilmemiş widget. rise: bardak eklendiyse kaç birim aşağıdan yükseleceği. under: suyun altında, zeminde duran.
 */
export function flow(d: Drawing, t: Theme, W: number, H: number, part: number, rise: number, color: string, under = ''): Drawing {
  return { ...d, natives: [{ action: 'LIQUID', x: 0, y: 0, w: W, h: H, data: { ground: sheet(t, W, H, under), y: depthOf(H, part), rise: depthOf(H, part - rise) - depthOf(H, part), color } }, ...(d.natives ?? [])] };
}
