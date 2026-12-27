// Gezi haritasının kıyıları: Natural Earth (kamu malı) çizimini küçültüp src/core/dunya.ts'e yazar.
// node araclar/dunya.mjs
import { writeFileSync } from 'node:fs';

const FROM = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
/** Türkiye ve çevresi: kısa yollarda harita çok büyür, kıyının ayrıntısı gerekir. batı, güney, doğu, kuzey */
const BOX = [8, 23, 52, 50];

/** İç halkalar da alınır: Hazar, karanın içindeki boşluktur (çizerken evenodd) */
const rings = async file => {
  const { features } = await (await fetch(FROM + file)).json();
  return features.flatMap(f => (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat()));
};
/** Çokgenin kutu içinde kalan kısmı, kenar kenar kesilir */
function clip(ring, [w, s, e, n]) {
  const cut = (pts, inside, meet) => pts.flatMap((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    return inside(b) ? (inside(a) ? [b] : [meet(a, b), b]) : inside(a) ? [meet(a, b)] : [];
  });
  const atX = x => (a, b) => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  const atY = y => (a, b) => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
  let p = cut(ring, q => q[0] >= w, atX(w));
  p = cut(p, q => q[0] <= e, atX(e));
  p = cut(p, q => q[1] >= s, atY(s));
  return cut(p, q => q[1] <= n, atY(n));
}
/** Douglas-Peucker: çizgiden en çok tol kadar ayrılan noktalar atılır */
function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  let far = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len ? Math.abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / len : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > far) [far, at] = [d, i];
  }
  return far > tol ? [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)] : [a, b];
}
const area = p => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
/** Boylam 0,8 ile çarpılır: orta enlemlerde şekiller basık görünmesin. Yukarısı kuzey olsun diye enlemin işareti ters */
const shapes = (list, tol, least, dot) => list
  .map(r => r.map(([x, y]) => [x * 0.8, -y]))
  .filter(r => r.length > 3 && area(r) > least)
  .map(r => thin(r, tol))
  .filter(r => r.length > 3)
  .map(r => {
    const box = [0, 1].flatMap(k => [Math.min(...r.map(p => p[k])), Math.max(...r.map(p => p[k]))]).map(v => Math.round(v));
    // Yol göreli yazılır, sayılar kısalır
    let [px, py] = [0, 0];
    // Kutuya göre kesilen kıyı kapalı gelmez: son köşesi yalnızca ilkiyle aynıysa atılır
    const [a, b] = [r[0], r[r.length - 1]];
    const d = (a[0] === b[0] && a[1] === b[1] ? r.slice(0, -1) : r).map(([x, y], i) => {
      const [ix, iy] = [Math.round(x * dot), Math.round(y * dot)];
      const step = [ix - px, iy - py];
      [px, py] = [ix, iy];
      return (i ? '' : 'M') + step.join(' ').replace(' -', '-');
    });
    return [...box, `${d[0]}l${d.slice(1).join(' ').replaceAll(' -', '-')}z`];
  });

const [far, near] = await Promise.all([rings('ne_110m_land.geojson'), rings('ne_50m_land.geojson')]);
const world = shapes(far.filter(r => Math.max(...r.map(p => p[1])) > -58), 0.22, 1, 10);
const home = shapes(near.map(r => clip(r, BOX)).filter(r => r.length > 3), 0.035, 0.003, 100);
const lines = list => list.map(x => `  ${JSON.stringify(x)},`).join('\n');
writeFileSync('src/core/dunya.ts', `/** araclar/dunya.mjs yazar, elle değiştirme. Kıyılar: Natural Earth, kamu malı. x = boylam * 0,8; y = -enlem */
type Shape = [left: number, right: number, top: number, bottom: number, path: string];
/** Dünya, 1/10 derece */
export const WORLD: Shape[] = [
${lines(world)}
] as Shape[];
/** Türkiye ve çevresi ayrıntılı, 1/100 derece. NEAR: kapsadığı kutu */
export const NEAR = ${JSON.stringify([BOX[0] * 0.8, BOX[2] * 0.8, -BOX[3], -BOX[1]])};
export const HOME: Shape[] = [
${lines(home)}
] as Shape[];
`);
console.log('dünya', world.length, 'şekil', JSON.stringify(world).length, 'bayt; yakın', home.length, 'şekil', JSON.stringify(home).length, 'bayt');
