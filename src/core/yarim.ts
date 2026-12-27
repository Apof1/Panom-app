import { File, Paths } from 'expo-file-system';

import { NEW, type Said } from './kutu';

/**
 * Yarım kalan satırlar (AddLine): süzgeç değişince kutu sökülür, yazı ve seçilenler burada bekler.
 * whole: telefonda saklanan yazı. Yalnız yazı saklanır, Said değil: biçimi güncellemeden güncellemeye değişir. Seçilenler yazıya dökülmüştür (draftOf)
 */
export const drafts: Record<string, Said & { whole: string }> = {};

const file = () => new File(Paths.document, 'yarim.json');
/** Dosyada duran: aynısı yeniden yazılmaz */
let stored = '{}';

/** Uygulama arkaya geçerken, yenilenmeden önce ve satır boşalınca (eklenen iş geri gelmesin) yazılır. Hemen biter: Android arkadaki uygulamayı her an kapatabilir */
export function keepDrafts(): void {
  const now = JSON.stringify(Object.fromEntries(Object.entries(drafts).flatMap(([line, x]) => (x.whole.trim() ? [[line, x.whole]] : []))));
  if (now === stored) return;
  try {
    file().writeSync(now);
    stored = now;
  } catch {
    // Yazılamadıysa yazı bellekte durur, sonraki seferde yeniden denenir
  }
}

/** Açılışta, ilk satır çizilmeden. Tanımadığı her şeyi atar: bozuk dosya uygulamayı düşürmesin */
export function readDrafts(): void {
  try {
    if (!file().exists) return;
    stored = file().textSync();
    const all: unknown = JSON.parse(stored);
    if (!all || typeof all !== 'object' || Array.isArray(all)) return;
    for (const [line, text] of Object.entries(all)) if (typeof text === 'string' && text.trim()) drafts[line] ??= { ...NEW, text, whole: text };
  } catch {
    // Okunamayan yarım satır yoktur
  }
}
