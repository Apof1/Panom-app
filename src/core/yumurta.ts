import { flowersOf } from './cicek';
import { motionOf, type Motion } from './character';
import { dayKey, fromKey, type State } from './store';
import { n } from './svg';

/**
 * İkinizin yumurtası: bağlıyken iki telefonda da durur, her gün biraz değişir, yılbaşı gecesi ikisinde aynı anda çatlar.
 * Telefonlar bunun için birbirine hiçbir şey göndermez, yalnız güne bakar: arkadaşının Panom'u eskiyse onda yumurta görünmez, başka bir şey değişmez.
 */
export const HATCH = new Date(2027, 0, 1).getTime();
/** left: çatlamasına kalan gece; 0: bugün çatladı, eksi: çıkalı beri geçen gün. dots: aralıkta birbirinize gönderdikleriniz, her biri kabukta bir benek */
export type Egg = { left: number; dots: number };
export const eggOf = (s: State, now: number): Egg | null =>
  s.pair.stage === 'bagli' ? { left: Math.round((HATCH - fromKey(dayKey(now)).getTime()) / 86400000), dots: flowersOf(s.pair.garden).find(x => x.month === '2026-12')?.drops ?? 0 } : null;
/** İçinden çıkanın adı. Çatlayana kadar ekranda hiçbir yerde yazmaz */
const NAME = 'Boncuk';
/** Başlığı ve büyük yazısı */
export function eggWords({ left }: Egg): [title: string, big: string] {
  if (left > 0) return ['Yumurta', left > 1 ? `${left} gün` : 'Bu gece'];
  return [NAME, left ? `${-left} günlük` : 'Hoş geldin'];
}

// ---- Çizimi, 100x124 kutuda, ayağı altta ortada
const SHELL = 'M50 6C72 6 92 46 92 76A42 42 0 0 1 8 76C8 46 28 6 50 6Z';
/** Çatlağın köşeleri, soldan sağa */
const CRACK: [number, number][] = [[2, 50], [18, 44], [30, 55], [43, 43], [56, 56], [69, 44], [82, 54], [98, 46]];
const line = (list: [number, number][]) => list.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
const PAINT = ['#E9705A', '#5FC9B8', '#FFC94D', '#6FAF7A', '#F2A65A', '#6FB7D9'];
/** Fırçayla kondurulmuş benekler: sıraları ve yerleri değişmez, yenisi eskisinin yanına gelir */
const dotted = (count: number) =>
  Array.from({ length: Math.min(count, 34) }, (_, i) => {
    const [r, a] = [35 * Math.sqrt((i + 2.2) / 36), i * 2.4 + 0.7];
    return `<ellipse transform="translate(${n(50 + r * Math.cos(a))} ${n(74 + r * 1.22 * Math.sin(a))}) rotate(${(i * 47) % 180})" rx="${n(5.4 - (i % 3) * 0.8)}" ry="${n(4.2 - (i % 2) * 0.7)}" fill="${PAINT[i % PAINT.length]}" fill-opacity="0.92"/>`;
  }).join('');
const FILL = '<radialGradient id="kabuk" cx="0.36" cy="0.26" r="0.85"><stop offset="0" stop-color="#FFFDF6"/><stop offset="0.55" stop-color="#F4E8D2"/><stop offset="1" stop-color="#C9AE88"/></radialGradient>';
const NEST = ['M8 108C22 124 78 124 92 108', 'M4 112C24 130 76 128 96 111', 'M12 116C34 126 66 127 90 115', 'M6 109L20 121M94 109L79 121M34 124L44 116M66 124L57 116'].map((d, i) => `<path d="${d}" fill="none" stroke="${['#B98B56', '#D9B27C', '#9A7143', '#E6C795'][i]}" stroke-width="${[7, 6, 5, 3.4][i]}" stroke-linecap="round"/>`).join('');
/** blink: aralıktan bakan gözler kapalı */
export function eggArt({ left, dots }: Egg, blink = false): string {
  const light = Math.max(0, Math.min(0.62, (6 - left) * 0.13));
  const spots = dotted(dots);
  const whole = `<path d="${SHELL}" fill="url(#kabuk)"/>${spots}${light ? `<path d="${SHELL}" fill="url(#ici)"/>` : ''}`;
  const lines = left === 3 ? line(CRACK.slice(4)) + 'M69 44L66 33' : left === 2 ? line(CRACK) + 'M30 55L26 66M69 44L66 31M43 43L46 32' : '';
  const eye = (x: number) => (blink ? `<path d="M${x - 7} 47Q${x} 52 ${x + 7} 47" fill="none" stroke="#F2B233" stroke-width="2.4" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="47" rx="8.4" ry="8.8" fill="#F2B233"/><ellipse cx="${x}" cy="47.4" rx="4.6" ry="6.8" fill="#14100C"/><circle cx="${x + 2.6}" cy="43.8" r="2.1" fill="#FFFFFF"/>`);
  const [up, down] = [`${line(CRACK)}V-20H2Z`, `${line(CRACK)}V140H2Z`];
  // Son gün: kapağı aralanır, karanlıktan iki göz bakar
  const body = left > 1 ? `${whole}${lines && `<clipPath id="kab"><path d="${SHELL}"/></clipPath><path clip-path="url(#kab)" d="${lines}" fill="none" stroke="#5A3D24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`}` : `<clipPath id="alt"><path d="${down}"/></clipPath><clipPath id="ust"><path d="${up}"/></clipPath><path d="M15 62C17 34 34 24 50 24S83 34 85 62Z" fill="#14100C"/>${eye(35)}${eye(63)}<g transform="translate(0 7)"><g clip-path="url(#alt)">${whole}</g></g><g transform="translate(-3 -17) rotate(-7 50 40)"><g clip-path="url(#ust)">${whole}</g></g>`;
  const tilt = [0, 0, -3, 5, -6][left] ?? 0;
  return `<defs>${FILL}<radialGradient id="ici" cx="0.5" cy="0.62" r="0.5"><stop offset="0" stop-color="#FFC257" stop-opacity="${n(light)}"/><stop offset="1" stop-color="#FFC257" stop-opacity="0"/></radialGradient><radialGradient id="isi" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFD58A" stop-opacity="${n(light * 0.8)}"/><stop offset="1" stop-color="#FFD58A" stop-opacity="0"/></radialGradient></defs>${light ? '<circle cx="50" cy="70" r="70" fill="url(#isi)"/>' : ''}<g transform="rotate(${tilt} 50 118)">${body}</g>${NEST}`;
}
/** Çatladığı gün kırık kabuğun içinde, sonra yanınızda; gece uyur. Pet resimleriyle aynı kutudadır */
export function littleOf({ left, dots }: Egg, now: number): Motion {
  const hour = new Date(now).getHours();
  if (left) return motionOf('kedi', hour >= 23 || hour < 8 ? 'uyu' : 'dur', hour >= 23 || hour < 8 ? 'sade' : 'atki');
  const shell = `<defs>${FILL}<clipPath id="alt"><path transform="translate(0 14)" d="${line(CRACK)}V140H2Z"/></clipPath></defs><g transform="translate(33 82) scale(1.54)"><g clip-path="url(#alt)"><path d="${SHELL}" fill="url(#kabuk)"/>${dotted(dots)}</g>${NEST}</g>`;
  return { every: 2400, frames: ['kedi_atki_sevin', 'kedi_atki_dur'].map(art => ({ art, sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: shell })) };
}
