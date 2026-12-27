import { useRef, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/**
 * Sayfanın vuruşu, ms. Duran sayfada kendi başına oynayanlar (bulut, yağış, gezi haritası, uyuyanın Z'leri ve rüyası) yalnız bu anda adım atar:
 * ayrı her adım sayfaya ayrı bir çizimdir, aynı anda atılanlar tek çizimdir. Yağış ve harita her vuruşta, ötekiler çift vuruşlarda oynar.
 * Durmadan oynayan, adımını paylaşılan değere yazar, React'e uğramaz: telefonda her React çizimi 10-20 ms JavaScript, Hava'da bir de fazladan çizimdi.
 */
export const PULSE = 120;

let beat = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const hearers = new Set<(beat: number) => void>();
/** Vuruşları sayısıyla dinler; dinleyen kalmayınca saat durur. Verilen, dinlemeyi bırakır */
export function hear(fn: (beat: number) => void): () => void {
  hearers.add(fn);
  timer ??= setInterval(() => {
    // Arkada bir widget işi sürerken saatler işler, görünmeyen sayfa çizilmesin
    if (AppState.currentState === 'background') return;
    beat++;
    hearers.forEach(x => x(beat));
  }, PULSE);
  return () => {
    hearers.delete(fn);
    if (hearers.size) return;
    clearInterval(timer);
    timer = undefined;
  };
}
const deaf = () => () => {};
/** React'in çizdiği (gezi haritası): pick, vuruşun anından (ms) çizilecek değer; ancak değişince yeniden çizilir. on değilken son değerinde durur, hiç oynamadıysa ilkinde */
export function useBeat<T extends number | string>(on: boolean, pick: (ms: number) => T): T {
  const last = useRef<T>(undefined);
  return useSyncExternalStore(on ? hear : deaf, () => (on ? (last.current = pick(beat * PULSE)) : (last.current ??= pick(0))));
}

type Step = Partial<Record<'sx' | 'sy' | 'turn' | 'dx' | 'dy' | 'x' | 'y', number>>;
/** Karelerin q anındaki hâli, iki kare arasındaysa arası: kareler ana ekran için seyrektir. Turu biten başa, dönen pet öbür yana atlar */
export function between(frames: Step[], q: number) {
  const i = Math.floor(q) % frames.length;
  const [now, next] = [frames[i], frames[(i + 1) % frames.length]];
  const at = (k: keyof Step, rest = 0) => {
    const [a, b] = [now?.[k] ?? rest, next?.[k] ?? rest];
    return Math.abs(b - a) > (k === 'sx' ? 1 : 40) ? a : a + (b - a) * (q % 1);
  };
  return { i, at };
}
