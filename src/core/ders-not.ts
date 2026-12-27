import { comingLessons, examsOf, lessonPage, plain } from './ders';
import { addDays, timeOn, type Reminder } from './plan';
import { dayKey, fromKey, type Course, type Lesson, type Mark, type State } from './store';
import { DAYS, MONTHS } from './weather';

/**
 * Dersin kendi kâğıdı: finalden kaç lazım ve devamsızlık. Kayıt dersin adıyladır (`courses`): bir dersin haftada birkaç saati olur,
 * programdan silinip yeniden yazılan ders de notlarını bulur.
 */
const DAY = 86400000;
export const keyOf = (name: string) => name.trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');
const BLANK: Omit<Course, 'name'> = { marks: [], goal: 0, missed: [], must: 0 };
export const courseOf = (s: Pick<State, 'courses'>, name: string): Course => s.courses.find(c => keyOf(c.name) === keyOf(name)) ?? { name, ...BLANK };
/** Dersin kaydını değiştirir; içi boşalan kayıt tutulmaz */
export const setCourse = (name: string, to: (c: Course) => Course) => (s: State): State => {
  const next = to(courseOf(s, name));
  const full = next.marks.length || next.missed.length || next.goal || next.must;
  return { ...s, courses: [...s.courses.filter(c => keyOf(c.name) !== keyOf(name)), ...(full ? [next] : [])] };
};
/** Dersin adı her yerde birden değişir: programda, notlarında ve fotoğraf defterinde. Yeni adı taşıyan kayıt zaten varsa ikisi birleşir, hiçbir şey silinmez */
export const renameLesson = (old: string, name: string) => (s: State): State => {
  const to = <T extends { name: string }>(list: T[]) => list.map(x => (keyOf(x.name) === keyOf(old) ? { ...x, name } : x));
  const [a, b] = [courseOf(s, old), courseOf(s, name)];
  const both: Course = { name, marks: bothMarks(b.marks, a.marks), goal: b.goal || a.goal, missed: [...new Set([...b.missed, ...a.missed])], must: b.must || a.must };
  const courses = keyOf(old) === keyOf(name) ? to(s.courses) : setCourse(name, () => both)(setCourse(old, c => ({ ...c, ...BLANK }))(s)).courses;
  return { ...s, lessons: to(s.lessons), boards: to(s.boards), courses };
};
/** Programdaki aynı adlı saatler */
export const slotsOf = (s: Pick<State, 'lessons'>, name: string) => s.lessons.filter(x => keyOf(x.name) === keyOf(name));

// ---- Finalden kaç
export type Part = { name: string; weight: number; got: number | null };
const num = (v: string) => Number(v.replace(',', '.'));
/** Bunların önündeki yalın sayı da adındandır: "2 vize 70" */
const KINDS = 'vize|quiz|ödev|odev|lab|proje|sunum|rapor|deney';
const ORDER = ['birinci|ilk', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci'];
/** Numarası (1. vize, II. vize, ikinci vize), adı, arkasındaki numarası (vize 1), notu, kaç üzerinden olduğu, ağırlığı */
const MARK = new RegExp(`(?<![\\p{L}\\d])(?:(?:(\\d{1,2})\\s?[.)]|([ıi]{1,3})\\.)\\s*|(?:(\\d)|([ıi]{1,3})|(${ORDER.join('|')}))\\s+(?=${KINDS}))?(?:(${KINDS})(?:[ıi]?m|s?[ıi]|[dt][ae]n)?(?!\\p{L})(?:\\s+(?:not|sınav|puan)\\p{L}*)?|(\\p{L}+))(\\s?\\d(?=\\s*[:=]|\\s+\\d))?(?:\\s*[:=]\\s*|\\s+(?:[-–—]\\s*)?)(\\d{1,3}(?:[.,]\\d+)?)(?!\\d)(?:\\s*\\/\\s*(\\d{1,3}))?(?:\\s*\\(?(?:(?:%|yüzde)\\s*(\\d{1,2})|(\\d{1,2})\\s*%)\\)?)?`, 'gu');
/** "1. vize", "vize 1" ve "vize1" aynı nottur, "ödev" ile "odev" de; "vize" ile "2. vize" ayrı */
const keyOfMark = (name: string) => plain(name).replace(/[\s.]/g, '').replace(/^(\d+)(.*)$/, '$2$1');
/** Yazılan notlar ve okunamayan sözler: "vize 45", "1. vize 60 2. vize 70", "vize:45", "vize 45 %40, ödev 80 %10", "vize1 50 vize2 60", "vize 19/50". Ağırlığı söylenmeyen 0 taşır. Anlaşılmadıysa boş */
export function scanMarks(raw: string): { marks: Mark[]; lost: string } {
  const low = raw.toLocaleLowerCase('tr').replace(/(\d{2,3})\s*üzerinden\s*(\d{1,3}(?:[.,]\d+)?)/g, '$2/$1').replace(/(\d)\s*\(?(\d{2,3})\s*üzerinden\)?/g, '$1/$2');
  const all = [...low.matchAll(MARK)].map(m => {
    const [, dotted, roman, bare, i, order, kind, word, tail = '', got, of, share, after] = m;
    const nth = dotted ?? bare ?? (roman ?? i)?.length ?? (order ? ORDER.findIndex(x => x.split('|').includes(order)) + 1 : '');
    return { name: `${nth && `${nth}. `}${kind ?? word}${tail}`.slice(0, 16).trim(), got: Math.round((num(got) / (of ? num(of) : 100)) * 1000) / 10, weight: num(share ?? after ?? '0') };
  });
  // Finalin kendisi yazılmaz: sorulan odur
  if (all.some(x => !(x.got >= 0 && x.got <= 100) || /(^|\s)(final|büt)/.test(x.name))) return { marks: [], lost: raw.trim() };
  // "vize 60 vize 70" iki vizedir
  const twins = (name: string) => all.filter(x => x.name === name).length > 1 && !/\d/.test(name);
  const marks = all.map((x, i) => (twins(x.name) ? { ...x, name: `${all.slice(0, i + 1).filter(y => y.name === x.name).length}. ${x.name}` } : x));
  const lost = low.replace(MARK, '\n').split('\n').map(x => x.replace(/^[\s,;.:)(-]+|[\s,;.:(-]+$/g, '')).filter(x => new RegExp(`\\d|%|${KINDS}|sınav|final`).test(x));
  return { marks, lost: lost.join(', ') };
}
export const readMarks = (raw: string): Mark[] => scanMarks(raw).marks;
/** Notlar ağırlıklarıyla ve en sonda final: söylenmeyenler yüzde 40'ı paylaşır, kalanı finalindir. Ağırlıklar 100'ü doldurduysa null */
export function spread(marks: Mark[]): Part[] | null {
  if (!marks.length) return null;
  const said = marks.reduce((q, x) => q + x.weight, 0);
  const mute = marks.filter(x => !x.weight).length;
  const parts = marks.map(x => ({ name: x.name, got: x.got, weight: x.weight || Math.max(5, 40 - said) / mute }));
  const mids = parts.reduce((q, x) => q + x.weight, 0);
  return mids >= 100 ? null : [...parts, { name: 'final', got: null, weight: 100 - mids }];
}
/** Yeni yazılan aynı adlı notun yerine geçer */
export const withMarks = (old: Mark[], add: Mark[]) => [...old.filter(x => !add.some(y => keyOfMark(y.name) === keyOfMark(x.name))), ...add];
/** Birleşen iki dersin notları: aynı adı taşıyan iki ayrı not da kalır, ikincisi numara alır. Ağırlıkları finale yer bırakmıyorsa ağırlıklar düşer, notlar değil */
function bothMarks(mine: Mark[], other: Mark[]): Mark[] {
  const [first, last]: [Mark[], Mark[]] = [[], []];
  const has = (name: string) => [...first, ...mine, ...last].find(y => keyOfMark(y.name) === keyOfMark(name));
  for (const x of other) {
    const twin = has(x.name);
    let name = x.name;
    for (let i = 2; has(name); i++) name = `${i}. ${x.name.replace(/[\d.]/g, '').trim()}`;
    if (!twin) first.push(x);
    else if (twin.got !== x.got) last.push({ ...x, name });
  }
  const all = [...first, ...mine, ...last];
  return !all.length || spread(all) ? all : all.map(x => ({ ...x, weight: 0 }));
}
/** İstenen ortalama için finalden gereken; 100'ü geçerse yetişmez */
export function needed(parts: Part[], want: number): number {
  const f = parts.find(x => x.got === null)!;
  const have = parts.reduce((q, x) => q + (x.got ?? 0) * x.weight, 0);
  return Math.max(0, Math.ceil((want * 100 - have) / f.weight - 1e-9));
}
export const averageOf = (parts: Part[], final: number) => parts.reduce((q, x) => q + (x.got ?? final) * x.weight, 0) / 100;
export type Letter = { name: string; from: number };
/** "AA 90 BA 85 BB 80…": harfler ve en düşük ortalamaları, yüksekten düşüğe. Okulun kendi satırıdır, hazır bir çizelge yoktur */
export const readLetters = (raw: string): Letter[] => [...raw.toUpperCase().matchAll(/(?<![A-ZÇĞİÖŞÜ])([A-F]{2}|[A-F][+-]?)\s*[:=]?\s*(\d{1,3})(?!\d)/g)].map(m => ({ name: m[1], from: +m[2] })).filter(x => x.from <= 100).sort((a, b) => b.from - a.from);
export const letterAt = (letters: Letter[], average: number) => letters.find(l => average >= l.from - 1e-9)?.name ?? '';
/** Virgüllü ortalama: 70,8 */
export const tr = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

export type Flag = { name: string; /** Ortalama */ from: number; /** Finalden gereken */ at: number };
/**
 * Kâğıdın bildiği her şey. need: geçmek için finalden gereken (100'den büyükse yetişmez, 0 ise geçti bile); target: hedef için gereken;
 * flags: yokuştaki bayraklar, alçaktan yükseğe
 */
export function outlook(marks: Mark[], school: State['school'], goal: number) {
  const parts = spread(marks);
  if (!parts || !school.pass) return null;
  const letters = readLetters(school.letters);
  const want = goal > school.pass ? goal : school.pass;
  // Harf olmayan geçme notu ve hedef de bayraktır: geçmenin adı boş, hedefinki "hedef"
  const all = [...letters, ...[{ name: '', from: school.pass }, { name: 'hedef', from: want }].filter((x, i, own) => !letters.some(l => l.from === x.from) && own.findIndex(y => y.from === x.from) === i)];
  const flags: Flag[] = all.map(x => ({ ...x, at: needed(parts, x.from) })).filter(x => x.at > 0 && x.at <= 100).sort((a, b) => a.at - b.at);
  const need = needed(parts, school.pass);
  return { parts, letters, flags, need, want, target: Math.min(100, needed(parts, want)), high: averageOf(parts, 100) };
}
/** Sınavın altına ve bildirime yazılan: "Geçmek için 70", hedef varsa "CC için 87". Not yazılmadıysa boş */
export function needLine(s: Pick<State, 'courses' | 'school'>, name: string, both = false): string {
  const c = courseOf(s, name);
  const o = outlook(c.marks, s.school, c.goal);
  if (!o) return '';
  if (o.need > 100) return `100 alsan ortalaman ${tr(o.high)}`;
  const pass = o.need ? `Geçmek için ${o.need}` : 'Geçtin bile';
  const far = needed(o.parts, o.want);
  if (o.want === s.school.pass || far > 100) return pass;
  const letter = letterAt(o.letters, o.want);
  return both ? `${pass}, ${letter || `ortalama ${tr(o.want)}`} için ${far}` : `${letter || `Ortalama ${tr(o.want)}`} için ${far}`;
}

/** Yan yana gelen yazılar üst üste binmesin: her birinin katı (0 en üst). xs soldan sağa sıralı */
export function levels(xs: number[], gap: number): number[] {
  const last: number[] = [];
  return xs.map(x => {
    let at = last.findIndex(v => x - v >= gap);
    if (at < 0) at = last.length;
    last[at] = x;
    return at;
  });
}

// ---- Kutunun anladıkları
export type Said = { marks: Mark[]; /** Okunamayan */ lost?: string } | { letters: string } | { pass: number } | { term: string } | { must: number } | null;
/** Kâğıttaki tek kutu: not, okulun harf satırı, "geçme 60", "dönem 28 Eylül - 8 Ocak", "devam %80". asking: geçme notu soruluyor, yalın sayı odur */
export function readBox(raw: string, now: number, asking = false): Said {
  const text = raw.trim();
  const low = text.toLocaleLowerCase('tr');
  const bare = /^%?\s*(\d{1,3})$/.exec(low);
  const pass = /^(?:geçme|gecme|baraj|geçer)\D*(\d{1,3})$/.exec(low) ?? (asking ? bare : null);
  if (pass) return +pass[1] >= 1 && +pass[1] <= 100 ? { pass: +pass[1] } : null;
  const must = /^devam\D*(\d{1,3})$/.exec(low);
  if (must) return +must[1] >= 1 && +must[1] <= 100 ? { must: +must[1] / 100 } : null;
  if (/^d[öo]nem/.test(low)) return termOf(now, text).typed ? { term: text } : null;
  const letters = readLetters(text);
  if (letters.length > 1 && letters.length * 2 >= text.split(/[\s,;:=]+/).filter(Boolean).length - 1) return { letters: letters.map(l => `${l.name} ${l.from}`).join(' ') };
  const { marks, lost } = scanMarks(text);
  return marks.length ? { marks, ...(lost ? { lost } : {}) } : null;
}

// ---- Devamsızlık
/** 13:30–15:20 iki ders saatidir: 50 dakika ders, 10 dakika ara */
export const hoursOf = (x: Pick<Lesson, 'from' | 'to'>) => Math.max(1, Math.round((timeOn('2027-01-04', x.to) - timeOn('2027-01-04', x.from) + 10 * 60000) / 3600000));
/** Laboratuvar ve uygulama yüzde 80, ötekiler yüzde 70 devam ister */
export const mustOf = (name: string) => (/(^|\s)(lab|laboratuvar|uygulama|atölye)/.test(name.toLocaleLowerCase('tr')) ? 0.8 : 0.7);
const MONTH = MONTHS.map(m => m.toLocaleLowerCase('tr'));
/** gün ve ayın, verilen ana en yakın yılı */
const near = (day: number, month: number, now: number) => [-1, 0, 1].map(d => new Date(new Date(now).getFullYear() + d, month, day).getTime()).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
/** Ayın n'inci pazartesisi; n eksiyse sondan */
const monday = (year: number, month: number, n: number) => {
  const days = Array.from({ length: 31 }, (_, i) => new Date(year, month, i + 1)).filter(d => d.getMonth() === month && d.getDay() === 1);
  return days.at(n > 0 ? n - 1 : n)!.getTime();
};
/** 28 Eylül, 28 eyl, 28.09, 28.09.2026 */
const DATE = '(\\d{1,2})(?:\\s?[./]\\s?(\\d{1,2})|\\s+(\\p{L}{3,}))(?:[\\s./]+20\\d\\d)?';
const TERM = new RegExp(`${DATE}\\s*[-–—]\\s*${DATE}`, 'u');
const monthOf = (number?: string, name?: string) => (name ? MONTH.findIndex(x => plain(x).startsWith(plain(name))) : Number(number) - 1);
/**
 * Dönemin ilk pazartesisi ve hafta sayısı. Yazıldıysa ("Dönem 28 Eylül - 8 Ocak") odur; yoksa tahmin: eylülün son, şubatın ikinci pazartesisi, 14 hafta.
 * Yazılan dönem bitince, yenisinin tahmini başlayana dek durur, sonra tahmine dönülür. Tahmin yalnız noktaları dizer, hiçbir dersi saklamaz
 */
export function termOf(now: number, typed: string): { from: string; weeks: number; typed: boolean } {
  const year = new Date(now).getFullYear();
  const guess = [monday(year, 8, -1), monday(year, 1, 2), monday(year - 1, 8, -1)].find(at => at <= now)!;
  const m = TERM.exec(typed.toLocaleLowerCase('tr'));
  const [a, b] = m ? [monthOf(m[2], m[3]), monthOf(m[5], m[6])] : [-1, -1];
  if (m && a >= 0 && b >= 0 && a < 12 && b < 12) {
    const start = near(+m[1], a, now);
    const first = new Date(start);
    const stop = [0, 1].map(d => new Date(first.getFullYear() + d, b, +m[4]).getTime()).find(at => at > start)!;
    // Haftanın pazartesisine çekilir
    const from = addDays(dayKey(start), -((first.getDay() || 7) - 1));
    if (start > now ? start - now < 60 * DAY : guess <= stop) return { from, weeks: Math.min(20, Math.max(1, Math.ceil((stop - fromKey(from).getTime() + DAY) / (7 * DAY)))), typed: true };
  }
  return { from: dayKey(guess), weeks: 14, typed: false };
}
export type Session = { key: string; at: number; week: number; slot: Lesson };
/** Dersin dönemdeki bütün günleri, saatiyle: "2026-10-02 09:30" */
export const sessionsOf = (own: Lesson[], term: { from: string; weeks: number }): Session[] =>
  own.flatMap(slot => Array.from({ length: term.weeks }, (_, week) => {
    const day = addDays(term.from, week * 7 + slot.day - 1);
    return { key: `${day} ${slot.from}`, at: timeOn(day, slot.from), week, slot };
  }));
/** Dönem boyunca kaçırılabilecek saat, kaçırılan ve en uzun dersi kaç kez daha kaçırabileceği (times) */
export function absence(own: Lesson[], missed: string[], weeks: number, must: number) {
  const all = own.reduce((q, x) => q + hoursOf(x), 0) * weeks;
  // "En az yüzde 70 devam": kalan hak aşağı yuvarlanır. 1e-9: 0,3 × 40 ikilik sistemde 12'nin altına düşer
  const allowed = Math.floor(all * (1 - must) + 1e-9);
  const gone = missed.reduce((q, key) => {
    const [day, from] = key.split(' ');
    const x = own.find(v => v.from === from && v.day === (fromKey(day).getDay() || 7));
    return q + (x ? hoursOf(x) : 0);
  }, 0);
  const next = Math.max(1, ...own.map(hoursOf));
  return { all, allowed, gone, left: allowed - gone, times: Math.max(0, Math.floor((allowed - gone) / next)) };
}
export const toggleMissed = (name: string, key: string) => setCourse(name, c => ({ ...c, missed: c.missed.includes(key) ? c.missed.filter(k => k !== key) : [...c.missed, key].sort().slice(-200) }));
/** Dersin devamsızlığı, bu dönem için */
export function absenceOf(s: Pick<State, 'courses' | 'lessons' | 'school'>, name: string, now: number) {
  const own = slotsOf(s, name);
  const c = courseOf(s, name);
  const term = termOf(now, s.school.term);
  const sessions = sessionsOf(own, term);
  const missed = c.missed.filter(k => sessions.some(x => x.key === k));
  const must = c.must || mustOf(name);
  return { own, term, sessions, missed, must, ...absence(own, missed, term.weeks, must) };
}
/** Gitmediği olan derste son hak: "son hakkın" (bir kez daha kaçırabilir) ya da "hakkın kalmadı". Yoksa boş; widget ve bildirim yalnız bunu söyler */
export function lastRight(s: Pick<State, 'courses' | 'lessons' | 'school'>, name: string, now: number): string {
  if (!courseOf(s, name).missed.length) return '';
  const a = absenceOf(s, name, now);
  return !a.gone || a.times > 1 ? '' : a.times ? 'son hakkın' : 'hakkın kalmadı';
}
/** 4'ü, 6'sı, 10'u: sayıya gelen iyelik eki */
export function its(n: number): string {
  const ones = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10];
  const tens = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][Math.floor(n / 10) % 10];
  return `${n}'${n === 0 ? 'ı' : ones || tens || 'ü'}`;
}
/** "Cuma 09:30, B204"; birkaç saati varsa hepsi */
export const whenLine = (own: Lesson[]) => own.map(x => `${DAYS[x.day % 7]} ${x.from}${x.room ? `, ${x.room}` : ''}`).join(' · ');

/** Sınavın adında geçen ders: "Devre Analizi finali" → "Devre Analizi". Uzun ad önce denenir */
export const lessonIn = (s: Pick<State, 'lessons'>, text: string) => [...new Set(s.lessons.map(x => x.name))].sort((a, b) => b.length - a.length).find(name => keyOf(text).includes(keyOf(name))) ?? '';
/** Sınavın altına yazılan söz; dersi bulunamadıysa ya da notu yazılmadıysa boş */
export const examNeed = (s: Pick<State, 'lessons' | 'courses' | 'school'>, text: string, both = false) => {
  const name = lessonIn(s, text);
  return name ? needLine(s, name, both) : '';
};

/**
 * 8: notu yazılmış dersin sınavından önceki akşam, finalden gereken. 9: son hakta, dersten bir saat önce.
 * İkisi de önümüzdeki hafta içindeki ilk öyle sınav ve ders içindir
 */
export function courseReminders(s: State, now: number): Reminder[] {
  const exam = examsOf(s, now).map(x => ({ x, at: timeOn(addDays(dayKey(x.start), -1), '20:00'), line: examNeed(s, x.name, true) })).find(v => v.at > now && v.line);
  const eve: Reminder[] = exam ? [{ id: 8, at: exam.at, title: `Yarın ${exam.x.from ? `${exam.x.from} ` : ''}${exam.x.name}`, body: `${exam.line}.`, uri: `panom:/${lessonPage(lessonIn(s, exam.x.name))}` }] : [];
  // Tatilde ve arada ders yoktur (comingLessons): bildirim de yoktur
  const soon = comingLessons(s, now)
    .map(x => ({ x, at: x.start - 3600000 }))
    .filter(v => v.at > now)
    .find(v => lastRight(s, v.x.name, v.at));
  return [...eve, ...(soon ? [{ id: 9, at: soon.at, title: `${soon.x.from} ${soon.x.name}`, body: `Kaçırma, ${lastRight(s, soon.x.name, soon.at)}.${soon.x.room ? ` ${soon.x.room}` : ''}`, uri: `panom:/${lessonPage(soon.x.name)}` }] : [])];
}
