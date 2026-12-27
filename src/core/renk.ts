import type { Drawing } from './drawings';
import { Pad, RED, end, fit, isWide, page } from './panels';
import { dayKey, fromKey, moodDay, type Mood, type State } from './store';
import { n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { MONTHS } from './weather';

const DAY = 86400000;
const NAMES: Record<Mood, string> = { iyi: 'İyi', orta: 'Orta', kotu: 'Kötü' };
const dated = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
/** Günün sorusu. Gece yarısından sonra biten günü adıyla sorar: yanıt hangi güne yazılacak belli olsun */
export const moodAsk = (now: number) => (moodDay(now) === dayKey(now) ? 'Bugün nasıldın?' : `${dated(fromKey(moodDay(now)))} nasıldı?`);

const face = (x: number, y: number, r: number, mood: Mood, color: string, ink: string) => {
  const at = (dx: number, dy: number) => `${n(x + dx * r)} ${n(y + dy * r)}`;
  const mouth = { iyi: `M${at(-0.42, 0.2)}Q${at(0, 0.72)} ${at(0.42, 0.2)}`, orta: `M${at(-0.36, 0.36)}L${at(0.36, 0.36)}`, kotu: `M${at(-0.4, 0.52)}Q${at(0, 0.08)} ${at(0.4, 0.52)}` }[mood];
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${color}"/>` + path(`M${at(-0.34, -0.18)}h0.01M${at(0.34, -0.18)}h0.01`, ink, r * 0.22) + path(mouth, ink, r * 0.13);
};

/** Yılın noktalarının “Günlerin rengi” görünümü: her gün verdiğin yanıtın renginde. O gün yanıtsızsa soru ve üç yüz durur, dokununca sayfadaki gibi yazılır */
export function moodYear(s: State, W: number, H: number, now: number): Drawing {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 130 : 160, 1.8);
  const { t } = p;
  const { moods } = s.pet;
  const colors: Record<Mood, string> = { iyi: t.accent, orta: t.sun, kotu: RED };
  const asked = moods[moodDay(now)] ? '' : moodDay(now);
  const d = asked ? fromKey(asked) : new Date(now);
  const [y, first] = [d.getFullYear(), new Date(d.getFullYear(), 0, 1).getTime()];
  const since = (to: Date) => Math.round((to.getTime() - first) / DAY);
  const [total, today] = [since(new Date(y + 1, 0, 1)), since(new Date(y, d.getMonth(), d.getDate()))];
  p.tap(0, 0, p.w, p.h, page('panom://pet', 'Duygu takvimini aç'));

  // Noktalar kalan yere sığan en iri hâliyle
  const low = wide && H < 130;
  const [side, foot] = !asked ? [16, 16] : low ? [164, 16] : wide ? [66, 16] : [16, 54];
  const [aw, ah] = [p.w - 16 - side, p.h - 42 - foot];
  let [cols, pitch] = [10, 0];
  for (let c = 10; c <= 80; c++) {
    const q = Math.min(aw / c, ah / Math.ceil(total / c));
    if (q > pitch) [pitch, cols] = [q, c];
  }
  const [x0, y0] = [16 + (aw - cols * pitch) / 2, 42 + (ah - Math.ceil(total / cols) * pitch) / 2];
  const dots: Record<string, string> = {};
  for (let i = 0; i < total; i++) {
    const mood = moods[dayKey(new Date(y, 0, 1 + i, 12).getTime())];
    const key = i === today ? `${mood ?? ''}!` : mood ?? (i < today ? 'bos' : 'ileri');
    dots[key] = (dots[key] ?? '') + `M${n(x0 + ((i % cols) + 0.5) * pitch)} ${n(y0 + (Math.floor(i / cols) + 0.5) * pitch)}h0.01`;
  }
  for (const key in dots) p.put(path(dots[key], colors[key.replace('!', '') as Mood] ?? '#FFFFFF', pitch * (key.endsWith('!') ? 1.05 : 0.74), key === 'bos' ? 'stroke-opacity="0.32"' : key === 'ileri' ? 'stroke-opacity="0.14"' : ''));

  const title = asked ? moodAsk(now) : String(y);
  const size = fit(title, wide ? p.w * 0.5 : p.w - 32, 16, 9);
  p.put(text(title, 16, 29, size, t.ink, { bold: true }));
  const good = Object.keys(moods).filter(k => k.startsWith(String(y)) && moods[k] === 'iyi').length;
  const [count, room] = [`${good} iyi gün`, p.w - side - 26 - widthOf(title, size, true)];
  if (good && widthOf(count, 9, true) <= room) p.put(text(count, p.w - side, 29, fit(count, room, 13.5, 9), t.accent, { ...end, bold: true }));
  if (asked)
    (['iyi', 'orta', 'kotu'] as const).forEach((mood, i) => {
      // Genişte alt alta, basık yerde ve darda yan yana
      const step = low ? 48 : wide ? p.h * 0.285 : 43;
      const [x, cy] = low ? [p.w - 36 + (i - 2) * step, p.h / 2] : wide ? [p.w - 34, p.h / 2 + (i - 1) * step] : [p.w / 2 + (i - 1) * step, p.h - 29];
      const [fw, fh] = wide && !low ? [44, step] : [step, 48];
      p.put(face(x, cy, wide && !low ? Math.min(18, step * 0.42) : 16.5, mood, colors[mood], t.onAccent));
      p.tap(x - fw / 2, cy - fh / 2, fw, fh, { action: 'MOOD', data: { mood, day: asked }, label: `${title} ${NAMES[mood]}` });
    });
  return p.done();
}
