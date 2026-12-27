import { bellOf, comesFrom, partOfDay } from './istasyon';
import { clearDone, dayKey, flightOf, fromKey, moodDay, type Goal, type Repeat, type State, type Todo } from './store';
import { meteorBell } from './goktasi';
import { snowBell } from './kar';
import { EXAM_OVER, isExam, isShow, isTest, nameOf } from './ders';
import { courseReminders } from './ders-not';
import { packReminders } from './piller';
import { cityOf } from './ucus';
import { DAYS, MONTHS, clockAt, clockOf } from './weather';

const pad = (v: number) => String(v).padStart(2, '0');
/** Sıradaki dakikanın başına kalan süre. Biraz payı vardır: erken çalan saat aynı dakikada bir daha çalmasın */
export const toMinute = (now: number): number => 60000 - (now % 60000) + 40;

// ---- Tarih ve saat yazımı
/** Olmayan bir günse null */
export const readDate = (value: string): Date | null => {
  const [d, m, y] = value.split('.').map(Number);
  const at = new Date(y, m - 1, d);
  return !y || y < 1900 || y > 2200 || at.getDate() !== d || at.getMonth() !== m - 1 ? null : at;
};
export const writeDate = (key: string) => key.split('-').reverse().join('.');
/** Yazarken SS:DD biçimine sokar */
export const maskTime = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};
/** "9", "930", "09:30" kabul edilir. Olmayan saatse null */
export const readTime = (value: string): string | null => {
  const d = value.replace(/\D/g, '');
  if (!d || d.length > 4) return null;
  const [h, m] = d.length <= 2 ? [Number(d), 0] : [Number(d.slice(0, -2)), Number(d.slice(-2))];
  return h > 23 || m > 59 ? null : `${pad(h)}:${pad(m)}`;
};
export const addDays = (key: string, by: number) => {
  const d = fromKey(key);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + by, 12).getTime());
};
/** Hafta içi işi hafta sonu başlamaz: cumartesi ve pazar pazartesiye geçer */
export const workday = (key: string): string => ([0, 6].includes(fromKey(key).getDay()) ? workday(addDays(key, 1)) : key);
/** Bugün, yarın, dün; yoksa ya da today boşsa "24 Aralık Perşembe" */
export function dayName(key: string, today: string): string {
  if (today && key === today) return 'Bugün';
  if (today && key === addDays(today, 1)) return 'Yarın';
  if (today && key === addDays(today, -1)) return 'Dün';
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`;
}
/** "Yarın, 28 Aralık Pazartesi ve 30 Aralık Çarşamba" */
export const dayNames = (keys: string[], today: string) => keys.map(k => dayName(k, today)).join(', ').replace(/, ([^,]*)$/, ' ve $1');

/** dayName ve dayNames için bugün. Gece yarısından beşe kadar boş: daha yatmamış olana "yarın" uyanacağı gündür, takvimdeki değil; o saatlerde tarih yazar */
export const todayAt = (now: number) => (moodDay(now) === dayKey(now) ? dayKey(now) : '');
/** Takvimdeki yarın: "Yarın", gece yarısından beşe kadar günün adı */
export const nextName = (now: number) => (todayAt(now) ? 'Yarın' : DAYS[(new Date(now).getDay() + 1) % 7]);

// ---- Tekrar
export const REPEATS: { id: Repeat | ''; name: string }[] = [
  { id: '', name: 'Bir kez' },
  { id: 'gun', name: 'Her gün' },
  { id: 'haftaici', name: 'Hafta içi' },
  { id: 'hafta', name: 'Her hafta' },
  { id: 'ay', name: 'Her ay' },
];
/** İş o gün yapılacak mı. Tarihsiz iş yalnızca bugünündür. */
export function occursOn(t: Todo, key: string, today: string): boolean {
  if (!t.day) return key === today;
  if (!t.repeat) return key === t.day;
  if (key < t.day) return false;
  const [d, first] = [fromKey(key), fromKey(t.start ?? t.day)];
  if (t.repeat === 'gun') return true;
  if (t.repeat === 'haftaici') return d.getDay() > 0 && d.getDay() < 6;
  if (t.repeat === 'hafta') return d.getDay() === first.getDay();
  // Ayın 31'i her ayda yok: o ay son güne düşer
  return d.getDate() === Math.min(first.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
}
/** Bugüne kadarki son tekrar günü. Yapılmamış eski tekrarlar birikmez, en yenisi kalır. */
function lastTurn(t: Todo, today: string): string {
  for (let i = 0, key = today; i < 31 && key > t.day!; i++, key = addDays(key, -1)) if (occursOn(t, key, today)) return key;
  return t.day!;
}
/** Yeni günü gelen tekrarlı işler yeniden açılır */
export const rollTodos = (now = Date.now()) => (s: State): State => {
  const today = dayKey(now);
  let moved = false;
  const todos = s.todos.map(t => {
    if (!t.repeat || !t.day || t.day === today) return t;
    if (t.day > today) {
      // İleri kaçmış saatle açılan tekrar: başladığı günden sonraya açıldıysa bugüne kadarki son gününe döner. Kendisinin ileri bir günde başlattığı iş (day, start ile aynı) yerinde kalır
      if (!t.start || t.start >= t.day) return t;
      const day = t.start > today ? t.start : lastTurn({ ...t, day: t.start }, today);
      moved = true;
      const { was, ...rest } = t;
      return was?.day === day ? { ...rest, day, done: was.done, did: was.did } : { ...rest, day, done: false, did: undefined };
    }
    const day = lastTurn(t, today);
    if (day === t.day) return t;
    moved = true;
    return { ...t, day, done: false, did: undefined, was: { day: t.day, done: t.done, did: t.did } };
  });
  return moved ? { ...s, todos } : s;
};

/** Bittiği gün; eski kayıtta yazmıyorsa işin günü, o da yoksa bilinmez */
const endOf = (t: Todo) => t.did ?? t.day ?? '';
/** Konser ve sınav gününde olur biter: gecikmiş sayılmaz, topluca yarına geçmez */
const passes = (t: Todo) => !!t.day && !!t.text && isShow(t.text);
/** Saati de yazılmışsa ertesi gün listeden çekilir, öncekilerin arasında durur. Saatsizi işaretlenene kadar kalır: "sınav kalemi" gibi bir iş görünmeden gitmesin */
const over = (t: Todo, today: string) => !t.done && !t.repeat && !!t.time && passes(t) && t.day! < today;
/** Başlamış sınav ve konser işaretlenmese de sıradaki iş değildir; saati yazılmamış sınav altıda bitmiş sayılır */
export const begun = (t: Todo, now: number): boolean => !!t.day && timeOn(t.day, t.time ?? EXAM_OVER) <= now && !!t.text && (t.time ? isShow(t.text) : isTest(t.text));
/** Bugünün işleri: tarihsizler, bugünküler, gecikenler ve bugün bitenler, günü ileride olan da. Önceki gün biten sayılmaz, gün sıfırdan başlar. Saatliler saatine göre önce gelir. */
export const todayTodos = (s: State, now: number): Todo[] => {
  const today = dayKey(now);
  return s.todos.filter(t => (t.done ? endOf(t) === today : !t.day || (t.day <= today && !over(t, today)))).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
};
/** Önceki günlerde bitenler ve olup geçenler, son biten önde */
export const oldTodos = (s: State, now: number): Todo[] => {
  const today = dayKey(now);
  return s.todos.filter(t => (t.done ? endOf(t) !== today : over(t, today))).sort((a, b) => endOf(b).localeCompare(endOf(a)));
};
/** Bitenleri ve olup geçenleri siler; olup geçen bitmiş sayılır, takvimdeki kaydı durur */
export const clearPast = (s: State): State => {
  const today = dayKey(Date.now());
  return clearDone(s.todos.some(t => over(t, today)) ? { ...s, todos: s.todos.map(t => (over(t, today) ? { ...t, done: true, did: t.day } : t)) } : s);
};
export const todosOn = (s: State, key: string, now: number): Todo[] =>
  key === dayKey(now) ? todayTodos(s, now) : s.todos.filter(t => t.day && occursOn(t, key, dayKey(now))).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
/** Günün satırları saat sırasıyla, dersler, takvim ve işler bir arada: tüm gün ve dünden süren en üstte, saatsiz iş en altta. Aynı saatte iş önce gelir */
export const inHours = <E extends { begin: number; allDay: boolean }>(todos: Todo[], events: E[], day: string): { at: string; todo?: Todo; event?: E }[] =>
  [...todos.map(todo => ({ at: todo.time ?? '99', todo })), ...events.map(event => ({ at: event.allDay || event.begin < fromKey(day).getTime() ? '' : clockOf(event.begin), event }))].sort((a, b) => a.at.localeCompare(b.at));
/** Akşam sekizden sonra yarına kalabilecekler: bugünün bitmemişleri. Tekrarlı iş yarın kendiliğinden gelir, saati daha gelmemiş iş bu akşam yapılacaktır */
export const leftovers = (s: State, now: number): Todo[] =>
  new Date(now).getHours() < 20 ? [] : todayTodos(s, now).filter(t => !t.done && !t.repeat && !passes(t) && !(t.day && t.time && timeOn(t.day, t.time) > now));
/** İş yarına geçebilir mi: bugünün, gecikmiş ya da tarihsiz. İleri tarihli iş öne çekilmez, tekrarlı iş yarın kendiliğinden gelir */
export const canWait = (t: Pick<Todo, 'done' | 'repeat' | 'day'>, today: string) => !t.done && !t.repeat && (t.day ?? today) <= today;
export const isLate = (t: Todo, now: number) => !t.done && !!t.day && t.day < dayKey(now) && !passes(t);
export const timeOn = (key: string, time: string) => {
  const d = fromKey(key);
  const [h, m] = time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
};

/** Günü seçilmemiş saatli ya da tekrarlı iş bugün başlar, saati geçtiyse yarın */
export const firstDay = (now: number, time: string | null, repeat: Repeat | ''): string => {
  const today = dayKey(now);
  const day = time && timeOn(today, time) <= now ? addDays(today, 1) : today;
  return repeat === 'haftaici' ? workday(day) : day;
};
/** Kutuda Hatırlat açık mı gelsin: saati yokken bilerek kapatılmış olamaz, sonradan eklenen saat yeni işteki gibi hatırlatılır */
export const ringsAt = (t?: Todo): boolean => !t?.time || !!t.remind;
/** Kutularda, açıldığı andakinden başka ve boş olmayan bir yazı var mı */
export const unsaved = (first: string[], now: string[]): boolean => now.some((x, i) => x !== first[i]) && now.some(x => !!x.trim());

/** Satırlar son dokunuştan sonra bu kadar yerinde durur */
const STILL = 1200;
/** Dokunurken yer değiştirmeyen sıra: ilk dokunuştaki hâlini verir, eller durunca (settle) ya da key değişince yenisini */
export function stiller<T>(settle: () => void, ms = STILL) {
  let held: { value: T; key: string } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    read: (value: T, key: string): T => (held?.key === key ? held.value : value),
    /** wait: parmak daha kalkmadıysa ondan uzun */
    touch: (value: T, key: string, wait = ms) => {
      if (held?.key !== key) held = { value, key };
      clearTimeout(timer);
      timer = setTimeout(() => {
        held = null;
        settle();
      }, wait);
    },
    stop: () => clearTimeout(timer),
  };
}

/** Satır sağa bu kadar itilince bırakılabilir */
export const FAR = 120;
/** Bırakılan satır yarına gider mi: yeterince itildiyse ya da hızla savrulduysa. Son anda geri çekilen gitmez. speed: saniyede kaç piksel */
export const flies = (way: number, speed: number): boolean => {
  'worklet';
  return way > 24 && way + speed * 0.18 > FAR;
};

/**
 * Saati yazılı ve zili açık sınavın iki haberi. 20: önceki akşam 20:00'de, 21: başlamasına bir saat kala. Bir günde birkaç sınav varsa yalnız ilki içindir.
 * Kimlikler tek olduğundan ikisi de sıradaki gün içindir, o geçince ertesi günün sınavınınki kurulur
 */
function examReminders(s: State, now: number): Reminder[] {
  const all = s.todos.filter(t => t.remind && !t.repeat && t.day && t.time && isExam(t.text)).map(t => ({ t, at: timeOn(t.day!, t.time!) })).sort((a, b) => a.at - b.at);
  const first = all.filter((x, i) => all.findIndex(y => y.t.day === x.t.day) === i && !x.t.done);
  const bag = s.bag.list.join(', ');
  const ready = bag && `${bag} hazır olsun.`;
  const soon = (id: number, at: (x: (typeof all)[number]) => number, said: (x: (typeof all)[number], name: string, note: string) => [string, string]): Reminder[] => {
    const x = first.find(v => at(v) > now);
    if (!x) return [];
    const [title, body] = said(x, ...nameOf(x.t.text));
    return [{ id, at: at(x), title, body, uri: 'panom://' }];
  };
  return [
    // Öğleden sonraki sınavın alarmı sorulmaz
    ...soon(20, x => timeOn(addDays(x.t.day!, -1), '20:00'), (x, name) => [`Yarın ${x.t.time} ${name}`, [x.t.time! < '12:00' ? 'Alarmın kurulu mu?' : '', ready].filter(Boolean).join(' ') || 'Erken yat, dinlen.']),
    ...soon(21, x => x.at - 3600000, (x, name, note) => [`1 saat sonra ${name}`, note ? `${note[0].toLocaleUpperCase('tr')}${note.slice(1)}` : ready || `${clockAt(x.at)} başlıyor.`]),
  ];
}
/** uri: dokununca açılan sayfa, yoksa Plan */
export type Reminder = { id: number; at: number; title: string; body: string; uri?: string };
/** Kurulacak hatırlatmalar: önümüzdeki iki hafta, en yakın elli tanesi. Bugün saati geçmiş ama bitmemiş işler de durur: ertelenen bildirim iş hâlâ açık mı diye bu listeye bakar. */
export function remindersOf(s: State, now: number): Reminder[] {
  const today = dayKey(now);
  const list: Reminder[] = [];
  if (s.letter.on) {
    const sunday = timeOn(addDays(today, (7 - fromKey(today).getDay()) % 7), '19:00');
    list.push({ id: 1, at: sunday > now ? sunday : timeOn(addDays(today, 7), '19:00'), title: `${s.pet.name} sana mektup yazdı`, body: 'Haftan nasıl geçti, kısaca', uri: 'panom://?mektup=1' });
  }
  // Odak uçuşunun inişi: widget yokken sayacı uyandıran olmaz. İki saniye erken: iniş listeyi yenilemeden çalsın
  const air = flightOf(s.focus);
  if (air) list.push({ id: 2, at: s.focus.end - 2000, title: `İniş: ${cityOf(air.to)}`, body: air.next ? `${Math.max(1, Math.round((air.next.at - s.focus.end) / 60000))} dakika sonra ${air.next.text}.` : `${air.mins} dakika odaklandın, damgan hazır.`, uri: 'panom://ucus' });
  const bell = s.station.bell ? bellOf(s, now) : undefined;
  if (bell) {
    const { pass, at } = bell;
    const from = comesFrom(s, pass);
    const dawn = partOfDay(pass.from) === 'sabah';
    list.push({ id: 3, at, title: dawn ? `Yarın ${clockAt(pass.from)} uzay istasyonu geçiyor` : 'Başını kaldır, uzay istasyonu geçiyor', body: dawn ? `${from} gelir, ${Math.round((pass.to - pass.from) / 60000)} dakika görünür, gök açık olacak.` : `10 dakika sonra ${from.toLocaleLowerCase('tr')} geliyor, gök açık.`, uri: 'panom://hava' });
  }
  const falls = s.meteors ? meteorBell(s, now) : undefined;
  if (falls) list.push({ id: 6, at: falls.at, title: 'Bu gece göktaşı gecesi', body: `${clockAt(falls.night.from)}n sonra ${falls.night.side} bak, gök açık.`, uri: 'panom://hava' });
  const snow = snowBell(s, now);
  if (snow) list.push({ id: 7, ...snow, uri: 'panom://hava' });
  // Pil çantası: kimlikleri 4 ve 5 (piller.ts)
  list.push(...packReminders(s, now));
  const course = courseReminders(s, now);
  // Aynı akşam finalden kaç gerektiği söylenecekse o yeter
  list.push(...course, ...examReminders(s, now).filter(r => r.id !== 20 || !course.some(c => c.id === 8 && c.at === r.at)));
  // Karşıdan gelen sürpriz kutular, en çok on: kendi hatırlatmalarına yer kalsın. İşlerin kimliği yüzden büyüktür
  s.pair.items.filter(x => !x.mine && x.open && x.open > now).sort((a, b) => a.open! - b.open!).slice(0, 10).forEach((x, i) => list.push({ id: 10 + i, at: x.open!, title: 'Sürpriz kutun açıldı', body: `${s.pair.with?.name ?? 'Arkadaşın'} sana ne saklamış, bak.`, uri: 'panom://ikimiz' }));
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  for (const t of s.todos) {
    if (!t.remind || !t.time || !t.day) continue;
    for (const [i, key] of days.entries()) {
      if (!occursOn(t, key, today) || (t.done && key <= t.day)) continue;
      const at = timeOn(key, t.time);
      if (at > now || !i) list.push({ id: t.id * 100 + (fromKey(key).getDate() % 100), at, title: t.text, body: `${t.time}${t.repeat ? `, ${REPEATS.find(r => r.id === t.repeat)!.name.toLocaleLowerCase('tr')}` : ''}` });
    }
  }
  return list.sort((a, b) => a.at - b.at).slice(0, 50);
}
/** Günü gelmemiş sınavın, konserin yalnız adı: notu kendi gününde yazar. “Fizik II: final” bölünmez, adı tek başına ne olduğunu söylemiyor */
export const shortName = (text: string): string => {
  const [name] = nameOf(text);
  return isShow(name) ? name : text;
};
/** Satırın altındaki açıklama; önceki günlerde bitende bittiği gün */
export function detailOf(t: Todo, now: number): string {
  const today = dayKey(now);
  if (t.done && t.did && t.did !== today) return `${dayName(t.did, today)} bitti`;
  return [t.day && t.day !== today ? dayName(t.day, todayAt(now)) : '', t.time ?? '', t.repeat ? REPEATS.find(r => r.id === t.repeat)!.name : ''].filter(Boolean).join(', ');
}

// ---- Hedefler
export const partOf = (g: Goal) => (g.target > 0 ? Math.max(0, Math.min(1, g.count / g.target)) : 0);
/** Artı düğmesinin adımı: hedefin büyüklüğüne göre yuvarlak bir sayı */
export const stepOf = (g: Goal) => [1, 5, 10, 50, 100, 500, 1000, 5000, 10000].find(x => g.target / x <= 40) ?? 50000;
export const amount = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** "12,5", "12.5" ve "1.000" okunur: nokta yalnızca üç basamaktan önce binlik ayracıdır. Sayı değilse null */
export const readAmount = (value: string): number | null => {
  const v = Number(value.trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return value.trim() && Number.isFinite(v) && v >= 0 && v < 1e9 ? v : null;
};
/** Kalan gün ve yetişmek için gereken hız */
export function paceOf(g: Goal, now: number): string {
  const rest = g.target - g.count;
  if (rest <= 0) return 'Tamamlandı';
  const left = `${amount(rest)}${g.unit ? ' ' + g.unit : ''} kaldı`;
  if (!g.until) return left;
  const days = Math.round((fromKey(g.until).getTime() - fromKey(dayKey(now)).getTime()) / 86400000);
  // Sınav geçtiyse sitem edilmez; günlük payı zaten Bugün'de durur
  if (g.steps) return days < 0 ? 'Günü geçti' : `${left}, ${days ? `${days} gün` : 'bugün'}`;
  if (days < 0) return `${left}, süresi doldu`;
  if (days === 0) return `${left}, son gün`;
  const daily = rest / days;
  const speed = daily >= 1 ? `günde ${amount(Math.ceil(daily))}` : days >= 14 && daily * 7 >= 1 ? `haftada ${amount(Math.ceil(daily * 7))}` : '';
  return `${left}, ${days} gün${speed ? `, ${speed}` : ''}`;
}

// ---- Bugün'ün "Hepsi"sinde çok olan listenin tek satırı
/** En çok ilgi isteyen hedef; sayısı ve kalanlar: "ALMANCA", "2/6, 3 hedef daha". Sığmayınca ekran adı kısaltır, sayılar durur */
export const goalsLine = (goals: Goal[]): [string, string] => {
  const first = goals.find(g => g.count < g.target) ?? goals[0];
  return [first.name, `${amount(first.count)}/${amount(first.target)}${goals.length > 1 ? `, ${goals.length - 1} hedef daha` : ''}`];
};
/** İlk notun başı ve kalanların sayısı */
export const notesLine = (notes: { text: string }[]): [string, string] => [notes[0].text.split('\n')[0], notes.length > 1 ? `${notes.length - 1} not daha` : ''];
