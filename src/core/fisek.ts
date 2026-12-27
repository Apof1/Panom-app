/**
 * Havai fişek gecesi: ne zaman olduğu, son on saniyenin sayımı ve patlamaların resimleri.
 * Uygulamada resimler büyüyüp söner (src/ui/fisek.tsx), Ufuk widget'ında o gece duran hâlleri çizilir.
 */
import { upcoming } from './panels';
import { sunSeen } from './sky';
import type { State } from './store';
import { mix, n } from './svg';

/** year: yılbaşı gecesi, kutlanan yıl */
export type Fest = { name: string; year?: number };

/** Gökte fişek olan akşam: 31 Aralık'ta hava kararınca 01:00'e, bir geri sayımın gününde hava kararınca gece yarısına kadar */
export function festOf(s: State, now: number): Fest | null {
  const d = new Date(now);
  const [month, day, hour] = [d.getMonth(), d.getDate(), d.getHours()];
  // 1 Ocak'a kurulu sayım gece yarısı kutlandı, akşamına yeniden kutlanmaz
  if (month === 0 && day === 1) return hour < 1 ? { name: 'Yeni yıl', year: d.getFullYear() } : null;
  const eve = month === 11 && day === 31;
  const party = eve ? undefined : upcoming(s, now).find(c => c.left === 0);
  if ((!eve && !party) || hour < 15 || sunSeen(now, s.place.lat, s.place.lon).alt > -3) return null;
  return eve ? { name: 'Yeni yıl', year: d.getFullYear() + 1 } : { name: party!.name };
}

/** Yılın son on saniyesinde kalan saniye (10…1), yeni yılın ilk beş dakikasında 0, başka zaman -1. Telefonun saatinden okunur: üstteki saat 00:00 olduğu an biter */
export function countOf(now: number): number {
  const d = new Date(now);
  if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && d.getSeconds() >= 50) return 60 - d.getSeconds();
  return d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 5 ? 0 : -1;
}
/** Sayımın başlamasına kalan süre; geçtiyse eksi */
export const countIn = (now: number) => new Date(new Date(now).getFullYear(), 11, 31, 23, 59, 50).getTime() - now;

type Look = { kind: 'krizantem' | 'sakayik' | 'halka' | 'sogut' | 'palmiye'; a: string; b: string };
/** Patlamanın biçimi ve iki rengi; mor yok */
export const SHELLS: Look[] = [
  { kind: 'krizantem', a: '#FFCF73', b: '#FFF3CF' },
  { kind: 'sakayik', a: '#63DCCB', b: '#D3FFF6' },
  { kind: 'halka', a: '#FF8B74', b: '#FFD98A' },
  { kind: 'sogut', a: '#FFE3A6', b: '#FFE3A6' },
  { kind: 'krizantem', a: '#8CC8FF', b: '#F2FAFF' },
  { kind: 'palmiye', a: '#A4E58A', b: '#FFE08A' },
  { kind: 'sakayik', a: '#FFAA5C', b: '#FFE9C2' },
  { kind: 'halka', a: '#E6F3FF', b: '#63DCCB' },
];

const hash = (i: number, seed: number) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Bir patlamanın iki resmi, 100 birimlik karede ve merkezi ortada: lines saçılırken görünen izler, tips asılı kalıp süzülen uçlar.
 * Kıvılcımların hiçbiri ayrı parça değildir: resim büyür, döner, söner. Her halka tek yoldur
 */
export function shellOf(i: number): { lines: string; tips: string } {
  const { kind, a, b } = SHELLS[i % SHELLS.length];
  let [lines, tips] = ['', ''];
  /** from: izin başladığı yer, boyunun katı; uca yaklaştıkça kısa iz nokta gibi görünür */
  const ring = (count: number, r: number, color: string, from: number, turn = 0, wide = 0.85) => {
    let [far, near] = ['', ''];
    for (let j = 0; j < count; j++) {
      const at = ((j + turn + (hash(j, i + r) - 0.5) * 0.5) / count) * 2 * Math.PI;
      const len = r * (0.92 + hash(j, i + r + 1) * 0.08);
      const [cx, cy] = [Math.cos(at), Math.sin(at)];
      // Söğüdün dalları ucuna doğru sarkar
      const [x, y] = [cx * len, cy * len + (kind === 'sogut' ? 9 : 0)];
      const mid = (from + 1) / 2;
      far += kind === 'sogut' ? `M${n(cx * len * mid)} ${n(cy * len * mid)}Q${n(cx * len * 0.86)} ${n(cy * len * 0.86)} ${n(x)} ${n(y)}` : `M${n(cx * len * mid)} ${n(cy * len * mid)}L${n(x)} ${n(y)}`;
      near += `M${n(cx * len * from)} ${n(cy * len * from)}L${n(cx * len * mid)} ${n(cy * len * mid)}`;
      tips += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(wide * 3.4)}" fill="${color}" fill-opacity="0.26"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(wide * 1.7)}" fill="${mix(color, '#FFFFFF', 0.6)}"/>`;
    }
    const line = (d: string, o: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(wide)}" stroke-linecap="round" stroke-opacity="${o}"/>`;
    lines += line(near, 0.32) + line(far, 1);
  };
  if (kind === 'krizantem') (ring(24, 46, a, 0.2), ring(14, 28, b, 0.25, 0.5));
  else if (kind === 'sakayik') (ring(22, 46, a, 0.8), ring(15, 31, a, 0.76, 0.5), ring(9, 16, b, 0.7));
  else if (kind === 'halka') (ring(26, 45, a, 0.86), ring(8, 15, b, 0.15));
  else if (kind === 'sogut') ring(18, 40, a, 0.05, 0, 0.6);
  else (ring(9, 46, a, 0.1, 0, 1.3), ring(9, 29, b, 0.6, 0.5));
  return { lines, tips };
}

/** Ana ekranda o gece duran fişekler: w eninde, tepelerin (far) üstündeki gökte. slot değiştikçe yerleri ve biçimleri değişir */
export function stillSky(w: number, far: number, slot: number): string {
  const most = Math.min(far * 0.46, w * 0.17);
  return [0.5, 0.8, 0.22].map((at, j) => {
    const r = most * [1, 0.72, 0.58][j] * (0.9 + hash(slot, j) * 0.2);
    const [x, y] = [w * (at + (hash(slot, j + 3) - 0.5) * 0.1), Math.max(r + 4, far * [0.42, 0.34, 0.6][j])];
    const { lines, tips } = shellOf(slot + j * 3);
    const glow = SHELLS[(slot + j * 3) % SHELLS.length].a;
    // Işığı kenarsız söner: duvar kâğıdında düz daireler balon gibi görünürdü
    return `<defs><radialGradient id="fisek${j}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${glow}" stop-opacity="0.22"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.35)}" fill="url(#fisek${j})"/><g transform="translate(${n(x)} ${n(y)}) scale(${n(r / 50)}) rotate(${Math.round(hash(slot, j + 6) * 40)})">${lines}${tips}</g>`;
  }).join('');
}
