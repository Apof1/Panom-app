import { mid, type Pad } from './panels';
import type { Flown } from './store';
import { n, path, text, widthOf } from './svg';

/** Yaylarda görünen son uçuşlar */
const MOST = 12;

/** Dört pervaneli drone, 22 birimlik koyu yuvarlağın içinde */
const drone = (x: number, y: number, color: string, ground: string) =>
  `<g transform="translate(${n(x)} ${n(y)})"><circle cx="0" cy="0" r="11" fill="${ground}" fill-opacity="0.92"/>` +
  [[-6, -4], [6, -4], [-6, 4], [6, 4]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.7" fill="none" stroke="${color}" stroke-width="1.5"/>`).join('') +
  `<path d="M-6 -4L6 4M6 -4L-6 4" stroke="${color}" stroke-width="1.6"/><circle cx="0" cy="0" r="2.6" fill="${color}"/></g>`;

/** Uçuş defterinin “Yaylar” görünümü: her uçuş aynı yerden kalkan bir yaydır, uzun süren daha yükseğe çıkar ve uzağa iner. Son uçuş altın renklidir, süresi indiği yerde yazar */
export function trails(p: Pad, flights: Flown[], x0: number, x1: number, top: number, foot: number, say: (ms: number) => string): void {
  const { t } = p;
  const list = flights.slice(-MOST);
  const most = Math.max(...list.map(f => f.to - f.from), 1);
  const high = Math.min(foot - top, (x1 - x0) * 1.1);
  const floor = foot - (foot - top - high) / 2;
  p.put(path(`M${n(x0 - 4)} ${n(floor)}L${n(x1 + 4)} ${n(floor)}`, '#FFFFFF', 1.4, 'stroke-opacity="0.3"'));
  list.forEach((f, i) => {
    const last = i === list.length - 1;
    // Çok kısa uçuş da yay gibi görünsün
    const k = Math.max(0, f.to - f.from) / most;
    const [w, h] = [(x1 - x0) * (0.24 + 0.76 * k), high * (0.3 + 0.7 * k)];
    p.put(path(`M${n(x0)} ${n(floor)}C${n(x0 + w * 0.18)} ${n(floor - h * 1.333)} ${n(x0 + w * 0.82)} ${n(floor - h * 1.333)} ${n(x0 + w)} ${n(floor)}`, last ? t.sun : t.accent, last ? 2.8 : 1.6, last ? '' : `stroke-opacity="${n(0.2 + (0.5 * (i + 1)) / list.length)}"`));
    if (!last) return;
    const word = say(f.to - f.from);
    const half = widthOf(word, 12, true) / 2;
    p.put(drone(x0 + w / 2, floor - h, t.sun, t.ground[1]), text(word, Math.min(x1 + 4 - half, Math.max(x0 + half, x0 + w)), floor + 14, 12, t.sun, { ...mid, bold: true }));
  });
}
