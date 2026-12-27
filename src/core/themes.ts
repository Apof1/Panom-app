import Panom from '../../modules/panom-yerel';
import { within } from './store';

export type Theme = {
  id: string;
  name: string;
  /** Zemin: sol üst, orta, sağ alt */
  ground: [string, string, string];
  /** 1: dolu, daha azı duvar kâğıdını gösterir */
  opacity: number;
  ink: string;
  soft: string;
  accent: string;
  onAccent: string;
  sun: string;
  /** Pano dolgusu, beyazın opaklığı */
  pane: number;
  /** Su ve yağmur; yoksa vurgu rengi. Sıcak temalarda yağmur güneşe benzemesin */
  water?: string;
  /** Uygulamanın zeminindeki ışıklar: sağ üst, sol, sağ alt. Yoksa temanın kendi renklerinden */
  glow?: [string, string, string];
};

export const THEMES: Theme[] = [
  { id: 'cam', name: 'Cam', ground: ['#2A4448', '#142B2F', '#0C1C1F'], opacity: 0.55, ink: '#F2FAFA', soft: '#D6E6E7', accent: '#C3DEDF', onAccent: '#12302F', sun: '#FFD58A', pane: 0.12 },
  { id: 'buzul', name: 'Buzul', ground: ['#255872', '#1A4056', '#10293B'], opacity: 0.78, ink: '#F4FAFD', soft: '#D5E7F0', accent: '#BDE3F6', onAccent: '#0F3145', sun: '#FFE2A6', pane: 0.1, glow: ['#9BE1FF', '#4FA9D8', '#8FD6C9'] },
  { id: 'kiyi', name: 'Kıyı', ground: ['#0D5F5A', '#10484E', '#0B3138'], opacity: 0.78, ink: '#F1FBF9', soft: '#D0EBE5', accent: '#B2F1E1', onAccent: '#083A37', sun: '#FFDF9E', pane: 0.1, glow: ['#FFE3AE', '#37C4B0', '#2A7FA8'] },
  { id: 'safak', name: 'Şafak', ground: ['#76422F', '#51333D', '#232B39'], opacity: 0.78, ink: '#FFF8F4', soft: '#F2DFD7', accent: '#FFDDCE', onAccent: '#4B2519', sun: '#FFD166', pane: 0.1, glow: ['#FFC08A', '#E07B6A', '#4F7596'], water: '#BFE3F5' },
  { id: 'kehribar', name: 'Kehribar', ground: ['#704A12', '#4E3214', '#2F1E0C'], opacity: 0.78, ink: '#FFF9EF', soft: '#F0E2CA', accent: '#FFE6BA', onAccent: '#3F2609', sun: '#FFC84A', pane: 0.1, glow: ['#FFD98C', '#C98336', '#8A9A4A'], water: '#BFE3F5' },
  { id: 'kiraz', name: 'Kiraz', ground: ['#7C3A4D', '#542937', '#331A25'], opacity: 0.78, ink: '#FFF7F8', soft: '#F3DDE2', accent: '#FFDAE2', onAccent: '#4B1726', sun: '#FFD984', pane: 0.1, glow: ['#FFD3B0', '#D96A5F', '#E7A36B'], water: '#BFE3F5' },
  { id: 'petrol', name: 'Petrol', ground: ['#3D5C61', '#234347', '#1A3032'], opacity: 1, ink: '#F2FAFA', soft: '#D0E1E2', accent: '#C3DEDF', onAccent: '#12302F', sun: '#FFD58A', pane: 0.12 },
  { id: 'gece', name: 'Gece', ground: ['#1F2224', '#17191B', '#101213'], opacity: 1, ink: '#F5F5F6', soft: '#C3C7CA', accent: '#DADDE0', onAccent: '#17191B', sun: '#FFC76B', pane: 0.07 },
  { id: 'orman', name: 'Orman', ground: ['#2F6344', '#1C4A2D', '#12351F'], opacity: 1, ink: '#F1FAF2', soft: '#D0E6D4', accent: '#CDEBD2', onAccent: '#0F3D24', sun: '#FFD98A', pane: 0.12 },
];

export const PHONE = 'telefon';

/** Renk göze göre: açıklık, doygunluk, ton (OKLCH) */
function toLch(hex: string): [l: number, c: number, h: number] {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [x, y, z] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  const [a, d] = [1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
  return [0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, Math.hypot(a, d), Math.atan2(d, a)];
}
/** Ekranın gösteremeyeceği doygunluk, gösterebileceğine iner */
function ofLch(l: number, c: number, h: number): string {
  const [a, d] = [c * Math.cos(h), c * Math.sin(h)];
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * d, l - 0.1055613458 * a - 0.0638541728 * d, l - 0.0894841775 * a - 1.291485548 * d].map(v => v ** 3);
  const rgb = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
  if (c > 0.002 && rgb.some(v => v < -0.0005 || v > 1.0005)) return ofLch(l, c * 0.93, h);
  return '#' + rgb.map(v => Math.max(0, Math.min(1, v))).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
/** Duvar kâğıdının birkaç renginden okunaklı bir tema: açıklıklar sabit, ton ve canlılık kâğıttan */
export function themeFrom(colors: string[]): Theme {
  const all = colors.map(toLch);
  // En canlı renk kâğıdın kimliğidir; öndekiler daha geniş yer kaplar
  const [, c, h] = all.reduce((best, x, i) => (x[1] * (1 - i * 0.15) > best[1] ? x : best), [0, 0, 0]);
  const at = (l: number, most: number, turn = 0) => ofLch(l, Math.min(c, most), h + turn);
  const other = all.find(x => x[1] > 0.03 && Math.abs(Math.atan2(Math.sin(x[2] - h), Math.cos(x[2] - h))) > 0.6);
  return {
    id: PHONE,
    name: 'Duvar kâğıdı',
    ground: [at(0.43, 0.08), at(0.31, 0.06), at(0.22, 0.045)],
    opacity: 0.66,
    ink: at(0.985, 0.006),
    soft: at(0.905, 0.024),
    accent: at(0.88, 0.07),
    onAccent: at(0.28, 0.06),
    // Kırmızıdan yeşile kadar vurgu güneşin rengine yaklaşır; ikisiyle ayrılan şeyler (iyi ve orta günler) karışmasın diye güneş koyulaşır, Kehribar'daki gibi
    sun: Math.cos(h - 1.5) > 0.4 ? '#FFC84A' : '#FFD58A',
    pane: 0.13,
    glow: [other ? ofLch(0.8, 0.11, other[2]) : at(0.84, 0.11, 0.5), at(0.66, 0.13), at(0.62, 0.11, -0.6)],
  };
}

/** Telefona sormak pahalı, her çizimde sorulmaz */
let paper: { at: number; key: string; theme: Theme | null } = { at: 0, key: '', theme: null };
/** Duvar kâğıdının renkleri. Telefon vermiyorsa null. old: bundan yeni cevap yeter, ms */
export function phoneTheme(old = 5000): Theme | null {
  if (old && within(paper.at, old, Date.now())) return paper.theme;
  try {
    // Telefonun kendi paleti hazır bir renge ayarlanmış olabilir: önce kâğıdın gerçek renkleri
    const colors = Panom?.wallpaper?.() ?? [];
    const p = colors.length ? null : Panom?.palette?.();
    const key = colors.join() || JSON.stringify(p ?? null);
    const theme = key === paper.key ? paper.theme : colors.length ? themeFrom(colors) : p ? { id: PHONE, name: 'Duvar kâğıdı', ground: [p.top, p.mid, p.low] as Theme['ground'], opacity: 0.72, ink: p.ink, soft: p.soft, accent: p.accent, onAccent: p.low, sun: p.sun, pane: 0.12 } : null;
    paper = { at: Date.now(), key, theme };
  } catch {
    paper = { at: Date.now(), key: '', theme: null };
  }
  return paper.theme;
}

/** Seçilebilecek bütün renkler */
export const allThemes = (): Theme[] => { const p = phoneTheme(); return p ? [p, ...THEMES] : THEMES; };

/** Zeminsiz görünüm: kimliğin sonuna eklenir */
export const BARE = '/zeminsiz';
export function themeOf(id: string): Theme {
  const name = id.replace(BARE, '');
  const t = (name === PHONE ? phoneTheme() : THEMES.find(x => x.id === name)) ?? THEMES[0];
  return id.endsWith(BARE) ? { ...t, opacity: 0 } : t;
}
