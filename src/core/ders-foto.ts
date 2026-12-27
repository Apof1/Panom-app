import { Directory, File, Paths } from 'expo-file-system';

import { NEAR, lessonsOn, type Slot } from './ders';
import { keyOf, termOf } from './ders-not';
import { addDays } from './plan';
import { dayKey, readState, undoing, update, within, type State, type Undo } from './store';

/**
 * Tahta fotoğrafları: her biri çekildiği saatteki dersindir. Resim `tahta/<defter>/<an>.jpg` dosyasıdır, adı çekildiği andır;
 * durumda yalnız defterin numarası ve dersin adı durur (`boards`). Dersin adı değişince dosyaya dokunulmaz, programdan silinen dersin defteri kalır,
 * aynı adı taşıyan iki defter tek görünür.
 */
/**
 * Uzun kenar. 2048'i geçen resmi uygulama yarı boyda açar (Fresco, MAX_BITMAP_DIMENSION): daha büyüğü saklansa tebeşir daha bulanık okunurdu.
 * 12 megapiksellik fotoğrafın (4080) tam yarısıdır: telefon onu bütünüyle açmadan küçültür
 */
export const SIDE = 2040;
const DAY = 24 * 3600000;

/** Fotoğraf makinesinin yazdığı an, telefonun saatiyle ("2026:12:24 13:41:07"). Ekran görüntüsünde ve WhatsApp'tan gelende yoktur */
export function takenAt(exif: Record<string, unknown> | null | undefined): number | undefined {
  for (const tag of ['DateTimeOriginal', 'DateTimeDigitized', 'DateTime']) {
    const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)(?::(\d\d))?/.exec(String(exif?.[tag] ?? ''));
    if (m && +m[1] > 2000) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)).getTime();
  }
}
/**
 * O anda süren ders; sürmüyorsa az önce biten (tahta silinmeden çekilir), o da yoksa birazdan başlayan.
 * Önceki dönemin fotoğrafı bu dönemin programına bakmaz. Dönem yazılmadıysa tahminidir, üç hafta payı vardır
 */
export function lessonAt(s: State, at: number, now: number): Slot | undefined {
  const term = termOf(now, s.school.term);
  const day = dayKey(at);
  if (day < (term.typed ? term.from : addDays(term.from, -21))) return undefined;
  const far = (x: Slot) => (at < x.start ? NEAR + x.start - at : Math.max(0, at - x.stop));
  return lessonsOn(s, day).filter(x => at >= x.start - NEAR && at <= x.stop + NEAR).sort((a, b) => far(a) - far(b))[0];
}

const boardsOf = (s: Pick<State, 'boards'>, name: string) => s.boards.filter(b => keyOf(b.name) === keyOf(name));
/** Dersin defteri yoksa açılır */
export const withBoard = (name: string) => (s: State): State => (boardsOf(s, name).length ? s : { ...s, boards: [...s.boards, { id: s.next, name: name.trim() }], next: s.next + 1 });

/** key: "12/1766572867000.jpg" */
export type Shot = { key: string; at: number };
const album = (id: number | string) => new Directory(Paths.document, 'tahta', String(id));
const fileOf = (key: string) => new File(album(key.split('/')[0]), key.split('/')[1]);
const uris = new Map<string, string>();
/** Adresi bir kez sorulur: her File telefonda bir nesnedir */
export function shotUri(key: string): string {
  if (!uris.has(key)) uris.set(key, fileOf(key).uri);
  return uris.get(key)!;
}
/** Defterlerin son okunan hâli: kâğıt her çizildiğinde klasöre bakılmaz */
const seen = new Map<number, string[]>();
let turn = 0;
const watchers = new Set<() => void>();
export const watchShots = (tell: () => void) => {
  watchers.add(tell);
  return () => void watchers.delete(tell);
};
/** Dosyalar durumun dışındadır: her değiştiklerinde artar, ekran bununla yenilenir */
export const shotsTurn = () => turn;
const remember = (id: number, files: string[]) => {
  seen.set(id, files);
  turn++;
  watchers.forEach(tell => tell());
};
function filesOf(id: number): string[] {
  const dir = album(id);
  if (!seen.has(id)) {
    const all = dir.exists ? dir.list() : [];
    // Uygulama yazarken kapanmıştır
    for (const x of all) if (x instanceof File && x.name.endsWith(HALF)) x.delete();
    seen.set(id, all.map(x => x.name).filter(x => x.endsWith('.jpg')));
  }
  return seen.get(id)!;
}
/** Dersin fotoğrafları, yenisi önce; silinenler yok */
export function shotsOf(s: Pick<State, 'boards' | 'binned'>, name: string): Shot[] {
  const gone = new Set(s.binned);
  return boardsOf(s, name).flatMap(b => filesOf(b.id).map(file => ({ key: `${b.id}/${file}`, at: parseInt(file, 10) }))).filter(x => !gone.has(x.key)).sort((a, b) => b.at - a.at || b.key.localeCompare(a.key));
}
/** Fotoğrafı olan dersler, programda olmayanlar da; en son çekileni önce */
export const albumsOf = (s: Pick<State, 'boards' | 'binned'>) =>
  s.boards.filter((b, i) => s.boards.findIndex(x => keyOf(x.name) === keyOf(b.name)) === i).map(b => ({ name: b.name, shots: shotsOf(s, b.name) })).filter(x => x.shots.length).sort((a, b) => b.shots[0].at - a.shots[0].at);

/** Yazılması bitmemiş resmin eki: yarıda kesilen yazma deftere bozuk resim bırakmaz */
const HALF = '.yarim';
/** Boşta duran ad: aynı saniyede çekilen ikincisi -2 olur */
const freeName = (names: string[], at: number) => {
  let file = `${at}.jpg`;
  for (let i = 2; names.includes(file); i++) file = `${at}-${i}.jpg`;
  return file;
};
/** Fotoğrafı deftere yazar. O anda çekilmiş aynı boyda bir dosya varsa o fotoğraftır: ikinci kez seçilen çoğalmaz (fresh: false) */
async function saveShot(id: number, at: number, jpeg: string): Promise<{ key: string; fresh: boolean }> {
  const names = filesOf(id);
  const size = (jpeg.length / 4) * 3 - (jpeg.endsWith('==') ? 2 : jpeg.endsWith('=') ? 1 : 0);
  const same = names.find(x => parseInt(x, 10) === at && fileOf(`${id}/${x}`).size === size);
  if (same) return { key: `${id}/${same}`, fresh: false };
  album(id).create({ intermediates: true, idempotent: true });
  const half = new File(album(id), `${at}${HALF}`);
  await half.write(jpeg, { encoding: 'base64' });
  return { key: takeIn(id, at, half), fresh: true };
}
/** Hazır dosya deftere taşınır */
function takeIn(id: number, at: number, from: File): string {
  const file = freeName(filesOf(id), at);
  from.moveSync(fileOf(`${id}/${file}`));
  remember(id, [...filesOf(id), file]);
  return `${id}/${file}`;
}

/** own: uygulamanın kamerasından, başka kopyası yoktur */
export type Picked = { uri: string; exif?: Record<string, unknown> | null; own?: boolean };
export type Sorted = { /** Dersin adı ve ona giden sayı */ where: Map<string, number>; /** Zaten defterde olan */ twice: number; /** Açılamayan */ bad: number; /** Dersi bulunamayan */ loose: Picked[] };
/** Yerine giden ya da vazgeçilen fotoğrafın tam boy kopyası telefonda yer tutmasın */
export const letGo = (list: Picked[]) =>
  list.forEach(x => {
    try {
      new File(x.uri).delete();
    } catch {
      // Zaten yok
    }
  });
/** Yarıda kalan seçmelerin tam boy kopyaları telefonda yer tutmasın; bir saatten yenisi daha işleniyor olabilir */
export function sweepPicked(): void {
  const dir = new Directory(Paths.cache, 'ImagePicker');
  if (dir.exists) for (const x of dir.list()) if (x instanceof File && (x.lastModified ?? 0) < Date.now() - 3600000) x.delete();
}
/** Fotoğraflar çekildikleri saatteki derse gider, o saatte ders yoksa open'a; open da boşsa geri verilir (loose). shrink: resmi küçültüp base64 JPEG verir */
export async function sortShots(list: Picked[], open: string, shrink: (uri: string, side: number) => Promise<string>, onStep: (done: number) => void): Promise<Sorted> {
  const r: Sorted = { where: new Map(), twice: 0, bad: 0, loose: [] };
  const now = Date.now();
  for (const [i, x] of list.entries()) {
    onStep(i);
    const at = takenAt(x.exif);
    const name = (at && lessonAt(await readState(), at, now)?.name) || open;
    if (!name) {
      r.loose.push(x);
      continue;
    }
    // Çekildiği an bilinmiyorsa eklendiği andır
    const when = at ?? now + i;
    const count = (to: string) => r.where.set(to, (r.where.get(to) ?? 0) + 1);
    try {
      const jpeg = await shrink(x.uri, SIDE);
      const [board] = boardsOf(await update(withBoard(name)), name);
      const { key, fresh } = await saveShot(board.id, when, jpeg);
      // Az önce silinmişse geri gelir
      const back = (await readState()).binned.includes(key);
      if (back) await update(s => ({ ...s, binned: s.binned.filter(k => k !== key) }));
      if (fresh || back) count(board.name);
      else r.twice++;
    } catch {
      // Yer kalmadıysa ya da resim küçültülemediyse: galeriden seçilenin aslı galeridedir, kameranınki deftere olduğu gibi girer. Tahta silinmiş olabilir
      if (!x.own) r.bad++;
      else {
        try {
          const [board] = boardsOf(await update(withBoard(name)), name);
          album(board.id).create({ intermediates: true, idempotent: true });
          takeIn(board.id, when, new File(x.uri));
          count(board.name);
        } catch {
          r.bad++;
          // Kamera klasöründe kalır, silinmez
          continue;
        }
      }
    }
    letGo([x]);
  }
  return r;
}
/** "8 Devre Analizi, 3 Olasılık" */
export const sortedText = ({ where, twice, bad }: Sorted) => [...[...where].sort((a, b) => b[1] - a[1]).map(([name, n]) => `${n} ${name}`), ...(twice ? [`${twice} zaten vardı`] : []), ...(bad ? [`${bad} açılamadı`] : [])].join(', ');

/** Yanlış derse giden fotoğraf öteki dersin defterine geçer */
export async function moveShot(key: string, name: string): Promise<void> {
  const [board] = boardsOf(await update(withBoard(name)), name);
  const [from, old] = key.split('/');
  if (+from === board.id) return;
  const file = freeName(filesOf(board.id), parseInt(old, 10));
  album(board.id).create({ intermediates: true, idempotent: true });
  fileOf(key).moveSync(fileOf(`${board.id}/${file}`));
  remember(board.id, [...filesOf(board.id), file]);
  remember(+from, filesOf(+from).filter(x => x !== old));
}
/** Silinen fotoğraf dosyasında durur, yalnız görünmez: geri alınabilir */
export const binShots = (keys: string[], now = Date.now()) => (s: State): State => ({ ...s, binned: [...s.binned, ...keys], undo: undoing(s, 'tahta', keys.map(item => ({ at: 0, item })), now) });
/** Artık geri alınamayacak olanlar telefondan da silinir */
export async function sweepShots(): Promise<void> {
  const s = await readState();
  const held = new Set<unknown>();
  for (let u: Undo | null = s.undo; u; u = u.before) if (u.list === 'tahta' && within(u.when, DAY, Date.now())) u.gone.forEach(x => held.add(x.item));
  const old = s.binned.filter(k => !held.has(k));
  if (!old.length) return;
  for (const key of old) {
    const [id, file] = key.split('/');
    if (fileOf(key).exists) fileOf(key).delete();
    remember(+id, filesOf(+id).filter(x => x !== file));
  }
  await update(x => ({ ...x, binned: x.binned.filter(k => !old.includes(k)) }));
}
