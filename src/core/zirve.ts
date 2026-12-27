import { PET_H, PET_W, motionOf, plainOf, type Kind, type Outfit } from './character';
import type { Drawing } from './drawings';
import { Pad, RED, end, isLow, isWide } from './panels';
import { airAt, ground, rnd } from './scenes';
import { sunSeen } from './sky';
import { owns, type State } from './store';
import { box, fill, mix, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { MONTHS, longDate } from './weather';

/** Tırmanış son bu kadar gündür, her güne bir nokta. Daha uzaktaki gün için pet eteklerde, çadırının başında bekler */
const CLIMB = 30;
/** Dolabında varsa dağa bununla çıkar */
const GEAR: Record<Kind, Outfit[]> = { claude: ['macera', 'kis'], kedi: ['atki'], yak: ['dagci'] };

/** left: kalan gün; hedefin bitiş günü yoksa ya da geçtiyse boş. way: gün değil iş tırmandırır, kaç adımın kaçı bitti (gone, days); score sayısı, unit birimi */
export type Climb = { name: string; date?: number; left?: number; whole: number; way?: { days: number; gone: number; score: string; unit: string } };
/** Geri sayımın ve hedefin “Zirve” görünümü: pet bayrağa tırmanır, beklenen gün ya da son adım tepededir. Sayı gökte, adı dağın eteğinde durur; pet ikisinin arasında yürür */
export function summit(s: State, W: number, H: number, now: number, c: Climb, tap: Parameters<Pad['tap']>[4]): Drawing {
  const wide = isWide(W, H);
  const p = new Pad({ ...themeOf(s.theme), opacity: 0 }, W, H, wide ? 300 : 150, isLow(W, H) ? 112 : wide ? 130 : 164, 1.7);
  const { t } = p;
  const air = airAt(s, now);
  const night = Math.max(0, Math.min(1, (-2 - sunSeen(now, s.place.lat, s.place.lon).alt) / 9));
  const days = c.way?.days ?? Math.min(CLIMB, c.whole);
  const gone = c.way?.gone ?? Math.max(0, days - c.left!);
  /** Tepeye vardı */
  const there = gone >= days;

  // Petin boyu, bastığı yerden; en tepede bile başı kartın içindedir
  const foot = p.h - (wide ? 34 : 50);
  const h = Math.min(foot * 0.43, p.w * 0.46);
  const w = (h * PET_W) / PET_H;
  const x0 = wide ? 62 : 46;
  const x1 = wide ? p.w * 0.74 : p.w - w * 0.5 - 18;
  const top = Math.max(10 + h, foot - (x1 - x0) * 1.7);
  const high = foot - top;
  /** Yolun k payındaki yeri: önce etekten yürür, sonra dikleşir */
  const at = (k: number): [number, number] => [x0 + (x1 - x0) * k + Math.sin(k * 14) * (1 - k) * k * 14, foot - high * k ** 2.1];
  // Noktalar eşit aralıklı dursun diye yol uzunluğuna bölünür
  const fine = Array.from({ length: 121 }, (_, i) => at(i / 120));
  const far = fine.reduce<number[]>((sum, [x, y], i) => [...sum, i ? sum[i - 1] + Math.hypot(x - fine[i - 1][0], y - fine[i - 1][1]) : 0], []);
  const spot = (day: number) => fine[far.findIndex(v => v >= (far[120] * day) / days - 0.001)];
  const [x, y] = there ? [x1 - w * 0.12, top + h * 0.06] : spot(gone);
  // Sayı solda gökte; uzun kartta petin üstünde kalır, bütün eni alabilir
  const word = c.left == null ? c.way!.score : c.left ? String(c.left) : 'Bugün';
  const unit = c.left == null ? c.way!.unit : c.left ? 'gün' : '';
  const open = top - h > 90;
  /** Kaçının bittiği, sayı günü söylerken yanında durur */
  const score = c.way && c.left != null ? `${c.way.score} ${c.way.unit}`.trim() : '';
  const size = Math.min(open ? 72 : wide ? 58 : 46, foot * 0.46, (open ? p.w - 34 : there && !c.left ? x - w * 0.5 - 24 - (wide && score ? widthOf(score, 15, true) : 0) : p.w * 0.42) / widthOf(word, 1, true));
  const base = 12 + size * 0.78;

  p.put(`<defs><clipPath id="card">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath></defs>`, ground(p, air), '<g clip-path="url(#card)">');
  if (night)
    for (let i = 0; i < 30; i++) {
      const [sx, sy] = [rnd(i, 125) * p.w, rnd(i, 127) * foot * 0.7];
      // Sayının arasına düşen yıldız virgül sanılır
      if (sy > base + 20 || sx > 50 + widthOf(word, size, true)) p.put(`<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(0.5 + rnd(i, 3) * 0.8)}" fill="#FFFFFF" fill-opacity="${n(night * (0.3 + rnd(i, 4) * 0.6))}"/>`);
    }
  const dark = (color: string, k = 0.55) => mix(color, '#0A1416', night * k);
  /** Uzak sıradağ göğe karışır */
  const range = (y: number, rise: number, step: number, seed: number, k: number) => {
    let d = `M0 ${n(p.h)}L0 ${n(y)}`;
    for (let i = 0; i * step < p.w + step; i++) d += `L${n((i + 0.5) * step)} ${n(y - rise * (0.45 + 0.55 * rnd(i, seed)))}L${n((i + 1) * step)} ${n(y - rise * 0.3 * rnd(i, seed + 1))}`;
    p.put(`<path d="${d}L${n(p.w + step)} ${n(p.h)}Z" fill="${mix(air[1], dark(mix('#4E7F86', t.ground[0], 0.4)), k)}"/>`);
  };
  range(foot - high * 0.1, high * 0.62, p.w / (wide ? 4.4 : 2.6), 31, 0.3);
  range(foot, high * 0.36, p.w / (wide ? 6.2 : 3.4), 47, 0.5);

  // Dağ: solda yolun biraz üstünden giden sırt, sağda dik yamaç
  const ridge = [0.18, 0.42, 0.62, 0.8].map((k, i) => [x0 + (x1 - x0) * k, foot - high * k ** 1.62 - (i % 2 ? 5 : 1)]);
  const side = Math.max(p.w - x1 + 8, (x1 - x0) * 0.6);
  const right = [[0.2, 0.2], [0.29, 0.26], [0.52, 0.62], [0.68, 0.66], [1, 1.04]].map(([dx, dy]) => [x1 + dx * side, top + dy * high]);
  const line = (pts: number[][]) => pts.map(([x, y]) => `L${n(x)} ${n(y)}`).join('');
  p.put(
    `<defs><linearGradient id="dag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark(mix('#6FA0A6', t.ground[0], 0.4))}"/><stop offset="0.75" stop-color="${dark(mix('#1F4A4E', t.ground[1], 0.6))}"/><stop offset="1" stop-color="${dark(mix('#143538', t.ground[2], 0.6))}"/></linearGradient></defs>`,
    `<path d="M-2 ${n(p.h + 2)}L-2 ${n(foot + 2)}L${n(x0 - 14)} ${n(foot + 1)}${line(ridge)}L${n(x1)} ${n(top)}${line(right)}L${n(p.w + 2)} ${n(foot + 6)}L${n(p.w + 2)} ${n(p.h + 2)}Z" fill="url(#dag)"/>`,
    // Gölgede kalan yüz ve zirvenin karı
    `<path d="M${n(x1)} ${n(top)}${line(right)}L${n(x1 + high * 0.3)} ${n(foot + 4)}L${n(x1 + high * 0.02)} ${n(top + high * 0.74)}L${n(x1 + high * 0.14)} ${n(top + high * 0.5)}L${n(x1 - high * 0.03)} ${n(top + high * 0.27)}Z" fill="#06141A" fill-opacity="0.16"/>`,
  );
  const snow = (k: number, dy: number) => [x1 + (k < 0 ? ridge[3][0] - x1 : right[0][0] - x1) * Math.abs(k), top + dy * high];
  p.put(`<path d="M${n(x1)} ${n(top)}${line([snow(0.9, 0.18), snow(0.55, 0.15), snow(0.3, 0.25), snow(-0.05, 0.17), snow(-0.35, 0.27), snow(-0.55, 0.19), snow(-0.8, 0.28)])}Z" fill="${mix('#F6FBFC', '#8FA6BC', night * 0.7)}"/>`);

  // Kampı ve bayrağı
  p.put(`<g transform="translate(${x0 - (wide ? 34 : 24)} ${n(foot + 3)})"><path d="M-15 0L0 -20L15 0Z" fill="${dark('#E8906F', 0.4)}"/><path d="M0 -20L15 0L5 0Z" fill="#06141A" fill-opacity="0.18"/><path d="M-4.5 0L0 -13L4.5 0Z" fill="${night ? '#FFD98A' : '#5A2F25'}"/></g>`);
  // Tepeye varınca bayrak petin yanında, yamaçta dikilir: arkasında kalmasın
  const [fx, pole] = there ? [x1 + w * 0.3, top - h * 0.9] : [x1, top - h * 0.62];
  const next = right.findIndex(q => q[0] >= fx);
  const [a, b] = [right[next - 1] ?? [x1, top], right[next]];
  p.put(path(`M${n(fx)} ${n(a[1] + ((b[1] - a[1]) * (fx - a[0])) / (b[0] - a[0]) + 1)}V${n(pole)}`, '#FFFFFF', 1.7), `<path d="M${n(fx)} ${n(pole)}L${n(fx + h * 0.32)} ${n(pole + h * 0.11)}L${n(fx)} ${n(pole + h * 0.22)}Z" fill="${RED}"/>`);
  const dot = Math.min(1.7, (far[120] / days) * 0.34);
  for (let i = 0; i < days; i++) {
    const [x, y] = spot(i);
    // Yolun başı bekleyen petin ve çantasının altında kalır
    if (gone || x > x0 + w * 0.4 + 9) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(i <= gone ? dot : dot * 0.8)}" fill="${i <= gone ? t.sun : '#FFFFFF'}" fill-opacity="${i <= gone ? 1 : 0.55}"/>`);
  }
  // Yola çıkmadıysa sırt çantası ayağının dibindedir
  if (!gone) p.put(`<g transform="translate(${n(x0 + w * 0.4)} ${n(foot + 3)})">${box(-8, -18.5, 16, 5.5, 2.7, dark('#9CC4C6', 0.3))}${box(-7, -14, 14, 14, 4, dark('#C97B42', 0.3))}<path d="M-7 -7V-10A4 4 0 0 1 -3 -14H3A4 4 0 0 1 7 -10V-7Z" fill="${dark('#9A5A2E', 0.3)}"/>${box(-4.5, -5, 9, 4, 1.6, dark('#E3A868', 0.3))}${box(-1.2, -8.6, 2.4, 3.4, 0.8, dark('#FFE2B0', 0.3))}</g>`);
  // Gece fenerini yakar: kara kedi karanlıkta kaybolmasın
  if (night) p.put(`<defs><radialGradient id="fener" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFE2A8" stop-opacity="${n(0.5 * night)}"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient></defs><circle cx="${n(x)}" cy="${n(y - h * 0.5)}" r="${n(h * 0.85)}" fill="url(#fener)"/>`);
  p.put('</g>');

  const { kind, outfit } = s.pet;
  const frames = motionOf(kind, there ? 'sevin' : 'dur', outfit || (GEAR[kind].find(o => owns(s.pet, o)) ?? plainOf(kind))).frames;
  p.native('FLIP', x - w / 2, y - h * 0.955, w, h, { every: 60000, frames: frames.slice(-1) });

  p.put(text(word, 15, base, size, '#FFFFFF', { bold: true }));
  if (unit) p.put(wide ? text(unit, 18 + widthOf(word, size, true), c.left == null ? 27 : base, 16, '#FFFFFF') : text(unit, 17, base + 16 + size * 0.03, Math.max(14, size * 0.25), '#FFFFFF'));
  const all = p.w - 33;
  const on = c.date == null ? null : new Date(c.date);
  if (score && !wide) {
    // Darda kaçının bittiği hep yazar, uzun ad onun üstünde iki satıra iner
    const name = widthOf(c.name, 11.5, true) <= all ? { lines: [c.name], size: Math.min(16, all / widthOf(c.name, 1, true)) } : fill(c.name, all / 1.06, 27, 10.6, 9.5);
    const day = `${on!.getDate()} ${MONTHS[on!.getMonth()]}`;
    name.lines.forEach((l, i) => p.put(text(l, 16, p.h - 28 - (name.lines.length - 1 - i) * name.size * 1.12, name.size, '#FFFFFF', { bold: true })));
    p.put(text(score, 16, p.h - 13, 13, t.sun, { bold: true }), widthOf(score, 13, true) + widthOf(day, 12.5) < all - 8 ? text(day, p.w - 16, p.h - 13, 12.5, '#E8F1F1', end) : '');
    p.tap(0, 0, p.w, p.h, tap);
    return p.done();
  }
  // Genişte sayının yanında, birimin üstündedir: pet altından geçer
  if (score) p.put(text(score, 19 + widthOf(word, size, true), Math.min(27, base - 17), 15, t.sun, { bold: true }));
  // Adı etekte; tarihi yanına ya da altına sığarsa
  const date = on ? longDate(on.getTime()) : '';
  const room = wide ? all - 14 - widthOf(date, 13) : all;
  const dated = widthOf(c.name, 13, true) <= room;
  const { lines, size: z } = dated ? { lines: [c.name], size: Math.min(16, room / widthOf(c.name, 1, true)) } : fill(c.name, all / 1.06, wide ? 18 : 39, 15, 10);
  const low = p.h - (wide ? 13 : dated ? 31 : lines.length > 2 ? 11 : 15);
  lines.forEach((l, i) => p.put(text(l, 16, low - (lines.length - 1 - i) * z * 1.2, z, '#FFFFFF', { bold: true })));
  if (dated) p.put(wide ? text(date, p.w - 17, low, 13, '#E8F1F1', end) : text(date, 16, p.h - 14, 12.5, '#E8F1F1'));
  p.tap(0, 0, p.w, p.h, tap);
  return p.done();
}
