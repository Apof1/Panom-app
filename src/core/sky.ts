/** Güneş ve ay, telefonda hesaplanır (Meeus'un yaklaşık formülleri) */
const R = Math.PI / 180;
const DAY = 86400000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const sin = (d: number) => Math.sin(d * R);
const cos = (d: number) => Math.cos(d * R);

/** Sağ ve dik açıklığı (derece) bilinen yıldızın o andaki yeri, derece. alt: ufuktan yüksekliği, ha: güneyden batıya saat açısı, az: kuzeyden doğuya yönü */
export function skyAt(ms: number, lat: number, lon: number, ra: number, dec: number): { alt: number; ha: number; az: number } {
  const ha = ((((280.46062 + (360.98564737 * (ms - J2000)) / DAY + lon - ra) % 360) + 540) % 360) - 180;
  // Tam tepede yuvarlama 1'i geçebilir
  const alt = Math.asin(Math.min(1, sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(ha))) / R;
  return { alt, ha, az: 180 + Math.atan2(sin(ha) * cos(dec), cos(ha) * sin(lat) * cos(dec) - sin(dec) * cos(lat)) / R };
}

/** Tutulum boylamı lon0 olan cismin göğündeki yeri. Ay'ın 5 derecelik enlemi sayılmaz. */
function seen(ms: number, lat: number, lon: number, lon0: number) {
  const e = 23.439 - (0.00000036 * (ms - J2000)) / DAY;
  return skyAt(ms, lat, lon, Math.atan2(cos(e) * sin(lon0), cos(lon0)) / R, Math.asin(sin(e) * sin(lon0)) / R);
}
export const sunSeen = (ms: number, lat: number, lon: number) => seen(ms, lat, lon, sunAt(ms).L);
export const moonSeen = (ms: number, lat: number, lon: number) => seen(ms, lat, lon, sunAt(ms).L + moonAngle(ms));

function sunAt(ms: number) {
  const n = (ms - J2000) / DAY;
  const g = 357.529 + 0.98560028 * n;
  const q = 280.459 + 0.98564736 * n;
  const L = q + 1.915 * sin(g) + 0.02 * sin(2 * g);
  const e = 23.439 - 0.00000036 * n;
  const ra = Math.atan2(cos(e) * sin(L), cos(L)) / R;
  return { L: ((L % 360) + 360) % 360, dec: Math.asin(sin(e) * sin(L)) / R, eqt: ((((q - ra) % 360) + 540) % 360) - 180 };
}

/** O günün doğuş ve batışı. Kutuplarda olmayabilir. */
export function sunTimes(day: number, lat: number, lon: number): { rise: number; set: number } | null {
  const d = new Date(day);
  const noonGuess = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
  const { dec, eqt } = sunAt(noonGuess);
  const utcDay = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const noon = utcDay + (12 - lon / 15 - eqt / 15) * 3600000;
  const c = (sin(-0.833) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
  if (Math.abs(c) > 1) return null;
  const half = (Math.acos(c) / R / 15) * 3600000;
  return { rise: noon - half, set: noon + half };
}

/** 0 yeni ay, 90 ilk dördün, 180 dolunay, 270 son dördün */
export function moonAngle(ms: number): number {
  const n = (ms - J2000) / DAY;
  const L = 218.316 + 13.176396 * n;
  const M = 134.963 + 13.064993 * n;
  const D = 297.85 + 12.190749 * n;
  const g = 357.529 + 0.98560028 * n;
  const F = 93.272 + 13.22935 * n;
  const lon = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(g) - 0.114 * sin(2 * F);
  return (((lon - sunAt(ms).L) % 360) + 360) % 360;
}

export const moonName = (a: number) => (a < 8 || a > 352 ? 'Yeni ay' : a < 82 ? 'Hilal' : a <= 98 ? 'İlk dördün' : a < 172 ? 'Büyüyen ay' : a <= 188 ? 'Dolunay' : a < 262 ? 'Küçülen ay' : a <= 278 ? 'Son dördün' : 'Hilal');

/** Sıradaki dolunaya kalan süre, ms */
export function toFullMoon(now: number): number {
  const before = (ms: number) => ((180 - moonAngle(ms)) % 360 + 360) % 360;
  let t = now + (before(now) / 12.19) * DAY;
  for (let i = 0; i < 4; i++) {
    const off = ((180 - moonAngle(t) + 540) % 360) - 180;
    t += (off / 12.19) * DAY;
  }
  return t < now ? t - now + 29.53 * DAY : t - now;
}
