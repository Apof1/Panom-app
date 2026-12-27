import { skyAt } from './sky';

/** Sağ ve dik açıklık, derece (J2000: bugüne kadar üçte bir derece kaydı, çizimde bir piksel); parlaklık, küçüğü daha parlak */
type Star = [ra: number, dec: number, mag: number];

/** Güney göğünden geçen takımyıldızlar ve hangi yıldızdan hangisine çizgi gittiği (onaltılık sıra). Yerler Yale Parlak Yıldız Kataloğu'ndan (V/50). Alışkanlık bu sırayla yakar (takimyildiz.ts): yenisi sona eklenir */
export const SHAPES: [name: string, stars: Star[], lines: string][] = [
  ['Avcı', [[88.8, 7.4, 0.5], [78.6, -8.2, 0.1], [81.3, 6.3, 1.6], [83, -0.3, 2.2], [84.1, -1.2, 1.7], [85.2, -1.9, 1.9], [86.9, -9.7, 2.1], [83.8, 9.9, 3.5]], '02 05 23 34 45 56 31 61 70 72'],
  ['Boğa', [[69, 16.5, 0.9], [81.6, 28.6, 1.7], [84.4, 21.1, 3], [64.9, 15.6, 3.6], [67.2, 19.2, 3.5], [60.2, 12.5, 3.5]], '02 41 30 34 35'],
  ['Ülker', [[56.9, 24.1, 2.9], [56.2, 24.1, 3.7], [56.5, 24.4, 3.9], [57.3, 24.1, 3.6], [56.6, 23.9, 4.2], [56.3, 24.5, 4.3]], ''],
  ['İkizler', [[113.6, 31.9, 1.6], [116.3, 28, 1.1], [99.4, 16.4, 1.9], [95.7, 22.5, 2.9], [101, 25.1, 3], [110, 22, 3.5], [106, 20.6, 3.8]], '04 43 15 56 62 01'],
  ['Büyük Köpek', [[101.3, -16.7, -1.5], [95.7, -18, 2], [107.1, -26.4, 1.8], [104.7, -29, 1.5], [111, -29.3, 2.5]], '01 02 23 24'],
  ['Küçük Köpek', [[114.8, 5.2, 0.4], [111.8, 8.3, 2.9]], '01'],
  ['Aslan', [[152.1, 12, 1.4], [151.8, 16.8, 3.5], [155, 19.8, 2.3], [154.2, 23.4, 3.4], [148.2, 26, 3.9], [146.5, 23.8, 3], [168.5, 20.5, 2.6], [177.3, 14.6, 2.1], [168.6, 15.4, 3.3]], '01 12 23 34 45 26 67 78 80'],
  ['Başak', [[201.3, -11.2, 1], [197.5, -5.5, 4.4], [190.4, -1.4, 2.9], [185, -0.7, 3.9], [177.7, 1.8, 3.6], [193.9, 3.4, 3.4], [195.5, 11, 2.8], [203.7, -0.6, 3.4]], '01 12 23 34 25 56 57 70'],
  ['Çoban', [[213.9, 19.2, 0], [221.2, 27.1, 2.7], [228.9, 33.3, 3.5], [225.5, 40.4, 3.5], [218, 38.3, 3], [218, 30.4, 3.6], [208.7, 18.4, 2.7]], '01 12 23 34 45 50 06'],
  ['Akrep', [[247.4, -26.4, 1], [241.4, -19.8, 2.6], [240.1, -22.6, 2.3], [239.7, -26.1, 2.9], [249, -28.2, 2.8], [252.5, -34.3, 2.3], [253, -38, 3.1], [258, -43.2, 3.3], [264.3, -43, 1.9], [265.6, -39, 2.4], [263.4, -37.1, 1.6]], '12 23 20 04 45 56 67 78 89 9a'],
  ['Yay', [[276, -34.4, 1.9], [275.2, -29.8, 2.7], [277, -25.4, 2.8], [271.5, -30.4, 3], [281.4, -27, 3.2], [283.8, -26.3, 2], [286.7, -27.7, 3.3], [285.7, -29.9, 2.6]], '01 12 13 30 24 45 56 67 74 41 70'],
  ['Kartal', [[297.7, 8.9, 0.8], [296.6, 10.6, 2.7], [298.8, 6.4, 3.7], [286.4, 13.9, 3], [291.4, 3.1, 3.4], [286.6, -4.9, 3.4], [302.8, -0.8, 3.2]], '10 02 13 34 04 45 26'],
  ['Çalgı', [[279.2, 38.8, 0], [281.2, 37.6, 4.4], [282.5, 33.4, 3.5], [284.7, 32.7, 3.2], [283.6, 36.9, 4.3]], '01 12 23 34 41'],
  ['Kuğu', [[310.4, 45.3, 1.2], [305.6, 40.3, 2.2], [296.2, 45.1, 2.9], [311.6, 34, 2.5], [292.7, 28, 3.1], [299.1, 35.1, 3.9]], '01 15 54 21 13'],
  ['Kanatlı At', [[346.2, 15.2, 2.5], [345.9, 28.1, 2.4], [2.1, 29.1, 2.1], [3.3, 15.2, 2.8], [340.4, 10.8, 3.4], [332.6, 6.2, 3.5], [326, 9.9, 2.4]], '01 12 23 30 04 45 56'],
  ['Andromeda', [[2.1, 29.1, 2.1], [9.8, 30.9, 3.3], [17.4, 35.6, 2.1], [31, 42.3, 2.3], [14.2, 38.5, 3.9]], '01 12 23 24'],
  ['Koç', [[31.8, 23.5, 2], [28.7, 20.8, 2.6], [28.4, 19.3, 4], [42.5, 27.3, 3.6]], '30 01 12'],
];
/** Şekillerin arasında kalan parlak yıldızlar, aynı katalogdan: göğün geri kalanı boş durmasın */
const REST: Star[] = [
  [6.6, -42.3, 2.4], [10.9, -18, 2], [44.6, -40.3, 2.9], [45.6, 4.1, 2.5], [47, 41, 2.1], [51.1, 49.9, 1.8], [58.5, 31.9, 2.9], [59.5, 40, 2.9], [59.5, -13.5, 3], [74.2, 33.2, 2.7], [75.5, 43.8, 3], [77, -5.1, 2.8], [79.2, 46, 0.1], [82.1, -20.8, 2.8], [83.2, -17.8, 2.6], [83.9, -5.9, 2.8], [84.9, -34.1, 2.6], [89.9, 44.9, 1.9],
  [89.9, 37.2, 2.6], [109.3, -37.1, 2.7], [120.9, -40, 2.2], [121.9, -24.3, 2.8], [137, -43.4, 2.2], [141.9, -8.7, 2], [184, -17.5, 2.6], [187.5, -16.5, 3], [188.6, -23.4, 2.6], [194, 38.3, 2.9], [200.1, -36.7, 2.8], [206.9, 49.3, 1.9], [211.7, -36.4, 2.1], [218.9, -42.2, 2.3], [222.7, -16, 2.8], [224.6, -43.1, 2.7], [229.3, -9.4, 2.6],
  [233.7, 26.7, 2.2], [233.8, -41.2, 2.8], [236.1, 6.4, 2.6], [243.6, -3.7, 2.7], [245.3, -25.6, 2.9], [247.6, 21.5, 2.8], [249.3, -10.6, 2.6], [250.3, 31.6, 2.8], [257.6, -15.7, 2.4], [262.7, -37.3, 2.7], [263.7, 12.6, 2.1], [265.9, 4.6, 2.8], [287.4, -21, 2.9], [322.9, -5.6, 2.9], [326.8, -16.1, 2.9], [331.4, -0.3, 3], [340.8, 30.2, 2.9], [344.4, -29.6, 1.2],
];

const R = Math.PI / 180;
/** Şeklin ortası. Yönleri toplanarak bulunur: Kanatlı At'ın yıldızları 360 derecenin iki yanındadır */
export const MIDS = SHAPES.map(([, stars]) => {
  let [x, y, z] = [0, 0, 0];
  for (const [ra, dec] of stars) {
    x += Math.cos(ra * R) * Math.cos(dec * R);
    y += Math.sin(ra * R) * Math.cos(dec * R);
    z += Math.sin(dec * R);
  }
  return [Math.atan2(y, x) / R, Math.atan2(z, Math.hypot(x, y)) / R];
});

/** Şeklin çizgileri: hangi yıldızdan hangisine */
export const linesOf = (lines: string) => (lines ? lines.split(' ').map(([a, b]): [number, number] => [parseInt(a, 16), parseInt(b, 16)]) : []);

type Dot = { x: number; y: number; mag: number; alt: number };
export type Figure = { name: string; dots: Dot[]; lines: [number, number][] };
/** Yazının arkası: 0 yazının tam üstü, 1 boş gök */
export type Calm = (x: number, y: number) => number;

/** O anda göğün bu yanında olanlar. spot: gökteki yerin çizimdeki karşılığı, k: bir derecenin çizimdeki boyu. Şekil ortasının yerinde, gerdirilmeden durur; adsız sonuncusu aradaki yıldızlardır */
export function figures(ms: number, lat: number, lon: number, spot: (q: { alt: number; ha: number }) => [number, number], k: number): Figure[] {
  const all = SHAPES.flatMap(([name, stars, lines], i): Figure[] => {
    const mid = skyAt(ms, lat, lon, MIDS[i][0], MIDS[i][1]);
    if (mid.alt < -15 || Math.abs(mid.ha) > 135) return [];
    const [cx, cy] = spot(mid);
    const [sin, cos] = [Math.sin(mid.alt * R), Math.cos(mid.alt * R)];
    const dots = stars.map(([ra, dec, mag]): Dot => {
      const { alt, az } = skyAt(ms, lat, lon, ra, dec);
      // Göğe ortasından değen düzlem: sağ batı, yukarı tepe
      const [up, side] = [Math.sin(alt * R), Math.cos(alt * R)];
      const turn = (az - mid.az) * R;
      const q = k / R / (sin * up + cos * side * Math.cos(turn));
      return { x: cx + side * Math.sin(turn) * q, y: cy - (cos * up - sin * side * Math.cos(turn)) * q, mag, alt };
    });
    return [{ name, dots, lines: linesOf(lines) }];
  });
  const rest = REST.flatMap(([ra, dec, mag]): Dot[] => {
    const at = skyAt(ms, lat, lon, ra, dec);
    const [x, y] = spot(at);
    return at.alt > 0 ? [{ x, y, mag, alt: at.alt }] : [];
  });
  return [...all, { name: '', dots: rest, lines: [] }];
}

const ramp = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const one = (v: number) => Math.round(v * 10) / 10;
/** Çizginin geçtiği en yazılı yer */
const calmest = (a: Dot, b: Dot, calm: Calm) => Math.min(...[0, 0.25, 0.5, 0.75, 1].map(q => calm(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q)));

/**
 * Yıldızlar ve silik çizgileri. Parlak yıldız iridir; ufka yaklaştıkça sönerler. light: gecenin koyuluğu, lit: dokunulan şekil.
 * Aynı görünenler tek parçadır: yüz ayrı parça ana ekranda ağır kalır.
 */
export function starry(list: Figure[], w: number, k: number, light: number, calm: Calm, lit?: boolean): string {
  const z = Math.max(0.6, Math.min(1, k / 2.4)) * (lit ? 1.2 : 1);
  const parts = new Map<string, string>();
  const put = (d: string, width: number, o: number) => {
    if (o < 0.04) return;
    // Birkaç kademe yeter: her ayrı görünüş ayrı bir parçadır
    const look = `stroke-width="${one(Math.round(width / 0.3) * 0.3)}" stroke-opacity="${o < 0.3 ? Math.ceil(o * 25) / 25 : one(o)}"`;
    parts.set(look, (parts.get(look) ?? '') + d);
  };
  for (const { dots, lines } of list) {
    // Basık gökte şekil birkaç piksele iner: çizgisi karalama gibi durur
    for (const [i, j] of k < 0.6 ? [] : lines) {
      const [a, b] = [dots[i], dots[j]];
      put(`M${one(a.x)} ${one(a.y)}L${one(b.x)} ${one(b.y)}`, lit ? 1.4 : Math.max(0.6, z), light * (lit ? 0.85 : 0.22) * ramp(Math.min(a.alt, b.alt), 0, 9) * calmest(a, b, calm));
    }
    for (const { x, y, mag, alt } of dots) {
      if (x < -4 || x > w + 4 || y < -4) continue;
      const [r, o] = [Math.max(0.55, Math.min(2.2, 1.85 - 0.36 * mag)) * z, light * ramp(alt, -2, 9) * (0.35 + 0.65 * calm(x, y)) * (mag < 2.4 ? 1 : 0.8)];
      const at = `M${one(x)} ${one(y)}h0.01`;
      if (mag < 1.8 && k > 1) put(at, r * 5, o * 0.14);
      put(at, r * 2, o);
    }
  }
  return `<g fill="none" stroke="#FFFFFF" stroke-linecap="round">${[...parts].map(([look, d]) => `<path d="${d}" ${look}/>`).join('')}</g>`;
}

/** Dokunulan yere en yakın, yazının altında kalmayan şekil; hiçbiri near kadar yakın değilse boş */
export function touched(list: Figure[], x: number, y: number, near: number, calm: Calm): Figure | undefined {
  const far = ({ dots, lines }: Figure) => {
    const seen = dots.filter(d => d.alt > 2 && calm(d.x, d.y) > 0.5);
    const middles = lines.map(([i, j]) => ({ x: (dots[i].x + dots[j].x) / 2, y: (dots[i].y + dots[j].y) / 2 })).filter(d => calm(d.x, d.y) > 0.5);
    return seen.length ? Math.min(...[...seen, ...middles].map(d => Math.hypot(d.x - x, d.y - y))) : Infinity;
  };
  const [best] = list.filter(f => f.name).map(f => ({ f, d: far(f) })).sort((a, b) => a.d - b.d);
  return best && best.d <= near ? best.f : undefined;
}
