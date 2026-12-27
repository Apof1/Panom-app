import { KINDS, NAMES, type Frame, type Kind } from './character';
import type { Drawing } from './drawings';
import { SHADES, card, chart, kmOf, road } from './gezi';
import { Pad, RED, isLow, isWide, page } from './panels';
import { ART } from './pet-art';
import { awayOf, flightOf, type Place, type State } from './store';
import { cut, n, text, widthOf } from './svg';
import { themeOf } from './themes';
import { clockOf } from './weather';

/** Odak uçuşu: çalışılacak süre kadar uzaktaki gerçek bir şehre bilet. Sayaç odak sayacının kendisidir (store.ts, flightOf) */
export type Port = { code: string; city: string; lat: number; lon: number };
/** Kod, bilette yazan şehir, enlem, boylam. Yerleri OurAirports tablosuyla karşılaştırıldı (24 Aralık 2026, hepsi 2 km içinde) */
export const PORTS: Port[] = (
  [
    ['ESB', 'Ankara', 40.13, 33], ['IST', 'İstanbul', 41.28, 28.73], ['ADB', 'İzmir', 38.29, 27.16], ['AYT', 'Antalya', 36.9, 30.8], ['DLM', 'Dalaman', 36.71, 28.79], ['BJV', 'Bodrum', 37.25, 27.66],
    ['COV', 'Adana', 36.89, 35.07], ['GZT', 'Gaziantep', 36.95, 37.48], ['ASR', 'Kayseri', 38.77, 35.5], ['NAV', 'Kapadokya', 38.77, 34.54], ['KYA', 'Konya', 37.98, 32.56], ['AOE', 'Eskişehir', 39.81, 30.52],
    ['TZX', 'Trabzon', 41, 39.79], ['SZF', 'Samsun', 41.25, 36.57], ['ERZ', 'Erzurum', 39.96, 41.17], ['VAN', 'Van', 38.47, 43.33], ['DIY', 'Diyarbakır', 37.89, 40.2], ['MLX', 'Malatya', 38.44, 38.09],
    ['GNY', 'Şanlıurfa', 37.45, 38.9], ['VAS', 'Sivas', 39.81, 36.9], ['KSY', 'Kars', 40.56, 43.12], ['RZV', 'Rize', 41.18, 40.85], ['CKZ', 'Çanakkale', 40.14, 26.43], ['DNZ', 'Denizli', 37.79, 29.7],
    ['ECN', 'Lefkoşa', 35.15, 33.51], ['ATH', 'Atina', 37.94, 23.95], ['SKG', 'Selanik', 40.52, 22.97], ['SOF', 'Sofya', 42.7, 23.42], ['OTP', 'Bükreş', 44.57, 26.1], ['TBS', 'Tiflis', 41.67, 44.96],
    ['GYD', 'Bakü', 40.47, 50.05], ['BEY', 'Beyrut', 33.82, 35.49], ['CAI', 'Kahire', 30.11, 31.4], ['BEG', 'Belgrad', 44.82, 20.31], ['SJJ', 'Saraybosna', 43.83, 18.33], ['BUD', 'Budapeşte', 47.43, 19.26],
    ['VIE', 'Viyana', 48.11, 16.57], ['FCO', 'Roma', 41.81, 12.25],
  ] as [string, string, number, number][]
).map(([code, city, lat, lon]) => ({ code, city, lat, lon }));
export const portOf = (code: string | undefined) => PORTS.find(p => p.code === code);
export const cityOf = (code: string) => portOf(code)?.city ?? code;
/** Kalkılan yer: en yakın havalimanı */
export const homeOf = (place: Pick<Place, 'lat' | 'lon'>) => PORTS.reduce((a, b) => (kmOf(place, b) < kmOf(place, a) ? b : a));
export const LENGTHS = [25, 45, 60, 90];
/** Kalkış ve iniş on dakika, gerisi yol */
export const minsOf = (km: number) => 10 + km / 12;
/** O kadar süren uçuşun vardığı şehir: süresi en yakın birkaç yerden, önce hiç gidilmemiş olan. turn: her uçuşta başka biri gelsin */
export function destOf(home: Port, mins: number, seen: string[], turn: number): Port {
  const far = PORTS.filter(p => p !== home).map(p => ({ p, off: Math.abs(minsOf(kmOf(home, p)) - mins) })).sort((a, b) => a.off - b.off);
  const close = far.filter(x => x.off <= Math.max(6, far[0].off + 3)).slice(0, 6);
  const fresh = close.filter(x => !seen.includes(x.p.code));
  const pool = fresh.length ? fresh : close;
  return pool[Math.abs(turn) % pool.length].p;
}
/** Uçağı pet uçurur; gezideyse başka biri */
export function pilotOf(s: State, now: number): { kind: Kind; name: string } {
  if (!awayOf(s.pet, now)) return { kind: s.pet.kind, name: s.pet.name };
  const kind = KINDS.find(k => k !== s.pet.kind)!;
  return { kind, name: NAMES[kind] };
}
/** Biletteki koltuk, uçuşa göre hep aynı */
export const seatOf = (seed: number) => `${1 + (Math.floor(seed / 7) % 28)}${'ABCDEF'[seed % 6]}`;
/** Pasaport: inilen şehirler, en son inilen önde; count: kaç kez */
export function passportOf(stamps: State['focus']['stamps']): { port: Port; at: number; count: number }[] {
  const by = new Map<string, { port: Port; at: number; count: number }>();
  for (const x of stamps) {
    const port = portOf(x.to);
    if (port) by.set(x.to, { port, at: x.at, count: (by.get(x.to)?.count ?? 0) + 1 });
  }
  return [...by.values()].sort((a, b) => b.at - a.at);
}
/** Uçuşun neresinde, 0-1 */
export const partOf = (air: { at: number; mins: number }, now: number) => Math.max(0, Math.min(1, (now - air.at) / (air.mins * 60000)));

/** Uçak iğnenin hemen önünde durur */
const STOP = 0.9;
const plane = (kind: Kind, go: number, turn: number): Frame => ({ art: `arac_${kind}_ucak`, sx: go, sy: 1, turn: Math.round((Math.max(-20, Math.min(20, turn)) * 0.8) / 5) * 5 * go, dx: 0, dy: 0, over: '' });
/** Harita, kesik yol, geçilen kısmı dolu, iki ucu. bare: kartın köşeleri ve yazı gölgeleri olmadan (uygulamadaki bilet) */
function drawRoute(p: Pad, from: Port, to: Port, area: number[], at: number, bare = false) {
  if (!bare) p.put(card(p));
  const [a, b] = chart(p, [from.lon * 0.8, -from.lat], [to.lon * 0.8, -to.lat], area);
  const way = road(a, b, Math.min(20, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22));
  if (!bare) p.put(SHADES(p));
  p.put(`<path d="${way.d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7"/>`);
  if (at > 0) p.put(`<path d="M${Array.from({ length: 25 }, (_, i) => way.at((at * STOP * i) / 24)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  p.put(
    `<circle cx="${n(a[0])}" cy="${n(a[1])}" r="4.6" fill="${p.t.ground[1]}" stroke="#FFFFFF" stroke-width="2.2"/>`,
    `<path transform="translate(${n(b[0])} ${n(b[1])})" d="M0 0C-7 -8 -8.5 -11 -8.5 -14.5A8.5 8.5 0 0 1 8.5 -14.5C8.5 -11 7 -8 0 0Z" fill="${RED}" stroke="#FFFFFF" stroke-width="1.6"/><circle cx="${n(b[0])}" cy="${n(b[1] - 14.5)}" r="3.2" fill="#FFFFFF"/>`,
  );
  return { ...way, go: b[0] < a[0] ? -1 : 1 };
}

/** Uygulamadaki biletin haritası ve uçağın o anki yeri (sol üst köşesi), boyu, karesi. left: varış yeri solda; low: yolun alttaki ucu solda */
export function mapOf(theme: string, w: number, h: number, from: Port, to: Port, at: number, kind: Kind) {
  const p = new Pad(themeOf(theme), w, h, w, h, 1);
  const V = Math.min(h * 0.56, 96);
  const way = drawRoute(p, from, to, [V * 0.5 + 6, V * 0.62 + 12, w - V - 12, Math.max(12, h - V * 0.62 - 40)], at, true);
  const [x, y] = way.at(at * STOP);
  const [a, b] = [way.at(0), way.at(1)];
  return { svg: p.done(false).svg, V, left: b[0] < w / 2, low: (a[1] > b[1] ? a : b)[0] < w / 2, x: Math.max(2, Math.min(w - V - 2, x - V / 2)), y: Math.max(2, y - V * 0.62), frame: plane(kind, way.go, way.turn(at * STOP)) };
}

/**
 * Odak widget'ının "Uçuş" görünümü: harita, iniş saati ve yol boyunca ilerleyen uçak. Dururken son yol ve bilet düğmesi.
 * Uçak kalan süreye yayılmış en çok otuz adımda gider: ana ekran dakikada bir kareden fazla çizilmez. İşleyen sayaç yoktur: her saniyesi bütün ana ekranı çizdirirdi.
 */
export function drawFlight(s: State, W: number, H: number, now: number): Drawing {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 290 : 150, isLow(W, H) ? 110 : wide ? 136 : 172, 1.8);
  const f = s.focus;
  const air = flightOf(f);
  const last = air ?? f.air;
  const home = homeOf(s.place);
  const from = portOf(last?.from) ?? home;
  const to = portOf(last?.to) ?? destOf(from, 45, [], 0);
  const u = air ? partOf(air, now) : last?.landed ? 1 : 0;
  const V = wide ? Math.min(p.h * 0.5, 70) : Math.min(p.h * 0.32, p.w * 0.42);
  const stand = V * 0.62;
  const top = (wide ? 8 : 40) + stand;
  const way = drawRoute(p, from, to, [wide ? p.w * 0.44 : 26, top, wide ? p.w * 0.56 - 34 : p.w - 52, Math.max(12, p.h - (wide ? (air ? 34 : 52) : 60) - top)], u);
  const open = page('panom://ucus', 'Odak uçuşunu aç');
  const ms = air ? Math.max(0, f.end - now) : 0;
  // Hareket kapalıyken tek adım: inişte varış yerine geçer, yolda unutulmaz
  const steps = !air ? 0 : s.motion ? Math.max(1, Math.min(30, Math.round(ms / 60000))) : 1;
  const every = Math.max(60000, Math.round(ms / (steps || 1)));
  // Dakika değişince oynatıcının Android'deki sırası da değişir: ana ekran eskisini kaldığı kareden sürdürmez, yenisini ilk kareden kurar
  for (let i = 0; air && i < Math.floor(now / 60000) % 6; i++) p.tap(0, 0, 21 / p.k, 21 / p.k, open);
  p.tap(0, 0, p.w, p.h, open);

  const { kind } = pilotOf(s, now);
  if (`arac_${kind}_ucak` in ART) {
    const spot = (v: number) => {
      const [x, y] = way.at(v * STOP);
      return { ...plane(kind, way.go, way.turn(v * STOP)), x: Math.max(2, Math.min(p.w - V - 2, x - V / 2)) * p.k, y: Math.max(wide ? 2 : 26, y - stand) * p.k };
    };
    // Son yer bir saat boyunca yinelenir (aynı resim): inişin çizimi gecikse de uçak baştan başlamaz
    const frames = air ? Array.from({ length: steps + 1 + Math.ceil(3600000 / every) }, (_, i) => spot(u + ((1 - u) * Math.min(i, steps)) / steps)) : [spot(u)];
    p.native('FLIP', 0, 0, p.w, p.h, { every, w: V * p.k, h: V * p.k, frames });
  }

  const room = wide ? p.w * 0.62 : p.w - 30;
  const title = air ? `${to.city} yolunda` : last?.landed ? to.city : 'Odak uçuşu';
  let z = wide ? 18 : 15;
  while (z > 11 && widthOf(title, z, true) > room) z -= 0.5;
  p.put(text(cut(title, room, z, true), 16, wide ? 31 : 26, z, '#FFFFFF', { bold: true }));
  if (air) {
    // İniş saati büyük yazılır: kalan süreyi söyler, ana ekranı çizdirmez
    const [lands, size] = [clockOf(f.end), wide ? 34 : 28];
    p.put(text(lands, 16, p.h - 15, size, '#FFFFFF', { bold: true }), text('iniş', 16 + widthOf(lands, size, true) + 2, p.h - 15, 13.5, '#E8F1F1'));
  } else {
    const codes = `${from.code} – ${to.code}`;
    if (wide) {
      p.put(text(codes, 16, p.h - 20, 22, '#FFFFFF', { bold: true }));
      p.pill('Bilet al', p.w - 16 - 104, p.h - 46, 104, 32, open);
    } else {
      p.put(text(codes, 16, 43, 12.5, '#E8F1F1'));
      p.pill('Bilet al', 14, p.h - 44, p.w - 28, 31, open);
    }
  }
  return p.done();
}
