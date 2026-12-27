import { WORLD, HOME, NEAR } from './dunya';
import { BEAT, type Frame, type Kind } from './character';
import { RED, isWide, moon, type Pad } from './panels';
import { ART } from './pet-art';
import type { Pet, Place, State } from './store';
import { CLOUD, box, cut, mix, n, text, widthOf } from './svg';
import { tripOf, type Ride, type Spot, type Trip } from './trips';
import { clockAt } from './weather';
import type { Leg } from './yol';

type Going = NonNullable<Pet['trip']>;
/** Yolun bu kısmında varır, bu kısmında geri döner; arası gezmek */
const [ARRIVE, LEAVE] = [0.42, 0.58];
/** done: gezinin tamamı, at: evden varış yerine kadar yolun neresi, ikisi de 0-1 */
export function progressOf(t: Going, now: number) {
  const done = Math.max(0, Math.min(1, (now - t.from) / (t.back - t.from)));
  const leg: 'git' | 'kal' | 'don' = done < ARRIVE ? 'git' : done > LEAVE ? 'don' : 'kal';
  return { done, leg, at: leg === 'git' ? done / ARRIVE : leg === 'don' ? (1 - done) / (1 - LEAVE) : 1 };
}
const big = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
export const tripNews = (t: Going, trip: Trip, now: number) => {
  const { leg } = progressOf(t, now);
  return leg === 'git' ? `${trip.to} yolunda` : leg === 'kal' ? big(trip.where) : `${big(trip.where)}n dönüyor`;
};
export const backAt = (back: number, now: number) => `${new Date(back).getDate() === new Date(now).getDate() ? '' : 'Yarın '}${clockAt(back)} döner`;

type P = [x: number, y: number];
/** Evden varış yerine kavisli yol: t 0-1 arası nokta ve yolun o noktadaki eğimi */
export const road = (a: P, b: P, lift: number) => {
  const c: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - lift];
  const on = (t: number, i: 0 | 1) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i];
  return {
    at: (t: number): P => [on(t, 0), on(t, 1)],
    turn: (t: number) => {
      const d = (i: 0 | 1) => 2 * (1 - t) * (c[i] - a[i]) + 2 * t * (b[i] - c[i]);
      return (Math.atan2(d(1), Math.abs(d(0)) || 0.001) * 180) / Math.PI;
    },
    d: `M${n(a[0])} ${n(a[1])}Q${n(c[0])} ${n(c[1])} ${n(b[0])} ${n(b[1])}`,
  };
};

/** Karenin aracın iki yanında açtığı yer, aracın eninin katı: tozu, dalgası, bulutları sığar */
const SIDE = 0.45;
/** Uçağın bulutları kaç karede geçer; ötekiler dörtte bir döner */
const DRIFT = 12;

/** Aracın çevresinde uçuşanlar, aracın 275x275 kutusunda; iki yanına SIDE kadar taşar. i: kaçıncı kare */
function trail(by: Ride, i: number): string {
  const k = (i % 4) / 4;
  if (by === 'araba') return [0, 1, 2].map(j => { const u = (k + j / 3) % 1; return `<circle cx="${n(50 - u * 112)}" cy="${n(240 - u * 24)}" r="${n(7 + u * 14)}" fill="#F4EAD8" fill-opacity="${n(0.75 * (1 - u))}"/>`; }).join('');
  if (by === 'tekne') return [0, 1].map(j => `<path d="M${n(-60 - k * 44 + j * 14)} ${256 + j * 9}${'q11 -9 22 0t22 0'.repeat(9)}" fill="none" stroke="#FFFFFF" stroke-opacity="${j ? 0.5 : 0.85}" stroke-width="4.5" stroke-linecap="round"/>`).join('');
  if (by === 'roket') return [0, 1, 2].map(j => { const u = (k + j / 3) % 1; return `<circle cx="${n(24 - u * 60)}" cy="${n(204 + (j - 1) * 12 * u)}" r="${n(8 - u * 5)}" fill="${j ? '#FFD58A' : '#FF9A5A'}" fill-opacity="${n(1 - u)}"/>`; }).join('');
  // Bulutlar gidiş yönünün tersine akar: iri olanı önden geçer, küçüğü petin arkasında kaybolup öbür yanda belirir
  const clouds = [[6, 186, 0, 0], [4.2, 14, 0.45, 1]].map(([size, top, from, behind]) => {
    const u = (i / DRIFT + from) % 1;
    const x = 137 + (0.5 - u) * 490;
    const seen = Math.min(1, u * 5, (1 - u) * 5) * (behind ? Math.max(0, Math.min(1, (Math.abs(x - 137) - 85) / 40)) : 1);
    return seen > 0.02 ? `<path transform="translate(${n(x - 12 * size)} ${n(top - 5 * size)}) scale(${size})" d="${CLOUD}" fill="#FFFFFF" fill-opacity="${n(0.75 * seen)}"/>` : '';
  });
  return clouds.join('') + [0, 1].map(j => { const u = (k + j / 2) % 1; return `<path d="M${n(34 - u * 70)} ${150 + j * 46}h-${n(20 + u * 24)}" stroke="#FFFFFF" stroke-opacity="${n(0.8 * (1 - u))}" stroke-width="4" stroke-linecap="round"/>`; }).join('');
}
/** Varış yerinde büyüyen halka; u 0-1, k: çizimin ölçeği */
const ring = (x: number, y: number, u: number, k = 1) => `<ellipse cx="${n(x)}" cy="${n(y - k)}" rx="${n((4 + u * 10) * k)}" ry="${n((2 + u * 4) * k)}" fill="none" stroke="#FFFFFF" stroke-opacity="${n(0.9 * (1 - u))}" stroke-width="${n(1.6 * k)}"/>`;

/** Uzay: köşede dünya, ötede ay ya da istasyon */
function space(p: Pad, a: P, b: P, toMoon: boolean) {
  p.put(`<defs><linearGradient id="uzay" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0A0E24"/><stop offset="1" stop-color="#2A2350"/></linearGradient></defs>`, box(0, 0, p.w, p.h, 0, 'url(#uzay)'));
  for (let i = 0; i < 46; i++) {
    const r = (j: number) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
    p.put(`<circle cx="${n(r(1) * p.w)}" cy="${n(r(2) * p.h)}" r="${n(0.4 + r(3) * 0.9)}" fill="#FFFFFF" fill-opacity="${n(0.3 + r(4) * 0.6)}"/>`);
  }
  const R = Math.min(p.h * 0.44, p.w * 0.4);
  const [x, y] = [a[0] - R * 0.5, a[1] + R * 0.86];
  p.put(
    `<defs><clipPath id="dunya"><circle cx="${n(x)}" cy="${n(y)}" r="${n(R)}"/></clipPath></defs><circle cx="${n(x)}" cy="${n(y)}" r="${n(R + 4)}" fill="#8FD0F0" fill-opacity="0.22"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(R)}" fill="#2F7DAE"/>`,
    `<g clip-path="url(#dunya)"><g transform="translate(${n(x)} ${n(y)}) scale(${(R / 440).toFixed(4)}) translate(-240 330)"><path d="${WORLD.map(s => s[4]).join('')}" fill="#8CC29A" fill-rule="evenodd"/></g></g>`,
  );
  if (toMoon) p.put(`<circle cx="${n(b[0])}" cy="${n(b[1])}" r="21" fill="#FFF4D6" fill-opacity="0.16"/>`, moon(b[0], b[1], 15, 180));
  else
    p.put(
      `<g transform="translate(${n(b[0])} ${n(b[1])}) rotate(-18)">${box(-22, -6, 14, 12, 1.5, '#5FA8D8')}${box(8, -6, 14, 12, 1.5, '#5FA8D8')}<path d="M-22 0H-8M8 0H22M-15 -6V6M15 -6V6" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1"/>${box(-8, -4, 16, 8, 4, '#EDE6DA')}${box(-3, -9, 6, 18, 3, '#D8CFC0')}</g>`,
    );
}

/** Haritadaki yeri: boylam enleme göre daralır, y aşağı artar (dunya.ts) */
const onMap = (q: Pick<Place, 'lat' | 'lon'>): P => [q.lon * 0.8, -q.lat];
/** Harita: yolun iki ucu kutuya sığacak kadar yaklaşır, kart baştan başa dolar. İki ucun, ardından more'dakilerin karttaki yerini verir */
export function chart(p: Pad, from: P, to: P, [ax, ay, aw, ah]: number[], more: P[] = []): [P, P, ...P[]] {
  const { t } = p;
  // Çok yakın yerde yol görünür kalsın diye en çok bu kadar yaklaşır
  const k = Math.min(aw / (Math.abs(to[0] - from[0]) || 0.01), ah / (Math.abs(to[1] - from[1]) || 0.01), aw / 0.12);
  const [mx, my] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const [cx, cy] = [ax + aw / 2, ay + ah / 2];
  const [l, r, u, d] = [mx - cx / k, mx + (p.w - cx) / k, my - cy / k, my + (p.h - cy) / k];
  const near = l > NEAR[0] && r < NEAR[1] && u > NEAR[2] && d < NEAR[3];
  const [shapes, dot] = near ? [HOME, 100] : [WORLD, 10];
  const [sea, land] = [mix(mix(t.ground[1], t.accent, 0.12), '#1F6C8C', 0.42), mix(mix(t.accent, '#7FB08A', 0.4), t.ground[1], 0.42)];
  p.put(box(0, 0, p.w, p.h, 0, sea));
  // Enlem ve boylam çizgileri, aralığı yakınlığa göre
  const gap = [40, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05].find(g => g * k < p.w * 0.45) ?? 0.05;
  let grid = '';
  for (let x = Math.ceil(l / gap) * gap; x < r; x += gap) grid += `M${n(cx + (x - mx) * k)} 0V${n(p.h)}`;
  for (let y = Math.ceil(u / gap) * gap; y < d; y += gap) grid += `M0 ${n(cy + (y - my) * k)}H${n(p.w)}`;
  const seen = shapes.filter(s => s[1] > l && s[0] < r && s[3] > u && s[2] < d).map(s => s[4]).join('');
  p.put(
    `<g transform="translate(${n(cx - mx * k)} ${n(cy - my * k)}) scale(${(k / dot).toFixed(5)})"><path d="${seen}" fill="${land}" fill-rule="evenodd" stroke="${mix(land, '#FFFFFF', 0.35)}" stroke-width="${((0.9 * dot) / k).toFixed(3)}" stroke-linejoin="round"/></g>`,
    `<path d="${grid}" fill="none" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="0.8"/>`,
  );
  const spot = (q: P): P => [cx + (q[0] - mx) * k, cy + (q[1] - my) * k];
  return [spot(from), spot(to), ...more.map(spot)];
}

/** Kartın köşeleri, yazıların altındaki gölgeler; ardından gelen her şey kartın içinde kalır, </g> ile biter */
export const card = (p: Pad) => `<defs><clipPath id="kart">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath><linearGradient id="ust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06141A" stop-opacity="0.62"/><stop offset="1" stop-color="#06141A" stop-opacity="0"/></linearGradient><linearGradient id="alt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06141A" stop-opacity="0"/><stop offset="0.55" stop-color="#06141A" stop-opacity="0.66"/><stop offset="1" stop-color="#06141A" stop-opacity="0.8"/></linearGradient></defs><g clip-path="url(#kart)">`;
export const SHADES = (p: Pad) => box(0, 0, p.w, 80, 0, 'url(#ust)') + box(0, p.h - 74, p.w, 74, 0, 'url(#alt)') + '</g>';
const [ENVELOPE, LOVE] = ['M0 0H76V52H0Z', 'M38 41C30 34 25 29 25 23.5A6.8 6.8 0 0 1 38 20.5A6.8 6.8 0 0 1 51 23.5C51 29 46 34 38 41Z'];

/** Haritada iki ayrı nokta olacak kadar uzak mı */
const apart = (a: Place, b: Place) => Math.hypot(a.lat - b.lat, a.lon - b.lon) > 0.05;
/** Şehirlerden biri bilinmiyorsa haritanın yerine geçen gökyüzü */
/** clear: sol üstte büyük yazı var, orası bulutsuz kalır */
function heaven(p: Pad, clear = false) {
  const { t } = p;
  p.put(`<defs><linearGradient id="gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(t.ground[1], '#1F5C8C', 0.55)}"/><stop offset="1" stop-color="${mix(t.accent, '#F2B48A', 0.45)}"/></linearGradient></defs>`, box(0, 0, p.w, p.h, 0, 'url(#gok)'));
  for (const [x, y, k, o] of [[0.74, 0.62, 2.8, 0.4], ...(clear && p.w < 200 ? [] : [[0.62, 0.16, 1.6, 0.28]]), ...(clear ? [] : [[0.08, 0.3, 2.2, 0.35], [0.3, 0.72, 1.8, 0.3]])]) p.put(`<path transform="translate(${n(p.w * x)} ${n(p.h * y)}) scale(${k})" d="${CLOUD}" fill="#FFFFFF" fill-opacity="${o}"/>`);
}
/** Kuş uçuşu, km */
export function distance(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Kuş uçuşu, on kilometreye yuvarlanmış */
export const kmOf = (...ends: Parameters<typeof distance>) => Math.round(distance(...ends) / 10) * 10;
/**
 * Kavuşma haritası: iki şehir, aralarındaki yol, yürünen kısımlar. u, v: her birinin aldığı yol, 0-1; toplamları 1 olunca buluşurlar.
 * İki petin ayak basacağı yerleri verir; V petin boyu, gün gelmeden birbirlerine değmezler.
 */
export function drawMeeting(p: Pad, from: Place | undefined, to: Place | undefined, area: number[], [u, v]: [number, number], V: number): [P, P] {
  const { t } = p;
  const [ax, ay, aw, ah] = area;
  p.put(card(p));
  let [a, b]: [P, P] = [[ax, ay + ah * 0.8], [ax + aw, ay + ah * 0.8]];
  const map = !!from && !!to && apart(from, to);
  if (map) [a, b] = chart(p, onMap(from), onMap(to), area);
  else {
    heaven(p, true);
    p.put(`<path d="M0 ${n(ay + ah * 0.86)}Q${n(p.w * 0.3)} ${n(ay + ah * 0.68)} ${n(p.w * 0.55)} ${n(ay + ah * 0.8)}T${n(p.w)} ${n(ay + ah * 0.76)}V${n(p.h)}H0Z" fill="${mix(t.ground[1], '#7FB08A', 0.42)}"/>`);
  }
  const way = road(a, b, Math.min(16, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.18));
  const part = (u: number, v: number) => Array.from({ length: 13 }, (_, i) => way.at(u + ((v - u) * i) / 12)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
  p.put(SHADES(p), `<path d="${way.d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7"/>`);
  if (u + v > 0) p.put(`<path d="M${part(0, u)}M${part(1, 1 - v)}" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  for (const [x, y] of [a, b]) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="4.4" fill="${t.ground[1]}" stroke="#FFFFFF" stroke-width="2.2"/>`);
  let [A, B] = [way.at(u), way.at(1 - v)];
  const gap = V * (u + v < 1 ? 0.86 : 0.6);
  const dir = b[0] < a[0] ? -1 : 1;
  if (!v && u < 1) {
    // Orada bekleyene yandan gelen bir adım geride durur; yukarıdan ya da aşağıdan gelen birkaç adım gerideyken de değiyorsa yolda kalır, bekleyen yerine en yakın yana çekilir
    const near = (q: P) => Math.abs(B[0] - q[0]) < gap && Math.abs(B[1] - q[1]) < V * 0.9;
    if (near(A)) {
      const back = [0.04, 0.08, 0.12].map(q => way.at(Math.max(0, u - q))).find(q => !near(q));
      if (back) A = back;
      else if (Math.abs(b[0] - a[0]) > gap) A = [B[0] - dir * gap, A[1]];
      else {
        // Sayının altındaysa sola biraz daha yer vardır
        const [left, right] = [A[0] - gap >= ax + V * (B[1] - V > 72 ? -0.12 : 0.12), A[0] + gap + V * 0.42 <= p.w];
        B = [A[0] + (left && (b[0] <= A[0] || !right) ? -gap : gap), B[1]];
      }
    }
  } else if (Math.abs(B[0] - A[0]) < gap) {
    const [x, y] = [Math.max(gap / 2 + V * 0.42, Math.min(p.w - gap / 2 - V * 0.42, (A[0] + B[0]) / 2)), (A[1] + B[1]) / 2];
    [A, B] = [[x - (dir * gap) / 2, y], [x + (dir * gap) / 2, y]];
  }
  const inside = ([x, y]: P): P => [Math.max(V * 0.42, Math.min(p.w - V * 0.42, x)), Math.max(ay, y)];
  return [inside(A), inside(B)];
}

/** Yer işareti; ucu tam yerin üstündedir */
export const pin = ([x, y]: P) => `<path transform="translate(${n(x)} ${n(y)})" d="M0 0C-7 -8 -8.5 -11 -8.5 -14.5A8.5 8.5 0 0 1 8.5 -14.5C8.5 -11 7 -8 0 0Z" fill="${RED}" stroke="#FFFFFF" stroke-width="1.6"/><circle cx="${n(x)}" cy="${n(y - 14.5)}" r="3.2" fill="#FFFFFF"/>`;
/** Tek başına yürüyüşün haritası (yol.ts): yürünen yol dolu, kalanı kesik, her yer bir nokta, sıradaki iğneli. Petin ayak basacağı yeri ve gittiği yanı verir */
export function drawLeg(p: Pad, { stops, i, u }: Leg, area: number[], V: number): { at: P; back: boolean } {
  const all = stops.map(onMap);
  const [xs, ys] = [0, 1].map(k => all.map(q => q[k]));
  p.put(card(p));
  const spots = chart(p, [Math.min(...xs), Math.max(...ys)], [Math.max(...xs), Math.min(...ys)], area, all).slice(2);
  const [a, b] = [spots[i], spots[i + 1]];
  const here: P = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const line = (list: P[]) => list.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
  p.put(SHADES(p), `<path d="M${line([here, ...spots.slice(i + 1)])}" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7"/><path d="M${line([...spots.slice(0, i + 1), here])}" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  spots.forEach(([x, y], k) => p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${k ? 3 : 4.4}" fill="${k > i ? p.t.ground[1] : '#FFFFFF'}" stroke="#FFFFFF" stroke-width="${k ? 1.6 : 2.2}"/>`));
  // Varmak üzereyken iğne petin arkasında kalırdı. 26: iğnenin boyu
  if (Math.abs(b[0] - here[0]) > V * 0.45 || b[1] - here[1] > 26 || here[1] - b[1] > V) p.put(pin(b));
  return { at: [Math.max(V * 0.42, Math.min(p.w - V * 0.42, here[0])), Math.max(area[1], here[1])], back: b[0] < a[0] };
}

/** Zarfı götüren pet: bir şehirden ötekine haritanın üstünde uçar. Şehirlerden biri bilinmiyorsa ya da ikisi aynı yerdeyse gökyüzünde. once: sekiz saniyede bir kez uçar (mailRound), kareleri sıktır */
export function drawCourier(p: Pad, s: State, kind: Kind, from: Place | undefined, to: Place | undefined, news: string, under: string, once = false): void {
  const { t } = p;
  const wide = isWide(p.W, p.H);
  const V = wide ? Math.min(p.h * 0.52, 74) : Math.min(p.h * 0.34, p.w * 0.44);
  const stand = V * 0.62;
  const top = (wide ? 6 : 31) + stand;
  const area = [wide ? p.w * 0.36 : 26, top, wide ? p.w * 0.64 - 34 : p.w - 52, Math.max(12, p.h - (wide ? 40 : 46) - top)];
  let [a, b]: [P, P] = [[area[0], area[1] + area[3]], [area[0] + area[2], area[1] + area[3] * 0.3]];
  p.put(card(p));
  if (from && to && apart(from, to)) [a, b] = chart(p, [from.lon * 0.8, -from.lat], [to.lon * 0.8, -to.lat], area);
  else heaven(p);
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const way = road(a, b, Math.min(22, far * 0.24));
  p.put(SHADES(p), `<path d="${way.d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7"/>`);
  p.put(`<circle cx="${n(a[0])}" cy="${n(a[1])}" r="4.6" fill="${t.ground[1]}" stroke="#FFFFFF" stroke-width="2.2"/><path transform="translate(${n(b[0] - 13)} ${n(b[1] - 14)}) scale(0.34)" d="M38 68C14 48 2 34 2 20A18 18 0 0 1 38 12A18 18 0 0 1 74 20C74 34 62 48 38 68Z" fill="${RED}" stroke="#FFFFFF" stroke-width="5"/>`);
  const art = `arac_${kind}_ucak`;
  if (art in ART) {
    const go = b[0] < a[0] ? -1 : 1;
    const STEPS = once ? 34 : 18;
    // Bir kez uçan, sahne kalkana kadar (8,2 sn) vardığı yerde bekler
    // Yunuslama beşer derecedir: aynı duran kareler ana ekranda tek resim olur
    const frames: (Frame & { x: number; y: number })[] = Array.from({ length: STEPS + (once ? 8 : 5) }, (_, i) => {
      // Kalbin hemen önünde durur
      const u = Math.min(1, i / STEPS) * 0.86;
      const [x, y] = way.at(u);
      const over = `<g transform="translate(${i % 2 ? 4 : 0} ${i % 2 ? 188 : 194}) rotate(-8)"><path d="${ENVELOPE}" fill="#FFF6E6" stroke="#C9A98A" stroke-width="3" stroke-linejoin="round"/><path d="M0 2L38 28L76 2" fill="none" stroke="#C9A98A" stroke-width="3" stroke-linejoin="round"/><path d="${LOVE}" fill="#E8566B"/></g>`;
      return { art, sx: go, sy: 1, turn: Math.round((Math.max(-20, Math.min(20, way.turn(u))) * 0.8) / 5) * 5 * go, dx: 0, dy: 0, over: go < 0 ? `<g transform="translate(275 0) scale(-1 1)">${over}</g>` : over, x: Math.max(2, Math.min(p.w - V - 2, x - V / 2)) * p.k, y: Math.max(wide ? 2 : 26, y - stand) * p.k };
    });
    p.native('FLIP', 0, 0, p.w, p.h, { every: once ? 200 : BEAT, w: V * p.k, h: V * p.k, frames: s.motion ? frames : [frames[STEPS >> 1]] });
  }
  const room = wide ? p.w * 0.6 : p.w - 30;
  const size = (label: string, most: number, bold: boolean) => { let z = most; while (z > 10 && widthOf(label, z, bold) > room) z -= 0.5; return z; };
  const [z1, z2] = [size(news, wide ? 18 : 15, true), size(under, 13.5, false)];
  p.put(text(cut(news, room, z1, true), 16, wide ? 30 : 25, z1, '#FFFFFF', { bold: true }), text(cut(under, room, z2), 16, p.h - 14, z2, '#E8F1F1'));
}

/**
 * Pet gezideyken yerinde duran sahne: haritada işaretli yer, yolda kendi aracı, altta ilerleme ve dönüş saati.
 * Oynayan ne varsa (araç, tozu, bulutları) tek kare oynatıcısındadır, yol durur: her oynatıcı bütün ana ekranı kendi saatinde baştan
 * çizdirir, aralıkları eşit olsa da çizimleri birleşmez.
 */
export function drawTrip(p: Pad, s: State, now: number, going: Going): string {
  const trip = tripOf(going.id);
  if (!trip) return '';
  const { t } = p;
  const { done, at, leg } = progressOf(going, now);
  const wide = isWide(p.W, p.H);
  const V = wide ? Math.min(p.h * 0.52, 74) : Math.min(p.h * 0.33, p.w * 0.42);
  const air = trip.by === 'ucak' || trip.by === 'roket';
  /** Uçan yolun üstünde, giden yolun ucunda durur */
  const stand = V * (air ? 0.62 : 0.94);
  const top = (wide ? 6 : 31) + stand;
  const area = [wide ? p.w * 0.5 : 28, top, wide ? p.w * 0.5 - 34 : p.w - 56, Math.max(12, p.h - (wide ? 18 : 54) - top)];
  const home: Spot = trip.from ?? [s.place.lat, s.place.lon];
  p.put(card(p));
  let [a, b]: [P, P] = [[area[0], area[1] + area[3]], [area[0] + area[2], area[1]]];
  if (trip.at) [a, b] = chart(p, [home[1] * 0.8, -home[0]], [trip.at[1] * 0.8, -trip.at[0]], area);
  else {
    [a, b] = wide ? [[p.w * 0.52, p.h * 0.72], [p.w - 34, p.h * 0.34]] : [[p.w * 0.27, p.h * 0.66], [p.w - 30, p.h * 0.34]];
    space(p, a, b, trip.to === 'Ay');
  }
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const way = road(a, b, air ? Math.min(18, far * 0.2) : Math.min(9, far * 0.1));
  // Yolun tamamı kesik; arkada kalan kısmı dolu
  p.put(SHADES(p), `<path d="${way.d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7"/>`);
  const passed = Array.from({ length: 25 }, (_, i) => way.at(leg === 'don' ? 1 - (i / 24) * (1 - at) : (i / 24) * at)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
  p.put(`<path d="M${passed}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);
  p.put(`<circle cx="${n(a[0])}" cy="${n(a[1])}" r="4.6" fill="${t.ground[1]}" stroke="#FFFFFF" stroke-width="2.2"/>`);
  // Varınca halka aracın karelerinde büyür
  if (trip.at) p.put(leg === 'kal' ? '' : ring(b[0], b[1], 0.5), pin(b));

  // Araç: aynı birkaç resim, yerleri değişerek sallanır
  const back = leg === 'don' ? (b[0] < a[0] ? 1 : -1) : b[0] < a[0] ? -1 : 1;
  const [vx, vy] = way.at(at);
  // Varınca işaretin yanına park eder
  const x = Math.max(2, Math.min(p.w - V - 2, vx - V / 2 - (leg === 'kal' ? back * V * 0.55 : 0)));
  const y = Math.max(wide ? 2 : 26, vy - stand);
  const pitch = leg === 'kal' ? 0 : Math.max(-22, Math.min(22, way.turn(at) * (leg === 'don' ? -1 : 1))) * (air ? 0.8 : 0.4);
  const sway = { araba: [0, 0.9, 0, -0.7], ucak: [0, 1.2, 2, 1.2], tekne: [-2.4, 0, 2.4, 0], roket: [0.5, -0.5, 0.5, -0.5] }[trip.by];
  const lift = { araba: [0, -1.8, -0.3, -1.3], ucak: [0, -1.6, -2.6, -1.6], tekne: [0, -1.2, 0, -1.2], roket: [0, -0.8, 0.4, -0.5] }[trip.by];
  const art = `arac_${trip.kind}_${trip.by}`;
  const mirror = (inner: string) => (back < 0 ? `<g transform="translate(275 0) scale(-1 1)">${inner}</g>` : inner);
  const k = p.k;
  if (art in ART) {
    const [side, stays] = [V * SIDE, leg === 'kal'];
    const left = Math.max(0, x - side);
    const count = stays ? 4 : trip.by === 'ucak' ? DRIFT : 8;
    const frames: (Frame & { x: number; y: number })[] = Array.from({ length: s.motion ? count : 1 }, (_, i) => {
      const [up, u] = [lift[i % 4], 275 / V];
      const over = !stays ? mirror(trail(trip.by, i)) : trip.at ? ring((b[0] - x) * u, (b[1] - y - up) * u, 0.1 + i * 0.25, u) : '';
      // Yolda biraz öne, biraz geriye kayar
      return { art, sx: back, sy: 1, turn: pitch * back + sway[i % 4], dx: 0, dy: 0, over: over && `<g transform="translate(${n(275 * SIDE)} 0)">${over}</g>`, x: (x - side - left + (stays ? 0 : 2.6 * Math.sin((i / count) * 2 * Math.PI))) * k, y: (up + 3) * k };
    });
    p.native('FLIP', left, y - 3, Math.min(p.w, x + V + side) - left, V + 6, { every: BEAT, w: V * (1 + 2 * SIDE) * k, h: V * k, frames });
  }

  // Yazılar ve ilerleme çubuğu; ortadaki işaret varış yeridir
  const news = tripNews(going, trip, now);
  const when = backAt(going.back, now);
  const bw = wide ? p.w * 0.46 : p.w - 32;
  const by = wide ? p.h - 20 : p.h - 34;
  const fitTo = (label: string, room: number, size: number, bold: boolean) => { let z = size; while (z > 10 && widthOf(label, z, bold) > room) z -= 0.5; return z; };
  const z = fitTo(news, wide ? p.w * 0.5 : p.w - 30, wide ? 18 : 15, true);
  p.put(text(cut(news, wide ? p.w * 0.5 : p.w - 30, z, true), 16, wide ? 32 : 25, z, '#FFFFFF', { bold: true }));
  const y2 = fitTo(when, bw, wide ? 15 : 13.5, false);
  p.put(text(when, 16, wide ? 53 : p.h - 13, y2, '#E8F1F1'));
  p.put(box(16, by, bw, 6, 3, '#FFFFFF', 'fill-opacity="0.28"'), box(16, by, Math.max(6, bw * done), 6, 3, t.accent), `<circle cx="${n(16 + bw / 2)}" cy="${n(by + 3)}" r="2.6" fill="${RED}" stroke="#FFFFFF" stroke-width="1"/><circle cx="${n(16 + Math.max(3, bw * done))}" cy="${n(by + 3)}" r="5.5" fill="#FFFFFF"/><circle cx="${n(16 + Math.max(3, bw * done))}" cy="${n(by + 3)}" r="3.2" fill="${t.accent}"/>`);
  return `${news}. ${when}`;
}
