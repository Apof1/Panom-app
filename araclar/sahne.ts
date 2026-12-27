// node araclar/calistir.mjs sahne [ad parçası]: widget ağaçlarını araclar/android/dene.sh için sahne.json'a yazar.
import { PICTURES } from '../src/core/ornek-resim';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildWidgetTree } from 'react-native-android-widget/src/api/build-widget-tree';

import type { Kind } from '../src/core/character';
import type { Live } from '../src/core/panels';
import { ACT, ACTS, CODE, LIMB, PHASE, REST, live, play, type Who } from '../src/core/canli';
import { readLessons } from '../src/core/ders-oku';
import { bonesOf, moreOf, numbersOf, shapeOf, swapsOf } from '../src/core/doku';
import { NATIVE, aliveOf, scriptOf, walkFor } from '../src/core/poz';
import { BEAT, KINDS, artOf, motionOf, plainOf } from '../src/core/character';
import { faceSvg } from '../src/core/ekran';
import { LIMBS, RIGS, limbs } from '../src/core/iskelet';
import { SPENDS } from '../src/core/harcama';
import { paperAt } from '../src/core/kagit';
import { outing } from '../src/core/pet';
import { INITIAL, dayKey, type State } from '../src/core/store';
import { EVERY } from '../src/core/catalog';
import { mix, skyMoves } from '../src/core/svg';
import { themeFrom, themeOf } from '../src/core/themes';
import { TRIPS } from '../src/core/trips';
import { previewOf, renderWidget } from '../src/core/widgets';
import { hava } from './ornek';

const now = Date.now();
const base: State = { ...INITIAL, theme: 'cam', weather: hava(now), water: { goal: 8, day: dayKey(now), count: 4 }, pet: { ...INITIAL.pet, visit: true, food: 6, act: { what: 'sevin', at: now } } };
const song = { title: 'Gülümse', artist: 'Sezen Aksu', playing: true, app: 'x', art: null, length: 227000, at: 83000, extras: [{ id: 'ekle', name: 'Beğenilen Şarkılar’a ekle' }] };
const ucuslar = Array.from({ length: 14 }, (_, i) => ({ id: i, from: now - (14 - i) * 3.4 * 86400000, to: now - (14 - i) * 3.4 * 86400000 + (4 + ((i * 7) % 11)) * 60000, place: 'Gerede', wind: 3 }));
const harca = (part: Partial<State['spend']> = {}) => ({ spends: [900, 1860.5, 620, 450, 1240, 70, 185].map((sum, i) => ({ id: i + 1, day: dayKey(now), kind: SPENDS[[4, 1, 0, 3, 1, 2, 0][i]].id, sum })), spend: { ...INITIAL.spend, ...part } });
const kalp = [{ c: 2, w: 40, p: Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; return [Math.round(500 + 21 * 16 * Math.sin(a) ** 3), Math.round(440 - 21 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)))]; }).flat() }, { c: 1, w: 26, p: [380, 540, 440, 600, 500, 615, 560, 600, 620, 540] }];
const cift = (items: State['pair']['items'], city = true) => ({ pair: { ...INITIAL.pair, stage: 'bagli' as const, name: 'Burak', with: { name: 'Zeynep', kind: 'kedi' as const, pet: 'Piksel', ...(city ? { city: { name: 'İzmir', lat: 38.4, lon: 27.1 } } : {}) }, items } });
const DERS = readLessons('Pazartesi 09:30-11:20 Devre Analizi, B204\n13:30-15:20 Lineer Cebir, A101\n15:30-17:20 Fizik II, Amfi 2\nSalı 10:30-12:20 Programlama Dilleri, Lab 3').found.map((x, id) => ({ ...x, id }));
const SARKI = '11dFghVXANMlKmJXsNCbNl\nKötü Kalpler\nKozmos';
/** Evdeki kartlar: seviyeli, düz sayı, cevap vermeyen */
const KARTLAR = ([['Fesleğen', '%38', 'nem', 0.38, 'Sula'], ['Çalışma masası', '23,4', '°C', undefined, 'Işığı yak'], ['4S paket', '16,1', 'V', 0.86, undefined]] as const).map(([name, value, unit, level, button], id) => ({ id, at: 'kart.local', said: { name, value, unit, level, button }, got: now - id * 3600000, past: Array.from({ length: 30 }, (_, i): [number, number] => [now - (30 - i) * 1800000, 20 + 5 * Math.sin(i / 4)]), trouble: id > 1 ? 'yok' : '', pressed: 0 }));
/** left gün kalmış, sayaç all gün önce başlamış */
const kavus = (left: number, all: number, city = true) => ({ pair: { ...cift([], city).pair, meet: { day: dayKey(now + left * 86400000), from: dayKey(now - (all - left) * 86400000), at: 1 } } });
/** Petin odasında, k geziden dönmüş */
const esyali = (kind: Kind, k: number) => TRIPS.filter(t => t.kind === kind).slice(0, k).map(t => ({ id: t.id, day: '2026-12-20', seen: true }));
const oda = (k: number) => ({ pet: { ...base.pet, act: null, album: esyali('claude', k) }, skins: { PetWidget: { look: 2 } } });
/** Bu ay atılan adımlar, benim ve onun */
const yuru = (mine: number, yours: number, city = true) => ({ pair: { ...cift([], city).pair, walk: { ...INITIAL.pair.walk, on: true, month: dayKey(now).slice(0, 7), count: 1, mine, yours } } });
/** Ortak liste, üçüncüsü bitmiş */
const ortak = (...list: string[]) => ({ pair: { ...cift([]).pair, list: list.map((text, i) => ({ id: `o${i}`, text, done: i === 2, v: 1, mine: i % 2 === 0 })) } });
/** Arkadaşı yokken: kendi yürüyüşü, beklediği gün, kendi listesi */
const adim = (mine: number, far = 0): Partial<State> => ({ solo: { ...INITIAL.solo, walk: { ...INITIAL.solo.walk, on: true, month: dayKey(now).slice(0, 7), count: 1, mine, far, from: INITIAL.place } } });
const bekle = (left: number, all: number, ...[lat, lon]: number[]): Partial<State> => ({ waits: [{ id: 1, name: 'Ankara’da konser', day: dayKey(now + left * 86400000), from: dayKey(now - (all - left) * 86400000), ...(lat ? { place: { name: 'Ankara', lat, lon } } : {}) }] });
const kendi: Partial<State> = { errands: ['Süt', 'Kalem pil', 'Drone pervanesi', 'Ekmek'].map((text, i) => ({ id: `e${i}`, text, done: i === 3, v: 1, mine: true })) };
/** Sırasıyla: eşleşmemiş, boş, kalan sayısı, satırlar */
const ORTAK = [{ pair: INITIAL.pair }, ortak(), { ...ortak('Süt al', 'Kargoyu şubeden teslim al', 'Bilet al', 'Film seç'), skins: { OrtakWidget: { look: 1 } } }, ortak('Süt al', 'Kargoyu şubeden teslim al', 'Bilet al', 'Film seç', 'Çöp poşeti', 'Kahve')];
const guest = { kind: 'kedi' as const, name: 'Piksel', from: now, until: now + 8 * 3600000, fed: 1 };
const stay = { kind: 'claude' as const, id: 'misafir', from: now, back: now + 8 * 3600000 };
/** Ortak çiçek, k damlada */
const bahce = (k: number) => ({ pair: { ...cift([]).pair, garden: { month: dayKey(now).slice(0, 7), days: (k ? { [dayKey(now)]: [2, 1], x: [k - 3, 0] } : {}) as Record<string, [number, number]>, past: [] } } });
/** Çekilmiş fotoğraf ve kapaktan çıkan akan renkler yerine, ikisi de base64 JPEG */
const picture = (body: string, side: number) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${side}" height="${side}">${body}</svg>`)).jpeg({ quality: 86 }).toBuffer().then(b => b.toString('base64'));
const VIEW = '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B7DB8"/><stop offset="0.7" stop-color="#F2A97E"/></linearGradient><rect width="64" height="64" fill="url(#g)"/><circle cx="42" cy="28" r="6" fill="#FFE3A8"/><path d="M0 44L16 32L30 44L46 29L64 46V64H0Z" fill="#3A4468"/><path d="M0 54L22 43L42 54L64 48V64H0Z" fill="#232B4A"/>';
const COLOURS = [0, 90, 180, 270].map(turn => `<linearGradient id="a" gradientTransform="rotate(${turn} 0.5 0.5)"><stop stop-color="#7A2C4A"/><stop offset="0.5" stop-color="#8A5A2B"/><stop offset="1" stop-color="#1F4E5F"/></linearGradient><rect width="64" height="64" fill="url(#a)"/>`);
/** Gezinin yarısında, yolun part kadarı bitmiş */
const gezi = (kind: Kind, id: string, part: number): Partial<State> => ({ pet: { ...base.pet, kind, trip: { kind, id: `${kind}_${id}`, from: now - part * 3 * 3600000, back: now + (1 - part) * 3 * 3600000 } } });
// Petin tepelere çıktığı bir gündüz saati
const disarda: Live = { hills: true, house: true };
const cikis = (at: number): number => (outing({ ...base, pet: { ...base.pet, act: null, ate: { day: dayKey(at), count: 1 } } }, at, disarda) ? at : cikis(at + 1800000));
const disari = cikis(new Date(now).setHours(12, 5));
const evde = { ...base.pet, act: null, ate: { day: dayKey(disari), count: 1 } };
/** Petin saklandığı bir gündüz saati */
const SAKLI = new Date(2026, 11, 24, 14, 5).getTime();
const KONSER = new Date(2027, 2, 12, 16, 30).getTime();
const SINAV = new Date(2027, 2, 16, 8, 47).getTime();
/** Tek sıralık yerlerin düğmeli görünümleri için dolu bir kayıt */
const dolu: Partial<State> = {
  habits: ['Spor', 'Kitap oku', 'İlaç'].map((name, id) => ({ id, name, days: Array.from({ length: 20 }, (_, i) => dayKey(now - (i + 1) * 86400000)).filter((_, i) => (i + id) % 5) })),
  todos: ['Rapor gönder', 'Süt al', 'Fatura öde'].map((text, id) => ({ id, text, done: false, ...(id ? {} : { day: dayKey(now), time: '23:30' }) })), notes: [{ id: 1, text: 'Toplantı notlarını temize çek' }],
  countdowns: [8, 31, 80].map((d, id) => ({ id, name: ['Yılbaşı', 'Tatil', 'Doğum günü'][id], date: dayKey(now + d * 86400000), yearly: false, from: dayKey(now - 20 * 86400000) })),
  spotify: { ...INITIAL.spotify, user: 'Ben', got: now, top: ['Gülümse', 'Bir Derdim Var', 'Dünyadan Uzak', 'Kaçak'].map((title, i) => ({ uri: `spotify:track:${i}`, title, artist: 'Mor ve Ötesi' })) }, lessons: DERS,
};
/** Gökyüzü duvar kâğıdı, telefonun boyunda. Hava kodu ve saat; sonuncular yaz günü */
const GOKLER = ([['safak', 1, 7, 55], ['sabah', 0, 8, 45], ['ogle', 0, 12, 40], ['bulutlu', 2, 14, 40], ['batis', 1, 17, 20], ['alaca', 1, 17, 58], ['gece', 0, 21, 30], ['kapali', 3, 11, 0], ['yagmur', 63, 14, 0], ['yagmurlu gece', 63, 20, 0], ['kar', 73, 14, 0], ['karli gece', 73, 19, 0], ['sis', 45, 9, 30], ['yaz ogle', 0, 13, 0], ['yaz gece', 0, 23, 40]] as const).map(([ad, code, hour, min]) => {
  const at = new Date(2026, ad.startsWith('yaz') ? 5 : 11, 24, hour, min).getTime();
  const { key, colors, draw } = paperAt({ ...base, weather: { got: at, days: [], hours: [{ at, temp: 5, code, day: true }] } }, at, 1080, 2400);
  // Uygulamanın arkasında dururken önündeki zemin (kit.tsx): Cam'ın ve rengini gökten alan temanın
  const zemin = [themeOf('cam'), themeFrom(colors.toUpperCase().split(','))].map(({ ground: [a, b, c], accent }) => [mix(a, accent, 0.12), mix(a, b, 0.7), c]);
  return { ad, key, colors, svg: draw(), zemin };
});
const OGLE = new Date(2026, 11, 24, 12, 5).getTime();
type Case = { modul?: boolean; gokler?: typeof GOKLER; /** Petin doku görünümü (Pet.kt): Kotlin'in duruşu bunlarla karşılaştırılır, kareler Doku.java'da */ doku?: unknown; /** Widget yerine uygulamanın çizim parçası denenir */ svg?: string[]; every?: number; /** Bu saatte çizilir */ saat?: number; ad: string; widget: string; w: number; h: number; evW?: number; evH?: number; agac?: boolean; /** Buralara dokununca hangi işin çalıştığını yazar, dp */ dokun?: [number, number][]; /** Çizildikten sonra su bu itişle çalkalanır, eğimi izler */ calkala?: number; /** Turn.kt'nin yaptığı gibi küçük güncellemelerle döner: başlangıç ve bitiş açısı */ dondur?: [number, number]; durumlar?: Partial<State>[]; /** Her durumun telefondan okuduğu; ağaç ilk göründüğü anda çizilmiş sayılır. Sahne sürerken MediaWatch'un saniyede bir yolladığı küçük güncelleme gelir, oynatıcıların karesi yazılır */ canli?: Live[]; live?: Live; kareler: ([number, number] | [number, number, number, number])[] };
/** Aynı girdilerle live(), play() ve limbs() (iskelet.ts) ne veriyor: Kotlin'deki eşi (Canli.kt) aynısını vermek zorunda */
function durus() {
  const kinds: Kind[] = ['claude', 'kedi', 'yak'];
  const runs: object[] = [];
  const run = (who: Who, feel: number[], gain: number, count: number, step: number) => {
    const [v, out, from] = [[...REST], [] as number[][], 5e7 + runs.length * 1234.5];
    for (let i = 0; i < count; i++) {
      live(v, from + i * step, who, feel[0], feel[1], feel[2], feel[3], feel[4], gain);
      limbs(v, from + i * step, who, feel[0], feel[1], feel[2], feel[3], feel[4], gain, feel[5] ?? 0);
      out.push([...v.slice(0, 10), ...v.slice(LIMB, LIMB + LIMBS)]);
    }
    runs.push({ ...who, ...numbersOf(who.kind), feel, gain, from, step, out });
  };
  // Kendiliğinden yapılanların her biri, her pette, baştan sona: saat hangisini seçerse seçsin hepsi denenmiş olur
  const acts: object[] = [];
  for (const kind of kinds) {
    const who: Who = { kind, pose: 'dur', roam: 0.35, mate: 0, greet: true, sleepy: false, tiny: false, more: false };
    run(who, [0, 0, 0, 0, 0], 1, 700, 97);
    run({ ...who, more: true }, [0, 0, 0, 0, 0], 1, 700, 97);
    run({ ...who, more: true, rig: true }, [0, 0, 0, 0, 0], 1, 700, 97);
    run({ ...who, mate: -1, rig: true }, [0, 0, 0, 0, 0], 1, 500, 97);
    run({ ...who, roam: 0, mate: -1, greet: false, sleepy: true }, [0, 0, 0, 0, 0], 1, 500, 97);
    run({ ...who, mate: 1, tiny: true, more: true }, [0.7, 0.5, 0.6, 0.8, 0.9], 0.3, 300, 53);
    run({ ...who, mate: 1, more: true, rig: true }, [-0.2, 0.1, 0.2, 0.1, 0.3, 0.8], 1, 400, 61);
    for (const pose of ['sevin', 'dans', 'ye', 'sevgi', 'oku', 'yorgun', 'ac', 'mektup', 'semsiye', 'ic', 'uyu', 'gezi'] as const) {
      run({ ...who, pose }, [0, 0, 0, 0, 0], 1, 120, 41);
      run({ ...who, pose }, [-1, 1.3, 1, 1, 1], 1, 60, 41);
    }
    for (let code = 1; code < ACTS.length; code++) for (const more of [false, true]) for (const way of [-1, 1]) {
      const [v, out, amp, from] = [[...REST], [] as number[][], 0.8 + 0.1 * code * 0.3, 5e7 + code * 977];
      for (let u = 0.002; u < 1; u += 0.004) {
        play(v, code, u, way, amp, { ...who, more, rig: more }, from + u * 3000);
        v[CODE] = code;
        v[PHASE] = u;
        limbs(v, from + u * 3000, { ...who, more, rig: more }, 0.3 * way, 0, 0.2, 0, 0, 1, 0.5);
        out.push([...v.slice(ACT, ACT + 10), ...v.slice(LIMB, LIMB + LIMBS)]);
      }
      acts.push({ ...who, more, rig: more, ...numbersOf(kind), code, way, amp, from, out });
    }
  }
  const arts = Object.keys(RIGS).filter(art => bonesOf(art));
  return {
    runs, acts, looks: Object.fromEntries(kinds.map(kind => [kind, { kind, ...numbersOf(kind), ...shapeOf(kind, `${kind}_dur`) }])),
    rigs: Object.fromEntries(arts.map(art => [art, { parts: bonesOf(art), alts: swapsOf(art), more: moreOf(art) }])),
  };
}
const casesOf = (manzara: string, flow: string[]): Case[] => [
  { ad: 'doku', widget: 'AjandaWidget', w: 160, h: 184, doku: durus(), kareler: [[0, 0]] },
  { ad: 'liste', widget: 'ListeWidget', w: 347, h: 187, dokun: [[60, 90], [60, 20]], durumlar: [{ spotify: { ...INITIAL.spotify, user: 'Ben', got: now, lists: [1, 2, 3, 4].map(i => ({ id: `l${i}`, name: `Liste ${i}`, uri: `spotify:playlist:l${i}`, count: 9, image: '' })) } }], kareler: [[0, 0]] },
  // Kaset rafı: kapağın rengindeki plastik, çıkık duran, ikinci sayfa; düğme ve kasetler
  ...([[347, 187, [[100, 60], [100, 28], [322, 28]]], [160, 184, [[80, 60], [50, 26], [138, 26]]]] as [number, number, [number, number][]][]).map(([w, h, dokun], i) => ({ ad: `raf${i || ''}`, widget: 'ListeWidget', w, h, dokun, live: { covers: { l1: manzara, l2: flow[0], l4: manzara, l5: flow[1] } }, durumlar: [{}, { on: 'spotify:playlist:l2' }, { page: 1 }].map(part => ({ skins: { ListeWidget: { look: 3 } }, spotify: { ...INITIAL.spotify, user: 'Ben', got: now, lists: ['Gece yolu', 'Kahve ve kod', 'Anadolu rock', 'Yağmurlu gün', 'Gece yarısı otoban yolculuğu 2', 'Spor'].map((name, j) => ({ id: `l${j + 1}`, name, uri: `spotify:playlist:l${j + 1}`, count: 18 + j * 13, image: '' })), top: [{ uri: 'spotify:track:t0', title: 'a', artist: 'b' }], ...part } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  { ad: 'duran', widget: 'MuzikWidget', w: 347, h: 187, live: { media: { ...song, flow, playing: false }, access: true, flows: true }, kareler: [[0, 0], [5000, 0]] },
  { ad: 'muziksiz', widget: 'MuzikWidget', w: 347, h: 187, live: { access: true }, dokun: [[60, 60], [173, 150]], durumlar: [{}, { skins: { MuzikWidget: { look: 1 } } }], kareler: [[0, 0], [50, 1]] },
  { ad: 'muzik', widget: 'MuzikWidget', w: 347, h: 187, evW: 341, evH: 183.5, agac: true, live: { media: { ...song, flow }, access: true, flows: true }, kareler: [[0, 0], [130, 0], [260, 0], [1200, 0], [9900, 0]] },
  { ad: 'su', widget: 'SuWidget', w: 160, h: 184, agac: true, calkala: 90, live: { flows: true, poured: 1 }, dokun: [[110, 160], [28, 160], [80, 15], [80, 90]], durumlar: [{ skins: { SuWidget: { look: 2 } } }], kareler: [[60, 0], [250, 0, 0, 9.8], [500, 0, 0, 9.8], [1000, 0, 0, 9.8], [1300, 0, -4.5, 8.7], [1600, 0, -4.5, 8.7], [2200, 0, -4.5, 8.7], [2900, 0, 0, 9.8], [3500, 0, 0, 9.8], [5000, 0, 0, 9.8]] },
  { ad: 'dolan', widget: 'SuWidget', w: 160, h: 184, durumlar: (['kedi', 'yak', 'claude'] as const).map((kind, i) => ({ pet: { ...base.pet, kind }, water: { goal: 8, day: dayKey(now), count: [3, 6, 8][i] }, skins: { SuWidget: { look: 4 } } })), kareler: [[0, 0], [50, 1], [100, 2]] },
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `zirve${i}`, widget: 'GeriSayimWidget', w, h, durumlar: [12, 0, 45].map((left, j) => ({ pet: { ...base.pet, kind: (['claude', 'yak', 'kedi'] as const)[j] }, countdowns: [{ id: 1, name: ['Final sınavı', 'Yılbaşı', 'Karşılaştırmalı edebiyat yüksek lisans'][j], date: dayKey(now + left * 86400000), yearly: false, from: dayKey(now - 90 * 86400000) }], skins: { GeriSayimWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Gerçek yıldızlar: yanan, tamamlanan ve ertesi günün yeni şekli; dokununca sıradaki alışkanlık, düğmede işaret
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `yildizlar${i}`, widget: 'YildizWidget', w, h, dokun: [[80, 60], [w - 32, h - 28]] as [number, number][], durumlar: [[5, 0], [8, 0], [8, 1]].map(([count, late]) => ({ habits: ['Spor', 'Kitap oku'].map((name, id) => ({ id, name, days: Array.from({ length: count }, (_, j) => dayKey(now - (j + late) * 86400000)) })), skins: { YildizWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Gök kadranı: canlı saat halkanın ortasında durur
  ...([[160, 184, 14], [347, 187, 22]] as const).map(([w, h, hour], i) => ({ ad: `kadran${i}`, widget: 'HalkaWidget', w, h, saat: new Date(2026, 11, 24, hour, 5).getTime(), dokun: [[80, 90]] as [number, number][], durumlar: ['telefon', 'daktilo', 'dar'].map(font => ({ font, skins: { HalkaWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Afiş: altı yazı tipinde Türkçe büyük harfler
  ...([[160, 184, 'Çığır açan işi güçlü eğitir'], [347, 187, 'Gülü seven dikenine katlanır.']] as const).map(([w, h, q], i) => ({ ad: `afis${i}`, widget: 'SozWidget', w, h, dokun: [[80, 90]] as [number, number][], durumlar: ['telefon', 'ince', 'dar', 'kitap', 'daktilo', 'el'].map(font => ({ font, quotes: [q], skins: { SozWidget: { look: 2 } } })), kareler: [0, 1, 2, 3, 4, 5].map(j => [j * 50, j]) as Case['kareler'] })),
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `yaylar${i}`, widget: 'DefterWidget', w, h, dokun: [[i ? w - 70 : 80, i ? 93 : 160]] as [number, number][], durumlar: [{ flights: ucuslar }, { flights: ucuslar.slice(0, 1) }, { flights: ucuslar, aloft: now - 252000 }].map(x => ({ ...x, skins: { DefterWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Günlerin rengi: soru ve yüzler, sonra yanıtlı yıl; yüze dokununca MOOD, noktalara dokununca Pet sayfası
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `renk${i}`, widget: 'YilWidget', w, h, dokun: (i ? [[308, 40], [308, 95], [308, 148], [100, 100]] : [[35, 153], [80, 153], [126, 153], [80, 80]]) as [number, number][], durumlar: [true, false].map(done => ({ pet: { ...base.pet, moods: Object.fromEntries(Array.from({ length: 300 }, (_, j) => [dayKey(now - j * 86400000), (['iyi', 'iyi', 'orta', 'iyi', 'kotu'] as const)[(j * j) % 5]]).slice(done ? 0 : 1)) }, skins: { YilWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  // Tek sıralık yerler (4×1): düğmeler yer değiştirir, dokunuş onları izler
  ...([['TakvimWidget', 0, [[60, 55]]], ['AliskanlikWidget', 0, [[297, 41], [60, 40]]], ['AliskanlikWidget', 1, [[297, 55]]], ['AliskanlikWidget', 2, [[127, 36], [127, 74], [45, 55]]], ['SuWidget', 1, [[243, 78], [138, 78]]], ['SuWidget', 4, [[235, 78], [121, 78]]], ['UcusWidget', 3, [[48, 55], [112, 55], [176, 55]]], ['NotlarWidget', 0, [[121, 33], [175, 30], [308, 55]]], ['OdakWidget', 1, [[260, 55], [60, 60]]], ['GeriSayimWidget', 0, [[60, 55]]], ['ListeWidget', 2, [[200, 24], [29, 78]]], ['SimdiWidget', 0, [[40, 25], [150, 78], [304, 78]]], ['DersWidget', 1, [[200, 55]]], ['AnalogWidget', 1, [[55, 55], [200, 30], [200, 95]]]] as [string, number, [number, number][]][]).map(([widget, look, dokun], i) => ({ ad: `tek_${i}`, widget, w: 339, h: 110, dokun, durumlar: [{ ...dolu, skins: { [widget]: { look } } }], kareler: [[0, 0]] as Case['kareler'] })),
  { ad: 'tek_sayac', widget: 'OdakWidget', w: 339, h: 110, durumlar: [1, 0].map(look => ({ focus: { ...INITIAL.focus, phase: 'work' as const, end: now + 1020000 }, skins: { OdakWidget: { look } } })), kareler: [[0, 0], [50, 1]] },
  // Kaset: göbekler döner, 40 saniyelik şarkının şeridi beş saniyede bir ilerler. Sırayla: kapağı sonradan gelir (şerit kaldığı yerden), yeni şarkı (baştan), durur (oynatıcı kalmaz)
  ...([[347, 187, [[60, 60], [300, 40], [300, 95], [300, 150]]], [160, 184, [[80, 60], [30, 158], [80, 158], [130, 158]]], [347, 110, [[60, 60], [242, 55], [284, 55], [325, 55]]]] as [number, number, [number, number][]][]).map(([w, h, dokun], i) => ({ ad: `kaset${i || ''}`, widget: 'MuzikWidget', w, h, dokun, agac: !i, durumlar: [{ skins: { MuzikWidget: { look: 3 } } }], canli: [{ ...song, length: 40000, at: 0 }, { ...song, length: 40000, at: 11500, art: manzara, flow }, { ...song, title: 'Bir Derdim Var (Akustik) [Remastered 2019]', artist: 'Mor ve Ötesi', length: 40000, at: 20000, art: manzara, flow }, { ...song, length: 40000, at: 30000, art: manzara, flow, playing: false }].map(x => ({ media: { ...x, app: 'com.android.deskclock' }, access: true })), kareler: [[0, 0], [300, 0], [550, 0], [11400, 0], [11500, 1], [12600, 2], [18000, 2], [18100, 3]] as Case['kareler'] })),
  // Etiket: camın deliği gerçek mi, arkadaki etiketin kenarı, dokununca sıradaki; sonuncusu boş etiket
  ...([[160, 184], [347, 187], [347, 110]] as const).map(([w, h], i) => ({ ad: `etiket${i || ''}`, widget: 'KurWidget', w, h, dokun: [[80, 90]] as [number, number][], durumlar: [{ want: 0 }, { want: 1 }, { wants: [] }].map(x => ({ rates: { got: now, usd: [50.6, 51.02], eur: [54.6, 55.1], gold: [6600, 6700] }, wants: [{ id: 1, name: 'Motor', price: 46, unit: 'usd' as const, day: dayKey(now - 12 * 86400000), rate: 49.2 }, { id: 2, name: 'Lityum polimer akü', price: 38, unit: 'eur' as const, day: dayKey(now), rate: 55.1 }], ...x, skins: { KurWidget: { look: 3 } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Kuşlar: beşincisi uçarak gelir ve konmuş kalır, hemen ardından gelen altıncısı da baştan uçar
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `kuslar${i || ''}`, widget: 'AgacWidget', w, h, live: { lands: true } as Live, dokun: [[80, 90], [10, 10]] as [number, number][], durumlar: [5, 6].map(is => ({ log: { [dayKey(now)]: { is } }, skins: { AgacWidget: { look: 3 } } })), kareler: [[0, 0], [250, 0], [600, 0], [1300, 0], [1350, 1], [1700, 1], [2700, 1]] as Case['kareler'] })),
  { ad: 'tek_muzik', widget: 'MuzikWidget', w: 347, h: 83, live: { media: song, access: true }, dokun: [[232, 32], [273, 32], [314, 32], [314, 69], [60, 40]], kareler: [[0, 0], [1200, 0]] },
  ...([[157, [[31, 50], [79, 50], [126, 50], [136, 15], [40, 15]]], [252, [[116, 50], [163, 50], [210, 50], [228, 15], [45, 40]]]] as [number, [number, number][]][]).map(([w, dokun]) => ({ ad: `tek_muzik${w}`, widget: 'MuzikWidget', w, h: 83, live: { media: song, access: true }, dokun, durumlar: [2, 1, 0].map(look => ({ skins: { MuzikWidget: { look } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Saklambaç: ilkinde az önce bulunmuş, ötekilerde başı alt kenarda, dokununca FOUND. Pet widget'ında yalnız notu
  ...([['TakvimWidget', 160, 184, [[128, 170], [40, 120]]], ['CumleWidget', 347, 187, [[310, 170], [40, 60]]], ['AnalogWidget', 160, 184, [[128, 172]]], ['PetWidget', 160, 184, [[80, 100]]], ['PetWidget', 347, 187, [[80, 100]]]] as [string, number, number, [number, number][]][]).map(([widget, w, h, dokun], i) => ({ ad: `sakli${i}`, widget, w, h, dokun, saat: SAKLI, live: { hills: true, house: true }, durumlar: (['claude', 'kedi', 'yak'] as const).map((kind, j) => ({ pet: { ...base.pet, kind, act: !j ? { what: 'sevin' as const, at: SAKLI - 400, say: 'buldun' as const } : null, home: SAKLI + 600000, hide: { on: true, day: dayKey(SAKLI), where: widget === 'PetWidget' ? 'CumleWidget' : widget, how: !j ? ('buldun' as const) : ('sakli' as const) } } })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Widget çizilmez: takvime yazma (Agenda.kt), paylaşma ve simge kısayolları (Share.kt), cam (Glass.kt), duvar kâğıdı (Paper.kt)
  { ad: 'modul', widget: 'AjandaWidget', w: 160, h: 184, modul: true, gokler: GOKLER, kareler: [[0, 0]] },
  { ad: 'durgun', widget: 'SuWidget', w: 347, h: 187, live: { flows: true }, durumlar: [{ skins: { SuWidget: { look: 2 } } }], kareler: [[0, 0], [900, 0], [1800, 0], [2700, 0]] },
  { ad: 'pil', widget: 'PilWidget', w: 160, h: 184, live: { flows: true, battery: { level: 62, charging: false, heat: 31 } }, durumlar: [1, 3].map(look => ({ skins: { PilWidget: { look } } })), kareler: [[0, 0], [700, 0], [1400, 1], [2100, 1]] },
  // Parlak su: sözler duran suyun çizgisinde ikiye ayrılır, çalkalanırken de okunur; sonra altı seviyede duruşu
  { ad: 'parlaksu', widget: 'SuWidget', w: 160, h: 184, calkala: 90, live: { flows: true, poured: 1 }, dokun: [[110, 160], [28, 160], [80, 90]], durumlar: [{ water: { goal: 8, day: dayKey(now), count: 5 }, skins: { SuWidget: { look: 5 } } }], kareler: [[60, 0], [250, 0, 0, 9.8], [600, 0, 0, 9.8], [1000, 0, -3, 9.3], [1500, 0, -4.5, 8.7]] },
  { ad: 'parlaksivi', widget: 'PilWidget', w: 347, h: 187, calkala: 90, live: { flows: true, battery: { level: 58, charging: false, heat: 31.4 } }, durumlar: [{ skins: { PilWidget: { look: 4 } } }], kareler: [[0, 0], [250, 0, 0, 9.8], [600, 0, 0, 9.8], [1000, 0, -3, 9.3], [1500, 0, -4.5, 8.7]] },
  ...([[160, 184], [347, 187], [347, 110]] as const).map(([w, h], i) => ({ ad: `parlak${i}`, widget: 'SuWidget', w, h, live: { flows: true } as Live, durumlar: [0, 1, 3, 4, 5, 8].map(count => ({ water: { goal: 8, day: dayKey(now), count }, skins: { SuWidget: { look: 5 } } })), kareler: [0, 1, 2, 3, 4, 5].map(j => [j * 50, j]) as Case['kareler'] })),
  // Manzara: üç widget'ta öğleden sonra az bulutlu, yağmurlu, karlı ve fırtınalı; sonuncusu gece
  ...([['SaatHavaWidget', 5, 347, 187], ['SaatHavaWidget', 5, 160, 184], ['SaatHavaWidget', 5, 347, 110], ['CumleWidget', 2, 347, 187], ['AgacWidget', 2, 347, 187], ['SaatHavaWidget', 5, 347, 392]] as const).map(([widget, look, w, h], i) => ({ ad: `manzara${i}`, widget, w, h, saat: new Date(2026, 11, 24, i < 5 ? 14 : 22, 40).getTime(), dokun: i ? undefined : [[60, 12], [60, 60], [60, 160], [300, 60]] as [number, number][], durumlar: [1, 63, 73, 95].map(code => ({ weather: { ...hava(now), hours: hava(now).hours.map(x => ({ ...x, code: i < 5 ? code : 0 })) }, skins: { [widget]: { look } } })), kareler: [0, 1, 2, 3].map(j => [j * 50, j]) as Case['kareler'] })),
  { ad: 'hava', widget: 'SaatHavaWidget', w: 347, h: 187, dokun: [[70, 50], [70, 92], [290, 40], [150, 150]], kareler: [[100, 0], [1400, 0], [2700, 0]] },
  { ad: 'gok', widget: 'SaatHavaWidget', w: 347, h: 187, durumlar: [{ skins: { SaatHavaWidget: { look: 2 } } }], kareler: [[100, 0], [1400, 0], [2700, 0]] },
  // Yedi gök: her günü ayrı havalı hafta, sonra karlısı. Pencereye dokununca Hava o günle açılır
  ...([[347, 187], [160, 184], [347, 110], [160, 392], [347, 392], [110, 90]] as const).map(([w, h], i) => ({ ad: `yedi${i}`, widget: 'SaatHavaWidget', w, h, dokun: [[60, 30], [w - 30, h - 40]] as [number, number][], durumlar: [[2, 0, 3, 45, 61, 73, 95], [73, 71, 3, 75, 85, 0, 73]].map(codes => ({ weather: { ...hava(now), days: codes.map((code, d) => ({ at: new Date(2026, 11, new Date(now).getDate() + d).getTime(), hi: 9 - Math.abs(d - 3) * 3, lo: 1, code })), hours: hava(now).hours.map(x => ({ ...x, code: codes[0] })) }, skins: { SaatHavaWidget: { look: 6 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  // Parçalı bulutlu ve yağmurlu
  ...([[160, 184], [347, 187]] as const).map(([w, h], i) => ({ ad: `nokta${i}`, widget: 'SaatHavaWidget', w, h, dokun: [[60, 118], [40, 156], [80, 40]] as [number, number][], durumlar: [0, 3].map(back => ({ weather: hava(now - back * 3600000), skins: { SaatHavaWidget: { look: 3 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  // Kartpostal: gezi yokken, sonra kar yağarken albümdeki karlı kart
  ...([[160, 184], [347, 187], [347, 110], [347, 392]] as const).map(([w, h], i) => ({ ad: `kart${i}`, widget: 'SaatHavaWidget', w, h, dokun: [[60, 20], [60, h - 55], [40, h - 20], [w - 30, h - 20]] as [number, number][], durumlar: [{}, { weather: { ...hava(now), hours: hava(now).hours.map(x => ({ ...x, code: 73 })) }, pet: { ...base.pet, album: esyali('claude', 13) } }].map(x => ({ ...x, skins: { SaatHavaWidget: { look: 4 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  // Camdaki ışık: sabah, öğle, akşam, gece; sonuncusu oynayan suyun altındaki zemin
  ...([[8, 40, 'HedefWidget'], [13, 0, 'HedefWidget'], [17, 10, 'HedefWidget'], [23, 0, 'HedefWidget'], [17, 10, 'SuWidget']] as const).map(([hour, min, widget], i) => ({ ad: `isik${i}`, widget, w: 160, h: 184, saat: new Date(2026, 11, 24, hour, min).getTime(), live: { flows: true } as Live, durumlar: [{}, { theme: 'kehribar' }, { light: false }].map(x => ({ weather: null, goals: [{ id: 1, name: '12 kitap oku', target: 12, unit: 'kitap', count: 7 }], skins: { SuWidget: { look: 2 } }, ...x })), kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] })),
  // Camda hava: yağmur, ayaz, kar, sis. Üçüncüsünde su oynar, cam onun altındaki parçadadır
  ...([['HedefWidget', 160, 184], ['SaatHavaWidget', 347, 187], ['SuWidget', 160, 184]] as const).map(([widget, w, h], i) => ({ ad: `camda${i}`, widget, w, h, live: { flows: true } as Live, durumlar: [[63, 8], [0, -9], [73, -2], [45, 3]].map(([code, temp]) => ({ weather: { ...hava(now), hours: hava(now).hours.map(x => ({ ...x, code, temp })) }, skins: { SuWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] as Case['kareler'] })),
  // Tarihte bugünün fotoğrafı, yatay ve portre: resme dokununca maddesi, köşedeki düğmeye dokununca sıradaki olay
  ...([[160, 184], [347, 187], [347, 110], [110, 90]] as const).map(([w, h], i) => ({ ad: `tarih${i}`, widget: 'GununWidget', w, h, live: { shots: { a: manzara, b: manzara } } as Live, dokun: [[60, h - 30], [w - 24, 24]] as [number, number][], durumlar: [[1933, "Golden Gate Köprüsü'nün yapımına başlandı.", 1.5], [-44, 'Fotoğrafın mucitlerinden Louis Daguerre, Ay’ın bilinen ilk fotoğrafını çekti.', 0.75]].map(([year, text, shape]) => ({ daily: { ...INITIAL.daily, past: { day: dayKey(now), items: [], shots: ['a', 'b'].map(image => ({ year: Number(year), text: String(text), url: 'https://tr.wikipedia.org/wiki/x', image, shape: Number(shape) })) } }, skins: { GununWidget: { look: 6 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  { ad: 'ruzgar', widget: 'RuzgarWidget', w: 160, h: 184, agac: true, kareler: [[0, 0], [250, 0], [500, 0], [750, 0]] },
  { ad: 'cark', widget: 'CarkWidget', w: 160, h: 184, dokun: [[80, 100], [135, 28], [50, 28]], dondur: [40, 2100], durumlar: [{ wheel: { ...INITIAL.wheel, at: 2, angle: 2100, spin: { from: 40, until: now + 1e7 } } }, { wheel: { ...INITIAL.wheel, at: 2, angle: 2100 % 360 } }], kareler: [[0, 0], [1, 0], [400, 0], [1200, 0], [2600, 0], [3600, 1]] },
  // Ayakta duran pet, gerçek duruşlarıyla: üç boyda Claude (nefes, göz, bakış, el sallama), kedi ve yak
  ...([[160, 184], [347, 187], [347, 392]] as const).map(([w, h], i) => ({ ad: `canli${i}`, widget: 'PetWidget', w, h, saat: OGLE, live: { house: true }, durumlar: [{ pet: { ...base.pet, act: null, ate: { day: dayKey(OGLE), count: 1 } } }], kareler: [0, 2, 8, 19, 23, 48, 49, 50, 52].map(k => [k * 260 + 100, 0]) as Case['kareler'] })),
  // En çok bellek isteyen hâl: arkada oda, yanında misafir, ikisi de gerçek duruşlarıyla
  ...([[347, 392], [347, 187]] as const).map(([w, h], i) => ({ ad: `canli_iki${i}`, widget: 'PetWidget', w, h, saat: OGLE, live: { house: true }, durumlar: [{ ...oda(13), pet: { ...oda(13).pet, ate: { day: dayKey(OGLE), count: 1 } }, pair: { ...cift([]).pair, guest: { ...guest, from: OGLE, until: OGLE + 8 * 3600000 } } }], kareler: [0, 12, 19, 28].map(k => [k * 260 + 100, 0]) as Case['kareler'] })),
  { ad: 'canli_kedi', widget: 'PetWidget', w: 160, h: 184, saat: OGLE, live: { house: true }, durumlar: [{ pet: { ...base.pet, kind: 'kedi', act: null, ate: { day: dayKey(OGLE), count: 1 } } }], kareler: [0, 2, 5, 6, 7, 13, 14, 15, 25].map(k => [k * 520 + 100, 0]) as Case['kareler'] },
  { ad: 'canli_yak', widget: 'PetWidget', w: 160, h: 184, saat: OGLE, live: { house: true }, durumlar: [{ pet: { ...base.pet, kind: 'yak', act: null, ate: { day: dayKey(OGLE), count: 1 } } }], kareler: [0, 2, 4, 5, 13, 14, 26, 27, 28].map(k => [k * 420 + 100, 0]) as Case['kareler'] },
  { ad: 'pet', widget: 'PetWidget', w: 160, h: 184, durumlar: [{ skins: { PetWidget: { look: 1 } } }], kareler: [[100, 0], [550, 0], [1000, 0], [1450, 0]] },
  // Odası: boş, dolu, gece, kedi; gezintideyken boş oda
  ...([[160, 184], [347, 187], [347, 392], [347, 110]] as const).map(([w, h], i) => ({ ad: `oda${i}`, widget: 'PetWidget', w, h, saat: new Date(2026, 11, 24, 12, 5).getTime(), durumlar: [oda(13), ...(['kedi', 'yak'] as const).map(kind => ({ ...oda(6), pet: { ...oda(6).pet, kind, name: kind === 'kedi' ? 'Piksel' : 'Ironing', album: esyali(kind, 6) } }))], kareler: [[0, 0], [50, 1], [100, 2]] as [number, number][] })),
  { ad: 'odagece', widget: 'PetWidget', w: 347, h: 187, saat: new Date(2026, 11, 24, 19, 5).getTime(), durumlar: [oda(13), { ...oda(13), pair: { ...cift([]).pair, guest: { ...guest, until: new Date(2026, 11, 25, 8).getTime() } } }], kareler: [[0, 0], [50, 1]] },
  // Uyuyan petin rüyası: konserli gün, sevilince uyanır, yine dalar; dron uçurulan gün odasında
  ...([[347, 187], [160, 184], [347, 110], [160, 392]] as const).map(([w, h], i) => ({ ad: `ruya${i}`, widget: 'PetWidget', w, h, saat: new Date(2026, 11, 24, 23, 30).getTime(), live: { house: true }, dokun: [[w / 2, 40]] as [number, number][], durumlar: [{ todos: [{ id: 1, text: 'Mor ve Ötesi konseri', done: true, did: '2026-12-24', day: '2026-12-24', time: '20:00' }], pet: { ...base.pet, act: null } }, { ...oda(6), pet: { ...oda(6).pet, kind: 'kedi', name: 'Piksel', act: null, album: esyali('kedi', 6) }, flights: [{ id: 1, from: new Date(2026, 11, 24, 14).getTime(), to: new Date(2026, 11, 24, 14, 20).getTime(), place: 'Park' }] }, { pet: { ...base.pet, act: { what: 'sevgi', at: new Date(2026, 11, 24, 23, 29, 50).getTime() } } }] as Case['durumlar'], kareler: [[0, 0], [50, 2], [100, 0], [150, 1]] as Case['kareler'] })),
  { ad: 'odabos', widget: 'PetWidget', w: 160, h: 184, saat: disari, live: disarda, durumlar: [{ ...oda(4), pet: { ...evde, album: esyali('claude', 4) } }], kareler: [[0, 0]] },
  { ad: 'ucak', widget: 'PetWidget', w: 160, h: 184, durumlar: [gezi('claude', 'kimono', 0.2)], kareler: [0, 2, 4, 6, 8, 10].map(k => [k * BEAT + 100, 0]) as Case['kareler'] },
  { ad: 'araba', widget: 'PetWidget', w: 160, h: 184, durumlar: [gezi('yak', 'cicek', 0.75), gezi('claude', 'pijama', 0.5)], kareler: [[100, 0], [550, 0], [1000, 0], [1450, 0], [1500, 1], [1950, 1], [2400, 1], [2850, 1]] },
  { ad: 'tekne', widget: 'PetWidget', w: 347, h: 187, durumlar: [gezi('kedi', 'tekne', 0.3)], kareler: [[100, 0], [550, 0], [1000, 0]] },
  { ad: 'roket', widget: 'PetWidget', w: 347, h: 187, durumlar: [gezi('claude', 'uzay', 0.25)], kareler: [[100, 0], [550, 0]] },
  { ad: 'yakin', widget: 'PetWidget', w: 160, h: 184, durumlar: [gezi('kedi', 'kale', 0.5), gezi('claude', 'teras', 0.12), gezi('claude', 'maden', 0.3), gezi('claude', 'sorf', 0.8)], kareler: [[0, 0], [100, 1], [200, 2], [300, 3]] },
  { ad: 'tepe', widget: 'UfukWidget', w: 347, h: 187, saat: disari, live: disarda, dokun: [[60, 120], [60, 165], [300, 140]], durumlar: [{ pet: evde }], kareler: [[0, 0], [600, 0], [1200, 0], [2400, 0], [3600, 0]] },
  // Ufukta ne var: boş cumartesi, sınav gecesi, yılbaşı gecesi petle, dar boyda sınav sabahı. Yakın tepedekine dokununca o iş açılır
  ...([[[2026, 11, 26, 10, 10], 347, 187, [[300, 90], [60, 150]]], [[2027, 0, 18, 22, 12], 347, 187, [[96, 52], [96, 62], [96, 72], [96, 80], [62, 60], [300, 60], [60, 150]]], [[2026, 11, 31, 21, 40], 347, 187, [[60, 60]]], [[2027, 0, 19, 8, 40], 160, 184, [[45, 80]]]] as [number[], number, number, [number, number][]][]).map(([[y, m, d, hh, mm], w, h, dokun], i) => ({ ad: `ufukta${i}`, widget: 'UfukWidget', w, h, dokun, saat: new Date(y, m, d, hh, mm).getTime(), live: { events: [], hills: true } as Live, durumlar: [{ weather: { ...hava(new Date(y, m, d, hh, mm).getTime()), hours: hava(new Date(y, m, d, hh, mm).getTime()).hours.map(x => ({ ...x, code: 2 })) }, lessons: [], pet: { ...base.pet, visit: i === 2, home: 0, act: null }, todos: ['2027-01-19', '2027-01-20', '2027-01-21'].map((day, id) => ({ id: id + 1, text: `ALMANCA online değerlendirme ${id + 1}`, done: false, day, time: '09:30' })), skins: { UfukWidget: { look: 3 } } }], kareler: [[0, 0]] as Case['kareler'] })),
  { ad: 'isikli_agac', widget: 'AgacWidget', w: 160, h: 184, saat: new Date(2026, 11, 31, 21, 40).getTime(), dokun: [[80, 90]], durumlar: [{ skins: { AgacWidget: { look: 0 } } }], kareler: [[0, 0]] },
  { ad: 'kose', widget: 'PetWidget', w: 160, h: 184, saat: disari, live: disarda, durumlar: [{ pet: { ...evde, kind: 'claude' } }, { pet: { ...evde, kind: 'kedi', name: 'Piksel' } }, { pet: { ...evde, kind: 'yak', name: 'Ironing' } }], kareler: [[0, 0], [100, 1], [200, 2]] },
  // Gezinin başka boyutları
  ...([[347, 392, 'claude', 'maden', 0.3], [160, 392, 'yak', 'deniz', 0.7], [347, 110, 'kedi', 'kabak', 0.2], [110, 90, 'yak', 'dag', 0.3], [347, 187, 'claude', 'yaz', 0.5], [160, 184, 'yak', 'uzay', 0.2]] as const).map(([w, h, kind, id, part], i) => ({ ad: `boy_${i}`, widget: 'PetWidget', w, h, durumlar: [gezi(kind, id, part)], kareler: [[0, 0]] as Case['kareler'] })),
  { ad: 'ikimiz', widget: 'IkimizWidget', w: 160, h: 184, live: { pair: { sketches: { b: kalp } } }, dokun: [[80, 60], [98, 157], [134, 157]], durumlar: [{ pair: INITIAL.pair }, cift([{ id: 'b', mine: false, what: 'cizim', at: now }]), cift([{ id: 'c', mine: false, what: 'not', at: now, text: 'Akşam arar mısın? Sesini özledim' }]), cift([{ id: 'b', mine: false, what: 'cizim', at: now }, { id: 'd', mine: true, what: 'kalp', at: now }, { id: 'e', mine: false, what: 'kalp', at: now }])], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'sarki', widget: 'IkimizWidget', w: 160, h: 184, dokun: [[80, 70]], dondur: [-1080, 0], live: { pair: { photos: { b: manzara } } }, durumlar: [cift([{ id: 'b', mine: false, what: 'sarki', at: now, text: SARKI }]), cift([{ id: 'x', mine: false, what: 'sarki', at: now, text: SARKI }]), { ...cift([{ id: 'b', mine: false, what: 'sarki', at: now, text: SARKI }, { id: 'c', mine: true, what: 'not', at: now, text: 'Çok güzel' }]), skins: { IkimizWidget: { look: 1 } } }], kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'sarki2', widget: 'IkimizWidget', w: 347, h: 187, dokun: [[90, 70]], live: { pair: { photos: { b: manzara } } }, durumlar: [cift([{ id: 'b', mine: false, what: 'sarki', at: now, text: SARKI }])], kareler: [[0, 0]] },
  // İkinizin yumurtası: çatlak, aralanan kabuk, çıkan. Duvarda düğmelerin yanında, “Yuva”da iki petin arasında
  ...([[[2026, 11, 29, 19], 160, 1], [[2026, 11, 31, 21], 160, 1], [[2026, 11, 29, 19], 347, 3], [[2026, 11, 31, 21], 347, 3], [[2027, 0, 1, 10], 347, 3], [[2027, 0, 1, 10], 160, 1]] as [number[], number, number][]).map(([d, w, look], i) => {
    const saat = new Date(d[0], d[1], d[2], d[3]).getTime();
    return { ad: `yumurta${i}`, widget: 'IkimizWidget', w, h: 184, saat, dokun: [[80, 60], [w - 30, 157]] as [number, number][], durumlar: [{ ...cift([{ id: 'c', mine: false, what: 'not', at: saat - 9e6, text: 'Tamam' }, { id: 'd', mine: true, what: 'not', at: saat - 8e6, text: 'Akşam arıyorum' }]), skins: { IkimizWidget: { look } } }], kareler: [[0, 0]] as [number, number][] };
  }),
  { ad: 'yarim', widget: 'IkimizWidget', w: 160, h: 184, dokun: [[80, 70]], live: { pair: { sketches: { b: kalp } } }, durumlar: [cift([{ id: 'b', mine: false, what: 'cizim', at: now, half: true }])], kareler: [[0, 0]] },
  { ad: 'foto', widget: 'IkimizWidget', w: 160, h: 184, live: { pair: { photos: { b: manzara } } }, durumlar: [cift([{ id: 'b', mine: false, what: 'foto', at: now }])], kareler: [[0, 0]] },
  { ad: 'foto2', widget: 'IkimizWidget', w: 347, h: 187, live: { pair: { photos: { b: manzara } } }, durumlar: [cift([{ id: 'b', mine: false, what: 'foto', at: now }])], kareler: [[0, 0]] },
  { ad: 'kutu', widget: 'IkimizWidget', w: 160, h: 184, durumlar: [cift([{ id: 'b', mine: false, what: 'not', at: now, text: 'x', open: now + 7500000 }]), cift([{ id: 'b', mine: false, what: 'not', at: now, text: 'x', open: now + 3 * 86400000 }])], kareler: [[0, 0], [50, 1]] },
  { ad: 'kutu2', widget: 'IkimizWidget', w: 347, h: 187, dokun: [[230, 157], [272, 157], [314, 157]], durumlar: [cift([{ id: 'b', mine: false, what: 'not', at: now, text: 'x', open: now + 7500000 }])], kareler: [[0, 0]] },
  { ad: 'belirir', widget: 'IkimizWidget', w: 160, h: 184, live: { pair: { sketches: { b: kalp }, drawing: true } }, durumlar: [cift([{ id: 'b', mine: false, what: 'cizim', at: now }])], kareler: [[0, 0], [1500, 0], [2700, 0], [4500, 0]] },
  { ad: 'misafir', widget: 'PetWidget', w: 347, h: 187, dokun: [[60, 100], [150, 100]], live: { house: true }, durumlar: [{ pet: { ...base.pet, act: null, trip: stay }, pair: { ...cift([]).pair, guest } }, { pet: { ...base.pet, act: null, trip: stay }, pair: cift([]).pair }, { pair: { ...cift([]).pair, guest } }], kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'misafir2', widget: 'PetWidget', w: 160, h: 184, live: { house: true }, durumlar: [{ pair: { ...cift([]).pair, guest } }, { pet: { ...base.pet, act: null, trip: stay }, pair: cift([]).pair }, { pair: { ...cift([]).pair, guest }, skins: { PetWidget: { look: 1 } } }], kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'cicek', widget: 'CicekWidget', w: 160, h: 184, durumlar: [0, 2, 9, 18, 30, 45].map(k => bahce(k)), kareler: [[0, 0], [50, 1], [100, 2], [150, 3], [200, 4], [250, 5]] },
  { ad: 'cicek2', widget: 'CicekWidget', w: 347, h: 187, durumlar: [bahce(36), { ...bahce(36), skins: { CicekWidget: { look: 1 } } }, { pair: INITIAL.pair }], kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'kavusma', widget: 'KavusmaWidget', w: 347, h: 187, durumlar: [kavus(12, 14), kavus(3, 14), kavus(0, 14), kavus(12, 14, false)], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'kavusma2', widget: 'KavusmaWidget', w: 160, h: 184, dokun: [[80, 90]], durumlar: [kavus(12, 14), kavus(1, 14), kavus(0, 14), { pair: cift([]).pair }], kareler: [[0, 0], [2000, 0], [4300, 0], [6400, 0], [6450, 1], [6500, 2], [6550, 3]] },
  { ad: 'kavusma3', widget: 'KavusmaWidget', w: 347, h: 187, durumlar: [0, 1, 2].map(i => ({ ...kavus([12, 3, 0][i], 14), skins: { KavusmaWidget: { look: 1 } } })), kareler: [[0, 0], [50, 1], [100, 2]] },
  ...([[347, 152], [160, 184]] as const).flatMap(([w, h], i) => [
    // Pazartesi 09.05, 10.00, 11.30 ve cuma akşamı
    ...[['a', 9, 5, 21], ['b', 10, 0, 21], ['c', 11, 30, 21], ['d', 19, 0, 25]].map(([k, hour, min, day]) => ({ ad: `ders${i}${k}`, widget: 'DersWidget', w, h, saat: new Date(2026, 11, Number(day), Number(hour), Number(min)).getTime(), dokun: [[80, 90]] as [number, number][], durumlar: [{ lessons: DERS }, { lessons: DERS, skins: { DersWidget: { look: 1 } } }], kareler: [[0, 0], [50, 1]] as [number, number][] })),
  ]),
  { ad: 'yuru', widget: 'YuruyusWidget', w: 347, h: 187, dokun: [[80, 90]], durumlar: [yuru(54000, 34000), yuru(400000, 380000), yuru(0, 0), yuru(54000, 34000, false)], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'yuru2', widget: 'YuruyusWidget', w: 160, h: 184, durumlar: [yuru(54000, 34000), yuru(400000, 380000), { pair: cift([]).pair }, { pair: INITIAL.pair }], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'yuru3', widget: 'YuruyusWidget', w: 160, h: 184, durumlar: [yuru(54000, 34000), yuru(400000, 380000), yuru(150000, 0)].map(x => ({ ...x, skins: { YuruyusWidget: { look: 1 } } })), kareler: [[0, 0], [50, 1], [100, 2]] },
  ...([[347, 187], [160, 184], [339, 110]] as const).flatMap(([w, h], i) => [
    { ad: `yalniz_yuru${i}`, widget: 'YuruyusWidget', w, h, dokun: [[80, 90]] as [number, number][], durumlar: [{}, adim(33000), adim(90000, 60000), { ...adim(33000), skins: { YuruyusWidget: { look: 1 } } }], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] as [number, number][] },
    { ad: `yalniz_kavusma${i}`, widget: 'KavusmaWidget', w, h, dokun: [[80, 90]] as [number, number][], durumlar: [{}, bekle(9, 14, 39.93, 32.86), bekle(3, 14), bekle(0, 14, 39.93, 32.86)], kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] as [number, number][] },
    { ad: `yalniz_liste${i}`, widget: 'OrtakWidget', w, h, dokun: [[60, 62], [127, 25]] as [number, number][], durumlar: [{}, { ...kendi, skins: { OrtakWidget: { look: 1 } } }, kendi], kareler: [[0, 0], [50, 1], [100, 2]] as [number, number][] },
  ]),
  // Son durumda iki satıra, artıya ve başlığa dokunulur
  { ad: 'ortak', widget: 'OrtakWidget', w: 347, h: 152, dokun: [[200, 25], [140, 60], [88, 35], [60, 130]], durumlar: ORTAK, kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'tek_ortak', widget: 'OrtakWidget', w: 339, h: 110, dokun: [[200, 25], [140, 60], [83, 31], [60, 85]], durumlar: ORTAK, kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'ortak2', widget: 'OrtakWidget', w: 160, h: 184, dokun: [[60, 62], [27, 164], [127, 25], [50, 25]], durumlar: ORTAK, kareler: [[0, 0], [50, 1], [100, 2], [150, 3]] },
  { ad: 'duvar', widget: 'IkimizWidget', w: 347, h: 187, live: { pair: { sketches: { b: kalp } } }, durumlar: [{ ...cift([{ id: 'b', mine: false, what: 'cizim', at: now }, { id: 'c', mine: true, what: 'not', at: now, text: 'Yoldayım' }, { id: 'b', mine: false, what: 'cizim', at: now }, { id: 'd', mine: false, what: 'not', at: now, text: 'Bugün gökyüzü çok güzeldi' }]), skins: { IkimizWidget: { look: 1 } } }, cift([{ id: 'b', mine: false, what: 'cizim', at: now }])], kareler: [[0, 0], [50, 1]] },
  // Mangala: ilk kuyuya, son kuyuya, köşedeki düğmeye ve üst sıraya dokunulur
  ...([['mangala', 347, 187, [[78, 150], [268, 150], [276, 92], [170, 40]]], ['mangala2', 160, 184, [[80, 60], [136, 24]]], ['mangala3', 347, 110, [[125, 80], [27, 88]]], ['mangala4', 347, 187, [[173, 132], [276, 26]]]] as [string, number, number, [number, number][]][]).map(([ad, w, h, dokun], i) => ({ ad, widget: 'IkimizWidget', w, h, dokun, durumlar: (i < 3 ? ['3450414215453', '352152415325155'] : ['3450355022244314035554554513545413332243345454535', '3450350142213445445330230545525211112']).map((moves, n) => ({ mangala: { ...INITIAL.mangala, n: i < 3 ? n * 2 : 0, moves }, skins: { IkimizWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'] })),
  // Arkadaşınla: sıra sende, sonra onda; ondayken her yeri oyunu açar
  { ad: 'mangala5', widget: 'IkimizWidget', w: 347, h: 187, dokun: [[78, 150]], durumlar: [['3450414215', 1], ['2', 0]].map(([moves, first]) => ({ pair: { ...cift([]).pair, game: { n: 1, first: first as 0 | 1, moves: String(moves), owed: '' as const, knows: true, at: now } }, mangala: { ...INITIAL.mangala, foe: 'arkadas' as const }, skins: { IkimizWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1]] },
  { ad: 'mangalakapi', widget: 'IkimizWidget', w: 347, h: 187, dokun: [[195, 158], [235, 158], [275, 158], [315, 158]], live: { pair: { photos: { b: manzara } } }, durumlar: [{ pair: INITIAL.pair }, cift([{ id: 'b', mine: false, what: 'foto', at: now }])], kareler: [[0, 0], [50, 1]] },
  { ad: 'geliyor', widget: 'IkimizWidget', w: 347, h: 187, live: { pair: { arriving: true } }, durumlar: [cift([]), cift([], false)], kareler: [[0, 0], [2000, 0], [4000, 0], [7600, 0], [7700, 1], [10000, 1]] },
  { ad: 'geliyor2', widget: 'IkimizWidget', w: 160, h: 184, live: { pair: { arriving: true } }, durumlar: [cift([])], kareler: [[0, 0], [3000, 0], [6000, 0]] },
  { ad: 'goturuyor', widget: 'PetWidget', w: 160, h: 184, live: { house: true }, durumlar: [{ pair: { ...cift([]).pair, flight: { from: now - 60000, back: now + 180000 } } }], kareler: [[0, 0], [3000, 0], [6000, 0]] },
  { ad: 'kaca', widget: 'PilWidget', w: 347, h: 187, live: { battery: { level: 58, charging: false, heat: 31 }, events: [{ id: '', title: 'Halı saha', begin: now + 5 * 3600000, end: now + 9 * 3600000, allDay: false, color: '#FFD58A' }] } as Live, durumlar: [{ skins: { PilWidget: { look: 5 } }, charge: { list: [94, 88, 82, 76, 70, 64, 60].map((level, i): [number, number] => [now - (7 - i) * 3000000, level]), hours: 30, drop: 150 } }], kareler: [[0, 0]] },
  { ad: 'kare', widget: 'BolumWidget', w: 347, h: 187, live: { shows: { 5: PICTURES.dizi } } as Live, durumlar: [7, 8, 13].map(at => ({ skins: { BolumWidget: { look: 2 } }, shows: [{ id: 5, title: 'Violet Evergarden', at, total: 13 }] })), kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'bolum', widget: 'BolumWidget', w: 347, h: 152, dokun: [[250, 125], [135, 125]], durumlar: [{ shows: [{ id: 21827, title: 'Violet Evergarden', at: 7, total: 13, color: '#6b8fbf' }] }, { shows: [{ id: 21827, title: 'Violet Evergarden', at: 13, total: 13, color: '#6b8fbf' }] }, { shows: [] }], kareler: [[0, 0], [50, 1], [100, 2]] },
  { ad: 'piller', widget: 'DefterWidget', w: 347, h: 187, dokun: [[40, 130]], durumlar: [{ skins: { DefterWidget: { look: 3 } }, packs: { ...base.packs, kinds: [{ name: '', count: 6 }, { name: '', count: 0 }], list: [now - 30 * 3600000, now - 3600000, now - 3600000, 0, 0, -1] } }], kareler: [[0, 0], [50, 0]] },
  { ad: 'piller2', widget: 'DefterWidget', w: 160, h: 184, dokun: [[80, 100]], durumlar: [{ skins: { DefterWidget: { look: 3 } }, packs: { ...base.packs, kinds: [{ name: '4S 1500', count: 5 }, { name: 'Mavic', count: 3 }], list: [now - 30 * 3600000, now - 3600000, now - 3600000, 0, 0, -1, 0, 0] } }], kareler: [[0, 0]] },
  { ad: 'defter', widget: 'DefterWidget', w: 160, h: 184, dokun: [[80, 160]], durumlar: [{ flights: ucuslar }, { flights: ucuslar, aloft: now - 252000 }, { flights: ucuslar, skins: { DefterWidget: { look: 1 } } }, { flights: [] }], kareler: [[0, 0], [50, 1], [3050, 1], [3100, 2], [3150, 3]] },
  // Ajanda'nın bileti, önce boş; dolusunda işe ve çal düğmesine dokunulur
  ...([[347, 187, 0.6, 0.52], [160, 184, 0.85, 0.63], [160, 152, 0.85, 0.42], [347, 392, 0.87, 0.42], [160, 392, 0.85, 0.76], [339, 110, 0.6, 0.55], [110, 90, 0.5, 0.5]] as const).map(([w, h, x, y], i) => ({
    ad: `bilet_${i}`, widget: 'AjandaWidget', w, h, saat: KONSER, live: { events: [] }, dokun: [[w * 0.2, h * 0.2], [w * x, h * y]] as [number, number][],
    durumlar: [{}, { todos: [{ id: 1, text: 'Poyraz Konseri', done: false, day: '2027-03-12', time: '20:30' }, { id: 2, text: 'Çevrim içi değerlendirme', done: false, day: '2027-03-16', time: '14:00' }] }].map(d => ({ ...d, weather: hava(KONSER), skins: { AjandaWidget: { look: 2 } } })), kareler: [[0, 0], [50, 1]] as Case['kareler'],
  })),
  // Sınavın akşamı (alarm kurulu) ve son saati: sayaç işler, bakılacakların ilkine ve sonuncusuna dokunulur
  ...([[347, 187, 0.05, 0.6], [347, 152, 0.05, 0.6], [339, 110, 0.05, 0.6], [160, 184, 0.5, 0.5], [160, 152, 0.15, 0.85], [347, 392, 0.1, 0.9], [160, 392, 0.5, 0.5]] as const).flatMap(([w, h, x, x2], i) => (['aksam', 'sabah'] as const).map(ad => ({
    ad: `sinav_${i}${ad}`, widget: 'AjandaWidget', w, h, saat: ad === 'sabah' ? SINAV : SINAV - 11.5 * 3600000, live: { events: [], alarm: SINAV - 3720000 } as Live, dokun: (ad === 'sabah' ? [[w * x, i === 3 || i === 6 ? h * 0.62 : h - (i === 5 ? 135 : 12)], [w * x2, h - (i === 5 ? 135 : 12)]] : []) as [number, number][],
    durumlar: [{ todos: [16, 17].map(day => ({ id: day, text: `ALMANCA online değerlendirme ${day - 15}: bağlantı için dersin sayfasına bak`, done: false, day: `2027-03-${day}`, time: '09:30' })), bag: { list: ['Şarj', 'İnternet', 'Kimlik'], day: '2027-03-16', done: ['Şarj'] }, weather: hava(SINAV - 12 * 3600000), skins: { AjandaWidget: { look: 2 } } }], kareler: [[0, 0]] as Case['kareler'],
  }))),
  // Harcama: dağılım, sınırı aşan ve duran hâli; tutar adımı; az önce yazılan. En küçüğünde dokununca türler açılır
  ...([[160, 184], [347, 152], [110, 90], [339, 110]] as const).flatMap(([w, h], i) => {
    const ortak = { widget: 'HarcamaWidget', w, h, saat: now, dokun: [[w * 0.2, h * 0.16], [w * 0.8, h * 0.3], [w * 0.2, h * 0.62], [w * 0.85, h * 0.88]] as [number, number][] };
    return [
      { ...ortak, ad: `harcama_${i}`, durumlar: [{ ...harca(), skins: { HarcamaWidget: { look: 1 } } }, harca({ limit: 5000 }), harca()], kareler: [[0, 0], [50, 1], [100, 2]] as Case['kareler'] },
      ...[0, 7].map(id => ({ ...ortak, ad: `harcama_${i}${id ? 'geri' : 'tutar'}`, durumlar: [harca({ step: { at: now, kind: 'yemek', id } })], kareler: [[0, 0]] as Case['kareler'] })),
    ];
  }),
  // Evdeki kart: değere dokununca sıradaki, adına dokununca ayar, düğmesine dokununca basış
  ...([[160, 184], [347, 187], [347, 110], [110, 90]] as const).map(([w, h], i) => ({ ad: `devre_${i}`, widget: 'DevreWidget', w, h, dokun: [[50, h * 0.45], [50, 14], [w - 50, h - 25]] as [number, number][], durumlar: [...[2, 1, 0].map(device => ({ devices: KARTLAR, device })), { devices: [] }, { devices: KARTLAR.slice(0, 1) }], kareler: [[0, 0], [50, 1], [100, 2], [150, 3], [200, 4]] as Case['kareler'] })),
  ...(['bas', 'oldu', 'sessiz'] as const).map(card => ({ ad: `devre_${card}`, widget: 'DevreWidget', w: 160, h: 184, live: { card }, dokun: [[80, 160]] as [number, number][], durumlar: [{ devices: KARTLAR }], kareler: [[0, 0]] as Case['kareler'] })),
  // Uygulamanın kendi çizim parçası (SvgView.kt): örnekler ve oynayan hava simgesi
  ...['SaatHavaWidget', 'UfukWidget', 'CarkWidget', 'PetWidget'].map(x => ({ ad: `gorunum_${x}`, widget: x, w: 339, h: 184, svg: [previewOf(x, base, 339, 184).svg], every: 0, kareler: [[300, 0]] as Case['kareler'] })),
  // Masadaki ekranın ayar sayfasındaki resmi (ekran.ts)
  ...KINDS.map((kind, i) => ({ ad: `gorunum_masa_${kind}`, widget: 'DevreWidget', w: 180, h: 180, svg: [faceSvg(kind, { open: [1, 0.6, 0][i], sad: false, dark: i === 2, part: i === 1 ? 0.4 : undefined })], every: 0, kareler: [[300, 0]] as Case['kareler'] })),
  { ad: 'gorunum_simge', widget: 'SaatHavaWidget', w: 120, h: 120, svg: skyMoves(themeOf('cam'), 61, true).frames, every: 160, kareler: [[300, 0], [480, 0], [660, 0]] },
  // Her widget bir kez, varsayılan boyutunda
  ...EVERY.map(x => ({ ad: `hepsi_${x.name}`, widget: x.name, w: x.w, h: x.h, live: { events: [], flows: true, hills: true, house: true, battery: { level: 62, charging: false, heat: 31 } } as Live, kareler: [[0, 0]] as Case['kareler'] })),
];
async function main() {
  const cases = casesOf(await picture(VIEW, 360), await Promise.all(COLOURS.map(c => picture(c, 64))));
  const only = process.argv[3]?.split(',');
  const clock = Date.now;
  const build = () => cases.filter(c => (only ? only.some(o => (o.endsWith('_') ? c.ad.startsWith(o) : c.ad === o)) : !/^(hepsi|gorunum|boy)_/.test(c.ad) && !c.doku)).map(({ durumlar = [{}], live = {}, saat, canli, ...c }) => {
    if (saat) Date.now = () => saat;
    // JS, telefondaki gibi, düzeltilmiş boyutu alır
    const draw = (d: Partial<State>, from: Live) => buildWidgetTree(renderWidget(c.widget, { ...base, ...d }, Math.round(c.w * 0.981), Math.round(c.h * 0.981), from) as never);
    const agaclar = canli ? canli.map((from, i) => { Date.now = () => now + c.kareler.find(k => k[1] === i)![0]; return draw(durumlar[0], from); }) : durumlar.map(d => draw(d, live));
    Date.now = clock;
    return { ...c, agaclar, tik: !!canli };
  });
  // Petin gerçek duruşları (poz.ts): Kotlin'in yerini tutan sahte, istenenleri toplar; Poz.java onları gerçekten çizer ve @POZ@ yerine
  // klasörünü yazar. İlk turda widget'lar eski kareleriyle kurulur, ikincide dosyalar hazırmış gibi
  const poz: Record<string, object> = {};
  const files = (key: string, count: number) => Array.from({ length: count }, (_, i) => `file://@POZ@/${key}_${i}.png`);
  NATIVE.draw = async (key, look, frames) => { poz[key] = { key, look, frames }; return files(key, frames.length); };
  NATIVE.files = (key, count) => (poz[key] ? files(key, count) : []);
  build();
  // Film şeritleri: üç pet, ikişer kıyafet
  const films = ([['claude', 'hirka'], ['claude', 'kis'], ['kedi', 'sade'], ['kedi', 'gozluk'], ['yak', 'sade'], ['yak', 'profesor']] as const).map(([kind, outfit]) => {
    aliveOf(kind, 'dur', outfit);
    const [script, old] = [scriptOf(kind, artOf(kind, 'dur', outfit)), motionOf(kind, 'dur', outfit)];
    const key = aliveOf(kind, 'dur', outfit)?.frames[0].file?.split('/').pop()?.split('_')[0];
    return { ad: `${kind}_${outfit}`, key, every: script.every, order: script.order, eski: { every: old.every, kare: old.frames.length, resim: new Set(old.frames.map(f => [f.art, f.sx, f.sy, f.turn, f.dx, f.dy].join())).size } };
  });
  // Yürüyen pet: sekiz adım, sonra soluklanıp göz kırpar
  const walks = (['claude', 'kedi', 'yak'] as const).map(kind => {
    const way = [0, 1, 2, 3, 4, 5, 6, 7];
    walkFor(kind, plainOf(kind), way, way);
    const key = walkFor(kind, plainOf(kind), way, way).frames[0].file?.split('/').pop()?.split('_')[0];
    return { ad: `yuru_${kind}`, key, every: BEAT, order: [0, 1, 0, 1, 0, 1, 0, 1, 2, 3, 2, 4, 2, 3], eski: { every: BEAT, kare: 14, resim: 4 } };
  });
  const drawn = build();
  writeFileSync('araclar/cikti/android/poz.json', JSON.stringify({ sets: Object.values(poz), films: [...films, ...walks] }));
  mkdirSync('araclar/cikti/android', { recursive: true });
  writeFileSync('araclar/cikti/android/sahne.json', JSON.stringify(drawn));
}
main();
