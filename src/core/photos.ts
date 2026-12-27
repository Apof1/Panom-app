import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

import { within, type Photo, type State } from './store';

/** Fotoğraflar ayrı kayıtlarda durur: her not değişikliğinde yeniden yazılmazlar */
const PHOTO = 'panom.photo.';
const key = (id: number) => PHOTO + id;
export const readPhoto = (id: number) => AsyncStorage.getItem(key(id));
export const writePhoto = (id: number, base64: string) => AsyncStorage.setItem(key(id), base64);
/** Listede olmayan ve artık geri alınamayan (Ayarlar, "Son silinen") fotoğrafların kaydını siler. Numara, eklendiği andır: az önce yazılan listeye girmemiş olabilir, kalır */
export async function sweepPhotos({ photos, undo }: Pick<State, 'photos' | 'undo'>, now = Date.now()): Promise<void> {
  const kept = new Set(photos.map(p => p.id));
  if (undo && within(undo.when, 24 * 3600000, now)) for (let u: State['undo'] = undo; u; u = u.before) if (u.list === 'photos') for (const { item } of u.gone) kept.add((item as Photo).id);
  const old = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith(PHOTO)).map(k => Number(k.slice(PHOTO.length)));
  await Promise.all(old.filter(id => !kept.has(id) && id < now - 600000).map(id => AsyncStorage.removeItem(key(id))));
}

const COVER = 'panom.kapak';
/** Günün animesinin kapağı, data: adresi olarak. Yalnızca sonuncusu saklanır. */
export async function readCover(id: number): Promise<string | null> {
  const raw = await AsyncStorage.getItem(COVER);
  const saved = raw ? (JSON.parse(raw) as { id: number; data: string }) : null;
  return saved?.id === id ? saved.data : null;
}
export async function saveCover(id: number, url: string): Promise<void> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const blob = await r.blob();
  const data = await new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  if (!data.startsWith('data:image/')) throw new Error('Kapak resim değil');
  await AsyncStorage.setItem(COVER, JSON.stringify({ id, data }));
}

/** Tarihte bugünün fotoğrafları, adresine göre base64 JPEG. Dosyada durur: notların yazıldığı depo 6 MB'ı geçemez */
const shotsFile = () => new File(Paths.document, 'tarih.json');
export const readShots = async (): Promise<Record<string, string>> => (shotsFile().exists ? JSON.parse(shotsFile().textSync()) : {});
/** İstenenler dışında fotoğraf saklanmaz. Yeni inen olduysa true */
export async function keepShots(urls: string[], load: (url: string) => Promise<string | null | undefined>): Promise<boolean> {
  // Bozulan kayıt fotoğrafları sonsuza dek durdurmasın
  const old = await readShots().catch((): Record<string, string> => ({}));
  const kept: Record<string, string> = {};
  for (const url of urls) {
    const data = old[url] ?? (await load(url).catch(() => null));
    if (data) kept[url] = data;
  }
  if (Object.keys(kept).join() === Object.keys(old).join()) return false;
  shotsFile().writeSync(JSON.stringify(kept));
  return urls.some(url => kept[url] && !old[url]);
}

const image = (id: string) => `panom.liste.${id}`;
/** Çalma listesi kapağı, base64 JPEG. Adresi değişmişse eskisi sayılmaz: null */
export async function readImage(id: string, url: string): Promise<string | null> {
  const raw = await AsyncStorage.getItem(image(id));
  const saved = raw ? (JSON.parse(raw) as { url: string; data: string }) : null;
  return saved?.url === url ? saved.data : null;
}
export const saveImage = (id: string, url: string, data: string) => AsyncStorage.setItem(image(id), JSON.stringify({ url, data }));
export const removeImage = (id: string) => AsyncStorage.removeItem(image(id));
