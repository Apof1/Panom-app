import type { Pad } from './panels';
import { rnd } from './scenes';
import { dayKey, type State } from './store';
import { n } from './svg';

/**
 * Mevsim ağacının “Kuşlar” görünümü: bugün biten her iş dala konan bir kuştur, yarın dallar yine boştur.
 */

/** Ağacın kaçıncı görünümü (LOOKS) */
export const BIRDS = 3;
/** Bugün biten işler; listeden silinen de sayılır. Geri alınan eski iş kaydı eksiye düşürebilir */
export const birdsOf = (s: State, now: number) => Math.max(0, s.log[dayKey(now)]?.is ?? 0);

/** Dalın parçası; wide: kalınlığı */
export type Twig = { x: number; y: number; x2: number; y2: number; wide: number };
/** Kuşun ayaklarının bastığı yer. to: 1 sağa, -1 sola bakar */
export type Perch = { x: number; y: number; to: number; kind: number };
export type Area = [left: number, top: number, right: number, bottom: number];

/** Konmuş kuşun eni ve boyu, ayakları altın ortasında */
export const [WIDE, TALL] = [24, 16.5];
/** Sırtı, göğsü, başı: büyük baştankara, serçe, mavi baştankara, kızılgerdan, şakrak kuşu */
const KINDS = [['#6F8F6A', '#F6D25E', '#22323A'], ['#A87B52', '#F1E4CF', '#7A5236'], ['#5C9DBC', '#F9E08D', '#3D7FA6'], ['#8C6A50', '#F0894A', '#8C6A50'], ['#7D8E97', '#EC7364', '#26343B']];

/**
 * Kuşların yeri, geliş sırasıyla: yeni gelen ötekileri yerinden oynatmaz. Yatık dallara konarlar; kimse kimsenin üstüne, yazıya ya da kartın dışına gelmez.
 * size: birimin boyu, words: yazıların yeri, kinds: kaç tür
 */
export function perches(twigs: Twig[], size: number, w: number, words: Area, seed: number, kinds = KINDS.length): Perch[] {
  const list: Perch[] = [];
  twigs
    .map(({ x, y, x2, y2, wide }, i) => {
      const at = 0.35 + rnd(i, seed) * 0.5;
      return { x: x + (x2 - x) * at, y: y + (y2 - y) * at - wide / 2, rank: rnd(i, seed + 1) - Math.abs(x2 - x) / Math.hypot(x2 - x, y2 - y) };
    })
    .filter(q => q.rank < 0.2)
    .sort((a, b) => a.rank - b.rank)
    .forEach(({ x, y }) => {
      const [l, t, r] = [x - (WIDE / 2) * size, y - TALL * size, x + (WIDE / 2) * size];
      const free = l > 5 && r < w - 5 && t > 5 && (l > words[2] || r < words[0] || y < words[1] || t > words[3]);
      if (free && list.every(q => Math.abs(q.x - x) > WIDE * size || Math.abs(q.y - y) > TALL * 1.1 * size)) list.push({ x, y, to: rnd(list.length, seed + 2) < 0.5 ? -1 : 1, kind: Math.floor(rnd(list.length, seed + 3) * kinds) });
    });
  return list;
}

const BODY = 'M-6.6 -6.4C-6.6 -10.6 -2 -14.6 3.6 -14.6C7.6 -14.6 8.6 -10.4 7.4 -7.2C6 -3.6 3 -2 -0.4 -2C-4 -2 -6.6 -3.6 -6.6 -6.4Z';
const TAIL = 'M-4 -8.6L-12 -3.4L-10.4 -1.4L-2.4 -4.6Z';
/** Konmuşken kanadı kapalı ve ayakları görünür; uçarken bir yukarıda, bir aşağıda */
const WINGS = { kon: 'M-7 -5.8C-7 -10 -3.4 -13.4 1.6 -12.6C2 -9 -1.4 -4.4 -7 -5.8Z', kalk: 'M-3.4 -9.6C-6 -14 -9.4 -18.6 -13 -20.6C-5 -21.6 1.4 -17.4 3.2 -11Z', in: 'M-3.8 -8.4C-6.4 -4.4 -8.6 0 -9.4 4.4C-2.8 2.4 1.8 -2.6 3 -8.6Z' };
function shape(kind: number, wing: keyof typeof WINGS): string {
  const [back, breast, cap] = KINDS[kind];
  return (
    `<path d="${BODY}${TAIL}" fill="none" stroke="#132322" stroke-opacity="0.5" stroke-width="2.4" stroke-linejoin="round"/>` +
    (wing === 'kon' ? '<path d="M-1.6 -3V0M1.8 -3V0" stroke="#3A2A20" stroke-width="1.1" stroke-linecap="round"/>' : '') +
    `<path d="${TAIL}" fill="${cap}"/><path d="${BODY}" fill="${breast}"/><circle cx="4.6" cy="-12.2" r="3.9" fill="${cap}"/><path d="${WINGS[wing]}" fill="${back}"/>` +
    '<path d="M8.2 -13L11.4 -11.6L8 -10.8Z" fill="#F2B441"/><circle cx="5.9" cy="-12.9" r="0.85" fill="#FFFFFF"/>'
  );
}

/** Uçuşun kare sayısı, sonra konmuş durduğu kareler; karenin süresi */
const [FLY, SIT, EVERY] = [10, 50, 110];
/** Bu kadar sonra ağaç oynatıcısız yeniden çizilir. Döngü daha uzundur: kuş bir daha uçmaz */
export const LAND_MS = 2000;

/** Bugünün kuşları. lands: sonuncusu kenardan uçarak gelir. Dallar doluysa yeni gelen görünmez */
export function flock(p: Pad, twigs: Twig[], size: number, words: Area, count: number, now: number, lands: boolean, kinds?: number): void {
  const list = perches(twigs, size, p.w, words, Math.floor(now / 86400000) % 97, kinds);
  const comes = lands ? list[count - 1] : undefined;
  p.put(...list.slice(0, count - (comes ? 1 : 0)).map(q => `<g transform="translate(${n(q.x)} ${n(q.y)}) scale(${q.to * size} ${size})">${shape(q.kind, 'kon')}</g>`));
  if (!comes) return;
  const { x, y, to, kind } = comes;
  // Küçük resim ayakların 16 birim soluna, 24 birim üstüne kadar uzanır
  const from = [to > 0 ? -16 * size : p.w + 16 * size, Math.max(24 * size, y - p.h * 0.3)];
  const frames = Array.from({ length: FLY + SIT }, (_, i) => {
    const go = 1 - (1 - Math.min(1, i / FLY)) ** 2;
    const at = [from[0] + (x - from[0]) * go, from[1] + (y - from[1]) * go + Math.sin(Math.PI * go) * 7 * size];
    return { x: (at[0] - 16 * size) * p.k, y: (at[1] - 24 * size) * p.k, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -24 32 32"><g transform="scale(${to} 1)">${shape(kind, i >= FLY ? 'kon' : i % 2 ? 'in' : 'kalk')}</g></svg>` };
  });
  p.native('FLIP', 0, 0, p.w, p.h, { every: EVERY, w: 32 * size * p.k, h: 32 * size * p.k, frames });
}
