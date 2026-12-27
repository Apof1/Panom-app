// npm run cizim [tema] [yazı tipi] [Cark,Pet] [17:10]: bütün ya da adı geçen widget'ları altı boyutta araclar/cikti/ içine çizer (dolu ve boş hâliyle). Saat verilirse cama o anın ışığı vurur; önüne HAVA=63,8 yazılırsa (ornek.ts) camda o hava vardır.
// npm run onizleme: assets/widget/ içindeki, Android'in widget listesinde görünen resimleri yeniler; bir de duvar kâğıdı listesindekini.
import { existsSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

import { onGlass } from '../src/core/cam-hava';
import { LOOKS, PANELS } from '../src/core/catalog';
import { SPENDS, spendPanel } from '../src/core/harcama';
import { paperAt } from '../src/core/kagit';
import { drawNotes, drawWeather, type Drawing } from '../src/core/drawings';
import type { Layer } from '../src/core/oda';
import type { Live } from '../src/core/panels';
import { sampleOf } from '../src/core/ornek';
import { fromRows } from '../src/core/rates';
import { INITIAL, dayKey, tickHabit, type State } from '../src/core/store';
import { lightOf } from '../src/core/isik';
import { setFont, setLight } from '../src/core/svg';
import { PET_H, PET_W, type Motion } from '../src/core/character';
import { hava } from './ornek';

const [mode, theme, font, only, clock] = process.argv.slice(2);
setFont(font);
const now = Date.parse(`${process.env.GUN ?? '2026-12-22'}T${clock || '13:20'}:30+03:00`);
const DAY = 86400000;
const HOUR = 3600000;
const SCALE = 2;
const SIZES = [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392], [110, 90]];

// Windows'ta "sans-serif" tırnaklı bir yazı tipine düşüyor, telefondaki Roboto'ya benzeyeni adıyla iste
const ink = (svg: string) => Buffer.from(svg.replaceAll('font-family="sans-serif"', 'font-family="Roboto, Segoe UI, Arial, sans-serif"'));
/** Android'in oynattığı parçaların ilk karesi: pet resmi ya da çizim */
async function pets(d: Drawing, k: number) {
  return Promise.all(
    (d.natives ?? []).filter(v => v.action === 'FLIP').map(async v => {
      const f = (v.data as unknown as Motion).frames[0] as Motion['frames'][number] & { x?: number; y?: number };
      // w, h verilmişse alanın içinde gezen küçük resimdir
      const [w, h] = [Math.round(Number(v.data.w ?? v.w) * k), Math.round(Number(v.data.h ?? v.h) * k)];
      const at = { left: Math.round((v.x + (f.x ?? 0)) * k), top: Math.round((v.y + (f.y ?? 0)) * k) };
      if ('svg' in f) return { input: await sharp(Buffer.from(String(f.svg))).resize(w, h).png().toBuffer(), ...at };
      const over = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PET_W} ${PET_H}" width="${w}" height="${h}">${f.over}</svg>`);
      return { input: await sharp(`assets/pet/${f.art}.webp`).resize(w, h).composite([{ input: over }]).png().toBuffer(), ...at };
    }),
  );
}
/** Kayan listenin bütünüyle görünen satırları */
async function rows({ list }: Drawing, k: number) {
  const layers: { input: Buffer; left: number; top: number }[] = [];
  let y = 0;
  for (const row of list?.rows ?? []) {
    if (y + row.h > list!.h) break;
    layers.push({ input: await sharp(ink(row.svg)).resize(Math.round(list!.w * k), Math.round(row.h * k)).png().toBuffer(), left: Math.round(list!.x * k), top: Math.round((list!.y + y) * k) });
    y += row.h;
  }
  return layers;
}
const LISTS = [['Gece yolu', '#1B1440', '#C2347A', '#FFB36B'], ['Kahve ve kod', '#5B3A29', '#D9A066', '#FFF1D6'], ['Anadolu rock', '#7A1F1F', '#F2994A', '#2B2B2B'], ['Yağmurlu gün', '#24435B', '#7FB7BE', '#E8F1F2'], ['Spor', '#0B5D3B', '#B6E34F', '#FFFFFF'], ['Anime açılışları', '#3B1D6E', '#FF7AB6', '#FFE3A3'], ['Yeni liste', '#333333', '#888888', '#FFFFFF'], ['Uyku', '#0B2545', '#13315C', '#EEF4ED'], ['Düğün', '#A23E48', '#FFD9A0', '#FFFFFF']];
const png = (svg: string) => sharp(Buffer.from(svg)).png().toBuffer();
/** Zemindeki hazır resimler: petin odası, kartpostal */
async function ground(d: Drawing, w: number, h: number) {
  const layers = (d.natives?.find(v => v.action === 'ROOM')?.data.layers ?? []) as Layer[];
  const images = await Promise.all(
    layers.map(async l => {
      const file = ['pet', 'kart'].map(x => `assets/${x}/${l.art}.webp`).find(x => existsSync(x));
      const data = await sharp(file).resize(Math.round(l.w * SCALE), Math.round(l.h * SCALE), { fit: 'fill' }).png().toBuffer();
      return `<image x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" href="data:image/png;base64,${data.toString('base64')}"/>`;
    }),
  );
  return png(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * SCALE}" height="${h * SCALE}" viewBox="0 0 ${w} ${h}"><clipPath id="k"><rect width="${w}" height="${h}" rx="24"/></clipPath><g clip-path="url(#k)">${images.join('')}</g></svg>`);
}

async function main() {
  const picture = (await sharp(await png('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#B0563F"/><circle cx="210" cy="120" r="60" fill="#FFD58A"/><path d="M0 330L110 190L190 290L240 230L300 320L300 400L0 400Z" fill="#33415C"/></svg>')).jpeg().toBuffer()).toString('base64');
  // Kotlin'deki flowOf'un benzeri: kapağın birkaç renge inmiş, koyulmuş hâli
  const flow = (await sharp(await sharp(Buffer.from(picture, 'base64')).resize(5, 5, { fit: 'fill' }).png().toBuffer()).resize(64, 64, { fit: 'fill' }).modulate({ saturation: 1.45, brightness: 0.7 }).jpeg().toBuffer()).toString('base64');
  const app = (await png('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144"><rect width="144" height="144" rx="36" fill="#3E7BFA"/><circle cx="72" cy="72" r="34" fill="#fff"/></svg>')).toString('base64');
  let full: State = {
    ...INITIAL,
    charge: { list: [98, 96, 92, 89, 85, 82, 79].map((level, i) => [now - (7 - i) * 0.8 * HOUR, level]), hours: 30, drop: 150 },
    weather: hava(now),
    notes: [{ id: 1, text: 'Toplantı notlarını temize çek' }],
    todos: ['Süt al', 'Fatura öde', 'Rapor gönder', 'Spor'].map((text, i) => ({ id: i + 5, text, done: i === 1, ...(i === 1 ? { did: dayKey(Date.now()) } : i === 2 ? { day: '2026-12-22', time: '16:30' } : i === 3 ? { day: '2026-12-21' } : {}) })),
    countdowns: [...INITIAL.countdowns, { id: 9, name: 'Doğum günü', date: '1985-03-14', yearly: true, from: '2026-01-01' }, { id: 10, name: 'Tatil', date: '2027-01-22', yearly: false, from: '2026-12-01' }],
    water: { goal: 8, day: dayKey(now), count: 5 },
    goals: [{ id: 33, name: 'Devre Analizi sınavı', target: 9, unit: 'konu', count: 5, until: '2027-01-05', steps: ['Temel yasalar', 'Düğüm gerilimleri', 'Thevenin ve Norton', 'Laplace dönüşümü', 'Rezonans', 'Üç fazlı sistemler', 'İki kapılı devreler', 'Fourier serileri', 'Bode eğrileri'].map((text, i) => ({ text, ...(i < 5 ? { did: '2026-12-20' } : {}) })) }, { id: 30, name: '12 kitap oku', target: 12, unit: 'kitap', count: 7, until: '2027-03-01' }, { id: 31, name: 'Yeni drone için biriktir', target: 40000, unit: 'TL', count: 12500 }, { id: 32, name: '100 km koş', target: 100, unit: 'km', count: 100, won: true }],
    daily: { ...INITIAL.daily, past: { day: dayKey(now), items: [{ year: 1964, text: 'Casus uçak Lockheed SR-71 Blackbird ilk uçuşunu yaptı.', url: 'https://tr.wikipedia.org/wiki/Lockheed_SR-71_Blackbird' }] } },
    spotify: { ...INITIAL.spotify, user: 'Ben', got: now, lists: LISTS.map(([name], i) => ({ id: String(i), name, uri: `spotify:playlist:${i}`, count: 18 + i * 13, image: 'x' })), top: ['Gülümse', 'Bir Derdim Var', 'Dünyadan Uzak', 'Yalnızlık Senfonisi', 'Ankara Rüzgârı', 'Kaçak', 'Sarı Gelin', 'Resimdeki Gözyaşları'].map((title, i) => ({ uri: `spotify:track:${i}`, title, artist: ['Sezen Aksu', 'Mor ve Ötesi', 'Pinhâni', 'Cem Karaca'][i % 4] })) },
    capsules: [{ id: 20, text: 'Bu yıl kendine daha çok vakit ayır.', made: '2026-06-01', date: '2027-03-20' }],
    pet: { ...INITIAL.pet, food: 6, days: 4, ate: { day: dayKey(now), count: 1 } },
    habits: [{ id: 3, name: 'Spor', days: [] }, { id: 101, name: 'Kitap oku', days: ['2026-12-20', '2026-12-21', '2026-12-22'] }, { id: 102, name: 'İlaç', days: [] }],
    wheel: { ...INITIAL.wheel, at: 2 },
    shows: [{ id: -9, title: 'Violet Evergarden', at: 7, total: 13, cover: 'x', color: '#6b8fbf' }],
    packs: { ...INITIAL.packs, kinds: [{ name: '4S', count: 5 }, { name: 'Mavic', count: 3 }], list: [now - 30 * 3600000, now - 2 * 3600000, now - 2 * 3600000, 0, 0, now - 2 * 3600000, -1, 0] },
    flights: Array.from({ length: 14 }, (_, i) => ({ id: 200 + i, from: now - (14 - i) * 3.4 * DAY, to: now - (14 - i) * 3.4 * DAY + (4 + ((i * 7) % 11)) * 60000, place: 'Gerede', wind: 3 })),
    spends: [900, 1860, 620, 450, 1240, 70, 185].map((sum, i) => ({ id: 300 + i, day: dayKey(now - [15, 12, 8, 5, 3, 0, 0][i] * DAY), kind: SPENDS[[4, 1, 0, 3, 1, 2, 0][i]].id, sum })),
    photos: [{ id: 1, text: 'Yaz tatili' }],
    // Arkadaşı yokken: liste, beklenen gün, yürüyüş (çiçek işlerden büyür)
    errands: ['Süt', 'Ekmek', 'Kalem pil', 'Çamaşır suyu'].map((text, i) => ({ id: `e${i}`, text, done: i > 2, v: 1, mine: true })),
    waits: [{ id: 400, name: 'Ankara’da konser', day: '2027-01-05', from: '2026-12-15', place: { name: 'Ankara', lat: 39.93, lon: 32.86 } }],
    solo: { ...INITIAL.solo, walk: { ...INITIAL.solo.walk, on: true, month: dayKey(now).slice(0, 7), mine: 90000, far: 60000, from: INITIAL.place } },
    log: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [dayKey(now - i * DAY), { is: i ? 1 + (i % 3) : 7 }])),
    wants: [{ id: 40, name: 'Motor', price: 46, unit: 'usd', day: dayKey(now - 12 * DAY), rate: 49.2 }, { id: 41, name: 'Lehim istasyonu', price: 1250, unit: 'tl', day: dayKey(now), rate: 1 }],
    devices: sampleOf('DevreWidget', INITIAL, {}, now)!.s.devices,
    shortcuts: [{ kind: 'torch' }, ...['Kamera', 'WhatsApp', 'Haritalar'].map(name => ({ kind: 'app' as const, id: name, name }))],
    focus: { ...INITIAL.focus, phase: 'work', end: now + 17 * 60000 + 24000, day: dayKey(now), done: 2, air: { from: 'AOE', to: 'AYT', at: now - 28 * 60000 + 24000, mins: 45 } },
    rates: fromRows(
      Array.from({ length: 21 }, (_, k) => 20 - k).flatMap(i => {
        const date = new Date(now - i * DAY).toISOString().slice(0, 10);
        return [{ date, quote: 'TRY', rate: 51 - i * 0.03 + Math.sin(i) * 0.05 }, { date, quote: 'EUR', rate: 0.93 + Math.sin(i / 2) * 0.01 }, { date, quote: 'XAU', rate: 1 / (4000 + i * 6 * Math.cos(i)) }];
      }),
      now,
    ),
  };
  for (let i = 1; i < 150; i++) if (i < 12 || i % 4) full = tickHabit(3, now - i * DAY)(full);
  const live: Live = { shows: { [-9]: picture },
    battery: { level: 76, charging: false, heat: 31.4 },
    media: { title: 'Gülümse', artist: 'Sezen Aksu', playing: true, app: 'x', art: picture, flow: [flow], length: 227000, at: 83000, extras: [{ id: 'ekle', name: 'Beğenilen Şarkılar’a ekle' }] },
    access: true,
    photo: picture,
    covers: Object.fromEntries(await Promise.all(LISTS.map(async ([, a, b, c], i) => [String(i), i === 6 ? null : (await sharp(await png(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><circle cx="${60 + i * 20}" cy="150" r="${40 + i * 6}" fill="${c}"/></svg>`)).jpeg().toBuffer()).toString('base64')]))),
    cover: `data:image/jpeg;base64,${picture}`,
    icons: { Kamera: app, WhatsApp: app, Haritalar: app },
    events: [
      { id: '1', title: 'Ekip toplantısı', begin: now - HOUR / 3, end: now + HOUR, allDay: false, color: '#FFD58A' },
      { id: '2', title: 'Diş randevusu', begin: now + 3 * HOUR, end: now + 4 * HOUR, allDay: false, color: '#C3DEDF' },
      { id: '3', title: 'Annemin doğum günü', begin: Date.UTC(2026, 11, 23), end: Date.UTC(2026, 11, 24), allDay: true, color: '#F2A08A' },
      { id: '4', title: 'Halı saha', begin: now + 3 * DAY, end: now + 3 * DAY + HOUR, allDay: false, color: '#A9C99A' },
    ],
  };
  const empty: State = { ...INITIAL, countdowns: [], shortcuts: [], wheel: { ...INITIAL.wheel, options: [] } };

  if (mode === 'onizleme') {
    const dusk = Date.parse('2026-12-22T17:15:00+03:00');
    const { draw } = paperAt({ ...full, weather: { got: dusk, days: [], hours: [{ at: dusk, temp: 5, code: 1, day: true }] } }, dusk, 360, 800);
    await sharp(Buffer.from(draw())).webp({ quality: 84 }).toFile('modules/panom-yerel/android/src/main/res/drawable-nodpi/panom_gok.webp');
    for (const e of PANELS) {
      const own: State = { ...full, daily: { ...full.daily, at: 1 }, theme: 'petrol', focus: ['SimdiWidget', 'PetWidget'].includes(e.name) ? INITIAL.focus : full.focus };
      // Telefonun listesinde de raflardaki gibi birlikteki hâlleri görünür
      const d = e.panel(sampleOf(e.name, own, live, now)?.s ?? own, e.w, e.h, now, live, true);
      writeFileSync(`assets/widget/${e.name}.png`, await sharp(await sharp(ink(d.svg)).resize(e.w * 2, e.h * 2).png().toBuffer()).composite([...(await pets(d, 2)), ...(await rows(d, 2))]).png({ palette: true, colours: 128, effort: 10 }).toBuffer());
    }
    return;
  }

  const all: { name: string; draw: (s: State, w: number, h: number, l: Live) => Drawing }[] = [
    { name: 'SaatHavaWidget', draw: (s, w, h) => drawWeather(s, w, h, now, true) },
    { name: 'NotlarWidget', draw: (s, w, h) => drawNotes(s, w, h) },
    ...PANELS.map(e => ({ name: e.name, draw: (s: State, w: number, h: number, l: Live) => e.panel(s, w, h, now, l, true) })),
    ...[1, 2, 3, 4, 5, 6].map(look => ({ name: `SaatHavaWidget ${look}`, draw: (s: State, w: number, h: number) => drawWeather(s, w, h, now, true, look) })),
    ...[1, 2].map(look => ({ name: `NotlarWidget ${look}`, draw: (s: State, w: number, h: number) => drawNotes(s, w, h, look) })),
    ...PANELS.flatMap(e => (LOOKS[e.name] ?? []).slice(1).map((_, i) => ({ name: `${e.name} ${i + 1}`, draw: (s: State, w: number, h: number, l: Live) => e.panel(s, w, h, now, l, true, i + 1) }))),
    // Arkadaşı bağlıyken
    ...PANELS.filter(e => ['CicekWidget', 'YuruyusWidget', 'KavusmaWidget', 'OrtakWidget'].includes(e.name)).flatMap(e => [0, 1].map(look => ({ name: `${e.name} birlikte ${look}`, draw: (s: State, w: number, h: number, l: Live) => e.panel(sampleOf(e.name, s, l, now)!.s, w, h, now, l, true, look) }))),
    // Harcamanın tutar adımı ve az önce yazılmış hâli
    ...[0, 306].map(id => ({ name: `HarcamaWidget adım ${id}`, draw: (s: State, w: number, h: number) => spendPanel({ ...s, spend: { ...s.spend, step: { at: now, kind: 'yemek', id } } }, w, h, now, {}) })),
  ];
  if (only) all.splice(0, all.length, ...all.filter(e => only.split(',').some(o => e.name.includes(o))));
  for (const [kind, state, l] of [['dolu', full, live], ['bos', empty, {}]] as const) {
    const s = { ...state, theme: theme || 'cam' };
    if (clock) setLight(lightOf({ ...s, weather: null }, now));
    for (let g = 0; g < all.length; g += 3) {
      const layers: { input: Buffer; left: number; top: number }[] = [];
      let y = 10;
      let W = 0;
      for (const { name, draw } of all.slice(g, g + 3)) {
        let x = 10;
        for (const [w, h] of SIZES) {
          const d = onGlass(draw(s, w, h, l), s, name.split(' ')[0], w, h, now);
          if (/NaN|undefined|Infinity/.test(d.svg)) console.log('HATA', name, w, h);
          for (const q of d.hits) if (w > 110 && (q.x < -6 || q.y < -6 || q.x + q.w > w + 8 || q.y + q.h > h + 8 || q.w < 20 || q.h < 20)) console.log('dokunma alanı', name, w, h, q.action, [q.x, q.y, q.w, q.h].map(Math.round).join());
          layers.push({ input: await ground(d, w, h), left: x * SCALE, top: y * SCALE }, { input: await sharp(ink(d.svg)).resize(w * SCALE, h * SCALE).png().toBuffer(), left: x * SCALE, top: y * SCALE });
          for (const q of [...(await pets(d, SCALE)), ...(await rows(d, SCALE))]) layers.push({ input: q.input, left: q.left + x * SCALE, top: q.top + y * SCALE });
          x += w + 10;
        }
        W = Math.max(W, x);
        y += 402;
      }
      // Duvar kâğıdı yerine geçen yeşilimsi geçiş: saydam temayı görmek için
      const wall = await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${y * SCALE}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8FBFC1"/><stop offset="0.5" stop-color="#2F666C"/><stop offset="1" stop-color="#12282C"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
      const file = `araclar/cikti/${kind}-${g / 3 + 1}.png`;
      const whole = await sharp(wall).composite(layers).png().toBuffer();
      await sharp(whole).resize({ width: 1500 }).png().toFile(file);
      console.log(file, all.slice(g, g + 3).map(e => e.name).join(', '));
    }
  }
}
main();
