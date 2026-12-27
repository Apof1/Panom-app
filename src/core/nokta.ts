import { fallOf, rnd } from './scenes';
import { moonAngle, moonSeen, sunSeen } from './sky';
import type { Place } from './store';
import { mix, n } from './svg';
import type { Theme } from './themes';

const CLOUD = ['....####......', '...######.##..', '..###########.', '##############', '##############', '.############.'];
const PUFF = ['...###....', '..#######.', '.#########', '##########', '.########.'];
const BOLT = ['...##', '..##.', '.##..', '####.', '..##.', '.##..', '##...'];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** size: iki nokta arasının katı */
const dot = (color: string, size: number, o = 1) => `stroke="${color}" stroke-width="${size}" stroke-opacity="${n(o)}"`;

/**
 * Işıklı pano gibi, eşit aralıklı noktalardan gökyüzü; güneş ve ay o an gerçekten oldukları yerde.
 * Aynı yanan noktalar tek parçadır: yüzlerce ayrı parça ana ekranda ağır kalır.
 */
export function dotSky(t: Theme, code: number, now: number, { lat, lon }: Place, x: number, y: number, w: number, h: number): string {
  const cols = Math.floor(w / clamp(Math.min(h / 12, w / 20), 5.5, 9));
  const p = w / cols;
  const rows = Math.round(h / p);
  const R = rows < 10 ? 2 : rows < 20 ? 3 : 4;
  // Boş noktalar: güneşe ya da aya yakın olan onun ışığını alır
  const cell: string[] = Array(cols * rows).fill('stroke="url(#glow)" stroke-width="0.48"');
  /** '' noktayı söndürür, false olduğu gibi bırakır */
  const each = (look: (c: number, r: number) => string | false) =>
    cell.forEach((_, i) => {
      const lit = look(i % cols, Math.floor(i / cols));
      if (lit !== false) cell[i] = lit;
    });
  const stamp = (c0: number, r0: number, shape: string[], look: string) => each((c, r) => shape[r - r0]?.[c - c0] === '#' && look);

  const [sun, luna] = [sunSeen(now, lat, lon), moonSeen(now, lat, lon)];
  const day = sun.alt > -0.8;
  // Battıktan sonra da ufku bir süre boyar
  const dusk = sun.alt > -9;
  // Duvar kâğıdı temasının sun rengi soğuk olabilir, güneş yine sıcak kalsın
  const gold = mix('#FFC961', t.sun, 0.25);
  const warm = mix(gold, '#FF8A4C', clamp((8 - sun.alt) / 20, 0, 0.6));
  const pale = mix(gold, '#FFFFFF', 0.45);
  const cloud = dot(t.ink, 0.8, day ? 0.95 : 0.6);
  const idle = day ? 0.2 : 0.13;
  let [glow, shine] = [t.ink, idle];
  /** Doğu solda. Yükseklik biraz açılır: alçak kış güneşi de bütün görünsün */
  const spot = (q: { alt: number; ha: number }) => [clamp(Math.round((cols - 1) * (0.5 + q.ha / 230)), R, cols - 1 - R), Math.round(rows - 1 - clamp(q.alt / 74, 0, 1) ** 0.7 * (rows - 1 - R))];
  const falls = fallOf(code);

  if (code < 3) {
    const up = day || luna.alt > 0;
    const [cx, cy] = up ? spot(day ? sun : luna) : [Math.round(cols / 3), Math.round(rows / 2)];
    const angle = moonAngle(now);
    const part = day ? 1 : (1 - Math.cos((angle * Math.PI) / 180)) / 2;
    if (dusk) [glow, shine] = [warm, 0.85 * Math.min(1, 1 + sun.alt / 12)];
    else if (up) [glow, shine] = [pale, idle + 0.35 * part];
    if (!day) each((c, r) => Math.hypot(c - cx, r - cy) > R + 2 && rnd(r * cols + c) > 0.96 && dot('#FFFFFF', c % 3 ? 0.5 : 0.75, 0.8));
    if (up)
      each((c, r) => {
        const half = Math.floor(Math.sqrt(R * R + 1.5 - (r - cy) ** 2));
        // Ayın karanlık yanı söner; en ince hilalde bile her satırda bir nokta yanar
        const lit = Math.max(part > 0.005 ? 1 : 0, Math.round((2 * half + 1) * part));
        return Math.abs(c - cx) <= half && (half + (angle <= 180 ? cx - c : c - cx) < lit ? dot(day ? warm : pale, 0.8) : '');
      });
    const shape = code === 2 && cols > 30 ? CLOUD : PUFF;
    if (code) stamp(cx < cols / 2 ? cx + 1 : cx - shape[0].length, Math.min(rows - 1, cy + R) - shape.length + 1, shape, cloud);
  } else if (code > 3 && !falls) each((c, r) => r > rows / 4 && r % 2 === 1 && (c + r * 3) % 13 < 9 && (r % 4 === 1 ? cloud : dot(t.ink, 0.7, day ? 0.42 : 0.28)));
  else {
    const foot = !falls ? Math.round(rows / 2) + 2 : rows < 10 ? 4 : 5;
    if (falls === 'Kar')
      each((c, r) => {
        const up = rows - 1 - r;
        return (!up || (r > foot + 1 && up % 2 === 0 && (c + up) % 4 === 0)) && dot('#FFFFFF', 0.75);
      });
    else if (falls)
      each((c, r) => {
        const at = (r + 3 * (c >> 1)) % 5;
        return r > foot && c % 2 === 1 && (at === 1 ? dot('#7FC4FF', 0.75) : at === 0 && code > 57 && dot('#7FC4FF', 0.6, 0.55));
      });
    const count = Math.max(1, Math.floor(cols / 15));
    for (let i = 0; i < count; i++) {
      const shape = rows < 10 || i % 2 ? PUFF : CLOUD;
      const c = Math.round(((i + 0.5) * cols) / count);
      stamp(c - shape[0].length / 2, foot - shape.length + 1, shape, cloud);
      // Çevresi sönük: şimşek beyaz bulutun önünde de seçilsin
      if (falls === 'Fırtına' && i === (count - 1) >> 1) for (const dx of [-1, 1, 0]) stamp(c - 2 + dx, Math.min(foot, rows - BOLT.length), BOLT, dx ? '' : dot(gold, 0.88));
    }
  }

  const dots = new Map<string, string>();
  cell.forEach((look, i) => look && dots.set(look, `${dots.get(look) ?? ''}M${i % cols} ${Math.floor(i / cols)}h0.01`));
  const [gx, gy] = spot(dusk ? sun : luna);
  const stop = (at: number, color: string, o: number) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${n(o)}"/>`;
  return (
    `<defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${gx}" cy="${gy}" r="${n(R * 3.4)}">${stop(0.3, glow, shine)}${stop(0.8, glow, idle + (shine - idle) / 4)}${stop(1, t.ink, idle)}</radialGradient></defs>` +
    `<g transform="translate(${n(x + p / 2)} ${n(y + p / 2)}) scale(${n(p)})" fill="none" stroke-linecap="round">${[...dots].map(([look, d]) => `<path d="${d}" ${look}/>`).join('')}</g>`
  );
}
