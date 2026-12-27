import { flowersOf } from './cicek';
import { removeSketch } from './resim';
import { fadesAt, readState, update, type Item, type Old, type Pair, type State } from './store';

/**
 * Biten bağlantıların duvarları. Yeni bağlantı boş başlar, eskisinin duvarı buraya geçer: yalnız bu telefonda durur, okunur, silinir.
 * posta.ts duvarı buraya koyar ama buradan bir şey okumaz (npm test bakar): yeni arkadaşa ya da sunucuya giden bir yolu yoktur.
 */

/** Hepsinde en çok bu kadar şey, yeniler kalır. Çizimler AsyncStorage'dadır: toplamı 6 MB'ı geçerse uygulama hiçbir şey kaydedemez */
export const MOST_OLD = 80;

const holds = (w: Old) => w.items.length > 0 || w.flowers.length > 0;
/** Gönderilmeyi bekleyen, bağlantısı bitince artık gidemez */
const over = (x: Item): Item => (x.state === 'bekliyor' ? { ...x, state: 'olmadi' } : x);
/** Bağlantının duvarı, bitmiş hâliyle */
const wallOf = ({ with: who, items, garden }: Pair, at: number): Old[] => (who ? [{ at, with: who, items: items.map(over), flowers: flowersOf(garden) }].filter(holds) : []);

/** Okunabilecekler, yenisi önde. Bağlantı bittiyse onunki daha yerindedir, at'i 0'dır. Günü dolan fotoğraf dosyası silinmeden de görünmez */
export const oldWalls = (s: State, now: number): Old[] =>
  [...(s.pair.stage === 'bagli' ? [] : wallOf(s.pair, 0)), ...s.olds].map(w => ({ ...w, items: w.items.filter(x => fadesAt(x) > now) })).filter(holds);
/** Karşıdan gelen bir kimlik eski duvarda varsa: ne eskinin üstüne yazılır ne "aldım" denir */
export const isOld = (s: State, id: string): boolean => s.olds.some(w => w.items.some(x => x.id === id));

/** Duvar buraya geçer, blank bağlantıyı boşaltır. İkisi tek seferde yazılır: arada kapanan uygulama duvarı yitirmez, yarısını yenisine bırakmaz */
export async function shelve(blank: (s: State) => State): Promise<void> {
  const before = await readState();
  const { olds } = await update(s => {
    let room = MOST_OLD;
    const fit = (w: Old): Old => {
      const items = room > 0 ? w.items.slice(-room) : [];
      room -= items.length;
      return { ...w, items };
    };
    return blank({ ...s, olds: [...wallOf(s.pair, Date.now()), ...s.olds].map(fit).filter(holds) });
  });
  const kept = new Set(olds.flatMap(w => w.items.map(x => x.id)));
  const gone = [before.pair, ...before.olds].flatMap(w => w.items).filter(x => !kept.has(x.id));
  await Promise.all(gone.map(x => removeSketch(x.id))).catch(() => undefined);
}
/** "Sil": o duvar dosyalarıyla gider */
export async function dropOld(at: number): Promise<void> {
  const wall = (await readState()).olds.find(w => w.at === at);
  await Promise.all((wall?.items ?? []).map(x => removeSketch(x.id)));
  await update(s => ({ ...s, olds: s.olds.filter(w => w.at !== at) }));
}
/** Günü dolan fotoğraflar dosyasıyla silinir, eski duvarlardakiler de. Önce dosya: arada kapanırsa kaydı durur, yeniden denenir */
export async function dropPhotos(now = Date.now()): Promise<void> {
  const { pair, olds } = await readState();
  const gone = [pair, ...olds].flatMap(w => w.items).filter(x => fadesAt(x) <= now);
  if (!gone.length) return;
  await Promise.all(gone.map(x => removeSketch(x.id)));
  const rest = (items: Item[]) => items.filter(x => fadesAt(x) > now);
  await update(s => ({ ...s, pair: { ...s.pair, items: rest(s.pair.items) }, olds: s.olds.map(w => ({ ...w, items: rest(w.items) })).filter(holds) }));
}
