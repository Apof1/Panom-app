import { PermissionsAndroid, Platform } from 'react-native';

import Panom from '../../modules/panom-yerel';
import { timeOn, workday } from './plan';
import { dayKey, fromKey, readState, update, type State, type Todo } from './store';

const RULES = { gun: 'FREQ=DAILY', haftaici: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', hafta: 'FREQ=WEEKLY', ay: 'FREQ=MONTHLY' };
/** Tarihli işin takvimdeki karşılığı. Saatsiz iş tüm gündür, saatli iş bir saat sürer. rule: takvimin tekrar kuralı (RRULE) */
export function entryOf(t: Todo) {
  const first = (t.repeat && t.start) || t.day!;
  // Takvim ilk günü kurala bakmadan gösterir
  const day = t.repeat === 'haftaici' ? workday(first) : first;
  const d = fromKey(day);
  return {
    title: t.text,
    begin: t.time ? timeOn(day, t.time) : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()),
    allDay: !t.time,
    // Ayın 31'i her ayda yok, Panom'da o ay son güne düşer. shortcut: ayın 29'u ve 30'u takvimde şubatı atlar, fark edilirse BYSETPOS'a geç
    rule: t.repeat ? RULES[t.repeat] + (t.repeat === 'ay' && d.getDate() === 31 ? ';BYMONTHDAY=-1' : '') : null,
  };
}
/** Takvimde yapılacaklar: yazılacak işler, silinecek kayıtlar. Geçmiş ve bitmiş işler sonradan yazılmaz */
export function workOf(s: State, now: number) {
  const { on, made } = s.calendar;
  const due = on ? s.todos.filter(t => t.day) : [];
  const ids = new Set(due.map(t => t.id));
  const today = dayKey(now);
  return {
    save: due.filter(t => (made[t.id] ? made[t.id].was !== JSON.stringify(entryOf(t)) : !t.done && (t.repeat || t.day! >= today))),
    drop: Object.keys(made).filter(id => !ids.has(Number(id))),
  };
}

const RIGHTS = ['android.permission.READ_CALENDAR', 'android.permission.WRITE_CALENDAR'] as const;
/** Takvime yazma izni var mı; ask: yoksa sorar */
export async function mayWrite(ask: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if ((await Promise.all(RIGHTS.map(r => PermissionsAndroid.check(r)))).every(Boolean)) return true;
  if (!ask) return false;
  const got = await PermissionsAndroid.requestMultiple([...RIGHTS]);
  return RIGHTS.every(r => got[r] === 'granted');
}

const put = (id: string, entry: State['calendar']['made'][string] | null) =>
  update(s => {
    const { [id]: _, ...made } = s.calendar.made;
    return { ...s, calendar: { ...s.calendar, made: entry ? { ...made, [id]: entry } : made } };
  });

let busy = false;
let again = false;
/** Tarihli işleri telefonun takvimiyle eşler. ask: izin yoksa sorulabilir; verilmezse eşleme kapanır, Ayarlar'dan yine açılır */
export async function syncCalendar(ask: boolean, phone = Panom): Promise<void> {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  try {
    do {
      again = false;
      const s = await readState();
      const { save, drop } = workOf(s, Date.now());
      if ((!save.length && !drop.length) || !phone?.saveEvent || !phone.dropEvent || !phone.calendars) continue;
      if (!(await mayWrite(ask))) {
        if (ask) await update(x => ({ ...x, calendar: { ...x.calendar, on: false } }));
        return;
      }
      for (const id of drop) {
        await phone.dropEvent(s.calendar.made[id].id);
        await put(id, null);
      }
      const all = save.length ? await phone.calendars() : null;
      const home = all?.find(c => c.id === s.calendar.id) ?? all?.[0];
      if (!home) continue;
      for (const t of save) {
        const entry = entryOf(t);
        const id = await phone.saveEvent(s.calendar.made[t.id]?.id ?? null, home.id, entry.title, entry.begin, entry.allDay, entry.rule);
        await put(String(t.id), { id, was: JSON.stringify(entry) });
      }
    } while (again);
  } finally {
    busy = false;
  }
}
