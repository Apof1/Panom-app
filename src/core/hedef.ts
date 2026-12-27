import { dayOnly, understand } from './anla';
import { isExam } from './ders';
import { amount, readAmount, readDate } from './plan';
import { dayKey, fromKey, type Goal } from './store';
import { MONTHS } from './weather';

/** Hedefin cümlesinden anlaşılan. count: yazılan sayı; done: "40 / 300 soru"daki 40 (goalText öyle yazar); each: "günde 20 sayfa" gibi yazıldıysa kaç günde bir o kadar; until: "30 hazirana kadar", "3 haftada" */
export type Aim = { name: string; count?: number; done?: number; unit: string; each?: number; until?: string };

const SPAN = { gün: 1, hafta: 7, ay: 30.4 };
/** "günde 20", "haftada 3", "her ay 100": sayıdan hemen önce. "3 haftada 5" ise süredir */
const RATE = /(?:^|[\s,])(?<!\d )(?:(gün|hafta|ay)[dt][ae]|her (gün|hafta|ay)) $/;
/** Sayının ardından bunlar geliyorsa birimi yazılmamıştır */
const VERB = /^(?:oku|koş|ver|al|yap|çöz|iç|yaz|bitir|biriktir|izle|öğren|çalış|yürü|yüz|topla|kazan|çek|geç|tamamla|ol|ye|git)$/;
/** Türkçede sayılan şey çoğul olmaz, ek almaz: "Bölüm 5 testleri", "Fizik 2 dersinden", "3 aylık kurs", "12 ocak" sayı değildir */
const NAMED = /(?:(?<!^do)l[ae]r(?:[ıi]n?[ıi]?)?|[ıiuü]n[dt][ae]n?|n[ıiuü]n|l[ıiuü]k)$|^(?:oca[kğ]|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralı[kğ])/;
/** Sınavın adındaki sayı ("Devre 2 finali") ancak bunlardan biriyse hedeftir */
const STUDY = /^(?:soru|sayfa|test|konu|puan|net|saat|deneme|video|ünite|bölüm|tekrar)$/;
/** Sınavın sayısı değil konuları olur */
export const hasTopics = isExam;
/** Ek ve edat birim olmaz: "1000 e tamamla" */
const TAIL = /^(?:[aeıiuüdk]|y[ae]|[dt][ae]n?|kadar|ve|veya|gibi)$/;
const unitOf = (word: string) => (/^(?:tl|₺)$/i.test(word) ? 'TL' : VERB.test(word.toLocaleLowerCase('tr')) || TAIL.test(word.toLocaleLowerCase('tr')) ? '' : /^\p{Lu}{2,}$/u.test(word) ? word : word.toLocaleLowerCase('tr')).slice(0, 16);

/** Bunların önündeki sayı hedeftir, cümlede ondan önce geçeni geçer: "dji mini 4 için 35000 tl", "18650 pil 20 tane" */
const COUNTED = /^(?:tl|₺|lira|dolar|euro|soru|sayfa|kitap|km|kilometre|metre|kilo|kg|gram|litre|test|deneme|konu|kelime|puan|net|saat|dakika|dk|adım|tane|adet|kez|kere|defa|tur|set|tekrar|video|bölüm|film|makale|şınav|mekik)$/;
/** "12 kitap oku, 30 hazirana kadar": sayısı, birimi, günü. Bulamadığı boş kalır; günü çıkınca adı sadeleşir */
export function aimIn(typed: string, now: number): Aim {
  // Yapıştırılmış uzun yazı hedef cümlesi değildir, her harfte baştan okunmasın
  if (typed.length > 300) return { name: typed.trim(), unit: '' };
  const h = understand(typed.trim(), now);
  // Hedefin tek günü olur; saati ya da tekrarı yazılmışsa ad olduğu gibi kalır
  const day = h.own && !h.repeat && !h.jobs && !h.more ? h.day : undefined;
  const aim: Aim = { name: day && !h.time ? h.text : typed.trim(), unit: '', ...(day ? { until: day } : {}) };
  const exam = hasTopics(aim.name);
  let sure = false;
  for (const m of aim.name.matchAll(/(?<![\p{L}\d.,:/-])(\d[\d.,]*(?: \d{3}(?!\d))*)(?!\d|[:/-]\d)( ?(?:bin|milyon)(?!\p{L})|k(?!\p{L}))?(['’]?)( ?)([\p{L}₺$€%]*)(?: (\p{L}+))?/gu)) {
    const [, digits, times = '', bent, gap, word, after = ''] = m;
    const low = word.toLocaleLowerCase('tr');
    // "40 000 tl" bir sayıdır, "fizik 2 200 soru" iki
    const parts = digits.split(' ');
    const last = parts.length > 1 && parts[0].length < 4 && (/^(?:tl|₺|lira|dolar|euro)$/.test(low) || parts[1].startsWith('0')) ? parts.join('') : parts.at(-1)!;
    const count = readAmount(last.replace(/[.,]+$/, ''));
    if (!count || bent) continue;
    const span = /^(gün|hafta|ay|yıl)([dt][ae])?$/.exec(low);
    // "3 haftada 5 kilo", "10 gün içinde": ne zamana kadar olduğudur
    if (span && (span[2] || /^(?:içinde|boyunca)$/.test(after))) aim.until ??= understand(`${span[1] === 'yıl' ? count * 12 : count} ${span[1] === 'yıl' ? 'ay' : span[1]} sonra x`, now).day;
    if (span && (span[2] || /^(?:içinde|boyunca|kala|önce|sonra)$/.test(after))) continue;
    const known = COUNTED.test(low);
    // Sıra ("3. dönem"), rakama yapışan harf ("3d", "2027de"), "rtx 4070 için", yıl ve "15.01 e kadar" gibi tarih de addır
    if ((/^\d+\.$/.test(last) && word) || /^(?:için|icin|ile)$/.test(low) || (word && !gap && !times && !known) || NAMED.test(low) || (exam && !STUDY.test(low))) continue;
    if ((!word || TAIL.test(low) || low.startsWith('yıl')) && (/^20[2-3]\d$/.test(last) || /^\d{1,2}\.\d{2}$/.test(last))) continue;
    if (aim.count != null && (sure || !known)) continue;
    sure = known;
    const before = aim.name.slice(0, m.index).toLocaleLowerCase('tr');
    const rate = RATE.exec(before);
    aim.done = readAmount(/(?:^|\s)(\d[\d.,]*) \/ $/.exec(before)?.[1] ?? '') ?? undefined;
    aim.count = count * (/bin|k/.test(times) ? 1e3 : times ? 1e6 : 1);
    aim.unit = unitOf(word);
    aim.each = rate ? SPAN[(rate[1] ?? rate[2]) as keyof typeof SPAN] : undefined;
  }
  return aim;
}
/** Hedefin sayısı. "Günde 20 sayfa" bitiş gününe kadar toplanır: 27 günde 540 sayfa */
export const totalOf = ({ count, each }: Aim, until: string | undefined, now: number): number | undefined => {
  const days = until ? Math.round((fromKey(until).getTime() - fromKey(dayKey(now)).getTime()) / 86400000) : 0;
  return count && each && days > each ? Math.round((count * days) / each) : count;
};

/** Kutuya geri yazılan gün: okuyucunun yine anlayacağı biçimde */
export const dayText = (key: string) => { const d = fromKey(key); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
/** Hedefin bitiş günü: "12 Ocak", "3 hafta sonra", "yarın"; eski gün.ay.yıl yazımı da okunur */
const endOf = (text: string, now: number, kept?: string): string | undefined => {
  // Dokunulmamış gün olduğu gibi kalır: günü geçmiş hedefin adı da değiştirilebilsin
  if (kept && text.trim() === dayText(kept)) return kept;
  const typed = readDate(text.trim());
  return typed ? dayKey(typed.getTime()) : dayOnly(text, now);
};
/** Kutuya yazılan sayı yuvarlanmaz: 2,25 yine 2,25'tir */
export const inBox = (v: number) => (Number.isInteger(v) ? amount(v) : String(v).replace('.', ','));

/** Hedefin kutularına elle yazılanlar. null: yazılmadı, cümle ya da kayıtlı hedef söyler ve onunla değişir. until boşsa “Günsüz” denmiştir */
export type Hand = { target: string | null; unit: string | null; count: string | null; until: string | null };
export const UNTOUCHED: Hand = { target: null, unit: null, count: null, until: null };
/** Kaydedilecek hedef: önce elle yazılan, sonra cümle, sonra kayıtlı hedef (old). off: cümle okunmaz. count okunamayan sayıda boştur */
export function aimOf(text: string, hand: Hand, now: number, old?: Pick<Goal, 'name' | 'target' | 'unit' | 'count' | 'until'>, off?: boolean): { name: string; target?: number; unit: string; count?: number; until?: string } {
  const is: Aim = off ? { name: text.trim(), unit: '' } : aimIn(text, now);
  const was = old && aimIn(old.name, now);
  // Kayıtlı hedefin adında eskiden beri duran sayı ve gün yeni değildir. Adının söylediğinden başka duran sayı da elle konmuştur, adı düzeltmek onu silmez
  const dated = !!is.until && is.until !== was?.until && hand.until !== '';
  const counted = is.count != null && (!was || (old!.target === was.count && (is.count !== was.count || is.unit !== was.unit)));
  const until = hand.until == null ? (dated ? is.until : old?.until) : endOf(hand.until, now, old?.until);
  return {
    name: dated ? is.name : text.trim(),
    target: hand.target == null ? (counted ? totalOf(is, until, now) : old?.target) : (readAmount(hand.target) ?? undefined),
    unit: (hand.unit ?? (counted ? is.unit : (old?.unit ?? ''))).trim(),
    count: hand.count == null ? (old?.count ?? is.done ?? 0) : hand.count.trim() ? (readAmount(hand.count) ?? undefined) : 0,
    until,
  };
}
/** Cümleye yeni giren sayı, birim ya da gün elle yazılanın yerine geçer. Kayıtlı hedefte (saved) adının söylediğinden başka duran sayı kalır */
export function fresher(hand: Hand, before: string, after: string, now: number, saved?: boolean): Hand {
  const [was, is] = [aimIn(before, now), aimIn(after, now)];
  const fixed = saved && hand.target != null && readAmount(hand.target) !== was.count;
  const counted = !fixed && is.count != null && (is.count !== was.count || is.unit !== was.unit);
  return { ...hand, target: counted ? null : hand.target, unit: counted && is.unit ? null : hand.unit, until: is.until && is.until !== was.until ? null : hand.until };
}
/** Kutulara yazılanlarıyla birlikte yazıya dökülen hedef: “Kitap oku, 5 / 12 kitap, 30 Haziran 2027”, altında konuları */
export function goalText(text: string, hand: Hand, aim: ReturnType<typeof aimOf>, topics: string): string {
  const typed = [hand.count, hand.target, hand.unit].some(x => x?.trim());
  if (!typed && !hand.until?.trim() && !topics.trim()) return text;
  const number = typed ? `${[hand.count?.trim(), hand.target?.trim() || (aim.target ? inBox(aim.target) : '')].filter(Boolean).join(' / ')} ${aim.unit}`.trim() : '';
  return [[text.trim(), number, hand.until?.trim()].filter(Boolean).join(', '), topics].filter(x => x.trim()).join('\n');
}
