import * as SecureStore from 'expo-secure-store';

import { OUTFITS, type Kind, type Outfit } from './character';
import { water } from './cicek';
import { isOld, shelve } from './eski';
import { heardGame, packGame, tidings, waits } from './mangala';
import { keyOf, newCode, newId, newKeys, newToken, open as unseal, placeOf, readCode, seal, shared, type Keys } from './kilit';
import { petOf } from './pet';
import { loadPhoto, loadSketch, readPhoto, readSketch, removeSketch, savePhoto, saveSketch, type Stroke } from './resim';
import { songOf } from './sarki';
import { comeHome, heardList, packList } from './ortak';
import { INITIAL, TREATS, awayOf, dayKey, hiddenIn, isLine, readState, update, type Item, type Pair, type Partner, type State, within } from './store';
import { STAY } from './trips';
import { HOUR, Told, send } from './weather';
import { heardSteps } from './yuruyus';

/** İkimiz'in postanesi: sunucu/posta.js. Adresi .env dosyasından gelir (.env.example); yazılmamışsa arkadaş bağlanamaz, gerisi çalışır */
export const SERVER = process.env.EXPO_PUBLIC_POSTA ?? '';
/** Son kırk çizim ve not, son on haber saklanır: kalpler çizimleri itmesin. Açılmamış kutu kalabalıkta da kalır, gönderilmemiş olan hiç düşmez */
export const KEPT = 40;
const trim = (items: Item[]) => {
  const last = (line: boolean, n: number) => items.filter(x => isLine(x) === line).slice(-n);
  const boxes = items.filter(x => (x.open ?? 0) > Date.now()).slice(-KEPT);
  const kept = new Set([...items.filter(x => x.state === 'bekliyor'), ...boxes, ...last(false, KEPT), ...last(true, 10)]);
  return items.filter(x => kept.has(x));
};
export const MOST_TEXT = 1000;
/** Pet zarfı bu kadar sürede götürüp döner */
export const COURIER = 4 * 60000;

// ---- Anahtarlar: telefonun şifreli kaydında durur; durum nesnesine, ekrana ve günlüğe hiç yazılmaz
/** token: sunucuya kim olduğunu gösterir. key: ortak anahtar, eşleşince. code: henüz kabul edilmemiş davet; used: kabul edilmişi. ended: yerine yenisi kurulanların token'ları, sunucudan silinene kadar */
type Safe = Keys & { token: string; key?: string; code?: string; used?: string; ended?: string[] };
const SAFE = 'panom.ikimiz';
let held: Safe | null | undefined;
const safeNow = async () => (held === undefined ? (held = JSON.parse((await SecureStore.getItemAsync(SAFE)) ?? 'null') as Safe | null) : held);
let saving: Promise<unknown> = Promise.resolve();
/**
 * Anahtar ve durum ayrı kayıtlardadır, uygulama ikisinin arasında kapanabilir. Kural: aşama 'bagli' iken kasadaki hep o arkadaşındır.
 * Bağlanırken aşama anahtardan sonra yazılır, biterken önce silinir; 'yok' iken ne gider ne gelir. Davet eden için kod da anahtar sayılır: yalnız ona katılanın olur.
 * Kayıtlar sırayla yazılır: aynı anda gelen iki değişiklik birbirini ezmez
 */
function keep(safe: Safe | null): Promise<unknown> {
  held = safe;
  saving = saving.catch(() => undefined).then(() => (held ? SecureStore.setItemAsync(SAFE, JSON.stringify(held)) : SecureStore.deleteItemAsync(SAFE))).catch(e => {
    // Yazılamayan bellekte de durmaz: açık kaldıkça doğru görünüp yeniden açılınca başkası çıkmasın
    if (held === safe) held = undefined;
    throw e;
  });
  return saving;
}
/** Yerine yenisi konan kimlikler: hepsi sunucudan silinecek */
const replaced = (safe: Safe | null): string[] => (safe ? [...(safe.ended ?? []), safe.token] : []);
/** Bekleyen davetin kodu */
export const codeNow = async () => (await safeNow())?.code ?? null;
/** Kendi açık daveti ya da zaten onunla bağlı olduğu davet: yeniden dokununca açılacak bir şey yoktur */
export async function isKnown(raw: string): Promise<boolean> {
  const [safe, code, { pair }] = [await safeNow(), readCode(raw), await readState()];
  return !!code && (code === safe?.code || (pair.stage === 'bagli' && code === safe?.used));
}

// ---- Sunucu
/** Sunucu bu telefonu tanımıyor: karşı taraf bağlantıyı kesmiş */
class Gone extends Error {}
class Refused extends Error {
  constructor(readonly status: number) {
    super(`Posta ${status}`);
  }
}
export const explain = (e: unknown): string =>
  e instanceof Told ? e.message : e instanceof Refused && e.status === 404 ? 'Bu davet kullanılmış ya da süresi dolmuş. Yenisini iste.' : e instanceof Refused && e.status === 429 ? 'Posta kutusu dolu, biraz sonra tekrar dene.' : e instanceof Refused ? 'Sunucu kabul etmedi, tekrar dene.' : 'İnternete ulaşılamadı, tekrar dene.';

async function ask<T = object>(method: string, path: string, body?: object, token?: string): Promise<T> {
  const r = await send(`${SERVER}/${path}`, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) }, 45000); // yavaş internette fotoğraf uzun sürer
  if (r.status === 401) throw new Gone();
  if (!r.ok) throw new Refused(r.status);
  return (await r.json()) as T;
}

// ---- Karşılıklı tanıtma
const tenth = (v: number) => Math.round(v * 10) / 10;
/** Gönderilen her şeyin zarfında gider: ad, petin adı ve kıyafeti, izin verildiyse ilçenin adıyla yaklaşık yeri (10 km). Zarf dışında yer gönderilmez. Davet ve katılma yer taşımaz: şehir seçimi sonraki adımda görülmeden telefondan çıkmasın */
const meOf = (s: State, place = true) => ({ name: s.pair.name, kind: s.pet.kind, pet: s.pet.name, outfit: petOf(s, Date.now(), {}).outfit, ...(place && s.pair.city ? { city: { name: s.place.name, lat: tenth(s.place.lat), lon: tenth(s.place.lon) } } : {}) });
const short = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().slice(0, most) : '');
function partnerOf(raw: unknown): Partner {
  const d = (raw ?? {}) as Record<string, unknown>;
  const c = (d.city ?? {}) as Record<string, unknown>;
  const kind = (['claude', 'kedi', 'yak'] as Kind[]).find(k => k === d.kind) ?? 'claude';
  const [lat, lon] = [Number(c.lat), Number(c.lon)];
  return { name: short(d.name, 24) || 'Arkadaşın', kind, pet: short(d.pet, 16) || 'Claude', ...(isOutfit(kind, d.outfit) ? { outfit: d.outfit } : {}), ...(short(c.name, 40) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { city: { name: short(c.name, 40), lat, lon } } : {}) };
}
const isOutfit = (kind: Kind, id: unknown): id is Outfit => OUTFITS[kind].some(o => o.id === id);
const setPair = (part: Partial<Pair>) => update(s => ({ ...s, pair: { ...s.pair, ...part } }));
/** Bağlantı kendiliğinden bitti: eskiler durur, listeye kendi yazdıkların kendi listene döner */
const cut = (note: string) => update(old => { const s = comeHome(old); return { ...s, pair: { ...s.pair, stage: 'yok', note } }; });

/** Davet açar: kod yalnızca bu telefonda ve gönderilen mesajda durur */
export async function invite(): Promise<void> {
  const s = await readState();
  if (s.pair.stage === 'bagli') throw new Told('Zaten bağlısınız.');
  const before = await safeNow();
  const mine = { ...newKeys(), token: newToken(), ended: replaced(before) };
  for (let i = 0; ; i++) {
    const code = newCode();
    try {
      await keep({ ...mine, code });
      await ask('POST', 'invite', { id: placeOf(code), token: mine.token, body: seal({ pub: mine.pub, me: meOf(s, false) }, keyOf(code)) });
      await setPair({ stage: 'davet', until: Date.now() + 24 * HOUR, note: '' });
      return;
    } catch (e) {
      // Kodun yeri doluysa yenisi
      if (e instanceof Refused && e.status === 409 && i < 3) continue;
      await keep(before);
      throw e;
    }
  }
}
/** mine: bu davetle kullanılacak kimlik. Katılırken cevap kaybolursa yeniden denemede sunucu bizi ondan tanır */
export type Invited = { code: string; pub: string; from: Partner; mine: Keys & { token: string } };
/** Daveti okur, kimden geldiğini söyler; bağlanmaz: bağlantıya dokunan biri tanımadığına bağlanmasın */
export async function peek(raw: string): Promise<Invited> {
  const code = readCode(raw);
  if (!code) throw new Told('Kod eksik. Gelen mesajın tamamını yapıştırabilirsin.');
  if (code === (await codeNow())) throw new Told('Bu senin davetin. Onu karşı taraf açmalı.');
  const { body } = await ask<{ body: string }>('GET', `invite/${placeOf(code)}`);
  const d = unseal(body, keyOf(code));
  if (typeof d?.pub !== 'string') throw new Told('Kod yanlış. Gelen mesajı yeniden kopyala.');
  return { code, pub: d.pub, from: partnerOf(d.me), mine: { ...newKeys(), token: newToken() } };
}
/** Katılır. Kendi açık davetimiz iptal olur; bağlıysak eski bağlantı ancak yenisi kurulunca biter. Kurulamazsa ikisi de yerinde kalır */
export const join = ({ code, pub, from, mine }: Invited): Promise<void> =>
  inTurn(async () => {
    const s = await readState();
    const before = await safeNow();
    try {
      await ask('POST', 'join', { id: placeOf(code), token: mine.token, body: seal({ pub: mine.pub, me: meOf(s, false) }, keyOf(code)) });
    } catch (e) {
      // Sunucu kabul etmiş, cevabı yolda kaybolmuş olabilir: davet bir kez kullanılır, bizi tanıyorsa katılmışızdır
      if (!(await ask('GET', 'mail', undefined, mine.token).then(() => true, () => false))) throw e;
    }
    // Önce duvar ayrılır ve bağlantı biter, sonra anahtar değişir, en son yeni ad yazar (keep). Yarıda kalan baştan denenince kendini silmesin
    await shelve(blank({ stage: 'yok', until: 0, note: 'Bağlantı yarıda kaldı. Yeniden davet gönderebilirsiniz.' }));
    await keep({ ...mine, key: shared(pub, mine.sec), used: code, ended: replaced(before).filter(x => x !== mine.token) });
    await setPair({ stage: 'bagli', with: from, note: '' });
    await endOld().catch(() => undefined);
  });
/** Yerine yenisi kurulan bağlantı sunucudan da silinir ki öteki ucundaki boşuna bağlı görünmesin. Ulaşılamadıysa sonraki bakışta */
async function endOld(): Promise<void> {
  for (const token of (await safeNow())?.ended ?? []) {
    const done = await ask('DELETE', 'pair', undefined, token).then(() => true, e => e instanceof Gone);
    if (done && held) await keep({ ...held, ended: held.ended?.filter(x => x !== token) });
  }
}
/** Boş bağlantı: kendi adın ve listeye kendi yazdıkların kalır. part: ötekiyle tek seferde yazılacaklar */
const blank = (part: Partial<Pair> = {}) => (old: State): State => {
  const s = comeHome(old);
  return { ...s, pair: { ...INITIAL.pair, name: s.pair.name, city: s.pair.city, stage: s.pair.stage, until: s.pair.until, ...part } };
};
/** Bağlantıdan kalan her şey silinir: karşıdakinin adı ve şehri, çizim, not, fotoğraf, kavuşma günü, çiçek, misafir */
export async function clear(part?: Partial<Pair>): Promise<void> {
  const { pair } = await readState();
  await Promise.all(pair.items.map(x => removeSketch(x.id)));
  await update(blank(part));
}
/** İki telefonun da bağlantısı biter, sunucudaki her şey silinir. İnternet yoksa kesilmez: karşı taraf bağlı kalırdı. Davet iptalinde eski bağlantıdan kalanlar durur */
export const leave = (): Promise<void> =>
  inTurn(async () => {
    await endOld();
    const safe = await safeNow();
    const { stage } = (await readState()).pair;
    if (safe) await ask('DELETE', 'pair', undefined, safe.token).catch(e => { if (!(e instanceof Gone)) throw e; });
    await (stage === 'davet' ? setPair({ stage: 'yok', until: 0, note: '' }) : clear({ stage: 'yok', until: 0 }));
    await keep(null);
  });
/** Yeni zarf gelince telefonu uyandıracak adres. Her açılışta söylenir: sunucu çalışmayan adresi siler, telefona haber vermez */
export async function tellPush(push: string): Promise<void> {
  const safe = await safeNow();
  if (safe) await ask('PUT', 'device', { push }, safe.token);
}

// ---- Zarflar
const post = async (safe: Safe, data: object) => ask('POST', 'mail', { body: seal({ ...data, f: safe.pub.slice(0, 8), me: meOf(await readState()) }, safe.key!) }, safe.token);
/** Kendiliğinden gider: içinde ad ve yer yoktur, yoksa karşıdaki kalp atarak nerede olduğunu öğrenebilirdi. quiet: sunucu telefonu bunun için uyandırmaz */
const receipt = (safe: Safe, ids: string[]) => ask('POST', 'mail', { body: seal({ t: 'aldim', ids, f: safe.pub.slice(0, 8) }, safe.key!), quiet: true }, safe.token);
/** Bu ayın adımları da kendiliğinden gider: üç saatte en çok bir kez, kapalı duran telefonun kutusu dolmasın. Yalnızca toplam: ne zaman ve nerede yürüdüğün gitmez */
async function tellSteps(safe: Safe): Promise<void> {
  const { month, mine, told, at, on } = (await readState()).pair.walk;
  if (!safe.key || !on || mine - told < 200 || within(at, 3 * HOUR, Date.now())) return;
  await ask('POST', 'mail', { body: seal({ t: 'adim', m: month, n: mine, f: safe.pub.slice(0, 8) }, safe.key), quiet: true }, safe.token);
  await update(s => ({ ...s, pair: { ...s.pair, walk: { ...s.pair.walk, told: mine, at: Date.now() } } }));
}
/** Listenin tamamı gider: kaybolan zarfın açığını sonraki kapatır. İçinde ad, yer ve saat yoktur */
async function tellList(safe: Safe): Promise<void> {
  const { list, owed } = (await readState()).pair;
  if (!safe.key || !owed) return;
  await ask('POST', 'mail', { body: seal({ t: 'liste', l: packList(list), ...(owed === 'cevap' ? { r: 1 } : {}), f: safe.pub.slice(0, 8) }, safe.key), quiet: owed !== 'yeni' }, safe.token);
  // Giderken değiştiyse sonraki bakışta yine gider
  await update(s => (s.pair.list === list ? { ...s, pair: { ...s.pair, owed: '' } } : s));
}
/** Oyunun bütün hamleleri gider: kaybolan zarfın açığını sonraki kapatır. İçinde ad, yer ve saat yoktur; telefon yalnızca sıra karşıya geçince uyandırılır */
async function tellGame(safe: Safe): Promise<void> {
  const { game } = (await readState()).pair;
  if (!safe.key || !(game.owed || waits(game, Date.now()))) return;
  await ask('POST', 'mail', { body: seal({ t: 'mangala', ...packGame(game), f: safe.pub.slice(0, 8) }, safe.key), quiet: game.owed !== 'yeni' }, safe.token);
  // Giderken oynadıysan sonraki bakışta yine gider
  await update(s => ({ ...s, pair: { ...s.pair, game: { ...s.pair.game, at: Date.now(), ...(s.pair.game === game ? { owed: '' } : {}) } } }));
}
const mark = (ids: unknown[], state: Item['state']) => update(s => ({ ...s, pair: { ...s.pair, items: s.pair.items.map(x => (x.mine && ids.includes(x.id) ? { ...x, state } : x)) } }));
/** Haber ve etkisi tek seferde yazılır: arada kapanan uygulama yarım bırakmasın */
async function add(item: Item, does: (s: State) => State): Promise<void> {
  const before = (await readState()).pair.items;
  const { pair } = await update(s => does({ ...s, pair: { ...s.pair, items: trim([...s.pair.items, item]) } }));
  await Promise.all(before.filter(x => !pair.items.some(y => y.id === x.id)).map(x => removeSketch(x.id)));
}

/** Sürpriz kutu en çok bu kadar bekler */
export const MOST_WAIT = 60 * 24 * HOUR;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
/** Kavuşma günü: iki telefon da sonra seçileni tutar, aynı anda seçtiyseniz ileri olanı. day boşsa kaldırılır. at saatten çok sıradır: her seçim bildiği son seçimin önüne geçer (queueItem), saati ileri ya da geri telefon ötekini kilitlemez */
const meetOn = (day: string, at: number) => (s: State): State => {
  const old = s.pair.meet;
  return old && (old.at > at || (old.at === at && old.day >= day)) ? s : { ...s, pair: { ...s.pair, meet: { day, from: dayKey(Date.now()), at } } };
};
/** Sıra en çok bu kadar: daha büyüğüne bir eklenince değişmez, sonraki seçim öne geçemezdi */
const LAST = 8e15;

const WHATS: Item['what'][] = ['cizim', 'not', 'foto', 'sarki', 'kalp', 'gun', 'misafir', 'ikram', 'hediye'];
/** Haberin bu telefondaki etkisi. Geçersizse null */
function effect(what: Item['what'], text: string, at: number, now: number): ((s: State) => State) | null {
  if (what === 'gun') return !text || DAY_KEY.test(text) ? meetOn(text, at) : null;
  if (what === 'misafir') {
    const until = Number(text);
    return until > now && until < now + 48 * HOUR ? s => ({ ...s, pair: { ...s.pair, guest: s.pair.with && { kind: s.pair.with.kind, name: s.pair.with.pet, outfit: s.pair.with.outfit, from: now, until, fed: 0 } } }) : null;
  }
  if (what === 'ikram') return s => (s.pet.trip?.id === STAY ? { ...s, pet: { ...s.pet, trip: { ...s.pet.trip, treats: Math.min(TREATS, (s.pet.trip.treats ?? 0) + 1) } } } : s);
  if (what === 'hediye') {
    const [kind, id] = text.split('_') as [Kind, Outfit];
    // Kıyafet dolaba girer; o pet seçiliyse hemen giyer
    return Object.hasOwn(OUTFITS, kind) && isOutfit(kind, id) ? s => ({ ...s, pet: { ...s.pet, gifts: [...new Set([...s.pet.gifts, text])], ...(s.pet.kind === kind ? { outfit: id, act: { what: 'sevin', at: now } } : {}) } }) : null;
  }
  return s => s;
}

/** Gelen bir zarfı açar. id: karşıya “aldım” denecek haber, daha önce gelmişse de. item: yeni geldiyse */
async function take(body: string): Promise<{ id?: string; item?: Item } | null> {
  const safe = (await safeNow())!;
  if (!safe.key) {
    // Davete gelen ilk zarf karşının anahtarıdır
    const d = safe.code ? unseal(body, keyOf(safe.code)) : null;
    if (typeof d?.pub !== 'string') return null;
    const { code: used, ...rest } = safe;
    const now = { stage: 'bagli', with: partnerOf(d.me), note: '' } as const;
    // Anahtar en son: arada kapanırsa zarf yine gelir, buradan devam edilir. O zaman ad yazılmıştır, bu arada yazdıkların yerinde durur ve ona gider
    await ((await readState()).pair.stage === 'bagli' ? setPair(now) : shelve(blank(now)));
    await keep({ ...rest, used, key: shared(d.pub, safe.sec) });
    return null;
  }
  const d = unseal(body, safe.key);
  // Kendi zarfımız geri gelmişse ya da açılmıyorsa sayılmaz
  if (!d || d.f === safe.pub.slice(0, 8)) return null;
  if (d.t === 'aldim') {
    await mark(Array.isArray(d.ids) ? d.ids : [], 'vardi');
    return null;
  }
  if (d.t === 'adim') {
    await update(heardSteps(d.m, d.n, Date.now()));
    return null;
  }
  if (d.t === 'liste') {
    const before = (await readState()).pair.unseen;
    const { unseen } = (await update(heardList(d.l, d.r === 1))).pair;
    // Yalnızca haberi verilir, duvarda durmaz
    return unseen > before ? { item: { id: 'liste', mine: false, what: 'liste', at: Date.now(), text: String(unseen) } } : null;
  }
  if (d.t === 'mangala') {
    const before = (await readState()).pair.game;
    // Aynı anda başladıysanız iki telefon da kimliği küçük olanın oyununu seçer
    const { game } = (await update(heardGame(d, String(d.f) < safe.pub.slice(0, 8)))).pair;
    const text = tidings(before, game);
    return text === null ? null : { item: { id: 'mangala', mine: false, what: 'mangala', at: Date.now(), text } };
  }
  // Dosya adına ve SVG'ye girer
  const idOf = (v: unknown) => (typeof v === 'string' && /^[\w-]{1,16}$/.test(v) ? v : '');
  const id = idOf(d.id);
  const what = WHATS.find(x => x === d.t);
  const text = short(d.text, MOST_TEXT);
  const now = Date.now();
  // Saati ileri telefon sonrakileri kilitlemesin, bozuk tarih çiçeği bozmasın
  const at = Math.max(now - MOST_WAIT, Math.min(Number(d.at) || now, now + 60000));
  if (!id || !what || (what === 'not' && !text)) return null;
  const s = await readState();
  const known = s.pair.items.find(x => x.id === id);
  if (known) return known.mine ? null : { id };
  if (isOld(s, id)) return null;
  if (what === 'cizim') {
    const sketch = readSketch(d.s);
    if (!sketch) return null;
    await saveSketch(id, sketch);
  }
  if (what === 'foto') {
    const photo = readPhoto(d.p);
    if (!photo) return null;
    await savePhoto(id, photo);
  }
  if (what === 'sarki') {
    if (!songOf(text)) return null;
    // Kapağı alınamamış şarkı da gelir
    const cover = readPhoto(d.p);
    if (cover) await savePhoto(id, cover);
  }
  const does = effect(what, text, Math.min(Number(d.at) || now, LAST), now);
  if (!does) return null;
  const open = Number(d.o) > now && Number(d.o) < now + MOST_WAIT ? Number(d.o) : 0;
  const of = what === 'cizim' ? idOf(d.of) : '';
  const item: Item = { id, mine: false, what, at: now, ...(text ? { text } : {}), ...(open ? { open } : {}), ...(what === 'cizim' && d.h === 1 ? { half: true } : {}), ...(of ? { of } : {}) };
  await add(item, s => water(false, at)(does({ ...s, pair: { ...s.pair, with: partnerOf(d.me) } })));
  return { id, item };
}

async function sendWaiting(safe: Safe): Promise<void> {
  for (const x of safe.key ? (await readState()).pair.items.filter(v => v.mine && v.state === 'bekliyor') : []) {
    try {
      await post(safe, { id: x.id, t: x.what, at: x.at, text: x.text, o: x.open, ...(x.what === 'cizim' ? { s: await loadSketch(x.id), h: x.half ? 1 : undefined, of: x.of } : x.what === 'foto' || x.what === 'sarki' ? { p: await loadPhoto(x.id) } : {}) });
    } catch (e) {
      // Sunucunun hiç almayacağı zarf arkasındakileri bekletmesin
      if (!(e instanceof Refused) || (e.status !== 400 && e.status !== 413)) throw e;
      await mark([x.id], 'olmadi');
      continue;
    }
    await mark([x.id], 'gitti');
    // Zarfı evdeki pet götürür
    if (!isLine(x)) await update(s => (awayOf(s.pet, Date.now()) || hiddenIn(s.pet, Date.now()) ? s : { ...s, pair: { ...s.pair, flight: { from: Date.now(), back: Date.now() + COURIER } } }));
  }
}
async function takeWaiting(safe: Safe): Promise<Item[]> {
  const fresh: Item[] = [];
  for (let more = true; more; ) {
    const { mail, more: rest } = await ask<{ mail: { id: number; body: string }[]; more: boolean }>('GET', 'mail', undefined, safe.token).catch(e => {
      // Buraya kadar gelenler artık telefondadır, kullanıcı görür
      if (fresh.length) return { mail: [], more: false };
      throw e;
    });
    // Telefona yazılamayan zarf sunucudan silinmez, sonra yeniden denenir
    let done = 0;
    let failed: unknown;
    const ids: string[] = [];
    for (const m of mail) {
      try {
        const got = await take(m.body);
        if (got?.id) ids.push(got.id);
        if (got?.item) fresh.push(got.item);
        done = m.id;
      } catch (e) {
        failed = e;
        break;
      }
    }
    // Önce “aldım” gider, sonra zarf silinir: haber yolda kaybolursa zarf yine gelir, kimliğinden tanınır, yine söylenir
    const told = !ids.length || (await receipt((await safeNow())!, ids).then(() => true, e => e instanceof Refused));
    const cleared = !!done && told && (await ask('DELETE', `mail/${done}`, undefined, safe.token).then(() => true, () => false));
    if (failed && !fresh.length) throw failed;
    more = cleared && !failed && rest;
  }
  return fresh;
}
/** Bekleyenleri gönderir, gelenleri alır, aldığını karşıya söyler */
async function work(): Promise<Item[]> {
  const safe = await safeNow();
  const { stage } = (await readState()).pair;
  if (stage === 'yok') return [];
  // Açık davetin anahtarı olmaz: eski sürüm başkasının davetine katılırken yarıda kapanmış, anahtar ötekinindir
  if (!safe || (stage === 'davet' && safe.key)) {
    await cut('Anahtar bu telefonda bulunamadı. Yeniden davet gönderebilirsiniz.');
    return [];
  }
  try {
    await endOld();
    // Gönderilemeyen bir fotoğraf gelenleri bekletmesin, hatası sonra söylenir
    let late: unknown;
    await sendWaiting(safe).catch(e => {
      if (e instanceof Gone) throw e;
      late = e;
    });
    const fresh = await takeWaiting(safe);
    if (late && !fresh.length) throw late;
    // Gidemezse saati gelince yine denenir
    await tellSteps(safe).catch(() => undefined);
    await tellList(safe).catch(() => undefined);
    await tellGame(safe).catch(() => undefined);
    return fresh;
  } catch (e) {
    if (!(e instanceof Gone)) throw e;
    // Eski kimliğe geç gelen cevap, bu arada kurulan yeni bağlantıyı silmesin
    if (held?.token !== safe.token) return [];
    await cut(stage === 'davet' ? 'Davetin süresi doldu, yenisini oluşturabilirsin.' : 'Bağlantı kesildi. Yeniden davet gönderebilirsiniz.');
    if (held?.token === safe.token) await keep(null);
    return [];
  }
}
/** Postaya bakmak ve bağlantı değiştirmek sırayla: eski bağlantının zarfı yeni anahtarla işlenmesin, cevabı yeni arkadaşa gitmesin */
let line: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const run = line.then(job);
  line = run.catch(() => undefined);
  return run;
}
let running: Promise<Item[]> | null = null;
/** Postaya bakar, yeni gelenleri verir. Aynı anda bir tane çalışır */
export const syncMail = (): Promise<Item[]> =>
  (running ??= inTurn(work).finally(() => {
    running = null;
  }));
/** Sıraya koyar: ekranda hemen görünür, syncMail gönderir. Gidemezse telefonda bekler, sonraki bakışta yine denenir */
export async function queueItem(what: Item['what'], { text, sketch, photo, ...part }: { text?: string; sketch?: Stroke[]; /** Fotoğraf ya da şarkının kapağı */ photo?: string } & Pick<Item, 'open' | 'half' | 'of'> = {}): Promise<void> {
  const [id, now] = [newId(), Date.now()];
  const at = what === 'gun' ? Math.max(now, ((await readState()).pair.meet?.at ?? 0) + 1) : now;
  if (sketch) await saveSketch(id, sketch);
  if (photo) await savePhoto(id, photo);
  const does = water(true, now);
  await add({ id, mine: true, what, at, ...(text ? { text } : {}), ...part, state: 'bekliyor' }, what === 'gun' ? s => meetOn(text ?? '', at)(does(s)) : does);
  // Süren bakış bunu görmemiş olabilir
  await running?.catch(() => undefined);
}
