import type { State } from './store';
import { SCENES, cropOf, postcardOf, type Box } from './kart';
import { studyOf } from './konu';
import { dotSky } from './nokta';
import { nameOf } from './ders';
import { CALENDAR, CLOCK, RED, fit, isLow, page } from './panels';
import { isLate, todayTodos } from './plan';
import { airOf, fallOf, openWeather, scenery } from './scenes';
import { sunTimes } from './sky';
import { box, clockEm, cut, icon, n, pane, sheet, sky, skyBeats, snug, text, widthOf, wrap } from './svg';
import { themeOf, type Theme } from './themes';
import { HOUR, clockOf, deg, longDate, middayOf, nowOf, shortDate, shortDay, todayOf, wordOf, type Hour } from './weather';
import { sevenSkies } from './yedi-gok';

export type Hit = { x: number; y: number; w: number; h: number; action: string; data?: Record<string, unknown>; label: string };
export type Row = { svg: string; h: number; action: string; data: Record<string, unknown>; label: string };
export type Drawing = {
  svg: string;
  /** Altta kalan önce gelir */
  hits: Hit[];
  /** Uygulama kapalıyken de işleyen Android parçaları (yamada). FLIP: kareler, TURN: dönen resim, LIQUID: zemindeki su */
  natives?: { action: 'ANALOG' | 'CHRONO' | 'FLIP' | 'TURN' | 'MUSIC' | 'FLOW' | 'LIQUID' | 'ROOM'; x: number; y: number; w: number; h: number; data: Record<string, unknown> }[];
  clock?: { x: number; y: number; w: number; h: number; size: number; color: string };
  list?: { x: number; y: number; w: number; h: number; rows: Row[] };
};

export const ADD_NOTE = 'panom://ekle?tur=not';
export const ADD_TODO = 'panom://ekle?tur=is';
const BUTTON = 34;

/** Tasarım ölçüsünden küçük yerde çizim bütün olarak küçülür: taşmaz, üst üste binmez */
export function shrink(W: number, H: number, bw: number, bh: number, draw: (w: number, h: number) => Drawing): Drawing {
  const k = Math.min(1, W / bw, H / bh);
  if (k === 1) return draw(W, H);
  const d = draw(W / k, H / k);
  const size = (svg: string, w: number, h: number) => svg.replace(/width="[^"]*" height="[^"]*"/, `width="${w * 3}" height="${h * 3}"`);
  const at = <T extends { x: number; y: number; w: number; h: number }>(b: T): T => ({ ...b, x: Math.round(b.x * k), y: Math.round(b.y * k), w: Math.round(b.w * k), h: Math.round(b.h * k) });
  const list = d.list && at(d.list);
  return {
    svg: size(d.svg, W, H),
    hits: d.hits.map(at),
    natives: d.natives?.map(at),
    clock: d.clock && { ...at(d.clock), size: Math.round(d.clock.size * k) },
    list: list && { ...list, rows: list.rows.map(r => ({ ...r, h: Math.round(r.h * k), svg: size(r.svg, list.w, Math.round(r.h * k)) })) },
  };
}

/** look 0: ikisi birden, 1: yalnız notlar, 2: yalnız işler */
export const drawNotes = (s: State, W: number, H: number, look = 0): Drawing => shrink(W, H, 150, isLow(W, H) ? 96 : 112, (w, h) => notesAt(s, w, h, look));
/** look 0: ayrıntılı, 1: sade, 2: gökyüzü, 3: nokta, 4: kartpostal, 5: manzara, 6: yedi gök. preview: uygulama içindeki örnekte saat de çizilir; ana ekranda onu canlı saat gösterir */
export const drawWeather = (s: State, W: number, H: number, now: number, preview = false, look = 0): Drawing =>
  look === 4 ? cardAt(s, postcardOf(s, now), W, H, now, preview) : look === 6 ? sevenSkies(s, W, H, now, preview) : shrink(W, H, 150, look ? 112 : isLow(W, H) ? 100 : 125, (w, h) => (look === 1 ? plainAt : look === 2 ? skyAt : look === 3 ? dotsAt : look === 5 ? sceneAt : weatherAt)(s, w, h, now, preview));

function notesAt(s: State, W: number, H: number, look: number): Drawing {
  const t = themeOf(s.theme);
  const low = isLow(W, H);
  const B = low ? 30 : BUTTON;
  const hits: Hit[] = [];
  let svg = '';
  let list: Drawing['list'];

  const button = (name: Parameters<typeof icon>[0], x: number, y: number, strong: boolean, hit: Omit<Hit, 'x' | 'y' | 'w' | 'h'>) => {
    svg += `<circle cx="${x + B / 2}" cy="${y + B / 2}" r="${B / 2}" fill="${strong ? t.accent : '#FFFFFF'}" fill-opacity="${strong ? 1 : 0.14}"/>` + icon(name, x + B / 2, y + B / 2, strong ? 19 : 17, strong ? t.onAccent : t.ink, strong ? 2.4 : 2);
    hits.push({ x: x - 4, y: y - 4, w: B + 8, h: B + 8, ...hit });
  };

  const notes = (x: number, y: number, w: number, h: number) => {
    const count = s.notes.length;
    const at = Math.min(s.at, Math.max(0, count - 1));
    svg += pane(t, x, y, w, h);
    if (count) hits.push(count > 1 ? { x, y, w, h, action: 'NEXT_NOTE', label: 'Sonraki not' } : { x, y, w, h, action: 'OPEN_URI', data: { uri: `panom://ekle?tur=not&id=${s.notes[0].id}` }, label: 'Notu düzenle' });
    const back = s.undo?.list === 'notes';
    const foot = h >= 118 && (count > 0 || back);
    const head = count > 1 ? `Not ${at + 1}/${count}` : 'Notlar';
    svg += text(widthOf(head, 15, true) <= w - 26 - B ? head : count > 1 ? `${at + 1}/${count}` : 'Not', x + 12, y + 8 + B / 2 + 5.4, 15, t.ink, { bold: true });
    button('plus', x + w - B - 8, y + 8, true, { action: 'OPEN_URI', data: { uri: ADD_NOTE }, label: 'Not ekle' });
    const top = y + 8 + B + 6;
    const room = y + h - (foot ? B + 12 : 10) - top;
    if (!count) svg += text('Not yok', x + 12, top + 14, 14, t.soft);
    else {
      const note = s.notes[at].text;
      let size = 24;
      let fit = wrap(note, w - 24, size, Math.max(1, Math.floor(room / (size * 1.25))));
      while ((!fit.whole || (fit.split && size > 14)) && size > 12) {
        size -= 1;
        fit = wrap(note, w - 24, size, Math.max(1, Math.floor(room / (size * 1.25))));
      }
      fit.lines.forEach((row, i) => (svg += text(row, x + 12, top + size * (0.95 + i * 1.25), size, t.ink)));
    }
    if (foot && count) button('trash', x + 8, y + h - B - 8, false, { action: 'DROP_NOTE', data: { id: s.notes[at].id }, label: 'Notu sil' });
    if (foot && back) button('undo', x + w - B - 8, y + h - B - 8, false, { action: 'UNDO', label: 'Silmeyi geri al' });
  };

  const todos = (x: number, y: number, w: number, h: number) => {
    const now = Date.now();
    const mine = todayTodos(s, now);
    // Sınavların bugünkü konuları; pay çok büyükse sıradaki on ikisi
    const study = studyOf(s, now);
    const topics = study.flatMap(({ goal, steps }) => {
      const from = Math.max(0, Math.floor(steps.findIndex(x => !x.did) / 12) * 12);
      return steps.slice(from, from + 12).map(step => ({ goal, step }));
    });
    const open = mine.filter(i => !i.done).length + study.flatMap(x => x.steps).filter(x => !x.did).length;
    const done = mine.some(i => i.done && !i.repeat);
    const back = s.undo?.list === 'todos';
    const rowsOf = (space: number, high: number) => {
      const wide = Math.round(space);
      const full = [...mine.map(i => (i.time ? `${i.time}  ${i.text}` : i.text)), ...topics.map(x => x.step.text)];
      /** İki satıra sığmayan işin notu düşer (nameOf): sınavın kaçıncısı olduğu adının sonunda yazar */
      const named = full.map((v, k) => (k >= mine.length || measure(v, wide, 13.5, 2).whole ? v : v.replace(mine[k].text, () => nameOf(mine[k].text)[0])));
      // Hepsi bütün sığıyorsa satırlar sığdığı kadar büyür: az iş koca kartta küçük kalmaz
      const sized = [19, 17, 15, 13.5].flatMap(z => [full, named].map(said => ({ z, said }))).find(({ z, said }) => {
        if (said.length * 34 * (z / 13.5) > high + 1) return false;
        const rows = said.map(v => measure(v, wide, z, Infinity));
        return rows.every(r => !r.split) && rows.reduce((sum, r) => sum + r.h, 0) <= high;
      });
      const { z, said } = sized ?? { z: 13.5, said: named };
      // Kayan listede kısa ad yine bütündür, uzun yazı iki satırda kesilir ki ötekileri aşağı itmesin
      const short = (v: string) => { const r = measure(v, wide, z, 5); return v.length <= 60 && r.whole && r.h <= high; };
      const most = said.map(v => (sized ? Infinity : short(v) ? 5 : 2));
      const rows = mine.map((i, k) => {
        const row = todoRow(t, i.id, said[k], i.done, wide, isLate(i, now) ? RED : t.soft, most[k], z);
        return { ...row, label: row.label.replace(said[k], () => full[k]) };
      });
      // Sınavın konuları saatli işlerden sonra, ötekilerden önce
      rows.splice(mine.filter(i => i.time).length, 0, ...topics.map(({ goal, step }, k) => ({ ...todoRow(t, goal.id, step.text, !!step.did, wide, t.soft, most[mine.length + k], z), action: 'TICK_STEP', data: { id: goal.id, step: step.text, on: !step.did }, label: `${goal.name}: ${step.text}, ${step.did ? 'bitti' : 'bitmedi'}` })));
      return rows;
    };
    if (low) {
      // Tek sırada başlık yerini işlere bırakır, düğmeler sağda alt alta durur
      const two = back || done;
      button('plus', x + w - B, two ? H / 2 - B - 4 : (H - B) / 2, true, { action: 'OPEN_URI', data: { uri: ADD_TODO }, label: 'Yapılacak ekle' });
      if (back) button('undo', x + w - B, H / 2 + 4, false, { action: 'UNDO', label: 'Geri al' });
      else if (done) button('clear', x + w - B, H / 2 + 4, false, { action: 'CLEAR_DONE', label: 'Bitenleri sil' });
      const rows = rowsOf(w - B - 10, H - 14);
      const high = Math.min(H - 14, rows.reduce((a, r) => a + r.h, 0));
      if (rows.length) list = { x, y: Math.round((H - high) / 2), w: Math.round(w - B - 10), h: Math.round(high), rows };
      else svg += text('Yapılacak', x, H / 2 - 3, 15, t.ink, { bold: true }) + text('Liste boş', x, H / 2 + 17, 14, t.soft);
      return;
    }
    const free = w - B - 8 - (done || back ? B + 8 : 0);
    const name = open ? `Yapılacak ${open}` : 'Yapılacak';
    svg += text(widthOf(name, 15, true) <= free ? name : open ? `${open} iş` : 'İşler', x, y + 8 + B / 2 + 5.4, 15, t.ink, { bold: true });
    if (back) button('undo', x + w - 2 * B - 8, y + 8, false, { action: 'UNDO', label: 'Geri al' });
    else if (done) button('clear', x + w - 2 * B - 8, y + 8, false, { action: 'CLEAR_DONE', label: 'Bitenleri sil' });
    button('plus', x + w - B, y + 8, true, { action: 'OPEN_URI', data: { uri: ADD_TODO }, label: 'Yapılacak ekle' });
    const top = y + 8 + B + 8;
    const room = y + h - top;
    if (!mine.length && !topics.length) {
      // “Not yok” ile aynı hizada
      svg += text('Liste boş', x, top + 12, 14, t.soft);
      return;
    }
    list = { x, y: Math.round(top), w: Math.round(w), h: Math.round(room), rows: rowsOf(w, room) };
  };

  if (look === 1) notes(12, low ? 10 : 12, W - 24, H - (low ? 20 : 24));
  else if (look === 2) todos(16, 8, W - 32, H - 20);
  else if (W >= 250) {
    const left = Math.round((W - 24) * (low ? 0.42 : 0.46));
    notes(12, low ? 10 : 12, left, H - (low ? 20 : 24));
    todos(12 + left + 14, 12, W - 24 - left - 18, H - 24);
  } else if (H >= 280) {
    const high = Math.round((H - 24) * 0.44);
    notes(12, 12, W - 24, high);
    todos(16, 12 + high, W - 36, H - 24 - high);
  } else if (s.view === 'note') {
    notes(12, 12, W - 24, H - 24);
    hits.splice(1, 0, { x: 12, y: 12, w: W - 24 - B - 16, h: B + 14, action: 'VIEW', label: 'Yapılacakları göster' });
  } else {
    todos(16, 8, W - 32, H - 20);
    hits.unshift({ x: 8, y: 8, w: W - 32 - 2 * B, h: B + 14, action: 'VIEW', label: 'Notları göster' });
  }
  return { svg: sheet(t, W, H, svg), hits, list };
}

/** Satırın ölçüsü. z: yazının boyu, ötekiler onunla büyür; most: en çok kaç satıra iner */
const measure = (label: string, w: number, z: number, most: number) => {
  const k = z / 13.5;
  const said = wrap(label, w - 32 * k, z, most);
  return { ...said, k, h: Math.round(Math.max(34, 10 + said.lines.length * 17) * k) };
};
/** ring: boş yuvarlağın rengi, geciken kırmızı */
export function todoRow(t: Theme, id: number | string, label: string, done: boolean, w: number, ring: string, most = 2, z = 13.5): Row {
  const { lines, k, h } = measure(label, w, z, most);
  // Uzun yazıda işaret ilk satırların yanında kalır
  const cy = Math.min(h / 2, 22 * k);
  const mark = done
    ? `<circle cx="${n(11 * k)}" cy="${n(cy)}" r="${n(10.5 * k)}" fill="${t.accent}"/>` + icon('check', 11 * k, cy, 14 * k, t.onAccent, 3)
    : `<circle cx="${n(11 * k)}" cy="${n(cy)}" r="${n(9.5 * k)}" fill="none" stroke="${ring}" stroke-width="1.8"/>`;
  const first = h / 2 + (4.8 - ((lines.length - 1) * 17) / 2) * k;
  return {
    svg: sheet(t, w, h, mark + lines.map((row, i) => text(row, 30 * k, first + i * 17 * k, z, done ? t.soft : t.ink, { strike: done })).join(''), false),
    h,
    action: 'TOGGLE',
    data: { id },
    label: `${label}, ${done ? 'bitti' : ring === RED ? 'gecikti' : 'bitmedi'}`,
  };
}

/** Yükseklik sıcaklık, sarı nokta şimdi */
function curve(t: Theme, temps: number[], x: number, y: number, w: number, h: number): string {
  const low = Math.min(...temps);
  const span = Math.max(3, Math.max(...temps) - low);
  const k = temps.length;
  const p = temps.map((v, i) => [x + ((i + 0.5) * w) / k, y + 5 + (1 - (v - low) / span) * (h - 11)]);
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${f(x)} ${f(p[0][1])}L${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < k; i++) {
    const mid = f((p[i - 1][0] + p[i][0]) / 2);
    d += `C${mid} ${f(p[i - 1][1])} ${mid} ${f(p[i][1])} ${f(p[i][0])} ${f(p[i][1])}`;
  }
  d += `L${f(x + w)} ${f(p[k - 1][1])}`;
  return (
    `<path d="${d}L${f(x + w)} ${f(y + h)}L${f(x)} ${f(y + h)}Z" fill="url(#fill)"/>` +
    `<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="${f(p[0][0])}" cy="${f(p[0][1])}" r="4.5" fill="${t.sun}"/>`
  );
}

function weatherAt(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const t = themeOf(s.theme);
  const natives: NonNullable<Drawing['natives']> = [];
  const live = (h: Hour, x: number, y: number, size: number) => (s.motion && !preview ? (natives.push(moving(t, h, x, y, size)), '') : sky(t, h.code, h.day, x, y, size));
  const { place, weather: w } = s;
  const hour = nowOf(w, now);
  const today = todayOf(w, now);
  const age = w ? Math.floor((now - w.got) / HOUR) : 0;
  const wide = W >= 250;
  // Tek sırada saat ve derece bütün yüksekliği alır
  const low = isLow(W, H);
  let svg = '';
  const iw = W - 32;

  const right = wide ? Math.min(128, W * 0.38) : 0;
  const size = Math.max(26, Math.min(wide ? 64 : 54, (iw - right - (wide ? 10 : 0)) / clockEm(), H < 280 ? (H - 32) * (low ? 0.62 : wide ? 0.36 : 0.3) : 64));
  const clock = { x: 16, y: 14, w: Math.round(iw - right), h: Math.round(size * 1.15), size: Math.round(size), color: t.ink };
  if (preview) svg += text(clockOf(now), 16, 14 + size * 0.93, size, t.ink, { bold: true });
  const dateY = 14 + size * 1.15 + 15;
  svg += text(cut(W < 170 || (wide && W < 300) ? shortDate(now) : longDate(now), iw - right, 15), 17, dateY, 15, t.soft);

  const range = today ? `${deg(today.hi)} / ${deg(today.lo)}` : '';
  const line = (value: string, x: number, y: number, width: number) => {
    svg += snug(place.name, width - widthOf(value, 13) - 6, 13, 11, x, y, t.ink) + text(value, x + width, y, 13, t.soft, { anchor: 'end' });
  };
  const wait = 'Hava geliyor…';

  if (wide) {
    const rx = W - 16 - right;
    if (hour) {
      const big = H < 170 && !(low && W >= 300) ? 28 : 34;
      const value = `${deg(hour.temp)}C`;
      svg += text(value, W - 16, 16 + big * 0.86, big, t.ink, { bold: true, anchor: 'end' });
      svg += live(hour, W - 16 - widthOf(value, big, true) - big - 4, 14, big);
      let y = 16 + big + 14;
      line(age >= 1 ? `${age} sa önce` : W < 300 ? '' : range, rx, y, right);
      if (H >= 170 || low) svg += text(cut(wordOf(hour.code), right, 13), W - 16, (y += 18), 13, t.soft, { anchor: 'end' });
      const top = Math.max(dateY, y) + 14;
      const days = H >= 280 ? Math.min(7, w!.days.filter(d => d.at >= today!.at).length, Math.max(1, Math.floor((H - top - 12 - Math.max(74, H * 0.24) - 10 - 12) / 27))) : 0;
      const high = days ? Math.max(74, Math.min(130, H * 0.24)) : H - top - 12;
      if (high >= 48) {
        const k = Math.max(3, Math.min(8, Math.floor((iw - 8) / 45)));
        const all = [hour, ...w!.hours.filter(h => h.at > now)].slice(0, k);
        const icons = high >= 92;
        svg += pane(t, 12, top, W - 24, high);
        const cw = (W - 32) / all.length;
        all.forEach((h, i) => {
          const cx = 16 + (i + 0.5) * cw;
          if (icons) svg += sky(t, h.code, h.day, cx - 10, top + 6, 20);
          svg += text(deg(h.temp), cx, top + (icons ? 40 : 18), 13, t.ink, { bold: true, anchor: 'middle' });
          svg += text(i ? clockOf(h.at) : 'Şimdi', cx, top + high - 8, 12, i ? t.soft : t.ink, { anchor: 'middle' });
        });
        const a = top + (icons ? 44 : 21);
        if (top + high - 22 - a > 10) svg += curve(t, all.map(h => h.temp), 16, a, W - 32, top + high - 22 - a);
      }
      if (days) {
        const list = w!.days.filter(d => d.at >= today!.at).slice(0, days);
        const y0 = top + high + 10;
        const h0 = H - 12 - y0;
        const each = (h0 - 8) / list.length;
        const low = Math.min(...list.map(d => d.lo));
        const span = Math.max(1, Math.max(...list.map(d => d.hi)) - low);
        svg += pane(t, 12, y0, W - 24, h0);
        list.forEach((d, i) => {
          const cy = y0 + 4 + (i + 0.5) * each;
          svg += text(i ? shortDay(middayOf(d)) : 'Bugün', 24, cy + 4.6, 13, t.ink, { bold: !i });
          svg += sky(t, d.code, true, 72, cy - 11, 21);
          svg += text(deg(d.lo), 130, cy + 4.6, 13, t.soft, { anchor: 'end' }) + text(deg(d.hi), W - 24, cy + 4.6, 13, t.ink, { bold: true, anchor: 'end' });
          const bx = 140;
          const bw = W - 24 - 34 - bx;
          if (bw > 30) svg += box(bx, cy - 3, bw, 6, 3, '#FFFFFF', 'fill-opacity="0.18"') + box(bx + ((d.lo - low) / span) * bw, cy - 3, Math.max(6, ((d.hi - d.lo) / span) * bw), 6, 3, i ? t.accent : t.sun);
        });
      }
    } else svg += text(wait, W - 16, 34, 13, t.soft, { anchor: 'end' });
  } else {
    const top = dateY + 11;
    const tall = H >= 280;
    const high = tall ? (H >= 370 ? 150 : 96) : H - top - 12;
    svg += pane(t, 12, top, W - 24, high);
    if (hour) {
      const big = high < 66 ? 24 : 28;
      svg += text(`${deg(hour.temp)}C`, 22, top + 8 + big * 0.86, big, t.ink, { bold: true });
      svg += live(hour, W - 22 - big - 4, top + 6, big + 4);
      let y = top + 8 + big + 16;
      if (y < top + high - 4) line(age >= 1 ? `${age} sa önce` : W < 165 ? '' : range, 22, y, W - 44);
      y += 18;
      if (y < top + high - 4) svg += text(cut(wordOf(hour.code), W - 44, 13), 22, y, 13, t.soft);
      if (high >= 140) svg += curve(t, [hour, ...w!.hours.filter(h => h.at > now)].slice(0, 8).map(h => h.temp), 20, y + 8, W - 40, top + high - 10 - y - 8);
      if (tall) {
        const y0 = top + high + 10;
        const h0 = H - 12 - y0;
        const left = w!.days.filter(d => d.at >= today!.at).slice(0, 7);
        const list = left.slice(0, Math.max(1, Math.min(left.length, Math.floor((h0 - 8) / 26))));
        const each = (h0 - 8) / list.length;
        svg += pane(t, 12, y0, W - 24, h0);
        list.forEach((d, i) => {
          const cy = y0 + 4 + (i + 0.5) * each;
          const value = W < 160 ? deg(d.hi) : `${deg(d.hi)} / ${deg(d.lo)}`;
          svg += text(i ? shortDay(middayOf(d)) : 'Bugün', 22, cy + 4.6, 13, t.ink, { bold: !i }) + text(value, W - 22, cy + 4.6, 13, t.ink, { anchor: 'end' });
          const x = W - 22 - widthOf(value, 13) - 27;
          if (x > 24 + widthOf('Bugün', 13, true)) svg += sky(t, d.code, true, x, cy - 10, 20);
        });
      }
    } else svg += text(wait, 22, top + high / 2 + 4, 13, t.soft);
  }
  return { svg: sheet(t, W, H, svg), hits: taps(W, H, clock, dateY), natives, clock };
}

const moving = (t: Theme, h: Hour, x: number, y: number, size: number) => ({ action: 'FLIP' as const, x, y, w: size, h: size, data: skyBeats(t, h.code, h.day) });
/** Saat telefonun saatini, tarih takvimini, gerisi hava sayfasını açar. dateY: tarihin taban çizgisi, top: saatin üstü */
const taps = (W: number, H: number, clock: { x: number; y: number; w: number; h: number }, dateY: number, top = 0, dateW = clock.x + clock.w): Hit[] => [
  { x: 0, y: 0, w: W, h: H, action: 'OPEN_URI', data: { uri: 'panom://hava' }, label: 'Hava durumunu aç' },
  { ...CALENDAR, x: 0, y: dateY - 18, w: dateW, h: 30 },
  { ...CLOCK, x: 0, y: top, w: clock.x + clock.w, h: dateY - 18 - top },
];

/** Büyük saat, altında tarih ve tek satır hava */
function plainAt(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const t = themeOf(s.theme);
  const { place } = s;
  const hour = nowOf(s.weather, now);
  const wide = W >= 250;
  const rows = wide ? 26 : 50;
  const size = Math.round(Math.min((W - 32) / clockEm(), (H - 24 - rows) / 1.15, 120));
  const y0 = Math.round((H - size * 1.15 - rows) / 2);
  const clock = { x: 16, y: y0, w: W - 24, h: Math.round(size * 1.15), size, color: t.ink };
  let svg = preview ? text(clockOf(now), 16, y0 + size * 0.93, size, t.ink, { bold: true }) : '';
  const y = y0 + size * 1.15 + 18;
  const natives: NonNullable<Drawing['natives']> = [];
  const temp = hour ? `${deg(hour.temp)}C` : '';
  const tw = widthOf(temp, 17, true);
  const day = wide && widthOf(longDate(now), 16) <= W - 70 - tw ? longDate(now) : shortDate(now);
  svg += text(cut(day, wide ? W - 32 - tw - 38 : W - 32, 16), 18, y, 16, t.soft);
  if (hour) {
    const line = wide ? y : y + 24;
    const x = wide ? W - 18 - tw - 28 : 16;
    if (s.motion && !preview) natives.push(moving(t, hour, x, line - 18, 24));
    else svg += sky(t, hour.code, hour.day, x, line - 18, 24);
    svg += text(temp, x + 28, line, 17, t.ink, { bold: true });
    if (!wide) svg += snug(place.name, W - 12 - (x + 34 + tw), 13, 11, x + 34 + tw, line, t.soft);
  }
  return { svg: sheet(t, W, H, svg), hits: taps(W, H, { ...clock, w: wide ? W - 16 - tw - 40 : clock.w }, y), natives, clock };
}

/** Günün saatine ve havaya göre zemin: üst, alt */
export function skyColors(hour: Hour | undefined, now: number, lat: number, lon: number): [string, string] {
  const sun = sunTimes(now, lat, lon);
  const near = sun && Math.min(Math.abs(now - sun.rise), Math.abs(now - sun.set)) < 45 * 60000;
  const day = sun ? now > sun.rise && now < sun.set : !!hour?.day;
  if ((hour?.code ?? 0) >= 3) return day ? ['#3A4E5E', '#5A7082'] : ['#1A242E', '#34444F'];
  return near ? ['#224454', '#AA6A38'] : day ? ['#1B5F9A', '#2C6FA2'] : airOf(-14, 0);
}

/** Zemini gökyüzü olan görünüm */
function skyAt(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const t = { ...themeOf(s.theme), ink: '#FFFFFF', soft: '#E6EEF5', accent: '#FFFFFF' };
  const { place, weather: w } = s;
  const hour = nowOf(w, now);
  const today = todayOf(w, now);
  const [up, down] = skyColors(hour, now, place.lat, place.lon);
  const wide = W >= 250;
  const natives: NonNullable<Drawing['natives']> = [];
  let svg = `<defs><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up}"/><stop offset="1" stop-color="${down}"/></linearGradient></defs>` + box(0, 0, W, H, 24, 'url(#air)', 'fill-opacity="0.94"');
  const art = Math.round(Math.min(W * (wide ? 0.27 : 0.32), H * 0.44, 96));
  const size = Math.round(Math.min((W - 28 - art - 12) / clockEm(), H * 0.32, 62));
  const clock = { x: 16, y: 12, w: Math.round(W - 28 - art), h: Math.round(size * 1.15), size, color: t.ink };
  if (preview) svg += text(clockOf(now), 16, 12 + size * 0.93, size, t.ink, { bold: true });
  const y = 12 + size * 1.15 + 14;
  svg += text(cut(wide ? longDate(now) : shortDate(now), W - 32 - art, 14), 17, y, 14, t.soft);
  if (!hour || !today || !w) svg += text('Hava geliyor…', 17, H - 18, 14, t.soft);
  else {
    if (s.motion && !preview) natives.push(moving(t, hour, W - art - 12, 10, art));
    else svg += sky(t, hour.code, hour.day, W - art - 12, 10, art);
    const strip = wide && H >= 210;
    const temp = `${deg(hour.temp)}C`;
    const range = `${deg(today.hi)} / ${deg(today.lo)}`;
    // Dar yerde yazılar sıcaklığın altına iner, yanında kesilmesin
    const under = !wide && H - 16 - y >= 66;
    const foot = strip ? H - 70 : H - 16;
    const base = under ? foot - 36 : foot;
    const big = Math.min(40, Math.max(20, (base - y - 8) * 0.8));
    svg += text(temp, 16, base, big, t.ink, { bold: true });
    const x = under ? 17 : 16 + widthOf(temp, big, true) + 10;
    const two = under || (foot - y >= 38 && W - 16 - x >= 70);
    if (two) svg += snug(place.name, W - 16 - x, 14, 11, x, foot - 17, t.ink, { bold: true });
    if (W - 16 - x >= 60) svg += text(cut(!two ? place.name : wide ? `${wordOf(hour.code)}, ${range}` : range, W - 16 - x, 13), x, foot, 13, t.soft);
    if (strip) {
      const all = w.hours.filter(h => h.at > now).slice(0, Math.floor((W - 24) / 50));
      const cw = (W - 24) / all.length;
      svg += box(16, H - 58, W - 32, 1, 0, '#FFFFFF', 'fill-opacity="0.3"');
      all.forEach((h, i) => {
        const cx = 12 + (i + 0.5) * cw;
        svg += text(clockOf(h.at), cx, H - 41, 11.5, t.soft, { anchor: 'middle' }) + sky(t, h.code, h.day, cx - 19, H - 33, 18) + text(deg(h.temp), cx + 1, H - 18, 13, t.ink, { bold: true });
      });
    }
  }
  return { svg: sheet({ ...t, opacity: 0 }, W, H, svg), hits: taps(W, H, clock, y), natives, clock };
}

/** Zemini Ufuk'un manzarası olan görünüm: tarih ve saat göğün tepesinde, hava koyu toprakta. Basık yerde hepsi soldaki yamaçta */
function sceneAt(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const t = { ...themeOf(s.theme), ink: '#FFFFFF', soft: '#E6EEF0' };
  const { place, weather: w } = s;
  const hour = nowOf(w, now);
  const today = todayOf(w, now);
  const [wide, low] = [W >= 250, H < 150];
  const flat = wide && low;
  const strip = wide && H >= 210;
  const temp = hour ? deg(hour.temp) : '';
  const range = today ? `${deg(today.hi)} / ${deg(today.lo)}` : '';
  const foot = strip ? H - 74 : H - (low ? 13 : 15);
  const near = flat ? H * 0.8 : foot - (wide ? 40 : low ? 25 : 37);
  const far = near - Math.max(14, Math.min(46, H * (flat ? 0.2 : 0.13)));
  const small = wide ? 14 : 13;
  // En küçükte tarihe yer yoktur
  const dated = wide || !low;
  const top = dated ? 12 + small : 4;
  const size = Math.round(Math.min(flat ? H * 0.36 : (0.68 * (far + 10) - top) / (low ? 0.8 : 0.93), (wide ? W * 0.5 : W - 32) / clockEm(), wide ? 76 : H < 250 ? 43 : 60));
  const clock = { x: 16, y: Math.round(top + 3), w: Math.round(size * clockEm() + 8), h: Math.round(size * 1.15), size, color: t.ink };
  const right = clock.x + clock.w;
  const side = flat ? Math.max(W * 0.62, right + 40) : undefined;
  let svg = scenery(t, W, H, 24, s, now, { near, far, words: [Math.max(right + 8, wide ? 24 + widthOf(longDate(now), small) : 0), clock.y + clock.h - 4], side });
  if (dated) svg += text(cut(wide && !flat ? longDate(now) : shortDate(now), flat ? right : W - 32, small), 17, top, small, t.ink);
  if (preview) svg += text(clockOf(now), 16, clock.y + size * 0.93, size, t.ink, { bold: true });
  if (!hour) svg += text('Hava geliyor…', 17, foot, 14, t.soft);
  else {
    // Darda en az ile en çoğun yeri ayrılır: -12° yanındakini kestirmesin
    const big = flat ? 26 : wide ? 36 : Math.min(low ? 26 : 32, (W - 41 - (low ? 52 : Math.max(54, widthOf(range, 13)))) / widthOf(temp, 1, true));
    svg += text(temp, 16, foot, big, t.ink, { bold: true });
    const x = 16 + widthOf(temp, big, true) + (wide ? 12 : 9);
    const room = (flat ? side! * 0.98 : W - 14) - x;
    if (low) {
      const both = `${place.name}, ${range}`;
      svg += widthOf(both, 13.5, true) <= room ? text(both, x, foot, 13.5, t.ink, { bold: true }) : text(cut(place.name, room, fit(place.name, room, 13.5, 10.5), true), x, foot, fit(place.name, room, 13.5, 10.5), t.ink, { bold: true });
    } else svg += text(cut(place.name, room, fit(place.name, room, 14, 11), true), x, foot - 17, fit(place.name, room, 14, 11), t.ink, { bold: true }) + text(cut(wide ? `${wordOf(hour.code)}, ${range}` : range, room, 13), x, foot, 13, t.soft);
    if (strip) {
      const all = w!.hours.filter(h => h.at > now).slice(0, Math.floor((W - 24) / 50));
      const cw = (W - 24) / all.length;
      all.forEach((h, i) => {
        const cx = 12 + (i + 0.5) * cw;
        svg += text(clockOf(h.at), cx, H - 45, 12, t.soft, { anchor: 'middle' }) + sky(t, h.code, h.day, cx - 19, H - 36, 18) + text(deg(h.temp), cx + 1, H - 21, 13.5, t.ink, { bold: true });
      });
    }
  }
  const hits: Hit[] = [
    { x: 0, y: 0, w: W, h: H, action: 'OPEN_URI', data: { uri: 'panom://hava' }, label: 'Hava durumunu aç' },
    { ...CLOCK, x: 0, y: dated ? clock.y : 0, w: right, h: clock.h + (dated ? 0 : clock.y) },
    ...(dated ? [{ ...CALENDAR, x: 0, y: 0, w: right, h: clock.y + 2 }] : []),
  ];
  return { svg: sheet({ ...t, opacity: 0 }, W, H, svg), hits, clock };
}

/** Gökyüzü noktalardan: yazıların üstünde boydan boya, basık yerde sağda */
function dotsAt(s: State, W: number, H: number, now: number, preview: boolean): Drawing {
  const t = themeOf(s.theme);
  const hour = nowOf(s.weather, now);
  const wide = W >= 250 && H >= 150;
  const flat = W >= 250 && !wide;
  const tiny = W < 250 && H < 150;
  /** Yazıların genişliği */
  const w = flat ? Math.max(160, W / 2) : W;
  const size = Math.round(Math.min((wide ? W * 0.56 : w - 32) / clockEm(), H * (wide ? 0.33 : tiny ? 0.32 : 0.45)));
  const date = wide ? longDate(now) : shortDate(now);
  const place = hour ? s.place.name : 'Hava geliyor…';
  const temp = hour ? deg(hour.temp) : '';
  const small = wide ? 14 : 12.5;
  const big = Math.min(wide ? size * 0.68 : tiny ? 18 : 30, (w - 38 - (wide ? size * clockEm() : widthOf(date, small))) / widthOf(temp, 1, true));
  const tw = widthOf(temp, big, true);
  // Taban çizgileri, alttan yukarı: son satır, tarih, saat
  const foot = H - (wide ? 16 : flat ? 23 : 14);
  const y = wide || tiny ? foot : foot - 15;
  const base = y - (wide ? 24 : 19);
  const clock = { x: 16, y: Math.round(base - size * 0.93), w: Math.round(wide ? W - 48 - tw : w - 24), h: Math.round(size * 1.15), size, color: t.ink };
  let svg = preview ? text(clockOf(now), 16, base, size, t.ink, { bold: true }) : '';
  svg += text(date, 17, y, small, t.soft) + text(temp, w - 16, wide ? base : foot, big, t.ink, { bold: true, anchor: 'end' });
  const room = wide ? W - 50 - widthOf(date, small) : w - 38 - tw;
  const under = fit(place, room, small, 10);
  if (!tiny) svg += text(cut(place, room, under), wide ? W - 17 : 17, foot, under, t.soft, { anchor: wide ? 'end' : 'start' });
  const [x, sw, sh] = flat ? [w + 6, W - w - 20, H - 26] : [14, W - 28, base - size * 0.72 - 22];
  svg += dotSky(t, hour?.code ?? 0, now, s.place, x, 13, sw, sh);
  return { svg: sheet(t, W, H, svg), hits: taps(W, H, clock, y, clock.y, widthOf(date, small) + 30), natives: [], clock };
}

type Piece = Box & { svg: string };
const around = (list: Box[]): Box => {
  const [x, y] = [Math.min(...list.map(b => b.x)), Math.min(...list.map(b => b.y))];
  return { x, y, w: Math.max(...list.map(b => b.x + b.w)) - x, h: Math.max(...list.map(b => b.y + b.h)) - y };
};
/** Zemini kartpostal olan görünüm. Yazılar altta durur; yüze değecekse saat küçülür, basık yerde yüzün boş bıraktığı yana geçer */
export function cardAt(s: State, id: string, W: number, H: number, now: number, preview: boolean): Drawing {
  const [ink, soft] = ['#FFFFFF', '#E6EEF5'];
  const hour = nowOf(s.weather, now);
  const [wide, low] = [W >= 250, H < 150];
  /** Dar ve basık: sıcaklıkla tarih saatin yanında üst üste */
  const row = low && !wide && W >= 140;
  const small = wide ? (low ? 13 : 14.5) : low ? 11.5 : 12.5;
  // Taban çizgileri, alttan yukarı: son satır, tarih, saat
  const foot = H - (low ? 13 : 16);
  const y = wide || low ? foot : foot - 16;
  const base = row ? foot : y - small - (low ? 6 : 9);
  const word = !hour ? (low ? '' : 'Hava geliyor…') : wide && !low ? wordOf(hour.code) : low && !wide ? '' : fallOf(hour.code) || (hour.code === 2 ? 'Bulutlu' : wordOf(hour.code));
  // En uzun sıcaklığa yer ayrılır: 9 dereceden 10'a geçince saatin boyu değişmesin
  const heat = widthOf('-10°', 1, true);
  const put = (say: string, x: number, y: number, size: number, end: boolean, bold = false): Piece => {
    const w = bold ? size * heat : widthOf(say, size);
    return { x: end ? x - w : x, y: y - size * 0.76, w, h: size * 0.96, svg: text(say, x, y, size, bold ? ink : soft, { bold, anchor: end ? 'end' : 'start' }) };
  };
  /** Saat, tarih, sıcaklık, hava sözü. right: saat sağda, sıcaklık solda */
  const lay = (date: string, size: number, right: boolean): Piece[] => {
    const x = right ? W - 16 - Math.max(size * clockEm(), widthOf(date, small)) : 16;
    const far = right ? 16 : W - 16;
    const day = row ? put(date, far, foot, small, true) : put(date, x + 1, y, small, false);
    const warm = put(hour ? deg(hour.temp) : '', far, wide ? base : row ? foot - small - 2 : foot, wide ? size * 0.66 : low ? small + 1.5 : Math.min(28, (W - 40 - day.w) / heat), !right, true);
    return [
      { x, y: base - size * 0.74, w: size * clockEm(), h: size * 0.76, svg: preview ? text(clockOf(now), x, base, size, ink, { bold: true }) : '' },
      day,
      warm,
      put(word, wide ? far : 17, foot, fit(word, W - 40 - (wide ? day.w : hour ? warm.w : 0), small, 10), wide && !right),
    ];
  };
  const side = !!SCENES[id].right;
  /** Sığan en büyük saat; uzun tarihle hiç sığmıyorsa kısasıyla */
  const find = () => {
    const short = shortDate(now).slice(0, low && !wide ? -4 : undefined);
    const most = Math.min((wide ? W * 0.6 : row ? W - 40 - Math.max(widthOf(short, small), heat * (small + 1.5)) : W - 32) / clockEm(), H * (low ? (wide ? 0.42 : 0.34) : wide ? 0.28 : 0.24));
    for (const date of W >= 300 ? [longDate(now), short] : [short])
      for (let size = Math.round(most); size >= 20; size -= 2)
        for (const right of wide ? (low ? [side, !side] : [side]) : [false]) {
          const all = lay(date, size, right);
          // Geniş kartta saat gövdenin üstünde değil yanında dursun: kişi ortadan sağa kayar. Saati sağda olanın solunda elindeki vardır, o ortada kalır
          const crop = (W > H * 1.5 && !low && !right && cropOf(id, W, H, all, 0.64)) || cropOf(id, W, H, all);
          if (crop) return { size, all, crop };
        }
    // En dar yerde hepsi sığmıyor: yüz hiç değilse saatin arkasında kalmasın
    const all = lay(short, 20, false);
    return { size: 20, all, crop: cropOf(id, W, H, all.slice(0, 1)) ?? cropOf(id, W, H, [])! };
  };
  const { size, all, crop } = find();
  const [clock, day, warm, sky] = all;

  const stops = (...list: [number, number][]) => list.map(([at, o]) => `<stop offset="${at}" stop-color="#140F0B" stop-opacity="${o}"/>`).join('');
  /** Yazının arkasındaki yumuşak gölge; aradaki yüz aydınlık kalır. Kartın tamamına boyanır, köşenin dışına taşmaz */
  const pool = (list: Box[], i: number) => {
    const b = around(list);
    const place = `translate(${n(b.x + b.w / 2)} ${n(b.y + b.h / 2)}) scale(${(b.w * 0.0086).toFixed(4)} ${(b.h * 0.0115).toFixed(4)})`;
    return `<defs><radialGradient id="gol${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100" gradientTransform="${place}">${stops([0, 0.64], [0.45, 0.48], [0.75, 0.18], [1, 0])}</radialGradient></defs>` + box(0, 0, W, H, 24, `url(#gol${i})`);
  };
  const svg =
    `<defs><linearGradient id="golge" gradientUnits="userSpaceOnUse" x1="0" y1="${n(Math.max(0, clock.y - 44))}" x2="0" y2="${H}">${stops([0, 0], [0.3, 0.12], [0.6, 0.31], [0.85, 0.42], [1, 0.48])}</linearGradient></defs>` +
    box(0, 0, W, H, 24, 'url(#golge)') + (row ? [[clock], [warm, day]] : wide ? [[clock, day], [warm, sky]] : [all]).map(pool).join('') + all.map(p => p.svg).join('');

  /** Yazının dokunma alanı; üst ve alt sınırı komşusuna taşmasın diye */
  const zone = (list: Box[], from = 0, to = H): Box => {
    const b = around(list);
    const [x, y] = [Math.max(0, b.x - 12), Math.max(from, b.y - 12)];
    return { x, y, w: Math.min(W, b.x + b.w + 12) - x, h: Math.min(to, b.y + b.h + 16) - y };
  };
  return {
    svg: sheet({ ...themeOf(s.theme), opacity: 0 }, W, H, svg),
    hits: [
      { x: 0, y: 0, w: W, h: H, ...page('panom://pet', 'Kartpostal albümünü aç') },
      { ...zone([warm, sky]), ...openWeather },
      { ...zone([day], row ? day.y - 2 : base + 5, wide || low ? H : y + 6), ...CALENDAR },
      { ...zone([clock], 0, row ? H : base + 5), ...CLOCK },
    ],
    natives: [{ action: 'ROOM', x: 0, y: 0, w: W, h: H, data: { layers: [crop], round: 24 } }],
    clock: { x: Math.round(clock.x), y: Math.round(base - size * 0.93), w: Math.ceil(clock.w) + 6, h: Math.round(size * 1.15), size, color: ink },
  };
}
