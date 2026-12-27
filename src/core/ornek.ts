import type { Event } from '../../modules/panom-yerel';
import { TICKET, agendaOf, ticketsOf } from './bilet-is';
import { TAG } from './etiket';
import { DEMO } from './ikimiz';
import { withSteps } from './konu';
import { BIRDS, birdsOf } from './kuslar';
import { BOARD } from './mangala';
import { PICTURES } from './ornek-resim';
import { SAMPLE } from './ortak';
import { SPOTIFY, type Live } from './panels';
import { lastsTo } from './pil-kaca';
import { addDays, timeOn } from './plan';
import { dayKey, type Habit, type SpendKind, type State } from './store';
import { AHEAD, marksOf } from './ufukta';
import { HOUR, clockOf } from './weather';

/** Vitrindeki örnek: widget'ın kendi kaydı yerine geçen durum ve telefondan okunanlar. at: başka bir günden bakılacaksa */
export type Sample = { s: State; live: Live; at?: number };

const PROGRAM = [['Devre Analizi', 'B204', '09:30', '11:20'], ['Lineer Cebir', 'A101', '11:30', '13:20'], ['Fizik II', 'Amfi 2', '14:00', '15:50'], ['Programlama', 'Lab 3', '16:00', '17:50']];
const LISTS = [['Gece yolu', PICTURES.neon], ['Kahve vakti', PICTURES.kitap], ['Açık deniz', PICTURES.deniz], ['Uzay çağı', PICTURES.uzay]];
const TOPICS = ['Elektrik alan', 'Gauss yasası', 'Potansiyel', 'Sığa', 'Akım', 'Manyetik alan', 'Faraday yasası', 'Dalgalar', 'Işık'];
const TOP = [['Gülümse', 'Sezen Aksu'], ['Cambaz', 'Mor ve Ötesi'], ['Islak Islak', 'Cem Karaca'], ['Köprüaltı', 'Duman'], ['Gesi Bağları', 'Barış Manço']];

/** Kaç gün önce, neye, kaç TL */
const SPENT: [back: number, kind: SpendKind, sum: number][] = [[15, 'diger', 900], [12, 'market', 1860], [8, 'yemek', 620], [5, 'eglence', 450], [3, 'market', 1240], [0, 'ulasim', 70], [0, 'yemek', 185]];

/** show: bilette akşama bir konser vardır */
const eventsOf = (today: string, show: boolean): Event[] => {
  const event = (add: number, time: string, title: string, color: string): Event => ({ id: '', title, begin: timeOn(addDays(today, add), time), end: timeOn(addDays(today, add), time) + HOUR, allDay: false, color });
  // Günün hangi saatinde bakılırsa bakılsın önünde bir şey vardır
  return [...(show ? [event(0, '21:00', 'Piksel ve Minderler konseri', '#FFD58A')] : [event(0, '12:30', 'Öğle yemeği', '#A9C99A'), event(0, '16:20', 'Diş randevusu', '#C3DEDF'), event(0, '20:00', 'Halı saha', '#FFD58A')]), event(1, '10:30', 'Sahilde kahvaltı', '#F2A08A'), event(1, '19:30', 'Sinema gecesi', '#A9C99A'), event(3, '18:00', 'Gitar dersi', '#FFD58A')];
};
/** did: i gün önce yapıldı mı */
const habitOf = (today: string, id: number, name: string, did: (i: number) => boolean): Habit => ({ id, name, days: Array.from({ length: 150 }, (_, i) => i).filter(did).map(i => addDays(today, -i)) });
const habitsOf = (today: string) => [habitOf(today, 1, 'Kitap', i => i > 0 && (i < 12 || i % 4 > 0)), habitOf(today, 2, 'Yürüyüş', i => i < 5 || i % 3 > 0), habitOf(today, 3, 'Gitar', i => i > 0 && (i < 24 || i % 7 > 1))];

/**
 * Vitrinde kendi kaydı daha boş olan widget'ın örneği; kaydı varsa null. Yalnızca çizilir: kayda, ana ekrana, takvime ve
 * karşıya giden hiçbir yol bu dosyayı kullanmaz (npm test bakar).
 */
export function sampleOf(name: string, s: State, live: Live, now: number): Sample | null {
  const look = s.skins[name]?.look ?? 0;
  const today = dayKey(now);
  const pair = s.pair.stage === 'bagli' ? s.pair : DEMO;
  const give = (part: Partial<State>, more: Live = {}): Sample => ({ s: { ...s, ...part }, live: { ...live, ...more } });
  switch (name) {
    case 'NotlarWidget': {
      // Yalnız notları ya da yalnız işleri gösteren görünümde ötekinin dolu olması bir şey değiştirmez
      if ((look !== 2 && s.notes.length) || (look !== 1 && s.todos.length)) return null;
      const soon = Math.ceil(now / HOUR + 1) * HOUR + HOUR / 2;
      const todos = ['Kargoyu al', 'Süt ve ekmek', 'Kitabı geri götür', 'Çiçekleri sula'].map((text, i) => ({ id: i, text, done: i === 3, time: !i && dayKey(soon) === today ? clockOf(soon) : undefined }));
      return give({ notes: [{ id: 1, text: 'Hafta sonu için: termos, battaniye, kart oyunu' }, { id: 2, text: 'Film önerileri' }], todos, at: 0 });
    }
    case 'AjandaWidget':
      // Panom'un kendi işleriyle de dolar
      return (look === TICKET ? ticketsOf(s, live.events ?? [], now) : agendaOf(s, live.events, now).list).length ? null : give({}, { events: eventsOf(today, look === TICKET) });
    case 'UfukWidget':
      // Yılbaşı tabelası ve mektup herkeste vardır; tepeler kendi işiyle dolar
      return look !== AHEAD || marksOf(s, now, live.events).some(m => m.event) ? null : give({ todos: [['Fizik sınavı', 5, '10:00'], ['Olasılık sınavı', 9, '13:30'], ['Drone uçuşu', 1, '15:00']].map(([text, add, time], id) => ({ id, text: String(text), done: false, day: addDays(today, Number(add)), time: String(time) })) }, { events: eventsOf(today, true) });
    case 'DersWidget':
      // Sıradaki dersin örneği çizimin içindedir, geri sayar
      return s.lessons.length ? null : give(look ? { lessons: [1, 2, 3, 4, 5, 6, 7].flatMap(day => PROGRAM.map(([lesson, room, from, to], i) => ({ id: day * 10 + i, name: lesson, room, day, from, to }))) } : {});
    case 'GeriSayimWidget':
      return s.countdowns.length ? null : give({ countdowns: [{ id: 1, name: 'Yaz tatili', date: addDays(today, 42), yearly: false, from: addDays(today, -60) }], countdown: 0 });
    case 'SuWidget':
      return s.water.day ? null : give({ water: { ...s.water, day: today, count: 5 } });
    case 'AliskanlikWidget':
      return s.habits.length ? null : give({ habits: habitsOf(today), habit: 0 });
    case 'YildizWidget': {
      // Ayın başında göğün yarısı boştur: örnek ayın sonuna doğru bakar
      const at = new Date(now).getDate() < 24 ? new Date(now).setDate(24) : now;
      return s.habits.length ? null : { ...give({ habits: habitsOf(dayKey(at)), habit: 0 }), at };
    }
    case 'HarcamaWidget': {
      // Ayın ilk günlerinde de dolu görünsün: geçen aya düşenler bugüne sayılır
      const dayOf = (back: number) => (addDays(today, -back).startsWith(today.slice(0, 7)) ? addDays(today, -back) : today);
      return s.spends.length ? null : give({ spends: SPENT.map(([back, kind, sum], id) => ({ id, day: dayOf(back), kind, sum })) });
    }
    case 'HedefWidget':
      // Zirve sınavın görünümüdür: her biten konuda pet biraz daha yükselir
      if (look === 2 && !s.goals.length) return give({ goals: [{ id: 1, name: 'Fizik II sınavı', unit: 'konu', until: addDays(today, 12), ...withSteps(TOPICS, TOPICS.slice(0, 5).map(text => ({ text, did: today }))) }], goal: 0 });
      return s.goals.length ? null : give({ goals: [{ id: 1, name: '12 kitap oku', target: 12, unit: 'kitap', count: 7 }, { id: 2, name: 'Bisiklet', target: 40000, unit: 'TL', count: 26500 }, { id: 3, name: '100 km koş', target: 100, unit: 'km', count: 64 }], goal: 0 });
    case 'DevreWidget': {
      // Sulanınca yükselen, gün boyu azalan nem
      const past = Array.from({ length: 40 }, (_, i): [number, number] => [now - (39 - i) * HOUR / 2, i < 14 ? 34 - i * 0.7 + Math.sin(i) : 62 - (i - 14) * 0.94 + Math.sin(i * 1.7)]);
      return s.devices.length ? null : give({ devices: [{ id: 0, at: '', said: { name: 'Fesleğen', value: '%38', unit: 'nem', level: 0.38, button: 'Sula' }, got: now, past, trouble: '', pressed: 0 }], device: 0 });
    }
    case 'KapsulWidget':
      return s.capsules.length ? null : give({ capsules: [{ id: 1, text: '', made: today, date: addDays(today, 88) }], capsule: 0 });
    case 'DefterWidget':
      // Çantası kurulmamışsa "Piller" görünümü de örnekle dolar
      if (look === 3) return s.packs.list.length || s.aloft ? null : give({ packs: { ...s.packs, kinds: [{ name: '', count: 6 }, { name: '', count: 0 }], list: [now - 30 * HOUR, now - 3 * HOUR, now - 3 * HOUR, 0, 0, -1] } });
      return s.flights.length || s.aloft ? null : give({ flights: Array.from({ length: 14 }, (_, i) => { const from = now - (14 - i) * 3.4 * 24 * HOUR; return { id: i, from, to: from + (4 + ((i * 7) % 11)) * 60000, place: s.place.name, wind: 2 + (i % 4) }; }) });
    case 'FotografWidget':
      return s.photos.length ? null : give({ photos: [{ id: 0, text: 'Kalede simit' }], photo: 0 }, { photo: PICTURES.foto });
    case 'PilWidget': {
      // Yarım günlük kullanım: bitişi akşamki işe yetmez
      if (look !== 5 || (live.battery && lastsTo(s.charge, live.battery, now))) return null;
      const list = [94, 92, 88, 83, 79, 72, 66, 62].map((level, i): [number, number] => [now - (7 - i) * 0.8 * HOUR, level]);
      return give({ charge: { list, hours: 30, drop: 150 } }, { battery: { level: 58, charging: false, heat: 31 }, events: [{ id: '', title: 'Halı saha', begin: now + 7.5 * HOUR, end: now + 10 * HOUR, allDay: false, color: '#FFD58A' }] });
    }
    case 'KurWidget':
      if (look !== TAG || s.wants.length) return null;
      return give({ rates: s.rates ?? { got: now, usd: [51, 51.1], eur: [55, 55.2], gold: [6600, 6620] }, wants: [{ id: 1, name: 'Kamera lensi', price: 46, unit: 'usd', day: addDays(today, -12), rate: (s.rates?.usd.at(-1) ?? 51.1) * 0.965 }, { id: 2, name: 'Bisiklet kaskı', price: 1250, unit: 'tl', day: today, rate: 1 }], want: 0 });
    case 'AgacWidget':
      return look !== BIRDS || birdsOf(s, now) ? null : give({ log: { [today]: { is: 6 } } });
    case 'BolumWidget':
      return s.shows.length ? null : give({ shows: [{ id: 0, title: 'Karlı Sokak', at: 7, total: 13 }], show: 0 }, { shows: { 0: PICTURES.dizi } });
    case 'MuzikWidget':
      return live.media ? null : give({}, { access: true, media: { title: 'Kalede Dolunay', artist: 'Piksel ve Minderler', playing: true, app: SPOTIFY, art: PICTURES.album, flow: [PICTURES.akis], length: 214000, at: 83000, extras: [{ id: 'like', name: '' }], liked: true } });
    case 'ListeWidget':
      return s.spotify.user ? null : give({ spotify: { ...s.spotify, user: 'örnek', note: '', busy: '', on: '1', page: 0, got: now, lists: LISTS.map(([list], i) => ({ id: String(i), name: list, uri: String(i), count: 24 + i * 17, image: '' })), top: TOP.map(([title, artist]) => ({ uri: title, title, artist })) } }, { covers: Object.fromEntries(LISTS.map(([, cover], i) => [String(i), cover])) });
    // Arkadaşın yokken raflarda birlikteki hâli görünür; tek başına kullandığın ana ekranında ve kendi ayarındadır
    case 'KavusmaWidget':
      return pair.meet ? null : give({ pair: { ...pair, meet: { day: addDays(today, 12), from: addDays(today, -14), at: 0 } } });
    case 'YuruyusWidget':
      return pair.walk.on || pair.walk.yours ? null : give({ pair: { ...pair, walk: { ...pair.walk, on: true, month: today.slice(0, 7), mine: 54000, yours: 34000 } } });
    case 'OrtakWidget':
      return pair.list.some(x => !x.gone) ? null : give({ pair: { ...pair, list: SAMPLE } });
    case 'CicekWidget':
      return pair !== DEMO ? null : give({ pair: { ...pair, garden: { month: today.slice(0, 7), days: { '': [18, 15], [today]: [2, 1] }, past: [] } } });
    case 'IkimizWidget':
      // Mangala bağlanmadan da oynanır; ötekilerin örneği çizimin içindedir
      return look === BOARD || s.pair.with ? null : give({});
    default:
      return null;
  }
}
