import type { Pad } from './panels';
import { fill, n, path, text } from './svg';
import type { Theme } from './themes';
import { HEIGHTS, windAt, type Height, type Hour } from './weather';

/** Çorabın bir halkası üç knot'ta doğrulur, beşi birden 7,7 m/s'de: havaalanındaki de böyledir */
const RING = 1.543;
/** Direklerin boyu, en uzunun payı */
const LOW = [0.62, 0.81, 1];
/** Rüzgâr çorabı. x, y: ağzının direğe bağlandığı yer, L: halkanın boyu, fat: ağzının yarı eni */
function sock(x: number, y: number, L: number, fat: number, speed: number, line: string): string {
  const up = speed / RING;
  const fall = Array.from({ length: 5 }, (_, i) => 84 * Math.max(0, Math.min(1, (i + 1 - up) / 1.6)) ** 0.8 * (0.86 + 0.035 * i));
  // Halkaların birleştiği yerler ve oradaki eğim
  const joints: [number, number, number][] = [[x, y, fall[0] * 0.35]];
  fall.forEach((a, i) => {
    x += L * Math.cos((a * Math.PI) / 180);
    y += L * Math.sin((a * Math.PI) / 180);
    joints.push([x, y, i < 4 ? (a + fall[i + 1]) / 2 : a]);
  });
  const edge = (i: number, side: number) => {
    const [jx, jy, a] = joints[i];
    const [q, z] = [(a * Math.PI) / 180, fat * (1 - 0.1 * i) * side];
    return `${n(jx + Math.sin(q) * z)} ${n(jy - Math.cos(q) * z)}`;
  };
  return fall.map((_, i) => `<path d="M${edge(i, 1)}L${edge(i + 1, 1)}L${edge(i + 1, -1)}L${edge(i, -1)}Z" fill="${i % 2 ? '#FFFFFF' : '#FF8F5A'}" stroke="${line}" stroke-opacity="0.35" stroke-width="0.7" stroke-linejoin="round"/>`).join('');
}

/** Direk ve ucundaki çorap. y: direğin tepesi, thick: kalınlığı */
export const mast = (t: Theme, x: number, base: number, y: number, L: number, speed: number, thick = 2.4) =>
  path(`M${n(x)} ${n(base)}L${n(x)} ${n(y)}`, t.ink, thick) + sock(x + thick / 1.2, y + thick * 3.75, L, L * 0.64, speed, t.ground[1]) + `<circle cx="${n(x)}" cy="${n(y)}" r="${n((thick * 13) / 12)}" fill="${t.sun}"/>`;

/**
 * Üç yükseklikte üç çorap: direğin boyu yüksekliği, çorap oradaki rüzgârı gösterir. Söz (word) seçilen yükseklik içindir, direğe dokununca seçilir.
 * Yedek hava servisi yukarısını bilmez, o zaman yalnız yerdeki direk kalır. low: tek sıralık yer, yükseklikler direklerin tepesine çıkar
 */
export function masts(p: Pad, h: Hour | undefined, chosen: Height, word: string, color: string, low = false): void {
  const { t } = p;
  const under = windAt(h, chosen) == null ? '' : `${chosen} m’de`;
  const wide = p.w / p.h >= 1.4;
  const foot = low ? 25 : 46;
  const highs = HEIGHTS.filter(x => x === 10 || windAt(h, x) != null);
  const room = wide ? p.w - 108 : p.w;
  const step = Math.min(92, (room - 22) / 3);
  const x0 = (wide ? 26 : 23) + ((3 - highs.length) * step) / 2;
  const top = low ? 19 : wide ? 22 : 64;
  // Uzun widget'ta direkler de uzar, bir yerden sonra resim ortalanır
  const tall = Math.min(p.h - top - foot, wide ? 130 : 170);
  const base = p.h - foot - (p.h - top - foot - tall) / 2;
  // Esinti yokken sarkan çorap yerdeki sayıya değmesin
  const L = Math.min(step * 0.147, (tall * LOW[0] - 10) / 5);
  const [from, to] = [x0 - 12, x0 + step * highs.length - 12];
  // Üstüne çıkılmayan yükseklik
  if (highs.length > 1 && !low) p.put(path(`M${n(from)} ${n(base - tall)}L${n(to)} ${n(base - tall)}`, t.sun, 1.2, 'stroke-opacity="0.6" stroke-dasharray="3 5"'), text('sınır', from, base - tall + 14, p.read(11, 12), t.soft));
  highs.forEach((high, i) => {
    const on = high === chosen;
    const x = x0 + i * step;
    const y = base - tall * LOW[i];
    const speed = windAt(h, high);
    p.put(`<g opacity="${on ? 1 : 0.55}">`, mast(t, x, base, y, L, speed ?? 0), '</g>');
    const [lx, ly, lz] = low ? [x + 7, y + 2, 13] : [x - 2, base + 39, p.read(11.5, 12)];
    p.put(text(speed == null ? '–' : String(Math.round(speed)), x - 3, base + (low ? 20 : 24), low ? 21 : 23, on ? t.ink : t.soft, { bold: true }), text(`${high} m`, lx, ly, lz, on ? t.sun : t.soft, { bold: on }));
    if (highs.length > 1) p.tap(x - 12, 0, step, p.h, { action: 'FLIGHT_HIGH', data: { high }, label: `${high} metrede ${speed == null ? '' : Math.round(speed)} m/s, buna göre söyle` });
  });
  p.put(path(`M${n(from)} ${n(base)}L${n(to)} ${n(base)}`, t.ink, 1.6, 'stroke-opacity="0.3"'));
  if (wide) {
    const x = 32 + step * 3;
    const { lines, size } = fill(word, (p.w - x - 12) / 1.06, 62, 24, 13);
    const y = p.h / 2 - ((lines.length - 1) * size * 1.12) / 2;
    lines.forEach((l, i) => p.put(text(l, x, y + i * size * 1.12, size, color, { bold: true })));
    p.put(text(under, x, y + lines.length * size * 1.12, 14, t.soft), text('m/s', to, base + (low ? 20 : 24), low ? 13 : 12, t.soft, { anchor: 'end' }));
  } else p.put(text(word, 15, 29, 17, color, { bold: true }), text(under, 15, 46, 12.5, t.soft), text('m/s', p.w - 14, 46, 12.5, t.soft, { anchor: 'end' }));
}
