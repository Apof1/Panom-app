import type { Battery, Event, Media } from '../../modules/panom-yerel';
import { poster } from './afis';
import { TICKET, agendaOf, ticket } from './bilet-is';
import { PET_H, PET_W, motionOf } from './character';
import { mast, masts } from './corap';
import type { Drawing, Hit } from './drawings';
import { TAG, priceTag } from './etiket';
import { cassette } from './kaset';
import { flow, pool, shiny, still } from './liquid';
import { petOf } from './pet';
import { lasting } from './pil-kaca';
import { nextName, todosOn } from './plan';
import { PROVERBS } from './quotes';
import type { Stroke } from './resim';
import { lira } from './rates';
import { moodYear } from './renk';
import { SHAPES } from './siluet';
import { moonAngle, moonName, sunTimes, toFullMoon } from './sky';
import { dayKey, flightOf, fromKey, roundsToday, streakOf, waterToday, awayOf, hiddenIn, type State, within, pending } from './store';
import { arc, box, clockEm, cut, fill, icon, mix, n, pane, path, polar, sheet, sky, snug, text, track, widthOf, wrap } from './svg';
import { holidayOf } from './tatil';
import { themeOf, type Theme } from './themes';
import { drawFlight } from './ucus';
import { DAYS, HOUR, MONTHS, clockOf, deg, isOld, nowOf, shortDay, windAt, type Height } from './weather';
import { leaf } from './yaprak';
import { summit } from './zirve';

const DAY = 24 * HOUR;
export const RED = '#F2A08A';

/** Günün işi: telefonun takviminden ya da ders programından (lessonEvents). place: derslik; uri: dokununca açılan sayfa, yoksa takvimdeki kaydı açılır */
export type DayEvent = Event & { place?: string; uri?: string; /** Panom'un kendi işi (aheadOf): sınavın ya da konserin kendisi mi */ show?: boolean };
/** Çizim anında telefondan okunanlar */
export type Live = { battery?: Battery | null; media?: Media | null; events?: DayEvent[] | null; /** Telefonun çalacak ilk alarmı */ alarm?: number | null; photo?: string | null; /** Günün animesinin kapağı, data: adresi */ cover?: string | null; /** Tarihte bugünün fotoğrafları, adresine göre base64 */ shots?: Record<string, string>; /** Ufuk ve Pet widget'ı ana ekranda mı */ hills?: boolean; house?: boolean; icons?: Record<string, string | null>; /** Bildirim erişimi açık */ access?: boolean; /** Telefon akan zemini gösterebilir (Android 12) */ flows?: boolean; /** Az önce eklenen bardak, su oradan yükselir */ poured?: number; /** Çalma listesi kapakları, base64 */ covers?: Record<string, string | null>; /** İzlenen dizilerin kapakları, base64 */ shows?: Record<number, string | null>; /** İkimiz: çizimler; arriving, leaving: zarf yolda; drawing: gelen çizim çizilerek belirir */ pair?: { sketches?: Record<string, Stroke[] | null>; /** Fotoğraflar, base64 */ photos?: Record<string, string | null>; arriving?: boolean; leaving?: boolean; drawing?: boolean; /** Mangala: hamlelerin yalnızca ilk şu kadarı */ upto?: number }; /** Ağaca az önce bir kuş kondu */ lands?: boolean; /** Devre: karta soruluyor, düğmesine basıldı, oldu, cevap gelmedi */ card?: 'sor' | 'bas' | 'oldu' | 'sessiz' };
export type Panel = (s: State, W: number, H: number, now: number, live: Live, preview?: boolean, look?: number) => Drawing;

type Action = Omit<Hit, 'x' | 'y' | 'w' | 'h'>;
/** Panom'un kendi ekranı */
export const page = (uri: string, label: string): Action => ({ action: 'OPEN_URI', data: { uri }, label });
export const settings = (name: string): Action => page(`panom://ayar/${name}`, 'Ayarla');
export const phone = (uri: string, label: string): Action => ({ action: 'OPEN_URI', data: { uri, external: true }, label });
export const openEvent = (e: DayEvent, label = e.title): Action => (e.uri ? page(e.uri, label) : phone(`content://com.android.calendar/events/${e.id}`, label));
/** ", A101" */
export const placeOf = (e: DayEvent) => (e.place ? `, ${e.place}` : '');
/** İşin zamanı ve yeri: "Yarın 09:30, B204", "Şimdi, bitiş 15:20, A101". w enine sığmıyorsa önce söz, sonra yer düşer */
export function whenOf(e: DayEvent, now: number, w: number, size: number, day = ''): string {
  const [from, till] = [`${day} ${clockOf(e.begin)}`.trim(), `${clockOf(e.end)}`];
  const list = e.allDay ? [day || 'Tüm gün'] : e.begin <= now ? [`Şimdi, bitiş ${till}${placeOf(e)}`, `Bitiş ${till}${placeOf(e)}`, `Şimdi, bitiş ${till}`, `Bitiş ${till}`] : [from + placeOf(e), from];
  return list.find(q => widthOf(q, size) <= w) ?? list.at(-1)!;
}
/** Telefonun kendi saati ve takvimi */
export const CLOCK: Action = { action: 'OPEN_SYSTEM', data: { what: 'clock' }, label: 'Saat uygulamasını aç' };
export const CALENDAR: Action = { action: 'OPEN_SYSTEM', data: { what: 'calendar' }, label: 'Takvimi aç' };
export const command = (c: string, label: string): Action => ({ action: 'NATIVE', data: { command: c }, label });

/** Çizim en az bw x bh birimlik bir alana yapılır, widget'ın gerçek boyutuna orantılı büyür ya da küçülür. */
export class Pad {
  svg = '';
  hits: Hit[] = [];
  natives: NonNullable<Drawing['natives']> = [];
  readonly k: number;
  readonly w: number;
  readonly h: number;
  constructor(readonly t: Theme, readonly W: number, readonly H: number, bw: number, bh: number, most = 1.35) {
    this.k = Math.min(W / bw, H / bh, most);
    this.w = W / this.k;
    this.h = H / this.k;
  }
  put(...parts: string[]) {
    this.svg += parts.join('');
  }
  /** Küçülen çizimde de okunacak yazı boyu: ekranda least dp. En küçük kartlarda yer yoktur, orada ancak üçte bir büyür */
  read(size: number, least = 12.1) {
    return Math.max(size, Math.min(size * 1.33, least / this.k));
  }
  tap(x: number, y: number, w: number, h: number, a: Action) {
    const k = this.k;
    this.hits.push({ x: x * k, y: y * k, w: w * k, h: h * k, ...a });
  }
  native(action: NonNullable<Drawing['natives']>[number]['action'], x: number, y: number, w: number, h: number, data: Record<string, unknown>) {
    const k = this.k;
    this.natives.push({ action, x: x * k, y: y * k, w: w * k, h: h * k, data: typeof data.size === 'number' ? { ...data, size: data.size * k } : data });
  }
  round(name: Parameters<typeof icon>[0], cx: number, cy: number, r: number, strong: boolean, a: Action) {
    this.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${strong ? this.t.accent : '#FFFFFF'}" fill-opacity="${strong ? 1 : 0.14}"/>`, icon(name, cx, cy, r * 1.08, strong ? this.t.onAccent : this.t.ink, strong ? 2.5 : 2.2));
    this.tap(cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8, a);
  }
  pill(label: string, x: number, y: number, w: number, h: number, a: Action, name?: Parameters<typeof icon>[0]) {
    let size = Math.min(14.5, h * 0.46);
    while (widthOf(label, size, true) + (name ? 20 : 0) > w - 18 && size > 10) size -= 0.5;
    const tw = widthOf(label, size, true) + (name ? 20 : 0);
    const x0 = x + (w - tw) / 2;
    this.put(box(x, y, w, h, h / 2, this.t.accent), name ? icon(name, x0 + 7, y + h / 2, 15, this.t.onAccent, 2.6) + text(label, x0 + 20, y + h / 2 + size * 0.36, size, this.t.onAccent, { bold: true }) : text(label, x + w / 2, y + h / 2 + size * 0.36, size, this.t.onAccent, { anchor: 'middle', bold: true }));
    this.tap(x, y - 3, w, h + 6, a);
  }
  /** Zemini alttan part kadar (0-1) dolduran su */
  level(part: number, color: string) {
    if (part > 0) this.put(still(this.w, this.h, part, color, 24 / this.k));
  }
  /** Gösterilecek bir şey yokken: ne olduğu ve tek düğme */
  invite(name: Parameters<typeof icon>[0], title: string, label: string, a: Action): Drawing {
    if (isLow(this.W, this.H)) {
      // Tek sırada yazı solda, düğme sağda
      const p = new Pad(this.t, this.W, this.H, 300, 96);
      const w = widthOf(label, 14.5, true) + 32;
      const { lines, size } = fill(title, p.w - w - 46, 62, 17, 13);
      p.tap(0, 0, p.w, p.h, a);
      lines.forEach((l, i) => p.put(text(l, 18, p.h / 2 + size * (0.36 + (i - (lines.length - 1) / 2) * 1.24), size, p.t.ink)));
      p.pill(label, p.w - w - 14, p.h / 2 - 18, w, 36, a);
      return p.done();
    }
    const cy = this.h / 2;
    const w = Math.min(this.w - 28, Math.max(110, widthOf(label, 14.5, true) + 32));
    // Uzun söz kesilmez: yer varsa üçüncü satıra iner, simge ile düğme o kadar açılır
    const { lines, size } = fill(title, this.w - 28, this.h >= 140 ? 54 : 36, 14.5, 12.5);
    const more = Math.max(0, lines.length - 2) * 9;
    if (this.h >= 124) this.put(icon(name, this.w / 2, cy - 38 - more, 30, this.t.accent, 1.8));
    lines.forEach((l, i) => this.put(text(l, this.w / 2, cy - 3 - more + i * 18 - Math.min(1, lines.length - 1) * 6, size, this.t.ink, { anchor: 'middle' })));
    this.pill(label, (this.w - w) / 2, cy + 20 + more, w, 32, a);
    this.hits.unshift({ x: 0, y: 0, w: this.W, h: this.H, ...a });
    return this.done();
  }
  done(ground = true): Drawing {
    return { svg: sheet(this.t, this.W, this.H, `<g transform="scale(${this.k.toFixed(4)})">${this.svg}</g>`, ground), hits: this.hits, natives: this.natives };
  }
  /** Zeminde oynayan suyla biter. rise: az önce eklenen, su o kadar aşağıdan yükselir */
  flow(part: number, rise: number, color: string, under = ''): Drawing {
    return flow(this.done(false), this.t, this.W, this.H, part, rise, color, under);
  }
}

/** Yazının içinde durduğu su, renginden biraz koyu: açık temalarda sayı suda soluyordu */
const calm = (color: string) => mix(color, '#000000', 0.15);
/** Parlak suyla biter: sözler suyun içinde koyu, üstünde açık renktir. Su çalkalanırken sınır yer değiştirir, o yüzden ikisinin de kenarı öteki renktedir. moves: suyu telefon oynatır */
function inWater(p: Pad, part: number, rise: number, base: string, moves: boolean, words: (ink: string) => string): Drawing {
  const { t } = p;
  const s = shiny(t, p.W, p.H, part, base, p.k);
  const say = (clip: string, ink: string, edge: string) => `<g clip-path="url(#${clip})">${words(ink).replace(/<text /g, `<text stroke="${edge}" stroke-width="3" stroke-linejoin="round" stroke-opacity="0.7" `)}${words(ink)}</g>`;
  p.svg = `${moves ? '' : s.still}${s.clips}${say('hava', t.ink, t.ground[1])}${say('icinde', t.onAccent, s.color)}${p.svg}`;
  return moves ? flow(p.done(false), t, p.W, p.H, part, rise, s.color, s.under) : p.done();
}

/** Bir satıra sığan en büyük boy */
export const fit = (s: string, room: number, most: number, least = 13) => Math.max(least, Math.min(most, room / widthOf(s, 1, true)));
export const isWide = (W: number, H: number) => W / H >= 1.4;
/** Müziğin inebildiği en basık boylar, 60 dp'den başlar: 4×1 ile 2×1 ve 3×1 */
const isFlat = (W: number, H: number) => W >= 300 && H < 100;
const isSlim = (W: number, H: number) => isWide(W, H) && (W < 250 ? H < 130 : W < 300 && H < 100);
/** Tek sıralık yer (4×1). Orada çizim küçültülmez, daha azı gösterilir: 300×96 birime çizilen yazı okunur boyda kalır */
export const isLow = (W: number, H: number) => W >= 250 && H < 130;
export const mid = { anchor: 'middle' as const };
export const end = { anchor: 'end' as const };

/** Soldan başlayan ince çubuk, part 0-1 */
export const bar = (x: number, y: number, w: number, part: number, color: string, h = 8) => box(x, y, w, h, h / 2, '#FFFFFF', 'fill-opacity="0.14"') + (part > 0 ? box(x, y, Math.max(h, w * Math.min(1, part)), h, h / 2, color) : '');

// ---- 1 Takvim
/** Tüm gün süren etkinlik takvimde UTC gününe yazılır */
const dayOf = (e: Event, ms: number) => (e.allDay ? new Date(ms).toISOString().slice(0, 10) : dayKey(ms));
/** Dolu gün, altında nokta durur: bitmemiş işi, konulu hedefinin sınavı ya da takvimde bir şeyi olan. Tekrarlı işin bitmişi yalnız kendi gününündür */
const isBusy = (s: State, events: Event[], key: string, now: number) =>
  todosOn(s, key, now).some(x => x.day && !(x.done && key <= x.day)) || s.goals.some(g => g.steps && g.until === key) || events.some(e => dayOf(e, e.begin) <= key && key <= dayOf(e, e.end - 1));
const WEEKDAYS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];
/** Noktalar için takvimde bakılan aralık: gösterilen ay (by: bu aydan kaç ay ileride), bu aysa 4×1'deki haftasıyla */
export function monthSpan(now: number, by: number): [from: number, to: number] {
  const d = new Date(now);
  const at = (month: number, date: number) => new Date(d.getFullYear(), d.getMonth() + month, date).getTime();
  const monday = d.getDate() - ((d.getDay() + 6) % 7);
  return by ? [at(by, 1), at(by + 1, 1)] : [Math.min(at(0, 1), at(0, monday)), Math.max(at(1, 1), at(0, monday + 7))];
}
/** Tek sıralık yere ay sığmaz: bu hafta durur, dolu günlerin altında nokta */
function thisWeek(s: State, W: number, H: number, now: number, events: Event[]): Drawing {
  const p = new Pad(themeOf(s.theme), W, H, 300, 96);
  const { t } = p;
  const d = new Date(now);
  const cy = p.h / 2;
  const holiday = holidayOf(dayKey(+d));
  p.tap(0, 0, p.w, p.h, CALENDAR);
  p.put(text(String(d.getDate()), 15, cy - 1, 42, t.ink, { bold: true }), text(DAYS[d.getDay()], 16, cy + 18, 14, t.ink), text(cut(holiday ?? MONTHS[d.getMonth()], 80, 13), 16, cy + 35, 13, holiday ? t.sun : t.soft));
  p.put(path(`M97 16L97 ${n(p.h - 16)}`, '#FFFFFF', 1, 'stroke-opacity="0.2"'));
  const cw = (p.w - 102 - 8) / 7;
  WEEKDAYS.forEach((name, i) => {
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + i);
    const key = dayKey(at.getTime());
    const is = key === dayKey(now);
    const cx = 102 + (i + 0.5) * cw;
    p.put(text(name, cx, cy - 22, 13, t.soft, mid), is ? `<circle cx="${n(cx)}" cy="${n(cy + 5)}" r="14.2" fill="${t.accent}"/>` : '');
    p.put(text(String(at.getDate()), cx, cy + 11, 16.5, is ? t.onAccent : i > 4 || holidayOf(dayKey(+at)) ? t.sun : t.ink, { ...mid, bold: is }));
    if (isBusy(s, events, key, now)) p.put(`<circle cx="${n(cx)}" cy="${n(cy + 28)}" r="2.4" fill="${t.sun}"/>`);
  });
  return p.done();
}
/** look 0: ay, 1: yalnız bugün, 2: koparmalı takvim (yaprak.ts) */
export const calendar: Panel = (s, W, H, now, live, _preview, look = 0) => {
  if (look === 2) return leaf(s, W, H, now);
  if (look === 1) {
    const low = isLow(W, H);
    const p = new Pad(themeOf(s.theme), W, H, low ? 300 : 150, low ? 96 : 150, 2);
    const { t } = p;
    const d = new Date(now);
    const holiday = holidayOf(dayKey(+d));
    const cy = p.h / 2;
    p.tap(0, 0, p.w, p.h, CALENDAR);
    if (low) {
      const [date, day, under] = [String(d.getDate()), DAYS[d.getDay()], holiday ?? `${MONTHS[d.getMonth()]} ${d.getFullYear()}`];
      const dw = widthOf(date, 72, true);
      const x = (p.w - dw - 16 - Math.max(widthOf(day, 23, true), widthOf(under, 16))) / 2;
      p.put(text(date, x, cy + 26, 72, t.ink, { bold: true }), text(day, x + dw + 16, cy, 23, d.getDay() % 6 ? t.accent : t.sun, { bold: true }), text(under, x + dw + 16, cy + 23, 16, holiday ? t.sun : t.soft));
      return p.done();
    }
    p.put(text(DAYS[d.getDay()], p.w / 2, cy - 42, 17, d.getDay() % 6 ? t.accent : t.sun, { ...mid, bold: true }), text(String(d.getDate()), p.w / 2, cy + 27, 76, t.ink, { ...mid, bold: true }), text(cut(holiday ?? `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, p.w - 20, 15), p.w / 2, cy + 54, 15, holiday ? t.sun : t.soft, mid));
    return p.done();
  }
  if (isLow(W, H)) return thisWeek(s, W, H, now, live.events ?? []);
  const wide = W / H >= 1.6;
  const p = new Pad(themeOf(s.theme), W, H, wide ? 320 : 160, wide ? 164 : 176, 1.6);
  const { t } = p;
  const today = new Date(now);
  const shown = new Date(today.getFullYear(), today.getMonth() + s.month, 1);
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const x0 = wide ? 130 : 10;
  const gw = p.w - x0 - 10;
  if (wide) {
    const holiday = holidayOf(dayKey(+today));
    p.put(text(String(today.getDate()), 20, p.h / 2 + 8, 62, t.ink, { bold: true }), text(cut(DAYS[today.getDay()], 100, 16), 22, p.h / 2 + 32, 16, t.ink), text(cut(holiday ?? `${MONTHS[today.getMonth()]} ${today.getFullYear()}`, 104, 13), 22, p.h / 2 + 51, 13, holiday ? t.sun : t.soft));
    p.put(path(`M${x0 - 4} 20L${x0 - 4} ${n(p.h - 20)}`, '#FFFFFF', 1, 'stroke-opacity="0.2"'));
  }
  p.tap(0, 0, p.w, p.h, s.month ? phone(`content://com.android.calendar/time/${shown.getTime()}`, 'Takvimi aç') : CALENDAR);
  // Uzun boyda ayın üstünde kalan yere bugün büyük yazılır
  const dy = !wide && p.h > 300 ? 124 : 0;
  if (dy) p.put(text(DAYS[today.getDay()], p.w / 2, 38, 18, today.getDay() % 6 ? t.accent : t.sun, { ...mid, bold: true }), text(String(today.getDate()), p.w / 2, 112, 84, t.ink, { ...mid, bold: true }));
  const other = year === today.getFullYear() ? '' : ` ${year}`;
  // Yılı da yazılan ay oklara sığmıyorsa küçülür, uzun aylar kısa adıyla yazılır
  const title = other && widthOf(MONTHS[month] + other, 13.5, true) > gw - 73 ? MONTHS[month].slice(0, 3) + other : MONTHS[month] + other;
  const tz = fit(title, gw - 73, 16, 11);
  p.put(text(cut(title, gw - 70, tz, true), x0 + 8, dy + 30, tz, t.ink, { bold: true }));
  if (s.month) p.tap(x0, dy + 6, gw - 68, 36, { action: 'MONTH', data: { by: 0 }, label: 'Bu aya dön' });
  if (p.k > 0.75) p.round('left', x0 + gw - 46, dy + 24, 12, false, { action: 'MONTH', data: { by: -1 }, label: 'Önceki ay' });
  if (p.k > 0.75) p.round('right', x0 + gw - 16, dy + 24, 12, false, { action: 'MONTH', data: { by: 1 }, label: 'Sonraki ay' });
  const first = (shown.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const rows = Math.ceil((first + count) / 7);
  const cw = gw / 7;
  const top = dy + 58;
  const rh = Math.min(cw * 1.5, (p.h - top - 8) / rows);
  const size = Math.min(13.5, rh * 0.66);
  WEEKDAYS.forEach((d, i) => p.put(text(d, x0 + (i + 0.5) * cw, top - 4, p.read(11), t.soft, mid)));
  for (let d = 1; d <= count; d++) {
    const at = first + d - 1;
    const cx = x0 + ((at % 7) + 0.5) * cw;
    const cy = top + (Math.floor(at / 7) + 0.5) * rh + 1;
    const is = !s.month && d === today.getDate();
    const key = dayKey(new Date(year, month, d, 12).getTime());
    if (is) p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(Math.min(cw, rh) / 2 + 0.5)}" fill="${t.accent}"/>`);
    p.put(text(String(d), cx, cy + size * 0.36, size, is ? t.onAccent : at % 7 > 4 || holidayOf(key) ? t.sun : t.ink, { ...mid, bold: is }));
    if (isBusy(s, live.events ?? [], key, now)) p.put(`<circle cx="${n(cx)}" cy="${n(cy + size * 0.36 + Math.max(3.6, rh * 0.13))}" r="${n(Math.max(1.5, size * 0.12))}" fill="${is ? t.onAccent : t.sun}"/>`);
  }
  return p.done();
};

// ---- 2 Geri sayım
/** Yaklaşan tarihler, en yakını önce */
export function upcoming(s: State, now: number) {
  const today = fromKey(dayKey(now)).getTime();
  return s.countdowns
    .map(c => {
      let date = fromKey(c.date);
      let from = fromKey(c.from).getTime();
      if (c.yearly) {
        date = new Date(new Date(now).getFullYear(), date.getMonth(), date.getDate());
        if (date.getTime() < today) date = new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
        from = new Date(date.getFullYear() - 1, date.getMonth(), date.getDate()).getTime();
      }
      const left = Math.round((date.getTime() - today) / DAY);
      const whole = Math.max(1, Math.round((date.getTime() - from) / DAY));
      return { id: c.id, name: c.name, date: date.getTime(), left, whole, part: Math.max(0, Math.min(1, 1 - left / whole)) };
    })
    .filter(c => c.left >= 0)
    .sort((a, b) => a.left - b.left);
}
const dayText = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const leftText = (left: number) => (left ? `${left} gün` : 'Bugün');
/** Geri sayımın tek sıralık hâli: sayı solda, ad ve sonrakiler yanında */
function lowCountdown(s: State, W: number, H: number, list: ReturnType<typeof upcoming>, at: number, tap: Action, big: boolean): Drawing {
  const p = new Pad(themeOf(s.theme), W, H, 300, 96);
  const { t } = p;
  const c = list[at];
  const cy = p.h / 2;
  p.tap(0, 0, p.w, p.h, tap);
  if (big) {
    const word = c.left ? String(c.left) : 'Bugün';
    // Ad sığmıyorsa sayı biraz küçülür
    const [size, x, { lines, size: z }] = [0.5, 0.36].map((share): [number, number, ReturnType<typeof fill>] => {
      const own = Math.min(68, (p.w * share) / widthOf(word, 1, true));
      const at = 32 + widthOf(word, own, true);
      return [own, at, fill(c.name, (p.w - at - 14) / 1.06, 44, 20, 13)];
    }).reduce((a, b) => (a[2].lines.join(' ') === c.name ? a : b));
    const y = cy - 16 - (lines.length - 1) * z * 0.6;
    p.put(text(word, 15, cy - 8 + size * 0.36, size, t.ink, { bold: true }), ...lines.map((l, i) => text(l, x, y + i * z * 1.2, z, t.ink, { bold: true })), text(c.left ? 'gün kaldı' : dayText(c.date), x, y + (lines.length - 1) * z * 1.2 + 20, 14.5, t.soft), bar(18, p.h - 20, p.w - 36, c.part, t.sun));
    return p.done();
  }
  const r = p.h / 2 - 14;
  const cx = r + 18;
  p.put(track(cx, cy, r, 8), arc(cx, cy, r, 0, 360 * c.part, t.sun, 8));
  if (c.left) p.put(text(String(c.left), cx, cy + 4, fit(String(c.left), r * 1.4, r * 0.8), t.ink, { ...mid, bold: true }), text('gün', cx, cy + 19, 13, t.soft, mid));
  else p.put(text('Bugün', cx, cy + 6, 17, t.ink, { ...mid, bold: true }));
  const x = cx + r + 22;
  if (list.length === 1) {
    const { lines, size } = fill(c.name, (p.w - x - 14) / 1.06, 50, 22, 13);
    const y = cy - 2 - (lines.length - 1) * size * 0.6;
    p.put(...lines.map((l, i) => text(l, x, y + i * size * 1.2, size, t.ink, { bold: true })), text(dayText(c.date), x, y + (lines.length - 1) * size * 1.2 + 21, 14.5, t.soft));
    return p.done();
  }
  // Halkadakinin altında sıradakiler
  const rows = Math.min(3, list.length);
  for (let i = 0; i < rows; i++) {
    const q = list[(at + i) % list.length];
    const y = cy + (i - (rows - 1) / 2) * 26 + 5.4;
    // Sayısı zaten halkada olanın tarihi, adına yer kalıyorsa yazılır
    const day = i ? leftText(q.left) : dayText(q.date);
    const v = i || widthOf(q.name, 15, true) + widthOf(day, 14) <= p.w - x - 26 ? day : '';
    p.put(text(cut(q.name, p.w - x - (v ? 26 : 16) - widthOf(v, 14, i > 0), 15, !i), x, y, 15, t.ink, { bold: !i }), text(v, p.w - 16, y, 14, i ? t.accent : t.soft, { ...end, bold: i > 0 }));
  }
  return p.done();
}
/** look 0: halka, 1: büyük sayı, 2: zirve */
export const countdown: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const list = upcoming(s, now);
  const wide = !look && isWide(W, H) && list.length > 1;
  const p = new Pad(themeOf(s.theme), W, H, wide ? 320 : 150, wide ? 150 : 164, 1.7);
  const { t } = p;
  if (!list.length) return p.invite('plus', 'Beklediğin bir gün', 'Tarih ekle', settings('GeriSayimWidget'));
  const at = s.countdown % list.length;
  const c = list[at];
  const tap = list.length > 1 ? { action: 'NEXT_COUNTDOWN', label: `${c.name}, ${c.left} gün. Sonraki tarih` } : settings('GeriSayimWidget');
  if (look === 2) return summit(s, W, H, now, c, tap);
  if (isLow(W, H)) return lowCountdown(s, W, H, list, at, tap, look === 1);
  p.tap(0, 0, p.w, p.h, tap);
  if (look === 1) {
    const word = c.left ? String(c.left) : 'Bugün';
    const size = Math.min(p.h * 0.5, (p.w - 40) / widthOf(word, 1, true));
    const y = (p.h + size * 0.72) / 2 - 2;
    p.put(text(cut(c.name, p.w - 36, 16), 18, 32, 16, t.soft), text(word, 17, y, size, t.ink, { bold: true }), text(c.left ? 'gün kaldı' : '', 18, y + 20, 14, t.soft), bar(18, p.h - 24, p.w - 36, c.part, t.sun));
    return p.done();
  }
  const zone = wide ? Math.min(p.h, 150) : p.w;
  const top = 34;
  // Uzun boyda halkanın altındaki yere sıradakiler iner
  const more = !wide && p.h > 300 ? Math.min(list.length - 1, 3) : 0;
  const high = p.h - more * 44 - (more ? 10 : 0);
  const r = Math.min(zone / 2 - 16, (high - top - 14) / 2);
  const cx = zone / 2 + (wide ? 4 : 0);
  // Uzun boyda halka boşlukta tek başına durmasın: adı üstünde, günü altında büyük yazılır
  const roomy = !wide && high > 250;
  const cy = roomy ? high / 2 : top + (high - top - 14) / 2;
  if (roomy) {
    const d = new Date(c.date);
    const day = dayText(c.date);
    const gap = cy - r - 4;
    const { lines, size } = fill(c.name, p.w - 24, gap - 20, 24, 12);
    lines.forEach((l, i) => p.put(text(l, cx, gap / 2 + (i - (lines.length - 1) / 2) * size * 1.24 + size * 0.36, size, t.ink, { ...mid, bold: true })));
    p.put(text(day, cx, high - gap / 2 - 1, fit(day, p.w - 24, 28), t.ink, { ...mid, bold: true }), text(`${DAYS[d.getDay()]}${d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`}`, cx, high - gap / 2 + 21, 16, t.soft, mid));
  } else p.put(text(cut(c.name, zone - 20, 15), cx, 26, 15, t.soft, mid));
  p.put(track(cx, cy, r, 8), arc(cx, cy, r, 0, 360 * c.part, t.sun, 8));
  if (!c.left) p.put(text('Bugün', cx, cy + r * 0.16, r * 0.46, t.ink, { ...mid, bold: true }));
  else {
    const size = Math.min(r * 0.86, (r * 1.45) / (0.6 * String(c.left).length));
    p.put(text(String(c.left), cx, cy + size * 0.24, size, t.ink, { ...mid, bold: true }), text('gün', cx, cy + size * 0.24 + 19, 13.5, t.soft, mid));
  }
  if (wide) {
    const rows = Math.min(list.length - 1, Math.floor((p.h - 24) / 42));
    const x = zone + 18;
    const rh = Math.min(48, (p.h - 24) / rows);
    const y0 = (p.h - rh * rows) / 2;
    // Bir ad bile sığmıyorsa adlar bütün satırı alır, gün sayıları tarihlerin yanına iner
    const tight = Array.from({ length: rows }, (_, i) => list[(at + 1 + i) % list.length]).some(q => widthOf(q.name, 15) > p.w - x - 22 - widthOf(leftText(q.left), 15, true));
    for (let i = 0; i < rows; i++) {
      const q = list[(at + 1 + i) % list.length];
      const y = y0 + i * rh;
      const v = leftText(q.left);
      p.put(text(cut(q.name, p.w - x - (tight ? 16 : 22 + widthOf(v, 15, true)), 15), x, y + rh / 2 - 1, 15, t.ink), text(v, p.w - 16, y + rh / 2 + (tight ? 15 : 5), 15, t.accent, { ...end, bold: true }));
      if (!tight || widthOf(dayText(q.date), 12) + widthOf(v, 15, true) < p.w - x - 24) p.put(text(dayText(q.date), x, y + rh / 2 + 15, 12, t.soft));
    }
  }
  for (let i = 0; i < more; i++) {
    const q = list[(at + 1 + i) % list.length];
    const y = high + i * 44;
    p.put(path(`M16 ${n(y)}L${n(p.w - 16)} ${n(y)}`, '#FFFFFF', 1, 'stroke-opacity="0.18"'), text(cut(q.name, p.w - 32, 14), 16, y + 19, 14, t.ink), text(leftText(q.left), 16, y + 36, 13.5, t.accent, { bold: true }));
  }
  return p.done();
};

// ---- 3 Analog saat
/** look 0: çizgili, 1: rakamlı, 2: sade */
export const analog: Panel = (s, W, H, now, _live, preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 96 : 150, 3);
  const { t } = p;
  // Uzun boyda kadran üstte durur, gün ve hava altına iner
  const tall = p.h > 300;
  const side = Math.min(p.h, wide ? p.w / 2 + 10 : p.w);
  const r = side / 2 - (low ? 8 : 12);
  const cx = wide ? side / 2 + 6 : p.w / 2;
  const cy = tall ? side / 2 + 6 : p.h / 2;
  const d = new Date(now);
  const weather = page('panom://hava', 'Hava durumunu aç');
  p.tap(0, 0, wide ? side + 14 : p.w, p.h, CLOCK);
  if (wide) p.tap(side + 14, 0, p.w - side - 14, p.h / 2 + 18, CALENDAR);
  if (wide) p.tap(side + 14, p.h / 2 + 18, p.w - side - 14, p.h / 2 - 18, weather);
  // Gün kol saatindeki gibi yanda durur: altta dururken kollar saatlerce üstünden geçiyordu. Rakamlıda o yandaki rakamın yerine geçer
  const dated = !wide && !tall;
  /** Resim sonraki çizime kadar kalır: önündeki bir saatte iki kolun o yanı örttüğü dakikalar, yakındaki daha ağır */
  const hidden = (side: number) => Array.from({ length: 60 }, (_, i) => {
    const m = d.getHours() * 60 + d.getMinutes() + i;
    return [m * 6, m / 2].some(a => Math.abs(((a - side + 540) % 360) - 180) < 30) ? 60 - i : 0;
  }).reduce<number>((a, b) => a + b, 0);
  const left = hidden(270) < hidden(90);
  // Küçük kadranda yalnız dört ana rakam okunur, aralarına çizgi gelir
  const few = r * p.k < 52;
  if (look === 1)
    for (let i = 1; i <= 12; i++) {
      if (dated && i === (left ? 9 : 3)) continue;
      const [x, y] = polar(cx, cy, r * 0.84, i * 30);
      const z = r * (few ? 0.3 : 0.21);
      if (few && i % 3) p.put(path(`M${polar(cx, cy, r * 0.82, i * 30).map(n).join(' ')}L${polar(cx, cy, r * 0.94, i * 30).map(n).join(' ')}`, t.soft, r * 0.04));
      else p.put(text(String(i), x, y + z * 0.357, z, i % 3 ? t.soft : t.ink, { ...mid, bold: i % 3 === 0 }));
    }
  if (look === 2) p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#FFFFFF" fill-opacity="0.08" stroke="${t.ink}" stroke-opacity="0.35" stroke-width="1.5"/>`);
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    if (look === 1 || (look === 2 && i % 15)) continue;
    const [x1, y1] = polar(cx, cy, look === 2 ? r * 0.93 : r, i * 6);
    const [x2, y2] = polar(cx, cy, r * (look === 2 ? 0.84 : big ? 0.87 : 0.95), i * 6);
    p.put(path(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`, t.ink, big ? r * 0.04 : r * 0.018, `stroke-opacity="${big ? 0.9 : 0.35}"`));
  }
  if (dated) p.put(text(`${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`, cx + r * (look === 1 ? 0.66 : 0.5) * (left ? -1 : 1), cy + r * 0.07, r * 0.19, t.ink, mid));
  if (preview) {
    const hand = (a: number, far: number, back: number, w: number, c: string) => {
      const [x1, y1] = polar(cx, cy, r * far, a);
      const [x2, y2] = polar(cx, cy, -r * back, a);
      p.put(path(`M${n(x2)} ${n(y2)}L${n(x1)} ${n(y1)}`, c, r * w));
    };
    const m = d.getMinutes() + d.getSeconds() / 60;
    hand((d.getHours() % 12) * 30 + m / 2, 0.5, 0.11, 0.1, t.ink);
    hand(m * 6, 0.77, 0.13, 0.065, t.ink);
    hand(d.getSeconds() * 6, 0.86, 0.2, 0.028, t.sun);
  } else {
    const a = r / 0.45;
    p.native('ANALOG', cx - a / 2, cy - a / 2, a, a, { color: t.ink, second: t.sun });
  }
  p.put(preview ? `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.06)}" fill="${t.sun}"/>` : '');
  if (dated) return p.done();
  const { place } = s;
  const hour = nowOf(s.weather, now);
  const day = `${MONTHS[d.getMonth()]}, ${DAYS[d.getDay()]}`;
  if (tall) {
    const y = (side + p.h) / 2 - (hour ? 14 : -20);
    p.tap(0, side + 6, p.w, y + 26 - side - 6, CALENDAR);
    p.tap(0, y + 26, p.w, p.h - y - 26, weather);
    p.put(text(String(d.getDate()), cx, y, 60, t.ink, { ...mid, bold: true }), text(day, cx, y + 23, fit(day, p.w - 18, 15.5, 11), t.soft, mid));
    if (!hour) return p.done();
    const temp = deg(hour.temp);
    const x = cx - (widthOf(temp, 24, true) + 40) / 2;
    p.put(sky(t, hour.code, hour.day, x, y + 42, 34), text(temp, x + 42, y + 67, 24, t.ink, { bold: true }), snug(place.name, p.w - 20, 14, 11.5, cx, y + 92, t.soft, mid));
    return p.done();
  }
  const x = side + 22;
  const room = p.w - x - 12;
  const y = cy + (low ? (hour ? -5 : 9) : hour ? -20 : 12);
  p.put(text(String(d.getDate()), x, y, low ? 40 : 50, t.ink, { bold: true }), text(day, x + 1, y + (low ? 20 : 23), fit(day, room, 15, 11), t.soft));
  if (!hour) return p.done();
  const temp = deg(hour.temp);
  // Tek sırada yer adı derecenin yanına sığar, iki sırada altına iner
  if (low) {
    const w = room - 36 - widthOf(temp, 16, true);
    const z = fit(place.name, w, 15, 12.5);
    p.put(sky(t, hour.code, hour.day, x, y + 26, 22), text(temp, x + 28, y + 43, 16, t.ink, { bold: true }), text(cut(place.name, w, z), x + 34 + widthOf(temp, 16, true), y + 43, z, t.soft));
  } else p.put(sky(t, hour.code, hour.day, x - 1, y + 32, 30), text(temp, x + 37, y + 55, 23, t.ink, { bold: true }), snug(place.name, room, 13.5, 11, x + 1, y + 76, t.soft));
  return p.done();
};

// ---- 4 Pil
/** look 0: halka, 1: dolan zemin, 2: çubuk, 3: derin ve koyu sıvı, 4: parlağı */
export const battery: Panel = (s, W, H, now, live, preview, look = 0) => {
  // Süre bilinene kadar (ilk bir saat, bir de şarjdayken) halka durur
  const early = look === 5;
  const known = early && lasting(s, W, H, now, live);
  if (known) return known;
  if (early) look = 0;
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, !look && isLow(W, H) ? 96 : wide ? 130 : 160, 2);
  const { t } = p;
  const b = live.battery;
  const level = b?.level ?? 0;
  const tone = b?.charging ? t.sun : level <= 20 ? RED : t.accent;
  p.tap(0, 0, p.w, p.h, { action: 'REFRESH', label: b ? `Pil yüzde ${level}` : 'Pili oku' });
  const word = !b ? 'Pil okunamadı' : b.charging ? (level >= 100 ? 'Doldu' : 'Şarj oluyor') : level <= 20 ? 'Pil az' : early ? 'Birazdan belli olur' : 'Telefon pili';
  if (look === 4) {
    const cy = p.h / 2;
    const heat = b ? `${n(b.heat).replace('.', ',')}°C` : '';
    return inWater(p, level / 100, 0, tone, level > 0 && s.motion && !preview && !!live.flows, ink =>
      text(b ? `%${level}` : '–', p.w / 2, cy + 16, 48, ink, { ...mid, bold: true }) + text(cut(word, p.w - 24, 14, true), p.w / 2, cy + 40, 14, ink, { ...mid, bold: true }) + (wide && heat ? text(heat, p.w - 16, 27, 15, ink, { ...end, bold: true }) : ''));
  }
  if (look) {
    const cy = p.h / 2;
    const full = look !== 2;
    const flows = full && !!b && level > 0 && s.motion && !preview && !!live.flows;
    const deep = look === 3 ? shiny(t, p.W, p.H, level / 100, tone, p.k, true) : null;
    if (!full) p.put(bar(20, cy + 13, p.w - 40, level / 100, tone, 16));
    else if (!flows && deep) p.put(deep.still);
    else if (!flows) p.level(level / 100, calm(tone));
    p.put(text(b ? `%${level}` : '–', full ? p.w / 2 : 19, cy + (full ? 16 : -4), 46, t.ink, { bold: true, anchor: full ? 'middle' : 'start' }));
    p.put(text(cut(word, p.w - 24, 14), full ? p.w / 2 : 20, cy + (full ? 40 : 48), 14, full ? t.ink : t.soft, { anchor: full ? 'middle' : 'start' }));
    return flows ? p.flow(level / 100, 0, deep?.color ?? calm(tone), deep?.under) : p.done();
  }
  const value = b ? `%${level}` : '–';
  if (wide) {
    // Sayı halkanın dışında büyür, ikisi birlikte ortada durur
    const r = p.h / 2 - 16;
    const room = p.w - 2 * r - 66;
    const size = fit(value, room, Math.min(56, p.h * 0.46));
    const under = [b && level > 20 && !b.charging && !early ? '' : word, b ? `${n(b.heat).replace('.', ',')}°C` : ''].filter(Boolean).join(', ');
    const z = fit(under, room * 1.06, 16, 11);
    const x = (p.w - 2 * r - 24 - Math.max(widthOf(value, size, true), widthOf(under, z))) / 2;
    const [cx, cy, x1] = [x + r, p.h / 2, x + 2 * r + 24];
    p.put(track(cx, cy, r, r * 0.2), b ? arc(cx, cy, r, 0, 3.6 * level, tone, r * 0.2) : '', icon(b?.charging ? 'bolt' : 'battery', cx, cy, r * 0.8, b?.charging ? t.sun : t.soft, 1.8));
    p.put(text(value, x1, cy + size * 0.24, size, t.ink, { bold: true }), text(under, x1 + 1, cy + size * 0.24 + z * 1.5, z, b && b.heat >= 42 ? RED : t.soft));
    return p.done();
  }
  const r = Math.min(p.w / 2 - 20, (p.h - 56) / 2);
  const [cx, cy] = [p.w / 2, 16 + r + (p.h - 56 - 2 * r) / 2];
  p.put(track(cx, cy, r, r * 0.18), b ? arc(cx, cy, r, 0, 3.6 * level, tone, r * 0.18) : '');
  p.put(text(value, cx, cy + r * 0.19, r * 0.54, t.ink, { ...mid, bold: true }));
  if (b?.charging) p.put(icon('bolt', cx, cy - r * 0.5, r * 0.3, t.sun, 2.4));
  p.put(text(cut(word, p.w - 20, 14), p.w / 2, p.h - 15, 14, t.soft, mid));
  return p.done();
};

// ---- 5 Güneş ve ay
/** a: 0 yeni ay, 180 dolunay. Kuzey yarımkürede büyüyen ay sağdan aydınlanır. */
export function moon(cx: number, cy: number, r: number, a: number): string {
  const right = a <= 180 ? 1 : 0;
  const k = Math.cos((a * Math.PI) / 180);
  const bulge = k > 0 ? 1 - right : right;
  const lit = `M${n(cx)} ${n(cy - r)}A${n(r)} ${n(r)} 0 0 ${right} ${n(cx)} ${n(cy + r)}A${n(Math.abs(k) * r + 0.01)} ${n(r)} 0 0 ${bulge} ${n(cx)} ${n(cy - r)}Z`;
  const spot = (x: number, y: number, q: number) => `<circle cx="${n(cx + x * r)}" cy="${n(cy + y * r)}" r="${n(q * r)}" fill="#B8A98A" fill-opacity="0.42"/>`;
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#FFFFFF" fill-opacity="0.12"/><path d="${lit}" fill="#F4EBD3"/>` + (a > 70 && a < 290 ? spot(-0.32, -0.3, 0.19) + spot(0.34, 0.24, 0.26) + spot(-0.08, 0.56, 0.13) : '');
}
export const span = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`; };
/** look 0: ikisi birden, 1: yalnız güneş, 2: yalnız ay */
export const sunMoon: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, low ? 300 : wide ? 330 : 156, low ? 96 : wide ? 146 : 176, 1.7);
  const { t } = p;
  const { place } = s;
  const sun = sunTimes(now, place.lat, place.lon);
  const next = sunTimes(now + DAY, place.lat, place.lon);
  const a = moonAngle(now);
  const full = Math.round(toFullMoon(now) / DAY);
  p.tap(0, 0, p.w, p.h, settings('GunesAyWidget'));
  const day = sun && now >= sun.rise && now < sun.set;
  const word = !sun ? place.name : day ? `Batışa ${span(sun.set - now)}` : `Doğuşa ${span((now < sun.rise ? sun.rise : (next ?? sun).rise) - now)}`;
  const curve = (x: number, y: number, w: number, h: number) => {
    const f = (q: number) => [x + q * w, y + h - Math.sin(q * Math.PI) * h];
    const draw = (from: number, to: number) => Array.from({ length: 25 }, (_, i) => f(from + ((to - from) * i) / 24)).map(([px, py], i) => `${i ? 'L' : 'M'}${n(px)} ${n(py)}`).join('');
    const q = sun ? Math.max(0, Math.min(1, (now - sun.rise) / (sun.set - sun.rise))) : 0;
    p.put(path(draw(0, 1), '#FFFFFF', 2, 'stroke-opacity="0.32" stroke-dasharray="2 5"'), path(`M${n(x - 6)} ${n(y + h)}L${n(x + w + 6)} ${n(y + h)}`, '#FFFFFF', 1, 'stroke-opacity="0.25"'));
    if (day) {
      const [sx, sy] = f(q);
      p.put(path(draw(0, q), t.sun, 3), `<circle cx="${n(sx)}" cy="${n(sy)}" r="8" fill="${t.sun}"/>`);
    }
    if (sun) p.put(text(clockOf(sun.rise), x - 6, y + h + 19, 13, t.ink), text(clockOf(sun.set), x + w + 6, y + h + 19, 13, t.ink, end));
  };
  const moonWord = full === 0 ? 'Dolunay' : `Dolunaya ${full} gün`;
  if (low && look < 2) {
    // Tek sırada yay basıklaşır; ay yalnız adıyla durur
    const mw = look ? 0 : 92;
    p.put(text(word, 18, 26, fit(word, p.w - mw - 32, 15.5, 11), t.ink, { bold: true }));
    if (look && widthOf(word, 15.5, true) + widthOf(place.name, 13.5) < p.w - 48) p.put(text(place.name, p.w - 18, 26, 13.5, t.soft, end));
    curve(26, 38, p.w - mw - 52, p.h - 38 - 27);
    if (look) return p.done();
    const [mx, name] = [p.w - mw / 2 - 10, moonName(a)];
    const r = (p.h - 50) / 2;
    p.put(pane(t, p.w - mw - 10, 10, mw, p.h - 20), moon(mx, 16 + r, r, a), text(name, mx, p.h - 19, fit(name, mw - 10, 14, 11), t.ink, { ...mid, bold: true }));
    return p.done();
  }
  if (look === 1) {
    const ch = Math.min(p.h - 96, (p.w - 52) * 0.7);
    p.put(text(cut(word, p.w - 32, wide ? 17 : fit(word, p.w - 32, 14, 12), true), 18, 30, wide ? 17 : fit(word, p.w - 32, 14, 12), t.ink, { bold: true }), snug(place.name, p.w - 36, 12.5, 11, 18, 47, t.soft));
    curve(26, 62 + (p.h - 96 - ch) / 2, p.w - 52, ch);
    return p.done();
  }
  if (look === 2) {
    const r = wide ? p.h / 2 - (low ? 13 : 18) : Math.min(p.w / 2 - 24, (p.h - 76) / 2);
    const [cx, cy] = wide ? [22 + r, p.h / 2] : [p.w / 2, (p.h - 46) / 2];
    const [x, y, o] = wide ? [cx + r + 24, p.h / 2 - 2, {}] : [cx, p.h - 36, mid];
    const w = wide ? p.w - x - 14 : p.w - 24;
    p.put(moon(cx, cy, r, a), text(cut(moonName(a), w, wide ? 20 : 16, true), x, y, wide ? 20 : 16, t.ink, { ...o, bold: true }), text(cut(moonWord, w, 14), x, y + 21, 14, t.soft, o));
    return p.done();
  }
  if (wide) {
    const mw = Math.min(118, p.w * 0.36);
    p.put(text(cut(word, p.w - mw - 40, 15, true), 18, 30, 15, t.ink, { bold: true }), snug(place.name, p.w - mw - 40, 12.5, 11, 18, 47, t.soft));
    curve(26, 58, p.w - mw - 66, p.h - 58 - 34);
    const x = p.w - mw - 12;
    p.put(pane(t, x, 12, mw, p.h - 24));
    const r = Math.min(mw / 2 - 22, (p.h - 24 - 58) / 2);
    p.put(moon(x + mw / 2, 12 + (p.h - 24 - 44) / 2 + 2, r, a), text(cut(moonName(a), mw - 12, 13.5, true), x + mw / 2, p.h - 37, 13.5, t.ink, { ...mid, bold: true }), text(cut(moonWord, mw - 10, 12), x + mw / 2, p.h - 21, 12, t.soft, mid));
  } else if (p.h > 300) {
    // Uzun boyda yay uzayıp bozulmaz, yerini büyük ay alır
    const ch = (p.w - 48) * 0.8;
    p.put(text(word, 16, 27, fit(word, p.w - 28, 14, 11), t.ink, { bold: true }), path(`M16 ${n(ch + 76)}L${n(p.w - 16)} ${n(ch + 76)}`, '#FFFFFF', 1, 'stroke-opacity="0.18"'));
    curve(24, 44, p.w - 48, ch);
    const r = Math.min(p.w / 2 - 24, (p.h - ch - 76 - 78) / 2);
    p.put(moon(p.w / 2, (ch + 76 + p.h - 48) / 2, r, a), text(cut(moonName(a), p.w - 24, 16, true), p.w / 2, p.h - 34, 16, t.ink, { ...mid, bold: true }), text(cut(moonWord, p.w - 20, 13), p.w / 2, p.h - 15, 13, t.soft, mid));
  } else {
    p.put(text(word, 16, 27, fit(word, p.w - 28, 14, 11), t.ink, { bold: true }));
    curve(24, 40, p.w - 48, p.h - 40 - 92);
    const y = p.h - 38;
    p.put(path(`M16 ${n(p.h - 64)}L${n(p.w - 16)} ${n(p.h - 64)}`, '#FFFFFF', 1, 'stroke-opacity="0.18"'), moon(34, y + 4, 17, a), text(cut(moonName(a), p.w - 72, 13.5, true), 59, y + 1, 13.5, t.ink, { bold: true }), snug(full ? `Dolunay ${full} gün` : 'Bu gece', p.w - 67, 12, 10.5, 59, y + 18, t.soft));
  }
  return p.done();
};

// ---- 6 Fotoğraf
/** look 0: çerçeveli, 1: kenarsız */
export const photo: Panel = (s, W, H, _now, live, _preview, look = 0) => {
  const p = new Pad(themeOf(s.theme), W, H, 150, isLow(W, H) ? 110 : 150, 1.6);
  const { t } = p;
  if (!s.photos.length || !live.photo) return p.invite('photo', s.photos.length ? 'Fotoğraf yüklenemedi' : 'Sevdiğin bir kare', 'Fotoğraf seç', settings('FotografWidget'));
  const at = s.photos[s.photo % s.photos.length];
  const m = look ? 0 : 7;
  const rx = n(look ? 24 / p.k : 17);
  p.put(`<defs><clipPath id="frame"><rect x="${m}" y="${m}" width="${n(p.w - 2 * m)}" height="${n(p.h - 2 * m)}" rx="${rx}" ry="${rx}"/></clipPath><linearGradient id="dim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.62"/></linearGradient></defs>`);
  p.put(`<g clip-path="url(#frame)"><image x="${m}" y="${m}" width="${n(p.w - 2 * m)}" height="${n(p.h - 2 * m)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${live.photo}"/>${at.text ? `<rect x="${m}" y="${n(p.h - 62)}" width="${n(p.w - 2 * m)}" height="${n(62 - m)}" fill="url(#dim)"/>` : ''}</g>`);
  if (at.text) p.put(text(cut(at.text, p.w - 44, 15.5, true), 21, p.h - 21, 15.5, '#FFFFFF', { bold: true }));
  p.tap(0, 0, p.w, p.h, s.photos.length > 1 ? { action: 'NEXT_PHOTO', label: `${at.text || 'Fotoğraf'}. Sonraki fotoğraf` } : settings('FotografWidget'));
  return p.done();
};

// ---- 7 Günün sözü
export const quoteOf = (s: State, now: number) => {
  const pool = s.quotes.length ? s.quotes : PROVERBS;
  const day = Math.floor(fromKey(dayKey(now)).getTime() / DAY);
  // 17 her iki listede de komşu günlerin komşu sözleri göstermesini önler
  return pool[(day * (pool.length > 17 ? 17 : 1) + s.quote) % pool.length];
};
/** look 0: tırnaklı, 1: ortalı, 2: afiş (afis.ts) */
export const quote: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const big = look === 2 && poster(s, W, H, quoteOf(s, now));
  if (big) return big;
  const p = new Pad(themeOf(s.theme), W, H, 150, 110, 1.7);
  const { t } = p;
  const q = quoteOf(s, now);
  const head = !look && p.h >= 140 ? 42 : 14;
  const foot = !look && p.h >= 150 ? 26 : 0;
  if (head > 20) p.put(`<path transform="translate(16 16) scale(0.95)" d="M0 16C0 7 4 2 11 0L12 3C8 5 6.4 7.4 6.4 10L12 10L12 20L0 20ZM16 16C16 7 20 2 27 0L28 3C24 5 22.4 7.4 22.4 10L28 10L28 20L16 20Z" fill="${t.sun}"/>`);
  const room = p.h - head - foot - 14;
  const { lines, size } = fill(q, p.w - 34, room, 30, 11);
  const y0 = head + (room - lines.length * size * 1.24) / 2 + size * 0.98;
  lines.forEach((l, i) => p.put(text(l, look ? p.w / 2 : 17, y0 + i * size * 1.24, size, t.ink, { anchor: look ? 'middle' : 'start' })));
  if (foot) p.put(text(s.quotes.length ? 'Günün sözü' : 'Atasözü', 17, p.h - 16, 12.5, t.soft));
  p.tap(0, 0, p.w, p.h, { action: 'NEXT_QUOTE', label: `${q} Sonraki söz` });
  return p.done();
};

// ---- 8 Müzik
/** Kulaklık düğmesi gibi çalışır, son kullanılan oynatıcıya gider */
export const disc = (cx: number, cy: number, r: number) =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#0C1214" fill-opacity="0.88"/>` +
  [0.92, 0.82, 0.72, 0.62].map(k => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * k)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.09"/>`).join('') +
  [20, 200].map(a => {
    const [[x1, y1], [x2, y2]] = [polar(cx, cy, r * 0.96, a), polar(cx, cy, r * 0.96, a + 38)];
    return `<path d="M${n(cx)} ${n(cy)}L${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}Z" fill="#FFFFFF" fill-opacity="0.07"/>`;
  }).join('');

function remote(p: Pad, wide: boolean, look: number): Drawing {
  const { t } = p;
  p.tap(0, 0, p.w, p.h, openSpotify);
  const skip = (x: number, y: number, q: number, dir: number) => `<path d="M${n(x - dir * q)} ${n(y - q * 1.2)}L${n(x + dir * q * 0.75)} ${n(y)}L${n(x - dir * q)} ${n(y + q * 1.2)}Z" fill="${t.ink}"/>` + path(`M${n(x + dir * q)} ${n(y - q)}L${n(x + dir * q)} ${n(y + q)}`, t.ink, q * 0.36);
  // Çalıp çalmadığı bilinmediği için düğme ikisini birden gösterir
  const play = (x: number, y: number, r: number) => `<path d="M${n(x - r * 0.5)} ${n(y - r * 0.3)}L${n(x - r * 0.02)} ${n(y)}L${n(x - r * 0.5)} ${n(y + r * 0.3)}Z" fill="${t.onAccent}"/>` + path(`M${n(x + r * 0.2)} ${n(y - r * 0.255)}L${n(x + r * 0.2)} ${n(y + r * 0.255)}M${n(x + r * 0.46)} ${n(y - r * 0.255)}L${n(x + r * 0.46)} ${n(y + r * 0.255)}`, t.onAccent, r * 0.13);
  if (look === 1) {
    const [W3, H3] = [(p.w - 36) / 3, (p.h - 36) / 3];
    const [W2, H2] = [(p.w - 28) / 2, (p.h - 28) / 2];
    // Yan yana, alt alta ya da çalma tuşu üstte: hangisi tuşları kareye yakın tutarsa
    const at = wide ? [-1, 0, 1].map((dir, i) => [dir, 10 + i * (W3 + 8), 10, W3, p.h - 20]) : p.h > p.w * 1.6 ? [-1, 0, 1].map((dir, i) => [dir, 10, 10 + i * (H3 + 8), p.w - 20, H3]) : [[0, 10, 10, p.w - 20, H2], [-1, 10, 18 + H2, W2, H2], [1, 18 + W2, 18 + H2, W2, H2]];
    at.forEach(([dir, x, y, w, h]) => {
      const q = Math.min(w, h) * 0.17;
      p.put(dir ? pane(t, x, y, w, h) + skip(x + w / 2, y + h / 2, q, dir) : box(x, y, w, h, 18, t.accent) + play(x + w / 2, y + h / 2, q * 2.6));
      p.tap(x, y, w, h, dir ? command(dir > 0 ? 'next' : 'previous', dir > 0 ? 'Sonraki şarkı' : 'Önceki şarkı') : command('play', 'Çal ya da duraklat'));
    });
    return p.done();
  }
  // Plak: ortası çalar, çevresinde şarkı ve ses tuşları. Karede şarkı tuşları iki yanına geçer
  const square = !wide && p.h < 260;
  const r = wide ? p.h / 2 - 12 : square ? Math.min(p.w * 0.24, (p.h - 76) / 2) : Math.min(p.w / 2 - 14, (p.h - 124) / 2);
  const [cx, cy] = wide ? [16 + r, p.h / 2] : square ? [p.w / 2, 12 + (p.h - 72) / 2] : [p.w / 2, 12 + r + Math.max(0, (p.h - 124 - 2 * r) / 2)];
  p.put(disc(cx, cy, r));
  const q = Math.max(17, r * 0.48);
  p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(q)}" fill="${t.accent}"/>`, play(cx + q * 0.03, cy, q));
  p.tap(cx - r, cy - r, 2 * r, 2 * r, command('play', 'Çal ya da duraklat'));
  const x0 = wide ? cx + r + 18 : 12;
  const w = (p.w - x0 - (wide ? 16 : 12) - 8) / 2;
  const top = wide ? 16 : p.h - 100;
  const h = wide ? (p.h - 40) / 2 : 40;
  const key = (i: number, c: string, label: string, draw: (x: number, y: number) => string) => {
    const side = square && i < 2;
    const kw = side ? cx - r - 4 : w;
    const kh = side ? p.h - 72 : h;
    const [x, y] = [side ? i * (p.w - kw) : x0 + (i % 2) * (w + 8), side ? 12 : top + Math.floor(i / 2) * (h + 8)];
    p.put(side ? '' : pane(t, x, y, kw, kh, Math.min(16, kh / 2)), draw(x + kw / 2 + (side ? 4 - i * 8 : 0), y + kh / 2));
    p.tap(x, y, kw, kh, command(c, label));
  };
  const g = Math.min(9, h * 0.2);
  key(0, 'previous', 'Önceki şarkı', (x, y) => skip(x, y, g, -1));
  key(1, 'next', 'Sonraki şarkı', (x, y) => skip(x, y, g, 1));
  key(2, 'quieter', 'Sesi kıs', (x, y) => icon('quiet', x, y, g * 2.7, t.ink));
  key(3, 'louder', 'Sesi aç', (x, y) => icon('loud', x, y, g * 2.7, t.ink));
  return p.done();
}
/** Yamadaki rn_widget_music_* çizimleriyle aynı biçimler: ana ekranda onlar oynar, burada durur */
const HEART = 'M12,20.6C11.7,20.6 11.4,20.5 11.2,20.3C6.6,16.5 3.2,13.4 3.2,9.6C3.2,6.8 5.3,4.7 8,4.7C9.5,4.7 11.1,5.5 12,6.8C12.9,5.5 14.5,4.7 16,4.7C18.7,4.7 20.8,6.8 20.8,9.6C20.8,13.4 17.4,16.5 12.8,20.3C12.6,20.5 12.3,20.6 12,20.6Z';
const glyph = (d: string, cx: number, cy: number, size: number, more: string) => `<path transform="translate(${n(cx - size / 2)} ${n(cy - size / 2)}) scale(${(size / 24).toFixed(3)})" d="${d}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
export const playGlyph = (on: boolean, cx: number, cy: number, size: number, color: string) => (on ? glyph('M7.6,5.6L7.6,18.4M16.4,5.6L16.4,18.4', cx, cy, size, `fill="none" stroke="${color}" stroke-width="4.4"`) : glyph('M8,5.4L18.6,12L8,18.6Z', cx, cy, size, `fill="${color}" stroke="${color}" stroke-width="2.6"`));
const songTime = (ms: number) => {
  const all = Math.floor(ms / 1000);
  const [h, m, sec] = [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60].map(v => String(v).padStart(2, '0'));
  return `${all >= 3600 ? `${Number(h)}:` : ''}${m}:${sec}`;
};
/** Oynatıcının kalp düğmesi adından tanınır: her oynatıcı başka bir kimlik ve dil kullanır. Yoksa null. Türkçe küçültme LIKE'ı lıke yapar, kullanılmaz */
export function heartOf(m: Media): { id: string; on: boolean } | null {
  const names = (m.extras ?? []).map(x => ({ id: x.id, label: `${x.id} ${x.name}`.toLowerCase() }));
  const x = names.find(({ label }) => /like|heart|favou?r|collection|library|thumb|save|beğen|favori|kitaplı|koleksiyon|kaydet/.test(label) && !/dislike|down|beğenme(?!k)|playlist|çalma liste|queue|sıraya/.test(label));
  if (!x) return null;
  const done = /remove|unlike|unfav|unsave|kaldır|çıkar|vazgeç/.test(x.label);
  // Adı iki durumda da aynı kalan düğmede son dokunuşa bakılır
  return { id: x.id, on: done || (!/add|save|ekle|kaydet/.test(x.label) && !!m.liked) };
}
export const SPOTIFY = 'com.spotify.music';
const openSpotify: Action = { action: 'OPEN_PACKAGE', data: { id: SPOTIFY }, label: 'Spotify’ı aç' };
/** Karta dokununca: çalan oynatıcı; çalan yoksa Spotify, izin yoksa ayarı */
export const openPlayer = ({ media: m, access }: Live): Action => (m ? { action: 'OPEN_PACKAGE', data: { id: m.app }, label: `${m.title}, ${m.artist}. Oynatıcıyı aç` } : access ? openSpotify : settings('MuzikWidget'));
/** Spotify çalan şarkının adresini kumandaya kimlik olarak yazar */
export const trackOf = (m: Media) => (m.id && /^spotify:(track|episode):/.test(m.id) ? m.id : null);
/** Yamada yerleşimi olan kare süreleri (araclar/hareket.mjs, PACES); her vuruşta dört kare döner */
const PACES = [90, 105, 120, 140, 165];
/** Dalganın kare süresi. Yavaş şarkıda yarım vuruşta, çok hızlıda iki vuruşta bir yükselir; tempo bilinmiyorsa 120 */
export function paceOf(bpm: number | undefined): number {
  if (!bpm) return 120;
  let b = bpm;
  while (b < 85) b *= 2;
  while (b >= 170) b /= 2;
  const ms = 15000 / b;
  return PACES.reduce((best, p) => (Math.abs(p - ms) < Math.abs(best - ms) ? p : best));
}
/** Hesap bağlı ve oynatıcı kimliği vermiyorsa Spotify'ın söylediği şarkı */
export const songOf = (s: State, m: Media | null | undefined) => (m && (trackOf(m) ?? (s.spotify.user ? s.spotify.song?.uri : undefined))) ?? '';

/** Hesap bağlıysa kalp Spotify'ın kendi beğenisidir, değilse oynatıcının düğmesi */
export function heartFor(s: State, m: Media): { id: string; on: boolean } | null {
  const uri = s.spotify.user && m.app === SPOTIFY ? (trackOf(m) ?? s.spotify.song?.uri) : null;
  return uri ? { id: uri, on: s.spotify.song?.uri === uri && s.spotify.song.liked } : heartOf(m);
}
/** Dar tek sırada (isSlim) tuşların soluna kapak sığar mı */
const roomy = (p: Pad) => p.w >= p.h + 126;
/** iPhone'daki gibi: zeminde kapağın renkleri akar, dalga ve çubuk şarkıyla ilerler, kalp Spotify'a gider */
function player(s: State, W: number, H: number, live: Live, preview: boolean): Drawing {
  const m = live.media ?? null;
  const skin = themeOf(s.theme);
  const flow = skin.opacity && m?.flow?.length ? m.flow : null;
  const wide = isWide(W, H);
  // En basık boyda kapak, ad ve tuşlar yan yana, altlarında yalnız çubuk ve kalp
  const flat = isFlat(W, H);
  // Dar tek sırada ad üstte, tuşlar ortada, çubuk altta; kapak ancak üç hücreye sığar
  const slim = isSlim(W, H);
  const mini = flat || slim;
  const p = new Pad(flow ? { ...skin, ink: '#FFFFFF', soft: '#D9DFE2', opacity: 0 } : skin, W, H, flat ? 340 : wide && !slim ? 300 : 150, mini ? 72 : wide ? 116 : 172, wide && !slim ? 1.6 : 1.3);
  const { t } = p;
  const jpeg = (data: string) => `data:image/jpeg;base64,${data}`;
  // Zemin resmin altındaki Android parçasıdır, şarkı durunca ilk karesinde kalır: resme taşınırsa widget bir an boş görünür
  const layered = !!flow && s.motion && !preview && !!live.flows;
  if (layered) p.native('FLOW', 0, 0, p.w, p.h, { frames: (m?.playing ? flow : flow.slice(0, 1)).map(jpeg) });
  else if (flow) p.put(`<defs><clipPath id="flow">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath></defs><image clip-path="url(#flow)" x="0" y="0" width="${n(p.w)}" height="${n(p.h)}" preserveAspectRatio="none" xlink:href="${jpeg(flow[0])}"/>`);
  if (flow) p.put(box(0, 0, p.w, p.h, 24 / p.k, '#000000', 'fill-opacity="0.14"'), box(0.5, 0.5, p.w - 1, p.h - 1, 23.5 / p.k, 'none', 'stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="1"'));
  p.tap(0, 0, p.w, p.h, openPlayer(live));

  // Yerleşim: geniş, küçük kare, büyük; dar ve uzunda kalp ile ses tuşların altına iner
  const small = !wide && p.h < 200;
  const narrow = !wide && !small && p.w < 190;
  const spare = p.h - 116;
  const pad = flat ? 11 : small || slim ? 14 : 16;
  const under = narrow ? 178 : 134;
  const a = flat ? p.h - 20 : slim ? (roomy(p) ? p.h - 22 : 0) : wide ? Math.min(78, 44 + spare * 0.44) : small ? 54 : Math.min(p.w - 2 * pad, p.h - under - 14);
  const top = flat ? 10 : wide ? 11 : small ? 14 : Math.max(14, (p.h - a - under) / 2);
  const ax = wide || small ? pad : (p.w - a) / 2;
  const heart = m && heartFor(s, m);
  const length = m?.length ?? 0;
  const done = length ? Math.min(1, (m?.at ?? 0) / length) : 0;

  // Kapak
  if (a && m?.art) p.put(`<defs><clipPath id="art">${box(ax, top, a, a, a * 0.17, '#FFFFFF')}</clipPath></defs><image clip-path="url(#art)" x="${n(ax)}" y="${n(top)}" width="${n(a)}" height="${n(a)}" preserveAspectRatio="xMidYMid slice" xlink:href="${jpeg(m.art)}"/>`);
  else if (a) p.put(box(ax, top, a, a, a * 0.17, t.accent, 'fill-opacity="0.22"'), icon('note', ax + a / 2, top + a / 2, a * 0.5, t.ink, 2));

  // Yazılar ve dalga
  const [ww, wh] = [24, 20];
  const words = flat ? p.h / 2 - 8 : slim ? 22 : wide ? top + a / 2 - 3 : top + a + (small ? 18 : 24);
  const [wx, wy] = wide ? [p.w - pad - ww, top + a / 2 - wh / 2] : small ? [p.w - pad - ww, top + 4] : [p.w - pad - ww, words - 11];
  const tx = wide && a ? ax + a + 12 : pad;
  const tw = (flat ? p.w - 130 : slim ? p.w - (heart ? 38 : 14) : (wide || !small) && m ? wx - 10 : p.w - pad) - tx;
  // Söyleyen, dar tek sırada ancak yükseğine sığar
  const by = !slim || p.h > 92;
  const title = m?.title ?? (by || live.access ? 'Müzik' : 'Şarkı için izin ver');
  const sub = m ? m.artist : live.access ? 'Çalan bir şey yok' : 'Şarkı için izin ver';
  p.put(snug(title, tw, slim || small ? 15 : 16.5, 12, tx, words, t.ink, { bold: true }), !by ? '' : snug(sub, tw, small ? 12.5 : mini ? 12.8 : 14, 11.5, tx, words + (small || mini ? 16 : 18), t.soft));

  // Çubuk: genişte süreler iki yanında, uzunda altında, küçükte yok
  const low = isLow(W, H);
  const size = low ? 12.8 : 11.5;
  const line = flat ? p.h - 13 : slim ? p.h - 12 : wide ? top + a + 12 + spare * 0.09 : words + (small ? 27 : 33);
  const side = low ? 50 : wide ? 46 : 0;
  const rail: [number, number, number, number] = mini ? [tx - 5, line - 9, (flat ? p.w - 48 : p.w - 4) - tx, 18] : [pad + side, line - 9, p.w - 2 * (pad + side), 18];
  const clocks: [number, number, number, number][] | null = small || mini ? null : wide ? [[pad, line - 8, side - 6, 16], [p.w - pad - side + 6, line - 8, side - 6, 16]] : [[pad, line + 6, 50, 16], [p.w - pad - 50, line + 6, 50, 16]];

  // Tuşlar
  const y = flat ? p.h / 2 - 9 : slim ? ((by ? 44 : 28) + line - 4) / 2 : wide ? p.h - 25 - spare * 0.12 : small ? p.h - 28 : line + 48;
  const gap = flat ? 40 : slim ? 45 : small || narrow ? 45 : wide ? 62 : (p.w / 2 - pad - 13) / 2;
  const mx = flat ? p.w - 72 : slim ? (tx + p.w - pad) / 2 : p.w / 2;
  const twice = (x: number, dir: number, q: number) => p.put([-0.92, 0.02].map(o => `<path d="M${n(x + dir * q * o)} ${n(y - q * 0.62)}L${n(x + dir * q * (o + 0.9))} ${n(y)}L${n(x + dir * q * o)} ${n(y + q * 0.62)}Z" fill="${t.ink}" stroke="${t.ink}" stroke-width="2" stroke-linejoin="round"/>`).join(''));
  twice(mx - gap, -1, small || mini ? 11 : 12.5);
  twice(mx + gap, 1, small || mini ? 11 : 12.5);
  const reach = Math.min(gap, 56);
  // Basık boyda kalp tuşların hemen üstünde ya da altındadır, dokunma alanları aralarından bölünür
  const [ky, kh] = slim ? [y - 17, p.h - y + 17] : flat ? [0, y + 17] : [y - 24, 48];
  p.tap(mx - gap - reach / 2, ky, reach, kh, command('previous', 'Önceki şarkı'));
  p.tap(mx + gap - reach / 2, ky, reach, kh, command('next', 'Sonraki şarkı'));
  p.tap(mx - reach / 2, ky, reach, kh, command('play', m ? (m.playing ? 'Duraklat' : 'Çal') : 'Çal ya da duraklat'));
  const hs = small || mini ? 22 : 24;
  const [hx, hy] = flat ? [p.w - 32, line - 1] : slim ? [p.w - 23, 17] : small ? [p.w - pad - 12, top + a - 12] : narrow ? [mx - 32, y + 45] : [pad + 13, y];
  if (!small && !mini) {
    const [vx, vy] = narrow ? [mx + 32, y + 45] : [p.w - pad - 13, y];
    p.put(icon('loud', vx, vy, 23, t.ink, 2));
    p.tap(vx - 21, vy - 22, 42, 44, command('volume', 'Ses düzeyi'));
  }
  if (heart) p.tap(hx - 21, slim ? 0 : flat ? kh : hy - 21, 42, slim ? ky : flat ? p.h - kh : 42, command(`${heart.on ? 'unlike' : 'like'}:${heart.id}`, heart.on ? 'Beğenmekten vazgeç' : 'Beğen'));

  // Ana ekranda oynayan parçaları Android çizer; uygulamadaki örnekte ve şarkı bilinmiyorken durağan hâlleri burada
  const ks = small || mini ? 31 : 35;
  const beating = !!m?.playing && s.motion && !preview;
  if (m && !beating && !mini) [0.55, 0.95, 0.7, 1, 0.5].forEach((v, i) => {
    const x = wx + 3 + i * 4.5;
    const half = m.playing ? v * 8 : 0.4;
    p.put(path(`M${n(x)} ${n(wy + 10 - half)}L${n(x)} ${n(wy + 10 + half)}`, t.ink, 2.7));
  });
  if (m && !preview) {
    // Kalbin çevresinde patlayan parıltı da kartın içinde kalır
    const burst = Math.min(hy, p.h - hy, p.w - hx, hs * 1.15);
    const at = ([x, y2, w, h]: [number, number, number, number]) => ({ x: x * p.k, y: y2 * p.k, w: w * p.k, h: h * p.k });
    p.native('MUSIC', 0, 0, p.w, p.h, {
      ...(length ? { bar: at(rail), ...(clocks ? { past: at(clocks[0]), left: at(clocks[1]) } : {}) } : {}),
      ...(s.motion && !mini ? { beat: at([wx, wy, ww, wh]) } : {}),
      ...(heart ? { heart: at([hx - hs / 2, hy - hs / 2, hs, hs]), pop: at([hx - burst, hy - burst, burst * 2, burst * 2]) } : {}),
      key: at([mx - ks / 2, y - ks / 2, ks, ks]),
      size, pace: paceOf(s.tempo[songOf(s, m)]), playing: m.playing, moves: s.motion, liked: !!heart?.on, length, at: m.at ?? 0, zero: Date.now() - (m.at ?? 0),
    });
    return p.done();
  }
  if (length) {
    // Çalan kısım dalgalıdır, duraklayınca düzleşir; ana ekrandaki eşi rn_widget_music
    const [x0, x1] = [rail[0], rail[0] + 5 + (rail[2] - 10) * done];
    let wave = `M${n(x0)} ${n(line)}`;
    for (let x = x0, up = -1; m?.playing && x + 9 < x1; x += 9, up = -up) wave += `C${n(x + 3.2)} ${n(line + up * 4.6)} ${n(x + 5.8)} ${n(line + up * 4.6)} ${n(x + 9)} ${n(line)}`;
    p.put(box(x1, line - 2, rail[0] + rail[2] - x1, 4, 2, '#FFFFFF', 'fill-opacity="0.28"'), path(`${wave}L${n(x1)} ${n(line)}`, '#FFFFFF', 3, 'stroke-opacity="0.95"'), `<circle cx="${n(x1)}" cy="${n(line)}" r="5" fill="#FFFFFF"/>`);
    if (clocks) p.put(text(songTime(length * done), clocks[0][0], clocks[0][1] + 12, size, t.soft), text(`-${songTime(length * (1 - done))}`, clocks[1][0] + clocks[1][2], clocks[1][1] + 12, size, t.soft, end));
  }
  if (heart) p.put(glyph(HEART, hx, hy, hs, heart.on ? 'fill="#FF4D6D" stroke="#FF4D6D" stroke-width="1.9"' : 'fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="1.9"'));
  p.put(playGlyph(!!m?.playing, mx, y, ks, t.ink));
  return p.done();
}
/** look 0: canlı, 1: plak, 2: büyük tuşlar, 3: kaset. 1 ve 2'de şarkı adı okunamıyorsa yalnız tuşlar kalır */
export const music: Panel = (s, W, H, now, live, preview, look = 0) => {
  // Kasetin sığmadığı en basık ve en küçük yerde canlı görünüm durur
  if (look === 3 && !isFlat(W, H) && !isSlim(W, H) && (isLow(W, H) || Math.min(W, H) >= 130)) return cassette(s, W, H, now, live, !!preview);
  if (!look || look === 3) return player(s, W, H, live, !!preview);
  const wide = isWide(W, H);
  const m = live.media;
  if (!m) return remote(new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 104 : 164, 1.6), wide, look - 1);
  // En basık boyda ad ve tuşlar yan yana sığar
  const flat = isFlat(W, H);
  const slim = isSlim(W, H);
  const mini = flat || slim;
  const p = new Pad(themeOf(s.theme), W, H, flat ? 340 : wide && !slim ? 300 : 150, mini ? 72 : wide ? 110 : 172, slim ? 1.3 : 1.6);
  // İki hücrede plağa yer yok
  if (look === 1 && slim && !roomy(p)) return player(s, W, H, live, !!preview);
  const { t } = p;
  p.tap(0, 0, p.w, p.h, { action: 'OPEN_PACKAGE', data: { id: m.app }, label: `${m.title}, ${m.artist}. Oynatıcıyı aç` });
  const image = (x: number, y: number, w: number, h: number) => `<image clip-path="url(#art)" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${m.art}"/>`;
  const skip = (x: number, y: number, dir: number) => {
    p.put(`<path d="M${n(x - dir * 7)} ${n(y - 8.5)}L${n(x + dir * 5.5)} ${n(y)}L${n(x - dir * 7)} ${n(y + 8.5)}Z" fill="${t.ink}"/>`, path(`M${n(x + dir * 7.6)} ${n(y - 7.5)}L${n(x + dir * 7.6)} ${n(y + 7.5)}`, t.ink, 2.8));
  };
  const play = (x: number, y: number) => p.put(m.playing ? path(`M${n(x - 5)} ${n(y - 6)}L${n(x - 5)} ${n(y + 6)}M${n(x + 5)} ${n(y - 6)}L${n(x + 5)} ${n(y + 6)}`, t.onAccent, 4) : `<path d="M${n(x - 5)} ${n(y - 8)}L${n(x + 8.5)} ${n(y)}L${n(x - 5)} ${n(y + 8)}Z" fill="${t.onAccent}"/>`);
  const label = m.playing ? 'Duraklat' : 'Çal';

  if (look === 2) {
    const aw = slim && !roomy(p) ? 0 : Math.min(widthOf(m.artist, 12.8), p.w * 0.4);
    if (mini) p.put(snug(m.title, p.w - (aw ? 46 : 34) - aw, 15.5, 12, 17, 21, t.ink, { bold: true }), aw ? snug(m.artist, aw, 12.8, 11, p.w - 17, 21, t.soft, end) : '');
    else p.put(snug(m.title, p.w - 34, 15.5, 12, 17, 27, t.ink, { bold: true }), snug(m.artist, p.w - 34, 12.5, 11, 17, 44, t.soft));
    const w = (p.w - 32) / 3;
    const top = mini ? 30 : m.artist ? 54 : 38;
    const h = Math.min(p.h - top - (mini ? 8 : 10), w * 1.7);
    const y = top + (p.h - top - (mini ? 8 : 10) - h) / 2;
    [-1, 0, 1].forEach((dir, i) => {
      const x = 10 + i * (w + 6);
      p.put(dir ? pane(t, x, y, w, h, Math.min(18, h / 2)) : box(x, y, w, h, Math.min(18, h / 2), t.accent));
      if (dir) skip(x + w / 2, y + h / 2, dir);
      else play(x + w / 2, y + h / 2);
      p.tap(x, y, w, h, dir ? command(dir > 0 ? 'next' : 'previous', dir > 0 ? 'Sonraki şarkı' : 'Önceki şarkı') : command('play', label));
    });
    return p.done();
  }

  // Kapak plağın ortasında
  let [x, w, ty] = [16, p.w - 32, p.h - 78];
  const r = wide ? p.h / 2 - (mini ? 9 : 12) : Math.max(24, Math.min(p.w / 2 - 16, (p.h - 114) / 2));
  const [cx, cy] = wide ? [14 + r, p.h / 2] : [p.w / 2, 12 + r + Math.max(0, (p.h - 114 - 2 * r) / 2)];
  p.put(disc(cx, cy, r));
  if (m.art) p.put(`<defs><clipPath id="art"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.66)}"/></clipPath></defs>`, image(cx - r * 0.66, cy - r * 0.66, r * 1.32, r * 1.32), `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.07)}" fill="#0C1214"/>`);
  else p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.5)}" fill="${t.accent}"/>`, icon('note', cx, cy, r * 0.5, t.onAccent, 2));
  if (flat) [x, w, ty] = [cx + r + 14, p.w - cx - r - 154, p.h / 2 - 3];
  else if (slim) [x, w, ty] = [cx + r + 12, p.w - cx - r - 26, 21];
  else if (wide) [x, w, ty] = [cx + r + 16, p.w - cx - r - 30, p.h / 2 - 22];
  const o = wide ? {} : mid;
  const tx = wide ? x : p.w / 2;
  p.put(snug(m.title, w, 16, 12, tx, ty, t.ink, { ...o, bold: true }), slim ? '' : snug(m.artist, w, 13, 11, tx, ty + 17, t.soft, o));
  const y = flat ? p.h / 2 : slim ? p.h - 26 : wide ? p.h / 2 + 24 : p.h - 32;
  // Yer varsa ses tuşları da sığar
  const keys = w >= 165 && !mini ? ['quieter', 'previous', 'play', 'next', 'louder'] : ['previous', 'play', 'next'];
  const NAMES: Record<string, string> = { quieter: 'Sesi kıs', previous: 'Önceki şarkı', play: label, next: 'Sonraki şarkı', louder: 'Sesi aç' };
  const step = flat ? 43 : Math.min(w / keys.length, 54);
  keys.forEach((c, i) => {
    const kx = (flat ? p.w - 73 : x + w / 2) + (i - (keys.length - 1) / 2) * step;
    if (c === 'play') {
      p.put(`<circle cx="${n(kx)}" cy="${n(y)}" r="${slim ? 17 : 19}" fill="${t.accent}"/>`);
      play(kx, y);
    } else if (c === 'next' || c === 'previous') skip(kx, y, c === 'next' ? 1 : -1);
    else p.put(icon(c === 'louder' ? 'loud' : 'quiet', kx, y, 21, t.ink));
    p.tap(kx - step / 2, y - 23, step, 46, command(c, NAMES[c]));
  });
  return p.done();
};

// ---- 9 Su
/** Suyla ayağından kulağına dolan cam pet; hedefe varılınca yerinde sevinçli kendisi durur. Genişte solda boydan boyadır, darda başlıkla düğmelerin arasında */
function glassPet(p: Pad, s: State, now: number, live: Live, part: number, color: string, wide: boolean) {
  const { kind } = s.pet;
  const { d, ...at } = SHAPES[kind];
  const room = p.h - 40 - 48;
  const k = wide ? p.h / PET_H : Math.min(p.w / PET_W, room / at.h);
  const [x, y] = wide ? [0, 0] : [(p.w - PET_W * k) / 2, 40 + (room - at.h * k) / 2 - at.y * k];
  // Gezideyse ya da saklanıyorsa yerini suyu tutar
  if (part >= 1 && !awayOf(s.pet, now) && !hiddenIn(s.pet, now)) return p.native('FLIP', x, y, PET_W * k, PET_H * k, { every: 60000, frames: motionOf(kind, 'sevin', petOf(s, now, live).outfit).frames.slice(-1) });
  p.put(
    `<g transform="translate(${n(x + at.x * k)} ${n(y + at.y * k)}) scale(${k.toFixed(4)})"><defs><clipPath id="cam"><path d="${d}"/></clipPath></defs><g clip-path="url(#cam)">`,
    box(0, 0, at.w, at.h, 0, '#FFFFFF', 'fill-opacity="0.13"'),
    part > 0 ? pool(at.w, at.h, part, color, 1.9) : '',
    // Kenarda kalınlaşan cam
    path(d, '#FFFFFF', 12, 'stroke-opacity="0.15"'),
    '</g>',
    path(d, p.t.ink, 1.5 / k, 'stroke-opacity="0.75"'),
    '</g>',
  );
}
/** look 0: bardaklar, 1: halka, 2: sıvı, 3: mavi su, 4: dolan pet, 5: parlak su */
export const water: Panel = (s, W, H, now, live, preview, look = 0) => {
  const wide = isWide(W, H);
  // Tek sırada halka ve sayı düğmenin üstüne sığmaz: halka solda durur, dolan petin sayısı başlığın yerine geçer
  const low = isLow(W, H) && (look === 1 || look === 4);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 96 : wide ? 130 : 170, 1.6);
  const { t } = p;
  const shine = look === 5;
  const wet = look > 2 && !shine ? '#2B93D1' : t.water ?? t.accent;
  const goal = s.water.goal;
  const count = waterToday(s, now);
  const full = look === 2 || look === 3 || shine;
  // Dolan pet genişte solda durur, yazılar ve düğmeler sağında
  const x0 = look === 4 && wide ? p.h * 0.8 : low ? p.h - 4 : 0;
  const flows = full && count > 0 && s.motion && !preview && !!live.flows;
  // “Sıvı”nın sayısı suyun içindedir
  const sea = look === 2 ? calm(wet) : wet;
  if (full && !flows && !shine) p.level(count / goal, sea);
  if (flows) p.tap(0, 0, p.w, p.h, command('slosh', 'Suyu çalkala'));
  p.tap(0, 0, p.w, 40, settings('SuWidget'));
  const score = `${count} / ${goal}`;
  const done = widthOf('Hedef tamam', 15.5, true) > p.w - x0 - 40 - widthOf(score, 15, true) ? 'Tamam' : 'Hedef tamam';
  if (low && look === 4) p.put(text(String(count), x0 + 15, 42, 36, t.ink, { bold: true }), text(`/ ${goal}`, x0 + 23 + widthOf(String(count), 36, true), 42, 19, t.soft), count >= goal ? text('Tamam', p.w - 16, 42, 15.5, t.sun, { ...end, bold: true }) : '');
  else if (!shine) p.put(text(count >= goal ? done : 'Su', x0 + 16, 29, 15.5, t.ink, { bold: true }), text(score, p.w - 16, 29, 15, count >= goal ? t.sun : t.soft, { ...end, bold: count >= goal }));
  const foot = 42;
  const aw = p.w - 32;
  const ah = p.h - 42 - foot - 8;
  let cols = goal;
  let best = 0;
  for (let c = 1; c <= goal; c++) {
    const q = Math.min(aw / c / 1.3, ah / Math.ceil(goal / c) / 1.55);
    if (q > best) [best, cols] = [q, c];
  }
  const g = Math.min(best, 32);
  const rows = Math.ceil(goal / cols);
  const px = Math.min(aw / cols, g * 1.6);
  const py = ah / rows;
  const cy = low ? p.h / 2 : 38 + (p.h - 38 - foot) / 2;
  const r = low ? p.h / 2 - 15 : Math.min(p.w / 2 - 20, (p.h - 38 - foot) / 2.2 - 5);
  if (look === 1) {
    const cx = low ? p.h / 2 + 2 : p.w / 2;
    p.put(track(cx, cy, r, r * 0.2), arc(cx, cy, r, 0, 360 * Math.min(1, count / goal), count >= goal ? t.sun : wet, r * 0.2), text(String(count), cx, cy + r * 0.306, r * 0.85, t.ink, { ...mid, bold: true }));
  }
  if (look === 4) glassPet(p, s, now, live, count / goal, wet, wide);
  if ((full && !shine) || (look === 4 && wide && !low)) p.put(text(String(count), (x0 + p.w) / 2, cy + 46 * 0.36, 46, t.ink, { ...mid, bold: true }));
  if (!look) for (let i = 0; i < goal; i++) {
    const x = p.w / 2 + ((i % cols) - (cols - 1) / 2) * px - g / 2;
    const y = 42 + (Math.floor(i / cols) + 0.5) * py - g * 0.68;
    const on = i < count;
    const h = g * 1.36;
    if (on) p.put(`<path d="M${n(x + g * 0.045)} ${n(y + h * 0.28)}L${n(x + g * 0.955)} ${n(y + h * 0.28)}L${n(x + g * 0.83)} ${n(y + h)}L${n(x + g * 0.17)} ${n(y + h)}Z" fill="${wet}"/>`);
    p.put(path(`M${n(x)} ${n(y)}L${n(x + g * 0.17)} ${n(y + h)}L${n(x + g * 0.83)} ${n(y + h)}L${n(x + g)} ${n(y)}`, on ? wet : '#FFFFFF', Math.max(1.5, g * 0.075), on ? '' : 'stroke-opacity="0.42"'));
  }
  const y = p.h - foot - 2;
  const less = count > 0;
  // Parlak suyun içinde açık düğme kaybolur: koyusu, suyun dışında kalırsa da kenarı görünsün
  const q = shine && less ? new Pad({ ...t, accent: t.onAccent, onAccent: '#FFFFFF' }, W, H, wide ? 300 : 150, wide ? 130 : 170, 1.6) : p;
  if (less) q.round('minus', x0 + 29, y + 16, 15, q !== p, { action: 'DRINK', data: { by: -1 }, label: 'Bir bardak eksilt' });
  q.pill('Bardak', x0 + (less ? 52 : 14), y, p.w - x0 - (less ? 66 : 28), 32, { action: 'DRINK', data: { by: 1 }, label: `Bir bardak ekle, bugün ${count}` }, 'plus');
  if (shine) {
    if (q !== p) {
      p.put(q.svg, box(52.5, y + 0.5, p.w - 67, 31, 15.5, 'none', 'stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1"'), `<circle cx="29" cy="${n(y + 16)}" r="14.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1"/>`);
      p.hits.push(...q.hits);
    }
    return inWater(p, count / goal, (live.poured ?? 0) / goal, wet, flows, ink => text(count >= goal ? done : 'Su', 16, 29, 15.5, ink, { bold: true }) + text(score, p.w - 16, 29, 15, ink, { ...end, bold: true }) + text(String(count), p.w / 2, cy + 17, 48, ink, { ...mid, bold: true }));
  }
  return flows ? p.flow(count / goal, (live.poured ?? 0) / goal, sea) : p.done();
};

// ---- 10 Alışkanlık
/** look 0: takvim, 1: seri, 2: hepsinin listesi */
export const habit: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = W / H >= 1.5;
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 96 : wide ? 140 : 168, 1.6);
  const { t } = p;
  if (!s.habits.length) return p.invite('check', 'Her gün ne yapacaksın?', 'Alışkanlık ekle', settings('AliskanlikWidget'));
  if (look === 2) {
    const today = dayKey(now);
    const left = s.habits.filter(q => !q.days.includes(today)).length;
    const score = `${s.habits.length - left} / ${s.habits.length}`;
    // Tek sırada başlık solda sütun olur, yanına iki alışkanlık okunur boyda sığar
    p.tap(0, 0, low ? 84 : p.w, low ? p.h : 38, settings('AliskanlikWidget'));
    if (low) p.put(text(score, 47, p.h / 2 + 3, fit(score, 66, 28), left ? t.ink : t.sun, { ...mid, bold: true }), text(left ? 'Bugün' : 'Tamam', 47, p.h / 2 + 23, 13.5, t.soft, mid), path(`M89 16L89 ${n(p.h - 16)}`, '#FFFFFF', 1, 'stroke-opacity="0.2"'));
    else p.put(text(left ? 'Bugün' : 'Hepsi tamam', 16, 29, 15.5, t.ink, { bold: true }), text(score, p.w - 16, 29, 14.5, left ? t.soft : t.sun, { ...end, bold: !left }));
    const rows = low ? Math.min(2, s.habits.length) : Math.max(1, Math.floor((p.h - 46) / 34));
    const cols = wide && !low && s.habits.length > rows ? 2 : 1;
    const x0 = low ? 97 : 12;
    const cw = (p.w - x0 - 12) / cols;
    // Hepsi sığmıyorsa yapılmamışlar öne alınır
    const order = s.habits.length > rows * cols ? [...s.habits].sort((q, z) => Number(q.days.includes(today)) - Number(z.days.includes(today))) : s.habits;
    order.slice(0, rows * cols).forEach((q, i) => {
      const x = x0 + (i % cols) * cw;
      const y = (low ? p.h / 2 - rows * 17 : 40) + Math.floor(i / cols) * 34;
      const on = q.days.includes(today);
      const v = streakOf(q, now);
      const room = cw - 42 - (v ? widthOf(String(v), 13.5, true) + 8 : 0);
      const name = fill(q.name, room, low ? 33 : 18, 14.5, low ? 12.8 : 12);
      const row = name.lines.map((l, j) => text(l, x + 33, y + 22 + (j - (name.lines.length - 1) / 2) * 16, name.size, on ? t.soft : t.ink));
      p.put(`<circle cx="${n(x + 15)}" cy="${n(y + 17)}" r="10.5" fill="${on ? t.accent : 'none'}" stroke="${on ? t.accent : t.soft}" stroke-width="1.8"/>`, on ? icon('check', x + 15, y + 17, 14, t.onAccent, 3) : '', ...row, v ? text(String(v), x + cw - 6, y + 22, 13.5, t.sun, { ...end, bold: true }) : '');
      p.tap(x, y, cw, 34, { action: 'TICK_HABIT', data: { id: q.id }, label: `${q.name}, ${v} gün. ${on ? 'Bugünü geri al' : 'Bugünü işaretle'}` });
    });
    return p.done();
  }
  const h = s.habits[s.habit % s.habits.length];
  const done = new Set(h.days);
  const today = dayKey(now);
  const streak = streakOf(h, now);
  const did = done.has(today);
  p.tap(0, 0, p.w, p.h, s.habits.length > 1 ? { action: 'NEXT_HABIT', label: `${h.name}, ${streak} gün. Sonraki alışkanlık` } : settings('AliskanlikWidget'));
  if (low) {
    const y = look ? (p.h - 96) / 2 : 0;
    p.put(snug(h.name, p.w - 92, 15.5, 12, 16, y + 27, t.ink, { bold: true }));
    const tone = streak ? t.sun : t.soft;
    if (look) p.put(text(String(streak), 15, y + 78, 50, tone, { bold: true }), text('gün üst üste', 24 + widthOf(String(streak), 50, true), y + 78, 15, t.soft));
    else {
      p.put(text(`${streak} gün`, 16, 54, 23, tone, { bold: true }));
      // Son iki hafta, sağdaki bugün
      for (let i = 0; i < 14; i++) {
        const key = dayKey(new Date(now).setHours(12, 0, 0, 0) - (13 - i) * DAY);
        const x = 16 + (i * (p.w - 32 - 14.2)) / 13;
        const on = done.has(key);
        p.put(box(x, p.h - 29, 14.2, 14.2, 4.4, on ? t.accent : '#FFFFFF', `fill-opacity="${on ? 1 : 0.15}"`), key === today && !on ? box(x + 0.8, p.h - 28.2, 12.6, 12.6, 3.7, 'none', `stroke="${t.sun}" stroke-width="1.6"`) : '');
      }
    }
    p.round('check', p.w - 37, look ? p.h / 2 : 36, look ? 22 : 20, !did, { action: 'TICK_HABIT', data: { id: h.id }, label: did ? 'Bugünü geri al' : 'Bugünü işaretle' });
    return p.done();
  }
  const v = streak && !look ? `${streak} gün` : '';
  p.put(snug(h.name, p.w - 38 - widthOf(v, 14.5, true), 15.5, 12, 16, 29, t.ink, { bold: true }), text(v, p.w - 16, 29, 14.5, t.sun, { ...end, bold: true }));
  const foot = 44;
  const aw = p.w - 32;
  const ah = p.h - 42 - foot - 8;
  const weekday = (new Date(now).getDay() + 6) % 7;
  const long = wide ? Math.max(6, Math.min(26, Math.floor(aw / (ah / 7)))) : Math.max(3, Math.min(8, Math.round(ah / (aw / 7))));
  const pitch = wide ? Math.min(ah / 7, aw / long) : Math.min(aw / 7, ah / long);
  const x0 = 16 + (aw - pitch * (wide ? long : 7)) / 2;
  const y0 = 42 + (ah - pitch * (wide ? 7 : long)) / 2;
  const first = new Date(now);
  first.setHours(12, 0, 0, 0);
  first.setDate(first.getDate() - weekday - (long - 1) * 7);
  if (look === 1) {
    const cy = 34 + (p.h - 38 - foot) / 2;
    const size = Math.min(56, (p.h - 38 - foot) * 0.6);
    p.put(text(String(streak), p.w / 2, cy + size * 0.2, size, streak ? t.sun : t.soft, { ...mid, bold: true }), text('gün üst üste', p.w / 2, cy + size * 0.2 + 18, 13, t.soft, mid));
  } else for (let i = 0; i < long * 7; i++) {
    const d = new Date(first);
    d.setDate(first.getDate() + i);
    const key = dayKey(d.getTime());
    const [c, r] = wide ? [Math.floor(i / 7), i % 7] : [i % 7, Math.floor(i / 7)];
    const x = x0 + c * pitch + pitch * 0.1;
    const y = y0 + r * pitch + pitch * 0.1;
    const q = pitch * 0.8;
    const on = done.has(key);
    p.put(box(x, y, q, q, q * 0.3, on ? t.accent : '#FFFFFF', `fill-opacity="${on ? 1 : key > today ? 0.05 : 0.15}"`));
    if (key === today && !on) p.put(box(x + 0.8, y + 0.8, q - 1.6, q - 1.6, q * 0.26, 'none', `stroke="${t.sun}" stroke-width="1.6"`));
  }
  p.pill(did ? 'Bugün yapıldı' : 'Bugün yaptım', 14, p.h - foot, p.w - 28, 32, { action: 'TICK_HABIT', data: { id: h.id }, label: did ? 'Bugünü geri al' : 'Bugünü işaretle' }, 'check');
  if (did) p.put(box(14, p.h - foot, p.w - 28, 32, 16, t.ground[1], 'fill-opacity="0.38"'));
  return p.done();
};

// ---- 11 Uçuş havası
/** high, wind: sözün hangi yükseklikteki rüzgâr için olduğu */
export function flightVerdict(s: Pick<State, 'flight'>, h: ReturnType<typeof nowOf>): { word: string; level: 0 | 1 | 2 | 3; bad: Set<string>; high: Height; wind?: number } {
  const f = s.flight;
  const bad = new Set<string>();
  // Yedek hava servisi yukarısını bilmez: o zaman yer rüzgârı sayılır
  const high = windAt(h, f.high) == null ? 10 : f.high;
  const wind = windAt(h, high);
  if (!h || wind == null) return { word: 'Hava geliyor…', level: 3, bad, high };
  let level: 0 | 1 | 2 = 0;
  const test = (name: string, share: number) => {
    if (share > 1) {
      level = 2;
      bad.add(name);
    } else if (share > 0.8) {
      if (level < 1) level = 1;
      bad.add(name);
    }
  };
  test('wind', wind / f.wind);
  if (h.gust != null) test('gust', h.gust / f.gust);
  if (h.sight != null) test('sight', f.sight / Math.max(0.01, h.sight));
  if (h.rain != null) test('rain', h.rain / Math.max(1, f.rain));
  // Olasılığı düşük de olsa o saat yağışlı görünüyorsa: çiselerken dikkat, ötesinde uçulmaz
  if (h.code > 50) {
    bad.add('rain');
    if (![51, 53, 77].includes(h.code)) level = 2;
    else if (!level) level = 1;
  }
  return { word: ['Uygun', 'Dikkat', 'Uygun değil'][level], level, bad, high, wind };
}
/** look 0: bütün değerler, 1: yalnız sonuç, 2: pusula, 3: üç çorap */
export const flight: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H) || W >= 300;
  const low = isLow(W, H);
  /** Yalnız sonuçta çorap genişte sağda, ötekilerde yazının üstünde */
  const side = look === 1 ? W / H >= 1.25 : isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, low ? 300 : look === 1 ? (side ? 250 : 156) : wide ? 330 : 156, low ? 96 : (look === 1 ? side : wide) ? 150 : 176, 1.5);
  const { t } = p;
  const { place, weather: w } = s;
  const h = nowOf(w, now);
  const fresh = flightVerdict(s, h);
  const v = isOld(w, now) && fresh.level < 3 ? { ...fresh, word: 'Eski tahmin', level: 3 as const } : fresh;
  /** Hangi yükseklik için olduğuyla */
  const said = v.level === 3 ? v.word : `${v.word}, ${v.high} m`;
  p.tap(0, 0, p.w, p.h, { ...settings('UcusWidget'), label: `Uçuş havası ${place.name}: ${said}. Ayarla` });
  const num = (x: number | undefined, d = 0) => (x == null ? '–' : x.toFixed(d).replace('.', ','));
  const ground = [t.accent, t.sun, RED, '#FFFFFF'][v.level];
  const pale = v.level === 3 ? 'fill-opacity="0.2"' : '';
  // Hamlenin tahmini yalnız 10 metre içindir: rüzgâr yukarıdansa ikisinin de yüksekliği yazar, yoksa hamle rüzgârdan zayıf görünür
  const up = v.high > 10;
  const facts: [string, string, string][] = [
    ['wind', up ? `Rüzgâr ${v.high} m` : 'Rüzgâr', v.wind == null ? '–' : `${num(v.wind)} m/s`],
    ['gust', up ? 'Hamle 10 m' : 'Hamle', h?.gust == null ? '–' : `${num(h.gust)} m/s`],
    ['sight', 'Görüş', h?.sight == null ? '–' : h.sight >= 10 ? '10+ km' : `${num(h.sight, h.sight < 5 ? 1 : 0)} km`],
    ['rain', 'Yağış', h?.rain == null ? '–' : `%${Math.round(h.rain)}`],
  ];
  const compass = (cx: number, cy: number, r: number) => {
    p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.26" stroke-width="2"/>`);
    ([['K', 0], ['D', 90], ['G', 180], ['B', 270]] as const).forEach(([q, a]) => {
      const [x, y] = polar(cx, cy, r + 10, a);
      p.put(text(q, x, y + 4, p.read(11), t.soft, mid));
    });
    // Ok rüzgârın gittiği yönü gösterir
    if (h?.dir != null) p.put(`<g transform="rotate(${Math.round(h.dir + 180) % 360} ${n(cx)} ${n(cy)})"><path d="M${n(cx)} ${n(cy - r * 0.78)}L${n(cx + r * 0.26)} ${n(cy - r * 0.12)}L${n(cx)} ${n(cy - r * 0.28)}L${n(cx - r * 0.26)} ${n(cy - r * 0.12)}Z" fill="${t.sun}"/>${path(`M${n(cx)} ${n(cy - r * 0.2)}L${n(cx)} ${n(cy + r * 0.74)}`, t.sun, 3)}</g>`);
  };
  if (look === 1) {
    const big = p.h > 230;
    const tall = side ? p.h - (low ? 30 : 42) : 0;
    const room = (side ? p.w - 40 - tall * 0.625 : p.w) - 34;
    const word = fill(v.word, room / 1.06, side ? p.h - (low ? 36 : 84) : big ? 104 : 62, big || side ? 46 : 34, 15);
    const facts10 = v.wind == null ? [] : [`${v.high} m’de ${facts[0][2]}`, `${up ? 'Yerde hamle' : 'Hamle'} ${facts[1][2]}`];
    // Tek sırada ikisi yan yana
    const rows = low && facts10.length ? [`${facts10[0]}, ${facts10[1][0].toLocaleLowerCase('tr')}${facts10[1].slice(1)}`] : facts10;
    const small = Math.max(12.5, Math.min(14.5, 18 / p.k));
    const step = word.size * 1.08;
    const high = word.lines.length * step + rows.length * small * 1.36;
    const y = side ? (p.h - high) / 2 + (low ? 0 : 12) : p.h - high - 8;
    let free = p.w;
    if (v.wind != null) {
      // Direğin boyu yazıdan kalan yer kadar
      const from = side ? (p.h - tall) / 2 : big ? 44 : 16;
      const h1 = side ? tall : Math.min(y - 8 - from, p.w * 0.9);
      const L = h1 * 0.125;
      const x = side ? p.w - 26 - 5 * L : big ? (p.w - 5 * L) / 2 : p.w - 20 - 5 * L;
      const base = side ? from + h1 : from + (y - 8 - from + h1) / 2;
      p.put(path(`M${n(x - 1.6 * L)} ${n(base)}L${n(x + 5.6 * L)} ${n(base)}`, t.ink, 1.6, 'stroke-opacity="0.3"'), mast(t, x, base, base - h1, L, v.wind, Math.max(2.4, L * 0.24)));
      if (!big) free = x;
    }
    if (!low) p.put(snug(place.name, free - 22, 14, 11.5, 18, 30, t.soft));
    word.lines.forEach((l, i) => p.put(text(l, 17, y + word.size * 0.8 + i * step, word.size, v.level === 3 ? t.soft : ground, { bold: true })));
    rows.forEach((q, i) => p.put(text(q, 18, y + word.lines.length * step + small * (0.86 + i * 1.36), fit(q, room, small, 11), t.ink)));
    return p.done();
  }
  if (look === 2) {
    const r = side ? p.h / 2 - (low ? 19 : 26) : Math.min(p.w / 2 - 28, (p.h - 92) / 2);
    const [cx, cy] = side ? [32 + r, p.h / 2] : [p.w / 2, 24 + (p.h - 92) / 2];
    compass(cx, cy, r);
    const [x, y, o] = side ? [cx + r + 30, p.h / 2 + 2, {}] : [cx, p.h - 34, mid];
    const w = side ? p.w - x - 14 : p.w - 24;
    p.put(text(facts[0][2], x, y + (low ? 5 : 0), side ? fit(facts[0][2], w, low ? 40 : 34) : 20, t.ink, { ...o, bold: true }), text(said, x, y + (low ? 29 : side ? 25 : 20), fit(said, w, 15, 11), v.level === 3 ? t.soft : ground, { ...o, bold: true }));
    if (side) p.put(snug(place.name, w, 14, 11.5, x, y - (low ? 31 : 40), t.soft));
    return p.done();
  }
  if (look === 3) {
    masts(p, h, v.high, v.word, v.level === 3 ? t.soft : ground, low);
    return p.done();
  }
  const pw = widthOf(said, 13, true) + 24;
  const tone = (key: string) => (v.bad.has(key) ? (v.level === 2 ? RED : t.sun) : t.ink);
  if (low) {
    // Kutular tek sırada okunmaz olur: rüzgâr büyük, ötekiler altında yan yana
    compass(58, p.h / 2, 29);
    const x = 114;
    const y = (p.h - 96) / 2;
    const room = p.w - x - 14;
    const speed = num(v.wind);
    // Yükseklik sayıya yer bırakıyorsa yazılır
    const tag = widthOf(said, 13, true) + widthOf(speed, 24, true) < room - 64 ? said : v.word;
    const tw = widthOf(tag, 13, true) + 24;
    const size = fit(speed, room - tw - 38, 32);
    p.put(text(speed, x - 1, y + 38, size, tone('wind'), { bold: true }), v.wind == null ? '' : text('m/s', x + 3 + widthOf(speed, size, true), y + 38, 13, t.soft), box(p.w - tw - 14, y + 14, tw, 26, 13, ground, pale), text(tag, p.w - 14 - tw / 2, y + 31.5, 13, v.level === 3 ? t.ink : '#16292C', { ...mid, bold: true }));
    const own = facts.slice(1).map(([key, name, value]) => ({ key, name, value, w: Math.max(widthOf(name, 13), widthOf(value, 16, true)) }));
    const whole = own.reduce((a, q) => a + q.w, 0);
    const z = Math.min(1, (room - 20) / whole);
    own.reduce((at, { key, name, value, w: ow }) => {
      p.put(text(name, at, y + 63, 13 * z, t.soft), text(value, at, y + 82, 16 * z, tone(key), { bold: true }));
      return at + ow * z + Math.min(26, (room - whole * z) / 2);
    }, x);
    return p.done();
  }
  if (wide) {
    p.put(snug(place.name, p.w - pw - 44, 15.5, 12, 18, 31, t.ink, { bold: true }), box(p.w - pw - 14, 13, pw, 26, 13, ground, pale), text(said, p.w - 14 - pw / 2, 30.5, 13, v.level === 3 ? t.ink : '#16292C', { ...mid, bold: true }));
    const extra = p.h >= 205 && w;
    const bh = (extra ? p.h - 66 : p.h) - 48 - 12;
    // Büyük boyda pusula ve rüzgâr üstte, öteki üçü altında: yan yana dört kutu uzayıp boş kalıyordu
    const tall = p.h > 300;
    const r = tall ? 62 : Math.min(bh / 2 - 14, 46);
    compass(18 + r + 14, tall ? 40 + (bh - 60) / 2 : 48 + bh / 2, r);
    const x0 = 18 + 2 * r + 42;
    if (tall) {
      const y = 40 + (bh - 60) / 2;
      const size = fit(num(v.wind), p.w - x0 - 44, 62);
      p.put(text(facts[0][1], x0 + 2, y - size * 0.36 - 14, 15, t.soft), text(num(v.wind), x0, y + size * 0.36, size, tone('wind'), { bold: true }), v.wind == null ? '' : text('m/s', x0 + 5 + widthOf(num(v.wind), size, true), y + size * 0.36, 16, t.soft));
    }
    const own = tall ? facts.slice(1) : facts;
    const cols = tall ? 3 : 2;
    const left = tall ? 12 : x0;
    const cw = (p.w - left - (tall ? 12 : 14) - 7 * (cols - 1)) / cols;
    const ch = tall ? 66 : (bh - 7) / 2;
    const [z1, z2] = tall ? [13.5, 20] : [11.5, 16];
    own.forEach(([key, name, value], i) => {
      const x = left + (i % cols) * (cw + 7);
      const y = tall ? 48 + bh - ch : 48 + Math.floor(i / 2) * (ch + 7);
      p.put(pane(t, x, y, cw, ch, 12), text(name, x + 10, y + ch / 2 - (tall ? 5 : 3.5), fit(name, cw - 14, z1, 9), t.soft), text(cut(value, cw - 14, z2, true), x + 10, y + ch / 2 + (tall ? 18 : 14), z2, tone(key), { bold: true }));
    });
    if (extra) {
      const next = w.hours.filter(q => q.at > now).slice(0, Math.floor((p.w - 28) / 44));
      const y = p.h - 62;
      const hw = (p.w - 28) / next.length;
      p.put(pane(t, 12, y, p.w - 24, 50, 14));
      next.forEach((q, i) => {
        const cx = 14 + (i + 0.5) * hw;
        const { level: lv, wind } = flightVerdict(s, q);
        p.put(text(clockOf(q.at).slice(0, 2), cx, y + 18, 12, t.soft, mid), text(num(wind), cx, y + 34, 13, t.ink, { ...mid, bold: true }), box(cx - 9, y + 39.5, 18, 3.6, 1.8, [t.accent, t.sun, RED, t.soft][lv]));
      });
    }
  } else {
    p.put(box(14, 14, p.w - 28, 30, 15, ground, pale), text(said, p.w / 2, 34, fit(said, p.w - 44, 14.5, 11), v.level === 3 ? t.ink : '#16292C', { ...mid, bold: true }));
    const top = 54;
    // Uzun boyda altta kalan yere pusula sığar
    const tall = p.h > 300;
    const rh = Math.min(tall ? 38 : 44, (p.h - top - 32) / 4);
    if (tall) compass(p.w / 2, (top + 4 * rh + p.h - 32) / 2, 44);
    facts.forEach(([key, name, value], i) => {
      const y = top + (i + 0.5) * rh + 5;
      p.put(text(name, 17, y, fit(name, p.w - 42 - widthOf(value, 14.5, true), 13.5, 10), t.soft), text(value, p.w - 17, y, 14.5, tone(key), { ...end, bold: true }));
    });
    p.put(snug(place.name, p.w - 34, 12.5, 11, 17, p.h - 14, t.soft));
  }
  return p.done();
};

// ---- 12 Yıl
/** look 0: noktalar, 1: aylar, 2: günlerin rengi (renk.ts) */
export const year: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  if (look === 2) return moodYear(s, W, H, now);
  const p = new Pad(themeOf(s.theme), W, H, 150, 110, 1.8);
  const { t } = p;
  const d = new Date(now);
  const y = d.getFullYear();
  const total = Math.round((new Date(y + 1, 0, 1).getTime() - new Date(y, 0, 1).getTime()) / DAY);
  const today = Math.round((new Date(y, d.getMonth(), d.getDate()).getTime() - new Date(y, 0, 1).getTime()) / DAY);
  const foot = p.h >= 140 ? 30 : 12;
  const aw = p.w - 30;
  const ah = p.h - 42 - foot;
  let cols = 10;
  let pitch = 0;
  for (let c = 10; c <= 80; c++) {
    const q = Math.min(aw / c, ah / Math.ceil(total / c));
    if (q > pitch) [pitch, cols] = [q, c];
  }
  const rows = Math.ceil(total / cols);
  const x0 = p.w / 2 - (cols * pitch) / 2;
  const y0 = 42 + (ah - rows * pitch) / 2;
  const dot = (from: number, to: number) => {
    let q = '';
    for (let i = from; i < to; i++) q += `M${n(x0 + ((i % cols) + 0.5) * pitch)} ${n(y0 + (Math.floor(i / cols) + 0.5) * pitch)}h0.01`;
    return q;
  };
  p.put(text(String(y), 16, 29, 16, t.ink, { bold: true }), text(`%${Math.floor((today / total) * 100)}`, p.w - 16, 29, 15, t.sun, { ...end, bold: true }));
  if (look === 1) {
    const step = aw / 12;
    for (let m = 0; m < 12; m++) {
      const days = new Date(y, m + 1, 0).getDate();
      const part = m < d.getMonth() ? 1 : m > d.getMonth() ? 0 : d.getDate() / days;
      const x = 15 + m * step + step * 0.16;
      const w = step * 0.68;
      const h = ah - 14;
      p.put(box(x, 42, w, h, w / 2, '#FFFFFF', 'fill-opacity="0.14"'), part ? box(x, 42 + h * (1 - part), w, h * part, Math.min(w, h * part) / 2, m === d.getMonth() ? t.sun : t.accent) : '', text(MONTHS[m][0], x + w / 2, 42 + ah - 1, Math.max(10, Math.min(step, 12.2 / p.k)), m === d.getMonth() ? t.ink : t.soft, mid));
    }
  } else p.put(path(dot(today + 1, total), '#FFFFFF', pitch * 0.68, 'stroke-opacity="0.22"'), today ? path(dot(0, today), t.accent, pitch * 0.68) : '', path(dot(today, today + 1), t.sun, pitch * 0.92));
  const left = total - today - 1;
  if (foot > 20) p.put(text(left ? `${left} gün kaldı` : 'Yılın son günü', 16, p.h - 14, 13, t.soft));
  return p.done();
};

// ---- 13 Odak
const minSec = (ms: number) => { const q = Math.round(ms / 1000); return `${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; };
/** look 0: halka, 1: büyük sayaç, 2: uçuş (ucus.ts); düz odak sürerken o da büyük sayaçtır */
export const focus: Panel = (s, W, H, now, _live, preview, look = 0) => {
  if (look === 2 && (s.focus.phase === 'idle' || flightOf(s.focus))) return drawFlight(s, W, H, now);
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, low ? (look ? 96 : 110) : wide ? 136 : 172, 1.8);
  const { t } = p;
  const f = s.focus;
  const on = f.phase !== 'idle';
  const rounds = roundsToday(s, now);
  const zone = wide ? p.h : p.w;
  const foot = wide ? 0 : 42;
  const r = Math.min(zone / 2 - 18, (p.h - foot - 26) / 2);
  const cx = wide ? 14 + r + 8 : p.w / 2;
  const cy = wide ? p.h / 2 : 13 + (p.h - foot - 26) / 2 + 3;
  // Dört dilim: günün bitirilen turları
  const full = rounds % 4 || (rounds && !on ? 4 : 0);
  if (!look) for (let i = 0; i < 4; i++) p.put(arc(cx, cy, r, i * 90 + 7, i * 90 + 83, i < full ? t.accent : i === full && on ? t.sun : '#FFFFFF', 7, i < full || (i === full && on) ? '' : 'stroke-opacity="0.16"'));
  const word = f.phase === 'work' ? 'Odaklan' : f.phase === 'rest' ? 'Mola' : 'Odak';
  const time = (x: number, y: number, size: number, w: number) => {
    if (on && !preview) p.native('CHRONO', x - w / 2, y - size * 0.52, w, size * 1.3, { end: f.end, size, color: t.ink });
    else p.put(text(minSec(on ? Math.max(0, f.end - now) : f.work * 60000), x, y + size * 0.4, size, t.ink, { ...mid, bold: true }));
  };
  if (!look) {
    p.put(text(word, cx, cy - r * 0.34, Math.max(12, r * 0.23), t.soft, mid));
    time(cx, cy, Math.min(r * 0.56, (r * 1.6) / clockEm()), r * 1.72);
  }
  const a: Action = on ? { action: 'FOCUS_STOP', label: 'Sayacı bitir' } : { action: 'FOCUS_START', label: `${f.work} dakika odaklan` };
  p.tap(0, 0, p.w, p.h, p.k < 0.75 ? a : settings('OdakWidget'));
  if (look && low) {
    // Tek sırada düğme sağa geçer, sayaç bütün yüksekliği alır
    const w = p.w - 150;
    p.put(text(word, 16, 25, 14.5, t.soft));
    for (let i = 0; i < 4; i++) p.put(`<circle cx="${n(w - 34 + i * 13)}" cy="20" r="4.2" fill="${i < full ? t.accent : i === full && on ? t.sun : '#FFFFFF'}" fill-opacity="${i < full || (i === full && on) ? 1 : 0.18}"/>`);
    const size = Math.min((w - 10) / clockEm(), (p.h - 34) * 0.92);
    // İşleyen sayacın alanı da kartın içinde kalır
    time(16 + (w - 6) / 2, Math.min((p.h + 26) / 2, p.h - size * 0.78), size, w - 2);
    p.pill(on ? 'Bitir' : 'Başla', p.w - 124, p.h / 2 - 20, 110, 40, a);
    return p.done();
  }
  if (look) {
    p.put(text(word, 16, 29, 15, t.soft));
    for (let i = 0; i < 4; i++) p.put(`<circle cx="${n(p.w - 21 - (3 - i) * 14)}" cy="24" r="4.5" fill="${i < full ? t.accent : i === full && on ? t.sun : '#FFFFFF'}" fill-opacity="${i < full || (i === full && on) ? 1 : 0.18}"/>`);
    time(p.w / 2, 36 + (p.h - 36 - 48) / 2, Math.min((p.w - 28) / clockEm(), (p.h - 84) * 0.72, 84), p.w - 16);
    p.pill(on ? 'Bitir' : 'Başla', 14, p.h - 44, p.w - 28, 32, a);
    return p.done();
  }
  if (wide) {
    const x = cx + r + 24;
    p.put(text(cut(rounds ? `Bugün ${rounds} tur` : 'Bugün ilk tur', p.w - x - 14, 15.5, true), x, p.h / 2 - 16, 15.5, t.ink, { bold: true }));
    p.pill(on ? 'Bitir' : 'Başla', x, p.h / 2, p.w - x - 16, 34, a);
  } else p.pill(on ? 'Bitir' : 'Başla', 14, p.h - foot, p.w - 28, 31, a);
  return p.done();
};

// ---- 14 Ajanda
/** look 0: liste, 1: yalnız sıradaki, 2: bilet */
export const agenda: Panel = (s, W, H, now, live, preview, look = 0) => {
  if (look === TICKET) return ticket(s, W, H, now, live, preview);
  const wide = !look && W >= 230;
  const p = new Pad(themeOf(s.theme), W, H, wide ? Math.max(250, Math.min(290, W)) : 150, 116, 1.35);
  const { t } = p;
  const { list, big, first } = agendaOf(s, live.events, now);
  if (!live.events && !first) return p.invite('calendar', 'Takvimindeki işler', 'İzin ver', settings('AjandaWidget'));
  const d = new Date(now);
  const today = dayKey(now);
  p.tap(0, 0, p.w, p.h, CALENDAR);
  let x = 16;
  let top = 14;
  if (wide) {
    const y = p.h >= 200 ? 62 : p.h / 2 + 4;
    p.put(text(String(d.getDate()), 17, y, 48, t.ink, { bold: true }), text(MONTHS[d.getMonth()], 19, y + 21, 14, t.soft), text(cut(DAYS[d.getDay()], 76, 14), 19, y + 39, 14, t.soft), path(`M100 18L100 ${n(p.h - 18)}`, '#FFFFFF', 1, 'stroke-opacity="0.22"'));
    x = 114;
  } else {
    p.put(text(`${d.getDate()} ${MONTHS[d.getMonth()]}`, 16, 28, 15, t.ink, { bold: true }));
    top = 38;
  }
  const room = p.h - top - 10;
  if (!first) {
    p.put(text('Yakında bir şey yok', x, top + room / 2 + 5, Math.min(14.5, ((p.w - x) * 1.06) / widthOf('Yakında bir şey yok', 1)), t.soft));
    return p.done();
  }
  /** Günü ve saati, süren işte güneş renginde */
  const when = (e: DayEvent, w: number) => {
    // Tüm gün süren etkinlikler takvimde UTC gününe yazılır
    const at = e.allDay ? new Date(new Date(e.begin).getUTCFullYear(), new Date(e.begin).getUTCMonth(), new Date(e.begin).getUTCDate()).getTime() : e.begin;
    const key = dayKey(at);
    // Panom'un saati yazılmamış sınavı “tüm gün” sürmez
    const day = key <= today ? (e.allDay && e.show ? 'Bugün' : '') : key === dayKey(now + DAY) ? nextName(now) : `${new Date(at).getDate()} ${MONTHS[new Date(at).getMonth()].slice(0, 3)} ${shortDay(at)}`;
    return { words: whenOf(e, now, w, 10.8, day), color: !e.allDay && e.begin <= now ? t.sun : t.soft };
  };
  if (look) {
    const { lines, size } = fill(first.title || 'Adsız', p.w - 50, room - 26, 26, 12);
    const h = lines.length * size * 1.24 + 22;
    const y1 = top + (room - h) / 2;
    const { words, color } = when(first, p.w - 40);
    p.put(box(16, y1, 5, h, 2.5, first.color), text(words, 32, y1 + h - 4, fit(words, p.w - 40, 14, 10), color));
    lines.forEach((l, j) => p.put(text(l, 32, y1 + size * 0.88 + j * size * 1.24, size, t.ink)));
    p.tap(0, top, p.w, room, openEvent(first, `${first.title}, ${words}`));
    return p.done();
  }
  const w = p.w - x - 26;
  /** z boyunda sığan satırlar: ad en çok lines satıra iner, altında zamanı. Sığmayan sınav son satırın yerini alır; önündekilere yer kalmıyorsa “Yalnız sıradaki”nin yazdığı durur */
  const laid = (z: number, lines = 3) => {
    const most = Math.max(1, Math.min(lines, Math.floor((room - 20.6) / (z * 1.2))));
    const row = (e: DayEvent, i: number) => {
      const name = wrap(e.title || 'Adsız', w / (i ? 1 : 1.06), z, most);
      return { e, lines: name.lines, whole: name.whole && !name.split, h: name.lines.length * z * 1.2 + 20.6 };
    };
    const all = list.slice(0, 9).map(row);
    const upto = (space: number) => all.filter(q => (space -= q.h) >= 0);
    let rows = upto(room);
    if (big && !rows.some(q => q.e === big)) {
      const last = row(big, 0);
      const before = upto(room - last.h);
      rows = before.length ? before : first.id === big.id ? [] : [row(first, 0)];
      if (rows.reduce((sum, q) => sum + q.h, last.h) <= room || !rows.length) rows.push(last);
    }
    return { z, rows, whole: rows.every(q => q.whole) };
  };
  // Önce hiçbir ad kesilmesin, sonra çok iş görünsün, sonra yazı büyük olsun; bir listenin adları aynı boydadır
  const best = [14.5, 13.5, 12.5, 12].map(z => laid(p.read(z))).reduce((a, b) => ((Number(b.whole) - Number(a.whole) || b.rows.length - a.rows.length) > 0 ? b : a));
  // Küçük yazıya ancak bütün satırlar tek sözle doluyken hepsi bütün sığıyorsa ya da yoksa iki iş bile görünmüyorsa inilir: üç yarım ad yerine iri iki bütün ad
  const full = Math.min(list.length, Math.max(1, Math.floor(room / 38)));
  const whole = (lines?: number) => [best, ...[11.5, 11, 10.5].map(z => laid(z, lines))].filter(q => q.whole);
  const { z, rows } = whole(Math.floor((Math.min(48, room / full) - 19) / 13)).find(q => q.rows.length >= full) ?? whole().find(q => q.rows.length >= Math.min(full, 2)) ?? whole()[0] ?? best;
  const used = rows.reduce((sum, q) => sum + q.h, 0);
  const gap = Math.min(10, (room - used) / rows.length);
  let y = top + (wide ? (room - used - gap * rows.length) / 2 : 0);
  rows.forEach(({ e, lines, h }, i) => {
    const high = lines.length * z * 1.2;
    const y1 = y + (h + gap - high - 15) / 2;
    const { words, color } = when(e, w);
    p.put(box(x, y + 4, 4, h + gap - 9, 2, e.color), text(words, x + 12, y1 + high + 12.5, fit(words, w, 12.5, 10.8), color));
    lines.forEach((l, j) => p.put(text(l, x + 12, y1 + z * (0.95 + j * 1.2), z, t.ink, { bold: !i })));
    p.tap(x - 4, y, p.w - x, h + gap, openEvent(e, `${e.title}, ${words}`));
    y += h + gap;
  });
  return p.done();
};

// ---- 15 Kurlar
/** look 0: üçü birden, 1: yalnız altın, 2: yalnız dolar, 3: etiket */
export const rates: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  if (look === TAG) return priceTag(s, W, H, now);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, low ? 300 : 156, low ? 98 : 136, 1.6);
  const { t } = p;
  const r = s.rates;
  p.tap(0, 0, p.w, p.h, { action: 'REFRESH', label: 'Kurları yenile' });
  if (!r) {
    p.put(text('Kurlar geliyor…', p.w / 2, p.h / 2 + 5, 14.5, t.soft, mid));
    return p.done();
  }
  const head = p.h >= 160;
  const old = !within(r.got, 2 * DAY, now);
  if (look) {
    const list = r[look === 1 ? 'gold' : 'usd'];
    const v = list[list.length - 1];
    const before = list[list.length - 2];
    const change = v && before ? ((v - before) / before) * 100 : 0;
    const color = Math.abs(change) < 0.005 ? t.soft : change > 0 ? t.accent : RED;
    const value = v ? `${lira(v)} TL` : '–';
    // Tek sırada çizgi yazıların altına değil sağına sığar
    const size = fit(value, low ? 150 : p.w - 34, 34);
    p.put(text(look === 1 ? 'Gram altın' : 'Dolar', 16, 28, 14.5, t.soft), text(value, 16, 34 + size * 0.86, size, t.ink, { bold: true }));
    const y = 34 + size * 0.86 + 19;
    if (old) p.put(text('eski', p.w - 16, 28, 13, RED, end));
    if (v && before) p.put(text(`${color === t.soft ? '' : change > 0 ? '▲ ' : '▼ '}%${Math.abs(change).toFixed(2).replace('.', ',')}`, 16, y, 13, color));
    const [y1, y2] = [low ? (old ? 38 : 20) : y + 12, p.h - (low ? 20 : 14)];
    const x1 = low ? 34 + widthOf(value, size, true) : 16;
    if (list.length > 2 && y2 - y1 > 14) {
      const least = Math.min(...list);
      const high = Math.max(...list) - least || 1;
      const line = list.map((q, j) => `${j ? 'L' : 'M'}${n(x1 + (j / (list.length - 1)) * (p.w - 16 - x1))} ${n(y2 - ((q - least) / high) * (y2 - y1))}`).join('');
      const tone = v >= list[0] ? t.accent : RED;
      p.put(`<path d="${line}L${n(p.w - 16)} ${n(y2 + 4)}L${n(x1)} ${n(y2 + 4)}Z" fill="${tone}" fill-opacity="0.16"/>`, path(line, tone, 2.4));
    }
    return p.done();
  }
  if (head) p.put(text('Kurlar', 16, 29, 15.5, t.ink, { bold: true }), text(old ? 'eski' : 'TL', p.w - 16, 29, 13, old ? RED : t.soft, end));
  const top = head ? 40 : 8;
  const rh = (p.h - top - 8) / 3;
  (['usd', 'eur', 'gold'] as const).forEach((key, i) => {
    const y = top + (i + 0.5) * rh;
    const list = r[key];
    const v = list[list.length - 1];
    const before = list[list.length - 2];
    const change = v && before ? ((v - before) / before) * 100 : 0;
    const flat = Math.abs(change) < 0.005;
    const color = flat ? t.soft : change > 0 ? t.accent : RED;
    if (i) p.put(path(`M16 ${n(y - rh / 2)}L${n(p.w - 16)} ${n(y - rh / 2)}`, '#FFFFFF', 1, 'stroke-opacity="0.14"'));
    const name = p.w < 240 ? ['Dolar', 'Euro', 'Altın'][i] : ['Dolar', 'Euro', 'Gram altın'][i];
    const value = v ? lira(v) : '–';
    p.put(text(name, 16, y + 5, 14.5, t.soft), text(value, p.w - 16, y + (rh >= 34 && v ? 0 : 5), 16, t.ink, { ...end, bold: true }));
    const moved = `${flat ? '' : change > 0 ? '▲ ' : '▼ '}%${Math.abs(change).toFixed(2).replace('.', ',')}`;
    if (v && rh >= 34) p.put(text(moved, p.w - 16, y + 15, p.read(11.5, 11.9), color, end));
    // Tek sırada değişim sayının altına değil soluna sığar
    const beside = low && v ? 62 : 0;
    if (beside) p.put(text(moved, p.w - 90, y + 4.6, 13, color, end));
    const x1 = low ? 16 + widthOf('Gram altın', 14.5) + 12 : 16 + widthOf(name, 14.5) + 16;
    const x2 = p.w - 16 - Math.max(66, widthOf(value, 16, true)) - 16 - beside;
    if (list.length > 2 && x2 - x1 > 34) {
      const least = Math.min(...list);
      const high = Math.max(...list) - least || 1;
      const up = v >= list[0];
      const line = list.map((q, j) => `${j ? 'L' : 'M'}${n(x1 + (j / (list.length - 1)) * (x2 - x1))} ${n(y + rh * 0.26 - ((q - least) / high) * rh * 0.52)}`).join('');
      p.put(path(line, up ? t.accent : RED, 2));
    }
  });
  return p.done();
};

// ---- 16 Çark
export const SLICES = ['#C3DEDF', '#F2A08A', '#FFD58A', '#8FB9BC', '#E8D9C0', '#D98A78', '#A9C99A', '#B9A6D9', '#F0C2B2', '#7FA6B8', '#E3B75E', '#CFE3B4'];
/** look 0: çark, 1: yalnız sonuç */
export const wheel: Panel = (s, W, H, now, _live, preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 280 : 150, wide ? 130 : 168, 1.8);
  const { t } = p;
  const { title, options, at, angle, spin } = s.wheel;
  if (options.length < 2) return p.invite('plus', 'Karar veremiyor musun?', 'Seçenek ekle', page('panom://ekle?tur=cark', 'Seçenek ekle'));
  const turning = !preview && !!spin && pending(spin.until, 60000, now);
  const pick = at >= 0 && !turning ? options[at % options.length] : '';
  const answer = turning ? 'Dönüyor…' : pick || 'Çevir';
  const color = (i: number) => SLICES[i % SLICES.length];
  p.tap(0, 0, p.w, p.h, { action: 'SPIN', label: pick ? `${title} ${pick}. Tekrar çevir` : `${title} Çevir` });
  const edit = page('panom://ekle?tur=cark', 'Soruyu değiştir');
  const head = (x: number, y: number, w: number, size: number, rows = 1) => {
    const { lines, size: z } = fill(title, w / 1.06, rows * size * 1.24, size, 10.5);
    lines.forEach((l, i) => p.put(text(l, x, y + i * z * 1.24, z, t.ink, { bold: true })));
    p.tap(x - 8, y - 24, w + 8, 34, edit);
    p.round('pencil', p.w - 24, 24, 13, false, edit);
  };
  if (look === 1) {
    const size = fit(answer, p.w - 30, 40);
    const gap = Math.min(16, (p.w - 40) / options.length);
    head(16, 29, p.w - 57, 15);
    p.put(text(cut(answer, p.w - 24, size, true), p.w / 2, p.h / 2 + 6 + size * 0.36, size, pick ? color(at % options.length) : t.ink, { ...mid, bold: true }));
    options.forEach((_, i) => p.put(`<circle cx="${n(p.w / 2 + (i - (options.length - 1) / 2) * gap)}" cy="${n(p.h - 20)}" r="${pick && i === at % options.length ? 5.5 : 3.5}" fill="${color(i)}"/>`));
    return p.done();
  }
  const r = wide ? p.h / 2 - 12 : Math.min(p.w / 2 - 14, (p.h - 42 - 38) / 2);
  const cx = wide ? 16 + r : p.w / 2;
  const cy = wide ? p.h / 2 + 2 : 42 + (p.h - 42 - 38) / 2;
  const step = 360 / options.length;
  // Dilimin üstündeki ad, merkezden dışa okunur; küçük boyda da durur: adsız çark ne çevirdiğini söylemez
  const names = Math.min(11.5, ...options.map(o => (r * 0.6) / widthOf(o, 1, true)), r * Math.tan((Math.min(step, 90) * Math.PI) / 360) * 0.62);
  /** Merkezi 0,0 olan çark, ilk dilim tepeden başlar */
  const disc = options.map((o, i) => {
    const [x1, y1] = polar(0, 0, r, i * step);
    const [x2, y2] = polar(0, 0, r, (i + 1) * step);
    const dim = pick && i !== at % options.length ? 0.3 : 1;
    return `<path d="M0 0L${n(x1)} ${n(y1)}A${n(r)} ${n(r)} 0 ${step > 180 ? 1 : 0} 1 ${n(x2)} ${n(y2)}Z" fill="${color(i)}" fill-opacity="${dim}"/>` + `<g transform="rotate(${n((i + 0.5) * step - 90)})">${text(o, r * 0.93, names * 0.35, names, dim < 1 ? t.ink : '#23302F', { ...end, bold: true })}</g>`;
  }).join('') + `<circle r="${n(r - 0.75)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>`;
  const cap = `<circle r="${n(r * 0.2)}" fill="${t.ground[1]}" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/><path d="M0 ${n(-r + 11)}L-8.5 ${n(-r - 6)}L8.5 ${n(-r - 6)}Z" fill="${t.ink}" stroke="${t.ground[1]}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const q = r + 8;
  const own = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(-q)} ${n(-q)} ${n(2 * q)} ${n(2 * q)}">${inner}</svg>`;
  // Çarkı Android çevirir; ok ve göbek üstünde durur. Örnekte ikisi de çizimdedir, parça yalnız yerini söyler (cam-hava.ts)
  p.native('TURN', cx - q, cy - q, 2 * q, 2 * q, { svg: own(disc), angle: turning ? spin.from : angle % 360 });
  if (preview) p.put(`<g transform="translate(${n(cx)} ${n(cy)})"><g transform="rotate(${n(angle)})">${disc}</g>${cap}</g>`);
  else p.native('FLIP', cx - q, cy - q, 2 * q, 2 * q, { every: 60000, frames: [{ svg: own(cap) }] });
  if (wide) {
    const x = cx + r + 18;
    const w = p.w - x - 14;
    const size = fit(answer, w, 27, 14);
    head(x, 29, w - 28, 15, isLow(W, H) ? 1 : 2);
    p.put(text(cut(answer, w, size, true), x, p.h / 2 + 14 + size * 0.36, size, pick ? color(at % options.length) : t.soft, { bold: true }));
  } else {
    head(16, 29, p.w - 57, 15, p.h > 230 ? 2 : 1);
    const size = fit(answer, p.w - 24, 21);
    p.put(text(cut(answer, p.w - 24, size, true), p.w / 2, p.h - 13, size, pick ? color(at % options.length) : t.soft, { ...mid, bold: true }));
  }
  return p.done();
};

// ---- 17 Kısayollar
/** look 0: adlarıyla, 1: yalnız simgeler */
export const shortcuts: Panel = (s, W, H, _now, live, _preview, look = 0) => {
  const list = s.shortcuts;
  const t = themeOf(s.theme);
  if (!list.length) return new Pad(t, W, H, 150, 116).invite('grid', 'Sık açtıkların', 'Uygulama seç', settings('KisayolWidget'));
  const all = [...list.map(x => ({ ...x, add: false as const })), ...(list.length < 4 ? [{ add: true as const }] : [])];
  const nameOf = (a: (typeof all)[number]) => (a.add ? 'Ekle' : a.kind === 'torch' ? 'Fener' : a.name);
  const plan = (bare: boolean) => {
    const [uw, uh] = bare ? [66, 66] : [76, 84];
    let cols = 1;
    let best = 0;
    for (let c = 1; c <= all.length; c++) {
      const q = Math.min((W - 16) / c / uw, (H - 14) / Math.ceil(all.length / c) / uh);
      if (q > best * 1.001) [best, cols] = [q, c];
    }
    const rows = Math.ceil(all.length / cols);
    const p = new Pad(t, W, H, cols * uw + 16, rows * uh + 14, bare ? 1.8 : 1.4);
    // Basık yerde ad küçülmez, simge küçülür
    return { p, cols, cw: (p.w - 16) / cols, ch: (p.h - 14) / rows, z: Math.max(12.5, 11.6 / p.k), bare };
  };
  const named = plan(!!look);
  // Adların çoğu yarım kalacaksa hiç yazılmaz, simgeler büyür
  const { p, cols, cw, ch, z, bare } = !look && named.z > 12.5 && all.filter(a => widthOf(nameOf(a), named.z) > named.cw - 6).length > all.length / 2 ? plan(true) : named;
  all.forEach((a, i) => {
    const x = 8 + (i % cols) * cw;
    const y = 7 + Math.floor(i / cols) * ch;
    const cx = x + cw / 2;
    const cy = y + ch / 2 - (bare ? 0 : z * 0.72);
    const q = bare ? 50 : Math.min(50, ch - z * 1.78 - 2);
    const name = nameOf(a);
    const art = !a.add && a.kind === 'app' ? live.icons?.[a.id] : null;
    if (art) p.put(`<image x="${n(cx - q / 2)}" y="${n(cy - q / 2)}" width="${q}" height="${q}" xlink:href="data:image/png;base64,${art}"/>`);
    else p.put(pane(t, cx - q / 2, cy - q / 2, q, q, 16), icon(a.add ? 'plus' : a.kind === 'torch' ? 'torch' : 'grid', cx, cy, 25, a.add ? t.soft : t.ink, 1.9));
    if (!bare) p.put(text(cut(name, cw - 6, z), cx, cy + q / 2 + z * 1.36, z, t.soft, mid));
    p.tap(x, y, cw, ch, a.add ? settings('KisayolWidget') : a.kind === 'torch' ? command('torch', 'Feneri aç ya da kapat') : { action: 'OPEN_PACKAGE', data: { id: a.id }, label: `${a.name} uygulamasını aç` });
  });
  return p.done();
};

// ---- Zaman kapsülü
const longKey = (key: string) => { const d = fromKey(key); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
/** look 0: zarf, 1: yalnız gün sayısı */
export const capsule: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, isLow(W, H) ? 110 : wide ? 120 : 160, 1.7);
  const { t } = p;
  if (!s.capsules.length) return p.invite('letter', 'Kendine bir not mühürle', 'Not yaz', settings('KapsulWidget'));
  const today = dayKey(now);
  // Önce açılmış olanlar, en yenisi başta; sonra en yakın mühürlü
  const all = [...s.capsules.filter(c => c.date <= today).reverse(), ...s.capsules.filter(c => c.date > today)];
  const c = all[s.capsule % all.length];
  const left = Math.round((fromKey(c.date).getTime() - fromKey(today).getTime()) / DAY);
  const open = left <= 0;
  p.tap(0, 0, p.w, p.h, { ...(all.length > 1 ? { action: 'NEXT_CAPSULE' } : settings('KapsulWidget')), label: open ? `Açılan kapsül: ${c.text.slice(0, 200)}` : `Mühürlü kapsül, ${left} gün sonra açılır` });
  if (open) {
    p.put(text(left ? 'Kapsülden' : 'Bugün açıldı', 17, 28, 14, t.sun, { bold: true }));
    const { lines, size } = fill(c.text, p.w - 34, p.h - 72, 26, 11);
    lines.forEach((l, i) => p.put(text(l, 17, 40 + size * (0.95 + i * 1.24), size, t.ink)));
    p.put(text(cut(`Yazıldı: ${longKey(c.made)}`, p.w - 34, 12), 17, p.h - 14, 12, t.soft));
    return p.done();
  }
  const day = String(left);
  const when = longKey(c.date);
  if (look === 1) {
    const size = Math.min(p.h * 0.4, (p.w - 40) / widthOf(day, 1, true));
    const y = p.h / 2 - 12 + size * 0.24;
    p.put(text(day, p.w / 2, y, size, t.ink, { ...mid, bold: true }), text('gün mühürlü', p.w / 2, y + 22, 14, t.soft, mid), text(when, p.w / 2, p.h - 13, 12, t.soft, mid));
    return p.done();
  }
  const ew = wide ? Math.min(p.w * 0.42, (p.h - 32) * 1.45) : Math.min(p.w - 40, (p.h - 78) * 1.45);
  const eh = ew / 1.45;
  const [x, y] = wide ? [18, (p.h - eh) / 2] : [(p.w - ew) / 2, 14 + Math.max(0, (p.h - 78 - eh) / 2)];
  const paper = '#EFE3C8';
  p.put(box(x, y, ew, eh, 8, paper), path(`M${n(x + 5)} ${n(y + eh - 5)}L${n(x + ew * 0.4)} ${n(y + eh * 0.5)}M${n(x + ew - 5)} ${n(y + eh - 5)}L${n(x + ew * 0.6)} ${n(y + eh * 0.5)}`, '#C9B78F', 1.4));
  p.put(`<path d="M${n(x + 3)} ${n(y + 2)}L${n(x + ew / 2)} ${n(y + eh * 0.6)}L${n(x + ew - 3)} ${n(y + 2)}Z" fill="#F8EFDA" stroke="#C9B78F" stroke-width="1.4" stroke-linejoin="round"/>`);
  const r = eh * 0.2;
  const [cx, cy] = [x + ew / 2, y + eh * 0.58];
  p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#A8402F"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.74)}" fill="none" stroke="#D9735C" stroke-width="1.3"/>`, text('P', cx, cy + r * 0.36, r, '#F3C9BC', { ...mid, bold: true }));
  if (wide) {
    const x0 = x + ew + 20;
    const w = p.w - x0 - 12;
    const y = p.h / 2 + (isLow(W, H) ? 8 : 4);
    p.put(text(day, x0, y, 38, t.ink, { bold: true }), text('gün', x0 + widthOf(day, 38, true) + 6, y, 15, t.soft), text('Mühürlü kapsül', x0, y - 40, fit('Mühürlü kapsül', w, 14, 10), t.sun, { bold: true }), text(cut(when, w, 13), x0, y + 23, 13, t.soft));
  } else p.put(text(`${day} gün mühürlü`, p.w / 2, p.h - 34, fit(`${day} gün mühürlü`, p.w - 24, 16), t.ink, { ...mid, bold: true }), text(when, p.w / 2, p.h - 15, 12.5, t.soft, mid));
  return p.done();
};
