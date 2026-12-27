import { addDays } from './plan';
import { dayKey, fromKey, type Goal, type State, type Step, type Todo } from './store';

/**
 * Hedefin konuları: yapıştırılan yazıdan liste ve her güne düşen pay. Plan saklanmaz, kalanlardan her bakışta yeniden hesaplanır:
 * kaçan gün gecikmez, kalan günlere yayılır; fazladan biten sonraki günleri hafifletir. Sınavdan önceki son günler tekrara boş kalır.
 */

// ---- Yapıştırılan yazı
/** En çok bu kadar konu, birinin en çok bu kadar harfi alınır */
const [MOST, LONG] = [400, 160];
export const MOST_TOPICS = MOST;
const HEAD = /^(?:[-–—−*+~>·•‣⁃∙⋅\u2190-\u21FF\u25A0-\u27BF\u2B00-\u2BFF\uF000-\uF0FF\uFE0F\u200D]|[\uD83C-\uD83E][\uDC00-\uDFFF]|\[[ xX]?\]|\d\uFE0F?\u20E3|o(?= [A-ZÇĞİÖŞÜ])|[a-zçğıöşü]\)|\s)+/;
/** 1. 2) 3- 4: (5) 1.1 II. */
const COUNT = /^\(?(?:\d{1,3}(?:\.\d{1,3})*|[IVX]{1,5}(?=[.)]))(?:\s*[.):\-–—]+\s*|\s+)(?=\S)/;
/** WhatsApp'tan kopyalanan mesajın başı: "[24.12 19:05] Ahmet: ", "24.12.2026 19:05 - Ahmet: " */
const STAMP = /^(?:\[[^\]]*\d:\d\d[^\]]*\]|\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}:\d\d -) ?[^:]{1,40}: /;
/** Bir dilin harfi: yalnız sayı, nokta ve çizgiden konu olmaz */
const WORD = /[a-z\u00C0-\u024F\u0370-\u1FFF\u2E80-\uD7FF\uF900-\uFAFF]/i;
const keyOf = (v: string) => v.toLocaleLowerCase('tr').replace(/\s+/g, ' ');

/** Tek satıra yapışmış liste: aradaki maddelerden, sırayla giden sayılardan ya da en az üç parçaysa virgülden bölünür */
function unglue(line: string): string[] {
  if ((line.match(/[•▪●◦\uF0B7\uF0A7]/g)?.length ?? 0) > 1) return line.split(/(?=[•▪●◦\uF0B7\uF0A7])/);
  const parts = line.split(/\s(?=\d{1,2}[.)]\s)/);
  if (parts.length > 1 && parts.every((x, i) => i === 0 || parseInt(x) === parseInt(parts[0]) + i)) return parts;
  const list = line.split(/[;,]\s+/);
  return list.length > 2 ? list : [line];
}

/**
 * Yapıştırılan her satır bir konu: sayılar, maddeler, işaret kutuları, WhatsApp başlıkları, sayfa numaraları ayıklanır, PDF'in böldüğü satır birleşir.
 * known: listede duran konular; onlara dokunulmaz, kutuyu açıp kaydetmek listeyi değiştirmez.
 */
export const stepsOf = (raw: string, known: string[] = []): string[] => readSteps(raw, known).slice(0, MOST);
/** Sınırı aşan kaç konu dışarıda kaldı: kaydetmeden önce söylenir */
export const leftOut = (raw: string, known: string[] = []): number => Math.max(0, readSteps(raw, known).length - MOST);
function readSteps(raw: string, known: string[]): string[] {
  const kept = new Set(known);
  const text = raw.normalize('NFC').replace(/\uFB01/g, 'fi').replace(/\uFB02/g, 'fl').replace(/[\u00AD\u200B\u200E\u200F\u2060\uFEFF]/g, '');
  const filled = text.split(/[\r\n\u2028\u2029\v\f]+/).filter(x => x.trim());
  const lines = filled.length === 1 && !kept.has(filled[0].trim()) ? unglue(filled[0].trim()) : text.split(/\r\n?|[\n\u2028\u2029\v\f]/);
  /** mark: başında sayı ya da madde var; count: sayının boyu */
  const rows = lines.map(line => {
    const whole = line.trim();
    if (kept.has(whole)) return { text: whole, mark: true, count: 0, solid: true };
    // Hiçbir konu bu kadar uzun değildir, düzenli ifadeler binlerce noktada takılmasın
    const said = line.slice(0, 600).replace(/\t\d{1,3}\s*$/, '').replace(/\s+/g, ' ').trim().replace(STAMP, '').replace(/^([*_~])(\S.*\S|\S)\1$/, '$2');
    const bare = said.replace(HEAD, '').replace(/^(?:[.,;:…]+\s)+/, '').replace(/\s*(?:[.…]\s?){3,}\d{0,3}$|\s+…\s*\d{1,3}$/, '').replace(/[\s,;]+$/, '');
    const count = bare.match(COUNT)?.[0].length ?? 0;
    return { text: WORD.test(bare) ? bare : '', mark: count > 0 || HEAD.test(said), count, solid: false };
  });
  const full = rows.filter(r => r.text);
  const listed = full.filter(r => r.mark).length > full.length / 2;
  /** Yazının eni: PDF satırı ancak sıradaki sözcük sığmayınca böler */
  const wide = full.reduce((most, r) => Math.max(most, r.text.length), 0);
  const items: typeof rows = [];
  rows.forEach((r, i) => {
    if (!r.text) return;
    const last = rows[i - 1]?.text ? items.at(-1) : undefined;
    // Listede dolu satırın altındaki başı boş satır onun devamıdır; listesiz yazıda ancak uzun bir satırın ardından küçük harfle başlıyorsa
    const before = rows[i - 1]?.text.length ?? 0;
    const goes = last && !r.solid && !last.solid && !r.mark && (listed ? last.mark && before >= 24 && before + 1 + r.text.search(/\s|$/) > wide : last.text.length >= 40 && /^[A-ZÇĞİÖŞÜ\d]/.test(last.text) && /^[a-zçğıöşü(]/.test(r.text));
    if (goes) last.text = /[a-zçğıöşü]-$/.test(last.text) && /^[a-zçğıöşü]/.test(r.text) ? last.text.slice(0, -1) + r.text : `${last.text} ${r.text}`;
    else items.push({ ...r });
  });
  // "Vize konuları:" konu değildir
  const topics = items.length > 1 ? items.filter(r => r.solid || !r.text.endsWith(':')) : items;
  // Ardında nokta ya da parantez olmayan sayı ("555 zamanlayıcı", "2.4 GHz anten") ancak birden başlayıp sırayla gidiyorsa sıradır
  const counts = topics.filter(r => r.count).map(r => parseInt(r.text.replace('(', '')));
  if (!counts.every((x, i) => (i ? x === counts[i - 1] || x === counts[i - 1] + 1 : x === 1))) for (const r of topics) if (!/[.):\-–—]\s*$/.test(r.text.slice(0, r.count))) r.count = 0;
  const free = topics.filter(r => !r.solid);
  // Satırların çoğu numaralıysa numara sıra içindir ve atılır. Atılınca başka satırla aynı kalan konuyu numarası ayırır ("2. ünite", "3. Newton yasası"), orada durur
  const numbered = free.filter(r => r.count).length > free.length / 2;
  const plain = (r: (typeof rows)[number]) => (numbered ? r.text.slice(r.count) : r.text);
  const twins = new Map<string, Set<string>>();
  for (const r of topics) twins.set(keyOf(plain(r)), (twins.get(keyOf(plain(r))) ?? new Set()).add(keyOf(r.text)));
  const seen = new Set<string>();
  return topics
    .map(r => (twins.get(keyOf(plain(r)))!.size > 1 ? r.text : plain(r)))
    // Sözcüğün ortasından kesilmez, tek sözcük satır boyuysa kesilir
    .map(x => (x.length > LONG ? `${x.slice(0, LONG - 1).match(/^.{80,}(?=\s)/)?.[0] ?? x.slice(0, LONG - 1)}…` : x))
    .filter(x => WORD.test(x) && !seen.has(keyOf(x)) && !!seen.add(keyOf(x)));
}

/** İki yazı arasında kaç harf değişmiş; most'u geçince saymayı bırakır */
function apart(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (next[j] < least) least = next[j];
    }
    // Bütün satır sınırı aştıysa gerisi de aşar: bambaşka bir liste yapıştırılınca her harf sayılmasın
    if (least > most) return most + 1;
    row = next;
  }
  return row[b.length];
}
const letters = (key: string) => [...key].sort().join('');
const sameEnd = (a: string, b: string, n: number) => a.slice(0, n) === b.slice(0, n) || a.slice(-n) === b.slice(-n);
/**
 * Yazılan listenin hedefteki karşılığı. Biten konu önce yazısından tanınır; yazımı düzeltilen konu, eşi kalmamış eski konulardan
 * kendisine en çok benzeyenin (birkaç harf fark, eşitlikte en yakın sıradaki) bitişini alır. Gerçekten yeni konu bitmiş sayılmaz
 */
export function withSteps(texts: string[], old: Step[] = []): Pick<Goal, 'steps' | 'target' | 'count'> {
  const did = new Map(old.map(x => [keyOf(x.text), x.did]));
  const fresh = new Set(texts.map(keyOf));
  /** Yeni listede yazısı kalmamış, bitmiş eski konular */
  const lost = old.map((x, at) => ({ key: keyOf(x.text), digits: x.text.replace(/\D/g, ''), did: x.did, at })).filter(x => x.did && !fresh.has(x.key));
  const steps = texts.map((text, at): Step => {
    const key = keyOf(text);
    let day = did.get(key);
    if (!did.has(key)) {
      const digits = text.replace(/\D/g, '');
      let best = -1;
      let gap = Infinity;
      lost.forEach((x, i) => {
        // Sayısı değişen (“Ünite 2”, “Ünite 5”) başka konudur
        if (digits !== x.digits) return;
        // Düzeltilen konu yerinden pek oynamaz, başı ya da sonu da aynı kalır: uzun listede her satır her satırla ölçülmesin
        if (Math.abs(x.at - at) > 40 || (!sameEnd(key, x.key, 3) && (key[0] !== x.key[0] || key.slice(-1) !== x.key.slice(-1)))) return;
        const most = Math.max(2, Math.floor(Math.max(key.length, x.key.length) * 0.3));
        const far = apart(key, x.key, most);
        // Bütün harfleri değişen kısa ad aynı konu değildir
        if (far > most || far >= Math.min(key.length, x.key.length)) return;
        // Başı da sonu da değişmişse yalnız tek harf ya da yer değiştiren harfler (“Knou1”, “Konu1”) düzeltmedir
        if (far > 1 && !sameEnd(key, x.key, 3) && letters(key) !== letters(x.key)) return;
        const score = far * 1000 + Math.abs(x.at - at);
        if (score < gap) [best, gap] = [i, score];
      });
      if (best >= 0) day = lost.splice(best, 1)[0].did;
    }
    return day ? { text, did: day } : { text };
  });
  return { steps, target: steps.length, count: steps.filter(x => x.did).length };
}

// ---- Günlük pay
/** Sınavdan önce tekrara en az bu kadar gün kalsın: on iki güne üç, dört güne bir, son güne hiç */
const review = (days: number) => Math.min(3, Math.floor(days / 4));
/**
 * Güne düşen konu. days: sınava kaç gün var (0 bugün), idle: en son konu kaç gün önce bitti, pace: bir günde en çok kaç konu bitirdi.
 * Konu azsa aralıklı gelir, çoksa günde birkaç tane. Tekrar günleri tempo elverdikçe üçte kalır, geride kalınca onlar da konuya açılır
 */
export function share(left: number, days: number, idle = Infinity, pace = 0): number {
  if (left <= 0 || days <= 0) return 0;
  const most = Math.max(pace, Math.ceil(left / (days - review(days))));
  const study = days - [3, 2, 1, 0].find(free => free < days && Math.ceil(left / (days - free)) <= most)!;
  return left >= study ? Math.ceil(left / study) : Number(idle >= Math.floor(study / left));
}
/** Kaç gün sonra */
export const between = (from: string, to: string) => Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86400000);

export type Study = { goal: Goal; steps: Step[] };
export type Topic = { goal: Goal; step: Step };
/** Günlere düşen konular, sınavı yakın olan önce. Bugününkinde bugün bitenler de durur, sayısı işaretledikçe değişmez */
export function studyDays(goals: Goal[], today: string): Map<string, Study[]> {
  const plan = new Map<string, Study[]>();
  for (const goal of goals.filter(g => g.until && g.steps?.length).sort((a, b) => a.until!.localeCompare(b.until!))) {
    const steps = goal.steps!;
    const queue = steps.filter(x => !x.did);
    const before = steps.flatMap(x => (x.did && x.did < today ? x.did : [])).sort();
    let idle = before.length ? between(before.at(-1)!, today) : Infinity;
    let pace = Math.max(0, ...before.map(day => before.filter(x => x === day).length));
    const days = between(today, goal.until!);
    for (let i = 0; i < days && (queue.length || !i); i++) {
      const done = i ? [] : steps.filter(x => x.did === today);
      const mine = new Set([...done, ...queue.splice(0, Math.max(0, share(queue.length + done.length, days - i, idle, pace) - done.length))]);
      if (mine.size) plan.set(addDays(today, i), [...(plan.get(addDays(today, i)) ?? []), { goal, steps: steps.filter(x => mine.has(x)) }]);
      idle = mine.size ? 1 : idle + 1;
      pace = Math.max(pace, mine.size);
    }
  }
  return plan;
}
/** Bugünün payı */
export const studyOf = (s: State, now: number): Study[] => studyDays(s.goals, dayKey(now)).get(dayKey(now)) ?? [];
/** Bugün sıradaki konu */
export const nextStep = (s: State, now: number): Topic | undefined => studyOf(s, now).flatMap(({ goal, steps }) => steps.filter(x => !x.did).map(step => ({ goal, step })))[0];
/** Yaklaşan: ileri tarihli açık işler ve bugün satırı olmayan sınavlar, günü yakın olan önce */
export function comingUp(s: State, now: number): { todo?: Todo; goal?: Goal }[] {
  const today = dayKey(now);
  const here = studyOf(s, now).map(x => x.goal.id);
  return [
    ...s.todos.filter(t => !t.done && t.day && t.day > today).map(todo => ({ at: `${todo.day} ${todo.time ?? '99'}`, todo })),
    ...s.goals.filter(g => g.steps && g.until && g.until > today && !here.includes(g.id)).map(goal => ({ at: goal.until!, goal })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}
/** Odak uçuşuna yazılabilecek konular, her hedeften sıradaki: bugün payı olan, sonra günü yakın olan önce */
export function nextTopics(s: State, now: number): Topic[] {
  const due = studyOf(s, now).filter(x => x.steps.some(y => !y.did)).map(x => x.goal.id);
  const rank = (g: Goal) => `${due.includes(g.id) ? 0 : 1}${g.until ?? '9'}`;
  return s.goals
    .filter(g => !g.until || g.until >= dayKey(now))
    .sort((a, b) => rank(a).localeCompare(rank(b)))
    .flatMap(goal => goal.steps?.filter(x => !x.did).slice(0, 1).map(step => ({ goal, step })) ?? []);
}
/** Kalanların nasıl dağılacağı, bugün bitenler sayılmaz: "9 konu, günde 1. Son 3 gün tekrara kalır." */
export function planText(g: Pick<Goal, 'steps' | 'until'>, today: string): string {
  const open = g.steps!.filter(x => !x.did).length;
  const head = `${g.steps!.length} konu${open < g.steps!.length ? `, ${g.steps!.length - open} bitti` : ''}`;
  if (!g.until) return `${head}. Bitiş gününü yazınca her güne payı düşer.`;
  const plan = [...studyDays([g as Goal], today)].map(([day, [x]]) => ({ at: between(today, day), count: x.steps.filter(v => !v.did).length })).filter(x => x.count);
  if (open < 2 || !plan.length) return `${head}.`;
  const last = plan.at(-1)!.at;
  const most = Math.max(...plan.map(x => x.count));
  const every = Math.floor((last - plan[0].at) / (open - 1));
  const free = between(today, g.until) - 1 - last;
  return `${head}, ${most > 1 ? `günde ${most}` : every > 1 ? `${every} günde bir` : 'günde 1'}.${free > 0 ? ` Son ${free} gün tekrara kalır.` : ''}`;
}
