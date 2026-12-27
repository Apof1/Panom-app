import { KINDS, PET_H, PET_W, plainOf, type Kind, type Outfit, type Pose } from './character';
import { motionFor, sideOf } from './poz';
import { drawCourier, drawMeeting, kmOf } from './gezi';
import { Pad, SPOTIFY, disc, end, fit, isLow, isWide, mid, page, settings, span, type Live, type Panel } from './panels';
import { BOARD, boardPanel } from './mangala';
import { petOf } from './pet';
import { dayName } from './plan';
import { SIDE, begun, drawn, thin, type Stroke } from './resim';
import { linkOf, songOf } from './sarki';
import { INITIAL, dayKey, fadesAt, fromKey, isLine, type Item, type Partner, type State } from './store';
import { box, cut, fill, icon, n, pane, text, widthOf } from './svg';
import { themeOf } from './themes';
import { DAYS, MONTHS, clockAt } from './weather';
import { eggArt, eggOf, eggWords, littleOf, type Egg } from './yumurta';

/** Sürpriz kutu henüz kapalı mı */
export const isShut = (x: Item, now: number) => !!x.open && x.open > now;
const NAMES: Record<string, string> = { cizim: 'bir çizim', not: 'bir not', foto: 'bir fotoğraf', sarki: 'bir şarkı' };
/** Yarım çizim hâlâ tamamlanmayı bekliyor mu */
export const isHalf = (x: Item, items: Item[]) => !!x.half && !items.some(y => y.of === x.id);
/** Haber satırı: sayfada ve bildirimde. mine: bu telefondan giden */
export function lineOf(x: Item, who: Partner): string {
  const [me, name] = [x.mine, who.name];
  if (x.what === 'gun') return `${me ? 'Kavuşma gününü' : `${name} kavuşma gününü`} ${x.text ? `${me ? 'seçtin' : 'seçti'}: ${meetDay(x.text).split(' ', 2).join(' ')}` : me ? 'kaldırdın' : 'kaldırdı'}`;
  if (x.what === 'misafir') return me ? `Petini ${name} için misafirliğe yolladın` : `${who.pet} bu gece sende misafir`;
  if (x.what === 'ikram') return me ? 'Misafire kurabiye ikram ettin' : `${name} petine kurabiye ikram etti`;
  if (x.what === 'hediye') return me ? `${who.pet} için kıyafet hediye ettin` : `${name} petine yeni bir kıyafet hediye etti`;
  if (x.what === 'donus') return x.text ?? '';
  if (x.what === 'liste') return `${name} ortak listeye ${x.text === '1' ? 'bir' : x.text} iş ekledi`;
  if (x.what === 'mangala') return x.text === 'kazandin' ? 'Mangalayı kazandın!' : x.text === 'kaybettin' ? `Mangalayı ${name} kazandı` : x.text === 'berabere' ? 'Mangala berabere bitti' : x.text === 'yeni' ? `${name} yeni oyun açtı, sıra sende` : Number(x.text) ? `${name} ${x.text} kurabiye aldı, sıra sende` : `${name} oynadı, mangalada sıra sende`;
  return me ? `${name} için kalp${isStuck(x) ? '' : ' gönderdin'}` : `${name} seni düşünüyor`;
}
const PLACES = { bekliyor: 'İnternet gelince gidecek', gitti: 'Yolda', vardi: 'Teslim edildi', olmadi: 'Gönderilemedi' } as const;
/** Telefondan çıkmadı: internet bekliyor ya da sunucu almadı. Gönderilmiş gibi yazılmaz */
export const isStuck = (x: Item) => x.state === 'bekliyor' || x.state === 'olmadi';
/** "Yarın 09:00’da açılır" */
export const opensAt = (open: number, now: number) => `${dayName(dayKey(open), dayKey(now))} ${clockAt(open)} açılır`;
/** Gönderdiğin şey nerede ve saati. Kapalı kutuda açılacağı an yazar, daha gitmediyse önce o söylenir */
export function placeOf(x: Item, now: number): string {
  const [place, at] = [x.state ? PLACES[x.state] : '', whenOf(x.at, now)];
  if (!isShut(x, now) || x.state === 'olmadi') return `${place}, ${at}`;
  const open = opensAt(x.open!, now);
  return x.state === 'bekliyor' ? `${place}. ${open}` : `${open}, ${at}`;
}
/** Duvardaki haber satırı, saatiyle; gitmediyse saatin yerinde o yazar */
export const lineAt = (x: Item, who: Partner, now: number) => (x.what === 'donus' ? lineOf(x, who) : `${lineOf(x, who)}, ${isStuck(x) ? PLACES[x.state!].toLocaleLowerCase('tr') : whenOf(x.at, now)}`);
/** Gelenlerin tek cümlelik haberi. Bildirimde de bu yazar: notun kendisi kilit ekranında görünmez */
export function newsOf(fresh: Item[], who: Partner): string {
  const things = fresh.filter(x => !isLine(x));
  if (!things.length) return lineOf(fresh.findLast(x => x.what !== 'kalp') ?? fresh[fresh.length - 1], who);
  if (things.length > 1) return `${who.name} sana ${things.length} şey gönderdi`;
  const [x] = things;
  if (x.open) return `${who.name} sana sürpriz bir kutu gönderdi`;
  return x.half ? `${who.name} bir çizime başladı, devamı sende` : x.of ? `${who.name} çizimini tamamladı` : `${who.name} sana ${NAMES[x.what]} gönderdi`;
}
export function whenOf(at: number, now: number): string {
  const d = new Date(at);
  const clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return dayKey(at) === dayKey(now) ? clock : dayKey(at) === dayKey(now - 86400000) ? `Dün ${clock}` : `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
/** Gelen fotoğrafın ne zaman silineceği; ötekilerde boş */
export function fadeLine(x: Item, now: number): string {
  const left = fadesAt(x) - now;
  return left === Infinity ? '' : left > 3600000 ? `${Math.round(left / 3600000)} saat sonra silinir` : `${Math.max(1, Math.round(left / 60000))} dakika sonra silinir`;
}
/** Kare kutuya sığdırılmış çizim; küçükken fazla nokta atılır */
export const sketchIn = (s: Stroke[], x: number, y: number, side: number) => `<g transform="translate(${n(x)} ${n(y)}) scale(${(side / SIDE).toFixed(4)})">${drawn(s.map(v => ({ ...v, p: thin(v.p, 400 / side) })))}</g>`;
/** Ortası 0,0 olan plak; etiketi kapaktır, yoksa düz renk */
export const vinyl = (r: number, cover: string | null | undefined, id: string, color: string) =>
  disc(0, 0, r) +
  (cover
    ? `<defs><clipPath id="p${id}"><circle r="${n(r * 0.62)}"/></clipPath></defs><image clip-path="url(#p${id})" x="${n(-r * 0.62)}" y="${n(-r * 0.62)}" width="${n(r * 1.24)}" height="${n(r * 1.24)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${cover}"/>`
    : `<circle r="${n(r * 0.42)}" fill="${color}"/>`) +
  `<circle r="${n(r * 0.075)}" fill="#0C1214" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="0.8"/>`;
/** Ana ekranda görünenler: karşıdan gelen son şey, yoksa kendi gönderdiğin; duvarda son sekiz. Açılan kutu açıldığı anda gelmiş sayılır */
export function shownOf(s: State, now: number): { last?: Item; wall: Item[] } {
  const since = (x: Item) => (x.open && x.open <= now ? x.open : x.at);
  const things = s.pair.items.filter(x => !isLine(x)).sort((a, b) => since(a) - since(b));
  const last = things.filter(x => !x.mine).at(-1) ?? things.at(-1);
  // Yarım çizim tamamlandıysa bitmiş hâli
  return { last: things.find(x => !!last?.half && x.of === last.id) ?? last, wall: things.slice(-8) };
}
/** Kurdeleli kutu, 100x100 */
const GIFT = `<path d="M50 30C38 12 20 14 22 25C23 33 38 32 50 30C62 32 77 33 78 25C80 14 62 12 50 30Z" fill="none" stroke="#FFD166" stroke-width="6" stroke-linejoin="round"/>${box(14, 44, 72, 46, 7, '#E8506E')}${box(9, 30, 82, 19, 6, '#F2708A')}${box(42, 30, 16, 60, 1.5, '#FFD166')}${box(9, 45, 82, 5, 0, '#8E2A42', 'fill-opacity="0.28"')}`;

export const HOME = page('panom://ikimiz', 'İkimiz sayfasını aç');
/** Kalp bu kadar süre dolu kalır */
export const BEAT_MS = 60000;
const heart = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; return [Math.round(500 + 21 * 16 * Math.sin(a) ** 3), Math.round(440 - 21 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)))]; }).flat();
/** Galerideki örnek */
export const DEMO: State['pair'] = { ...INITIAL.pair, stage: 'bagli', name: '', city: false, with: { name: 'Arkadaşın', kind: 'kedi', pet: 'Piksel' }, items: [{ id: 'a', mine: true, what: 'not', at: 0, text: 'Bugün gökyüzü çok güzeldi' }, { id: 'b', mine: false, what: 'cizim', at: 0 }] };
const SAMPLE: Stroke[] = [{ c: 2, w: 40, p: heart }, { c: 1, w: 26, p: [360, 400, 362, 402] }, { c: 1, w: 26, p: [640, 400, 642, 402] }, { c: 1, w: 26, p: [380, 540, 440, 600, 500, 615, 560, 600, 620, 540] }];

/** Yazının en uzun sözcüğünün eni, bir birim boyda. Kalın yazı ölçülenden yüzde altı geniştir */
const longest = (q: string) => Math.max(...q.split(/\s+/).map(z => widthOf(z, 1, true))) * 1.06;
/**
 * Yumurta ya da içinden çıkan, ayağı x, y'de, h boyunda. Durur: ana ekran bunun için ayrıca çizilmez.
 * Yumurta da baştan resim katmanıdır: HyperOS sonradan eklenen katmanın resmini boş bırakabiliyor, katman tam çatladığı gece eklenmesin
 */
function hatchling(p: Pad, egg: Egg, now: number, x: number, y: number, h: number): void {
  if (egg.left > 0) {
    const k = h / 124;
    // Işığına yer: 100x124'lük kutunun çevresinde, kartın kenarına kadar
    const [l, u] = [Math.min(18, x / k - 50), Math.min(18, y / k - 124)].map(v => Math.max(0, v));
    return p.native('FLIP', x - (50 + l) * k, y - (124 + u) * k, (100 + 2 * l) * k, (130 + u) * k, { every: 3600000, frames: [{ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(-l)} ${n(-u)} ${n(100 + 2 * l)} ${n(130 + u)}">${eggArt(egg)}</svg>` }] });
  }
  const { every, frames } = littleOf(egg, now);
  p.native('FLIP', x - (h * PET_W) / PET_H / 2, y - h * 0.955, (h * PET_W) / PET_H, h, { every, frames: frames.slice(0, 1) });
}
/** “Yuva” görünümü: iki petin arasında yumurta, yılbaşından sonra içinden çıkan */
export const NEST = 3;
function nestPanel(s: State, W: number, H: number, now: number, live: Live, who: Partner, egg: Egg): ReturnType<Panel> {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 128 : 168, 1.7);
  const { t } = p;
  const [title, big] = eggWords(egg);
  p.tap(0, 0, p.w, p.h, { ...HOME, label: `${title}, ${big}. İkimiz sayfasını aç` });
  // Genişte yazı solda, petler sağda; darda yazı üstte
  const room = wide ? p.w * 0.36 : p.w - 28;
  const at = wide ? 16 : p.w / 2;
  const how = wide ? {} : mid;
  const size = fit(big, room, wide ? 40 : Math.min(40, p.h * 0.19), 16);
  const top = wide ? p.h / 2 - size * 0.5 : 22;
  const [cx, foot] = [wide ? p.w * 0.69 : p.w / 2, p.h - (wide ? 18 : 20)];
  const h = Math.min(wide ? p.h - 34 : (p.h - top - size) * 0.74, (wide ? p.w * 0.6 : p.w) * 0.46);
  p.put(text(title, at, top, 14, t.soft, how));
  // Son gece saymaz: sayaç da ayrı katmandır, çatlarken eksilirdi
  p.put(text(big, at, top + 6 + size, size, t.ink, { ...how, bold: true }));
  p.put(`<ellipse cx="${n(cx)}" cy="${n(foot)}" rx="${n(h * 1.06)}" ry="${n(h * 0.09)}" fill="${t.ink}" fill-opacity="0.13"/>`);
  standBoth(p, s, now, live, who, egg.left ? 'dur' : 'sevin', [cx - h * 0.62, foot], [cx + h * 0.62, foot], h);
  hatchling(p, egg, now, cx, foot + h * 0.05, h * (egg.left > 0 ? 0.52 : 0.62));
  return p.done();
}

/** look 0: son gelen, 1: duvar, 2: mangala tahtası, 3: yuva; zarf yoldayken o da yerini geliş sahnesine bırakır */
export const pairPanel: Panel = (s, W, H, now, live, preview, look = 0) => {
  if (look === BOARD && !live.pair?.arriving && !live.pair?.leaving) return boardPanel(s, W, H, now, live);
  const board = { action: 'BOARD', data: { on: true }, label: 'Mangala oyna' };
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 128 : 168, 1.7);
  const { t } = p;
  const demo = preview && !s.pair.with;
  const pair = demo ? DEMO : s.pair;
  const who = pair.with;
  // Mangala bağlanmadan da oynanır; tek sırada bu köşenin yeri yoktur
  if (!who && H >= 120) p.round('board', p.w - 29, 29, 15, false, board);
  if (!who) return p.invite('heart', pair.stage === 'davet' ? 'Davetin bekleniyor' : 'Arkadaşınla çizim ve not paylaş', pair.stage === 'davet' ? 'Davete bak' : 'Bağlan', HOME);
  const egg = demo ? null : eggOf(s, now);
  if (look === NEST && (egg || demo) && !live.pair?.arriving && !live.pair?.leaving) return nestPanel(s, W, H, now, live, who, egg ?? { left: 3, dots: 9 });
  p.tap(0, 0, p.w, p.h, HOME);
  if (live.pair?.arriving || live.pair?.leaving) {
    if (live.pair.arriving) drawCourier(p, s, who.kind, who.city, s.place, `${who.pet} sana geliyor`, `${who.name} bir şey gönderdi`, true);
    else drawCourier(p, s, s.pet.kind, s.place, who.city, `${s.pet.name} yola çıktı`, `Zarf ${who.name} için`, true);
    return p.done(false);
  }
  const sketchOf = (id: string) => (demo ? SAMPLE : live.pair?.sketches?.[id]);
  const { last, wall } = shownOf({ ...s, pair }, now);
  const beat = pair.items.filter(x => !x.mine && (x.what === 'kalp' || !isLine(x))).at(-1);
  const loved = beat?.what === 'kalp' && beat !== last;
  /** Son gelen, devamını senin çizeceğin bir çizim */
  const yours = !!last && !last.mine && isHalf(last, pair.items) && !isShut(last, now);
  const name = who.name || 'Arkadaşın';
  /** Adın yanında söylenecek; gelen olağan bir şeyde yalnız ad yazar */
  const status = pair.stage !== 'bagli' ? 'Bağlantı kesildi' : loved ? 'Seni düşünüyor' : yours ? 'Devamı sende' : last?.of ? 'Birlikte çizdiniz' : last?.mine ? 'Senden' : '';
  const paired = pair.stage === 'bagli';
  const seen = loved ? beat : last;
  const when = seen && !demo ? whenOf(seen.at, now) : '';
  // Düğmeler her boyda sağ altta tek sırada, 8 dp arayla: dört sütunda tahtanınkiyle dört, darda üç; en küçükte sığdığı kadar
  const count = W >= 280 ? 4 : 3;
  const r = Math.min(count > 3 ? 32 : 34, (W - 40) / 3, H * 0.31) / 2 / p.k;
  const gap = 8 / p.k;
  const foot = p.h - 11 - r;
  // Dar yerde ad ve saat üstte; genişte düğmelerin üstünde, çizim bütün yüksekliği kaplar
  const side = wide ? count * (2 * r + gap) - gap + 22 : 0;
  const [top, high] = wide ? [10, p.h - 20] : [33, foot - r - 41];
  /** Duvardaki en küçük yazı, telefonda 8,2 dp */
  const tiny = 8.2 / p.k;
  const picture = (x: Item) => (x.what === 'foto' && !isShut(x, now) ? live.pair?.photos?.[x.id] : null);
  /** Bir şeyi kutusuna çizer; fotoğraf kutuyu doldurur, kapalı kutunun içi görünmez */
  const show = (x: Item, x0: number, y0: number, w: number, h: number, most: number, round = 10) => {
    if (isShut(x, now) && !x.mine) {
      const big = most > 20;
      const a = Math.min(w, h - (big ? 30 : 0)) * 0.86;
      p.put(`<g transform="translate(${n(x0 + (w - a) / 2)} ${n(y0 + (h - a - (big ? 28 : 0)) / 2)}) scale(${(a / 100).toFixed(4)})">${GIFT}</g>`);
      if (!big) return;
      const left = x.open! - now;
      const y = y0 + (h + a - 28) / 2 + 2;
      // Son günde saniye saniye sayar
      if (left < 86400000 && !preview) p.native('CHRONO', x0, y, w, 28, { end: x.open, size: 20, color: t.ink });
      else p.put(text(left < 86400000 ? span(left) : `${Math.ceil(left / 86400000)} gün sonra`, x0 + w / 2, y + 20, 16, t.ink, { ...mid, bold: true }));
      return;
    }
    if (x.what === 'sarki') {
      // Plak: büyükken altında adı yazar, dokununca çalar. Ana ekranda Android çevirir: gelince ve dokununca (widgets.tsx)
      const song = songOf(x.text);
      const room = most > 20 ? 20 : 0;
      const r = Math.min(w, h - room) / 2 - 1;
      const [cx, cy] = [x0 + w / 2, y0 + (h - room) / 2];
      const plate = vinyl(r, live.pair?.photos?.[x.id], x.id, t.accent);
      if (room && !preview) p.native('TURN', cx - r, cy - r, r * 2, r * 2, { svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${n(-r)} ${n(-r)} ${n(r * 2)} ${n(r * 2)}">${plate}</svg>`, angle: 0 });
      else p.put(`<g transform="translate(${n(cx)} ${n(cy)})">${plate}</g>`);
      if (!song || !room) return;
      const said = song.artist ? `${song.title}, ${song.artist}` : song.title;
      const size = fit(said, w, 13, 10.5);
      p.put(text(cut(said, w, size, true), cx, y0 + h - 3, size, t.ink, { ...mid, bold: true }));
      p.tap(x0, y0, w, h, { action: 'SONG', data: { id: song.id, open: SPOTIFY, page: linkOf(song.id) }, label: `${song.title}, Spotify’da çal` });
      return;
    }
    const sketch = x.what === 'cizim' ? sketchOf(x.id) : null;
    const photo = picture(x);
    if (photo) {
      const a = Math.max(w, h);
      return p.put(`<defs><clipPath id="f${x.id}">${box(x0, y0, w, h, round, '#FFFFFF')}</clipPath></defs><image clip-path="url(#f${x.id})" x="${n(x0 + (w - a) / 2)}" y="${n(y0 + (h - a) / 2)}" width="${n(a)}" height="${n(a)}" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${photo}"/>`);
    }
    if (sketch && live.pair?.drawing && x === last) {
      // Yeni gelen çizim, çizildiği sırayla belirir; oynatıcı durunca tamamı kalır
      const a = Math.min(w, h);
      const frames = Array.from({ length: 14 }, (_, i) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(a)} ${n(a)}">${sketchIn(begun(sketch, Math.min(1, (i + 1) / 11)), 0, 0, a)}</svg>` }));
      return p.native('FLIP', x0 + (w - a) / 2, y0 + (h - a) / 2, a, a, { every: 380, side: 300, frames });
    }
    if (sketch) return p.put(sketchIn(sketch, x0 + (w - Math.min(w, h)) / 2, y0 + (h - Math.min(w, h)) / 2, Math.min(w, h)));
    const said = x.what === 'not' ? x.text! : x.what === 'cizim' ? 'Çizim' : 'Fotoğraf';
    // Karoda sözcük bölünmesin diye yazı küçülür
    const f = most > 20 ? fill(said, w - 12, h - 8, most, 10) : fill(said, w / 1.06, h - 8, most, Math.max(tiny, Math.min(9, w / longest(said))));
    const y = y0 + (h - f.lines.length * f.size * 1.26) / 2 + f.size * 0.98;
    f.lines.forEach((l, i) => p.put(text(l, x0 + w / 2, y + i * f.size * 1.26, f.size, t.ink, { ...mid, bold: true })));
  };

  if (look === 1 && wall.length > 1) {
    // Karo hep 3:4: sözcükler bölünmedikçe çok, sonra olabildiğince iri; boş yeri az olan yeğdir
    const free = p.w - 24 - side;
    const least = Math.min(Math.max(46, 50 / p.k), free, high * 0.75);
    const shown = (q: { cols: number; rows: number }) => Math.min(wall.length, q.cols * q.rows);
    const all = [1, 2, 3, 4].flatMap(cols => [1, 2, 3, 4].map(rows => ({ cols, rows, cw: Math.min((free - (cols - 1) * 7) / cols, ((high - (rows - 1) * 7) / rows) * 0.75) }))).filter(q => q.cw >= least);
    const worth = (q: (typeof all)[number]) => q.cw - 6 * (q.cols * q.rows - shown(q));
    const whole = (q: (typeof all)[number]) => shown(q) > 1 && wall.slice(-q.cols * q.rows).every(x => x.what !== 'not' || (isShut(x, now) && !x.mine) || longest(x.text!) * tiny <= q.cw - 6);
    const good = all.filter(whole);
    const { cols, rows, cw } = (good.length ? good : all).sort((a, b) => shown(b) - shown(a) || worth(b) - worth(a))[0];
    const ch = cw / 0.75;
    const up = top + (high - rows * ch - (rows - 1) * 7) / 2;
    const tiles = [...wall].reverse().slice(0, cols * rows);
    tiles.forEach((x, i) => {
      // Eksik kalan son sıra ortada durur
      const row = Math.floor(i / cols);
      const many = Math.min(cols, tiles.length - row * cols);
      const [x0, y0] = [12 + (free - many * cw - (many - 1) * 7) / 2 + (i % cols) * (cw + 7), up + row * (ch + 7)];
      // Karşının kutusu parlak, seninki soluk
      p.put(x.mine ? pane(t, x0, y0, cw, ch, 12) : box(x0, y0, cw, ch, 12, t.accent, 'fill-opacity="0.26"'));
      show(x, x0 + 3, y0 + 3, cw - 6, ch - 6, 15);
    });
  } else if (last && picture(last)) {
    // Fotoğraf darda bütün kartı, genişte soldaki kareyi kaplar
    if (wide) show(last, 10, 10, Math.min(p.w - side - 12, high * 1.5), high, 26, 14);
    else {
      show(last, 0, 0, p.w, p.h, 26, 24 / p.k);
      p.put(`<defs><linearGradient id="golge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050B0D" stop-opacity="0.55"/><stop offset="0.3" stop-color="#050B0D" stop-opacity="0"/><stop offset="0.62" stop-color="#050B0D" stop-opacity="0"/><stop offset="1" stop-color="#050B0D" stop-opacity="0.7"/></linearGradient></defs>`, box(0, 0, p.w, p.h, 24 / p.k, 'url(#golge)'));
    }
  } else if (last) {
    show(last, 12, top, p.w - 24 - side, high, 26);
    if (yours && paired) p.tap(12, top, p.w - 24 - side, high, page(`panom://ikimiz?devam=${last.id}`, 'Çizimi tamamla'));
  }
  else p.put(icon('heart', (p.w - side) / 2, top + high / 2, Math.min(64, p.h * 0.3), t.accent, 1.5));

  // Kimden geldiği, kalp ve kalem
  const busy = pair.items.some(x => x.mine && x.what === 'kalp' && Math.abs(now - x.at) < BEAT_MS);
  const room = wide ? side - 14 : p.w - 28;
  // Fotoğrafın üstünde yazı beyazdır
  const over = !wide && look !== 1 && !!last && !!picture(last);
  const [ink, soft] = over ? ['#FFFFFF', '#FFFFFF'] : [t.ink, t.soft];
  // Darda tek satır vardır: söylenecek bir şey varsa adın yerine o yazar
  const title = wide ? name : status || name;
  const size = fit(title, room, 15, 11);
  p.put(text(cut(title, room, size, true), wide ? p.w - 14 : 14, 25, size, loved && !wide ? t.sun : ink, { bold: true, ...(wide ? end : {}) }));
  if (wide) [status, when].filter(Boolean).forEach((q, i) => p.put(text(cut(q, room, fit(q, room, 13, 10.5), loved && !i), p.w - 14, 42 + i * 16, fit(q, room, 13, 10.5), loved && !i ? t.sun : soft, { ...end, bold: loved && !i })));
  // Saat adın karşısında, sığarsa
  else if (when && widthOf(title, size, true) + widthOf(when, 12.5) < p.w - 38) p.put(text(when, p.w - 14, 25, 12.5, soft, end));
  const at = (i: number) => p.w - 14 - r - i * (2 * r + gap);
  // Yumurta düğmelerin yanında kalan yerde: genişte adla düğmelerin arasında, darda sol altta
  if (egg) {
    const low = foot - r - (wide ? 7 : 0);
    if (wide) hatchling(p, egg, now, p.w - side + 32, low, Math.min(66, low - 10));
    else hatchling(p, egg, now, (at(count - 1) - r) / 2 + 2, foot + r * 0.8, Math.min(1.8 * r, (at(count - 1) - r - 8) * 1.24));
  }
  if (count > 3) p.round('board', at(paired ? 3 : 0), foot, r, false, board);
  if (paired) {
    p.round('camera', at(2), foot, r, false, page('panom://ikimiz?cek=1', 'Fotoğraf çekip gönder'));
    p.round('pencil', at(1), foot, r, false, page('panom://ikimiz?ciz=1', 'Çizim gönder'));
    p.round('heart', at(0), foot, r, busy, { action: 'HEART', label: busy ? 'Kalp gönderildi' : `${name} için kalp gönder` });
  }
  return p.done();
};

// ---- Kavuşma sayacı
/** left: kalan gün. done: sayaç başladığından beri geçen pay, 0-1. Gün geçtiyse null */
export function countTo(day: string, from: string, now: number): { day: string; left: number; done: number } | null {
  const days = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);
  const left = days(dayKey(now), day);
  return left < 0 ? null : { day, left, done: Math.max(0, Math.min(1, 1 - left / Math.max(1, days(from, day)))) };
}
/** İkinizin seçtiği gün */
export const meetOf = ({ pair: { meet } }: State, now: number) => (meet?.day ? countTo(meet.day, meet.from, now) : null);
/** Kendi beklediğin günlerin en yakını */
export const waitOf = (s: State, now: number) =>
  s.waits.flatMap(({ name, place, day, from }) => { const on = countTo(day, from, now); return on ? [{ ...on, name, place }] : []; }).sort((a, b) => a.left - b.left)[0] ?? null;
export const meetDay = (key: string) => {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`;
};

/** Ayakta bir pet, h boyunda; at: ayak bastığı yer. mirror: sola bakar. pets: kartta kaç pet var, resimler belleği paylaşır */
export function stand(p: Pad, s: State, kind: Kind, outfit: Outfit, pose: Pose, [x, y]: [number, number], h: number, mirror: boolean, pets = 1): void {
  const w = (h * PET_W) / PET_H;
  // Kartta kaç pet olursa olsun saniyede bir kare; ikisi aynı anda kıpırdamasın diye biri biraz ağırdır
  const { every, frames } = motionFor(kind, pose, outfit, false, pets * (mirror ? 1060 : 960));
  p.native('FLIP', x - w / 2, y - h * 0.955, w, h, { every, ...(frames[0]?.file ? { side: sideOf(p.w * p.k, p.h * p.k, pets) } : {}), frames: (s.motion ? frames : frames.slice(0, 1)).map(f => (mirror ? { ...f, sx: -f.sx, turn: -f.turn, dx: -f.dx } : f)) });
}
/** İki pet yüz yüze, h boyunda. a: benimkinin, b: onunkinin ayak bastığı yer */
export function standBoth(p: Pad, s: State, now: number, live: Live, who: Pick<Partner, 'kind' | 'outfit'>, pose: Pose, a: [number, number], b: [number, number], h: number): void {
  const mine = () => stand(p, s, s.pet.kind, petOf(s, now, live).outfit, pose, a, h, a[0] > b[0], 2);
  const yours = () => stand(p, s, who.kind, who.outfit ?? plainOf(who.kind), pose, b, h, b[0] > a[0], 2);
  // Üst üste gelirlerse önde duran aşağıdakidir
  if (a[1] < b[1]) { mine(); yours(); } else { yours(); mine(); }
}

/** look 0: haritada iki pet birbirine yaklaşır, 1: büyük sayı, petler altta yürür. Tek başınayken petin, beklediğin günün yerine yürür; orada öteki petlerden biri bekler */
export const meetPanel: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? (look ? 96 : 110) : wide ? 124 : 168, 1.7);
  const { t } = p;
  const friend = s.pair.stage === 'bagli' ? s.pair.with : null;
  const ours = friend && meetOf(s, now);
  // Birlikte gün seçilene kadar kendi günün görünür
  const own = ours ? null : waitOf(s, now);
  const m = ours ?? own;
  if (!m) return friend ? p.invite('heart', 'Ne zaman kavuşuyorsunuz?', 'Günü seç', page('panom://ikimiz?gun=1', 'Kavuşma gününü seç')) : p.invite('heart', 'Hangi günü bekliyorsun?', 'Günü seç', settings('KavusmaWidget'));
  const who = own ? { kind: KINDS.find(k => k !== s.pet.kind)! } : friend!;
  const city = own ? own.place : friend!.city;
  const [title, big] = [own ? own.name : m.left ? 'Kavuşmaya' : 'Kavuşma günü', m.left ? `${m.left} gün` : 'Bugün!'];
  p.tap(0, 0, p.w, p.h, own ? { ...settings('KavusmaWidget'), label: `${title}: ${big}` } : page('panom://ikimiz', `Kavuşmaya ${m.left} gün. İkimiz sayfasını aç`));
  const pose: Pose = m.left ? 'dur' : 'sevgi';
  /** İkisinin aldığı yol, 0-1 */
  const [u, v] = own ? [m.done, 0] : [m.done / 2, m.done / 2];

  if (look === 1) {
    // Tek sırada sayı solda büyük kalır, petler sağında yürür
    const line = p.h - 16;
    const h = low ? Math.min(p.h - 34, 64) : Math.min(p.h * 0.36, 66);
    const [from, road] = low ? [p.w * 0.53, p.w * 0.47 - 26] : [26, p.w - 52];
    const x = (u: number) => from + u * road;
    const size = low ? fit(big, p.w * 0.53 - 46, 48, 20) : Math.min(fit(big, p.w - 28, 64, 24), (line - h - 34) * 0.95);
    if (low) p.put(text(cut(title, p.w * 0.53 - 30, fit(title, p.w * 0.53 - 30, 15, 12)), 17, p.h / 2 - 22, fit(title, p.w * 0.53 - 30, 15, 12), t.soft), text(big, 16, p.h / 2 + 2 + size * 0.5, size, t.ink, { bold: true }));
    else p.put(text(cut(title, p.w - 24, fit(title, p.w - 24, 14, 11.5)), p.w / 2, 26, fit(title, p.w - 24, 14, 11.5), t.soft, mid), text(big, p.w / 2, 30 + (line - h - 30) / 2 + size * 0.36, size, t.ink, { ...mid, bold: true }));
    p.put(`<path d="M${n(x(0))} ${n(line)}H${n(x(1))}" stroke="${t.ink}" stroke-opacity="0.28" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 7"/>`);
    // Petler üst üste binmesin
    const gap = (h * (m.left ? 0.86 : 0.6)) / road;
    const [l, r] = own ? [Math.min(u, 1 - gap), 1] : [Math.min(u, 0.5 - gap / 2), Math.max(1 - v, 0.5 + gap / 2)];
    if (l > 0.01) p.put(`<path d="M${n(x(0))} ${n(line)}H${n(x(l))}M${n(x(1))} ${n(line)}H${n(x(r))}" stroke="${t.accent}" stroke-width="2.8" stroke-linecap="round"/>`);
    standBoth(p, s, now, live, who, pose, [x(l), line], [x(r), line], h);
    return p.done();
  }
  const V = wide ? Math.min(p.h * 0.46, 64) : Math.min(p.h * 0.27, 84);
  const area = wide ? [p.w * 0.55, V + 4, p.w * 0.45 - 38, p.h - V - 30] : [30, 60 + V * 0.95, p.w - 60, Math.max(10, p.h - 60 - V * 0.95 - 34)];
  const [a, b] = drawMeeting(p, s.place, city, area, [u, v], V);
  standBoth(p, s, now, live, who, pose, a, b, V);
  const room = wide ? p.w * 0.44 : p.w - 30;
  const size = fit(big, room, wide ? 44 : 34, 20);
  const day = meetDay(m.day);
  const far = city ? kmOf(s.place, city) : 0;
  // Kendi gününde yeri de yazar; darda hepsi sığmıyorsa sondakiler düşer
  const names = own?.place ? [`${own.place.name}, ${day}`, `${own.place.name}, ${day.split(' ', 2).join(' ')}`] : far ? [`${day}, ${far} km`] : [];
  const under = [...(wide && !low ? [] : names), day].find(q => widthOf(q, 13) <= p.w - 28) ?? day;
  const named = fit(title, room, 13.5, 11);
  p.put(text(cut(title, room, named), 16, 24, named, '#E8F1F1'), text(big, 16, 24 + size, size, '#FFFFFF', { bold: true }));
  p.put(text(cut(under, p.w - 28, 13), 16, p.h - 14, 13, '#E8F1F1'));
  // Tek sırada sayının altına değerdi
  if (wide && !low && far) p.put(text(own ? `${city!.name}, ${far} km` : `Aranızda ${far} km`, 16, p.h - 32, 13, '#E8F1F1'));
  return p.done(false);
};
