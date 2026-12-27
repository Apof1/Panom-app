import { Pad, SPOTIFY, end, fit, isLow, isWide, mid, settings, type Panel } from './panels';
import { SHELF, shelf } from './raf';
import { box, cut, icon, n, snug, text, widthOf, wrap } from './svg';
import { themeOf } from './themes';

/** Spotify'ın kendi simgesi: onun içeriğini gösteren yerde durması gerekir, kapağın üstüne konmaz */
export const MARK = 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z';

/** Alanı en iyi dolduran kare düzeni: çok kapak iyidir, adı da sığarsa daha iyi */
function grid(w: number, h: number, gap: number, label: number) {
  let best = { cols: 1, rows: 1, side: Math.min(w, h), named: false, score: 0 };
  for (let cols = 1; cols <= 6; cols++)
    for (let rows = 1; rows <= 5; rows++)
      for (const named of [true, false]) {
        const side = Math.min((w - (cols - 1) * gap) / cols, (h - (rows - 1) * gap) / rows - (named ? label : 0));
        const count = cols * rows;
        const score = side < 54 ? 0 : count * side * side * Math.sqrt(Math.sqrt(count)) * (named ? 1.25 : 1);
        if (score > best.score) best = { cols, rows, side, named, score };
      }
  return best;
}

/** Ad en çok iki satırda. Sözcük ortasından bölünmez: uzunu küçülür, yine sığmazsa kesilir */
export function twoLines(name: string, room: number, most: number) {
  const z = Math.max(11.6, Math.min(most, ...name.split(/\s+/).map(q => room / widthOf(q, 1, true))));
  const { lines, split } = wrap(name, room / 1.06, z, 2);
  return { z, lines: split ? [cut(name, room, z, true)] : lines };
}

/** look 0: kapaklar, 1: liste, 2: son dört haftada en çok dinlenen şarkılar, 3: kaset rafı */
export const listPanel: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const me = s.spotify;
  const wide = isWide(W, H);
  const items = look === 2 ? me.top : me.lists;
  // Tek sırada başlık solda sütun olur, liste bütün yüksekliği alır. Söylenecek bir şey varken yerinde durur
  const low = isLow(W, H) && items.length > 0 && !me.note;
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, isLow(W, H) ? (low ? 96 : 110) : wide ? 130 : 172, 1.5);
  const { t } = p;
  if (!me.user) return p.invite('note', me.note || 'Çalma listelerin burada çalsın', 'Spotify’a bağlan', settings('ListeWidget'));
  // Rafın sığmadığı yerde kapaklar durur
  if (look === SHELF && W >= 140) return shelf(s, W, H, now, live);
  if (look === SHELF) look = 0;

  const pad = low ? 10 : 14;
  const left = low ? 48 : pad;
  const top = low ? 8 : 40;
  const [w, h] = [p.w - left - pad, p.h - top - (low ? 8 : 12)];
  // Bir ekrana kaç tane sığar
  const g = grid(w, h, 9, 17);
  const cols = low ? (look === 1 ? 2 : look ? 1 : g.cols) : look ? (w >= 260 && items.length > Math.floor(h / 37) ? 2 : 1) : g.cols;
  const rows = low && look ? (look === 1 ? 2 : 3) : look ? Math.max(1, Math.floor(h / 37)) : g.rows;
  const count = cols * rows;
  const pages = Math.max(1, Math.ceil(items.length / count));
  const page = me.page % pages;
  const seen = items.slice(page * count, (page + 1) * count);

  const more = pages > 1;
  p.tap(0, 0, p.w, p.h, { action: 'OPEN_PACKAGE', data: { id: SPOTIFY }, label: 'Spotify’ı aç' });
  const title = me.busy ? 'Başlatılıyor…' : me.note || (look === 2 ? 'Bu ay en çok' : 'Listelerim');
  const room = w - 25 - (more ? 26 : 0);
  const size = fit(title, room, 14.5, 10.5);
  p.put(`<path transform="translate(${pad + (low ? 4 : 0)} ${low ? (more ? 16 : n(p.h / 2 - 12)) : 13}) scale(${low ? 1 : 0.75})" d="${MARK}" fill="${t.ink}"/>`, low ? '' : text(cut(title, room, size, true), pad + 25, 22 + size * 0.36, size, me.note && !me.busy ? t.sun : t.ink, { bold: true }));
  if (more) p.round('right', low ? pad + 16 : p.w - pad - 11, low ? p.h - 28 : 22, low ? 13 : 11, false, { action: 'NEXT_LISTS', label: `Sıradaki sayfa, ${page + 1} / ${pages}` });
  if (!items.length) {
    p.put(text(look === 2 ? 'Henüz yeterince dinlemedin' : me.got ? 'Hiç çalma listen yok' : 'Listeler geliyor', p.w / 2, top + h / 2, 13, t.soft, mid));
    return p.done();
  }
  // Çalarken Spotify da açılır: liste kendi sayfasında, şarkıda uygulamanın kaldığı yer
  const play = (uri: string, label: string) => ({ action: 'PLAY', data: { uri, open: SPOTIFY, ...(look === 2 ? {} : { page: uri }) }, label: `${label}, çal ve Spotify’ı aç` });

  if (look) {
    const each = h / rows;
    const cw = (w - (cols - 1) * 12) / cols;
    seen.forEach((x, i) => {
      const [x0, y0] = [left + (i % cols) * (cw + 12), top + Math.floor(i / cols) * each];
      const y = y0 + each / 2;
      const [name, under] = 'title' in x ? [x.title, x.artist] : [x.name, `${x.count} şarkı`];
      const on = me.busy === x.uri;
      if (low) {
        // Şarkı tek satır, söyleyeni sağda; listenin adı iki satıra iner, sayısı yazılmaz
        const song = 'title' in x;
        const tx = x0 + (song ? 26 : 42);
        const { z, lines: names } = song ? { z: 15, lines: [cut(name, x0 + cw - tx, 15, true)] } : twoLines(name, x0 + cw - tx, 13.5);
        const free = x0 + cw - tx - widthOf(names[0], 15, true) - 12;
        p.put(song ? text(String(page * count + i + 1), x0 + 10, y + 5.4, 15, t.sun, { ...mid, bold: true }) : art(live.covers?.[x.id], x0, y - 17, 34, `l${i}`));
        names.forEach((l, j) => p.put(text(l, tx, y + 5 + (j - (names.length - 1) / 2) * 16, z, on ? t.sun : t.ink, { bold: true })));
        if (song && free > 40) p.put(text(cut(under, free, 13), x0 + cw - 4, y + 5, 13, t.soft, end));
        p.tap(x0, y0, cw, each, play(x.uri, name));
        return;
      }
      if ('title' in x) p.put(text(String(page * count + i + 1), x0 + 12, y + 5, 15, t.sun, { ...mid, bold: true }));
      else p.put(art(live.covers?.[x.id], x0, y - 16, 32, `l${i}`));
      const tx = x0 + ('title' in x ? 30 : 42);
      const free = x0 + cw - tx;
      // Bir satıra sığmayan ad ikiye iner. Yer yoksa listenin sayısı düşer; şarkının söyleyeni kalır, adı kesilir
      const deep = each >= 48;
      const { z, lines: names } = widthOf(name, 14, true) > free && (deep || !('title' in x)) ? twoLines(name, free, 14) : { z: fit(name, free, 14, 12.4), lines: [cut(name, free, fit(name, free, 14, 12.4), true)] };
      const up = names.length > 1 ? (deep ? 9 : 2) : 0;
      p.put(...names.map((l, j) => text(l, tx, y - 1.5 - up + j * 16, z, on ? t.sun : t.ink, { bold: true })), names.length < 2 || deep ? text(cut(under, free, 12), tx, y + 14 + (names.length > 1 ? 7 : 0), 12, t.soft) : '');
      p.tap(x0, y0, cw, each, play(x.uri, name));
    });
    return p.done();
  }

  const { side } = g;
  const each = side + (g.named ? 17 : 0) + 9;
  const [x1, y1] = [left + (w - g.cols * side - (g.cols - 1) * 9) / 2, top + Math.max(0, (h - g.rows * each + 9) / 2)];
  me.lists.slice(page * count, (page + 1) * count).forEach((x, i) => {
    const [x0, y0] = [x1 + (i % g.cols) * (side + 9), y1 + Math.floor(i / g.cols) * each];
    // Kapağın üstüne bir şey çizilmez: başlatılan listenin çevresi parlar
    if (me.busy === x.uri) p.put(box(x0 - 3, y0 - 3, side + 6, side + 6, 9, 'none', `stroke="${t.sun}" stroke-width="2.4"`));
    p.put(art(live.covers?.[x.id], x0, y0, side, `k${i}`));
    if (g.named) p.put(snug(x.name, side + 5, 12, 10.5, x0, y0 + side + 13.5, t.ink));
    p.tap(x0, y0, side, side + (g.named ? 17 : 0), play(x.uri, x.name));
  });
  return p.done();

  function art(data: string | null | undefined, x: number, y: number, a: number, id: string): string {
    if (!data) return box(x, y, a, a, 6, t.accent, 'fill-opacity="0.2"') + icon('note', x + a / 2, y + a / 2, a * 0.42, t.ink, 1.9);
    return `<defs><clipPath id="${id}">${box(x, y, a, a, 6, '#FFFFFF')}</clipPath></defs><image clip-path="url(#${id})" x="${n(x)}" y="${n(y)}" width="${n(a)}" height="${n(a)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${data}"/>`;
  }
};
