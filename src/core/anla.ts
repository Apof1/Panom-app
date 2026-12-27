import { REPEATS, addDays, dayName, dayNames, occursOn, timeOn, todayAt, workday } from './plan';
import { dayKey, fromKey, type Repeat } from './store';
import { clockOf } from './weather';

/**
 * text: günü ve saati ayıklanmış yazı. more: "her salı ve perşembe" yazıldıysa öteki günler, her biri ayrı iş olur.
 * jobs: "12 ocak fizik, 13 ocak devre" yazıldıysa tek tek hepsi; o zaman text yazının kendisi, time ve repeat ortak olandır.
 * spread: günleri ayrı ayrı okunup birleşti ("yarın ve cuma ders"), başına bir söz eklenip yeniden okunamaz.
 * own: günü ya da tekrarı yazının kendisinde, açık duran günden ya da ilk gelecek saatten değil.
 * other: yazı iki türlü de okunuyorsa ötekisi ("yarın 6:30" sabah da olur akşam da, gece birde yazılan "yarın" iki güne de gelir); id'si `no`ya yazılınca o gelir
 */
export type Heard = { text: string; day?: string; time?: string; repeat?: Repeat; more?: string[]; own?: boolean; jobs?: Heard[]; spread?: boolean; other?: { id: string; name: string }[] };

const LETTER = 'a-zçğıöşüâîû0-9';
const WEEK = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
/** Yalnız başka anlama gelmeyen kısaltmalar */
const SHORT = ['pzr', 'pzt', '', 'çarş', 'perş', '', 'cmt'];
const MONTH = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
/** "ocağın 5'i" */
const STEM = MONTH.map(x => x.replace(/k$/, x === 'ocak' || x === 'aralık' ? 'ğ' : 'k'));
const NUMBER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'];
const TENS = ['on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

// ---- Kalıplar. ş yerine \u015f yazılan gevşemez: "Beste" beşte, "Cars" çarşamba değildir
/** Kesme işareti yazılmayabilir, yerine boşluk konabilir: 3'te, 3te, 3 te */
const AP = "['’‘´`]? ?";
const DAY = '(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|çar\\u015f|per\\u015f|cmt|pzr)';
const HOUR = '\\d{1,2}|on iki|on bir|on|dokuz|sekiz|yedi|altı|be\\u015f|dör[td]|üç|iki|bir';
const PART = 'sabaha karşı|sabah|öğleden sonra|öğleden önce|öğlen|öğle|ikindi|akşam ?üstü|akşam ?üzeri|akşam|gece';
const MINUTE = 'çeyrek|\\d{1,2}|yirmi be\\u015f|yirmi|on be\\u015f|on|be\\u015f';
/** 15'i, 15'inde, 15'ine kadar */
const NTH = `(?:${AP}s?[ıiuü](?:n(?:[dt][ae]|[ae]))?)?(?: kadar)?`;
const TO = `(?:(?:${AP}(?:y?[ea]|[dt][ea])| günü(?:ne)?)(?: kadar)?)?`;
/** İki günün arası. Yalnız boşluk "pazar"ı bağlamaz, çarşı da olabilir: "pazartesi pazara git", "cuma salı pazarına git" */
const AND = `(?:,? ve |, ?| ?- ?|(?<!pazar) (?!pazar(?!tesi|ları| günleri)|${DAY} pazarı))`;
/** Ardından gelen sayı bunların sırasıdır: "bölüm 7" */
const COUNTS = 'bölüm|sezon|part|sayfa|kat|oda|sınıf|amfi|masa|koltuk|gişe|bina|daire|şube|grup|blok|kapı|peron|no|numara|madde|soru|ünite|salon|derslik|hat|durak|seviye|level|android|windows|iphone|sürüm|versiyon|fiyatı?|ortalama';
const ORDER = `(?:^|[^${LETTER}])(?:${COUNTS}) \\d{1,2} `;
/** 2 hafta sonra, 2 haftaya; öbür hafta haftayadan sonrakidir. "Sezon 2 haftaya" gelecek haftadır */
const WEEKS = `(?:haftaya değil,? )?(${HOUR}|öbür) hafta(?: sonra|(?<!${ORDER}hafta)ya|(?<=öbür hafta)(?! sonu))`;
const WEEKDAY = `(?<!geçen )(?:(her|bu(?: hafta)?|haftaya|(?:gelecek|önümüzdeki)(?: hafta)?|${WEEKS}) )?(${DAY}(?:${AND}${DAY})*)(?:(ları|leri| günleri)| günü(?:ne)?(?: kadar)?|${AP}(y?[ea])( kadar)?)?`;
const MONTHS = MONTH.join('|');
const BENT = `${MONTHS}|${STEM[0]}|${STEM[11]}`;
/** Dört haneli sayının ardından gelirse o sayı ne yıldır ne saat: "15 ocak 500 tl aidat", "2200 mah pil" */
const MEASURE = 'tl|lira|₺|\\$|€|dolar|euro|mah|kv|rpm|ohm|watt|volt|gram|gr|kg|kilo|litre|lt|ml|metre|cm|mm|km|m|adet|tane|parça|adım|kelime|sayfa|soru|test|puan|kalori|kcal|kişi|şınav|mekik|kere|kez|dakika|dk|mb|gb|model';
/** Yalnız yakın yıllar: uzağı yıl sayılan iş gözden kaybolurdu */
const YEARS = [-1, 0, 1, 2, 3].map(n => new Date().getFullYear() + n).join('|');
/** Bunların ardındaki sayı adlarının numarası olabilir: "değerlendirme 1, 12 ocak" tek gündür, "sınav 12, 13 ocak" iki gün */
const COUNTABLE = '(?:değerlendirme|sınavı?|vizesi|vize|finali?|quiz|test|testi|deneme|bölüm|ünite|bölümü|ünitesi) $';
/** 12, 13 ve 14 ocak; 30 aralık ve 2 ocak */
const DATE = `((?:\\d{1,2}(?: (?:${MONTHS}))?(?:, ?| ve | ?- ?))*)(\\d{1,2}) (${BENT})(?: (${YEARS})(?! ?(?:${MEASURE})(?![${LETTER}])))?${TO}`;
/** Tek başına bir gün: "yarın veya cuma", "12 ocak ile 14 ocak arası" okunmaz, hangisi bilinmez */
const LONE = `(?:bugün|yarın|öbür gün|${DAY}|\\d{1,2} (?:${MONTHS}))`;
const EITHER = `${LONE}(?: günü)? (?:veya|ya da|ile|ila) ${LONE}`;
/** 12 ocak'tan 14 ocak'a kadar */
const SPAN = `(${LONE})${AP}[dt][ae]n (?:itibaren )?(\\d{1,2} (?:${BENT})|${DAY}|yarın|öbür gün)${AP}y?[ae] kadar`;
/** Ayın günleri: 5, 6 ve; 5'i ve */
const LISTED = `((?:\\d{1,2}(?:${AP}s?[ıiuü])?(?:, ?| ve | ?- ?))*)(\\d{1,2})`;
/** 8'de, 9'a kadar, 9'dan 11'e, 3 gibi */
const TAIL = `${AP}[dt][ea]|${AP}y?[ea] (?:kadar|doğru)|${AP}[dt][ea]n(?= (?:saat )?\\d)| (?:gibi|civarı(?:nda)?|sularında)`;
const CLOCK =
  `(bu )?(?:(gece yarısı)(?:nda|na kadar)?|(?:(${PART})(?:leyin|yin|a|e|ye)?,? )?((?<!\\d )saat )?(?:` +
  `(\\d{1,2})([:.])(\\d{2})(${TAIL})?|` +
  `(${HOUR})${AP}y?(?:[ea] (${MINUTE}) kala|(?:ı|i|u|ü) (${MINUTE}) geçe)|` +
  `(${HOUR})( buçu(?:k|ğ))?(${TAIL})?))`;
/** 40, 1,5, kırk beş */
const AMOUNT = `\\d{1,4}(?:[.,]5)?|(?:${TENS.join('|')})(?: (?:${NUMBER.slice(1, 10).join('|')}))?|${NUMBER.slice(1, 10).join('|')}|bi`;
const DK = '(?:dakika|dakka|dk)';
/** "40 dk sonra", "yarım saate", "1 saat 20 dk sonra", "3 gün 2 saat sonra". "Yemekten yarım saat sonra" şimdiden sayılmaz, "2 saat ders çalış" süredir */
const LATER = `(?<![dt][ae]n )(?<!her )(?<! (?:gün|hafta|ay|yıl) )(?:bundan )?(?:bi )?(?:(${HOUR}) gün(?: ve)? )?(?:(?:(${AMOUNT})( buçuk)?|(yarım|çeyrek)) ?(?:saat|sa)(?:(?: ve)? (${AMOUNT}) ?${DK})?|(${AMOUNT}) ?${DK})(?: sonra(?:ya|sına)?|(?:(?<=saat)['’]?e|(?<=dakika|dakka|dk)${AP}y?a)(?: kadar)?)`;
/** Bunlardan sonra gelen sayı saat değildir: "bölüm 7'de kaldım" */
const COUNTED = `(?:${COUNTS}) $`;
/** Bunlardan önce gelen de: "akşam 5 ekmek al", "saat 30 dakika" */
const UNIT = '^ (?:tane|adet|bardak|hap|tablet|doz|kaşık|damla|dilim|paket|şişe|kutu|ekmek|yumurta|kilo|kg|gram|gr|litre|lt|ml|metre|cm|mm|km|m|tl|lira|kuruş|euro|dolar|puan|sayfa|soru|test|bölüm|kişi|kişilik|kere|kez|defa|set|tur|tekrar|dakika|dk|saat|saatlik|gün|hafta|ay|yıl|yaş)';
/** Yanındaki saat gecenindir: "1'de yat". Yat gezisi değil */
const BED = '(?:yat(?! (?:gez|tur|liman|kul|parti|kirala|yarış|fuar))|uyu|yatakta ol|uyumuş ol)';
/** Günün adını kendi adına katanlar: "cuma toplantısı", "1 mayıs yürüyüşü". Pazartesi de "-si" ile biter */
const OWN = '^ (?!pazartesi|cumartesi)\\S*(?:[aeıioöuü]s|maç|ders|sınav|final|quiz|ödev|rapor|sunum|kurs|film|bilet|sipariş|bayram|tören|konser|düğün|yemeğ|namaz|pazar|yürüyüş|antrenman)[ıiuü]';
/** Bunlardan önceki gün işin günü değildir: "yarın için", "pazartesi hariç" */
const NOT = '(?! (?:için|hariç|dışında))';
/** Günden sonra gelince işi o güne bağlamayanlar: "cuma sınavına çalış", "cuma toplantısını iptal et" cuma yapılmaz, "cuma maçına git" cuma yapılır */
const FOR = `^ (?:için|hariç|dışında|günkü|tarihli|arası(?:nda)?|önce|sonra|\\S+ için|\\S*[aeıioöuü]s[ıiuü]n[ıiuü])|${OWN}n[ıiuü]n|${OWN}n[ae](?!.* (?:git|gid|gel|gir|katıl|uğra|yetiş|dön|götür|bırak))`;
/** Çözülmemiş ya da geçmiş bir gün: saati bugüne yazıp yanlış günde çalmasın */
const DOUBT = `dün|geçen|evvelsi|(?:pazartesi|salı|çarşamba|perşembe|cuma|cumartesi)[${LETTER}]*|ayın|ay (?:son|baş)[${LETTER}]*|(?:gün|hafta|ay|yıl) (?:sonra|önce)|haftaya|gün(?:ü|ünde)|haftada|ayda|yılbaşı|bayram[${LETTER}]*|\\d{1,2} (?:${MONTH.join('|')})`;

/** Türkçe harfsiz yazılan da bulunur: "sali", "persembe aksami" */
const PLAIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'ı', ö: 'o', ş: 's', ü: 'u' };
const loosen = (pattern: string) => pattern.replace(/\[[^\]]*\]|[çğıiöşü]/g, c => (PLAIN[c] ? `[${c}${PLAIN[c]}]` : c));
const made = new Map<string, RegExp>();
/** Kalıbı sözcük olarak arar. Ardından tanımadığı bir ek ("cuma'dan", "9'dan sonra") ya da ondalık geliyorsa bulmuş sayılmaz */
function seek(low: string, pattern: string, from = 0): RegExpExecArray | null {
  let re = made.get(pattern);
  if (!re) {
    made.set(pattern, (re = new RegExp(`(?<![${LETTER}])(?!(?<=\\d[.,:])\\d)(?:${loosen(pattern)})(?![${LETTER}'’]|(?<=\\d)[.,:]\\d)`, 'g')));
  }
  re.lastIndex = from;
  return re.exec(low);
}
const plain = (word: string) => word.replace(/[çğıöşü]/g, c => PLAIN[c]);
const indexIn = (list: string[], word: string) => list.findIndex(x => plain(x) === plain(word));
const weekdayOf = (word: string) => Math.max(indexIn(WEEK, word), indexIn(SHORT, word));
/** dörd: "dörde çeyrek kala" */
const numberOf = (v: string) => (/^\d/.test(v) ? Number(v) : indexIn(NUMBER, v.replace(/d$/, 't')));
/** Tireyle iki gün aralıktır, "12-13-14 ocak" sayılan günler */
const isRange = (list: string) => list.split(/, ?| ve /).some(x => x.split('-').length === 2);
/** "12-14 ocak kamp" on ikisinde başlar, "12-14 ocak almanca sınavları" her gün bir sınavdır. "3-5 şubat vizeleri bitir" ise iştir */
const EXAMS = '(?:sınav|vize|final|quiz|değerlendirme|mülakat)l[ae]r(?:[ıi])?(?= ?(?:$|[\\d,(:]))';
const weeksOf = (v: string) => (plain(v) === 'obur' ? 2 : numberOf(v));
const amountOf = (v: string) => (/^\d/.test(v) ? Number(v.replace(',', '.')) : v.split(' ').reduce((sum, w) => sum + (w === 'bi' ? 1 : indexIn(TENS, w) < 0 ? indexIn(NUMBER, w) : 10 * (indexIn(TENS, w) + 1)), 0));
const minuteOf = (v: string) => (/^\d/.test(v) ? Number(v) : v.endsWith('k') ? 15 : (v.startsWith('y') ? 20 : v.startsWith('o') ? 10 : 0) + (v.endsWith('ş') ? 5 : 0));

/** Günün bölümüne göre saat, bulunan günün başından: 24 o günün bitimi, 25 ertesi günün biri. Bölüm yoksa dawn'dan önceki öğleden sonradır, sonraki sabah */
function hourIn(part: string, h: number, exact: boolean, dawn: number): number {
  if (/^sabah|once$/.test(part) || h > 12) return h;
  if (part === 'ogle' || part === 'oglen') return h < 6 ? h + 12 : h;
  // "12 ocak gece 2'de" o tarihtir, "cuma gecesi 2'de" cumartesiye bağlanan gece
  if (part === 'gece') return h === 12 ? 24 : h > 5 ? h + 12 : exact ? h : h + 24;
  if (part === 'aksam') return h === 12 ? 24 : h > 3 ? h + 12 : h + 24;
  return h < (part ? 12 : dawn) && h ? h + 12 : h;
}
/** Eki olmayan sayı o bölümün saati olabilir mi: "akşam 8 maç" olur, "sabah 1 hap" olmaz */
const usual = (part: string, h: number) => (part === 'gece' ? h > 7 : /^ogle(?!den once)/.test(part) ? h > 10 || h < 6 : h > 3);

/** start: bulunan günün başından dakika, geceyi aşabilir. either: ilk gelecek olanıdır, akşamı da olabilir. both: iki yarısı da akla yatkın: ötekisi teklif edilir, "bugün" dendiyse ve sabahı geçtiyse akşamdır. tonight: "bu akşam". range: "10-12 arası" */
type Clock = { index: number; length: number; start: number; either: boolean; both: boolean; tonight: boolean; range: boolean };
/** Yazıdaki ilk saat. known: günü belli, o zaman "9'a kadar" da saattir. exact: gün rakamla yazıldı. dotted: "9.45" de saattir, günü ya da tekrarı belli */
function clockIn(low: string, known: boolean, exact: boolean, dotted = known): Clock | null {
  for (let m = seek(low, CLOCK); m; m = seek(low, CLOCK, m.index + m[0].length)) {
    const [all, bu, midnight, beside = '', said, h1, dot, m1, tail1, h2, less, more, h3, half, tail3] = m;
    const [before, rest] = [low.slice(0, m.index), low.slice(m.index + all.length)];
    /** Aralığın bitişi: "6:30-8:00" */
    const till = /^ ?[-–] ?(\d{1,2})/.exec(rest)?.[1];
    const at = { index: m.index, length: all.length, tonight: !!bu, range: !!till };
    if (midnight) return { ...at, start: 1440, either: false, both: false };
    const [h, min] = [numberOf(h1 ?? h2 ?? h3), h1 ? Number(m1) : half ? 30 : 0];
    const tail = tail1 ?? tail3 ?? '';
    const digit = /^\d/.test(h1 ?? h2 ?? h3);
    // Bölüm saatten uzakta da yazılabilir: "yarın akşam maç 8'de", "7'de akşam yemeği". 4 ile 7 arasında yatmak iki türlü de olur, "9'a kadar uyu" sabahtır
    let part = beside || ((h < 4 || h > 7) && !tail.endsWith('kadar') && (seek(rest, `^ ${BED}`) || (!rest.trim() && seek(before, `${BED} $`))) ? 'gece' : '');
    /** Saat olduğu başka bir sözden de belli */
    const led = !!part || !!said || known;
    if (!part) {
      const far = `(${PART})(?:ı|i|si|ki)?(?! (?:için|\\d|lamba|krem|elbise|gözlü))`;
      for (let x = seek(before, far); x; x = seek(before, far, x.index + x[0].length)) part = x[1];
      part ||= seek(rest, `^ ${far}`)?.[1] ?? (seek(low, 'kalk|uyan|uyandır|sahur') ? 'sabah' : '');
    }
    const free = !!beside || !!said || !seek(before, COUNTED);
    let clear = !!h2;
    // Noktalı sayı fiyat ya da sürüm de olur: "fiyat 9.45 oldu mu"
    if (h1) clear = dot === ':' || (free && (dotted || !!said || !!part || !!tail));
    // 8'de, sekizde. "birde" ve "onda" başka anlama da gelir; "5'te 1 indirim" ve "3'te biri" kesirdir
    else if (/^['’‘´`]?[dt][ea]$/.test(tail)) clear = !!beside || !!said || (free && !seek(rest, '^ bir(?:i|ini|ine|inde)') && (digit ? !seek(rest, '^ 1') || !!seek(rest.slice(2), UNIT) : h !== 1 && h !== 10));
    else if (h3) clear = tail || half ? led : !!said || (!!beside && usual(plain(beside), h));
    if (!clear || h < 0 || h > 24 || min > 59 || (h === 24 && min) || (h3 && !tail && seek(rest, UNIT)) || (dot === '.' && !tail && seek(rest, UNIT))) continue;
    // "03:30" yazan gecenin üçünü yazmıştır; "9:30-17:00" ve "10-12" gündüzdür
    const sure = !!part || !!h1?.startsWith('0') || (h > 4 && Number(till) >= 12);
    // Söylenen 6'da, 6 buçukta, 6'yı 20 geçe akşamdır; rakamla yazılan 6:30 sabahtır. "5'e 20 kala" ise dördün içindedir
    const within = less ? h - 1 : h;
    const hour = !part && sure ? h : hourIn(plain(part), h, exact, less ? 6 : h1 ? 5 : 7);
    return { ...at, start: hour * 60 + min + (less ? -minuteOf(less) : more ? minuteOf(more) : 0), either: !sure && (!h1 || (h > 4 && h < 8)) && hour < 12, both: !sure && within > 4 && within < 12 };
  }
  return null;
}

/** İşleri ayıran virgül ya da "ve"; "12,13 ocak" ve "1,5 saat" bölünmez */
const CUT = '\\s*(?:(?<!\\d),|,(?!\\d)|[;\\n])\\s*|\\s+ve\\s+';
const BARE = `\\d{1,2} (?:${MONTHS})`;
/** "12 ocak fizik 13 ocak devre": gün hep başta. "fizik 12 ocak devre 13 ocak": hep sonda */
const AHEAD = `(?<=[^\\d\\s,;–-]) (?=${BARE}(?: |$))`;
const BEHIND = `(?<=${BARE}) (?!(?:saat|günü|ve|${PART}|${DAY})(?![${LETTER}]))(?=[${LETTER}])(?!\\d)`;
const small = (v: string) => v.trim().toLocaleLowerCase('tr');
const VERB = '(?:al|ara|yap|git|gel|ver|oku|yaz|çalış|gönder|yolla|öde|yatır|topla|temizle|yıka|ütüle|as|at|bitir|başla|hazırla|bak|sor|söyle|konuş|götür|getir|bırak|kur|kapat|aç|iste|indir|yükle|düzenle|sil|kes|tak|değiştir|yenile|doldur|imzala|sula|besle|paketle|yedekle|dene|çöz|sat|pişir|izle|dinle|iç|ye|uğra|başvur|(?:kontrol|teslim|iade|iptal|tamir|test|takip|devam|tekrar) et)$';
/** Nesnesiyle birlikte başlı başına bir iş: "süt al", "annemi ara". "200 gram et" ve "bu yaz" değil */
const CHORE = `(?!(?:bu|gelecek|geçen|her) yaz)\\S+ ${VERB}`;
/**
 * "12 ocak fizik, 13 ocak devre": parçaların hepsinin günü ve adı kendininse ayrı işlerdir, değilse boş; günleri var ama hangisinin olduğu belli değilse null.
 * Günü olmayan parça öncekinindir ("12 ocak süt, ekmek al"), yalnız gün yazan sonrakinin ("yarın ve cuma ders"), saati olan işten sonra yalnız saat yazan aynı günündür ("yarın 9'da fizik, 11'de devre")
 */
function jobsIn(raw: string, read: (v: string) => Heard, shown: string): Heard[] | null {
  const low = raw.toLocaleLowerCase('tr');
  if (low.length !== raw.length) return [];
  const dates = [...low.matchAll(new RegExp(`(?<![${LETTER}])${loosen(BARE)}(?= |$)`, 'g'))];
  const extra = dates.length < 2 ? '' : !dates[0].index ? AHEAD : dates.at(-1)!.index! + dates.at(-1)![0].length === low.length ? BEHIND : '';
  type Piece = { cut: string; text: string };
  const pieces: Piece[] = [];
  let [cut, at] = ['', 0];
  for (const m of low.matchAll(new RegExp(loosen(extra ? `${CUT}|${extra}` : CUT), 'g'))) {
    pieces.push({ cut, text: raw.slice(at, m.index) });
    cut = raw.slice(m.index, m.index! + m[0].length);
    at = m.index! + m[0].length;
  }
  pieces.push({ cut, text: raw.slice(at) });
  // "yarın değil, öbür gün", "yarın doktor, olmazsa cuma" bir iştir
  const own = (v: string) => !/(?:^|\s)değil$|^(?:olmazsa|yoksa|veya|ya da|belki)\s/i.test(v) && !!read(v).own;
  const named = (v: Heard) => `${v.time ?? ''} ${v.text}`;
  const number = (v: string) => /^\d{1,2}$/.test(v);
  /** Yalnız gün */
  const alone = (v: string) => !own(v) && own(`${v} x`);
  /** free: günü yazılmamış, kendi başına iş */
  const parts: { text: string; own: boolean; free?: boolean }[] = [];
  /** Günü olmayan parça bir öncekine eklendi */
  let mixed = false;
  const late = (v: string) => small(v).startsWith(small(read(v).text).split(' ')[0]);
  const put = (x: Piece, mine = own(x.text)): void => {
    if (!mine && pieces.length > 1 && seek(small(x.text), '^bu (?:akşam|gece|sabah|öğlen)')) return put({ ...x, text: `bugün ${x.text}` }, true);
    const { cut, text } = x;
    const last = parts.at(-1);
    // "çiçek al, cuma ver"de verilecek olan çiçektir
    if (last && !last.own && mine && seek(small(last.text), CHORE) && !seek(small(read(text).text), `^${VERB}`)) last.free = true;
    if (!last || (mine && (last.own || last.free))) return void parts.push({ text, own: mine });
    const was = last.own ? read(last.text) : null;
    if (was?.time && !was.more && !mine) {
      const again = REPEATS.find(r => r.id && r.id === was.repeat);
      const same = `${again ? `${again.name}, ` : ''}${was.day!.split('-').reverse().join('.')} ${text}`;
      const h = read(same);
      // "yarın 10'da toplantı, 12'de bitiyor" bir iştir
      if (h.time && !seek(small(h.text), '^(?:bit(?:er|iyor|ecek)|sür(?:er|üyor|ecek)|başl(?:ar|ıyor|ayacak))')) return void parts.push({ text: same, own: true });
    }
    mixed ||= last.own;
    last.text += cut + text;
    last.own ||= own(last.text);
  };
  const join = (list: Piece[]) => list.map((x, i) => (i ? x.cut : '') + x.text).join('');
  let held: Piece[] = [];
  for (const [i, p] of pieces.entries()) {
    const group = [...held, p];
    const day = number(p.text) || alone(p.text);
    // "yarın, 10'da, toplantı": saat de günün yanındadır
    const bare = day || (held.length > 0 && alone(join(group)));
    if (bare && i < pieces.length - 1) {
      held = day ? group : [{ cut: group[0].cut, text: join(group) }];
      continue;
    }
    held = [];
    if (group.length < 2 && !bare) {
      put(p);
      continue;
    }
    const last = bare ? parts.at(-1) : undefined;
    const text = last ? last.text + group[0].cut + join(group) : join(group);
    const [h, one] = [read(text), read(last ? last.text : p.text)];
    // Günlerin hepsi okunup addan çıktı mı
    const count = group.length - (last ? 0 : 1);
    if (h.own && ((h.more?.length ?? 0) >= count || small(h.text) === small(one.text) || small(p.text).endsWith(small(h.text)) || seek(small(text), '(?:hariç|dışında)'))) {
      if (last) [last.text, last.own] = [text, true];
      else put({ cut: group[0].cut, text }, true);
      continue;
    }
    // Günler ayrı türden ("yarın ve cuma ders"): ad her birine yazılır
    if ((last ? last.own && late(last.text) : one.own) && !group.some(x => number(x.text))) {
      for (const x of last ? group : group.slice(0, -1)) put({ cut: x.cut, text: `${x.text} ${read(`${x.text} x`).time ? one.text : named(one)}` }, true);
      if (!last) put(p, true);
      continue;
    }
    if (!last) return null;
    mixed ||= last.own;
    last.text = text;
    last.own ||= own(text);
  }
  if (parts.length < 2 || !parts.every(x => x.own || x.free)) return [];
  // "fizik 12 ocak, devre ve lineer 13 ocak": gün sonda yazılınca devre hangisinin, bilinmez
  if (mixed && parts.some(x => x.own && late(x.text))) return [];
  return parts.map(x => {
    const h = read(x.text);
    return h.day ? h : { text: nameOf(x.text), ...(shown ? { day: shown } : {}) };
  });
}

/** Günü ve saati çıkınca kalan ad */
function nameOf(rest: string): string {
  const clean = rest.replace(/\s+/g, ' ').replace(/^[\s,;:.\-–]+|[\s,;:\-–]+$/g, '').replace(/\s+([,.;!?])/g, '$1').replace(/,{2,}/g, ',');
  return clean.charAt(0).toLocaleUpperCase('tr') + clean.slice(1);
}

/**
 * Türkçe yazılmış işin gününü, saatini ve tekrarını bulur: "Yarın 3'te laboratuvar", "her salı 18:30 antrenman", "14 marta kadar ödev".
 * Emin olmadığına dokunmaz: bulamazsa yazı olduğu gibi kalır. Geçmiş bir ana hatırlatma kurmaz. shown: ekranda açık duran gün, yalnızca saat yazıldıysa iş o gündür.
 * no: istenmeyen okunuşlar (other); yerlerine ötekisi gelir
 */
/**
 * Noktasız yazılan saat, yalnız kuşku yoksa: "yarın 0930 sınav", "her gün 0800 ilaç", "cuma 1430'da ders", "saat 1400", "yarın 0930-1030 ders". Ötekiler adında kalır: "1045 pervane", "2207-2306 motor", "1500 soru".
 * Telefon numarası da saat değildir: "yarın 0555 123 45 67 ara"
 */
const [NEAR, DATED, WHOLE, EARLY, AT, FREE] = [
  `(?<![${LETTER}])(?:bugün|yarın|öbür gün|her (?:gün|sabah|öğlen?|akşam|gece)|hafta (?:içi|sonu)|${DAY})`,
  `(?<!\\d)\\d{1,2}(?: (?:${MONTHS})(?: 20\\d\\d)?|[./]\\d{1,2}[./]20\\d\\d)`,
  '(?:[01]\\d|2[0-3])[0-5]\\d',
  '(?!0000)(?:0[0-4679][0-5][05]|0500|08(?:00|15|30|45))',
  `(?=['’]?[dt][ea](?![${LETTER}]))`,
  `(?!['’${LETTER}.,:]| ?\\d{3}| ?[-–] ?\\d{3}(?!\\d)| ?(?:${MEASURE})(?![${LETTER}])| numara| nolu)`,
];
const AFTER = `(?:${NEAR}|${DATED})(?: (?:${PART}))?,? `;
const TIGHT = new RegExp(
  `(?<=${AFTER})${EARLY}(?:${AT}|${FREE})` +
  `|(?<=${NEAR}(?: (?:${PART}))?,? )${WHOLE}${AT}` +
  `|(?<=(?<![${LETTER}])saat )${WHOLE}(?:${AT}|${FREE})` +
  // Başı saat olan aralığın sonu da saattir
  `|(?<=(?:${AFTER}${EARLY}|(?<![${LETTER}])saat ${WHOLE}) ?[-–] ?)${WHOLE}${FREE}`, 'giu');
export function understand(typed: string, now: number, shown = '', no: string[] = []): Heard {
  // İki boşluk adı bozmasın: “Bölüm  7'de kaldım” da bir addır
  const raw = typed.replace(/[ \t\u00a0]+/g, ' ').replace(TIGHT, x => `${x.slice(0, 2)}:${x.slice(2)}`);
  const read = (v: string) => one(v, now, shown, no);
  const all = read(raw);
  const jobs = all.own || seek(raw.toLocaleLowerCase('tr'), DATE) ? jobsIn(raw, read, shown) : [];
  if (!jobs) return { text: raw };
  if (!jobs.length) return all;
  const [day, ...more] = [...new Set(jobs.flatMap(x => (x.day ? [x.day, ...(x.more ?? [])] : [])))].sort();
  // Adı ve saati aynı olanlar tek işin günleridir
  if (jobs.every(x => x.day && x.text === jobs[0].text && x.time === jobs[0].time && x.repeat === jobs[0].repeat)) return { ...jobs[0], day, more: more.length ? more : undefined, spread: true };
  const same = <K extends 'time' | 'repeat'>(k: K): Heard[K] => (jobs.every(x => x[k] === jobs[0][k]) ? jobs[0][k] : undefined);
  const other = jobs.flatMap(x => x.other ?? []).filter((x, i, list) => list.findIndex(y => y.id === x.id) === i);
  return { text: raw, day, time: same('time'), repeat: same('repeat'), ...(more.length ? { more } : {}), own: true, ...(other.length ? { other } : {}), jobs };
}
function one(raw: string, now: number, shown = '', no: string[] = []): Heard {
  const asIs: Heard = { text: raw };
  const today = dayKey(now);
  /** Bağlantının içinde gün aranmaz */
  const lower = (v: string) => v.toLocaleLowerCase('tr').replace(/https?:\/\/\S+|www\.\S+/g, x => 'x'.repeat(x.length));
  let [text, low] = [raw, lower(raw)];
  // Küçük harfe çevirmek boyu değiştirdiyse yerler tutmaz
  if (low.length !== text.length || seek(low, EITHER)) return asIs;
  // "40 dk sonra render": şimdiden sayılır, hangi gün açık olursa olsun
  const later = seek(low, LATER);
  if (later) {
    const [all, gap, hours, half, part, extra, minutes] = later;
    const wait = minutes ? amountOf(minutes) : (hours ? 60 * amountOf(hours) + (half ? 30 : 0) : part.startsWith('y') ? 30 : 15) + (extra ? amountOf(extra) : 0);
    const at = Math.round(now / 60000 + wait + (gap ? 1440 * numberOf(gap) : 0)) * 60000;
    const rest = `${text.slice(0, later.index)} ${text.slice(later.index + all.length)}`;
    // "yarın 2 saat sonra", "her gün 2 saat sonra" şimdiden sayılmaz, bekleme adında kalır
    const { own, repeat, day, time, text: left } = one(rest, now);
    const name = nameOf(own && !time ? left : rest);
    if (wait >= 1 && wait <= 1440 && name && !(own && (repeat || day !== today))) return { text: name, day: dayKey(at), time: clockOf(at), own: true };
  }
  const swap = (m: { index: number; length: number }, by = ' ') => {
    text = text.slice(0, m.index) + by + text.slice(m.index + m.length);
    low = lower(text);
  };
  /** Kalıbı bulunca yazıdan çıkarır; keep: baştan bu kadar harfi kalır */
  const take = (pattern: string, keep?: (m: RegExpExecArray) => string): RegExpExecArray | null => {
    const m = seek(low, pattern);
    if (m) swap({ index: m.index, length: m[0].length }, keep ? text.slice(m.index, m.index + keep(m).length) : ' ');
    return m;
  };
  const [year, month] = [fromKey(today).getFullYear(), fromKey(today).getMonth()];
  /** m on ikiyi geçerse sonraki yıldır; o ayda olmayan gün boş döner */
  const real = (y: number, m: number, d: number) => {
    const at = new Date(y, m, d, 12);
    return at.getMonth() === m % 12 && at.getDate() === d ? dayKey(at.getTime()) : '';
  };
  /**
   * Yılı yazılmamış geçmiş gün gelecek yılındır. Üç aydan yakında geçtiyse değildir, boş döner: "20 aralık raporunu bul" geçmiş günü anlatır.
   * "kadar"ı, hemen ardında (rest) saati ya da her yıl dönen bir adı varsa yine gelecek yıldır
   */
  const dated = (m: number, d: number, said: string, rest: string) => {
    const key = [real(year, m, d), real(year + 1, m, d)].find(k => k >= today) ?? '';
    return key > addDays(today, 275) && !said.endsWith('kadar') && !seek(low, 'doğum günü|yıl ?dönümü') && (clockIn(rest, true, true)?.index ?? 9) > 2 ? '' : key;
  };
  const from = shown || today;
  /** İki hafta içinde haftanın o günlerine düşenler */
  const near = (fits: (d: number) => boolean, first = from) => Array.from({ length: 14 }, (_, i) => addDays(first, i)).filter(k => fits(fromKey(k).getDay()));
  /** i hafta sonraki haftanın pazartesisi */
  const monday = (i: number) => addDays(today, 7 * i - ((fromKey(today).getDay() + 6) % 7));
  const weekend = (d: number) => d === 0 || d === 6;
  const months = (d: number, list = [0, 1, 2]) => list.map(i => real(year, month + i, d)).filter(k => k >= today && k);

  // "cuma akşamı" → "cuma akşam", "cuma akşamına kadar" → "cuma akşama kadar", "pazartesiden itibaren" → "pazartesi"
  const night = seek(low, `(?:${DAY}|${MONTH.join('|')}|yarın|bugün|gün)(?: günü)? (?:sabah|öğlen|öğle|akşam|gece)((?:ı|i)(?:n([ae])(?= kadar))?|si)`);
  if (night) swap({ index: night.index, length: night[0].length }, text.slice(night.index, night.index + night[0].length - night[1].length) + (night[2] ?? ''));
  // Boşlukla sayılan günler yazının başındadır ya da ardışık üç gündür: "12 13 14 ocak". "Fizik 2 12 ocak"ta 2 dersin adıdır
  const row = seek(low, `(?:\\d{1,2} )+\\d{1,2}(?= (?:${BENT}))`);
  if (row) {
    const numbers = row[0].split(' ').map(Number);
    const [start, by] = [!low.slice(0, row.index).trim(), numbers.slice(1).map((v, i) => v - numbers[i])];
    if (start ? by.every(v => v > 0) : by.length > 1 && by.every(v => v === 1)) swap({ index: row.index, length: row[0].length }, numbers.join(', '));
    else if (start || by.length > 1) return asIs;
  }
  // Süre tek iştir ve ilk günündedir, uzunluğu "12-14 ocak kamp" gibi adında durur
  const span = seek(low, SPAN);
  const begin = span && one(`${span[1]} x`, now).day;
  if (span && !begin) return asIs;
  if (!span) take(`([${LETTER}]+?)${AP}[dt][ae]n itibaren`, m => m[1]);

  // Tekrar
  let repeat: Repeat | undefined;
  /** Her iş için olabileceği günler, erkenden geçe: saati geçmemiş ilki seçilir */
  let days: string[][] = [];
  let m: RegExpExecArray | null;
  // Günlerden birkaçı dışında her gün diye bir tekrar yok ("pazartesi hariç" adında kalır), hafta sonu dışında olan hafta içidir
  if (take(`(?:hafta ?son(?:u|ları)|cumartesi(?: ve |, ?| ?- ?| )pazar(?: günleri|ları)?) (?:hariç|dışında),? her(?: gün|(?= (?:${PART})))`)) repeat = 'haftaici';
  else if (take(`(?:(?:her )?hafta ?iç(?:i|leri)|her iş günü|iş günleri)(?! (?:bir|hariç|dışında))(?:,? her gün|,? her(?= (?:${PART})))?`)) repeat = 'haftaici';
  else if (take(`her gün|her(?= (?:${PART}))`) || take('(sabah|öğlen|akşam|gece)(?:ları|leri)', x => x[1])) repeat = 'gun';
  else if (take(`(?:her hafta ?sonu(?:nda)?|hafta ?sonları)${NOT}`)) [repeat, days] = ['hafta', [near(d => d === 6)]];
  else if (take('her hafta')) repeat = 'hafta';
  else if ((m = take(`her ay(?:ın)? ${LISTED}${NTH}`))) {
    if (isRange(m[1] + m[2])) return asIs;
    [repeat, days] = ['ay', (m[1] + m[2]).match(/\d+/g)!.map(v => months(Number(v)))];
  } else if (take('her ay(?! (?:son|baş|ilk))')) repeat = 'ay';
  if (begin) {
    const end = one(`${span![2]} x`, fromKey(begin).getTime()).day ?? '';
    const each = Array.from({ length: 7 }, (_, i) => addDays(begin, i)).filter(k => k <= end);
    // "her gün" dendiyse bir haftaya kadar her günü ayrı iştir: bitişi olan bir tekrar yok
    if (repeat === 'gun' && each.at(-1) === end && take(SPAN)) [repeat, days] = [undefined, each.map(k => [k])];
    else days = [[begin]];
  }

  // Gün
  /** Gün rakamla yazıldı */
  let exact = false;
  /** Cumartesi öğleden sonra yazılan "hafta sonu 10'da kahvaltı" bu akşam değil pazardır */
  let loose = true;
  /** Saati yazılmamış iş en erken bu gündür */
  let soon = today;
  /** "cuma namazı", "salı pazarı": tek başına bir günü göstermez, saati varsa gösterir */
  let weak = false;
  /** Haftanın günü ya da tarih. whole: aralıktır, adında kalır */
  const named = (pattern: string, read: (m: RegExpExecArray) => string[][] | null, whole = (_: RegExpExecArray) => false, from = 0) => {
    const x = seek(low, pattern, from);
    if (!x) return;
    const rest = low.slice(x.index + x[0].length);
    if (seek(rest, FOR)) return;
    const list = read(x);
    if (!list) return;
    weak = !!seek(rest, '^ (?:namazı|pazarı)');
    if (!whole(x) && !seek(rest, `${OWN}(?:n(?:d?[ae]|d[ae]n))?`)) swap({ index: x.index, length: x[0].length });
    days = list;
  };
  /** Gece yarısından beşe kadar "yarın" uyanılacak gündür; saati geçtiyse ya da istenmiyorsa (no) takvimdeki yarın. İkisi: [uyanılacak gün, takvimdeki] */
  let two: string[] = [];
  const ahead = (n: number) => {
    if (!todayAt(now)) two = [addDays(today, n - 1), addDays(today, n)];
    return [two.length && !no.includes(two[0]) ? two : [addDays(today, n)]];
  };
  const found = () => {
    if (take(`(?<!haftaya )bugün${NOT}`)) return [[today]];
    if (take('(?:yarın değil,? )?(?:yarından sonra(?:ki gün)?|öbür gün|öbürsü gün|ertesi gün)')) return ahead(2);
    if (take(`yarın(?:a(?: kadar)?)?${NOT}`)) return ahead(1);
    // "ameliyattan bir hafta sonra" bugünden sayılmaz
    if ((m = take(`(?<![dt][ae]n )(?<! (?:hafta|ay|yıl) )(?:(${HOUR}) hafta(?: ve)? )?(${HOUR}) gün sonra`))) return [[addDays(today, 7 * (m[1] ? numberOf(m[1]) : 0) + numberOf(m[2]))]];
    if ((m = take(`(?<![dt][ae]n )${WEEKS}(?: kadar)?(?! (?:${DAY}|için))`))) return [[addDays(today, 7 * weeksOf(m[1]))]];
    if ((m = take(`(?<![dt][ae]n )(${HOUR}) ay sonra`))) {
      const [to, d] = [month + numberOf(m[1]), fromKey(today).getDate()];
      return [[real(year, to, Math.min(d, new Date(year, to + 1, 0).getDate()))]];
    }
    if ((m = take('(?:(haftaya|gelecek|önümüzdeki|öbür|bu) )?hafta ?sonu(?:na kadar|nda)?' + NOT))) {
      loose = false;
      return [near(weekend, m[1] && m[1] !== 'bu' ? monday(1) : today)];
    }
    exact = true;
    // Adın parçası olan tarih değil öteki geçerlidir: "12 ocak raporunu 14 ocak'ta teslim et". İkisi de boştaysa hangisi, bilinmez
    const all: RegExpExecArray[] = [];
    for (let x = seek(low, DATE); x; x = seek(low, DATE, x.index + x[0].length)) all.push(x);
    const free = all.filter(x => !seek(low.slice(x.index + x[0].length), FOR) && !seek(low.slice(x.index + x[0].length), `${OWN}(?:n(?:d?[ae]|d[ae]n|[ıiuü]))?`));
    if (free.length > 1) return [[]];
    const lead = /^(\d{1,2}), ?$/.exec(free[0]?.[1] ?? '');
    const numbered = !!lead && Number(free[0][2]) !== Number(lead[1]) + 1 && !!seek(low.slice(0, free[0].index), COUNTABLE);
    /** Aralığın her günü ayrı alındı, adında kalmaz */
    let each = false;
    named(DATE, x => {
      const [all, others, d, word, y] = x;
      const keys = `${others}${d} ${word}`.split(/, ?| ve | ?- ?/).map(part => {
        const [v, w = word] = part.split(' ');
        const [i, n] = [Math.max(indexIn(MONTH, w), indexIn(STEM, w)), Number(v)];
        return [y ? real(Number(y), i, n) : dated(i, n, all, low.slice(x.index + all.length))];
      });
      if (keys.some(([k]) => !k)) return null;
      const [first, last] = [keys[0][0], keys.at(-1)![0]];
      each = isRange(others + d) && !!seek(low, EXAMS) && last > first && last <= addDays(first, 3);
      if (each) return Array.from({ length: 4 }, (_, i) => [addDays(first, i)]).filter(([k]) => k <= last);
      if (isRange(others + d)) return [keys[0]];
      return keys;
    }, x => isRange(x[1] + x[2]) && !each, numbered ? free[0].index + lead![0].length : all.length > 1 ? free[0]?.index : 0);
    if (days.length) {
      // "14 ocak perşembe": günün adı da çıkar; tutmuyorsa hangisi doğru bilinmez, yazıda kalır
      const day = seek(low, `(${DAY})(?: günü(?:ne)?)?(?: kadar)?`);
      if (day && days.length === 1 && days[0][0] && weekdayOf(day[1]) === fromKey(days[0][0]).getDay()) swap({ index: day.index, length: day[0].length });
      return days;
    }
    if ((m = seek(low, `(?:(?:(bu|gelecek|önümüzdeki) )?ay|(${STEM.join('|')}))(?:ı|i|u|ü)n ${LISTED}${NTH}`))) {
      const [all, when, stem, others, d] = m;
      const rest = low.slice(m.index + 1);
      const list = (others + d).match(/\d+/g)!.map(Number).map(v => (stem ? [dated(indexIn(STEM, stem), v, all, rest)] : months(v, when ? [when === 'bu' ? 0 : 1] : undefined)));
      if (isRange(others + d)) return [list[0]];
      swap({ index: m.index, length: all.length });
      return list;
    }
    if ((m = take(`(\\d{1,2})[./](\\d{1,2})[./](20\\d\\d)${TO}`))) return [[real(Number(m[3]), Number(m[2]) - 1, Number(m[1]))]];
    exact = false;
    named(WEEKDAY, x => {
      const [all, lead = '', weeks, list, plural, dative, until] = x;
      const names = list.split(/,? ve |, ?| ?- ?| /).map(weekdayOf).slice(0, isRange(list) ? 1 : 7);
      // Çarşı pazar da pazardır: "pazara git", "pazar alışverişi"
      if (list === 'pazar' && !lead && ((dative && !until) || (all === list && seek(low.slice(x.index + all.length), `^ (?:alışveriş|çantası|parası|arabası|yeri|poşeti|torbası|filesi|listesi|esnafı|tezgahı|fiyat|araştırma|payı|analizi)[${LETTER}]*`)))) return null;
      const again = lead === 'her' || !!plural || repeat === 'hafta';
      if (again) repeat = 'hafta';
      // Bugünün adı, saati gelmediyse bugündür; geçtiyse ya da yazılmadıysa gelecek haftaki
      const bare = !lead && !repeat;
      if (bare) [loose, soon] = [false, addDays(today, 1)];
      const first = weeks ? monday(weeksOf(weeks)) : again || bare || lead.startsWith('bu') ? today : lead.includes('hafta') ? monday(1) : addDays(today, 1);
      return names.map(n => near(d => d === n, first));
    }, x => isRange(x[3]));
    if (days.length) return days;
    if (take(`(?:(?:gelecek|önümüzdeki) )?(?:(?<!(?:\\d|buçuk|kaç) )|(?<=${ORDER}))haftaya(?: bugün| kadar)?(?! için)|(?:gelecek|önümüzdeki) hafta`)) return [[addDays(today, 7)]];
    return null;
  };
  const known = !!days.length || !!(days = found() ?? []).length;
  // Olmayan ya da geçmiş gün
  if (days.some(list => !list.length || !list[0] || list[0] < today)) return asIs;
  /** Tekrarın düşebileceği günler */
  const turns = (first: string) => near(d => repeat !== 'haftaici' || !weekend(d), first);
  if (known && (repeat === 'gun' || repeat === 'haftaici')) days = [turns(days.map(([k]) => k).sort()[0])];

  // Saat
  const clock = clockIn(low, known, exact, known || !!repeat);
  if ((!clock && (weak || !(known || repeat))) || (clock && !known && !repeat && seek(low, DOUBT))) return asIs;
  if (!known) {
    // Günü söylenmeyen saat bugündür, geçtiyse yarın; gece yarısından sonrası dünün gecesi de olabilir
    const list = repeat ? turns(from) : clock!.tonight ? [today] : shown ? [shown] : [today, addDays(today, 1)];
    days = [clock && clock.start >= 1440 && (clock.tonight || !shown) ? [addDays(today, -1), ...list] : list];
  }
  const place = (list: string[], half?: number) => {
    for (const key of clock ? list : [])
      for (const start of half != null ? [half] : (clock!.either || (clock!.both && (known || shown))) && loose && !repeat && key === today ? [clock!.start, clock!.start + 720] : [clock!.start]) {
        const day = addDays(key, Math.floor(start / 1440));
        const time = `${String(Math.floor(start / 60) % 24).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`;
        if (timeOn(day, time) > now) return { day: repeat === 'haftaici' ? workday(day) : day, time };
      }
    return null;
  };
  let spots = days.map(list => place(list));
  // Saati geçtiyse hatırlatma kurulmaz, yazdığı adında kalır
  const set = spots.every(x => !!x);
  // Sabahı da akşamı da olabilen saatin öteki yarısı
  const other: Heard['other'] = [];
  if (set && clock?.both) {
    const id = spots[0]!.time;
    const half = days.map(list => place(list, (Number(id.slice(0, 2)) * 60 + Number(id.slice(3)) + 720) % 1440));
    if (half.every(x => !!x)) {
      other.push({ id, name: no.includes(id) ? id : half[0]!.time });
      if (no.includes(id)) spots = half;
    }
  }
  // Gece yazılan "yarın"ın öteki günü
  const [wake, date] = two.map(key => (clock && set ? place(repeat ? turns(key) : [key])?.day : key));
  if (wake && date) other.push({ id: two[0], name: dayName(no.includes(two[0]) ? wake : date, '') });
  if (clock && set) {
    const kept = [text, low];
    swap(clock);
    // İkinci bir saat daha varsa ("10:00-12:00 ders") ilki kurulur, saatler adında kalır
    if (clock.range || clockIn(low, true, exact)) [text, low] = kept;
  }
  const [day, ...more] = [...new Set(days.map((list, i) => spots[i]?.day ?? list.find(k => k >= soon)!))].sort();

  const name = nameOf(text);
  // Yalnızca tarih yazıldıysa iş adı kalmaz: dokunma
  if (!name) return asIs;
  return { text: name, day, ...(set ? { time: spots[0]!.time } : {}), ...(repeat ? { repeat } : {}), ...(more.length ? { more } : {}), ...(known || repeat ? { own: true } : {}), ...(other.length ? { other } : {}) };
}

/** Bir iş en çok bu kadar harftir, kutu yazının bundan sonrasını okumaz */
export const MOST_JOB_TEXT = 200;
/** Yazının okunmayan sonu: okunan ada eklenir, uzun yazı düğmeye dokununca ya da nota geçince kısalmaz */
export const unread = (raw: string): string => {
  const all = raw.trim();
  const read = all.slice(0, MOST_JOB_TEXT);
  return read.slice(read.trimEnd().length) + all.slice(MOST_JOB_TEXT);
};
/** İşin kutulardaki planı; boş yazı: yok */
export type Picked = { day: string; time: string; repeat: Repeat | ''; more: string[] };
/** + kutusu: yazı ve elle seçilenler (hand), hangisi sonra geldiyse o geçerlidir. base: ikisinden de önceki plan, kayıtlı işinki ya da açık duran gün. old: kayıtlı işin adı. no: istenmeyen okunuşlar. off: yazı okunmaz */
export type Box = { text: string; hand: Partial<Picked>; base: Partial<Picked>; no: string[]; old?: string; off?: boolean };

/** O günden başlayan tekrarın, saati daha gelmemiş ilk günü */
function turnOf(day: string, repeat: Repeat, time: string, now: number): string {
  const [today, todo] = [dayKey(now), { id: 0, text: '', done: false, day, repeat }];
  return Array.from({ length: 62 }, (_, i) => addDays(day > today ? day : today, i)).find(k => occursOn(todo, k, today) && timeOn(k, time) > now) ?? day;
}
/** Elle seçilen, yazılan, eski plan: sırayla ilk söyleyen */
function blend({ hand, base }: Box, heard: Heard | null, now: number): Picked {
  const time = hand.time ?? heard?.time ?? base.time ?? '';
  const repeat = hand.repeat ?? heard?.repeat ?? base.repeat ?? '';
  // Tekrarlı işe yalnız saat yazılınca haftanın ya da ayın günü değişmez
  const day = hand.day ?? (heard && !heard.own && repeat && base.day ? turnOf(base.day, repeat, time, now) : heard?.day) ?? base.day ?? '';
  return { day: day && repeat === 'haftaici' ? workday(day) : day, time, repeat, more: (hand.day == null ? heard?.more : hand.more) ?? [] };
}
/** Kutuya dokunuldu: seçilen gün ya da günlük, aylık tekrar, yazıdaki öteki günleri düşürür */
const choose = (hand: Partial<Picked>, part: Partial<Picked>): Partial<Picked> => {
  const next = { ...hand, ...part };
  return 'day' in part || (next.repeat && next.repeat !== 'hafta') ? { ...next, more: [] } : next;
};
/** Yazıya yeni giren gün, saat ya da tekrar elle seçilenin yerine geçer; aynısını söylüyorsa seçilen kalır */
const fresher = (hand: Partial<Picked>, was: Heard | null, is: Heard | null): Partial<Picked> =>
  Object.fromEntries(Object.entries(hand).filter(([k, v]) => {
    const said = is?.[k as 'day' | 'time' | 'repeat'];
    return !said || k === 'more' || said === was?.[k as 'day'] || said === v;
  }));
/** Yazıyı kutulardakilerle okur: "Her gün" seçiliyken "9'da ilaç" sabahtır, saat kutusunda 21:00 yazıyorsa akşamdır */
function readWith(raw: string, { hand, base, no, old, off }: Box, now: number): Heard | null {
  if (off) return null;
  const [text, today] = [raw.trim().slice(0, MOST_JOB_TEXT), dayKey(now)];
  // Saati geçen yazı, işin kendi günü bugünse yarınadır; bugün seçilip açılan kutuda bugündür
  const shown = [hand.day, old != null && base.day === today ? '' : base.day].find(k => k && k >= today) ?? '';
  const h = understand(text, now, shown, no);
  if (!h.day) return null;
  const again = !h.repeat && !h.jobs && !h.spread && REPEATS.find(r => r.id && r.id === (hand.repeat ?? base.repeat));
  // Virgülsüz "her ay 6 ekmek al" ayın altısı olurdu
  const read = (without: string[]) => (again ? { ...one(`${again.name}, ${text}`, now, shown, without), own: h.own } : understand(text, now, shown, without));
  const all = again ? read(no) : h;
  const time = hand.time ?? base.time;
  const half = all.other?.find(x => x.name === time && !no.includes(x.name));
  if (!half) return all.day ? all : h;
  const turned = read(no.includes(half.id) ? no.filter(x => x !== half.id) : [...no, half.id]);
  // Ötekine dokununca kutudaki saat istenmiyordur
  return { ...turned, other: turned.other?.map(x => (x.id === half.id ? { ...x, id: half.name } : x)) };
}
/** Kutuda yazıdan anlaşılan (kaydedilecek hâliyle) ve kutuların gösterdiği plan */
export function readBox(box: Box, now: number): { found: Heard | null; plan: Picked } {
  const { text, hand, old } = box;
  const is = readWith(text, box, now);
  // Kayıtlı işin adında eskiden beri duran gün ve saat yeni değildir; bir iş iki güne ya da iki işe bölünmez
  const was = is && old != null ? readWith(old, box, now) : null;
  const heard = is && (old == null || (!is.more && !is.jobs && (is.day !== was?.day || is.time !== was?.time || is.repeat !== was?.repeat))) ? is : null;
  const plan = blend(box, heard, now);
  if (!heard) return { found: null, plan };
  const as = (h: Heard, { day, time, repeat, more }: Picked): Heard => ({ ...h, day: day || undefined, time: time || undefined, repeat: repeat || undefined, more });
  const other = heard.other?.filter(x => (x.id.includes(':') ? hand.time : hand.day) == null);
  return { plan, found: { ...as(heard, plan), other, jobs: heard.jobs?.map(h => as(h, blend(box, h, now))) } };
}
export const typeIn = (box: Box, text: string, now: number): Box => ({ ...box, text, hand: Object.keys(box.hand).length ? fresher(box.hand, readWith(box.text, box, now), readWith(text, box, now)) : box.hand });
/** Kutuya dokunuldu. Seçilen gün ya da tekrar yazıya uyuyorsa yazı yerinde kalır, onunla yeniden okunur ("8'de ilaç", sonra "Her gün": 08:00); uymuyorsa anlaşılanlar kutulara geçer, adı sade kalır */
export function tapIn(box: Box, part: Partial<Picked>, now: number): Box {
  const { found, plan } = readBox(box, now);
  const next = { ...box, hand: choose(box.hand, part) };
  const h = found && readWith(box.text, next, now);
  const fits = !found || h?.jobs || (h && part.time == null && !('day' in part && h.more) && (['day', 'repeat'] as const).every(k => part[k] == null || !h[k] || h[k] === part[k]));
  // Kayıtlı işin yazıda geçmeyen günü yine kendi günüdür
  return fits ? next : { ...box, text: found.text + unread(box.text), hand: choose(box.old != null && !found.own ? { ...plan, day: undefined } : plan, part) };
}

/** Yazıdan anlaşılanın okunur hâli: "Yarın, 15:00, her hafta: Laboratuvar" */
export const heardText = (h: Heard, now: number): string => (h.jobs ? h.jobs.map(x => heardText(x, now) || `Tarihsiz: ${x.text}`).join('\n') : h.day ? `${[dayNames([h.day, ...(h.more ?? [])], todayAt(now)), h.time, h.repeat && REPEATS.find(r => r.id === h.repeat)!.name.toLocaleLowerCase('tr')].filter(Boolean).join(', ')}: ${h.text}` : '');
/** Yalnız gün yazılan kutu (hedefin bitişi): “12 Ocak”, “3 hafta sonra”, “cuma”. Okuyucu günü bir işin yanında arar, o yüzden önüne bir söz konur */
export const dayOnly = (raw: string, now: number): string | undefined => daysOnly(raw, now)[0];
/** Aynısı, birden çok gün için: “1 Nisan ve 3 Mayıs” */
export function daysOnly(raw: string, now: number): string[] {
  const h = raw.trim() ? understand(`bitiş ${raw.trim()}`, now) : undefined;
  return h?.day ? [h.day, ...(h.more ?? [])] : [];
}
