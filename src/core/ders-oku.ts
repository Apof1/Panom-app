import { plain, readBreak, type Read } from './ders';
import { readTime } from './plan';
import { dayKey, type Break } from './store';

/**
 * Ders programını okur: telefonda yazılanı, mesajdan ve üniversitenin sayfasından yapıştırılanı. Günü kesin olmayan satır yanlış güne yazılmaz, anlaşılmadı denir.
 * Kalıplar satırın Türkçe harfsiz, aynı boydaki eşinde (plain) aranır.
 */
const WEEK = ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar'];
/** Takvimlerin ve mesajların kısaltmaları. Adın en az üç harfi ("perş", "cars") zaten okunur; iki harflisi yalnız kendi kutusunda ya da saatin önünde gündür */
const SHORT = new Map(Object.entries({ pzt: 1, pts: 1, pazt: 1, ptesi: 1, pzrt: 1, pzrts: 1, crs: 3, csb: 3, crsm: 3, crsmb: 3, prs: 4, psb: 4, prsm: 4, prsmb: 4, cma: 5, cmt: 6, cts: 6, cumt: 6, ctesi: 6, cmrt: 6, cmrts: 6, pzr: 7, pt: 1, sa: 2, ca: 3, pe: 4, cu: 5, ct: 6, pz: 7 }));
/** Bir harfi eksik, fazla, yanlış ya da yer değiştirmiş */
const oneOff = (a: string, b: string): boolean => {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [p, q] = [a.slice(i), b.slice(i)];
  return p.slice(1) === q || p === q.slice(1) || p.slice(1) === q.slice(1) || (p[0] === q[1] && p[1] === q[0] && p.slice(2) === q.slice(2));
};
/** Haftanın kaçıncı günü, gün değilse 0. sure: tam ad, satırın neresinde olursa olsun gündür. Kısaltma, "pazar" ve bir harfi yanlış "salı" ancak yerinden anlaşılır */
function dayIn(word: string): { day: number; sure: boolean } {
  const w = word.replace(/\./g, '').replace(/(?<=.{4})(?:l[ae]ri|y[ae]|d[ae])$/, '');
  const long = WEEK.findIndex(x => x === w || (x.length > 6 && w.length > 5 && oneOff(w, x))) + 1;
  if (long && long < 7) return { day: long, sure: true };
  // Salih ile Salim hocadır
  const near = (x: string) => x.startsWith(w) || (w[0] === x[0] && !/^sali[hm]$/.test(w) && oneOff(w, x));
  return { day: SHORT.get(w) ?? [7, 5, 1, 2, 3, 4, 6].find(d => w.length > 2 && near(WEEK[d - 1])) ?? 0, sure: false };
}

/** "akşam 7-9"un bölümü de saattendir. "3-4-5. ders" saat değildir */
const TIME = /(?:(sabah|oglen|ogleden sonra|aksam|gece)\s+)?(?:saat(?:leri?)?[\s:]*)?(?<![a-z\d]|\d-)(\d{1,2})(?:[.:](\d\d))?\s*[-–—]\s*(\d{1,2})(?:[.:](\d\d))?(?!\d|-\d|\. ?(?:ders|hafta|sinif|grup|sube))(?: arasi(?:nda)?)?/g;
const clock = (h: number, min = '00') => readTime(`${h}${min}`);
/** Bölümü yazılmayan 1-6 öğleden sonradır, gece ders olmaz: "1-3" 13:00-15:00; başına sıfır konan saat yazıldığı gibidir: "03:00". Başından küçük yazılan bitiş de öğleden sonradır: "11-1" */
function hoursOf([, part = '', h1, m1, h2, m2]: RegExpMatchArray): (string | null)[] {
  const [a, b] = [Number(h1), Number(h2)];
  const early = part === 'sabah' ? 0 : /aksam|gece/.test(part) ? 12 : 7;
  const from = clock(a && a < early && !h1.startsWith('0') ? a + 12 : a, m1);
  const to = clock(b, m2);
  return [from, from && to && to <= from && b < 12 ? clock(b + 12, m2) : to];
}
type Hours = { i: number; end: number; /** Anlamsızsa ya da hangisinin saat olduğu belli değilse boş */ from: string; to: string; /** Dakikası, "saat" ya da "akşam" sözü yazılı, ya da tablonun kutusunda yalnız duran aralık */ clear: boolean; /** Yediden sonra başlayan */ late: boolean };
const timesIn = (low: string): Hours[] =>
  [...low.matchAll(TIME)].map(m => {
    const [from, to] = hoursOf(m);
    const fine = from && to && from < to;
    const [i, end] = [m.index!, m.index! + m[0].length];
    const late = Number(m[2]) > 6;
    // Tabloda tek başına duran "1-2" ders numarası da olabilir
    const boxed = late && low.includes('\t') && /(?:^|\t)\s*$/.test(low.slice(0, i)) && /^\s*(?:\t|$)/.test(low.slice(end));
    return { i, end, from: fine ? from : '', to: fine ? to : '', clear: boxed || !!(m[1] || m[3] || m[5]) || m[0].startsWith('saat'), late };
  });
/** Satırın sözleri; "pazartesi günü" ve "pzt." birdir */
const wordsIn = (low: string) => [...low.matchAll(/([a-z]+(?:\.(?=tesi))?[a-z]*)\.?(?: ?gun(?:u|leri)?(?![a-z]))?/g)].map(m => ({ word: m[1], i: m.index!, end: m.index! + m[0].length }));
/** Gün olabilecek sözler. Yalın "sa" ancak satırın ya da kutunun başında gündür */
const dayWords = (low: string) => wordsIn(low).filter(m => dayIn(m.word).day && (m.word !== 'sa' || /(?:^|\t)\s*$/.test(low.slice(0, m.i))));
/**
 * Satırdaki saatler. "Matematik 1-2"deki aralık adındandır: saat olan, gününün yanında, dakikası yazılı, satırın başında ya da kendi kutusunda durandır.
 * İki aralıktan hangisinin saat olduğu belli değilse saat boştur, satır anlaşılmadı sayılır
 */
function hoursIn(low: string): Hours[] {
  const any = timesIn(low);
  const all = any.some(t => t.from) ? any.filter(t => t.from) : any.slice(0, 1);
  const free = (a: number, b: number) => a <= b && !/[a-z\d]/.test(low.slice(a, b));
  const days = dayWords(low);
  // "salı 10-12", "10-12 salı"
  const led = all.filter(t => days.some(d => free(d.end, t.i)));
  const tailed = all.filter(t => days.some(d => free(t.end, d.i)));
  const clear = all.filter(t => t.clear);
  const front = all.filter(t => free(0, t.i));
  const boxed = all.filter(t => /(?:[,;(]|\s[-–—])\s*$/.test(low.slice(0, t.i)) && /^\s*(?:$|[,;)]|[-–—]\s)/.test(low.slice(t.end)));
  let sure = led.length && led.length >= tailed.length ? led : tailed.length && [...clear, ...front].every(t => tailed.includes(t)) ? tailed : clear.length ? clear : tailed.length ? [] : front.length ? front : boxed.length === 1 ? boxed : all.length < 2 ? all : [];
  // Bitişi yazılmamış bir saat ("Fizik 1-2 salı 10.30") aralığın saat olmadığını söyler
  const rest = any.reduceRight((v, t) => `${v.slice(0, t.i)} ${v.slice(t.end)}`, low);
  if (/(?<![\d.:])(?:[01]?\d|2[0-3])[.:][0-5]\d(?![\d.:])/.test(rest) && !sure.some(t => t.clear || led.includes(t))) sure = [];
  if (!sure.length) return all.slice(0, 1).map(t => ({ ...t, from: '', to: '' }));
  return all.filter(t => sure.includes(t) || t.clear || (t.late && (/[,;]\s*$/.test(low.slice(0, t.i)) || sure.some(q => q !== t && free(q.end, t.i)))));
}
const timeIn = (low: string): Hours | undefined => hoursIn(low)[0];

const MINUTES = '(\\d{1,2})(?:[.:]|,(?!\\d\\d:))(\\d\\d)(?::\\d\\d)?';
const range = (gap: string, alone = '') => new RegExp(`(?<![\\p{L}\\d]${alone && `|\\d${alone}`})${MINUTES}${gap}${MINUTES}(?!\\d${alone && `|${alone}\\d`})(?:['’]?y[ae](?!\\p{L})(?: kadar)?)?`, 'gu');
/** "09:30/12:20", "9,30-12,20", "9.30'dan 12.20'ye kadar"; arasında çizgi hiç yoksa "9.30 12.20" */
const [JOINED, SPACED] = [range("\\s*(?:[-–—/~]\\s*|['’]?[dt][ae]n\\s+)"), range('[\\s;,]+', '\\s*[-–—]\\s*')];
/**
 * Satır okunmaya hazır: mesajın "[26.12 14:05] Ahmet:"i, madde işareti, yıldızı ve simgesi gider, saat aralığı tek biçime girer.
 * Bitişi yazılmayan "9.30 elektronik 3 saat" üç ders saatidir: 50 dakika ders, 10 dakika ara
 */
function tidy(raw: string): string {
  const v = raw
    .replace(/\s*(?:[\u2190-\u21ff\u2794-\u27be]|[-=]>)\s*/g, ' - ')
    .replace(/[\u200b-\u200f\ufe0f\u20e3*_~`]|[\u2300-\u2bff\u{1f000}-\u{1faff}]/gu, '')
    .replace(/^\s*\[?\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?,?\s+\d{1,2}[.:]\d\d(?::\d\d)?\]?\s*(?:-\s*)?[^:\d]{1,40}:/, '')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .replace(/^[^\p{L}\d(]+/u, '')
    .replace(/^\d{1,2}(?:\)\s*|\.\s+(?=\p{L}|\d{1,2}[.:]\d\d)|-\s+(?=\p{L}))(?!(?:[öo][ğg]r|s[ıi]n[ıi]f|[şs]ube|grup))/iu, '')
    .replace(/\p{L}{3,}(?=\d)/gu, w => (dayIn(plain(w)).day ? `${w} ` : w))
    .replace(JOINED, '$1:$2-$3:$4')
    .replace(/(?<![\p{L}\d])(\d{1,2})(\d\d)\s*[-–—]\s*(\d{1,2})(\d\d)(?!\d)/gu, '$1:$2-$3:$4')
    .trim();
  // Satırda başka aralık varsa yan yana iki sayı kredi de olabilir: 3.00 5.00
  const only = !timesIn(plain(v)).some(t => t.clear);
  const w = v.replace(SPACED, (all, a, b, c, d) => (only || (a > 6 && +c > +a && c < 24) ? `${a}:${b}-${c}:${d}` : all));
  const long = /\(?(?<![\d.:,–—-])(?<![–—-]\s)(\d) ?(?:ders )?sa(?:at)?(?:lik)?(?![a-z])\)?/.exec(plain(w));
  if (!long) return w;
  const less = `${w.slice(0, long.index)}\n${w.slice(long.index + long[0].length)}`;
  const at = timesIn(plain(less)).some(t => t.clear) ? null : /(?<![\p{L}\d])(\d{1,2})(?:[.:](\d\d)(?!\d)(?:['’]?[dt][ae](?!\p{L}))?|['’]?[dt][ae](?!\p{L}))/u.exec(less);
  if (!at) return less;
  const to = Number(at[1]) * 60 + Number(at[2] ?? 0) + Number(long[1]) * 60 - 10;
  return less.replace(at[0], `${at[1]}:${at[2] ?? '00'}-${Math.floor(to / 60)}:${String(to % 60).padStart(2, '0')}`);
}

/** Satırdaki gün: kaç tane yazıldıysa ("pazartesi ve çarşamba") ve kapladığı yer. null: bir gün adı artıyor, hangisi olduğu belli değil */
function daysIn(low: string, time?: Hours): { days: number[]; from: number; to: number; front: boolean } | null {
  const none = /[a-z\d]/;
  const hits = wordsIn(low).flatMap(({ word, i, end }) => {
    const { day, sure } = dayIn(word);
    const [before, after] = [low.slice(0, i), low.slice(end)];
    // "Pazar Araştırması" bir derstir
    if (!day || (word === 'pazar' && /^ (?:arastirma|ekonomi|analiz|strateji)/.test(after))) return [];
    const front = !none.test(before);
    const own = /(?:^|[\t\n,;(/:]|\s[-–—])\s*$/.test(before) && /^\s*(?:$|[\t\n,;)/:]|[-–—]\s)/.test(after);
    const left = !!time && end <= time.i && !none.test(low.slice(end, time.i));
    const right = !!time && i >= time.end && !none.test(low.slice(time.end, i));
    // "devre sa 9-11"deki "sa" saattir
    const tiny = word.length < 3 && !own && !(left && (front || word !== 'sa'));
    const rank = tiny ? 9 : sure ? 0 : front ? 1 : own ? 2 : left ? 3 : right ? 4 : !none.test(after) ? 5 : 9;
    return rank > 5 ? [] : [{ day, i, end, front, rank, firm: sure || own || left || !none.test(after) }];
  });
  if (!hits.length) return { days: [], from: 0, to: 0, front: false };
  const lead = hits.reduce((a, b) => (b.rank < a.rank ? b : a));
  const at = hits.indexOf(lead);
  const joined = (a: (typeof hits)[number], b: (typeof hits)[number]) => a.firm && b.firm && /^\s*(?:[,;/&+\t]|ve|ile)?\s*$/.test(low.slice(a.end, b.i));
  let [first, last] = [at, at];
  while (first && joined({ ...hits[first - 1], firm: true }, hits[first])) first--;
  while (last + 1 < hits.length && joined({ ...hits[last], firm: true }, hits[last + 1])) last++;
  if (hits.some((x, i) => x.firm && (i < first || i > last))) return null;
  const list = hits.slice(first, last + 1);
  return { days: [...new Set(list.map(x => x.day))], from: list[0].i, to: list.at(-1)!.end, front: list[0].front };
}

/** "B204", "A 101", "D-12", "B blok 204", "Amfi 2". Boşluklu tek harfte I, V ve X dersin numarasıdır: "Elektronik I 201" */
const ROOM = '(?:[a-z]-?\\d{2,4}[a-z]?|(?:[a-z]-? ?blok[ -]*|(?![ivx])[a-z] )\\d{2,4}|(?:(?:buyuk|kucuk|merkez) )?amfi(?:[ -]?[a-z\\d]{1,3})?|(?:derslik|sinif|salon)[ -]?[a-z]?-?\\d{1,3})';
const CELL = new RegExp(`^\\(?(?:${ROOM}|\\d{3,4})\\)?$`);
const TAIL = new RegExp(`[\\s,(](${ROOM})\\)?$`);
const HEAD = new RegExp(`^\\(?(${ROOM})\\)?(?=[\\s,])`);
/** Unvanıyla yazılan öğretim elemanı ve "Ahmet hoca" */
const TEACHER = new RegExp(`(?<![a-z])\\(?(?:(?:(?:prof|doc|yrd|ars|ogr|dr|uzm|okt|gor|uyesi)(?![a-z])\\.?\\s*)+[a-z][^\\t\\n,;()\\d]*?|[a-z]+ hoca)(?=\\s*(?:$|[)\\t\\n,;(]|[-–—]\\s)|\\s+(?:${ROOM}|[a-z]{0,3}-?\\d))\\)?`);
/** Günü ve saati çıkarılmış satırdan dersin adı ve yeri. Yalnız yer yazılıysa ad boştur */
function nameRoom(text: string): { name: string; room: string } {
  const who = TEACHER.exec(plain(text));
  const less = who && split(`${text.slice(0, who.index)}\n${text.slice(who.index + who[0].length)}`);
  // Hocadan başka söz yoksa ad odur
  return less?.name ? less : split(text);
}
function split(text: string): { name: string; room: string } {
  const v = text
    // Kredi: "(3+0)", tabloda tek başına duran küçük sayı. Tarih: 28.12.2026
    .replace(/\(?(?<![\d+])\d\+\d(?:\+\d)?(?![\d+])\)?|(?<=\t)\s*\d{1,2}(?:[.,]\d{1,2})?\s*(?=\t|$)|\(?(?<!\d)\d{1,2}[./]\d{1,2}[./]\d{2,4}(?!\d)\)?/g, '\n')
    .replace(/\(\s*\)/g, '\n')
    .replace(/[\s,;]*,[\s,;]*/g, ', ')
    .replace(/\s*[\t\n;][\s;]*/g, '\t')
    .replace(/ {2,}/g, ' ')
    .replace(/^[\s,:.–—/-]+|[\s,:–—/-]+$/g, '');
  const low = plain(v);
  const done = (name: string, room: string) => ({ name: /\p{L}/u.test(name) ? name.replace(/\s+/g, ' ').replace(/^[\s,:–—/-]+|[\s,:–—/-]+$/g, '').slice(0, 60).trim() : '', room: room.replace(/\s+/g, ' ').replace(/^[\s(]+|[\s)]+$/g, '').slice(0, 24).trim() });
  if (CELL.test(low)) return done('', v);
  const cells = v.split(/\t| [-–—] /);
  const at = cells.length > 1 ? cells.findLastIndex(c => CELL.test(plain(c.trim()))) : -1;
  if (at >= 0) return done(cells.filter((_, i) => i !== at).join(' '), cells[at]);
  // "Olasılık (Amfi 3)"
  const [, title, place] = /^(.+?)[\s,]*\(([^()]*\d[^()\s]*|[^()]*(?<![a-zçğıöşü])amfi[^()]*)\)$/i.exec(v) ?? [];
  // "Fizik 1-2"deki aralık derslik değildir
  const named = (x: string) => /^\d{1,2} ?[-–—] ?\d{1,2}$/.test(x.trim());
  if (title && !named(place)) return done(title, place);
  const comma = v.lastIndexOf(',');
  if (comma > 0 && !named(v.slice(comma + 1))) return CELL.test(low.slice(0, comma)) && !CELL.test(low.slice(comma + 2)) ? done(v.slice(comma + 1), v.slice(0, comma)) : done(v.slice(0, comma), v.slice(comma + 1));
  const tail = TAIL.exec(low);
  if (tail) return done(v.slice(0, tail.index), v.slice(tail.index + 1));
  // "Fizik 2"deki tek rakam derslik değil dersin adıdır
  const last = v.split(/\s/).at(-1)!;
  if (/\d/.test(last) && last.length > 1 && !named(last) && !named(last.replace(/[()]/g, '')) && v.length > last.length) return done(v.slice(0, -last.length), last);
  const head = HEAD.exec(low);
  return head ? done(v.slice(head[0].length), v.slice(0, head[0].length)) : done(v, '');
}

/** Bir satıra yazılmış birkaç ders: "pzt 9-11 devre, sal 10-12 olasılık", "elektronik 9-11 pazartesi, olasılık 10-12 salı" */
function pieces(line: string): string[] {
  const low = plain(line);
  const [days, times] = [dayWords(low), hoursIn(low)];
  const before = days.some(d => times.length && d.end <= times[0].i);
  const cuts = times.slice(1).map((t, k) => {
    const between = days.filter(d => d.i >= times[k].end && d.end <= t.i);
    if (between.length) return before ? between[0].i : between.at(-1)!.end;
    const gap = low.slice(times[k].end, t.i);
    return times[k].end + Math.max(gap.lastIndexOf(','), gap.lastIndexOf(';'), gap.lastIndexOf(' / ')) + 1 || t.i;
  });
  return [0, ...cuts].map((at, i, all) => line.slice(at, all[i + 1] ?? line.length).replace(/^[\s,;/]+|[\s,;/]+$/g, ''));
}

type Cell = { day: number; from: string; to: string };
/** Tablodaki "1-2" saat değil ders numarasıdır */
const SMALL = /^\s*[1-6] ?[-–—] ?\d{1,2}\s*$/;
/** Tablonun kutusu yalnız bir gün ya da yalnız bir saat aralığı mı */
const cellOf = (c: string): Cell => {
  // Uzun kutuda ad vardır; rakamsızı yalnız gün olabilir. Büyük tablo her harfte yeniden okunur
  if (c.length > 24 || !/\d/.test(c)) return { day: c.length > 24 ? 0 : dayIn(plain(c).replace(/[^a-z]/g, '')).day, from: '', to: '' };
  const low = plain(tidy(c));
  const t = timeIn(low);
  return { day: dayIn(low.replace(/[^a-z]/g, '')).day, from: '', to: '', ...(t && !SMALL.test(low) && !/[a-z]/.test(low.slice(0, t.i) + low.slice(t.end)) ? { from: t.from, to: t.to } : {}) };
};
const minutes = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
const NOISE = /^[\s\d./:()-]*(?:(?:ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik|dersleri?)[\s\d./:()-]*)*$/;

type Bit = { line: string; days: number[]; time?: Hours; name: string; room: string };
/** Satırdan gününü ve saatini çıkarır, gerisi ad ve yerdir */
function cut(line: string, on: { days: number[]; from: number; to: number }, time?: Hours): string {
  const spans = [...(on.days.length ? [[on.from, on.to]] : []), ...(time ? [[time.i, time.end]] : [])].sort((a, b) => b[0] - a[0]);
  return spans.reduce((v, [a, b]) => `${v.slice(0, a)}\n${v.slice(b)}`, line);
}
/** Satırda yalnız saat (ve günü) mü var */
function bare(raw = ''): boolean {
  const line = tidy(raw);
  const time = timeIn(plain(line));
  const on = time?.from ? daysIn(plain(line), time) : null;
  return !!on && !nameRoom(cut(line, on, time)).name;
}
/** Saat bir satırdan, ad ötekinden */
const lessonsOf = ({ days, time, room }: Bit, it: { name: string; room: string }): Read[] => days.map(day => ({ name: it.name, room: room || it.room, day, from: time!.from, to: time!.to }));
/** Alt alta kopyalanan kartlar; above: ad saatinin üstünde. Satırların hepsi bir düzene uymuyorsa (araya başlık girmiş, ad eksik) null: adlar bir kayarsa hepsi yanlış saate yazılırdı */
function pair(run: Bit[], above: boolean): Read[] | null {
  const made: Read[] = [];
  let [name, hour]: (Bit | null)[] = [null, null];
  let used = true;
  let last: Read[] = [];
  for (const x of run) {
    if (x.time ? (above ? !name : hour) : x.name ? (above ? !used : !hour) : false) return null;
    if (x.time && !above) hour = { ...x };
    else if (x.name && above) [name, used] = [{ ...x }, false];
    else if (x.time || x.name) {
      made.push(...(last = above ? lessonsOf(x, name!) : lessonsOf(hour!, x)));
      [hour, used] = [null, true];
    } else {
      const to = (above && !used ? [name!] : hour ? [hour] : last).filter(y => !y.room);
      if (!to.length) return null;
      to.forEach(y => (y.room = x.room));
    }
  }
  return used && !hour && made.length ? made : null;
}

/**
 * Yazılan ya da yapıştırılan program: "Pazartesi 09:30-11:20 Devre Analizi, B204". Günü başta, sonda ya da üstteki satırda tek başına olur; adı saatinin alt ya da üst satırında da durabilir.
 * Günleri sütun olan haftalık tablo da okunur. "Ara 9 Ocak - 7 Şubat" da bir satırdır.
 */
export function readLessons(raw: string, now = Date.now()): { found: Read[]; breaks: Break[]; lost: string[] } {
  const found: Read[] = [];
  const breaks: Break[] = [];
  const lost: string[] = [];
  /** Üstte tek başına duran ya da son satırın başındaki gün */
  let day = 0;
  /** O gün bir dersin satırındandı: alttaki satır da günüyle başlıyor olabilir */
  let led = false;
  let grid: Cell[] = [];
  /** Alt alta duran saatler, adlar ve derslikler */
  let run: Bit[] = [];
  const settle = () => {
    const made = pair(run, true) ?? pair(run, false);
    if (made) found.push(...made);
    else lost.push(...run.map(x => x.line));
    run = [];
  };
  const rows = raw.normalize('NFC').split(/\r?\n/).filter(x => /[\p{L}\d]/u.test(x));
  for (const [k, each] of rows.entries()) {
    const full = /\|.*\|/.test(each) ? each.replace(/^\s*\||\|\s*$/g, '').replace(/\|/g, '\t') : each;
    const cells = full.split('\t');
    if (cells.length > 2) {
      const own = cells.map(cellOf);
      const [days, times] = [own.filter(c => c.day).length, own.filter(c => c.from).length];
      if ((days > 1 && !times) || (times > 1 && !days && !cells.some(c => SMALL.test(c)))) {
        settle();
        [grid, day] = [own, 0];
        continue;
      }
      const at = grid.findIndex(c => c.day || c.from);
      const lead = cellOf(cells.slice(0, at).join(' '));
      // Birleşik kutular satırı kaydırır: kutu sayısı başlığınki değilse gün belli olmaz
      if (at > 0 && cells.length === grid.length && (grid[at].day ? lead.from : lead.day)) {
        cells.forEach((c, i) => {
          const it = nameRoom(c);
          if (!it.name || !(grid[i].day || grid[i].from)) return;
          const [on, h] = grid[i].day ? [grid[i].day, lead] : [lead.day, grid[i]];
          // Art arda iki saat tek derstir
          const was = found.findLast(x => x.day === on);
          const gap = was ? minutes(h.from) - minutes(was.to) : -1;
          if (was && was.name === it.name && was.room === it.room && gap >= 0 && gap <= 20) was.to = h.to;
          else found.push({ ...it, day: on, from: h.from, to: h.to });
        });
        continue;
      }
    }
    const rests = dayIn(/^[a-z.]*/.exec(plain(full.trim()))![0]).day ? null : readBreak(full.trim(), dayKey(now));
    if (rests) {
      settle();
      breaks.push(rests);
      continue;
    }
    const lines = pieces(tidy(full));
    const bits = lines.map((line): (Bit & { own: boolean; rest: string }) | null => {
      const low = plain(line);
      const time = timeIn(low);
      const on = daysIn(low, time);
      const own = !!on?.days.length;
      // "zpt 9-11 fizik": günün yerinde duran, tanınmayan kısa söz de gündür, hangisi olduğu bilinmez
      const odd = !own && led && !!time && /^(?!lab)[a-z]{2,4}\.?\s*$/.test(low.slice(0, time.i)) && /[a-z]/.test(low.slice(time.end));
      if (!on || own || odd) [day, led] = [!odd && on?.front && on.days.length === 1 ? on.days[0] : 0, !!time];
      if (!on || odd) return null;
      const rest = cut(line, on, time);
      return { ...nameRoom(rest), line: lines.length > 1 ? line : each.trim(), days: own ? on.days : day ? [day] : [], time, own, rest };
    });
    const [bit] = bits;
    // Kartın adı "Fizik 1-2" olabilir: saati yanındaki satırdadır
    if (bits.length < 2 && bit?.name && bit.time?.i && !bit.own && !bit.time.clear && !bit.time.late && ((run[0]?.time && run.at(-1)!.time) || bare(rows[k + 1]))) {
      run.push({ ...bit, ...nameRoom(tidy(full)), time: undefined });
      continue;
    }
    if (bits.length < 2 && bit && (!bit.time || (!bit.name && bit.time.from && bit.days.length))) {
      if (!bit.own || bit.time) run.push(bit);
      else {
        settle();
        if (!NOISE.test(plain(bit.rest))) lost.push(bit.line);
      }
      continue;
    }
    settle();
    bits.forEach((b, i) => {
      // "elektronik pzt 9-11, çar 13-15": ad öteki saatin de adıdır
      const it = b?.name ? b : (bits.slice(0, i).findLast(x => x?.name) ?? bits.slice(i).find(x => x?.name));
      if (b?.time?.from && b.days.length && it) found.push(...lessonsOf(b, it));
      else lost.push(b?.line ?? (lines.length > 1 ? lines[i] : each.trim()));
    });
  }
  settle();
  return { found, breaks, lost };
}
