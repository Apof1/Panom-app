import { Pad, RED, bar, end, fit, isWide, mid, page, settings, type Panel } from './panels';
import { amount } from './plan';
import { dayKey, within, type Spend, type SpendKind, type State } from './store';
import { box, icon, pane, text, widthOf } from './svg';
import { themeOf } from './themes';

/** Sırası her yerde aynıdır. Renkler renk körlüğünde de birbirinden ayrılır */
export const SPENDS: { id: SpendKind; name: string; icon: Parameters<typeof icon>[0]; color: string }[] = [
  { id: 'yemek', name: 'Yemek', icon: 'food', color: '#F7AB5D' },
  { id: 'market', name: 'Market', icon: 'cart', color: '#6BD6A9' },
  { id: 'ulasim', name: 'Ulaşım', icon: 'bus', color: '#5AABF1' },
  { id: 'eglence', name: 'Eğlence', icon: 'ticket', color: '#D87495' },
  { id: 'diger', name: 'Diğer', icon: 'dots', color: '#EBF4F4' },
];
/** Kuruşu yalnızca varsa yazar */
export const money = (v: number) => amount(Math.trunc(v)) + (v % 1 ? `,${v.toFixed(2).slice(-2)}` : '');
export const tl = (v: number) => `${money(v)} TL`;
/** Yemek, 120 TL */
export const spendText = (x: Pick<Spend, 'kind' | 'sum'>) => `${SPENDS.find(k => k.id === x.kind)!.name}, ${tl(x.sum)}`;
export const sumOf = (list: Spend[]) => Math.round(list.reduce((sum, x) => sum + x.sum, 0) * 100) / 100;
/** key: YYYY-AA ya da gün */
export const spentIn = (s: State, key: string) => s.spends.filter(x => x.day.startsWith(key));
const monthOf = (now: number, back = 0) => { const d = new Date(now); return dayKey(new Date(d.getFullYear(), d.getMonth() - back, 1).getTime()).slice(0, 7); };

// ---- Değişiklikler
const MOST = 1500;
/** Son 13 ay durur. Kaydedilen, widget'ta kısa süre geri alınabilir (dropSpend, store.ts) */
export const addSpend = (sum: number, kind: SpendKind, note = '', now = Date.now()) => (s: State): State => {
  const value = Math.round(sum * 100) / 100;
  if (!(value > 0)) return s;
  const spends = [...s.spends.filter(x => x.day >= monthOf(now, 12)), { id: s.next, day: dayKey(now), kind, sum: value, ...(note ? { note } : {}) }].slice(-MOST);
  return { ...s, next: s.next + 1, spends, spend: { ...s.spend, step: { at: now, kind, id: s.next } } };
};
/** Widget'ta tür seçildi. Boşsa türler sorulur, yoksa vazgeçilir */
export const pickSpend = (kind?: SpendKind | '', now = Date.now()) => (s: State): State => ({ ...s, spend: { ...s.spend, step: kind == null ? null : { at: now, kind, id: 0 } } });
/** Widget'taki hazır tutar. Üst üste iki dokunuş iki harcama olmaz */
export const paySpend = (sum: number, now = Date.now()) => (s: State): State => (s.spend.step?.kind && !s.spend.step.id ? addSpend(sum, s.spend.step.kind, '', now)(s) : s);

const PICK_MS = 25000;
const DONE_MS = 10000;
/** Widget'ın yarım işi ve biteceği an; süresi dolduysa null */
export function spendStep(s: State, now: number) {
  const { step } = s.spend;
  const span = step?.id ? DONE_MS : PICK_MS;
  return step && within(step.at, span, now) ? { ...step, end: step.at + span } : null;
}

/** Geçen ayın bu gününe kadar harcananla karşılaştırır; geçen ay kayıt yoksa boş */
export function versusLast(s: State, now: number): string {
  const last = spentIn(s, monthOf(now, 1));
  if (!last.length) return '';
  const by = Math.round(sumOf(spentIn(s, monthOf(now))) - sumOf(last.filter(x => x.day.slice(8) <= dayKey(now).slice(8))));
  return `Geçen ayın aynı ${by ? `gününe göre ${tl(Math.abs(by))} ${by > 0 ? 'fazla' : 'az'}` : 'günüyle eşit'}. Geçen ay toplam ${tl(Math.round(sumOf(last)))}.`;
}

/** look 0: ayın toplamı ve türler, 1: türlerin tutarları. Türe, sonra tutara dokununca yazılır */
export const spendPanel: Panel = (s, W, H, now, _live, preview, look = 0) => {
  const wide = W >= 230 && isWide(W, H);
  // Altı kutu parmağa yetmiyorsa önce yalnız toplam görünür, dokununca kutular bütün yeri alır
  const small = !wide && (W < 130 || H < 140);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : small ? 110 : 150, wide ? 104 : small ? 84 : 168, 1.6);
  const { t } = p;
  const { quick, limit } = s.spend;
  const step = preview ? null : spendStep(s, now);
  const month = spentIn(s, monthOf(now));
  const [total, today] = [sumOf(month), sumOf(spentIn(s, dayKey(now)))];
  const value = amount(Math.round(total));
  const over = limit > 0 && total > limit;
  const m = small ? 7 : 11;
  const write = (kind: SpendKind | '') => page(`panom://ekle?tur=harcama&cins=${kind}`, 'Tutarı kendin yaz');

  /** y'den aşağıyı dolduran altı kutu. Dokunma alanları kutuların arasını ve kenarları da kaplar */
  const tiles = (cols: number, y: number, draw: (i: number, x: number, y: number, w: number, h: number) => ReturnType<typeof page> | undefined) => {
    const gap = small ? 4 : 6;
    const [w, h] = [(p.w - 2 * m + gap) / cols - gap, ((p.h - m - y + gap) * cols) / 6 - gap];
    for (let i = 0; i < 6; i++) {
      const [c, r] = [i % cols, Math.floor(i / cols)];
      const a = draw(i, m + c * (w + gap), y + r * (h + gap), w, h);
      if (a) p.tap((c * p.w) / cols, y - gap / 2 + r * (h + gap), p.w / cols, h + gap, a);
    }
  };
  const kinds = (cols: number, top: number) =>
    tiles(cols, top, (i, x, y, w, h) => {
      const k = SPENDS[i];
      // Ad, en uzunu okunur boyda sığıyorsa yazılır
      const size = Math.min(10, (w - 3) / Math.max(...SPENDS.map(v => widthOf(v.name, 1))));
      const named = h * p.k >= 44 && size * p.k >= 8.5;
      p.put(pane(t, x, y, w, h, 12), icon(k?.icon ?? 'pencil', x + w / 2, y + h / 2 - (named ? 7 : 0), 20, k?.color ?? t.soft, 1.9), named ? text(k?.name ?? 'Yaz', x + w / 2, y + h - 9, size, t.soft, mid) : '');
      return k ? { action: 'SPEND_KIND', data: { kind: k.id }, label: `${k.name} harcaması yaz` } : write('');
    });

  if (step && !step.id) {
    const kind = SPENDS.find(k => k.id === step.kind);
    if (!kind) {
      kinds(3, m);
      return p.done();
    }
    if (!small) {
      p.put(box(m, 10, 26, 26, 13, '#FFFFFF', 'fill-opacity="0.14"'), icon('left', m + 13, 23, 14, t.ink, 2.2), icon(kind.icon, m + 43, 23, 19, kind.color), text(kind.name, m + 58, 28.5, 15.5, t.ink, { bold: true }));
      p.tap(0, 0, p.w, 39, { action: 'SPEND_KIND', label: 'Vazgeç' });
    }
    const words = [...quick.map(money), 'Yaz'];
    tiles(small ? 3 : !wide ? 2 : p.h < 130 ? 6 : 3, small ? m : 42, (i, x, y, w, h) => {
      const size = Math.min(...words.map(v => fit(v, w - 8, 19, 8)));
      const sum = quick[i];
      p.put(box(x, y, w, h, 12, kind.color, `fill-opacity="${sum ? 0.28 : 0.12}"`), text(words[i], x + w / 2, y + h / 2 + size * 0.36, size, t.ink, { ...mid, bold: true }));
      return sum ? { action: 'SPEND', data: { sum }, label: spendText({ kind: kind.id, sum }) } : write(kind.id);
    });
    return p.done();
  }

  const added = step ? s.spends.find(x => x.id === step.id) : undefined;
  const undo = added && { action: 'DROP_SPEND', data: { id: added.id }, label: `Geri al: ${spendText(added)}` };
  p.tap(0, 0, p.w, p.h, { ...(small ? { action: 'SPEND_KIND', data: { kind: '' } } : settings('HarcamaWidget')), label: `Bu ay ${tl(total)}, bugün ${tl(today)}${over ? ', sınır aşıldı' : ''}. ${small ? 'Harcama yaz' : 'Harcamaları aç'}` });

  if (look === 1 && !small) {
    tiles(wide ? 3 : p.h > 300 ? 1 : 2, m, (i, x, y, w, h) => {
      const k = SPENDS[i - 1];
      const roomy = w > 80;
      // Alçak kutuda tutar simgenin yanına geçer
      const flat = h < 44;
      if (!k && undo) {
        p.put(box(x, y, w, h, 12, t.accent), icon('undo', x + w / 2, y + h / 2 - 7, 17, t.onAccent, 2.4), text('Geri al', x + w / 2, y + h / 2 + 14, 13, t.onAccent, { ...mid, bold: true }));
        return undo;
      }
      if (!k) {
        p.put(text(roomy ? 'Bu ay, TL' : 'Bu ay', x + 8, y + (flat ? 12 : 16), 12, t.soft), text(value, x + 8, y + h - (flat ? 5 : 9), fit(value, w - 14, Math.min(26, h * 0.48), 9), over ? RED : t.ink, { bold: true }));
        return undefined;
      }
      const sum = Math.round(sumOf(month.filter(v => v.kind === k.id)));
      const size = fit(amount(sum), w - (flat ? 40 : 16), flat ? 17 : Math.min(20, h * 0.34), 9);
      p.put(pane(t, x, y, w, h, 12), icon(k.icon, x + 15, y + (flat ? h / 2 - 2 : roomy ? 15 : 12), 15, k.color), roomy && !flat ? text(k.name, x + 28, y + 19, 12, t.soft) : '');
      p.put(text(amount(sum), x + (flat ? 31 : 8), flat ? y + h / 2 - 2 + size * 0.36 : y + h - 13, size, sum ? t.ink : t.soft, { bold: true }), bar(x + 8, y + h - 8, w - 16, total ? sum / total : 0, k.color, 3));
      return { action: 'SPEND_KIND', data: { kind: k.id }, label: `${k.name}, bu ay ${tl(sum)}. Harcama yaz` };
    });
    return p.done();
  }

  // Üstte toplam ya da az önce yazılan, altta türler
  const high = wide ? Math.max(40, Math.min(62, p.h * 0.38)) : Math.max(82, Math.min(118, p.h * 0.48));
  const top = small ? p.h : p.h - m - high;
  if (!small) kinds(wide ? 6 : 3, top);
  const [left, right] = [m + 3, p.w - m - 3];
  if (undo) {
    const k = SPENDS.find(v => v.id === added.kind)!;
    const word = wide ? `${tl(added.sum)} eklendi` : `+${tl(added.sum)}`;
    const [x, y, w] = wide ? [p.w - m - 106, top / 2 - 14, 106] : [m, top / 2 - 2, p.w - 2 * m];
    const size = fit(word, (wide ? x : right) - left - 30, 19, 9);
    const line = wide ? top / 2 + 2 : top / 2 - 18;
    p.put(icon(k.icon, left + 9, line, 18, k.color), text(word, left + 24, line + size * 0.36, size, t.ink, { bold: true }));
    p.pill('Geri al', x, y, w, 32, undo, 'undo');
    return p.done();
  }
  const day = `Bugün ${amount(Math.round(today))}`;
  const unit = wide ? 'TL bu ay' : 'TL';
  const [a, b] = [wide ? 11 : 33, top - (small ? 11 : 9)];
  // Genişte yazılar toplamın yanında, ötekilerde üstünde durur; büyük sayıda onlar küçülür
  const us = fit(unit, 62, 14, 8);
  const ds = wide ? fit(day, 86, 14, 8) : Math.min(13, (right - left - 8) / widthOf(`Bu ay${day}`, 1));
  const beside = wide ? widthOf(unit, us) + widthOf(day, ds) + 24 : 0;
  const size = Math.min((right - left - beside) / (widthOf(value, 1, true) + (wide ? 0 : 0.7)), (b - a - 15) / 0.72, 44);
  const y = (a + b - 15 + size * 0.72) / 2;
  p.put(text(value, left, y, size, over ? RED : t.ink, { bold: true }), text(unit, left + widthOf(value, size, true) + 4, y, wide ? us : size * 0.45, t.soft), text(day, right, wide ? y : 23.5, ds, t.ink, end), wide ? '' : text('Bu ay', left, 23.5, ds, t.soft));
  // Türlerin payı; sınır varsa boş kalan, kalan paradır
  const parts = SPENDS.map(k => ({ color: k.color, sum: sumOf(month.filter(v => v.kind === k.id)) })).filter(k => k.sum);
  let x = left;
  p.put(bar(x, y + 9, right - left, 0, '', 6));
  parts.forEach((k, i) => {
    // En küçük pay da görünür, dilimlerin arası iki birim açık kalır
    const w = 6 + (k.sum / Math.max(total, limit)) * (right - left - 6 * parts.length);
    p.put(box(x + (i && 2), y + 9, w - (i && 2), 6, 3, k.color));
    x += w;
  });
  return p.done();
};
