import { typeIn, unread, type Box, type Heard, type readBox } from './anla';
import { REPEATS, dayNames, firstDay, readDate, readTime, writeDate } from './plan';
import { openText, wrapText } from './sar';
import { addTodos, dayKey, type State } from './store';

/** + kutusunda ve Bugün'ün satırında cümle ve ona ait seçimler: elle seçilen gün, saat, tekrar (hand), istenmeyen okunuşlar (no), “Yazdığım gibi kalsın” (off), zil (ring; seçilmediyse çalar). of: seçimlerin yapıldığı cümle */
export type Said = Pick<Box, 'text' | 'hand' | 'no' | 'off'> & { of?: string; ring?: boolean };
export const NEW: Said = { text: '', hand: {}, no: [] };

/** Kutunun adresi: panom://ekle?tur=is&gun=2027-01-12 */
export type Address = { tur?: string; id?: string; gun?: string; metin?: string; cins?: string };
/** Bozuk adres kutuyu düşürmesin: iki kez yazılanın ilki alınır, gün olmayan gün yok sayılır */
export function addressOf(raw: Record<string, string | string[] | undefined>): Address {
  const [tur, id, gun, metin, cins] = ['tur', 'id', 'gun', 'metin', 'cins'].map(k => [raw[k]].flat()[0]);
  const day = readDate(writeDate(gun ?? ''));
  return { tur, id, gun: day ? dayKey(day.getTime()) : undefined, metin: metin == null ? undefined : openText(metin), cins };
}

/** Adrese geri yazılacak hâli */
export const paramsOf = (a: Address): Address => ({ ...a, metin: a.metin == null ? undefined : wrapText(a.metin) });

/** Seçimlerin yapıldığı cümle sürüyorsa şimdiki hâli, bambaşka bir cümle geldiyse boş. Sözlerinin yarısı duruyorsa sürüyordur; eklenen, silinen, düzeltilen harf sözü değiştirmez, rakam değiştirir */
function follow(of: string, text: string): string | undefined {
  const [was, is] = [of, text].map(v => v.slice(0, 300).toLocaleLowerCase('tr').split(/[\s,;:.!?]+/).filter(Boolean));
  const same = (a: string, b: string) => {
    if (b.startsWith(a) || (b === is.at(-1) && a.startsWith(b))) return true;
    let [head, tail] = [0, 0];
    while (a[head] && a[head] === b[head]) head++;
    while (tail < Math.min(a.length, b.length) - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
    return !/\d/.test(a + b) && head + tail >= 0.6 * Math.max(a.length, b.length);
  };
  // Yeni cümlenin her sözü bir kez sayılır: listede on kez geçen "5 km" başka bir cümleyi aynı göstermesin
  const free = [...is];
  const kept = was.filter(a => {
    const i = free.findIndex(b => same(a, b));
    return i >= 0 && free.splice(i, 1).length;
  }).length;
  // Uzayan ve düzeltilen cümle bütünüyle o cümledir; kısalanda silinen sözler de sayılır
  if (kept === was.length && text.length >= of.length) return text;
  return kept * 2 > was.length || kept * 4 >= was.length + is.length ? of : undefined;
}

/** Yazı değişti. Kutu boşalınca ya da yerine bambaşka bir cümle gelince seçimler baştan başlar. Kayıtlı işte (old) elle seçilen gün, saat ve zil cümlenin değil işindir, adı değişse de kalır */
export function retype(said: Said, job: Pick<Box, 'base' | 'old'>, text: string, now: number): Said {
  const of = said.of == null ? undefined : follow(said.of, text);
  const from: Said = of == null && said.of != null ? { ...NEW, text: said.text, ...(job.old == null ? null : { hand: said.hand, ring: said.ring }) } : said;
  return { ...from, text, hand: typeIn({ ...from, ...job }, text, now).hand, of };
}

/** Seçilenleriyle birlikte yazıya dökülen iş, her işe bir satır: “26 Aralık Cumartesi, 21:00: Toplantı” */
export const jobText = (h: Heard): string =>
  (h.jobs ?? [h]).map(x => {
    const when = [x.day && dayNames([x.day, ...(x.more ?? [])], ''), x.time && (readTime(x.time) ?? x.time), x.repeat && REPEATS.find(r => r.id === x.repeat)!.name.toLocaleLowerCase('tr')].filter(Boolean).join(', ');
    return when ? `${when}: ${x.text}` : x.text;
  }).join('\n');

/** Kutudan okunanlar */
type Read = ReturnType<typeof readBox>;
/** İşin nota ya da hedefe giden hâli: düğmelerden seçilen de yazıya dökülür, görünmeden gitmez */
export const wholeOf = ({ text, hand, no }: Said, { found, plan }: Read): string =>
  !text.trim() || !(no.length || Object.values(hand).some(x => x?.length)) ? text : found ? jobText(found) + unread(text) : jobText({ ...plan, text: text.trim(), repeat: plan.repeat || undefined });
/** Kutudaki saat, saat değilse söylenecek olan */
export const badTime = (time: string): string => (time && !readTime(time) ? 'Saati 09:30 gibi yaz' : '');
/** İşin konacağı gün. Saatli ya da tekrarlı işin günü olmalı: seçilmediyse saati geçmemiş ilk gündür */
export const jobDay = ({ day, time, repeat }: Pick<Heard, 'day' | 'time'> & { repeat?: Heard['repeat'] | '' }, now: number): string | undefined => {
  const clock = time ? readTime(time) : null;
  return day || (clock || repeat ? firstDay(now, clock, repeat || '') : undefined);
};
/** Kutunun ekleyeceği işler; “12 ocak fizik, 13 ocak devre” ikidir. ring: saati olan hatırlatılsın */
export const jobsOf = (text: string, { found, plan }: Read, ring: boolean, now: number) =>
  (found?.jobs ?? [{ ...plan, text: found?.text ?? text.trim() }]).map(x => {
    const clock = (x.time && readTime(x.time)) || undefined;
    return { name: x.text, days: [jobDay(x, now), ...(x.more ?? [])], part: { time: clock, repeat: x.repeat || undefined, remind: (!!clock && ring) || undefined } };
  });
export const addJobs = (jobs: ReturnType<typeof jobsOf>) => (s: State): State => jobs.reduce((x, { name, days, part }) => addTodos(name, days, part)(x), s);
/** Yarım satırın telefonda saklanan yazısı: düğmelerden seçilen gün, saat ve tekrar da içindedir, yeniden okununca aynı işleri söyler. İki güne yazılan iş iki iş olarak yazılır */
export const draftOf = (said: Said, read: Read, now: number): string =>
  wholeOf(said, read) === said.text ? said.text : jobsOf(said.text, read, true, now).flatMap(({ name, days, part }) => days.map(day => jobText({ text: name, day, time: part.time, repeat: part.repeat }))).join(', ') + (read.found ? unread(said.text) : '');
