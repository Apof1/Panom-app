import { moonAngle, moonSeen, sunSeen } from './sky';
import { SLOT, type State } from './store';
import { mix, type Light } from './svg';
import { themeOf } from './themes';
import { nowOf } from './weather';

/** Kenarın parlak, camın içinin derin rengi. İçteki, camın kendisi kadar koyudur: yazının arkası aydınlanmasın */
type Hue = [rim: string, glow: string];
const GOLD: Hue = ['#FFD49C', '#7C582C'];
const ORANGE: Hue = ['#FFB06A', '#8A5428'];
const WHITE: Hue = ['#FFFAEE', '#526468'];
const SILVER: Hue = ['#C4DAF7', '#3A5C86'];
const part = (v: number) => Math.max(0, Math.min(1, v));
const aside = (ha: number) => Math.max(-75, Math.min(75, ha));

/**
 * Widget'ların camına vuran ışık: sabah soldan altın, öğlen yukarıdan beyaz, akşam sağdan turuncu, gece ay varsa gümüş.
 * Kapalı havada ve aysız gecede ışık her yandan aynı gelir (null): cam eskisi gibi mat durur.
 */
export function lightOf({ place: { lat, lon }, weather, theme }: Pick<State, 'place' | 'weather' | 'theme'>, now: number): Light | null {
  const code = nowOf(weather, now)?.code ?? 0;
  if (code > 2) return null;
  const clear = 1 - code * 0.12;
  const { ground: [top], accent } = themeOf(theme);
  // Soğuk ışık kırmızı camı mora çevirirdi: sıcak temada camın kendi rengi açılır, yalnız kenarı soğuktur
  const cool = ([rim, glow]: Hue): Hue => [rim, parseInt(top.slice(1, 3), 16) > parseInt(top.slice(5), 16) ? mix(top, accent, 0.1) : glow];
  // Yarım saatin ortası: birkaç dakika arayla çizilen widget'lar aynı ışığı alsın
  const at = (Math.floor(now / SLOT) + 0.5) * SLOT;
  const sun = sunSeen(at, lat, lon);
  // Battıktan sonra da ufku bir süre boyar
  const day = part((sun.alt + 8) / 8);
  if (day) {
    const [low, high] = [sun.ha < 0 ? GOLD : ORANGE, cool(WHITE)];
    const [rim, glow] = [0, 1].map(i => mix(low[i], high[i], part(sun.alt / 24)));
    return { side: aside(sun.ha), rim, glow, power: clear * day };
  }
  const moon = moonSeen(at, lat, lon);
  const night = part(moon.alt / 10) * Math.sqrt((1 - Math.cos((moonAngle(at) * Math.PI) / 180)) / 2);
  if (night < 0.2) return null;
  const [rim, glow] = cool(SILVER);
  return { side: aside(moon.ha), rim, glow, power: clear * night * 0.8 };
}
