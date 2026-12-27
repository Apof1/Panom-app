import { daysOnly, understand, type Heard } from './anla';
import { readDate } from './plan';
import { dayKey, fromKey } from './store';
import { MONTHS } from './weather';

/** Geri sayımın satırından anlaşılan. day boşsa takvimden sorulur */
export type Awaited = { name: string; day?: string; yearly: boolean };

const PLAIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
/** Boyu değişmez: bulunan yer asıl yazıda da odur */
const plain = (v: string) => v.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => PLAIN[c]);
/** Kendiliğinden her yıl dönenler */
const YEARLY = /dogum ?gun|yil ?donum|yilbas/;
const EACH = /(?:^|\s)her (?:yil|sene)(?=\s|$)/;
/** 14 Mart 1985, 14.03.1985, 14/3, 29 şubatta */
const DATE = new RegExp(`(?:^|\\s)(\\d{1,2})(?:[./](\\d{1,2})|\\s*(${MONTHS.map(plain).join('|')}))(?:[./\\s]+(\\d{4}))?(?:['’]?[dt][ae])?(?=[\\s,]|$)`);

/** Ayın o gününün bundan sonraki ilk gelişi. 29 Şubat dört yılda bir gelir; olmayan gün boş döner */
const nextOf = (d: number, m: number, now: number): string | undefined =>
  Array.from({ length: 9 }, (_, i) => readDate(`${d}.${m}.${new Date(now).getFullYear() + i}`)).map(x => (x ? dayKey(x.getTime()) : '')).find(key => key >= dayKey(now));
const big = (v: string) => v.charAt(0).toLocaleUpperCase('tr') + v.slice(1);

/** “14 Mart’ta doğum günü”, “14.03.1985 doğum günüm”, “yılbaşı”, “her yıl 10 Kasım anma” */
export function awaited(typed: string, now: number): Awaited[] {
  const raw = typed.replace(/\s+/g, ' ').trim();
  const each = EACH.exec(plain(raw));
  const text = each ? `${raw.slice(0, each.index)} ${raw.slice(each.index + each[0].length)}`.replace(/\s+/g, ' ').trim() : raw;
  const low = plain(text);
  const every = !!each || YEARLY.test(low);
  const h = understand(text, now);
  const at = /,|;| ve /.test(low) ? null : DATE.exec(low);
  // Okuyucu geçmiş günü saymaz. Geri sayımda ise yalnız sıradaki gelişi olabilir: doğduğu yılla yazılan doğum günü, geçen ayki 29 Ekim, gelecek yıl olmayan 29 Şubat
  const day = at && (every || (!h.day && !at[4])) ? nextOf(Number(at[1]), at[2] ? Number(at[2]) : MONTHS.map(plain).indexOf(at[3]) + 1, now) : undefined;
  if (at && day) {
    const name = `${text.slice(0, at.index)} ${text.slice(at.index + at[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, '');
    return [{ name: name ? big(name) : nameOfDay(day), day, yearly: every }];
  }
  if (!h.day) {
    const only = low.includes('yilbas') ? [nextOf(1, 1, now)] : daysOnly(text, now);
    return (only.length ? only : [undefined]).map(day => ({ name: day && !YEARLY.test(low) ? nameOfDay(day) : big(text), day, yearly: every }));
  }
  return (h.jobs ?? [h]).flatMap(x => [x.day, ...(x.more ?? [])].map(day => ({ name: x.text, day, yearly: !!each || YEARLY.test(plain(x.text)) })));
}
/** Yalnız gün yazıldıysa adı da odur: “23 Nisan” */
const nameOfDay = (key: string) => `${fromKey(key).getDate()} ${MONTHS[fromKey(key).getMonth()]}`;

/** Satırın altında yazan. “her yıl” saatin yerinde okunur: “14 Mart Pazar, her yıl: Doğum günü” */
export const awaitedText = (list: Awaited[]): Heard => {
  const [first, ...rest] = list.map(x => ({ text: x.name, day: x.day, time: x.yearly ? 'her yıl' : undefined }));
  return rest.length ? { text: '', day: first.day, jobs: [first, ...rest] } : first;
};
