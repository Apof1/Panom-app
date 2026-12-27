import { fold } from './catalog';
import type { Place } from './store';
import { PORTS } from './ucus';
import { TOWNS } from './yol';

/** Başka anlamı da olan adlar: yalnız “Van’da” gibi ekiyle yer sayılır */
const WORDS = ['Van', 'Ordu', 'Ağrı', 'Muş', 'Kaş', 'Batman', 'Aydın', 'Tokat'];
/** Konuşurken söylenen adlar */
const SPOKEN = { Urfa: 'Şanlıurfa', Maraş: 'Kahramanmaraş', Antep: 'Gaziantep', Hatay: 'Antakya' };
const CITIES = [...TOWNS, ...PORTS.map(({ city, lat, lon }) => ({ name: city, lat, lon })), ...Object.entries(SPOKEN).flatMap(([name, own]) => TOWNS.filter(x => x.name === own).map(x => ({ ...x, name })))];
/** Yazıda adı geçen şehir: "Ankara’da konser", "antalya tatili" */
export function placeIn(text: string): Place | undefined {
  const said = fold(text);
  const found = CITIES.filter(({ name }) => new RegExp(`(^| )${fold(name)} ?([dt][ae](?:n|ki)?|y?[ae])${WORDS.includes(name) ? '' : '?'}( |$)`).test(said));
  // İki şehir geçiyorsa uzun adlı olan: "Şanlıurfa"
  return found.sort((a, b) => b.name.length - a.name.length)[0];
}
