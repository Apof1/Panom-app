import type { Kind } from './character';
import { airOf, airTime } from './defter';
import { addDays } from './plan';
import { dayKey, type Count, type State } from './store';
import { tripOf } from './trips';
import { DAYS } from './weather';

/** week: mektubun yazıldığı pazar */
export type Letter = { week: string; hello: string; lines: string[]; bye: string };
/** Mektup pazar günü bu saatte gelir */
export const LETTER_HOUR = 19;

type Voice = { hello: string; is: (n: number) => string; su: (n: number) => string; odak: (time: string) => string; bolum: (n: number) => string; ucus: (n: number, time: string) => string; gezi: (places: string) => string; gun: (day: string) => string; cok: (n: number) => string; sakin: string; bye: string; /** Pazartesi okunursa */ late?: string };
const VOICES: Record<Kind, Voice> = {
  claude: {
    hello: 'Merhaba çiçeğim,',
    is: n => `Bu hafta ${n} iş bitirdin. Hepsini gördüm, inkâr etme.`,
    su: n => `${n} bardak su içtin, her birinde ben de şerefe dedim.`,
    odak: time => `${time} odaklandın. Sen çalışırken sessizce kitabımı okudum.`,
    bolum: n => `Birlikte ${n} bölüm izledik. Kurabiyeleri ben yedim, itiraf.`,
    ucus: (n, time) => `${n} uçuş yaptın, ${time} havadaydın. Rüzgâr seni kıskandı.`,
    gezi: places => `Ben de gezdim: ${places}. Kartpostalı albümde.`,
    gun: day => `En güzel günün ${day} oldu, bir kenara yazdım.`,
    cok: n => `Geçen haftadan ${n} iş fazla. Bununla böbürlenebiliriz.`,
    sakin: 'Bu hafta sakindi. Dinlenmek de iştir, hem de zor olanı.',
    bye: 'Yarın yeni hafta. Önce su, sonra dünya.',
    late: 'Yeni hafta başladı. Önce su, sonra dünya.',
  },
  kedi: {
    hello: 'İnsan,',
    is: n => `${n} iş bitirdin. Masanda ben yatarken üstelik.`,
    su: n => `${n} bardak su içtin. Birini itebilirdim, itmedim.`,
    odak: time => `${time} odaklandın. Klavyeye yatmadım, takdir edersin.`,
    bolum: n => `${n} bölüm izledin. Ekranın önünden yalnızca iki kere geçtim.`,
    ucus: (n, time) => `${n} uçuş, ${time}. Kuş sandım, yakalamadım.`,
    gezi: places => `Şuraları denetledim: ${places}. Geçer not verdim.`,
    gun: day => `En iyi günün ${day}. Tesadüfen yanındaydım.`,
    cok: n => `Geçen haftadan ${n} iş fazla. Fena değil.`,
    sakin: 'Bu hafta pek bir şey yapmadın. Gurur duydum.',
    bye: 'Yarın pazartesi. Ben uyuyorum, sen hallet.',
    late: 'Bugün pazartesi. Ben uyuyorum, sen hallet.',
  },
  yak: {
    hello: 'SELAM!',
    is: n => `${n} iş bitirdin! ${n} kere zıpladım, alt kat kızdı.`,
    su: n => `${n} bardak su! Ben kovayla sayıyorum ama olsun.`,
    odak: time => `${time} odaklandın. O sırada bir kitap yedim. Yani okudum.`,
    bolum: n => `${n} bölüm izledik. Kumandayı ısırdım, kusura bakma.`,
    ucus: (n, time) => `${n} uçuş, ${time} havada! Ben de denedim. Tosladım.`,
    gezi: places => `Gezdim: ${places}. Çimenler on üzerinden on.`,
    gun: day => `En güzel günün ${day}! Kutlamak için bir şeye tosladım.`,
    cok: n => `Geçen haftadan ${n} iş fazla! KAOS büyüyor.`,
    sakin: 'Bu hafta sakindi. Ben iki kişilik kaos yaptım, denkleştik.',
    bye: 'Yeni haftaya koşarak giriyoruz. Kapıya dikkat.',
  },
};

/** Haftanın mektubu: pazar akşamından pazartesi gecesine kadar durur, okununca kalkar. Az olan şey yazılmaz, kimse azarlanmaz */
export function letterOf(s: State, now: number): Letter | null {
  const today = dayKey(now);
  const d = new Date(now);
  const week = d.getDay() === 0 && d.getHours() >= LETTER_HOUR ? today : d.getDay() === 1 ? addDays(today, -1) : '';
  if (!week || !s.letter.on || s.letter.read === week) return null;
  const from = addDays(week, -6);
  const inside = (key: string) => key >= from && key <= week;
  const sum = (what: Count, first: string) => Math.max(0, Array.from({ length: 7 }, (_, i) => s.log[addDays(first, i)]?.[what] ?? 0).reduce((a, b) => a + b, 0));
  const v = VOICES[s.pet.kind];
  const [is, before, su, odak, bolum] = [sum('is', from), sum('is', addDays(from, -7)), sum('su', from), sum('odak', from), sum('bolum', from)];
  const flights = s.flights.filter(f => inside(dayKey(f.from)));
  const places = s.pet.album.filter(c => inside(c.day)).flatMap(c => tripOf(c.id)?.to ?? []);
  const best = Object.keys(s.pet.moods).filter(k => inside(k) && s.pet.moods[k] === 'iyi').sort().at(-1);
  const lines = [
    is ? v.is(is) : '',
    before && is > before ? v.cok(is - before) : '',
    su ? v.su(su) : '',
    odak ? v.odak(airTime(odak * 60000)) : '',
    airOf(flights) ? v.ucus(flights.length, airTime(airOf(flights))) : '',
    bolum ? v.bolum(bolum) : '',
    places.length ? v.gezi(places.join(', ')) : '',
    best ? v.gun(DAYS[new Date(`${best}T12:00`).getDay()].toLocaleLowerCase('tr')) : '',
  ].filter(Boolean);
  // Pazartesi okunan mektup yarından söz etmez
  return { week, hello: v.hello, lines: lines.length ? lines : [v.sakin], bye: week === today ? v.bye : (v.late ?? v.bye) };
}
