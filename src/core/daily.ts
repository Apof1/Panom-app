import { ANIME, type Anime } from './anime';
import { dayKey, type State } from './store';
import { shotsOf, type Shot, type Told } from './tarih';
import { get } from './weather';

export const DAILY_KINDS = ['anime', 'gorev', 'yemek', 'tarih', 'yapi'] as const;
export type DailyKind = (typeof DAILY_KINDS)[number];
/** Türün adı ve listeye eklenince işin başına gelen söz */
export const DAILY_NAMES: Record<DailyKind, { over: string; todo: string }> = {
  anime: { over: 'Günün animesi', todo: 'İzle: ' },
  gorev: { over: 'Günün görevi', todo: '' },
  yemek: { over: 'Günün yemeği', todo: 'Akşama: ' },
  tarih: { over: 'Tarihte bugün', todo: '' },
  yapi: { over: 'Minecraft fikri', todo: 'Yap: ' },
};

type Idea = [title: string, note: string];
const GOREV: Idea[] = [
  ['10 dakika telefonsuz yürü', 'Kulaklık da yok. Yalnız sen ve kaldırım.'],
  ['Uzun zamandır aramadığın birini ara', 'Mesaj sayılmaz, sesini duysun.'],
  ['Masanı boşalt', 'Üstünde yalnızca lazım olanlar kalsın.'],
  ['Galerinden 30 fotoğraf sil', 'Aynı karenin yedi hâli kalmasın.'],
  ['Bir öğünü ekransız ye', 'Tadını hatırlıyor musun, bakalım.'],
  ['Gün batımını izle', 'Beş dakika yeter. Gün batımı notuna bak, saatini söyler.'],
  ['Yarının kıyafetini akşamdan hazırla', 'Sabahki sen teşekkür edecek.'],
  ['Kullanmadığın üç uygulamayı kaldır', 'Hayır, beni değil.'],
  ['Birine sebepsiz güzel bir şey söyle', 'Kısa olsun, içten olsun.'],
  ['Su şişeni doldur, akşama bitir', 'Ben de içerim, söz.'],
  ['20 sayfa oku', 'Hangi kitap olduğu fark etmez.'],
  ['Eski bir fotoğrafını bul ve paylaş', 'Birlikte olduğun kişiye yolla.'],
  ['Odanı 10 dakikada topla', 'Süre tut. Bitince dur.'],
  ['Merdiven kullan', 'Bugün asansör yok.'],
  ['Yeni bir yoldan dön', 'Aynı ev, başka sokak.'],
  ['Gelecekteki kendine kapsül yaz', 'Üç ay sonraki sen merak ediyor.'],
  ['Gözünü 20 dakikada bir uzağa çevir', 'Yirmi saniye, altı metre öteye.'],
  ['Bir işi yarım bırakma', 'Küçük olsun ama bitsin.'],
  ['Bildirimlerini bir saat sustur', 'Dünya bekler. Denedim, bekliyor.'],
  ['Bir bitkiyi sula', 'Bitkin yoksa bir tane edinmeyi düşün.'],
  ['Bugün bir kez erken yat', 'On beş dakika erken de sayılır.'],
  ['Bilgisayarının masaüstünü düzenle', '“Yeni klasör (7)” artık gitsin.'],
  ['Hiç yemediğin bir şeyi dene', 'Baharat da olur, meyve de.'],
  ['Bir parola değiştir', 'En eskisini seç. Her yerde aynıysa hemen.'],
  ['On dakika esne', 'Boyun, omuz, bel. Sırayla.'],
  ['Teşekkür borcunu öde', 'Birine geç kalmış bir teşekkür yaz.'],
  ['Tek bir şeyi tamir et', 'Vida, düğme, kablo. Aylardır bekleyen.'],
  ['Yarım saat müzik dinle, başka iş yapma', 'Sözlerine dikkat et.'],
  ['Pencereyi aç, odayı havalandır', 'Sen de biraz çık.'],
  ['Bugünün üç güzel anını not al', 'Üçüncüsü hep zor bulunur, orası önemli.'],
  ['Bir belgeni yedekle', 'Kaybolunca en çok üzüleceğin hangisiyse.'],
  ['Kahveni ya da çayını yavaş iç', 'Soğumadan ama acele etmeden.'],
  ['Gökyüzünün fotoğrafını çek', 'Her gün başka, kimse bakmıyor.'],
  ['Buzdolabında bekleyen bir şeyi kurtar', 'Yarın geç olabilir.'],
  ['Bir şarkıyı baştan sona ezberle', 'Nakarat sayılmaz.'],
  ['Cüzdanını ayıkla', 'Eski fişler gitsin.'],
  ['Birine bir şey öğret', 'Ya da birinden öğren.'],
  ['Bir saatliğine tek iş yap', 'Odak sayacını başlat, ben kitap okurum.'],
  ['Komşuna selam ver', 'Adını bilmiyorsan bugün öğren.'],
  ['Yarın için tek bir öncelik seç', 'Bir tane. İki değil.'],
];
const YEMEK: Idea[] = [
  ['Karnıyarık', 'Patlıcanı közle ya da kızart, kıymalı harcı doldur, fırında 25 dakika. Yanına pilav.'],
  ['Mercimek çorbası', 'Kırmızı mercimek, soğan, havuç. Blenderdan geçir, üstüne naneli yağ.'],
  ['Menemen', 'Soğanlı mı soğansız mı tartışması sana kalmış. Ekmek taze olsun.'],
  ['Etli kuru fasulye', 'Akşamdan ısla. Turşusuz olmaz.'],
  ['İzmir köfte', 'Köfte ve patates önce kızarır, sonra domates sosunda fırına.'],
  ['Mantı', 'Hazır mantı da olur. Sarımsaklı yoğurdu ve naneli yağı es geçme.'],
  ['Tavuk sote', 'Biber, domates, kekik. Yirmi dakikada biter.'],
  ['İmam bayıldı', 'Soğanı bol olsun, soğuk ye.'],
  ['Ezogelin çorbası', 'Mercimek, bulgur, pirinç, salça. Limon sık.'],
  ['Fırında makarna', 'Beşamel, kaşar, üstü kızarana kadar fırın.'],
  ['Ali Nazik', 'Köz patlıcanlı yoğurdun üstüne kuşbaşı.'],
  ['Hünkâr beğendi', 'Patlıcan beğendi biraz emek ister, değer.'],
  ['Sulu köfte', 'Minik köfteler, patates, terbiyeli su. Soğuk günün yemeği.'],
  ['Kısır', 'İnce bulgur, nar ekşisi, bol yeşillik. Çayla da gider.'],
  ['Zeytinyağlı barbunya', 'Bir gün bekleyince güzelleşir.'],
  ['Tas kebabı', 'Kısık ateşte unut. Yanına pirinç pilavı.'],
  ['Fırında somon', 'Limon, dereotu, 200 derecede 15 dakika.'],
  ['Hamsi tava', 'Mısır ununa bula, kızgın yağa. Kışın bir başka.'],
  ['Kayseri yağlaması', 'Yufka, kıymalı sos, yoğurt. Elle yenir.'],
  ['Çılbır', 'Poşe yumurta, sarımsaklı yoğurt, kızdırılmış tereyağı. On dakika.'],
  ['Patatesli yumurta', 'Dolap boşsa kurtarıcı.'],
  ['Türlü', 'Dolapta ne sebze varsa. Güveçte daha iyi.'],
  ['Yaprak sarma', 'Uzun iş, güzel sohbet. Bir film aç.'],
  ['Lahmacun', 'Lavaşla tavada da olur. Maydanoz, limon.'],
  ['Pide', 'Kıymalı mı kaşarlı mı? İkisi de.'],
  ['Izgara köfte ve piyaz', 'Köfteyi yoğur, yarım saat dinlendir.'],
  ['Nohutlu pilav', 'Tavuk suyuyla pişir, üstüne didiklenmiş tavuk.'],
  ['Kabak mücver', 'Kabağın suyunu iyi sık. Fırında da olur.'],
  ['Taze fasulye', 'Domatesli, zeytinyağlı, ılık.'],
  ['Domates çorbası', 'Kaşarı üstüne rendele, kruton ekle.'],
  ['Tantuni', 'İnce doğranmış et, lavaş, sumaklı soğan.'],
  ['Çiğ köfte dürüm', 'Etsiz, marulu bol, nar ekşili.'],
  ['Kremalı mantarlı tavuk', 'Tek tava, yirmi beş dakika.'],
  ['Omlet', 'Üç yumurta, dolapta kalan peynir, sabır.'],
  ['Ramen', 'Hazır erişteye haşlanmış yumurta ve yeşil soğan ekle, anime gibi dursun.'],
  ['Köri soslu tavuk', 'Hindistan cevizi sütü varsa harika olur.'],
  ['Ev burgeri', 'Köfteyi ince bas, kızgın tavada iki dakika.'],
  ['Pizza', 'Lavaş tabanlı olursa on dakikada hazır.'],
  ['Spagetti bolonez', 'Sosu en az yarım saat kaynasın.'],
  ['Ton balıklı salata', 'Mısır, marul, limon. Hafif bir akşam.'],
  ['Tarhana çorbası', 'Hasta olmadan önce de içilir.'],
  ['Kapuska', 'Kıymalı, acılı. Kışın hakkı.'],
  ['Sigara böreği', 'Peynirli, çıtır. Ne kadar yapsan biter.'],
  ['Etli nohut', 'Turşu ve pilavla. Ertesi güne de kalsın.'],
  ['Mücver tarzı patates köftesi', 'Haşla, ez, kaşar koy, kızart.'],
  ['Kahvaltıyı akşama al', 'Peynir, zeytin, yumurta, çay. Kural yok.'],
];
const YAPI: Idea[] = [
  ['Değirmenli tarla evi', 'Kanatlara yün, tabana taş. Yanına buğday tarlası.'],
  ['Dağın içine gömülü üs', 'Dışarıdan yalnızca bir kapı ve iki fener görünsün.'],
  ['Asma köprü', 'İki tepe arası. Zincir ve ladin kullan, ortası sarksın.'],
  ['Şelale arkası gizli oda', 'Suyun ardına kapı. Girişi yalnız sen bil.'],
  ['Deniz feneri', 'Kırmızı ve beyaz beton, tepede redstone lambası.'],
  ['Kütüphane kulesi', 'Döner merdiven, raflar, en üstte büyü masası.'],
  ['Balıkçı iskelesi', 'Ladin kütükler, varil yığını, bağlı bir kayık.'],
  ['Kiraz ağaçlı bahçe', 'Taş yol, küçük gölet, kâğıt fener.'],
  ['Ankara evi', 'Ahşap çıkmalı üst kat, beyaz sıva, kiremit renkli çatı.'],
  ['Yer altı metrosu', 'Köyden üsse. Durak tabelalarını unutma.'],
  ['Otomatik şeker kamışı tarlası', 'Gözlemci ve piston. Gece uyurken üretsin.'],
  ['Sera', 'Camdan. İçinde her çiçekten bir tane.'],
  ['Hobbit evi', 'Yuvarlak kapı, çimen çatı, bacadan duman için kamp ateşi.'],
  ['Kervansaray', 'Ortada avlu, çevrede odalar, bir köşede ahır.'],
  ['Gökyüzü adası', 'Altı sarkıtlı, üstü ağaçlı. Aşağı su dökülsün.'],
  ['Posta güvercini kulesi', 'Papağanlı da olur. Uzun, ince, pencereli.'],
  ['Arı bahçesi', 'Kovanlar, çiçekler, bal için küçük bir dükkân.'],
  ['Eski su kemeri', 'Üç katlı kemer, yarısı yıkık ve yosunlu.'],
  ['Kedi kafesi', 'Minderler için halı, bol pencere, en az beş kedi.'],
  ['Demirci dükkânı', 'Örs, yüksek fırın, önünde tezgâh ve tabela.'],
  ['Labirent', 'Çalıdan. Ortasına bir ödül sandığı.'],
  ['Kamp alanı', 'Yünden çadır, kütük banklar, kamp ateşi.'],
  ['Gözlemevi', 'Yarım küre kubbe, içinde dürbün ve harita.'],
  ['Nether kapısına tören alanı', 'Kapıyı bir ağaca ya da kayaya göm.'],
  ['Pazar yeri', 'Beş tezgâh, beş renk tente, köylülere iş.'],
  ['Ters çevrilmiş ev', 'Çatısı yerde. Misafirler şaşırsın.'],
  ['Dev satranç takımı', 'Siyah taş ve kuvars. Şah olarak zırh askısı.'],
  ['Kanal evleri', 'Dar, uzun, yan yana ve farklı renk. Önünden su geçsin.'],
  ['Mantar evi', 'Dev mantarın içini oy, pencere aç.'],
  ['Maden asansörü', 'Su sütunu ve ruh kumu. Merdivene son.'],
  ['Heykel', 'Creeper hariç bir şey. Kendi skinin olabilir.'],
  ['Amfitiyatro', 'Yarım daire basamaklar. Sahneye nota blokları.'],
  ['Kar küresi', 'Camdan dev küre, içinde minik bir köy.'],
  ['Gemi enkazı müzesi', 'Bulduğun haritaları duvara as.'],
  ['Çatı bahçesi', 'Üssünün üstü boş kalmasın.'],
  ['Balon', 'Yünden sıcak hava balonu, sepeti ladin çit.'],
  ['Tren istasyonu', 'Saat kulesi, bekleme bankı, iki peron.'],
  ['Zindandan salon', 'Bulduğun zindanı temizle, misafir odası yap.'],
];

const LISTS = { gorev: GOREV, yemek: YEMEK, yapi: YAPI };
const hash = (i: number, seed: number) => {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const orders = new Map<string, number[]>();
/** Türün karışık ama hep aynı sırası: liste bitmeden aynı öneri gelmez */
function orderOf(kind: DailyKind, count: number): number[] {
  const key = `${kind}${count}`;
  let order = orders.get(key);
  if (!order) orders.set(key, (order = Array.from({ length: count }, (_, i) => i).sort((a, b) => hash(a, DAILY_KINDS.indexOf(kind) + 1) - hash(b, DAILY_KINDS.indexOf(kind) + 1))));
  return order;
}
/** Bugünün sırası. "Başka öner" kalıcı olarak bir ilerletir, yarınki de ondan sonra gelir. */
const placeIn = (s: State, kind: DailyKind, now: number) => {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + (s.daily.turn[kind] ?? 0);
};

/** İzlenmemiş ilk anime. Hepsi izlendiyse null */
export function animeOf(s: State, now: number): Anime | null {
  const order = orderOf('anime', ANIME.length);
  const at = placeIn(s, 'anime', now);
  for (let i = 0; i < order.length; i++) {
    const a = ANIME[order[(at + i) % order.length]];
    if (!s.daily.seen.includes(a.id)) return a;
  }
  return null;
}

export type Card = { kind: DailyKind; over: string; title: string; note: string; meta: string; todo: string; anime?: Anime; url?: string };
/** Türün bugünkü kartı. Tarihte bugün henüz inmediyse, bütün animeler izlendiyse null */
export function cardOf(kind: DailyKind, s: State, now: number): Card | null {
  const { over, todo } = DAILY_NAMES[kind];
  if (kind === 'anime') {
    const a = animeOf(s, now);
    return a && { kind, over, title: a.title, note: a.note, meta: `${a.year}, ${a.episodes ? `${a.episodes} bölüm` : `film, ${a.minutes} dk`}, puanı ${a.score}`, todo: todo + a.title, anime: a };
  }
  if (kind === 'tarih') {
    const past = s.daily.past;
    if (!past || past.day !== dayKey(now) || !past.items.length) return null;
    const x = past.items[placeIn(s, kind, now) % past.items.length];
    return { kind, over, title: String(x.year), note: x.text, meta: '', todo: '', url: x.url };
  }
  const list = LISTS[kind];
  const [title, note] = list[orderOf(kind, list.length)[placeIn(s, kind, now) % list.length]];
  return { kind, over, title, note, meta: '', todo: todo + title };
}

/** Ayarlardan gizlenmeyen türler */
export const openKinds = (s: State) => DAILY_KINDS.filter(kind => !s.daily.off.includes(kind));

/** shots: fotoğraflı görünümde sırayla görünenler, önde duran gösterilir. Eski kayıtta yok */
export type Past = { day: string; items: { year: number; text: string; url: string }[]; shots?: Shot[] };
/** Fotoğraflı görünümün olayı: resmi inmiş olanların ilki */
export const shotOf = (s: State, now: number, have: Record<string, string> = {}): Shot | undefined => (s.daily.past?.day === dayKey(now) ? s.daily.past.shots?.find(x => have[x.image]) : undefined);
/** Vikipedi'nin "tarihte bugün" seçkisi; azsa bütün olaylardan tamamlanır */
export async function fetchPast(now: number): Promise<Past> {
  const d = new Date(now);
  const day = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  const read = async (kind: 'selected' | 'events') => ((await get(`https://tr.wikipedia.org/api/rest_v1/feed/onthisday/${kind}/${day}`))[kind] ?? []) as Told[];
  const tidy = (list: Told[]): Past['items'] =>
    list.flatMap(x => {
      const url = x.pages?.[0]?.content_urls?.mobile?.page;
      const text = x.text?.trim();
      return x.year && text && text.length <= 220 && url?.startsWith('https://tr.') ? [{ year: x.year, text, url }] : [];
    });
  const [best, all] = [await read('selected'), await read('events').catch(() => null)];
  let items = tidy(best);
  if (items.length < 4) items = [...items, ...tidy(all ?? []).filter(x => !items.some(y => y.text === x.text))];
  // Olaylar inmediyse shots boş kalır, sonraki açılışta yeniden denenir
  return { day: dayKey(now), items: items.slice(0, 12), shots: all ? shotsOf([...best, ...all]) : undefined };
}
