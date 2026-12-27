import type { Drawing } from './drawings';
import { Pad, RED, fit, isLow, isWide, mid, settings } from './panels';
import type { Reminder } from './plan';
import { goldenOf } from './scenes';
import { dayKey, tapPack, type State, pending, within, PACK_UNDO } from './store';
import { box, cut, icon, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { HOUR, clockAt, shortDay } from './weather';

/**
 * Pil çantası: drone paketlerinin hâli, şimdi ne yapmalı, ve yalnız bir paketi ya da bir uçuşu kurtaracaksa hatırlatma.
 * Resim dokunuşlar kadar doğrudur: iniş bir paketi kendi boşaltır, şarjdan sonra tek dokunuş hepsini doldurur. Durumu `packs` (store.ts).
 */
const DAY = 24 * HOUR;
/** Dolu paket bu kadar bekleyince sararır: uçulmayacaksa depolama gerilimine alınmalı */
export const STALE = DAY;
/** Bundan eski havayla söz söylenmez */
const FRESH = 12 * HOUR;
const count = (s: State, now: number) => {
  const { list } = s.packs;
  return { all: list.length, full: list.filter(at => at > 0).length, empty: list.filter(at => at === 0).length, stale: list.filter(at => at > 0 && now - at >= STALE).length };
};
const fresh = (s: State, now: number) => !!s.weather && within(s.weather.got, FRESH, now);
/** O günün uçmalık altın saati; hava eskiyse ya da uygun değilse yok */
const goodOn = (s: State, at: number) => {
  const g = goldenOf(s, at);
  return g && g.level === 0 ? g : undefined;
};

/** Widget'taki tek satır: şimdi ne önemli. warn: sarı yazılır */
export function adviceOf(s: State, now: number): { text: string; warn: boolean } {
  const c = count(s, now);
  const good = fresh(s, now) ? goodOn(s, now) : undefined;
  // Bekleyen dolu paket: bir gün içinde uçulacaksa kalsın, yoksa depoya
  if (c.stale && !(good && good.from - now < DAY)) return { text: 'Depolamaya al', warn: true };
  // Bugünse gün yazılmaz: küçük widget'ta satır kesilmesin
  if (good) return { text: `${dayKey(good.from) === dayKey(now) ? '' : `${shortDay(good.from)} `}${clockAt(good.from)} hava iyi`, warn: false };
  return { text: c.full === c.all ? 'Hepsi dolu' : c.empty === c.all ? 'Hepsi boş' : !c.full && !c.empty ? 'Hepsi depoda' : c.empty ? `${c.empty} boş` : `${c.all - c.full} depoda`, warn: false };
}

/** Tek tek seçilemeyen paketlerde sıradaki: "Depolamaya al" yazıyorsa bekleyen dolu, yoksa boş, o da yoksa depodaki. Hepsi doluysa -1 */
const nextPack = (s: State, now: number) => {
  const { list } = s.packs;
  const waits = adviceOf(s, now).warn ? list.findIndex(at => at > 0 && now - at >= STALE) : -1;
  return waits >= 0 ? waits : list.includes(0) ? list.indexOf(0) : list.findIndex(at => at < 0);
};
/** Küçük widget'ta sıraya dokunuş. Hangisi olduğuna dokunuş işlenirken bakılır: art arda iki dokunuş iki paketi değiştirir */
export const stepPacks = (now = Date.now()) => (s: State): State => tapPack(nextPack(s, now), now, true)(s);

const clock = (day: number, h: number, m: number) => { const d = new Date(day); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(); };
/**
 * İki hatırlatma, günde en çok biri, gece hiç: uçmalık günün sabahı şarjı bekleyen paket varsa; uçmalık olmayan günün akşamı,
 * dolu paket bekliyor ve yarın da uçulmayacaksa. Hava tazeyken kurulur, yoksa susar.
 */
export function packReminders(s: State, now: number): Reminder[] {
  const c = count(s, now);
  if (!s.packs.bell || !c.all || !fresh(s, now)) return [];
  const next = (h: number, m: number) => [now, now + DAY].map(d => clock(d, h, m)).find(at => at > now)!;
  const [morning, evening] = [next(8, 30), next(20, 0)];
  const out: Reminder[] = [];
  // Şarj olacak kadar ileride: kışın sabahın altın saati bildirim gelirken çoktan başlamış olur. Depodakiler sayılmaz: kaldırılan çanta her açık sabah çalmasın
  const g = goodOn(s, morning + 2 * HOUR);
  if (g && dayKey(g.from) === dayKey(morning) && c.empty)
    out.push({ id: 4, at: morning, title: `Bugün ${clockAt(g.from)} hava iyi`, body: `${g.wind == null ? '' : `Rüzgâr ${Math.round(g.wind)} m/s, `}ışık altın. ${c.empty} pilin boş, şimdi tak.`, uri: 'panom://ayar/DefterWidget' });
  // Akşamki: o gün uçmalık değildiyse (sabah haber verilmemişse) ve ertesi günün en iyi saati de "Uçma" ise
  const dawn = clock(evening + DAY, 0, 0);
  const today = goldenOf(s, clock(evening, 0, 0));
  const tomorrow = goldenOf(s, dawn);
  const flown = !!today && today.level === 0 && dayKey(today.from) === dayKey(evening);
  if (c.full && !flown && tomorrow && dayKey(tomorrow.from) === dayKey(dawn) && tomorrow.level === 2)
    out.push({ id: 5, at: evening, title: c.full === 1 ? 'Bir pil dolu bekliyor' : `${c.full} pil dolu bekliyor`, body: 'Yarın hava uygun değil, depolamaya al.', uri: 'panom://ayar/DefterWidget' });
  return out;
}

const STATES = ['boş', 'dolu', 'depoda'];
/** Bir paket: gövdesi, seviyesi, kabloları ve sarı fişi. (x, y): gövdenin üst ortası */
function pack(p: Pad, i: number, at: number, now: number, x: number, y: number, w: number, h: number): string {
  const { t } = p;
  const [part, color] = at > 0 ? [1, now - at >= STALE ? t.sun : t.accent] : at < 0 ? [0.5, t.soft] : [0.1, RED];
  const k = w / 19;
  return (
    path(`M${n(x - 2.4 * k)} ${n(y)}C${n(x - 2.6 * k)} ${n(y - 6 * k)} ${n(x + k)} ${n(y - 5 * k)} ${n(x + 0.6 * k)} ${n(y - 11 * k)}`, '#E8604C', 1.7 * k) +
    path(`M${n(x + 2.4 * k)} ${n(y)}C${n(x + 2.4 * k)} ${n(y - 5 * k)} ${n(x + 4.6 * k)} ${n(y - 6 * k)} ${n(x + 3.6 * k)} ${n(y - 11 * k)}`, '#0A1416', 1.7 * k) +
    box(x - 1.6 * k, y - 17 * k, 7.6 * k, 6.6 * k, 1.6 * k, '#F6C445') +
    box(x - w / 2, y, w, h, 4 * k, '#041013', 'fill-opacity="0.42"') +
    `<clipPath id="pil${i}">${box(x - w / 2 + 1.6, y + 1.6, w - 3.2, h - 3.2, 2.8 * k, '#FFFFFF')}</clipPath><g clip-path="url(#pil${i})">${box(x - w / 2, y + 1.6 + (h - 3.2) * (1 - part), w, (h - 3.2) * part, 0, color)}${[1, 2, 3].map(q => path(`M${n(x - w / 2)} ${n(y + (h * q) / 4)}L${n(x + w / 2)} ${n(y + (h * q) / 4)}`, t.ground[2], 1, 'stroke-opacity="0.35"')).join('')}</g>` +
    box(x - w / 2 + 0.5, y + 0.5, w - 1, h - 1, 3.6 * k, 'none', `stroke="${color}" stroke-opacity="0.85" stroke-width="1.1"`)
  );
}

/** Dokunma alanı en az bu kadar geniş ve yüksek, dp */
const [WIDE, HIGH] = [40, 38];
/** Uçuş defterinin "Piller" görünümü. Havadayken defterin sayacı görünür (defter.ts) */
export function packsPanel(s: State, W: number, H: number, now: number): Drawing {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, isLow(W, H) ? 108 : wide ? 124 : 168, 1.7);
  const { t } = p;
  const { list, kinds, back } = s.packs;
  p.tap(0, 0, p.w, p.h, settings('DefterWidget'));
  if (!list.length) {
    // Daha çanta kurulmadı: sayı buradan da verilir
    const cy = p.h / 2 + 12;
    p.put(text('Kaç pilin var?', p.w / 2, cy - 36, 16, t.ink, { ...mid, bold: true }), text('0', p.w / 2, cy + 10, 28, t.soft, { ...mid, bold: true }));
    p.round('minus', p.w / 2 - 44, cy, 17, false, { action: 'PACK_COUNT', data: { by: -1 }, label: 'Bir pil eksilt' });
    p.round('plus', p.w / 2 + 44, cy, 17, true, { action: 'PACK_COUNT', data: { by: 1 }, label: 'Bir pil ekle' });
    return p.done();
  }
  const full = list.filter(at => at > 0).length;
  const advice = adviceOf(s, now);
  const undo = !!back && pending(back.until, PACK_UNDO, now);
  const charge = undo || full < list.length;
  // Düğmeler: darda altta, genişte sağ üstte. Şarj düğmesi "Hepsi dolu"dur, bir dakika geri almaya döner
  const [bw, bh] = [wide ? 104 : p.w - 28 - (charge ? 38 : 0), 32];
  const [bx, by] = [p.w - 14 - bw, wide ? 13 : p.h - 42];
  const room = (wide ? bx - (charge ? 38 : 0) : p.w) - 22;
  /** 2×2 ve küçüğü: paketler tek sırada, sayfa yok */
  const small = !wide && p.h < 230;
  const line = fit(advice.text, room, small ? 13 : 12.5, 10.5);
  p.put(text(`${full} dolu`, 16, small ? 37 : wide ? 32 : 29, small ? 26 : wide ? 22 : 20, t.ink, { bold: true }), text(cut(advice.text, room, line), 16, small ? 56 : wide ? 50 : 45, line, advice.warn ? t.sun : t.soft));
  if (charge) p.round(undo ? 'undo' : 'bolt', bx - 22, by + bh / 2, 15, false, undo ? { action: 'PACK_UNFILL', label: 'Son dokunuşu geri al' } : { action: 'PACK_FILL', label: 'Hepsi dolu' });
  p.pill('Kalktım', bx, by, bw, bh, { action: 'TAKE_OFF', label: 'Kalktım, süreyi başlat' }, 'play');
  if (small) {
    const many = Math.min(6, list.length);
    const more = list.length > many ? `+${list.length - many}` : '';
    const cell = Math.min(24, (p.w - 28 - (more ? widthOf(more, 13, true) + 4 : 0)) / many);
    const [w, z, two] = [Math.min(14 / p.k, cell * 0.66, 14), p.read(9.5, 11), kinds.filter(k => k.count > 0).length > 1 && kinds.every(k => k.name)];
    const top = 64 + (by - 66 - (two ? z + 3 : 0) - w * 3) / 2 + w * 0.9;
    let end = 10;
    for (let i = 0; i < many; i++) {
      const x = 16 + i * cell;
      p.put(pack(p, i, list[i], now, x + w / 2, top, w, w * 2.1));
      // Türlerin adı ilk paketlerinin altında; yer kalmazsa yana kayar, üst üste binmez
      if (!two || (i && i !== kinds[0].count)) continue;
      const name = kinds[i ? 1 : 0].name;
      const at = Math.max(end + 6, Math.min(x, p.w - 14 - widthOf(name, z)));
      const said = cut(name, i ? p.w - 14 - at : 76, z);
      p.put(text(said, at, top + w * 2.1 + z + 1.5, z, t.soft));
      end = at + widthOf(said, z);
    }
    if (more) p.put(text(more, 16 + many * cell, top + w * 1.05 + 5, 13, t.soft, { bold: true }));
    // Paketler tek tek dokunmaya dardır: sıraya dokunuş sırası geleni değiştirir
    const next = nextPack(s, now);
    if (next >= 0) p.tap(0, 60, p.w, by - 64, { action: 'PACK_NEXT', label: list[next] > 0 ? 'Bir pili depolamaya al' : list[next] ? 'Bir pili depodan çıkar' : 'Bir pil daha dolu' });
    return p.done();
  }

  // Paketler: her birinin dokunma alanı satırın tamamı kadar yüksek, en az 40 dp geniş; sığmayanlar sayfa sayfa
  const [ax, ay, aw] = [10, wide ? 56 : 48, p.w - 20];
  const ah = (wide ? p.h - 6 : by - 4) - ay;
  const cols = Math.max(1, Math.floor((aw * p.k) / WIDE));
  const most = cols * Math.max(1, Math.floor((ah * p.k) / HIGH));
  const paged = list.length > most;
  const per = paged ? Math.max(1, most - 1) : list.length;
  const pages = Math.ceil(list.length / per);
  const page = s.packs.page % pages;
  const shown = list.slice(page * per, (page + 1) * per).map((at, k) => ({ at, i: page * per + k }));
  const cells = shown.length + (paged ? 1 : 0);
  const rows = Math.ceil(cells / cols);
  const each = Math.ceil(cells / rows);
  const [cw, ch] = [aw / each, ah / rows];
  const two = kinds.filter(k => k.count > 0).length > 1 && kinds.every(k => k.name);
  // Gövde eninin 2,1 katı, fişiyle birlikte 3 katı yer tutar; iki tür varsa altında adına yer kalır
  const z = p.read(9.5, 11.6);
  const w = Math.max(4, Math.min(19, cw * 0.46, (ch - (two ? z + 2.5 : 3)) / 3));
  const h = w * 2.1;
  const spot = (k: number) => [ax + (k % each) * cw, ay + Math.floor(k / each) * ch];
  shown.forEach(({ at, i }, k) => {
    const [x, y] = spot(k);
    const top = y + (ch - (two ? z : 0) - w * 3) / 2 + w * 0.9;
    p.put(pack(p, i, at, now, x + cw / 2, top, w, h));
    const kind = i < kinds[0].count ? 0 : 1;
    // Türün adı, ilk paketinin altında
    if (two && (i === 0 || i === kinds[0].count)) p.put(text(cut(kinds[kind].name, Math.max(cw * 1.6, Math.min(each - (k % each), kinds[kind].count) * cw), z), x + cw / 2 - w / 2, top + h + z, z, t.soft));
    const state = at > 0 ? 1 : at < 0 ? 2 : 0;
    p.tap(x, y, cw, ch, { action: 'PACK_TAP', data: { i }, label: `${i + 1}. pil ${STATES[state]}; dokununca ${STATES[(state + 1) % 3]}` });
  });
  if (paged) {
    const [x, y] = spot(shown.length);
    p.put(icon('right', x + cw / 2, y + ch / 2 - 5, 16, t.soft), text(`${page + 1}/${pages}`, x + cw / 2, y + ch / 2 + 15, p.read(10.5, 11.6), t.soft, mid));
    p.tap(x, y, cw, ch, { action: 'PACK_PAGE', label: 'Öteki piller' });
  }
  return p.done();
}
