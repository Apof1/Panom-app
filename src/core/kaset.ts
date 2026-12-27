import type { Media } from '../../modules/panom-yerel';
import type { Drawing } from './drawings';
import { Pad, RED, command, fit, isLow, openPlayer, playGlyph, type Live } from './panels';
import type { State } from './store';
import { box, cut, n, path, polar, text, widthOf } from './svg';
import { themeOf } from './themes';

export const [PAPER, INK, FAINT, LINE, TAPE, GLASS, HUB, HOLE] = ['#F3EEE2', '#20282A', '#4B585B', '#C24B3A', '#6E4833', '#1E2928', '#EFEBE1', '#0F1718'];
type Box = { x: number; y: number; w: number; h: number };

/** Sığmayan adın sonundaki ekler sırayla düşer: "[Remastered 2019]", "(Akustik)", " - Canlı" */
export function shorten(name: string, room: number, size: number): string {
  let q = name;
  while (widthOf(q, size, true) > room) {
    const next = q.replace(/\s*(?:[([][^()[\]]*[)\]]|\s[-–]\s.*)$/, '');
    if (!next || next === q) break;
    q = next;
  }
  return q;
}

/** Makaralar pencerenin ortasından bu kadar yanda durur */
const far = (o: Box) => (o.w - o.h) / 2;
const hubOf = (o: Box) => o.h * 0.29;
/** Göbekler, altı dişli. Alttaki dönen karelerle aynı yerdedir */
const hubs = (o: Box, turn: number) => [-1, 1].map(side => {
  const [x, y, r] = [o.x + o.w / 2 + side * far(o), o.y + o.h / 2, hubOf(o)];
  const teeth = [0, 60, 120, 180, 240, 300].map(a => `M${polar(x, y, r * 0.78, a + turn).map(n).join(' ')}L${polar(x, y, r * 0.46, a + turn).map(n).join(' ')}`);
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${HUB}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.74)}" fill="${HOLE}"/>${path(teeth.join(''), HUB, r * 0.22)}`;
}).join('');
/** Pencerenin içi: soldaki makara biter, sağdaki dolar; sargının alanı kalan şerit kadardır. gap: kenar çizgisinin içinde kalan pay */
export function reels(o: Box, done: number, gap = 0): string {
  const [cx, cy, R, r] = [o.x + o.w / 2, o.y + o.h / 2, far(o) * 0.92, hubOf(o) * 1.14];
  const ring = (x: number, q: number, color: string, alpha: number, w: number) => `<circle cx="${n(x)}" cy="${n(cy)}" r="${n(q)}" fill="none" stroke="${color}" stroke-opacity="${alpha}" stroke-width="${n(w)}"/>`;
  const packs = [[-1, 1 - done], [1, done]].map(([side, part]) => {
    const [x, q] = [cx + side * far(o), Math.sqrt(r * r + part * (R * R - r * r))];
    return `<circle cx="${n(x)}" cy="${n(cy)}" r="${n(q)}" fill="${TAPE}"/>${ring(x, (q + r) / 2, '#000000', 0.13, (q - r) * 0.5)}${ring(x, q - 0.5, '#FFFFFF', 0.28, 1)}`;
  });
  const marks = [-2, -1, 0, 1, 2].map(i => `M${n(cx + i * o.h * 0.13)} ${n(cy - o.h * (i ? 0.1 : 0.17))}V${n(cy + o.h * (i ? 0.1 : 0.17))}`);
  return `<clipPath id="pencere">${box(o.x + gap, o.y + gap, o.w - 2 * gap, o.h - 2 * gap, o.h / 2 - gap, '#FFFFFF')}</clipPath><g clip-path="url(#pencere)">${box(o.x, o.y, o.w, o.h, 0, GLASS)}${path(marks.join(''), '#FFFFFF', o.h * 0.025, 'stroke-opacity="0.32"')}${packs.join('')}</g>${hubs(o, 0)}`;
}

/** Göbek diş aralığını üç karede geçer; şerit bütün şarkıda STEPS adımda sağa sarılır */
const [TURN_MS, STEPS] = [250, 8];
/**
 * Şeridin kareleri kurulduğu andan başlar ve şarkı boyunca döner. Ana ekran, yeniden çizilen oynatıcıyı kaldığı kareden sürdürür:
 * aynı şarkıda kareler aynı kalır, şarkı ya da yeri değişince (odd) önündeki dokunma alanlarının sayısı değişir, oynatıcı ilk kareden kurulur.
 * shortcut: oynatıcı ana ekran görünmezken durur, şerit sonraki çizime kadar geride kalır; süreç şarkının ortasında ölürse sıra unutulur, o şarkıda ileride de kalabilir.
 * Yeni APK'da kareyi MediaWatch'un saniyelik güncellemesi seçerse ikisi de biter.
 */
let tape = { song: '', zero: 0, done: 0, odd: false };
function tapeOf(m: Media, done: number, now: number) {
  const [song, zero] = [`${m.title}|${m.artist}|${m.length}`, now - (m.at ?? 0)];
  if (song !== tape.song || Math.abs(zero - tape.zero) > 4000) tape = { song, zero, done, odd: !tape.odd };
  return tape;
}

/** Müziğin “Kaset” görünümü: şarkı kapağının renginde bir kasettir, adı etiketinde yazar */
export function cassette(s: State, W: number, H: number, now: number, live: Live, preview: boolean): Drawing {
  // Genişte tuşlar yanında durur: kaset kendi oranında kalır. Uzun boyda artan yere kapağı gelir, kaset önünde durur
  const [wide, low] = [W / H >= 1.6, isLow(W, H)];
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? 96 : wide ? 132 : 168, 1.6);
  const { t } = p;
  const m = live.media ?? null;
  const on = !!m?.playing;
  const M = 9;
  const kh = wide ? 0 : Math.max(40, Math.min(64, p.h * 0.15));
  const w = wide ? Math.min(p.w * (low ? 0.6 : 0.68), (p.h - 2 * M) * (low ? 2.1 : 1.52)) : p.w - 2 * M;
  const room = p.h - 2 * M - (wide ? 0 : kh + 8);
  const h = wide || w / 1.24 > room - 34 ? room : w / 1.3;
  const spare = room - h;
  const [x, y] = [M, M + spare];
  p.tap(0, 0, p.w, p.h, openPlayer(live));

  const jpeg = (data: string, clip: string, o: Box, how: string, more = '') => `<image clip-path="url(#${clip})" x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" preserveAspectRatio="${how}" ${more} xlink:href="data:image/jpeg;base64,${data}"/>`;
  const edge = (o: Box, r: number, alpha: number) => box(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1, r - 0.5, 'none', `stroke="#FFFFFF" stroke-opacity="${n(alpha)}" stroke-width="1"`);
  /** Kapağın renginde plastik: dört yana dönük renk alanlarının ortalaması, lekesiz */
  const plastic = (id: string, o: Box, r: number) => `<clipPath id="${id}">${box(o.x, o.y, o.w, o.h, r, '#FFFFFF')}</clipPath>` + (m?.flow?.length ? m.flow.map((data, i) => jpeg(data, id, o, 'none', `opacity="${n(1 / (i + 1))}"`)).join('') : box(o.x, o.y, o.w, o.h, r, t.ground[0]) + box(o.x, o.y, o.w, o.h, r, t.accent, 'fill-opacity="0.35"'));
  /** Kapak; yoksa boş kasetin kâğıdı ve üç renk çizgisi, deep: çizgilerin kapladığı pay */
  const cover = (clip: string, o: Box, deep: number) => (m?.art ? jpeg(m.art, clip, o, 'xMidYMid slice') : `<g clip-path="url(#${clip})">${box(o.x, o.y, o.w, o.h, 0, PAPER)}${[t.sun, RED, t.accent].map((c, i) => box(o.x, o.y + o.h * ((1 - deep) / 2 + (i * deep) / 3), o.w, (o.h * deep) / 3 + 0.5, 0, c)).join('')}</g>`);
  p.put('<defs><linearGradient id="plastik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.32"/><stop offset="0.1" stop-color="#FFFFFF" stop-opacity="0.1"/><stop offset="0.75" stop-color="#FFFFFF" stop-opacity="0.04"/><stop offset="1" stop-color="#000000" stop-opacity="0.22"/></linearGradient></defs>');
  if (spare) {
    const card: Box = { x: x + 5, y: M, w: w - 10, h: spare + 16 };
    p.put(`<clipPath id="kapak">${box(card.x, card.y, card.w, card.h, 9, '#FFFFFF')}</clipPath>`, cover('kapak', card, 0.3), edge(card, 9, 0.3));
  }
  const [shell, r]: [Box, number] = [{ x, y, w, h }, Math.min(11, h * 0.09)];
  p.put(box(x - 1, y - (spare ? 2 : -1), w + 2, h + (spare ? 4 : 1.5), r + 1, '#000000', 'fill-opacity="0.2"'), plastic('govde', shell, r), box(x, y, w, h, r, 'url(#plastik)'), edge(shell, r, 0.38));

  // Etiket: üstte ad ve söyleyen, altında kapaktan bir şerit; boş kasette üç renk çizgi
  const [side, top, foot] = [Math.max(7, w * 0.05), Math.max(5, h * 0.055), h * (low ? 0.1 : 0.21)];
  const [lx, ly, lw, lh] = [x + side, y + top, w - 2 * side, h - top - foot];
  const [title, artist] = m ? [m.title, m.artist] : ['Müzik', live.access ? 'Çalan bir şey yok' : 'Şarkı için izin ver'];
  const most = low || w < 150 ? 15.5 : 20;
  const least = Math.min(most, wide ? 14.5 : 12.6);
  const name = shorten(title, lw - 16, least);
  const z = fit(name, lw - 16, most, least);
  const su = fit(artist, lw - 16, 12.6, 11.4);
  const strip = most + 23.6;
  const art: Box = { x: lx, y: ly + strip, w: lw, h: lh - strip };
  p.put(`<clipPath id="etiket">${box(lx, ly, lw, lh, 5, '#FFFFFF')}</clipPath>`, box(lx, ly, lw, lh, 5, PAPER), cover('etiket', art, 1));
  p.put(text(cut(name, lw - 16, z, true), lx + 8, ly + 3 + most * 0.86 - (most - z) * 0.3, z, INK, { bold: true }), text(cut(artist, lw - 16, su), lx + 8, ly + most + 16, su, FAINT), path(`M${n(lx + 7)} ${n(art.y - 2.6)}H${n(lx + lw - 7)}`, LINE, 1.3));
  if (widthOf(name, z, true) < lw - 46) p.put(box(lx + lw - 24, ly + 6, 16, 16, 4, 'none', `stroke="${LINE}" stroke-width="1.4"`), text('A', lx + lw - 16, ly + 18, 12, LINE, { bold: true, anchor: 'middle' }));

  // Pencere
  const ph = Math.min(art.h - (low ? 5 : 7), art.w * 0.3);
  const pw = Math.min(art.w - 10, ph * 3.7);
  const pane: Box = { x: x + (w - pw) / 2, y: art.y + (art.h - ph) / 2, w: pw, h: ph };
  // Süresi bilinmeyenin şeridi ortadadır, boş kasetinki başta
  const done = m?.length ? Math.max(0, Math.min(1, (m.at ?? 0) / m.length)) : m ? 0.5 : 0;
  p.put(reels(pane, done), box(pane.x + 0.5, pane.y + 0.5, pw - 1, ph - 1, ph / 2, 'none', 'stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.2"'));

  // Alttaki ağız, delikler ve vidalar
  if (!low) {
    const [mw, mh, cx] = [w * 0.6, foot * 0.74, x + w / 2];
    p.put(`<path d="M${n(cx - mw / 2)} ${n(y + h - 0.5)}L${n(cx - mw / 2 + mh * 0.3)} ${n(y + h - mh)}H${n(cx + mw / 2 - mh * 0.3)}L${n(cx + mw / 2)} ${n(y + h - 0.5)}Z" fill="#000000" fill-opacity="0.16" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="0.9"/>`);
    p.put(...[-0.33, -0.15, 0.15, 0.33].map((q, i) => `<circle cx="${n(cx + q * mw)}" cy="${n(y + h - mh * (i % 3 ? 0.4 : 0.5))}" r="${n(mh * (i % 3 ? 0.12 : 0.17))}" fill="${HOLE}" fill-opacity="0.55"/>`), ...[x + side * 0.9, x + w - side * 0.9].map(a => `<circle cx="${n(a)}" cy="${n(y + h - foot * 0.4)}" r="${n(Math.min(3.4, foot * 0.11))}" fill="#FFFFFF" fill-opacity="0.55"/>`));
  }

  // Teybin tuşları: ortadaki kasetin plastiğinden, çalarken basılı durur
  const bank: Box = wide ? { x: x + w + 8, y: M, w: p.w - x - w - 8 - M, h: p.h - 2 * M } : { x: M, y: p.h - M - kh, w: p.w - 2 * M, h: kh };
  const row = !wide || bank.w > bank.h * 1.1;
  const [kw, kk] = row ? [(bank.w - 10) / 3, bank.h] : [bank.w, (bank.h - 10) / 3];
  [-1, 0, 1].forEach((dir, i) => {
    const o: Box = { x: bank.x + (row ? i * (kw + 5) : 0), y: bank.y + (row ? 0 : i * (kk + 5)), w: kw, h: kk };
    const c: Box = { ...o, y: o.y + (!dir && on ? 3 : 0), h: o.h - 3 };
    const [mx, my] = [c.x + c.w / 2, c.y + c.h / 2];
    if (dir || !on) p.put(box(o.x, o.y + 3, o.w, o.h - 3, 8, '#000000', 'fill-opacity="0.28"'));
    p.tap(o.x - 2.5, o.y - 2.5, o.w + 5, o.h + 5, command(['previous', 'play', 'next'][i], ['Önceki şarkı', m ? (on ? 'Duraklat' : 'Çal') : 'Çal ya da duraklat', 'Sonraki şarkı'][i]));
    if (dir) {
      const q = Math.min(13, c.w * 0.3);
      p.put(box(c.x, c.y, c.w, c.h, 8, t.ground[0], 'fill-opacity="0.35"'), box(c.x, c.y, c.w, c.h, 8, 'url(#pane)'), edge(c, 8, t.pane * 1.9));
      p.put(...[-0.92, 0.02].map(a => `<path d="M${n(mx + dir * q * a)} ${n(my - q * 0.62)}L${n(mx + dir * q * (a + 0.9))} ${n(my)}L${n(mx + dir * q * a)} ${n(my + q * 0.62)}Z" fill="${t.ink}" stroke="${t.ink}" stroke-width="2" stroke-linejoin="round"/>`));
      return;
    }
    p.put(plastic('tus', c, 8), on ? box(c.x, c.y, c.w, c.h, 8, '#000000', 'fill-opacity="0.12"') : box(c.x, c.y, c.w, c.h, 8, 'url(#plastik)'), edge(c, 8, 0.5));
    // İşareti çizimdedir, MUSIC parçasında değil: o parça olsaydı MediaWatch çalarken saniyede bir bütün kareleri yeniden yollardı
    const ks = Math.min(34, c.h * 0.8, c.w * 0.86);
    p.put(playGlyph(on, mx, my, ks, '#FFFFFF'));
  });

  if (!on && !preview) tape.song = '';
  if (!on || !s.motion || preview) return p.done();
  /** Kareler tam dp'ye oturan bir alanda, duran çizimin üstüne çakışır */
  const reel = (o: Box, every: number, frames: string[]) => {
    const [l, u, e, b] = [Math.floor(o.x * p.k), Math.floor(o.y * p.k), Math.ceil((o.x + o.w) * p.k), Math.ceil((o.y + o.h) * p.k)].map(v => v / p.k);
    p.native('FLIP', l, u, e - l, b - u, { every, side: 500, frames: frames.map(q => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(l)} ${n(u)} ${n(e - l)} ${n(b - u)}" width="${n((e - l) * 3)}" height="${n((b - u) * 3)}">${q}</svg>` })) });
  };
  if ((m!.length ?? 0) > 20000) {
    const from = tapeOf(m!, done, now);
    if (from.odd) for (const _ of [0, 1]) p.tap(0, 0, 21 / p.k, 21 / p.k, openPlayer(live));
    reel(pane, Math.round(m!.length! / STEPS), Array.from({ length: STEPS }, (_, i) => reels(pane, (from.done + i / STEPS) % 1, 1)));
  }
  const hr = hubOf(pane) + 0.6;
  // Kasetin iki göbeği de saatin tersine döner
  reel({ x: x + w / 2 - far(pane) - hr, y: pane.y + ph / 2 - hr, w: 2 * (far(pane) + hr), h: 2 * hr }, TURN_MS, [0, -20, -40].map(a => hubs(pane, a)));
  return p.done();
}
