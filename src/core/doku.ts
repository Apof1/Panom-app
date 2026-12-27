/**
 * Yeni APK'daki pet tek doku olarak bükülür (Pet.kt): duruşu Kotlin'de, canli.ts'teki live() ile satır satır aynı hesaplanır
 * (Canli.kt). Huy sayıları, resmin neresinin ne olduğu ve kuklanın parçaları buradan gider: Kotlin'de sayı yoktur, hepsi APK'sız değişir.
 * İki tarafın aynı duruşu verdiğine araclar/android/Doku.java bakar.
 */
import { LEN, MATE_LEN, MATE_MS, WHO } from './canli';
import type { Kind } from './character';
import { LEG_L, RIGS, SWAPS, WAVE } from './iskelet';
import { ART, CUT } from './pet-art';

/** WHO[kind] ve eş zamanlaması; numbers'ın sırası Canli.kt'deki N_ sabitleriyle aynı. acts ve len uzayabilir */
export function numbersOf(kind: Kind): { numbers: number[]; acts: number[]; len: number[] } {
  const c = WHO[kind];
  return { numbers: [c.breath, c.deep, c.sway, c.swayMs, c.shift, c.lean, c.blink, ...c.lid, c.twice, c.every, c.tail, c.wag, c.hop, c.bounce, c.pace, c.foot, MATE_MS, MATE_LEN], acts: c.acts, len: LEN };
}

/**
 * Resmin neresi ne, resmin katı olarak. feet: ayakların durduğu yer; waist: omurganın bükülmeye başladığı yer; neck: başın eğildiği yer;
 * head: yüzün ortası ve yarıçapları; chest: nefesin şişirdiği yer ve yarı boyu; eyes: göz bandı; par: baş dönerken yüzün saça göre kayması;
 * lag: arkadan gelip yaylanan yerler (saç, kulak, püskül), her biri x, y, yarıçaplar, ağırlık;
 * tail: kuyruğun kökü, ucu ve gövdeden ayrıldığı eğik çizgi (x, başladığı yükseklik, eğim); yalnız ayakta duran resimde
 */
type Shape = { feet: number; waist: number; neck: number; head: number[]; chest: number[]; eyes: number[]; par: number; lag: number[][]; tail?: number[] };
const SHAPE: Record<Kind, Shape> = {
  claude: { feet: 0.96, waist: 0.74, neck: 0.5, head: [0.5, 0.31, 0.3, 0.2], chest: [0.6, 0.07], eyes: [0.2, 0.42], par: 0.45, lag: [[0.25, 0.42, 0.1, 0.1, 1], [0.75, 0.42, 0.1, 0.1, 1], [0.5, 0.06, 0.16, 0.06, 0.5], [0.5, 0.8, 0.22, 0.04, 0.35]] },
  kedi: { feet: 0.96, waist: 0.72, neck: 0.52, head: [0.5, 0.33, 0.3, 0.19], chest: [0.68, 0.09], eyes: [0.25, 0.47], par: 0.35, lag: [[0.3, 0.13, 0.08, 0.07, 0.7], [0.7, 0.13, 0.08, 0.07, 0.7], [0.5, 0.6, 0.12, 0.04, 0.4]], tail: [0.745, 0.8, 0.86, 0.54, 0.699, 0.54, 0.267] },
  yak: { feet: 0.96, waist: 0.74, neck: 0.56, head: [0.5, 0.36, 0.33, 0.2], chest: [0.68, 0.09], eyes: [0.24, 0.48], par: 0.35, lag: [[0.5, 0.17, 0.2, 0.07, 0.9], [0.12, 0.3, 0.09, 0.08, 0.6], [0.88, 0.3, 0.09, 0.08, 0.6], [0.5, 0.84, 0.32, 0.05, 0.5]] },
};
/** Pet.kt'nin okuduğu sıra; kuyruk yalnız ayakta duran kedide */
export function shapeOf(kind: Kind, art: string): { shape: number[]; lag: number[]; tail: number[] } {
  const s = SHAPE[kind];
  return { shape: [s.feet, s.waist, s.neck, ...s.head, ...s.chest, ...s.eyes, s.par], lag: s.lag.flat(), tail: s.tail && art.endsWith('_dur') ? s.tail : [] };
}

/**
 * Kuklası olan resmin (iskelet.ts) parçaları, Pet.kt'nin okuduğu hâliyle; resimlerinden biri pakette yoksa tek doku olarak kalır.
 * bend: eklemin yumuşaklığı (genişliğin katı kadar uzakta tam döner), dirseğin eklemden uzaklığı ve dönüşten aldığı pay:
 * her parça kendi dokusu olduğu için kol menteşe gibi değil, omuzdan ve dirsekten yumuşakça bükülür
 */
// El sallayan kol omzundan az, dirseğinden çok döner: sallanan önkoldur
const SOFT: Record<string, number[]> = { kol_sag_selam: [0.03, 0.133, 0.8], kol: [0.035, 0.1, 0.22], bacak: [0.03, 0, 0], bas: [0.05, 0, 0], kuyruk: [0.04, 0.12, 0.45], pati: [0.03, 0.1, 0.3] };
/**
 * Kuklanın yerine geçen bütün resimler (SWAPS): live'ın yazdığı CODE, resim, ayak çizgisinden büyütme. more: bu resmin kolunun öteki
 * duruşları ya da öteki resimleri var (Who.more)
 */
export const swapsOf = (art: string) => (bonesOf(art) ? (SWAPS[art] ?? []).filter(x => x[1] in ART).map(([code, name, grow]) => ({ code, art: name, grow })) : []);
export const moreOf = (art: string) => !!bonesOf(art)?.some(b => b.show === WAVE) || swapsOf(art).length > 0;
/** Tepede arada ne kadar gezinir, genişliğinin katı. Bacakları ayrı çizilmemiş Claude (pijama) ayağını kaldıramaz: adımı kısadır, kaymaz */
export const roamOf = (art: string) => (art.startsWith('claude') && !bonesOf(art)?.some(b => b.turn === LEG_L) ? 0.2 : 0.35);
export function bonesOf(art: string) {
  const layer = `katman_${art.slice(0, -4)}_`;
  const rig = RIGS[art];
  if (!rig?.every(b => layer + b.part in ART && layer + b.part in CUT)) return undefined;
  return rig.map(b => ({ art: layer + b.part, wink: b.lid && `${layer}${b.part}_kirp` in ART ? `${layer}${b.part}_kirp` : '', cut: CUT[layer + b.part], joint: b.joint, range: b.range, turn: b.turn, way: b.way, show: b.show, lift: b.lift ?? -1, bend: SOFT[b.part] ?? SOFT[b.part.split('_')[0]] ?? [0, 0, 0] }));
}
