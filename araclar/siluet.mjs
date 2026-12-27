// Ayakta duran petlerin resimlerinden src/core/siluet.ts'i yazar: dış çizgileri (Su widget'ındaki “Dolan pet”) ve
// her kıyafette başlarının yeri (saklambaç). Yeni kıyafet gelince yeniden çalıştırılır: node araclar/siluet.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

/** blur: resim bu kadar bulanıklaşıp kesilir; tüylerin ucu ancak böyle düzleşir */
const PETS = { claude: ['claude_hirka_dur', 4], kedi: ['kedi_dur', 4], yak: ['yak_dur', 7] };
/** Saklanan pet gözlerinin altına kadar görünür, birim */
const EYES = { claude: 112, kedi: 118, yak: 113 };
/** Resmin 220×275'lik birimi, character.ts'teki PET_W */
const UNIT = 220;
/** Çizgi asıl sınırdan en çok bu kadar ayrılır, birim */
const LOOSE = 0.45;

/** Dolu yerin en uzun sınırı, piksel piksel (yürüyen kareler) */
function edgeOf(data, w, h) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[y * w + x]);
  const next = new Map();
  for (let y = -1; y < h; y++)
    for (let x = -1; x < w; x++) {
      const [a, b, c, d] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
      const cut = (p, q) => (127.5 - p) / (q - p);
      const side = { ust: () => [x + cut(a, b), y], sag: () => [x + 1, y + cut(b, c)], alt: () => [x + cut(d, c), y + 1], sol: () => [x, y + cut(a, d)] };
      const kind = [a, b, c, d].reduce((sum, v, i) => sum + (v > 127.5 ? 1 << i : 0), 0);
      const lines = { 1: ['sol ust'], 2: ['ust sag'], 3: ['sol sag'], 4: ['sag alt'], 5: ['sol ust', 'sag alt'], 6: ['ust alt'], 7: ['sol alt'], 8: ['alt sol'], 9: ['alt ust'], 10: ['ust sag', 'alt sol'], 11: ['alt sag'], 12: ['sag sol'], 13: ['sag ust'], 14: ['ust sol'] }[kind] ?? [];
      for (const line of lines) {
        const [from, to] = line.split(' ').map(k => side[k]());
        next.set(from.join(), to);
      }
    }
  let best = [];
  while (next.size) {
    const ring = [];
    for (let k = next.keys().next().value; next.has(k); ) {
      const p = next.get(k);
      next.delete(k);
      ring.push(p);
      k = p.join();
    }
    if (ring.length > best.length) best = ring;
  }
  return best;
}
const far = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
/** Douglas-Peucker: çizgiden en çok tol ayrılan noktalar atılır */
function thin(pts, tol) {
  const [a, b] = [pts[0], pts.at(-1)];
  const len = far(a, b);
  let [most, at] = [0, 0];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len ? Math.abs((b[1] - a[1]) * (pts[i][0] - a[0]) - (b[0] - a[0]) * (pts[i][1] - a[1])) / len : far(pts[i], a);
    if (d > most) [most, at] = [d, i];
  }
  return most > tol ? [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)] : [a, b];
}
const mid = ([x, y], [u, v]) => [(x + u) / 2, (y + v) / 2];
const toward = (p, q, by) => [p[0] + ((q[0] - p[0]) * by) / far(p, q), p[1] + ((q[1] - p[1]) * by) / far(p, q)];
/** Köşeler eğrinin denetim noktasıdır, eğri aralarının ortasından geçer. Sivri uçlar (kulak, boynuz) yuvarlanıp kısalmasın diye iki yanına yakın birer nokta konur */
function curve(pts) {
  const all = pts.flatMap((p, i) => {
    const [a, b] = [pts.at(i - 1), pts[(i + 1) % pts.length]];
    const turn = Math.abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])));
    return turn < 0.8 ? [p] : [toward(p, a, Math.min(4, far(p, a) / 2)), p, toward(p, b, Math.min(4, far(p, b) / 2))];
  });
  // Sayılar bir önceki noktaya göre yazılır, kısalsın
  let [px, py] = [0, 0];
  const go = (...list) => {
    const from = [px, py];
    return list.map(([x, y]) => { [px, py] = [Math.round(x * 10), Math.round(y * 10)]; return `${(px - from[0]) / 10} ${(py - from[1]) / 10}`; }).join(' ');
  };
  return `M${go(mid(all.at(-1), all[0]))}${all.map((p, i) => 'q' + go(p, mid(p, all[(i + 1) % all.length]))).join('')}Z`.replaceAll(' -', '-');
}

const rows = [];
for (const [kind, [art, blur]] of Object.entries(PETS)) {
  const { data, info } = await sharp(`assets/pet/${art}.webp`).extractChannel('alpha').blur(blur).raw().toBuffer({ resolveWithObject: true });
  const k = UNIT / info.width;
  const ring = edgeOf(data, info.width, info.height).map(([x, y]) => [(x + 0.5) * k, (y + 0.5) * k]);
  const [l, r, t, b] = [0, 1].flatMap(i => [Math.min(...ring.map(p => p[i])), Math.max(...ring.map(p => p[i]))]);
  // Halka iki yarım çizgi olarak inceltilir
  const own = ring.map(([x, y]) => [x - l, y - t]);
  const half = own.reduce((best, p, i) => (far(p, own[0]) > far(own[best], own[0]) ? i : best), 0);
  const pts = [...thin(own.slice(0, half + 1), LOOSE).slice(0, -1), ...thin([...own.slice(half), own[0]], LOOSE).slice(0, -1)];
  const d = curve(pts);
  rows.push(`  ${kind}: { x: ${l.toFixed(1)}, y: ${t.toFixed(1)}, w: ${(r - l).toFixed(1)}, h: ${(b - t).toFixed(1)}, d: '${d}' },`);
  console.log(kind, pts.length, 'nokta', d.length, 'bayt');
}
const heads = [];
for (const file of readdirSync('assets/pet').filter(f => f.endsWith('_dur.webp')).sort()) {
  const { data, info } = await sharp(`assets/pet/${file}`).extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  const [k, low] = [UNIT / info.width, EYES[file.split('_')[0]]];
  let [l, t, r] = [UNIT, UNIT, 0];
  for (let y = 0; y * k < low; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] > 90) [l, t, r] = [Math.min(l, x * k), Math.min(t, y * k), Math.max(r, x * k)];
  heads.push(`  ${file.replace('.webp', '')}: [${Math.floor(l) - 1}, ${Math.floor(t) - 1}, ${Math.ceil(r) + 1}, ${low}],`);
}
writeFileSync('src/core/siluet.ts', `import type { Kind } from './character';

/** araclar/siluet.mjs yazar, elle değiştirme. Ayakta duran petin dış çizgisi; x, y, w, h: 220×275'lik resminin neresinde durduğu */
export const SHAPES: Record<Kind, { x: number; y: number; w: number; h: number; d: string }> = {
${rows.join('\n')}
};
/** Tepesinden gözlerinin altına başı, şapkasıyla: sol, üst, sağ, alt; aynı birimde */
export const HEADS: Record<string, [left: number, top: number, right: number, low: number]> = {
${heads.join('\n')}
};
`);
