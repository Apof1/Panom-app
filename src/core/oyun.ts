/** Kurabiye yakalama oyunu: otuz saniye boyunca düşen kurabiyeler. Hepsi baştan bellidir, ekran yalnızca oynatır */
export const GAME_MS = 30000;
/** at: düşmeye başladığı an, x: yeri (0-1), ms: yere varma süresi. gold: üç sayılır */
export type Drop = { at: number; x: number; ms: number; gold: boolean };

/** Aynı sayıdan hep aynı oyun çıkar. Sona doğru sıklaşır ve hızlanır; sonuncusu süre bitmeden iner */
export function dropsOf(seed: number): Drop[] {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const drops: Drop[] = [];
  let [at, x] = [300, 0.5];
  for (;;) {
    const late = at / GAME_MS;
    const ms = 2700 - 1100 * late;
    if (at + ms > GAME_MS) return drops;
    // Bir öncekinden yetişilebilecek uzaklığa düşer
    x += (rnd() - 0.5) * 1.1;
    x = x < 0.08 ? 0.16 - x : x > 0.92 ? 1.84 - x : x;
    drops.push({ at, x: Math.min(0.92, Math.max(0.08, x)), ms, gold: rnd() < 0.12 });
    at += 820 - 380 * late;
  }
}
export function pointsOf(d: Pick<Drop, 'gold'>): number {
  'worklet';
  return d.gold ? 3 : 1;
}
/** Oyundan günde en çok bu kadar gerçek kurabiye gelir: yem asıl bardak su ve biten işle kazanılsın */
export const MOST_PRIZE = 2;
/** Bir ve iki kurabiyelik puan. Hepsi 55 kadar; yerinden kıpırdamayan 23 kadar toplar */
export const PRIZES = [35, 48];
/** won: bugün oyundan kazanılmış olan */
export const prizeOf = (score: number, won: number) => Math.max(0, Math.min(MOST_PRIZE - won, PRIZES.filter(x => score >= x).length));
