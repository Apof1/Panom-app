import type { Drawing } from './drawings';
import { Pad, fit, isWide, mid, settings } from './panels';
import { rnd } from './scenes';
import type { Show, State } from './store';
import { box, cut, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';

/** Kapak en çok bu kadar kareye bölünür: uzun dizide bir kare birkaç bölümdür */
const MOST = 48;
/** Kapakların boyunun enine oranı */
const TALL = 1.42;

/** "Kare kare" görünümü: her izlenen bölüm kapaktan bir kare açar, bitince çizgiler kalkar */
export function reveal(s: State, W: number, H: number, x: Show, cover: string): Drawing {
  const wide = isWide(W, H);
  const base = themeOf(s.theme);
  const p = new Pad({ ...base, ink: '#FFFFFF', soft: '#E4EAEC' }, W, H, wide ? 300 : 150, wide ? 120 : 168, 1.7);
  const each = Math.ceil(x.total / MOST);
  const count = Math.ceil(x.total / each);
  // Karelere en yakın bölünüş; satırların kare sayısı birer oynar, hiçbir bölüme koca bir şerit düşmez
  const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt((count * p.h) / p.w))));
  const [ch, startOf] = [p.h / rows, (row: number) => Math.floor((row * count) / rows)];
  const cells = Array.from({ length: rows }, (_, row) => Array.from({ length: startOf(row + 1) - startOf(row) }, (_, i, all = startOf(row + 1) - startOf(row)) => ({ x: (p.w * i) / all, y: row * ch, w: p.w / all }))).flat();
  // Sıra karışıktır ama dizinin kendisine göre hep aynıdır
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => rnd(a, x.title.length + x.total) - rnd(b, x.title.length + x.total));
  const over = x.at >= x.total;
  const seen = x.at / each;
  /** shut: karenin üstten kapalı kalan payı */
  const cell = (i: number, shut = 1) => `M${n(cells[i].x)} ${n(cells[i].y)}h${n(cells[i].w)}v${n(ch * shut)}h${n(-cells[i].w)}Z`;
  const closed = order.slice(Math.floor(seen));
  const r = 24 / p.k;
  // Geniş yerde kapağın üst yarısı, yüzlerin olduğu yer görünür
  const high = Math.max(p.h, p.w * TALL);
  p.put(`<defs><clipPath id="kart">${box(0, 0, p.w, p.h, r, '#FFFFFF')}</clipPath><linearGradient id="alt" x1="0" y1="0" x2="0" y2="1"><stop offset="${wide ? 0.25 : 0.42}" stop-color="#070C0E" stop-opacity="0"/><stop offset="1" stop-color="#070C0E" stop-opacity="0.86"/></linearGradient></defs><g clip-path="url(#kart)">`);
  p.put(`<image x="0" y="${n((p.h - high) * 0.2)}" width="${n(p.w)}" height="${n(high)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${cover}"/>`);
  const next = closed[0];
  if (!over) {
    p.put(`<path d="${closed.map((i, k) => cell(i, k ? 1 : 1 - (seen % 1))).join('')}" fill="${base.ground[1]}" fill-opacity="0.84"/>`);
    p.put(path(closed.map(i => cell(i)).join(''), '#FFFFFF', 0.8, 'stroke-opacity="0.18"'));
  }
  if (!over) p.put(path(cell(next), base.accent, 2));
  p.put(box(0, 0, p.w, p.h, 0, 'url(#alt)'), '</g>');
  p.tap(0, 0, p.w, p.h, s.shows.length > 1 ? { action: 'NEXT_SHOW', label: `${x.title}, ${x.at} / ${x.total}. Sıradaki` } : settings('BolumWidget'));
  const more = { action: 'STEP_SHOW', data: { id: x.id, by: 1 }, label: `${x.title}, bir bölüm daha izledim` };
  // Parlayan kareye dokunmak da o kareyi açar
  if (!over) p.tap(cells[next].x, cells[next].y, cells[next].w, ch, more);
  const cy = p.h - 27;
  const title = (room: number, y: number) => text(cut(x.title, room, 16, true), 15, y, 16, '#FFFFFF', { bold: true });
  const tally = over ? 'Bitirdin!' : `${x.at} / ${x.total}`;
  const less = { action: 'STEP_SHOW', data: { id: x.id, by: -1 }, label: 'Bir bölüm geri al' };
  const drop = { action: 'DROP_SHOW', data: { id: x.id }, label: `${x.title}, listeden kaldır` };
  /** Binli sayılar darda boşluksuz yazılır */
  const tight = !wide && !over && widthOf(tally, 11, true) > p.w - 100 ? tally.replace(/ /g, '') : tally;
  const word = (at: number, y: number, more = {}) => text(tight, at, y, wide || over ? 14.5 : fit(tight, p.w - 100, 14.5, 10.5), over ? base.sun : '#E4EAEC', { bold: true, ...more });
  if (wide) {
    p.put(title(p.w - 38 - (over ? 84 : 82), p.h - 34), word(15, p.h - 15));
    if (over) p.pill('Kaldır', p.w - 92, cy - 15, 78, 30, drop);
    else if (x.at) p.round('minus', p.w - 69, cy, 13, false, less);
  } else {
    p.put(title(p.w - 30, p.h - 54));
    // Dar yerde sayı iki düğmenin arasındadır; eksi düğmesine değerse eksi sayı okunur
    if (over) {
      p.put(word(15, cy + 5));
      p.pill('Kaldır', p.w - 73, cy - 14, 60, 28, drop);
    } else {
      p.put(word((x.at ? 40 + p.w : 27 + p.w) / 2 - 24, cy + 5, mid));
      if (x.at) p.round('minus', 27, cy, 13, false, less);
    }
  }
  if (!over) p.round('plus', p.w - 31, cy, 17, true, more);
  return p.done();
}
