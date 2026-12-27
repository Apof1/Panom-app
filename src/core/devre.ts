import Panom from '../../modules/panom-yerel';
import { dayFor } from './ekran';
import { whenOf } from './ikimiz';
import { still } from './liquid';
import { Pad, RED, fit, isWide, mid, settings, type Panel } from './panels';
import { dayKey, fromKey, readState, within, type Device, type Item, type Said, type State } from './store';
import { box, cut, n, path, text, widthOf } from './svg';
import { themeOf } from './themes';
import { HOUR, clockOf } from './weather';

/**
 * Evdeki kart: kullanıcının kendi ESP32'si ya da bir WLED lambası. GET /panom'a tek satırla cevap verir, POST /panom/dugme düğmesidir,
 * POST /panom/haber arkadaştan gelenin türü, POST /panom/ekran ekranlı kartın günüdür (karta yüklenen kodlar: devre-kod.ts). Telefon yalnızca ev ağına çıkar (Card.kt).
 * Kartın söylediği her şey yabancı yazıdır: readCard'dan geçmeden kayda ve çizime girmez. Aynı numara başka bir Wi-Fi'da başkasınındır:
 * gün de haberin türü de ancak adresteki, kart olduğunu o anda gösterirse gider.
 */
export const MOST_DEVICES = 3;
const DAY = 24 * HOUR;
/** Neden cevap yok; Card.kt'nin sözleriyle */
export const WHY: Record<string, string> = {
  wifi: 'Telefon Wi-Fi’a bağlı değil.',
  ad: 'Bu adda bir kart bulunamadı, IP adresini dene.',
  uzak: 'Bu adres ev ağında değil.',
  baska: 'Kart, telefonun bağlı olduğu Wi-Fi’da değil.',
  yok: 'Bu adreste cevap veren yok; kart açık ve aynı Wi-Fi’da mı?',
  sessiz: 'Karta ulaşıldı ama cevap vermedi.',
  bozuk: 'Cevap geldi ama Panom’un anladığı gibi değil.',
};

/** Elle yazılan adres, kayda gireceği hâliyle; anlaşılmadıysa ''. Yalın ad da olur: kart, kart.local demektir */
export function addressOf(typed: string): string {
  const [, host = '', port = '80'] = /^([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::(\d{1,5}))?$/.exec(typed.trim().toLowerCase().replace(/^http:\/\//, '').replace(/\/.*$/, '')) ?? [];
  if (!host || /(^|\.)-|-(\.|$)/.test(host) || +port < 1 || +port > 65535) return '';
  return (host.includes('.') ? host : `${host}.local`) + (+port === 80 ? '' : `:${+port}`);
}

// ---- Kartın söylediği
/** Denetim karakteri çizimi bozar, yön karakteri yazıyı ters çevirir. Kesilen üç noktayla biter: yarım sayı doğru sanılmasın */
const tidy = (v: unknown, most: number): string => {
  const all = [...(typeof v === 'string' ? v : '').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()];
  return all.length > most ? `${all.slice(0, most - 1).join('')}…` : all.join('');
};
const json = (raw: string): Record<string, unknown> => {
  try {
    return Object(JSON.parse(raw));
  } catch {
    return {};
  }
};
const part = (v: unknown) => (typeof v === 'number' ? Math.max(0, Math.min(1, v)) : undefined);
/** Sayı dört basamağa yuvarlanır, büyüğü tam yazılır */
const numeral = (v: number) => String(Math.abs(v) < 1000 ? Number(v.toPrecision(4)) : Math.round(v)).replace('.', ',');
/** { ad, deger, birim, seviye, dugme, ekran }; yalnız deger şarttır. null: kart ayakta ama ölçemiyor. Anlaşılmayan cevapta null */
export function readCard(raw: string): Said | null {
  const { ad, deger, birim, seviye, dugme, ekran } = json(raw);
  const value = deger === null ? '–' : tidy(typeof deger === 'number' ? numeral(deger) : deger, 12);
  return value ? { name: tidy(ad, 24) || 'Kart', value, unit: tidy(birim, 10), level: part(seviye), button: tidy(dugme, 16) || undefined, screen: ekran === true || undefined } : null;
}
const [ON, OFF] = ['Yak', 'Söndür'];
/** WLED'in /json/state cevabı */
export function readLamp(raw: string, name: string): Said | null {
  const { on, bri } = json(raw);
  if (typeof on !== 'boolean' || typeof bri !== 'number') return null;
  const level = part(bri / 255)!;
  return { name, value: on ? `%${Math.round(level * 100)}` : 'Kapalı', unit: on ? 'ışık' : '', level: on ? level : 0, button: on ? OFF : ON };
}

// ---- Karta sorulan
type Heard = { id: number; at: number; said?: Said; why?: string };
const call = async (address: string, path: string, body: string | null = null): Promise<{ text: string; why: string }> => {
  const [host, port] = address.split(':');
  return (await Panom?.askCard?.(host, Number(port ?? 80), path, body).catch(() => null)) ?? { text: '', why: 'yok' };
};
const read = (d: Device, raw: string) => (d.wled ? readLamp(raw, d.said.name) : readCard(raw));
/** Ekranlı kartın aldığı son gün: değişmedikçe yeniden gitmez */
const told = new Map<number, string>();
/** Kart şimdi ne diyor. Ekranı olduğunu söylediyse ardından günü öğrenir (ekran.ts); "gun": false, günü ya da saati bilmiyor demektir */
export async function listen(d: Device): Promise<Heard> {
  const at = Date.now();
  const { text: raw, why } = await call(d.at, d.wled ? '/json/state' : '/panom');
  const said = why ? null : read(d, raw);
  if (said?.screen) {
    // Kart sorulurken işler kapatılmış ya da kart silinmiş olabilir
    const s = await readState();
    const own = s.devices.find(x => x.id === d.id);
    const day = own && dayFor(s, own);
    if (day && (told.get(d.id) !== day || json(raw).gun === false)) {
      const answer = await call(d.at, '/panom/ekran', `saat=${Math.round(Date.now() / 1000)}&gun=${encodeURIComponent(day)}`);
      if (!answer.why) told.set(d.id, day);
    }
  }
  return said ? { id: d.id, at, said } : { id: d.id, at, why: why || 'bozuk' };
}
/** Düğmesine basar. Widget'ta ne yazıyorsa o gider: istek kartta iki kez işlense de röle tersine dönmez. done: oldu mu */
export async function push(d: Device, button: string): Promise<Heard & { done: boolean }> {
  const at = Date.now();
  const { text: raw, why } = await (d.wled ? call(d.at, '/json/state', JSON.stringify({ on: button === ON, v: true })) : call(d.at, '/panom/dugme', `dugme=${encodeURIComponent(button)}`));
  const said = why ? null : read(d, raw);
  if (said) return { id: d.id, at, said, done: true };
  // Ulaşıldıysa geç kalmış ya da başka bir şey söylemiş olabilir: ne olduğu kendisine sorulur, düğmeye yeniden basılmaz
  const next = ['', 'sessiz', 'bozuk'].includes(why) ? await listen(d) : { id: d.id, at, why };
  return { ...next, done: !why || (!!next.said && next.said.button !== button) };
}
/** Yeni adreste kim var: Panom'un kodu yüklü bir kart ya da bir WLED lambası */
export async function meet(address: string): Promise<{ said: Said; wled?: boolean } | { why: string }> {
  const card = await call(address, '/panom');
  const said = card.why ? null : readCard(card.text);
  if (said) return { said };
  if (card.why && card.why !== 'bozuk') return { why: card.why };
  const state = await call(address, '/json/state');
  const lamp = readLamp(state.text, '');
  return lamp ? { said: { ...lamp, name: tidy(json((await call(address, '/json/info')).text).name, 24) || 'Lamba' }, wled: true } : { why: 'bozuk' };
}
/** Karta söylenen tür; sürpriz kutunun içindeki söylenmez. Öteki haberler (gün, misafir…) boş */
export const wordOf = (x: Item) => (['kalp', 'not', 'cizim', 'foto', 'sarki'].includes(x.what) ? (x.open ? 'kutu' : x.what) : '');
/** Soluk alan lambalar: üst üste gelen ikinci haber, ilkinin rengini lambanın kendi rengi sanmasın */
const glowing = new Set<string>();
/** Arkadaştan gelenin türü karta gider. WLED lambası sekiz saniye soluk alıp verir, sonra bulunduğu gibi bırakılır; telefon arada kesilirse bir dakikada eski parlaklığına kendisi iner */
export async function tell(d: Device, word: string): Promise<void> {
  if (!d.wled) {
    if (readCard((await call(d.at, '/panom')).text)) await call(d.at, '/panom/haber', `ne=${word}`);
    return;
  }
  if (glowing.has(d.at)) return;
  glowing.add(d.at);
  try {
    await glow(d.at, word === 'kalp' ? [255, 40, 90] : [255, 150, 40]);
  } finally {
    glowing.delete(d.at);
  }
}
async function glow(address: string, color: number[]): Promise<void> {
  const { on, bri, seg, nl } = json((await call(address, '/json/state')).text);
  if (typeof bri !== 'number' || !Array.isArray(seg)) return;
  await call(address, '/json/state', JSON.stringify({ on: true, bri: Math.max(bri, 140), seg: seg.map(x => ({ id: Object(x).id, fx: 2, col: [color] })), nl: { on: true, dur: 1, mode: 1, tbri: on ? bri : 0 } }));
  await new Promise(done => setTimeout(done, 8000));
  await call(address, '/json/state', JSON.stringify({ on, bri, seg, nl: nl ?? { on: false }, tt: 10 }));
}

// ---- Değişiklikler
export const addDevice = (at: string, { said, wled }: { said: Said; wled?: boolean }, now = Date.now()) => (s: State): State => {
  const old = s.devices.find(d => d.at === at);
  if (!old && s.devices.length >= MOST_DEVICES) return s;
  const id = old?.id ?? s.next;
  const next = old ? s : { ...s, next: s.next + 1, device: s.devices.length, devices: [...s.devices, { id, at, wled, said, got: 0, past: [], trouble: '', pressed: 0 }] };
  return hear({ id, at: now, said })(next);
};
const numberOf = (x: Said) => Number(/-?\d+(?:[.,]\d+)?/.exec(x.value)?.[0].replace(',', '.') ?? NaN);
/** Son günün sayıları. Sonuncusu hep en yenidir; ondan öncekiler en az on dakika arayla durur */
const keep = (past: Device['past'], at: number, v: number): Device['past'] => {
  const day = past.filter(([x]) => x > at - DAY && x < at);
  const close = day.length > 1 && day.at(-1)![0] - day.at(-2)![0] < 10 * 60000;
  return Number.isFinite(v) ? [...(close ? day.slice(0, -1) : day), [at, v]] : day;
};
/** Soruşun sonucu kayda geçer. Düğmeden önce sorulup sonra gelen cevap, kartın yeni hâlinin üstüne yazılmaz */
export const hear = ({ id, at, said, why = '' }: Heard) => (s: State): State => ({
  ...s,
  devices: s.devices.map(d => (d.id !== id || (at < d.pressed && at > d.pressed - 60000) ? d : said ? { ...d, said, got: at, trouble: '', past: d.wled ? [] : keep(d.past, at, numberOf(said)) } : { ...d, trouble: why })),
});
const [DOUBLE_MS, LATE_MS] = [1500, 15000];
/**
 * Düğmeye basış, gitmeden önce yazılır. at: parmağın değdiği an. Üst üste iki dokunuş, Android'in dakikalarca beklettiği ve süreç ölünce yeniden
 * çalıştırdığı dokunuş sayılmaz: durum değişmez
 */
export const press = (id: number, at: number, now = Date.now()) => (s: State): State => {
  const d = s.devices.find(x => x.id === id);
  return !d || !within(at, LATE_MS, now) || Math.abs(at - d.pressed) < DOUBLE_MS ? s : { ...s, devices: s.devices.map(x => (x === d ? { ...d, pressed: at } : x)) };
};
export const setLamp = (id: number, lamp: boolean) => (s: State): State => ({ ...s, devices: s.devices.map(d => (d.id === id ? { ...d, lamp } : d)) });
export const setTasks = (id: number, tasks: boolean) => (s: State): State => ({ ...s, devices: s.devices.map(d => (d.id === id ? { ...d, tasks } : d)) });

// ---- Widget
/** "14:20’den beri yok". Ek, saatin son okunan sayısına uyar */
export function sinceOf(at: number, now: number): string {
  const days = Math.round((fromKey(dayKey(now)).getTime() - fromKey(dayKey(at)).getTime()) / DAY);
  if (days > 0) return days === 1 ? 'Dünden beri yok' : `${days} gündür yok`;
  const v = new Date(at).getMinutes() || new Date(at).getHours();
  const end = v % 10 ? ['den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den', 'dan'][(v % 10) - 1] : ['dan', 'dan', 'den', 'dan', 'tan', 'den'][v / 10];
  return `${clockOf(at)}’${end} beri yok`;
}
/** Son günün çizgisi; sağ kenar şimdidir */
function graph(past: Device['past'], now: number, [x0, top, x1, low]: number[], color: string, sun: string): string {
  const all = past.map(q => q[1]);
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  // Ufak kıpırtı dağ gibi görünmesin
  const span = Math.max(hi - lo, Math.abs(hi) / 20, 0.01);
  const at = past.map(([x, v]) => [x0 + ((x1 - x0) * (x - past[0][0])) / Math.max(1, now - past[0][0]), (top + low) / 2 - ((low - top) * (v - (lo + hi) / 2)) / span]);
  const d = `M${at.map(q => q.map(n).join(' ')).join('L')}`;
  const [x, y] = at.at(-1)!;
  return `<path d="${d}L${n(x)} ${n(low + 7)}L${n(x0)} ${n(low + 7)}Z" fill="${color}" fill-opacity="0.16"/>${path(d, color, 2.4)}<circle cx="${n(x)}" cy="${n(y)}" r="4" fill="${sun}"/>`;
}
const DEVICE = 'DevreWidget';
/** Kartın adı, değeri, seviyesi su olarak ya da son günü çizgi olarak, düğmesi. Birden çok kart varsa dokununca sıradaki */
export const cardPanel: Panel = (s, W, H, now, live) => {
  const wide = W >= 230 && isWide(W, H);
  const small = !wide && (W < 130 || H < 140);
  const index = s.device % Math.max(1, s.devices.length);
  const d = s.devices[index];
  if (!d) return new Pad(themeOf(s.theme), W, H, 150, 128, 1.7).invite('bolt', 'Kendi devren burada', 'Kart ekle', settings(DEVICE));
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : small ? 110 : 150, wide ? 112 : small ? 84 : 168, 1.7);
  const { t } = p;
  const { name, value, unit, level, button } = d.said;
  const says = `${value} ${unit}`.trim();
  const when = live.card === 'sor' ? 'Soruluyor…' : d.trouble ? sinceOf(d.got, now) : whenOf(d.got, now);
  p.tap(0, 0, p.w, p.h, { action: 'NEXT_DEVICE', label: `${name}, ${says}, ${when}. ${s.devices.length > 1 ? 'Sonraki kart' : 'Yenile'}` });
  if (!small) p.tap(0, 0, p.w, 38, settings(DEVICE));

  // Solda ad, değer ve saat; genişte sağda, uzunda ortada son günün çizgisi
  const [left, top, low] = small ? [10, 19, p.h - 10] : [16, 29, p.h - (button && !wide ? 56 : 17)];
  const side = wide ? p.w / 2 : p.w;
  const room = side - left * (wide ? 1 : 2);
  // Yanlış saatten kalan nokta çizgiyi kartın dışına çekerdi
  const past = d.past.filter(([at]) => at <= now);
  const drawn = past.length > 2;
  const tall = drawn && !wide && low - top > 130;
  const us = Math.min(small ? 13 : wide ? 20 : 17, (room * 0.4) / widthOf(unit || ' ', 1));
  const gap = unit ? widthOf(unit, us) + 5 : 0;
  const z = Math.min(small ? 34 : wide ? 60 : 50, (low - top - (small ? 18 : 24)) / 0.88, (room - gap) / widthOf(value, 1, true));
  const y = (tall ? top + 38 : (top + low - (small ? 6 : 8)) / 2) + z * 0.36;
  const area = wide ? [side + 8, button ? 20 : 34, p.w - 20, p.h - (button ? 62 : 34)] : tall ? [left + 2, top + 74, p.w - left - 4, low - 28] : null;
  const shown = [
    level ? still(p.w, p.h, level, '#2B93D1', 24 / p.k) : '',
    text(value, left, y, z, t.ink, { bold: true }),
    text(unit, left + widthOf(value, z, true) + 5, y, us, t.ink),
    area && drawn ? graph(past, now, area, t.accent, t.sun) : '',
  ].join('');
  p.put(d.trouble ? `<g opacity="0.45">${shown}</g>` : shown);
  // Kart başına bir nokta: görünen, cevap verdiyse yeşil
  const dot = small ? 3 : 3.8;
  s.devices.forEach((_, i) => p.put(`<circle cx="${n(left + dot + i * dot * 2.9)}" cy="${n(top - (small ? 4.4 : 5.2))}" r="${dot}" fill="${i !== index ? t.ink : d.trouble ? RED : '#8FE3B0'}" fill-opacity="${i === index ? 1 : 0.35}"/>`));
  const from = left + dot * 2.9 * s.devices.length + 2;
  const wideness = side - from - (wide ? 0 : left);
  const ns = fit(name, wideness, small ? 12.5 : 15, small ? 11 : 12.5);
  p.put(text(cut(name, wideness, ns, true), from, top, ns, t.ink, { bold: true }), text(when, left, low, small ? 11 : 12.5, d.trouble && live.card !== 'sor' ? RED : t.soft));

  if (button && !small) {
    const [bx, by, bw] = wide ? [side + 8, p.h - 45, p.w - side - 22] : [14, p.h - 45, p.w - 28];
    const word = { sor: '', bas: 'Bekleniyor…', oldu: 'Oldu', sessiz: 'Cevap gelmedi' }[live.card ?? 'sor'];
    if (!word) p.pill(cut(button, bw - 40, 10, true), bx, by, bw, 32, { action: 'PRESS', data: { id: d.id, button }, label: `${name}: ${button}` }, 'bolt');
    // Beklerken ve sonucu söylerken basılmaz: dokunuş arkadaki alana da düşmesin
    else if (live.card === 'oldu') p.pill(word, bx, by, bw, 32, { action: 'PRESS', label: word }, 'check');
    else {
      p.put(box(bx, by, bw, 32, 16, '#FFFFFF', 'fill-opacity="0.16"'), text(word, bx + bw / 2, by + 21.2, fit(word, bw - 16, 14.5, 9), live.card === 'bas' ? t.ink : RED, { ...mid, bold: true }));
      p.tap(bx, by - 3, bw, 38, { action: 'PRESS', label: word });
    }
  }
  return p.done();
};
