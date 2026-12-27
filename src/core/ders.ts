import type { Event } from '../../modules/panom-yerel';
import { Pad, bar, end, fit, isLow, isWide, mid, placeOf, settings, type DayEvent, type Panel } from './panels';
import { examNeed, lastRight } from './ders-not';
import { addDays, nextName, occursOn, timeOn } from './plan';
import { wrapText } from './sar';
import { dayKey, fromKey, type Break, type Lesson, type State } from './store';
import { box, cut, fill, icon, n, path, text, widthOf, wrap } from './svg';
import { offFrom } from './tatil';
import { themeOf } from './themes';
import { DAYS, HOUR, MONTHS, clockOf } from './weather';

/** 1 pazartesi, 7 pazar */
export const dayTitle = (day: number) => DAYS[day % 7];
export type Read = Omit<Lesson, 'id'>;
const PLAIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
/** Harf sayısı değişmez. Şınav, sınav olmaz */
export const plain = (v: string) => v.toLocaleLowerCase('tr').replace(/şınav/g, 'xinav').replace(/[çğıöşü]/g, c => PLAIN[c]);
/** 9 ocak, 9 ocak 2027, 09.01, 09.01.2027; aralığın başında yalnız gün de olur: 9-17 ocak */
const DATE = /(?<!\d)(\d{1,2})(?!\d)(?:\s?[./]\s?(\d{1,2})(?!\d)(?:\s?[./]\s?(20\d\d))?|\s([a-z]{3})[a-z]*(?:\s(20\d\d))?)?/g;
/**
 * Programa yazılan ara: "Ara 9 Ocak - 7 Şubat", "Yarıyıl tatili 18.01 - 05.02", "Tatil 3 Ekim". Anlaşılmazsa null.
 * Yılı yazılmayan ara bugünden sonra biten ilk aradır: içindeyken yazılsa da bu yılındır
 */
export function readBreak(raw: string, today: string): Break | null {
  const line = plain(raw);
  // Söz tarihten önce gelir: "9-11 Ara Proje" derstir, "ara sınav" ara değildir
  if (!/^[^\d]*\b(ara\b(?! sinav)|tatil|somestr|yariyil)/.test(line)) return null;
  const all = [...line.matchAll(DATE)].map(m => ({ d: Number(m[1]), m: m[2] ? Number(m[2]) : m[4] ? MONTHS.findIndex(x => plain(x).startsWith(m[4])) + 1 : 0, y: Number(m[3] ?? m[5] ?? 0) }));
  const [a, b = a] = all;
  if (!b?.m || all.length > 2) return null;
  const key = (y: number, m: number, d: number) => {
    const at = new Date(y, m - 1, d, 12);
    return at.getMonth() === m - 1 && at.getDate() === d ? dayKey(at.getTime()) : '';
  };
  const year = Number(today.slice(0, 4));
  const to = b.y ? key(b.y, b.m, b.d) : ([year, year + 1].map(y => key(y, b.m, b.d)).find(k => k >= today) ?? '');
  const last = Number(to.slice(0, 4));
  const from = a.y ? key(a.y, a.m || b.m, a.d) : ([last, last - 1].map(y => key(y, a.m || b.m, a.d)).find(k => k && k <= to) ?? '');
  return from && from <= to && addDays(from, 200) > to ? { from, to } : null;
}
const dateOf = (key: string) => `${Number(key.slice(8))} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;
/** "9 Ocak – 7 Şubat" */
export const breakLine = (b: Break) => (b.from === b.to ? dateOf(b.from) : `${dateOf(b.from)} – ${dateOf(b.to)}`);
/** Dersin sayfası: Bugün'deki satır (openLesson) ve widget'lardaki dersler buraya gider. shoot: kamera açılır */
export const lessonPage = (name: string, shoot = false) => `/ayar/DersWidget?ders=${encodeURIComponent(wrapText(name))}${shoot ? '&cek=1' : ''}`;
/** Dersten bu kadar önce ve sonra çekilen tahta fotoğrafı da o dersindir */
export const NEAR = 15 * 60000;
export const lessonLine = (x: Read) => `${dayTitle(x.day)} ${x.from}-${x.to} ${x.name}${x.room ? `, ${x.room}` : ''}`;
/** Aynı gün ve saatte duran, adı da benzeyen dersin yerine geçer. Başka adlısı kalır: bir hafta Fizik Lab, bir hafta Devre Lab olan saat de vardır */
export const addLessons = (list: Read[], breaks: Break[] = []) => (s: State): State => {
  const lab = (v: string) => /lab|uygulama/.test(plain(v));
  const same = (a: string, b: string) => plain(a) === plain(b) || (alike(a, b) && lab(a) === lab(b));
  const kept = s.lessons.filter(x => !list.some(y => y.day === x.day && y.from === x.from && same(x.name, y.name)));
  const lessons = [...kept, ...list.map((x, i) => ({ ...x, id: s.next + i }))].sort((a, b) => a.day - b.day || a.from.localeCompare(b.from));
  const rest = [...new Map([...s.breaks, ...breaks].map(b => [b.from + b.to, b])).values()].sort((a, b) => a.from.localeCompare(b.from));
  return { ...s, lessons, breaks: rest, next: s.next + list.length };
};

export type Slot = Lesson & { start: number; stop: number };
/** O günün dersleri, saatine göre. Resmî tatilde, bayramda ve programa yazılan arada ders yoktur; arifede öğleden önceki yapılır */
export function lessonsOn(s: State, key: string): Slot[] {
  const off = offFrom(key);
  if (off === '00:00' || s.breaks.some(b => b.from <= key && key <= b.to)) return [];
  const day = fromKey(key).getDay() || 7;
  return s.lessons.filter(x => x.day === day && !(off && x.from >= off)).map(x => ({ ...x, start: timeOn(key, x.from), stop: timeOn(key, x.to) })).sort((a, b) => a.start - b.start);
}
/** Süren dersten başlayarak önümüzdeki günlerin dersleri; olağanda bir hafta */
export const comingLessons = (s: State, now: number, days = 8): Slot[] => Array.from({ length: days }, (_, i) => addDays(dayKey(now), i)).flatMap(key => lessonsOn(s, key)).filter(x => x.stop > now);

const MIN = 60000;
/** Dersler takvimdeki iş biçiminde: Şimdi, Gün halkası, Ajanda ve Bugün onları ayrı kod olmadan okur. Dokununca takvim değil dersin sayfası açılır */
export const lessonEvents = (s: State, from: number, to: number, color: string): DayEvent[] =>
  comingLessons(s, from, Math.ceil((to - from) / (24 * HOUR)) + 1)
    .filter(x => x.start < to)
    .map(x => ({ id: `ders:${x.id}`, title: x.name, begin: x.start, end: x.stop, allDay: false, color, place: x.room || undefined, uri: `panom:/${lessonPage(x.name)}` }));
/** Adları birbirinin içinde geçiyor mu: "MAT203 LİNEER CEBİR" ile "Lineer Cebir" */
export const alike = (...names: [string, string]) => {
  const [a, b] = names.map(v => plain(v).replace(/[^a-z0-9]/g, ''));
  return a.length > 3 && b.length > 3 && (a.includes(b) || b.includes(a));
};
/** Olayın kendisi değil, onun için yapılacak iş: sınava çalışmak, ücretini yatırmak, sonucuna bakmak, konserine bilet almak. İş çoğu zaman yüklemle biter */
const CHORE = /calis|hazirl|tekrar|basvur|kayit|sonuc|proje|odev|teslim|randevu|evrak|\bucret(?!l)|\bharc(?!a)|\bbilet(?!ix)|\bmac(i|a|ta|tan|in\w*|lar\w*)?\b|(?<!ogle)[dt][ae]n (sonra|once)\b|\b(sinav|vize|final|quiz|konser)\S* .*\w{3,}[iu]n[iu] |\b(al|ver|bak|sor|ara|ode|yatir|ogren|gonder|getir|bul|oku|izle|coz|bitir|yap)$/;
const isChore = (v: string) => CHORE.test(plain(v).trim());
/**
 * İşin adı ve notu. En az iki sözlük adın iki noktasından sonrası nottur: "ALMANCA online değerlendirme 1: bağlantı için dersin sayfasına bak". "Sınav: Lineer Cebir" ve 09:30 bölünmez.
 * Virgülün, tirenin ve parantezin ardı da nottur, öncesi kendi başına bir olaysa: "ALMANCA sınavı, linke bak", "Olasılık finali (90 dk)"
 */
export function nameOf(v: string): [name: string, note: string] {
  const m = /^\s*(\S+\s.*?)\s*:(?!\d)\s*(.*)$/.exec(v);
  const [name, note] = m ? [m[1], m[2]] : [v.trim(), ''];
  const q = /^(\S+\s[^,(]*?)(?:\s*[,(]|\s[-–—]\s)\s*(.+)$/.exec(name);
  return q && !isChore(q[1]) && happens(q[1]) ? [q[1], [q[2].replace(')', ''), note].filter(Boolean).join(', ')] : [name, note];
}
/** Kararı ad verir, not değil: ad bir işse iştir, olaysa olaydır. Ad ikisini de söylemiyorsa bütünü okunur: "Fizik II: final" */
const reads = (v: string, is: (title: string) => boolean): boolean => {
  const [name, note] = nameOf(v);
  return !isChore(name) && (is(name) || (!!note && !isChore(v) && is(v.trim())));
};
/** Listeler için geniş okuma. "Değerlendirme" ve "test" her yerde geçer, yalnız numarasıyla ya da "online", "yetenek" gibi bir sözle sınavdır: "haftalık değerlendirme", "kan testi" ve "test çöz" değildir */
export const isExam = (v: string) => reads(v, x => /\b(sinav|vize|final(?!ist)|butunleme|quiz)/.test(plain(x)) || (/degerlendirme|(online|almanca|yetenek|seviye) test/.test(plain(x)) && happens(x)));
/** Olayın adı; ardından yalnız yeri, vakti, sayısı ya da "var" gelebilir. Çoğulu ancak ardında söz yoksa addır: "ALMANCA sınavları". Başka söz geliyorsa onun için yapılacak iştir: "sınav formu doldur" */
const NAME = /(?<![a-z])(konser(i|im|imiz)?|sinav(i|im)?|mulakat(i|im)?|quizi?|butunleme(si)?|but|vize(si|m)?|final(i|im)?|(?<=online |almanca |yetenek |seviye )(degerlendirme(si|m)?|test(im?)?)|degerlendirme(si)?(?= \d)|(?<=[a-z] \d\. )degerlendirme(si)?|(sinavlar|mulakatlar|quizler|butunlemeler|vizeler|finaller|(?<=online |almanca |yetenek |seviye )(degerlendirme|test)ler)(im?)?$)(?![a-z])/g;
const PLACE = /^(\s*[,(:;–-].*| \d+(\. \S+)?| \S+[dt][ae]| (sabah|akşam|gece|öğlen?|öğleden (önce|sonra)|var))?$/;
/** "Devre vizesi Amfi 2", "Manga konseri Ankara"; önünde söz yoksa "Sınav Takvimi" de öyle yazılır */
const HALL = /^( [\p{Lu}\d]\S*)+$/u;
const GOING = /(?<![a-z])((konser|sinav|mulakat|final|(?<=online |almanca |yetenek |seviye )test)(in)?[ae]|(vize|(?<=online |almanca |yetenek |seviye )degerlendirme)(ye|sine))( gi[rt])?$/;
const happens = (title: string) => {
  const last = [...plain(title).matchAll(NAME)].pop();
  const tail = last ? title.slice(last.index + last[0].length) : '-';
  return GOING.test(plain(title)) || (!!last && (PLACE.test(tail) || (last.index > 0 && HALL.test(tail))));
};
/** Konserin, sınavın, mülakatın kendisi: saati geçince olup bitmiştir, yarına kalmaz */
export const isShow = (v: string) => reads(v, happens);
/** Sınavın kendisi; geniş okumadaki "sınav formu" ve "final haftası" değildir */
export const isTest = (v: string) => isShow(v) && isExam(v);
/** Saati yazılmamış sınav bu saatte bitmiş sayılır */
export const EXAM_OVER = '18:00';
/** Hedefin o günkü sınavı iş olarak da yazılı mı; başlamış ya da işaretlenmiş olsa da hedefin yeri dolmuştur */
export const hasTwin = (s: State, day: string, name: string) => s.todos.some(t => t.day === day && (t.time ? !isChore(nameOf(t.text)[0]) : isExam(t.text)) && alike(t.text, name));
/** Takvimin tüm gün süren işi UTC gününe yazılıdır */
export const dayOf = (e: DayEvent) => (e.allDay ? new Date(e.begin).toISOString().slice(0, 10) : dayKey(e.begin));
/** Sınavın, konserin kendisi: saati daha geç olsa da dersten önce söylenir */
export const isBig = (e: DayEvent) => e.show ?? isShow(e.title);
/**
 * Bugün ve yarın ne var, saat sırasıyla: dersler ve takvim (events; verilmezse yalnız dersler), Panom'un bitmemiş saatli işleri ve saati yazılmamış sınavlar. Sırada ne olduğunu
 * söyleyen her yer buna bakar ki hepsi aynısını söylesin. Panom'unkiler kısa adıyla yazılır, kimlikleri "is:" ile başlar, bir saat sayılır; her gün yinelenen katılmaz: ilaç saati dersi örterdi. days: kaç günün işleri
 */
export function aheadOf(s: State, now: number, events?: DayEvent[] | null, days = 2): DayEvent[] {
  const today = dayKey(now);
  const start = fromKey(today).getTime();
  const color = themeOf(s.theme).sun;
  const job = (key: string, text: string, page: string, time?: string): DayEvent => {
    const begin = time ? timeOn(key, time) : Date.parse(key);
    return { id: `is:${page}`, title: nameOf(text)[0], begin, end: begin + (time ? 1 : 24) * HOUR, allDay: !time, color, uri: `panom://ekle?tur=${page}`, show: !time || isShow(text) };
  };
  const mine = Array.from({ length: days }, (_, i) => addDays(today, i)).flatMap(key => {
    const open = key > today || now < timeOn(key, EXAM_OVER);
    return [
      ...s.todos.filter(t => t.day && occursOn(t, key, today) && !(t.done && key <= t.day) && (t.time ? t.repeat !== 'gun' && t.repeat !== 'haftaici' : open && isTest(t.text))).map(t => job(key, t.text, `is&id=${t.id}`, t.time)),
      ...s.goals.filter(g => open && g.steps && g.until === key && !hasTwin(s, key, g.name)).map(g => job(key, !isExam(g.name) && s.lessons.some(x => alike(x.name, g.name)) ? `${g.name} sınavı` : g.name, `hedef&id=${g.id}`)),
    ];
  });
  // Takvimde de duran bir kez yazılır, saati belli olan kalır. Ders sınavının eşi değildir
  const twin = (a: DayEvent, b: DayEvent) => dayOf(a) === dayOf(b) && alike(a.title, b.title);
  // Panom'un takvime yazdığı kayıt işin kendisidir. Damgası düşerse (hesap yeniden eşlenince) telefon onu başkasınınki sanır; işaretlenen iş o zaman da geri gelmez
  const own = (e: DayEvent) => Object.values(s.calendar.made).some(x => x.id === e.id && x.was.includes(JSON.stringify(e.title)));
  const shut = s.todos.filter(t => t.done && t.day && t.day >= today).map(t => job(t.day!, t.text, '', t.time));
  const list = (events ?? lessonEvents(s, start, start + 48 * HOUR, color)).filter(e => e.uri || !(own(e) || shut.some(x => e.allDay === x.allDay && twin(e, x) && Math.abs(e.begin - x.begin) <= 10 * MIN)));
  return [
    ...list.filter(e => e.uri || !e.allDay || !mine.some(x => !x.allDay && twin(e, x))),
    ...mine.filter(x => !list.some(e => !e.uri && twin(e, x) && (x.allDay || (!e.allDay && Math.abs(e.begin - x.begin) <= 10 * MIN)))),
  ].sort((a, b) => a.begin - b.begin);
}
/** Panom'un başlamış işi: ne zaman biteceği bilinmez, sıradaki olmaktan çıkar */
export const isBegun = (e: DayEvent, now: number) => e.id.startsWith('is:') && !e.allDay && e.begin <= now;
/**
 * Sıradaki, bugünün ve yarının işlerinden: önce sınav ve konser, sonra saati en erken olan. Üç saat içinde başlayan, akşam altıdan sonra yarının ilki, gece yarısından sonra o sabahınki söylenir;
 * öğleden önceki ve saati yazılmamış sınav sabah boyunca
 */
export function nextUp(s: State, now: number, events?: DayEvent[] | null): DayEvent | undefined {
  const [today, hour] = [dayKey(now), new Date(now).getHours()];
  const due = (e: DayEvent) => {
    const day = dayOf(e);
    if (day < today || day > addDays(today, 1) || (e.allDay ? !isBig(e) : e.begin <= now)) return false;
    if (!e.allDay && e.begin - now < 3 * HOUR) return true;
    return day > today ? hour >= 18 : hour < (isBig(e) && (e.allDay || new Date(e.begin).getHours() < 12) ? 12 : 5);
  };
  const list = aheadOf(s, now, events).filter(due);
  const big = list.filter(isBig);
  // Bu akşamki iş yarınki sınavdan önce söylenir
  const near = list.find(e => !e.allDay && dayOf(e) === today && e.begin - now < 3 * HOUR);
  if (near && big.length && dayOf(big[0]) > today) return near;
  // Aynı günün saati yazılı sınavı saatsizinden önce
  return big.find(e => !e.allDay && dayOf(e) === dayOf(big[0]) && e.begin < timeOn(dayOf(e), EXAM_OVER)) ?? big[0] ?? list[0];
}
/** "13:30 Lineer Cebir, A101", "Yarın 08:30 Diş randevusu"; saati yazılmamışsa "Bugün Fizik finali" */
export const upWords = (e: DayEvent, now: number) => [dayOf(e) > dayKey(now) ? 'Yarın' : e.allDay ? 'Bugün' : '', e.allDay ? '' : clockOf(e.begin), `${e.title || 'Adsız'}${placeOf(e)}`].filter(Boolean).join(' ');
/** Yalnız bunlardan oluşan ad bir sanatçı değildir: "yaz konseri", "akşam konser" */
const NO_BAND = new Set('bu bir aksam aksamki yarin yarinki bugun bugunku gece sabah hafta sonu buyuk canli ucretsiz bedava yilbasi okul okulun universite kampus bahar yaz kis yardim klasik muzik piyano gitar caz rock mezuniyet veda acilis acik hava yeni yil'.split(' '));
/** "Mor ve Ötesi konseri, Kadıköy": adı, Spotify'da aranacak adı, gerisi. Önünde ad yoksa null: "Ankara’da konser" */
export function concertOf(title: string): { name: string; who: string; rest: string } | null {
  const [name, note] = nameOf(title);
  const m = /^(.*?[^\s\-–:,(])[\s\-–:,(]+(konser(?!v).*)$/i.exec(name);
  if (!m || isChore(name)) return null;
  const words = plain(m[1]).split(/\s+/);
  const last = words[words.length - 1];
  // "Hande konseri" addır, "Hande konser" yer de olabilir: "okulda konser"
  if (/['’]([dt][ae](ki)?|y?l[ae])$|[dt][ae]ki$/.test(last) || (!/^konseri/i.test(m[2]) && /([dt]|l)[ae]$/.test(last)) || words.every(w => NO_BAND.has(w))) return null;
  return { name: m[1], who: m[1].replace(/['’]n?[ıiuü]n$/i, ''), rest: [m[2].replace(/^(konser[^\s()]*)\)/i, '$1'), note].filter(Boolean).join(', ') };
}
/** Takvimin işleriyle birlikte, saatine göre. Takvimde de duran ders bir kez, derslikli hâliyle yazılır; ders saatine konmuş başka bir iş ve o dersin sınavı durur. İkisi de yoksa null: izin istenir */
export function withLessons(events: Event[] | null | undefined, lessons: DayEvent[]): DayEvent[] | null {
  if (!lessons.length) return events ?? null;
  const twin = (e: Event) => !e.allDay && !isExam(e.title) && lessons.some(x => Math.abs(e.begin - x.begin) <= 10 * MIN && (alike(e.title, x.title) || plain(e.title).trim() === 'ders'));
  return [...(events ?? []).filter(e => !twin(e)), ...lessons].sort((a, b) => a.begin - b.begin);
}
/** Sıradaki derse ya da işe on dakika kala inecek uçuş: arada otuz beş dakika ile üç saat varsa. Bir şey sürerken yoktur */
export function gapOf(events: DayEvent[], now: number): { mins: number; next: DayEvent } | null {
  const list = events.filter(e => !e.allDay && e.end > now);
  const next = list.reduce<DayEvent | undefined>((a, e) => (a && a.begin <= e.begin ? a : e), undefined);
  const mins = next ? Math.floor((next.begin - now) / MIN / 5) * 5 - 10 : 0;
  return next && mins >= 25 && mins <= 180 ? { mins, next } : null;
}
/** Tarihi belli sınavlar, yakın olan önce: adında sınav, vize, final geçen işler, bir de öyle ya da ders adı taşıyan konulu hedefler */
export function examsOf(s: State, now: number): Slot[] {
  const today = dayKey(now);
  const at = (id: number, name: string, day: string, from = ''): Slot => ({ id, name: nameOf(name)[0], room: '', day: 0, from, to: '', start: from ? timeOn(day, from) : fromKey(day).getTime(), stop: 0 });
  const jobs = s.todos.filter(t => !t.done && !t.repeat && t.day && t.day >= today && isExam(t.text));
  // Aynı sınav hem iş hem hedefse saati yazılı olan iş yeter
  const goals = s.goals.filter(g => g.steps && g.until && g.until >= today && (isExam(g.name) || s.lessons.some(x => alike(x.name, g.name))) && !hasTwin(s, g.until, g.name));
  return [...jobs.map(t => at(t.id, t.text, t.day!, t.time)), ...goals.map(g => at(-g.id, g.name, g.until!))].filter(x => !x.from || x.start > now).sort((a, b) => a.start - b.start);
}
/** Bir yerde beklenir: kaçırmamak için uyanılır */
const MEET = /randevu|gorusme|toplanti|sunum|doktor(?!a tez|a ogren)|\bdis(ci)?(?![a-z])|hastane|muayene|tahlil|\bucak(?! bilet)|otobus(?! bilet)|\btren(?! seti| bilet)|\byht\b|\bservis|\bstaj/;
/**
 * Akşam, yarının öğleden önceki ilk işi için kurulacak alarm: ders, sınav ya da randevu (MEET), işlerde de takvimde de. "Sabah koşusu 07:00" için önerilmez; gece yarısından sonra o sabahınki. next: telefonun sıradaki
 * alarmı, arada çalacaksa öneri yoktur. Alarm yalnız saatle istenir ve o saate ilk gelişte çalar: ring hep önümüzdeki bir günün içindedir. Saati yazılmamış sınavın adı da söylenir ama onun için
 * saat uydurulmaz: sabah başka iş yoksa ring 0'dır, yalnız söylenir
 */
export function wakeOf(s: State, now: number, next: number | null, events?: DayEvent[] | null): { ring: number; day: string; name: string; text: string } | null {
  const hour = new Date(now).getHours();
  const day = hour < 5 ? dayKey(now) : addDays(dayKey(now), 1);
  if (!s.alarm.seen || s.alarm.off === day || (hour >= 5 && hour < 18)) return null;
  const list = aheadOf(s, now, events).filter(e => dayOf(e) === day);
  // Beşten öncesi sabah değil gecedir
  const early = list.filter(e => !e.allDay && e.begin >= timeOn(day, '05:00') && e.begin < timeOn(day, '12:00') && (e.id.startsWith('ders:') || isBig(e) || isExam(e.title) || MEET.test(plain(e.title))));
  // Dersiyle aynı saatteki sınav adıyla söylenir
  const first = early.find(e => e.begin === early[0].begin && isBig(e)) ?? early[0];
  const blank = list.find(e => e.allDay && (e.show || isTest(e.title)));
  if ((!first && !blank) || (next && next > now && next <= (first?.begin ?? timeOn(day, '12:00')))) return null;
  const ring = first ? Math.floor((first.begin / MIN - s.alarm.gap) / 5) * 5 * MIN : 0;
  if (first && ring <= now) return null;
  const when = day === dayKey(now) ? '' : 'Yarın ';
  const text = [blank ? `${when || 'Bugün '}${blank.title}, saati yazılı değil` : '', first ? `${blank ? '' : when}${clockOf(first.begin)} ${first.title || 'Adsız'}` : ''].filter(Boolean).join('. ');
  return { ring, day, name: (first ?? blank!).title, text };
}
/** Widget'ın yazısının değişeceği ilk an: geri sayımların başı, dersin başı, sonu ya da gece yarısı (yarınki ders bugünkü olur). Ders yokken sınavınki */
export const nextTurn = (s: State, now: number) => {
  const next = comingLessons(s, now).slice(0, 2);
  return Math.min(fromKey(addDays(dayKey(now), 1)).getTime(), ...(next.length ? next : examsOf(s, now).filter(x => x.from).slice(0, 1)).flatMap(x => [x.start - HOUR, x.start, x.stop - HOUR, x.stop]).filter(at => at > now));
};

const DEMO: State['lessons'] = [{ id: 1, name: 'Devre Analizi', room: 'B204', day: 1, from: '09:30', to: '11:20' }];
/** look 0: sıradaki ders, 1: bütün gün */
export const lessonPanel: Panel = (s, W, H, now, _live, preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 96 : wide ? 124 : 168, look ? 1.35 : 1.7);
  const { t } = p;
  const demo = preview && !s.lessons.length;
  let list = demo ? DEMO.map(x => ({ ...x, start: now + 25 * 60000, stop: now + 135 * 60000 })) : comingLessons(s, now);
  // Haftada ders yoksa (ara, uzun bayram) sıradaki sınav, ondan önce ders başlıyorsa aradan sonraki ilk ders
  const later = list.length || !s.lessons.length ? [] : comingLessons(s, now, 250);
  const exams = list.length || !s.lessons.length ? [] : examsOf(s, now).filter(x => !later.length || x.start < later[0].start);
  if (!list.length) list = exams.length ? exams : later;
  if (!list.length) return p.invite('cap', 'Sıradaki dersin burada durur', 'Programını yaz', settings('DersWidget'));
  const exam = exams.length > 0;
  const [x] = list;
  // Tek ders varsa sonraki haftaki kendisini yazmaz
  const after = list.find(v => v.id !== x.id);
  const today = dayKey(now);
  const key = dayKey(x.start);
  /** Yarından sonrası günün adı, bir haftadan uzaksa ve sınavda tarihi */
  const dayOf = (at: number) => (dayKey(at) === today ? 'Bugün' : dayKey(at) === addDays(today, 1) ? nextName(now) : exam || dayKey(at) > addDays(today, 6) ? dateOf(dayKey(at)) : DAYS[new Date(at).getDay()]);
  const dayName = dayOf(x.start);

  if (look === 1 && !exam) {
    // Bugünün dersleri bittiyse sıradaki günün programı
    const day = demo ? list : lessonsOn(s, key);
    p.tap(0, 0, p.w, p.h, settings('DersWidget'));
    // Tek sırada başlık solda sütun olur, yanında sıradaki iki ders durur
    const [x0, top] = low ? [101, 8] : [16, 38];
    const count = `${day.length} ders`;
    if (low) p.put(text(dayName, 16, p.h / 2 + 1, fit(dayName, 72, 20, 11), t.ink, { bold: true }), text(count, 16, p.h / 2 + 20, 13.5, t.soft), path(`M91 16L91 ${n(p.h - 16)}`, '#FFFFFF', 1, 'stroke-opacity="0.2"'));
    else p.put(text(dayName, 16, 27, 16, t.ink, { bold: true }), text(count, p.w - 16, 27, 13, t.soft, end));
    const w = p.w - x0 - 16;
    /** Saatin sütunu; tek sırada derslik de onun içindedir */
    const col = low ? Math.max(48, Math.min(76, Math.max(...day.map(v => widthOf(v.room, 12))) + 6)) : 48;
    const high = p.h - top - 8;
    /** side: ad saatin yanında, yoksa altında. Ad kesilmez, iki satıra iner */
    const blocks = (own: Slot[], side: boolean, z: number) => own.map(v => {
      const name = wrap(v.name, (side ? w - col - (v.room && !low ? Math.min(126, widthOf(v.room, 13)) + 10 : 0) : w) / 1.06, z, 2);
      return { v, side, z, lines: name.lines, whole: name.whole && !name.split, h: Math.max(low && v.room ? 34 : 0, name.lines.length * z * 1.2 + (low ? 6 : side ? 9 : 25)) };
    });
    const tall = (own: ReturnType<typeof blocks>) => own.reduce((q, r) => q + r.h, 0);
    // Bütün gün sığmıyorsa bitenler düşer; ad o zaman da kesilmez
    const rest = day.slice(Math.max(0, day.findIndex(v => v.stop > now)));
    const tries: [Slot[], boolean][] = low ? [[rest.slice(0, 2), true], [rest.slice(0, 1), true]] : [...(wide ? [] : [[day, false] as [Slot[], boolean]]), [day, true], ...[rest, rest.slice(0, 3), rest.slice(0, 2), rest.slice(0, 1)].map((own): [Slot[], boolean] => [own, wide])];
    const sizes = [26, 23, 20, 18, 16, 14.5, 13.2];
    const today0 = tries.flatMap(([own, side]) => sizes.filter(z => z <= (side ? 20 : p.h > 230 ? 26 : 18)).map(z => blocks(own, side, z))).find(q => q.every(r => r.whole) && tall(q) <= high) ?? blocks(rest.slice(0, 1), wide, 13.2);
    const draw = (own: ReturnType<typeof blocks>, from: number, dim: boolean) => own.reduce((y, { v, side, z, lines, h }) => {
      const on = !dim && v.start <= now && v.stop > now;
      const cy = y + h / 2;
      const tz = side ? 13 : 12.4;
      // Uzun derslik kesilmesin: önce bitiş saati düşer
      const when = side || widthOf(v.room, 11.5) > w - widthOf(`${v.from}–${v.to}`, tz) - 6 ? v.from : `${v.from}–${v.to}`;
      const free = side ? 126 : w - widthOf(when, tz) - 6;
      const rz = low ? fit(v.room, col - 4, 12.8, 11) : fit(v.room, free, 13, 11.5);
      if (on) p.put(box(x0 - 7, y + 1, w + 14, h - 2, 9, t.accent, 'fill-opacity="0.14"'));
      p.put(`<g${v.stop <= now ? ' fill-opacity="0.45"' : ''}>`, text(when, x0, side ? cy + (low && v.room ? -3 : 4.7) : y + 17, tz, on ? t.sun : t.soft));
      lines.forEach((l, i) => p.put(text(l, side ? x0 + col : x0, (side ? cy + z * (0.36 - (lines.length - 1) * 0.6) : y + 20 + z * 0.95) + i * z * 1.2, z, t.ink, { bold: on })));
      if (v.room) p.put(low ? text(cut(v.room, col - 4, rz), x0, cy + 13, rz, t.soft) : text(cut(v.room, free, rz), x0 + w, side ? cy + 4.7 : y + 17, rz, t.soft, end));
      p.put('</g>');
      return y + h;
    }, from);
    // Altta kalan yere dersi olan sonraki gün
    const later = low ? undefined : list.find(v => v.day !== x.day);
    const free = high - tall(today0) - 30;
    const then = later ? blocks(list.filter(v => dayKey(v.start) === dayKey(later.start)), wide, 14).filter((_, i, all) => tall(all.slice(0, i + 1)) <= free) : [];
    const y = draw(today0, top + (then.length ? 0 : Math.max(0, high - tall(today0)) / 2), false);
    if (later && then.length) {
      p.put(text(dayOf(later.start), 16, y + 22, 13, t.soft));
      draw(then, y + 27, true);
    }
    return p.done();
  }

  const on = !exam && x.start <= now;
  const shoot = demo ? undefined : on ? x : lessonsOn(s, today).filter(v => v.stop <= now && now - v.stop <= NEAR).at(-1);
  /** Bir saatten az kaldıysa saniye saniye sayar; öncesinde saat yazar, eskiyecek bir süre yazmaz */
  const counts = !!x.from && (on ? x.stop : x.start) - now < HOUR;
  // Yalnız son hakta değişir: gitmediği olan derste başlık uyarır
  const last = demo || exam ? '' : lastRight(s, x.name, now);
  const roomy = wide && !(low && x.room);
  const head = last ? (roomy ? `Kaçırma, ${last}` : `${last[0].toLocaleUpperCase('tr')}${last.slice(1)}`) : on ? 'Şimdi' : exam ? (wide ? 'Sıradaki sınav' : 'Sınav') : roomy ? 'Sıradaki ders' : 'Sıradaki';
  // Saati yazılmamış sınavın büyük yazısı günüdür; geniş boyda ay altında durur
  const [date, month] = wide ? dayName.split(' ') : [dayName];
  const clock = on ? x.to : x.from || date;
  const under = on ? (counts ? 'sonra biter' : 'bitiş') : counts ? 'sonra başlar' : x.from ? dayName : (month ?? '');
  p.tap(0, 0, p.w, p.h, exam ? { action: 'OPEN_URI', data: { uri: 'panom://plan' }, label: `${head}: ${x.name}, ${dayName} ${x.from}` } : { ...settings('DersWidget'), label: `${head}: ${x.name}${x.room ? `, ${x.room}` : ''}, ${x.from}. Programı aç` });
  // Sağ üstte derslik; tek sırada sağı saat kaplar, derslik başlığın yanına geçer
  const strong = on || !!last;
  // Uzun derslik başlığın yerini alır; "son hakkın" geniş boyda yanında kalır, dar boyda saatin üstündeki satıra iner
  const beside = low || (wide && !!last) || widthOf(head, 12, strong) + widthOf(x.room, 14, true) + 20 <= p.w - 34;
  const chip = x.room ? Math.min(low ? p.w * 0.32 : p.w - (beside && last ? 34 + widthOf(head, 11, true) : 28), widthOf(x.room, 14, true) + 20) : 0;
  const cx = low ? 26 + widthOf(head, 14, strong) : p.w - 12 - chip;
  const y0 = low ? 7 : 11;
  if (chip) p.put(box(cx, y0, chip, 24, 12, t.accent), text(cut(x.room, chip - 14, fit(x.room, chip - 14, 14, 11), true), cx + chip / 2, y0 + 17, fit(x.room, chip - 14, 14, 11), t.onAccent, { ...mid, bold: true }));
  if (beside) p.put(text(head, 16, y0 + 17, low ? 14 : Math.min(14, (p.w - chip - 34) / widthOf(head, 1, strong)), strong ? t.sun : t.soft, { bold: strong }));
  /** Sayaç ya da saat, x0 ile x0 + w arasında */
  const time = (x0: number, w: number, y: number, most: number, right: boolean) => {
    // Saati yazılmamış sınavda gün adı gelir, uzundur
    const size = counts ? most : Math.min(most, w / widthOf(clock, 1, true));
    if (counts && !preview) p.native('CHRONO', x0, y - size * 0.98, w, size * 1.3, { end: on ? x.stop : x.start, size, color: t.ink });
    else p.put(text(counts ? new Date((on ? x.stop : x.start) - now).toISOString().slice(14, 19) : clock, right ? x0 + w / 2 : x0 + 4, y, size, t.ink, { bold: true, ...(right ? mid : {}) }));
  };
  const foot = p.h - (low ? (on ? 21 : 13) : on ? 28 : 14);
  if (wide) {
    // Solda ders, sağda ne kadar kaldığı, altta sonraki
    const size = low ? 34 : Math.min(32, p.h * 0.26);
    const w = widthOf('59:59', size, true) + 14;
    // Sınavın altında, notu yazılmış derste: finalden gereken
    const need = exam ? examNeed(s, x.name) : '';
    const [x0, top, base] = [p.w - 12 - w, low ? 33 : 42, after || need ? foot - (low ? 14 : 20) : foot];
    const cy = (top + base) / 2;
    const f = fill(x.name, x0 - 28, base - top, 27, low ? 12.8 : 14);
    f.lines.forEach((l, i) => p.put(text(l, 16, cy + f.size * (0.36 + (i - (f.lines.length - 1) / 2) * 1.2), f.size, t.ink, { bold: true })));
    const ty = low ? p.h / 2 + (on ? 0 : 5) : cy + size * 0.2;
    time(x0, w, ty, size, true);
    p.put(text(under, x0 + w / 2, ty + (low ? 18 : 16), low ? 13 : 12, t.soft, mid));
    if (need) p.put(text(cut(need, low ? x0 - 20 : p.w - 32, 13), 16, foot, 13, t.sun));
    else if (after) {
      // Sığmayınca derslik, sonra ad düşer: yarım yazılmaz
      const when = `Sonra ${dayKey(after.start) === key ? '' : dayOf(after.start).replace('Yarın', 'yarın')} ${after.from}`.replace(/\s+/g, ' ').trim();
      const free = low ? x0 - 20 : p.w - (shoot ? 72 : 32);
      const line = [after.room && `${when} ${after.name}, ${after.room}`, `${when} ${after.name}`].find(q => q && widthOf(q, 11.8) <= free) || when;
      p.put(text(line, 16, foot, Math.min(13, free / widthOf(line, 1)), t.soft));
    }
  } else {
    const size = Math.min(30, p.h * 0.18);
    const f = fill(x.name, p.w - 32, foot - size - 20 - 42, 27, 14);
    f.lines.forEach((l, i) => p.put(text(l, 16, 44 + f.size * (0.86 + i * 1.2), f.size, t.ink, { bold: true })));
    const when = under === 'bitiş' ? 'Bitiş' : counts ? (on ? 'Bitmesine' : 'Başlamasına') : under;
    const line = last && !beside ? `${when}, ${last}` : when;
    p.put(text(line, 16, foot - size - 3, fit(line, p.w - 32, 13, 10), last && !beside ? t.sun : t.soft));
    time(12, widthOf('59:59', size, true) + 10, foot, size, false);
  }
  if (on) p.put(bar(16, p.h - (low ? 13 : 16), p.w - 32, (now - x.start) / (x.stop - x.start), t.accent, 6));
  // Süren ya da az önce biten dersin tahtası tek dokunuşla çekilir
  if (shoot) {
    const [sx, sy, r] = low ? [cx + chip + 22, y0 + 12, 13] : [p.w - 33, foot - (wide ? 6 : 12), 17];
    p.put(`<circle cx="${n(sx)}" cy="${n(sy)}" r="${r}" fill="${t.accent}" fill-opacity="0.2"/>`, icon('camera', sx, sy, r * 1.12, t.ink, 1.9));
    p.tap(sx - 22, sy - 22, 44, 44, { action: 'OPEN_URI', data: { uri: `panom:/${lessonPage(shoot.name, true)}` }, label: `${shoot.name} tahtasını çek` });
  }
  return p.done();
};
