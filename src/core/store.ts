import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { OUTFITS, type Kind, type Outfit, type Pose } from './character';
import type { DailyKind, Past } from './daily';
import { prizeOf } from './oyun';
import type { Rates } from './rates';
import { FARE, STAY, STORIES, TREAT, pickTrip, tripOf } from './trips';
import type { Orbit } from './istasyon';
import type { Height, Weather } from './weather';

export type Note = { id: number; text: string };
/**
 * day: yapılacağı gün, YYYY-AA-GG; yoksa bitene kadar bugünün işidir. time: SS:DD.
 * Tekrarlayanda day en son gelen tekrardır, start ilk gün. remind: saatinde bildirim gelsin.
 * did: bittiği gün. Yalnızca o günün biteni sayılır; eski kayıtta yoktur
 */
export type Todo = { id: number; text: string; done: boolean; did?: string; day?: string; time?: string; repeat?: Repeat; start?: string; remind?: boolean; /** Tekrar yeni güne açılmadan önceki hâli: saat ileri kaçıp düzelince (ya da doğuya gidip dönünce) iş o güne, o hâliyle döner */ was?: { day: string; done: boolean; did?: string } };
export type Repeat = 'gun' | 'haftaici' | 'hafta' | 'ay';
/** Hedefin konusu (konu.ts). did: bittiği gün */
export type Step = { text: string; did?: string };
/** until: bitiş günü. won: ilk tamamlanışta kurabiyesi verildi. steps: konuları; varsa target kaç konu, count kaçı bitti */
export type Goal = { id: number; name: string; target: number; unit: string; count: number; until?: string; won?: boolean; steps?: Step[] };
/** İzlenen dizi ya da anime. at: biten bölüm; total 0 ise kaç bölüm olduğu bilinmiyor, 1 ise film. cover: kapağın adresi. won: bitişte kurabiyesi verildi */
export type Show = { id: number; title: string; at: number; total: number; cover?: string; color?: string; won?: boolean };
/** Biten uçuş: kalkış ve iniş anı, o anki rüzgâr ve hamle (m/s) */
export type Flown = { id: number; from: number; to: number; place: string; wind?: number; gust?: number };
/** Karşı taraf; city yalnızca paylaştıysa. outfit: petinin son bilinen kıyafeti */
export type Partner = { name: string; kind: Kind; pet: string; outfit?: Outfit; city?: Place };
/**
 * İkimiz'de gidip gelen. state: benimki nerede: telefonda bekliyor, yolda, onun telefonunda; olmadi: sunucu almadı. Çizim ve fotoğraf ayrı kayıttadır (resim.ts).
 * open: sürpriz kutunun açılacağı an. half: yarım çizim, devamını karşı taraf çizer; of: hangi yarım çizimi tamamladığı.
 * text: notun yazısı; sarki için şarkı (sarki.ts); gun için kavuşma günü (boşsa kaldırıldı), misafir için dönüş anı, hediye için kıyafet, donus için petin anlattığı (yalnızca bu telefonda)
 */
export type Item = { id: string; mine: boolean; what: 'cizim' | 'not' | 'foto' | 'sarki' | 'kalp' | 'gun' | 'misafir' | 'ikram' | 'hediye' | 'donus' | 'liste' | 'mangala'; at: number; text?: string; open?: number; half?: boolean; of?: string; state?: 'bekliyor' | 'gitti' | 'vardi' | 'olmadi' };
/** Tek satırlık haber: çizim, not, fotoğraf ve şarkı dışındakiler */
export const isLine = (x: Pick<Item, 'what'>) => !['cizim', 'not', 'foto', 'sarki'].includes(x.what);
/** Karşıdan gelen fotoğraf bir gün durur, kutudan çıkacaksa gün kutu açılınca başlar. Gönderdiğin sende kalır */
export const fadesAt = (x: Item) => (!x.mine && x.what === 'foto' ? Math.max(x.at, x.open ?? 0) + 24 * 3600000 : Infinity);
/** Ortak yapılacak (ortak.ts). v: her değişiklikte büyüyen sıra. t: işaretinin sırası, satırınkinden eskiyse. gone: silindi, izi duruyor */
export type Shared = { id: string; text: string; done: boolean; v: number; t?: number; mine: boolean; gone?: boolean };
/** Sunucunun bildirdiği son APK (surum.ts). until: indirme bağlantısının son günü */
export type Release = { version: string; name: string; url: string; until: string };
/** Karşıdan gelip bu telefonda kalan pet; until: döneceği an, fed: ikram edilen kurabiye */
export type Guest = { kind: Kind; name: string; outfit?: Outfit; from: number; until: number; fed: number };
/** Ortak çiçek. days: günün damlaları, [benim, onun]; past: biten ayların çiçekleri */
export type Garden = { month: string; days: Record<string, [number, number]>; past: { month: string; drops: number }[] };
/** Kavuşma günü. from: sayacın başladığı gün. at: seçildiği an; ikiniz birden seçerseniz sonraki geçerlidir */
export type Meet = { day: string; from: string; at: number };
/** Bu ay atılan adımlar, ikinizin (yuruyus.ts). count: sayacın son gösterdiği, -1 daha okunmadı. told, at: ona en son söylenen ve ne zaman. was: geçen ayın toplamı. from, far: yalnız kendi yürüyüşünde, yola çıktığın yer ve önceki ayların adımları */
export type Walk = { on: boolean; month: string; count: number; mine: number; yours: number; told: number; at: number; was: number; from?: Place; far?: number; /** Ay dönmeden önceki: saat ileri kaçıp döndüyse ay ondan sürer */ past?: Pick<Walk, 'month' | 'mine' | 'yours' | 'told' | 'was'> };
/**
 * Arkadaşın olmadan da senin olan çiçek ve yürüyüş. Eşleşme bunlara dokunmaz: ortak olanlar `pair` içinde sıfırdan başlar, bağlantı bitince bunlar kaldığı yerden sürer.
 * Karşıya giden hiçbir yol burayı, `errands`'ı ve `waits`'i okumaz (npm test bakar)
 */
export type Solo = { garden: Garden; walk: Walk };
/** Beklediğin gün (Kavuşma widget'ı tek başınayken). from: eklendiği gün. place: nerede; petin oraya yürür */
export type Wait = { id: number; name: string; day: string; from: string; place?: Place };
/**
 * Arkadaşınla mangala (mangala.ts). n: kaçıncı oyun, 0: daha oynanmadı. first: kim başladı, 0 sen. moves: iki telefonda da aynı olan hamle listesi.
 * owed: gidecek; yeni: sıra karşıda, telefonu uyansın; sessiz: kendiliğinden görsün; cevap: onunki eski kalmış. knows: karşının Panom'u oyunu tanıyor. at: en son ne zaman gitti
 */
export type Duel = { n: number; first: 0 | 1; moves: string; owed: '' | 'sessiz' | 'yeni' | 'cevap'; knows: boolean; at: number };
/** name: bu telefonun sahibinin adı. city: ilçesi zarflarda gitsin mi. until: davetin son anı. flight: pet zarfı götürürken */
export type Pair = { stage: 'yok' | 'davet' | 'bagli'; name: string; city: boolean; with: Partner | null; items: Item[]; until: number; note: string; /** Sayfaya en son bakıldığı an */ seen: number; meet: Meet | null; walk: Walk; guest: Guest | null; garden: Garden; list: Shared[]; /** Ortak liste gidecek. yeni: karşıya haber de verilecek. cevap: onda eksik görüldü. Bağlanınca bir kez kendiliğinden gider */ owed: '' | 'sessiz' | 'yeni' | 'cevap'; /** Karşının ekleyip senin daha bakmadığın iş sayısı */ unseen: number; game: Duel; /** Misafirlikten dönen petin anlattığı */ story: { at: number; text: string } | null; flight: { from: number; back: number } | null };
/** Biten bir bağlantının duvarı ve birlikte büyütülen çiçekler (eski.ts). at: yenisinin kurulduğu an. Yalnız bu telefonda durur: posta.ts burayı okumaz (npm test bakar) */
export type Old = { at: number; with: Partner; items: Item[]; flowers: Garden['past'] };
/** Bir günün sayıları: bardak, biten iş, odak dakikası, izlenen bölüm. Hangi gün bittiği yazılmamış eski iş geri alınırsa eksiye düşebilir */
export type Count = 'su' | 'is' | 'odak' | 'bolum';
export type Tally = Partial<Record<Count, number>> & { /** Listeden çıkan bitmiş işlerin adları (packDone); "O gün" yazar */ ad?: string[] };
/** gps: telefonun konumundan geldi */
export type Place = { name: string; lat: number; lon: number; gps?: boolean };
/** date: YYYY-AA-GG */
export type Countdown = { id: number; name: string; date: string; yearly: boolean; from: string };
export type Habit = { id: number; name: string; days: string[] };
/** Haftalık ders. day: 1 pazartesi, 7 pazar; from, to: SS:DD */
export type Lesson = { id: number; name: string; room: string; day: number; from: string; to: string };
export type SpendKind = 'yemek' | 'market' | 'ulasim' | 'eglence' | 'diger';
/** day: YYYY-AA-GG, sum: TL */
export type Spend = { id: number; day: string; kind: SpendKind; sum: number; note?: string };
/** Almak istediği, Kurlar'ın “Etiket” görünümünde (etiket.ts). price: kendi parasıyla; day: astığı gün, rate: o günün kuru, 0 daha gelmedi */
export type Want = { id: number; name: string; price: number; unit: 'usd' | 'eur' | 'tl'; day: string; rate: number };
/** Dersin notu; weight 0: ağırlığı söylenmedi */
export type Mark = { name: string; got: number; weight: number };
/** Dersin kâğıdı (ders-not.ts), adıyla. goal: hedeflenen ortalama, 0 geçmek; missed: gidilmeyen "gün saat"; must: istenen devam, 0 adından */
export type Course = { name: string; marks: Mark[]; goal: number; missed: string[]; must: number };
/** Dersin tahta fotoğraflarının defteri (ders-foto.ts): name dersin adı, id klasörü */
export type Board = { id: number; name: string };
/** Ders yapılmayan günler, ikisi de içinde: YYYY-AA-GG */
export type Break = { from: string; to: string };
/** made: yazıldığı gün, date: açılacağı gün, YYYY-AA-GG */
export type Capsule = { id: number; text: string; made: string; date: string };
export type Photo = { id: number; text: string };
export type Wheel = { title: string; options: string[] };
/** Odak uçuşu. from, to: havalimanı kodu; at: kalkış anı; mins: süresi; landed: sonuna kadar uçuldu, damgası basıldı. flown: erken inildiyse uçulan dakika. topic: bilette yazan konu (konu.ts) */
export type Air = { from: string; to: string; at: number; mins: number; landed?: boolean; flown?: number; topic?: { goal: number; text: string }; /** İnişten hemen sonraki ders ya da iş; iniş bildirimi söyler */ next?: { at: number; text: string } };
/** Evdeki kartın söylediği, denetlenmiş (devre.ts). level: 0-1. button: düğmesinde yazan; basılınca karta bu yazı gider. screen: ekranı var, petin yüzünü gösteriyor */
export type Said = { name: string; value: string; unit: string; level?: number; button?: string; screen?: boolean };
/**
 * Evdeki kart. at: adresi (192.168.1.40, kart.local:8080). wled: WLED lambası. got: söylediğini söylediği an. past: son günün sayıları, [an, sayı].
 * trouble: son soruşta cevap gelmediyse nedeni (WHY, devre.ts). pressed: düğmesine en son basılan an. lamp: arkadaştan gelenler ona da söylensin.
 * tasks: ekranında saatli işler de görünsün (ekran.ts)
 */
export type Device = { id: number; at: string; wled?: boolean; said: Said; got: number; past: [number, number][]; trouble: string; pressed: number; lamp?: boolean; tasks?: boolean };
export type Shortcut = { kind: 'app'; id: string; name: string } | { kind: 'torch' };
/** look: kaçıncı görünüm, theme: ortak renk yerine, bare: zemin çizilmesin */
export type Skin = { look?: number; theme?: string; bare?: boolean };
/** days: kaç gün bakıldı, last: son bakılan gün. outfit boşsa havaya göre giyinir. visit: Ufuk'ta dolaşsın */
export type Pet = { kind: Kind; name: string; food: number; days: number; last: string; ate: { day: string; count: number }; act: { what: Pose; at: number; say?: Touch | Mood | Call } | null; outfit: Outfit | ''; visit: boolean;
  /** Süren gezi; dönüş saati gelince albüme geçer */
  /** id 'misafir': gezide değil, karşının yanında; treats: orada yediği kurabiye */
  trip: { kind: Kind; id: string; from: number; back: number; treats?: number } | null;
  /** Kartpostallar, gelişine göre. seen: açılıp bakıldı mı. gift: o gezide dolaba giren kıyafet */
  album: { id: string; day: string; seen: boolean; gift?: Outfit }[];
  /** Gezilerden gelen kıyafetler: kedi_cadi gibi */
  gifts: string[];
  /** Çağrıldı: bu ana kadar tepelere çıkmaz */
  home: number;
  /** "Bugün nasıldın?" yanıtları, güne göre */
  moods: Record<string, Mood>;
  /** Kurabiye yakalama: rekor, son oynanan gün ve o gün kazanılan gerçek kurabiye */
  game: { best: number; day: string; won: number };
  /** Saklambaç (saklan.ts). day: son oyunun günü, where: hangi widget'ın arkasında, ertesi gün aynısı seçilmez. how: buldun, Pet sayfası bunu daha söylemedi; cikti: bulunmadı, akşam kendisi çıktı */
  hide: { on: boolean; day: string; where: string; how: '' | 'sakli' | 'buldun' | 'cikti' | 'bitti' } };
/** Pete nereden dokunuldu */
export type Touch = 'bas' | 'gozluk' | 'karin' | 'ayak' | 'saril';
/** Çağrılınca söyledikleri */
type Call = 'geldi' | 'buldun';
export type Mood = 'iyi' | 'orta' | 'kotu';
/** Silinince geri alınabilen listeler */
type Lists = Pick<State, 'notes' | 'todos' | 'goals' | 'countdowns' | 'capsules' | 'habits' | 'lessons' | 'breaks' | 'spends' | 'wants' | 'flights' | 'shows' | 'quotes' | 'wheels' | 'shortcuts' | 'photos' | 'devices' | 'errands' | 'waits'>;
/**
 * Bir dokunuşla silinenler ve yerleri; ortak: İkimiz'in ortak listesi; tahta: tahta fotoğrafları, item anahtarıdır. when: silindiği an, Geri al düğmesi buna göre kaybolur.
 * made: silinen bitmiş işlerin takvimdeki kaydı. moved: silinmediler, yarına geçtiler. before: ondan az önceki
 */
/**
 * Drone pilleri. kinds: en çok iki tür, adı ve sayısı; list: paketler tür sırasıyla, her biri dolduğu an, 0 boş, -1 depoda.
 * bell: hatırlatmalar. page: widget'ta görünen sayfa. back: "Hepsi dolu"dan önceki hâl, until anına kadar geri alınır
 */
export type Packs = { kinds: { name: string; count: number }[]; list: number[]; bell: boolean; page: number; back: { list: number[]; until: number } | null };
/** Pilin inişi (pil-kaca.ts). list: son şarjdan beri [an, yüzde], yalnız yüzde değişince; hours, drop: son günlerde geçen saat ve inen yüzde, eskisi iki günde yarıya iner */
export type Charge = { list: [number, number][]; hours: number; drop: number };
export type Undo = { list: keyof Lists | 'ortak' | 'tahta'; gone: { at: number; item: unknown }[]; when: number; made?: State['calendar']['made']; moved?: boolean; before: Undo | null };

export type Playlist = { id: string; name: string; uri: string; count: number; image: string };
/** Spotify hesabı. Jetonlar burada değil, telefonun şifreli kaydında durur (spotify.ts) */
export type Spotify = {
  /** Kullanıcının Spotify Developer'da açtığı uygulamanın kimliği. Gizli değildir: giriş PKCE ile korunur */
  client: string;
  /** Hesabın adı; boşsa bağlı değil */
  user: string;
  lists: Playlist[];
  /** Son dört haftada en çok dinlenenler */
  top: { uri: string; title: string; artist: string }[];
  got: number;
  /** Çalan şarkı beğenilmiş mi */
  song: { uri: string; liked: boolean } | null;
  /** Şu an başlatılan liste ya da şarkı */
  busy: string;
  /** Telefonda çalan liste (syncList); bilinmiyorsa boş. Ayın kaseti'nde ilk şarkısının adresi */
  on: string;
  page: number;
  /** Kullanıcıya söylenecek son sorun */
  note: string;
};
export type State = {
  notes: Note[];
  todos: Todo[];
  next: number;
  /** Widget'ta görünen not */
  at: number;
  undo: Undo | null;
  /** Havası gösterilen tek yer: telefon neredeyse orası, konum izni yoksa elle seçilen */
  place: Place;
  weather: Weather | null;
  theme: string;
  /** Widget'a özel görünüm; yazılmayan ortak ayardan gelir */
  skins: Record<string, Skin>;
  /** Yazı tipi: fonts.ts */
  font: string;
  /** Hava simgeleri kıpırdasın mı */
  motion: boolean;
  /** Çubuğun ve alt pencerenin arkası bulanık mı, uygulamanın arkasında duvar kâğıdı var mı. Telefon yapamıyorsa ikisi de işlemez (CAN, kit.tsx) */
  blur: boolean;
  wall: boolean;
  /** Widget'ların camındaki ışık güneşi izlesin mi (isik.ts), yoksa hep aynı mı dursun */
  light: boolean;
  /** Yağmur, buz, kar ve sis de camda görünsün mü (cam-hava.ts). Işık hep aynı dururken o da görünmez */
  drops: boolean;
  /** Bugün'ün şeridinde her gün kendi göğünü taşır */
  skies: boolean;
  /** + kutusunda “Hepsi”: bütün satırlar açık durur. Kapalıyken bir cümle ve altında ondan anlaşılanlar vardır (ekle.tsx) */
  rows: boolean;
  /** Takvim yaprağı. on: sabahın ilk açılışında dünün yaprağı Bugün'de asılıdır; torn: en son hangi gün koparıldı; back: ana ekrandaki yaprağın arkası hangi gün çevrildi (ertesi gün önü döner) */
  leaf: { on: boolean; torn: string; back: string };
  /** Sınav sabahı bakılacaklar; done: day günü işaretlenenler */
  bag: { list: string[]; day: string; done: string[] };
  /** Üstünden geçen uçaklar (ucaklar.ts). Yaklaşık yer başka bir servise de gider: açılana kadar kapalı */
  planes: boolean;
  /** Göktaşı gecelerini akşamdan haber ver (goktasi.ts) */
  meteors: boolean;
  /** Işık pusulasının güneşi ilk ziyaretlerde kendiliğinden biraz kayar (radar.tsx): kaç kez kaydı */
  nudged: number;
  /** İlk kar (kar.ts). on: haber ver; at: başlayacağı ya da başladığı saat, ring: haberinin saati, name: haberdeki adı; told: haberi verilen son kış */
  snow: { on: boolean; at: number; ring: number; name: string; told: number };
  /** Uçak albümü (hangar.ts): yakalanan türler, eskiden yeniye. at: ilk görüldüğü an, place: o sırada nerede olduğun, call: sefer numarası, track: gittiği yön, kuzeyden derece */
  hangar: { code: string; at: number; place: string; call: string; track: number | null }[];
  /** Uzay istasyonu. next: yörüngesi bundan önce yeniden sorulmaz; bell: geçişleri haber ver (bellOf) */
  station: { orbit: Orbit | null; next: number; bell: boolean };
  /** Tarihli işler telefonun takvimine de yazılır. id: hangi takvim, boşsa ana takvim. made: işin takvimdeki kaydı ve oraya en son ne yazıldığı */
  calendar: { on: boolean; id: string; made: Record<string, { id: string; was: string }> };
  /** Küçük not widget'ında açık olan taraf */
  view: 'note' | 'todo';
  /** Takvimde kaç ay ileri ya da geri */
  month: number;
  countdowns: Countdown[];
  countdown: number;
  capsules: Capsule[];
  capsule: number;
  photos: Photo[];
  photo: number;
  /** Kullanıcının kendi sözleri; boşsa atasözleri */
  quotes: string[];
  quote: number;
  water: { goal: number; day: string; count: number };
  habits: Habit[];
  habit: number;
  lessons: Lesson[];
  /** Harcamalar, eskiden yeniye (harcama.ts) */
  spends: Spend[];
  /** quick: widget'taki hazır tutarlar. limit: aylık sınır, 0: yok. step: widget'ın yarım işi, id 0 iken tür ya da tutar bekleniyor, değilse az önce yazılan */
  spend: { quick: number[]; limit: number; step: { at: number; kind: SpendKind | ''; id: number } | null };
  /** Program silinse de durur: notlar ve devamsızlık dersin adına yazılıdır */
  courses: Course[];
  boards: Board[];
  /** Az önce silinen tahta fotoğrafları: dosyaları durur, görünmezler */
  binned: string[];
  /** Okulun kuralları; pass 0: geçme notu daha sorulmadı. letters: "AA 90 BA 85…", term: "Dönem 28 Eylül - 8 Ocak" */
  school: { pass: number; letters: string; term: string };
  breaks: Break[];
  /** Sabah alarmı önerisi. seen: telefon alarmını bir kez olsun gösterdi; gap: ilk dersten kaç dakika önce; off: o günün önerisi kapatıldı */
  alarm: { seen: boolean; gap: number; off?: string };
  /** Uçuş sınırları; high: rüzgâr kaç metrede sayılsın */
  flight: { wind: number; gust: number; sight: number; rain: number; high: Height };
  /** Pil çantası (piller.ts) */
  packs: Packs;
  /** music: odak boyunca çalan listenin adresi, boşsa müzik yok. air: son ya da süren odak uçuşu (ucus.ts); stamps: inilen şehirler, eskiden yeniye */
  focus: { work: number; rest: number; phase: 'idle' | 'work' | 'rest'; end: number; day: string; done: number; music: string; air: Air | null; stamps: { to: string; at: number }[]; /** Uçuş penceresinin perdesi inik */ shade: boolean };
  rates: Rates | null;
  wants: Want[];
  /** Widget'ta görünen etiketin sırası */
  want: number;
  charge: Charge;
  /** Son çalan şarkıların temposu (vuruş/dakika), Spotify adresine göre; 0: bilinmiyor */
  tempo: Record<string, number>;
  shows: Show[];
  /** Widget'ta görünen dizinin sırası */
  show: number;
  /** Uçuşlar, eskiden yeniye. aloft: havadaysa kalkış anı, yoksa 0 */
  flights: Flown[];
  aloft: number;
  /** Günlük sayılar, bir yıldan biraz fazlası: haftanın mektubu ve "O gün" sayfası bunlardan yazılır */
  log: Record<string, Tally>;
  /** O günün havası ve petin giydiği, günde bir kez yazılır (ogun.ts). c: hava kodu, h ve l: en yüksek ve en düşük, o: kıyafet. Yılda yaklaşık 16 KB */
  diary: Record<string, { c?: number; h?: number; l?: number; o?: string }>;
  /** read: okunan son mektubun pazarı */
  letter: { on: boolean; read: string };
  pair: Pair;
  olds: Old[];
  solo: Solo;
  /** Ortak liste widget'ının tek başınaykenki hâli: karşıya ancak sorulup evet denince geçer (ortak.ts, handOver) */
  errands: Shared[];
  waits: Wait[];
  /** Mangala (mangala.ts). foe: ana ekrandaki tahtada karşında kim var. n: petlerle kaçıncı oyun; kimin başladığı ve hangi petin oynadığı bundan bulunur. moves: oynanan kuyular sırayla, 0-5; tahta hep bunlardan kurulur. back: tahta açılmadan önceki görünüm. day: oyundan en son kurabiye kazanılan gün. newest: son oynanan oyun bu, kurabiye yakalama değil */
  mangala: { foe: 'pet' | 'arkadas'; n: number; moves: string; back: number; day: string; newest: boolean };
  /** Çarktaki soru. at: çıkan seçenek, angle: çarkın durduğu ya da duracağı açı. spin: dönüyor, from açısından başladı */
  wheel: Wheel & { at: number; angle: number; spin: { from: number; until: number } | null };
  /** Bütün sorular, çarktaki de içinde: düzenleme ekranından tek dokunuşla geçilir */
  wheels: Wheel[];
  shortcuts: Shortcut[];
  devices: Device[];
  /** Widget'ta görünen kart */
  device: number;
  goals: Goal[];
  /** Widget'ta görünen hedef */
  goal: number;
  /** turn: "Başka öner" kaç kez denildi. seen: izlenen animeler. off: ayarlardan gizlenen türler. at: widget'ta hangi kart */
  daily: { turn: Partial<Record<DailyKind, number>>; seen: number[]; off: DailyKind[]; at: number; past: Past | null };
  spotify: Spotify;
  pet: Pet;
  /** got: en son ne zaman bakıldı. later: "Sonra" denen gün */
  release: { last: Release | null; got: number; later: string };
  /** Yenilikler sayfası son açıldığında en üstteki satır (yenilikler.ts). İlk değeri 24 Aralık'ın sonuncusu: öncekiler haber sayılmaz */
  news: string;
  /** Karşılama (ilk.tsx). yeni: telefonda Panom'dan hiçbir iz yoktu, daha sorulmadı; oldu: soruldu, bir daha sorulmaz. Boş: Panom'u önceden kullanan, hiç görmez */
  welcome: '' | 'yeni' | 'oldu';
  /** Karşılamanın kaçıncı sayfasına varıldı: bitirmeden kapatan kaldığı sayfaya döner */
  welcomeAt: number;
};

const KEY = 'panom.state.v1';
const WHEELS: Wheel[] = [
  { title: 'Ne yesem?', options: ['Mantı', 'Pide', 'Çorba', 'Makarna', 'Köfte', 'Tavuk'] },
  { title: 'Ne izlesem?', options: ['Anime', 'Film', 'Dizi', 'Belgesel', 'YouTube', 'Uyu'] },
  { title: 'Kim yapsın?', options: ['Ben', 'Sen', 'İkimiz', 'Yarın'] },
  { title: 'Yapsam mı?', options: ['Evet', 'Hayır', 'Bir daha sor'] },
];

export const INITIAL: State = {
  notes: [],
  todos: [],
  next: 1,
  at: 0,
  undo: null,
  place: { name: 'Ankara', lat: 39.93, lon: 32.86 },
  weather: null,
  theme: 'cam',
  skins: {},
  font: 'telefon',
  motion: true,
  blur: false,
  wall: false,
  light: true,
  drops: true,
  skies: true,
  rows: false,
  leaf: { on: true, torn: '', back: '' },
  bag: { list: ['Şarj', 'İnternet', 'Kimlik'], day: '', done: [] },
  planes: false,
  hangar: [],
  meteors: false,
  nudged: 0,
  snow: { on: true, at: 0, ring: 0, name: '', told: 0 },
  station: { orbit: null, next: 0, bell: false },
  calendar: { on: true, id: '', made: {} },
  view: 'todo',
  month: 0,
  countdowns: [{ id: 0, name: 'Yılbaşı', date: '2027-01-01', yearly: true, from: '2026-01-01' }],
  countdown: 0,
  capsules: [],
  capsule: 0,
  photos: [],
  photo: 0,
  quotes: [],
  quote: 0,
  water: { goal: 8, day: '', count: 0 },
  habits: [],
  habit: 0,
  lessons: [],
  spends: [],
  spend: { quick: [20, 50, 100, 200, 500], limit: 0, step: null },
  courses: [],
  boards: [],
  binned: [],
  school: { pass: 0, letters: '', term: '' },
  breaks: [],
  alarm: { seen: false, gap: 105 },
  flight: { wind: 8, gust: 10, sight: 3, rain: 30, high: 10 },
  packs: { kinds: [{ name: '', count: 0 }, { name: '', count: 0 }], list: [], bell: true, page: 0, back: null },
  focus: { work: 25, rest: 5, phase: 'idle', end: 0, day: '', done: 0, music: '', air: null, stamps: [], shade: false },
  rates: null,
  wants: [],
  want: 0,
  charge: { list: [], hours: 0, drop: 0 },
  tempo: {},
  shows: [],
  show: 0,
  flights: [],
  aloft: 0,
  log: {},
  diary: {},
  letter: { on: true, read: '' },
  pair: { stage: 'yok', name: '', city: true, with: null, items: [], until: 0, note: '', seen: 0, meet: null, walk: { on: false, month: '', count: -1, mine: 0, yours: 0, told: 0, at: 0, was: 0 }, guest: null, garden: { month: '', days: {}, past: [] }, list: [], owed: 'sessiz', unseen: 0, game: { n: 0, first: 0, moves: '', owed: 'sessiz', knows: false, at: 0 }, story: null, flight: null },
  olds: [],
  solo: { garden: { month: '', days: {}, past: [] }, walk: { on: false, month: '', count: -1, mine: 0, yours: 0, told: 0, at: 0, was: 0 } },
  errands: [],
  waits: [],
  mangala: { foe: 'pet', n: 0, moves: '', back: 0, day: '', newest: false },
  wheel: { ...WHEELS[0], at: -1, angle: 0, spin: null },
  wheels: WHEELS,
  shortcuts: [{ kind: 'torch' }],
  devices: [],
  device: 0,
  goals: [],
  goal: 0,
  daily: { turn: {}, seen: [], off: [], at: 0, past: null },
  spotify: { client: '', user: '', lists: [], top: [], got: 0, song: null, busy: '', on: '', page: 0, note: '' },
  pet: { kind: 'claude', name: 'Claude', food: 3, days: 0, last: '', ate: { day: '', count: 0 }, act: null, outfit: '', visit: false, trip: null, album: [], gifts: [], home: 0, moods: {}, game: { best: 0, day: '', won: 0 }, hide: { on: true, day: '', where: '', how: '' } },
  release: { last: null, got: 0, later: '' },
  news: 'ucus',
  welcome: '',
  welcomeAt: 0,
};
/** Karşılama açılınca değil, bitince ya da bilerek geçilince görülmüş sayılır */
export const reachWelcome = (step: number) => (s: State): State => (s.welcome === 'yeni' && s.welcomeAt !== step ? { ...s, welcomeAt: step } : s);
export const endWelcome = (s: State): State => ({ ...s, welcome: 'oldu', welcomeAt: 0 });

let current: State = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** 1.6.0'a kadar Claude'un kıyafeti kaçıncı bakım gününde açılıyordu */
const DAYS: [Outfit, number][] = [['topuz', 0], ['kis', 2], ['yaz', 3], ['ankara', 5], ['macera', 7], ['aksam', 10], ['siber', 14], ['cadi', 18], ['uzay', 24], ['kimono', 30]];
const giftOf = (id: string) => {
  const t = tripOf(id);
  return t?.gift ? [`${t.kind}_${t.gift}`] : [];
};
/** 1.4.0'ın kayda yazdığı varsayılan adlar. Çevrilmezse kullanıcının verdiği ad sanılır, öteki pete de geçer */
const RENAMED: Record<string, string> = { 'Kara kedi': 'Piksel', Yak: 'Ironing' };
/** Eski kaydı bugünküne tamamlar: pete ve önerilere sonradan eklenen alanlar da varsayılanla dolar */
export const restore = ({ places, sel, ...saved }: Partial<State> & { places?: (Place & { id: string })[]; sel?: number }): State => {
  // 1.6.0'a kadar birden çok yer saklanıyordu: seçili olan kalır, havası yeniden alınır
  if (places?.length) saved = { ...saved, place: places.find(p => p.gps) ?? places[sel ?? 0] ?? places[0], weather: null };
  const pet = { ...INITIAL.pet, ...saved.pet };
  // 1.7.0'dan önce kıyafetler ilgilenilen güne göre açılıyordu: açılmış olanlar ve gidilmiş yerlerinki dolapta kalır
  if (saved.pet && !saved.pet.gifts) pet.gifts = [...new Set([...DAYS.filter(([, day]) => day <= pet.days).map(([id]) => `claude_${id}`), ...pet.album.flatMap(c => giftOf(c.id))])];
  if (pet.trip && !pet.trip.from) pet.trip = { ...pet.trip, from: pet.trip.back - 3 * 3600000 };
  // 1.5.0'da müzik widget'ının görünümleri değişti: eski seçim başka bir görünümü göstermesin, yenisi gelsin
  const skins = { ...saved.skins };
  if (!saved.daily && skins.MuzikWidget) skins.MuzikWidget = { ...skins.MuzikWidget, look: 0 };
  // Çarktaki eski soru, hazır soruların başına geçer
  const wheel = { ...INITIAL.wheel, ...saved.wheel };
  const { title, options } = wheel;
  const wheels = saved.wheels ?? [{ title, options }, ...WHEELS.filter(w => w.title !== title)];
  if (saved.wheel && saved.wheel.angle == null && wheel.at >= 0) wheel.angle = restAt(wheel.at, options.length, 0.5);
  return { ...INITIAL, ...saved, wheel, wheels, skins, pet: { ...pet, name: RENAMED[pet.name] ?? pet.name }, daily: { ...INITIAL.daily, ...saved.daily }, packs: { ...INITIAL.packs, ...saved.packs }, leaf: { ...INITIAL.leaf, ...saved.leaf }, bag: { ...INITIAL.bag, ...saved.bag }, flight: { ...INITIAL.flight, ...saved.flight }, focus: { ...INITIAL.focus, ...saved.focus }, pair: { ...INITIAL.pair, ...saved.pair }, solo: { ...INITIAL.solo, ...saved.solo }, mangala: { ...INITIAL.mangala, ...saved.mangala }, school: { ...INITIAL.school, ...saved.school }, courses: (saved.courses ?? []).filter(c => c?.name).map(c => ({ ...c, marks: c.marks ?? [], missed: c.missed ?? [], goal: c.goal || 0, must: c.must || 0 })), undo: saved.undo?.list ? saved.undo : null };
};

/**
 * Diskten okunan kayıt. Yeni gelen yalnızca kanıtla anlaşılır: okuma başardı ve telefonda Panom'un hiçbir kaydı yok (keys: bütün
 * kayıtların adları). Kaydı olan, okuması süren ya da başaramayan hiçbir zaman yeni sayılmaz: INITIAL'da welcome boştur.
 */
export const opened = (raw: string | null, keys: readonly string[]): State => (raw ? restore(JSON.parse(raw)) : raw === null && !keys.some(k => k.startsWith('panom.')) ? { ...INITIAL, welcome: 'yeni' } : INITIAL);
async function load(): Promise<State> {
  const raw = await AsyncStorage.getItem(KEY);
  const keys = raw === null ? await AsyncStorage.getAllKeys().catch(() => [KEY]) : [KEY];
  // Okunamayan kayıt sessizce sıfırlanmaz: hata yukarı çıkar, eski veri diskte kalır.
  current = opened(raw, keys);
  loaded = true;
  emit();
  return current;
}

let queue: Promise<unknown> = Promise.resolve();

/** Her değişiklik diskteki son hâlin üstüne sırayla yazılır: widget ve uygulama birbirini ezmez. */
export function update(change: (s: State) => State): Promise<State> {
  const run = queue.then(async () => {
    // Widget görevi de uygulamayla aynı bellekte çalışır: diske bir kez bakmak yeter
    const before = loaded ? current : await load();
    const after = change(before);
    if (after !== before) {
      // Önce ekran değişir, sonra yazılır: dokunuş diski beklemesin
      current = after;
      emit();
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(after));
      } catch (e) {
        current = before;
        emit();
        throw e;
      }
    }
    return after;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Bekleyen yazma bitince, son hâl */
export const readState = (): Promise<State> => update(s => s);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Ekranlar çizilmeden önce haber alır: renkler ve yazı tipi burada değişir */
export const onState = (l: (s: State) => void) => {
  listeners.add(() => l(current));
};
export const useStore = (): State => useSyncExternalStore(subscribe, () => current);
/** Yalnızca seçilen alan değişince yeniden çizer; alan olduğu gibi döndürülmeli */
export const usePick = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(current));
export const isLoaded = () => loaded;
export const useLoaded = (): boolean => useSyncExternalStore(subscribe, () => loaded);

// Değişiklikler. Hepsi saf fonksiyon: aynı kod uygulamada da widget'ta da çalışır.
export const addNote = (text: string) => (s: State): State => ({ ...s, notes: [{ id: s.next, text }, ...s.notes], next: s.next + 1, at: 0 });
export const editNote = (id: number, text: string) => (s: State): State => ({ ...s, notes: s.notes.map(n => (n.id === id ? { ...n, text } : n)) });
/** Arasında bundan az geçen silişler sırayla geri alınır */
const CHAIN = 10000;
/** Telefonun saati ileri kaçıp düzeltilmiş olabilir: şimdiden bu kadar ilerideki damga o yanlış saatten kalmadır */
const AHEAD = 2 * 60000;
/** stamp anı span süresince taze mi. İleride kalan damga eskidir: yoksa o an gelene kadar (günlerce) hiçbir şey yenilenmezdi */
export const within = (stamp: number, span: number, now: number) => stamp <= now + AHEAD && now - stamp < span;
/** until anı bekleniyor mu. En çok span kadar ileride olabilir: daha ilerisi yanlış saatten kalmadır, beklenmez */
export const pending = (until: number, span: number, now: number) => now < until && until - now <= span + AHEAD;
export const undoing = (s: State, list: Undo['list'], gone: Undo['gone'], now: number): Undo => ({ list, gone, when: now, before: s.undo && within(s.undo.when, CHAIN, now) ? s.undo : null });
const drop = <K extends keyof Lists>(s: State, list: K, out: (x: Lists[K][number], i: number) => boolean, now: number): State => {
  const all = s[list] as Lists[K][number][];
  const gone = all.map((item, at) => ({ at, item })).filter(x => out(x.item, x.at));
  return gone.length ? { ...s, [list]: all.filter((x, i) => !out(x, i)), undo: undoing(s, list, gone, now) } : s;
};
/** Son silinen yerine döner; ondan az önce silinen için düğme biraz daha durur */
export const undo = (s: State): State => {
  if (!s.undo) return s;
  const { list, gone, made, moved, before } = s.undo;
  const rest = { ...s, undo: before && { ...before, when: Date.now() } };
  if (list === 'ortak') {
    // Silindiği karşıya gitmiştir: daha yeni bir sırayla döner ki onda da geri gelsin. İşareti izinde durur: o arada karşı işaretlemiş olabilir, iş onunla geri gelmiş de olabilir
    const v = 1 + Math.max(0, ...s.pair.list.map(x => x.v));
    const rows = (gone as { item: Shared }[]).map(({ item }) => item);
    const texts = new Map(rows.map(x => [x.id, x.text]));
    // O bağlantı bu arada bittiyse kendi yazdığın kendi listene döner (comeHome)
    const own = rows.filter(x => x.mine && (s.pair.stage !== 'bagli' || !s.pair.list.some(y => y.id === x.id)));
    if (own.length) rest.errands = [...s.errands, ...own.map(({ id, text, done }) => ({ id, text, done, v: 1, mine: true }))];
    return s.pair.stage !== 'bagli' ? rest : { ...rest, pair: { ...s.pair, list: s.pair.list.map(x => (x.gone && texts.has(x.id) ? { ...x, text: texts.get(x.id)!, gone: undefined, v } : x)), owed: s.pair.owed === 'yeni' ? 'yeni' : 'sessiz' } };
  }
  if (list === 'tahta') return { ...rest, binned: s.binned.filter(k => !gone.some(x => x.item === k)) };
  if (moved) {
    // Yalnız günü döner: o arada adı ya da saati değiştiyse onlar kalır
    const old = new Map((gone as { item: Todo }[]).map(({ item }) => [item.id, item]));
    return { ...rest, todos: s.todos.map(t => (old.has(t.id) ? { ...t, day: old.get(t.id)!.day, start: old.get(t.id)!.start } : t)) };
  }
  const all: unknown[] = [...s[list]];
  for (const { at, item } of gone) all.splice(Math.min(at, all.length), 0, item);
  return { ...rest, [list]: all, at: list === 'notes' ? Math.min(gone[0].at, all.length - 1) : s.at, calendar: made ? { ...s.calendar, made: { ...s.calendar.made, ...made } } : s.calendar };
};
/** Art arda silinenlerin hepsi birden döner (Ayarlar, "Son silinen") */
export const undoAll = (s: State): State => {
  let x = undo(s);
  while (s.undo && x.undo?.list === s.undo.list && x.undo.moved === s.undo.moved) x = undo(x);
  return x;
};

export const dropNote = (id: number, now = Date.now()) => (s: State): State => {
  const next = drop(s, 'notes', n => n.id === id, now);
  return next === s ? s : { ...next, at: Math.max(0, Math.min(s.at, next.notes.length - 1)) };
};
export const nextNote = (s: State): State => (s.notes.length > 1 ? { ...s, at: (s.at + 1) % s.notes.length } : s);

export type TodoPlan = Pick<Todo, 'day' | 'time' | 'repeat' | 'remind'>;
export const addTodo = (text: string, plan: TodoPlan = {}) => (s: State): State => ({ ...s, todos: [...s.todos, { id: s.next, text, done: false, ...plan, start: plan.day }], next: s.next + 1 });
/** "her salı ve perşembe": her gün için ayrı iş */
export const addTodos = (text: string, days: (string | undefined)[], plan: TodoPlan) => (s: State): State => days.reduce((x, day) => addTodo(text, { ...plan, day })(x), s);
/** plan verilirse eskisinin yerine geçer: silinen saat ve tekrar da gider */
export const editTodo = (id: number, text: string, plan?: TodoPlan) => (s: State): State => ({
  ...s,
  todos: s.todos.map(t => (t.id !== id ? t : plan ? { id, text, done: t.done && plan.day === t.day, did: plan.day === t.day ? t.did : undefined, ...plan, start: plan.day === t.day && plan.repeat === t.repeat ? t.start : plan.day } : { ...t, text })),
});
/** İşler o güne geçer: saati, hatırlatması ve takvimdeki kaydı da onunla. Tekrarlı iş geçmez, sırası kendiliğinden gelir */
export const moveTodos = (ids: number[], day: string, now = Date.now()) => (s: State): State => {
  const goes = (t: Todo) => ids.includes(t.id) && !t.repeat && t.day !== day;
  const gone = s.todos.filter(goes).map(item => ({ at: 0, item }));
  return gone.length ? { ...s, todos: s.todos.map(t => (goes(t) ? { ...t, day, start: day } : t)), undo: { ...undoing(s, 'todos', gone, now), moved: true } } : s;
};
/** Kurabiye yalnızca gerçek işle kazanılır; geri alınan iş kurabiyesini de geri alır */
export const earn = (s: State, by: number, what: Pose, now: number, say?: Call): State => ({ ...s, pet: { ...s.pet, food: Math.max(0, Math.min(99, s.pet.food + by)), act: by > 0 ? { what, at: now, say } : s.pet.act } });
/** Günlük kayıtlar bu kadar gün durur */
const KEPT = 400;
/** Günün havası ve kıyafeti; değişmediyse durum da değişmez */
export const markDay = (part: State['diary'][string], now = Date.now()) => (s: State): State => {
  const day = dayKey(now);
  const mine = { ...s.diary[day], ...part };
  if (JSON.stringify(mine) === JSON.stringify(s.diary[day])) return s;
  return { ...s, diary: Object.fromEntries([...Object.entries(s.diary).filter(([k]) => k !== day), [day, mine] as const].sort(([a], [b]) => a.localeCompare(b)).slice(-KEPT)) };
};
const tally = (s: State, what: Count, by: number, now: number): State => {
  const day = dayKey(now);
  const mine = { ...s.log[day], [what]: (s.log[day]?.[what] ?? 0) + by };
  const rest = Object.entries(s.log).filter(([k]) => k !== day);
  return { ...s, log: Object.fromEntries([...rest, [day, mine] as const].sort(([a], [b]) => a.localeCompare(b)).slice(-KEPT)) };
};
export const readLetter = (week: string, now = Date.now()) => (s: State): State => (s.letter.read === week ? s : earn({ ...s, letter: { ...s.letter, read: week } }, 2, 'sevgi', now));
export const toggleTodo = (id: number, now = Date.now()) => (s: State): State => {
  const old = s.todos.find(t => t.id === id);
  if (!old) return s;
  // Geri alınan iş bittiği günün sayısından düşer
  const at = old.done && old.did ? fromKey(old.did).getTime() : now;
  return earn(tally({ ...s, todos: s.todos.map(t => (t.id === id ? { ...t, done: !t.done, did: t.done ? undefined : dayKey(now) } : t)) }, 'is', old.done ? -1 : 1, at), old.done ? -2 : 2, 'sevin', now);
};
/** Bitmiş iş listeden silinse de takvimde kalır: yalnızca kaydı unutulur. Tekrarlı iş bitmiş sayılmaz */
const dropTodos = (s: State, out: (t: Todo) => boolean, now: number): State => {
  const next = drop(s, 'todos', out, now);
  if (next === s) return s;
  const ended = (id: string) => s.todos.some(t => t.id === Number(id) && out(t) && t.done && !t.repeat);
  const [made, kept] = [true, false].map(is => Object.fromEntries(Object.entries(s.calendar.made).filter(([id]) => ended(id) === is)));
  return { ...next, calendar: { ...s.calendar, made: kept }, undo: { ...next.undo!, made } };
};
export const dropTodo = (id: number, now = Date.now()) => (s: State): State => dropTodos(s, t => t.id === id, now);
/** Bitenler listede en az bu kadar gün durur; son iki yüzü hiç çıkmaz: telefonun saati yanlış diye ya da az iş biten listeden kendiliğinden bir şey silinmesin */
const [SHELF, RECENT] = [28, 200];
/** Son iki yüzden ve dört haftadan eski bitenler listeden çıkar: yılda binlercesi birikir, sayfayı ağırlaştırır. Adları gününün kaydına geçer (en çok bir satırlık), takvimdeki kayıtları durur */
export const packDone = (now = Date.now()) => (s: State): State => {
  const days = s.todos.filter(t => t.done && !t.repeat).flatMap(t => t.did ?? t.day ?? []);
  if (days.length <= RECENT) return s;
  const until = [dayKey(now - SHELF * 86400000), days.sort().at(-RECENT)!].sort()[0];
  // Hangi gün bittiği bilinmeyen çok eski kayıt yerinde kalır
  const out = (t: Todo) => t.done && !t.repeat && (t.did ?? t.day ?? until) < until;
  const old = s.todos.filter(out);
  if (!old.length) return s;
  const log = { ...s.log };
  for (const day of new Set(old.map(t => (t.did ?? t.day)!))) {
    const names = [...(log[day]?.ad ?? []), ...old.filter(t => (t.did ?? t.day) === day).map(t => t.text)];
    // "O gün" altmış harf gösterir, fazlası saklanmaz; iki ad hep durur, tek işli gün başka yazılır
    const ad: string[] = [];
    for (const x of names) if (ad.length < 2 || ad.join(', ').length <= 60) ad.push(x.slice(0, 62));
    log[day] = { ...log[day], is: Math.max(log[day]?.is ?? 0, names.length), ad };
  }
  const gone = new Set(old.map(t => String(t.id)));
  return {
    ...s,
    todos: s.todos.filter(t => !out(t)),
    log: Object.fromEntries(Object.entries(log).sort(([a], [b]) => a.localeCompare(b)).slice(-KEPT)),
    calendar: { ...s.calendar, made: Object.fromEntries(Object.entries(s.calendar.made).filter(([id]) => !gone.has(id))) },
  };
};
/** Tekrarlayan iş bitse de silinmez, sırası gelince geri döner */
export const clearDone = (s: State): State => dropTodos(s, t => t.done && !t.repeat, Date.now());

/** Başka bir yere geçilince eskisinin havası yeni adın altında görünmez */
export const setPlace = (place: Place) => (s: State): State => (place.lat === s.place.lat && place.lon === s.place.lon ? (place.name === s.place.name && place.gps === s.place.gps ? s : { ...s, place }) : { ...s, place, weather: null });
export const setTheme = (theme: string) => (s: State): State => ({ ...s, theme });
export const setSkin = (name: string, part: Skin) => (s: State): State => ({ ...s, skins: { ...s.skins, [name]: { ...s.skins[name], ...part } } });
export const switchView = (s: State): State => ({ ...s, view: s.view === 'note' ? 'todo' : 'note' });

// Widget'ların kendi değişiklikleri
const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const fromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };

export const turnMonth = (by: number) => (s: State): State => ({ ...s, month: by ? s.month + by : 0 });
export const addCountdown = (c: Omit<Countdown, 'id'>) => (s: State): State => ({ ...s, countdowns: [...s.countdowns, { ...c, id: s.next }], next: s.next + 1 });
export const dropCountdown = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'countdowns', c => c.id === id, now), countdown: 0 });
export const nextCountdown = (s: State): State => ({ ...s, countdown: s.countdown + 1 });
export const addWait = (w: Omit<Wait, 'id'>) => (s: State): State => ({ ...s, waits: [...s.waits, { ...w, id: s.next }], next: s.next + 1 });
export const dropWait = (id: number, now = Date.now()) => (s: State): State => drop(s, 'waits', w => w.id === id, now);
/** Kendi listenden siler; ortak olanı ortak.ts siler, izini de o bırakır */
export const dropErrands = (ids: string[], now = Date.now()) => (s: State): State => drop(s, 'errands', x => ids.includes(x.id), now);
export const addCapsule = (c: Omit<Capsule, 'id'>) => (s: State): State => ({ ...s, capsules: [...s.capsules, { ...c, id: s.next }].sort((a, b) => a.date.localeCompare(b.date)), next: s.next + 1, capsule: 0 });
export const dropCapsule = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'capsules', c => c.id === id, now), capsule: 0 });
export const nextCapsule = (s: State): State => ({ ...s, capsule: s.capsule + 1 });
export const nextPhoto = (s: State): State => ({ ...s, photo: s.photo + 1 });
export const dropPhoto = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'photos', x => x.id === id, now), photo: 0 });
export const nextQuote = (s: State): State => ({ ...s, quote: s.quote + 1 });
export const dropQuote = (at: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'quotes', (_, i) => i === at, now), quote: 0 });
export const dropShortcut = (at: number, now = Date.now()) => (s: State): State => drop(s, 'shortcuts', (_, i) => i === at, now);
export const nextDevice = (s: State): State => ({ ...s, device: s.device + 1 });
export const dropDevice = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'devices', d => d.id === id, now), device: 0 });
export const waterToday = (s: State, now: number) => (s.water.day === dayKey(now) ? s.water.count : 0);
export const drink = (by: number, now = Date.now()) => (s: State): State => {
  const before = waterToday(s, now);
  const count = Math.max(0, Math.min(40, before + by));
  // Hedeften sonrası kurabiye kazandırmaz: kimse su içmeye zorlanmasın
  const paid = Math.min(count, s.water.goal) - Math.min(before, s.water.goal);
  const next = tally({ ...s, water: { ...s.water, day: dayKey(now), count } }, 'su', count - before, now);
  return paid ? earn(next, paid, 'ic', now) : next;
};
/** Uçuşa uygunluk hangi yükseklikteki rüzgâra göre söylensin */
export const setHigh = (high: Height) => (s: State): State => ({ ...s, flight: { ...s.flight, high } });
export const setGoal = (goal: number) => (s: State): State => ({ ...s, water: { ...s.water, goal: Math.max(2, Math.min(16, goal)) } });
export const addHabit = (name: string) => (s: State): State => ({ ...s, habits: [...s.habits, { id: s.next, name, days: [] }], next: s.next + 1, habit: s.habits.length });
export const dropHabit = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'habits', h => h.id === id, now), habit: 0 });
export const nextHabit = (s: State): State => ({ ...s, habit: s.habit + 1 });
export const tickHabit = (id: number, now = Date.now()) => (s: State): State => {
  const day = dayKey(now);
  const undo = s.habits.find(h => h.id === id)?.days.includes(day);
  return earn({ ...s, habits: s.habits.map(h => (h.id !== id ? h : { ...h, days: undo ? h.days.filter(d => d !== day) : [...h.days, day].slice(-730) })) }, undo ? -3 : 3, 'sevin', now);
};
/** Bugün henüz yapılmadıysa seri dünden sayılır */
export function streakOf(h: Habit, now: number): number {
  const done = new Set(h.days);
  const d = new Date(now);
  if (!done.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (done.has(dayKey(d.getTime()))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export const roundsToday = (s: State, now: number) => (s.focus.day === dayKey(now) ? s.focus.done : 0);
export const startFocus = (now = Date.now()) => (s: State): State => ({ ...s, focus: { ...s.focus, phase: 'work', end: now + s.focus.work * 60000 } });
export const setShade = (shade: boolean) => (s: State): State => (s.focus.shade === shade ? s : { ...s, focus: { ...s.focus, shade } });
const idle = (s: State): State => ({ ...s, focus: { ...s.focus, phase: 'idle', end: 0 } });
/** Süren odak uçuşu: sayaç onun süresiyle çalışıyorsa. Widget'tan başlatılan düz odak uçuş değildir */
export const flightOf = (f: State['focus']): Air | null => (f.phase === 'work' && f.air && !f.air.landed && f.air.at + f.air.mins * 60000 === f.end ? f.air : null);
export const startFlight = (from: string, to: string, mins: number, now = Date.now(), topic?: Air['topic'], next?: Air['next']) => (s: State): State => ({ ...s, focus: { ...s.focus, phase: 'work', end: now + mins * 60000, air: { from, to, at: now, mins, ...(topic && { topic }), ...(next && { next }) } } });
/** Süren turda ya da uçuşta çalışılan tam dakika. shortcut: tur sürerken süre ayarı değişirse yenisine göre sayar, gerekirse turun başı da saklanır */
export const focusedOf = (f: State['focus'], now: number) => (f.phase === 'work' ? Math.max(0, Math.floor((now - f.end) / 60000 + (flightOf(f)?.mins ?? f.work))) : 0);
/** Sayacı bırakmak: çalışılan dakikalar günlüğe yazılır; tur, kurabiye ve damga yalnız sonuna kadar gidene. Süre o arada dolduysa erken değildir */
export const stopFocus = (now = Date.now()) => (s: State): State => {
  const [f, air, flown] = [s.focus, flightOf(s.focus), focusedOf(s.focus, now)];
  if (f.phase !== 'work' || now >= f.end - 1500) return idle(stepFocus(now)(s));
  const next = idle(air ? { ...s, focus: { ...f, air: { ...air, flown } } } : s);
  return flown ? tally(next, 'odak', flown, now) : next;
};
/** Süre dolduysa sıradaki aşama: çalışma, mola, bekleme */
export const stepFocus = (now = Date.now()) => (s: State): State => {
  const f = s.focus;
  if (f.phase === 'idle' || now < f.end - 1500) return s;
  if (f.phase === 'rest') return idle(s);
  const air = flightOf(f);
  // Uçuş molasız biter: damgası basılır, günlüğe kendi dakikası yazılır
  if (air) return earn(tally({ ...s, focus: { ...f, day: dayKey(f.end), done: roundsToday(s, f.end) + 1, phase: 'idle', end: 0, air: { ...air, landed: true }, stamps: [...f.stamps, { to: air.to, at: f.end }].slice(-200) } }, 'odak', air.mins, f.end), 4, 'sevin', now);
  const end = f.end + f.rest * 60000;
  const next = earn(tally({ ...s, focus: { ...f, day: dayKey(f.end), done: roundsToday(s, f.end) + 1, phase: 'rest', end } }, 'odak', f.work, f.end), 4, 'sevin', now);
  return now >= end ? idle(next) : next;
};
/** Çark bu kadar döner */
export const SPIN_MS = 3400;
/** at. dilim okun altındayken çarkın açısı, saat yönünde derece. off: dilimin neresi, 0-1 */
export function restAt(at: number, n: number, off: number): number {
  return (360 - ((at + off) * 360) / n) % 360;
}
export const spin = (random = Math.random(), off = Math.random(), now = Date.now()) => (s: State): State => {
  const w = s.wheel;
  const n = w.options.length;
  if (n < 2 || (w.spin && pending(w.spin.until, SPIN_MS, now))) return s;
  // Aynı sonuç üst üste gelirse dokunuş işlememiş gibi görünür
  const step = 1 + Math.floor(random * (n - 1));
  const at = w.at < 0 ? Math.floor(random * n) : (w.at + step) % n;
  const from = w.angle % 360;
  // Beş tur atar, dilimin kenarında durmaz
  const angle = from + 1800 + ((restAt(at, n, 0.16 + 0.68 * off) - from + 360) % 360);
  return { ...s, wheel: { ...w, at, angle, spin: { from, until: now + SPIN_MS } } };
};
export const stopSpin = (s: State): State => ({ ...s, wheel: { ...s.wheel, angle: s.wheel.angle % 360, spin: null } });
export const pickWheel = ({ title, options }: Wheel) => (s: State): State => ({ ...s, wheel: { title, options, at: -1, angle: 0, spin: null } });
/** old: düzenlenen sorunun eski adı; yoksa yeni soru. Kaydedilen soru çarka geçer */
export const saveWheel = (old: string | null, w: Wheel) => (s: State): State => pickWheel(w)({ ...s, wheels: s.wheels.some(x => x.title === (old ?? w.title)) ? s.wheels.map(x => (x.title === (old ?? w.title) ? w : x)) : [...s.wheels, w] });
export const dropWheel = (title: string, now = Date.now()) => (s: State): State => {
  const next = drop(s, 'wheels', w => w.title === title, now);
  if (!next.wheels.length) return s;
  return s.wheel.title === title ? pickWheel(next.wheels[0])(next) : next;
};

// Pet
const cared = (p: Pet, now: number): Pet => (p.last === dayKey(now) ? p : { ...p, last: dayKey(now), days: p.days + 1 });
export const mealsToday = (p: Pet, now: number) => (p.ate.day === dayKey(now) ? p.ate.count : 0);
/** Kurabiye yoksa ya da toksa bir şey değişmez */
export const feed = (most: number, now = Date.now()) => (s: State): State => {
  const count = mealsToday(s.pet, now);
  if (!s.pet.food || count >= most || awayOf(s.pet, now) || hiddenIn(s.pet, now)) return s;
  return { ...s, pet: { ...cared(s.pet, now), food: s.pet.food - 1, ate: { day: dayKey(now), count: count + 1 }, act: { what: 'ye', at: now }, home: stayUntil(now) } };
};
const TOUCH: Record<Touch, Pose> = { bas: 'sevgi', gozluk: 'sevgi', karin: 'sevin', ayak: 'dans', saril: 'sevgi' };
export const pat = (now = Date.now(), where?: Touch) => (s: State): State =>
  awayOf(s.pet, now) || hiddenIn(s.pet, now) ? s : { ...s, pet: { ...cared(s.pet, now), act: { what: where ? TOUCH[where] : 'sevgi', at: now, say: where } } };
/** Tepelere yarım saatlik dilimlerle çıkar */
export const SLOT = 30 * 60000;
/** Çağrılınca en az on dakika evde kalır, sonra dilim başında yine çıkabilir */
const stayUntil = (now: number) => Math.ceil((now + 600000) / SLOT) * SLOT;
/** Tepedeyken köşesine dokununca koşup gelir */
export const callPet = (now = Date.now()) => (s: State): State => (awayOf(s.pet, now) ? s : { ...s, pet: { ...s.pet, home: stayUntil(now), act: { what: 'sevin', at: now, say: 'geldi' } } });
/** Dolabında mı */
export const owns = (p: Pick<Pet, 'kind' | 'gifts'>, id: Outfit) => p.gifts.includes(`${p.kind}_${id}`) || OUTFITS[p.kind].some(o => o.id === id && o.own);
/** Pet şu an gezideyse gezisi */
export const awayOf = (p: Pet, now: number) => (p.trip && p.trip.kind === p.kind && now < p.trip.back ? p.trip : null);
/** Saklambaçta akşam bu saatte kendisi çıkar */
export const HIDE_UNTIL = 20;
/** Pet şu an bir widget'ın arkasında saklanıyorsa onun adı, yoksa '' */
export const hiddenIn = (p: Pet, now: number): string => (p.hide.how === 'sakli' && p.hide.day === dayKey(now) && new Date(now).getHours() < HIDE_UNTIL && !awayOf(p, now) ? p.hide.where : '');
const setHide = (s: State, part: Partial<Pet['hide']>): State => ({ ...s, pet: { ...s.pet, hide: { ...s.pet.hide, ...part } } });
/** where boşsa saklanacak yer yoktu: o gün bir daha bakılmaz, dünkü yer unutulmaz */
export const hidePet = (where: string, now = Date.now()) => (s: State): State => (s.pet.hide.day === dayKey(now) || !s.pet.hide.on ? s : setHide(s, where ? { day: dayKey(now), where, how: 'sakli' } : { day: dayKey(now), how: 'bitti' }));
/** Bulana iki kurabiye. Widget geç tazelendiyse başı sekizden sonra da görünür: gören yine kazanır */
export const foundPet = (now = Date.now()) => (s: State): State => {
  const { hide } = s.pet;
  if (hide.day !== dayKey(now) || (hide.how !== 'sakli' && hide.how !== 'cikti') || awayOf(s.pet, now)) return s;
  return setHide(earn({ ...s, pet: { ...cared(s.pet, now), home: stayUntil(now) } }, 2, 'sevin', now, 'buldun'), { how: 'buldun' });
};
/** Vakti dolan oyun: sekizde çıktıysa akşam bir söz söyler; geziye gittiyse ya da gün geçtiyse sessizce biter */
export const endHide = (now = Date.now()) => (s: State): State => {
  if (s.pet.hide.how !== 'sakli' || hiddenIn(s.pet, now)) return s;
  const late = s.pet.hide.day === dayKey(now) && !awayOf(s.pet, now);
  // Sözünü evde söyler, hemen tepelere çıkmaz
  return setHide(late ? { ...s, pet: { ...s.pet, home: new Date(now).setHours(HIDE_UNTIL + 2, 0, 0, 0) } } : s, { how: late ? 'cikti' : 'bitti' });
};
/** Pet sayfası bulunduğunu söyledi */
export const toldFound = (s: State): State => (s.pet.hide.how === 'buldun' ? setHide(s, { how: 'bitti' }) : s);
/** Kapatınca saklandığı yerden çıkar */
export const allowHide = (on: boolean) => (s: State): State => setHide(s, { on, ...(s.pet.hide.how === 'sakli' ? { how: 'bitti' } : {}) });
/** Birkaç saat sürer; gece dönecekse sabahı bekler. Kurabiye yetmezse ya da biri zaten gezideyse bir şey değişmez */
export const startTrip = (now = Date.now(), random = Math.random()) => (s: State): State => {
  if (s.pet.food < FARE || s.pet.trip) return s;
  const trip = pickTrip(s.pet.kind, s.pet.album.map(c => c.id), random);
  if (!trip) return s;
  const back = new Date(now + (2 + Math.round(random * 7) / 4) * 3600000);
  if (back.getHours() >= 22) back.setDate(back.getDate() + 1);
  if (back.getHours() >= 22 || back.getHours() < 8) back.setHours(8, 30, 0, 0);
  return { ...s, pet: { ...cared(s.pet, now), food: s.pet.food - FARE, act: null, trip: { kind: s.pet.kind, id: trip.id, from: now, back: back.getTime() } } };
};
/** Dönüş saati geldiyse kartpostal albüme, oranın kıyafeti dolaba girer; yeni kıyafet yoksa kurabiyeyle gelir. Aynı yere ikinci gidişte kart yine açılmamış sayılır */
export const settleTrip = (now = Date.now()) => (s: State): State => {
  const t = s.pet.trip;
  if (!t || now < t.back) return s;
  if (t.id === STAY) {
    const text = [STORIES[t.kind][Math.floor(t.back / 86400000) % STORIES[t.kind].length], t.treats ? `${s.pair.with?.name ?? 'Ev sahibi'} ${t.treats} kurabiye ikram etti.` : ''].filter(Boolean).join(' ');
    const item: Item = { id: `donus${t.back}`, mine: true, what: 'donus', at: now, text };
    return { ...s, pet: { ...s.pet, trip: null, food: Math.min(99, s.pet.food + (t.treats ?? 0)), act: { what: 'sevgi', at: now } }, pair: { ...s.pair, story: { at: now, text }, items: s.pair.stage === 'bagli' ? [...s.pair.items, item] : s.pair.items } };
  }
  const [gift] = giftOf(t.id).filter(g => !s.pet.gifts.includes(g));
  // Yeniden gidilen yerin kartı yerinde yenilenir: odadaki eşyalar albüm sırasına göre durur
  const card = { id: t.id, day: dayKey(t.back), seen: false, ...(gift ? { gift: tripOf(t.id)!.gift } : {}) };
  return { ...s, pet: { ...s.pet, trip: null, food: Math.min(99, s.pet.food + (gift ? 0 : TREAT)), gifts: gift ? [...s.pet.gifts, gift] : s.pet.gifts, album: s.pet.album.some(c => c.id === t.id) ? s.pet.album.map(c => (c.id === t.id ? card : c)) : [...s.pet.album, card] } };
};
/** Peti bir geceliğine karşıya yollar: sabah döner, en az beş saat kalır */
export const startStay = (now = Date.now()) => (s: State): State => {
  if (s.pet.trip || s.pair.stage !== 'bagli') return s;
  const back = new Date(now);
  back.setHours(8, 30, 0, 0);
  while (back.getTime() - now < 5 * 3600000) back.setDate(back.getDate() + 1);
  return { ...s, pet: { ...cared(s.pet, now), act: null, trip: { kind: s.pet.kind, id: STAY, from: now, back: back.getTime() } } };
};
export const guestOf = (s: State, now: number) => (s.pair.guest && now < s.pair.guest.until ? s.pair.guest : null);
/** Misafire bir ziyarette en çok bu kadar ikram edilir */
export const TREATS = 3;
export const canTreat = (s: State, now: number) => s.pet.food > 0 && (guestOf(s, now)?.fed ?? TREATS) < TREATS;
export const treatGuest = (now = Date.now()) => (s: State): State => (canTreat(s, now) ? { ...s, pet: { ...s.pet, food: s.pet.food - 1 }, pair: { ...s.pair, guest: { ...s.pair.guest!, fed: s.pair.guest!.fed + 1 } } } : s);
/** Karşının petine kıyafet hediye etmenin bedeli */
export const GIFT_COST = 4;

export const seeCard = (id: string) => (s: State): State => ({ ...s, pet: { ...s.pet, album: s.pet.album.map(c => (c.id === id ? { ...c, seen: true } : c)) } });
/** “Bugün nasıldın?” hangi günü sorar: gece yarısından sabah beşe kadar biten günü */
export const moodDay = (now: number) => dayKey(now - 5 * 3600000);
/** Yanıt günde bir kez kurabiye kazandırır, sonradan değiştirilebilir. day: widget'ın sorduğu gün; dünden eskiyse ekranda kalmış bir çizimdir, sayılmaz */
export const setMood = (mood: Mood, now = Date.now(), day = moodDay(now)) => (s: State): State => {
  if (day !== dayKey(now) && day !== dayKey(now - 86400000)) return s;
  const first = !s.pet.moods[day];
  return { ...s, pet: { ...cared(s.pet, now), food: Math.min(99, s.pet.food + (first ? 1 : 0)), moods: { ...s.pet.moods, [day]: mood }, act: awayOf(s.pet, now) ? s.pet.act : { what: mood === 'iyi' ? 'sevin' : 'sevgi', at: now, say: mood } } };
};
export const setPet = (part: Partial<Pet>) => (s: State): State => ({ ...s, pet: { ...s.pet, ...part } });

/** Kurabiye yakalama bitti: rekor ve kazanılan gerçek kurabiye */
export const endGame = (score: number, now = Date.now()) => (s: State): State => {
  const day = dayKey(now);
  const { game } = s.pet;
  const won = game.day === day ? game.won : 0;
  const prize = prizeOf(score, won);
  return earn({ ...s, mangala: { ...s.mangala, newest: false }, pet: { ...s.pet, game: { best: Math.max(game.best, score), day, won: won + prize } } }, prize, 'sevin', now);
};

// Hedefler
export const addGoal = (g: Omit<Goal, 'id' | 'won'>) => (s: State): State => ({ ...s, goals: [...s.goals, { ...g, id: s.next }], next: s.next + 1, goal: s.goals.length });
export const dropGoal = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'goals', g => g.id === id, now), goal: 0 });
export const nextGoal = (s: State): State => ({ ...s, goal: s.goal + 1 });
/** Hedefe ilk varışta pet sevinir, 10 kurabiye gelir */
const checkGoal = (id: number, now: number) => (s: State): State => {
  const g = s.goals.find(x => x.id === id);
  if (!g || g.won || g.count < g.target) return s;
  return earn({ ...s, goals: s.goals.map(x => (x.id === id ? { ...x, won: true } : x)) }, 10, 'sevin', now);
};
export const editGoal = (id: number, part: Partial<Omit<Goal, 'id' | 'won'>>, now = Date.now()) => (s: State): State => checkGoal(id, now)({ ...s, goals: s.goals.map(g => (g.id === id ? { ...g, ...part } : g)) });
/** Konulu hedefin sayısı konularından gelir (tickStep), buradan değişmez */
export const stepGoal = (id: number, by: number, now = Date.now()) => (s: State): State => checkGoal(id, now)({ ...s, goals: s.goals.map(g => (g.id === id && !g.steps ? { ...g, count: Math.max(0, Math.round((g.count + by) * 10) / 10) } : g)) });
/** Konuyu bitirir (on) ya da yeniden açar; biten konu biten iş gibi kazandırır. Çevrilmez, istenen hâl söylenir: widget ile uygulama aynı anda dokununca bir kez sayılır */
export const tickStep = (id: number, text: string, on: boolean, now = Date.now()) => (s: State): State => {
  const g = s.goals.find(x => x.id === id);
  const old = g?.steps?.find(x => x.text === text);
  if (!g?.steps || !old || !!old.did === on) return s;
  const steps = g.steps.map(x => (x === old ? { text, ...(on ? { did: dayKey(now) } : {}) } : x));
  const next = { ...s, goals: s.goals.map(x => (x === g ? { ...g, steps, count: steps.filter(y => y.did).length } : x)) };
  return checkGoal(id, now)(earn(tally(next, 'is', on ? 1 : -1, on ? now : fromKey(old.did!).getTime()), on ? 2 : -2, 'sevin', now));
};

// İzlenenler
/** Zaten izleniyorsa kaldığı yer korunur, yalnızca öne gelir */
export const startShow = (show: Omit<Show, 'at'> & { at?: number }) => (s: State): State => ({ ...s, shows: [s.shows.find(x => x.id === show.id) ?? { at: 0, ...show }, ...s.shows.filter(x => x.id !== show.id)], show: 0, next: Math.max(s.next, -show.id + 1) });
export const dropShow = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'shows', x => x.id === id, now), show: 0 });
export const nextShow = (s: State): State => ({ ...s, show: s.show + 1 });
/** Son bölüm bitince pet sevinir, 5 kurabiye gelir; bu anime bir daha önerilmez */
export const stepShow = (id: number, by: number, now = Date.now()) => (s: State): State => {
  const x = s.shows.find(v => v.id === id);
  if (!x) return s;
  const at = Math.max(0, Math.min(x.total || 9999, x.at + by));
  const won = x.won || (!!x.total && at === x.total);
  const next = tally({ ...s, shows: s.shows.map(v => (v === x ? { ...x, at, won } : v)) }, 'bolum', at - x.at, now);
  return won && !x.won ? earn({ ...next, daily: { ...s.daily, seen: [...s.daily.seen.filter(v => v !== id), id] } }, 5, 'sevin', now) : next;
};

// Uçuş defteri
export const takeOff = (now = Date.now()) => (s: State): State => (s.aloft ? s : { ...s, aloft: now });
/** Bundan uzun süren uçuş olmaz: “İndim” unutulmuştur */
export const LONGEST_FLIGHT = 3 * 3600000;
/** Birkaç saniyelik kalkış yanlış dokunuştur, yazılmaz. Unutulan inişte uçuş durur ama süresi uydurulmaz: to, from ile aynıdır, toplama bir şey katmaz */
export const land = (air: { wind?: number; gust?: number }, now = Date.now()) => (s: State): State => {
  if (!s.aloft) return s;
  if (now - s.aloft < 5000) return { ...s, aloft: 0 };
  return earn({ ...spendPack(s), aloft: 0, flights: [...s.flights, { id: s.next, from: s.aloft, to: now - s.aloft > LONGEST_FLIGHT ? s.aloft : now, place: s.place.name, ...air }], next: s.next + 1 }, 2, 'sevin', now);
};

// ---- Pil çantası
/** En çok bu kadar paket, iki türün toplamı */
export const MOST_PACKS = 12;
/** "Hepsi dolu" bu kadar süre geri alınır */
export const PACK_UNDO = 60000;
const setPacks = (s: State, part: Partial<Packs>): State => ({ ...s, packs: { ...s.packs, back: null, ...part } });
/** Uçuş bir dolu paketi boşaltır: en uzun süredir dolu olanı. Hangisi olduğu bilinmez, yanlışsa pakete dokunulur */
const spendPack = (s: State): State => {
  const full = s.packs.list.map((at, i) => ({ at, i })).filter(x => x.at > 0).sort((a, b) => a.at - b.at)[0];
  return full ? setPacks(s, { list: s.packs.list.map((at, i) => (i === full.i ? 0 : at)) }) : s;
};
/** Pakete dokunuş: boş, dolu, depoda, yine boş. undo: bir dakika geri alınabilir */
export const tapPack = (i: number, now = Date.now(), undo = false) => (s: State): State => (i >= 0 && i < s.packs.list.length ? setPacks(s, { list: s.packs.list.map((at, k) => (k !== i ? at : at === 0 ? now : at > 0 ? -1 : 0)), ...(undo ? { back: { list: s.packs.list, until: now + PACK_UNDO } } : {}) }) : s);
/** Şarjdan sonra tek dokunuş. Zaten dolu olan ne zamandır doluysa öyle kalır */
export const fillPacks = (now = Date.now()) => (s: State): State => (s.packs.list.every(at => at > 0) ? s : setPacks(s, { list: s.packs.list.map(at => (at > 0 ? at : now)), back: { list: s.packs.list, until: now + PACK_UNDO } }));
export const unfillPacks = (now = Date.now()) => (s: State): State => (s.packs.back && pending(s.packs.back.until, PACK_UNDO, now) && s.packs.back.list.length === s.packs.list.length ? setPacks(s, { list: s.packs.back.list }) : setPacks(s, {}));
/** Türün sayısı değişir: eksilen sondan gider, eklenen boş gelir; ötekiler olduğu gibi kalır */
export const sizePacks = (kind: number, count: number) => (s: State): State => {
  const kinds = [0, 1].map(k => s.packs.kinds[k] ?? { name: '', count: 0 });
  const room = MOST_PACKS - kinds[1 - kind].count;
  const want = Math.max(0, Math.min(room, Math.round(count))) || 0;
  let at = 0;
  const list = kinds.flatMap((k, i) => {
    const own = s.packs.list.slice(at, (at += k.count));
    return i !== kind ? own : [...own, ...Array<number>(Math.max(0, want - own.length)).fill(0)].slice(0, want);
  });
  return setPacks(s, { kinds: kinds.map((k, i) => (i === kind ? { ...k, count: want } : k)), list, page: 0 });
};
export const namePacks = (kind: number, name: string) => (s: State): State => setPacks(s, { kinds: [0, 1].map(k => ({ ...(s.packs.kinds[k] ?? { name: '', count: 0 }), ...(k === kind ? { name: name.trim().slice(0, 8) } : {}) })) });
export const turnPacks = (s: State): State => ({ ...s, packs: { ...s.packs, page: s.packs.page + 1 } });
export const addFlight = (minutes: number, now = Date.now()) => (s: State): State => ({ ...s, flights: [...s.flights, { id: s.next, from: now - minutes * 60000, to: now, place: s.place.name }].sort((a, b) => a.from - b.from), next: s.next + 1 });
export const dropFlight = (id: number, now = Date.now()) => (s: State): State => drop(s, 'flights', f => f.id === id, now);
/** Dersler ders.ts'te eklenir */
export const dropBreak = (at: number, now = Date.now()) => (s: State): State => drop(s, 'breaks', (_, i) => i === at, now);
export const dropLesson = (id: number, now = Date.now()) => (s: State): State => drop(s, 'lessons', x => x.id === id, now);
/** Harcamalar harcama.ts'te eklenir */
export const dropSpend = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'spends', x => x.id === id, now), spend: { ...s.spend, step: null } });

/** Etiketler etiket.ts'te asılır */
export const dropWant = (id: number, now = Date.now()) => (s: State): State => ({ ...drop(s, 'wants', x => x.id === id, now), want: 0 });
export const nextWant = (s: State): State => ({ ...s, want: s.want + 1 });

export const nextLists = (s: State): State => ({ ...s, spotify: { ...s.spotify, page: s.spotify.page + 1 } });

// Günün önerileri
export const nextDaily = (kind: DailyKind) => (s: State): State => ({ ...s, daily: { ...s.daily, turn: { ...s.daily.turn, [kind]: (s.daily.turn[kind] ?? 0) + 1 } } });
/** Fotoğraflı görünümde sıradaki olay: gösterilen sona geçer */
export const nextShot = (image: string) => (s: State): State => {
  const { past } = s.daily;
  const at = past?.shots?.findIndex(x => x.image === image) ?? -1;
  return at < 0 ? s : { ...s, daily: { ...s.daily, past: { ...past!, shots: [...past!.shots!.slice(at + 1), ...past!.shots!.slice(0, at + 1)] } } };
};
export const seeAnime = (id: number) => (s: State): State => nextDaily('anime')({ ...s, daily: { ...s.daily, seen: [...s.daily.seen.filter(x => x !== id), id] } });
/** Önceki günlerde biten öneri yeniden eklenebilir */
export const isListed = (s: State, text: string, now = Date.now()) => s.todos.some(t => t.text === text && (!t.done || t.did === dayKey(now)));
export const takeDaily = (text: string) => (s: State): State => (isListed(s, text) ? s : addTodo(text)(s));
export const showDaily = (kind: DailyKind, on: boolean) => (s: State): State => ({ ...s, daily: { ...s.daily, off: [...s.daily.off.filter(x => x !== kind), ...(on ? [] : [kind])] } });
export const turnDaily = (s: State): State => ({ ...s, daily: { ...s.daily, at: s.daily.at + 1 } });
