import type { State } from './store';
import { mix, n } from './svg';
import type { Plane } from './ucaklar';

/**
 * Uçak albümü: kadranda dokunulan uçağın türü çıkartma olur (radar.tsx), pasaportun yanındaki albüme yapışır (album.tsx).
 * Çıkartmalar üstten görünüştür, hepsi aynı ölçekte: kanat açıklığı ve boy gerçektir (metre, Vikipedi'nin uçak sayfalarından, 24 Aralık 2026).
 * Kanadın açısı, motorların yeri türün biçiminden (Look) gelir.
 */
/** dar, genis: iki motorlu, gövdesi dar ya da geniş; dort: dört motorlu; arka: motorları kuyrukta; uc: üçüncüsü kuyrukta; cift, dortlu: iki ve dört pervaneli; tek: bir pervaneli; pal: helikopter */
type Look = 'dar' | 'genis' | 'dort' | 'arka' | 'uc' | 'cift' | 'dortlu' | 'tek' | 'pal';
/** code: albümde saklanan ICAO kodu; rare: Türkiye'nin üstünde ne kadar az görülür, 0-3 */
export type Craft = { code: string; name: string; span: number; long: number; rare: number; look: Look; page: number };
/** codes: ilki saklanır, ötekiler aynı çıkartmadır */
type Row = [codes: string, name: string, span: number, long: number, rare: number, look?: Look];
export const PAGES: { name: string; color: string; look: Look; rows: Row[] }[] = [
  { name: 'Kısa yol', color: '#27B3A2', look: 'dar', rows: [
    ['A20N', 'A320neo', 35.8, 37.57, 0], ['A21N', 'A321neo', 35.8, 44.51, 0], ['B738', 'Boeing 737-800', 35.79, 39.47, 0], ['B38M', '737 MAX 8', 35.9, 39.52, 0], ['A320', 'A320', 35.8, 37.57, 0], ['A321', 'A321', 35.8, 44.51, 0], ['A319', 'A319', 35.8, 33.84, 1],
    ['B739', 'Boeing 737-900', 35.79, 42.11, 1], ['B39M', '737 MAX 9', 35.9, 42.16, 2], ['B737', 'Boeing 737-700', 35.79, 33.63, 2], ['BCS3 BCS1', 'A220', 35.1, 38.71, 1], ['B734 B733 B735', 'Eski 737', 28.9, 33.4, 2], ['B752 B753', 'Boeing 757', 38.05, 47.32, 2],
    ['E190 E290', 'Embraer 190', 28.73, 36.25, 2], ['E195 E295', 'Embraer 195', 35.12, 41.51, 2], ['SU95', 'Superjet', 27.8, 29.94, 2], ['T204', 'Tu-204', 41.8, 46.14, 2], ['CRJ9 CRJ7 CRJX CRJ2', 'CRJ', 24.9, 36.2, 3, 'arka'], ['MD82 MD83 MD87 MD88', 'MD-80', 32.87, 45.06, 3, 'arka'],
  ] },
  { name: 'Uzun yol', color: '#2F8FD0', look: 'genis', rows: [
    ['A333', 'A330-300', 60.3, 63.66, 0], ['A332', 'A330-200', 60.3, 58.82, 1], ['A339 A338', 'A330neo', 64, 63.69, 2], ['A359', 'A350-900', 64.75, 66.8, 0], ['A35K', 'A350-1000', 64.75, 73.79, 1], ['B77W', 'Boeing 777-300', 64.8, 73.86, 0], ['B77L B772', 'Boeing 777-200', 64.8, 63.73, 1],
    ['B789', 'Boeing 787-9', 60.12, 62.81, 0], ['B788', 'Boeing 787-8', 60.12, 56.72, 1], ['B78X', 'Boeing 787-10', 60.12, 68.28, 2], ['B763 B762 B764', 'Boeing 767', 47.57, 54.94, 2], ['A306 A30B', 'A300', 44.84, 54.08, 1], ['A310', 'A310', 43.9, 46.66, 2],
  ] },
  { name: 'Dört motorlu', color: '#EF6A5B', look: 'dort', rows: [
    ['A388', 'A380', 79.75, 72.72, 1], ['B748', 'Boeing 747-8', 68.4, 76.25, 2], ['B744', 'Boeing 747-400', 64.44, 70.66, 2], ['A343', 'A340-300', 60.3, 63.69, 2], ['A346', 'A340-600', 63.45, 75.36, 3], ['A124', 'An-124', 73.3, 69.1, 3],
  ] },
  { name: 'Özel jet', color: '#EBA534', look: 'arka', rows: [
    ['GLF6 GA7C GA8C', 'Büyük Gulfstream', 30.36, 30.41, 1], ['GLF5 GLF4 GA5C GA6C', 'Gulfstream', 28.5, 29.39, 1], ['GLEX GL5T GL7T', 'Global', 28.65, 30.3, 1], ['CL60 CL64 CL35 CL30', 'Challenger', 19.61, 20.85, 1], ['F2TH', 'Falcon 2000', 21.38, 20.23, 1],
    ['FA7X FA8X', 'Falcon 7X, 8X', 26.21, 23.38, 2, 'uc'], ['F900', 'Falcon 900', 21.38, 20.21, 2, 'uc'], ['C56X C68A C680 C700 C750 C650 C560 C550', 'Citation', 17.17, 16, 1], ['C25B C525 C25A C25C C25M', 'Citation CJ', 16.26, 15.59, 2], ['E55P E50P', 'Phenom', 15.91, 15.64, 2],
    ['E35L E135 E550 E545', 'Legacy', 21.17, 26.33, 1], ['H25B HA4T BE40', 'Hawker', 15.66, 15.39, 2],
  ] },
  { name: 'Pervaneli', color: '#67B45A', look: 'cift', rows: [
    ['AT76 AT75 AT72 AT46 AT45 AT43', 'ATR', 27.05, 27.17, 2], ['DH8D DH8C DH8B DH8A', 'Dash 8', 28.4, 32.8, 3], ['BE20 B350 BE30 BE9L BE9T BE10', 'King Air', 16.61, 13.36, 1], ['DA42 DA62', 'Çift motorlu Diamond', 13.55, 8.56, 2],
    ['PC12', 'PC-12', 16.28, 14.4, 2, 'tek'], ['C208', 'Caravan', 15.87, 11.46, 2, 'tek'], ['C172 C152 C182 C150', 'Küçük Cessna', 11, 8.28, 1, 'tek'], ['DA40 DV20', 'Diamond', 11.9, 8.1, 1, 'tek'], ['SR22 SR20 S22T', 'Cirrus', 11.68, 7.92, 2, 'tek'],
  ] },
  { name: 'Asker', color: '#7E9478', look: 'dortlu', rows: [
    ['A400', 'A400M', 42.4, 45.1, 2], ['C130 C30J', 'C-130', 40.41, 29.79, 1], ['C17', 'C-17', 51.76, 53.04, 2, 'dort'], ['K35R K35E', 'KC-135', 39.88, 41.53, 2, 'dort'], ['IL76', 'Il-76', 50.5, 46.6, 3, 'dort'], ['E737', 'Barış Kartalı', 35.8, 33.6, 2, 'dar'], ['CN35', 'CN-235', 25.81, 21.4, 2, 'cift'],
  ] },
  { name: 'Helikopter', color: '#E57F45', look: 'pal', rows: [
    ['S70 H60', 'Black Hawk', 16.36, 19.76, 2], ['A139', 'AW139', 13.8, 16.66, 2], ['B429', 'Bell 429', 10.97, 12.7, 2], ['EC35 EC45', 'H135, H145', 10.2, 12.2, 1], ['AS50 AS55 EC30', 'Écureuil', 10.7, 12.94, 2],
  ] },
];
const CRAFTS = new Map<string, Craft>(PAGES.flatMap(({ look, rows }, page) => rows.flatMap(([codes, name, span, long, rare, own]) => { const list = codes.split(' '); const craft = { code: list[0], name, span, long, rare, look: own ?? look, page }; return list.map((c): [string, Craft] => [c, craft]); })));
/** Tabloda olmayan her tür: albümde en sonda durur */
const OTHER: Craft = { code: '', name: 'Bilinmeyen', span: 30, long: 32, rare: 3, look: 'dar', page: -1 };
/** Servisin yazdığı kodun çıkartması */
export const craftOf = (code: string): Craft => CRAFTS.get(code) ?? OTHER;
export const RARE = ['Her gün geçer', 'Sık geçer', 'Seyrek geçer', 'Nadir'];
/** Albümdeki yeri. Bilinmeyenin kendi kodu durur: tabloya girince çıkartması kendiliğinden bulunur */
export const slotOf = (code: string) => craftOf(code).code || code || '?';
/** Tablodakiler ve tanınmayan türlerin ilk otuzu */
const MOST = CRAFTS.size + 30;
/** Kadranda dokunulan uçağın türü albüme yapışır; aynı türün ilki kalır. Nereden nereye gittiği yazılmaz: yol bilgisi kopyalanamaz (ucaklar.ts), yönü uçağın kendi sinyalindendir */
export const catchPlane = ({ code, call, track }: Pick<Plane, 'code' | 'call' | 'track'>, now = Date.now()) => (s: State): State =>
  s.hangar.length >= MOST || s.hangar.some(x => slotOf(x.code) === slotOf(code)) ? s : { ...s, hangar: [...s.hangar, { code: slotOf(code), at: now, place: s.place.name, call, track }] };

type Dot = [x: number, y: number];
const line = (p: Dot[]) => `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
/** Sağdaki parça ve soldaki eşi. Eşi de aynı yönde döner: ters yönde çizilen, üst üste geldiği yeri deler */
const pair = (p: Dot[]) => line(p) + line(p.map(([x, y]): Dot => [-x, y]).reverse());
const slab = (x: number, y: number, w: number, h: number, r = w / 2) => { const q = Math.min(r, w / 2, h / 2); return `M${n(x - w / 2 + q)} ${n(y)}h${n(w - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(q)}v${n(h - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(q)}h${n(2 * q - w)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(-q)}v${n(2 * q - h)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(-q)}Z`; };
const twin = (x: number, y: number, w: number, h: number, r?: number) => slab(x, y, w, h, r) + slab(-x, y, w, h, r);
const ring = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`;

/** Üstten görünüşün parçaları, metre; ortası 0,0, burnu yukarıda. spin: dönen pervane, soluk durur */
type Parts = { wings: string; body: string; dark: string; glass: string; spin: string };
/** Gövde: burnu yuvarlak, kuyruğu incelir. w: eni, tail: incelmenin başladığı yer, boyun katı */
const hull = (w: number, long: number, nose = 1.5, tail = 0.3) => { const [q, a, b] = [w / 2, -long / 2, long / 2]; return `M0 ${n(a)}C${n(q * 0.7)} ${n(a)} ${n(q)} ${n(a + w * nose * 0.5)} ${n(q)} ${n(a + w * nose)}V${n(b - long * tail)}C${n(q)} ${n(b - long * tail * 0.45)} ${n(q * 0.3)} ${n(b - long * 0.03)} 0 ${n(b)}C${n(-q * 0.3)} ${n(b - long * 0.03)} ${n(-q)} ${n(b - long * tail * 0.45)} ${n(-q)} ${n(b - long * tail)}V${n(a + w * nose)}C${n(-q)} ${n(a + w * nose * 0.5)} ${n(-q * 0.7)} ${n(a)} 0 ${n(a)}Z`; };
/** Geriye açılı kanat. at: önünün gövdedeki yeri, chord: gövdedeki eni, tip: ucundaki eni (chord'un katı), sweep: açısı, kink: arka kenarın kırıldığı yer */
const wing = (half: number, x0: number, at: number, chord: number, tip: number, sweep: number, kink = 0.36): Dot[] => { const t = Math.tan((sweep * Math.PI) / 180); const end = at + (half - x0) * t; return [[x0, at], [half * 0.985, end], [half, end + chord * tip * 0.45], [half * 0.99, end + chord * tip], [half * kink, at + chord * (sweep > 12 ? 1 : 0.94)], [x0, at + chord]]; };

function partsOf({ code, span: b, long: L, look }: Craft): Parts {
  const [half, top, end] = [b / 2, -L / 2, L / 2];
  const p: Parts = { wings: '', body: '', dark: '', glass: '', spin: '' };
  if (look === 'pal') {
    // Boy, burnun önünde dönen palden kuyruk pervanesine kadardır: göbeği (o) ortanın önündedir
    const o = half - end;
    const [w, a] = [b * 0.17, o - b * 0.3];
    p.body = `M0 ${n(a)}C${n(w * 0.62)} ${n(a)} ${n(w * 0.62)} ${n(a + b * 0.16)} ${n(w * 0.6)} ${n(a + b * 0.3)}C${n(w * 0.5)} ${n(a + b * 0.44)} ${n(w * 0.16)} ${n(a + b * 0.46)} ${n(w * 0.13)} ${n(a + b * 0.56)}L${n(w * 0.1)} ${n(end - b * 0.05)}H${n(-w * 0.1)}L${n(-w * 0.13)} ${n(a + b * 0.56)}C${n(-w * 0.16)} ${n(a + b * 0.46)} ${n(-w * 0.5)} ${n(a + b * 0.44)} ${n(-w * 0.6)} ${n(a + b * 0.3)}C${n(-w * 0.62)} ${n(a + b * 0.16)} ${n(-w * 0.62)} ${n(a)} 0 ${n(a)}Z`;
    p.wings = pair([[0, end - b * 0.13], [b * 0.12, end - b * 0.12], [b * 0.12, end - b * 0.06], [0, end - b * 0.05]]) + slab(w * 0.3, end - b * 0.13, b * 0.022, b * 0.14);
    p.glass = `M${n(-w * 0.42)} ${n(a + b * 0.1)}C${n(-w * 0.36)} ${n(a + b * 0.03)} ${n(w * 0.36)} ${n(a + b * 0.03)} ${n(w * 0.42)} ${n(a + b * 0.1)}L${n(w * 0.34)} ${n(a + b * 0.13)}H${n(-w * 0.34)}Z`;
    const many = code === 'A139' ? 5 : code === 'AS50' ? 3 : 4;
    p.spin = Array.from({ length: many }, (_, i) => { const q = ((i + 0.35) / many) * 2 * Math.PI; const [c, s, t] = [Math.cos(q), Math.sin(q), b * 0.013]; return line([[s * t, o - c * t], [c * half + s * t, o + s * half - c * t], [c * half - s * t, o + s * half + c * t], [-s * t, o + c * t]]); }).join('') + ring(0, o, b * 0.035);
    return p;
  }
  const small = b < 24;
  if (look === 'tek' || look === 'cift' || look === 'dortlu') {
    const w = look === 'tek' ? b * 0.105 : look === 'dortlu' ? b * 0.115 : small ? b * 0.095 : b * 0.103;
    const at = top + L * (look === 'tek' ? 0.27 : look === 'dortlu' ? 0.33 : small ? 0.33 : 0.37);
    const chord = b * (look === 'tek' ? 0.142 : look === 'dortlu' ? 0.125 : small ? 0.125 : 0.1);
    const sweep = code === 'A400' ? 13 : 2;
    p.body = hull(w, L, look === 'tek' ? 1.1 : 1.35, 0.42);
    p.wings = pair(wing(half, w * 0.35, at, chord, look === 'tek' ? 0.74 : 0.46, sweep, look === 'tek' ? 0.5 : 0.42));
    // Kuyruk
    const [th, tc] = [b * (look === 'tek' ? 0.155 : 0.17), b * 0.075];
    p.wings += pair([[0, end - tc * 1.5], [th, end - tc * 1.15], [th, end - tc * 0.35], [0, end - tc * 0.2]]);
    p.dark = slab(0, end - L * 0.17, w * 0.13, L * 0.165, w * 0.06);
    const spots = look === 'tek' ? [] : look === 'cift' ? [0.3] : code === 'A400' ? [0.33, 0.61] : [0.25, 0.5];
    const size = b * (look === 'dortlu' ? 0.108 : 0.145);
    for (const q of spots) {
      const [x, h] = [half * q, chord * (look === 'dortlu' ? 1.15 : 1.6)];
      const y = at + (x - w * 0.35) * Math.tan((sweep * Math.PI) / 180) - h * 0.55;
      p.dark += twin(x, y, w * (look === 'dortlu' ? 0.3 : 0.42), h);
      p.spin += twin(x, y - b * 0.006, size, b * 0.014);
    }
    if (look === 'tek') p.spin = slab(0, top - b * 0.012, b * 0.17, b * 0.02);
    p.glass = `M${n(-w * 0.36)} ${n(top + w * (look === 'tek' ? 2.1 : 1.25))}Q0 ${n(top + w * (look === 'tek' ? 1.6 : 0.7))} ${n(w * 0.36)} ${n(top + w * (look === 'tek' ? 2.1 : 1.25))}L${n(w * 0.3)} ${n(top + w * (look === 'tek' ? 2.6 : 1.5))}H${n(-w * 0.3)}Z`;
    return p;
  }
  // Tepkili uçaklar
  const rear = look === 'arka' || look === 'uc';
  const w = look === 'dar' ? 3.9 * Math.min(1, b / 33) : look === 'dort' ? (code === 'K35R' ? 3.7 : b * (code === 'A388' ? 0.09 : code === 'C17' ? 0.125 : 0.097)) : rear ? (small || b < 31 ? Math.max(1.8, b * 0.093) : 3.35) : 5.8;
  const sweep = look === 'dar' ? 27 : rear ? (b < 17 ? 15 : 29) : code === 'A124' || code === 'IL76' || code === 'C17' ? 26 : 34;
  const at = top + L * (rear ? (code === 'MD82' || code === 'CRJ9' ? 0.44 : 0.4) : look === 'dort' ? 0.3 : 0.335);
  const chord = b * (look === 'dort' ? 0.2 : rear ? 0.175 : look === 'dar' ? 0.185 : 0.178);
  p.body = hull(w, L, 1.5, rear ? 0.34 : 0.32);
  p.wings = pair(wing(half, w * 0.38, at, chord, 0.24, sweep));
  // T kuyruk en arkadadır
  const high = rear || ['C17', 'IL76'].includes(code);
  const [th, tc] = [b * (rear ? 0.19 : 0.175), b * (rear ? 0.09 : 0.1)];
  const lean = Math.tan(((sweep + 3) * Math.PI) / 180);
  // Ucu kuyruğun gerisine taşmaz: boy gerçek kalsın
  const ta = Math.min(high ? end - tc * 1.25 : end - L * 0.145, end - th * lean - tc * 0.4);
  p.wings += pair([[0, ta], [th, ta + th * lean], [th, ta + th * lean + tc * 0.4], [0, ta + tc * 1.15]]);
  p.dark = slab(0, end - L * (high ? 0.15 : 0.19), Math.max(0.34, w * 0.1), L * (high ? 0.15 : 0.18), w * 0.05);
  // Yeni kuşak motorlar belirgin iridir: neo, MAX, A220, E2
  const big = /^(A2.N|A339|B3.M|BCS3|E195)$/.test(code) ? 1.18 : 1;
  const [ew, eh] = rear ? [w * 0.5, w * 1.35] : look === 'dort' ? [b * 0.046, b * 0.088] : look === 'dar' ? [b * 0.064 * big, b * 0.12 * big] : [b * 0.062 * big, b * 0.108 * big];
  if (rear) p.dark += twin(w * 0.5 + ew * 0.62, end - L * 0.33, ew, eh, ew * 0.42);
  else
    for (const q of look === 'dort' ? [0.36, 0.64] : [0.32]) {
      const x = half * q;
      p.dark += twin(x, at + (x - w * 0.38) * Math.tan((sweep * Math.PI) / 180) - eh * 0.7, ew, eh, ew * 0.42);
    }
  if (look === 'uc') p.dark += slab(0, end - L * 0.27, ew * 0.9, eh, ew * 0.42);
  // Radarı sırtında
  if (code === 'E737') p.dark += slab(0, -L * 0.02, 1.5, 10.5, 0.7);
  p.glass = `M${n(-w * 0.34)} ${n(top + w * 0.95)}Q0 ${n(top + w * 0.5)} ${n(w * 0.34)} ${n(top + w * 0.95)}L${n(w * 0.27)} ${n(top + w * 1.16)}Q0 ${n(top + w * 0.8)} ${n(-w * 0.27)} ${n(top + w * 1.16)}Z`;
  return p;
}

/** Beyaz kesim ve gölge için dört yandaki pay */
const EDGE = 4;
/** Nadir çıkartmanın kenarı */
const FOIL = ['#FFE7A3', '#F5B63F'];
/** Çıkartmanın resmi. k: metresi kaç birim; got: yapışmış mı, yoksa yeri gölge gibi boş durur; ink: boş yerin rengi */
export function sticker(craft: Craft, k: number, got: boolean, ink = '#FFFFFF'): { svg: string; w: number; h: number } {
  const p = partsOf(craft);
  const [w, h] = [craft.span * k + 2 * EDGE, craft.long * k + 2 * EDGE];
  // Boş yerde palleri de görünür, kesimine girmez
  const all = p.wings + p.body + p.dark + (got || craft.look !== 'pal' ? '' : p.spin);
  const at = `transform="translate(${n(w / 2)} ${n(h / 2)}) scale(${k.toFixed(4)})"`;
  const wrap = (inner: string) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}">${inner}</svg>`, w, h });
  if (!got) return wrap(`<g opacity="0.17"><path ${at} d="${all}" fill="${ink}"/></g>`);
  const color = PAGES[craft.page]?.color ?? '#8FA3AB';
  const dark = mix(color, '#0B1F26', 0.45);
  const rim = 5 / k;
  const foil = craft.rare > 2;
  const cut = (stroke: string, dy: number, o: number) => `<g opacity="${o}"><path transform="translate(${n(w / 2)} ${n(h / 2 + dy)}) scale(${k.toFixed(4)})" d="${all}" fill="${stroke}" stroke="${stroke}" stroke-width="${n(rim)}" stroke-linejoin="round"/></g>`;
  return wrap(
    `${foil ? `<defs><linearGradient id="yaldiz" gradientUnits="userSpaceOnUse" x1="${n(-craft.span / 2)}" y1="${n(-craft.long / 2)}" x2="${n(craft.span / 2)}" y2="${n(craft.long / 2)}"><stop offset="0" stop-color="${FOIL[0]}"/><stop offset="0.45" stop-color="${FOIL[1]}"/><stop offset="0.6" stop-color="#FFF6D8"/><stop offset="1" stop-color="${FOIL[1]}"/></linearGradient></defs>` : ''}` +
    `${cut('#04110F', 1.4, 0.3)}${cut(foil ? 'url(#yaldiz)' : '#FFFFFF', 0, 1)}` +
    `<g ${at}>${p.spin && craft.look !== 'pal' ? `<path d="${p.spin}" fill="${dark}" fill-opacity="0.55"/>` : ''}<path d="${p.wings}" fill="${color}"/><path d="${p.body}" fill="${mix(color, '#FFFFFF', 0.45)}"/><path d="${p.dark}" fill="${dark}"/><path d="${p.glass}" fill="#12303A"/>${craft.look === 'pal' ? `<path d="${p.spin}" fill="${dark}" stroke="#FFFFFF" stroke-width="${n(1.2 / k)}" stroke-linejoin="round"/><path d="${p.spin}" fill="${dark}"/>` : ''}</g>`,
  );
}
