import { PET_H, PET_W, artOf, cookie, type Frame } from './character';
import type { Drawing } from './drawings';
import { ACT_MS, petOf } from './pet';
import { rnd } from './scenes';
import { HEADS } from './siluet';
import { HIDE_UNTIL, awayOf, dayKey, hiddenIn, type State } from './store';
import { box, clockEm, n, shareOf, text, widthOf } from './svg';
import { themeOf } from './themes';

/**
 * Saklambaç: pet günde bir kez ana ekrandaki widget'lardan birinin arkasına saklanır, alt kenarından yalnızca başının üstü görünür.
 * Başın yeri elle seçilmez: çizimdeki yazıların, düğmelerin ve saatlerin boş bıraktığı yer her boyda ve her kayıtta yeniden bulunur.
 */
const HIDE_FROM = 10;
/**
 * Saklanabileceği widget'lar ve görünümleri. Zemini oynayanlar, petin zaten durduğu sahneler, alt kenarı düğme (Harcama, Devre) ya da grafik olanlar yoktur.
 * Ortak liste de yoktur: arkadaşın gün içinde uzatırsa başı örtülür, pet akşama kadar bulunamaz
 */
export const PLACES: Record<string, number[]> = {
  SaatHavaWidget: [1, 2, 5],
  TakvimWidget: [0, 1],
  AjandaWidget: [0, 1],
  DersWidget: [1],
  GeriSayimWidget: [0],
  YilWidget: [0, 1, 2],
  AnalogWidget: [0, 1, 2],
  GunesAyWidget: [1, 2],
  UcusWidget: [0, 1, 2],
  AliskanlikWidget: [2],
  HalkaWidget: [0, 1, 2],
  CumleWidget: [0, 1, 2],
  BatimWidget: [0, 1],
  AgacWidget: [0, 1, 2, 3],
  KapsulWidget: [0, 1],
  SozWidget: [0, 1],
  FotografWidget: [0, 1],
  KurWidget: [0],
  PilWidget: [0, 2],
  CicekWidget: [0, 1],
  DefterWidget: [0, 1, 2],
  HedefWidget: [0, 1],
  UfukWidget: [0, 1, 2],
  YildizWidget: [0, 1, 2],
  AyTakvimiWidget: [0, 1],
  GununWidget: [0, 1, 2, 3, 4, 5],
};
/** Bundan az yer varsa bulmak oyun olmaz */
const LEAST = 3;

/** Şimdi saklanabilir mi: vakti, evde mi, elinde iş var mı, az önce sevildi mi */
export function canHide(s: State, now: number): boolean {
  const { hide, home, act } = s.pet;
  const hour = new Date(now).getHours();
  return hide.on && hide.day !== dayKey(now) && hour >= HIDE_FROM && hour < HIDE_UNTIL - 2 && now >= home && !(act && now - act.at < ACT_MS) && !awayOf(s.pet, now) && !petOf(s, now, {}).stays;
}
/** Uygun yerlerden günün yeri; dünkü seçilmez. Yer azsa '' */
export function placeOf(fit: string[], before: string, now: number): string {
  const list = fit.filter(x => x !== before).sort();
  return fit.length < LEAST ? '' : list[Math.floor(rnd(Math.floor(now / 86400000), 61) * list.length)];
}

/** Birim başına dp: yer varsa iri, yoksa küçük */
const SIZES = [0.38, 0.32, 0.27];
export type Box = [left: number, top: number, right: number, bottom: number];
/** Camdaki havanın başı (cam-hava.ts): çizimin en sonundadır */
export const ON_GLASS = '<g id="camda"';
/** Bir şeklin sayıları: desenin her geçtiği yerde fn'e verilir */
const each = (svg: string, shape: RegExp, fn: (m: string[]) => void) => {
  for (let m = shape.exec(svg); m; m = shape.exec(svg)) fn(m);
};
/** Çizimde alt kenara yakın duran her şey, dp: yazılar, kutular, resimler, simgeler, saatler, çizgilerin noktaları ve yuvarlaklar. Zemin, manzara ve camdaki hava sayılmaz. ring: içi boş büyük halka. cover: kartı bir fotoğraf kaplıyor. from: boyun neresinden aşağısı */
export function taken(d: Drawing, W: number, H: number, from = 0.6): { boxes: Box[]; discs: { x: number; y: number; r: number; ring: boolean }[]; cover: boolean } {
  // Gömülü fotoğrafların yüz binlerce harfi boşuna taranmasın
  const svg = d.svg.split(ON_GLASS)[0].replace(/;base64,[^"]*/g, '');
  const k = (W / Number(/viewBox="0 0 ([\d.]+)/.exec(svg)?.[1] ?? W)) * Number(/<g transform="scale\((\d+\.\d{4})\)">/.exec(svg)?.[1] ?? 1);
  const boxes: Box[] = [];
  const discs: ReturnType<typeof taken>['discs'] = [];
  let cover = false;
  const add = (x: number, y: number, w: number, h: number) => y + h > H * from && boxes.push([x, y, x + w, y + h]);
  each(svg, /<text x="([\d.-]+)" y="([\d.-]+)"[^>]* font-size="([\d.]+)" font-weight="(\d+)"[^>]* text-anchor="(\w+)"[^>]*>([^<]*)</g, m => {
    const [x, y, size] = [m[1], m[2], m[3]].map(v => Number(v) * k);
    const w = widthOf(m[6], size / shareOf(), m[4] === '700');
    add(x - (m[5] === 'end' ? w : m[5] === 'middle' ? w / 2 : 0) - 4, y - size * 0.8, w + 8, size * 1.05 + 2);
  });
  each(svg, /<(?:rect|image)[^>]*? x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"(?: rx="[^"]*" ry="[^"]*")?(?: fill="([^"]*)")?/g, m => {
    const [x, y, w, h] = m.slice(1, 5).map(v => Number(v) * k);
    if (m[0][1] === 'i' && w * h > W * H * 0.5) cover = true;
    if (w * h < W * H * 0.3 && !/^(none|url\(#(?!pane))/.test(m[5] ?? '')) add(x - 2, y, w + 4, h);
  });
  each(svg, /<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)" fill="(\w*)/g, m => {
    const [x, y, r] = m.slice(1, 4).map(v => Number(v) * k);
    discs.push({ x, y, r: r + 4, ring: m[4] === 'none' && r > 20 });
  });
  each(svg, /transform="translate\(([\d.-]+) ([\d.-]+)\) scale\(([\d.]+)\)"/g, m => {
    const [x, y, side] = [Number(m[1]) * k, Number(m[2]) * k, Number(m[3]) * 24 * k];
    // Daha irisi bulut, tepe gibi manzaradır; camda (from 0) iri simge de yer tutar
    if (side < (from ? 48 : 64)) add(x, y, side, side);
  });
  each(svg, /<path d="([^"]+)"/g, m => each(m[1], /[ML]([\d.-]+) ([\d.-]+)/g, q => add(Number(q[1]) * k - 3, Number(q[2]) * k - 3, 6, 6)));
  // Yatay ve dikey düz çizgi boydan boya: uçuş yaylarının yeri, ufuk
  each(svg, /<path d="M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)" fill="none"/g, m => {
    const [x, y, x2, y2] = m.slice(1).map(q => Number(q) * k);
    if (Math.min(Math.abs(x2 - x), Math.abs(y2 - y)) < 1) add(Math.min(x, x2) - 3, Math.min(y, y2) - 3, Math.abs(x2 - x) + 6, Math.abs(y2 - y) + 6);
  });
  // Bütün kartta gezinen küçük resim (konan kuş) yer tutmaz
  for (const v of d.natives ?? []) if (['CHRONO', 'FLIP', 'TURN'].includes(v.action) && !(v.data.w && v.w * v.h > W * H * 0.9)) add(v.x, v.y, v.w, v.h);
  if (d.clock) add(d.clock.x, d.clock.y, Math.min(d.clock.w, d.clock.size * clockEm()), d.clock.h);
  if (d.list) add(d.list.x, d.list.y, d.list.w, Math.min(d.list.h, d.list.rows.reduce((sum, r) => sum + r.h, 0)));
  return { boxes, discs, cover };
}
/** Başın sığdığı yer, dp; yoksa null. Bir gün sağdan, ertesi gün soldan aranır, gün içinde değişmez */
export function spotOf(d: Drawing, W: number, H: number, art: string, day: string): { x: number; w: number; h: number; size: number } | null {
  const { boxes, discs } = taken(d, W, H);
  const [left, top, right, low] = HEADS[art] ?? HEADS.claude_kis_dur;
  // Başka yer yoksa bir halkanın önünde durabilir
  for (const over of [false, true])
    for (const size of SIZES) {
      const [w, h] = [(right - left) * size, (low - top) * size];
      for (let i = 0; h < H * 0.4 && i <= W - 28 - w; i += 2) {
        const x = Number(day.slice(-1)) % 2 ? 14 + i : W - 14 - w - i;
        if (boxes.every(([l, t, r, b]) => r < x || l > x + w || b < H - h || t > H) && discs.every(q => (over && q.ring) || Math.hypot(Math.max(x - q.x, 0, q.x - x - w), Math.max(H - h - q.y, 0)) > q.r)) return { x, w, h, size };
      }
    }
  return null;
}
/** Saklanırken giydiği, ayakta */
export const standing = (s: State, now: number) => artOf(s.pet.kind, 'dur', petOf({ ...s, pet: { ...s.pet, act: null } }, now, {}).outfit);

/** Resmin yalnızca bir parçasını gösteren tek kare: alanın üst kenarına top, ortasına mid gelir. size: birim başına dp */
function crop(art: string, mid: number, top: number, size: number, w: number, h: number): Frame {
  // Android resmi önce alana sığdırır, sonra alanın yüzde 96'sındaki ayak çevresinde büyütür (yamadaki drawFrame)
  const fit = Math.min(w / PET_W, h / PET_H);
  const k = size / fit;
  const foot = h * 0.96;
  return { art, sx: k, sy: k, turn: 0, dx: (-(mid - PET_W / 2) * size) / w, dy: -(foot + ((h - PET_H * fit) / 2 + top * fit - foot) * k) / h, over: '' };
}
/** Bulununca olduğu yerde bu kadar güler */
export const LAUGH_MS = 2600;
const laughs = (s: State, now: number) => s.pet.hide.how === 'buldun' && s.pet.act?.say === 'buldun' && now - s.pet.act.at < LAUGH_MS;
/** Pet bu widget'ın arkasındaysa başını ve dokunuşunu ekler; az önce bulunduysa gülen hâlini ve kurabiyelerini */
export function peek(d: Drawing, s: State, name: string, W: number, H: number, now: number): Drawing {
  const laugh = laughs(s, now);
  if (s.pet.hide.where !== name || !(laugh || hiddenIn(s.pet, now))) return d;
  const art = standing(s, now);
  const spot = spotOf(d, W, H, art, s.pet.hide.day);
  if (!spot) return d;
  const [left, top, right] = HEADS[art] ?? HEADS.claude_kis_dur;
  const flip = (x: number, y: number, w: number, h: number, frame: Frame) => ({ action: 'FLIP' as const, x, y, w, h, data: { every: 60000, frames: [frame] } });
  if (!laugh)
    return {
      ...d,
      hits: [...d.hits, { x: spot.x - 4, y: H - spot.h - 8, w: spot.w + 8, h: spot.h + 8, action: 'FOUND', label: `${s.pet.name} burada saklanıyor` }],
      natives: [...(d.natives ?? []), flip(spot.x, H - spot.h, spot.w, spot.h, crop(art, (left + right) / 2, top, spot.size, spot.w, spot.h))],
    };
  // Kollarını kaldırıp yükselir
  const [w, h] = [192 * spot.size, 152 * spot.size];
  const x = Math.max(4, Math.min(W - w - 4, spot.x + (spot.w - w) / 2));
  const t = themeOf(s.theme);
  const wide = Number(/viewBox="0 0 ([\d.]+)/.exec(d.svg)?.[1] ?? W);
  const prize = `<g transform="scale(${n(wide / W)}) translate(${n(x + w / 2)} ${n(H - h - 13)})">${box(-23, -11, 46, 22, 11, t.accent)}<g transform="translate(-11 0) scale(0.75)">${cookie}</g>${text('+2', 0, 4.8, 13.5, t.onAccent, { bold: true })}</g>`;
  return { ...d, svg: d.svg.replace(/<\/svg>\s*$/, `${prize}</svg>`), natives: [...(d.natives ?? []), flip(x, H - h, w, h, crop(art.replace(/_dur$/, '_sevin'), PET_W / 2, top - 4, spot.size, w, h))] };
}
