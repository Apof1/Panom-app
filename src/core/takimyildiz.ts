import type { Drawing } from './drawings';
import { Pad, end, fit, isLow, isWide, settings } from './panels';
import { rnd } from './scenes';
import { dayKey, type Habit, type State } from './store';
import { cut, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { MIDS, SHAPES, linesOf } from './yildiz';

/**
 * Kaçıncı şekil ve kaç yıldızı yandı. İşaretlenen her gün sıradakini yakar, kaçırılan gün hiçbirini söndürmez.
 * Tamamlanan şekil o günün sonuna kadar kalır, ertesi gün yenisi başlar.
 * shortcut: kayıt son 730 günü tutar (tickHabit), o kadar işaretten sonra ilerlemez; o gün gelirse toplam ayrıca sayılır.
 */
export function stageOf(days: string[], now: number): { at: number; lit: number } {
  let [at, lit] = [0, days.length];
  const today = days.includes(dayKey(now));
  for (;;) {
    const size = SHAPES[at % SHAPES.length][1].length;
    if (lit < size || (lit === size && today)) return { at: at % SHAPES.length, lit };
    lit -= size;
    at++;
  }
}
/** Yanış sırası: her yeni yıldız bir çizgiyle yanan şekle bağlanır */
export function orderOf(count: number, lines: [number, number][]): number[] {
  const on = [0];
  for (let next = 1; on.length < count; next++) {
    const line = lines.find(([a, b]) => on.includes(a) !== on.includes(b));
    on.push(line ? line.find(i => !on.includes(i))! : next);
  }
  return on;
}

const R = Math.PI / 180;
/** Şeklin düz çizimi: kuzeyi yukarıda, gökte görüldüğü gibi doğusu solda */
function flat(at: number): { x: number; y: number; mag: number }[] {
  const [ra0, dec0] = MIDS[at].map(v => v * R);
  return SHAPES[at][1].map(([ra, dec, mag]) => {
    const [a, d] = [ra * R - ra0, dec * R];
    const near = Math.sin(dec0) * Math.sin(d) + Math.cos(dec0) * Math.cos(d) * Math.cos(a);
    return { x: (-Math.cos(d) * Math.sin(a)) / near, y: (Math.sin(dec0) * Math.cos(d) * Math.cos(a) - Math.cos(dec0) * Math.sin(d)) / near, mag };
  });
}

/** Dört uçlu parıltı */
const glint = (x: number, y: number, r: number) => `M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z`;

/** Takımyıldız'ın “Gerçek yıldızlar” görünümü */
export function starChart(s: State, W: number, H: number, now: number, h: Habit): Drawing {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 270 : 150, isLow(W, H) ? 110 : wide ? 126 : 164, 1.6);
  const { t } = p;
  const { at, lit } = stageOf(h.days, now);
  const [name, stars, raw] = SHAPES[at];
  const lines = linesOf(raw);
  const order = orderOf(stars.length, lines);
  const on = new Set(order.slice(0, lit));
  const today = h.days.includes(dayKey(now));
  const rest = stars.length - lit;
  // Basık yerde sayı yeter, resim büyük kalsın
  const told = wide || p.h > 200;

  const list = flat(at);
  const [xs, ys] = [list.map(q => q.x), list.map(q => q.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [ax, ay, aw, ah] = wide ? [p.w * 0.45, 20, p.w * 0.55 - 76, p.h - 40] : [24, 48, p.w - 48, p.h - 48 - (told ? 70 : 54)];
  const z = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const spots = list.map(q => ({ x: ax + aw / 2 + (q.x - (x0 + x1) / 2) * z, y: ay + ah / 2 + (q.y - (y0 + y1) / 2) * z, r: Math.max(2.1, Math.min(5, 4.6 - 0.75 * q.mag)) }));

  p.tap(0, 0, p.w, p.h, s.habits.length > 1 ? { action: 'NEXT_HABIT', label: `${h.name}, ${name}, ${stars.length} yıldızın ${lit} tanesi yandı. Sonraki alışkanlık` } : settings('YildizWidget'));
  if (!rest) p.put(`<defs><radialGradient id="nur"><stop offset="0" stop-color="${t.sun}" stop-opacity="0.32"/><stop offset="1" stop-color="${t.sun}" stop-opacity="0"/></radialGradient></defs><circle cx="${n(ax + aw / 2)}" cy="${n(ay + ah / 2)}" r="${n(Math.max(aw, ah) * 0.62)}" fill="url(#nur)"/>`);
  // Yazının yanına düşen toz virgül sanılır
  for (let i = 0; i < 22; i++) p.put(`<circle cx="${n(ax - 8 + rnd(i, 21) * (aw + 16))}" cy="${n(ay - 6 + rnd(i, 22) * (ah + 12))}" r="0.7" fill="#FFFFFF" fill-opacity="${n(0.12 + rnd(i, 23) * 0.25)}"/>`);
  const line = (all: [number, number][]) => all.map(([a, b]) => `M${n(spots[a].x)} ${n(spots[a].y)}L${n(spots[b].x)} ${n(spots[b].y)}`).join('');
  const bound = ([a, b]: [number, number]) => on.has(a) && on.has(b);
  p.put(path(line(lines.filter(l => !bound(l))), '#FFFFFF', 1.1, 'stroke-opacity="0.2" stroke-dasharray="1.5 4.5"'), path(line(lines.filter(bound)), rest ? t.accent : t.sun, rest ? 1.6 : 2, 'stroke-opacity="0.75"'));
  spots.forEach(({ x, y, r }, i) => {
    const next = !today && i === order[lit];
    if (!on.has(i)) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${next ? 4.6 : n(Math.max(1.8, r * 0.7))}" fill="${t.opacity ? t.ground[1] : 'none'}" stroke="${next ? t.sun : t.soft}" stroke-opacity="${next ? 1 : 0.6}" stroke-width="${next ? 1.6 : 1.1}"/>`);
    else if (rest) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.4)}" fill="${t.sun}" fill-opacity="0.18"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${today && i === order[lit - 1] ? t.sun : '#FFFFFF'}"/>`);
    else p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.2)}" fill="${t.sun}" fill-opacity="0.24"/><path d="${glint(x, y, r * 3.4)}" fill="#FFFFFF"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.8)}" fill="#FFFFFF"/>`);
  });

  const count = `${lit}/${stars.length}`;
  const words = !told ? [] : rest ? [`${rest} yıldız kaldı`] : ['Tamamlandı', ...(wide ? [`Sırada ${SHAPES[(at + 1) % SHAPES.length][0]}`] : [])];
  const [low, room] = wide ? [p.h / 2 + 10, ax - 28] : [p.h - (told ? 38 : 20), p.w - 72];
  const top = wide ? room : p.w - 42 - widthOf(count, 14, true);
  const size = fit(h.name, top, 15.5, 12);
  p.put(
    text(cut(h.name, top, size, true), 17, 30, size, t.ink, { bold: true }),
    text(count, p.w - 17, 30, 14, t.sun, { ...end, bold: true }),
    text(name, 17, low, fit(name, room, wide ? 28 : 20, 9), rest ? t.ink : t.sun, { bold: true }),
    ...words.map((w, i) => text(w, 17, low + 20 + i * 18, fit(w, room, 13.5, 9), t.soft)),
  );
  p.round('check', p.w - 30, p.h - 26, 16, !today, { action: 'TICK_HABIT', data: { id: h.id }, label: today ? 'Bugünü geri al' : 'Bugünü işaretle' });
  return p.done();
}
