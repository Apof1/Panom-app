import Panom from '../../modules/panom-yerel';
import { fallOf, hillsAt, horizon, rnd } from './scenes';
import { moonAngle, moonSeen, sunSeen } from './sky';
import type { State } from './store';
import { mix, n } from './svg';
import { PHONE, themeOf } from './themes';
import { nowOf } from './weather';

type Air = [top: string, mid: string, low: string];
/**
 * Güneşin yüksekliğine göre gök: tepesi, ortası, ufku. Ufuk'unkinden derindir, üstünde beyaz simge adları durur.
 * Alacada maviden turuncuya gri yeşilden geçilir: doğrudan geçişin arası mordur.
 */
const CLEAR: [alt: number, ...Air][] = [
  [-16, '#11263C', '#19405A', '#35697A'],
  [-8, '#17354F', '#36596E', '#9C7866'],
  [-2, '#234A69', '#5A7E89', '#CC7F58'],
  [5, '#286080', '#578C9E', '#C4936A'],
  [14, '#206591', '#4284A4', '#73A9B0'],
  [40, '#1C6493', '#3B86AA', '#67A6B7'],
];
/** Kapalı, sisli ve yağışlı gök */
const GRAY: typeof CLEAR = [
  [-16, '#1F303C', '#2C4452', '#4A626B'],
  [-6, '#2A3F4C', '#465E6A', '#6F7E81'],
  [6, '#425D6C', '#617C87', '#83969B'],
  [40, '#486779', '#678591', '#889DA3'],
];
function airOf(gray: boolean, alt: number): Air {
  const table = gray ? GRAY : CLEAR;
  const at = Math.max(table[0][0], Math.min(table[table.length - 1][0], alt));
  const i = Math.max(1, table.findIndex(x => x[0] >= at));
  const [[from, ...a], [to, ...b]] = [table[i - 1], table[i]];
  return a.map((c, j) => mix(c, b[j], (at - from) / (to - from))) as Air;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Kısa kenar bu kadar birimdir: telefonda bir birim bir buçuk dp */
const SHORT = 262;

/**
 * O anki gök, duvar kâğıdı boyunda (piksel). key: gök gözle görülür değişince değişir. colors: Panom'un “Duvar kâğıdı” temasının giydiği
 * üç renk; yalnızca günün hâli dönünce değişir (gündüz, alaca, gece, kapalı): her değişiklikte o temadaki widget'lar baştan çizilir.
 * Telefona söylenmezler (Paper.kt): paletini duvar kâğıdından alan telefonda her değişiklik açık uygulamaları baştan başlatırdı.
 */
export function paperAt(s: State, now: number, width: number, height: number): { key: string; colors: string; draw: () => string } {
  const { lat, lon } = s.place;
  const code = nowOf(s.weather, now)?.code ?? 0;
  const [gray, falls] = [code >= 3, fallOf(code)];
  const [snow, foggy] = [falls === 'Kar', code >= 45 && code <= 48];
  const [sun, luna] = [sunSeen(now, lat, lon), moonSeen(now, lat, lon)];
  const night = clamp((-2 - sun.alt) / 9, 0, 1);
  // Rengini duvar kâğıdından alan tema kendi kendini beslemesin
  const theme = s.theme.startsWith(PHONE) ? '' : s.theme;

  const k = SHORT / Math.min(width, height);
  const [W, H] = [width * k, height * k];
  // Tepesi durum çubuğuna ve kilit ekranının saatine boş kalır, en yakın tepe alttaki simgelerin arkasıdır
  const [from, near] = [H * 0.17, H * 0.87];
  const high = (near - from) / 0.8;
  const far = from + hillsAt(near - from, high);
  /** Ufuk çizimindeki yeri */
  const spot = (q: { alt: number; ha: number }): [number, number] => [W * clamp(0.5 + q.ha / 230, 0.12, 0.88), far + 8 - (Math.max(-6, q.alt) / 74) * (far - from - 14)];
  const [isSun, moonlit] = [sun.alt > -4, !gray && night > 0 && luna.alt > -3];
  const body = falls ? [] : isSun ? spot(sun) : luna.alt > -3 ? [...spot(luna), moonAngle(now)] : [];

  const draw = () => {
    const [top, mid, low] = airOf(gray, sun.alt);
    const dusk = gray ? 0 : clamp(1 - Math.abs(sun.alt - 1) / 11, 0, 1);
    const [defs, parts]: string[][] = [[], []];
    /** Ortadan dışa sönen ışık */
    const glow = (id: string, color: string, ...stops: [number, number][]) => defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5">${stops.map(([at, o]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${n(o)}"/>`).join('')}</radialGradient>`);
    const oval = (id: string, x: number, y: number, rx: number, ry: number, o = 1) => parts.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#${id})" fill-opacity="${n(o)}"/>`);
    /** 0-1 arasında eşit dağılan yerler: rastgelesi öbek öbek durur */
    const even = (i: number, step: number) => (i * step + rnd(i, 3) * 0.04) % 1;

    // Güneş alçakken ufuk onun tarafından ışır; ayın halesi diskin dışında başlar
    glow('ufukisi', '#F7B06E', [0, 0.62 * dusk], [0.35, 0.3 * dusk], [1, 0]);
    if (dusk) oval('ufukisi', spot(sun)[0], far + 4, 200, 128);
    glow('hale', '#BFE0F0', [0.145, 0], [0.15, 0.3 * night], [0.4, 0.1 * night], [1, 0]);
    if (moonlit) oval('hale', ...spot(luna), 74, 74);

    // Bulutlar yumuşak lekelerdir
    glow('bulut', gray ? mix(low, '#FFFFFF', 0.25 * (1 - night)) : mix(mix('#FFFFFF', '#FFD9B8', dusk), '#6E93A8', night), [0, 1], [0.45, 0.62], [1, 0]);
    glow('golge', top, [0, 1], [0.45, 0.6], [1, 0]);
    if (gray) for (let i = 0; i < 9; i++) oval(i % 2 ? 'golge' : 'bulut', even(i, 0.618) * W, from * 0.5 + ((i + 0.5) / 9) * (far - from * 0.6), 120 + rnd(i, 6) * 90, 26 + rnd(i, 7) * 22, i % 2 ? 0.34 : 0.2);
    else
      for (let i = 0; i < code * 2; i++) {
        const [x, y, z, o] = [W * (0.14 + 0.76 * even(i, 0.618)), H * (0.44 + i * 0.075), 0.9 + rnd(i, 7) * 0.8, code === 2 ? 0.36 : 0.28];
        oval('bulut', x, y, 66 * z, 8 * z, o);
        oval('bulut', x - 24 * z, y - 5 * z, 28 * z, 9 * z, o * 0.8);
        oval('bulut', x + 2 * z, y - 11 * z, 27 * z, 14 * z, o * 0.8);
        oval('bulut', x + 26 * z, y - 6 * z, 30 * z, 11 * z, o * 0.8);
      }

    // Uzaktaki tepe göğe karışır, yeşiller temanın rengine çalar; kar yakında beyazdır
    const { ground } = themeOf(theme);
    ['#5E9A8C', '#3F8374', '#2B6A5B', '#1B4F44', '#123A33'].forEach((green, i) => {
      const [q, high, seed, long] = [[0, 9, 0.6, 37], [0.26, 12, 2.7, 40], [0.5, 10, 4.4, 52], [0.76, 8, 1.5, 44], [1, 6, 5.2, 60]][i];
      const y = far - 2 + (near + 28 - far) * q;
      const land = mix(mix(low, mix(green, ground[i >> 1], 0.4), Math.min(1, 0.2 + q * 0.82)), '#0C1D22', night * 0.35);
      const color = snow ? mix(mix(mix(low, '#7E97A4', q), '#EDF3F6', 0.1 + 0.62 * q), '#143240', night * 0.62) : foggy ? mix(land, low, 0.6 * (1 - q * q)) : land;
      const foot = snow ? mix(color, '#4E6B7A', 0.42) : i < 4 ? mix(color, low, foggy ? 0.8 : 0.34) : mix(color, '#0C1D22', 0.42);
      defs.push(`<linearGradient id="tepe${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y - 12)}" x2="0" y2="${n(i < 4 ? y + 44 : H)}"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${foot}"/></linearGradient>`);
      let d = `M0 ${n(H)}`;
      for (let x = 0; x <= W + 6; x += 6) d += `L${n(x)} ${n(y - high * (0.6 * Math.sin(x / long + seed) + 0.4 * Math.sin(x / (long * 0.459) + seed * 2.3)))}`;
      parts.push(`<path d="${d}L${n(W + 6)} ${n(H)}Z" fill="url(#tepe${i})"/>`);
      // Sis tepelerin arasında durur
      if (foggy && i < 4) oval('bulut', even(i, 0.618) * W, y + 20, 190, 24, 0.5);
    });
    for (let i = 0; falls && i < 80; i++) {
      const [x, y, z] = [even(i, 0.7549) * (W + 10), even(i, 0.5698) * H, rnd(i, 12)];
      parts.push(snow ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(0.6 + z * z * 1.8)}" fill="#FFFFFF" fill-opacity="${n(0.2 + z * 0.45)}"/>` : `<path d="M${n(x)} ${n(y)}l${n(-2.5 - z * 3)} ${n(12 + z * 16)}" stroke="#DCEBF2" stroke-width="${n(0.6 + z * 0.4)}" stroke-opacity="${n(0.1 + z * 0.2)}" stroke-linecap="round"/>`);
    }

    // Güneş, ay ve yıldızlar Ufuk'un kendisinden, zemini ve köşesi olmadan; onun tepeleri buradakilerin altında kalır
    const scene = falls ? '' : horizon({ ...s, theme, weather: gray ? s.weather : null, pet: { ...s.pet, visit: false } }, W, high, now, {}, true, gray ? 4 : 2).svg;
    const lights = scene.split('<g clip-path="url(#card)">')[1]?.slice(0, -'</g></g></svg>'.length).replaceAll('#FFE2A8', mix('#FFFFFF', '#FFE2A8', 0.3 + 0.7 * dusk)) ?? '';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${n(W)} ${n(H)}"><defs><linearGradient id="gok" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(far + 8)}"><stop offset="0" stop-color="${top}"/><stop offset="0.68" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient>${defs.join('')}</defs>` +
      `<rect width="${n(W)}" height="${n(H)}" fill="url(#gok)"/><g transform="translate(0 ${n(from)})">${lights}</g>${parts.join('')}</svg>`
    );
  };

  const kind = snow ? 'kar' : falls ? 'yagmur' : foggy ? 'sis' : gray ? 'kapali' : code;
  // Renk iki derecede bir, güneş ve ay yarım boyu kadar gidince (bulutun arkasında bir boyu); açık gecede yıldızlar yarım saatte bir
  const key = [width, height, theme, kind, Math.round(clamp(sun.alt, -16, 14) / 2), ...body.map(v => Math.round(v / (gray ? 24 : 12))), !gray && night ? Math.floor(now / 1800000) : ''].join();
  const mood: [boolean, number] = sun.alt < -8 ? [false, -16] : [gray, gray || sun.alt > 8 ? 40 : -2];
  const [top, mid, low] = airOf(...mood);
  // En çok şey söyleyen önce: alacanın turuncusu, ötekilerin ortası
  return { key, colors: (mood[1] === -2 ? [low, top, mid] : [mid, top, low]).join(), draw };
}

let busy = '';
/** Yeni göğü telefona verir; resmi hazır olunca biter */
export async function handPaper(s: State, now = Date.now(), native = Panom): Promise<void> {
  const p = native?.paper?.();
  if (!p) return;
  const { key, colors, draw } = paperAt(s, now, p.width, p.height);
  // Aynı anda uyanan widget'lar aynı göğü bir kez çizdirir
  if (key === p.key || key === busy) return;
  const svg = draw();
  busy = key;
  await native!.setPaper!(svg, key, colors).finally(() => {
    busy = '';
  });
}
/** Duvar kâğıdı Panom'unsa ve gök gözle görülür değiştiyse yeniler. Bunun için kimse uyandırılmaz: bir widget uyanınca ve uygulamadan çıkınca çağrılır. state: yalnızca gerekince okunur */
export async function paintPaper(state: () => Promise<State>, now?: number, native = Panom): Promise<void> {
  if (native?.paper?.().on) await handPaper(await state(), now, native);
}
