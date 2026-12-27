import { eighth, send } from './weather';

/*
 * Üstünden geçen uçaklar: yerleri adsb.fi'den, nereden nereye gittikleri adsbdb'den.
 * adsb.fi kişisel kullanıma açıktır, saniyede en çok bir istek ister ve adının ana sayfasına bağlantıyla anılmasını şart koşar (ayarlar.tsx).
 * adsbdb'nin yol bilgisi başka bir kayda kopyalanamaz: ikisi de yalnız bellekte durur.
 */

/** Kadranın kenarı, km */
export const RANGE = 100;
/** İki soru arası en az bu kadar, ms; cevap gelmedikçe ikiye katlanır, en çok LONGEST */
const EVERY = 15000;
const LONGEST = 120000;
/** Bundan eski ölçülen yer artık tahmindir, uçak kadrandan düşer */
const OLD = 90000;

type Spot = { lat: number; lon: number };
/** high: denizden yükseklik, metre; speed: km/sa; track: gittiği yön, kuzeyden derece; at: yerinin ölçüldüğü an; reg: kuyruk adı; code: türünün ICAO kodu */
export type Plane = Spot & { id: string; call: string; reg: string; code: string; kind: string; army: boolean; high: number | null; speed: number; track: number | null; at: number };
/** km: buradan uzaklığı; dir: hangi yönde, kuzeyden derece */
export type Near = Plane & { km: number; dir: number };
type Stop = Spot & { city: string };
export type Route = { airline: string; from?: Stop; to?: Stop };

const R = Math.PI / 180;
/** a'dan b'ye kuş uçuşu ve çıkış yönü */
export function gap(a: Spot, b: Spot): { km: number; dir: number } {
  const d = (b.lon - a.lon) * R;
  const h = Math.sin(((b.lat - a.lat) * R) / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(d / 2) ** 2;
  const dir = Math.atan2(Math.sin(d) * Math.cos(b.lat * R), Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos(d)) / R;
  return { km: 12742 * Math.asin(Math.min(1, Math.sqrt(h))), dir: (dir + 360) % 360 };
}

const number = (v: unknown, low: number, high: number) => (typeof v === 'number' && v >= low && v <= high ? v : null);
const words = (v: unknown, most = 40) => (typeof v === 'string' ? v.trim().slice(0, most) : '');

/** "BOEING 737-800" yerine Boeing 737, "AIRBUS A-320neo" yerine A320neo */
export function kindOf(desc: string): string {
  const airbus = desc.match(/^AIRBUS A-?(\d{3})(?:-\d+)?(neo)?/i);
  if (airbus) return `A${airbus[1]}${airbus[2] ?? ''}`;
  const boeing = desc.match(/^BOEING (7\d7)( MAX)?/i);
  if (boeing) return `Boeing ${boeing[1]}${boeing[2]?.toUpperCase() ?? ''}`;
  const embraer = desc.match(/^EMBRAER ERJ-?(\d{3})/i);
  if (embraer) return `Embraer ${embraer[1]}`;
  if (/Dash 8/.test(desc)) return 'Dash 8';
  // Bağıran sözcükler küçülür; ATR ve CRJ-900 gibi kısaltmalar kalır
  return desc.replace(/^(\w+) (?=\1)|Regional Jet /g, '').replace(/\b[A-Z]{4,}\b/g, w => w[0] + w.slice(1).toLowerCase());
}

/** Gelen cevaptaki uçaklar. Eksik ya da bozuk satır atlanır, yerdekiler sayılmaz; liste hiç yoksa hata verir */
export function readPlanes(json: unknown, now: number): Plane[] {
  const list = (json as { ac?: unknown } | null)?.ac;
  if (!Array.isArray(list)) throw new Error('liste yok');
  return list.flatMap((x: Record<string, unknown> | null): Plane[] => {
    if (!x || typeof x !== 'object' || x.alt_baro === 'ground') return [];
    const [id, lat, lon, age] = [words(x.hex, 8), number(x.lat, -90, 90), number(x.lon, -180, 180), number(x.seen_pos, 0, 1e6) ?? 0];
    if (!id || lat == null || lon == null || age > 60) return [];
    const feet = number(x.alt_geom, -2000, 1e5) ?? number(x.alt_baro, -2000, 1e5);
    return [{ id, lat, lon, call: words(x.flight, 8).toUpperCase(), reg: words(x.r, 10), code: words(x.t, 4).toUpperCase(), kind: kindOf(words(x.desc)) || words(x.t, 4), army: ((number(x.dbFlags, 0, 255) ?? 0) & 1) === 1, high: feet == null ? null : Math.max(0, feet * 0.3048), speed: (number(x.gs, 0, 3000) ?? 0) * 1.852, track: number(x.track, 0, 360), at: now - age * 1000 }];
  });
}

/** Kadrandakiler, en yakını önce. Son ölçümden beri yollarında aynı hızla ilerlemiş sayılırlar */
export function around(planes: Plane[], place: Spot, now: number): Near[] {
  return planes
    .filter(p => now - p.at < OLD)
    .map(p => {
      const km = p.track == null ? 0 : (p.speed * Math.max(0, now - p.at)) / 3600000;
      const track = (p.track ?? 0) * R;
      const at = { lat: p.lat + (km * Math.cos(track)) / 111.2, lon: p.lon + (km * Math.sin(track)) / (111.2 * Math.cos(p.lat * R)) };
      return { ...p, ...at, ...gap(place, at) };
    })
    .filter(p => p.km <= RANGE)
    .sort((a, b) => a.km - b.km)
    .slice(0, 40);
}

/** Çerez gitmez. Ad da: React Native'in kendi fetch'i, söylenmezse uygulamanın adını ve sürümünü yazıyor */
const ask = (url: string) => send(url, { credentials: 'omit', headers: { 'User-Agent': 'okhttp' } });
/** Son cevap. got: ne zaman geldi; next: bir daha en erken ne zaman sorulur; trouble: iki sözcükle sorun, yoksa boş */
export const air = { planes: [] as Plane[], got: 0, next: 0, fails: 0, trouble: '' };
const near = (v: number) => (Math.round(v * 5) / 5).toFixed(1);
/** Vakti geldiyse yeniden sorar. Yer 0,2 dereceye (yaklaşık 20 km) yuvarlanır, uzaklıkları telefon hesaplar */
export async function lookUp({ lat, lon }: Spot, now = Date.now()): Promise<void> {
  // Saat geri alındıysa bekleme en uzun aradan uzun sürmez
  if (now < air.next && air.next - now <= LONGEST) return;
  air.next = now + EVERY;
  let heard = false;
  try {
    // Yuvarlamanın kaydırdığı yer de içinde kalsın: 100 km ve 14 km, deniz mili olarak
    const r = await ask(`https://opendata.adsb.fi/api/v3/lat/${near(lat)}/lon/${near(lon)}/dist/62`);
    heard = true;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    air.planes = readPlanes(await r.json(), now);
    Object.assign(air, { got: now, fails: 0, trouble: '' });
  } catch {
    air.fails++;
    air.next = now + Math.min(LONGEST, EVERY * 2 ** air.fails);
    air.trouble = heard ? 'Servis kapalı' : 'Bağlantı yok';
  }
}

/** Servisin eski ya da uzun yazdıkları; Türkiye'nin üstünde en çok bunlar uçar */
const AIRLINES: Record<string, string> = { THY: 'Türk Hava Yolları', TKJ: 'AJet', PGT: 'Pegasus', SXS: 'SunExpress', CAI: 'Corendon', FHY: 'Freebird', MNB: 'MNG', THK: 'Türk Hava Kurumu', SVA: 'Saudia', MSR: 'EgyptAir', FDB: 'flydubai', AFL: 'Aeroflot', KLM: 'KLM' };
/** Türkçesi başka yazılan ya da havaalanı başka ilçede olan şehirler */
const CITIES: Record<string, string> = Object.fromEntries(
  `İstanbul IST SAW ISL|Ankara ESB|İzmir ADB|Adana COV ADA|Hatay HTY|Bursa YEI|Alanya GZP|Lefkoşa ECN|Larnaka LCA|Baf PFO|Londra LHR LGW STN LTN LCY SEN|Paris CDG ORY BVA|Roma FCO CIA|Milano MXP LIN BGY|Venedik VCE TSF|Napoli NAP|Bologna BLQ|Cenevre GVA|Zürih ZRH|Basel BSL|Viyana VIE|Münih MUC|Köln CGN|Nürnberg NUE|Frankfurt FRA HHN|Leipzig LEJ|Brüksel BRU CRL|Kopenhag CPH|Stokholm ARN|Varşova WAW WMI|Krakov KRK|Prag PRG|Budapeşte BUD|Bükreş OTP BBU|Kişinev RMO|Sofya SOF|Belgrad BEG|Zagreb ZAG|Saraybosna SJJ|Üsküp SKP|Priştine PRN|Tiran TIA|Atina ATH|Selanik SKG|Rodos RHO|Lizbon LIS|Barselona BCN|Moskova SVO DME VKO ZIA|Soçi AER|Kiev KBP IEV|Tiflis TBS|Batum BUS|Erivan EVN|Bakü GYD|Gence GNJ|Nahçıvan NAJ|Tahran IKA THR|Tebriz TBZ|Meşhed MHD|Şiraz SYZ|Bağdat BGW|Erbil EBL|Basra BSR|Necef NJF|Süleymaniye ISU|Kerkük KIK|Halep ALP|Şam DAM|Beyrut BEY|Kahire CAI SPX|Hurgada HRG|Şarm el Şeyh SSH|Cidde JED|Medine MED|Riyad RUH|Dammam DMM|Kuveyt KWI|Bahreyn BAH|Dubai DXB DWC|Abu Dabi AUH|Şarika SHJ|Maskat MCT|Cezayir ALG|Tunus TUN|Trablus MJI TIP|Bingazi BEN|Kazablanka CMN|Taşkent TAS|Semerkant SKD|Almatı ALA|Bişkek BSZ|Duşanbe DYU|Aşkabat ASB|Kâbil KBL|İslamabad ISB|Karaçi KHI|Lahor LHE|Pekin PEK PKX|Şanghay PVG SHA|Tokyo HND NRT|Seul ICN GMP|Singapur SIN|Şikago ORD|New York JFK EWR`
    .split('|')
    .flatMap(line => {
      const codes = line.split(' ').filter(x => /^[A-Z]{3}$/.test(x));
      return codes.map(code => [code, line.split(` ${codes[0]}`)[0]]);
    }),
);

const stopOf = (x: unknown): Stop | undefined => {
  const q = (x ?? {}) as Record<string, unknown>;
  const [lat, lon] = [number(q.latitude, -90, 90), number(q.longitude, -180, 180)];
  // "Zakynthos Island", "Birmingham, West Midlands"
  const city = CITIES[words(q.iata_code, 3)] ?? words(q.municipality).split(/[,(/]/)[0].replace(/ Island$/, '').trim();
  return city && lat != null && lon != null ? { city, lat, lon } : undefined;
};
/** adsbdb'nin cevabı; bilinmeyen sefer ve bozuk cevap boş gelir */
export function readRoute(json: unknown): Route {
  const q = ((json as { response?: { flightroute?: unknown } } | null)?.response?.flightroute ?? {}) as Record<string, unknown>;
  const [from, to] = [stopOf(q.origin), stopOf(q.destination)];
  return { airline: words((q.airline as { name?: unknown } | null)?.name), ...(from && to && from.city !== to.city ? { from, to } : {}) };
}

/** Bu açılışta sorulanlar, sefer numarasına göre */
const routes = new Map<string, Route>();
export const routeOf = (call: string): Route | undefined => routes.get(call);
/** Yazıda görünen uçağın yolunu bir kez sorar; yeni bir şey öğrenildiyse true. Özel ve askerî uçakların seferi olmaz */
export async function findRoute(call: string): Promise<boolean> {
  if (!/^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(call) || routes.has(call)) return false;
  if (routes.size > 80) routes.clear();
  routes.set(call, { airline: '' });
  try {
    const r = await ask(`https://api.adsbdb.com/v0/callsign/${call}`);
    if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status);
    const route = readRoute(r.ok ? await r.json() : null);
    const code = call.slice(0, 3);
    if (!route.airline && !AIRLINES[code]) {
      const a = await ask(`https://api.adsbdb.com/v0/airline/${code}`);
      const list = a.ok ? ((await a.json()) as { response?: unknown }).response : null;
      route.airline = Array.isArray(list) ? words((list[0] as { name?: unknown } | null)?.name) : '';
    }
    routes.set(call, route);
    return true;
  } catch {
    // Bağlantı koptuysa bir dakika sonra yeniden sorulsun (radar.tsx)
    routes.delete(call);
    return false;
  }
}

/** Sefer numarası her gün aynı yolu uçmaz: uçak o yolun üzerinde değilse ya da başka yöne gidiyorsa yanlış şehirler yazılmaz */
export function fits(p: Spot & { track: number | null }, from: Spot, to: Spot): boolean {
  const [done, left] = [gap(from, p).km, gap(p, to)];
  const off = p.track == null ? 0 : Math.abs(((left.dir - p.track + 540) % 360) - 180);
  return done + left.km < gap(from, to).km * 1.3 + 120 && (off < 75 || done < 150 || left.km < 150);
}

const SIDES = ['Önünde', 'Sağ önünde', 'Sağında', 'Sağ arkanda', 'Arkanda', 'Sol arkanda', 'Solunda', 'Sol önünde'];
const NORTHS = ['Kuzeyinde', 'Kuzeydoğunda', 'Doğunda', 'Güneydoğunda', 'Güneyinde', 'Güneybatında', 'Batında', 'Kuzeybatında'];
/** Hangi yanda: yüzünün baktığı yöne göre, telefon dönmüyorsa (side -1) kuzeye göre */
export const sideName = (dir: number, side: number) => (side < 0 ? NORTHS[eighth(dir)] : SIDES[side]);
const dotted = (v: number, step: number) => String(Math.round(v / step) * step).replace(/\B(?=(\d{3})+$)/g, '.');
/** Sefer numarasından havayolu, bilinmiyorsa boş */
export const airlineOf = (call: string) => AIRLINES[/^[A-Z]{3}\d/.test(call) ? call.slice(0, 3) : ''] ?? '';
/** Uçağı anlatan satırlar; bilinmeyen boştur. side: useSide'ın verdiği, telefon dönmüyorsa -1 */
export function tell(p: Near, side: number, route = routes.get(p.call)): { name: string; kind: string; way: string; high: string; where: string } {
  const { airline, from, to } = route ?? { airline: '' };
  const steep = p.high != null && Math.atan2(p.high / 1000, p.km) > Math.PI / 3;
  return {
    name: airlineOf(p.call) || airline || (p.army ? 'Askerî uçak' : p.call || p.reg || 'Adsız uçak'),
    kind: p.kind,
    way: from && to && fits(p, from, to) ? `${from.city} → ${to.city}` : '',
    high: [p.high == null ? '' : `${dotted(p.high, p.high < 1000 ? 10 : 100)} m`, p.speed < 20 ? '' : `${dotted(p.speed, 10)} km/sa`].filter(Boolean).join(', '),
    where: steep ? 'Tam üstünde' : `${sideName(p.dir, side)}, ${Math.max(1, Math.round(p.km))} km`,
  };
}
