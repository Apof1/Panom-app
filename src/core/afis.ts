import type { Drawing } from './drawings';
import { Pad, isLow, mid } from './panels';
import { STRESSED } from './quotes';
import type { State } from './store';
import { text, widthOf } from './svg';
import { themeOf } from './themes';

/** Satırın sonunda bırakılmaz, sonrakine yaslanır */
const LEANS = new Set('ve veya ya bir bu şu o her hiç ne en çok daha az pek ama fakat eğer hem iki'.split(' '));
/** Satırın başına geçmez, öncekine yaslanır */
const TRAILS = new Set('ile de da ki mi mı mu mü gibi kadar için ise bile değil'.split(' '));
const plain = (w: string) => w.toLocaleLowerCase('tr').replace(/[^a-zçğıöşüâîû]/g, '');

/** Sözün sözcükleri ve ağır yeri. Atasözlerinde elle seçildi; kendi sözünde yüklemden önceki dolu sözcüktür, Türkçede vurgu oradadır */
export function stressOf(q: string): { words: string[]; from: number; to: number } {
  const words = (STRESSED.get(q) ?? q).trim().replace(/([^.])\.$/, '$1').split(/\s+/);
  const small = (i: number, ...lists: Set<string>[]) => i >= 0 && i < words.length && lists.some(x => x.has(plain(words[i])));
  const hot = words.flatMap((w, i) => (STRESSED.has(q) && w.includes('*') ? [i] : []));
  let from = hot[0] ?? words.length - 2;
  if (!hot.length) while (from >= 0 && (plain(words[from]).length < 3 || small(from, LEANS, TRAILS))) from--;
  if (from < 0) from = words.length - 1;
  let to = hot[hot.length - 1] ?? from;
  // “bir inişi”, “adım adım” bölünmez
  while (from > 0 && (small(from - 1, LEANS) || plain(words[from - 1]) === plain(words[from]))) from--;
  while (small(to + 1, TRAILS)) to++;
  return { words: hot.length ? words.map(w => w.replace(/\*/g, '')) : words, from, to };
}
/** Türkçe büyük harf: i İ olur, ı I. İngilizce söz kendi kuralıyla büyür */
export const capitals = (q: string) => (!/[çğıİöşüâîû]/i.test(q) && /\b(the|is|are|you|and|of|to|not|it|with)\b|[qwx]/i.test(q) ? q.toUpperCase() : q.toLocaleUpperCase('tr'));

type Line = { words: string; size: number; hot: boolean; up: number; down: number };
type Step = { tall: number; cost: number; lines: Line[] };
/** Büyük harfin boyu (MiSans'ta; Android'in ötekileri 0,71) ve en yakın iki harf arasında kalan boşluk, yazı boyunun katı. Tek sırada yer artmadığı için aralık baştan geniştir */
const [CAP, GAP, LOW_GAP] = [0.74, 0.25, 0.28];
/** Harflerin büyük harf boyunun üstüne ve tabanın altına çıkan yanı: noktalar, şapkalar; çengeller, kuyruklar, virgül. En uzunu Kitap yazısındadır */
const reach = (line: string): [number, number] => [/[İĞÖÜÂÎÛ]/.test(line) ? 0.2 : 0, /[ÇŞQJçşfgğjpqyz]/.test(line) ? 0.24 : /[,;]/.test(line) ? 0.18 : 0];
/** Satırlara bölünüşü: her satır enine büyür, ağır yer altın renkli ve en büyük durur. Yükseklik üçer birimlik basamaklarla denenir, uzun sözde de hızlıdır */
export function layout(words: string[], from: number, to: number, room: number, high: number, low = false): Step | null {
  const gap = low ? LOW_GAP : GAP;
  const wide = words.map(w => widthOf(w, 1, true));
  const space = widthOf(' ', 1, true);
  const long = (a: number, b: number) => wide.slice(a, b).reduce((x, y) => x + y + space, -space);
  const small = words.map(plain);
  /** apart: ağır yerin sözcükleri alt alta */
  const solve = (apart: boolean): Step | null => {
    const peak = Math.min(high * 0.66, room / (apart ? Math.max(...wide.slice(from, to + 1)) : long(from, to + 1)));
    const steps: Map<number, Step>[] = [new Map([[0, { tall: 0, cost: 0, lines: [] }]]), ...words.map(() => new Map<number, Step>())];
    for (let a = 0; a < words.length; a++)
      for (let b = a + 1; b <= words.length; b++) {
        const pure = apart ? b === a + 1 && a >= from && a <= to : a === from && b === to + 1;
        const hot = pure || (a <= from && b > to);
        const size = Math.min(hot ? peak : peak * 0.9, room / long(a, b));
        if (b > a + 1 && size < 7) break;
        const line = words.slice(a, b).join(' ');
        const [up, down] = reach(line);
        const cost =
          (!pure && a <= to && b > from ? (a || b < words.length ? 0.9 : 1.4) : 0) + // ağır yer başkasıyla aynı satırda; söz tek satırsa hepsi altın olur, ağır yeri kalmaz
          (b === words.length ? 0 : TRAILS.has(small[b]) ? 0.5 : LEANS.has(small[b - 1]) ? (pure ? 0.15 : 0.5) : 0) +
          (/[,;:] /.test(line) ? 0.15 : /[,;:]$/.test(line) ? -0.08 : 0) +
          (1 - (size * long(a, b)) / room) * 0.25 +
          Math.max(0, 12 - size) * 0.1;
        for (const old of steps[a].values()) {
          const tall = old.tall + size * (CAP + gap + up + down);
          const key = Math.round(tall / 3);
          const best = steps[b].get(key);
          if (tall < high * (low ? 1.7 : 2.4) && (!best || old.cost + cost < best.cost)) steps[b].set(key, { tall, cost: old.cost + cost, lines: [...old.lines, { words: line, size, hot, up, down }] });
        }
      }
    // Taşan küçülür, boş kalan boş durur; başka bir satır altın olandan iri kalmasın
    const top = (lines: Line[], hot: boolean) => Math.max(...lines.map(l => (l.hot === hot ? l.size : 0)));
    const over = ({ tall, lines }: Step) => (tall > high ? (tall / high - 1) * (low ? 0.7 : 1.2) : (1 - tall / high) * 0.9) + Math.max(0, top(lines, false) / top(lines, true) - 1) * (low ? 0.6 : 1.5) + (low ? Math.max(0, 12 - Math.min(...lines.map(l => l.size)) * Math.min(1, high / tall)) * 0.3 : 0);
    return [...steps[words.length].values()].map(x => ({ ...x, cost: x.cost + over(x) })).sort((x, y) => x.cost - y.cost)[0] ?? null;
  };
  const [one, many] = [solve(false), to > from ? solve(true) : null];
  return one && many && many.cost < one.cost ? many : one;
}

/** Günün sözünün “Afiş” görünümü. Okunacak boyda sığmayan söz için boş: o, ortalı görünür */
export function poster(s: State, W: number, H: number, q: string): Drawing | null {
  const p = new Pad(themeOf(s.theme), W, H, 150, 110, 1.7);
  const { t } = p;
  const { words, from, to } = stressOf(q);
  const high = p.h - 26;
  const low = isLow(W, H);
  const gap = low ? LOW_GAP : GAP;
  // El yazısı büyük harfle okunmaz, yazıldığı gibi kalır
  const best = layout(s.font === 'el' ? words : capitals(words.join(' ')).split(' '), from, to, p.w - 28, high, low);
  const k = Math.min(1, high / (best?.tall ?? 1));
  if (!best || best.lines.some(l => l.size * k < (low ? 10 / p.k : 8))) return null;
  const { lines, tall } = best;
  // Yer artarsa satırlar aralanır
  const air = lines.length > 1 ? Math.min((high - tall * k) / (lines.length - 1), 10) : 0;
  let y = (p.h - tall * k - air * (lines.length - 1)) / 2;
  for (const l of lines) {
    const z = l.size * k;
    y += z * (CAP + l.up + gap / 2);
    p.put(text(l.words, p.w / 2, y, z, l.hot ? t.sun : t.ink, { ...mid, bold: true }));
    y += z * (l.down + gap / 2) + air;
  }
  p.tap(0, 0, p.w, p.h, { action: 'NEXT_QUOTE', label: `${q} Sonraki söz` });
  return p.done();
}
