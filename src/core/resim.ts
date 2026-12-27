import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import { decode } from './kilit';
import { n } from './svg';

/** Bir çizgi: rengin sırası, kalınlığı ve 0-1000 arası x, y noktaları */
export type Stroke = { c: number; w: number; p: number[] };
export const SIDE = 1000;
/** Koyu camın üstünde tebeşir gibi görünen renkler. Sırası değişmesin: çizimler sırayı saklar */
export const COLORS = ['#FFFFFF', '#FFD166', '#FF7A6B', '#7FE0B5', '#7CC4FF', '#D9A6FF'];
export const WIDTHS = [12, 26, 54];
export const MOST_POINTS = 5000;
/** Gönderilebilir mi. Karşıdaki de aynı sınıra bakar: burada kabul edilen orada geri çevrilmesin */
export const fits = (s: Stroke[]) => JSON.stringify(s).length <= 44000 && s.reduce((sum, x) => sum + x.p.length / 2, 0) <= MOST_POINTS;

/** Düz giden yerdeki noktalar atılır, çizginin biçimi en çok `off` kadar değişir */
export function thin(p: number[], off = 2.5): number[] {
  const count = p.length / 2;
  if (count < 3) return p;
  const keep = new Uint8Array(count);
  keep[0] = keep[count - 1] = 1;
  const parts: [number, number][] = [[0, count - 1]];
  while (parts.length) {
    const [a, b] = parts.pop()!;
    const [x, y] = [p[a * 2], p[a * 2 + 1]];
    const [dx, dy] = [p[b * 2] - x, p[b * 2 + 1] - y];
    const long = Math.hypot(dx, dy);
    let [far, at] = [off, 0];
    for (let i = a + 1; i < b; i++) {
      const [u, v] = [p[i * 2] - x, p[i * 2 + 1] - y];
      const d = long ? Math.abs(u * dy - v * dx) / long : Math.hypot(u, v);
      if (d > far) [far, at] = [d, i];
    }
    if (at) {
      keep[at] = 1;
      parts.push([a, at], [at, b]);
    }
  }
  return p.filter((_, i) => keep[i >> 1]);
}
/** Noktaların arasından geçen yumuşak yol; tek nokta da görünür */
export function pathOf(p: number[]): string {
  if (p.length < 4) return `M${p[0]} ${p[1]}h0.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${n((p[i] + p[i + 2]) / 2)} ${n((p[i + 1] + p[i + 3]) / 2)}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}
export const drawn = (s: Stroke[]) => s.map(x => `<path d="${pathOf(x.p)}" fill="none" stroke="${COLORS[x.c]}" stroke-width="${x.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
/** Karşıdan gelen çizim: SVG'ye girecek her şey sayı ve sınırların içinde mi. Değilse null */
export function readSketch(raw: unknown): Stroke[] | null {
  if (!Array.isArray(raw)) return null;
  const good = raw.length > 0 && raw.every(s => s && Number.isInteger(s.c) && !!COLORS[s.c] && Number.isFinite(s.w) && s.w > 0 && s.w <= 100 && Array.isArray(s.p) && s.p.length >= 2 && s.p.length % 2 === 0 && s.p.every((v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= SIDE));
  const clean: Stroke[] = good ? raw.map(({ c, w, p }) => ({ c, w, p })) : [];
  return good && fits(clean) ? clean : null;
}

/** Çizimin ilk u kadarı (0-1): çizildiği sırayla belirir */
export function begun(s: Stroke[], u: number): Stroke[] {
  let left = Math.max(1, Math.ceil(s.reduce((n, x) => n + x.p.length / 2, 0) * u));
  return s.flatMap(x => {
    const take = Math.min(left, x.p.length / 2);
    left -= take;
    return take > 0 ? [{ ...x, p: x.p.slice(0, take * 2) }] : [];
  });
}
/** En büyük fotoğraf, base64 harf */
export const MOST_PHOTO = 230000;
/** JPEG başlığında yazan uzun kenar, okunamazsa 0. Birkaç yüz harf dev bir resim tarif edebilir, onu açan telefonun belleği biter */
function sideOf(photo: string): number {
  const b = decode(photo.slice(0, 16000).replace(/\+/g, '-').replace(/\//g, '_'));
  for (let i = 2; i + 8 < b.length && b[i] === 0xff; i += 2 + ((b[i + 2] << 8) | b[i + 3])) {
    const kind = b[i + 1];
    // Resmin ölçüsü C0-CF arası işaretlerdedir; C4, C8 ve CC başka şeylerdir
    if (kind >= 0xc0 && kind <= 0xcf && kind !== 0xc4 && kind !== 0xc8 && kind !== 0xcc) return Math.max((b[i + 5] << 8) | b[i + 6], (b[i + 7] << 8) | b[i + 8]);
  }
  return 0;
}
/** Karşıdan gelen fotoğraf: SVG'ye girecek, yalnızca bizim çektiğimiz boyda bir JPEG olabilir */
export function readPhoto(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > MOST_PHOTO || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(raw)) return null;
  const side = sideOf(raw);
  return side > 0 && side <= 1200 ? raw : null;
}

/** Çizimler ayrı kayıtlarda, fotoğraflar dosyada durur: her değişiklikte bütün durumla birlikte yazılmazlar */
const key = (id: string) => `panom.cizim.${id}`;
const album = () => new Directory(Paths.document, 'ikimiz');
const photoOf = (id: string) => new File(album(), `${id}.jpg`);
export const photoUri = (id: string) => photoOf(id).uri;
export const saveSketch = (id: string, s: Stroke[]) => AsyncStorage.setItem(key(id), JSON.stringify(s));
export async function savePhoto(id: string, photo: string): Promise<void> {
  album().create({ intermediates: true, idempotent: true });
  await photoOf(id).write(photo, { encoding: 'base64' });
}
export async function removeSketch(id: string): Promise<void> {
  const photo = photoOf(id);
  if (photo.exists) photo.delete();
  await AsyncStorage.removeItem(key(id));
}
export async function loadPhoto(id: string): Promise<string | null> {
  const photo = photoOf(id);
  return photo.exists ? photo.base64() : null;
}
export async function loadSketch(id: string): Promise<Stroke[] | null> {
  const raw = await AsyncStorage.getItem(key(id));
  return raw ? (JSON.parse(raw) as Stroke[]) : null;
}
