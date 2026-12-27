/**
 * Petlerin görünüşü. Her poz tek bir 3D resimdir (assets/pet, araclar/pet-uret.mjs ile üretildi);
 * nefes, zıplama ve sallanma o resmi kare kare esnetip döndürerek yapılır. Ana ekranda kareleri Android'in
 * ViewFlipper'ı, uygulamada src/ui/pet.tsx oynatır. Yeni poz ve kıyafet APK istemez, resimleriyle birlikte güncellemeyle gelir.
 */
import { ART } from './pet-art';
import { n } from './svg';

export const KINDS = ['claude', 'kedi', 'yak'] as const;
export type Kind = (typeof KINDS)[number];
/** Kullanıcı değiştirmediyse adları */
export const NAMES: Record<Kind, string> = { claude: 'Claude', kedi: 'Piksel', yak: 'Ironing' };
export const POSES = ['dur', 'uyu', 'ye', 'ic', 'sevin', 'sevgi', 'oku', 'dans', 'semsiye', 'ac', 'mektup', 'yorgun', 'gezi'] as const;
export type Pose = (typeof POSES)[number];
export type Outfit = string;
/** Dolap. İlk günden olanlar own; gerisini gezilerden getirir (trips.ts, gift) */
export const OUTFITS: Record<Kind, { id: Outfit; name: string; own?: true }[]> = {
  claude: [
    { id: 'hirka', name: 'Örgü hırka', own: true },
    { id: 'pijama', name: 'Pijama', own: true },
    { id: 'topuz', name: 'Kütüphane' },
    { id: 'kis', name: 'Kışlık' },
    { id: 'yaz', name: 'Yazlık' },
    { id: 'sorf', name: 'Sörfçü' },
    { id: 'ankara', name: 'Ankara paltosu' },
    { id: 'macera', name: 'Maceracı' },
    { id: 'aksam', name: 'Gece elbisesi' },
    { id: 'siber', name: 'Siberpunk' },
    { id: 'cadi', name: 'Cadı' },
    { id: 'uzay', name: 'Astronot' },
    { id: 'kimono', name: 'Kimono' },
  ],
  kedi: [
    { id: 'sade', name: 'Papyon', own: true },
    { id: 'atki', name: 'Örgü atkı' },
    { id: 'denizci', name: 'Denizci' },
    { id: 'gozluk', name: 'Kütüphaneci' },
    { id: 'pelerin', name: 'Kral pelerini' },
    { id: 'cadi', name: 'Cadı şapkası' },
    { id: 'uzay', name: 'Astronot' },
  ],
  yak: [
    { id: 'sade', name: 'Kendi yünü', own: true },
    { id: 'dagci', name: 'Dağcı' },
    { id: 'plaj', name: 'Plaj takımı' },
    { id: 'simitci', name: 'Simitçi' },
    { id: 'profesor', name: 'Profesör' },
    { id: 'tac', name: 'Papatya tacı' },
    { id: 'uzay', name: 'Astronot' },
  ],
};
/** Özel bir neden yoksa giydiği */
export const plainOf = (kind: Kind): Outfit => OUTFITS[kind][0].id;
export const outfitName = (kind: Kind, id: Outfit) => OUTFITS[kind].find(o => o.id === id)?.name ?? '';

/** Resimlerin en boy oranı; ayaklar alttan yüzde 4 yukarıda */
export const [PET_W, PET_H] = [220, 275];

/** art: ART'taki ad. sx, sy ayaktan ölçek; turn ayak çevresinde derece; dx, dy genişlik ve yüksekliğin katı. over: üstüne çizilen, yoksa boş */
export type Frame = { art: string; /** Hazır çizilmiş duruşun dosyası (poz.ts): varsa art yerine o gösterilir */ file?: string; sx: number; sy: number; turn: number; dx: number; dy: number; over: string };
export type Motion = { every: number; frames: Frame[] };
/**
 * Ana ekranda oynayan petin vuruşu, milisaniye. Duran ana ekran saniyede yedi kareyi geçmez, bütün widget'ların kareleri toplanır
 * (test.ts, “ana ekranın yükü”): kare azdır, o yüzden her biri öncekinden görülecek kadar ayrıdır
 */
export const BEAT = 450;
/** Yan yana aynı kare boşuna çizimdir, düşer. Sıra döner: son kare de ilkinden ayrıdır */
export const apart = <T>(list: T[]): T[] => (list.length < 2 ? list : list.filter((x, i) => x !== list[(i + 1) % list.length]));

// ---- Petin çevresinde uçuşanlar
const at = (x: number, y: number, k: number, inner: string) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${inner}</g>`;
const heart = (x: number, y: number, k: number, o: number) => at(x, y, k, `<path d="M0 7C-11 -1 -8 -10 -3 -10C-1 -10 0 -8 0 -6.6C0 -8 1 -10 3 -10C8 -10 11 -1 0 7Z" fill="#F0566E" fill-opacity="${n(o)}"/>`);
const note = (x: number, y: number, o: number) => at(x, y, 1.15, `<g fill="#FFD58A" fill-opacity="${n(o)}"><ellipse cx="0" cy="8" rx="4.4" ry="3.4"/><path d="M3 8L3 -8L11 -5L11 -1L5 -3.4L5 8Z"/></g>`);
const zed = (x: number, y: number, k: number) => at(x, y, k, '<path d="M-5 -5L5 -5L-5 5L5 5" fill="none" stroke="#F2F7FA" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>');
const spark = (x: number, y: number, k: number) => at(x, y, k, '<path d="M0 -10Q1.5 -1.5 10 0Q1.5 1.5 0 10Q-1.5 1.5 -10 0Q-1.5 -1.5 0 -10Z" fill="#FFE08A"/>');
export const cookie = '<circle r="9" fill="#D2924C"/><circle cx="-3" cy="-3" r="1.6" fill="#5A3420"/><circle cx="3.4" cy="1" r="1.6" fill="#5A3420"/><circle cx="-2" cy="4" r="1.3" fill="#5A3420"/>';

/** i: kaçıncı adım, 0-3 */
function around(pose: Pose, i: number): string {
  const up = (k: number) => ((i + k) % 4) / 4;
  if (pose === 'sevgi') return heart(26, 96 - up(0) * 34, 1.2, 1 - up(0) * 0.7) + heart(196, 112 - up(2) * 34, 1.5, 1 - up(2) * 0.7) + heart(182, 48 - up(1) * 26, 0.9, 1 - up(1) * 0.7);
  if (pose === 'dans') return note(24, 104 - up(0) * 30, 1 - up(0) * 0.7) + note(192, 84 - up(2) * 30, 1 - up(2) * 0.7);
  if (pose === 'uyu') return [0, 1, 2].map(j => (i > j ? zed(170 + j * 14, 62 - j * 19, 0.95 + j * 0.3) : '')).join('');
  if (pose === 'sevin') return i % 2 ? spark(20, 78, 1.2) + spark(204, 52, 0.8) : spark(30, 46, 0.8) + spark(200, 96, 1.2);
  if (pose === 'ac') return `<circle cx="178" cy="62" r="3" fill="#FFFFFF"/><circle cx="186" cy="51" r="4.6" fill="#FFFFFF"/><ellipse cx="198" cy="${i % 2 ? 27 : 29}" rx="20" ry="17" fill="#FFFFFF"/>${at(198, i % 2 ? 27 : 29, 1, cookie)}`;
  if (pose === 'semsiye') return [0, 1, 2, 3, 4, 5].map(j => { const [x, y] = [[8, 214, 20, 204, 4, 212][j], 96 + ((j * 53 + i * 38) % 160)]; return `<path d="M${x} ${y}L${x - 2} ${y + 11}" stroke="#CFE8F3" stroke-width="2.2" stroke-linecap="round" stroke-opacity="0.85"/>`; }).join('');
  return '';
}

const alone = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -13 26 26">${inner}</svg>`;
/** Uygulamada kare kare değil tek tek oynayan parça. how: yükselip söner, parlar, yağar, salınır; x, y: 220×275 içinde yeri; k: boyu, 26 birimin katı */
export type Bit = { svg: string; how: 'yuksel' | 'parla' | 'yag' | 'salin'; x: number; y: number; k: number };
export function bitsOf(pose: Pose): Bit[] {
  const bit = (how: Bit['how'], inner: string, x: number, y: number, k = 1): Bit => ({ svg: alone(inner), how, x, y, k });
  if (pose === 'sevgi') return [bit('yuksel', heart(0, 0, 1, 1), 26, 96, 1.2), bit('yuksel', heart(0, 0, 1, 1), 196, 112, 1.5), bit('yuksel', heart(0, 0, 1, 1), 182, 48, 0.9)];
  if (pose === 'dans') return [bit('yuksel', note(0, 0, 1), 24, 104), bit('yuksel', note(0, 0, 1), 192, 84)];
  if (pose === 'uyu') return [0, 1, 2].map(j => bit('yuksel', zed(0, 0, 1.6), 170 + j * 14, 62 - j * 19, 0.6 + j * 0.2));
  if (pose === 'sevin') return [bit('parla', spark(0, 0, 1.2), 20, 78, 1.2), bit('parla', spark(0, 0, 1.2), 200, 96, 1.2), bit('parla', spark(0, 0, 1.2), 30, 46, 0.8), bit('parla', spark(0, 0, 1.2), 204, 52, 0.8)];
  if (pose === 'ac') return [{ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="170 4 52 66">${around('ac', 0)}</svg>`, how: 'salin', x: 196, y: 37, k: 2 }];
  if (pose === 'semsiye') return [8, 214, 20, 204, 4, 212].map((x, j) => bit('yag', '<path d="M1 -6L-1 6" stroke="#CFE8F3" stroke-width="2.2" stroke-linecap="round" stroke-opacity="0.85"/>', x, 96 + ((j * 53) % 60)));
  return [];
}

/** Pozun resmi. Özel kıyafetlerde her poz çizilmedi: olmayan, aynı kıyafetle ayakta durur. Uyurken üstünü değiştirir */
export function artOf(kind: Kind, pose: Pose, outfit: Outfit): string {
  // Kendi köşesi: pet yokken orada duranlar
  if (pose === 'gezi') return `ev_${kind}`;
  if (pose === 'uyu') return kind === 'claude' ? 'claude_pijama_uyu' : `${kind}_uyu`;
  const worn = outfit === 'sade' ? kind : `${kind}_${outfit}`;
  return [`${worn}_${pose}`, `${worn}_dur`].find(a => a in ART) ?? (kind === 'claude' ? `claude_hirka_${pose}` : `${kind}_${pose}`);
}

/** act: az önce okşandı ya da beslendi, bir dakika sık karelerle oynar (ACT_MS). Saatlerce süren hâllerde aynı hareket BEAT ile gelir */
export function motionOf(kind: Kind, pose: Pose, outfit: Outfit, act = false): Motion {
  const art = artOf(kind, pose, outfit);
  const standing = art.endsWith('_dur');
  const every = (brisk: number) => (act ? brisk : BEAT);
  const f = (part: Partial<Frame>, i = 0): Frame => ({ art, sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: around(pose, i), ...part });
  /** Nefes: ayaklar yerinde, boy yüzde bir uzar; d: 0 boş, 2 dolu */
  const breathe = (d: number, k = 0.006) => ({ sy: 1 + d * k, sx: 1 - d * k * 0.4 });
  if (pose === 'gezi') return { every: 60000, frames: [f({})] };
  if (pose === 'sevin') {
    const hop = [f({ sy: 0.96, sx: 1.03 }), f({ dy: -0.02, sy: 1.02 }, 1), f({ dy: -0.035 }, 1), f({ dy: -0.02 }, 2), f({ sy: 0.97, sx: 1.02 }, 2), f({}, 3)];
    return { every: every(130), frames: act ? hop : hop.filter((_, i) => ![1, 3].includes(i)) };
  }
  // Kolu havada duran resim dönmez: tempoyu boyu tutar
  if (pose === 'dans') return { every: BEAT, frames: [0, 1, 0, 1].map((d, i) => f({ sy: 1 - d * 0.018, sx: 1 + d * 0.01 }, i)) };
  if (pose === 'ye') return { every: every(200), frames: [0, 1, 0, 1, 0, 0.5].map((d, i) => f({ sy: 1 - d * 0.012, sx: 1 + d * 0.008 }, i)) };
  if (pose === 'sevgi') return { every: every(260), frames: [-1.5, 0, 1.5, 0].map((turn, i) => f({ turn }, i)) };
  if (pose === 'uyu') return { every: 600, frames: [0, 1, 2, 1].map((d, i) => f({ sy: 1 + d * 0.006 }, i)) };
  if (pose === 'yorgun') return { every: 600, frames: [0, 0.8, 1.6, 0.8].map((turn, i) => f({ turn, sy: 1 - i * 0.003 }, i)) };
  // Göz kırpma yalnızca ayakta duran resimlerin eşi olduğunda
  const blink = `${art}_kirp`;
  if (!standing || !(blink in ART)) return { every: every(240), frames: [0, 1, 2, 1].map((d, i) => f(breathe(d), i)) };
  // Nefesler arasında kırpar; huyu hızından ve ne sıklıkta kırptığından belli olur
  const { every: beat, deep, shut } = IDLE[kind];
  return { every: beat, frames: apart(shut.flatMap(way => [0, 1, 2, 1, 0, ...Array.from({ length: way }, () => [-1, 0]).flat()])).map(d => (d < 0 ? { ...f({}), art: blink } : f(breathe(d, deep)))) };
}
/** Ayakta dururken ana ekrandaki tempo. deep: nefesin derinliği; shut: her nefesten sonra kaç kez kırpar */
const IDLE: Record<Kind, { every: number; deep: number; shut: number[] }> = {
  claude: { every: 340, deep: 0.006, shut: [1, 0, 2, 1, 0] },
  kedi: { every: 400, deep: 0.005, shut: [0, 1, 0, 0, 1] },
  yak: { every: 320, deep: 0.009, shut: [2, 1, 0, 2, 1, 1] },
};

/** Yürüyüş: iki yana sallanan aynı resim, her kare bir adımdır. xs ve ys gidilen yol; uçlarda durup göz kırpar */
export function walkOf(kind: Kind, outfit: Outfit, xs: number[], ys: number[]): { every: number; frames: (Frame & { x: number; y: number })[] } {
  const art = artOf(kind, 'dur', outfit);
  const blink = `${art}_kirp`;
  const f = (i: number, part: Partial<Frame>) => ({ art, sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: '', x: xs[i], y: ys[i], ...part });
  const rest = (i: number) => [f(i, {}), f(i, { sy: 1.01 }), f(i, {}), f(i, blink in ART ? { art: blink } : { sy: 1.02 }), f(i, {}), f(i, { sy: 1.01 })];
  const go = (sx: number) => xs.map((_, i) => f(sx > 0 ? i : xs.length - 1 - i, { sx, turn: i % 2 ? 3.5 : -3.5 }));
  return { every: BEAT, frames: [...go(1), ...rest(xs.length - 1), ...go(-1), ...rest(0)] };
}
