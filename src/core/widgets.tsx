import { FlexWidget, ListWidget, OverlapWidget, SvgWidget, getWidgetInfo, requestWidgetUpdate, type WidgetTaskHandlerProps } from 'react-native-android-widget';
import { AppState, Image, Linking, Platform } from 'react-native';

import Panom from '../../modules/panom-yerel';
import { PANELS, entryOf } from './catalog';
import type { Motion } from './character';
import { dropsOn, tendGarden } from './cicek';
import { tickBag, tornAt } from './bilet-is';
import { drawNotes, drawWeather, type Drawing } from './drawings';
import { BEAT_MS, newsOf } from './ikimiz';
import type { Layer } from './oda';
import { paintPaper } from './kagit';
import { tickRow } from './ortak';
import { dropPhotos } from './eski';
import { queueItem, syncMail } from './posta';
import { foeOf, gameOf, newGame, playPit, turnBoard } from './mangala';
import { onGlass, seenOn } from './cam-hava';
import { animeOf, fetchPast, type DailyKind } from './daily';
import { showOf } from './defter';
import { hear, listen, press, push, tell, wordOf } from './devre';
import { nextTurn, nextUp } from './ders';
import { setRates } from './etiket';
import { paySpend, pickSpend, spendStep } from './harcama';
import { lightOf } from './isik';
import { pictureOf } from './kart';
import { BIRDS, LAND_MS, birdsOf } from './kuslar';
import { onPoses } from './poz';
import { fetchOrbit } from './istasyon';
import { fetchSnows, nameOf, nextSnow, snowStart, tellSnow, untold, type Snows } from './kar';
import { gather } from './live';
import { canFollow, locate } from './location';
import type { Live } from './panels';
import { ACT_MS, FULL, petOf } from './pet';
import { logCharge } from './pil-kaca';
import { keepShots, readCover, readImage, saveCover, saveImage } from './photos';
import { stepPacks } from './piller';
import { remindersOf, rollTodos } from './plan';
import { SHELF } from './raf';
import { fetchRates } from './rates';
import { LAUGH_MS, PLACES, canHide, peek, placeOf, spotOf, standing } from './saklan';
import { focusMusic, like, noteOf, play as playOnPhone, playArtist, refreshSpotify, setSpotify, syncHeart, syncList } from './spotify';
import { syncTempo } from './tempo';
import { within, treatGuest, canTreat, fadesAt, fillPacks, markDay, flightOf, sizePacks, tapPack, turnPacks, unfillPacks, SLOT, callPet, clearDone, packDone, dayKey, drink, dropNote, dropShow, dropSpend, feed, fromKey, nextCapsule, nextCountdown, nextDaily, nextDevice, nextGoal, nextHabit, nextLists, nextNote, nextPhoto, nextQuote, nextShot, nextShow, nextWant, land, pat, readState, setHigh, setMood, settleTrip, spin, SPIN_MS, startFocus, startShow, stepFocus, stepGoal, stepShow, stopFocus, stopSpin, switchView, takeDaily, takeOff, tickHabit, toggleTodo, turnDaily, turnMonth, undo, update, isLine, HIDE_UNTIL, endHide, foundPet, hiddenIn, hidePet, type Item, type Mood, type State, tickStep } from './store';
import { linkOf } from './sarki';
import { setFont, setLight } from './svg';
import { syncCalendar } from './takvim';
import { BARE, PHONE, phoneTheme } from './themes';
import { HOUR, fetchWeather, nowOf, todayOf, type Height } from './weather';
import { turnLeaf } from './yaprak';
import { HATCH } from './yumurta';
import { stepped } from './yuruyus';

export const NOTES = 'NotlarWidget';
export const WEATHER = 'SaatHavaWidget';

const PET = 'PetWidget';
const HILLS = 'UfukWidget';
const DAILY_CARD = 'GununWidget';
const GOAL = 'HedefWidget';
const ALL = [NOTES, WEATHER, ...PANELS.map(p => p.name)];
/** Hava verisini kullananlar */
const SKY = [WEATHER, 'UcusWidget', 'AnalogWidget', 'GunesAyWidget', HILLS, 'CumleWidget', 'AltinWidget', 'SimdiWidget', 'RuzgarWidget', 'AgacWidget', 'BatimWidget', PET];
const RATES = 'KurWidget';
const TREE = 'AgacWidget';
const FOCUS = 'OdakWidget';
const NOW = 'SimdiWidget';
const MUSIC = 'MuzikWidget';
const LISTS = 'ListeWidget';
const WHEEL = 'CarkWidget';
const PAIR = 'IkimizWidget';
const MEET = 'KavusmaWidget';
const GARDEN = 'CicekWidget';
const WALK = 'YuruyusWidget';
const SHARED = 'OrtakWidget';
const LESSONS = 'DersWidget';
const SHOWS = 'BolumWidget';
const LOG = 'DefterWidget';
const SPEND = 'HarcamaWidget';
const DEVICE = 'DevreWidget';
/** Aynı kaydı gösterenler: birine dokununca öteki de değişir */
const TWINS = [[NOTES, NOW], [FOCUS, NOW], ['AliskanlikWidget', 'YildizWidget'], ...[NOTES, FOCUS, NOW, 'AliskanlikWidget', 'YildizWidget', 'SuWidget'].map(x => [x, PET]), [PET, HILLS], [GOAL, PET], [NOTES, DAILY_CARD], [NOTES, 'TakvimWidget'], [NOTES, 'AjandaWidget'], [NOTES, HILLS], /* Ders yokken sıradaki sınavı yazar */ [NOTES, LESSONS], [SHOWS, PET], [SHOWS, DAILY_CARD], [LOG, PET], ['YilWidget', PET], ['UcusWidget', 'AltinWidget']];
/** Sınavın konularını gösterenler: biri bitince dördü de değişir */
const STUDY = [NOTES, NOW, GOAL, PET];
const withTwins = (name: string) => [...new Set([name, ...TWINS.filter(g => g[0] === name || g[1] === name).flat()])];

/** Widget'taki geri al düğmesi bu kadar kalır */
const UNDO_MS = 60000;
const fresh = (s: State, now: number) => !!s.undo && ['notes', 'todos'].includes(s.undo.list) && within(s.undo.when, UNDO_MS, now);

const draw = (name: string, s: State, w: number, h: number, live: Live, preview: boolean, now = Date.now()): Drawing => {
  const { look = 0, theme = s.theme, bare } = s.skins[name] ?? {};
  setFont(s.font);
  const own = { ...s, theme: bare ? theme + BARE : theme, undo: fresh(s, now) ? s.undo : null };
  setLight(s.light ? lightOf(own, now) : null);
  const d = name === WEATHER ? drawWeather(own, w, h, now, preview, look) : name === NOTES ? drawNotes(own, w, h, look) : entryOf(name)!.panel(own, w, h, now, live, preview, look);
  // Saklanan pet uygulamadaki örneklerde görünmez, orası oyunun yeri değil
  const all = preview ? d : peek(d, own, name, w, h, now);
  try {
    return s.light && s.drops ? onGlass(all, own, name, w, h, now) : all;
  } catch {
    // Camdaki süs yüzünden widget çizimsiz kalmaz
    return all;
  }
};

/** Kare kare oynayan parça: w, h verilirse kareler alanın içinde gezen küçük resimlerdir */
export type Reel = { every: number; w?: number; h?: number; frames: Frame[] };
/** Uygulamadaki örnek. Android'in kare oynatıcısı orada yoktur, oynayan parçalar ayrıca verilir. at: başka bir andaki hâli */
export function previewOf(name: string, s: State, w: number, h: number, live: Live = {}, at?: number) {
  const d = draw(name, s, Math.round(w), Math.round(h), live, true, at);
  return { svg: d.svg, list: d.list, room: d.natives?.find(v => v.action === 'ROOM')?.data.layers as Layer[] | undefined, flips: (d.natives ?? []).filter(v => v.action === 'FLIP').map(({ x, y, w, h, data }) => ({ x, y, w, h, reel: data as unknown as Reel })) };
}
/** Kare ya petin resmidir ya da çizimdir; x, y: alanın içinde gezen küçük karenin yeri */
export type Frame = { x?: number; y?: number } & (Motion['frames'][number] | { svg: string });
/** Android tarafı resmi adresiyle ister; key aynı olan kareler tek resimdir, çizim yalnız ilkinde gider */
function forAndroid(frames: Frame[]) {
  const seen = new Map<string, number>();
  return frames.map(f => {
    const own = 'svg' in f ? f.svg : [f.file ?? f.art, f.sx, f.sy, f.turn, f.dx, f.dy, f.over].join();
    const first = !seen.has(own);
    if (first) seen.set(own, seen.size);
    const part = { key: `k${seen.get(own)}`, x: f.x, y: f.y };
    return 'svg' in f ? { ...part, ...(first ? { svg: f.svg } : { uri: '' }) } : { ...f, ...part, uri: f.file ?? uriOf(f.art) };
  });
}
const uriOf = (art: string) => Image.resolveAssetSource(pictureOf(art))?.uri ?? '';

/** Çizimi Android widget'ına çevirir: tek resim, üstünde görünmez dokunma alanları */
export function renderWidget(name: string, s: State, width: number, height: number, live: Live = {}, preview = false) {
  const W = Math.max(40, Math.round(width));
  const H = Math.max(40, Math.round(height));
  const d = draw(name, s, W, H, live, preview);
  return (
    <OverlapWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <SvgWidget svg={d.svg} style={{ width: W, height: H }} />
      {d.hits.map((hit, i) => (
        <FlexWidget
          key={'h' + i}
          clickAction={hit.action}
          clickActionData={hit.data ?? {}}
          accessibilityLabel={hit.label}
          style={{ marginLeft: Math.max(0, Math.round(hit.x)), marginTop: Math.max(0, Math.round(hit.y)), width: Math.round(hit.w), height: Math.round(hit.h) }}
        />
      ))}
      {(d.natives ?? []).filter(v => !(preview && v.action === 'FLIP')).map((v, i) => (
        <FlexWidget
          key={'n' + i}
          clickAction={v.action}
          clickActionData={v.action === 'FLIP' ? { ...v.data, frames: forAndroid(v.data.frames as Frame[]) } : v.action === 'ROOM' ? { ...v.data, layers: (v.data.layers as Layer[]).map(({ art, ...l }) => ({ ...l, uri: uriOf(art) })) } : { ...v.data, font: s.font }}
          style={{ marginLeft: Math.max(0, Math.round(v.x)), marginTop: Math.max(0, Math.round(v.y)), width: Math.round(v.w), height: Math.round(v.h) }}
        />
      ))}
      {d.clock && !preview ? (
        <FlexWidget
          clickAction="CLOCK"
          clickActionData={{ format: 'HH:mm', size: d.clock.size, color: d.clock.color, font: s.font }}
          style={{ marginLeft: d.clock.x, marginTop: d.clock.y, width: d.clock.w, height: d.clock.h }}
        />
      ) : null}
      {d.list ? (
        <FlexWidget style={{ marginLeft: Math.round(d.list.x), marginTop: d.list.y, width: d.list.w, height: d.list.h }}>
          <ListWidget style={{ width: 'match_parent', height: 'match_parent' }}>
            {d.list.rows.map((row, i) => (
              <FlexWidget key={'r' + i} clickAction={row.action} clickActionData={row.data} accessibilityLabel={row.label} style={{ width: d.list!.w, height: row.h }}>
                <SvgWidget svg={row.svg} style={{ width: d.list!.w, height: row.h }} />
              </FlexWidget>
            ))}
          </ListWidget>
        </FlexWidget>
      ) : null}
    </OverlapWidget>
  );
}

/** Ana ekranda duran widget'ları son hâliyle yeniden çizer */
export async function redraw(s: State, names: string[] = ALL, extra: Live = {}): Promise<void> {
  if (Platform.OS !== 'android') return;
  // Pet birinden çıkıp ötekine geçer: ikisi hep birlikte çizilir
  if (s.pet.visit && names.some(x => x === PET || x === HILLS)) names = [...new Set([...names, PET, HILLS])];
  // Uyanacağı saat içindekine bağlı olanlar: program, harcamanın yarım kalan adımı ya da ışık ayarı değişince o da değişir
  for (const x of [LESSONS, SPEND, ...CLASSES, ...STILL]) if (names.includes(x)) plan(x, s);
  if (names.includes(NOTES) && fresh(s, Date.now())) Panom?.refreshLater(NOTES, s.undo!.when + UNDO_MS + 1000, false);
  // Kısa süren hareket bitince pet olağan hâline dönsün
  if (names.includes(PET) && s.pet.act && Date.now() - s.pet.act.at < ACT_MS) Panom?.refreshLater(PET, s.pet.act.at + ACT_MS + 1000, false);
  else if (names.includes(PET) && s.pair.flight && Date.now() < s.pair.flight.back) Panom?.refreshLater(PET, s.pair.flight.back + 1000, false);
  else if (names.includes(PET) && s.pet.trip) Panom?.refreshLater(PET, Math.min(s.pet.trip.back + 1000, Date.now() + 10 * 60000), false);
  if (AppState.currentState !== 'active') await Promise.all(names.map(name => paint(name, s, extra)));
  // Uygulama açıkken teker teker: arada dokunuşlar işlensin, ekran donmasın
  else for (const name of names) await paint(name, s, extra);
}
async function paint(widgetName: string, s: State, extra: Live = {}): Promise<void> {
  const placed = await getWidgetInfo(widgetName);
  if (!placed.length) return;
  const live = { ...(await gather(widgetName, s)), ...extra };
  await requestWidgetUpdate({ widgetName, renderWidget: info => renderWidget(widgetName, s, info.width, info.height, live) });
  placed.forEach(x => drawn.add(x.widgetId));
}
/** Uygulamanın kodu uyandığından beri çizilen widget'ların numaraları */
const drawn = new Set<number>();

// Petin gerçek duruşları çizilince (poz.ts) onu gösteren widget'lar yeniden çizilir
onPoses(() => {
  readState().then(s => redraw(s, [PET, 'UfukWidget', PAIR, MEET, WALK])).catch(() => undefined);
});

const waiting = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
async function flush() {
  clearTimeout(timer);
  const names = [...waiting];
  waiting.clear();
  if (!names.length) return;
  const s = await readState();
  await Promise.all([paintPaper(async () => s).catch(() => undefined), redraw(s, names)]);
}
/** Uygulama açıkken ana ekran görünmez: değişiklikler birikir, uygulamadan çıkınca ya da el durunca çizilir */
export function later(names: string[] = ALL) {
  names.forEach(n => waiting.add(n));
  clearTimeout(timer);
  timer = setTimeout(() => flush().catch(e => console.warn(e)), 6000);
}
AppState.addEventListener('change', x => {
  if (x !== 'active') flush().catch(e => console.warn(e));
});
/** İkimiz'in göründüğü widget'lar. Uygulama arkadayken posta kendisi çizer: zarfın geliş sahnesi yarıda kesilmesin */
export const laterPair = () => {
  if (AppState.currentState === 'active') later([PAIR, PET, MEET, GARDEN, WALK, SHARED]);
};

let armed = '';
let hushed = false;
/** Uçuş sayfası öndeyken iniş bildirimi çalmaz: damga zaten görülür. Sayfa inişten birkaç saniye önce susturur, önden çekilince geri açar */
export async function hushLanding(on: boolean): Promise<void> {
  hushed = on;
  remind(await readState());
}
/** Saatli işlerin bildirimlerini telefona kurar; liste değişmediyse dokunmaz */
function remind(s: State) {
  const list = JSON.stringify(remindersOf(s, Date.now()).filter(r => !(hushed && r.id === 2)));
  if (list === armed) return;
  armed = list;
  // Kurulamadıysa sonraki değişiklikte yeniden denenir
  Panom?.setReminders(list).catch(() => {
    armed = '';
  });
}
/** Duvar kâğıdının rengini giyen widget'lar */
export const inPhoneColors = (s: State) => ALL.filter(name => (s.skins[name]?.theme ?? s.theme) === PHONE);

/** Zamanı gelenler: günü dolan fotoğraf, biten gezi, yeni günü gelen tekrarlı işler, hatırlatmalar */
export function settle(): Promise<State> {
  // Ana ekrandaki widget'lar yarım saatte bir hep birlikte uyanır: işi ilki yapar, ötekiler onun sonucunu bekler
  // Gün dönerken beklemez: tekrarlı işler yeni güne hemen açılsın
  const now = Date.now();
  if (!tidy || now - tidy.at > TIDY_MS || now < tidy.at || new Date(now).getDate() !== new Date(tidy.at).getDate()) tidy = { at: now, run: tidyUp() };
  return tidy.run.then(readState);
}
const TIDY_MS = 3000;
let tidy: { at: number; run: Promise<State> } | undefined;
async function tidyUp(): Promise<State> {
  await dropPhotos().catch(() => undefined);
  const now = Date.now();
  const s = await update(x => {
    const next = tendGarden(now)(tellSnow(now)(packDone()(rollTodos()(settleTrip()(x)))));
    // "O gün" sayfası için: günün havası (tazeyse) ve petin giydiği
    const day = next.weather && within(next.weather.got, 12 * 3600000, now) ? todayOf(next.weather, now) : undefined;
    return markDay({ ...(day ? { c: day.code, h: Math.round(day.hi), l: Math.round(day.lo) } : {}), o: petOf(next, now, {}).outfit }, now)(next);
  });
  remind(s);
  syncCalendar(false).catch(() => undefined);
  return play(s).catch(() => s);
}

/** Pet bu widget'ın arkasına saklanabilir mi: ana ekranda tek mi, alt kenarında başına yer var mı */
async function hides(name: string, s: State, now: number): Promise<boolean> {
  // Aynısından iki tane varsa başı ikisinde birden görünürdü
  const [info, twin] = await getWidgetInfo(name);
  if (!info || twin || !PLACES[name].includes(s.skins[name]?.look ?? 0)) return false;
  const [W, H] = [info.width, info.height].map(v => Math.max(40, Math.round(v)));
  return !!spotOf(draw(name, s, W, H, await gather(name, s), false), W, H, standing(s, now), dayKey(now));
}
/** Bütün widget'lar aynı anda uyanır, oyunu biri yürütür */
let playing = false;
/**
 * Saklambaç: vakti gelince pet bir widget'ın arkasına geçer, vakti dolunca çıkar. Uygulama açıkken saklanmaz: gözünün önünde kaybolmasın.
 * shortcut: saklandığı widget gün içinde kaldırılırsa akşama kadar bulunamaz; sık olursa yeni yer seçilir.
 */
async function play(s: State): Promise<State> {
  const now = Date.now();
  const { how, where } = s.pet.hide;
  const over = how === 'sakli' && !hiddenIn(s.pet, now);
  if (playing || !(over || (AppState.currentState !== 'active' && canHide(s, now)))) return s;
  playing = true;
  try {
    if (over) return await change(endHide(now), [where, PET, HILLS]);
    const fit: string[] = [];
    for (const name of Object.keys(PLACES)) if (await hides(name, s, now).catch(() => false)) fit.push(name);
    const place = placeOf(fit, where, now);
    const after = await change(hidePet(place, now), place ? [place, PET, HILLS] : []);
    if (place) plan(place, after);
    return after;
  } finally {
    playing = false;
  }
}

/** Değiştirir, kaydeder, widget'ları tazeler. extra: çizime yalnızca bu kez verilen bilgi */
export async function change(fn: (s: State) => State, names: string[] = ALL, extra: Live = {}): Promise<State> {
  let drops = 0;
  const s = await update(x => {
    drops = dropsOn(x, dayKey(Date.now()));
    return fn(x);
  });
  // Biten iş kendi çiçeğine damla olduysa o da çizilir
  if (names.length && s.pair.stage !== 'bagli' && dropsOn(s, dayKey(Date.now())) !== drops) names = [...new Set([...names, GARDEN])];
  remind(s);
  const open = AppState.currentState === 'active';
  // Takvime yazılamadıysa sonraki değişiklikte yeniden denenir
  syncCalendar(open).catch(() => undefined);
  if (open) later(names);
  else await redraw(s, names, extra);
  return s;
}

const FRESH = 20 * 60 * 1000;
const QUARTER = 15 * 60 * 1000;

/** force değilse 20 dakikadan yeni veriyi tekrar istemez. Alınamazsa hata verir. */
export async function refreshWeather(force = false): Promise<State> {
  const s = await readState();
  const now = Date.now();
  if (!force && s.weather && within(s.weather.got, FRESH, now) && s.weather.hours[0]?.wind != null && s.weather.far) return s;
  const weather = await fetchWeather(s.place, now);
  // Beklerken yer değiştiyse eski yerin havası yazılmaz
  const after = await newSky(old => (old.place.lat === s.place.lat && old.place.lon === s.place.lon ? { ...old, weather } : old));
  await tendSnow().catch(() => undefined);
  return after;
}
/** Ana ekranın camında duran hava (seenOn); süreç yeni açıldıysa bilinmez */
let glass: string | undefined;
const airOn = (s: State) => (s.light && s.drops ? seenOn(s.weather, Date.now()) : '');
/** Tahmin yenilenince ya da saat dönünce camdaki hava değişti mi: o zaman bütün widget'lar birlikte çizilir, ana ekranın yarısı ıslak, yarısı kuru kalmasın. Birlikte uyananlardan yalnız ilki farkı görür */
function turned(s: State): boolean {
  const [old, air] = [glass, airOn(s)];
  glass = air;
  return old !== undefined && old !== air;
}
/** Yeni tahmini yazar, onu gösterenleri çizer */
function newSky(fn: (s: State) => State): Promise<State> {
  const names = [...SKY];
  return change(old => {
    const s = fn(old);
    glass ??= airOn(old);
    if (turned(s)) names.push(...ALL.filter(x => !SKY.includes(x)));
    return s;
  }, names);
}
let snows: { key: string; days: Snows } | null = null;
/** İlk kar: her yeni tahminden sonra. Geçmiş yalnızca tahminde haber edilmemiş bir kar varken, altı saatte en çok bir kez sorulur */
async function tendSnow(): Promise<void> {
  const now = Date.now();
  const { weather, place, snow } = await readState();
  const at = snowStart(weather, now);
  const key = [Math.floor(now / (6 * HOUR)), place.lat, place.lon].join();
  if (at && untold(snow, now) && snows?.key !== key) snows = { key, days: await fetchSnows(place) };
  const name = at && snows?.key === key ? nameOf(snows.days, at) : '';
  if (nextSnow(snow, at, name, now) !== snow) await change(s => ({ ...s, snow: nextSnow(s.snow, at, name, now) }), [PET, HILLS]);
}

let looked = 0;
/** Telefon nereye gittiyse hava da oraya geçer. ask: izin yoksa sorar. Yeni yerin havası gelmeden eskisi silinmez */
export async function follow(ask = false): Promise<void> {
  looked = Date.now();
  const place = await locate((await readState()).place, ask);
  if (!place) return;
  const weather = await fetchWeather(place).catch(() => null);
  await newSky(s => ({ ...s, place, weather }));
  await tendSnow().catch(() => undefined);
}

/** Uzay istasyonunun yörüngesi, günde en çok bir kez. Sıra sormadan önce alınır: aynı anda uyanan widget'lar tek istek yapar, bağlantı koparsa üç saat sonra yeniden denenir */
export async function tendStation(): Promise<void> {
  const now = Date.now();
  let mine = false;
  await update(s => {
    // Bekleme en çok bir haftadır: daha ilerisi yanlış saatten kalmıştır
    mine = now >= s.station.next || s.station.next - now > 8 * 24 * HOUR;
    return mine ? { ...s, station: { ...s.station, next: now + 3 * HOUR } } : s;
  });
  if (!mine) return;
  const { orbit, wait } = await fetchOrbit();
  await change(s => ({ ...s, station: { ...s.station, next: now + wait, orbit: orbit ?? s.station.orbit } }), ['CumleWidget']);
}

/** Kurlar günde bir kez değişir, üç saatte bir bakmak yeter */
export async function refreshRates(force = false): Promise<void> {
  const s = await readState();
  if (!force && s.rates && within(s.rates.got, 3 * HOUR, Date.now())) return;
  const rates = await fetchRates();
  await change(setRates(rates), [RATES]);
}

let shotsAsked = 0;
/** Günde bir kez "tarihte bugün" ve fotoğrafları, anime değişince kapağı */
export async function refreshDaily(): Promise<void> {
  const now = Date.now();
  let s = await readState();
  // Yalnız fotoğrafları eksikse her açılışta değil, yarım saatte bir yeniden denenir
  if (s.daily.past?.day !== dayKey(now) || (!s.daily.past.shots && now - shotsAsked > HOUR / 2)) {
    shotsAsked = now;
    const past = await fetchPast(now).catch(() => null);
    if (past) s = await change(old => ({ ...old, daily: { ...old.daily, past } }), [DAILY_CARD]);
  }
  // Gösterilen ve sıradaki hazır durur: dokununca beklenmez, ikiden çok fotoğraf saklanmaz
  const shots = (s.daily.past?.shots ?? []).slice(0, 2).map(x => x.image);
  if (await keepShots(shots, async url => Panom?.fetchPicture(url, 900)).catch(() => false)) await redraw(s, [DAILY_CARD]);
  const anime = animeOf(s, now);
  if (anime && !(await readCover(anime.id))) {
    await saveCover(anime.id, anime.cover);
    await redraw(s, [DAILY_CARD]);
  }
}

/** Süresi dolan odak turunu ilerletir, haber verir ve sıradaki uyanmayı kurar */
export async function tendFocus(): Promise<void> {
  const before = (await readState()).focus;
  if (before.phase === 'idle') return;
  const { focus } = await change(stepFocus(), withTwins(FOCUS));
  // Uçuşun inişini hatırlatma haber verir (plan.ts)
  if (focus.phase !== before.phase && !flightOf(before)) {
    if (before.phase === 'work') Panom?.notify('Mola zamanı', `${before.work} dakika bitti. ${before.rest} dakika ara ver.`, 'panom://ayar/OdakWidget');
    else Panom?.notify('Mola bitti', 'Yeni bir tura hazırsan widget\'tan başlat.', 'panom://ayar/OdakWidget');
  }
  Panom?.refreshLater(FOCUS, focus.phase === 'idle' ? 0 : focus.end, true);
  await Promise.all([before.phase === 'work' && focus.phase !== 'work' ? readState().then(s => playFocus(s, false)) : null, focus.phase !== before.phase ? tellScreens() : null]);
}
/** Odak uçuşu sayfasından kalkış (startFlight) ve erken iniş (stopFocus): widget'taki düğmelerin yaptığını yapar */
export async function flyFocus(fn: (s: State) => State): Promise<void> {
  const s = await change(fn, withTwins(FOCUS));
  Panom?.refreshLater(FOCUS, s.focus.phase === 'idle' ? 0 : s.focus.end, true);
  await Promise.all([playFocus(s, s.focus.phase === 'work'), tellScreens()]);
}
/** Odakla birlikte başlayıp duran çalma listesi */
const playFocus = async (s: State, on: boolean) => {
  if (s.focus.music && s.spotify.user) await withSpotify(() => focusMusic(s.focus.music, on));
};

/** Bir sonraki kendiliğinden yenilenme. Android'in 30 dakikalık turuna ektir. */
function plan(name: string, s: State) {
  const now = Date.now();
  // Kutunun açılacağı, fotoğrafın silineceği, yumurtanın çatlayacağı, harcama adımının kapanacağı an
  const next = name === PAIR ? Math.min(...[HATCH, ...s.pair.items.flatMap(x => [x.open ?? 0, fadesAt(x)])].filter(at => at > now)) : name === SPEND ? spendStep(s, now)?.end ?? Infinity : Infinity;
  if (next < now + QUARTER) return Panom?.refreshLater(name, next + 1000, true);
  /** Arkasındaki pet sekizde çıkar */
  const out = hiddenIn(s.pet, now) === name ? new Date(now).setHours(HIDE_UNTIL, 0, 0, 0) : Infinity;
  // Ders tam saatinde değişir; programda ders yoksa bakacak bir şey de yoktur
  if (name === LESSONS) return void (s.lessons.length && Panom?.refreshLater(name, Math.min(nextTurn(s, now), out) + 1000, true));
  if (name === 'PilWidget') Panom?.refreshLater(name, now + 10 * 60000, false);
  // Tam çeyreklerde uyanır: petin çıkış ve dönüş saatleri yarım saatlik dilimlerin başıdır
  else if (MOVING.includes(name)) Panom?.refreshLater(name, (Math.floor(now / (SLOT / 2)) + 1) * (SLOT / 2) + 1000, false);
  // Işık yarım saatte bir ilerler. Telefon bunun için uyandırılmaz: uyuyorsa uyanınca çizilir
  else if (s.light && STILL.includes(name)) Panom?.refreshLater(name, (Math.floor(now / SLOT) + 1) * SLOT + 1000, false);
  else if (DAILY.includes(name) || CLASSES.includes(name)) {
    const day = fromKey(dayKey(now));
    const turn = name === 'AjandaWidget' ? tornAt(s, now) : name === 'CumleWidget' ? Math.min(s.lessons.length ? nextTurn(s, now) : Infinity, begins(s, now)) : Infinity;
    Panom?.refreshLater(name, Math.min(turn + 1000, out + 1000, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 0, 0, 5).getTime()), false);
  } else if (out < Infinity) Panom?.refreshLater(name, out + 1000, false);
}
/** Cümledeki işin saati: başlayınca cümle ondan söz etmez */
const begins = (s: State, now: number) => {
  const at = nextUp(s, now)?.begin ?? 0;
  return at > now ? at : Infinity;
};
const DAILY = ['TakvimWidget', 'AjandaWidget', 'GeriSayimWidget', 'YilWidget', 'AnalogWidget', 'SuWidget', 'AliskanlikWidget', 'SozWidget', 'YildizWidget', 'KapsulWidget', 'AyTakvimiWidget', 'AgacWidget', NOTES, DAILY_CARD, GOAL, LOG, MEET, GARDEN, SPEND];
/** Dersleri yazıp yalnız yarım saatte bir çizilenler: dersin başında ve sonunda da çizilir, telefon bunun için uyandırılmaz */
const CLASSES = ['AjandaWidget', 'CumleWidget'];
const MOVING = [HILLS, 'HalkaWidget', NOW, PET, PAIR, WALK, SHARED];
/** Android'in yarım saatlik turuna girmeyenler (app.json): camlarındaki ışık sabahtan kalmasın */
const STILL = [NOTES, SHOWS];

const TAPS: Record<string, (data: Record<string, unknown>) => (s: State) => State> = {
  NEXT_NOTE: () => nextNote,
  DROP_NOTE: d => dropNote(Number(d.id)),
  UNDO: () => undo,
  TOGGLE: d => toggleTodo(Number(d.id)),
  TICK_SHARED: d => tickRow(String(d.id), !!d.done),
  TICK_BAG: d => tickBag(String(d.name), !!d.on, String(d.day)),
  CLEAR_DONE: () => clearDone,
  VIEW: () => switchView,
  BOARD: d => turnBoard(!!d.on),
  MONTH: d => turnMonth(Number(d.by)),
  LEAF: d => turnLeaf(String(d.day), !!d.on),
  NEXT_COUNTDOWN: () => nextCountdown,
  NEXT_PHOTO: () => nextPhoto,
  NEXT_WANT: () => nextWant,
  NEXT_CAPSULE: () => nextCapsule,
  NEXT_QUOTE: () => nextQuote,
  DRINK: d => drink(Number(d.by)),
  TICK_HABIT: d => tickHabit(Number(d.id)),
  NEXT_HABIT: () => nextHabit,
  FOCUS_START: () => startFocus(),
  FOCUS_STOP: () => stopFocus(),
  FEED: () => feed(FULL),
  PAT: () => pat(),
  CALL: () => callPet(),
  NEXT_GOAL: () => nextGoal,
  STEP_GOAL: d => stepGoal(Number(d.id), Number(d.by)),
  TICK_STEP: d => tickStep(Number(d.id), String(d.step), !!d.on),
  NEXT_SHOW: () => nextShow,
  STEP_SHOW: d => stepShow(Number(d.id), Number(d.by)),
  DROP_SHOW: d => dropShow(Number(d.id)),
  START_SHOW: d => s => { const show = showOf(Number(d.id)); return show ? startShow(show)(s) : s; },
  TAKE_OFF: () => takeOff(),
  PACK_TAP: d => tapPack(Number(d.i)),
  PACK_NEXT: () => stepPacks(),
  PACK_FILL: () => fillPacks(),
  PACK_UNFILL: () => unfillPacks(),
  PACK_PAGE: () => turnPacks,
  PACK_COUNT: d => s => sizePacks(0, (s.packs.kinds[0]?.count ?? 0) + Number(d.by))(s),
  LAND: () => s => land(airNow(s))(s),
  SPEND_KIND: d => pickSpend(d.kind as Parameters<typeof pickSpend>[0]),
  SPEND: d => paySpend(Number(d.sum)),
  DROP_SPEND: d => dropSpend(Number(d.id)),
  FLIGHT_HIGH: d => setHigh(d.high as Height),
  NEXT_CARD: () => turnDaily,
  NEXT_LISTS: () => nextLists,
  NEXT_DAILY: d => nextDaily(d.kind as DailyKind),
  NEXT_SHOT: d => nextShot(String(d.image)),
  TAKE_DAILY: d => takeDaily(String(d.text)),
  MOOD: d => setMood(d.mood as Mood, Date.now(), String(d.day)),
};

/** İnince deftere yazılan rüzgâr */
export const airNow = (s: State) => {
  const hour = nowOf(s.weather, Date.now());
  return { wind: hour?.wind, gust: hour?.gust };
};
/** İzlenenlerin kapaklarını bir kez indirir */
export async function refreshShows(): Promise<void> {
  const s = await readState();
  const missing = (await Promise.all(s.shows.map(async x => (x.cover && !(await readImage(`dizi${x.id}`, x.cover)) ? x : null)))).filter(x => !!x);
  for (const x of missing) {
    const data = await Panom?.fetchPicture(x.cover!, 360).catch(() => null);
    if (data) await saveImage(`dizi${x.id}`, x.cover!, data);
  }
  if (missing.length) await redraw(s, [SHOWS]);
}

/** Spotify'a soran iş; bitince iki müzik widget'ı da yeni hâli gösterir, sorun kullanıcının okuyacağı yazıya dönüşür */
export async function withSpotify(job: () => Promise<unknown>): Promise<void> {
  const before = (await readState()).spotify;
  try {
    await job();
  } catch (e) {
    await setSpotify({ busy: '', note: noteOf(e) });
  }
  const s = await readState();
  if (s.spotify !== before) await redraw(s, [MUSIC, LISTS]);
}
/** Spotify'a giden dokunuşlar */
const WEB: Record<string, (data: Record<string, unknown>) => Promise<unknown>> = {
  LIKE: d => like(String(d.uri), !!d.on),
  PLAY_ARTIST: d => playArtist(String(d.who)),
  PLAY: async d => {
    await redraw(await setSpotify({ busy: String(d.uri), note: '' }), [LISTS]);
    const done = await playOnPhone(String(d.uri), !!d.open);
    await setSpotify({ busy: '', ...(done ? { on: String(d.uri), note: '' } : { note: 'Spotify cevap vermedi, yine dokun' }) });
  },
};

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
/** İkimiz'in postasına bakar. Uygulama kapalıysa haber verir; ana ekranda önce karşının peti uçup gelir, sonra getirdiği görünür. Yeni gelenleri verir */
export const checkMail = (): Promise<Item[]> =>
  checking
    ? (next ??= checking.then(() => undefined, () => undefined).then(() => {
        next = null;
        return checkMail();
      }))
    : (checking = mailRound().finally(() => {
        checking = null;
      }));
/** Vakti gelen yoklama: bakış sürüyorsa ona katılır, bitince bir daha baktırmaz. Birlikte uyanan üç widget postaya iki kez değil bir kez bakar */
export const peekMail = (): Promise<Item[]> => checking ?? checkMail();
/** Pet ve İkimiz widget'ı aynı anda uyanır: haber iki kez verilmesin. Bakış sürerken gelen istek (yeni zarf, kalp) bitince bir kez daha baktırır */
let checking: Promise<Item[]> | null = null;
let next: Promise<Item[]> | null = null;
async function mailRound(): Promise<Item[]> {
  const { pair: before } = await readState();
  if (before.stage === 'yok') return [];
  await dropPhotos().catch(() => undefined);
  const fresh = await syncMail();
  // Zarfın gelişini bekletmez
  const lamps = tellCards(fresh).catch(() => undefined);
  // Gelen fotoğraf ya da çizim mangala tahtasının arkasında kalmasın
  if (fresh.some(x => !isLine(x))) await update(turnBoard(false));
  const s = await readState();
  const { pair } = s;
  if (pair === before) return fresh;
  // Yeni gelen sürpriz kutunun açılacağı an telefona kurulur
  remind(s);
  plan(PAIR, s);
  if (AppState.currentState === 'active') {
    laterPair();
    return fresh;
  }
  const who = pair.with?.name ?? '';
  if (before.stage === 'davet' && pair.stage === 'bagli') Panom?.notify(`${who} bağlandı`, 'Artık birbirinize çizim ve not gönderebilirsiniz.', 'panom://ikimiz');
  else if (fresh.length && pair.with) Panom?.notify(newsOf(fresh, pair.with), 'Açmak için dokun.', fresh.every(x => x.what === 'liste') ? 'panom://ikimiz?liste=1' : fresh.every(x => x.what === 'mangala') ? 'panom://oyun?kim=arkadas' : 'panom://ikimiz');
  const thing = fresh.filter(x => !isLine(x)).at(-1);
  if (thing && (await getWidgetInfo(PAIR)).length) {
    // Android arada durdurursa getirdiği sonraki yenilenmede görünür
    Panom?.refreshLater(PAIR, Date.now() + 60000, false);
    await redraw(s, [PAIR], { pair: { arriving: true } });
    await wait(8200);
    if (thing.what === 'sarki' && !thing.open) {
      await redraw(await readState(), [PAIR]);
      await Panom?.turn(PAIR, -1080, 0, 5000).catch(() => undefined);
    }
    if (thing.what === 'cizim' && !thing.open) {
      const now = await readState();
      await redraw(now, [PAIR], { pair: { ...(await gather(PAIR, now)).pair, drawing: true } });
      await wait(5000);
    }
  }
  await redraw(await readState(), [PAIR, PET, GARDEN, ...(pair.meet !== before.meet || pair.with !== before.with || pair.stage !== before.stage ? [MEET] : []), ...(pair.walk !== before.walk || pair.with !== before.with || pair.stage !== before.stage ? [WALK] : []), ...(pair.list !== before.list || pair.stage !== before.stage ? [SHARED] : [])]);
  await lamps;
  return fresh;
}
/** Adım sayacına bakar. Android arkadaki uygulamaya vermezse adım kaybolmaz, sonraki bakışta eklenir */
export async function tendWalk(): Promise<void> {
  const { pair, solo } = await readState();
  if (!pair.walk.on && !solo.walk.on) return;
  const count = await Panom?.steps?.().catch(() => null);
  if (count == null) return;
  const s = await readState();
  if (stepped(count, Date.now())(s) !== s) await change(stepped(count, Date.now()), [WALK]);
}
/** Misafire kurabiye: ev sahibinin kutusundan gider, haberi petin sahibine ulaşır */
async function treat(): Promise<void> {
  if (!canTreat(await readState(), Date.now())) return;
  await update(treatGuest());
  await queueItem('ikram');
  await redraw(await readState(), [PET]);
  await checkMail().catch(() => undefined);
}
/** Widget'taki kalp: hemen dolar, arkadan gider */
async function sendHeart(): Promise<void> {
  if ((await readState()).pair.items.some(x => x.mine && x.what === 'kalp' && Math.abs(Date.now() - x.at) < BEAT_MS)) return;
  await queueItem('kalp');
  await redraw(await readState(), [PAIR, GARDEN]);
  await checkMail().catch(() => undefined);
  Panom?.refreshLater(PAIR, Date.now() + BEAT_MS + 1000, false);
}

/** Petin her hamlesi bu kadar sonra görünür */
const THINK_MS = 1100;
/** Mangala: önce senin hamlen çizilir, petinkiler birer birer arkadan gelir; arkadaşınınki posta ile. Kayıtta hepsi baştan durur: Android arada durdurursa sonraki çizim tamamını gösterir */
async function playBoard(fn: (s: State) => State): Promise<void> {
  let from = Infinity;
  const s = await update(x => {
    const y = fn(x);
    const [was, is] = [gameOf(x), gameOf(y)];
    if (y !== x) from = is.n === was.n ? was.moves.length + 1 : 0;
    return y;
  });
  const steps = gameOf(s).moves.length;
  // Android arada durdurursa yarım tahta (kuyularına dokunulmaz) sonraki dakikada tamamlanır
  if (from < steps) Panom?.refreshLater(PAIR, Date.now() + 60000, false);
  for (let upto = from; upto < steps; upto++) {
    await redraw(await readState(), [PAIR], { pair: { upto } });
    await wait(THINK_MS);
  }
  const names = [PAIR, ...(s.pet.act?.what === 'sevin' ? [PET] : [])];
  if (foeOf(s) === 'pet') return redraw(await readState(), names);
  await redraw(await readState(), names, { pair: { upto: steps } });
  // İnternet yoksa tahta bunu söyler, hamle gelince gider
  await checkMail().catch(async () => redraw(await readState(), [PAIR]));
}

/** Gelen şarkı: plak döner; hesap bağlıysa telefondaki Spotify'da çalar. Şarkının sayfasını Android açar (TapActivity) */
async function spinSong(id: string): Promise<void> {
  const { user } = (await readState()).spotify;
  await Promise.all([Panom?.turn(PAIR, 0, 1080, 6000).catch(() => undefined), user && withSpotify(() => playOnPhone(`spotify:track:${id}`, true))]);
}
/** Uygulamadan aynı iş. Çalamadıysa Spotify'daki sayfası açılır */
export async function playSong(id: string): Promise<void> {
  const { user } = (await readState()).spotify;
  if (!user || !(await playOnPhone(`spotify:track:${id}`).catch(() => false))) await Linking.openURL(linkOf(id));
}

/** Saklanan pet bulundu: olduğu yerde güler, eve ondan sonra döner */
async function caught(name: string): Promise<void> {
  // Yalnız o widget çizilir: Ufuk'un ardındaysa Pet widget'ı da birlikte çizilip onu iki yerde gösterirdi
  await paint(name, await update(foundPet()));
  // Android arada durdurursa gülen başı ve evdeki boş köşe sonraki yenilenmede kalkar
  for (const x of [name, PET, HILLS]) Panom?.refreshLater(x, Date.now() + 60000, false);
  await wait(LAUGH_MS);
  await redraw(await readState(), [name, PET, HILLS]);
}

let landed = 0;
/** Biten iş ağaca kuş olup uçarak konar, sonra resim yine durur; geri alınan işin kuşu kalkar. was: dokunuştan önce kaç kuş vardı */
async function tendBirds(was: number, s: State): Promise<void> {
  const count = birdsOf(s, Date.now());
  if (count === was || s.skins[TREE]?.look !== BIRDS) return;
  const mine = ++landed;
  if (count > was && s.motion) {
    // Android arada durdurursa oynatıcı sonraki dakikada kalkar
    Panom?.refreshLater(TREE, Date.now() + 60000, false);
    await redraw(s, [TREE], { lands: true });
    await wait(LAND_MS);
    // O arada bir kuş daha geldiyse resmi o durdurur
    if (mine !== landed) return;
    plan(TREE, s);
  }
  await redraw(await readState(), [TREE]);
}

let cardsAt = 0;
/** Bütün kartlara sorar (devre.ts), widget bir kez çizilir. Aynı turda uyanan ikinci widget yeniden sormaz */
export async function askCards(): Promise<void> {
  cardsAt = Date.now();
  const s = await readState();
  if (!s.devices.length) return;
  await Promise.all(s.devices.map(async d => update(hear(await listen(d)))));
  await change(x => x, [DEVICE]);
}
/** Kalkış, iniş ve mola ekranlı karta o anda söylenir. Açık uygulama cevabı beklemez; arkada beklenir, süreç ondan önce uyumasın */
async function tellScreens(): Promise<void> {
  const s = await readState();
  const told = Promise.all(s.devices.filter(d => d.said.screen).map(async d => update(hear(await listen(d))))).catch(() => undefined);
  if (AppState.currentState !== 'active') await told;
}
/** Dokununca sıradaki kart; tekse kendisi yeniden sorulur */
async function nextCard(): Promise<void> {
  const s = await update(nextDevice);
  const d = s.devices[s.device % s.devices.length];
  if (!d) return redraw(s, [DEVICE]);
  // Android arada durdurursa “Soruluyor” ekranda kalmasın
  Panom?.refreshLater(DEVICE, Date.now() + 60000, false);
  await Promise.all([redraw(s, [DEVICE], { card: 'sor' }), listen(d).then(x => update(hear(x)))]);
  await redraw(await readState(), [DEVICE]);
  Panom?.refreshLater(DEVICE, 0, false);
}
/** Karttaki düğme. Basış önce kayda yazılır, sonra bir kez gider; sonucu iki saniye görünür */
async function pressCard(id: number, button: string, at: number): Promise<void> {
  let mine = false;
  const s = await update(old => {
    const next = press(id, at)(old);
    mine = next !== old;
    return next;
  });
  const d = s.devices.find(x => x.id === id);
  if (!mine || !d) return;
  Panom?.refreshLater(DEVICE, Date.now() + 60000, false);
  const [, { done, ...heard }] = await Promise.all([redraw(s, [DEVICE], { card: 'bas' }), push(d, button)]);
  await redraw(await update(hear(heard)), [DEVICE], { card: done ? 'oldu' : 'sessiz' });
  await wait(2000);
  await redraw(await readState(), [DEVICE]);
  Panom?.refreshLater(DEVICE, 0, false);
}
/** Arkadaştan gelenin yalnızca türü, istenen kartlara. Birden çok şey geldiyse sonuncusu */
async function tellCards(fresh: Item[]): Promise<void> {
  const word = fresh.map(wordOf).filter(Boolean).at(-1);
  if (word) await Promise.all((await readState()).devices.filter(d => d.lamp).map(d => tell(d, word)));
}

/** Çark döner, durunca cevap görünür. Dönerken gelen dokunuş sayılmaz */
async function turnWheel(): Promise<void> {
  const before = await readState();
  const s = await change(spin(), [WHEEL]);
  if (s === before) return;
  await Panom?.turn(WHEEL, s.wheel.spin!.from, s.wheel.angle, SPIN_MS).catch(() => undefined);
  await change(stopSpin, [WHEEL]);
}

let filled = false;
/**
 * Billur'un kitaplığı, uygulamanın kodu uyanırken gelen işleri çalıştırmadan düşürür: telefon yeniden başlayınca widget'ların birkaçı çizilir,
 * kalanı yükleniyorda kalırdı. Açılıştan sonraki ilk iş onları da çizer. Kitaplığı düzelten APK'da silinir.
 */
export async function fillIn(): Promise<void> {
  // React Native'de performance.now() telefon açılalı geçen süredir
  if (filled || performance.now() > HOUR) return;
  filled = true;
  // Kendi işi gelenler önce çizilir
  await wait(2000);
  const left = await Promise.all(ALL.map(async name => ((await getWidgetInfo(name)).some(x => !drawn.has(x.widgetId)) ? [name] : [])));
  await redraw(await readState(), left.flat());
}

/** Uygulama kapalıyken de çalışır: widget eklenince, boyutu değişince, zamanı gelince ve dokununca */
export async function onWidget({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget: show }: WidgetTaskHandlerProps): Promise<void> {
  if (widgetAction === 'WIDGET_DELETED') return;
  const name = widgetInfo.widgetName;
  const web = widgetAction === 'WIDGET_CLICK' && clickAction ? WEB[clickAction] : undefined;
  if (web) return withSpotify(() => web(clickActionData ?? {}));
  // Dokunuş değil: uygulama kapalıyken duvar kâğıdının renkleri değişti (MediaWatch)
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'TINT') {
    // Birkaç saniye önce çizilen bir widget eski renkleri sormuş olabilir
    phoneTheme(0);
    return readState().then(s => redraw(s, inPhoneColors(s)));
  }
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'SPIN') return turnWheel();
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'HEART') return sendHeart();
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'TREAT') return treat();
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'FOUND') return caught(name);
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'PIT') return playBoard(playPit(Number(clickActionData?.at), String(clickActionData?.stamp)));
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'NEW_BOARD') return playBoard(newGame(String(clickActionData?.stamp)));
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'SONG') return spinSong(String(clickActionData?.id));
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'NEXT_DEVICE') return nextCard();
  // clickedAt: parmağın değdiği an (yamadaki RNWidgetProvider)
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'PRESS') return pressCard(Number(clickActionData?.id), String(clickActionData?.button), (widgetInfo as { clickedAt?: number }).clickedAt ?? Date.now());
  const tap = widgetAction === 'WIDGET_CLICK' && clickAction ? TAPS[clickAction] : undefined;
  if (tap) {
    const birds = birdsOf(await readState(), Date.now());
    const s = await change(tap(clickActionData ?? {}), clickAction === 'TICK_STEP' ? [...new Set([...STUDY, ...withTwins(name)])] : withTwins(name), clickAction === 'DRINK' ? { poured: Number(clickActionData?.by) } : {});
    if (clickAction === 'DRINK') Panom?.slosh?.();
    // "Hepsi dolu"nun geri alma düğmesi süresi dolunca kalkar
    if (name === LOG && s.packs.back && Date.now() < s.packs.back.until) Panom?.refreshLater(LOG, s.packs.back.until + 500, true);
    if (name === FOCUS) {
      Panom?.refreshLater(FOCUS, s.focus.phase === 'idle' ? 0 : s.focus.end, true);
      await Promise.all([playFocus(s, clickAction === 'FOCUS_START'), tellScreens()]);
    }
    if (name === DAILY_CARD) await refreshDaily().catch(() => undefined);
    if (clickAction === 'START_SHOW') await refreshShows().catch(() => undefined);
    if (name === SHARED) await checkMail().catch(() => undefined);
    await tendBirds(birds, s);
    return;
  }
  if (name === FOCUS) await tendFocus();
  const s = await settle();
  const live = await gather(name, s);
  show(renderWidget(name, s, widgetInfo.width, widgetInfo.height, live));
  drawn.add(widgetInfo.widgetId);
  plan(name, s);
  // Pet buradan çıktıysa ötekine girmiştir
  if (s.pet.visit && (name === PET || name === HILLS)) await paint(name === PET ? HILLS : PET, s);
  if (turned(s)) await redraw(s, ALL.filter(x => x !== name));
  const asked = clickAction === 'REFRESH';
  if (name === 'PilWidget' && live.battery) await update(logCharge(live.battery)).catch(() => undefined);
  if (asked && name === 'PilWidget') Panom?.slosh?.();
  if (widgetAction === 'WIDGET_CLICK' && !asked) return;
  if (SKY.includes(name)) {
    // Hava widget'ları aynı anda yenilenir, konuma biri bakar
    if (!within(looked, QUARTER, Date.now()) && (await canFollow().catch(() => false))) await follow().catch(() => undefined);
    await refreshWeather(asked).catch(() => undefined);
    // Haber istenmediyse yörünge yalnız Hava açılınca tazelenir
    if (s.station.bell) await tendStation().catch(() => undefined);
  }
  if (name === RATES) await refreshRates(asked).catch(() => undefined);
  if (name === MUSIC && (await Promise.all([syncHeart(live.media).catch(() => false), syncTempo(live.media).catch(() => false)])).includes(true)) await redraw(await readState(), [MUSIC]);
  if (name === LISTS && s.spotify.user) await withSpotify(refreshSpotify);
  // Çalan kaset raftan çıkıktır: şarkı değişince ya da durunca (Müzik uyanır) ve rafın kendi turunda bakılır
  if ((name === MUSIC || name === LISTS) && s.skins[LISTS]?.look === SHELF && (await getWidgetInfo(LISTS)).length && (await syncList(name === MUSIC ? live.media : (await gather(MUSIC, s)).media).catch(() => false))) await redraw(await readState(), [LISTS]);
  if (name === SHOWS) await refreshShows().catch(() => undefined);
  if (name === DEVICE && !within(cardsAt, 60000, Date.now())) await askCards().catch(() => undefined);
  // Bildirim ulaşmasa da posta çeyrekte bir yoklanır
  if (name === PAIR || name === PET || name === WALK || name === SHARED) {
    await tendWalk().catch(() => undefined);
    await peekMail().catch(() => undefined);
  }
  if (name === DAILY_CARD) await refreshDaily().catch(() => undefined);
  // Gökyüzü duvar kâğıdı kendisi uyanmaz: göğünü de, ana ekranda hava widget'ı yoksa havasını da uyanan tazeler
  await paintPaper(() => refreshWeather().catch(readState)).catch(() => undefined);
}
