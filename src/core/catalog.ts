import type { IconName } from '../ui/kit';

import { dailyPanel, goalPanel } from './bugun';
import { logPanel, watchPanel } from './defter';
import { cardPanel } from './devre';
import { gardenPanel } from './cicek';
import { spendPanel } from './harcama';
import { meetPanel, pairPanel } from './ikimiz';
import { listPanel } from './liste';
import { sharedPanel } from './ortak';
import { golden, moment, phrase, ring, stars, ufuk } from './scenes';
import { dusk, moons, tree, wind } from './nature';
import { dreamOf } from './ogun';
import { petPanel } from './pet';
import { lessonPanel } from './ders';
import { walkPanel } from './yuruyus';
import { agenda, analog, battery, calendar, capsule, countdown, flight, focus, habit, music, photo, quote, rates, shortcuts, sunMoon, water, wheel, year, type Panel } from './panels';

/** Widget'ın seçilebilen görünümleri, sırası skins.look */
export const LOOKS: Record<string, string[]> = {
  SaatHavaWidget: ['Ayrıntılı', 'Sade', 'Gökyüzü', 'Nokta', 'Kartpostal', 'Manzara', 'Yedi gök'],
  NotlarWidget: ['İkisi birden', 'Yalnız notlar', 'Yalnız işler'],
  AnalogWidget: ['Çizgili', 'Rakamlı', 'Sade'],
  PilWidget: ['Halka', 'Sıvı', 'Çubuk', 'Koyu sıvı', 'Parlak sıvı', 'Kaça kadar'],
  SuWidget: ['Bardaklar', 'Halka', 'Sıvı', 'Mavi su', 'Dolan pet', 'Parlak su'],
  TakvimWidget: ['Ay', 'Yalnız bugün', 'Yaprak'],
  GeriSayimWidget: ['Halka', 'Büyük sayı', 'Zirve'],
  YilWidget: ['Noktalar', 'Aylar', 'Günlerin rengi'],
  SozWidget: ['Tırnaklı', 'Ortalı', 'Afiş'],
  FotografWidget: ['Çerçeveli', 'Kenarsız'],
  GunesAyWidget: ['İkisi birden', 'Yalnız güneş', 'Yalnız ay'],
  UcusWidget: ['Bütün değerler', 'Yalnız sonuç', 'Pusula', 'Üç çorap'],
  AliskanlikWidget: ['Takvim', 'Seri', 'Hepsi listede'],
  HarcamaWidget: ['Bu ay', 'Dağılım'],
  OdakWidget: ['Halka', 'Büyük sayaç', 'Odak uçuşu'],
  AjandaWidget: ['Liste', 'Yalnız sıradaki', 'Bilet'],
  DersWidget: ['Sıradaki', 'Bütün gün'],
  KurWidget: ['Üçü birden', 'Yalnız altın', 'Yalnız dolar', 'Etiket'],
  MuzikWidget: ['Canlı', 'Plak', 'Büyük tuşlar', 'Kaset'],
  CarkWidget: ['Çark', 'Yalnız sonuç'],
  KisayolWidget: ['Adlarıyla', 'Yalnız simgeler'],
  UfukWidget: ['Tepeler', 'Deniz', 'Yalnız manzara', 'Ufukta ne var'],
  SimdiWidget: ['Saatli', 'Yalnız kart'],
  CumleWidget: ['Tema zemini', 'Gökyüzü', 'Manzara'],
  HalkaWidget: ['Takvim', 'Kalan saat', 'Gök kadranı'],
  YildizWidget: ['Tema zemini', 'Gece göğü', 'Gerçek yıldızlar'],
  AltinWidget: ['Tema zemini', 'Gün batımı'],
  RuzgarWidget: ['Yön ve hız', 'Yalnız akış'],
  AgacWidget: ['Gökyüzü', 'Tema zemini', 'Manzara', 'Kuşlar'],
  BatimWidget: ['Manzara', 'Tema zemini'],
  KapsulWidget: ['Zarf', 'Yalnız gün sayısı'],
  AyTakvimiWidget: ['Bütün ay', 'Bir hafta'],
  PetWidget: ['Tema zemini', 'Tepede', 'Odasında'],
  GununWidget: ['Sırayla', 'Anime', 'Görev', 'Yemek', 'Tarihte bugün', 'Minecraft', 'Fotoğraf'],
  HedefWidget: ['Halka', 'Hepsi listede', 'Zirve'],
  ListeWidget: ['Kapaklar', 'Liste', 'En çok dinlediğim', 'Kaset rafı'],
  IkimizWidget: ['Son gelen', 'Duvar', 'Mangala', 'Yuva'],
  OrtakWidget: ['Liste', 'Kalan sayısı'],
  KavusmaWidget: ['Haritada', 'Büyük sayı'],
  CicekWidget: ['Yazılı', 'Yalnız çiçek'],
  YuruyusWidget: ['Haritada', 'Büyük sayı'],
  BolumWidget: ['Kapak solda', 'Kapak her yerde', 'Kare kare'],
  DefterWidget: ['Toplam', 'Haftalar', 'Yaylar', 'Piller'],
};
/** w, h: uygulamadaki örneğin boyutu */
export type Entry = { name: string; title: string; about: string; icon: IconName; panel: Panel; w: number; h: number; settings: boolean };
const e = (name: string, title: string, about: string, icon: IconName, panel: Panel, w: number, h: number, settings = false): Entry => ({ name, title, about, icon, panel, w, h, settings });

export const PANELS: Entry[] = [
  e('TakvimWidget', 'Takvim', 'Ay görünümü ve resmî tatiller', 'calendar-month-outline', calendar, 160, 184),
  e('AjandaWidget', 'Ajanda', 'Takvimindeki ve Panom’daki sıradaki işler', 'calendar-clock-outline', agenda, 339, 150, true),
  e('DersWidget', 'Sıradaki ders', 'Haftalık programından: hangi ders, hangi derslik, kaç dakika', 'school-outline', lessonPanel, 339, 150, true),
  e('GeriSayimWidget', 'Geri sayım', 'Beklediğin güne kaç gün kaldı', 'timer-sand', countdown, 160, 184, true),
  e('YilWidget', 'Yılın noktaları', 'Her gün bir nokta', 'dots-grid', year, 160, 184),
  e('AnalogWidget', 'Analog saat', 'Saniyesiyle işleyen klasik saat', 'clock-outline', analog, 160, 184),
  e('GunesAyWidget', 'Güneş ve ay', 'Doğuş, batış ve ayın evresi', 'weather-sunset', sunMoon, 339, 150),
  e('UcusWidget', 'Uçuş havası', 'Drone için rüzgâr, hamle, görüş ve yağış', 'quadcopter', flight, 339, 160, true),
  e('SuWidget', 'Su', 'Günde kaç bardak içtin', 'cup-water', water, 160, 184, true),
  e('AliskanlikWidget', 'Alışkanlık', 'Her gün işaretle, seriyi bozma', 'check-decagram-outline', habit, 160, 184, true),
  e('HarcamaWidget', 'Harcama', 'İki dokunuşla yaz, ayın toplamını gör', 'wallet-outline', spendPanel, 339, 150, true),
  e('OdakWidget', 'Odak sayacı', 'Çalışma ve mola süresi', 'timer-outline', focus, 160, 184, true),
  e('MuzikWidget', 'Müzik', 'Kapağın renkleriyle akar, şarkıyla ilerler, kalp atılır', 'music-note-outline', music, 339, 150, true),
  e('FotografWidget', 'Fotoğraf', 'Dokundukça sıradaki kare', 'image-outline', photo, 160, 184, true),
  e('KurWidget', 'Döviz ve altın', 'Dolar, euro ve gram altın', 'chart-line', rates, 160, 184),
  e('PilWidget', 'Pil', 'Doluluk ve sıcaklık', 'battery-60', battery, 160, 184),
  e('SozWidget', 'Günün sözü', 'Atasözü ya da kendi sözlerin', 'format-quote-close', quote, 160, 184, true),
  e('CarkWidget', 'Karar çarkı', 'Dokun, seçsin', 'tire', wheel, 160, 184, true),
  e('KisayolWidget', 'Kısayollar', 'Fener ve sık açtığın uygulamalar', 'apps', shortcuts, 339, 110, true),
  e('DevreWidget', 'Devre', 'Kendi ESP32’n', 'chip', cardPanel, 160, 184, true),
  e('UfukWidget', 'Ufuk', 'Güneş ve ay o an gerçekten oldukları yerde', 'image-filter-hdr', ufuk, 339, 184, true),
  e('SimdiWidget', 'Şimdi', 'O an ne lazımsa onu gösterir', 'star-four-points-outline', moment, 339, 184, true),
  e('CumleWidget', 'Tek cümle', 'Havanın en işe yarayan haberi', 'format-text', phrase, 339, 130, true),
  e('HalkaWidget', 'Gün halkası', 'Gece, gündüz ve işlerin tek halkada', 'circle-outline', ring, 160, 184, true),
  e('YildizWidget', 'Takımyıldız', 'Alışkanlığını yaptığın her gün bir yıldız', 'creation', stars, 160, 184, true),
  e('AltinWidget', 'Altın saat', 'Drone için ışığın ve havanın en iyi olduğu aralık', 'weather-sunset-up', golden, 339, 140, true),
  e('RuzgarWidget', 'Rüzgâr', 'Rüzgârın yönünde akan çizgiler', 'weather-windy', wind, 160, 184, true),
  e('AgacWidget', 'Mevsim ağacı', 'Yıl boyunca çiçek açan, yeşeren, yaprak döken ağaç', 'tree-outline', tree, 160, 184),
  e('BatimWidget', 'Gün batımı notu', 'Akşam gökyüzü ne kadar güzel olacak', 'weather-sunset-down', dusk, 339, 150, true),
  e('KapsulWidget', 'Zaman kapsülü', 'Seçtiğin güne kadar mühürlü duran not', 'email-seal-outline', capsule, 160, 184, true),
  e('AyTakvimiWidget', 'Ay takvimi', 'Ayın bütün evreleri, bu gece işaretli', 'moon-waning-crescent', moons, 160, 184),
  e('PetWidget', 'Pet', 'Gününe eşlik eder: içer, okur, sevinir, uyur', 'paw-outline', (s, W, H, now, live, preview, look) => petPanel(s, W, H, now, live, preview, look, dreamOf), 339, 184, true),
  e('GununWidget', 'Günün önerisi', 'Anime, görev, yemek, tarih ve Minecraft fikri', 'lightbulb-on-outline', dailyPanel, 339, 184, true),
  e('HedefWidget', 'Hedef', 'Ne kadar yol aldın, ne kadar kaldı', 'flag-checkered', goalPanel, 160, 184, true),
  e('IkimizWidget', 'İkimiz', 'Arkadaşının çizdikleri ve yazdıkları ana ekranında', 'heart-multiple-outline', pairPanel, 160, 184, true),
  e('OrtakWidget', 'Ortak liste', 'Birlikte yapacaklarınız, dokununca ikinizde de işaretlenir', 'format-list-checks', sharedPanel, 339, 184, true),
  e('KavusmaWidget', 'Kavuşma sayacı', 'Petleriniz her gün birbirine biraz daha yaklaşır', 'calendar-heart', meetPanel, 339, 184, true),
  e('YuruyusWidget', 'Birlikte yürüyüş', 'Adımlarınız toplanır, petleriniz birbirine yürür', 'shoe-print', walkPanel, 339, 184, true),
  e('CicekWidget', 'Bizim çiçek', 'Birbirinize bir şey gönderdikçe büyür', 'flower-outline', gardenPanel, 160, 184, true),
  e('BolumWidget', 'Kaldığım bölüm', 'Hangi dizide kaçıncı bölümdesin', 'television-play', watchPanel, 339, 150, true),
  e('DefterWidget', 'Uçuş defteri', 'Kalkışta ve inişte bir dokunuş, süreyi kendi yazar', 'quadcopter', logPanel, 160, 184, true),
  e('ListeWidget', 'Çalma listelerim', 'Spotify listelerin, dokununca telefonda çalar', 'playlist-music-outline', listPanel, 339, 184, true),
];
export const entryOf = (name: string): Entry | undefined => PANELS.find(x => x.name === name);

/** Uygulamadaki galerinin satırları */
export type Item = Pick<Entry, 'name' | 'title' | 'about' | 'w' | 'h'> & { /** Takımdaki görünümü, kullanıcı kendisi seçmediyse */ look?: number };
const CORE: Item[] = [
  { name: 'SaatHavaWidget', title: 'Saat ve hava', about: 'Bulunduğun yerin havası', w: 339, h: 184 },
  { name: 'NotlarWidget', title: 'Notlar ve yapılacaklar', about: 'Solda notlar, sağda yapılacaklar', w: 339, h: 184 },
];
export const itemOf = (name: string): Item | undefined => CORE.find(x => x.name === name) ?? entryOf(name);
const pick = (...names: string[]) => names.map(x => itemOf(x)!);
export const isWide = (x: Item) => x.w > 200;
/** Ana ekrandaki dizilişi: geniş olan tek başına, dar olanlar ikişer ikişer */
export function rowsOf(items: Item[]): Item[][] {
  const rows: Item[][] = [];
  let open: Item[] | null = null;
  for (const x of items) {
    if (isWide(x)) rows.push([x]);
    else if (open) {
      open.push(x);
      open = null;
    } else rows.push((open = [x]));
  }
  return rows;
}

/** Galerinin rafları. Bir widget birden çok rafta durabilir, hiçbirinde durmayan kalmaz (npm test bakar) */
export type Group = { id: string; name: string; icon: IconName; items: Item[] };
const group = (id: string, name: string, icon: IconName, ...names: string[]): Group => ({ id, name, icon, items: pick(...names) });
export const GROUPS: Group[] = [
  group('gok', 'Gökyüzü', 'weather-night', 'UfukWidget', 'AyTakvimiWidget', 'GunesAyWidget', 'YildizWidget', 'BatimWidget', 'AltinWidget', 'AgacWidget'),
  group('hava', 'Hava', 'weather-partly-cloudy', 'SaatHavaWidget', 'CumleWidget', 'RuzgarWidget', 'UcusWidget', 'BatimWidget', 'UfukWidget'),
  group('saat', 'Saat', 'clock-outline', 'SimdiWidget', 'AnalogWidget', 'HalkaWidget', 'SaatHavaWidget', 'OdakWidget', 'GeriSayimWidget'),
  group('plan', 'Takvim ve plan', 'calendar-check-outline', 'AjandaWidget', 'TakvimWidget', 'NotlarWidget', 'OrtakWidget', 'DersWidget', 'GeriSayimWidget', 'HedefWidget', 'HalkaWidget', 'YilWidget', 'KapsulWidget', 'SimdiWidget'),
  group('saglik', 'Alışkanlık ve sağlık', 'heart-pulse', 'SuWidget', 'AliskanlikWidget', 'YildizWidget', 'YuruyusWidget', 'OdakWidget', 'HedefWidget'),
  group('ikimiz', 'İkimiz', 'heart-multiple-outline', 'KavusmaWidget', 'IkimizWidget', 'OrtakWidget', 'CicekWidget', 'YuruyusWidget'),
  group('pet', 'Pet', 'paw-outline', 'PetWidget', 'KavusmaWidget', 'YuruyusWidget'),
  group('drone', 'Drone', 'quadcopter', 'UcusWidget', 'AltinWidget', 'RuzgarWidget', 'DefterWidget', 'BatimWidget'),
  group('muzik', 'Müzik', 'music-note-outline', 'MuzikWidget', 'ListeWidget'),
  group('para', 'Para', 'wallet-outline', 'HarcamaWidget', 'KurWidget', 'HedefWidget'),
  group('telefon', 'Telefon', 'cellphone', 'KisayolWidget', 'PilWidget', 'DevreWidget', 'FotografWidget', 'MuzikWidget'),
  group('keyif', 'Keyif', 'popcorn', 'GununWidget', 'BolumWidget', 'SozWidget', 'CarkWidget', 'FotografWidget', 'AgacWidget', 'KapsulWidget'),
];
/** Her widget bir kez, rafların sırasıyla */
export const EVERY: Item[] = [...new Set(GROUPS.flatMap(g => g.items))];

/** Ana ekranda birlikte durmak üzere seçilmiş takımlar; sırası ana ekrandaki dizilişidir */
export const SETS: { id: string; name: string; items: Item[] }[] = [
  { id: 'sabah', name: 'Sabah', items: pick('SaatHavaWidget', 'AjandaWidget', 'SuWidget', 'AliskanlikWidget') },
  { id: 'drone', name: 'Drone günü', items: pick('UcusWidget', 'AltinWidget', 'RuzgarWidget', 'DefterWidget') },
  { id: 'ders', name: 'Ders günü', items: pick('DersWidget', 'NotlarWidget', 'OdakWidget', 'GeriSayimWidget') },
  // İkisi de haritadayken yan yana aynı resim olurdu
  { id: 'ikimiz', name: 'İkimiz', items: [...pick('KavusmaWidget', 'IkimizWidget', 'CicekWidget'), { ...itemOf('YuruyusWidget')!, look: 1 }] },
  { id: 'gok', name: 'Gökyüzü', items: pick('UfukWidget', 'AyTakvimiWidget', 'YildizWidget', 'GunesAyWidget') },
  { id: 'aksam', name: 'Akşam', items: pick('MuzikWidget', 'BolumWidget', 'SozWidget', 'CarkWidget') },
];

/** Aramada Türkçe harfler ve büyük küçük fark etmez: "isik", "IŞIK" ve "ışık" aynıdır */
export const fold = (x: string) => x.toLocaleLowerCase('tr').replace(/[ıîİ]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/[üû]/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/[^a-z0-9]+/g, ' ').trim();
export type Size = 'all' | 'small' | 'wide';
/** Kendi sözlerinde geçmeyen ama aranan sözler */
export const ALSO: Record<string, string> = {
  SaatHavaWidget: 'hava durumu sıcaklık derece yağmur dijital saat',
  NotlarWidget: 'görev todo alışveriş hatırlatma',
  TakvimWidget: 'tarih gün bayram',
  AjandaWidget: 'etkinlik randevu toplantı google konser',
  DersWidget: 'okul üniversite sınav',
  GeriSayimWidget: 'sınav doğum günü tatil yılbaşı',
  AnalogWidget: 'akrep yelkovan',
  GunesAyWidget: 'gün doğumu gün batımı dolunay',
  UcusWidget: 'hava durumu dji',
  SuWidget: 'içmek',
  AliskanlikWidget: 'spor kitap ilaç',
  OdakWidget: 'pomodoro ders kronometre zamanlayıcı',
  MuzikWidget: 'spotify oynatıcı',
  FotografWidget: 'resim galeri',
  KurWidget: 'kur para usd eur fiyat istek',
  PilWidget: 'şarj batarya',
  SozWidget: 'alıntı motivasyon',
  CarkWidget: 'şans rastgele karar',
  KisayolWidget: 'uygulama',
  UfukWidget: 'sınav konser iş yarın yılbaşı',
  CumleWidget: 'hava durumu',
  RuzgarWidget: 'fırtına esinti',
  AyTakvimiWidget: 'dolunay',
  PetWidget: 'kedi yak hayvan piksel ironing claude',
  GununWidget: 'tarif yemek vikipedi',
  HedefWidget: 'sınav konu birikim',
  IkimizWidget: 'arkadaş not çizim fotoğraf',
  KavusmaWidget: 'arkadaş mesafe',
  YuruyusWidget: 'adım arkadaş',
  CicekWidget: 'arkadaş',
  BolumWidget: 'dizi anime netflix',
  ListeWidget: 'spotify şarkı müzik playlist',
  HarcamaWidget: 'para bütçe kahve',
  OrtakWidget: 'alışveriş market',
  DevreWidget: 'esp32 arduino röle wled sensör',
};
/** Aranan her şey: adı, ne yaptığı, rafları, görünümleri, aranan başka sözler */
const WORDS = new Map(EVERY.map(x => [x.name, fold([x.title, x.about, ...GROUPS.filter(g => g.items.includes(x)).map(g => g.name), ...(LOOKS[x.name] ?? []), ALSO[x.name] ?? ''].join(' '))]));
/** Sözlerden biri böyle başlıyor; ortasında aranmaz: "kur" okur'u, "pil" yapılacak'ı bulmasın */
const starts = (words: string, w: string) => ` ${words}`.includes(` ${w}`);
/** Yazılan her kelimeyle başlayan bir sözü olan widget'lar; adında geçenler önde, onların da kısa adlısı */
export function find(text: string, size: Size = 'all'): Item[] {
  const words = fold(text).split(' ').filter(Boolean);
  const hits = EVERY.filter(x => (size === 'all' || isWide(x) === (size === 'wide')) && words.every(w => starts(WORDS.get(x.name)!, w)));
  const named = (x: Item) => words.length > 0 && words.every(w => starts(fold(x.title), w));
  return [...hits.filter(named).sort((a, b) => a.title.length - b.title.length), ...hits.filter(x => !named(x))];
}
