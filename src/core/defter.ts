import { ANIME } from './anime';
import { animeOf } from './daily';
import { reveal } from './kapak';
import { Pad, bar, fit, isLow, isWide, mid, settings, span, type Panel } from './panels';
import { dayKey, fromKey, type Flown, type Show, type State } from './store';
import { box, clockEm, cut, fill, n, text, widthOf } from './svg';
import { packsPanel } from './piller';
import { themeOf } from './themes';
import { trails } from './yaylar';
import { MONTHS } from './weather';

// ---- Kaldığım bölüm
/** Listemizdeki anime izlemeye alınınca; film tek bölümdür */
export const showOf = (id: number): Omit<Show, 'at'> | null => {
  const a = ANIME.find(x => x.id === id);
  return a ? { id, title: a.title, total: a.episodes || 1, cover: a.cover, color: a.color } : null;
};
/** "Bleach 45/366", "Dark 26", "Dark": ad, varsa kaldığı ve toplam bölüm. Ad listemizdeyse kapağı da gelir */
export function readShow(raw: string, id: number): Show | null {
  const [, name, at, total] = raw.trim().match(/^(.*?)(?:[\s,]+(?:(\d{1,4})\s*\/\s*)?(\d{1,4}))?$/) ?? [];
  if (!name?.trim()) return null;
  const known = ANIME.find(x => x.title.toLocaleLowerCase('tr') === name.trim().toLocaleLowerCase('tr'));
  // Kaç bölüm olduğu biliniyorsa tek sayı kaldığı bölümdür: "bleach 45"
  const alone = !at && known && Number(total) !== known.episodes ? Number(total) || 0 : 0;
  const most = (alone ? 0 : Number(total)) || known?.episodes || 0;
  return { ...((known && showOf(known.id)) ?? { id, title: name.trim() }), at: Math.min(Number(at) || alone, most || 9999), total: most };
}
export const partSeen = (x: Show) => (x.total ? x.at / x.total : 0);
export const seenText = (x: Show) => (x.total === 1 ? (x.at ? 'İzledin' : 'Film') : x.total ? `${x.at} / ${x.total}. bölüm` : `${x.at}. bölüm`);

/** look 0: kapak ve ilerleme, 1: kapak bütün kartı kaplar */
export const watchPanel: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 120 : 168, 1.7);
  const { t } = p;
  const x = s.shows[s.show % (s.shows.length || 1)];
  if (!x) {
    const a = animeOf(s, now);
    return a ? p.invite('play', `Önerim: ${a.title}`, 'Bunu izliyorum', { action: 'START_SHOW', data: { id: a.id }, label: `${a.title} izlemeye başla` }) : p.invite('play', 'Ne izliyorsun?', 'Dizi ekle', settings('BolumWidget'));
  }
  const over = !!x.total && x.at >= x.total;
  const film = x.total === 1;
  p.tap(0, 0, p.w, p.h, s.shows.length > 1 ? { action: 'NEXT_SHOW', label: `${x.title}, ${seenText(x)}. Sıradaki` } : settings('BolumWidget'));
  const cover = live.shows?.[x.id];
  if (look === 2 && cover && x.total > 1 && Math.min(W, H) >= 100) return reveal(s, W, H, x, cover);
  // Büyük boyda kapak bütün kartı kaplar
  const full = !!cover && (look > 0 || (p.w > 190 && p.h > 190));
  const [ink, soft] = full ? ['#FFFFFF', '#E4EAEC'] : [t.ink, t.soft];
  // Kapak: geniş yerde solda, uzun yerde üstte, küçükte adın yanında, ikinci görünümde her yerde
  const tall = !wide && p.h > 250;
  const cw = full ? p.w : wide ? (p.h - 24) * 0.7 : tall ? p.w - 24 : 44;
  const ch = full ? p.h : wide ? p.h - 24 : tall ? p.h - 178 : 62;
  const [cx, cr] = full ? [0, 24 / p.k] : [12, 12];
  if (cw) p.put(cover ? `<defs><clipPath id="kapak"><rect x="${cx}" y="${cx}" width="${n(cw)}" height="${n(ch)}" rx="${n(cr)}" ry="${n(cr)}"/></clipPath></defs><image clip-path="url(#kapak)" x="${cx}" y="${cx}" width="${n(cw)}" height="${n(ch)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${cover}"/>` : box(cx, cx, cw, ch, cr, x.color ?? t.accent, 'fill-opacity="0.35"') + text(x.title[0].toLocaleUpperCase('tr'), cx + cw / 2, cx + ch / 2 + 16, 44, t.ink, { ...mid, bold: true }));
  if (full) p.put(`<defs><linearGradient id="perde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070C0E" stop-opacity="0.15"/><stop offset="1" stop-color="#070C0E" stop-opacity="0.92"/></linearGradient></defs>`, box(0, 0, p.w, p.h, cr, 'url(#perde)'));
  const left = !full && wide ? cw + 26 : 16;
  const top = full ? 6 : tall ? ch + 14 : 12;
  const w = p.w - left - 14;
  // Küçükte ad kapağın sağından başlar
  const tx = full || wide || tall ? left : left + 48;
  const by = p.h - 42;
  const count = over ? (film ? 'İzledin' : 'Bitirdin!') : seenText(x);
  // Alttan yukarı: düğmeler, çubuk, bölüm, başlık
  const line = film ? by - 6 : by - 18;
  if (!film && x.total) p.put(bar(left, line, w, partSeen(x), over ? t.sun : t.accent, 7));
  p.put(text(cut(count, w, 15, true), left, line - 9, 15, over ? t.sun : soft, { bold: true }));
  const title = fill(x.title, w - tx + left, Math.max(18, Math.min(tx > left ? 66 : 999, line - 28 - top)), wide ? 22 : tx > left ? 15 : 19, 11);
  const ty = full ? line - 30 - title.lines.length * title.size * 1.24 : top;
  title.lines.forEach((l, i) => p.put(text(l, tx, ty + title.size * (0.98 + i * 1.24), title.size, ink, { bold: true })));
  const act = over ? { action: 'DROP_SHOW', data: { id: x.id }, label: `${x.title}, listeden kaldır` } : { action: 'STEP_SHOW', data: { id: x.id, by: 1 }, label: film ? `${x.title}, izledim` : `${x.title}, bir bölüm daha izledim` };
  const less = x.at > 0 && !film;
  if (less) p.round('minus', left + 14, by + 15, 14, false, { action: 'STEP_SHOW', data: { id: x.id, by: -1 }, label: 'Bir bölüm geri al' });
  p.pill(over ? 'Kaldır' : film ? 'İzledim' : 'Bölüm', left + (less ? 36 : 0), by, Math.min(w - (less ? 36 : 0), 150), 30, act, over || film ? 'check' : 'plus');
  return p.done();
};

// ---- Uçuş defteri
const MIN = 60000;
/** Saniyesi önemli olmayan süre: 42 sn, 6 dk, 3 sa 42 dk */
export const airTime = (ms: number) => (ms < MIN ? `${Math.round(ms / 1000)} sn` : span(ms));
/** Bir uçuşun süresi; inişi unutulanınki bilinmez */
export const flownTime = (ms: number) => (ms > 0 ? airTime(ms) : 'süre yok');
export const airOf = (list: Flown[]) => list.reduce((sum, f) => sum + f.to - f.from, 0);
const monthOf = (s: State, now: number) => s.flights.filter(f => dayKey(f.from).slice(0, 7) === dayKey(now).slice(0, 7));
export const flownText = (f: Flown, now: number) => {
  const d = new Date(f.from);
  return `${dayKey(f.from) === dayKey(now) ? 'Bugün' : `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`}, ${flownTime(f.to - f.from)}${f.wind == null ? '' : `, ${Math.round(f.wind)} m/s`}`;
};

/** look 0: toplam ve son uçuş, 1: haftalar, 2: yaylar (yaylar.ts), 3: piller (piller.ts); havadayken hepsi sayacı gösterir */
export const logPanel: Panel = (s, W, H, now, _live, preview, look = 0) => {
  if (look === 3 && !s.aloft) return packsPanel(s, W, H, now);
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, isLow(W, H) ? 110 : wide ? 124 : 168, 1.7);
  const { t } = p;
  const up = s.aloft > 0;
  p.tap(0, 0, p.w, p.h, settings('DefterWidget'));
  const chart = look > 0 && !up && s.flights.length > 0;
  p.put(chart ? text(flownTime(airOf(s.flights)), 16, 30, 17, t.ink, { bold: true }) : text(up ? 'Havada' : 'Uçuş defteri', 16, 29, 15, up ? t.sun : t.soft, { bold: up }));
  const act = up ? { action: 'LAND', label: 'İndim, uçuşu yaz' } : { action: 'TAKE_OFF', label: 'Kalktım, süreyi başlat' };
  // Genişte düğme sağda durur, yazılar bütün yüksekliği alır
  const [px, pw] = wide ? [p.w - 128, 114] : [14, p.w - 28];
  const by = wide ? p.h : p.h - 44;
  p.pill(up ? 'İndim' : 'Kalktım', px, wide ? p.h / 2 - 20 : p.h - 44, pw, wide ? 40 : 32, act, up ? 'check' : 'play');
  const right = wide ? p.w - 138 : p.w;
  if (up) {
    const size = Math.min((right - 28) / clockEm(), (by - 44) * 0.7, 62);
    const y = 34 + (by - 44) / 2;
    if (preview) p.put(text('04:12', right / 2, y + size * 0.4, size, t.ink, { ...mid, bold: true }));
    else p.native('CHRONO', 8, y - size * 0.62, right - 16, size * 1.3, { start: s.aloft, size, color: t.ink });
    return p.done();
  }
  const last = s.flights[s.flights.length - 1];
  if (chart && look === 2) {
    const [x, count] = [26 + widthOf(flownTime(airOf(s.flights)), 17, true), `${s.flights.length} uçuş`];
    if (x + widthOf(count, 13) < right - 14) p.put(text(count, x, 30, 13, t.soft));
    trails(p, s.flights, 20, right - 20, 48, by - 24, flownTime);
    return p.done();
  }
  if (chart) {
    // Son sekiz hafta, pazartesiden başlar; en uzunu tepeye değer
    const today = fromKey(dayKey(now));
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const [a, b] = [7 - i, 6 - i].map(k => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * k).getTime());
      return airOf(s.flights.filter(f => f.from >= a && f.from < b));
    });
    const most = Math.max(...weeks, MIN);
    const [step, high] = [(right - 32) / 8, by - 58];
    weeks.forEach((ms, i) => {
      const h = Math.max(4, (ms / most) * high);
      p.put(box(16 + i * step + step * 0.17, by - 14 - h, step * 0.66, h, Math.min(step * 0.33, h / 2), ms ? (i === 7 ? t.sun : t.accent) : '#FFFFFF', ms ? '' : 'fill-opacity="0.16"'));
    });
    return p.done();
  }
  const total = airOf(s.flights);
  const sum = s.flights.length ? flownTime(total) : '0 dk';
  const month = monthOf(s, now);
  // Rüzgâr sığmıyorsa düşer, satır okunmayacak kadar küçülmesin
  const flown = last && `Son: ${flownText(last, now)}`;
  const [count, air] = [`${s.flights.length} uçuş`, month.length ? flownTime(airOf(month)) : ''];
  const fits = (q: string) => widthOf(q, p.read(10, 11.6)) <= right - 30;
  const lines = flown ? [!air ? count : fits(`${count}, bu ay ${air}`) ? `${count}, bu ay ${air}` : `Bu ay ${air}`, fits(flown) ? flown : flown.split(', ').slice(0, 2).join(', ')] : ['İlk uçuşunu bekliyor'];
  const size = Math.min(fit(sum, right - 32, 40, 16), Math.max(22, by - 50 - lines.length * 17));
  const y = 36 + (by - 42 - size - lines.length * 17) / 2 + size * 0.95 - (isLow(W, H) ? 4 : 0);
  p.put(text(sum, 16, y, size, t.ink, { bold: true }));
  lines.forEach((l, i) => {
    const z = Math.max(10, Math.min(12.5, (right - 30) / widthOf(l, 1)));
    p.put(text(cut(l, right - 26, z), 16, y + 20 + i * 17, z, t.soft));
  });
  return p.done();
};
