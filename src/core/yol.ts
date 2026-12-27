import { distance } from './gezi';
import type { Place } from './store';

/**
 * Tek başına yürüyüşün yolu: pet, sayacı açtığın yerden en yakın şehre, oradan sıradaki en yakına yürür ve ülkeyi dolaşır.
 * Adı, enlem, boylam. Bir yer eklenir, çıkar ya da kayarsa yoldaki pet başka yere geçer: liste değişmez
 */
export const TOWNS: Place[] =
  'Adana 37 35.32|Adıyaman 37.76 38.28|Afyon 38.76 30.54|Ağrı 39.72 43.05|Amasya 40.65 35.83|Ankara 39.93 32.86|Antalya 36.89 30.71|Artvin 41.18 41.82|Aydın 37.85 27.85|Balıkesir 39.65 27.89|Bilecik 40.14 29.98|Bingöl 38.88 40.5|Bitlis 38.4 42.11|Bolu 40.74 31.61|Burdur 37.72 30.29|Bursa 40.19 29.06|Çanakkale 40.15 26.41|Çankırı 40.6 33.62|Çorum 40.55 34.95|Denizli 37.77 29.09|Diyarbakır 37.91 40.24|Edirne 41.68 26.56|Elazığ 38.67 39.22|Erzincan 39.75 39.49|Erzurum 39.91 41.28|Eskişehir 39.78 30.52|Gaziantep 37.07 37.38|Giresun 40.91 38.39|Gümüşhane 40.46 39.48|Hakkâri 37.57 43.74|Antakya 36.2 36.16|Isparta 37.76 30.55|Mersin 36.8 34.63|İstanbul 41.01 28.98|İzmir 38.42 27.14|Kars 40.6 43.1|Kastamonu 41.38 33.78|Kayseri 38.73 35.48|Kırklareli 41.74 27.22|Kırşehir 39.15 34.17|İzmit 40.77 29.92|Konya 37.87 32.49|Kütahya 39.42 29.98|Malatya 38.35 38.31|Manisa 38.61 27.43|Kahramanmaraş 37.58 36.93|Mardin 37.31 40.73|Muğla 37.22 28.36|Muş 38.73 41.49|Nevşehir 38.62 34.71|Niğde 37.97 34.68|Ordu 40.98 37.88|Rize 41.02 40.52|Sakarya 40.77 30.4|Samsun 41.29 36.33|Siirt 37.93 41.95|Sinop 42.03 35.15|Sivas 39.75 37.02|Tekirdağ 40.98 27.51|Tokat 40.31 36.55|Trabzon 41 39.72|Tunceli 39.11 39.55|Şanlıurfa 37.16 38.8|Uşak 38.67 29.41|Van 38.5 43.38|Yozgat 39.82 34.81|Zonguldak 41.45 31.79|Aksaray 38.37 34.03|Bayburt 40.26 40.23|Karaman 37.18 33.22|Kırıkkale 39.85 33.51|Batman 37.89 41.13|Şırnak 37.52 42.46|Ardahan 41.11 42.7|Iğdır 39.92 44.05|Yalova 40.66 29.28|Safranbolu 41.25 32.69|Kilis 36.72 37.12|Osmaniye 37.07 36.25|Düzce 40.84 31.16|Ahlat 38.75 42.49|Akçakoca 41.09 31.12|Akşehir 38.36 31.42|Alanya 36.54 32|Amasra 41.75 32.39|Anamur 36.08 32.84|Ayaş 40.02 32.33|Ayvalık 39.32 26.69|Bandırma 40.35 27.98|Bergama 39.12 27.18|Beypazarı 40.17 31.92|Beyşehir 37.68 31.72|Bodrum 37.03 27.43|Cizre 37.33 42.19|Datça 36.73 27.69|Didim 37.38 27.27|Divriği 39.37 38.11|Doğubayazıt 39.55 44.08|Edremit 39.6 27.02|Elbistan 38.21 37.2|Erciş 39.03 43.36|Fethiye 36.62 29.12|Finike 36.3 30.15|Foça 38.67 26.76|Gebze 40.8 29.43|Gelibolu 40.41 26.67|Gemlik 40.43 29.16|Gerede 40.8 32.2|Geyve 40.51 30.29|Göreme 38.64 34.83|Göynük 40.4 30.79|Hopa 41.39 41.42|Kaş 36.2 29.64|Keşan 40.86 26.64|Kızılcahamam 40.47 32.65|Lüleburgaz 41.4 27.36|Manavgat 36.79 31.44|Marmaris 36.85 28.27|Merzifon 40.87 35.46|Midyat 37.42 41.37|Mihalıççık 39.86 31.5|Mudurnu 40.47 31.21|Polatlı 39.58 32.15|Salihli 38.48 28.14|Sapanca 40.69 30.27|Sarıkamış 40.34 42.59|Selçuk 37.95 27.37|Silifke 36.38 33.93|Silivri 41.07 28.25|Simav 39.09 28.98|Siverek 37.76 39.32|Sivrihisar 39.45 31.54|Suşehri 40.16 38.09|Söğüt 40.02 30.18|Taraklı 40.4 30.49|Çeşme 38.32 26.31|Çorlu 41.16 27.8|Ünye 41.13 37.29|İnebolu 41.98 33.76|İnegöl 40.08 29.51|İskenderun 36.59 36.17|İznik 40.43 29.72|Şile 41.18 29.61'
    .split('|')
    .map(row => {
      const [name, lat, lon] = row.split(' ');
      return { name, lat: Number(lat), lon: Number(lon) };
    });
/** Kapısının önündeki yer yol sayılmaz, km */
const DOOR = 12;
/** Harita bu kadar yolu birden gösterir, km: kıyılar görünür, pet de her gün biraz ilerler */
const STAGE = 150;

/** stops: haritadaki yerler, sırayla. at: her birinin haritanın başından uzaklığı, km. i: son geçilen, u: oradan sonrakine yolun neresinde, 0-1. left: sonrakine kalan km */
export type Leg = { stops: Place[]; at: number[]; i: number; u: number; left: number };
/** from'dan yola çıkıp walked km yürüyen nerede. Bozuk sayı döngüyü bitirmezdi: baştan sayılır, en çok dünyanın çevresi */
export function legOf(from: Place, walked: number): Leg {
  const km = walked > 0 ? Math.min(walked, 40000) : 0;
  let ahead = TOWNS.filter(x => distance(from, x) > DOOR);
  let here = from;
  let gone = 0;
  for (;;) {
    const stops = [here];
    const at = [0];
    while (at[at.length - 1] < STAGE) {
      // Ülke bittiyse baştan
      if (!ahead.length) ahead = TOWNS.filter(x => x !== here);
      const next = ahead.reduce((a, b) => (distance(here, b) < distance(here, a) ? b : a));
      ahead = ahead.filter(x => x !== next);
      at.push(at[at.length - 1] + distance(here, next));
      stops.push(next);
      here = next;
    }
    const all = at[at.length - 1];
    if (km < gone + all) {
      const on = km - gone;
      const i = at.findIndex(v => v > on) - 1;
      return { stops, at, i, u: (on - at[i]) / (at[i + 1] - at[i]), left: at[i + 1] - on };
    }
    gone += all;
  }
}
