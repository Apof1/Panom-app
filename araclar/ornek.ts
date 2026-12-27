import type { Weather } from '../src/core/weather';

/** Uydurma hava verisi. HAVA=63,8 ile çalışan araçta ilk dört saatin kodu ve derecesi budur: 63 yağmur, 73 kar, 45 sis, 0,-6 ayaz (cam-hava.ts) */
function yer(now: number, base: number): Weather {
  const asked = process.env.HAVA && process.env.HAVA.split(',').map(Number);
  const hour = Math.floor(now / 3600000) * 3600000;
  const code = [2, 2, 3, 61, 63, 3, 1, 0];
  return {
    got: now,
    hours: Array.from({ length: 48 }, (_, i) => {
      const at = hour + i * 3600000;
      const h = new Date(at).getHours();
      return { at, temp: base + Math.round(4 * Math.sin(((h - 9) / 24) * 2 * Math.PI)), code: code[i % 8], day: h >= 8 && h < 18, wind: 3 + (i % 7), w80: 4.6 + (i % 7) * 1.4, w120: 5.5 + (i % 7) * 1.6, gust: 5 + (i % 9), dir: 215, sight: i % 5 ? 18 : 4, rain: (i * 7) % 40, low: 5, mid: 35, high: 60, ...(asked && i < 4 && { code: asked[0], temp: asked[1] }) };
    }),
    days: Array.from({ length: 7 }, (_, i) => ({ at: hour + i * 86400000, hi: base + 4 + (i % 3), lo: base - 5 + (i % 2), code: code[i] })),
  };
}
export const hava = (now: number): Weather => yer(now, 5);
