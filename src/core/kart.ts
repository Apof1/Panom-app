import { CARDS } from './cards';
import type { Layer } from './oda';
import { ART } from './pet-art';
import { fallOf } from './scenes';
import { sunSeen } from './sky';
import type { State } from './store';
import { nowOf } from './weather';

type Sky = 'acik' | 'kapali' | 'sis' | 'yagmur' | 'kar';
type Part = 'gun' | 'batim' | 'gece';
/** face: yüzün kutusu (sol, üst, sağ, alt) ve başın tepesi, resmin yüzdesi. months: yalnızca o aylarda. warm: 22 derecenin altında görünmez. right: geniş kartta saat sağda durur, solda gövdesini ya da elindekini örtüyordu */
type Card = { face: [number, number, number, number]; top: number; sky: Sky[]; part: Part[]; months?: number[]; warm?: true; right?: true };
const ALL: Part[] = ['gun', 'batim', 'gece'];
const WINTER = [11, 12, 1, 2, 3];
/** Resimlere bakılarak yazıldı: yeni gezinin kartı buraya da eklenir (npm test bakar) */
export const SCENES: Record<string, Card> = {
  claude_cadi: { face: [45, 32, 60, 40], top: 17, sky: ['acik', 'kapali'], part: ['gece'], months: [10, 11] },
  claude_kale: { face: [41, 17, 56, 25], top: 11, sky: ['acik'], part: ['batim'], months: WINTER },
  claude_kimono: { face: [41, 21, 56, 29], top: 14, sky: ['acik', 'kapali'], part: ['gun'], months: [9, 10, 11], right: true },
  claude_kis: { face: [36, 33, 62, 50], top: 18, sky: ['kar'], part: ALL, right: true },
  claude_kutuphane: { face: [31, 35, 49, 45], top: 27, sky: ['yagmur', 'sis'], part: ALL },
  claude_maden: { face: [45, 35, 64, 46], top: 27, sky: ['kapali'], part: ['gece'], right: true },
  claude_pijama: { face: [46, 33, 65, 45], top: 27, sky: ['acik'], part: ['gece'], warm: true, right: true },
  claude_siber: { face: [43, 37, 56, 45], top: 33, sky: ['yagmur'], part: ['batim', 'gece'] },
  claude_sorf: { face: [62, 42, 73, 50], top: 38, sky: ['acik'], part: ['gun'], warm: true },
  claude_teras: { face: [41, 24, 56, 33], top: 17, sky: ['acik'], part: ['batim', 'gece'] },
  claude_topuz: { face: [51, 26, 64, 33], top: 20, sky: ['kapali'], part: ['gun'] },
  claude_uzay: { face: [33, 62, 48, 73], top: 61, sky: ['acik'], part: ['gece'], right: true },
  claude_yaz: { face: [40, 16, 58, 29], top: 7, sky: ['acik'], part: ['gun'], months: [4, 5, 6, 7, 8, 9], right: true },
  kedi_kabak: { face: [35, 33, 64, 49], top: 28, sky: ['acik', 'kapali'], part: ['gun', 'batim'], months: [10, 11] },
  kedi_kale: { face: [35, 36, 65, 52], top: 32, sky: ['acik'], part: ['gece'], months: WINTER },
  kedi_kar: { face: [33, 54, 58, 69], top: 50, sky: ['kar'], part: ALL, right: true },
  kedi_kitaplik: { face: [28, 37, 50, 51], top: 30, sky: ['kapali', 'yagmur', 'sis'], part: ['gun', 'batim'] },
  kedi_tekne: { face: [37, 28, 70, 46], top: 24, sky: ['acik'], part: ['gun', 'batim'] },
  kedi_uzay: { face: [42, 28, 79, 50], top: 22, sky: ['acik', 'kapali'], part: ['gece'] },
  yak_cicek: { face: [24, 42, 57, 64], top: 27, sky: ['acik'], part: ['gun'], months: [3, 4, 5, 6] },
  yak_dag: { face: [51, 27, 71, 42], top: 17, sky: ['acik', 'sis'], part: ['batim'] },
  yak_deniz: { face: [48, 40, 73, 56], top: 29, sky: ['acik'], part: ['gun'], warm: true },
  yak_kitaplik: { face: [33, 49, 66, 68], top: 37, sky: ['kapali', 'yagmur', 'kar'], part: ALL, right: true },
  yak_simit: { face: [37, 49, 65, 67], top: 36, sky: ['acik', 'kapali'], part: ['gun', 'batim'], right: true },
  yak_uzay: { face: [26, 34, 54, 52], top: 23, sky: ['acik', 'kapali'], part: ['gece'] },
};
/** Daha geziye çıkılmadan da duranlar: gün batımı, gece, gündüz */
const HOME = ['claude_kale', 'kedi_kale', 'yak_simit'];

const skyOf = (code: number): Sky => (fallOf(code) === 'Kar' ? 'kar' : fallOf(code) ? 'yagmur' : code > 3 ? 'sis' : code === 3 ? 'kapali' : 'acik');
/**
 * O ana en çok uyan kartpostal. Yalnızca hava ya da günün bölümü değişince değişir; eşit uyanlar her gün sırayla gelir.
 * Gelmiş ama daha açılmamış kart sürprizdir, burada görünmez.
 */
export function postcardOf(s: State, now: number): string {
  const { album } = s.pet;
  const hour = nowOf(s.weather, now);
  const { alt } = sunSeen(now, s.place.lat, s.place.lon);
  const [sky, part] = [skyOf(hour?.code ?? 0), alt > 7 ? 'gun' : alt > -7 ? 'batim' : 'gece'] as [Sky, Part];
  const day = new Date(now);
  // Gece başladığı güne aittir: kart gece yarısı değişmesin
  if (part === 'gece' && day.getHours() < 12) day.setDate(day.getDate() - 1);
  const score = (id: string) => {
    const c = SCENES[id];
    const off = (c.months && !c.months.includes(day.getMonth() + 1)) || (c.warm && (hour?.temp ?? 0) < 22);
    return (c.part.includes(part) ? 6 : 0) + (c.sky.includes(sky) ? 4 : 0) + (sky !== 'acik' && c.sky.includes('kapali') ? 1 : 0) - (off ? 20 : 0);
  };
  const pool = [...new Set([...album.map(c => c.id), ...HOME])].filter(id => id in SCENES && !album.some(c => c.id === id && !c.seen));
  const cards = pool.length ? pool : HOME;
  const best = Math.max(...cards.map(score));
  const fit = cards.filter(id => score(id) === best);
  return fit[Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000) % fit.length];
}

export type Box = { x: number; y: number; w: number; h: number };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Kartpostalın eni, boyunun katı */
const SHAPE = 3 / 4;
/** Yüz, H boyundaki yerin neresinde. Yer yüzden basıksa yüzün yalnızca ortası sayılır */
export function faceIn({ art, x, y, w, h }: Layer, H: number): { cx: number; cy: number; rx: number; ry: number } {
  const [l, t, r, b] = SCENES[art].face.map(v => v / 100);
  return { cx: x + ((l + r) / 2) * w, cy: y + ((t + b) / 2) * h, rx: ((r - l) / 2) * w, ry: Math.min(((b - t) / 2) * h, H / 2 - 3) };
}
/** Kartpostalın W x H'lik yere kırpılışı: yer dolar, yüz görünür ve yazıların (busy) arkasında kalmaz. Olmuyorsa null. aim: yüzün ortası enin neresinde olsun; yana kaymak için resim biraz büyür */
export function cropOf(id: string, W: number, H: number, busy: Box[], aim = 0.5): Layer | null {
  const { face: [l, t, r, b], top } = SCENES[id];
  // Yüzde birlik pay: yuvarlanan boyutta kenarda boşluk kalmasın
  for (const zoom of aim === 0.5 ? [1.01, 1.1, 1.2, 1.3, 1.4] : [1.2]) {
    const w = Math.max(W, H * SHAPE) * zoom;
    const h = w / SHAPE;
    const x = clamp(W * aim - ((l + r) / 200) * w, W - w, 0);
    const mid = ((t + b) / 200) * h;
    // Başın tepesi görünür, küçük duran kişinin üstünde gök de kalır; ama yüz ortadan aşağı inmez. Yer yoksa resim yukarı kayar
    for (let y = Math.min(h - H, Math.max(0, mid - H * 0.5, Math.min((top / 100) * h - 6, mid - H * 0.36))); y <= h - H; y += 2) {
      const layer = { art: id, x, y: -y, w, h };
      const { cx, cy, rx, ry } = faceIn(layer, H);
      if (cy - ry < 2) break;
      if (cy + ry <= H - 2 && !busy.some(q => ((clamp(cx, q.x, q.x + q.w) - cx) / rx) ** 2 + ((clamp(cy, q.y, q.y + q.h) - cy) / ry) ** 2 < 1)) return layer;
    }
  }
  return null;
}

/** Çizimdeki resmin dosyası: petin resimleri ve kartpostallar */
export const pictureOf = (art: string) => ART[art] ?? CARDS[art];
