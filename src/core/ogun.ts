import { tornOn } from './bilet-is';
import { concertOf, nameOf } from './ders';
import { airOf, flownTime } from './defter';
import { spentIn, sumOf, tl } from './harcama';
import { dreamFrom, type Dream } from './ruya';
import { songOf } from './sarki';
import { moonAngle, moonName, moonSeen, sunTimes } from './sky';
import { dayKey, fromKey, type Mood, type Partner, type State } from './store';
import { tripOf } from './trips';
import { cityOf } from './ucus';

/**
 * "O gün": bir günden akılda kalanlar, durumda ne varsa ondan derlenir; yeni bir şey toplanmaz (yalnız havası ve kıyafeti, `diary`).
 * Her parça bir çıkartmadır; ağır olan büyük yapıştırılır. Hiçbir şey telefondan çıkmaz.
 */
export type Bit = {
  kind: 'bilet' | 'kart' | 'cizim' | 'sarki' | 'damga' | 'ucus' | 'ozel' | 'not' | 'is' | 'odak' | 'aliskanlik' | 'kalp' | 'su' | 'bolum' | 'saklambac' | 'mektup' | 'foto' | 'harcama';
  weight: number;
  title: string;
  line?: string;
  /** Kartın, çizimin ya da şarkının kimliği */
  id?: string;
};
/** when: once Panom'dan önce, var yaşanmış gün, ileri daha gelmedi. at: o günün göğüne bakılan an (gün batımına yakın). night: o gecenin göğü, ay görünüyorsa onun olduğu saat */
export type Memory = { key: string; when: 'once' | 'var' | 'ileri'; at: number; night: number; mood?: Mood; weather?: { code: number; hi: number; lo: number }; outfit?: string; rise?: number; set?: number; moon: number; moonName: string; bits: Bit[]; more: number };

/** En çok bu kadar çıkartma yapıştırılır */
export const MOST_BITS = 5;
const short = (text: string, most = 34) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);
const friendOf = (w: { with: Partner | null }) => w.with?.name ?? 'Arkadaşın';
/** Panom'la ilk gün: tarihli en eski kayıt */
export function bornOn(s: State, now: number): string {
  const keys = [...Object.keys(s.pet.moods), ...Object.keys(s.log), ...Object.keys(s.diary), ...s.pet.album.map(c => c.day), ...s.habits.flatMap(h => h.days.slice(0, 1)), ...s.todos.flatMap(t => (t.did ? [t.did] : []))];
  const times = [...s.flights.map(f => f.from), ...s.focus.stamps.map(x => x.at), ...[s.pair, ...s.olds].flatMap(w => w.items.map(x => x.at))].filter(at => at > 0);
  return [...keys, ...times.map(dayKey), dayKey(now)].filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort()[0];
}

export function memoryOf(s: State, key: string, now: number): Memory {
  const d = fromKey(key);
  const noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
  const on = (at: number) => dayKey(at) === key;
  const sun = sunTimes(noon, s.place.lat, s.place.lon);
  const today = dayKey(now);
  const when = key > today ? 'ileri' : key < bornOn(s, now) ? 'once' : 'var';
  const bits: Bit[] = [];
  const put = (kind: Bit['kind'], weight: number, title: string, line?: string, id?: string) => bits.push({ kind, weight, title, line, id });
  if (when === 'var') {
    for (const c of s.pet.album) {
      const trip = c.day === key ? tripOf(c.id) : undefined;
      if (trip) put('kart', 100, trip.title, trip.to, c.id);
    }
    if (s.pair.meet?.day === key) put('ozel', 98, 'Kavuşma günü', friendOf(s.pair));
    for (const w of s.waits) if (w.day === key) put('ozel', 96, w.name, w.place?.name);
    for (const c of s.countdowns) if (c.yearly ? c.date.slice(5) === key.slice(5) && key >= c.from : c.date === key) put('ozel', 95, c.name);
    // Önceki bağlantıların duvarı da o günlerindir. Daha açılmamış kutuda ne olduğu yazmaz
    const mail = [s.pair, ...s.olds].flatMap(w => w.items.filter(x => on(x.at) && (x.mine || (x.open ?? 0) <= now)).map(x => ({ ...x, who: friendOf(w) })));
    for (const x of mail.filter(x => x.what === 'cizim')) put('cizim', x.mine ? 60 : 90, x.mine ? 'Sen çizdin' : `${x.who} çizdi`, undefined, x.id);
    const flights = s.flights.filter(f => on(f.from));
    if (flights.length) {
      const wind = flights.map(f => f.wind).filter(v => v != null);
      put('ucus', 85, `${flights.length} uçuş, ${flownTime(airOf(flights))}`, [flights[0].place, wind.length ? `${Math.round(Math.max(...wind))} m/s` : ''].filter(Boolean).join(', '));
    }
    for (const x of mail.filter(x => x.what === 'sarki')) {
      const song = songOf(x.text);
      if (song) put('sarki', x.mine ? 55 : 80, short(song.title, 28), short(song.artist || (x.mine ? 'Sen yolladın' : x.who), 28), song.id);
    }
    for (const stamp of s.focus.stamps.filter(x => on(x.at)).slice(-2)) put('damga', 75, cityOf(stamp.to), 'Odak uçuşu', String(stamp.at));
    for (const x of mail.filter(x => x.what === 'not' && x.text)) put('not', x.mine ? 45 : 70, `“${short(x.text!, 60)}”`, x.mine ? 'Sen yazdın' : x.who);
    for (const c of s.capsules) if (c.date === key || c.made === key) put('ozel', c.date === key ? 60 : 30, c.date === key ? 'Kapsül açıldı' : 'Kapsül yazdın');
    // Konserin ve sınavın koçanı; bir de biten iş diye yazılmaz
    const torn = tornOn(s, key, now);
    for (const x of torn) put('bilet', concertOf(x.title) ? 102 : 78, concertOf(x.title)?.name ?? nameOf(x.title)[0], x.clock);
    // Biten işler ve sınav konuları; listeden çıkmış eskilerin adı kayıttadır (packDone)
    const all = [...(s.log[key]?.ad ?? []), ...[...s.todos.filter(t => t.done), ...s.goals.flatMap(g => g.steps ?? [])].filter(t => t.did === key).map(t => t.text)];
    const done = all.filter(x => !torn.some(t => t.title === x));
    const tasks = Math.max(all.length, s.log[key]?.is ?? 0) - (all.length - done.length);
    if (tasks > 0) put('is', 50 + Math.min(tasks, 5) * 4, done.length === 1 && tasks === 1 ? short(done[0]) : `${tasks} iş bitti`, done.length > 1 ? short(done.join(', '), 60) : done.length === 1 && tasks > 1 ? short(done[0]) : undefined);
    const minutes = s.log[key]?.odak ?? 0;
    if (minutes > 0) put('odak', 45, `${minutes} dk odak`);
    const habits = s.habits.filter(h => h.days.includes(key));
    if (habits.length) put('aliskanlik', 40, habits.length > 2 ? `${habits.length} alışkanlık` : short(habits.map(h => h.name).join(', ')), habits.length > 2 ? short(habits.map(h => h.name).join(', '), 60) : 'Alışkanlık');
    const photos = mail.filter(x => x.what === 'foto');
    if (photos.length) put('foto', 38, photos.length > 1 ? `${photos.length} fotoğraf` : 'Bir fotoğraf', photos[0].who);
    const hearts = mail.filter(x => x.what === 'kalp');
    if (hearts.length) put('kalp', 35, hearts.length > 1 ? `${hearts.length} kalp` : 'Bir kalp', hearts[0].who);
    if (s.pet.hide.day === key && s.pet.hide.how === 'buldun') put('saklambac', 35, `${s.pet.name} saklandı`, 'Buldun');
    const water = s.log[key]?.su ?? 0;
    if (water > 0) put('su', water >= s.water.goal ? 30 : 15, `${water} bardak su`, water >= s.water.goal ? 'Hedef tamam' : undefined);
    const episodes = s.log[key]?.bolum ?? 0;
    if (episodes > 0) put('bolum', 25, `${episodes} bölüm izledin`);
    const spent = sumOf(spentIn(s, key));
    if (spent > 0) put('harcama', 18, tl(spent), 'Harcama');
    if (s.letter.read === key) put('mektup', 20, 'Haftanın mektubu', s.pet.name);
  }
  bits.sort((a, b) => b.weight - a.weight);
  const day = s.diary[key];
  const angle = moonAngle(noon);
  return {
    key, when, mood: when === 'var' ? s.pet.moods[key] : undefined,
    // Gün batımından az önce: güneş alçak, renkler sıcak. Kutupta öğlen
    at: sun ? sun.set - 50 * 60000 : noon,
    // Sakin günün resmi gecedir: ayın ufkun üstünde olduğu ilk saat, yoksa yıldızlar
    night: [22.5, 21, 24.5, 28].map(h => noon + (h - 12) * 3600000).find(t => moonSeen(t, s.place.lat, s.place.lon).alt > 8) ?? noon + 10.5 * 3600000,
    weather: when === 'var' && day?.c != null && day.h != null && day.l != null ? { code: day.c, hi: day.h, lo: day.l } : undefined,
    outfit: when === 'var' ? day?.o : undefined,
    rise: sun?.rise, set: sun?.set, moon: angle, moonName: moonName(angle),
    bits: bits.slice(0, MOST_BITS), more: Math.max(0, bits.length - MOST_BITS),
  };
}
/** Uyuyan petin rüyası: günden akılda kalanların en güzeli (ruya.ts). Gece başladığı günündür, sabaha kadar biten günü görür. Uyuduğuna çağıran bakar */
export function dreamOf(s: State, now: number): Dream {
  const day = dayKey(now - 12 * 3600000);
  return dreamFrom(s.pet.kind, memoryOf(s, day, now).bits, day);
}
/** O günde gösterilecek bir şey var mı: "geçen yıl bugün" yalnız o zaman önerilir */
export const hasMemory = (m: Memory) => m.when === 'var' && (m.bits.length > 0 || !!m.mood);
