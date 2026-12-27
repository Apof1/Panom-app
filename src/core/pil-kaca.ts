import type { Battery } from '../../modules/panom-yerel';
import { isExam, nameOf } from './ders';
import type { Drawing } from './drawings';
import { Pad, RED, bar, end, fit, isLow, mid, type Live } from './panels';
import { addDays, occursOn, timeOn } from './plan';
import { dayKey, type Charge, type State } from './store';
import { box, cut, icon, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { DAYS, HOUR, clockOf } from './weather';

/** Yakın gelecek son üç saate benzer sayılır, sonrası son günlerin ortalamasına */
const NEAR = 3 * HOUR;
/** Bundan uzağı saat değil gün söyler */
const FAR = 36 * HOUR;

/** Ana ekrandaki Pil on dakikada bir çizilirken yüzdeyi yazar. Yüzde değişmedikçe kayda dokunulmaz, şarjda baştan başlar */
export const logCharge = ({ level, charging }: Battery, now = Date.now()) => (s: State): State => {
  const { list, hours, drop } = s.charge;
  const last = list[list.length - 1];
  const put = (part: Partial<Charge>): State => ({ ...s, charge: { ...s.charge, ...part } });
  if (charging) return last ? put({ list: [] }) : s;
  // Yüzde bir oynayabilir, o şarj sayılmaz
  // Bir günden uzun ara ölçülmez: telefon kapalıydı ya da saati ileri kaçmıştı
  if (!last || level > last[1] + 1 || now < last[0] || now - last[0] > 24 * HOUR) return put({ list: [[now, level]] });
  if (level >= last[1]) return s;
  const gone = (now - last[0]) / HOUR;
  const keep = 0.5 ** (gone / 48);
  return put({ list: [...list.filter(([at]) => now - at < 12 * HOUR), [now, level]], hours: hours * keep + gone, drop: drop * keep + last[1] - level });
};

/** Pil ne zaman biter; mid: hızın son saatlerinkinden günlerin ortalamasına döndüğü an ve o anki yüzde. Yeterince izlenmediyse ya da şarjdaysa null */
export function lastsTo({ list, hours, drop }: Charge, { level, charging }: Battery, now: number): { at: number; mid?: [number, number] } | null {
  const a = [...list].reverse().find(([at]) => now - at >= NEAR) ?? list[0];
  const span = a ? now - a[0] : 0;
  const recent = span >= HOUR ? Math.max(0, a[1] - level) / span : null;
  const usual = hours >= 3 ? drop / hours / HOUR : null;
  const [near, far] = [recent ?? usual, usual ?? recent];
  if (charging || !level || near == null || !far) return null;
  const left = level - near * NEAR;
  return left > 0 ? { at: now + NEAR + left / far, mid: [now + NEAR, left] } : { at: now + level / near };
}

/** Adında bunlar geçen saatli iş anlık değildir, telefon üç saat daha gerekir */
const LONG = /konser|maç|sinema|tiyatro|düğün|parti|toplantı|sınav|gezi/i;
/** Önümüzdeki on dört saatin işleri: takvim, dersler ve Panom'un saatli işleri. Her gün olan iş sayılmaz: her akşam uyarırdı */
const jobsOf = (s: State, now: number, live: Live) =>
  [
    ...(live.events ?? []).filter(e => !e.allDay),
    ...[dayKey(now), addDays(dayKey(now), 1)].flatMap((day, i, [today]) => s.todos.filter(t => t.day && t.time && t.repeat !== 'gun' && t.repeat !== 'haftaici' && (!t.done || (i && t.repeat)) && occursOn(t, day, today)).map(t => {
      const begin = timeOn(day, t.time!);
      return { title: nameOf(t.text)[0], begin, end: begin + (LONG.test(t.text) || isExam(t.text) ? 3 * HOUR : 0), color: themeOf(s.theme).sun };
    })),
  ].filter(e => e.end > now && e.begin < now + 14 * HOUR).sort((a, b) => a.begin - b.begin);

/** "Kaça kadar" görünümü: yüzde yerine biteceği saat, bir işe yetmiyorsa o işin adı. Daha bilinmiyorsa null, yerine halka çizilir */
export function lasting(s: State, W: number, H: number, now: number, live: Live): Drawing | null {
  const b = live.battery;
  const out = b ? lastsTo(s.charge, b, now) : null;
  if (!b || !out) return null;
  const low = isLow(W, H);
  const graph = !low && W >= 250;
  const tiny = W < 130 || H < 130;
  const p = new Pad(themeOf(s.theme), W, H, low || graph ? 300 : tiny ? 116 : 150, low ? 96 : graph ? 124 : tiny ? 94 : 164, 1.6);
  const { t } = p;
  const left = out.at - now;
  const jobs = jobsOf(s, now, live);
  const late = jobs.find(e => e.end > out.at);
  const tone = late || b.level <= 20 ? RED : t.accent;
  // Tahmin olduğu kadar yazılır: yakını on dakikaya, uzağı saate yuvarlanır
  const step = left < 12 * HOUR ? HOUR / 6 : HOUR;
  const at = Math.round(out.at / step) * step;
  const days = left >= FAR;
  const said = days ? `${n(Math.floor(left / (12 * HOUR)) / 2).replace('.', ',')} gün` : clockOf(at);
  const when = days || dayKey(at) === dayKey(now) ? '' : new Date(at).getHours() < 5 && left < 14 * HOUR ? 'Gece' : dayKey(at) === addDays(dayKey(now), 1) ? 'Yarın' : DAYS[new Date(at).getDay()];
  const under = days ? 'daha yeter' : 'gibi biter';
  p.tap(0, 0, p.w, p.h, { action: 'REFRESH', label: `Pil yüzde ${b.level}, ${when} ${said} ${under}${late ? `, ${late.title} için yetmez` : ''}`.replace(/ +/g, ' ') });
  if (!low && tiny) {
    p.put(text(`%${b.level}`, p.w / 2, p.h / 2 - 22, p.read(13), t.soft, mid), text(said, p.w / 2, p.h / 2 + 12, fit(said, p.w - 16, 34), t.ink, { ...mid, bold: true }));
    p.put(text(late ? 'Yetmez' : when || under, p.w / 2, p.h / 2 + 31, p.read(13), late ? tone : t.soft, { ...mid, bold: !!late }));
    return p.done();
  }
  if (!low && !graph) {
    const cy = p.h / 2 + (late ? -8 : 2);
    p.put(text(`%${b.level}`, 16, 29, 16, t.ink, { bold: true }), when ? text(when, p.w - 16, 29, p.read(14), t.soft, end) : icon('battery', p.w - 27, 23, 23, t.soft, 1.9));
    p.put(text(said, p.w / 2, cy, fit(said, p.w - 24, 44), t.ink, { ...mid, bold: true }));
    p.put(text(under, p.w / 2, cy + 21, p.read(14), t.soft, mid));
    if (late) p.put(text(cut(late.title, p.w - 24, 14, true), p.w / 2, cy + 42, 14, tone, { ...mid, bold: true }), text('için yetmez', p.w / 2, cy + 58, 14, tone, mid));
    p.put(bar(16, p.h - 24, p.w - 32, b.level / 100, tone, 9));
    return p.done();
  }
  const size = low ? 38 : 40;
  const y = low ? p.h / 2 - 5 : 48;
  const x = 16 + (when ? widthOf(when, 18) + 8 : 0);
  const level = `%${b.level}`;
  const line = late ? `${cut(late.title, p.w - 32 - widthOf(' için yetmez', 14, true), 14, true)} için yetmez` : under;
  p.put(when ? text(when, 16, y, 18, t.soft) : '', text(said, x, y, size, t.ink, { bold: true }), text(line, 17, y + 20, 14, late ? tone : t.soft, { bold: !!late }));
  // Uyarı alt satırı alınca "gibi biter" saatin yanına geçer
  const beside = x + widthOf(said, size, true) + 8;
  if (late && beside + widthOf(under, 15) < p.w - 24 - widthOf(level, 24, true)) p.put(text(under, beside, y, 15, t.soft));
  p.put(text(level, p.w - 16, low ? y : 40, 24, t.ink, { ...end, bold: true }));
  if (low) {
    p.put(bar(16, y + 31, p.w - 32, b.level / 100, tone, 7));
    return p.done();
  }
  const [gx, gy, gw, gh] = [16, 82, p.w - 32, p.h - 82 - 26];
  const list = s.charge.list;
  // Geçmiş, kalanın iki katından uzun çizilmez: "Şimdi" ile bitiş üst üste binmez
  const from = now - Math.max(HOUR, Math.min(6 * HOUR, 2 * left, list.length ? now - list[0][0] : 0));
  const to = Math.max(out.at, late?.end ?? 0) + (out.at - from) * 0.05;
  const X = (v: number) => gx + (gw * (v - from)) / (to - from);
  const Y = (v: number) => gy + gh * (1 - v / 100);
  for (const e of jobs) if (e.begin < to && e.end > e.begin) p.put(box(X(Math.max(now, e.begin)), gy - 2, X(Math.min(e.end, to)) - X(Math.max(now, e.begin)), gh + 2, 5, e.color, 'fill-opacity="0.24"'));
  const seen = list.filter(([v]) => v >= from);
  const first = list.filter(([v]) => v < from).pop();
  const past = [[from, first?.[1] ?? seen[0]?.[1] ?? b.level], ...seen, [now, b.level]].map(([v, l], i) => `${i ? 'L' : 'M'}${n(X(v))} ${n(Y(l))}`).join('');
  const floor = gy + gh;
  p.put(`<path d="${past}V${n(floor)}H${gx}Z" fill="${t.accent}" fill-opacity="0.2"/>`, path(past, t.accent, 2.6), path(`M${n(X(now))} ${n(Y(b.level))}${out.mid ? `L${n(X(out.mid[0]))} ${n(Y(out.mid[1]))}` : ''}L${n(X(out.at))} ${n(floor)}`, tone, 2.4, 'stroke-dasharray="0.1 5"'));
  p.put(path(`M${gx} ${n(floor)}H${n(gx + gw)}`, '#FFFFFF', 1, 'stroke-opacity="0.25"'), `<circle cx="${n(X(now))}" cy="${n(Y(b.level))}" r="4.4" fill="${t.sun}"/><circle cx="${n(X(out.at))}" cy="${n(floor)}" r="4" fill="${tone}"/>`);
  const last = days ? DAYS[new Date(at).getDay()] : clockOf(at);
  p.put(text('Şimdi', Math.max(X(now), 34), p.h - 9, 12.5, t.soft, mid), text(last, Math.min(X(out.at), p.w - 14 - widthOf(last, 12.5, !!late) / 2), p.h - 9, 12.5, late ? tone : t.soft, { ...mid, bold: !!late }));
  return p.done();
}
