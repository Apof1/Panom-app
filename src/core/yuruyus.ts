import { drawLeg, drawMeeting, kmOf, pin } from './gezi';
import { stand, standBoth } from './ikimiz';
import { Pad, fit, isLow, isWide, mid, page, settings, type Panel } from './panels';
import { petOf } from './pet';
import { dayKey, type State, type Walk } from './store';
import { box, cut, n, text, widthOf } from './svg';
import { themeOf } from './themes';
import { legOf, type Leg } from './yol';

/** Bir adım, kilometre */
const STRIDE = 0.0007;
/** Bir ayda bundan çoğu ancak bozuk bir haberdir */
const MOST = 5e6;
const monthOf = (now: number) => dayKey(now).slice(0, 7);
/** Yeni ay sıfırdan başlar, biten ayın toplamı bir ay daha durur. Kendi yolun aydan aya sürer (far) */
function turn(w: Walk, month: string): Walk {
  if (w.month === month) return w;
  const { mine, yours, told, was, past } = w;
  if (past?.month === month && w.month > month) return { ...w, ...past, mine: past.mine + mine, past: undefined, ...(w.from ? { far: (w.far ?? 0) - past.mine } : {}) };
  const [y, m] = w.month.split('-').map(Number);
  const next = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}`;
  return { ...w, month, mine: 0, yours: 0, told: 0, was: next === month ? mine + yours : 0, past: { month: w.month, mine, yours, told, was }, ...(w.from ? { far: (w.far ?? 0) + mine } : {}) };
}
const setWalk = (s: State, walk: Walk): State => ({ ...s, pair: { ...s.pair, walk } });
/** count: sayacın gösterdiği, telefon açılalı beri. İlk okuyuş yalnızca başlangıçtır; telefon yeniden başlayınca sayaç sıfırdan sayar */
function counted(old: Walk, count: number, now: number): Walk {
  const w = turn(old, monthOf(now));
  const add = w.count < 0 ? 0 : count >= w.count ? count - w.count : count;
  return old.on && (count !== w.count || w !== old) ? { ...w, count, mine: w.mine + add } : old;
}
/** Kendi ayın ve ikinizin ayı ayrı sayılır: bağlantı bitince kendininki yerindedir */
export const stepped = (count: number, now: number) => (s: State): State => {
  const [own, ours] = [counted(s.solo.walk, count, now), counted(s.pair.walk, count, now)];
  const next = own === s.solo.walk ? s : { ...s, solo: { ...s.solo, walk: own } };
  return ours === s.pair.walk ? next : setWalk(next, ours);
};
/** Karşının ay toplamı. Başka ayın haberi sayılmaz */
export const heardSteps = (month: unknown, steps: unknown, now: number) => (s: State): State =>
  month === monthOf(now) && Number.isInteger(steps) && (steps as number) >= 0 && (steps as number) <= MOST ? setWalk(s, { ...turn(s.pair.walk, monthOf(now)), yours: steps as number }) : s;
/** Kendi sayacını açar ya da kapatır; kapanınca arkadaşına da gitmez. Yeniden açılınca kapalıyken atılanlar sayılmaz */
export const setCounting = (on: boolean) => (s: State): State => ({ ...(on ? s : setWalking(false)(s)), solo: { ...s.solo, walk: { ...s.solo.walk, on, count: -1, from: s.solo.walk.from ?? s.place } } });
/** Bu ayki toplamın arkadaşınınkine eklensin mi: açıkken gider (posta.ts, tellSteps). Kendi ayın sayılıyorsa oradan başlar, sorarken o sayı söylenir */
export const setWalking = (on: boolean, now = Date.now()) => (s: State): State => {
  const own = turn(s.solo.walk, monthOf(now));
  return setWalk(s, on && own.on ? { ...turn(s.pair.walk, own.month), on, count: own.count, mine: own.mine } : { ...s.pair.walk, on, count: -1 });
};

const nice = (km: number) => (km < 9.95 ? km.toFixed(1).replace('.', ',').replace(',0', '') : String(Math.round(km)));
/** Gösterilen ay kendininki mi: arkadaşın yokken, bağlıyken de ikinizden biri daha paylaşmamışken */
const isOwnWalk = ({ pair, solo }: State, now: number) => solo.walk.on && (pair.stage !== 'bagli' || (!pair.walk.on && !turn(pair.walk, monthOf(now)).yours));
/** Bu ayın yolu, kilometre */
export function walkOf(s: State, now: number): { mine: number; yours: number; all: string; was: string } {
  const [own, ours] = [s.solo.walk, s.pair.walk].map(w => turn(w, monthOf(now)));
  const w = isOwnWalk(s, now) ? own : ours;
  // Arkadaşın paylaşıyor, sen daha paylaşmıyorsan kendi yolun yine burada görünür
  const mine = !ours.on && own.on ? own.mine : w.mine;
  return { mine: mine * STRIDE, yours: w.yours * STRIDE, all: `${nice((mine + w.yours) * STRIDE)} km`, was: w.was ? `${nice(w.was * STRIDE)} km` : '' };
}
/** Kendi yolunda petin olduğu yer (yol.ts) */
export function roadOf(s: State, now: number): Leg {
  const w = turn(s.solo.walk, monthOf(now));
  return legOf(w.from ?? s.place, ((w.far ?? 0) + w.mine) * STRIDE);
}

/** Sol alttaki yol tabelası: sıradaki yer ve oraya kalan */
function sign(p: Pad, name: string, km: string, room: number): void {
  const size = fit(`${name} ${km}`, room - 20, 13.5, 8.5);
  const [first, h, low] = [widthOf(`${name} `, size, true), size + 11, p.h - 11];
  const y = low - h / 2 + size * 0.36;
  p.put(box(13, low - h, first + widthOf(km, size, true) + 18, h, 6, p.t.ground[1], 'fill-opacity="0.55" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.5"'), text(name, 22, y, size, '#FFFFFF', { bold: true }), text(km, 22 + first, y, size, p.t.sun, { bold: true }));
}
/** look 0: haritada petler birbirine yürür, 1: büyük sayı. Tek başınayken kendi petin haritadaki yerleri sırayla dolaşır */
export const walkPanel: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, low ? (look ? 96 : 110) : wide ? 124 : 168, 1.7);
  const { t } = p;
  const paired = s.pair.stage === 'bagli';
  const own = isOwnWalk(s, now);
  const who = own ? null : s.pair.with;
  const { mine, yours, all, was } = walkOf(s, now);
  if (!own && (!paired || !who || (!s.pair.walk.on && !yours))) return p.invite('step', paired ? 'Adımlarınız birlikte sayılsın' : 'Bu ay ne kadar yürüdün?', 'Adımlarımı say', settings('YuruyusWidget'));
  const leg = own ? roadOf(s, now) : null;
  const far = who?.city ? kmOf(s.place, who.city) : 0;
  // Şehirler bilinmiyorsa ya da aynıysa yol yüz kilometre sayılır
  const road = far > 20 ? far : 100;
  const met = !own && mine + yours >= road;
  /** İkisinin aldığı yol, 0-1; buluşunca aralarında boşluk kalmaz */
  const [u, v] = leg ? [leg.u, 0] : met ? [mine / (mine + yours), yours / (mine + yours)] : [mine / road, yours / road];
  /** Kim ne kadar; adı sığmazsa "o" */
  const each = `Sen ${nice(mine)}, ${who?.name} ${nice(yours)} km`;
  /** Sıradaki yer, yol tabelasındaki gibi */
  const next = leg ? `${leg.stops[leg.i + 1].name} ${nice(leg.left)} km` : '';
  const news = own ? next : !mine && !yours ? (was ? `Geçen ay ${was}` : 'İlk adımı bekliyor') : widthOf(each, 13) <= p.w - 26 ? each : `Sen ${nice(mine)}, o ${nice(yours)} km`;
  const title = own ? 'Bu ay' : 'Bu ay birlikte';
  p.tap(0, 0, p.w, p.h, paired ? page('panom://ikimiz?biz=1', `${title} ${all} yürüdün${own ? '' : 'üz'}. ${news}`) : { ...settings('YuruyusWidget'), label: `${title} ${all} yürüdün. Sıradaki yer ${news}` });

  if (look === 1) {
    // Tek sırada sayı solda büyük kalır, petler sağında yürür
    const line = p.h - (low ? 16 : 34);
    const h = low ? Math.min(p.h - 34, 62) : Math.min(p.h * 0.32, 60);
    const [from, way] = low ? [p.w * 0.56, p.w * 0.44 - 26] : [26, p.w - 52];
    const x = (k: number) => from + k * way;
    const size = low ? fit(all, p.w * 0.56 - 46, 42, 20) : Math.min(fit(all, p.w - 28, 60, 22), (line - h - 34) * 0.95);
    if (low) {
      const share = own || widthOf(news, 13) <= p.w * 0.56 - 24 ? news : `Sen ${nice(mine)}, o ${nice(yours)} km`;
      p.put(text(title, 17, p.h / 2 - 25, 14, t.soft), text(all, 16, p.h / 2 - 1 + size * 0.36, size, t.ink, { bold: true }), text(share, 17, p.h - 14, 13, t.soft));
    } else p.put(text(title, p.w / 2, 26, 14, t.soft, mid), text(all, p.w / 2, 30 + (line - h - 30) / 2 + size * 0.36, size, t.ink, { ...mid, bold: true }), text(cut(news, p.w - 20, fit(news, p.w - 20, 12.5, 10)), p.w / 2, p.h - 13, fit(news, p.w - 20, 12.5, 10), t.soft, mid));
    p.put(`<path d="M${n(x(0))} ${n(line)}H${n(x(1))}" stroke="${t.ink}" stroke-opacity="0.28" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 7"/>`);
    // Petler üst üste binmesin
    const gap = (h * (met ? 0.6 : 0.86)) / way;
    const [a, b] = [Math.min(u, 1 - gap), Math.max(1 - v, gap)];
    const push = Math.max(0, gap - (b - a)) / 2;
    const [l, r] = [Math.max(0, a - push), Math.min(1, b + push)];
    if (l > 0.01 || r < 0.99) p.put(`<path d="M${n(x(0))} ${n(line)}H${n(x(l))}M${n(x(1))} ${n(line)}H${n(x(r))}" stroke="${t.accent}" stroke-width="2.8" stroke-linecap="round"/>`);
    if (who) standBoth(p, s, now, live, who, met ? 'sevgi' : 'dur', [x(l), line], [x(r), line], h);
    else {
      p.put(pin([x(1), line]));
      stand(p, s, s.pet.kind, petOf(s, now, live).outfit, 'dur', [x(l), line], h, false);
    }
    return p.done();
  }
  const V = wide ? Math.min(p.h * 0.46, 64) : Math.min(p.h * (own ? 0.23 : 0.27), 84);
  const area = wide ? [p.w * 0.55, V + 4, p.w * 0.45 - 38, p.h - V - 30] : [30, 60 + V * 0.95, p.w - 60, Math.max(10, p.h - 60 - V * 0.95 - (own ? 48 : 34))];
  if (leg) {
    const { at, back } = drawLeg(p, leg, area, V);
    stand(p, s, s.pet.kind, petOf(s, now, live).outfit, 'dur', at, V, back);
  } else {
    const [a, b] = drawMeeting(p, s.place, who!.city, area, [u, v], V);
    standBoth(p, s, now, live, who!, met ? 'sevgi' : 'dur', a, b, V);
  }
  const room = wide ? p.w * 0.44 : p.w - 30;
  const size = fit(all, room, !wide ? 34 : own && low ? 38 : 44, 20);
  p.put(text(title, 16, 24, 13.5, '#E8F1F1'), text(all, 16, 24 + size, size, '#FFFFFF', { bold: true }));
  const laps = Math.floor((mine + yours) / road);
  const goal = far <= 20 ? '' : laps > 1 ? `Yolu ${laps} kez yürüdünüz` : met ? 'Yolu yürüdünüz!' : `Aranızda ${far} km var`;
  // Tek sırada sayının altına değerdi
  if (wide && !low && goal) p.put(text(cut(goal, p.w * 0.62, 13), 16, p.h - 32, 13, '#E8F1F1'));
  if (leg) sign(p, leg.stops[leg.i + 1].name, `${nice(leg.left)} km`, wide ? p.w * 0.48 : p.w - 26);
  else p.put(text(cut(news, p.w - 28, 13), 16, p.h - 14, 13, '#E8F1F1'));
  return p.done(false);
};
