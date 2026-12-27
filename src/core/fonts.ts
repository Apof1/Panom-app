/** Yalnızca telefonda hazır bulunan yazı tipleri: ana ekrandaki canlı saat dışarıdan yazı tipi alamaz */
export type Font = {
  id: string;
  name: string;
  /** Android'in aile adı; uygulama ekranlarında kullanılır */
  family?: string;
  /** Widget çiziminde kullanılan ad. "android-" yamadaki çözücüye gider */
  svg: string;
  /** Harflerin varsayılana göre genişliği */
  k: number;
  /** Bütün harfleri aynı genişlikte olan yazıda bir harfin eni, yazı boyunun katı */
  each?: number;
  /** SS:DD yazısının genişliği, yazı boyunun katı */
  clock: number;
  /** Çizilen boyun payı: harfleri eşit genişlikteki yazı bütün kartlarda sığsın diye biraz küçük çizilir */
  z?: number;
};

export const FONTS: Font[] = [
  { id: 'telefon', name: 'Telefonun yazısı', svg: 'sans-serif', k: 1, clock: 2.75 },
  { id: 'ince', name: 'İnce', family: 'sans-serif-light', svg: 'android-sans-serif-light', k: 1, clock: 2.75 },
  { id: 'dar', name: 'Dar', family: 'sans-serif-condensed', svg: 'android-sans-serif-condensed', k: 0.9, clock: 2.5 },
  { id: 'kitap', name: 'Kitap', family: 'serif', svg: 'serif', k: 1.02, clock: 2.8 },
  { id: 'daktilo', name: 'Daktilo', family: 'monospace', svg: 'monospace', k: 1, each: 0.6, clock: 3.15, z: 0.86 },
  { id: 'el', name: 'El yazısı', family: 'cursive', svg: 'android-cursive', k: 0.95, clock: 2.75 },
];
export const fontOf = (id: string): Font => FONTS.find(f => f.id === id) ?? FONTS[0];
