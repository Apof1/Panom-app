/** Vikipedi akışındaki bir olay ve metninde geçen sayfalar */
export type Told = { year?: number; text?: string; pages?: { titles?: { normalized?: string }; description?: string; content_urls?: { mobile?: { page?: string } }; thumbnail?: { source?: string }; originalimage?: { source?: string; width?: number; height?: number } }[] };
/** Fotoğraflı görünümün olayı. image: indirilecek resmin adresi, shape: eninin boyuna oranı */
export type Shot = { year: number; text: string; url: string; image: string; shape: number };

const LETTER = '[a-zçğıöşüâîû]';
/** Yalnızca kelime başında aranır: "bölüm" ölüm, "gölü" ölü değildir */
const words = (list: string) => new RegExp(`(^|(?!${LETTER}).)(${list})`);
/** Günün fotoğrafı olmayacak olaylar: ölüm, saldırı, savaş, afet, dava, kapanan, yasaklanan; siyaset; üstüne yazı yazılmayacak kutsal metin */
const NOT = words(
  `öl(dü|en|üm|mü|ü(?!${LETTER}))|hayatını|yaşamını|vefat|can ver|cenaze|naaş|katafalk|hastaneye|perişan|cese[td]|mezar|mumya|defn|toprağa|şehi[td]|idam|infaz|asıl(dı|arak)|kurşun|vurul|suikast|cinayet|katle|katlia|katil|intihar|yaral|saldır|baskın|bomba|patla|infilak|havaya uçur|komplo|terör|rehin|kaçır|esir|tutsak|tutuk|gözaltı|hapis|hapse|hapset|cezaev|ceza(?!y)|mahk|yargı|dava|sürgün|işkence|darbe|muhtıra|sıkıyön|isyan|ayaklan|işgal|ilhak|savaş|müttefik|muharebe|harek[aâ]t|cephe|çatış|ateşkes|mütareke|teslim|kuşat|feth[ei]|ordu(?!lu)|asker|silah|silâh|zırhlı|uçak gemi|denizaltı|donanma|kuvvet|komutan|(or|kor|tüm)?general|mareşal|füze|nükleer|atom|hidrojen|deprem|sel(?!${LETTER})|taşkın|kasırga|fırtına|tayfun|tsunami|heyelan|çığ(?!${LETTER})|yanardağ|yangın|yandı|yanarak|yanması|yakıl|kaza(?![nkc])|düştü|düşen|düşmesi|düşür|çarp|battı|batan|batma|batır|titanic|alabora|çakıl|yıkıl|kaybol|kurban|facia|felaket|salgın|veba|kolera|virüs|aids|hiv|hastalı|açlı|kıtlı|soykırım|tehcir|pogrom|linç|grev|boykot|protesto|gösteri(?!m)|direniş|istifa|devr(ik|il)|devrim(?! oto)|çök|kriz|iflas|kapat|kapandı|yasa[kğ]|sansür|müstehcen|toplat|boşan|skandal|nazi|hitler|mussolini|lenin(?!grad)|stalin|rejim|toplama kamp|ırkçı|köle|örgüt|suç|uyuşturucu|lsd|kanser|aforoz|mayın|çernobil|challenger|columbia|layka|abluka|olağanüstü hal|güvenlik konseyi|ele geçir|istihbarat|casus|gergin|başbakan|cumhurbaşkan|hükûmet|hükümet|bakan(ı|lar|lığ)|parti(?!kül)|fırka|seçim|milletvekil|meclis|senato|ittifak|koalisyon|kabine|konfederasyon|anayasa|kanun|antlaşma|anlaşma|bağımsızlı|sosyalist|komün|solcu|enternasyonal|diktatör|pehlevi|çeçen|kur['’]an|incil|tevrat|hutbe|ezan(?!e)|namaz`,
);
/** Güzel ya da şaşırtan olaylar, ağırlığıyla: gök, ilkler ve keşif, taşıt ve yapı, eser, spor, açılış */
const GLAD: [number, RegExp][] = [
  [4, words(`uzay|uydu|roket|gezegen|mars(?!${LETTER})|venüs|jüpiter|satürn|uranüs|neptün|plüton|astronot|kozmonot|teleskop|gözlemevi|yörünge|kuyruklu|tutulma|(güneş|ay) tutul|galaksi|gökada`)],
  [3, words('ilk (kez|defa|uçuş|yolcu|sefer|vapur|tren|fotoğraf|film|gösterim|insan|kişi|kadın)|dünyanın (ilk|en)|keşf|icat|icad|buluş|patent|mucit|rekor|everest|kutbu|kutup|tırman(an|dı|ış)')],
  [2, words(`uçuş|uça[kğ]|balon|zeplin|helikopter|köprü|kule|gökdelen|tünel|metro(?!p)|tramvay|demiryol|kanal[ıi]|tren|gemi|otomobil|araba|bilgisayar|internet|telefon|telgraf|robot|google|iphone|vikipedi|minecraft|saray|cami`)],
  [2, words(`film|sinema|gösterim|opera|bale(?!${LETTER})|oyun|sahnele|prömiyer|gala(?!t)|albüm|konser|şarkı|senfoni|roman(?!y)|tablo|heykel|müze|sergi|çizgi|beatles|oscar|nobel|festival|eurovision|kuram`)],
  [2, words('olimpi|şampiyon|kupası|maraton|maç[ıi]|futbol|basketbol|tenis|satranç|yarış')],
  [1, words('ilk |açıldı|açılış|hizmete|tamamla|yapımına|temeli|inşa|ödül|bulundu|kuruldu|evlendi')],
];
/** Büyük harfle Ay; küçük harfle yılın ayıdır */
const MOON = /(^|\s)Ay(['’]|\s(yüzey|yörünge|modül|taş))/;
/** Resmi olayın kendisi olmayan sayfalar, açıklamasından: portreler ve sonu yer adıyla biten şehir manzaraları */
const PERSON = /\(\d{3,4}\s*[-–]|doğumlu|yazar|şair|ressam|besteci|oyuncu|şarkıcı|yönetmen|mucit|k[aâ]şif|bilim insanı|gökbilimci|fizikçi|futbolcu|başkanı|kral|imparator|padişah|sultan|papa|astronot|kozmonot/;
const PLACE = /(şehir|şehri|kent|kenti|ülke|ülkesi|ilçe|ilçesi|eyalet|eyaleti|belediye|mahalle|köy|bölge|bölgesi|kıta|devlet|devleti| il|yarımadası)$/;
const FAITH = /din$|mezhe|halk/;
/** Bayrak, harita, arma, belge. Fotoğraf olmayan çizimler çoğunlukla PNG'dir, onlar da geride kalır */
const PAPER = /\.(svg|gif|pdf|djvu)|flag|bayra|logo|coat_?of|_arms|seal_|emblem|map|harita|locat|signature|imza|patch|insignia|badge|amblem|stamp|coin|banknot|diagram|chart|icon|en_iyi_11|indies|suezcanal|_tr\.png/i;

const lower = (text: string) => text.toLocaleLowerCase('tr');
const plain = (text: string) => text.replace(/[âÂ]/g, 'a').replace(/[îÎ]/g, 'i').replace(/[ûÛ]/g, 'u');
/** Sayfanın resmi ve olaya ne kadar yakıştığı. Vikipedi yalnızca belli genişlikleri verir. Büyük resmin aslı hiç istenmez, telefonun belleğine sığmayabilir; küçüğünki istenir, eşinden nettir */
function pictureOf(page: NonNullable<Told['pages']>[number], text: string): { image: string; shape: number; place: boolean; fit: number } | null {
  const thumb = page.thumbnail?.source?.split('?')[0] ?? '';
  const { source = '', width = 0, height = 0 } = page.originalimage ?? {};
  // Yalnızca serbest resimler (commons): film afişi gibileri Vikipedi'ye özel izinle durur
  if (!/\/wikipedia\/commons\/thumb\/.+\d+px-[^/]+\.(jpe?g|png)$/i.test(thumb) || PAPER.test(thumb) || width <= 500 || width > 4 * height || height > 4 * width) return null;
  const about = lower(page.description ?? '');
  const name = page.titles?.normalized?.split(' (')[0] ?? '';
  // Metinde adı büyük harfle geçmeyen sayfa genel bir şeydir: "tren" için bugünün treni gelirdi
  if (!name || FAITH.test(about) || !(plain(text).includes(plain(name)) || (/tutulması$/.test(name) && lower(text).includes(lower(name))))) return null;
  const shape = width / height;
  const place = PLACE.test(about);
  const fit = (shape > 1.15 && shape < 2.6 ? 1 : shape < 0.9 ? -1 : 0) - (place ? 5 : !about || PERSON.test(about) ? 1 : 0) - (width > 960 ? 0 : width > 700 ? 0.5 : 1.5) - (/png$/i.test(thumb) ? 0.5 : 0);
  const image = width > 960 ? thumb.replace(/\d+px-(?=[^/]+$)/, '960px-') : source.split('?')[0];
  if (!/^https:\/\/[a-z]+\.wikimedia\.org\//.test(image)) return null;
  return { image, shape: Math.round(shape * 100) / 100, place, fit };
}

/** Olaylardan güzel ve resmi olanlar, en iyisi önde, en çok most tane */
export function shotsOf(list: Told[], most = 4): Shot[] {
  const found = list.flatMap(({ year, text: raw, pages }) => {
    const text = raw?.trim() ?? '';
    const low = lower(text);
    const url = pages?.[0]?.content_urls?.mobile?.page;
    // Araya karışan doğumlar cümle değildir, noktayla bitmez
    if (!year || !/[.!”"]$/.test(text) || text.length > 120 || !url?.startsWith('https://tr.') || NOT.test(low)) return [];
    const glad = GLAD.reduce((sum, [weight, those]) => sum + (those.test(low) ? weight : 0), MOON.test(text) ? 4 : 0);
    if (!glad) return [];
    const best = pages!.flatMap(p => pictureOf(p, text) ?? []).sort((a, b) => b.fit - a.fit)[0];
    return best ? [{ shot: { year, text, url, image: best.image, shape: best.shape }, place: best.place, worth: Math.min(glad, 7) + best.fit * 1.5 - text.length / 80 }] : [];
  });
  // Olayın geçtiği şehrin manzarası yalnızca başka resim yoksa
  const real = found.filter(x => !x.place);
  const good = (real.length ? real : found).sort((a, b) => b.worth - a.worth).map(x => x.shot);
  // Akış aynı olayı iki kez anlatabilir
  return good.filter((x, i) => good.findIndex(y => y.year === x.year || y.image === x.image) === i).slice(0, most);
}
