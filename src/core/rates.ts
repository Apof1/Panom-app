import { get } from './weather';

/** Eskiden yeniye günlük değerler, TL */
export type Rates = { got: number; usd: number[]; eur: number[]; gold: number[] };

const OUNCE = 31.1034768;

/** USD karşılığı satırlardan dolar, euro ve gram altını TL olarak çıkarır */
export function fromRows(rows: { date: string; quote: string; rate: number }[], now: number): Rates {
  const days = new Map<string, Record<string, number>>();
  for (const r of rows) days.set(r.date, { ...days.get(r.date), [r.quote]: r.rate });
  const whole = [...days.keys()].sort().map(d => days.get(d)!).filter(d => d.TRY && d.EUR && d.XAU);
  if (!whole.length) throw new Error('Kur alınamadı');
  // Altın 1 doların kaç ons ettiği olarak gelir (0,0002); servis bir gün ons fiyatı verirse de çalışır
  const ounce = (x: number) => (x < 1 ? 1 / x : x);
  return { got: now, usd: whole.map(d => d.TRY), eur: whole.map(d => d.TRY / d.EUR), gold: whole.map(d => (ounce(d.XAU) / OUNCE) * d.TRY) };
}

export async function fetchRates(now = Date.now()): Promise<Rates> {
  const from = new Date(now - 21 * 86400000).toISOString().slice(0, 10);
  return fromRows(await get(`https://api.frankfurter.dev/v2/rates?base=USD&quotes=TRY,EUR,XAU&from=${from}`), now);
}

export const lira = (v: number) => {
  const [a, b] = v.toFixed(v >= 1000 ? 0 : 2).split('.');
  return a.replace(/\B(?=(\d{3})+$)/g, '.') + (b ? ',' + b : '');
};
