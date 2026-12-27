import { skyColors, type Drawing } from './drawings';
import { aheadOf, dayOf, isBegun, isBig, isShow, lessonPage, nameOf, nextUp, upWords } from './ders';
import { festOf, stillSky } from './fisek';
import { meteorLine, meteorNight, nightCode } from './goktasi';
import { CALENDAR, CLOCK, Pad, RED, end, fit, flightVerdict, isLow, isWide, mid, moon, openEvent, placeOf, settings, span, whenOf, type DayEvent, type Live, type Panel } from './panels';
import { comesFrom, isClear, nextPass } from './istasyon';
import { moonAngle, moonSeen, skyAt, sunSeen, sunTimes } from './sky';
import { skyDial } from './kadran';
import { outing, strollPet } from './pet';
import { nextStep } from './konu';
import { begun, nextName, timeOn, todayTodos } from './plan';
import { awayOf, dayKey, fromKey, streakOf, type State } from './store';
import { CLOUD, arc, box, clockEm, cut, fill, icon, mix, n, pane, path, polar, sky, snug, text, track, widthOf, wrap } from './svg';
import { starChart } from './takimyildiz';
import { themeOf, type Theme } from './themes';
import { AHEAD, LAMP, aheadWords, flying as flyAhead, marksOf, openings, sign, spotsOf, standing, sunRoad } from './ufukta';
import { DAYS, HOUR, MONTHS, clockAt, clockOf, deg, hoursOf, isOld, longDate, middayOf, nowOf, shortDate, todayOf, wordOf, type Day, type Hour, type Weather } from './weather';
import { figures, starry, touched, type Calm } from './yildiz';

const MIN = 60000;
const DAY = 24 * HOUR;
export const openWeather = { action: 'OPEN_URI', data: { uri: 'panom://hava' }, label: 'Hava durumunu aç' };
/** Aynı tohumla hep aynı sayılar: yıldızlar her çizimde yerinde kalsın */
export const rnd = (i: number, seed = 1) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const midnight = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Yağış türü, yoksa '' */
export const fallOf = (c: number) => ((c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Kar' : c >= 95 ? 'Fırtına' : c >= 51 ? 'Yağmur' : '');

// ---- Tek cümle
const AT = ['on ikide', 'birde', 'ikide', 'üçte', 'dörtte', 'beşte', 'altıda', 'yedide', 'sekizde', 'dokuzda', 'onda', 'on birde'];
const COUNT = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'];
const partOf = (ms: number) => {
  const h = new Date(ms).getHours();
  return h < 5 ? 'gece' : h < 11 ? 'sabah' : h < 13 ? 'öğlen' : h < 17 ? 'öğleden sonra' : h < 22 ? 'akşam' : 'gece';
};
const when = (ms: number, now: number) => {
  const h = new Date(ms).getHours();
  return h ? `${h >= 5 && dayKey(ms) !== dayKey(now) ? 'yarın ' : ''}${partOf(ms)} ${AT[h % 12]}` : 'gece yarısı';
};
const big = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

/** Havanın o an en çok işe yarayan haberi */
export function sentence(w: Weather | null, now: number): string {
  const here = nowOf(w, now);
  if (!w || !here) return 'Hava geliyor…';
  // İnternet günlerdir yoksa tahmin bitmiştir
  if (now - here.at > 4 * HOUR) return 'Hava bilgisi eski, internet gelince yenilenir.';
  const next = hoursOf(w).filter(h => h.at > now);
  /** Uzak saatler üç saatte birdir: sayıya değil saate bakılır */
  const within = (hours: number) => next.filter(h => h.at <= now + hours * HOUR);
  const falls = fallOf(here.code);
  if (falls) {
    const dry = next.find(h => !fallOf(h.code));
    // Yarından ötesinin günü söylenmez
    return dry && dayKey(dry.at) <= dayKey(now + DAY) ? `${falls} ${when(dry.at, now)} diniyor.` : `${falls} uzun süre dinmeyecek.`;
  }
  const wet = within(12).find(h => fallOf(h.code));
  if (wet) {
    const dry = next.find(h => h.at > wet.at && !fallOf(h.code));
    const long = dry ? Math.round((dry.at - wet.at) / HOUR) : 0;
    return `${fallOf(wet.code)} ${when(wet.at, now)} başlıyor, ${long > 0 && long <= 12 ? `${COUNT[long]} saat` : 'uzun'} sürer.`;
  }
  if (here.code >= 45) return 'Dışarısı sisli, yolda yavaş git.';
  const soon = within(9);
  const gust = Math.max(0, ...within(6).map(h => h.gust ?? 0));
  if (gust >= 15) return `Rüzgâr sert, hamleler saniyede ${Math.round(gust)} metre.`;
  const change = (h: Hour | undefined, word: string) => {
    const d = h ? Math.abs(Math.round(h.temp) - Math.round(here.temp)) : 0;
    return h && d >= 6 ? `${partOf(h.at) === partOf(now) ? 'Birazdan' : big(partOf(h.at))} ${d} derece ${word}.` : '';
  };
  const cold = change(soon.filter(h => h.temp < here.temp).sort((a, b) => a.temp - b.temp)[0], 'soğuyacak');
  const warm = change(soon.filter(h => h.temp > here.temp).sort((a, b) => b.temp - a.temp)[0], 'ısınacak');
  if (cold || warm) return cold || warm;
  const today = todayOf(w, now);
  const morrow = today && w.days.find(d => d.at > today.at);
  const step = today && morrow ? Math.round(morrow.hi) - Math.round(today.hi) : 0;
  if (Math.abs(step) >= 4) return `Yarın bugünden ${Math.abs(step)} derece ${step > 0 ? 'sıcak' : 'serin'}.`;
  const word = wordOf(here.code).toLocaleLowerCase('tr');
  const later = wordOf(next.find(h => h.at > now + 3 * HOUR)?.code ?? here.code).toLocaleLowerCase('tr');
  return word === later ? `Hava ${word}, böyle kalacak.` : `Şimdi ${word}, birkaç saate ${later}.`;
}

/** Günün tek cümlesi: sınav ya da konser, birazdan başlayacak ders ya da iş (o saate kadar yağacaksa o da), açık bir göktaşı gecesi, on iki saat içinde açık gökte yükseğe çıkan uzay istasyonu, akşamsa yarının ilk işi, değilse hava. events: takvim ve dersler, verilmezse yalnız dersler */
export function headline(s: State, now: number, events?: DayEvent[] | null): string {
  const first = nextUp(s, now, events);
  const said = first && upWords(first, now);
  const near = !!first && !first.allDay && first.begin - now < 3 * HOUR;
  if (first && (near || isBig(first))) return near && s.weather?.hours.some(h => h.at > now - HOUR && h.at <= first.begin && fallOf(h.code)) ? `${said}. ${sentence(s.weather, now)}` : said!;
  const p = nextPass(s, now, 2);
  const night = meteorNight(s.place, now);
  // Birazdan geçecek istasyon beklemez, göktaşları bütün gece sürer
  if (night && (nightCode(s.weather, night, now) ?? 9) < 2 && !(p && p.from - now < HOUR)) return meteorLine(night, now);
  if (!p || p.from - now > 12 * HOUR || !isClear(s.weather, p.from, now) || s.weather!.hours.some(h => h.at > now - HOUR && h.at < p.to && fallOf(h.code))) return said ?? sentence(s.weather, now);
  const side = comesFrom(s, p);
  const look = now >= p.from || p.high >= 70 || side === 'Tepeden' ? 'başını kaldır' : `${side.toLocaleLowerCase('tr').replace(/den$/, 'e').replace(/dan$/, 'ya')} bak`;
  return `${now >= p.from ? 'Şu an' : `${dayKey(p.from) === dayKey(now) ? '' : 'Yarın '}${clockAt(p.from)}`} ${look}, uzay istasyonu geçiyor.`;
}

/** O günün gündüzünde uçuş: kullanıcının sınırlarına uyan en uzun aralık, yoksa neden uymadığı */
function flying(s: State, hours: Hour[]): string {
  const day = hours.map((h, i) => ({ h, v: flightVerdict(s, h), to: hours[i + 1]?.at ?? h.at + HOUR })).filter(x => x.h.day);
  if (!day.length || day.every(x => x.v.level === 3)) return '';
  const runs = day.reduce<(typeof day)[]>((all, x, i) => (x.v.level ? all : i && !day[i - 1].v.level ? [...all.slice(0, -1), [...all[all.length - 1], x]] : [...all, [x]]), []);
  const dusk = sunTimes(day[0].h.at, s.place.lat, s.place.lon)?.set ?? Infinity;
  /** Aralığın bittiği tam saat, güneş battıktan sonraya düşmez */
  const till = (run: typeof day) => {
    const to = Math.min(run[run.length - 1].to, dusk);
    return to - (to % HOUR);
  };
  const long = (run: typeof day) => till(run) - run[0].h.at;
  const best = runs.filter(run => long(run) > 0).sort((a, b) => long(b) - long(a))[0];
  // Gece ya da akşam yağacaksa "bütün gün" denmez. Saatlerin arasından satır bölünmez
  const when = best?.length !== day.length ? best && `${clockOf(best[0].h.at)}–\u2060${clockOf(till(best))}` : hours.some(h => h.code > 50) ? 'gündüz' : 'bütün gün';
  // Yedek hava servisi yukarısını bilmez: o zaman hangi yüksekliğe bakıldığı söylenir
  if (when && day.some(x => x.v.high < s.flight.high)) return `10 m’de ${when} uygun.`;
  if (when) return /^\d/.test(when) ? `Uçuşa ${when} uygun.` : `${when[0].toLocaleUpperCase('tr')}${when.slice(1)} uçuşa uygun.`;
  const noon = (x: (typeof day)[0]) => Math.abs(new Date(x.h.at).getHours() - 13);
  const near = day.filter(x => x.v.level === 1 || x.v.level === 2).sort((a, b) => a.v.level - b.v.level || noon(a) - noon(b))[0];
  if (!near) return '';
  const { h, v } = near;
  const why = h.code >= 95 ? 'fırtına var' : h.code > 50 ? wordOf(h.code).toLocaleLowerCase('tr') : v.bad.has('rain') ? `yağış %${h.rain}` : v.bad.has('wind') ? `${v.high > 10 ? `${v.high} m’de ` : ''}rüzgâr ${Math.round(v.wind!)} m/s` : v.bad.has('gust') ? `hamle ${Math.round(h.gust!)} m/s` : `görüş ${Math.round(h.sight ?? 0)} km`;
  return `${v.level === 1 ? 'Uçarken dikkat' : 'Uçuşa uygun değil'}, ${why}.`;
}
/** Tahminin bir haftadan sonrası kabadır, on altı günden sonrası hiç yoktur */
const [ROUGH, KNOWN] = [7, 15];
/** İlerideki gün bu saatiyle gösterilir: günün en sıcak vaktine yakın, uzak tahminin üç saatlik adımlarından biri */
export const SHOWN = 15;
/** Yağış günün hangi bölümlerinde: "Gece ve akşam". Güne yayılmışsa ya da saatleri bilinmiyorsa boş */
function wetPart(hours: Hour[]): string {
  const parts = ['gece', 'sabah', 'öğleden sonra', 'akşam'].filter((_, i) => hours.some(h => h.code > 50 && Math.floor(new Date(h.at).getHours() / 6) === i));
  return parts.length < 3 ? big(parts.join(' ve ')) : '';
}
/** Bugünden sonraki bir günün havası: gökyüzünün gösterileceği an, varsa günü, simgesi ve tek cümlesi. note: tahmine ne kadar güvenileceği, güveniliyorsa boş */
export function outlook(s: State, key: string, now: number): { at: number; day?: Day; code: number; note: string; said: string; fly?: string } {
  const at = fromKey(key).getTime() + SHOWN * HOUR;
  const w = s.weather;
  const day = w?.days.find(d => dayKey(middayOf(d)) === key);
  const hours = w ? hoursOf(w).filter(h => dayKey(h.at) === key) : [];
  const from = at - KNOWN * DAY;
  if (!day) return { at, code: 0, note: '', said: !w ? 'Hava geliyor…' : from > now ? `Havası ${longDate(from).replace(/ \S+$/, '')} günü belli olur.` : 'Havası daha belli değil.' };
  // Günün kodu en kötü saatinindir: yağmıyorsa gösterilen saatinki söylenir, sabahki sis bütün güne yazılmaz
  const code = fallOf(day.code) ? day.code : (hours.filter(h => h.at <= at).pop()?.code ?? day.code);
  const part = fallOf(day.code) ? wetPart(hours) : '';
  // Güne yayılmış yağışın arasında kuru saatler varsa bütün gün yağacak sanılmaz: “Sağanak yağış. Uçuşa 09:00–13:00 uygun.”
  const often = part || (fallOf(day.code) && hours.some(h => h.code > 50) && hours.filter(h => h.day && h.code <= 50).length > 2 ? 'Zaman zaman' : '');
  const word = often ? `${often} ${wordOf(code).toLocaleLowerCase('tr')}` : wordOf(code);
  const fly = isOld(w, now) ? '' : flying(s, hours);
  // Az önce söylenen neden yinelenmez: “Yağmurlu. Uçuşa uygun değil.”
  const rest = fly.replace(`, ${wordOf(code).toLocaleLowerCase('tr')}.`, '.');
  return { at, day, code, fly, note: isOld(w, now) ? 'eski tahmin' : at - now > ROUGH * DAY ? 'kaba tahmin' : '', said: `${word}, ${part.startsWith('Gece') ? 'en az' : 'gece'} ${deg(day.lo)}. ${rest}`.trim() };
}

/** look 0: tema zemini, 1: gökyüzü zemini, 2: manzara */
export const phrase: Panel = (s, W, H, now, live, _preview, look = 0) => {
  const { place, weather: w } = s;
  const hour = nowOf(w, now);
  if (look === 2) return phraseOnLand(s, W, H, now, live);
  const p = new Pad(look ? { ...themeOf(s.theme), opacity: 0, ink: '#FFFFFF', soft: '#E6EEF5' } : themeOf(s.theme), W, H, 150, 110, 1.7);
  const { t } = p;
  if (look) p.put(ground(p, skyColors(hour, now, place.lat, place.lon)));
  const said = headline(s, now, live.events);
  const { lines, size } = fill(said, p.w - 34, p.h - 58, 34, 12);
  const y = 16 + (p.h - 58 - lines.length * size * 1.24) / 2 + size * 0.95;
  lines.forEach((l, i) => p.put(text(l, 17, y + i * size * 1.24, size, t.ink)));
  if (hour) {
    const temp = `${deg(hour.temp)}C`;
    const tw = widthOf(temp, 14, true);
    p.put(sky(t, hour.code, hour.day, 15, p.h - 35, 21), text(temp, 42, p.h - 19, 14, t.ink, { bold: true }), snug(place.name, p.w - 60 - tw, 13, 11, 50 + tw, p.h - 19, t.soft));
  }
  p.tap(0, 0, p.w, p.h, { ...openWeather, label: said });
  return p.done();
};

/** Cümle göğün tepesinde, sıcaklık toprakta; basık yerde ikisi de soldaki yamaçta */
function phraseOnLand(s: State, W: number, H: number, now: number, live: Live): Drawing {
  const p = new Pad({ ...themeOf(s.theme), opacity: 0 }, W, H, 150, 110, 1);
  const hour = nowOf(s.weather, now);
  const said = headline(s, now, live.events);
  const wide = isWide(p.w, p.h);
  const side = wide && p.h < 150 ? p.w * 0.76 : undefined;
  const foot = p.h - 14;
  const near = side ? p.h * 0.8 : foot - 26;
  const far = near - Math.max(12, Math.min(46, p.h * (side ? 0.2 : 0.11)));
  const room = side ? side * 0.74 : p.w - 32;
  // Kalın yazı ölçülenden yüzde altı geniştir
  const { lines, size } = fill(said, room / 1.06, side ? p.h - 42 : 0.63 * (far + 10) - 10, side ? 26 : 34, 11.5);
  const bottom = 11 + lines.length * size * 1.24;
  p.put(scenery(p.t, p.w, p.h, 24 / p.k, s, now, { near, far, words: [p.w, bottom], side }));
  lines.forEach((l, i) => p.put(text(l, 16, 10 + size * (0.95 + i * 1.24), size, '#FFFFFF', { bold: true })));
  if (hour) {
    const temp = deg(hour.temp);
    const x = 16 + widthOf(temp, 19, true) + 9;
    p.put(text(temp, 16, foot, 19, '#FFFFFF', { bold: true }), snug(s.place.name, (side ? side * 0.98 : p.w - 14) - x, 13.5, 11, x, foot, '#E6EEF0'));
  }
  p.tap(0, 0, p.w, p.h, { ...openWeather, label: said });
  return p.done(false);
}

// ---- Ufuk
/** Güneşin yüksekliğine göre gökyüzü: üst, alt */
const LIGHT: [number, string, string][] = [
  [-14, '#0A1426', '#1C2F4A'],
  [-7, '#122E44', '#44666A'],
  [-1, '#245A68', '#D2924A'],
  [6, '#44829A', '#E6BC86'],
  [16, '#3C86AE', '#A9CDCB'],
  [40, '#2F7DAE', '#93C6CE'],
];
export function airOf(alt: number, code: number): [string, string] {
  const i = LIGHT.findIndex(([a]) => a > alt);
  const b = LIGHT[i < 0 ? LIGHT.length - 1 : i];
  const a = i < 0 ? b : LIGHT[Math.max(0, i - 1)];
  const k = b[0] === a[0] ? 0 : (alt - a[0]) / (b[0] - a[0]);
  const gray = code >= 3 ? 0.62 : 0;
  const dark = Math.max(0, Math.min(1, (6 - alt) / 16));
  return [mix(mix(a[1], b[1], k), mix('#6F838C', '#1B252C', dark), gray), mix(mix(a[2], b[2], k), mix('#A3B2B5', '#33424A', dark), gray)];
}
/** O anki göğün üstü ve altı */
export const airAt = (s: State, now: number) => airOf(sunSeen(now, s.place.lat, s.place.lon).alt, nowOf(s.weather, now)?.code ?? 0);
/** Kartın tamamını dolduran, yukarıdan aşağı geçiş */
export const ground = (p: Pad, [up, down]: [string, string]) =>
  `<defs><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up}"/><stop offset="1" stop-color="${down}"/></linearGradient></defs>` + box(0, 0, p.w, p.h, 24 / p.k, 'url(#air)');

const nightOf = (alt: number) => Math.max(0, Math.min(1, (-2 - alt) / 9));
/** Yazısız manzarada yakın ve uzak tepenin yüksekliği */
export const hillsAt = (near: number, h: number) => Math.max(30, near - Math.min(54, h * 0.17));
function cloudsOf(code: number, night: number, w: number, far: number): string {
  const many = code >= 3 ? 6 : code === 2 ? 3 : code === 1 ? 1 : 0;
  return Array.from({ length: many }, (_, i) => {
    const [x, y] = [((i + 0.15 + rnd(i, 5) * 0.5) / many) * w - 14, rnd(i, 6) * far * 0.42];
    return `<path transform="translate(${n(x)} ${n(y)}) scale(${n(1.5 + rnd(i, 7) * 1.5)})" d="${CLOUD}" fill="${mix('#FFFFFF', '#4A5A66', night)}" fill-opacity="${code >= 3 ? 0.42 : 0.55}"/>`;
  }).join('');
}
/** Uygulamanın süzülen bulutları: w eninde bir gök yan yana iki kez, kayınca dikişi görünmez. Bulut yoksa boş */
export function drift(s: State, now: number, w: number, h: number): string {
  const clouds = cloudsOf(nowOf(s.weather, now)?.code ?? 0, nightOf(sunSeen(now, s.place.lat, s.place.lon).alt), w, hillsAt(h * 0.8, h));
  return clouds && `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * w}" height="${h}" viewBox="0 0 ${2 * w} ${h}">${[-1, 0, 1].map(i => `<g transform="translate(${i * w} 0)">${clouds}</g>`).join('')}</svg>`;
}

/** Uygulamanın gerçekten yağan yağmuru ve karı: h boyunda bir gök alt alta iki kez. Yağış yoksa boş */
export function fall(code: number, w: number, h: number): string {
  const falls = fallOf(code);
  if (!falls) return '';
  const drops = Array.from({ length: 46 }, (_, i) => {
    const [x, y, k] = [rnd(i, 10) * w, rnd(i, 11) * h, rnd(i, 12)];
    return falls === 'Kar' ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(1.1 + k * 1.7)}" fill="#FFFFFF" fill-opacity="${n(0.45 + k * 0.45)}"/>` : path(`M${n(x)} ${n(y)}l${n(-2 - k * 2)} ${n(13 + k * 13)}`, '#E4F0F4', 1.2, `stroke-opacity="${n(0.22 + k * 0.3)}"`);
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${2 * h}" viewBox="0 0 ${w} ${2 * h}">${[-1, 0, 1].map(i => `<g transform="translate(0 ${i * h})">${drops}</g>`).join('')}</svg>`;
}

/** Uygulamada sahne ekranın her yanından bu kadar taşar (ufuk.tsx) */
const SPILL = 28;
/** Durum çubuğuna bırakılan pay */
const TOP = 38;
/** Gökteki yerin çizimdeki karşılığı: güneye bakılır, doğu solda; far uzaktaki tepenin yüksekliği */
const spotOn = (w: number, far: number) => (q: { alt: number; ha: number }): [number, number] => [w * (0.5 + q.ha / 230), far + 8 - (q.alt / 74) * (far - 14)];

/** Uygulamada yazının arkasında çizgi olmaz, yıldız sönükleşir: başlıkta, oyunda (2) altındaki sayılarda da; Hava'nın (3) sıcaklığında ve düğmesinde; Bugün'ün (4) havasında ve tarihinde. w: sahnenin eni, name: Hava'nın başlığı, sağı boştur */
const calmOf = (view: number, top: number | undefined, w: number, name: string): Calm => {
  if (top == null) return () => 1;
  /** a'nın altında 0, 18 birim sonra 1 */
  const past = (v: number, a: number) => Math.max(0, Math.min(1, (v - a) / 18));
  const from = SPILL + top;
  if (view !== 3) return (_x, y) => Math.min(past(y, from + (view === 2 ? 96 : 62)), view === 4 ? past(from + 146, y) : 1);
  const [end, button] = [SPILL + 20 + widthOf(name, 34, true), w - SPILL - 62];
  return (x, y) => Math.min(Math.max(past(y, from + 62), Math.min(past(y, from), past(x, end), past(button, x))), Math.max(past(from + 160, y), past(x, SPILL + 206)), past(from + 230, y));
};

/** Yalnız açık ve az bulutlu gecede yıldızlar. Beş dakikada bir ilerler: sahne de dokununca parlayan şekil de aynı yerde dursun */
function starsOf(s: State, now: number, w: number, far: number) {
  const { lat, lon } = s.place;
  const light = (nowOf(s.weather, now)?.code ?? 0) < 3 ? nightOf(sunSeen(now, lat, lon).alt) : 0;
  // Şekil gerdirilmez: enine ve boyuna ölçeğin ortası
  const k = Math.sqrt(((w / 230) * (far - 14)) / 74);
  return { light, k, list: light ? figures(Math.floor(now / (5 * MIN)) * 5 * MIN, lat, lon, spotOn(w, far), k) : [] };
}

/** Hava sayfasının göğünde dokunulan takımyıldız: parlayan çizimi, adı ve adının ortası. Ölçüler sayfanındır */
export function figureAt(s: State, now: number, width: number, high: number, x: number, y: number, top: number): { name: string; svg: string; x: number; y: number } | null {
  const [w, h] = [width + 2 * SPILL, high + 2 * SPILL];
  const { light, k, list } = starsOf(s, now, w, hillsAt(h * 0.8, h));
  const calm = calmOf(3, top, w, s.place.name);
  const hit = touched(list, x + SPILL, y + SPILL, 40, calm);
  if (!hit) return null;
  const open = hit.dots.filter(d => calm(d.x, d.y) > 0.5);
  const [xs, ys] = [open.map(d => d.x), open.map(d => d.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  /** Yazının eninin yarısı */
  const half = 6 + hit.name.length * 4.5;
  const [cx, cy] = [Math.max(SPILL + half + 4, Math.min(w - SPILL - half - 4, (x0 + x1) / 2)), (y0 + y1) / 2];
  // Adı altında; orada yazı varsa üstünde, yanında ya da şeklin içinde
  const spots: [number, number][] = [[cx, y1 + 18], [cx, y0 - 18], [x1 + half + 8, cy], [x0 - half - 8, cy], [cx, cy]];
  const free = ([a, b]: [number, number]) => [-half, half].every(q => a + q > SPILL && a + q < w - SPILL && calm(a + q, b - 11) === 1 && calm(a + q, b + 11) === 1);
  const [a, b] = spots.find(free) ?? spots[4];
  return { name: hit.name, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${high}" viewBox="${SPILL} ${SPILL} ${width} ${high}">${starry([hit], w, k, light, calm, true)}</svg>`, x: a - SPILL, y: b - SPILL };
}

/**
 * Göktaşı gecesinde uygulamanın göğü: göktaşlarının çıktığı nokta ve tepelerin üstü, sayfanın ölçüleriyle. Gece değilse ya da o nokta batıksa yoktur.
 * open: gök açık, göktaşları kendiliğinden de geçer
 */
export function meteorsFrom(s: State, now: number, width: number, high: number): { x: number; y: number; ground: number; open: boolean } | null {
  const { lat, lon } = s.place;
  const night = meteorNight(s.place, now);
  if (!night || sunSeen(now, lat, lon).alt > -6) return null;
  const at = skyAt(now, lat, lon, night.ra, night.dec);
  if (at.alt < -3) return null;
  const [w, h] = [width + 2 * SPILL, high + 2 * SPILL];
  const far = hillsAt(h * 0.8, h);
  const [x, y] = spotOn(w, far)(at);
  return { x: x - SPILL, y: y - SPILL, ground: far - SPILL, open: (nowOf(s.weather, now)?.code ?? 0) < 3 };
}

/** Ufuk widget'ı: 3. görünümü “Ufukta ne var” */
export const ufuk: Panel = (s, W, H, now, live, preview, look = 0) => horizon(s, W, H, now, live, preview, look === AHEAD ? 5 : look);
/** look 0: tepeler, 1: deniz, 2: yalnız manzara; 3 ve 4: uygulamanın bulutu ve yağışı ayrı oynayan denizi ve tepeleri; 5: önündeki günlerle tepeler (ufukta.ts). top: sayfanın arkasındaysa durum çubuğunun boyu */
export const horizon = (s: State, W: number, H: number, now: number, live: Live, preview?: boolean, view = 0, top = view === 3 || view === 4 ? TOP : undefined): Drawing => {
  const days = view === 5;
  const [look, sea] = [days ? 0 : view >= 3 ? 2 : view, view === 1 || view === 3];
  const p = new Pad({ ...themeOf(s.theme), opacity: 0 }, W, H, 150, 100, 1);
  const { t } = p;
  const { place } = s;
  const hour = nowOf(s.weather, now);
  const code = hour?.code ?? 0;
  const sun = sunSeen(now, place.lat, place.lon);
  const luna = moonSeen(now, place.lat, place.lon);
  const colors = airOf(sun.alt, code);
  const night = nightOf(sun.alt);
  const wide = W >= 250;

  // Yazılar altta, yakın tepenin üstünde durur: arkası hep koyu
  const size = Math.round(look === 2 ? 0 : wide ? Math.min(58, (p.w * 0.56) / clockEm(), p.h * 0.34) : Math.min(50, (p.w - 30) / clockEm(), p.h * 0.3));
  // Basık yerde tarih saatin altına değil yanına yazılır, manzaraya yer kalır
  const flat = wide && p.h < 140;
  const cy = Math.round(p.h - size * 1.12 - (flat ? 12 : 34));
  const near = look === 2 ? p.h * 0.8 : cy - 4;
  const far = hillsAt(near, p.h);
  // Kenarda yarısı kesilmesin
  const spot = ({ alt, ha }: { alt: number; ha: number }) => spotOn(p.w, far)({ alt: Math.max(-6, alt), ha: Math.max(-87.4, Math.min(87.4, ha)) });

  p.put(`<defs><clipPath id="card">${box(0, 0, p.w, p.h, 24 / p.k, '#FFFFFF')}</clipPath></defs>`, ground(p, colors), '<g clip-path="url(#card)">');
  const lights = starsOf(s, now, p.w, far);
  if (lights.light) p.put(starry(lights.list, p.w, lights.k, lights.light, calmOf(view, top, p.w, place.name)));
  const falls = fallOf(code);
  const veil = falls ? 0.15 : code >= 3 ? 0.4 : 1;
  const isSun = sun.alt > -4;
  const [bx, by] = spot(isSun ? sun : luna);
  if (isSun)
    p.put(
      `<defs><radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFE2A8" stop-opacity="${n(0.75 * veil)}"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient></defs>`,
      `<circle cx="${n(bx)}" cy="${n(by)}" r="46" fill="url(#glow)"/><circle cx="${n(bx)}" cy="${n(by)}" r="12" fill="#FFE9BE" fill-opacity="${veil}"/>`,
    );
  else if (luna.alt > -3) p.put(`<g opacity="${veil}">${moon(bx, by, 11, moonAngle(now))}</g>`);
  if (view < 3 || days) p.put(cloudsOf(code, night, p.w, far));
  const marks = days ? marksOf(s, now, live.events) : [];
  /** İşlerin boyu kartınkine uyar */
  const z = Math.max(0.85, Math.min(1.7, p.h / 184));
  const slope = (y: number, high: number, seed: number, x: number) => y - high * (0.6 * Math.sin(x / 37 + seed) + 0.4 * Math.sin(x / 17 + seed * 2.3));
  const ridges = [(x: number) => slope(near + 3, 6, 4.4, x), (x: number) => slope((far + near) / 2 + 2, 8, 2.4, x), (x: number) => slope(far, 9, 0.6, x)];
  const lit = sun.alt < 1;
  const { spots, air } = days ? spotsOf(p, s, now, marks, z, ridges, lit) : { spots: [] };
  if (days) p.put(LAMP, sunRoad(s, now, spot));
  // Uygulamanın göğünde fişekleri parmak atar (ui/fisek.tsx); ana ekranda o gece durur, widget bunun için ayrıca uyanmaz
  if (top == null && festOf(s, now)) p.put(stillSky(p.w, far, Math.floor(now / (5 * MIN))));

  // Uzaktaki tepe göğe karışır; yeşiller temanın rengine çalar
  const land = (k: number, i: number) => mix(mix(colors[1], mix(['#3F8F75', '#2F7D66', '#1D5647'][i], t.ground[i], 0.42), k), '#0A1416', night * 0.5);
  const hill = (y: number, high: number, seed: number, color: string) => {
    let d = `M0 ${n(p.h)}`;
    for (let x = 0; x <= p.w + 6; x += 6) d += `L${n(x)} ${n(slope(y, high, seed, x))}`;
    p.put(`<path d="${d}L${n(p.w + 6)} ${n(p.h)}Z" fill="${color}"/>`);
  };
  const snow = falls === 'Kar';
  /** Tepenin üstüne, öndeki tepe çizilmeden */
  const peopled = (i: 0 | 1 | 2) => {
    if (!days) return;
    flyAhead(p, air, ridges, z, lit, i);
    standing(p, spots, i, ridges[i], lit);
  };
  hill(far, 9, 0.6, land(snow ? 0.12 : 0.45, 0));
  peopled(2);
  if (sea) {
    const top = (far + near) / 2;
    p.put(
      `<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${land(0.45, 1)}"/><stop offset="0.45" stop-color="${land(0.9, 1)}"/><stop offset="1" stop-color="${land(1, 2)}"/></linearGradient></defs>`,
      box(0, top, p.w, p.h - top, 0, 'url(#sea)'),
    );
    // Güneşin ya da ayın sudaki izi; uygulamada orası kartın arkasıdır
    if (view !== 3 && (isSun || luna.alt > -3))
      for (let i = 0; i < 7 && top + 4 + i * 5 < near; i++) {
        const w = (6 + i * 4.5) * (0.6 + rnd(i, 8) * 0.6);
        p.put(box(bx - w / 2 + (rnd(i, 9) - 0.5) * 8, top + 4 + i * 5, w, 1.6, 0.8, isSun ? '#FFE2A8' : '#F4EBD3', `fill-opacity="${n((0.7 - i * 0.08) * veil)}"`));
      }
  } else {
    hill((far + near) / 2 + 2, 8, 2.4, land(snow ? 0.4 : 0.78, 1));
    peopled(1);
    if (code >= 45 && code <= 48)
      p.put(
        '<defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.6" stop-color="#FFFFFF" stop-opacity="0.5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>',
        box(0, far - 24, p.w, near - far + 52, 0, 'url(#mist)'),
      );
    hill(near + 3, 6, 4.4, land(0.98, 2));
    peopled(0);
  }
  if (falls && (view < 3 || days))
    for (let i = 0; i < 40; i++) {
      const [x, y] = [rnd(i, 10) * p.w, rnd(i, 11) * near];
      p.put(snow ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(0.9 + rnd(i, 12) * 0.9)}" fill="#FFFFFF" fill-opacity="0.8"/>` : path(`M${n(x)} ${n(y)}L${n(x - 2.5)} ${n(y + 9)}`, '#E4F0F4', 1.1, 'stroke-opacity="0.5"'));
    }
  p.put('</g>');

  let clock: Drawing['clock'];
  if (look !== 2) {
    const ink = '#FFFFFF';
    const soft = '#DCE8E8';
    const k = p.k;
    if (preview) p.put(text(clockOf(now), 16, cy + size * 0.9, size, ink, { bold: true }));
    else clock = { x: Math.round(16 * k), y: Math.round(cy * k), w: Math.round((wide ? p.w * 0.6 : p.w - 20) * k), h: Math.round(size * 1.15 * k), size: Math.round(size * k), color: ink };
    const y = p.h - 16;
    const temp = hour ? `${deg(hour.temp)}C` : '';
    /** Sıradaki, derecenin yerine yazılır; derece göğün köşesine çıkar */
    const up = days ? aheadWords(s, now, live.events, marks) : undefined;
    if (up && hour && (wide || p.h > 150)) p.put(sign(deg(hour.temp), p.w - 14, wide ? 27 : 26, wide ? 19 : 17, ink, 'end'));
    if (wide) {
      p.put(flat ? text(shortDate(now), p.w - 17, y, 14, soft, end) : text(cut(longDate(now), p.w * 0.6, 14), 17, y, 14, soft));
      if (up) {
        const { lines, size: z } = flat ? { lines: [], size: 14 } : fill(up.name, p.w * 0.4, 36, 14, 11.5);
        const [y1, big] = [flat ? y - 19 : y - 21 - Math.max(0, lines.length - 1) * 17, flat ? 20 : 26];
        lines.forEach((l, i) => p.put(text(l, p.w - 17, y + (i - lines.length + 1) * 17, z, soft, end)));
        p.put(text(up.when, p.w - 17, y1, big, ink, { ...end, bold: true }), up.soon ? text('Yarın', p.w - 24 - widthOf(up.when, big, true), y1, 14, soft, end) : '');
      } else if (hour && flat) p.put(text(temp, p.w - 17, y - 19, 20, ink, { ...end, bold: true }));
      else if (hour) p.put(text(temp, p.w - 17, y - 21, 26, ink, { ...end, bold: true }), snug(place.name, p.w * 0.32, 14, 11, p.w - 17, y, soft, end));
    } else p.put(snug(shortDate(now), p.w - 40 - widthOf(up?.when ?? temp, 14, true), 14, 11, 17, y, soft), text(up?.when ?? temp, p.w - 16, y, 14, ink, { ...end, bold: true }));
  }
  p.tap(0, 0, p.w, p.h, openWeather);
  /** Pet sıradaki işin yanında bekler; uçuşunki havadadır, yanında durulmaz */
  const next = spots.filter(q => !q.hill && q.what !== 'ucus').sort((a, b) => a.at - b.at)[0];
  const tall = next ? Math.min(p.h * 0.27, 70) : Math.min(p.h * 0.46, 118);
  const wait = next && (next.x - next.half - tall * 0.65 > 4 ? next.x - next.half - tall * 0.65 : next.x + next.half - tall * 0.1);
  // Örnekte hep görünür; ana ekranda pet ya buradadır ya kendi widget'ında
  if (preview ? s.pet.visit && look !== 1 && !awayOf(s.pet, now) : outing(s, now, live)) strollPet(p, s, now, live, tall, x => ridges[0](x) + 3, wait);
  // Gezinen petin geniş yerinin üstünde: kapıya dokununca iş açılır
  openings(p, spots, ridges);
  if (look !== 2) {
    const w = wide ? p.w * 0.6 : p.w - 20;
    p.tap(0, cy - 4, w, size * 1.12 + 6, CLOCK);
    // Basık yerde tarih sağ alttadır
    p.tap(flat ? p.w * 0.62 : 0, p.h - 32, flat ? p.w * 0.38 : w, 32, CALENDAR);
  }
  return { ...p.done(), clock };
};

// ---- Manzara
/** near: koyu toprağın üstü, far: ufuk. words: göğün sol üstündeki yazıların sağı ve altı. side: basık yerde yazılar soldaki yamaçtadır, yamacın eni; crest tepesinin yüksekliği */
export type Ground = { near: number; far: number; words?: [right: number, bottom: number]; side?: number; crest?: number };
/**
 * “Manzara” görünümlerinin zemini: Ufuk'un havası, ışığı ve toprağı, yazılara yer bırakarak. Yazı ya göğün koyu tepesinde ya koyu toprakta durur;
 * güneş ya da ay yazının yanında, orada yer yoksa altındadır: doğudan batıya gider, yüksekliğine göre çıkar. Az parça: bu widget'lar sık çizilir.
 */
export function scenery(t: Theme, w: number, h: number, round: number, s: State, now: number, { near, far, words: [right, bottom] = [0, 0], side, crest = 0 }: Ground): string {
  const { lat, lon } = s.place;
  const code = nowOf(s.weather, now)?.code ?? 0;
  const [sun, luna] = [sunSeen(now, lat, lon), moonSeen(now, lat, lon)];
  const [up, down] = airOf(sun.alt, code);
  const night = nightOf(sun.alt);
  const falls = fallOf(code);
  const [snow, mist, shut] = [falls === 'Kar', code >= 45 && code <= 48, code >= 3];
  const open = (x: number, y: number) => x > right || y > bottom;
  const [x0, y0] = side && !crest ? [side * 0.9, 6] : right < w * 0.72 && far - bottom < 70 ? [right, 6] : [6, bottom + 6];
  const R = Math.max(8, Math.min(17, (far - y0) * 0.29));
  // Alçak güneş çabuk yükselir: kışın öğlen de tepenin arkasında kalmasın
  const spot = ({ alt, ha }: { alt: number; ha: number }) => {
    const y = far + 8 - (alt > 0 ? Math.sqrt(alt / 74) * (far + 8 - y0 - R) : alt * 2);
    // Yer yoksa hiç değilse yarısı tepenin üstünde
    return [x0 + R + Math.max(0, Math.min(1, 0.5 + ha / 230)) * (w - 6 - x0 - 2 * R), alt > 6 ? Math.min(y, far - R * 0.3) : y];
  };
  const isSun = sun.alt > -4;
  const [bx, by] = spot(isSun ? sun : luna);
  const deep = mix(up, '#0B2A40', 0.36);
  /** Gece koyulaşan renk */
  const dim = (day: string, dark: string) => mix(day, dark, night);
  const fade = (id: string, color: string, o: number) => `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${color}" stop-opacity="${n(o)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  const disc = (r: number, fill: string) => `<circle cx="${n(bx)}" cy="${n(by)}" r="${n(r)}" fill="${fill}"/>`;
  let svg =
    `<defs><clipPath id="card">${box(0, 0, w, h, round, '#FFFFFF')}</clipPath><linearGradient id="air" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(far + 10)}"><stop offset="0" stop-color="${deep}"/><stop offset="0.68" stop-color="${mix(deep, down, 0.27)}"/><stop offset="1" stop-color="${down}"/></linearGradient>` +
    `${fade('glow', isSun ? '#FFE2A8' : '#F4EBD3', (isSun ? 0.75 : 0.28) * (falls ? 0.3 : shut ? 0.7 : 1))}</defs><g clip-path="url(#card)">${box(0, 0, w, h, 0, 'url(#air)')}`;
  const stars = starsOf(s, now, w, far);
  if (stars.light) svg += starry(stars.list, w, stars.k, stars.light, (x, y) => (open(x, y) ? 1 : 0));
  // Kapalı havada yalnız aydınlığı, siste solgun yuvarlağı görünür
  if (isSun || luna.alt > -3) svg += disc(R * (y0 > 30 ? 3 : 3.8), 'url(#glow)') + (shut && !mist ? '' : isSun ? disc(R, mist ? '#F7F3E8' : '#FFE9BE') : moon(bx, by, R * 0.92, moonAngle(now)));
  if (!shut) for (let i = 0; i < code; i++) {
    // Güneşin önünden geçen bulut
    const k = R / (i ? 9 : 6.5);
    svg += `<path transform="translate(${n(bx + (i ? 1.5 : -1.3) * R - 12 * k)} ${n(by + (i ? -0.5 : 0.5) * R - 12 * k)}) scale(${n(k)})" d="${CLOUD}" fill="${dim('#FFFFFF', '#4A5A66')}" fill-opacity="0.75"/>`;
  }
  const land = (k: number, i: number) => mix(mix(down, mix(['#3F8F75', '#2F7D66', '#1D5647'][i], t.ground[i], 0.42), k), '#0A1416', night * 0.5);
  const white = (k: number) => mix(mix(down, '#F4FAFF', k), '#0D1B2C', night * 0.6);
  const hill = (y: number, up1: number, up2: number, color: string) => `<path d="M0 ${n(y + 3)}C${n(w * 0.2)} ${n(y - up1)} ${n(w * 0.36)} ${n(y - up1)} ${n(w * 0.54)} ${n(y)}S${n(w * 0.85)} ${n(y + up2)} ${n(w)} ${n(y - 3)}V${n(h)}H0Z" fill="${color}"/>`;
  svg += hill(far, 8, 7, snow ? white(0.3) : land(0.45, 0)) + hill((far + near) / 2 + 1, -7, -6, snow ? white(0.62) : land(0.78, 1));
  if (mist) svg += `<defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.6" stop-color="#FFFFFF" stop-opacity="${n(0.5 - night * 0.35)}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>${box(0, far - 24, w, near - far + 48, 0, 'url(#mist)')}`;
  // Bulut tavanı: iki kat, altı yumru yumru. Yazının arkası bununla daha da koyulaşır
  if (shut && !mist)
    for (const [i, part, day, dark] of [[0, 0.42, snow ? '#5F7785' : falls ? '#566E7B' : '#627B88', '#1C2831'], [1, 0.2, snow ? '#506775' : falls ? '#435966' : '#516A78', '#151F27']] as const) {
      let [d, x] = [`M-9 -9H${n(w + 9)}V${n(far * part)}`, w + 9];
      for (let c = 0; x > -9; c++) {
        const q = 30 + rnd(c, 20 + i) * 42;
        d += `a${n(q / 2)} ${n(q * 0.27)} 0 0 1 ${n(-q)} ${n((rnd(c, 30 + i) - 0.5) * 8)}`;
        x -= q;
      }
      svg += `<path d="${d}Z" fill="${dim(day, dark)}" fill-opacity="${i ? 0.85 : 0.75}"/>`;
    }
  const bolt = Math.max(y0, far * 0.34);
  if (code >= 95) svg += `<path transform="translate(${n(bx)} ${n(bolt)}) scale(${n(Math.min(1.7, (far + 4 - bolt) / 29))})" d="M5 0L-6 15L1 15L-4 29L10 10L3 10Z" fill="#FFE9A8"/>`;
  const slope = (d: number) => {
    if (!side) return `M0 ${n(near + d + 4)}C${n(w * 0.22)} ${n(near + d - 5)} ${n(w * 0.4)} ${n(near + d - 4)} ${n(w * 0.6)} ${n(near + d + 1)}S${n(w * 0.88)} ${n(near + d + 5)} ${n(w)} ${n(near + d - 1)}V${n(h)}H0Z`;
    const [top, foot, x] = [crest + d, near + d, (q: number) => n(side + (w - side) * q)];
    return `M0 ${n(top + 2)}C${n(side * 0.5)} ${n(top - 4)} ${n(side * 0.82)} ${n(top - 3)} ${n(side * 0.92)} ${n(top + (foot - top) * 0.42)}S${x(0.24)} ${n(foot)} ${x(0.55)} ${n(foot + 1)}S${x(0.85)} ${n(foot - 3)} ${n(w)} ${n(foot - 2)}V${n(h)}H0Z`;
  };
  if (falls) {
    const drops = Array.from({ length: Math.round((w * near) / 620) }, (_, i) => [rnd(i, 10) * w, far * 0.3 + rnd(i, 11) * (near - far * 0.3)]).filter(([x, y]) => open(x, y));
    svg += snow ? path(drops.map(([x, y]) => `M${n(x)} ${n(y)}h0.01`).join(''), '#FFFFFF', 2.6, 'stroke-opacity="0.9"') : path(drops.map(([x, y]) => `M${n(x)} ${n(y)}l-2.5 9`).join(''), '#E4F0F4', 1.1, 'stroke-opacity="0.5"');
  }
  // Karda yakın tepenin sırtı beyazdır, yazının altı yine koyu
  return `${svg}${snow ? `<path d="${slope(0)}" fill="${dim('#F4F9FA', '#5C6E7A')}"/>` : ''}<path d="${slope(snow ? 5 : 0)}" fill="${land(0.98, 2)}"/></g>`;
}

// ---- Altın saat
/** Güneşin 6 derecenin altında olduğu iki aralık: sabah ve akşam */
function lights(day: number, lat: number, lon: number): [number, number][] {
  const sun = sunTimes(day, lat, lon);
  if (!sun) return [];
  const edge = (from: number, step: number) => {
    let at = from;
    while (sunSeen(at, lat, lon).alt < 6 && Math.abs(at - from) < 3 * HOUR) at += step;
    return at;
  };
  return [
    [sun.rise, edge(sun.rise, 2 * MIN)],
    [edge(sun.set, -2 * MIN), sun.set],
  ];
}

/** Önümüzdeki iki günün uçuşa en uygun altın saati: önce hava, sonra yakınlık */
export function goldenOf(s: State, now: number) {
  const { lat, lon } = s.place;
  const old = isOld(s.weather, now);
  const hours = s.weather && !old ? s.weather.hours : [];
  return [now, now + DAY]
    .flatMap(d => lights(d, lat, lon))
    .filter(([, to]) => to > now + 10 * MIN)
    .map(([from, to]) => {
      const own = hours.filter(h => h.at < to && h.at + HOUR > from);
      const all = own.map(h => flightVerdict(s, h)).sort((a, b) => b.level - a.level);
      const { level, word, high } = all[0] ?? flightVerdict(s, undefined);
      return { from, to, level, word: old ? 'Eski tahmin' : word, high, wind: all.some(v => v.wind != null) ? Math.max(...all.map(v => v.wind ?? 0)) : null };
    })
    .sort((a, b) => a.level - b.level || a.from - b.from)[0];
}

/** look 0: tema zemini, 1: gün batımı zemini */
export const golden: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(look ? { ...themeOf(s.theme), opacity: 0, ink: '#FFFFFF', soft: '#FFE9D6', sun: '#FFE2A8', accent: '#FFFFFF' } : themeOf(s.theme), W, H, low ? 300 : wide ? 310 : 150, low ? 96 : wide ? 136 : 160, 1.6);
  const { t } = p;
  const { place } = s;
  if (look)
    p.put(
      '<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F5468"/><stop offset="0.6" stop-color="#AF6141"/><stop offset="1" stop-color="#CC8443"/></linearGradient></defs>',
      box(0, 0, p.w, p.h, 24 / p.k, 'url(#dusk)'),
    );
  const g = goldenOf(s, now);
  p.tap(0, 0, p.w, p.h, { ...settings('AltinWidget'), label: g ? `Altın saat ${clockOf(g.from)}, ${g.word}. Ayarla` : 'Altın saat. Ayarla' });
  p.put(text('Altın saat', 17, low ? 25 : 29, 15, t.sun, { bold: true }));
  if (wide && !low) p.put(snug(place.name, p.w - 130, 13, 11, p.w - 17, 29, t.soft, end));
  const sun = g && sunTimes(g.from, place.lat, place.lon);
  if (!g || !sun) {
    p.put(text('Hesaplanamıyor', 17, p.h / 2 + 8, 14, t.soft));
    return p.done();
  }
  const range = `${clockOf(g.from)} – ${clockOf(g.to)}`;
  // Uzun boyda iki saat alt alta büyür
  const tall = p.h > 215;
  const size = tall ? fit(clockOf(g.to), p.w - 34, 64) : fit(range, p.w - 34, low ? 31 : 42);
  const y = low ? p.h / 2 + 6 : 34 + (p.h - 34 - 34) / 2 - (wide ? 10 : 18) + size * 0.36;
  const color = look ? t.ink : ([t.accent, t.sun, RED][g.level] ?? t.soft);
  const day = dayKey(g.from) === dayKey(now) ? (now >= g.from ? 'Şu an' : 'Bugün') : 'Yarın';
  const wind = g.wind == null ? '' : `${g.high} m’de ${Math.round(g.wind)} m/s`;
  const under = tall ? y + size * 0.62 : y;
  if (tall) p.put(...[clockOf(g.from), clockOf(g.to)].map((q, i) => text(q, 16, under - (1 - i) * size * 1.02, size, t.ink, { bold: true })));
  else p.put(text(range, 16, y, size, t.ink, { bold: true }));
  if (wide) p.put(text([day, wind].filter(Boolean).join(', '), 17, y + (low ? 19 : 23), 14, t.soft), text(g.word, p.w - 17, low ? 25 : y + 23, low ? 15 : 14, color, { ...end, bold: true }));
  else {
    // Darda gün, yer varsa başlığın yanında durur: rüzgârla bir satırda okunmayacak kadar küçülüyordu
    const apart = widthOf('Altın saat', 15, true) + widthOf(day, 13) < p.w - 38;
    const facts = apart ? wind : [day, wind].filter(Boolean).join(', ');
    p.put(apart ? text(day, p.w - 17, 29, 13, t.soft, end) : '', text(facts, 17, under + 21, fit(facts, p.w - 30, 13, 9), t.soft), text(g.word, 17, under + (facts ? 40 : 21), 14, color, { bold: true }));
  }
  // Günün ışığı: açık yerler altın saat, nokta şimdi
  const at = (ms: number) => 17 + ((ms - sun.rise) / (sun.set - sun.rise)) * (p.w - 34);
  const foot = p.h - (low ? 13 : 20);
  p.put(box(17, foot - 3, p.w - 34, 6, 3, '#FFFFFF', 'fill-opacity="0.2"'));
  for (const [a, b] of lights(g.from, place.lat, place.lon)) p.put(box(at(a), foot - 3, at(b) - at(a), 6, 3, t.sun, g.from >= a && g.from < b ? '' : 'fill-opacity="0.5"'));
  if (now > sun.rise && now < sun.set) p.put(`<circle cx="${n(at(now))}" cy="${n(foot)}" r="5.5" fill="${t.ink}"/>`);
  return p.done();
};

// ---- Gün halkası
/** look 0: takvim, 1: kalan saat, 2: gök kadranı (kadran.ts) */
export const ring: Panel = (s, W, H, now, live, preview, look = 0) => {
  const wide = isWide(W, H);
  const low = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, low ? 300 : wide ? 310 : 150, low ? 96 : 150, 2);
  const { t } = p;
  const { place } = s;
  const start = midnight(now);
  const sun = sunTimes(now, place.lat, place.lon);
  // Uzun boyda halka üstte durur, işler altına iner
  const tall = p.h > 300;
  const r = wide ? p.h / 2 - (low ? 15 : 20) : Math.min(p.w, p.h) / 2 - 18;
  const [cx, cy] = wide ? [20 + r, p.h / 2] : [p.w / 2, tall ? r + 26 : p.h / 2];
  // Gece yarısı altta, öğlen üstte
  const angle = (ms: number) => 180 + ((ms - start) / HOUR) * 15;
  p.tap(0, 0, p.w, p.h, live.events ? CALENDAR : settings('HalkaWidget'));
  const all = aheadOf(s, now, live.events);
  const events = all.filter(e => !e.allDay && e.begin < start + DAY && e.end > start);
  let clock: Drawing['clock'];
  if (look === 2) clock = skyDial(p, s, cx, cy, r + 8, now, events, preview);
  else {
    p.put(track(cx, cy, r, 9));
    if (sun) p.put(arc(cx, cy, r, angle(sun.rise), angle(sun.set), t.sun, 9, 'stroke-opacity="0.6"'));
    for (const e of events) {
      const [a, b] = [angle(Math.max(start, e.begin)), angle(Math.min(start + DAY, e.end))];
      // Arka arkaya dersler tek yay gibi durmasın
      const gap = b - a > 9 ? 1.4 : 0;
      p.put(arc(cx, cy, r - (low ? 9.5 : 12), a + gap, Math.max(a + 5, b - gap), e.color, low ? 4 : 5, e.end < now ? 'stroke-opacity="0.35"' : ''));
    }
    for (let i = 0; i < 24; i += 6) {
      const [x1, y1] = polar(cx, cy, r + 8, i * 15);
      const [x2, y2] = polar(cx, cy, r + 11, i * 15);
      p.put(path(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`, t.soft, 1.8));
    }
    const [x, y] = polar(cx, cy, r, angle(now));
    p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="8.5" fill="${t.ink}" stroke="${t.ground[2]}" stroke-width="3"/>`);
    const d = new Date(now);
    const left = start + DAY - now;
    const [main, sub] = look === 1 ? (left >= HOUR ? [String(Math.floor(left / HOUR)), 'saat kaldı'] : [String(Math.ceil(left / MIN)), 'dakika kaldı']) : [String(d.getDate()), DAYS[d.getDay()]];
    const size = r * (low ? 0.68 : 0.62);
    // Küçük halkanın içine kısası sığar
    const short = look === 1 ? sub.split(' ')[0].replace('dakika', 'dk') : shortDate(now).split(' ')[2];
    p.put(text(main, cx, cy + size * (low ? 0.1 : 0.2), size, t.ink, { ...mid, bold: true }), low ? text(short, cx, cy + 16.2, 13, t.soft, mid) : text(sub, cx, cy + size * 0.2 + r * 0.29, fit(sub, r * 1.35, r * 0.21, 8), t.soft, mid));
  }
  if (wide || tall) {
    const x0 = tall ? 16 : cx + r + 24;
    const w = p.w - x0 - 14;
    const word = !sun ? place.name : now < sun.rise ? `Doğuşa ${span(sun.rise - now)}` : now < sun.set ? `Batışa ${span(sun.set - now)}` : 'Güneş battı';
    const next = all.filter(e => !e.allDay && e.end > now && !isBegun(e, now));
    const today = next.filter(e => e.begin < start + DAY);
    const list = today.length ? today : next.slice(0, 1);
    const dayName = today.length ? '' : nextName(now);
    if (low) {
      // İşler tek satırda: adı solda, saati sağda
      const lines = Math.min(2, list.length);
      const y = (i: number) => p.h / 2 + (i - Math.max(1, lines) / 2) * 27 + 5.4;
      // Kadranda batış zaten çizilidir, ona sığmayan tarih yazılır
      const title = look === 2 ? longDate(now) : word;
      p.put(text(title, x0, y(0), fit(title, w, 16, 11), t.ink, { bold: true }));
      if (!lines) p.put(text(cut(live.events ? 'Bugün başka iş yok' : 'Takvim izni ver', w, 14), x0, y(1), 14, live.events ? t.soft : t.accent));
      list.slice(0, lines).forEach((e, i) => {
        const when = e.begin <= now ? 'Şimdi' : `${dayName} ${clockOf(e.begin)}`.trim();
        const { lines: [name], size } = fill(e.title || 'Adsız', w - 24 - widthOf(when, 13.5), 1, 15, 10);
        p.put(box(x0, y(i + 1) - 14, 4, 18, 2, e.color), text(name, x0 + 12, y(i + 1), size, t.ink), text(when, p.w - 16, y(i + 1), 13.5, e.begin <= now ? t.sun : t.soft, end));
        p.tap(x0, y(i + 1) - 18, w, 27, openEvent(e, `${e.title}, ${when}`));
      });
      return { ...p.done(), clock };
    }
    const from = tall ? cy + r + 18 : 0;
    const room = p.h - from - (tall ? 44 : 60);
    const rows = Math.min(list.length, Math.max(1, Math.floor(room / 36)));
    const long = rows * 50 <= room && list.slice(0, rows).some(e => widthOf(e.title, 10.6) > w - 12);
    const rh = long ? 50 : 36;
    const y0 = from + (p.h - from - 20 - (rows ? rows * rh : 24)) / 2;
    p.put(text(cut(word, w, fit(word, w, 15.5, 11), true), x0, y0 + 14, fit(word, w, 15.5, 11), t.ink, { bold: true }));
    const free = live.events ? 'Bugün başka iş yok' : 'Takvim izni ver';
    if (!rows) p.put(text(cut(free, w, fit(free, w, 13.5, 11)), x0, y0 + 36, fit(free, w, 13.5, 11), live.events ? t.soft : t.accent));
    list.slice(0, rows).forEach((e, i) => {
      const ty = y0 + 26 + i * rh;
      const when = whenOf(e, now, w - 12, 10.6, dayName);
      // Uzun ad önce küçülür, yeri varsa iki satıra iner
      const name = fill(e.title || 'Adsız', w - 12, rh - 20, 14, 10.6);
      p.put(box(x0, ty + 2, 4, rh - 8, 2, e.color), text(when, x0 + 12, ty + rh - 7, fit(when, w - 12, 12, 9), t.soft));
      name.lines.forEach((l, k) => p.put(text(l, x0 + 12, ty + 13 + (k - name.lines.length + 1) * name.size * 1.2 + (rh - 36), name.size, t.ink)));
      p.tap(x0, ty, w, rh, openEvent(e, `${e.title}, ${when}`));
    });
  }
  return { ...p.done(), clock };
};

// ---- Takımyıldız
/** look 0: tema zemini, 1: gece göğü, 2: gerçek yıldızlar (takimyildiz.ts) */
export const stars: Panel = (s, W, H, now, _live, _preview, look = 0) => {
  const p = new Pad(look ? { ...themeOf(s.theme), opacity: 0 } : themeOf(s.theme), W, H, isWide(W, H) ? 260 : 150, isLow(W, H) ? 110 : 140, 1.6);
  const { t } = p;
  if (look) p.put('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1426"/><stop offset="1" stop-color="#223A56"/></linearGradient></defs>', box(0, 0, p.w, p.h, 24 / p.k, 'url(#sky)'));
  if (!s.habits.length) return p.invite('check', 'Her gün bir yıldız', 'Alışkanlık ekle', settings('YildizWidget'));
  const h = s.habits[s.habit % s.habits.length];
  if (look === 2) return starChart(s, W, H, now, h);
  const today = new Date(now);
  const [year, month, date] = [today.getFullYear(), today.getMonth(), today.getDate()];
  const count = new Date(year, month + 1, 0).getDate();
  const did = (d: number) => h.days.includes(dayKey(new Date(year, month, d, 12).getTime()));
  // Her ayın ve alışkanlığın kendi şekli vardır, ay boyunca değişmez
  const seed = (h.id % 9973) * 7 + year * 12 + month;
  const [x0, y0, w, high] = [20, 48, p.w - 40, p.h - 48 - 50];
  const [f, g] = [1.6 + rnd(1, seed) * 1.6, rnd(2, seed) * 6.28];
  const spot = (d: number): [number, number] => {
    const q = (d - 1) / (count - 1);
    const long = 0.03 + 0.94 * q + (rnd(d, seed) - 0.5) * 0.05;
    const across = Math.max(0, Math.min(1, 0.5 + 0.38 * Math.sin(q * 6.28 * f + g) + (rnd(d + 40, seed) - 0.5) * 0.24));
    return high > w * 1.3 ? [x0 + across * w, y0 + long * high] : [x0 + long * w, y0 + across * high];
  };
  for (let i = 0; i < 26; i++) p.put(`<circle cx="${n(rnd(i, 21) * p.w)}" cy="${n(rnd(i, 22) * p.h)}" r="0.7" fill="#FFFFFF" fill-opacity="${n(0.12 + rnd(i, 23) * 0.25)}"/>`);
  let line = '';
  for (let d = 2; d <= date; d++)
    if (did(d) && did(d - 1)) {
      const [a, b] = [spot(d - 1), spot(d)];
      line += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`;
    }
  if (line) p.put(path(line, t.accent, 1.3, 'stroke-opacity="0.6"'));
  let lit = 0;
  for (let d = 1; d <= count; d++) {
    const [x, y] = spot(d);
    if (did(d)) {
      lit++;
      const r = 2.6 + rnd(d, seed + 3) * 1.5;
      p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.3)}" fill="${t.sun}" fill-opacity="0.2"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${d === date ? t.sun : '#FFFFFF'}"/>`);
    } else if (d === date) p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="4.5" fill="none" stroke="${t.sun}" stroke-width="1.6"/>`);
    else p.put(`<circle cx="${n(x)}" cy="${n(y)}" r="1.4" fill="${t.soft}" fill-opacity="${d < date ? 0.45 : 0.25}"/>`);
  }
  const streak = streakOf(h, now);
  const v = streak ? `${streak} gün` : '';
  const total = `${MONTHS[month]}, ${lit} yıldız`;
  p.tap(0, 0, p.w, p.h, s.habits.length > 1 ? { action: 'NEXT_HABIT', label: `${h.name}, bu ay ${lit} yıldız. Sonraki alışkanlık` } : settings('YildizWidget'));
  p.put(
    snug(h.name, p.w - 40 - widthOf(v, 14, true), 15.5, 12, 17, 30, t.ink, { bold: true }),
    text(v, p.w - 17, 30, 14, t.sun, { ...end, bold: true }),
    text(widthOf(total, 13) <= p.w - 70 ? total : `${lit} yıldız`, 17, p.h - 20, 13, t.soft),
  );
  p.round('check', p.w - 30, p.h - 25, 16, !did(date), { action: 'TICK_HABIT', data: { id: h.id }, label: did(date) ? 'Bugünü geri al' : 'Bugünü işaretle' });
  return p.done();
};

// ---- Şimdi
type Moment = { over: string; title: string; under?: string; tap: Parameters<Pad['tap']>[4]; color?: string; code?: { code: number; day: boolean }; todo?: number; /** Sınavın sıradaki konusu */ step?: Record<string, unknown>; end?: number };

/** O an ne lazımsa: sayaç, yaklaşan iş, yağmur, yarın, günaydın ya da sıradaki iş */
export function momentOf(s: State, now: number, events: DayEvent[] | null | undefined): Moment {
  const f = s.focus;
  if (f.phase !== 'idle' && f.end > now) return { over: f.phase === 'work' ? 'Odaklan' : 'Mola', title: '', under: `Bitiş ${clockOf(f.end)}`, end: f.end, tap: settings('OdakWidget') };
  const soon = (events ?? []).find(e => !e.allDay && e.end > now && e.begin < now + 90 * MIN);
  const todo = todayTodos(s, now).filter(x => !x.done && !begun(x, now)).map(x => ({ ...x, text: nameOf(x.text)[0], show: isShow(x.text) }));
  // Saati yaklaşan ya da yeni geçen iş; sınav ve konser dersten de önce, ötekiler saatine göre
  const close = todo.filter(x => x.time && x.day && Math.abs(timeOn(x.day, x.time) - now - 30 * MIN) < 60 * MIN);
  const due = close.find(x => x.show) ?? close[0];
  const at = due ? timeOn(due.day!, due.time!) : 0;
  if (soon && !(at > now && (due.show || at <= soon.begin))) return { over: soon.begin <= now ? 'Şimdi' : 'Birazdan', title: soon.title || 'Adsız', under: (soon.begin <= now ? `Bitiş ${clockOf(soon.end)}` : clockOf(soon.begin)) + placeOf(soon), color: soon.color, tap: openEvent(soon) };
  const topic = nextStep(s, now);
  const page = { action: 'OPEN_URI', data: { uri: 'panom://plan' }, label: 'Planı aç' };
  if (due) return { over: at > now ? 'Birazdan' : 'Vakti geldi', title: due.text, under: due.time, todo: due.id, tap: page };
  const w = s.weather;
  const here = nowOf(w, now);
  const hour = new Date(now).getHours();
  const late = hour >= 18;
  const dark = late || hour < 5;
  const day = dayKey(midnight(now) + (late ? DAY : 0) + 2 * HOUR);
  const list = aheadOf(s, now, events).filter(e => e.begin > now);
  const up = nextUp(s, now, events);
  const wake = dark ? up ?? list.find(e => dayOf(e) === day) : undefined;
  // Akşam yarının işi yağmurdan önemlidir, yağmur kapıda değilse
  const wet = here && !fallOf(here.code) && w!.hours.find(h => h.at > now && h.at < now + (wake ? 1 : 3) * HOUR && fallOf(h.code));
  if (wet) return { over: 'Hava', title: sentence(w, now), code: wet, tap: openWeather };
  const line = (e: DayEvent | undefined) => (e ? `${e.allDay ? 'Bugün' : clockOf(e.begin)} ${e.title || 'Adsız'}` : undefined);
  if (dark) {
    const next = w?.days.find(d => dayKey(middayOf(d)) === day);
    const forecast = next && `${wordOf(next.code)}, ${deg(next.lo)} ile ${deg(next.hi)} arası`;
    const over = late ? 'Yarın' : 'Bugün';
    const code = next && { code: next.code, day: true };
    // Bu akşamın işi yarınkinden, yarının havasından önce
    if (wake && dayOf(wake) !== day) return { over: `Bugün ${clockOf(wake.begin)}`, title: wake.title || 'Adsız', under: wake.place, color: wake.color, tap: openEvent(wake) };
    if (wake) return { over: wake.allDay ? over : `${over} ${clockOf(wake.begin)}`, title: wake.title || 'Adsız', under: [wake.place, next && `${deg(next.lo)} ile ${deg(next.hi)} arası`].filter(Boolean).join(', '), code, tap: openEvent(wake) };
    if (forecast) return { over, title: forecast, code, tap: openWeather };
  }
  const first = list.find(e => !e.allDay && dayOf(e) === dayKey(now));
  if (hour < 11 && here) return { over: 'Günaydın', title: `${wordOf(here.code)}, en yüksek ${deg(todayOf(w, now)?.hi ?? here.temp)}`, under: line(up ?? first) ?? (topic && !todo[0]?.time ? topic.step.text : todo[0]?.text), code: here, tap: openWeather };
  // Saatli işlerden sonra, ötekilerden önce sınavın konusu
  if (topic && !todo[0]?.time) return { over: topic.goal.name, title: topic.step.text, under: `${topic.goal.count} / ${topic.goal.target} konu`, step: { id: topic.goal.id, step: topic.step.text, on: true }, tap: page };
  if (todo.length) return { over: 'Sıradaki iş', title: todo[0].text, under: todo.length > 1 ? `${todo.length - 1} iş daha` : undefined, todo: todo[0].id, tap: page };
  if (first) return { over: 'Bugün', title: first.title || 'Adsız', under: clockOf(first.begin) + placeOf(first), color: first.color, tap: openEvent(first) };
  return { over: 'Hava', title: sentence(w, now), code: here, tap: openWeather };
}

/** Saatli hâlin tek sıralık yeri: üstte saat, tarih ve hava, altındaki kart tek satır */
function lowMoment(s: State, W: number, H: number, now: number, live: Live, preview: boolean): Drawing {
  const p = new Pad(themeOf(s.theme), W, H, 300, 96);
  const { t } = p;
  const m = momentOf(s, now, live.events);
  const hour = nowOf(s.weather, now);
  const top = p.h - 48;
  const size = Math.min(38, top - 9);
  const cw = size * clockEm();
  const y = (top - size * 1.15) / 2 + 2;
  if (preview) p.put(text(clockOf(now), 16, y + size * 0.93, size, t.ink, { bold: true }));
  const temp = hour ? `${deg(hour.temp)}C` : '';
  const x0 = p.w - 49 - widthOf(temp, 21, true);
  if (hour) p.put(text(temp, p.w - 17, y + size * 0.93, 21, t.ink, { ...end, bold: true }), sky(t, hour.code, hour.day, x0, y + size * 0.93 - 20, 25));
  // Saatle hava arasında yer azsa gün adı, sonra tarih düşer
  const date = [shortDate(now), shortDate(now).split(' ').slice(0, 2).join(' ')].find(q => widthOf(q, 14) <= x0 - 34 - cw);
  if (date) p.put(text(date, 28 + cw, y + size * 0.93, 14, t.soft));
  p.tap(0, 0, p.w, top, openWeather);
  p.tap(0, 0, 22 + cw, top, CLOCK);
  p.tap(22 + cw, 0, 90, top, CALENDAR);
  p.put(pane(t, 10, top, p.w - 20, 40, 14));
  p.tap(10, top, p.w - 20, 40, { ...m.tap, label: `${m.over}. ${m.title}` });
  const cy = top + 20;
  let x = 22;
  if (m.color) {
    p.put(box(20, top + 9, 4, 22, 2, m.color));
    x = 32;
  } else if (m.code) {
    p.put(sky(t, m.code.code, m.code.day, 19, cy - 13, 26));
    x = 53;
  }
  /** Başlık v olunca ada kalan yer */
  const left = (v: string) => p.w - 29 - x - widthOf(v, 13.5, true);
  // İşin saati ve yeri ada yer kalıyorsa sağda durur, kalmıyorsa “Birazdan”ın yerine geçer
  const own = m.color ? m.under : '';
  const tail = own && left(m.over) - 12 - widthOf(own, 13.5) > Math.min(150, widthOf(m.title, 15)) ? own : '';
  const name = wrap(m.title, left(own ?? ''), 12.8, 2);
  const over = !own || tail ? m.over : name.whole && !name.split ? own : own.split(', ')[0];
  p.put(text(over, x, cy + 4.8, 13.5, t.accent, { bold: true }));
  x += widthOf(over, 13.5, true) + 9;
  if (m.end != null) {
    const [z, two] = [26, (v: number) => String(Math.floor(v)).padStart(2, '0')];
    const w = z * clockEm() + 8;
    if (preview) p.put(text(`${two((m.end - now) / MIN)}:${two(((m.end - now) % MIN) / 1000)}`, p.w - 22 - w / 2, cy + z * 0.36, z, t.ink, { ...mid, bold: true }));
    else p.native('CHRONO', p.w - 22 - w, cy - z * 0.65, w, z * 1.3, { end: m.end, size: z, color: t.ink });
  } else {
    if (tail) p.put(text(tail, p.w - 22, cy + 4.8, 13.5, t.soft, end));
    const { lines, size: z } = fill(m.title, p.w - 20 - x - (m.todo != null ? 32 : tail ? widthOf(tail, 13.5) + 14 : 0), 36, 18, 12.8);
    lines.forEach((l, i) => p.put(text(l, x, cy + z * 0.36 + (i - (lines.length - 1) / 2) * z * 1.2, z, t.ink)));
  }
  if (m.todo != null) {
    p.put(`<circle cx="${n(p.w - 31)}" cy="${n(cy)}" r="12" fill="none" stroke="${t.accent}" stroke-width="2"/>`, icon('check', p.w - 31, cy, 14, t.accent, 2.4));
    p.tap(p.w - 52, top, 42, 40, { action: 'TOGGLE', data: { id: m.todo }, label: `Bitti: ${m.title}` });
  }
  return { ...p.done(), clock: preview ? undefined : { x: Math.round(16 * p.k), y: Math.round(y * p.k), w: Math.round((cw + 8) * p.k), h: Math.round(size * 1.15 * p.k), size: Math.round(size * p.k), color: t.ink } };
}
/** look 0: saatli, 1: yalnız kart */
export const moment: Panel = (s, W, H, now, live, preview, look = 0) => {
  if (!look && isLow(W, H)) return lowMoment(s, W, H, now, live, !!preview);
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 320 : 150, look ? 96 : wide ? 146 : 164, 1.4);
  const { t } = p;
  const m = momentOf(s, now, live.events);
  const hour = nowOf(s.weather, now);
  let clock: Drawing['clock'];
  let top = 12;
  if (!look) {
    const size = Math.min(wide ? 48 : 44, (p.w - 30) / clockEm());
    if (preview) p.put(text(clockOf(now), 16, 12 + size * 0.9, size, t.ink, { bold: true }));
    else clock = { x: Math.round(16 * p.k), y: Math.round(12 * p.k), w: Math.round((wide ? p.w * 0.55 : p.w - 20) * p.k), h: Math.round(size * 1.15 * p.k), size: Math.round(size * p.k), color: t.ink };
    const temp = hour ? `${deg(hour.temp)}C` : '';
    if (wide) {
      p.put(text(shortDate(now), p.w - 17, 54, 13.5, t.soft, end), text(temp, p.w - 17, 34, 22, t.ink, { ...end, bold: true }));
      if (hour) p.put(sky(t, hour.code, hour.day, p.w - 17 - widthOf(temp, 22, true) - 30, 13, 25));
      top = 12 + size * 1.15 + 8;
    } else {
      const y = 12 + size * 1.15 + 14;
      p.put(text(cut(shortDate(now), p.w - 40 - widthOf(temp, 13.5, true), 13.5), 17, y, 13.5, t.soft), text(temp, p.w - 17, y, 13.5, t.ink, { ...end, bold: true }));
      top = y + 9;
    }
    p.tap(0, 0, p.w, top, openWeather);
    p.tap(0, 0, wide ? p.w * 0.56 : p.w, 12 + size * 1.15, CLOCK);
    if (wide) p.tap(p.w * 0.62, 40, p.w * 0.38, 24, CALENDAR);
    else p.tap(0, 12 + size * 1.15, p.w * 0.62, 26, CALENDAR);
  }
  const h = p.h - top - 12;
  p.put(pane(t, 12, top, p.w - 24, h));
  p.tap(12, top, p.w - 24, h, { ...m.tap, label: `${m.over}. ${m.title}` });
  let x = 26;
  let w = p.w - 52;
  if (m.color) {
    p.put(box(23, top + 12, 4, h - 24, 2, m.color));
    [x, w] = [36, w - 10];
  } else if (m.code && (wide || (look && m.title.split(' ').every(q => widthOf(q, 12) <= p.w * 0.8 - 62)))) {
    const q = Math.min(40, h - 24, p.w * 0.2);
    p.put(sky(t, m.code.code, m.code.day, 24, top + (h - q) / 2, q));
    [x, w] = [24 + q + 12, w - q - 10];
  }
  if (m.todo != null || m.step) w -= 34;
  const [lx, opt] = m.end != null ? [p.w / 2, mid] : [x, {}];
  const under = h >= (m.end != null ? 72 : wide ? 62 : 96) ? m.under : undefined;
  // Alt satıra yer yoksa işin saati ve yeri “Birazdan”ın yerine yazılır
  const most = p.w - 54;
  const own = !under && !!m.color && !!m.under;
  // Süren dersin bitişi dersliğinden önemlidir
  const over = !own ? m.over : m.over === 'Şimdi' && widthOf(m.under!, 9.8) > most ? m.under!.split(', ')[0] : m.under!;
  // Uzun sınav adı ve derslik önce küçülür, sonra kesilir
  const thick = !own || widthOf(over, 10.5, true) <= most;
  const oz = m.step || own ? Math.max(own ? 9.8 : 10, Math.min(12.5, most / widthOf(over, 1, thick))) : 12.5;
  p.put(text(m.step || own ? cut(over, most + 2, oz, thick) : over, lx, top + 21, oz, t.accent, { ...opt, bold: thick }));
  // Sığmayan alt satır virgülden bölünür, yeri varsa uzun ad da alta iner; yer yoksa sonu düşer, derslik kalır
  const foot = !under ? [] : widthOf(under, 11) <= w ? [under] : h > 130 ? under.split(', ').flatMap(l => wrap(l, w, 11, 2).lines).slice(0, h > 200 ? 3 : 2) : under.split(', ').slice(0, 1);
  const room = h - 28 - 8 - foot.length * 16;
  if (m.end != null) {
    const size = Math.min(56, room, w / clockEm());
    const y = top + 26 + room / 2;
    const cw = size * clockEm() + 8;
    const two = (v: number) => String(Math.floor(v)).padStart(2, '0');
    if (preview) p.put(text(`${two((m.end - now) / MIN)}:${two(((m.end - now) % MIN) / 1000)}`, p.w / 2, y + size * 0.36, size, t.ink, { ...mid, bold: true }));
    else p.native('CHRONO', (p.w - cw) / 2, y - size * 0.65, cw, size * 1.3, { end: m.end, size, color: t.ink });
  } else {
    const { lines, size } = fill(m.title, w, room, wide ? 22 : 19, 11);
    const y = top + 26 + (room - lines.length * size * 1.24) / 2 + size * 0.95;
    lines.forEach((l, i) => p.put(text(l, x, y + i * size * 1.24, size, t.ink)));
  }
  foot.forEach((l, i) => p.put(text(cut(l, w, 11), lx, top + h - 12 - (foot.length - 1 - i) * 16, Math.min(13, Math.max(11, w / widthOf(l, 1))), t.soft, opt)));
  if (m.todo != null || m.step) {
    const [cx, cy] = [p.w - 36, top + h / 2];
    p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="13" fill="none" stroke="${t.accent}" stroke-width="2"/>`, icon('check', cx, cy, 15, t.accent, 2.4));
    p.tap(cx - 21, cy - 21, 42, 42, { ...(m.step ? { action: 'TICK_STEP', data: m.step } : { action: 'TOGGLE', data: { id: m.todo } }), label: `Bitti: ${m.title}` });
  }
  return { ...p.done(), clock };
};
