import type { Drawing } from './drawings';
import { INK, LINE, PAPER, reels } from './kaset';
import { MARK, twoLines } from './liste';
import { Pad, SPOTIFY, fit, mid, type Live } from './panels';
import type { State } from './store';
import { box, fill, icon, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { MONTHS } from './weather';

/** ListeWidget'ın kaçıncı görünümü */
export const SHELF = 3;
/** Kapağın iki yerinden büyütülen renk, iç içe: kasetin plastiği kapağının rengindedir */
const SPOTS = [[27, 34], [72, 64]];
/** Elle dizilmiş gibi: her kaset biraz başka yerde durur, makarası başka yerdedir */
const [SHIFTS, WOUND] = [[3, 8, 0, 6, 10, 2, 7], [0.2, 0.55, 0.85, 0.35, 0.7]];
const sign = (x: number, y: number, side: number, color: string) => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(side / 24)})" d="${MARK}" fill="${color}"/>`;

/** Bir satıra sığmayan ad iki satıra eşit bölünür: sonda tek sözcük kalmaz */
function halves(name: string, room: number) {
  for (let r = room / 2; r < room && name.includes(' '); r += 5) {
    const q = twoLines(name, r, 12);
    if (q.z === 12 && !q.lines.at(-1)!.endsWith('…')) return q;
  }
  return twoLines(name, room, 12);
}

/** Çalma listelerim'in “Kaset rafı” görünümü: listeler sırtından görünen kasetlerdir, en üstte bu ay en çok dinlenenler. Başlatılan ve çalan raftan çıkık durur */
export function shelf(s: State, W: number, H: number, now: number, live: Live): Drawing {
  const wide = W >= 250;
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 140, 90, 1);
  const { t } = p;
  const me = s.spotify;
  // slack: raftan çıkanın en sola duranla arası
  const [M, gap, slack] = wide ? [10, 3, 21] : [8, 3, 12];
  const note = me.busy ? '' : me.note;
  const month = me.top.length ? { id: '', name: 'Ayın kaseti', uri: me.top[0].uri, count: 0 } : null;
  // En üst sıra her sayfada aynıdır: Ayın kaseti, yoksa ya da söylenecek bir şey varsa başlık. Sıradaki sayfanın düğmesi hep onun sağındadır
  const button = 30;
  const [hx, room] = [M + (month ? 2 : 37), p.w - 2 * M - button - (month ? 2 : 37)];
  const title = note ? fill(note, room, wide ? 45 : 60, 14.5, 11.6) : month ? null : { lines: ['Listelerim'], size: fit('Listelerim', room, 18, 12.4) };
  const top = title ? Math.max(28, title.lines.length * 15) + gap : 0;
  const space = p.h - 2 * M - top + gap;
  // Tek sırada söz de varsa iki kaset ezilirdi: yalnız liste durur
  const first = month && !(note && me.lists.length && space < 46) ? [month] : [];
  const fits = Math.max(first.length + 1, Math.round(space / 33));
  const each = fits - first.length;
  const pages = Math.max(1, Math.ceil(me.lists.length / each));
  const page = me.page % pages;
  const tapes = [...first, ...me.lists.slice(page * each, (page + 1) * each)];
  // Az kaset irileşir, kartın ortasında durur; son sayfada yerler değişmez
  const rows = pages > 1 ? fits : tapes.length + (me.lists.length ? 0 : 1);
  const h = Math.min(42, space / rows - gap);
  const y0 = (p.h - top - rows * (h + gap) + gap) / 2 + top;
  p.tap(0, 0, p.w, p.h, { action: 'OPEN_PACKAGE', data: { id: SPOTIFY }, label: 'Spotify’ı aç' });
  if (title) {
    const cy = y0 - top + (top - gap) / 2;
    if (!month) p.put(sign(M + 4, cy - 12, 24, t.ink));
    title.lines.forEach((l, i) => p.put(text(l, hx, cy + title.size * 0.36 + (i - (title.lines.length - 1) / 2) * 15, title.size, note ? t.sun : t.ink, { bold: true })));
  }
  if (pages > 1) p.round('right', p.w - M - 13, title ? y0 - top + (top - gap) / 2 : y0 + h / 2, 12, false, { action: 'NEXT_LISTS', label: `Sıradaki sayfa, ${page + 1} / ${pages}` });

  const [a, end] = [h - 6, wide ? 48 : 5];
  const spines = tapes.map((c, i) => {
    // Düğmenin yanındaki kısalır
    const right = p.w - 5 - (i || title || pages < 2 ? 0 : M - 5 + button);
    const w = right - M - slack;
    const badge = !wide ? '' : c === month ? MONTHS[new Date(now).getMonth()] : String(c.count);
    const bw = badge && Math.max(24, widthOf(badge, 11.5, true) + 10);
    return { c, right, w, badge, bw: Number(bw), free: w - 3 - end - a - (wide ? 24 + Number(bw) : 10) };
  });
  // Sayfadaki adlar aynı kalemle yazılır; sığmayan ikiye bölünür, kalemi küçültmez
  const least = wide ? 13 : 12.4;
  const short = spines.filter(q => widthOf(q.c.name, least, true) <= q.free);
  const pen = Math.min(20, h * 0.58, ...short.map(q => q.free / widthOf(q.c.name, 1, true)));
  p.put('<defs><linearGradient id="plastik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.42"/><stop offset="0.14" stop-color="#FFFFFF" stop-opacity="0.12"/><stop offset="0.7" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.3"/></linearGradient></defs>');
  spines.forEach((q, i) => {
    const { c, w, badge, bw, free } = q;
    const mine = c === month;
    const out = me.busy ? me.busy === c.uri : me.on === c.uri;
    const [x, y] = [out ? q.right - w : M + SHIFTS[i % 7] * (wide ? 1 : 0.5), y0 + i * (h + gap)];
    const cy = y + h / 2;
    const art = live.covers?.[c.id];
    p.put(box(x - 0.5, y + 2, w + 1, h, 5.5, '#000000', 'fill-opacity="0.26"'), box(x, y, w, h, 5, mine ? '#2C3E40' : t.ground[0]));
    if (art) p.put(`<defs><image id="kapak${i}" width="100" height="100" xlink:href="data:image/jpeg;base64,${art}"/></defs><clipPath id="govde${i}">${box(x, y, w, h, 5, '#FFFFFF')}</clipPath><g clip-path="url(#govde${i})">${SPOTS.map(([u, v], j) => `<use xlink:href="#kapak${i}" opacity="${j ? 0.5 : 1}" transform="translate(${n(x + w / 2 - u * 60)} ${n(cy - v * 60)}) scale(60)"/>`).join('')}</g>`);
    else if (!mine) p.put(box(x, y, w, h, 5, t.accent, 'fill-opacity="0.35"'));
    // Ortadaki çizgi iki yarının birleştiği yerdir
    p.put(box(x, y, w, h, 5, 'url(#plastik)'), path(`M${n(x + 2)} ${n(cy)}H${n(x + w - 2)}`, '#000000', 0.9, 'stroke-opacity="0.28"'), box(x + 0.5, y + 0.5, w - 1, h - 1, 4.5, 'none', 'stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1"'));

    // Kâğıt etiket. Kapağın üstüne bir şey konmaz; Ayın kaseti'nde onun yerinde Spotify'ın işareti durur
    const [lx, tx] = [x + 3, x + 3 + a + (wide ? 10 : 6)];
    p.put(box(lx, y + 3, w - 3 - end, a, 3, mine ? '#F7D98F' : PAPER));
    if (mine) p.put(sign(lx + a * 0.13, y + 3 + a * 0.13, a * 0.74, INK));
    else if (art) p.put(`<clipPath id="resim${i}">${box(lx, y + 3, a, a, 3, '#FFFFFF')}</clipPath><g clip-path="url(#resim${i})"><use xlink:href="#kapak${i}" transform="translate(${n(lx)} ${n(y + 3)}) scale(${n(a / 100)})"/></g>`);
    else p.put(box(lx, y + 3, a, a, 3, t.ground[0]), icon('note', lx + a / 2, cy, a * 0.5, t.ink, 2));
    if (short.includes(q)) p.put(text(c.name, tx, cy + pen * 0.31, pen, INK, { bold: true }), path(`M${n(tx)} ${n(y + h - 6)}H${n(tx + free)}`, LINE, 1));
    else {
      const { z, lines } = halves(c.name, free);
      lines.forEach((l, j) => p.put(text(l, tx, cy + z * 0.36 + (j - (lines.length - 1) / 2) * 12, z, INK, { bold: true })));
    }
    if (wide) {
      const [bx, o] = [x + w - end - bw - 6, { x: x + w - 44, y: cy - 8.5, w: 40, h: 17 }];
      p.put(out ? `<path d="M${n(bx + bw / 2 - 4)} ${n(cy - 6.5)}l11 6.5l-11 6.5Z" fill="${LINE}"/>` : box(bx, cy - 8, bw, 16, 4, 'none', `stroke="${LINE}" stroke-width="1.3"`) + text(badge, bx + bw / 2, cy + 4.1, 11.5, LINE, { ...mid, bold: true }));
      p.put(reels(o, WOUND[i % 5]).replaceAll('pencere', `pencere${i}`), box(o.x + 0.5, o.y + 0.5, 39, 16, 8, 'none', 'stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1"'));
    }
    p.tap(M, y - gap / 2, q.right - M, h + gap, { action: 'PLAY', data: { uri: c.uri, open: SPOTIFY, ...(mine ? {} : { page: c.uri }) }, label: `${c.name}, çal ve Spotify’ı aç` });
  });
  if (!me.lists.length) {
    const y = y0 + (rows - 1) * (h + gap);
    const { lines, size } = fill(me.got ? 'Hiç çalma listen yok' : 'Listeler geliyor', p.w - 2 * M - 20, h - 6, 14, 12);
    p.put(box(M + 1, y + 1, p.w - 2 * M - 2, h - 2, 5, 'none', `stroke="${t.soft}" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="5 5"`), ...lines.map((l, i) => text(l, p.w / 2, y + h / 2 + size * 0.36 + (i - (lines.length - 1) / 2) * 16, size, t.soft, mid)));
  }
  return p.done();
}
