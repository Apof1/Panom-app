import { artOf, plainOf, type Kind, type Pose } from './character';
import type { Bit } from './ogun';
import type { Pad } from './panels';
import { ART } from './pet-art';
import { rnd } from './scenes';
import { fromKey } from './store';
import { fill, n, text, widthOf } from './svg';

/** Uyuyan petin rüyası. art: petin resimlerinden biri; wide: eni, boyunun katı; day: rüyası görülen gün; lit: konser, ışıkları yanar */
export type Dream = { art: string; wide: number; say: string; day: string; lit: boolean };
type Sight = [word: string, ...arts: string[]];

/** Günün parçası rüyada hangi sözle ve resimle görünür. Baştaki ruya_ resmi daha çizilmediyse arkasındaki durur. Burada olmayan (harcama) rüyaya girmez */
function sightOf(bit: Bit, kind: Kind): Sight | undefined {
  const own = (pose: Pose, outfit = plainOf(kind)) => artOf(kind, pose, outfit);
  const plane = `arac_${kind}_ucak`;
  // Biletin yüzden ağırı konserdir (memoryOf)
  if (bit.kind === 'bilet') return bit.weight > 100 ? ['şarkı', 'ruya_sahne', own('dans', 'aksam')] : ['soru', 'ruya_sinav', 'esya_claude_topuz'];
  const seen: Partial<Record<Bit['kind'], Sight>> = {
    kart: ['gezi', `esya_${bit.id}`, plane], ozel: ['çikolata', 'esya_kedi_kar'], cizim: ['resim', 'ruya_boya', own('mektup')], ucus: ['tur', 'ruya_dron', plane],
    sarki: ['şarkı', own('dans')], damga: ['uçuş', plane], not: ['mektup', own('mektup')], is: ['taş', 'esya_yak_dag'], odak: ['sayfa', 'ruya_defter', 'esya_claude_kutuphane'],
    aliskanlik: ['yaprak', 'esya_claude_kimono'], foto: ['poz', 'ruya_kamera', own('sevin')], kalp: ['kalp', own('sevgi')], saklambac: ['oyun', 'ruya_oyun', own('sevin')],
    su: ['yudum', 'esya_kedi_uzay'], bolum: ['bölüm', 'ruya_televizyon', 'esya_claude_siber'], mektup: ['mektup', own('mektup')],
  };
  return seen[bit.kind];
}
/** Bir şey olmayan günün gecesinde sevdiklerinden biri, sırayla */
const LOVES: Record<Kind, Sight[]> = {
  claude: [['elmas', 'esya_claude_maden'], ['sayfa', 'esya_claude_topuz'], ['badem', 'esya_claude_yaz']],
  kedi: [['balık', 'esya_kedi_tekne'], ['yumak', 'esya_kedi_kabak'], ['çikolata', 'esya_kedi_kar']],
  yak: [['çimen', 'ev_yak'], ['simit', 'esya_yak_simit'], ['papirüs', 'esya_yak_kitaplik']],
};
const SIGH: Record<Kind, (word: string) => string> = { claude: w => `Zzz… bir ${w} daha…`, kedi: w => `Mırrr… ${w}…`, yak: w => `Hırrr… ${w}…` };

/** bits: günden akılda kalanlar, güzeli önde. Bu dosya onları kendisi toplamaz (dreamOf, ogun.ts): petin çizimi bütün günü içe aktarsa döngü olurdu */
export function dreamFrom(kind: Kind, bits: Bit[], day: string): Dream {
  const loves = LOVES[kind][Math.round(fromKey(day).getTime() / 86400000) % LOVES[kind].length];
  const bit = bits.find(b => sightOf(b, kind));
  const [word, ...arts] = (bit && sightOf(bit, kind)) ?? loves;
  const art = arts.find(a => a in ART) ?? loves[1];
  return { art, wide: /^(esya|arac|ev|ruya)_/.test(art) ? 1 : 0.8, say: SIGH[kind](word), day, lit: bit?.kind === 'bilet' && bit.weight > 100 };
}

const blob = (cx: number, cy: number, rx: number, ry: number, id: string) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#ruya_${id})"/>`;
const glow = (id: string, color: string, ...stops: [number, number][]) => `<radialGradient id="ruya_${id}">${stops.map(([at, alpha]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')}</radialGradient>`;
/** Sahne ışıkları: rengi ve petin ortasına göre yeri, bulutun boyunun katı */
const LIGHTS: [color: string, dx: number, dy: number, r: number][] = [['#FF7E63', -0.3, 0.36, 0.29], ['#3FBCD0', 0.3, 0.36, 0.29], ['#FFC24A', 0, 0.22, 0.32], ['#FFC24A', 0, 0.86, 0.34]];
const DEFS = `<defs>${glow('govde', '#F1F8FB', [0, 0.95], [0.5, 0.86], [0.76, 0.38], [1, 0])}${glow('golge', '#6F9BB2', [0, 0.8], [0.55, 0.5], [1, 0])}${glow('tepe', '#FFFFFF', [0, 1], [0.45, 0.7], [1, 0])}${LIGHTS.map(([color], i) => glow(`isik${i}`, color, [0, 0.9], [0.5, 0.5], [1, 0])).join('')}</defs>`;
/** Rüyanın bulutu: çizgisi yok, kenarı sönen lekelerden; altı gölgede, tepeleri aydınlık. lit: petin (ortası x) arkasında sisin içinde sahne ışıkları */
export function cloudOf(x: number, y: number, w: number, h: number, lit?: number): string {
  const many = Math.max(3, Math.round((w / h) * 1.5));
  const hills = Array.from({ length: many }, (_, i) => {
    const t = (i + 0.5) / many;
    const up = Math.sin(Math.PI * t);
    const r = h * (0.27 + 0.13 * up + 0.09 * rnd(i, 4));
    return [x + w * (0.1 + 0.8 * t), y + h * (0.6 - 0.2 * up - 0.06 * rnd(i, 7)), r];
  });
  const all = (dx: number, dy: number, k: number, id: string) => hills.map(([cx, cy, r]) => blob(cx + dx * r, cy + dy * r, r * k, r * k * 0.92, id)).join('');
  const floor = (dy: number, id: string) => [0.27, 0.5, 0.73].map(k => blob(x + w * k, y + h * (0.6 + dy), w * 0.3, h * 0.34, id)).join('');
  const lights = lit == null ? '' : LIGHTS.map(([, dx, dy, r], i) => blob(lit + dx * h, y + dy * h, r * h, r * h * (i === 3 ? 0.32 : 1), `isik${i}`)).join('');
  return DEFS + all(0, 0.3, 1.3, 'golge') + floor(0.1, 'golge') + all(0, 0, 1.28, 'govde') + floor(0, 'govde') + all(-0.18, -0.28, 0.72, 'tepe') + lights;
}

/**
 * Widget'ta rüya konuşma balonunun yerindedir: petin sözü solda, gördüğü sağda; yer boylamasına bolsa altlı üstlü. Sözün, saatin ve
 * dokunma yerlerinin üstüne yeni bir şey binmez. at: balonun yeri ve en çok boyu; head: petin başı, iki küçük leke oradan çıkar
 */
export function drawDream(p: Pad, d: Dream, at: { x: number; y: number; w: number; room: number }, beside: boolean, head: [number, number]) {
  const tall = !beside && at.room > 120;
  const h = tall ? 120 : Math.max(54, Math.min(94, at.room + 6));
  const side = h * (tall ? 0.48 : 0.68);
  const wide = side * d.wide;
  const f = fill(d.say, at.w - (tall ? 30 : wide + h * 0.34), h * (tall ? 0.25 : 0.72), beside ? 18 : tall ? 13 : 15, 9);
  const words = Math.max(...f.lines.map(l => widthOf(l, f.size)));
  const w = tall ? at.w - 8 : Math.min(at.w + 6, words + wide + h * 0.5);
  // Boylamasına bol yerde bulut petin başına yaklaşır
  const [x, y] = [beside ? at.x : at.x + (at.w - w) / 2, tall ? Math.max(at.y, head[1] - h - 22) : at.y - 2];
  const [cx, cy] = tall ? [x + w / 2, y + h * 0.36] : [x + w - h * 0.2 - wide / 2, y + h * 0.52];
  const to = beside ? [x + 4, y + h * 0.62] : [x + w * 0.62, y + h * 0.94];
  const far = Math.hypot(to[0] - head[0], to[1] - head[1]) > 12;
  p.put(cloudOf(x, y, w, h, d.lit ? cx : undefined), far ? [0.2, 0.66].map((k, i) => blob(head[0] + (to[0] - head[0]) * k, head[1] + (to[1] - head[1]) * k, 3.4 + i * 3, 3 + i * 2.6, 'govde')).join('') : '');
  // Altlı üstlüde sözün son satırı da bulutun dolu yerinde biter
  const top = (tall ? y + h * 0.84 : cy + (f.lines.length * f.size * 1.24) / 2) - f.lines.length * f.size * 1.24;
  f.lines.forEach((l, i) => p.put(text(l, tall ? cx : x + h * 0.18, top + f.size * (0.95 + i * 1.24), f.size, '#4A2A1C', tall ? { anchor: 'middle' } : {})));
  p.native('FLIP', cx - wide / 2, cy - side / 2, wide, side, { every: 3600000, frames: [{ art: d.art, sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: '' }] });
}
