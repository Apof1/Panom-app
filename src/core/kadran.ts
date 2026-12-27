import type { Event } from '../../modules/panom-yerel';
import type { Drawing } from './drawings';
import { fit, mid, moon, type Pad } from './panels';
import { airOf, rnd } from './scenes';
import { moonAngle, sunSeen, sunTimes } from './sky';
import { dayKey, fromKey, type State } from './store';
import { arc, clockEm, n, path, polar, text } from './svg';
import { HOUR, clockOf, shortDate } from './weather';

const STEP = HOUR / 30;
const STEPS = 720;
/** İki rengin en çok ayrıldığı yer, 0-255 */
const gap = (a: string, b: string) => Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));

/**
 * Gün halkasının “Gök kadranı”: o günün, o yerin göğü bir halkada. Öğlen üstte, gece yarısı altta; dış kenar ufuk, iç kenar tepedir.
 * Göğün rengi yavaş değiştiği yerde dilim uzundur: bütün halka yüz kadar parçadır. Hava durumu sayılmaz, geçmiş saatlerinki kayıtta yoktur.
 */
export function skyDial(p: Pad, s: State, cx: number, cy: number, r: number, now: number, events: Event[], preview?: boolean): Drawing['clock'] {
  const { t } = p;
  const { lat, lon } = s.place;
  const start = fromKey(dayKey(now)).getTime();
  const inner = r * 0.58;
  const angle = (ms: number) => 180 + ((ms - start) / HOUR) * 15;
  const airs = Array.from({ length: STEPS + 1 }, (_, i) => airOf(sunSeen(start + i * STEP, lat, lon).alt, 0));
  const at = (q: number, a: number) => polar(cx, cy, q, a).map(n).join(' ');
  let [defs, ring] = ['', ''];
  for (let from = 0, to = 0; from < STEPS; from = to) {
    while (++to < STEPS && to - from < STEPS / 4 && gap(airs[from][0], airs[to][0]) < 8 && gap(airs[from][1], airs[to][1]) < 8);
    const [up, low] = airs[(from + to) >> 1];
    const [a, b] = [angle(start + from * STEP), angle(start + to * STEP) + 0.5];
    defs += `<radialGradient id="k${from}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"><stop offset="0.58" stop-color="${up}"/><stop offset="1" stop-color="${low}"/></radialGradient>`;
    ring += `<path d="M${at(r, a)}A${n(r)} ${n(r)} 0 0 1 ${at(r, b)}L${at(inner, b)}A${n(inner)} ${n(inner)} 0 0 0 ${at(inner, a)}Z" fill="url(#k${from})"/>`;
  }
  p.put(`<defs>${defs}</defs>`, ring, arc(cx, cy, r, 0, 360, '#FFFFFF', 1, 'stroke-opacity="0.16"'));

  // Yıldızlar yalnızca gecenin üstünde
  let stars = '';
  for (let i = 0; i < 46; i++) {
    const a = rnd(i, 5) * 360;
    if (sunSeen(start + (((a + 180) % 360) / 15) * HOUR, lat, lon).alt < -10) stars += `M${at(inner + 5 + rnd(i, 6) * (r - inner - 10), a)}h0.01`;
  }
  if (stars) p.put(path(stars, '#FFFFFF', 1.3, 'stroke-opacity="0.7"'));
  const sun = sunTimes(now, lat, lon);
  // Doğuş ve batış halkayı keser: güneş o çizgide ufka değer
  if (sun) p.put(path([sun.rise, sun.set].map(ms => `M${at(inner + 1, angle(ms))}L${at(r - 1, angle(ms))}`).join(''), '#FFFFFF', 1.1, 'stroke-opacity="0.55"'));
  p.put(path([0, 90, 180, 270].map(a => `M${at(r - 4.5, a)}L${at(r - 1, a)}`).join(''), '#FFFFFF', 1.7, 'stroke-opacity="0.8"'));
  for (const e of events) {
    const from = angle(Math.max(start, e.begin));
    p.put(arc(cx, cy, r + 4, from, Math.max(from + 6, angle(Math.min(start + 24 * HOUR, e.end))), e.color, 3.2, e.end < now ? 'stroke-opacity="0.35"' : ''));
  }

  // Şu an: gündüz güneş, gece bu gecenin ayı
  const [x, y] = polar(cx, cy, (inner + r) / 2, angle(now));
  const size = (r - inner) * 0.27;
  const day = sunSeen(now, lat, lon).alt > -1;
  p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(size * 1.75)}" fill="${day ? '#FFE9B8' : '#DCE8FF'}" fill-opacity="0.26"/>`, day ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(size)}" fill="#FFE9B8"/>` : moon(x, y, size, moonAngle(now)));

  // Göbek küçükse gün adı düşer, daha da küçükse tarihin bütünü: onu yanındaki yazı söyler
  const least = 11.5 / p.k;
  const dated = least < inner * 0.31;
  const z = Math.min(inner * (dated ? 0.7 : 0.8), (inner * (dated ? 1.78 : 1.86)) / clockEm());
  const date = inner * 0.25 >= least ? shortDate(now) : shortDate(now).split(' ').slice(0, 2).join(' ');
  if (dated) p.put(text(date, cx, cy + z * 0.46 + inner * 0.3, fit(date, inner * 1.35, Math.max(least, inner * 0.25), 7), t.soft, mid));
  const top = cy - z * (dated ? 0.62 : 0.54);
  if (preview) p.put(text(clockOf(now), cx, top + z * 0.9, z, t.ink, { ...mid, bold: true }));
  // Saat alanın solundan başlar, eni payıyla ölçülür (fonts.ts): payın yarısı kadar sağdan
  else return { x: Math.round((cx - z * clockEm() * 0.475) * p.k), y: Math.round(top * p.k), w: Math.round(z * clockEm() * p.k) + 4, h: Math.round(z * 1.15 * p.k), size: Math.round(z * p.k), color: t.ink };
}
