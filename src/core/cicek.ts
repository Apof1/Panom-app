import { Pad, fit, isWide, mid, page, settings, type Panel } from './panels';
import { dayKey, type Garden, type State } from './store';
import { box, cut, mix, n, snug, text } from './svg';
import { themeOf } from './themes';
import { MONTHS } from './weather';

// ---- Büyüme: birbirinize gönderdiğiniz her şey bir damladır. Günde kişi başı üç damla sayılır, kurumaz, solmaz
const MOST = 3;
/** Ayda bu kadar damlada bütün dallar açar */
const FULL = 45;
const sum = (g: Garden) => Object.values(g.days).reduce((all, [a, b]) => all + a + b, 0);
/** O ayın çiçeği: yeni ayda tohumdan başlar, biten ayınki vazoya geçer */
function turn(g: Garden, month: string): Garden {
  if (g.month >= month) return g;
  const drops = sum(g);
  return { month, days: {}, past: drops ? [...g.past, { month: g.month, drops }].slice(-12) : g.past };
}
/** İki telefon da aynı hesabı yapar: damlalar gönderenin saatine göre sayılır */
export const water = (mine: boolean, at: number) => (s: State): State => {
  const day = dayKey(at);
  const garden = turn(s.pair.garden, day.slice(0, 7));
  // Geçen aydan geç gelen zarf yeni çiçeği sulamaz
  if (garden.month !== day.slice(0, 7)) return s;
  const [a, b] = garden.days[day] ?? [0, 0];
  const now: [number, number] = mine ? [Math.min(MOST, a + 1), b] : [a, Math.min(MOST, b + 1)];
  return { ...s, pair: { ...s.pair, garden: { ...garden, days: { ...garden.days, [day]: now } } } };
};
/** Tek başınayken bitirdiğin her şey bir damladır: iş, alışkanlık, odak turu, dolan su hedefi. Ölçü ikinizinkiyle aynıdır, günde en çok üç */
export function dropsOn(s: State, day: string): number {
  const { su = 0, is = 0, odak = 0 } = s.log[day] ?? {};
  return Math.min(MOST, Math.max(0, is) + s.habits.filter(h => h.days.includes(day)).length + Math.floor(odak / Math.min(25, s.focus.work)) + Number(su >= s.water.goal));
}
/** Ayın bugüne kadarki günleri günlükten sayılır. Sayılan azalmaz: su hedefi yükselse, alışkanlık silinse de çiçek küçülmez */
function counted(s: State, g: Garden, today: string): Garden {
  const more = Array.from({ length: g.month ? 31 : 0 }, (_, i) => `${g.month}-${String(i + 1).padStart(2, '0')}`).filter(day => day <= today && dropsOn(s, day) > (g.days[day]?.[0] ?? 0));
  return more.length ? { ...g, days: { ...g.days, ...Object.fromEntries(more.map(day => [day, [dropsOn(s, day), 0]])) } } : g;
}
/** Kendi çiçeğin, bu ana kadar */
function ownGarden(s: State, now: number): Garden {
  const [today, g] = [dayKey(now), s.solo.garden];
  const month = today.slice(0, 7);
  // Saati ileri kaçıp düzelen telefonda o ayın çiçeği vazodan geri gelir
  return counted(s, g.month > month ? { month, days: {}, past: g.past.filter(x => x.month < month) } : turn(counted(s, g, today), month), today);
}
/** Kendi çiçeğini kayda geçirir (settle). Bağlıyken durur: o güne kadar büyüyen vazoda kalır */
export const tendGarden = (now: number) => (s: State): State => {
  const garden = s.pair.stage === 'bagli' ? s.solo.garden : ownGarden(s, now);
  return garden === s.solo.garden ? s : { ...s, solo: { ...s.solo, garden } };
};
/** Saksıdaki çiçek: bağlıyken ikinizin, değilken senin */
export function gardenOf(s: State, now: number): { month: string; grown: number; today: [number, number]; past: Garden['past'] } {
  const g = s.pair.stage === 'bagli' ? turn(s.pair.garden, dayKey(now).slice(0, 7)) : ownGarden(s, now);
  return { month: g.month, grown: grown(sum(g)), today: g.days[dayKey(now)] ?? [0, 0], past: g.past };
}
export const grown = (drops: number) => Math.min(1, drops / FULL);
/** Vazodakiler ve saksıda kalan, o gün nasılsa öyle */
export const flowersOf = (g: Garden): Garden['past'] => [...g.past, ...(sum(g) ? [{ month: g.month, drops: sum(g) }] : [])];
/** Bağlanmadan önce tek başına büyüttüklerin */
export const ownFlowers = (s: State): Garden['past'] => flowersOf(s.solo.garden);

// ---- Her ayın çiçeği
type Flower = { name: string; petals: number; long: number; wide: number; color: string; tip: string; heart: string; core: number; layers: number; form?: 'lale' | 'basak' };
const FLOWERS: Flower[] = [
  { name: 'Kardelen', petals: 6, long: 24, wide: 10, color: '#FFFFFF', tip: '#DDEFE0', heart: '#A9D18E', core: 5, layers: 1 },
  { name: 'Nergis', petals: 6, long: 25, wide: 12, color: '#FFE98A', tip: '#FFF6CF', heart: '#FF9F45', core: 9, layers: 1 },
  { name: 'Lale', petals: 3, long: 30, wide: 14, color: '#F2637E', tip: '#FF9AAE', heart: '#C73E5C', core: 0, layers: 1, form: 'lale' },
  { name: 'Papatya', petals: 14, long: 25, wide: 6, color: '#FFFFFF', tip: '#F1F5FA', heart: '#FFC94D', core: 8, layers: 1 },
  { name: 'Gül', petals: 7, long: 24, wide: 15, color: '#E8506E', tip: '#F78AA0', heart: '#B52F4D', core: 5, layers: 3 },
  { name: 'Lavanta', petals: 0, long: 0, wide: 0, color: '#A98BE8', tip: '#CDB8FF', heart: '#7E60C4', core: 0, layers: 1, form: 'basak' },
  { name: 'Ayçiçeği', petals: 18, long: 27, wide: 7, color: '#FFC531', tip: '#FFE08A', heart: '#6B3F22', core: 13, layers: 1 },
  { name: 'Zinya', petals: 12, long: 24, wide: 8, color: '#E85DB0', tip: '#FF9BD3', heart: '#FFD166', core: 6, layers: 2 },
  { name: 'Yıldız çiçeği', petals: 11, long: 25, wide: 8, color: '#FF8A5B', tip: '#FFC09E', heart: '#E0562B', core: 4, layers: 3 },
  { name: 'Kasımpatı', petals: 20, long: 26, wide: 5, color: '#F6B93B', tip: '#FFE0A0', heart: '#D98E1F', core: 5, layers: 2 },
  { name: 'Siklamen', petals: 5, long: 27, wide: 13, color: '#F279B2', tip: '#FFC2DE', heart: '#C24583', core: 4, layers: 1 },
  { name: 'Atatürk çiçeği', petals: 8, long: 29, wide: 10, color: '#E23B4E', tip: '#F2707E', heart: '#FFD166', core: 5, layers: 2 },
];
const flowerOf = (month: string) => FLOWERS[Number(month.slice(5, 7)) - 1] ?? FLOWERS[0];
export const flowerName = (month: string) => flowerOf(month).name;

/** Açmış bir baş; open 0-1 taç yaprakların açıklığı. Merkezi x, y */
function head(f: Flower, x: number, y: number, size: number, open: number): string {
  const petal = (l: number, w: number) => `M0 0C${n(w)} ${n(-l * 0.3)} ${n(w)} ${n(-l * 0.88)} 0 ${n(-l)}C${n(-w)} ${n(-l * 0.88)} ${n(-w)} ${n(-l * 0.3)} 0 0Z`;
  const at = `translate(${n(x)} ${n(y)}) scale(${(size * (0.45 + 0.55 * open)).toFixed(3)})`;
  if (f.form === 'lale') {
    const w = 9 + 6 * open;
    return `<g transform="${at}"><path d="M0 6C${n(-w - 3)} 4 ${n(-w - 4)} -14 ${n(-w)} -28C${n(-w * 0.4)} -22 0 -20 0 -14C0 -20 ${n(w * 0.4)} -22 ${n(w)} -28C${n(w + 4)} -14 ${n(w + 3)} 4 0 6Z" fill="${f.color}"/><path d="M0 6C-9 2 -8 -20 0 -32C8 -20 9 2 0 6Z" fill="${f.tip}"/></g>`;
  }
  if (f.form === 'basak') {
    const rows = Math.max(2, Math.round(8 * open));
    return `<g transform="${at}">${Array.from({ length: rows }, (_, i) => [-1, 1].map(d => `<ellipse cx="${n(d * (5.5 - i * 0.4))}" cy="${n(4 - i * 4.8)}" rx="${n(5 - i * 0.3)}" ry="3.8" fill="${(i + (d + 1) / 2) % 2 ? f.color : f.tip}"/>`).join('')).join('')}<ellipse cx="0" cy="${n(4 - rows * 4.8)}" rx="2.6" ry="3.6" fill="${f.heart}"/></g>`;
  }
  const layers = Array.from({ length: f.layers }, (_, j) => {
    const [l, w] = [f.long * (1 - j * 0.26), f.wide * (1 - j * 0.16)];
    const color = mix(f.color, f.tip, f.layers > 1 ? (j / (f.layers - 1)) * 0.8 : 0);
    return Array.from({ length: f.petals }, (_, i) => `<path transform="rotate(${n(((i + j * 0.5) * 360) / f.petals)})" d="${petal(l, w)}" fill="${color}" stroke="${mix(f.color, '#3A1020', 0.25)}" stroke-opacity="0.35" stroke-width="0.7"/>`).join('');
  }).join('');
  return `<g transform="${at}">${layers}${f.core ? `<circle r="${f.core}" fill="${f.heart}"/><circle cx="${n(-f.core * 0.25)}" cy="${n(-f.core * 0.3)}" r="${n(f.core * 0.45)}" fill="#FFFFFF" fill-opacity="0.22"/>` : ''}</g>`;
}
const [LEAF, STEM] = ['#6FBF7F', '#4E9A62'];
const part = (g: number, from: number, to: number) => Math.max(0, Math.min(1, (g - from) / (to - from)));

/** Saksıdaki bitki, 200x240 kutuda. g büyüme 0-1, lean: rüzgârla eğim (derece) */
export function plant(month: string, g: number, lean = 0): string {
  const f = flowerOf(month);
  const up = g > 0 ? 18 + 122 * Math.sqrt(part(g, 0, 0.7)) : 0;
  const [bx, by] = [100, 186];
  const top = by - up;
  const leaf = (y: number, side: number, k: number) => (k > 0 ? `<path transform="translate(${bx} ${n(y)}) scale(${n(side * k)} ${n(k)})" d="M0 0C14 -18 34 -20 44 -14C38 0 18 8 0 0Z" fill="${side > 0 ? LEAF : mix(LEAF, STEM, 0.35)}"/><path transform="translate(${bx} ${n(y)}) scale(${n(side * k)} ${n(k)})" d="M2 -1C14 -8 26 -11 38 -12" fill="none" stroke="${STEM}" stroke-width="1.6"/>` : '');
  /** Ana dal ve ondan ayrılan ikisi; her biri kendi zamanında açar */
  const branches: [x: number, y: number, size: number, bud: number, open: number][] = [
    [bx, top, 1.2, part(g, 0.3, 0.45), part(g, 0.45, 0.68)],
    [bx - 40, top + 44, 0.8, part(g, 0.6, 0.7), part(g, 0.7, 0.86)],
    [bx + 42, top + 34, 0.88, part(g, 0.7, 0.8), part(g, 0.8, 1)],
  ];
  const stems = up ? `<path d="M${bx} ${by}C${bx + 5} ${n(by - up * 0.4)} ${bx - 5} ${n(by - up * 0.7)} ${bx} ${n(top)}" fill="none" stroke="${STEM}" stroke-width="5" stroke-linecap="round"/>` + branches.slice(1).map(([x, y, , bud]) => (bud ? `<path d="M${bx} ${n(top + 84)}Q${bx} ${n(y + 24)} ${n(bx + (x - bx) * bud)} ${n(top + 84 + (y - top - 84) * bud)}" fill="none" stroke="${STEM}" stroke-width="3.6" stroke-linecap="round"/>` : '')).join('') : '';
  const heads = branches.map(([x, y, size, bud, open], i) => {
    if (!bud) return '';
    const [hx, hy] = i ? [bx + (x - bx) * bud, top + 84 + (y - top - 84) * bud] : [x, y];
    return open > 0.04 ? head(f, hx, hy, size, open) : `<ellipse cx="${n(hx)}" cy="${n(hy - 5)}" rx="${n(8 * size * bud)}" ry="${n(12 * size * bud)}" fill="${f.color}"/><path d="M${n(hx - 8 * size * bud)} ${n(hy - 2)}Q${n(hx)} ${n(hy + 12 * size * bud)} ${n(hx + 8 * size * bud)} ${n(hy - 2)}L${n(hx)} ${n(hy - 8 * size * bud)}Z" fill="${STEM}"/>`;
  }).join('');
  const leaves = [leaf(by - up * 0.18, 1, part(g, 0.05, 0.2)), leaf(by - up * 0.3, -1, part(g, 0.12, 0.28)), leaf(by - up * 0.5, 1, part(g, 0.24, 0.4) * 0.8)].join('');
  return (
    `<ellipse cx="100" cy="228" rx="46" ry="7" fill="#000000" fill-opacity="0.22"/>` +
    `<g transform="rotate(${lean} ${bx} ${by})">${stems}${leaves}${heads}</g>` +
    (g > 0 ? '' : '<ellipse cx="100" cy="181" rx="7" ry="5" fill="#8A5A3A"/>') +
    `<path d="M62 186H138L129 224Q128 230 122 230H78Q72 230 71 224Z" fill="#C9724E"/><path d="M62 186H138L136.6 192H63.4Z" fill="#8E4A32" fill-opacity="0.5"/>${box(57, 178, 86, 13, 5, '#DB8A63')}<ellipse cx="100" cy="181" rx="38" ry="3.6" fill="#5B3A29"/>` +
    (g > 0 ? '' : '<ellipse cx="100" cy="180" rx="6" ry="4" fill="#B98658"/>')
  );
}
const STAGES: [number, string][] = [[0, 'Tohum'], [0.02, 'Filizlendi'], [0.16, 'Yapraklandı'], [0.32, 'Tomurcuklandı'], [0.46, 'Açmaya başladı'], [0.72, 'Dalları açıyor'], [1, 'Bütün dalları açtı']];
export const stageOf = (g: number) => STAGES.findLast(([from]) => g >= from)![1];

/** Bizim çiçek: bağlıyken iki telefonda da aynı görünür, tek başınayken kendi çiçeğindir */
export const gardenPanel: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 124 : 168, 1.7);
  const { t } = p;
  const own = s.pair.stage !== 'bagli';
  const garden = gardenOf(s, now);
  const g = garden.grown;
  const label = `${MONTHS[Number(garden.month.slice(5, 7)) - 1]}: ${flowerName(garden.month)}`;
  p.tap(0, 0, p.w, p.h, { ...(own ? settings('CicekWidget') : page('panom://ikimiz?biz=1', '')), label: `${label}. ${stageOf(g)}` });
  // look 1: yalnızca çiçek
  const bare = look === 1;
  const high = bare ? p.h - 8 : wide ? p.h - 12 : p.h - 44;
  const k = Math.min(high / 236, (wide && !bare ? p.w * 0.48 : p.w - 8) / 190);
  const [w, h] = [200 * k, 240 * k];
  const [x, y] = bare ? [(p.w - w) / 2, p.h - h - 2] : wide ? [6, p.h - h - 4] : [(p.w - w) / 2, 40 + (p.h - 40 - h) / 2];
  const frame = (lean: number) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">${plant(garden.month, g, lean)}</svg>` });
  // Rüzgârda hafifçe sallanır; dört karenin ikisi aynı resimdir
  p.native('FLIP', x, y, w, h, { every: 1600, side: 340, frames: s.motion && g > 0.02 ? [0, 2, 0, -2].map(frame) : [frame(0)] });
  if (bare) return p.done();
  const stage = stageOf(g);
  const [a, b] = garden.today;
  const today = a + b ? `Bugün ${a + b} damla` : own ? 'Biten her iş bir damla' : 'Bugün su yok';
  if (wide) {
    const tx = w + 18;
    const room = p.w - tx - 12;
    const z = fit(stage, room, 21, 12);
    p.put(snug(label, room, 13.5, 11, tx, 32, t.soft), text(cut(stage, room, z, true), tx, 38 + z, z, t.ink, { bold: true }));
    p.put(text(today, tx, p.h - 18, fit(today, room, 13.5, 10.5), a + b ? t.sun : t.soft));
    return p.done();
  }
  const z = fit(stage, p.w - 24, 15, 10.5);
  p.put(text(cut(stage, p.w - 24, z, true), p.w / 2, 23, z, t.ink, { ...mid, bold: true }), snug(label, p.w - 20, 11.5, 10, p.w / 2, 38, t.soft, mid));
  return p.done();
};
