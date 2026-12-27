import { EXAM_OVER, aheadOf, alike, concertOf, dayOf, hasTwin, isBegun, isBig, isExam, isShow, lessonEvents, nameOf, nextUp } from './ders';
import type { Drawing } from './drawings';
import { between } from './konu';
import { Pad, SPOTIFY, end, mid, openEvent, page, settings, type DayEvent, type Live } from './panels';
import { addDays, dayName, occursOn, timeOn, todayAt } from './plan';
import { fallOf, rnd } from './scenes';
import { dayKey, fromKey, type State, type Todo } from './store';
import { box, cut, fill, icon, n, path, sky, text, widthOf } from './svg';
import { themeOf, type Theme } from './themes';
import { HOUR, MONTHS, clockAt, clockOf, clockTo, deg, nowOf, shortDate, type Hour } from './weather';

/**
 * Ajanda'nın “Bilet” görünümü: sıradaki iş koçanlı bir bilettir. Takvimin işlerine Panom'un saatli işleri ve günü belli sınavlar da katılır.
 */

/** key: günü. at: saati; saati yoksa gününün sonu, o günün saatlileri önce gelsin, saatsiz sınav ise gününün başı. exam: sınav, akşamı ve sabahı başkadır */
export type Ticket = { key: string; at: number; timed: boolean; exam: boolean; /** Ders: kendi sınavının eşi değildir */ lesson?: boolean; title: string; place?: string; tap: ReturnType<typeof page> };

/** Saatli işin sıradaki gelişi. Her gün yinelenen iş bilet olmaz: ilaç saati konseri örterdi */
function nextOf(t: Todo, now: number): number | undefined {
  if (!t.day || !t.time || t.repeat === 'gun' || t.repeat === 'haftaici') return undefined;
  const today = dayKey(now);
  const from = t.day > today ? t.day : today;
  const days = t.repeat ? Array.from({ length: 32 }, (_, i) => addDays(from, i)).filter(key => occursOn(t, key, today)) : [t.day];
  return days.filter(key => !(t.done && key <= t.day!)).map(key => timeOn(key, t.time!)).find(at => at > now);
}
const edit = (kind: 'is' | 'hedef', id: number) => page(`panom://ekle?tur=${kind}&id=${id}`, '');

/** Saati gelmemiş işler, yakın olan önce. Aynı iş iki yerde yazılıysa bir kez */
export function ticketsOf(s: State, events: DayEvent[], now: number): Ticket[] {
  const today = dayKey(now);
  const timed = [
    ...events.filter(e => !e.allDay && e.begin > now).map(e => ({ at: e.begin, lesson: !!e.uri, title: e.title || 'Adsız', place: e.place, tap: openEvent(e) })),
    ...s.todos.flatMap(t => {
      const at = nextOf(t, now);
      return at ? [{ at, title: t.text, tap: edit('is', t.id) }] : [];
    }),
  ].map((x): Ticket => ({ ...x, key: dayKey(x.at), timed: true, exam: isExam(x.title) }));
  const whole = [
    // Tüm gün süren etkinlik takvimde UTC gününe yazılır; dün başlayıp süren bugünündür
    ...events.filter(e => e.allDay).map(e => ({ e, days: [e.begin, e.end - 1].map(at => new Date(at).toISOString().slice(0, 10)) })).map(({ e, days: [first, last] }) => ({ key: first < today && last >= today ? today : first, title: e.title || 'Adsız', exam: isExam(e.title), tap: openEvent(e) })),
    ...s.todos.filter(t => !t.done && !t.repeat && t.day && !t.time && isExam(t.text)).map(t => ({ key: t.day!, title: t.text, exam: true, tap: edit('is', t.id) })),
    // Eşi olan hedef, eşi başladıktan ya da işaretlendikten sonra da ortaya çıkmaz
    ...s.goals.filter(g => g.steps && g.until && !hasTwin(s, g.until, g.name) && !events.some(e => !e.uri && !e.allDay && dayKey(e.begin) === g.until && alike(e.title, g.name))).map(g => ({ key: g.until!, title: g.name, exam: true, tap: edit('hedef', g.id) })),
  ]
    .filter(x => x.key > today || (x.key === today && (!x.exam || now < timeOn(today, EXAM_OVER))))
    // Aynı gün saati yazılı bir sınav varsa önce o
    .map((x): Ticket => ({ ...x, at: !x.exam ? fromKey(addDays(x.key, 1)).getTime() - 1 : timed.some(y => y.exam && y.key === x.key) ? timeOn(x.key, EXAM_OVER) : fromKey(x.key).getTime(), timed: false }));
  const list = [...timed, ...whole];
  /** Akşamdan ertesi günün sınavı görünür, o sabahın dersi değil; sabah olunca sıra saatindir */
  const waits = (x: Ticket) => Number(!!x.lesson && (x.key > today || isNight(now)) && list.some(y => y.exam && y.key === x.key));
  return list.sort((a, b) => a.key.localeCompare(b.key) || waits(a) - waits(b) || a.at - b.at || Number(b.exam) - Number(a.exam)).filter((x, i, all) => !all.some((y, j) => !x.lesson && !y.lesson && y.key === x.key && alike(x.title, y.title) && (x.timed ? j < i && x.at === y.at : y.timed || j < i)));
}

/** Ajanda'nın kaçıncı görünümü (LOOKS) */
export const TICKET = 2;

/**
 * “Liste” ile “Yalnız sıradaki”: iki haftanın işleri, saat sırasıyla. Panom'un başlamış işi çıkar, ne zaman biteceği bilinmez.
 * big: bugünün ya da yarının sınavı, konseri; önündekiler yer bırakmasa da adı görünür. first: tek başına yazılacak olan, tüm gün süren ancak başka iş yoksa
 */
export function agendaOf(s: State, events: DayEvent[] | null | undefined, now: number): { list: DayEvent[]; big?: DayEvent; first?: DayEvent } {
  const today = dayKey(now);
  // Tüm gün süren, UTC gününe yazılıdır: ertesi sabahın üçüne kadar bugünün sanılmasın
  const over = (e: DayEvent) => (e.allDay ? new Date(Math.max(e.begin, e.end - 1)).toISOString().slice(0, 10) < today : e.end <= now);
  const list = aheadOf(s, now, events, 14).filter(e => !over(e) && !isBegun(e, now));
  const next = nextUp(s, now, events);
  return { list, big: list.find(e => isBig(e) && dayOf(e) <= addDays(today, 1)), first: next && isBig(next) ? next : (list.find(e => !e.allDay && dayOf(e) <= today) ?? next ?? list[0]) };
}

// ---- Sınavın akşamı ve sabahı
const [MIN, HALF, NIGHT] = [60000, HOUR / 2, 5];
/** Beşe kadar gece sürer: yatmamış olana sınav günü daha gelmemiştir */
const isNight = (now: number) => new Date(now).getHours() < NIGHT;
/**
 * Sınavdan önceki akşam: bed'de yatan ring'e kadar uyur. alarm: ring telefonun kurulu alarmı; değilse önerilecek alarmın saatidir (wakeOf gibi), kurulu denmez.
 * bed en az yarım saat ileridedir: yarım saat önce çizilmiş widget'taki söz de geçmiş bir saati söylemesin. Geç kalana (üç saatten az) kaç saat uyuyacağı söylenmez, bed 0 olur
 */
export type Eve = { bed: number; ring: number; alarm: boolean };
export function eveOf(s: State, x: Ticket, now: number, alarm?: number | null): Eve | null {
  const today = dayKey(now);
  if (!x.exam || (isNight(now) ? x.key !== today : x.key !== addDays(today, 1) || new Date(now).getHours() < 18)) return null;
  const until = x.timed ? x.at : timeOn(x.key, '12:00');
  // Telefon yalnız sıradaki alarmı söyler: gece yarısındaki bir hatırlatma uyandıran alarm değildir
  const real = alarm && dayKey(alarm) === x.key && new Date(alarm).getHours() >= 3 && alarm <= until ? alarm : 0;
  const ring = real || (x.timed && x.at < timeOn(x.key, '12:00') ? Math.floor((x.at / MIN - s.alarm.gap) / 5) * 5 * MIN : 0);
  const bed = Math.max(timeOn(addDays(x.key, -1), '22:00'), Math.ceil((now + HALF) / HALF) * HALF);
  return ring - bed >= 3 * HOUR ? { bed, ring, alarm: !!real } : real ? { bed: 0, ring, alarm: true } : null;
}
/**
 * Sınav sabahı başlamasına kalan. ticks: son saat, telefon kendisi sayar (her saniye bütün ana ekranı çizdirir, o yüzden daha erken başlamaz).
 * Ondan önce on dakikada bir, üç saatten uzaksa yarım saatte bir yazılır; aşağı yuvarlanır ki geç çizilen widget olandan çok süre göstermesin
 */
export function leftOf(x: Ticket, now: number): { ms: number; ticks: boolean } | null {
  if (!x.exam || !x.timed || x.key !== dayKey(now) || isNight(now)) return null;
  const ms = x.at - now;
  const step = ms > 3 * HOUR ? HALF : 10 * MIN;
  return ms > HOUR ? { ms: Math.floor(ms / step) * step, ticks: false } : { ms, ticks: true };
}
/** "9 sa 15 dk", "2 sa" */
const lasts = (ms: number) => [[Math.floor(ms / HOUR), 'sa'], [Math.round(ms / MIN) % 60, 'dk']].filter(x => x[0]).map(x => x.join(' ')).join(' ');
/** Bakılacaklar, en çok üç */
export const readBag = (line: string): string[] => [...new Set(line.split(/[,;\n]/).map(x => x.trim().slice(0, 24)).filter(Boolean))].slice(0, 3);
/** Dünden kalmış widget'a dokunuş bugünün listesini bozmaz; on: istenen hâl, iki kez gelen dokunuş geri almaz */
export const tickBag = (name: string, on: boolean, day: string, now = Date.now()) => (s: State): State => {
  if (day !== dayKey(now)) return s;
  const rest = (s.bag.day === day ? s.bag.done : []).filter(x => x !== name);
  return { ...s, bag: { ...s.bag, day, done: on ? [...rest, name] : rest } };
};

/** Takvimden en son okunanlar: widget'ın ne zaman yeniden çizileceği hesaplanırken takvime bir daha sorulmaz (live.ts). Dersler programdan bakılır: az önce değişmiş olabilir */
let seen: DayEvent[] = [];
export const keepSeen = (events: DayEvent[] | null) => { seen = (events ?? []).filter(e => !e.uri); };
/** Ajanda'nın değişeceği ilk an. Biletin öndekinin saati gelince sıradakine geçer; sınav akşamı yarım saatte, sabahı kalan süre değiştikçe */
export function tornAt(s: State, now: number, events = [...seen, ...lessonEvents(s, now, fromKey(addDays(dayKey(now), 2)).getTime(), '')]): number {
  const look = s.skins.AjandaWidget?.look ?? 0;
  if (look !== TICKET) {
    // Saati gelen satır süren iş olur ya da çıkar, biten çıkar; saatsiz sınav altıda çıkar, yarının sınavı altıda tek başına yazılır. Gece yarısı ayrıca çizilir
    const { list, big } = agendaOf(s, events, now);
    const six = timeOn(dayKey(now), EXAM_OVER);
    const turns = list.flatMap(e => (!e.allDay ? [e.begin, e.end] : e.show && dayOf(e) === dayKey(now) ? [six] : []));
    return Math.min(...[...turns, ...(look && big && dayOf(big) > dayKey(now) ? [six] : [])].filter(at => at > now));
  }
  const list = ticketsOf(s, events, now);
  const [x] = list;
  const turns = [list.find(q => q.timed)?.at ?? Infinity];
  if (x?.exam && !x.timed && x.key === dayKey(now)) turns.push(timeOn(x.key, EXAM_OVER));
  if (x?.exam) {
    const evening = timeOn(addDays(x.key, -1), '18:00');
    const left = leftOf(x, now);
    if (now < evening) turns.push(evening);
    else if (dayKey(now) < x.key || isNight(now)) turns.push((Math.floor(now / HALF) + 1) * HALF);
    else if (left && !left.ticks) turns.push(x.at - left.ms);
  }
  return Math.min(...turns);
}

// ---- Çizimi
/** Köşesi, koparılacak yerin iki ucundaki yarım delik, satır aralığı */
const [ROUND, HOLE, LINE] = [24, 10, 1.12];
type Area = { x: number; y: number; w: number; h: number };
type Tap = ReturnType<typeof page>;
/** Bilette yazanlar. over: sığan ilki yazılır; big, small: saati ve altı, saatsizde kalan gün ve birimi; add: boş biletin düğmesi. start: başladığı an */
type Print = { over: string[]; name: string; under: string; place?: string; who?: string; big: string; small: string; timed: boolean; air?: Hour; today: boolean; tap: Tap; add?: 'plus' | 'right'; /** Sınavın akşamı, kalan süresi, sabah bakılacaklar */ eve?: Eve | null; left?: ReturnType<typeof leftOf>; bag?: { name: string; on: boolean }[]; start: number; key: string; /** Uygulamadaki örnek: sayaç yerine yazı */ still?: boolean };

function printOf(s: State, x: Ticket, now: number, alarm?: number | null, still?: boolean): Print {
  const days = between(dayKey(now), x.key);
  const at = x.timed ? x.at : fromKey(x.key).getTime() + 12 * HOUR;
  const day = dayName(x.key, todayAt(now));
  const show = concertOf(x.title);
  const [name, note] = nameOf(x.title);
  const hour = nowOf(s.weather, at);
  const d = new Date(at);
  const over = x.timed && day === 'Bugün' && d.getHours() >= 17 ? ['Bu akşam'] : [day, shortDate(at)];
  return {
    over,
    name: show?.name ?? name,
    // Yeri de yazılıysa “konseri” sözü düşer
    under: [show ? show.rest.replace(/^konser[^\s,]*,\s*(?=.)/i, '') : note, x.place].filter(Boolean).join(', '),
    place: x.place,
    who: show?.who,
    timed: x.timed,
    big: x.timed ? clockOf(x.at) : days ? String(days) : 'Tüm',
    small: !x.timed ? 'gün' : days > 1 ? `${days} gün` : `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`,
    // Uzak tahmin üç saatte birdir, bildiği son günden ilerisi boş kalır
    air: hour && Math.abs(at - hour.at) < 3 * HOUR ? hour : undefined,
    today: !days,
    eve: eveOf(s, x, now, alarm),
    left: leftOf(x, now),
    bag: x.exam && !days && !isNight(now) && s.bag.list.length ? s.bag.list.map(name => ({ name, on: s.bag.day === x.key && s.bag.done.includes(name) })) : undefined,
    start: x.at,
    key: x.key,
    still,
    tap: { ...x.tap, label: [x.title, over[0], x.timed ? clockOf(x.at) : '', x.place].filter(Boolean).join(', ') },
  };
}
/** Her işin kendi çubukları */
function bars(x: number, y: number, w: number, h: number, name: string, color: string): string {
  const seed = [...name].reduce((a, c) => (a * 31 + c.codePointAt(0)!) % 9973, 7);
  let d = '';
  for (let i = 0, at = 0; at < w; i++) {
    const wide = Math.min(w - at, 1 + Math.floor(rnd(i, seed) * 4) * 0.7);
    d += `M${n(x + at)} ${n(y)}h${n(wide)}v${n(h)}h${n(-wide)}Z`;
    at += wide + 1.3 + Math.floor(rnd(i, seed + 1) * 3) * 0.8;
  }
  return `<path d="${d}" fill="${color}" fill-opacity="0.8"/>`;
}
const dots = (d: string) => path(d, '#FFFFFF', 2, 'stroke-opacity="0.5" stroke-dasharray="0.1 6"');
const play = (who: string): Tap => ({ action: 'PLAY_ARTIST', data: { who, open: SPOTIFY, page: `https://open.spotify.com/search/${encodeURIComponent(who)}` }, label: `${who}, Spotify’da çal` });
const wash = (q: Print, t: Theme) => (q.today ? t.sun : t.accent);

/** Üst satır: solda günü, yer kalırsa sağda havası. Havanın yazılıp yazılmadığını söyler */
function head(p: Pad, q: Print, left: number, right: number, y: number, z: number, air: boolean): boolean {
  const w = (v: string) => widthOf(v, z, true);
  const words = air && q.air ? [airWord(q.air), deg(q.air.temp)] : [];
  const pair = q.over.flatMap(a => words.map((b): [string, string] => [a, b])).find(([a, b]) => w(a) + widthOf(b, z) + z * 1.4 + 9 <= right - left);
  const over = pair?.[0] ?? q.over.find(v => w(v) <= right - left) ?? q.over.at(-1)!;
  p.put(text(over, left, y, Math.min(z, (z * (right - left)) / w(over)), wash(q, p.t), { bold: true }));
  if (pair) p.put(text(pair[1], right, y, z, p.t.soft, end), sky(p.t, q.air!.code, q.air!.day, right - widthOf(pair[1], z) - z * 1.4 - 3, y - z * 1.06, z * 1.4));
  return !!pair;
}
const airWord = (h: Hour) => [deg(h.temp), fallOf(h.code).toLocaleLowerCase('tr')].filter(Boolean).join(', ');
/** Adı, alana sığan en büyük boyda, altında gerisi ya da dersliği. Ortasının ve sonunun yeri döner */
function named(p: Pad, q: Print, left: number, top: number, room: number, high: number, most: number, middle: boolean): [mid: number, end: number] {
  if (high < 14) return [top, top];
  const under = q.under && high > 46 ? 21 : 0;
  // "değerlendirme 1": sayı tek başına alt satıra inmez
  const f = fill(q.name.replace(/ (\d+)$/, '\u0001$1'), room / 1.06, ((high - under) * 1.24) / LINE, Math.min(most, (high - under) / 1.22), 11.5);
  const own = f.lines.length * f.size * LINE;
  const y = top + (middle ? Math.max(0, high - own - under) / 2 : 0);
  f.lines.forEach((l, i) => p.put(text(l.replace('\u0001', ' '), left, y + f.size * (0.92 + i * LINE), f.size, p.t.ink, { bold: true })));
  const z = Math.max(11.5, Math.min(15.5, room / widthOf(q.under || ' ', 1)));
  if (under) p.put(text(cut(q.under, room, z), left, y + own + 15, z, p.t.soft));
  return [y + (own + under) / 2, y + own + under];
}
/** Saati ya da kalan günü; eni döner */
function when(p: Pad, q: Print, x: number, y: number, size: number): number {
  p.put(text(q.big, x, y, size, p.t.ink, { bold: true }));
  const w = widthOf(q.big, size, true);
  if (q.timed) return w;
  p.put(text(q.small, x + w + size * 0.16, y, size * 0.52, p.t.soft));
  return w + size * 0.16 + widthOf(q.small, size * 0.52);
}
const wideOf = (q: Print) => widthOf(q.big, 1, true) + (q.timed ? 0 : 0.16 + widthOf(q.small, 0.52));

/** Kalan süre; son saatte telefon kendisi sayar. x: solu, centre ise ortası; y: taban çizgisi */
function leftAt(p: Pad, q: Print, x: number, y: number, most: number, room: number, centre: boolean): void {
  const { ms, ticks } = q.left!;
  const word = ticks ? new Date(ms).toISOString().slice(14, 19) : lasts(ms);
  const z = Math.min(most, room / widthOf(ticks ? '59:59' : word, 1, true));
  const w = widthOf('59:59', z, true) + 8;
  // Telefon sayacı alanının ortasına yazar, rakamları da burada ölçülenden dardır
  if (ticks && !q.still) p.native('CHRONO', centre ? x - w / 2 : x - 4 - z * 0.1, y - z * 0.98, w, z * 1.3, { end: q.start, size: z, color: p.t.ink });
  else p.put(text(word, x, y, z, p.t.ink, { ...(centre ? mid : {}), bold: true }));
}
/** Telefonda kurulu alarm: zil ve saati, sağa dayalı */
function ringAt(p: Pad, q: Print, right: number, y: number, z: number): void {
  const word = clockOf(q.eve!.ring);
  p.put(text(word, right, y, z, p.t.soft, end), icon('bell', right - widthOf(word, z) - z * 0.68, y - z * 0.36, z * 1.05, p.t.soft, 2.2));
}
/** "22:30’da yatarsan 9 sa 15 dk", kurulu alarm bilinmiyorsa "22:30–07:45, 9 sa 15 dk". tall: iki satıra yer var; ring: alarm da burada yazsın. cy: ortası */
function sleep(p: Pad, q: Print, left: number, right: number, cy: number, tall: boolean, ring: boolean): void {
  const { t } = p;
  const { bed, ring: until, alarm } = q.eve!;
  const [long, range] = [lasts(until - bed), `${clockOf(bed)}–${clockOf(until)}`];
  const room = right - left - 25;
  // Tek satırda okunur kalan en uzunu; en darda yalnız "22:30–07:45"
  const one = [...(alarm ? [`${clockAt(bed)} yatarsan ${long}`] : []), `${range}, ${long}`].find(v => widthOf(v, 12, true) <= room) ?? range;
  if (!tall || (one !== range && widthOf(one, 16.5, true) <= room)) {
    const z = Math.min(18, room / widthOf(one, 1, true));
    p.put(sky(t, 0, false, left - 3, cy - 11, 22), text(one, left + 25, cy + z * 0.36, z, t.ink, { bold: true }));
    return;
  }
  const [first, second, says] = [`${clockAt(bed)} yatarsan`, alarm ? long : `${clockTo(until)} ${long}`, ring && alarm];
  p.put(text(first, left, cy - 4, Math.min(15.5, (right - left) / widthOf(first, 1, true)), t.ink, { bold: true }), text(second, left, cy + 16, Math.min(19, (right - left - (says ? 55 : 0)) / widthOf(second, 1, true)), t.sun, { bold: true }));
  if (says) ringAt(p, q, right, cy + 16, 13.5);
}
/** Bundan dar yerde bakılacağın adı yuvarlağın yanına sığmaz, altına iner */
const SLIM = 64;
/** Sınav sabahı bakılacaklar. Dokunma yerleri alanı bölüşür, alan da kartın kenarına dayanır: uyku mahmuru parmak ıskalamasın */
function bag(p: Pad, q: Print, { x, y, w, h }: Area, rows = false): void {
  const { t } = p;
  const all = q.bag!;
  const count = all.length;
  const cw = w / count;
  /** Adı iki satıra iner, sonra küçülür. Ortası cy, x0 solu ya da ortası */
  const label = (name: string, x0: number, cy: number, room: number, high: number, most: number, color: string, centre = false) => {
    const { lines, size } = fill(name, room / 1.06, high, most, 10);
    lines.forEach((l, k) => p.put(text(l, x0, cy + size * (0.36 + (k - (lines.length - 1) / 2) * 1.08), size, color, { ...(centre ? mid : {}), bold: true })));
  };
  const mark = (on: boolean, cx: number, cy: number, r: number, ink: string, check: string) => p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${on ? ink : '#FFFFFF'}" fill-opacity="${on ? 1 : 0.1}" stroke="${ink}" stroke-width="1.7"/>`, on ? icon('check', cx, cy, r * 1.3, check, 3.2) : '');
  const tap = (b: (typeof all)[number], x0: number, y0: number, w0: number, h0: number) => p.tap(x0, y0, w0, h0, { action: 'TICK_BAG', data: { name: b.name, on: !b.on, day: q.key }, label: `${b.name}, ${b.on ? 'tamam. Geri al' : 'daha değil. İşaretle'}` });
  // Dar yerde adı yuvarlağın altındadır
  if (!rows && cw < SLIM) return all.forEach((b, i) => {
    const r = Math.min(15, h * 0.2);
    mark(b.on, x + (i + 0.5) * cw, y + r + 6, r, b.on ? t.accent : t.ink, t.onAccent);
    label(b.name, x + (i + 0.5) * cw, y + 2 * r + 19, cw - 4, 26, 13, t.ink, true);
    tap(b, x + i * cw, y, cw, h);
  });
  const high = rows ? h / count : h;
  const pill = Math.min(rows ? high - 6 : 38, high - 8);
  const [r, side, gap] = [rows ? 10 : 8.5, 8, 5];
  const fixed = 2 * r + 17;
  let free = w - 2 * side - gap * (count - 1) - fixed * count;
  // Yan yana hepsi aynı boyda yazılır; sığmıyorsa kısa ad istediği kadar yer alır, kalanı uzunlar bölüşür
  const size = rows ? 16 : Math.max(11.5, Math.min(14, (free - 3 * count) / all.reduce((sum, b) => sum + widthOf(b.name, 1, true), 0)));
  const own: number[] = [];
  all.map((b, i) => ({ i, w: widthOf(b.name, size, true) + 3 })).sort((a, b) => a.w - b.w).forEach((b, k) => { own[b.i] = rows ? w - 2 * side - fixed : Math.min(b.w, free / (count - k)); free -= own[b.i]; });
  const more = rows ? 0 : Math.max(0, free) / count;
  let at = x + side;
  all.forEach((b, i) => {
    const [x0, y0, w0] = [rows ? x + side : at, y + (rows ? i * high : 0) + (high - pill) / 2, own[i] + fixed + more];
    p.put(box(x0, y0, w0, pill, pill / 2, b.on ? t.accent : '#FFFFFF', b.on ? '' : 'fill-opacity="0.14"'));
    mark(b.on, x0 + r + 6, y0 + pill / 2, r, b.on ? t.onAccent : t.ink, t.accent);
    label(b.name, x0 + 2 * r + 11, y0 + pill / 2, own[i] + 2, pill - 6, size, b.on ? t.onAccent : t.ink);
    if (rows) tap(b, x, y + i * high, w, high);
    else {
      const from = i ? x0 - gap / 2 : x;
      tap(b, from, y, (i < count - 1 ? x0 + w0 + gap / 2 : x + w) - from, h);
    }
    at += w0 + gap;
  });
}

/** Koçanı sağda duran bilet. Dış çizgisi döner */
function across(p: Pad, { x, y, w, h }: Area, q: Print): string {
  const { t } = p;
  const low = h < 130;
  const sw = Math.max(80, Math.min(108, w * 0.3));
  const at = x + w - sw;
  const [left, right] = [x + 18, at - HOLE - 5];
  const y1 = y + (low ? 25 : 32);
  // Alçak bilette hava üst satırın sağındadır
  const lines = !!q.eve?.bed;
  /** Altta sınavın akşamında uykusu, sabahında bakılacaklar durur */
  const two = h >= 180 || (!low && right - left < 170);
  const foot = q.bag ? ((at - x) / q.bag.length < SLIM ? (low ? 60 : 72) : Math.max(43, Math.min(56, h * 0.33))) : lines ? (low ? 26 : two ? 50 : 34) : 0;
  const told = head(p, q, left, right, y1, low ? 14.5 : 16.5, low || !!foot);
  const air = !low && !told && !foot && q.air;
  if (air) p.put(sky(t, air.code, air.day, left - 2, y + h - 40, 25), text(airWord(air), left + 30, y + h - 21, 16, t.soft));
  const top = y1 + 5;
  const [cy] = named(p, foot && (low || right - left < 170) ? { ...q, under: '' } : q, left, top, right - left - (q.who ? 50 : 0), y + h - top - (foot ? foot + 4 : low ? 12 : air ? 44 : 18), low ? 32 : 52, true);
  if (q.bag) bag(p, q, { x, y: y + h - foot, w: at - x, h: foot });
  else if (lines) sleep(p, q, left, right, y + h - (low ? 19 : two ? 37 : 26), two, false);
  if (q.who) p.round('play', right - 20, cy, 20, true, play(q.who));
  const cx = at + sw / 2 + 1;
  if (q.add) p.round(q.add, cx, y + h / 2, 22, true, q.tap);
  else {
    const bz = Math.min(q.timed ? (low ? 28 : 32) : low ? 38 : 46, (sw - 18) / widthOf(q.big, 1, true));
    const bh = h >= 140 ? 32 : h >= 104 ? 18 : 0;
    const all = bz * 0.74 + 20 + (bh && 13 + bh);
    const ty = y + (h - all) / 2;
    if (q.left?.ticks) leftAt(p, q, cx, ty + bz * 0.74, bz, sw - 14, true);
    else p.put(text(q.big, cx, ty + bz * 0.74, bz, t.ink, { ...mid, bold: true }));
    const small = q.left ? (q.left.ticks ? `${clockOf(q.start)} başlar` : lasts(q.left.ms)) : q.eve?.alarm ? `alarm ${clockOf(q.eve.ring)}` : q.small;
    p.put(text(small, cx, ty + bz * 0.74 + 18, Math.min(14.5, (sw - 12) / widthOf(small, 1)), t.soft, mid));
    if (bh) p.put(bars(cx - (sw - 38) / 2, ty + all - bh, sw - 38, bh, q.name + q.big, t.ink));
  }
  p.put(dots(`M${n(at)} ${n(y + HOLE + 7)}V${n(y + h - HOLE - 6)}`));
  const [r, o] = [ROUND, HOLE];
  return `M${n(x + r)} ${n(y)}H${n(at - o)}A${o} ${o} 0 0 0 ${n(at + o)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(at + o)}A${o} ${o} 0 0 0 ${n(at - o)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z`;
}

/** Koçanı altta duran bilet: dar, uzun ve büyük boylar. Yer azsa saat koçana iner */
function upright(p: Pad, { x, y, w, h }: Area, q: Print): string {
  const { t } = p;
  const big = w >= 230;
  const [tiny, full] = [h < 130, h >= (big ? 240 : 170)];
  const pad = w < 130 ? 12 : big ? 20 : 17;
  const [left, right] = [x + pad, x + w - pad];
  const list = tiny ? undefined : q.bag;
  const lines = !tiny && !!q.eve?.bed;
  // Dar ve uzunda bakılacaklar alt alta, ötekilerde yan yana
  const rows = !!list && !big && full;
  const sh = tiny ? 34 : rows ? list.length * (h > 300 ? 48 : 41) : big ? 62 : list ? 74 : h > 300 ? 66 : lines ? 52 : 46;
  const at = y + h - sh;
  const cy = at + sh / 2;
  const y1 = y + (tiny ? 19 : list && !big && at - y < 100 ? (rows ? 21 : 24) : big ? 37 : 29);
  // Minik bilette dersliğin yeri günün yanıdır. Saatin yerini başka şey aldıysa saat günün yanına çıkar
  const beside = q.left || (q.timed && lines && !full) ? q.big : tiny ? q.place : '';
  const over = beside ? [...q.over.map(v => (beside === q.big ? `${v} ${beside}` : `${v}, ${beside}`)), ...(beside === q.big ? [] : q.over)] : q.over;
  const told = head(p, { ...q, over }, left, right, y1, tiny ? 12.5 : big ? 19 : rows && at - y < 100 ? 14 : 15, !tiny && (big || !full || !!list));
  const top = y1 + (tiny ? 3 : 7);
  if (q.add) {
    named(p, q, left, top, right - left, at - 6 - top, tiny ? 21 : big ? 64 : 30, false);
    p.round(q.add, x + w / 2, cy, Math.min(20, sh / 2 - 5), true, q.tap);
  } else if (list) {
    bag(p, q, { x, y: at, w, h: sh }, rows);
    let from = top;
    if (q.left) {
      const z = big ? (full ? Math.min(66, (at - y) * 0.36) : 34) : h > 300 ? 40 : rows ? 29 : 33;
      const base = big || h > 300 ? y1 + z * 0.74 + (full ? 14 : 10) : at - (rows ? 10 : 14);
      leftAt(p, q, left, base, z, right - left, false);
      from = base + z * 0.16 + 8;
    }
    if (at - from > 30) named(p, q, left, from, right - left, at - 8 - from, big ? 60 : 30, false);
  } else if (full) {
    const cz = Math.min(big ? 68 : h > 300 ? 46 : 36, (right - left - (q.who ? (big ? 62 : 44) : 0)) / wideOf(q));
    const row = at - 16;
    if (q.left) leftAt(p, q, left, row, cz, right - left, false);
    const wide = q.left ? 0 : when(p, q, left, row, cz);
    // Büyük boyda alarm saatin yanındadır, darda uykunun satırında
    if (q.eve?.alarm && (big || !lines) && left + wide + 78 < right) ringAt(p, q, right, row - cz * 0.37 + 6, big ? 20 : 14);
    if (q.who) p.round('play', right - (big ? 25 : 18), row - cz * 0.37, big ? 25 : 18, true, play(q.who));
    const floor = row - cz * 0.74 - 8;
    const [, from] = named(p, q, left, top, right - left, floor - top, big ? 84 : 36, false);
    // Hava uzun bilette adla saatin arasında iri durur, kısada koçanda
    const z = !told && q.air && floor - from > 90 ? 58 : 0;
    if (z) p.put(sky(t, q.air!.code, q.air!.day, left - 3, (from + floor - z) / 2, z), text(deg(q.air!.temp), left + z + 6, (from + floor) / 2 + 10, 28, t.ink));
    const word = !told && !z && !lines && q.air ? deg(q.air.temp) : '';
    if (word) p.put(text(word, right, cy + 5.5, 15.5, t.soft, end), sky(t, q.air!.code, q.air!.day, right - widthOf(word, 15.5) - 26, cy - 11.5, 22));
    if (lines) sleep(p, q, left, right, cy, true, !big);
    else p.put(bars(left, at + 12, right - left - (word ? widthOf(word, 15.5) + 38 : 0), sh - 26, q.name + q.big, t.ink));
  } else if (lines) {
    named(p, q, left, top, right - left, at - 6 - top, big ? 46 : 28, true);
    sleep(p, q, left, right, cy, true, true);
  } else {
    const side = q.who && !tiny ? 44 : 0;
    const [c] = named(p, q, left, top, right - left - side, at - 6 - top, tiny ? 21 : big ? 52 : 34, !tiny);
    if (side) p.round('play', right - 17, c, 17, true, play(q.who!));
    const cz = tiny ? 21 : big ? 36 : 27;
    if (q.left) leftAt(p, q, left, cy + cz * 0.36, cz, tiny ? right - left : (right - left) * 0.62, false);
    const from = left + (q.left ? (q.left.ticks ? widthOf('59:59', cz, true) + 8 : Math.min(widthOf(lasts(q.left.ms), cz, true), (right - left) * 0.62)) : when(p, q, left, cy + cz * 0.36, cz)) + 14;
    if (tiny && q.eve?.alarm && right - from > 46) ringAt(p, q, right, cy + 5, 13.5);
    else if (!tiny) p.put(bars(from, cy - sh * 0.26, right - from, sh * 0.52, q.name + q.big, t.ink));
    else if (q.air && right - from > widthOf(deg(q.air.temp), 14) + 24) p.put(text(deg(q.air.temp), right, cy + 5, 14, t.soft, end), sky(t, q.air.code, q.air.day, right - widthOf(deg(q.air.temp), 14) - 23, cy - 10.5, 20));
  }
  p.put(dots(`M${n(x + HOLE + 7)} ${n(at)}H${n(x + w - HOLE - 6)}`));
  const [r, o] = [ROUND, tiny ? 7 : HOLE];
  return `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(at - o)}A${o} ${o} 0 0 0 ${n(x + w)} ${n(at + o)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(at + o)}A${o} ${o} 0 0 0 ${n(x)} ${n(at - o)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z`;
}

/** Sıradaki iş; büyük boyda altında ondan sonraki de küçük bilettir */
export function ticket(s: State, W: number, H: number, now: number, live: Live, still?: boolean): Drawing {
  const t = themeOf(s.theme);
  const p = new Pad(t, W, H, W, H, 1);
  const list = ticketsOf(s, live.events ?? [], now);
  const blank: Print = { over: ['Boş bilet'], name: 'Nereye?', under: '', big: '', small: '', timed: true, today: false, tap: page('panom://ekle?tur=is', 'Plan yaz'), add: 'plus', start: 0, key: '' };
  const next = W >= 300 && H >= 330 ? list.find(x => x.at > list[0].at) : undefined;
  const low = next ? 112 : 0;
  const prints = [list[0] ? printOf(s, list[0], now, live.alarm, still) : live.events ? blank : { ...blank, over: ['Takvimindeki işler', 'Takvimin'], name: 'İzin ver', tap: settings('AjandaWidget'), add: 'right' as const }, // Bakılacaklar yalnız öndeki bilettedir
    ...(next ? [{ ...printOf(s, next, now, live.alarm, still), bag: undefined }] : [])];
  const shape = prints.map((q, i) => {
    const a = { x: 0, y: i ? H - low : 0, w: W, h: i ? low : H - (low && low + 8) };
    const c = wash(q, t);
    if (t.opacity) p.put(`<defs><linearGradient id="kapi${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0.3"/><stop offset="0.6" stop-color="${c}" stop-opacity="0.03"/></linearGradient></defs>`, box(a.x, a.y, a.w, a.h, 0, `url(#kapi${i})`));
    p.tap(a.x, a.y, a.w, a.h, q.tap);
    return (W >= 250 && a.w / a.h >= 1.4 ? across : upright)(p, a, q);
  }).join('');
  // Camın kendisi bilet biçiminde kesilir: ışığı ve üstündeki her şey öteki widget'lardaki gibi kalır
  const d = p.done();
  const [open] = /^<svg[^>]*>/.exec(d.svg)!;
  return { ...d, svg: `${open}<defs><clipPath id="bilet"><path d="${shape}"/></clipPath></defs><g clip-path="url(#bilet)">${d.svg.slice(open.length, -'</svg>'.length)}<path d="${shape}" fill="none" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2"/></g></svg>` };
}

// ---- “O gün”de kalan koçan
/** O gün gidilen konserler ve girilen sınavlar: saati geçmiş işlerden, işi listeden çıktıysa günün kaydındaki adından (packDone) */
export function tornOn(s: State, key: string, now: number): { title: string; clock?: string }[] {
  const keep = isShow;
  const own = s.todos.filter(t => t.day === key && keep(t.text) && (t.done || (t.time ? timeOn(key, t.time) <= now : key < dayKey(now))));
  // Kayıtta 62 harften uzunu kesiktir: sözün sonu bilinmeden “sınavına çalış” sınav sanılırdı
  return [...own.map(t => ({ title: t.text, clock: t.time })), ...(s.log[key]?.ad ?? []).filter(title => title.length < 62 && keep(title)).map(title => ({ title }))];
}
/** Krem kâğıttan koparılmış koçan, 150×168 */
export function stubOf(name: string, clock = ''): string {
  const [w, h, ink] = [150, 168, '#4A2A1C'];
  // Deliklerinden yırtılmış sol kenar, aşağıdan yukarı
  const tear = Array.from({ length: 25 }, (_, i) => `L${n(8 + (i % 2 ? 3.6 : 0) + rnd(i, 41) * 2)} ${n(h - 12 - ((h - 24) * i) / 24)}`).join('');
  const f = fill(name, (w - 38) / 1.06, clock ? 62 : 100, 26, 12);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="M20 0H${w - 16}A16 16 0 0 1 ${w} 16V${h - 16}A16 16 0 0 1 ${w - 16} ${h}H20A12 12 0 0 0 8 ${h - 12}${tear}A12 12 0 0 0 20 0Z" fill="#FFF8EA"/>${f.lines.map((l, i) => text(l, 24, 14 + f.size * (0.92 + i * 1.16), f.size, ink, { bold: true })).join('')}${clock ? text(clock, 23, 114, 36, ink, { bold: true }) : ''}${bars(24, 128, w - 38, 26, name + clock, ink)}</svg>`;
}
