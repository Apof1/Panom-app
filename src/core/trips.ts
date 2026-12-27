import { CARDS } from './cards';
import type { Kind, Outfit } from './character';

/** Gezi kaça mal olur */
export const FARE = 3;
/** Yeni kıyafet getirmediği gezide kaç kurabiyeyle döner */
export const TREAT = 2;
/** Gezi değil misafirlik: pet karşının yanındadır */
export const STAY = 'misafir';
/** Misafirlikten dönünce anlattıkları */
export const STORIES: Record<Kind, string[]> = {
  claude: ['Döndüm! Yastığın yarısını bana verdiler.', 'Geldim. Gece yarısı pencereden aynı aya baktık.', 'Döndüm çiçeğim. Sana bol bol selam yolladı.'],
  kedi: ['Döndüm. Minderini ısıttım, geri vermedim.', 'Geldim. Gece üçte koştum, kimse kızmadı.', 'Döndüm. Seni sordu. Miyav dedim.'],
  yak: ['DÖNDÜM! Kapıdan sığmadım, pencereden girdim.', 'Geldim! Halıyı çimen sandım. Özür diledim.', 'DÖNDÜM! Horlamışım, güldüler.'],
};
export type Ride = 'araba' | 'ucak' | 'tekne' | 'roket';
export type Spot = [lat: number, lon: number];
/**
 * Petin gidebildiği yerler; id kartpostalın adıdır: cards.ts, araclar/pet-hazirla.mjs.
 * where: "-da" hâli, sonuna n gelince "-dan" olur. at yoksa uzaydadır. from: kullanıcının yeri yerine buradan kalkar (tekne limandan).
 * gift: oradan getirdiği kıyafet.
 */
export type Trip = { id: string; kind: Kind; title: string; note: string; by: Ride; to: string; where: string; at?: Spot; gift?: Outfit; from?: Spot };
const [CESME, MERSIN]: Spot[] = [[38.32, 26.28], [36.78, 34.63]];
const t = (kind: Kind, id: string, title: string, note: string, by: Ride, to: string, where: string, at?: Spot, gift?: Outfit, from?: Spot): Trip => ({ kind, id: `${kind}_${id}`, title, note, by, to, where, at, gift, from });

const ALL: Trip[] = [
  t('claude', 'kale', 'Ankara Kalesi', 'Simidin yarısı güvercinlere gitti. Pazarlık edemedim.', 'araba', 'Ankara Kalesi', 'Ankara Kalesi’nde', [39.941, 32.864], 'ankara'),
  t('claude', 'kutuphane', 'Yağmurlu köşe', 'Bir bölüm daha okuyup kalkacaktım. Üç saat oldu.', 'ucak', 'Edinburgh', 'Edinburgh’da', [55.95, -3.19]),
  t('claude', 'topuz', 'Eski kütüphane', 'Merdivenin tepesinde Piksel’i uyurken buldum. Kitabı ondan ödünç aldım.', 'ucak', 'Dublin', 'Dublin’de', [53.34, -6.26], 'topuz'),
  t('claude', 'kis', 'Karlı sokak', 'Gözlüğüm buğulandı, sıcak çikolatayı burnumla buldum.', 'ucak', 'Strazburg', 'Strazburg’da', [48.58, 7.75], 'kis'),
  t('claude', 'yaz', 'Ege kıyısı', 'Dondurma eriyor, manzara erimiyor. İkisine de yetişemedim.', 'tekne', 'Datça', 'Datça’da', [36.72, 27.69], 'yaz', CESME),
  t('claude', 'sorf', 'Kürek tahtası', 'Üç kere düştüm. Dördüncüde balık alkışladı, yemin ederim.', 'araba', 'Fethiye', 'Fethiye’de', [36.62, 29.12], 'sorf'),
  t('claude', 'maden', 'Elmas madeni', 'Bir elmas daha bulup çıkacaktım çiçeğim. Söz.', 'ucak', 'Kimberley', 'Kimberley’de', [-28.74, 24.76], 'macera'),
  t('claude', 'cadi', 'Cadı ormanı', 'Kabaklar bana bakıyordu. Ben de onlara baktım. Berabere.', 'araba', 'Kara Orman', 'Kara Orman’da', [48.3, 8.2], 'cadi'),
  t('claude', 'teras', 'Teras akşamı', 'Şehrin ışıkları yandı, sana da bir masa ayırdım.', 'ucak', 'New York', 'New York’ta', [40.71, -74], 'aksam'),
  t('claude', 'siber', 'Neon sokaklar', 'Her tabela yanıp sönüyor, hiçbiri çay satmıyor.', 'ucak', 'Tokyo', 'Tokyo’da', [35.69, 139.69], 'siber'),
  t('claude', 'pijama', 'Yaz gecesi', 'Vantilatörün önünde limonata. Gezi dediğin bazen bu kadar.', 'araba', 'Adana', 'Adana’da', [36.99, 35.33]),
  t('claude', 'uzay', 'Yörünge', 'Buradan evi gördüm. Işığı açık unutmuşsun.', 'roket', 'Yörünge', 'yörüngede', undefined, 'uzay'),
  t('claude', 'kimono', 'Akçaağaç bahçesi', 'Kılıç ağırmış. Poz verip geri bıraktım.', 'ucak', 'Kyoto', 'Kyoto’da', [35.01, 135.77], 'kimono'),
  t('kedi', 'kale', 'Kale, gece', 'Bütün şehir benim. Bildirmek istedim.', 'araba', 'Ankara Kalesi', 'Ankara Kalesi’nde', [39.941, 32.864], 'pelerin'),
  t('kedi', 'kitaplik', 'En üst raf', 'Kitapların en iyi yanı üstü.', 'ucak', 'Prag', 'Prag’da', [50.09, 14.42], 'gozluk'),
  t('kedi', 'tekne', 'Balıkçı teknesi', 'Bir tane yakaladım. Kimin yakaladığını sorma.', 'tekne', 'Girit', 'Girit’te', [35.52, 24.02], 'denizci', CESME),
  t('kedi', 'kabak', 'Kabağın içi', 'Taşındım. Mektupları buraya yolla.', 'ucak', 'Salem', 'Salem’de', [42.52, -70.9], 'cadi'),
  t('kedi', 'uzay', 'Uzay istasyonu', 'Bardağı ittim, düşmedi. Burayı sevmedim.', 'roket', 'Uzay istasyonu', 'uzay istasyonunda', undefined, 'uzay'),
  t('kedi', 'kar', 'Karlı sokak', 'Soğuk, ıslak, saygısız. Bir daha gitmem. Belki yarın.', 'araba', 'Brugge', 'Brugge’de', [51.21, 3.22], 'atki'),
  t('yak', 'dag', 'Dağın tepesi', 'Memleket havası! Rüzgâr saçımı yaptı.', 'ucak', 'Himalayalar', 'Himalayalar’da', [27.99, 86.93], 'dagci'),
  t('yak', 'deniz', 'Deniz simidi', 'Simit küçükmüş. Deniz de biraz küçük kaldı.', 'ucak', 'Maldivler', 'Maldivler’de', [4.18, 73.5], 'plaj'),
  t('yak', 'simit', 'Simitçi', 'İki simit aldım, elim boş dönmeyeyim diye. Boynuzum dolu döndü.', 'araba', 'Ulus', 'Ulus’ta', [39.942, 32.856], 'simitci'),
  t('yak', 'kitaplik', 'Kütüphane', 'Üçüncü cilt en lezzetlisi.', 'tekne', 'İskenderiye', 'İskenderiye’de', [31.2, 29.92], 'profesor', MERSIN),
  t('yak', 'uzay', 'Ay', 'Çimen yok. Bir yıldız verdim, eksi.', 'roket', 'Ay', 'Ay’da', undefined, 'uzay'),
  t('yak', 'cicek', 'Papatya tarlası', 'Tacımı yemedim. Sana göstereyim diye. Zor oldu.', 'araba', 'Alpler', 'Alpler’de', [46.6, 8], 'tac'),
];
/** Kartpostalı henüz çizilmemiş yere gidilmez */
export const TRIPS = ALL.filter(x => x.id in CARDS);
export const canTravel = (kind: Kind) => TRIPS.some(x => x.kind === kind);
export const tripOf = (id: string) => TRIPS.find(x => x.id === id);
/** Kıyafeti getiren gezi */
export const giftFrom = (kind: Kind, outfit: Outfit) => TRIPS.find(x => x.kind === kind && x.gift === outfit);

/** Önce gidilmemiş yerler. Hepsi bittiyse eskilerden biri */
export function pickTrip(kind: Kind, seen: string[], random: number): Trip | undefined {
  const all = TRIPS.filter(x => x.kind === kind);
  const fresh = all.filter(x => !seen.includes(x.id));
  const list = fresh.length ? fresh : all;
  return list[Math.min(list.length - 1, Math.floor(random * list.length))];
}
