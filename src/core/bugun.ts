import { DAILY_KINDS, cardOf, openKinds, shotOf, type DailyKind } from './daily';
import type { Drawing } from './drawings';
import { between } from './konu';
import { Pad, bar, end, fit, isLow, isWide, mid, phone, type Panel } from './panels';
import { amount, paceOf, partOf, stepOf } from './plan';
import { dayKey, fromKey, isListed, type Goal, type State } from './store';
import { arc, box, cut, fill, icon, n, text, track, widthOf } from './svg';
import type { Shot } from './tarih';
import { themeOf } from './themes';
import { summit } from './zirve';

/** Türün rengi: aynı sırada duran kartlar ayırt edilsin. Animeninki uygulamadaki gibi vurgudur */
const TINT: Record<Exclude<DailyKind, 'anime'>, string> = { gorev: '#FFD58A', yemek: '#F0B27A', tarih: '#B9C7E8', yapi: '#A9D18E' };

const SHADOW = '#0B0F12';
/** Harfe sarılan yumuşak gölge */
const glow = (svg: string, w: number) => [1, 0.8, 0.6, 0.4, 0.2].map(k => svg.replace('fill="#FFFFFF"', `fill="none" stroke="${SHADOW}" stroke-opacity="0.09" stroke-width="${n(w * k)}" stroke-linejoin="round"`)).join('') + svg;
/** "Tarihte bugün"ün fotoğraflı hâli: resim bütün kartı kaplar, dev yıl ve altında ne olduğu sol alt köşede durur. more: başka olay da var */
function photoCard(s: State, x: Shot, photo: string, W: number, H: number, more: boolean): Drawing {
  const wide = isWide(W, H);
  const t = themeOf(s.theme);
  const p = new Pad({ ...t, ink: '#FFFFFF', opacity: 0 }, W, H, wide ? 300 : 150, wide ? 104 : 150, 1.5);
  const year = x.year < 0 ? `MÖ ${-x.year}` : String(x.year);
  const size = Math.min((p.w - 30) / widthOf(year, 1, true), p.h * 0.44, 76);
  // Küçülen çizimde de okunacak boyda kalır
  const least = 10.5 / Math.min(1, p.k);
  // Genişte resmin üstü ve sağı açık kalır, darda yıl köşedeki düğmeye değmez
  const high = p.h - size * 0.76 - (more && !wide ? 52 : 28);
  const note = fill(x.text, wide ? p.w * 0.66 : p.w - 32, Math.max(least * 1.24, wide ? Math.min(56, high) : high), Math.max(14.5, least), Math.max(11, least));
  const step = note.size * 1.24;
  const foot = p.h - 15;
  const base = foot - note.lines.length * step - 3;
  const top = base - size * 0.74;
  const rx = 24 / p.k;
  // Yıl resmin gösterdiği şeyin üstüne gelmesin: genişte o sağa, darda yukarı kayar. Portrede yüz üst yarıdadır; genişte sağda durur, solu temanın rengine karışır
  const tall = x.shape < 0.9;
  const beside = wide && tall;
  const iw = Math.max(p.w * (beside ? 0.6 : wide ? 1.25 : 1), p.h * x.shape);
  const ih = iw / x.shape;
  const ix = beside ? p.w - iw : Math.max(p.w - iw, Math.min(0, p.w * (wide ? 0.68 : 0.5) - iw / 2));
  const iy = Math.max(p.h - ih, Math.min(0, (wide || !tall ? p.h : top) / 2 - ih * (tall ? 0.36 : 0.5)));
  // Koyuluk köşeden yayılır. Bembeyaz fotoğrafta da harfin kenarı en az 4,2 kat ayrılıyor, daha açığını ölçmeden yapma
  const reach = [16 + Math.max(widthOf(year, size, true), ...note.lines.map(l => widthOf(l, note.size))), p.h - top].map(v => (v / 0.56).toFixed(1)).join(' ');
  const dark = [[0, 0.56], [0.35, 0.5], [0.6, 0.35], [0.8, 0.16], [1, 0]].map(([at, o]) => `<stop offset="${at}" stop-color="${SHADOW}" stop-opacity="${o}"/>`).join('');
  p.put(
    `<defs><clipPath id="foto">${box(0, 0, p.w, p.h, rx, '#FFFFFF')}</clipPath><radialGradient id="kose" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(0 ${n(p.h)}) scale(${reach})">${dark}</radialGradient></defs>`,
    `<image clip-path="url(#foto)" x="${n(ix)}" y="${n(iy)}" width="${n(iw)}" height="${n(ih)}" preserveAspectRatio="none" xlink:href="data:image/jpeg;base64,${photo}"/>`,
    beside ? `<defs><linearGradient id="yan" gradientUnits="userSpaceOnUse" x1="${n(ix)}" y1="0" x2="${n(ix + iw * 0.5)}" y2="0"><stop offset="0" stop-color="${t.ground[1]}"/><stop offset="1" stop-color="${t.ground[1]}" stop-opacity="0"/></linearGradient></defs>${box(0, 0, p.w, p.h, rx, 'url(#yan)')}` : '',
    box(0, 0, p.w, p.h, rx, 'url(#kose)'),
    glow(text(year, 14, base, size, '#FFFFFF', { bold: true }), size * 0.11),
    ...note.lines.map((l, i) => glow(text(l, 16, foot - (note.lines.length - 1 - i) * step, note.size, '#FFFFFF'), note.size * 0.46)),
  );
  p.tap(0, 0, p.w, p.h, phone(x.url, `Tarihte bugün, ${year}. ${x.text} Devamını oku`));
  if (more) {
    p.put(`<circle cx="${n(p.w - 25)}" cy="25" r="14" fill="${SHADOW}" fill-opacity="0.42"/>`);
    p.round('shuffle', p.w - 25, 25, 14, false, { action: 'NEXT_SHOT', data: { image: x.image }, label: 'Başka olay' });
  }
  return p.done();
}

/** look 0: ayarlarda açık olanlar, dokundukça sıradaki; sonrakiler hep tek tür. 6: tarihte bugün, fotoğraflı; fotoğraf yoksa yazılısı */
export const dailyPanel: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const shot = look === 6 ? shotOf(s, now, live.shots) : undefined;
  if (shot) return photoCard(s, shot, live.shots![shot.image], W, H, s.daily.past!.shots!.length > 1);
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, isLow(W, H) ? 112 : wide ? 120 : 168, 1.7);
  const { t } = p;
  const page = { action: 'OPEN_URI', data: { uri: 'panom://' }, label: 'Bugün sayfasını aç' };
  const kinds: readonly DailyKind[] = look === 6 ? ['tarih'] : look ? [DAILY_KINDS[look - 1]] : openKinds(s);
  if (!kinds.length) return p.invite('check', 'Bütün öneriler gizli', 'Ayarları aç', { action: 'OPEN_URI', data: { uri: 'panom://ayarlar' }, label: 'Ayarları aç' });
  // İnmemiş kart sıraya girmez: her dokunuşta gerçekten başka kart gelir
  const cards = kinds.flatMap(kind => cardOf(kind, s, now) ?? []);
  const card = cards[s.daily.at % cards.length];
  if (!card) {
    p.tap(0, 0, p.w, p.h, page);
    p.put(text(kinds[0] === 'anime' ? 'Listedeki her şeyi izledin!' : 'Birazdan burada', p.w / 2, p.h / 2 + 5, 13, t.soft, mid));
    return p.done();
  }
  const tint = card.kind === 'anime' ? t.accent : TINT[card.kind];
  p.tap(0, 0, p.w, p.h, cards.length < 2 ? { ...page, label: `${card.over}: ${card.title}. ${card.note}` } : { action: 'NEXT_CARD', label: `${card.over}: ${card.title}. ${card.note} Sıradaki öneri` });

  const cover = card.kind === 'anime' ? live.cover : null;
  const cw = cover && wide ? (p.h - 24) * 0.7 : 0;
  if (cover && cw) p.put(`<defs><clipPath id="cover"><rect x="12" y="12" width="${n(cw)}" height="${n(p.h - 24)}" rx="12" ry="12"/></clipPath></defs><image clip-path="url(#cover)" x="12" y="12" width="${n(cw)}" height="${n(p.h - 24)}" preserveAspectRatio="xMidYMid slice" xlink:href="${cover}"/>`);
  // Uzun boyda kapak üstte durur, yazılar altına iner
  const ch = cover && !wide && p.h > 250 ? p.h - 218 : 0;
  if (cover && ch) p.put(`<defs><clipPath id="cover"><rect x="12" y="12" width="${n(p.w - 24)}" height="${n(ch)}" rx="14" ry="14"/></clipPath></defs><image clip-path="url(#cover)" x="12" y="12" width="${n(p.w - 24)}" height="${n(ch)}" preserveAspectRatio="xMidYMin slice" xlink:href="${cover}"/>`);
  const top = ch ? ch + 8 : 0;
  const x = cw ? cw + 26 : 17;
  const w = p.w - x - 16;
  // Tek sırada açıklamaya yer kalmaz: tarihte bugünün yılı üste geçer, başlık olayın kendisidir
  const told = card.kind === 'tarih' && isLow(W, H);
  const over = told ? `${card.over}, ${card.title}` : card.over;
  p.put(`<circle cx="${n(x + 4)}" cy="${n(top + 24)}" r="4" fill="${tint}"/>`, text(cut(over, w - 14, 13, true), x + 14, top + 28.5, 13, tint, { bold: true }));

  // Başlık, varsa bilgi satırı, altında açıklama. Resimsiz uzun kartta yazı büyür, altı boş kalmaz
  const foot = 44;
  const high = p.h - top - 38 - foot;
  const roomy = !cover && p.h > 230;
  const head = told ? fill(card.note, w / 1.06, high + 6, 17, 12) : fill(card.title, w, Math.max(20, high * (card.note ? 0.45 : 0.9)), roomy ? 26 : wide ? 21 : 18, 11.5);
  let y = top + 38;
  head.lines.forEach((l, i) => p.put(text(l, x, y + head.size * (0.95 + i * 1.24), head.size, t.ink, { bold: true })));
  y += head.lines.length * head.size * 1.24 + 3;
  if (card.meta && card.kind === 'anime' && p.h - foot - y > 34) {
    // Sığmayan bilgi yarım yazılmaz
    const facts = card.meta.split(', ');
    const mz = p.read(11.5, 12);
    const meta = facts.map((_, i) => facts.slice(0, i + 1).join(', ')).filter((q, i) => !i || widthOf(q, mz) <= w).pop()!;
    p.put(text(cut(meta, w, mz), x, y + 11, mz, t.soft));
    y += 17;
  }
  // Animenin sözü yarım kesilmez: sığmıyorsa ilk cümlesi, o da sığmıyorsa hiçbiri
  const [first, more] = card.note.split('. ');
  const says = card.kind === 'anime' && more ? [card.note, `${first}.`] : [card.note];
  const least = card.kind === 'anime' ? p.read(10, 11.4) : 10;
  const tries = says.map(q => ({ q, ...fill(q, w, Math.max(14, p.h - foot - y), Math.max(least, roomy ? 18 : 14.5), least) }));
  const body = tries.find(q => q.lines.join(' ') === q.q) ?? (card.kind === 'anime' ? undefined : tries[0]);
  if (!told && body && p.h - foot - y > 12) body.lines.forEach((l, i) => p.put(text(l, x, y + body.size * (1 + i * 1.24), body.size, t.soft)));

  // Anime izlenenlere, ötekiler yapılacaklara girer
  const took = card.anime ? s.shows.some(v => v.id === card.anime!.id) : isListed(s, card.todo);
  const by = p.h - 38;
  if (card.todo) {
    const add = card.anime ? 'İzlemeye başla' : 'Listeme ekle';
    const label = took ? (card.anime ? 'İzliyorsun' : 'Listende') : widthOf(add, 13, true) + 40 <= w - 42 ? add : card.anime ? 'İzle' : 'Ekle';
    const bw = widthOf(label, 13, true) + 40;
    p.put(box(x, by, bw, 28, 14, took ? '#FFFFFF' : t.accent, took ? 'fill-opacity="0.14"' : ''), icon(took ? 'check' : card.anime ? 'play' : 'plus', x + 16, by + 14, 14, took ? t.ink : t.onAccent, 2.6), text(label, x + 28, by + 18.6, 13, took ? t.ink : t.onAccent, { bold: true }));
    if (!took) p.tap(x, by - 5, bw, 38, card.anime ? { action: 'START_SHOW', data: { id: card.anime.id }, label: `${card.title}, izlemeye başla` } : { action: 'TAKE_DAILY', data: { text: card.todo }, label: `${card.title}, listeme ekle` });
  } else if (card.url) {
    p.put(text('Devamını oku', x, by + 18.6, 13, t.accent, { bold: true }));
    p.tap(x, by - 5, widthOf('Devamını oku', 13, true) + 8, 38, { action: 'OPEN_URI', data: { uri: card.url, external: true }, label: 'Devamını oku' });
  }
  p.round('shuffle', p.w - 30, by + 14, 14, false, { action: 'NEXT_DAILY', data: { kind: card.kind }, label: 'Başka öner' });
  return p.done();
};

/** look 0: tek hedef, halka; 1: hepsi listede; 2: zirve, pet yol alındıkça tırmanır */
export const goalPanel: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 280 : 150, isLow(W, H) ? 108 : wide ? 116 : 168, 1.7);
  const { t } = p;
  const add = { action: 'OPEN_URI', data: { uri: 'panom://ekle?tur=hedef' }, label: 'Hedef ekle' };
  if (!s.goals.length) return p.invite('check', 'Bir hedef koy', 'Hedef ekle', add);
  const open = (id: number, label: string) => ({ action: 'OPEN_URI', data: { uri: `panom://ekle?tur=hedef&id=${id}` }, label });
  /** Konulu hedefin düğmesi sıradaki konuyu adıyla bitirir: çift dokunuş iki konu saymaz */
  const nextOf = (g: Goal) => g.steps?.find(x => !x.did)?.text;
  const tick = (g: Goal, step: string) => ({ action: 'TICK_STEP', data: { id: g.id, step, on: true }, label: `Bitti: ${step}` });

  if (look === 1) {
    const count = Math.max(1, Math.min(s.goals.length, Math.floor((p.h - 14) / 45)));
    // Darda uzun ad iki satır olur, satırlar o yüzden boşluğa yayılır
    const each = p.w < 230 ? Math.min(52, (p.h - 14) / count) : 45;
    const y0 = (p.h - count * each) / 2;
    // Bitmemişler önce
    [...s.goals].sort((a, b) => Number(partOf(a) >= 1) - Number(partOf(b) >= 1)).slice(0, count).forEach((g, i) => {
      const y = y0 + i * each;
      const v = `%${Math.floor(partOf(g) * 100)}`;
      p.tap(0, y, p.w - 46, each, open(g.id, `${g.name}, ${v}`));
      // Uzun ad iki satır olur, dar yerde yüzdeden de önemlidir
      const beside = p.w - 76 - widthOf(v, 13, true);
      const long = widthOf(g.name, 14, true) > beside;
      const slim = long && p.w < 230;
      const by = y + each - 17;
      const name = long ? fill(g.name, (slim ? p.w - 64 : beside) / 1.06, each - 19, 12.5, 10) : { lines: [g.name], size: 14 };
      name.lines.forEach((l, k) => p.put(text(l, 17, by - 8 - (name.lines.length - 1 - k) * name.size * 1.15, name.size, t.ink, { bold: true })));
      p.put(slim ? '' : text(v, p.w - 48, by - 9, 13, t.soft, { ...end, bold: true }), bar(17, by, p.w - 65, partOf(g), partOf(g) >= 1 ? t.sun : t.accent, 7));
      const step = nextOf(g);
      p.round(g.steps ? 'check' : 'plus', p.w - 26, by - 5, 13, true, step ? tick(g, step) : g.steps ? open(g.id, `${g.name}, bitti`) : { action: 'STEP_GOAL', data: { id: g.id, by: stepOf(g) }, label: `${g.name}, ${stepOf(g)} ekle` });
    });
    return p.done();
  }

  const g = s.goals[s.goal % s.goals.length];
  const part = partOf(g);
  const done = part >= 1;
  const pace = paceOf(g, now);
  const tap = s.goals.length > 1 ? { action: 'NEXT_GOAL', label: `${g.name}, ${pace}. Sıradaki hedef` } : open(g.id, `${g.name}, ${pace}. Düzenle`);
  if (look === 2) {
    const left = g.until ? between(dayKey(now), g.until) : -1;
    const days = Number.isInteger(g.target) && g.target <= 40 ? g.target : 30;
    const way = { days, gone: done ? days : Math.min(days - 1, Math.floor(part * days + 0.001)), score: g.steps ? `${g.count}/${g.target}` : `%${Math.floor(part * 100)}`, unit: g.steps ? 'konu' : '' };
    return summit(s, W, H, now, { name: g.name, date: g.until ? fromKey(g.until).getTime() : undefined, left: left < 0 ? undefined : left, whole: days, way }, tap);
  }
  // Darda alttaki yazı en çok üç satırdır: adı, kalanı, süresi. Sığmayan bilgi yarım yazılmaz
  const room = p.w - 58;
  const title = fill(g.name, room / 1.06, 36, 14.5, 11);
  const facts = pace.split(', ');
  /** Baştan kaçı bir satıra sığıyorsa */
  const upTo = (list: string[]) => list.map((_, i) => list.slice(0, i + 1).join(', ')).filter((x, i) => !i || widthOf(x, 10) <= room).pop();
  const notes = (title.lines.length > 1 ? [upTo(facts)] : [facts[0], upTo(facts.slice(1))]).filter((x): x is string => !!x);
  const foot = Math.max(84, 40 + (title.lines.length + notes.length) * 16);
  const r = wide ? p.h / 2 - 18 : Math.min(p.w / 2 - 22, (p.h - foot) / 2);
  const [cx, cy] = wide ? [20 + r, p.h / 2] : [p.w / 2, 14 + r + Math.max(0, (p.h - foot - 2 * r) / 2)];
  p.tap(0, 0, p.w, p.h, tap);
  p.put(track(cx, cy, r, 10), part > 0 ? arc(cx, cy, r, 0, Math.max(4, part * 359.9), done ? t.sun : t.accent, 10) : '');
  const value = amount(g.count);
  const size = Math.min(r * 0.62, (r * 1.45) / widthOf(value, 1, true));
  // Küçük halkaya birimi sığmaz, o zaten adında yazar
  const own = Math.max(r * 0.21, 12 / p.k);
  const under = [`/ ${amount(g.target)}${g.unit ? ' ' + g.unit : ''}`, `/ ${amount(g.target)}`].find((q, i) => i || widthOf(q, own) <= r * 1.45)!;
  const z = Math.min(own, (r * 1.5) / widthOf(under, 1));
  p.put(text(value, cx, cy + size * 0.2, size, t.ink, { ...mid, bold: true }), text(under, cx, cy + size * 0.2 + Math.max(z * 1.25, r * 0.3), z, t.soft, mid));
  const step = nextOf(g);
  const plus = step ? tick(g, step) : { action: 'STEP_GOAL', data: { id: g.id, by: stepOf(g) }, label: `${amount(stepOf(g))} ekle` };
  if (wide) {
    const x = cx + r + 22;
    const w = p.w - x - 14;
    const name = fill(g.name, w, p.h * 0.36, 18, 12);
    const from = isLow(W, H) ? 13 : 20;
    name.lines.forEach((l, i) => p.put(text(l, x, from + name.size * (0.95 + i * 1.24), name.size, t.ink, { bold: true })));
    const y = from + 4 + name.lines.length * name.size * 1.24;
    // Basık yerde düğmenin altına girmesin
    const left = Math.min(34, p.h - (done ? 14 : 48) - y);
    const rows = facts.reduce<string[]>((a, q) => (a.length && widthOf(`${a[a.length - 1]}, ${q}`, 13) <= w ? [...a.slice(0, -1), `${a[a.length - 1]}, ${q}`] : [...a, q]), []);
    const note = left > 12 ? fill(step ? `Sırada ${step}` : rows.slice(0, Math.max(1, Math.floor(left / 16))).join('\n'), w, left, 13, 10.5) : { lines: [], size: 0 };
    note.lines.forEach((l, i) => p.put(text(l, x, y + note.size * (1 + i * 1.24), note.size, t.soft)));
    if (!done) p.pill(step ? 'Bitti' : `${amount(stepOf(g))} ekle`, x, p.h - 44, Math.min(w, 112), 30, plus, step ? 'check' : 'plus');
  } else {
    let y = p.h - 16;
    for (const x of notes.reverse()) {
      const z = fit(x, room, 12, 10);
      p.put(text(cut(x, room, z), 16, y, z, t.soft));
      y -= 15;
    }
    title.lines.reverse().forEach((l, i) => p.put(text(l, 16, y - 2 - i * title.size * 1.15, title.size, t.ink, { bold: true })));
    if (!done) p.round(step ? 'check' : 'plus', p.w - 26, p.h - 28, 15, true, plus);
  }
  return p.done();
};

