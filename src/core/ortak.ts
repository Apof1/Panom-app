import { shrink, todoRow } from './drawings';
import { newId } from './kilit';
import { Pad, fit, isWide, mid, page, type Panel } from './panels';
import { undoing, type Shared, type State } from './store';
import { fill, icon, pane, text, wrap } from './svg';
import { themeOf } from './themes';

/**
 * İkinizin ortak yapılacakları. Her değişiklikte listenin tamamı gider (posta.ts, tellList), iki telefonda da her işin son değişmiş hâli geçerlidir.
 * Hangisinin sonra değiştiğini saat değil sıra numarası söyler: saati yanlış telefon listeyi bozmaz, ne zaman yazdığın da karşıya gitmez.
 * İşaretin sırası (t) ayrıdır: işi silip geri almak, o arada karşının koyduğu işareti ezmez.
 * Gelen listede bizdeki bir iş eksik ya da eskiyse bizimki cevap olarak döner: eski sürümü kullanırken kaçırdığı, güncelleyince tamamlanır.
 * Cevaba cevap verilmez: iki telefon birbirini uyandırıp durmasın.
 */
export const MOST_SHARED = 50;
export const MOST_SHARED_TEXT = 120;
/** Silinenlerin son bu kadarı iz bırakır: iş, eski bir zarfla geri gelmesin */
const TRACES = 150;

const clean = (v: string) => v.replace(/\s+/g, ' ').trim().slice(0, MOST_SHARED_TEXT);
/** Önce yapılacaklar, sonra bitenler */
const inOrder = (list: Shared[]): Shared[] => [false, true].flatMap(done => list.filter(x => !x.gone && x.done === done));
export const sharedNow = (s: State): Shared[] => inOrder(s.pair.list);

/** Yalnızca eski izler atılır, duran iş hiç atılmaz */
function tidy(list: Shared[]): Shared[] {
  const kept = new Set(list.filter(x => x.gone).sort((a, b) => a.v - b.v).slice(-TRACES));
  return list.filter(x => !x.gone || kept.has(x));
}
/** news: karşıya haber verilecek bir şey eklendi; işaretlemek ve silmek sessiz gider */
const put = (s: State, list: Shared[], news = false): State => ({ ...s, pair: { ...s.pair, list: tidy(list), owed: news || s.pair.owed === 'yeni' ? 'yeni' : 'sessiz' } });
/** İşaretin sırası */
const tickOf = (x: Shared) => x.t ?? x.v;
const next = (s: State) => 1 + Math.max(0, ...s.pair.list.map(x => x.v));

export const share = (raw: string) => (s: State): State => {
  const text = clean(raw);
  return text && sharedNow(s).length < MOST_SHARED ? put(s, [...s.pair.list, { id: newId(), text, done: false, v: next(s), mine: true }], true) : s;
};
export const tickShared = (id: string) => (s: State): State => put(s, s.pair.list.map(x => (x.id === id ? { ...x, done: !x.done, v: next(s), t: undefined } : x)));
export const dropShared = (ids: string[], now = Date.now()) => (s: State): State => {
  const gone = s.pair.list.filter(x => ids.includes(x.id) && !x.gone);
  return gone.length ? { ...put(s, s.pair.list.map(x => (gone.includes(x) ? { ...x, text: '', gone: true, v: next(s), t: tickOf(x) } : x))), undo: undoing(s, 'ortak', gone.map(item => ({ at: 0, item })), now) } : s;
};

// ---- Kendi listen (errands): arkadaşın yokken widget bunu gösterir, eşleşince de sende kalır
export const errandsNow = (s: State): Shared[] => inOrder(s.errands);
export const addErrand = (raw: string) => (s: State): State => {
  const text = clean(raw);
  return text && s.errands.length < MOST_SHARED ? { ...s, errands: [...s.errands, { id: newId(), text, done: false, v: 1, mine: true }] } : s;
};
export const tickErrand = (id: string) => (s: State): State => ({ ...s, errands: s.errands.map(x => (x.id === id ? { ...x, done: !x.done } : x)) });
/** Widget'taki satıra dokunuş, hangi listedeyse orada. Üst üste dokunuş ilkini, eski kalmış satıra dokunuş karşının işaretini geri almasın */
export const tickRow = (id: string, done: boolean) => (s: State): State =>
  sharedNow(s).some(x => x.id === id && x.done !== done) ? tickShared(id)(s) : s.errands.some(x => x.id === id && x.done !== done) ? tickErrand(id)(s) : s;
/** Karşıya verilebilecekler: yapılmamış olanlar, ortak listede yer kaldığı kadar */
export const toShare = (s: State): Shared[] => (s.pair.stage === 'bagli' ? errandsNow(s).filter(x => !x.done).slice(0, Math.max(0, MOST_SHARED - sharedNow(s).length)) : []);
/** Bunlar ortak listeye geçer ve karşıya gider: yalnız sorulup evet denince. ids: soruda sayılanlar, o arada eklenen gitmez */
export const handOver = (ids: string[]) => (s: State): State => {
  const rows = toShare(s).filter(x => ids.includes(x.id));
  return rows.length ? put({ ...s, errands: s.errands.filter(x => !rows.includes(x)) }, [...s.pair.list, ...rows.map((x, i) => ({ ...x, v: next(s) + i }))], true) : s;
};
/** Bağlantı bitince kendi yazdığın işler kendi listene döner; onun yazdıkları ortak listeyle gider */
export const comeHome = (s: State): State => {
  const mine = s.pair.list.filter(x => x.mine && !x.gone && !x.done);
  return mine.length ? { ...s, errands: [...s.errands, ...mine.map(({ id, text }) => ({ id, text, done: false, v: 1, mine: true }))], pair: { ...s.pair, list: s.pair.list.filter(x => !mine.includes(x)) } } : s;
};
/** Widget'ın kendi listeni gösterdiği an: arkadaşın yokken, bağlıyken de ortak liste daha boşken yapacakların varsa */
const isOwnList = (s: State) => s.pair.stage !== 'bagli' || (!sharedNow(s).length && s.errands.some(x => !x.done));

/** Duranlar önde: sığmazsa izler kesilir */
export const packList = (list: Shared[]) => [...list].sort((a, b) => Number(!!a.gone) - Number(!!b.gone)).map(x => [x.id, x.text, x.done ? 1 : 0, x.v, x.mine ? 1 : 0, x.gone ? 1 : 0, ...(tickOf(x) < x.v ? [x.t] : [])]);
/** İkiniz aynı anda değiştirdiyseniz silmek işaretlemekten, işaretlemek geri almaktan üstündür: iki telefon da aynısını seçer */
const ticked = (x: Shared, old: Shared) => (tickOf(x) !== tickOf(old) ? tickOf(x) > tickOf(old) : x.done && !old.done);
const wins = (x: Shared, old: Shared) => (x.v !== old.v ? x.v > old.v : !!x.gone !== !!old.gone ? !!x.gone : ticked(x, old));

/** Karşıdan gelen liste bizimkiyle birleşir; bozuk satır atlanır. Değişen yoksa durum aynı kalır. reply: bizim listemize gelen cevap */
export const heardList = (raw: unknown, reply = false) => (s: State): State => {
  if (!Array.isArray(raw)) return s;
  const list = [...s.pair.list];
  const theirs = new Map<string, Shared>();
  let added = 0;
  let changed = false;
  for (const row of raw.slice(0, 400)) {
    const [id, text, done, v, yours, gone, t] = Array.isArray(row) ? (row as unknown[]) : [];
    if (typeof id !== 'string' || !/^[\w-]{1,16}$/.test(id) || typeof text !== 'string' || typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 1e12) continue;
    const x: Shared = { id, text: clean(text), done: done === 1, v, mine: yours !== 1, ...(gone === 1 ? { gone: true } : {}), ...(typeof t === 'number' && Number.isInteger(t) && t > 0 && t < v ? { t } : {}) };
    if (!x.text && !x.gone) continue;
    theirs.set(id, x);
    const i = list.findIndex(y => y.id === id);
    const old = list[i];
    if (old && !wins(x, old) && !ticked(x, old)) continue;
    // Bizde hiç olmamış işin silindiği de tutulur: geç kalan eski zarf onu geri getirmesin
    if (!old && !x.done && !x.gone) added++;
    // Satır da işareti de hangisi sonra değiştiyse ondan gelir
    const tick = old && !ticked(x, old) ? old : x;
    list[old ? i : list.length] = { ...(old && !wins(x, old) ? old : x), mine: (old ?? x).mine, done: tick.done, t: tickOf(tick) };
    changed = true;
  }
  // Silinen iş onda hiç yoksa eksik sayılmaz
  const behind = list.some(x => { const old = theirs.get(x.id); return old ? wins(x, old) : !x.gone; });
  const owed = behind && !reply && !s.pair.owed ? 'cevap' : s.pair.owed;
  return changed || owed !== s.pair.owed ? { ...s, pair: { ...s.pair, list: tidy(list), owed, unseen: s.pair.unseen + added } } : s;
};

// ---- Ana ekrandaki liste
const [OPEN, OWN] = [page('panom://ikimiz?liste=1', 'Ortak listeyi aç'), page('panom://ekle?tur=liste', 'Listeni aç')];
/** Galerideki örnek */
export const SAMPLE = ['Süt al', 'Film seç', 'Bilet al', 'Hediye bak'].map((text, i): Shared => ({ id: String(i), text, done: i > 2, v: 1, mine: true }));

/** look 0: satırlar, dokununca ikinizde de işaretlenir; 1: kaç iş kaldığı */
export const sharedPanel: Panel = (s, W, H, _now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 124 : 168, 1.7);
  const { t } = p;
  const own = isOwnList(s);
  const all = own ? errandsNow(s) : sharedNow(s);
  const [name, to] = own ? ['Listem', OWN] : ['Ortak liste', OPEN];
  if (!all.length) return p.invite(own ? 'cart' : 'check', own ? 'Ne lazım?' : 'Birlikte ne yapacaksınız?', 'Listeye ekle', to);
  const open = all.filter(x => !x.done);

  if (look === 1) {
    const big = open.length ? `${open.length} iş` : 'Bitti!';
    const [room, high] = [p.w - 28, p.h * 0.32];
    // Sığmayan ad yarım yazılmaz
    const names = (k: number) => open.slice(0, k).map(x => x.text).join(', ') + (k < open.length ? '…' : '');
    let k = 1;
    while (k < open.length && wrap(names(k + 1), room, 12, Math.floor(high / (12 * 1.24))).whole) k++;
    const { lines, size } = fill(names(k), room, high, 17, 12);
    const top = p.h - 14 - (open.length && lines.length * size * 1.24);
    // ş'nin çengeli adlara değmesin
    const z = Math.min(fit(big, room, 96, 24), (top - 34) * 0.92);
    p.tap(0, 0, p.w, p.h, { ...to, label: `${name}: ${big}. Listeyi aç` });
    p.put(text(name, p.w / 2, 26, 14, t.soft, mid), text(big, p.w / 2, 17 + top / 2 + z * 0.26, z, t.ink, { ...mid, bold: true }));
    lines.forEach((l, i) => p.put(text(l, p.w / 2, top + size * (0.98 + i * 1.24), size, t.soft, mid)));
    return p.done();
  }

  // Büyük yerde satırlar büyümez, çoğalır. Genişte başlık yana geçer, satırlar bütün boyu alır
  return shrink(W, H, 150, 112, (w, h) => {
    const q = new Pad(t, w, h, w, h);
    const side = isWide(w, h) && w >= 250;
    const left = open.length ? 'iş kaldı' : 'Hepsi bitti';
    q.tap(0, 0, w, h, to);
    if (side) {
      const n = String(open.length);
      const z = fit(n, 46, 44);
      q.put(pane(t, 12, 12, 100, h - 24), open.length ? text(n, 22, 35 + z * 0.36, z, t.ink, { bold: true }) : icon('check', 40, 35, 38, t.accent, 2.6));
      q.put(text(left, 23, 65, 13, t.soft), text(name, 23, h - 23, fit(name, 80, 14, 10), t.ink, { bold: true }));
    } else q.put(text(name, 16, 22, fit(name, w - 74, 15, 10), t.ink, { bold: true }), text(open.length ? `${open.length} ${left}` : left, 16, 38, 12.5, t.soft));
    q.round('plus', side ? 88 : w - 33, side ? 35 : 25, 17, true, { ...to, label: own ? 'Listene ekle' : 'Ortak listeye ekle' });
    const [x, y] = side ? [126, 8] : [16, 46];
    const lw = Math.round(w - x - 14);
    const rows = all.map(v => ({ ...todoRow(t, v.id, v.text, v.done, lw, t.soft, Infinity), action: 'TICK_SHARED', data: { id: v.id, done: !v.done } }));
    // Satırların altındaki boş yer de sayfayı açsın
    return { ...q.done(), list: { x, y, w: lw, h: Math.round(Math.min(h - y, rows.reduce((sum, r) => sum + r.h, 4))), rows } };
  });
};
