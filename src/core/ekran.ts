import type { Kind, Pose } from './character';
import { comingLessons, nameOf } from './ders';
import { petOf, staysUp } from './pet';
import { addDays, timeOn, todosOn } from './plan';
import { dayKey, flightOf, type Device, type State } from './store';
import { n } from './svg';
import { cityOf } from './ucus';
import { DAYS, HOUR, clockOf } from './weather';

/**
 * Masadaki kartın ekranı (240×240): petin yüzü. Karttaki kod (devre-kod.ts) ve uygulamadaki küçük resim aynı sayılardan çizer.
 * Şekil: renk ve noktaları (x y …). Çizgi noktaların ortalarından yuvarlanarak geçer, iki kez yazılan nokta köşedir. pair: aynadaki eşiyle
 */
type Shape = [color: string, at: string, pair?: true];
type Face = {
  ground: string; title: string; time: string;
  /** Göz: ortadan uzaklığı, yüksekliği, akı, irisi, bebeği (yarıçaplar). off: sağ gözün kayması; Ironing iki yere bakar. shut: kapalı gözün çizgisi */
  eye: { dx: number; y: number; white: [string, number, number]; iris: [string, number, number]; pupil: [string, number, number]; lid: string; lash: string; shut: string; off: [number, number] };
  back: Shape[]; front: Shape[]; smile: Shape[]; sad: Shape[];
  /** Gözlüğün rengi, yarıçapı, kalınlığı */
  glasses?: [string, number, number];
};

export const FACES: Record<Kind, Face> = {
  claude: {
    ground: '#8FC0B4', title: '#FFF6EA', time: '#FFE09A',
    eye: { dx: 31, y: 94, white: ['#FFFFFF', 17, 19], iris: ['#7E4622', 12, 14], pupil: ['#2A1510', 7, 9], lid: '#F7CDAF', lash: '#4A2015', shut: '#4A2015', off: [0, 0] },
    glasses: ['#D9A441', 27, 4],
    back: [
      ['#A84925', '120 0 78 2 36 28 26 72 24 110 6 146 6 146 28 144 22 162 22 162 52 152 56 166 56 166 80 156 120 160 160 156 184 166 184 166 188 152 218 162 218 162 212 144 234 146 234 146 216 110 214 72 204 28 162 2'],
      ['#AB4A2C', '0 240 0 240 0 214 36 182 96 164 144 164 204 182 240 214 240 240 240 240'],
      ['#F7EEDF', '94 158 94 158 120 174 120 174 146 158 146 158'],
      ['#E3A683', '106 138 106 138 104 156 120 164 136 156 134 138 134 138'],
      ['#F7CDAF', '120 34 76 38 55 68 54 102 72 134 104 153 136 153 168 134 186 102 185 68 164 38'],
      ['#F2A990', '56 120 64 112 78 113 84 121 77 129 63 128', true],
      ['#E9AE8E', '115 113 120 111 125 113 120 117'],
    ],
    front: [
      ['#C05C33', '120 4 78 6 38 36 28 80 34 112 48 128 48 128 48 108 52 90 60 80 60 80 60 90 60 90 74 74 80 56 88 68 88 68 98 60 104 48 112 62 118 68 118 68 122 54 128 42 142 58 156 68 156 68 158 62 158 54 170 70 180 90 180 90 180 80 180 80 188 90 192 108 192 128 192 128 206 112 212 80 202 36 162 6'],
      ['#DD8154', '104 12 74 22 54 46 52 66 52 66 66 44 86 28 108 20'],
      ['#DD8154', '142 12 168 26 186 50 188 68 188 68 174 46 156 30 138 20'],
      ['#F4745F', '44 46 44 46 48 54 57 50 57 50 53 59 61 63 61 63 52 65 54 74 54 74 46 69 41 77 41 77 39 68 30 69 30 69 36 62 30 55 30 55 39 56 39 47 39 47 43 53'],
    ],
    smile: [['#8C2E28', '104 124 104 124 136 124 136 124 134 138 120 145 106 138'], ['#FFFFFF', '107 124 107 124 133 124 133 124 130 129 110 129']],
    sad: [['#8C3B30', '107 138 107 138 113 129 127 129 133 138 133 138 124 134 116 134']],
  },
  kedi: {
    ground: '#8CC0B6', title: '#FFFFFF', time: '#FFC65C',
    eye: { dx: 40, y: 92, white: ['#F4B73F', 25, 26], iris: ['#D98E24', 0, 0], pupil: ['#141416', 14, 18], lid: '#3B3C41', lash: '#141416', shut: '#F4B73F', off: [0, 0] },
    back: [
      ['#2B2C30', '0 240 0 240 0 206 34 176 84 162 156 162 206 176 240 206 240 240 240 240'],
      ['#3B3C41', '32 100 36 54 59 16 59 16 86 30 112 58 100 104', true],
      ['#8F5E5B', '50 80 52 56 62 34 62 34 78 45 94 60 80 82', true],
      ['#3B3C41', '108 35 113 25 113 25 119 34 126 23 126 23 131 35 160 39 188 60 204 90 222 112 222 112 204 116 212 134 212 134 188 138 158 154 82 154 52 138 28 134 28 134 36 116 18 112 18 112 36 90 52 60 80 39'],
      ['#55565D', '70 62 78 55 90 55 98 60 98 60 88 61 78 65', true],
    ],
    front: [
      ['#E58F88', '110 114 110 114 130 114 130 114 126 122 120 125 114 122'],
      ['#F26D4B', '118 157 90 141 78 145 82 157 78 171 90 174', true],
      ['#C44A2E', '118 157 100 151 92 152 100 157 92 163 100 164', true],
      ['#F58361', '112 147 128 147 131 157 128 168 112 168 109 157'],
    ],
    smile: [
      ['#141416', '118 123 122 123 122 134 134 138 146 130 146 130 138 142 126 142 120 137 114 142 102 142 94 130 94 130 106 138 118 134'],
      ['#FFFFFF', '130 140 130 140 138 139 138 139 135 147 135 147'],
    ],
    sad: [['#141416', '118 123 122 123 122 130 134 134 140 142 140 142 130 138 120 135 110 138 100 142 100 142 106 134 118 130']],
  },
  yak: {
    ground: '#A9CFD8', title: '#FFF3DF', time: '#FFCB57',
    eye: { dx: 30, y: 83, white: ['#FFFFFF', 21, 22], iris: ['#5A3018', 11, 11], pupil: ['#1A100C', 7, 7], lid: '#9A5B38', lash: '#4B2614', shut: '#4B2614', off: [-7, -7] },
    back: [
      ['#6A3820', '0 240 0 240 0 206 34 176 84 158 156 158 206 176 240 206 240 240 240 240'],
      ['#F3E8CF', '74 86 44 100 2 82 40 34 40 34 32 62 46 72 74 60', true],
      ['#7D4527', '64 98 36 90 10 104 24 124 48 122 68 114', true],
      ['#C98C6B', '60 103 40 97 22 106 32 116 50 115', true],
      ['#9A5B38', '120 26 80 30 60 62 56 102 66 136 100 158 140 158 174 136 184 102 180 62 160 30'],
    ],
    front: [
      ['#6E3B21', '110 12 100 0 100 0 118 8 132 0 132 0 134 11 158 14 178 38 186 92 186 92 178 62 170 74 170 74 160 50 148 66 148 66 138 44 122 62 122 62 112 44 98 66 98 66 88 50 74 74 74 74 66 60 54 92 54 92 62 38 82 14'],
      ['#A9643D', '106 18 84 24 70 42 66 60 66 60 80 42 96 30 112 24'],
      ['#A9643D', '130 18 136 32 130 52 130 52 142 38 142 24'],
      ['#FFCB47', '158 24 158 24 162 37 175 41 175 41 162 45 158 58 158 58 154 45 141 41 141 41 154 37'],
      ['#2E8F86', '54 138 54 138 80 152 120 158 160 152 186 138 186 138 192 152 192 152 162 168 120 175 78 168 48 152 48 152'],
      ['#D8483A', '70 145 70 145 90 152 90 152 86 170 86 170 65 162 65 162', true],
      ['#F0B23C', '109 155 109 155 131 155 131 155 131 173 131 173 109 173 109 173'],
      ['#E2B18B', '120 102 88 102 72 118 76 139 98 151 142 151 164 139 168 118 152 102'],
      ['#6A3820', '94 114 102 110 108 116 102 122 94 120', true],
    ],
    smile: [['#6A3820', '92 128 92 128 106 137 134 137 150 126 150 126 138 142 104 142'], ['#F28C8C', '124 138 124 138 142 136 142 136 143 151 134 156 125 151']],
    sad: [['#6A3820', '100 142 100 142 110 133 130 133 140 142 140 142 130 138 110 138']],
  },
};

// ---- Karta söylenen gün
type Entry = { start: number; stop: number; name: string; room?: string };
/** petOf'taki gece */
const SLEEP = [23, 7];
/** İşin süresi yazılmaz: ekranda bu kadar "Şimdi" durur */
const TASK_MS = HOUR / 2;
/** Karttaki yazı tipinde olan harfler; ötekiler en yakınına döner, yoksa düşer. Uzun ad söz ortasından kesilmez */
const KNOWN = /[ -~çÇşŞğĞöÖüÜıİâîû]/;
function drawable(v: string, most: number): string {
  const all = [...v.normalize('NFC').replace(/\s/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')].map(c => (KNOWN.test(c) ? c : c.normalize('NFD')[0])).filter(c => KNOWN.test(c)).join('').replace(/ +/g, ' ').trim();
  return all.length > most ? (/^.*(?= )/.exec(all.slice(0, most + 1))?.[0] ?? all).slice(0, most).trim() : all;
}
/** Ders programı yalnız buradan okunur */
const lessonsUntil = (s: State, now: number, until: number): Entry[] => comingLessons(s, now).filter(x => x.start < until);
/** Yarın öğlene kadarki dersler ve, istendiyse, saatli işler */
function agenda(s: State, d: Device, now: number): Entry[] {
  const today = dayKey(now);
  const next = addDays(today, 1);
  const until = timeOn(next, '12:00');
  const tasks: Entry[] = !d.tasks ? [] : [today, next].flatMap(key => todosOn(s, key, now).filter(x => x.time && !x.done).map(x => {
    const start = timeOn((key === today && x.day) || key, x.time!);
    return { start, stop: start + TASK_MS, name: nameOf(x.text)[0] };
  }));
  return [...lessonsUntil(s, now, until), ...tasks]
    .filter(x => x.stop > now && x.start < until)
    .sort((a, b) => a.start - b.start)
    .slice(0, 8)
    .map(x => ({ ...x, name: drawable(x.name, 36) || 'Sıradaki', room: drawable(x.room ?? '', 12) }));
}
function focusOf(s: State, now: number): Entry | null {
  const f = s.focus;
  if (f.phase === 'idle' || f.end <= now) return null;
  const air = flightOf(f);
  return { start: air?.at ?? f.end - (f.phase === 'work' ? f.work : f.rest) * 60000, stop: f.end, name: air ? drawable(cityOf(air.to), 20) : f.phase === 'work' ? 'Odak' : 'Mola' };
}
/** 1 neşeli, -1 aç ya da yorgun */
const moodOf = (s: State, now: number) => {
  const { pose } = petOf(s, now, {});
  return (['sevin', 'sevgi', 'dans', 'ye'] as Pose[]).includes(pose) ? 1 : (['ac', 'yorgun'] as Pose[]).includes(pose) ? -1 : 0;
};
const sleepOf = (s: State, now: number) => (staysUp(s, now) ? [0, 0] : SLEEP);
/**
 * Ekranı olan karta giden gün (devre.ts, listen); kart bununla telefonsuz yürür (devre-kod.ts, gunuOku). Ev ağından şifresiz geçer: arkadaşın adı,
 * notlar, petin adı hiç yazılmaz, işler yalnız istenirse
 */
export function dayFor(s: State, d: Device, now = Date.now()): string {
  const sec = (at: number) => Math.round(at / 1000);
  const f = focusOf(s, now);
  const rows = [[s.pet.kind, moodOf(s, now), ...sleepOf(s, now)], f ? [sec(f.start), sec(f.stop), f.name] : [0, 0], ...agenda(s, d, now).map(x => [sec(x.start), sec(x.stop), x.name, x.room])];
  return rows.map(x => x.join('\t')).join('\n');
}

// ---- Uygulamadaki küçük resim
type Shown = { title: string; time: string; /** Gözün açıklığı */ open: number; sad: boolean; dark: boolean; /** Odağın geçen payı */ part?: number };
/** Kart şu anda ne gösteriyor: karttaki simdi() ile aynı kurallar */
export function shownOn(s: State, d: Device, now: number): Shown {
  const hour = new Date(now).getHours();
  const [bed, wake] = sleepOf(s, now);
  const dark = bed > wake && (hour >= bed || hour < wake);
  const sad = moodOf(s, now) < 0;
  const f = focusOf(s, now);
  if (f) return { title: f.name, time: `${Math.ceil((f.stop - now) / 60000)} dk`, open: 0.6, sad, dark: false, part: (now - f.start) / (f.stop - f.start) };
  if (dark) return { title: '', time: clockOf(now), open: 0, sad, dark };
  const open = bed && hour === bed - 1 ? 0.5 : sad ? 0.75 : 1;
  const all = agenda(s, d, now);
  // Süren varsa en son başlayanı, yoksa sıradaki
  const x = all.findLast(v => v.start <= now) ?? all[0];
  if (!x) return { title: DAYS[new Date(now).getDay()], time: clockOf(now), open, sad, dark };
  const today = dayKey(x.start) === dayKey(now);
  const left = x.start - now;
  const time = left <= 0 ? 'Şimdi' : left < HOUR ? `${Math.ceil(left / 60000)} dk` : `${today ? '' : 'Yarın '}${clockOf(x.start)}`;
  return { title: x.name, time: today && x.room ? `${time}  ${x.room}` : time, open, sad, dark };
}
/** Karttaki egri(): çizgi noktaların ortalarından geçer */
function curve(at: string): string {
  const v = at.split(' ').map(Number);
  const many = v.length / 2;
  const mid = (i: number) => [0, 1].map(k => n((v[((i - 1) % many) * 2 + k] + v[(i % many) * 2 + k]) / 2)).join(' ');
  return `M${mid(1)}${Array.from({ length: many }, (_, i) => `Q${v[((i + 1) % many) * 2]} ${v[((i + 1) % many) * 2 + 1]} ${mid(i + 2)}`).join('')}Z`;
}
/** Karttaki yüz, 240×240, yuvarlak */
export function faceSvg(kind: Kind, { open, sad, dark, part }: Pick<Shown, 'open' | 'sad' | 'dark' | 'part'>): string {
  const { ground, eye: e, back, front, smile, sad: low, glasses } = FACES[kind];
  const draw = (all: Shape[]) => all.map(([c, at, pair]) => `<path d="${curve(at)}" fill="${c}"/>${pair ? `<path d="${curve(at)}" fill="${c}" transform="translate(240 0) scale(-1 1)"/>` : ''}`).join('');
  const oval = (x: number, y: number, [c, rx, ry]: [string, number, number]) => (rx ? `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${c}"/>` : '');
  const eyes = [-1, 1].map(side => {
    const [x, y, rx] = [120 + side * e.dx, e.y, e.white[1] + 1.5];
    const [px, py] = side > 0 ? [x + e.off[0], y + e.off[1]] : [x, y];
    /** Yatayda aynı uçlardan geçen iki yarım elips arası; artı yukarı bombeli */
    const arc = (to: number, by: number, right: boolean) => `A${rx} ${n(Math.abs(by))} 0 0 ${right === by > 0 ? 1 : 0} ${n(to)} ${y}`;
    const between = (a: number, b: number, c: string) => `<path d="M${n(x - rx)} ${y}${arc(x + rx, a, true)}${arc(x - rx, b, false)}Z" fill="${c}"/>`;
    const [up, down] = [e.white[2] * (1.4 * open - 0.4), -e.white[2] * (0.4 + 0.65 * open)];
    return [
      oval(x, y, e.white), oval(px, py, e.iris), oval(px, py, e.pupil), oval(px + e.pupil[1] * 0.4, py - e.pupil[2] * 0.45, ['#FFFFFF', e.pupil[1] * 0.36, e.pupil[1] * 0.36]),
      between(e.white[2] + 1.5, up, e.lid), between(down, -e.white[2] - 1.5, e.lid), between(up + 1.8, up - 2, open < 0.1 ? e.shut : e.lash),
      glasses ? `<circle cx="${x}" cy="${y}" r="${glasses[1] - glasses[2] / 2}" fill="none" stroke="${glasses[0]}" stroke-width="${glasses[2]}"/>` : '',
    ];
  });
  // Tepeden başlayan yol: Android daireyi başka noktadan başlatır, kesik çizgi kayar
  const ring = 2 * Math.PI * 114;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><clipPath id="cam"><circle cx="120" cy="120" r="120"/></clipPath></defs><g clip-path="url(#cam)"><rect width="240" height="240" fill="${ground}"/>${draw(back)}${eyes.map(x => x.slice(0, 7).join('')).join('')}${draw(front)}${draw(sad ? low : smile)}${eyes.map(x => x[7]).join('')}${part == null ? '' : `<circle cx="120" cy="120" r="114" fill="none" stroke="#10181A" stroke-width="8"/><path d="M120 6A114 114 0 0 1 120 234A114 114 0 0 1 120 6" fill="none" stroke="#FFC23D" stroke-width="8" stroke-dasharray="${n(ring * part)} ${n(ring)}"/>`}${dark ? '<rect width="240" height="240" fill="#000000" fill-opacity="0.56"/>' : ''}</g></svg>`;
}
