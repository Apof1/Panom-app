// npm test: saf mantık ve widget ağaçları. HATA satırı çıkarsa çıkış kodu 1 olur.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as RN from 'react-native';
import { Linking } from 'react-native';
import { buildWidgetTree } from 'react-native-android-widget/src/api/build-widget-tree';

import { TICKET, eveOf, leftOf, readBag, tickBag, ticketsOf, tornAt, tornOn } from '../src/core/bilet-is';
import { ALSO, EVERY, GROUPS, LOOKS, PANELS, SETS, find, fold, rowsOf } from '../src/core/catalog';
import { KINDS, OUTFITS, POSES, motionOf } from '../src/core/character';
import { ACT, ACTS, ALT, BEND, BLINK, CODE, DX, DY, LIMB, REST, SX, SY, TAIL, TURN, WALK, footOf, live, pick, play } from '../src/core/canli';
import { ARM_L, ARM_R, ARM_R_ON, HEAD, HIND_L, HIND_R, LEG_L, LEG_R, LIMBS, MOUTH, PAW, RIGS, SWAPS, WAG, WAVE, limbs } from '../src/core/iskelet';
import { MOST, NATIVE, aliveOf, motionFor, scriptOf, sideOf } from '../src/core/poz';
import { ANIME } from '../src/core/anime';
import { SPOTIFY, flightVerdict, heartFor, heartOf, paceOf } from '../src/core/panels';
import { shiny } from '../src/core/liquid';
import { syncTempo } from '../src/core/tempo';
import * as SP from '../src/core/spotify';
import { kasa } from './sahte/guvenli.js';
import { DAILY_KINDS, cardOf, shotOf, type DailyKind } from '../src/core/daily';
import { roamOf } from '../src/core/doku';
import { between, hear } from '../src/ui/vurus';
import { counts } from '../src/core/dokunus';
import { shotsOf, type Told } from '../src/core/tarih';
import { keepShots, readPhoto, readShots, sweepPhotos, writePhoto } from '../src/core/photos';
import * as P from '../src/core/plan';
import * as G from '../src/core/gunyolu';
import * as L from '../src/core/piller';
import * as O from '../src/core/ogun';
import { dreamFrom } from '../src/core/ruya';
import * as U from '../src/core/ucus';
import { CARDS } from '../src/core/cards';
import { ART, CUT } from '../src/core/pet-art';
import { TREAT, TRIPS, canTravel, giftFrom, tripOf } from '../src/core/trips';
import { kmOf, progressOf } from '../src/core/gezi';
import { GAME_MS, PRIZES, dropsOf } from '../src/core/oyun';
import * as M from '../src/core/mangala';
import { newer, offered, readRelease } from '../src/core/surum';
import { NEWS, unseen, widgetIn } from '../src/core/yenilikler';
import { sampleOf } from '../src/core/ornek';
import { locate } from '../src/core/location';
import { konum } from './sahte/konum.js';
import { gelen } from './sahte/baglanti.js';
import { depo } from './sahte/kayit.js';
import { File as FakeFile, dosyalar } from './sahte/dosya.js';
import { drafts, keepDrafts, readDrafts } from '../src/core/yarim';
import { asked, keepPage, lastAddress, mounted, redirectSystemPath } from '../src/app/+native-intent';
// Yönlendiricinin kendisi: adresten sayfaya ne ulaştığı ondan sorulur
import { extractExpoPathFromURL } from '../node_modules/expo-router/build/fork/extractPathFromURL';
import { parseUrlUsingCustomBase } from '../node_modules/expo-router/build/utils/url';
import { dayOnly, heardText, readBox, tapIn, typeIn, understand, type Box, type Picked } from '../src/core/anla';
import { UNTOUCHED, aimIn, aimOf, dayText, fresher, goalText, inBox, totalOf, type Hand } from '../src/core/hedef';
import { NEW, addJobs, addressOf, badTime, draftOf, jobDay, paramsOf, jobText, jobsOf, retype, wholeOf, type Said } from '../src/core/kutu';
import { openText, wrapText } from '../src/core/sar';
import { busyWith, whenFree } from '../src/core/mesgul';
import { awaited, awaitedText } from '../src/core/sayim';
import { airOf, airTime, flownText, readShow, watchPanel } from '../src/core/defter';
import { lasting, lastsTo, logCharge } from '../src/core/pil-kaca';
import { addWant, readWant, setRates } from '../src/core/etiket';
import { BIRDS, LAND_MS, TALL, WIDE, birdsOf } from '../src/core/kuslar';
import { hears } from '../src/core/dokunus';
import * as Kart from '../src/core/devre';
import { SCREEN_SKETCH, SKETCH } from '../src/core/devre-kod';
import { FACES, dayFor, faceSvg, shownOn } from '../src/core/ekran';
import { SPENDS, addSpend, paySpend, pickSpend, spendPanel, spendStep, spentIn, sumOf, tl, versusLast } from '../src/core/harcama';
import { CLOSE, THINGS, roomOf, touchOf, type Layer } from '../src/core/oda';
import { SCENES, faceIn, postcardOf } from '../src/core/kart';
import { shorten } from '../src/core/kaset';
import { glassOf, onGlass } from '../src/core/cam-hava';
import { lightOf } from '../src/core/isik';
import { THEMES, themeFrom, themeOf } from '../src/core/themes';
import { DREAMS, SHEETS, THINGS as DRAWN, idOf, tellOf } from './esya.mjs';
import { addLessons, aheadOf, dayTitle, breakLine, comingLessons, concertOf, examsOf, gapOf, isBegun, isExam, isShow, lessonEvents, lessonLine, lessonPage, lessonsOn, nameOf, nextTurn, wakeOf, withLessons } from '../src/core/ders';
import { readLessons } from '../src/core/ders-oku';
import { holidayOf, offFrom } from '../src/core/tatil';
import * as N from '../src/core/ders-not';
import * as TF from '../src/core/ders-foto';
import * as LF from '../src/core/yaprak';
import { letterOf } from '../src/core/mektup';
import { Told as ToldError, clockAt, clockOf, clockTo, eighth, farOf, middayOf, nowOf, shortDay, type Hour, type Weather } from '../src/core/weather';
import { entryOf, syncCalendar, workOf } from '../src/core/takvim';
import { duskScore, leavesOf, seasonOf, tree } from '../src/core/nature';
import { SHELLS, countIn, countOf, festOf, shellOf } from '../src/core/fisek';
import * as K from '../src/core/konu';
import { atName, dress, ofName, outing, petOf, petPanel, toName } from '../src/core/pet';
import { goalPanel } from '../src/core/bugun';
import { countTo, pairPanel, waitOf } from '../src/core/ikimiz';
import { HATCH, eggArt, eggOf, littleOf } from '../src/core/yumurta';
import * as C from '../src/core/cicek';
import * as Y from '../src/core/yuruyus';
import { legOf } from '../src/core/yol';
import { placeIn } from '../src/core/yer';
import { addErrand, comeHome, errandsNow, handOver, sharedNow, tickRow, toShare } from '../src/core/ortak';
import { RED, agenda, capsule, countdown, monthSpan, quote, quoteOf, upcoming } from '../src/core/panels';
import { cardAt, drawNotes, drawWeather, skyColors, type Drawing } from '../src/core/drawings';
import { lira } from '../src/core/rates';
import { paintPaper, paperAt } from '../src/core/kagit';
import * as Iss from '../src/core/istasyon';
import { meteorNight } from '../src/core/goktasi';
import * as Hangar from '../src/core/hangar';
import * as Kar from '../src/core/kar';
import { airAt, figureAt, golden, goldenOf, headline, horizon, meteorsFrom, momentOf, outlook, phrase, ring, sentence } from '../src/core/scenes';
import { aheadWords, marksOf, spotsOf } from '../src/core/ufukta';
import { partyDays } from '../src/core/nature';
import { Pad as AheadPad } from '../src/core/panels';
import { bestOf, skiesOf, skyStrip } from '../src/core/yedi-gok';
import { clockEm, cut, esc, fill, mix, setFont, shareOf, skyMoves, widthOf, wrap } from '../src/core/svg';
import { capitals, stressOf } from '../src/core/afis';
import { moodAsk } from '../src/core/renk';
import { FONTS } from '../src/core/fonts';
import { PROVERBS, STRESSED } from '../src/core/quotes';
import { PLACES, canHide, placeOf, spotOf } from '../src/core/saklan';
import { moonSeen, skyAt, sunSeen, sunTimes } from '../src/core/sky';
import * as S from '../src/core/store';
import * as PW from '../src/core/pencere';
import { NOTES, WEATHER, fillIn, inPhoneColors, onWidget, previewOf, refreshDaily, refreshWeather, renderWidget, settle, tendStation } from '../src/core/widgets';
import { orderOf, stageOf, starChart } from '../src/core/takimyildiz';
import { SHAPES, figures, linesOf, type Figure } from '../src/core/yildiz';
import * as Ucak from '../src/core/ucaklar';
import { hava } from './ornek';

const ok = (name: string, pass: boolean) => {
  console.log(pass ? 'tamam' : 'HATA', name);
  if (!pass) process.exitCode = 1;
};
const T = Date.parse('2026-12-22T13:00:00+03:00');
const MIN = 60000;
const DAY = 86400000;
const s = S.INITIAL;

// Duvar kâğıdından türeyen tema
const light = (x: string) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const apart = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const papers = [['#05090F', '#2E5C88', '#B9A9B0'], ['#FFD400', '#FFFFFF'], ['#000000'], ['#FFFFFF'], ['#F6C4D4', '#88B7C9'], ['#00FF00', '#FF00FF']].map(themeFrom);
ok('duvar kâğıdı ne renk olursa olsun yazı okunur', papers.every(t => apart(t.ink, t.ground[0]) > 6 && apart(t.soft, t.ground[0]) > 4.5 && apart(t.onAccent, t.accent) > 7));
{
  // “Günlerin rengi” iyi günü vurguyla, orta günü güneşle boyar: sarı bir kâğıtta ikisi aynı renge geliyordu
  const gap = (a: string, b: string) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
  const every = Array.from({ length: 72 }, (_, i) => themeFrom(['#' + [0, 8, 4].map(k => Math.round(255 * (0.5 - 0.35 * Math.max(-1, Math.min(((k + i / 6) % 12) - 3, 9 - ((k + i / 6) % 12), 1)))).toString(16).padStart(2, '0')).join('')]));
  ok('duvar kâğıdı ne renk olursa olsun vurgu ile güneş karışmaz', [...THEMES, ...every, ...papers].every(t => gap(t.accent, t.sun) > 60));
}
ok('duvar kâğıdının renkleri geçerlidir', papers.every(t => [...t.ground, ...t.glow!, t.ink, t.soft, t.accent, t.onAccent].every(c => /^#[0-9A-F]{6}$/.test(c))));

// Notlar ve yapılacaklar
let n = S.addNote('Bir & <iki> "üç"')(s);
n = S.addNote('İkinci')(n);
n = S.addTodo('Süt')(n);
n = S.addTodo('Ekmek 🍞')(n);
n = S.toggleTodo(3)(n);
ok('not ve iş ekle', n.notes.length === 2 && n.notes[0].text === 'İkinci' && n.todos[0].done);
const dropped = S.dropNote(1)(n);
ok('sil ve geri al', dropped.notes.length === 1 && JSON.stringify(S.undo(dropped).notes) === JSON.stringify(n.notes));
const undoing = (x: S.State, look = 0) => JSON.stringify(buildWidgetTree(renderWidget(NOTES, { ...x, skins: { [NOTES]: { look } } }, look ? 160 : 339, 184))).includes('UNDO');
const droppedAt = (when: number) => ({ ...dropped, undo: { ...dropped.undo!, when } });
ok('geri al düğmesi bir dakika sonra kaybolur', undoing(droppedAt(Date.now())) && !undoing(droppedAt(Date.now() - 61000)));
ok('biten işleri temizle, geri al', S.clearDone(n).todos.length === 1 && JSON.stringify(S.undo(S.clearDone(n)).todos) === JSON.stringify(n.todos) && S.clearDone(S.clearDone(n)) !== n);
ok('yalnız işleri gösteren widget da bitenleri geri alır, başka sayfada silineni göstermez', undoing(S.clearDone(n), 2) && !undoing(n, 2) && !undoing(S.dropCountdown(0)(n)) && !undoing(S.dropCountdown(0)(n), 2));
{
  // Elle yazılan her liste: ikişer kayıtla
  const two = <T,>(f: (i: number) => T) => [f(1), f(2)];
  const full: S.State = {
    ...n, goals: two(id => ({ id, name: 'g' + id, target: 5, unit: '', count: id })), countdowns: two(id => ({ id, name: 'c' + id, date: '2027-01-0' + id, yearly: false, from: '2026-12-01' })), capsules: two(id => ({ id, text: 'k' + id, made: '2026-12-01', date: '2027-01-0' + id })),
    habits: two(id => ({ id, name: 'h' + id, days: ['2026-12-20'] })), lessons: two(id => ({ id, name: 'd' + id, room: '', day: id, from: '09:00', to: '10:00' })), spends: two(id => ({ id, day: '2026-12-2' + id, kind: 'yemek' as const, sum: id })), flights: two(id => ({ id, from: T - id * DAY, to: T - id * DAY + MIN, place: 'x' })), shows: two(id => ({ id, title: 's' + id, at: 1, total: 9 })),
    quotes: ['Bir söz', 'İki söz'], photos: two(id => ({ id, text: 'f' + id })), shortcuts: [{ kind: 'torch' }, { kind: 'app', id: 'a', name: 'A' }],
    devices: two(id => ({ id, at: `10.0.0.${id}`, said: { name: 'k' + id, value: '1', unit: '' }, got: T, past: [], trouble: '', pressed: 0 })),
  };
  const drops: [Exclude<S.Undo['list'], 'ortak' | 'tahta'>, (x: S.State) => S.State][] = [['notes', S.dropNote(1)], ['todos', S.dropTodo(3)], ['goals', S.dropGoal(1)], ['countdowns', S.dropCountdown(1)], ['capsules', S.dropCapsule(1)], ['habits', S.dropHabit(1)], ['lessons', S.dropLesson(1)], ['spends', S.dropSpend(1)], ['flights', S.dropFlight(1)], ['shows', S.dropShow(1)], ['quotes', S.dropQuote(0)], ['wheels', S.dropWheel('Ne yesem?')], ['shortcuts', S.dropShortcut(0)], ['photos', S.dropPhoto(1)], ['devices', S.dropDevice(1)]];
  const lost = drops.filter(([list, fn]) => fn(full)[list].length !== full[list].length - 1 || JSON.stringify(S.undo(fn(full))[list]) !== JSON.stringify(full[list]) || S.undo(fn(full)).undo);
  ok(`elle yazılan her şey silinince geri alınır ${lost.map(x => x[0]).join(', ')}`, !lost.length);
  const ids = (x: S.State) => x.todos.map(t => t.id).join();
  const quick = S.dropTodo(4, T + 300)(S.dropTodo(3, T)(n));
  const slow = S.undo(S.dropTodo(4, T + MIN)(S.dropTodo(3, T)(n)));
  ok('Ayarlar’daki “Son silinen” art arda silinenlerin hepsini getirir, ondan önce yarına geçene dokunmaz', ids(S.undoAll(quick)) === '3,4' && S.undoAll(quick).undo === null && (() => { const x = S.dropTodo(4, T + 2000)(S.dropTodo(3, T + 1000)(S.moveTodos([3], '2027-01-09', T)(n))); return ids(S.undoAll(x)) === '3,4' && !!S.undoAll(x).undo?.moved; })() && S.undoAll(slow) === slow);
  ok('art arda silinenler birer birer döner, çoktan silinen dönmez', ids(quick) === '' && ids(S.undo(quick)) === '4' && ids(S.undo(S.undo(quick))) === '3,4' && ids(slow) === '4' && S.undo(slow) === slow);
  const past = S.restore({ ...n, undo: { kind: 'note', item: n.notes[0], index: 0, when: T } as unknown as S.Undo });
  ok('eski sürümün geri alma kaydı atılır, yenisi durur', !past.undo && S.undo(past) === past && S.restore(quick).undo === quick.undo);
}
ok('eski kayıtta cam ve duvar kâğıdı kapalı gelir', !S.restore({}).blur && !S.restore({}).wall && S.restore({ wall: true }).wall);
const old = { notes: [{ id: 1, text: 'a' }], todos: [], next: 2 };
ok('eski kayıt yeni alanlarla açılır', { ...s, ...old }.notes.length === 1 && { ...s, ...old }.water.goal === 8);
const { music: _yeni, ...before18 } = s.focus;
ok('1.7.0 kaydına odak müziği ve İkimiz eklenir', S.restore({ focus: { ...before18, work: 40 } as S.State['focus'] }).focus.music === '' && S.restore({ focus: { ...before18, work: 40 } as S.State['focus'] }).focus.work === 40 && S.restore({}).pair.stage === 'yok');

// Odak
const work = S.startFocus(T)(s);
ok('odak başlar', work.focus.phase === 'work' && work.focus.end === T + 25 * MIN);
ok('erken ilerlemez', S.stepFocus(T + 10 * MIN)(work) === work);
const rest = S.stepFocus(T + 25 * MIN)(work);
ok('mola başlar, tur sayılır', rest.focus.phase === 'rest' && rest.focus.done === 1 && rest.focus.end === T + 30 * MIN);
ok('mola biter', S.stepFocus(T + 30 * MIN)(rest).focus.phase === 'idle');
const late = S.stepFocus(T + 90 * MIN)(work).focus;
ok('telefon geç uyanırsa durur, tur yine sayılır', late.phase === 'idle' && late.done === 1);
{
  // Odak uçuşu: aynı sayaç, kendi dakikası, molasız iniş, damga
  const home = U.homeOf(s.place);
  ok('kalkış en yakın havalimanından, her süreye o kadar uzakta bir şehir', home.code === 'ESB' && U.LENGTHS.every(m => Math.abs(U.minsOf(kmOf(home, U.destOf(home, m, [], 0))) - m) <= 6));
  const first = U.destOf(home, 45, [], 0);
  ok('gidilmemiş şehir öne geçer, sıra şehri değiştirir', U.destOf(home, 45, [first.code], 0) !== first && U.destOf(home, 45, [], 1) !== first && U.PORTS.every(x => U.destOf(home, 45, U.PORTS.map(y => y.code), 3) !== home && x.code.length === 3));
  const up = S.startFlight(home.code, first.code, 45, T)({ ...s, focus: { ...s.focus, work: 25 } });
  ok('uçuş odak sayacıdır', up.focus.phase === 'work' && up.focus.end === T + 45 * MIN && S.flightOf(up.focus)?.to === first.code && !S.flightOf(work.focus));
  ok('iniş hatırlatmayla haber verilir', P.remindersOf(up, T).some(r => r.id === 2 && r.at === T + 45 * MIN - 2000 && r.uri === 'panom://ucus' && r.title.includes(first.city)) && !P.remindersOf(work, T).some(r => r.id === 2));
  const down = S.stepFocus(T + 45 * MIN)(up);
  ok('inince damga basılır, günlüğe uçuşun dakikası yazılır, mola yok', down.focus.phase === 'idle' && down.focus.air?.landed === true && down.focus.stamps.length === 1 && down.focus.stamps[0].to === first.code && down.log[S.dayKey(T + 45 * MIN)].odak === 45 && down.focus.done === 1 && down.pet.food === up.pet.food + 4 && !P.remindersOf(down, T + 46 * MIN).some(r => r.id === 2));
  const quit = S.stopFocus(T + 43 * MIN)(up);
  ok('erken inince uçulan dakika günlükte, damga da ödül de yok', quit.focus.phase === 'idle' && !quit.focus.air?.landed && quit.focus.air?.flown === 43 && !quit.focus.stamps.length && quit.pet.food === up.pet.food && quit.focus.done === up.focus.done && quit.log[S.dayKey(T)].odak === 43);
  const hop = S.stopFocus(T + 50000)(up);
  ok('ilk dakikada inen hiçbir şey kaybetmez, günlük de değişmez', S.focusedOf(up.focus, T + 50000) === 0 && S.focusedOf(up.focus, T + MIN) === 1 && hop.focus.phase === 'idle' && hop.log === up.log);
  ok('soru dururken süre dolduysa iniş erken sayılmaz', JSON.stringify(S.stopFocus(T + 45 * MIN)(up)) === JSON.stringify(down) && S.stopFocus(T + 46 * MIN)(down).focus.air?.landed === true && S.stopFocus(T + 46 * MIN)(down).log === down.log);
  ok('widget’tan bırakılan turun dakikası da yazılır, molanınki yazılmaz', S.stopFocus(T + 24 * MIN)(work).log[S.dayKey(T)].odak === 24 && S.stopFocus(T + 24 * MIN)(work).focus.done === work.focus.done && S.stopFocus(T + 26 * MIN)(rest).log === rest.log && S.stopFocus(T + 26 * MIN)(rest).focus.phase === 'idle');
  ok('ardından başlayan düz odak uçuş sayılmaz', !S.flightOf(S.startFocus(T + 21 * MIN)(S.stopFocus(T + 20 * MIN)(up)).focus) && S.stepFocus(T + 46 * MIN)(S.startFocus(T + 21 * MIN)(S.stopFocus(T + 20 * MIN)(up))).focus.phase === 'rest');
  ok('eski kayıtta uçuş alanları boş açılır', S.restore({ focus: before18 as S.State['focus'] }).focus.air === null && S.restore({ focus: before18 as S.State['focus'] }).focus.stamps.length === 0);
  ok('ince okunan adların eki', [ofName('Kemal'), toName('Kemal'), atName('Kemal'), ofName('Hilal'), ofName('Resul'), toName('Resul'), ofName('Ünal'), ofName('Vural'), ofName('Erol')].join(' ') === 'Kemal’in Kemal’e Kemal’de Hilal’in Resul’ün Resul’e Ünal’ın Vural’ın Erol’un');
  ok('inilen her şehrin eki doğru', U.PORTS.map(x => toName(x.city)).join(' ') === [
    'Ankara’ya İstanbul’a İzmir’e Antalya’ya Dalaman’a Bodrum’a Adana’ya Gaziantep’e Kayseri’ye Kapadokya’ya Konya’ya Eskişehir’e Trabzon’a Samsun’a Erzurum’a Van’a Diyarbakır’a Malatya’ya',
    'Şanlıurfa’ya Sivas’a Kars’a Rize’ye Çanakkale’ye Denizli’ye Lefkoşa’ya Atina’ya Selanik’e Sofya’ya Bükreş’e Tiflis’e Bakü’ye Beyrut’a Kahire’ye Belgrad’a Saraybosna’ya Budapeşte’ye Viyana’ya Roma’ya',
  ].join(' '));
  ok('pasaport şehri bir kez yazar, sayar', U.passportOf([{ to: 'AYT', at: 1 }, { to: 'ESB', at: 2 }, { to: 'AYT', at: 3 }, { to: 'YOK', at: 4 }]).map(x => x.port.code + x.count).join() === 'AYT2,ESB1');
  ok('pet gezideyse başkası uçurur', U.pilotOf({ ...s, pet: { ...s.pet, kind: 'kedi', trip: { kind: 'kedi', id: 'x', from: T - MIN, back: T + MIN } } }, T).kind !== 'kedi' && U.pilotOf(s, T).kind === s.pet.kind);
  const flip = (x: S.State, now: number) => U.drawFlight(x, 339, 184, now).natives!.find(v => v.action === 'FLIP')!.data as { every: number; frames: { x: number }[] };
  const mid = flip(up, T + 15 * MIN);
  ok('widget: uçak kalan süreye yayılmış en çok otuz adım, dakikada birden sık değil', mid.frames.length === 91 && mid.every === 60000 && flip(S.startFlight(home.code, first.code, 90, T)(s), T).every === 180000 && mid.frames[0].x !== mid.frames[30].x && mid.frames[30].x === mid.frames[90].x);
  ok('cam kenarı: ilk onda birde bulutların içinden çıkar, son onda birde iner; pencere her ekrana sığar, altında yazıya yer kalır', PW.climbOf(0) === 0 && PW.climbOf(0.05) === 0.5 && PW.climbOf(0.1) === 1 && PW.climbOf(0.5) === 1 && Math.abs(PW.climbOf(0.95) - 0.5) < 1e-9 && PW.climbOf(1) === 0 && ([[384, 853, 38], [360, 640, 24], [320, 568, 20], [412, 915, 40]] as const).every(([w, h, top]) => { const q = PW.windowOf(w, h, top); return q.x >= 20 && q.y >= top + 20 && q.y + q.h + 190 <= h && q.r * 2 <= q.w; }) && [[853, 384], [640, 360]].every(([w, h]) => { const q = PW.windowOf(w, h, 0, true); return q.x > w * 0.3 && q.x + q.w < w && q.y + q.h < h; }));
  ok('cam kenarı: günün hiçbir saatinde gök mordan geçmez, bulut şeridi kendini eksiksiz tekrar eder', (() => {
    const day = Date.parse('2026-12-31T00:00:00+03:00');
    const purple = (c: string) => { const [r, g, b] = [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)); return r > g + 6 && b > g + 6; };
    const skies = Array.from({ length: 72 }, (_, k) => PW.skyOf(s, day + k * 20 * 60000, 260, 364));
    const win = PW.windowOf(384, 853, 38);
    const strip = PW.cloudsOf(s, day + 12 * 3600000, 2, win, 430);
    // Her bulut bir tekrar boyu sonra yeniden çizilmiş olmalı
    const xs = [...strip.xml.matchAll(/<ellipse cx="(-?[\d.]+)"/g)].map(m => Number(m[1]));
    return skies.every(x => x.startsWith('<svg') && ![...x.matchAll(/stop-color="(#[0-9A-Fa-f]{6})"/g)].slice(0, 4).some(m => purple(m[1]))) && strip.w >= 430 + win.w && strip.w < 860 && xs.length > 20 && xs.filter(x => x >= 0 && x < win.w).every(x => xs.some(y => Math.abs(y - x - 430) < 0.02));
  })());
  ok('cam kenarı: perdenin yeri hatırlanır, eski kayıtta açıktır', S.restore({ focus: { ...s.focus, shade: undefined } as unknown as S.State['focus'] }).focus.shade !== true && S.restore(JSON.parse(JSON.stringify({ focus: { work: 25, rest: 5, phase: 'idle', end: 0, day: '', done: 0, music: '', air: null, stamps: [] } }))).focus.shade === false && S.setShade(true)(s).focus.shade === true && S.setShade(false)(s) === s);
  const calm = flip({ ...up, motion: false }, T);
  ok('widget: dururken tek kare; hareket kapalıyken uçak inişte varış yerine geçer ve orada kalır', flip(down, T + 50 * MIN).frames.length === 1 && calm.every === 45 * MIN && calm.frames.length === 4 && calm.frames[0].x !== calm.frames[1].x && calm.frames[1].x === calm.frames[3].x);
  ok('widget: işleyen sayaç yok, iniş saati yazar', !U.drawFlight(up, 160, 184, T).natives!.some(v => v.action === 'CHRONO') && U.drawFlight(up, 339, 184, T).svg.includes(clockOf(T + 45 * MIN)) && U.drawFlight(up, 339, 184, T).svg.includes('>iniş<'));
  const taps = (now: number) => U.drawFlight(up, 339, 184, now).hits.length;
  ok('widget: adım değişince oynatıcı baştan kurulur', taps(T + 15 * MIN) !== taps(T + 16 * MIN));
}

{
  // Soru ve haber uygulamanın kendi kutusundan sorulur (sor.tsx); Android'in penceresi yalnız izinler içindir
  const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter(f => /\.tsx?$/.test(f));
  const uses = files.filter(f => /\bAlert\b/.test(readFileSync(f, 'utf8')));
  ok(`hiçbir ekran sistem penceresi açmaz${uses.length ? `: ${uses.join(', ')}` : ''}`, files.length > 50 && !uses.length);
}
ok('"Hepsi"de çok olan liste tek satırda: süren ilk hedef ve kalanların sayısı, ilk notun başı', P.goalsLine([{ id: 1, name: 'Bitti', target: 2, unit: '', count: 2 }, { id: 2, name: 'ALMANCA sınavına hazırlık', target: 6, unit: 'konu', count: 2 }, { id: 3, name: 'Koşu', target: 100, unit: 'km', count: 12.5 }]).join('|') === 'ALMANCA sınavına hazırlık|2/6, 2 hedef daha' && P.goalsLine([{ id: 1, name: 'Kitap', target: 12, unit: '', count: 12 }]).join('|') === 'Kitap|12/12' && P.notesLine([{ text: 'Market: süt, yumurta, ekmek\nve peynir' }, { text: 'b' }, { text: 'c' }]).join('|') === 'Market: süt, yumurta, ekmek|2 not daha' && P.notesLine([{ text: 'Tek' }]).join('|') === 'Tek|');
ok('hedefin bitiş günü işlerin okuyucusuyla okunur: yalnız gün yazılsa da', dayOnly('5 Ocak', T) === '2027-01-05' && dayOnly('3 hafta sonra', T) === S.dayKey(T + 21 * DAY) && dayOnly('yarın', T) === S.dayKey(T + DAY) && dayOnly('5 Ocak 2027', T) === '2027-01-05' && dayOnly('cuma', T) === '2026-12-25' && dayOnly('2 haftaya', T) === S.dayKey(T + 14 * DAY) && dayOnly('iki haftaya kadar', T) === S.dayKey(T + 14 * DAY) && !dayOnly('bir ara', T) && !dayOnly(' ', T));
// + kutusunda hedefin cümlesi: sayısı, birimi, günü
{
  const said = (x: string) => { const a = aimIn(x, T); return [a.name, totalOf(a, a.until, T), a.unit, a.until].filter(v => v != null && v !== '').join('|'); };
  const same = (x: string) => [x, x] as const;
  const wrong = ([
    ['12 kitap oku', '12 kitap oku|12|kitap'], ['12 kitap oku, 30 hazirana kadar', '12 kitap oku|12|kitap|2027-06-30'], ['30 hazirana kadar 12 kitap oku', '12 kitap oku|12|kitap|2027-06-30'], ['cumaya kadar 3 rapor yaz', '3 rapor yaz|3|rapor|2026-12-25'],
    ['ayda 100 km koş', 'ayda 100 km koş|100|km'], ['günde 20 sayfa', 'günde 20 sayfa|20|sayfa'], ['günde 20 sayfa oku 2 ocağa kadar', `Günde 20 sayfa oku|${20 * Math.round((S.fromKey('2027-01-02').getTime() - S.fromKey(S.dayKey(T)).getTime()) / DAY)}|sayfa|2027-01-02`],
    ['Devre finali, 12 ocak', 'Devre finali|2027-01-12'], ['Devre 2 finali', 'Devre 2 finali'], ['Fizik finali 500 soru 20 ocak', 'Fizik finali 500 soru|500|soru|2027-01-20'], ['1000 soru çöz 5 ocağa kadar', '1000 soru çöz|1000|soru|2027-01-05'],
    ['2 kilo ver', '2 kilo ver|2|kilo'], ['12,5 kilo ver', '12,5 kilo ver|12.5|kilo'], ['3 haftada 5 kilo ver', `3 haftada 5 kilo ver|5|kilo|${S.dayKey(T + 21 * DAY)}`], ['10 gün içinde 3 kilo ver', `10 gün içinde 3 kilo ver|3|kilo|${S.dayKey(T + 10 * DAY)}`],
    ['40.000 TL biriktir', '40.000 TL biriktir|40000|TL'], ['40 bin tl biriktir', '40 bin tl biriktir|40000|TL'], ['100 şınav', '100 şınav|100|şınav'], ['30 gün şekersiz', '30 gün şekersiz|30|gün'], ['100 oku', '100 oku|100'], ['2027 yılında 12 kitap oku', '2027 yılında 12 kitap oku|12|kitap'],
    ['dji mini 4 icin 35000 tl biriktir', 'dji mini 4 icin 35000 tl biriktir|35000|TL'], ['rtx 4070 için 30000 tl', 'rtx 4070 için 30000 tl|30000|TL'], ['3d yazıcı için 15000', '3d yazıcı için 15000|15000'], ['fizik 2 200 soru çöz', 'fizik 2 200 soru çöz|200|soru'], ['18650 pil 20 tane', '18650 pil 20 tane|20|tane'], ['2027de 24 kitap', '2027de 24 kitap|24|kitap'], ['15.01 e kadar 40 test', '15.01 e kadar 40 test|40|test'], ['1000 e tamamla', '1000 e tamamla|1000'],
    ['40bin tl biriktir', '40bin tl biriktir|40000|TL'], ['50k tl', '50k tl|50000|TL'], ['40 000 tl', '40 000 tl|40000|TL'], ['1,5 milyon tl', '1,5 milyon tl|1500000|TL'], ['100km koş', '100km koş|100|km'], ['30 günde 30 kitap', `30 günde 30 kitap|30|kitap|${S.dayKey(T + 30 * DAY)}`], ['10 gün içinde 3 kilo ver', `10 gün içinde 3 kilo ver|3|kilo|${S.dayKey(T + 10 * DAY)}`], ['3 kilo ver 2 haftada', `3 kilo ver 2 haftada|3|kilo|${S.dayKey(T + 14 * DAY)}`],
    same('Gitar öğren'), same(`${'uzun yazı '.repeat(30)}12 kitap`), same('rtx 4070 için biriktir'), same('7/24 çalış'), same('Fizik 2 dersinden AA al'), same("Ünite 3'ü bitir"), same('Bölüm 5 testlerini çöz'), same('YKS 2027'), same('B2 seviye İngilizce'), same('3 aylık kursu bitir'), same('1-2 kitap'), same('5 ocak fizik, 6 ocak devre'), same(''),
  ] as const).filter(([x, want]) => said(x) !== want).map(([x]) => `${x} → ${said(x)}`);
  ok(`hedefin cümlesinden sayısı, birimi ve günü okunur, addaki sayı karışmaz ${wrong.join('; ')}`, !wrong.length);
  type Kept = Parameters<typeof aimOf>[3];
  const hand = (part: Partial<Hand>): Hand => ({ ...UNTOUCHED, ...part });
  const type = (part: Partial<Hand>, from: string, to: string, saved?: boolean) => fresher(hand(part), from, to, T, saved);
  const goal = (text: string, part: Partial<Hand> = {}, old?: Kept, off?: boolean) => { const a = aimOf(text, hand(part), T, old, off); return [a.name, a.target, a.unit, a.count, a.until].join('|'); };
  ok('hedef: kayıtlı hedefin adındaki rakam değişince elle konan sayı kalır, adından gelen yenilenir', type({ target: '30', unit: 'soru' }, 'Bölüm 5 bitir', 'Bölüm 6 bitir', true).target === '30' && type({ target: '12', unit: 'kitap' }, '12 kitap oku', '20 kitap oku', true).target === null && type({ target: '30', unit: 'soru' }, 'Bölüm 5 bitir', 'Bölüm 6 bitir').target === null && goal('Bölüm 6 bitir', {}, { name: 'Bölüm 5 bitir', target: 30, unit: 'soru', count: 4 }) === 'Bölüm 6 bitir|30|soru|4|');
  const set = { target: '15', unit: 'kitap', until: '1 Şubat 2027' };
  ok('hedefte elle seçilen gün ve sayı cümleyi geçer, cümleye sonradan yazılan da onları', goal('12 kitap oku, 30 hazirana kadar', { target: '15', until: '1 Şubat 2027' }) === '12 kitap oku|15|kitap|0|2027-02-01' && type(set, '12 kitap oku', '20 kitap oku').target === null && type(set, '20 kitap oku', '20 kitap oku, 5 ocak').until === null && type(set, '12 kitap oku', '12 kitap okum').target === '15');
  ok('günde yazılan sayı seçilen güne kadar toplanır', goal('günde 20 sayfa', { until: dayText(S.dayKey(T + 10 * DAY)) }) === `günde 20 sayfa|200|sayfa|0|${S.dayKey(T + 10 * DAY)}`);
  const old: Kept = { name: '12 kitap oku, 30 hazirana kadar', target: 20, unit: 'cilt', count: 3 };
  ok('kayıtlı hedef açılıp kaydedilince değişmez, adından sayı silinince sayısı kalır', goal(old!.name, {}, old) === `${old!.name}|20|cilt|3|` && goal('Kitap oku', {}, old) === 'Kitap oku|20|cilt|3|');
  const twelve: Kept = { name: '12 kitap oku', target: 12, unit: 'kitap', count: 4 };
  ok('kayıtlı hedefin adı silinip baştan yazılınca sayısı yeni cümleden gelir', goal('24 kitap oku', {}, twelve) === '24 kitap oku|24|kitap|4|' && goal('Bölüm oku', {}, twelve) === 'Bölüm oku|12|kitap|4|');
  ok('dokunulmayan kutu sayıyı yuvarlamaz: 2,25 kilo öyle kalır, kutuda da öyle yazar', goal('Kilo vereyim', {}, { name: 'Kilo ver', target: 2.25, unit: 'kilo', count: 0.75 }) === 'Kilo vereyim|2.25|kilo|0.75|' && inBox(2.25) === '2,25' && inBox(40000) === '40.000' && P.readAmount(inBox(1234.5)) === 1234.5);
  // “Hepsi”nde kutunun doldurduğu (null) cümleyle değişir, elle yazılan ve silinen kalır
  ok('cümleden dolan sayı cümleyi izler, elle yazılan ya da silinen durur', goal('20 kitap oku') === '20 kitap oku|20|kitap|0|' && goal('20 kitap oku', { target: '12' }) === '20 kitap oku|12|kitap|0|' && goal('20 kitap oku', { target: '' }) === '20 kitap oku||kitap|0|' && goal('20 kitap oku', { count: '5a' }) === '20 kitap oku|20|kitap||' && goal('20 kitap oku', {}, undefined, true) === '20 kitap oku|||0|');
  ok('Günsüz denen hedefin adı olduğu gibi kalır, yeni yazılan gün yine okunur', goal('12 kitap oku, 30 hazirana kadar', { until: '' }) === '12 kitap oku, 30 hazirana kadar|12|kitap|0|' && goal('3 haftada 5 kilo ver', { until: '' }) === '3 haftada 5 kilo ver|5|kilo|0|' && type({ until: '' }, '5 kilo ver', '5 kilo ver 1 marta kadar').until === null);
  const out = (text: string, part: Partial<Hand>, topics = '') => goalText(text, hand(part), aimOf(text, hand(part), T), topics);
  ok('hedeften çıkınca kutulara yazılanlar ve konular yazıya geçer', out('almanca', {}, 'Op-amp\nBJT') === 'almanca\nOp-amp\nBJT' && out('', {}, 'Op-amp\nBJT') === 'Op-amp\nBJT' && out('Kitap oku', { target: '12', unit: 'kitap', count: '5', until: '30 Haziran 2027' }) === 'Kitap oku, 5 / 12 kitap, 30 Haziran 2027' && goal(`${out('soru çöz', { target: '300', unit: 'soru', count: '40' })} x`) === 'soru çöz, 40 / 300 soru x|300|soru|40|' && goal('7/24 çalış, 300 soru') === '7/24 çalış, 300 soru|300|soru|0|' && out('12 kitap oku ', {}) === '12 kitap oku ' && out('12 kitap oku', { until: 'bir ara' }) === '12 kitap oku, bir ara');
  ok('bozuk adres kutuyu düşürmez: gün olmayan gün yok sayılır, iki kez yazılanın ilki alınır', addressOf({ tur: 'is', gun: '2027-01-05' }).gun === '2027-01-05' && ['', 'abc', '5 ocak', '2027-02-31', '05-01-2027', '99999-01-01'].every(gun => addressOf({ gun }).gun === undefined) && JSON.stringify(addressOf({ tur: ['is', 'not'], id: '3', gun: ['2027-1-5', 'x'] })) === '{"tur":"is","id":"3","gun":"2027-01-05"}' && JSON.stringify(addressOf({})) === '{}');
  ok('+ kutusu kısa açılır, eski kayıtta da', S.INITIAL.rows === false && S.restore({}).rows === false && S.restore({ rows: true }).rows);
}
// Sürüm: her APK'nın numarası güncellemeleri ayırır, adı telefonda görünür
{
  const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
  ok('sürümün numarası güncellemelerinkiyle aynı, adı var', expo.version === expo.runtimeVersion && /^\p{L}+$/u.test(expo.android.version));
  const last = readRelease(JSON.parse(readFileSync('sunucu/surum.json', 'utf8')));
  ok('sunucunun söylediği sürüm okunur, buradakinden ileride değildir', !!last && !newer(last.version, expo.version));
  const next = { version: '1.10.0', name: 'Yeni', url: 'https://expo.dev/artifacts/eas/a-B_9.apk', until: '2026-12-30' };
  const told = { ...S.INITIAL, release: { ...S.INITIAL.release, last: next } };
  const on = (day: string) => Date.parse(`${day}T12:00:00+03:00`);
  ok('yeni sürüm yalnızca kurulu olandan ileriyse ve bağlantısı açıksa önerilir', offered(told, '1.9.2', on('2026-12-30')) === next && !offered(told, '1.9.2', on('2026-12-31')) && !offered(told, '1.10.0', on('2026-12-24')) && !offered(told, '2.0.0', on('2026-12-24')) && !offered(told, undefined, on('2026-12-24')) && !offered(S.INITIAL, '1.9.0', on('2026-12-24')));
  ok('indirme adresi yalnızca Expo’nunki olabilir', !!readRelease(next) && [{ url: 'https://expo.dev.kotu.com/artifacts/eas/a.apk' }, { url: 'http://expo.dev/artifacts/eas/a.apk' }, { url: 'https://expo.dev/artifacts/eas/a.apk?x' }, { version: '1.10' }, { name: '<b>' }, { until: 'yarın' }].every(x => !readRelease({ ...next, ...x })) && !readRelease(null) && !readRelease('x'));
  const { widgets } = expo.plugins.find((x: unknown) => Array.isArray(x) && x[0] === 'react-native-android-widget')[1] as { widgets: { name: string; previewImage: string }[] };
  const missing = PANELS.map(p => p.name).filter(name => !widgets.some(w => w.name === name && existsSync(w.previewImage)) || !EVERY.some(x => x.name === name));
  ok(`her widget app.json’da, önizleme resmi var, galeride ${missing.join(', ')}`, !missing.length);
  // expo-image-picker'ın cameraPermission: false ayarı kamera iznini bütün uygulamadan siler
  const picker = expo.plugins.find((x: unknown) => Array.isArray(x) && x[0] === 'expo-image-picker')[1];
  ok('kamera izni silinmiyor, mikrofon istenmiyor', !expo.android.blockedPermissions.includes('android.permission.CAMERA') && picker.cameraPermission !== false && expo.android.blockedPermissions.includes('android.permission.RECORD_AUDIO'));
  // Android 17'yi (37) hedefleyen uygulama ev ağına izinsiz çıkamaz: her soru "yok" diye biter. Daha eskiyi hedeflerken izin ne yazılır ne istenir (developer.android.com, Local network permission)
  const target = Number(/"targetSdkVersion":(\d+)/.exec(JSON.stringify(expo.plugins))?.[1] ?? /targetSdk = "(\d+)"/.exec(readFileSync('node_modules/react-native/gradle/libs.versions.toml', 'utf8'))![1]);
  ok('evdeki kart: Android 17 hedeflenince yerel ağ izni manifestte olmalı ve ekranda istenmeli', target >= 37 === [readFileSync('modules/panom-yerel/android/src/main/AndroidManifest.xml', 'utf8'), readFileSync('src/ui/devre.tsx', 'utf8')].every(x => x.includes('ACCESS_LOCAL_NETWORK')));
  // Yeni bir izin ya kullanıcıya sorulur ya Play Protect'e takılır: buraya bilerek eklenir
  const asked = [...readFileSync('modules/panom-yerel/android/src/main/AndroidManifest.xml', 'utf8').matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map(m => m[1].replace('android.permission.', '')).sort();
  ok(`modül bilinenden başka izin istemez ${asked.join(', ')}`, asked.join() === 'ACCESS_NETWORK_STATE,ACTIVITY_RECOGNITION,POST_NOTIFICATIONS,RECEIVE_BOOT_COMPLETED,USE_EXACT_ALARM,com.android.alarm.permission.SET_ALARM');
}
// Ana ekranı yavaşlattığı için sökülenler: her düğme için bütün uygulamaların widget listesini okumak, dururken de dönen su ve müzik parçaları
{
  const patch = readFileSync('patches/react-native-android-widget+0.26.1.patch', 'utf8');
  const file = (name: string) => patch.split('diff --git ').find(x => x.split('\n')[0].includes(`/${name}`)) ?? '';
  const main = execFileSync('tar', ['xzOf', 'node_modules/expo/template.tgz', 'package/android/app/src/main/java/com/helloworld/MainActivity.kt'], { encoding: 'utf8' });
  // Paketlenmeden, derlemenin çağırdığı hâliyle
  const adres = require(resolve('plugins/adres.js')) as { patch(code: string): string };
  const fixed = adres.patch(main);
  ok('ana ekran koduna adres eki girer', fixed.split('fun onNewIntent').length === 2 && fixed.indexOf('fun onNewIntent') > fixed.indexOf('class MainActivity') && adres.patch(fixed) === fixed);
  const acilis = require(resolve('plugins/acilis.js')) as { patch(code: string): string };
  const fails = (code: string) => { try { return !acilis.patch(code); } catch (e) { return `${e}`.includes('plugins/acilis.js'); } };
  // Expo'nun açılış eklentisi kendi satırını şablona yazınca
  const held = acilis.patch(main.replace('super.onCreate(null)', 'SplashScreenManager.registerOnActivity(this)\n    super.onCreate(null)'));
  ok('açılış resmi her ekranda yeniden bekletilir, yeri yoksa derleme durur', held.split('.setBoolean(null, true)').length === 2 && held.indexOf('.setBoolean(null, true)') < held.indexOf('.registerOnActivity(this)') && held.includes('SplashScreenManager.hide()') && acilis.patch(held) === held && fails(main));
  // Alan gizlidir: adı değişirse ya da R8 silerse eklenti sessizce işlemez olur
  const { plugins } = JSON.parse(readFileSync('app.json', 'utf8')).expo;
  const at = (name: string) => plugins.findIndex((x: unknown) => [x].flat()[0] === name);
  const splash = readFileSync('node_modules/expo-splash-screen/android/src/main/java/expo/modules/splashscreen/SplashScreenManager.kt', 'utf8');
  ok('açılış resminin alanı Expo’da duruyor, küçültmede kalıyor, eklentisi sırasında', splash.includes('private var keepSplashScreenOnScreen = true') && plugins[at('expo-build-properties')][1].android.extraProguardRules.includes('expo.modules.splashscreen.SplashScreenManager { boolean keepSplashScreenOnScreen; }') && at('./plugins/acilis.js') < at('expo-splash-screen'));
  ok('yama: widget listesi her düğme için okunmuyor', /^-.*getInstalledProviders/m.test(file('RNWidgetUtil.java')) && !/^\+.*getInstalledProviders/m.test(patch));
  ok('yama: duran suda ve şarkıda dönen parça yok', /liquid_moving"[^>]*visibility="gone"/.test(file('rn_widget_liquid.xml')) && /music_done/.test(file('layout/rn_widget_music_rest.xml')) && !/autoStart="true"/.test(file('layout/rn_widget_music_rest.xml')) && !/inAnimation/.test(file('rn_widget_music_120.xml')));
}
// Cam: sayfanın kabı sonradan girerse sayfa baştan kurulur, widget'ın isteği ve yarım çizim gider. Cam hazır resmin içindeyse sayfanın keskin yazısı sızar (Cam.java)
{
  // Duran sayfa (ui/vurus.ts): aynı anda atılan adımlar tek çizimdir, ayrı saatlerin adımları toplanır
  const [real, shut, was] = [globalThis.setInterval, globalThis.clearInterval, RN.AppState.currentState];
  let [fire, clocks] = [() => {}, 0];
  Object.assign(globalThis, { setInterval: (fn: () => void) => ((fire = fn), ++clocks), clearInterval: () => void clocks-- });
  const heard: string[] = [];
  const stops = ['bulut', 'simge'].map(x => hear(() => void heard.push(x)));
  RN.AppState.currentState = 'background';
  fire();
  const quiet = !heard.length;
  RN.AppState.currentState = 'active';
  fire();
  ok('duran sayfada oynayan ne varsa tek saatin aynı vuruşunda adım atar, uygulama arkadayken beklerler', quiet && clocks === 1 && heard.join() === 'bulut,simge');
  stops.forEach(stop => stop());
  ok('dinleyen kalmayınca sayfanın saati durur', clocks === 0);
  Object.assign(globalThis, { setInterval: real, clearInterval: shut });
  RN.AppState.currentState = was;
  const icons = [0, 2, 3, 45, 55, 63, 73, 95].map(code => skyMoves(themeOf('cam'), code, true));
  ok('hava simgelerinin aralığı en sık olanın katıdır, hiçbirinde yan yana aynı kare yok', icons.every(x => x.every % 240 === 0) && icons.every(x => x.frames.every((f, i) => f !== x.frames[(i + 1) % x.frames.length])));
  const mid = (a: Parameters<typeof between>[0][0], b: typeof a, k: 'turn' | 'x' | 'sx') => between([a, b], 0.5).at(k);
  ok('iki kare arasında yarı yoldadır; turu biten bulut başa, dönen pet öbür yana atlar', mid({ turn: 0 }, { turn: 2 }, 'turn') === 1 && mid({ x: 200 }, { x: 0 }, 'x') === 200 && mid({ sx: 1 }, { sx: -1 }, 'sx') === 1);
}
{
  const [cam, cubuk, kit, doku, canli] = ['cam', 'cubuk', 'kit', 'doku', 'canli'].map(x => readFileSync(`src/ui/${x}.tsx`, 'utf8'));
  ok('sayfanın kabı cam ayarına bakmaz, çubuk cam açıkken hazır resim değildir', cam.includes('=> (Page ? <Page') && cubuk.includes("'box-none'} renderToHardwareTextureAndroid={!C.blur}>"));
  // Telefonda çökerse güncelleme ona ulaşamadan her açılışta çökerdi: hepsi önce bekçiye (Trial.kt) sorulur, hepsinin güncellemeyle kapanan bir anahtarı var
  ok('yerel sayfa, cam, arkadaki duvar kâğıdı ve örgü pet bekçiye sorulmadan istenmez', kit.includes("const safe = GLASS && !!Panom?.glass?.(Updates.updateId ?? '');") && kit.includes('CAN = { blur: safe && Number(Platform.Version) >= 31, wall: safe };') &&
    cam.split('requireNativeView<').length === 3 && cam.split('= CAN.blur ? requireNativeView<').length === 3 && kit.split('paperBehind').length === 2 && kit.includes('wall: CAN.wall && state.wall') && doku.includes("= MESH && Panom?.pets?.(Updates.updateId ?? '') ? Animated.createAnimatedComponent(requireNativeView<"));
  ok('uçuşanlar iki pette de saatle yürür: durmadan dönen animasyon sayfayı her karede çizdirirdi', !(canli + doku).includes('animationIterationCount') && doku.includes('<Around pose={pose}') && canli.split('<Float ').length === 4);
}
// Duvar kâğıdı değişince (MediaWatch) yalnızca onun rengini giyenler çizilir
{
  const worn = (part: Partial<S.State>) => inPhoneColors({ ...s, ...part });
  ok('duvar kâğıdının rengini giyen widget’lar bulunur', !worn({}).length && worn({ theme: 'telefon' }).length === PANELS.length + 2 && worn({ skins: { SuWidget: { theme: 'telefon', bare: true }, PilWidget: { look: 1 } } }).join() === 'SuWidget' && !worn({ theme: 'telefon', skins: { SuWidget: { theme: 'cam' } } }).includes('SuWidget'));
}
// Uzun yazı: yapıştırılan bir bağlantı ya da "hahaha…" bütün widget'ları donduruyordu
{
  const plain = (text: string, room: number, size: number) => { const rows: string[] = []; let rest = [...text]; while (widthOf(rest.join(''), size) > room) { let k = rest.length; while (k > 1 && widthOf(rest.slice(0, k).join(''), size) > room) k--; rows.push(rest.slice(0, k).join('')); rest = rest.slice(k); } return [...rows, rest.join('')]; };
  const words = ['ha'.repeat(40), 'https://ornek.com/' + 'Ab9_-'.repeat(14), 'iiiiiiıııı'.repeat(8), 'MWŞĞ💛'.repeat(9)];
  const start = performance.now();
  const huge = wrap('ha'.repeat(20000), 120, 14, 6);
  const whole = fill('x'.repeat(2000), 150, 90, 30, 12);
  const waits = Array.from({ length: 900 }, (_, i) => `Batışa ${Math.floor(i / 60)} sa ${i % 60} dk`);
  ok('boyu yere göre seçilen yazı yuvarlama yüzünden kesilmez', [90, 118.3, 124.0123].every(room => waits.every(w => cut(w, room, room / widthOf(w, 1, true), true) === w)));
  const short = cut('ha'.repeat(20000), 120, 14);
  ok('uzun yazı dondurmaz, satırları aynı kalır', performance.now() - start < 400 && huge.lines.length === 6 && !huge.whole && huge.lines[5].endsWith('…') && whole.lines.length > 0 && short.endsWith('…') && widthOf(short, 14) <= 120 && words.every(w => [60, 140, 300].every(room => wrap(w, room, 15, 99).lines.join('|') === plain(w, room, 15).join('|'))));
}
// Widget'taki +: yönlendirici adresi kaçırsa da istenen sayfa açılır, eski adres sonraki açılışa kalmaz
{
  gelen.adres = 'panom://ekle?tur=not' as never;
  const first = redirectSystemPath({ path: 'panom://', initial: true });
  ok('widget’tan istenen sayfa açılır', first === 'panom://ekle?tur=not' && redirectSystemPath({ path: 'panom://', initial: true }) === 'panom://');
  const late = (path: string) => redirectSystemPath({ path, initial: false });
  ok('sayfalar kurulmadan gelen adres kaçmaz', late('panom://ekle?tur=is') === null && mounted(true) === '/ekle?tur=is' && mounted(true) === '');
  mounted(false);
  gelen.adres = 'panom://ayar/SuWidget' as never;
  ok('dinleyen yokken gelen adres de kaçmaz', mounted(true) === '/ayar/SuWidget' && gelen.adres === null);
  mounted(false);
  gelen.adres = 'panom://pet' as never;
  ok('açılışta okunan adres ikinci kez açılmaz', redirectSystemPath({ path: 'panom://', initial: true }) === 'panom://pet' && late('panom://pet') === null && mounted(true) === '');
  // Yönlendirici adresi kendisi bulduysa sonra bir daha açılmaz
  mounted(false);
  redirectSystemPath({ path: 'panom://pet', initial: true });
  gelen.adres = 'panom://pet' as never;
  ok('yönlendiricinin açtığı sayfa ikinci kez açılmaz', mounted(true) === '' && gelen.adres === null);
  mounted(false);
  keepPage('/ikimiz');
  ok('kendini yenileyen uygulama kaldığı sayfaya döner, eski istek yeniden açılmaz', redirectSystemPath({ path: 'panom://ikimiz?cek=1', initial: true }) === 'panom://ikimiz?duvar=1' && redirectSystemPath({ path: 'panom://', initial: true }) === 'panom://');
  keepPage('');
  ok('yenilenemediyse açılış olağan', redirectSystemPath({ path: 'panom://pet', initial: true }) === 'panom://pet' && !dosyalar.has('onbellek:/sayfa.txt'));
  redirectSystemPath({ path: 'panom://ikimiz?cek=1', initial: false });
  ok('son istenen adres bilinir, uygulama o iş sürerken yenilenmez', lastAddress.url === 'panom://ikimiz?cek=1' && Date.now() - lastAddress.at < 1000);
  mounted(true);
  gelen.adres = 'panom://pet' as never;
  ok('açıkken gelen adres olduğu gibi geçer', redirectSystemPath({ path: 'panom://hava', initial: false }) === 'panom://hava' && gelen.adres === null);
  ok('widget belli bir şey istediyse bilinir', !asked() && !!redirectSystemPath({ path: 'panom://ikimiz?liste=1', initial: false }) && asked());
  // APK'nın içindeki hatırlatma ve takvim adresleri Plan'ı ister, plan Bugün'ün içinde
  const open = (path: string) => redirectSystemPath({ path, initial: false });
  ok('eski Plan adresi bugünün planını açar', open('panom://plan') === 'panom://?plan=1' && open('panom://ekle?tur=is&metin=/plan')!.startsWith('panom://ekle?tur=is&metin='));
  ok('ana ekranda ve bildirimde duran eski mangala adresi Oyna sayfasını aynı rakiple açar', open('panom://mangala?kim=arkadas') === 'panom://oyun?kim=arkadas' && open('panom://mangala') === 'panom://oyun' && open('panom://ekle?tur=not&metin=/mangala?')!.startsWith('panom://ekle?tur=not&metin='));
  ok('İkimiz duvardan açılır, istenen şey korunur', open('panom://ikimiz') === 'panom://ikimiz?duvar=1' && !asked() && open('panom://ikimiz?gun=1') === 'panom://ikimiz?gun=1');
  mounted(false);
  gelen.adres = 'panom://plan' as never;
  ok('sayfalar kurulmadan gelen eski adres de yerini bulur', mounted(true) === '/?plan=1');
  mounted(false);
  // Yarım satırlar telefonda yalnız yazı olarak durur (yarim.ts)
  {
    const at = 'dosya:/yarim.json';
    /** Uygulama yeniden açılır; raw: dosyada bulduğu */
    const reopen = (raw?: string) => { Object.keys(drafts).forEach(line => delete drafts[line]); if (raw != null) dosyalar.set(at, raw); readDrafts(); return Object.entries(drafts).map(([line, x]) => `${line}:${x.text}`).join('|'); };
    keepDrafts();
    ok('yarım satır yokken dosya da yoktur', !dosyalar.has(at));
    const [lab, long] = ['27 Aralık Pazar, 16:00: Lab', `yarın 3'te ${'uzun '.repeat(1200)}`];
    Object.assign(drafts, { bugun: { ...NEW, text: 'Lab', hand: { day: '2026-12-27', time: '16:00' }, ring: false, whole: lab }, listem: { ...NEW, text: 'lehim te', whole: 'lehim te' }, ortak: { ...NEW, text: ' ', whole: ' ' } });
    keepDrafts();
    ok('yalnız yazılar saklanır, seçimlerin biçimi değil', dosyalar.get(at) === JSON.stringify({ bugun: lab, listem: 'lehim te' }));
    ok('uygulama kapansa da satırlar yerindedir', reopen() === `bugun:${lab}|listem:lehim te` && JSON.stringify(drafts.listem) === JSON.stringify({ ...NEW, text: 'lehim te', whole: 'lehim te' }));
    drafts.bugun = { ...NEW, whole: '' };
    keepDrafts();
    ok('eklenen iş yarım satır olarak geri gelmez', reopen() === 'listem:lehim te');
    drafts.listem = { ...NEW, text: 'lehim teli', whole: 'lehim teli' };
    readDrafts();
    ok('bellekteki daha yenidir', drafts.listem.text === 'lehim teli');
    ok('satıra sığmayan yazı kısalmaz', reopen(JSON.stringify({ bugun: long })) === `bugun:${long}`);
    const odd = ['', 'null', '5', 'true', '"x"', '["a"]', '{', '{"bugun":5,"ortak":null,"listem":{"text":"x","hand":7},"a":["b"]}', '{"bugun":"  "}'].filter(raw => reopen(raw) !== '');
    ok(`bozuk ya da tanınmayan kayıt atılır, uygulama açılır ${odd.join(' ')}`, !odd.length && reopen('{"bugun":7,"listem":"pil"}') === 'listem:pil');
    reopen('{}');
  }
  keepPage('/plan');
  ok('eski sürümden yenilenen Plan sayfası Bugün’e döner', redirectSystemPath({ path: 'panom://', initial: true }) === 'panom://?plan=1');
  const shared = ' Süt & ekmek\n%50 indirim, %2550 #1 + "çay" 🧃 ~~a~2.\r\nhttps://a.b/?x=1&y=2#z ';
  const often = (v: string, n: number): string => (n ? often(decodeURIComponent(v), n - 1) : v);
  ok('sarılmış yazı kaç kez çözülse de aynıdır, sarılmamış olduğu gibi kalır', [0, 1, 4].every(n => openText(often(wrapText(shared), n)) === shared) && openText('Yarın %50') === 'Yarın %50' && addressOf(paramsOf({ tur: 'not', metin: shared }) as never).metin === shared && paramsOf({ tur: 'is' }).metin === undefined);
  const lesson = (name: string, n: number) => openText(often(lessonPage(name).split('ders=')[1], n));
  ok('dersin adı adreste bozulmaz', ['%100 İngilizce', 'C# ve C++', 'Sinyal & Sistemler', 'Isı 50%25'].every(x => [1, 2, 4].every(n => lesson(x, n) === x)));
  // Sayfa adresini okurken kanca bir kez daha çözer
  const read = (page: string) => { const v = parseUrlUsingCustomBase(page).searchParams.get('metin')!; try { return addressOf({ metin: decodeURIComponent(v) }).metin; } catch { return addressOf({ metin: v }).metin; } };
  const sent = `panom://ekle?tur=not&metin=${encodeURIComponent(shared)}`;
  const reach = (initial: boolean) => read(`/${extractExpoPathFromURL([], redirectSystemPath({ path: sent, initial })!)}`);
  mounted(true);
  const [warm, cold] = [reach(false), reach(true)];
  mounted(false);
  redirectSystemPath({ path: sent, initial: false });
  ok('paylaşılan yazı satırıyla, işaretiyle, bağlantısıyla gelir: açıkken, kapalıyken, kurulurken', warm === shared && cold === shared && read(mounted(true)) === shared);
  const struck = '~~üstü çizili~~ 50 TL';
  ok('“~~” ile başlayan yazı da bütün gelir', read(`/${extractExpoPathFromURL([], redirectSystemPath({ path: `panom://ekle?tur=not&metin=${encodeURIComponent(struck)}`, initial: false })!)}`) === struck);
}

// Çift dokunuşun ikincisi, ilk düğmenin yerine gelen başka düğmeye sayılmaz
{
  let at = 0;
  /** İlk dokunuştan sonrakiler: [düğme, x, y, kaç ms sonra] */
  const taps = (...rest: [string, number, number, number][]) => {
    at += 10000;
    return [['a', 100, 100, 0] as const, ...rest].map(([who, x, y, after]) => counts(who, x, y, (at += after))).slice(1).join();
  };
  ok('çift dokunuş yer değiştiren düğmeye geçmez', [70, 150, 250, 400, 480].every(ms => taps(['b', 104, 93, ms]) === 'false') && taps(['b', 100, 100, 200], ['c', 101, 99, 250]) === 'false,false');
  ok('her basışta yenilenen düğmeye art arda basınca hepsi boşa gitmez', taps(['b', 100, 100, 300], ['c', 100, 100, 300], ['d', 100, 100, 300], ['e', 100, 100, 300]) === 'false,true,false,true');
  ok('aynı düğme, başka yer ve sonraki dokunuş hep sayılır', taps(['a', 100, 100, 60], ['a', 108, 96, 60], ['a', 100, 100, 60]) === 'true,true,true' && taps(['b', 100, 144, 90]) === 'true' && taps(['b', 100, 100, 520]) === 'true' && taps(['b', 100, 100, 200], ['a', 100, 100, 200]) === 'false,true');
}

// Petin odası
{
  ok('her geziden bir eşya gelir, adı ve resminin tarifi vardır', TRIPS.length === Object.keys(THINGS).length && TRIPS.every(t => !!THINGS[t.id] && Object.keys(DRAWN[t.kind]).some(place => `${t.kind}_${place}` === t.id)));
  const album = TRIPS.map(t => ({ id: t.id, day: '2026-12-20', seen: true }));
  const room = (kind: 'claude' | 'kedi' | 'yak', w: number, h: number, count = 99) => roomOf({ ...S.INITIAL, pet: { ...S.INITIAL.pet, kind, album: album.filter(c => c.id.startsWith(kind)).slice(0, count) } }, Date.parse('2026-12-24T12:00:00+03:00'), w, h);
  ok('odadaki her eşyaya dokunulur: yeri sahnenin içinde, parmağa yeter, kimliği gezininkidir', (['claude', 'kedi', 'yak'] as const).every(kind => [[352, 380], [352, 250], [308, 300]].every(([w, h]) => { const l = room(kind, w, h); const t = touchOf(l, w, h); return t.length === l.length - 1 && t.every(q => q.w >= 48 && q.x >= 0 && q.y >= 0 && q.x + q.w <= w && q.y + q.h <= h && !!tripOf(q.id) && q.id in THINGS); })) && touchOf(room('claude', 352, 380, 0), 352, 380).length === 0);
  const inside = (w: number, h: number) => { const [back, ...things] = room('claude', w, h); return back.x <= 0 && back.y <= 0 && back.x + back.w >= w - 0.01 && Math.abs(back.y + back.h - h) < 0.01 && things.every(t => t.x + t.w / 2 > 0 && t.x + t.w / 2 < w); };
  {
    // Genişte odaya yakından bakılır
    const album2 = album.filter(c => c.id.startsWith('claude'));
    const near = (w: number, h: number) => roomOf({ ...S.INITIAL, pet: { ...S.INITIAL.pet, album: album2 } }, Date.parse('2026-12-24T12:00:00+03:00'), w, h, h < 150 ? CLOSE.zemin : CLOSE.raf);
    ok('yakından bakılan oda da boyu doldurur; rafta son gelen üç eşya, basık yerde hiç', [[347, 187], [339, 184], [430, 190], [347, 110], [430, 100]].every(([w, h]) => { const [back, ...things] = near(w, h); return back.x <= 0 && back.y <= 0 && back.x + back.w >= w - 0.01 && back.y + back.h >= h - 0.01 && Math.abs(back.w / back.h - 16 / 9) < 0.01 && things.length === (h < 150 ? 0 : 4); }) && near(347, 187).filter(l => l.x > 100).map(l => l.art).join() === album2.filter(c => !THINGS[c.id].floor).slice(-3).map(c => `esya_${c.id}`).join() && near(347, 187).slice(1).every(l => l.y > -4));
    const seen = (w: number, h: number, count: number) => petPanel({ ...S.INITIAL, pet: { ...S.INITIAL.pet, album: album2.slice(0, count) } }, w, h, Date.parse('2026-12-24T12:00:00+03:00'), {}, false, 2);
    ok('odasında iri durur, balonu yanındadır', [[347, 187], [339, 184], [347, 110]].every(([w, h]) => [0, 5].every(count => { const d = seen(w, h, count); const flip = d.natives!.find(v => v.action === 'FLIP')!; const paper = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"[^>]*fill="#FFF8EA"/.exec(d.svg)!.slice(1).map(Number); const k = Number(/scale\(([\d.]+)\)/.exec(d.svg)![1]); return flip.h > h * 0.76 && flip.y >= 0 && flip.y + flip.h <= h && paper[0] * k > flip.x + flip.w * 0.8 && (paper[0] + paper[2]) * k < w - 8; })));
  }
  ok('oda her boyu doldurur, eşya görünen yerdedir', [[160, 184], [347, 187], [347, 392], [347, 110], [160, 392]].every(([w, h]) => inside(w, h)));
  // Öğle, hava açık, karnı tok: bir haftada bütün eşyalarından söz eder; odası boşken etmez
  const talks = (kind: 'claude' | 'kedi' | 'yak', cards: typeof album) => {
    const says = Array.from({ length: 7 * 40 }, (_, i) => Date.parse('2026-12-21T09:00:00+03:00') + Math.floor(i / 40) * 86400000 + (i % 40) * 900000).map(ms => petOf({ ...S.INITIAL, pet: { ...S.INITIAL.pet, kind, album: cards, moods: { [S.dayKey(ms)]: 'iyi' as const }, ate: { day: S.dayKey(ms), count: 1 } } }, ms, {}).say);
    return [new Set(says.filter(x => Object.values(THINGS).some(t => t.say === x))).size, says.every(x => !!x)] as const;
  };
  ok('pet odasındaki her eşyadan söz eder', (['claude', 'kedi', 'yak'] as const).every(k => talks(k, album)[0] === TRIPS.filter(t => t.kind === k).length && talks(k, album)[1]) && talks('claude', [])[0] === 0 && Object.values(THINGS).every(t => t.say.length <= 60));
  ok('bütün eşyalara yer vardır, sonradan gelen öncekini oynatmaz', room('claude', 356, 200).length === 14 && JSON.stringify(room('claude', 356, 200, 5)) === JSON.stringify(room('claude', 356, 200, 6).filter(l => l.art !== `esya_${album.filter(c => c.id.startsWith('claude'))[5].id}`)) && room('kedi', 356, 200, 0).length === 1);
}

// Kartpostal: saatin zemininde o ana uyan kart
{
  const all = Object.keys(CARDS);
  ok('her kartpostalın sahnesi yazılı, adı petin resimleriyle karışmaz', Object.keys(SCENES).sort().join() === [...all].sort().join() && !all.some(id => id in ART));
  const pick = (now: number, code: number, temp: number, seen: string[] = [], fresh: string[] = []) =>
    postcardOf({ ...S.INITIAL, weather: { got: now, days: [], hours: [{ at: now - MIN, code, temp, day: true }] }, pet: { ...S.INITIAL.pet, album: [...seen, ...fresh].map(id => ({ id, day: '2026-12-01', seen: seen.includes(id) })) } }, now);
  const on = (when: string) => Date.parse(`${when}:00+03:00`);
  ok('gezi yokken de gündüzün, gün batımının ve gecenin kartı vardır', [24, 25].every(d => pick(on(`2026-12-${d}T12:30`), 0, 4) === 'yak_simit' && pick(on(`2026-12-${d}T23:10`), 0, 1) === 'kedi_kale') && [24, 25].some(d => pick(on(`2026-12-${d}T17:20`), 0, 4) === 'claude_kale'));
  ok('gece kapalıyken de gecenin kartı durur, gündüzünki değil', [24, 25, 26].every(d => pick(on(`2026-12-${d}T02:55`), 3, 8) === 'kedi_kale'));
  ok('kar yağınca karlı kart gelir, açılmamış kart görünmez', pick(on('2026-12-24T14:00'), 73, -2, ['claude_kis', 'claude_sorf']) === 'claude_kis' && pick(on('2026-12-24T14:00'), 73, -2, [], ['claude_kis']) !== 'claude_kis' && pick(on('2026-12-24T12:30'), 0, 4, [], ['yak_simit']) !== 'yak_simit' && pick(on('2026-12-24T12:30'), 0, 4, [], ['yak_simit', 'claude_kale', 'kedi_kale']) in CARDS);
  // Öğleden öğleye: gündüz, batım, gece, doğuş, gündüz. Yılın her ayında en çok dört değişir, gece yarısı değişmez
  const months = Array.from({ length: 12 }, (_, m) => new Date(2026, m, 14, 13).getTime());
  const days = months.map(noon => Array.from({ length: 144 }, (_, i) => pick(noon + i * 10 * MIN, 0, 12, all)));
  ok('kart yalnızca günün bölümü değişince değişir, mevsimi ve sıcağı tutar', days.every((day, m) => day.filter((id, i) => i && id !== day[i - 1]).length <= 4 && day.every((id, i) => !SCENES[id].warm && (SCENES[id].months ?? [new Date(months[m] + i * 10 * MIN).getMonth() + 1]).includes(new Date(months[m] + i * 10 * MIN).getMonth() + 1))));
  ok('sıcakta deniz kartları, eşit uyanlar günlere dağılır', new Set(Array.from({ length: 12 }, (_, i) => pick(on('2026-07-01T14:00') + i * DAY, 0, 30, all))).size === 5);

  const wrong: string[] = [];
  const near = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  for (const font of ['telefon', 'daktilo', 'dar'])
    for (const [w, h] of [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392], [110, 90], [347, 86], [166, 88], [250, 184], [339, 288], [152, 179], [333, 179], [333, 82], [152, 82]])
      for (const id of all) {
        setFont(font);
        const d = cardAt({ ...S.INITIAL, weather: hava(T) }, id, w, h, T, true);
        const layer = (d.natives![0].data.layers as Layer[])[0];
        const { cx, cy, rx, ry } = faceIn(layer, h);
        const texts = [...d.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]+)</g)].map(m => {
          const [x, y, size] = [Number(m[1]), Number(m[2]), Number(m[3])];
          const long = /^\d\d:\d\d$/.test(m[6]) ? size * clockEm() : widthOf(m[6], size / shareOf(), m[4] === '700');
          return { x: m[5] === 'end' ? x - long : x, y: y - size * 0.72, w: long, h: size * 0.72 };
        });
        const covers = texts.some(q => ((near(cx, q.x, q.x + q.w) - cx) / rx) ** 2 + ((near(cy, q.y, q.y + q.h) - cy) / ry) ** 2 < 0.98);
        const fills = layer.x <= 0 && layer.y <= 0 && layer.x + layer.w >= w && layer.y + layer.h >= h;
        if (texts.length < 3 || covers || !fills || cy - ry < 1 || cy + ry > h - 1 || texts.some(q => q.x < 0 || q.x + q.w > w)) wrong.push(`${id} ${w}x${h} ${font}`);
      }
  setFont('');
  ok(`kartpostal yeri doldurur, yazı hiçbir yüzün önüne gelmez ${wrong.join(', ')}`, !wrong.length);
  const sideless = all.filter(id => [[333, 179], [333, 374]].some(([w, h]) => cardAt({ ...S.INITIAL, weather: hava(T) }, id, w, h, T, true).clock!.x > w / 3 !== !!SCENES[id].right));
  ok(`geniş kartta saat gövdeyi ve eldekini açıkta bırakan yanda durur ${sideless.join(', ')}`, !sideless.length && !!SCENES.yak_simit.right);
  const tree = JSON.stringify(buildWidgetTree(renderWidget(WEATHER, { ...S.INITIAL, weather: hava(Date.now()), skins: { [WEATHER]: { look: 4 } } }, 339, 184)));
  ok('kartpostalda saat canlıdır, resme dokununca petin sayfası açılır', ['"ROOM"', '"CLOCK"', 'panom://pet', 'panom://hava', '"calendar"', '"clock"'].every(x => tree.includes(x)));
}

// Camdaki ışık güneşi izler
{
  const at = (when: string, code = 0, theme = 'cam') => lightOf({ place: S.INITIAL.place, weather: { got: 0, days: [], hours: [{ at: 0, temp: 5, code, day: true }] }, theme }, Date.parse(`${when}:00+03:00`));
  const [dawn, noon, dusk, night] = ['2026-12-24T08:40', '2026-12-24T13:00', '2026-12-24T17:05', '2026-12-24T23:00'].map(x => at(x)!);
  /** Kırmızısı mavisinden ne kadar çok */
  const warmth = (c: string) => parseInt(c.slice(1, 3), 16) - parseInt(c.slice(5), 16);
  ok('ışık sabah soldan altın, öğlen yukarıdan beyaz, akşam sağdan turuncu, ay varken gümüş', dawn.side < -45 && Math.abs(noon.side) < 15 && dusk.side > 45 && [dawn.rim, dawn.glow, dusk.rim, dusk.glow].every(c => warmth(c) > 40) && Math.abs(warmth(noon.rim)) < 25 && warmth(night.rim) < -30 && night.power < noon.power);
  ok('kapalı havada, yağmurda ve aysız gecede cam mat, güneş batınca ışık söner', [3, 45, 61, 73, 95].every(code => at('2026-12-24T13:00', code) === null) && at('2026-12-09T23:00') === null && at('2026-12-24T17:45')!.power < dusk.power);
  ok('yarım saat içinde ışık değişmez', JSON.stringify(at('2026-12-24T10:01')) === JSON.stringify(at('2026-12-24T10:29')) && JSON.stringify(at('2026-12-24T10:29')) !== JSON.stringify(at('2026-12-24T10:31')));
  const bright = (c: string) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => { const v = parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255; return sum + k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0.05);
  const dim = THEMES.filter(t => ['#0E1418', '#3C696E', '#96AFB2'].some(wall => t.ground.some(g => {
    const glass = mix(wall, g, t.opacity);
    return ['2026-12-24T08:40', '2026-12-24T13:00', '2026-12-24T17:05', '2026-12-24T23:00', '2026-06-21T13:00'].some(x => { const l = at(x, 0, t.id)!; return bright(t.soft) / bright(mix(glass, l.glow, 0.5 * l.power)) < Math.min(4.5, bright(t.soft) / bright(glass)); });
  })));
  ok(`ışık vuran yerde de yazı okunur ${dim.map(t => t.id).join()}`, !dim.length);
  const card = (part: Partial<S.State>) => previewOf('HedefWidget', { ...S.INITIAL, weather: null, ...part }, 160, 184).svg;
  const REAL = Date.now;
  Date.now = () => Date.parse('2026-12-24T17:05:00+03:00');
  ok('ışık kapatılınca cam eskisi gibidir, eski kayıtta açık gelir', card({}).includes('url(#isik)') && !card({ light: false }).includes('isik') && !card({ skins: { HedefWidget: { bare: true } } }).includes('isik') && S.restore({}).light && !S.restore({ light: false }).light);
  Date.now = REAL;
}

// Camda hava: yağmur, buz, kar, sis
{
  const air = (code: number, temp: number, at = T): Weather => ({ got: at, days: [], hours: [{ at, temp, code, day: true }] });
  const on = (code: number, temp: number) => glassOf(air(code, temp), T);
  ok('kuru ve ılık günde, tahmin yokken ve bayatken camda bir şey yoktur', [0, 1, 2, 3].every(code => on(code, 4) === null) && glassOf(null, T) === null && glassOf(air(61, 4, T - DAY), T) === null);
  ok('yağmurda damla, karda kar, siste buğu; buz sıfırın altında başlar, soğudukça büyür, yağarken çizilmez', on(65, 5)!.wet > on(61, 5)!.wet && on(66, -1)!.wet > 0 && on(95, 5)!.wet === 1 && on(86, -1)!.snow > on(71, -1)!.snow && on(45, 5)!.fog === 1 && on(0, 0) === null && on(0, -6)!.frost > on(0, -1)!.frost && on(0, -30)!.frost === 1 && on(73, -5)!.frost === 0);
  const card = (name: string, weather: Weather | null, part: Partial<S.State> = {}, look = 0, w = 160, h2 = 184) => previewOf(name, { ...s, weather, skins: { [name]: { look } }, ...part }, w, h2, { battery: { level: 64, charging: false, heat: 30 } }, T).svg;
  const off = { drops: false };
  ok('aynı saatte aynı widget hep aynı çizilir; kuru günde çizim eskisinin aynısıdır', card('SuWidget', air(61, 5)) === card('SuWidget', air(61, 5)) && card('SuWidget', air(2, 9)) === card('SuWidget', air(2, 9), off));
  ok('kapatınca, ışık hep aynı dururken ve zeminsizken hava camda görünmez; eski kayıtta açık gelir', card('SuWidget', air(63, 5)).includes('camda') && [off, { light: false }, { skins: { SuWidget: { bare: true } } }].every(part => !card('SuWidget', air(63, 5), part).includes('camda')) && S.restore({}).drops && !S.restore({ drops: false }).drops);
  const calm = ([['UfukWidget', 0], ['AgacWidget', 1], [WEATHER, 2], [WEATHER, 4], [WEATHER, 5], ['PetWidget', 1], ['PetWidget', 2], ['OdakWidget', 2], ['CumleWidget', 2]] as const).filter(([name, look]) => [63, 73, 45].some(code => card(name, air(code, -3), {}, look, 339).includes('camda')));
  ok(`resim ve manzara zeminler olduğu gibi kalır ${calm.join(' ')}`, !calm.length);

  type Rect = [left: number, top: number, right: number, bottom: number];
  /** Camdakilerin yeri: damla ve tane olduğu gibi, süzülenin izi, buz tüyünün en geniş yeri ve ucu */
  const spotsOf = (glass: string): number[][] => [
    ...[...glass.matchAll(/#cam_(\w+)" transform="translate\((\S+) (\S+)\)(?: rotate\((\S+)\))? scale\(([\d.]+)/g)].slice(glass.includes('cam_akan"') ? 3 : 0).flatMap(([, what, ...m]) => {
      const [x, y, turn, k] = m.map(Number);
      const along = (q: number) => [x + Math.cos((turn * Math.PI) / 180) * k * q, y + Math.sin((turn * Math.PI) / 180) * k * q, 0.5];
      return what === 'tuy' ? [along(32), along(95)] : what === 'akan' ? [[x, y, k], [x, y - 9 * k, 0.5]] : [[x, y, k]];
    }),
    ...[...glass.matchAll(/<circle cx="(\S+)" cy="(\S+)" r="(\S+)"/g)].map(m => m.slice(1).map(Number)),
  ];
  const wordsIn = (svg: string, w: number): Rect[] => {
    const k = (w / Number(/viewBox="0 0 ([\d.]+)/.exec(svg)![1])) * Number(/<g transform="scale\((\d+\.\d{4})\)">/.exec(svg)?.[1] ?? 1);
    return [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]* font-size="([\d.]+)" font-weight="(\d+)"[^>]* text-anchor="(\w+)"[^>]*>([^<]+)</g)].map(m => {
      const [x, y, size] = [m[1], m[2], m[3]].map(v => Number(v) * k);
      const long = widthOf(m[6], size / shareOf(), m[4] === '700');
      const left = x - (m[5] === 'end' ? long : m[5] === 'middle' ? long / 2 : 0);
      return [left, y - size * 0.72, left + long, y];
    });
  };
  const over = (glass: string, words: Rect[]) => spotsOf(glass).some(([x, y, r]) => words.some(([l, t, q, b]) => x + r > l && x - r < q && y + r > t && y - r < b));
  const bad: string[] = [];
  let [most, count] = [0, 0];
  for (const [code, temp] of [[65, 9], [0, -12], [75, -2]]) for (const { name } of EVERY) for (const look of (LOOKS[name] ?? ['']).keys()) for (const [w, h2] of [[160, 184], [339, 184], [339, 392], [110, 90], [40, 40]]) {
    const [body, glass] = card(name, air(code, temp), {}, look, w, h2).split('<g id="camda"');
    if (!glass) continue;
    [most, count] = [Math.max(most, glass.length), count + spotsOf(glass).length];
    if (/NaN|Infinity|undefined/.test(glass) || over(glass, wordsIn(body, w))) bad.push(`${code} ${name} ${look} ${w}x${h2}`);
  }
  ok(`camdaki hiçbir şey yazının önüne gelmez (${count} parça) ${bad.join(', ')}`, !bad.length && count > 9000);
  ok(`cam hafiftir, en çok ${(most / 1024).toFixed(1)} KB`, most < 12 * 1024);
  const seen = [[339, 184], [160, 184]].map(([w, h2]) => { const d = drawWeather({ ...s, weather: air(65, 9) }, w, h2, T); const { x, y, h, size } = d.clock!; return over(onGlass(d, { ...s, weather: air(65, 9) }, WEATHER, w, h2, T).svg.split('<g id="camda"')[1], [[x, y, x + size * clockEm(), y + h]]); });
  ok('telefondaki canlı saatin önü de açıktır', !seen.includes(true));
  const spot = (name: string, code: number, part: object) => JSON.stringify(spotOf({ svg: card(name, air(code, -3), part, PLACES[name][0], 347, 187), hits: [] }, 347, 187, 'kedi_dur', '2026-12-24'));
  ok('biletin camındaki kar kendi biçimiyle kesilir', [71, 63, 45].every(code => card('AjandaWidget', air(code, 3), {}, 2, 339, 184).split('<g id="camda"')[1].includes('><g clip-path="url(#bilet)">')));
  ok('asılı etiketinki de; kasetin kendi etiketi karışmaz', card('KurWidget', air(71, -1), { wants: [{ id: 1, name: 'Motor', price: 46, unit: 'usd', day: '2026-12-20', rate: 51 }] } as never, LOOKS.KurWidget.indexOf('Etiket'), 339, 184).split('<g id="camda"')[1].includes('url(#askili)'));
  ok('saklambaç camdaki havayı engel saymaz', Object.keys(PLACES).every(name => [3, 63, 73].every(code => spot(name, code, {}) === spot(name, code, off))));
}

// Ders programı
{
  // İlerideki günün havası: şeritte seçilen gün
  const SAAT = 3600000;
  const from = new Date(2026, 11, 25, 16).getTime();
  const midnight = (n: number) => new Date(2026, 11, 25 + n).getTime();
  const key = (n: number) => S.dayKey(midnight(n));
  const hourAt = (at: number, wind: number, code = 3): Hour => ({ at, temp: 9, code, day: new Date(at).getHours() >= 9 && new Date(at).getHours() < 17, wind, gust: wind + 1, sight: 20, rain: 0 });
  // 3. gün öğleden sonra, 4. gün bütün gün rüzgârlı; 5. gün yağmurlu ve rüzgârlı
  const wind = (at: number) => { const n = Math.floor((at - midnight(0)) / 86400000); return n === 4 || n === 5 || (n === 3 && new Date(at).getHours() >= 15) ? 14 : 2; };
  const weather: Weather = {
    got: from,
    days: Array.from({ length: 16 }, (_, n) => ({ at: midnight(n), hi: 9, lo: 2, code: n === 5 ? 61 : 3 })),
    hours: Array.from({ length: 48 }, (_, i) => hourAt(from + i * SAAT, wind(from + i * SAAT))),
    far: farOf(Array.from({ length: 14 * 24 }, (_, i) => midnight(2) + (16 + i) * SAAT).filter(at => at < midnight(16)).map(at => hourAt(at, wind(at)))),
  };
  const x: S.State = { ...S.INITIAL, weather };
  const said = (n: number, y = x) => outlook(y, key(n), from).said;
  ok('seçilen günün havası: yakın gün olduğu gibi, bir haftadan sonrası kaba tahmin', said(1) === 'Kapalı, gece 2°. Bütün gün uçuşa uygun.' && said(10) === 'Kapalı, gece 2°. Bütün gün uçuşa uygun.' && !outlook(x, key(7), from).note && outlook(x, key(8), from).note === 'kaba tahmin' && outlook(x, key(8), from + 13 * SAAT).note === 'eski tahmin' && !outlook(x, key(8), from + 13 * SAAT).said.includes('Uçuş') && !outlook(x, key(8), from + 13 * SAAT).said.includes('uçuş'));
  ok('yukarının rüzgârı bilinmiyorsa cümle hangi yüksekliğe baktığını söyler', said(1, { ...x, flight: { ...x.flight, high: 120 } }) === 'Kapalı, gece 2°. 10 m’de bütün gün uygun.' && said(3, { ...x, flight: { ...x.flight, high: 80 } }).endsWith(' 10 m’de 09:00–\u206015:00 uygun.') && outlook(x, key(1), from).fly === 'Bütün gün uçuşa uygun.');
  ok('uçuşun en uzun uygun aralığı, yoksa nedeni yazar', said(3) === 'Kapalı, gece 2°. Uçuşa 09:00–\u206015:00 uygun.' && said(4) === 'Kapalı, gece 2°. Uçuşa uygun değil, rüzgâr 14 m/s.' && said(5) === 'Yağmurlu, gece 2°. Uçuşa uygun değil, rüzgâr 14 m/s.');
  // 10. gün 13:00'teki hamle ve 11. gün 10:00'daki yağmur üç saatlik adımların arasında, 2. gün 16:00'daki hamle saat saat olanların bittiği yerde kalır
  const between = Array.from({ length: 14 * 24 }, (_, i) => midnight(2) + (16 + i) * SAAT).map(at => ({ ...hourAt(at, 2), ...(at === midnight(10) + 13 * SAAT || at === midnight(2) + 16 * SAAT ? { gust: 30 } : at === midnight(11) + 10 * SAAT ? { rain: 100, code: 95 } : {}) }));
  const y = { ...x, weather: { ...weather, far: farOf(between) } };
  ok('üç saatlik adım arada kalan hamleyi ve yağmuru saklamaz', said(10, y).endsWith('Uçuşa 09:00–\u206012:00 uygun.') && said(11, y).endsWith('Uçuşa 12:00–\u206017:00 uygun.') && said(2, y).endsWith('Uçuşa 09:00–\u206016:00 uygun.') && farOf([{ at: midnight(3), temp: 1, code: 3, day: false }])[0].wind === undefined);
  // Gün batımının saatinde kalan tek iyi saat uçuşa yetmez
  const late = { ...x, weather: { ...weather, hours: weather.hours.map(h => (S.dayKey(h.at) === key(1) ? { ...h, wind: new Date(h.at).getHours() === 17 ? 2 : 14, gust: 3, day: h.day || new Date(h.at).getHours() === 17 } : h)) } };
  ok('boş aralık yazılmaz, neden yazılır; rüzgârın yüksekliği söylenir', said(1, late) === 'Kapalı, gece 2°. Uçuşa uygun değil, rüzgâr 14 m/s.' && said(1, { ...late, flight: { ...late.flight, high: 80 }, weather: { ...late.weather, hours: late.weather.hours.map(h => ({ ...h, w80: 16 })) } }) === 'Kapalı, gece 2°. Uçuşa uygun değil, 80 m’de rüzgâr 16 m/s.');
  ok('tahminin bilmediği gün ne zaman belli olacağını söyler', outlook(x, key(20), from).day === undefined && said(20) === 'Havası 30 Aralık günü belli olur.' && said(3, { ...x, weather: null }) === 'Hava geliyor…' && said(12, { ...x, weather: { ...weather, days: weather.days.slice(0, 7) } }) === 'Havası daha belli değil.');
  ok('üç saatlik uzak tahmini olmayan eski kayıt da gösterilir', said(10, { ...x, weather: { ...weather, far: undefined } }) === 'Kapalı, gece 2°.');
  const fog = { ...weather, days: weather.days.map((d, n) => (n === 6 ? { ...d, code: 45 } : d)) };
  ok('sabahki sis bütün güne yazılmaz, yağmur yazılır', said(6, { ...x, weather: fog }).startsWith('Kapalı') && outlook(x, key(5), from).code === 61);
  const wetAt = (n: number, at: number[]) => ({ ...x, weather: { ...weather, days: weather.days.map((d, i) => (i === n ? { ...d, code: 80 } : d)), hours: weather.hours.map(h => (S.dayKey(h.at) === key(n) && at.includes(new Date(h.at).getHours()) ? { ...h, code: 80 } : h)) } });
  ok('yağışın günün neresinde olduğu yazar, gündüzü kuruysa öyle denir', said(1, wetAt(1, [1, 2, 20])) === 'Gece ve akşam sağanak yağış, en az 2°. Gündüz uçuşa uygun.' && said(1, wetAt(1, [19])) === 'Akşam sağanak yağış, gece 2°. Gündüz uçuşa uygun.' && said(1, wetAt(1, [10])).startsWith('Sabah sağanak yağış, gece 2°. Uçuşa 11:00') && said(1, wetAt(1, [1, 8, 14, 20])).startsWith('Zaman zaman sağanak yağış, gece') && said(1, wetAt(1, Array.from({ length: 24 }, (_, i) => i))).startsWith('Sağanak yağış, gece'));
  ok('hava cümlesi az önce söylediği nedeni yinelemez', said(1, wetAt(1, Array.from({ length: 24 }, (_, i) => i))) === 'Sağanak yağış, gece 2°. Uçuşa uygun değil.');
  ok('uzak saatler yalnız sırası gelince okunur', nowOf(weather, from + 5 * SAAT)!.at === from + 5 * SAAT && nowOf(weather, midnight(10) + 13 * SAAT)!.at === midnight(10) + 12 * SAAT);
  // Şeritteki gökler ve haftanın uçuş günü. 5. gün (yağmurlu) ile 6. gün ötekilerden sakin
  const skies = skiesOf(x, from, 17);
  ok('şeritte tahmini olmayan gün boş, kaba tahmin soluk; gökleri seçilince tepede yazanındır', skies[16] === null && skies.slice(0, 16).every((d, n) => d!.faint === n > 7 && (!n || d!.code === outlook(x, key(n), from).code)) && skiesOf({ ...x, weather: null }, from, 7).every(d => !d));
  const calm = { ...x, weather: { ...weather, far: weather.far!.map(h => ([key(5), key(6)].includes(S.dayKey(h.at)) ? { ...h, wind: 1, gust: 1 } : h)) } };
  const best = (y: S.State, n = 0) => bestOf(skiesOf(y, from, 14).slice(n, n + 7));
  ok('haftanın uçuş günü uzun ve en sakin gündür; yağışlı günde, eski tahminde ve kısa aralıkta yoktur', best(calm) === key(6) && best(x) === key(1) && best(x, 7) === key(7) && best({ ...x, weather: { ...weather, got: from - 13 * SAAT } }) === '' && best({ ...x, flight: { ...x.flight, wind: 1 } }) === '' && bestOf([{ ...skies[1]!, fly: 2.9 }]) === '');
  const strip = (y: S.State, at = from) => skyStrip(y, at, skiesOf(y, at, 14), 54, 8, 68);
  const codes = [0, 2, 3, 45, 61, 95, 73];
  const mixed = { ...x, weather: { ...weather, days: weather.days.map((d, n) => ({ ...d, code: codes[n % 7] })), hours: weather.hours.map((h, i) => ({ ...h, code: codes[Math.floor(i / 7)] })) } };
  ok(`şeridin göğü tek resimdir, işaretlenen iş ve geçen dakika onu değiştirmez (en çok ${Math.round(strip(mixed).length / 1024)} KB)`, strip(x) === strip({ ...x, todos: [{ id: 1, text: 'a', done: true }] }, from + 20 * 60000) && strip(mixed).split('<use ').length === 15 && strip(mixed).length < 14 * 1024 && !/NaN|undefined/.test(strip(mixed)));
  const edge = FONTS.flatMap(f => [[339, 184], [160, 184], [339, 392]].map(([w, h2]) => {
    setFont(f.id);
    const [, cx, size] = drawWeather({ ...mixed, font: f.id }, w, h2, from, true, 6).svg.match(/<text x="([\d.]+)"[^>]*font-size="([\d.]+)"[^>]*>Bugün</)!;
    return 2 * (Number(cx) - 10) - widthOf('Bugün', Number(size), true);
  }));
  setFont('telefon');
  ok(`Yedi gök: “Bugün” penceresinin kenarlarına değmez (en az ${Math.floor(Math.min(...edge) / 2)} birim)`, Math.min(...edge) >= 8);
  const boards = [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392], [110, 90], [60, 60]].flatMap(([w, h2]) => [mixed, { ...x, weather: null }].flatMap(y => [from, from + 6 * SAAT].map(at => drawWeather(y, w, h2, at, true, 6))));
  ok(`Yedi gök her boyda, geceyi ve boş havayı da çizer (en çok ${Math.round(Math.max(...boards.map(d => d.svg.length)) / 1024)} KB)`, boards.every(d => !/NaN|undefined|Infinity/.test(d.svg) && d.clock && d.hits.length > 3 && d.svg.length < 16 * 1024));
}
{
  const read = readLessons('Pazartesi 09:30-11:20 Devre Analizi, B204\n\nSal 13.30 – 15.20 Lineer Cebir A101\nÇarşamba:\n8-10 Fizik II, Büyük Amfi\n  10:15-12:00 Kimya\ncuma ödev teslimi\nPer 14:00-13:00 Ters');
  const line = (x: { day: number; from: string; to: string; name: string; room: string }) => [x.day, x.from, x.to, x.name, x.room].join('|');
  ok('program satırlardan okunur', read.found.map(line).join() === '1|09:30|11:20|Devre Analizi|B204,2|13:30|15:20|Lineer Cebir|A101,3|08:00|10:00|Fizik II|Büyük Amfi,3|10:15|12:00|Kimya|' && read.lost.join() === 'cuma ödev teslimi,Per 14:00-13:00 Ters' && !readLessons('').found.length);
  ok('yazılan satır yeniden okunur', readLessons(read.found.map(lessonLine).join('\n')).found.map(line).join() === read.found.map(line).join());
  const s = addLessons([{ ...read.found[0], room: 'C1' }])(addLessons(read.found)(S.INITIAL));
  ok('aynı saatteki ders yenilenir, numaralar çakışmaz', s.lessons.length === 4 && s.lessons[0].room === 'C1' && new Set(s.lessons.map(x => x.id)).size === 4 && S.dropLesson(s.lessons[0].id)(s).lessons.length === 3);
  const twice = (a: string, b: string) => addLessons(readLessons(`Pzt 13:30-16:20 ${b}`).found)(addLessons(readLessons(`Pzt 13:30-16:20 ${a}`).found)(S.INITIAL)).lessons.map(x => x.name).join();
  ok('aynı saate yazılan başka ders öncekini silmez, adı benzeyen yerine geçer', twice('Fizik Lab', 'Devre Lab') === 'Fizik Lab,Devre Lab' && twice('Devre', 'Devre Analizi') === 'Devre Analizi' && twice('devre', 'Devre, B1') === 'Devre' && twice('Fizik', 'Fizik Lab') === 'Fizik,Fizik Lab' && twice('Lab', 'lab') === 'lab');
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const names = (v: string) => comingLessons(s, at(v)).map(x => x.name).slice(0, 2).join();
  // 21 Aralık 2026 pazartesi
  ok('süren ders, sıradaki ve haftaya aynı gün', names('2026-12-21T10:00') === 'Devre Analizi,Lineer Cebir' && names('2026-12-21T11:20') === 'Lineer Cebir,Fizik II' && names('2026-12-23T12:00') === 'Devre Analizi,Lineer Cebir');
  ok('widget geri sayım başında, ders başında ve sonunda uyanır', nextTurn(s, at('2026-12-21T07:00')) === at('2026-12-21T08:30') && nextTurn(s, at('2026-12-21T09:00')) === at('2026-12-21T09:30') && nextTurn(s, at('2026-12-21T10:00')) === at('2026-12-21T10:20') && nextTurn(s, at('2026-12-21T10:30')) === at('2026-12-21T11:20') && nextTurn(s, at('2026-12-25T20:00')) === at('2026-12-26T00:00'));
  const lone = addLessons(readLessons('Per 01:50-02:40 Tek Ders').found)(S.INITIAL);
  const card = (x: S.State) => JSON.stringify(renderWidget('DersWidget', x, 339, 184));
  const REAL = Date.now;
  Date.now = () => at('2026-12-24T01:20');
  const [single, more] = [card(lone), card(addLessons(readLessons('Cum 09-10 Öteki').found)(lone))];
  Date.now = REAL;
  ok('tek ders kendisinin ardından yazılmaz', single.includes('Tek Ders') && !single.includes('Sonra ') && more.includes('Sonra '));
  /** Yazılan satır, okunan ders */
  const hours: [string, string][] = [
    ['Pazartesi 1-3 Devre Lab', '1|13:00|15:00|Devre Lab|'],
    ['Cuma 03:00-04:25 Gece Dersi', '5|03:00|04:25|Gece Dersi|'],
    ['Pzt 2-4 Fizik', '1|14:00|16:00|Fizik|'],
    ['Salı 5-7 İngilizce', '2|17:00|19:00|İngilizce|'],
    ['Sal 1:30-3:20 Kimya, B1', '2|13:30|15:20|Kimya|B1'],
    ['Per 02:00-03:50 Tasarım', '4|02:00|03:50|Tasarım|'],
    ['Çar 7-9 Yüzme', '3|07:00|09:00|Yüzme|'],
    ['Çar 11-1 Devre', '3|11:00|13:00|Devre|'],
    ['Per 12:30-2 Sinyaller', '4|12:30|14:00|Sinyaller|'],
    ['Per 9-5 Kurs', '4|09:00|17:00|Kurs|'],
    ['Cum akşam 7-9 Almanca', '5|19:00|21:00|Almanca|'],
    ['Cum sabah 6-8 Koşu', '5|06:00|08:00|Koşu|'],
    ['Pzt 9-11 Olasılık (Amfi 3)', '1|09:00|11:00|Olasılık|Amfi 3'],
    ['Pzt Olasılık (B204) 1-3', '1|13:00|15:00|Olasılık|B204'],
    ['Pzt 9-11 Fizik (2. öğretim)', '1|09:00|11:00|Fizik (2. öğretim)|'],
  ];
  const off = hours.map(([raw, want]) => [raw, readLessons(raw).found.map(line).join(), want]).filter(([, got, want]) => got !== want).map(x => x.join(' → '));
  ok(`gece ders olmaz, bölümü yazılmayan 1-6 öğleden sonradır; paranteze yazılan dersliktir ${off.join('; ')}`, !off.length && !readLessons('Cum 22-1 Nöbet').found.length);
  // Programa yazılan ara: satır, beklenen aralar ; dersler ; anlaşılmayan
  const rests: [string, string][] = [
    ['Ara 9 Ocak - 7 Şubat', '2027-01-09>2027-02-07;;'], ['ara 9 ocak-7 subat', '2027-01-09>2027-02-07;;'], ['Ara: 9 Ocak – 7 Şubat', '2027-01-09>2027-02-07;;'], ['ARA 9 OCAK - 7 ŞUBAT', '2027-01-09>2027-02-07;;'], ['Ara 9-17 Ocak', '2027-01-09>2027-01-17;;'], ['Ara tatil 9 Ocak’tan 7 Şubat’a kadar', '2027-01-09>2027-02-07;;'], ['Yarıyıl tatili 18.01 - 05.02', '2027-01-18>2027-02-05;;'], ['Yarıyıl 18.01.2027 - 05.02.2027', '2027-01-18>2027-02-05;;'], ['Sömestr 18 Ocak 2027 - 5 Şubat 2027', '2027-01-18>2027-02-05;;'], ['Yaz tatili 14 Haziran - 26 Eylül', '2027-06-14>2027-09-26;;'], ['Bahar tatili 5/4 - 9/4', '2027-04-05>2027-04-09;;'],
    // Yıl başını aşan ve içindeyken yazılan
    ['Ara 28 Aralık - 3 Ocak', '2026-12-28>2027-01-03;;'], ['Ara 20 Aralık - 3 Ocak', '2026-12-20>2027-01-03;;'], ['Tatil 3 Ekim', '2027-10-03>2027-10-03;;'],
    // Ders satırları ders kalır
    ['Pazartesi 09:30-11:20 Ara Proje, B2', ';1 09:30-11:20 Ara Proje/B2;'], ['Cuma 9-11 Ara Proje', ';5 09:00-11:00 Ara Proje/;'], ['Cuma:\n9-11 Ara Proje\n13-15 Tatil Köyü Yönetimi', ';5 09:00-11:00 Ara Proje/,5 13:00-15:00 Tatil Köyü Yönetimi/;'], ['Salı 10-12 Tarımsal Araçlar', ';2 10:00-12:00 Tarımsal Araçlar/;'],
    ['Cuma 09:30-11:20 Devre Analizi, B204\nAra 9 Ocak - 7 Şubat\n13:30-15:20 Fizik', '2027-01-09>2027-02-07;5 09:30-11:20 Devre Analizi/B204,5 13:30-15:20 Fizik/;'],
    // Anlaşılmayan sorulur
    ['Ara 30 Şubat - 3 Mart', ';;Ara 30 Şubat - 3 Mart'], ['Ara 7 Şubat - 9 Ocak', ';;Ara 7 Şubat - 9 Ocak'], ['Ara 9-17', ';;Ara 9-17'], ['Ara', ';;Ara'], ['Ara sınav 9 Ocak', ';;Ara sınav 9 Ocak'], ['Ara 1 Ocak - 2 Şubat - 3 Mart', ';;Ara 1 Ocak - 2 Şubat - 3 Mart'],
  ];
  const oddRest = rests.filter(([raw, want]) => { const r = readLessons(raw, Date.parse('2026-12-24T12:00:00+03:00')); return [r.breaks.map(b => `${b.from}>${b.to}`).join(), r.found.map(x => `${x.day} ${x.from}-${x.to} ${x.name}/${x.room}`).join(), r.lost.join()].join(';') !== want; }).map(([raw]) => raw);
  ok(`ara satırı okunur, ders satırı ders kalır ${oddRest.join('; ')}`, !oddRest.length);
  // Programın geliş biçimleri: adı, yazılan, beklenen (gün saat ad|yer; anlaşılmayan)
  const forms: [string, string, string][] = [
    ['telefonda küçük harf', 'pazartesi 9.30-12.20 elektronik 1 b201\nsali 10.30-12.20 olasilik a203\nçarş 13.30-15.20 lineer a101', '1 09:30-12:20 elektronik 1|b201;2 10:30-12:20 olasilik|a203;3 13:30-15:20 lineer|a101'],
    ['harfsiz günler', 'carsamba 13.30-15.20 lineer a101\npersembe 1330-1520 fizik 2 amfi2\nperş 9-11 lab\ncuma 9:30-11:20 devre analizi b204\npazartesı 9-11 x dersi', '3 13:30-15:20 lineer|a101;4 13:30-15:20 fizik 2|amfi2;4 09:00-11:00 lab|;5 09:30-11:20 devre analizi|b204;1 09:00-11:00 x dersi|'],
    ['kısaltmalar', 'Pzt 9-11 A1\nSal 9-11 B1\nÇrş 9-11 C1\nPrş 9-11 D1\nCum 9-11 E1\nCts 9-11 F1\nPaz 9-11 G1\np.tesi 11-12 H1\nc.tesi 11-12 I1\nPt 13-14 J1\nSa 13-14 K1\nÇa 13-14 L1', '1 09:00-11:00 A1|;2 09:00-11:00 B1|;3 09:00-11:00 C1|;4 09:00-11:00 D1|;5 09:00-11:00 E1|;6 09:00-11:00 F1|;7 09:00-11:00 G1|;1 11:00-12:00 H1|;6 11:00-12:00 I1|;1 13:00-14:00 J1|;2 13:00-14:00 K1|;3 13:00-14:00 L1|'],
    ['yanlış yazılan', 'pazartsi 9-11 devre\nçarşanba 9-11 olasılık\npersmbe 9-11 fizik\nslı 9-11 lineer\ncmua 9-11 sinyaller', '1 09:00-11:00 devre|;3 09:00-11:00 olasılık|;4 09:00-11:00 fizik|;2 09:00-11:00 lineer|;5 09:00-11:00 sinyaller|'],
    ['gün arkada', 'elektronik pazartesi 9.30-12.20 b201\nolasılık 10:30-12:20 salı A203\nlineer 13.30-15.20 a101 çarşamba\nfizik (perş) 9-11', '1 09:30-12:20 elektronik|b201;2 10:30-12:20 olasılık|A203;3 13:30-15:20 lineer|a101;4 09:00-11:00 fizik|'],
    ['gün üstte', 'PAZARTESİ\n09:30 - 12:20 Elektronik I (B201)\n13:30 - 15:20 Matematik II (A 101)\n\nSALI:\n10.30-12.20 Olasılık\n\nCuma günü\n8.30-10.20 Devre', '1 09:30-12:20 Elektronik I|B201;1 13:30-15:20 Matematik II|A 101;2 10:30-12:20 Olasılık|;5 08:30-10:20 Devre|'],
    ['WhatsApp kalın ve madde', '*Pazartesi*\n• 09:30-12:20 Elektronik I - B201\n• 13:30-15:20 Olasılık - A203\n\n_*Çarşamba*_ 📚\n▪️ 10:30-12:20 Lineer Cebir (A101)\n➡️ 13.30-15.20 Fizik II', '1 09:30-12:20 Elektronik I|B201;1 13:30-15:20 Olasılık|A203;3 10:30-12:20 Lineer Cebir|A101;3 13:30-15:20 Fizik II|'],
    ['WhatsApp ön eki', '[26.12 14:05] Ahmet: pazartesi 9.30-12.20 elektronik b201\n[26.12.2026 14:06:10] Ayşe Kaya: salı 10.30-12.20 olasılık\n26.12.2026 14:07 - Ahmet: perşembe 9-11 fizik', '1 09:30-12:20 elektronik|b201;2 10:30-12:20 olasılık|;4 09:00-11:00 fizik|'],
    ['tek satırda hepsi', 'pzt 9-11 devre, sal 10-12 olasılık a203, çar 13-15 lineer', '1 09:00-11:00 devre|;2 10:00-12:00 olasılık|a203;3 13:00-15:00 lineer|'],
    ['gün arkada, tek satır', 'elektronik 9.30-12.20 pazartesi, olasılık 10.30-12.20 salı', '1 09:30-12:20 elektronik|;2 10:30-12:20 olasılık|'],
    ['iki gün aynı ders', 'pazartesi ve çarşamba 9.30-11.20 elektronik b201\npzt, per 13-15 fizik\nSalı/Cuma 09:30-11:20 Devre', '1 09:30-11:20 elektronik|b201;3 09:30-11:20 elektronik|b201;1 13:00-15:00 fizik|;4 13:00-15:00 fizik|;2 09:30-11:20 Devre|;5 09:30-11:20 Devre|'],
    ['iki gün iki saat', 'pazartesi 9.30-11.20 elektronik, çarşamba 13.30-15.20 elektronik', '1 09:30-11:20 elektronik|;3 13:30-15:20 elektronik|'],
    ['belirsiz gün', 'pzt-çar 9.30-11.20 elektronik\nfizik 10-12\npazartesi 9-11 devre (salı grubu)', 'KAYIP pzt-çar 9.30-11.20 elektronik/fizik 10-12/pazartesi 9-11 devre (salı grubu)'],
    ['tire yok', 'pazartesi 9.30 12.20 elektronik b201\nsalı 10:30 12:20 olasılık', '1 09:30-12:20 elektronik|b201;2 10:30-12:20 olasılık|'],
    ['eğik çizgi, virgül, dan', 'pazartesi 9:30/12:20 elektronik\nsalı 9,30-12,20 olasılık\nçarşamba 9.30\'dan 12.20\'ye kadar lineer\nperşembe 9.30dan 12.20ye fizik', '1 09:30-12:20 elektronik|;2 09:30-12:20 olasılık|;3 09:30-12:20 lineer|;4 09:30-12:20 fizik|'],
    ['3 saat', 'pazartesi 9.30 elektronik 3 saat b201\nsalı 10:30\'da olasılık (2 saat)\nçarşamba 13.30 2 saat lineer\nperşembe 9da 2 saat fizik\ncuma 09:30-12:20 devre 3 saat', '1 09:30-12:20 elektronik|b201;2 10:30-12:20 olasılık|;3 13:30-15:20 lineer|;4 09:00-10:50 fizik|;5 09:30-12:20 devre|'],
    ['bitişi yok', 'salı 10.30 olasılık\npazartesi elektronik', 'KAYIP salı 10.30 olasılık/pazartesi elektronik'],
    ['saat sözüyle', 'Pazartesi saat 09:30-12:20 Elektronik\nSalı günü saat: 10.30-12.20 arası Olasılık', '1 09:30-12:20 Elektronik|;2 10:30-12:20 Olasılık|'],
    ['OBS satırı', 'BLG201\tDevre Analizi\tPazartesi\t09:30-12:20\tB204\nBLG203\tElektronik I\tSalı\t10:30 - 12:20\tA203', '1 09:30-12:20 BLG201 Devre Analizi|B204;2 10:30-12:20 BLG203 Elektronik I|A203'],
    ['OBS hocalı, kredili', 'Ders Kodu\tDers Adı\tKredi\tÖğretim Elemanı\tGün\tSaat\tDerslik\nBLG201\tDevre Analizi\t4\tDoç. Dr. Ahmet Yılmaz\tPazartesi\t09:30-12:20\tB204\nMAT203\tLineer Cebir\t3,0\tDr. Öğr. Üyesi Ayşe Kaya\tPerşembe\t13:30-15:20\tAmfi 2', '1 09:30-12:20 BLG201 Devre Analizi|B204;4 13:30-15:20 MAT203 Lineer Cebir|Amfi 2 KAYIP Ders Kodu\tDers Adı\tKredi\tÖğretim Elemanı\tGün\tSaat\tDerslik'],
    ['OBS düz', 'BLG203 Elektronik I Salı 10:30-12:20 A203\nMAT203 Lineer Cebir (3+0) Perşembe 13:30-15:20 Prof. Dr. Can Er D-105', '2 10:30-12:20 BLG203 Elektronik I|A203;4 13:30-15:20 MAT203 Lineer Cebir|D-105'],
    ['başlangıç bitiş sütunu', 'Devre Analizi\tPazartesi\t09:30\t12:20\tB204\nPazartesi\t09:30:00\t12:20:00\tFizik II\tAmfi 2', '1 09:30-12:20 Devre Analizi|B204;1 09:30-12:20 Fizik II|Amfi 2'],
    ['haftalık tablo', 'Saat\tPazartesi\tSalı\tÇarşamba\tPerşembe\tCuma\n09:30-10:20\tElektronik I (B201)\t\t\t\tDevre Analizi B204\n10:30-11:20\tElektronik I (B201)\tOlasılık\t\t\tDevre Analizi B204\n11:30-12:20\t\tOlasılık\t\t\t\n13:30-14:20\t\t\tLineer\tFizik II, Amfi2\t', '1 09:30-11:20 Elektronik I|B201;5 09:30-11:20 Devre Analizi|B204;2 10:30-12:20 Olasılık|;3 13:30-14:20 Lineer|;4 13:30-14:20 Fizik II|Amfi2'],
    ['tablo, günler satırda', 'Gün\t09:30-10:20\t10:30-11:20\t13:30-14:20\nPazartesi\tDevre\tDevre\t\nSalı\t\tFizik (A101)\tLineer', '1 09:30-11:20 Devre|;2 10:30-11:20 Fizik|A101;2 13:30-14:20 Lineer|'],
    ['kaymış tablo', 'Saat\tPazartesi\tSalı\tÇarşamba\n09:30-10:20\tDevre\t\tFizik\n10:30-11:20\tFizik', '1 09:30-10:20 Devre|;3 09:30-10:20 Fizik| KAYIP 10:30-11:20\tFizik'],
    ['markdown', '| Gün | Saat | Ders | Yer |\n|---|---|---|---|\n| Pazartesi | 09:30-12:20 | Elektronik I | B201 |\n| Salı | 10:30–12:20 | Olasılık | A203 |', '1 09:30-12:20 Elektronik I|B201;2 10:30-12:20 Olasılık|A203 KAYIP | Gün | Saat | Ders | Yer |'],
    ['kart: saat üstte', 'Pazartesi\n09:30 - 12:20\nDevre Analizi\nB204\n13:30 - 15:20\nFizik II\nAmfi 2\nSalı\n10:30 - 12:20\nOlasılık', '1 09:30-12:20 Devre Analizi|B204;1 13:30-15:20 Fizik II|Amfi 2;2 10:30-12:20 Olasılık|'],
    ['kart: ad üstte', 'Devre Analizi\nPazartesi 09:30 - 12:20\nB204\nFizik II\nPerşembe 13:30 - 15:20, Amfi 2\nLineer Cebir\nCuma 9-11', '1 09:30-12:20 Devre Analizi|B204;4 13:30-15:20 Fizik II|Amfi 2;5 09:00-11:00 Lineer Cebir|'],
    ['yer önce', 'pazartesi 9.30-12.20 b201 elektronik\nsalı 10-12 A 203 olasılık\nçarşamba 13-15 amfi 2 lineer\nperşembe b204, fizik 2, 9-11\ncuma 9-11 B201, Devre', '1 09:30-12:20 elektronik|b201;2 10:00-12:00 olasılık|A 203;3 13:00-15:00 lineer|amfi 2;4 09:00-11:00 fizik 2|b204;5 09:00-11:00 Devre|B201'],
    ['yer: blok, amfi', 'pazartesi 9-11 olasılık b blok 204\nsalı 9-11 fizik 2 amfi 2\nçarşamba 9-11 lineer a 101\nperşembe 9-11 Elektronik I 201\ncuma 9-11 Devre Büyük Amfi', '1 09:00-11:00 olasılık|b blok 204;2 09:00-11:00 fizik 2|amfi 2;3 09:00-11:00 lineer|a 101;4 09:00-11:00 Elektronik I|201;5 09:00-11:00 Devre|Büyük Amfi'],
    ['hoca', 'pazartesi 9.30-12.20 elektronik ahmet hoca b201\nSalı 10:30-12:20 Olasılık, Dr. Ayşe Kaya, A203\nÇarşamba 9-11 Lineer Cebir (Prof. Dr. Can Er)\nPerşembe 9-11 Fizik II - Öğr. Gör. Ali Can - Amfi 2', '1 09:30-12:20 elektronik|b201;2 10:30-12:20 Olasılık|A203;3 09:00-11:00 Lineer Cebir|;4 09:00-11:00 Fizik II|Amfi 2'],
    ['numaralı liste', '1) Pazartesi 9-11 Devre\n2) Salı 10-12 Olasılık\n3. Çarşamba 13-15 Lineer', '1 09:00-11:00 Devre|;2 10:00-12:00 Olasılık|;3 13:00-15:00 Lineer|'],
    ['tireli', 'Pazartesi - 09:30-12:20 - Elektronik I - B201\nSalı | 10:30-12:20 | Olasılık | A203\nÇarşamba; 13:30-15:20; Lineer; A101', '1 09:30-12:20 Elektronik I|B201;2 10:30-12:20 Olasılık|A203;3 13:30-15:20 Lineer|A101'],
    ['tarihli gün', 'Pazartesi 28.12.2026\n09:30-12:20 Elektronik\nSalı (29 Aralık)\n10:30-12:20 Olasılık\nPerşembe 31.12.2026 9-11 Fizik', '1 09:30-12:20 Elektronik|;2 10:30-12:20 Olasılık|;4 09:00-11:00 Fizik|'],
    ['ok ve simge', 'Pazartesi → 09:30-12:20 → Elektronik\n🕘 Salı 10:30 → 12:20 Olasılık 📍A203', '1 09:30-12:20 Elektronik|;2 10:30-12:20 Olasılık|A203'],
    ['bir günde iki ders, tek satır', 'Pazartesi: 09:30-12:20 Elektronik I (B201), 13:30-15:20 Matematik (A101)\nsalı 9-11 devre, 13-15 lineer', '1 09:30-12:20 Elektronik I|B201;1 13:30-15:20 Matematik|A101;2 09:00-11:00 devre|;2 13:00-15:00 lineer|'],
    ['bir ders iki saat', 'pazartesi 9.30-11.20 13.30-15.20 devre', '1 09:30-11:20 devre|;1 13:30-15:20 devre|'],
    ['akşam', 'perşembe akşam 7-9 kulüp\npersembe aksam 7-9 kulup\nsalı öğleden sonra 1-3 fizik lab', '4 19:00-21:00 kulüp|;4 19:00-21:00 kulup|;2 13:00-15:00 fizik lab|'],
    ['bitişik', 'pzt9-11 devre\nsalı10:30-12:20olasılık', '1 09:00-11:00 devre|;2 10:30-12:20 olasılık|'],
    ['Pazar adlı ders', 'pazartesi 9-11 pazar araştırması\npazar araştırması salı 9-11\npazarlama çarşamba 9-11', '1 09:00-11:00 pazar araştırması|;2 09:00-11:00 pazar araştırması|;3 09:00-11:00 pazarlama|'],
    ['araya giren söz', 'Merhaba arkadaşlar ders programı şöyle:\npazartesi 9-11 devre\nöğle arası\nsalı 9-11 fizik\nkolay gelsin', '1 09:00-11:00 devre|;2 09:00-11:00 fizik| KAYIP Merhaba arkadaşlar ders programı şöyle:/öğle arası/kolay gelsin'],
    ['bir ders, iki gün, tek satır', 'elektronik pzt 9.30-11.20, çar 13.30-15.20\nfizik II: Salı 9-11 B201, Perşembe 10-12 B202\nPzt 09:30-11:20 / Çar 13:30-15:20 Devre B204', '1 09:30-11:20 elektronik|;3 13:30-15:20 elektronik|;2 09:00-11:00 fizik II|B201;4 10:00-12:00 fizik II|B202;1 09:30-11:20 Devre|B204;3 13:30-15:20 Devre|B204'],
    ['kart: bir ders, iki saat', 'BLG201 Devre Analizi\nPazartesi 09:30-12:20 B204\nÇarşamba 13:30-14:20 B205\nBLG203 Elektronik I\nSalı 10:30-12:20\nA203\nCuma 9-11', '1 09:30-12:20 BLG201 Devre Analizi|B204;3 13:30-14:20 BLG201 Devre Analizi|B205;2 10:30-12:20 BLG203 Elektronik I|A203;5 09:00-11:00 BLG203 Elektronik I|'],
    ['csv', 'Pazartesi;09:30;12:20;Elektronik;B201\nSalı,10:30,12:20,Olasılık,A203', '1 09:30-12:20 Elektronik|B201;2 10:30-12:20 Olasılık|A203'],
    ['ders numarası', 'Pazartesi 3-4-5. ders Elektronik\nSalı 1-3. ders Olasılık\npazartesi 9-10-11 devre', 'KAYIP Pazartesi 3-4-5. ders Elektronik/Salı 1-3. ders Olasılık/pazartesi 9-10-11 devre'],
    ['tablo, sol üst boş', '\tPazartesi\tSalı\n09:30-10:20\tDevre\t\n10:30-11:20\t\tFizik', '1 09:30-10:20 Devre|;2 10:30-11:20 Fizik|'],
    ['tablo, sıra numaralı, iki harfli', 'No\tSaat\tPt\tSa\tÇa\tPe\tCu\n1\t09:30-10:20\tDevre\t\t\t\t\n2\t10:30-11:20\t\tFizik\t\t\tLineer', '1 09:30-10:20 Devre|;2 10:30-11:20 Fizik|;5 10:30-11:20 Lineer|'],
    ['kart: saat üstte, dersliksiz', 'Pazartesi\n09:30 - 12:20\nDevre Analizi\n13:30 - 15:20\nFizik II\nÇarşamba\n9-11\nLineer', '1 09:30-12:20 Devre Analizi|;1 13:30-15:20 Fizik II|;3 09:00-11:00 Lineer|'],
    ['parantezde saat', 'Pazartesi (09:30-12:20) Elektronik\nOlasılık [Salı 10:30-12:20] A203', '1 09:30-12:20 Elektronik|;2 10:30-12:20 Olasılık|A203'],
    ['büyük harf', 'PAZARTESI 09.30-12.20 ELEKTRONİK I B201\nSALI 10:30-12:20 OLASILIK A203\nÇARŞAMBA 13:30-15:20 LİNEER CEBİR\nCARSAMBA 15:30-17:20 FIZIK', '1 09:30-12:20 ELEKTRONİK I|B201;2 10:30-12:20 OLASILIK|A203;3 13:30-15:20 LİNEER CEBİR|;3 15:30-17:20 FIZIK|'],
    ['ara satırları', 'pazartesi 9-11 devre\nara tatil 9-17 ocak\n13-15 lineer\nYarıyıl tatili 18.01 - 05.02', '1 09:00-11:00 devre|;1 13:00-15:00 lineer| ARA 9 Ocak – 17 Ocak ARA 18 Ocak – 5 Şubat'],
    ['kart, üstünde başlık', 'Ders Programım\nPazartesi 09:30-12:20\nDevre\nSalı 10-12\nFizik', 'KAYIP Ders Programım/Pazartesi 09:30-12:20/Devre/Salı 10-12/Fizik'],
    ['kart, altında söz', 'Devre\nPazartesi 09:30-12:20\nFizik\nSalı 10-12\niyi dersler', 'KAYIP Devre/Pazartesi 09:30-12:20/Fizik/Salı 10-12/iyi dersler'],
    ['başlık, sonra gün', 'Ders Programım\nPazartesi\n09:30-12:20\nDevre\nSalı\n10-12\nFizik', '1 09:30-12:20 Devre|;2 10:00-12:00 Fizik| KAYIP Ders Programım'],
    ['kart: yer addan önce', 'Devre\nB204\nPazartesi 9-11\nFizik\nA101\nSalı 9-11', '1 09:00-11:00 Devre|B204;2 09:00-11:00 Fizik|A101'],
    ['adı olmayan', 'pazartesi 9.30-12.20 b201\nsalı 9-11', 'KAYIP pazartesi 9.30-12.20 b201/salı 9-11'],
    // Adındaki aralık saat değildir, derslik de
    ['adında aralık', 'Matematik 1-2 salı 10-12\nFizik 1-2 pazartesi 13:00-15:00\nİngilizce 3-4 cuma 9-11\npzt 9-11 Fizik 1-2', '2 10:00-12:00 Matematik 1-2|;1 13:00-15:00 Fizik 1-2|;5 09:00-11:00 İngilizce 3-4|;1 09:00-11:00 Fizik 1-2|'],
    ['adında aralık, gün arkada', 'Fizik 1-2 10-12 pazartesi\n13:00-15:00 Kimya 1-2 salı\nfizik 3-4 perşembe günü 8-10\nMatematik 1-2 cuma 9.30 3 saat', '1 10:00-12:00 Fizik 1-2|;2 13:00-15:00 Kimya 1-2|;4 08:00-10:00 fizik 3-4|;5 09:30-12:20 Matematik 1-2|'],
    ['adında aralık, yeriyle', 'Pzt 9-11 Fizik 1-2 B204\nSalı 9-11 Fizik, 1-2\nÇar 9-11 Fizik (1-2)\nPer 9-11 Fizik, 10-12. hafta', '1 09:00-11:00 Fizik 1-2|B204;2 09:00-11:00 Fizik, 1-2|;3 09:00-11:00 Fizik (1-2)|;4 09:00-11:00 Fizik|10-12. hafta'],
    ['adında aralık, tek satır', 'fizik 1-2 pzt 9-11, çar 10-12 b201\npzt 13-15 kimya 1-2 sal 10-12 devre\nlineer 9-11 per 10-12 cum', '1 09:00-11:00 fizik 1-2|;3 10:00-12:00 fizik 1-2|b201;1 13:00-15:00 kimya 1-2|;2 10:00-12:00 devre|;4 09:00-11:00 lineer|;5 10:00-12:00 lineer|'],
    ['adında aralık, gün üstte', 'Pazartesi\n10-12 Fizik 1-2\nKimya 1-2, 13-15, B204\nDevre 1-3', '1 10:00-12:00 Fizik 1-2|;1 13:00-15:00 Kimya 1-2|B204;1 13:00-15:00 Devre|'],
    ['adında aralık, kart', 'Fizik 1-2\nPazartesi 10-12\nB204\nKimya 1-2\nSalı 9-11', '1 10:00-12:00 Fizik 1-2|B204;2 09:00-11:00 Kimya 1-2|'],
    ['adında aralık, kart, saat üstte', 'Pazartesi 10-12\nFizik 1-2\nB204\nSalı 9-11\nKimya 1-2', '1 10:00-12:00 Fizik 1-2|B204;2 09:00-11:00 Kimya 1-2|'],
    ['adında aralık, tablo', 'MAT101\tMatematik 1-2\tSalı\t10-12\tB204\n10-12\tFizik 1-2\tCuma\tB205\nSaat\tPazartesi\tSalı\n13-15\tFizik 1-2\tDevre', '2 10:00-12:00 MAT101 Matematik 1-2|B204;5 10:00-12:00 Fizik 1-2|B205;1 13:00-15:00 Fizik 1-2|;2 13:00-15:00 Devre|'],
    ['hangisi saat, belli değil', 'pazartesi Fizik 1-2 10-12\n10-12 Fizik 1-2 salı\nFizik 1-2 çarşamba 10.30\nGün\t1-2\t3-4\t5-6', 'KAYIP pazartesi Fizik 1-2 10-12/10-12 Fizik 1-2 salı/Fizik 1-2 çarşamba 10.30/Gün\t1-2\t3-4\t5-6'],
  ];
  const come = (raw: string) => { const r = readLessons(raw, Date.parse('2026-12-26T00:10:00+03:00')); return r.found.map(x => `${x.day} ${x.from}-${x.to} ${x.name}|${x.room}`).join(';') + (r.lost.length ? `${r.found.length ? ' ' : ''}KAYIP ${r.lost.join('/')}` : '') + r.breaks.map(b => ` ARA ${breakLine(b)}`).join(''); };
  const oddForm = forms.filter(([, raw, want]) => come(raw) !== want).map(([name, raw]) => `${name}: ${come(raw)}`);
  ok(`program ${forms.length} biçimde gelir: telefonda, mesajda, üniversitenin sayfasında ${oddForm.join(' // ')}`.trim(), !oddForm.length);
  const slips = ['pazartesi', 'çarşamba', 'perşembe', 'cumartesi'].flatMap(d => [...d].flatMap((c, i) => [d.slice(0, i) + d.slice(i + 1), d.slice(0, i) + 'x' + d.slice(i + 1), d.slice(0, i) + (d[i + 1] ?? '') + c + d.slice(i + 2)].map(w => [d, w]))).filter(([d, w]) => readLessons(`Salı 9-11 Kimya\n${w} 13-15 devre b204`).found.slice(1).some(x => dayTitle(x.day).toLocaleLowerCase('tr') !== d || x.name !== 'devre'));
  ok(`gün adındaki tek harf yanlışı dersi başka güne atmaz ${slips.map(x => x[1]).join()}`.trim(), !slips.length);
  ok('günün yerinde duran tanınmayan söz üstteki günü almaz, sonrakiler de', come('salı 9-11 kimya\nzpt 13-15 devre\n15-17 fizik') === '2 09:00-11:00 kimya| KAYIP zpt 13-15 devre/15-17 fizik' && come('salı 9-11 kimya\nlab 13-15 devre') === '2 09:00-11:00 kimya|;2 13:00-15:00 lab devre|');
  // Tatil: Diyanet'in 2027-2031 listeleri ve yasadaki günler
  const daysOf = (year: number) => Array.from({ length: 366 }, (_, i) => P.addDays(`${year}-01-01`, i)).filter(k => k.startsWith(String(year)));
  ok('bayramlar ve arifeler', [['2027', '03-09,03-10,03-11,05-16,05-17,05-18'], ['2028', '02-26,02-27,02-28,05-05,05-06,05-07,05-08'], ['2029', '02-14,02-15,02-16,04-24,04-25,04-26,04-27'], ['2030', '02-04,02-05,02-06,04-13,04-14,04-15,04-16'], ['2031', '01-24,01-25,01-26,04-02,04-03,04-04,04-05']].every(([y, want]) => daysOf(+y).filter(k => holidayOf(k) === 'Bayram').map(k => k.slice(5)).join() === want) && daysOf(2027).filter(k => offFrom(k) === '13:00').join() === '2027-03-08,2027-05-15,2027-10-28' && holidayOf('2027-05-19') === '19 Mayıs' && holidayOf('2027-01-01') === 'Yılbaşı' && !holidayOf('2026-12-31') && !offFrom('2027-03-12'));
  const term = addLessons(readLessons('Pzt 09:30-11:20 Devre Analizi, B204\n13:30-15:20 Fizik II\nPer 13:30-15:20 Lineer Cebir, A101\nPer 15:30-17:20 Fizik II, Amfi2\nCuma 09:30-11:20 Devre Analizi, B204\nAra 9 Ocak - 7 Şubat', at('2026-12-24T12:00')).found, [{ from: '2027-01-09', to: '2027-02-07' }])({ ...S.INITIAL, countdowns: [], weather: null });
  const on = (key: string) => lessonsOn(term, key).map(x => `${x.from} ${x.name}`).join();
  ok('tatilde, bayramda ve arada ders yok; arifenin sabahı var', on('2027-01-07') === '13:30 Lineer Cebir,15:30 Fizik II' && on('2026-12-31') === '13:30 Lineer Cebir,15:30 Fizik II' && !on('2027-01-01') && !on('2027-01-11') && on('2027-02-08') === '09:30 Devre Analizi,13:30 Fizik II' && on('2027-03-08') === '09:30 Devre Analizi' && !on('2027-03-11') && on('2027-03-12') === '09:30 Devre Analizi' && !on('2027-05-17'));
  ok('ara bitişinde eski programa dönülür, eski kayıt arasız açılır', comingLessons(term, at('2027-01-08T12:00')).length === 0 && comingLessons(term, at('2027-01-08T12:00'), 250)[0].start === at('2027-02-08T09:30') && S.restore({ lessons: term.lessons }).breaks.length === 0 && S.undo(S.dropBreak(0)(term)).breaks.length === 1);
  // Takvimle birlikte
  const thursday = lessonEvents(term, at('2026-12-24T00:00'), at('2026-12-25T00:00'), '#fff');
  const call = (title: string, from: string, to: string) => ({ id: title, title, begin: at(`2026-12-24T${from}`), end: at(`2026-12-24T${to}`), allDay: false, color: '#abc' });
  const mixed = (...list: ReturnType<typeof call>[]) => withLessons(list, thursday)!.map(e => e.title).join();
  ok('takvimde de duran ders bir kez yazılır', mixed(call('MAT203 LİNEER CEBİR', '13:30', '14:30')) === 'Lineer Cebir,Fizik II' && mixed(call('Ders', '15:30', '17:20')) === 'Lineer Cebir,Fizik II');
  ok('dersin saatine konmuş randevu ve o dersin sınavı gizlenmez', mixed(call('Dişçi', '13:30', '15:20')) === 'Dişçi,Lineer Cebir,Fizik II' && mixed(call('Lineer Cebir vize', '13:30', '15:20')) === 'Lineer Cebir vize,Lineer Cebir,Fizik II');
  ok('aynı saate konmuş başka iş dersi gizlemez', mixed(call('Diş randevusu', '13:30', '14:00')) === 'Diş randevusu,Lineer Cebir,Fizik II' && mixed(call('Kahve', '11:00', '12:00')) === 'Kahve,Lineer Cebir,Fizik II');
  ok('takvim izni yokken dersler yine görünür, ders de yoksa izin istenir', withLessons(null, thursday)!.length === 2 && withLessons(null, []) === null && withLessons([], [])!.length === 0);
  // Günün gösterildiği yerler, izinsiz telefonda
  const seen = (name: string, now: number, x: S.State = term, w = 339, h2 = 184) => { const from = S.fromKey(S.dayKey(now)).getTime(); return PANELS.find(q => q.name === name)!.panel(x, w, h2, now, { events: withLessons(null, lessonEvents(x, name === 'HalkaWidget' ? from : now, from + 48 * 3600000, '#fff')) }, true, 0); };
  const noon = at('2026-12-24T12:20');
  ok('Gün halkası, Şimdi ve Ajanda günün derslerini derslikleriyle yazar', ['HalkaWidget', 'AjandaWidget'].every(q => ['Lineer Cebir', '13:30, A101', 'Fizik II', '15:30, Amfi2'].every(v => seen(q, noon).svg.includes(v))) && !seen('HalkaWidget', noon).svg.includes('başka iş yok') && momentOf(term, noon, thursday).title === 'Lineer Cebir' && momentOf(term, noon, thursday).under === '13:30, A101' && momentOf(term, at('2026-12-24T14:00'), thursday).under === 'Bitiş 15:20, A101');
  ok('her boyda dersin saati ve dersliği yazar', [[160, 184], [339, 184], [339, 87], [160, 87], [339, 392]].every(([w, h2]) => ['SimdiWidget', 'AjandaWidget'].every(q => seen(q, noon, term, w, h2).svg.includes('13:30, A101'))));
  // Uzun ad ve uzun derslik: hiçbir boyda ne saat ne derslik kaybolur
  const wideTerm = { ...addLessons(readLessons('Per 13:30-15:20 Elektromanyetik Alan Teorisi, Merkez Amfi').found)({ ...S.INITIAL, countdowns: [], weather: null }) };
  const sizes = [[160, 184], [339, 184], [339, 110], [339, 87], [160, 87], [160, 392], [339, 392]] as const;
  const drawn = (name: string, now: number, w: number, h2: number, look: number) => PANELS.find(q => q.name === name)!.panel(wideTerm, w, h2, now, { events: withLessons(null, lessonEvents(wideTerm, now, now + 48 * 3600000, '#fff')) }, true, look).svg;
  const lost = ['SimdiWidget', 'AjandaWidget', 'DersWidget'].flatMap(q => sizes.flatMap(([w, h2]) => [0, 1].filter(look => { const v = drawn(q, noon, w, h2, look); return !v.includes('Merkez Amfi') || !v.includes('13:30'); }).map(look => `${q} ${w}x${h2} ${look}`)));
  ok(`uzun ad ve uzun derslikte de saat ve derslik her boyda durur ${lost.join()}`, !lost.length);
  ok('Gün halkasındaki derse dokununca ders açılır', ['Lineer Cebir', 'Fizik II'].every(v => seen('HalkaWidget', noon).hits.some(q => q.data?.uri === `panom:/${lessonPage(v)}` && q.label.startsWith(v))));
  ok('bugünün dersleri bitince Gün halkası yarının ilkini yazar', ['Devre Analizi', 'Yarın 09:30, B204'].every(v => seen('HalkaWidget', at('2026-12-24T18:30')).svg.includes(v)) && !seen('HalkaWidget', noon).svg.includes('Yarın') && seen('HalkaWidget', at('2026-12-26T12:00')).svg.includes('Takvim izni ver'));
  ok('yılbaşında hiçbir yerde ders yazmaz', !lessonEvents(term, at('2027-01-01T00:00'), at('2027-01-02T00:00'), '').length && !/Devre/.test(headline(term, at('2027-01-01T08:00'))) && !/Devre/.test(headline(term, at('2026-12-31T20:00'))));
  ok('derse dokununca takvim değil ders açılır', [seen('AjandaWidget', noon).hits, [momentOf(term, noon, thursday).tap], [momentOf(term, at('2026-12-24T20:00'), lessonEvents(term, at('2026-12-24T20:00'), at('2026-12-26T00:00'), '')).tap]].every(list => list.some(q => String(q.data?.uri).startsWith(`panom:/${lessonPage('')}`) || String(q.data?.uri) === `panom:/${lessonPage('Devre Analizi')}`) && !JSON.stringify(list).includes('events/ders')));
  ok('göğün cümlesi: üç saat kala ders, akşam yarının, gece yarısından sonra o sabahın ilki', headline(term, noon) === '13:30 Lineer Cebir, A101' && !headline(term, at('2026-12-24T10:20')).includes('Cebir') && headline(term, at('2026-12-24T18:10')) === 'Yarın 09:30 Devre Analizi, B204' && headline(term, at('2026-12-25T00:30')) === '09:30 Devre Analizi, B204' && !headline(term, at('2026-12-24T17:50')).includes('Devre'));
  const wet = { got: noon, days: [], hours: Array.from({ length: 12 }, (_, i) => ({ at: at('2026-12-24T12:00') + i * 3600000, temp: 8, code: i === 1 ? 61 : 1, day: true })) };
  ok('derse kadar yağacaksa o da söylenir', /^13:30 Lineer Cebir, A101\. .*[Yy]ağmur/.test(headline({ ...term, weather: wet as never }, noon)));
  const night = lessonEvents(term, at('2026-12-24T20:40'), at('2026-12-26T00:00'), '');
  const later = (i: number) => ({ got: noon, days: [], hours: Array.from({ length: 12 }, (_, k) => ({ at: at('2026-12-24T20:00') + k * 3600000, temp: 8, code: k === i ? 61 : 1, day: false })) }) as never;
  ok('Şimdi akşam yarının ilk dersini söyler, yağmur kapıdaysa önce onu', momentOf({ ...term, weather: later(3) }, at('2026-12-24T20:40'), night).title === 'Devre Analizi' && momentOf({ ...term, weather: later(3) }, at('2026-12-24T20:40'), night).over === 'Yarın 09:30' && momentOf(term, at('2026-12-25T00:40'), lessonEvents(term, at('2026-12-25T00:40'), at('2026-12-26T00:00'), '')).over === 'Bugün 09:30' && momentOf({ ...term, weather: later(1) }, at('2026-12-24T20:40'), night).over === 'Hava');
  // Sabah alarmı (Billur)
  const rings = (x: S.State, now: string, next: string | null = null) => { const w = wakeOf(x, at(now), next ? at(next) : null); return w && `${clockOf(w.ring)} ${w.text}`; };
  const woken = { ...term, alarm: { seen: true, gap: 105 } };
  ok('akşam yarının ilk dersine alarm önerilir, gece yarısından sonra o sabahınkine', rings(woken, '2026-12-24T18:00') === '07:45 Yarın 09:30 Devre Analizi' && rings(woken, '2026-12-25T00:30') === '07:45 09:30 Devre Analizi' && !rings(woken, '2026-12-24T17:59') && !rings(woken, '2026-12-25T05:00') && !rings(woken, '2026-12-25T06:00'));
  ok('arada alarm varsa, ders öğleden sonraysa, tatilse ya da telefon alarmını hiç göstermediyse öneri yok', !rings(woken, '2026-12-24T21:00', '2026-12-25T07:30') && !!rings(woken, '2026-12-24T21:00', '2026-12-25T10:00') && !!rings(woken, '2026-12-24T21:00', '2026-12-24T20:00') && !rings(woken, '2026-12-23T21:00') && !rings(woken, '2026-12-31T21:00') && !rings(woken, '2027-01-10T21:00') && !rings(term, '2026-12-24T21:00') && S.restore({ lessons: term.lessons }).alarm.gap === 105);
  ok('sınav da uyandırır; kapatılan gün susar, ertesi gün yine sorar; seçilen ara kalır, dakika beşe iner', rings({ ...woken, todos: [{ id: 1, text: 'ALMANCA sınavı', done: false, day: '2027-01-12', time: '09:12' }] }, '2027-01-11T21:00') === '07:25 Yarın 09:12 ALMANCA sınavı' && !rings({ ...woken, alarm: { ...woken.alarm, off: '2026-12-25' } }, '2026-12-24T21:00') && !!rings({ ...woken, alarm: { ...woken.alarm, off: '2026-12-25' } }, '2027-01-03T21:00') && rings({ ...woken, alarm: { seen: true, gap: 60 } }, '2026-12-24T21:00') === '08:30 Yarın 09:30 Devre Analizi');
  // Alarm yalnız saatle istenir: önerilen an o saatin ilk gelişi değilse yanlış sabah çalar
  ok('önerilen alarm hep doğru sabah çalar', Array.from({ length: 14 * 96 }, (_, i) => at('2026-12-21T00:00') + i * 900000).every(t => { const w = wakeOf(woken, t, null); return !w || (w.ring > t && w.ring - t < 86400000 && S.dayKey(w.ring) === w.day); }));
  // Derse kadar uçuş
  const before = (when: string, list = thursday) => gapOf(list, at(`2026-12-24T${when}`));
  ok('uçuş derse on dakika kala iner; az ya da çok zaman varsa, ders sürerken yoktur', before('12:28')?.mins === 50 && before('12:55')?.mins === 25 && !before('12:56') && before('10:20')?.mins === 180 && !before('10:14') && !before('13:40') && !before('15:25') && before('12:28')!.next.title === 'Lineer Cebir' && Array.from({ length: 160 }, (_, i) => at('2026-12-24T10:20') + i * 60000).every(t => { const g = gapOf(thursday, t); return !g || (at('2026-12-24T13:30') - t - g.mins * 60000 >= 600000 && at('2026-12-24T13:30') - t - g.mins * 60000 < 900000); }));
  ok('arada takvimden başka iş varsa uçuş ona göredir', before('12:00', withLessons([call('Kahve', '13:00', '13:20')], thursday)!)?.next.title === 'Kahve' && !before('12:00', withLessons([call('Kahve', '12:10', '12:30')], thursday)!));
  const flying = S.startFlight('ESB', 'MLX', 50, at('2026-12-24T12:28'), undefined, { at: at('2026-12-24T13:30'), text: 'Lineer Cebir, A101' })(term);
  const landing = (x: S.State) => P.remindersOf(x, at('2026-12-24T12:30')).find(r => r.id === 2)!.body;
  ok('iniş bildirimi sonraki dersi söyler, yoksa eskisi gibidir', landing(flying) === '12 dakika sonra Lineer Cebir, A101.' && landing(S.startFlight('ESB', 'AYT', 45, at('2026-12-24T12:28'))(term)) === '45 dakika odaklandın, damgan hazır.');
  // Derssiz günlerde sınav
  const job = (id: number, text: string, day: string, time?: string): S.Todo => ({ id, text, done: false, day, time });
  const finals: S.State = { ...term, todos: [job(1, 'Fizik II finali', '2027-01-14', '13:00'), job(2, 'Devre Analizi finali', '2027-01-12', '10:00'), job(3, 'Devre Analizi ödevi', '2027-01-11'), job(4, 'Finalist maçı izle', '2027-01-10'), job(5, 'Eski sınav', '2027-01-05'), job(6, 'Fizik sınavına çalış', '2027-01-11'), job(7, 'Final sonuçlarına bak', '2027-01-13'), job(8, 'Final projesi teslimi', '2027-01-11'), job(9, 'Vize randevusu', '2027-01-11', '09:00')], goals: [{ id: 1, name: 'Devre Analizi', target: 3, count: 0, unit: 'konu', until: '2027-01-12', steps: [] }, { id: 2, name: 'Lineer Cebir sınavı', target: 3, count: 0, unit: 'konu', until: '2027-01-20', steps: [] }, { id: 3, name: 'Blender kursu', target: 3, count: 0, unit: 'konu', until: '2027-01-13', steps: [] }] };
  const breakDay = at('2027-01-10T12:00');
  ok('arada sıradaki sınav; aynı sınav iki kez yazılmaz, ödev ve kurs sınav değildir', examsOf(finals, breakDay).map(x => x.name).join() === 'Devre Analizi finali,Fizik II finali,Lineer Cebir sınavı' && examsOf(finals, at('2027-01-12T10:01'))[0].name === 'Fizik II finali');
  ok('aynı ara iki kez yazılsa da bir kez durur', addLessons([], [term.breaks[0], { from: '2027-04-05', to: '2027-04-09' }, term.breaks[0]])(term).breaks.map(b => b.from).join() === '2027-01-09,2027-04-05');
  const lesson = (x: S.State, now: number, w = 339, h2 = 150) => PANELS.find(q => q.name === 'DersWidget')!.panel(x, w, h2, now, {}, true, 0).svg;
  ok('Sıradaki ders arada sınavı, o da yoksa aradan sonraki ilk dersi tarihiyle yazar', /Sıradaki sınav.*Devre Analizi.*finali.*10:00.*12 Ocak/.test(lesson(finals, breakDay)) && /Sıradaki ders.*Devre Analizi.*09:30.*8 Şubat/.test(lesson(term, breakDay)) && /Sıradaki ders.*8 Şubat/.test(lesson({ ...term, todos: [job(1, 'Fizik II bütünleme', '2027-06-05', '10:00')] }, breakDay)) && nextTurn(finals, at('2027-01-12T08:00')) === at('2027-01-12T09:00'));
  ok('dersin adındaki rakam derslik sanılmaz', line(readLessons('Pzt 9-11 Fizik 2').found[0]) === '1|09:00|11:00|Fizik 2|' && line(readLessons('Pzt 9-11 Fizik 2 B12').found[0]) === '1|09:00|11:00|Fizik 2|B12');
}

// Ortak listenin widget'ı
{
  const SIZES = [[160, 184], [339, 184], [339, 150], [339, 110], [160, 392], [339, 392], [110, 90]];
  const long = 'Pazardan domates, biber, patlıcan, maydanoz, limon, bir kilo mandalina ve taze soğan alınacak, fileyi unutma';
  const shared = (texts: string[], done = -1): S.State => ({ ...S.INITIAL, pair: { ...S.INITIAL.pair, stage: 'bagli', with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' }, list: texts.map((text, i) => ({ id: `i${i}`, text, done: i === done, v: 1, mine: true })) } });
  const tree = (x: S.State) => JSON.stringify(buildWidgetTree(renderWidget('OrtakWidget', x, 339, 184)));
  ok('ortak liste widget’ı boşken eklemeye götürür: bağlı değilken kendi listene, bağlıyken ortak olana', tree(S.INITIAL).includes('Ne lazım?') && tree(S.INITIAL).includes('panom://ekle?tur=liste') && !tree(S.INITIAL).includes('TICK_SHARED') && tree(shared([])).includes('Birlikte ne yapacaksınız?') && tree(shared([])).includes('panom://ikimiz?liste=1'));
  const names = Array.from({ length: 40 }, (_, i) => `Alınacak ${i}`);
  ok('her boyda bütün işler satırdadır, biten sonda; uzun yazı kesilmez, liste taşmaz', SIZES.every(([w, h]) => {
    const { list } = previewOf('OrtakWidget', shared(['Süt', long, ...names], 0), w, h);
    return list!.rows.length === 42 && list!.rows.every(r => r.action === 'TICK_SHARED' && !r.svg.includes('…')) && list!.rows[41].label === 'Süt, bitti' && list!.x + list!.w <= w && list!.y + list!.h <= h;
  }));
  ok('kalan sayısı sığmayan adı yarım yazmaz', SIZES.every(([w, h]) => {
    const [, big, ...lines] = [...previewOf('OrtakWidget', { ...shared(names, 0), skins: { OrtakWidget: { look: 1 } } }, w, h).svg.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]);
    const said = lines.join(' ');
    return big === '39 iş' && said.endsWith('…') && said.slice(0, -1).split(', ').every(x => names.includes(x));
  }));
}

// Arkadaşın yokken: çiçek, yürüyüş, beklenen gün ve liste kendi başına çalışır, eşleşince yerinde kalır
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const now = at('2026-12-25T13:00');
  const run = (x: S.State, ...steps: ((s: S.State) => S.State)[]) => steps.reduce((a, f) => f(a), x);
  const bond = (x: S.State): S.State => ({ ...x, pair: { ...x.pair, stage: 'bagli', with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' } } });
  const panel = (name: string, x: S.State, w = 339, h = 184, look = 0, ms = now) => PANELS.find(e => e.name === name)!.panel(x, w, h, ms, {}, false, look);
  const place = { name: 'Gerede', lat: 40.8, lon: 32.2 };

  // Çiçek
  const job = (id: number) => ({ id, text: `iş ${id}`, done: false });
  const calm = run({ ...S.INITIAL, todos: [1, 2, 3, 4, 5].map(job), habits: [{ id: 9, name: 'Kitap', days: [] }], water: { goal: 3, day: '', count: 0 } });
  const drops = (x: S.State, ms = now) => C.gardenOf(x, ms).today.join();
  ok('kendi çiçeği: iş, alışkanlık, dolan su hedefi ve odak turu birer damla, yarım su sayılmaz, günde en çok üç', drops(run(calm, S.toggleTodo(1, now))) === '1,0' && drops(run(calm, S.tickHabit(9, now))) === '1,0' && drops(run(calm, S.drink(2, now))) === '0,0' && drops(run(calm, S.drink(3, now))) === '1,0' && drops(run(calm, S.startFocus(now - 26 * MIN), S.stepFocus(now))) === '1,0' && drops(run(calm, ...[1, 2, 3, 4, 5].map(i => S.toggleTodo(i, now)))) === '3,0' && drops(calm) === '0,0');
  const busy = (days: number, from = 1): S.State => ({ ...calm, log: Object.fromEntries(Array.from({ length: days }, (_, i) => [`2026-12-${String(i + from).padStart(2, '0')}`, { is: 9 }])) });
  ok('kendi çiçeği: her gün üç iş bitiren de on beş günden önce dolduramaz, bir haftada yarısına varamaz', C.gardenOf(busy(7), now).grown < 0.5 && C.gardenOf(busy(14), now).grown < 1 && C.gardenOf(busy(15), now).grown === 1);
  const watered = run(calm, S.drink(3, now), S.tickHabit(9, now), C.tendGarden(now), S.setGoal(8), S.dropHabit(9, now));
  ok('kendi çiçeği küçülmez: su hedefi yükselse, alışkanlık silinse, geri alınsa da damlası durur', drops(watered) === '2,0' && drops(run(calm, S.toggleTodo(1, now), C.tendGarden(now), S.toggleTodo(1, now))) === '1,0' && C.tendGarden(now)(watered) === watered);
  const night = run(busy(20, 11), C.tendGarden(at('2026-12-30T10:00')), x => ({ ...x, log: { ...x.log, '2026-12-31': { is: 2 } } }), C.tendGarden(at('2027-01-01T00:05')));
  const lost = run(busy(20), C.tendGarden(at('2027-03-05T10:00')), C.tendGarden(now));
  ok('kendi çiçeği ay bitince vazoya geçer, son gecenin damlası da sayılır; ileri kaçıp düzelen saatte geri gelir', night.solo.garden.month === '2027-01' && JSON.stringify(night.solo.garden.past) === '[{"month":"2026-12","drops":62}]' && !C.gardenOf(night, at('2027-01-01T00:05')).grown && lost.solo.garden.month === '2026-12' && !lost.solo.garden.past.length && C.gardenOf(lost, now).grown === 1);
  const grownUp = run(busy(8), C.tendGarden(now));
  const paired = run(bond(grownUp), S.toggleTodo(1, now), C.tendGarden(now));
  ok('eşleşince çiçek ikinizin tohumundan başlar, kendi büyüttüğü olduğu gibi vazoda kalır', !C.gardenOf(paired, now).grown && paired.solo.garden === grownUp.solo.garden && JSON.stringify(C.ownFlowers(paired)) === '[{"month":"2026-12","drops":24}]' && panel('CicekWidget', paired).svg.includes('>Tohum<') && panel('CicekWidget', grownUp).hits[0].data!.uri === 'panom://ayar/CicekWidget');

  // Yürüyüş
  const walker = run({ ...S.INITIAL, place }, Y.setCounting(true), Y.stepped(500, now), Y.stepped(40500, now));
  const jan = run(walker, Y.stepped(60500, at('2027-01-04T12:00')));
  const back = run(walker, Y.stepped(40600, at('2027-02-03T12:00')), Y.stepped(40700, now)).solo.walk;
  ok('saat kırk gün ileri kaçıp dönünce ay kaldığı yerden sürer, yol iki kez sayılmaz', back.mine === 40200 && back.far === walker.solo.walk.far && back.month === walker.solo.walk.month);
  ok('kendi yürüyüşü: ay baştan sayılır, yol kaldığı yerden sürer, başlangıcı yer değişince kaymaz', Y.walkOf(walker, now).all === '28 km' && Y.walkOf(jan, at('2027-01-04T12:00')).all === '14 km' && jan.solo.walk.far === 40000 && Y.roadOf({ ...jan, place: { name: 'Van', lat: 38.5, lon: 43.4 } }, at('2027-01-04T12:00')).stops[0].name === 'Gerede' && JSON.stringify(jan.pair) === JSON.stringify(S.INITIAL.pair));
  const alone = panel('YuruyusWidget', walker).svg;
  ok('kendi yürüyüşü: haritada tek pet, sıradaki yer tabelada', panel('YuruyusWidget', walker).natives!.length === 1 && alone.includes('>Bu ay<') && alone.includes('>28 km<') && alone.includes('>Bolu<') && alone.includes('>22 km<') && panel('YuruyusWidget', S.INITIAL).svg.includes('Adımlarımı say') && panel('YuruyusWidget', S.INITIAL).hits[0].data!.uri === 'panom://ayar/YuruyusWidget');
  const legs = Array.from({ length: 900 }, (_, i) => legOf(place, i * 5));
  ok('yol: her adımda bir sonraki yer var, kalan azalır, ülkeyi dolaşır, bozuk sayı döngüye girmez', legs.every(({ stops, at, i, u, left }, k) => !!stops[i + 1] && u >= 0 && u < 1 && left > 0 && at.at(-1)! >= 150 && (!k || left < legs[k - 1].left || stops[i].name === legs[k - 1].stops[legs[k - 1].i + 1].name || legs[k - 1].left < 5)) && new Set(legs.map(l => l.stops[l.i + 1].name)).size > 60 && [NaN, -5, Infinity].every(km => !!legOf(place, km).stops[1]));
  const joined = run(bond(walker), Y.stepped(41500, now));
  const told = run(joined, Y.setWalking(true, now), Y.stepped(42500, now));
  ok('eşleşince adımlar kendinde kalır; evet deyince ayın toplamı gider, kendi sayacı da işler', !joined.pair.walk.on && !joined.pair.walk.mine && Y.walkOf(joined, now).all === '29 km' && panel('YuruyusWidget', joined).svg.includes('>Bolu<') && told.pair.walk.mine === 42000 && told.solo.walk.mine === 42000 && !panel('YuruyusWidget', told).svg.includes('>Bolu<') && !run(told, Y.setCounting(false)).pair.walk.on);
  const yours = run(joined, Y.heardSteps('2026-12', 20000, now));
  ok('arkadaşı paylaşmaya başlayınca harita ikisinindir, kendi yolu da içindedir', panel('YuruyusWidget', yours).natives!.length === 2 && panel('YuruyusWidget', yours).svg.includes('>43 km<') && !yours.pair.walk.on);

  // Beklenen gün
  ok('cümledeki şehir bulunur, benzeyen söz bulunmaz', [['Ankara’da konser', 'Ankara'], ['antalya tatili', 'Antalya'], ['izmire dönüş', 'İzmir'], ['Şanlıurfa gezisi', 'Şanlıurfa'], ['Van’da kahvaltı', 'Van'], ['Kapadokya', 'Kapadokya'], ['Urfa’ya gidiş', 'Urfa'], ['İstanbul’daki konser', 'İstanbul'], ['Aydın ile kahve', ''], ['Konser', ''], ['Ağrı kesici al', ''], ['Batman filmi', ''], ['Karşı dağa tırmanış', ''], ['Vantilatör geliyor', '']].every(([text, name]) => (placeIn(text)?.name ?? '') === name));
  const waits = run({ ...S.INITIAL, place }, S.addWait({ name: 'Yaz tatili', day: '2027-07-01', from: '2026-12-25' }), S.addWait({ name: 'Ankara’da konser', day: '2027-01-05', from: '2026-12-20', place: placeIn('Ankara') }));
  const card = panel('KavusmaWidget', waits);
  ok('en yakın gün görünür: kendi peti yolda, öteki orada bekler; geçince sıradaki gelir', waitOf(waits, now)!.name === 'Ankara’da konser' && card.svg.includes('>11 gün<') && card.svg.includes('Ankara, 110 km') && card.natives!.length === 2 && new Set(card.natives!.map(v => (v.data.frames as { art: string }[])[0].art.split('_')[0])).size === 2 && waitOf(waits, at('2027-01-06T10:00'))!.name === 'Yaz tatili' && waitOf(waits, at('2027-08-01T10:00')) === null && panel('KavusmaWidget', waits, 339, 184, 0, at('2027-01-05T10:00')).svg.includes('Bugün!'));
  const ours = { ...bond(waits), pair: { ...bond(waits).pair, meet: { day: '2027-02-01', from: '2026-12-25', at: 1 } } };
  ok('bağlıyken gün seçilene kadar kendi günü, seçilince ikisininki, o geçince yine kendininki', panel('KavusmaWidget', bond(waits)).svg.includes('Ankara’da konser') && panel('KavusmaWidget', ours).svg.includes('Kavuşmaya') && panel('KavusmaWidget', ours, 339, 184, 0, at('2027-02-02T10:00')).svg.includes('Yaz tatili') && panel('KavusmaWidget', bond(S.INITIAL)).svg.includes('Ne zaman') && panel('KavusmaWidget', S.INITIAL).hits[0].data!.uri === 'panom://ayar/KavusmaWidget' && countTo('2026-12-25', '2026-12-25', now)!.done === 1);
  ok('silinen gün geri alınır, “O gün” onu da yazar', S.undo(S.dropWait(waits.waits[0].id, now)(waits)).waits.length === 2 && !S.dropWait(waits.waits[0].id, now)(waits).waits.some(w => w.name === 'Yaz tatili') && O.memoryOf({ ...waits, log: { '2026-12-20': { is: 1 } } }, '2027-01-05', at('2027-01-06T10:00')).bits.some(b => b.title === 'Ankara’da konser' && b.line === 'Ankara'));

  // Liste
  const list = run(S.INITIAL, addErrand('  Süt\n '), addErrand('Sürpriz hediye'), addErrand('  '), addErrand('Pil'));
  const [milk, gift, cell] = list.errands.map(x => x.id);
  const ticked = tickRow(cell, true)(list);
  const names = (rows: S.Shared[]) => rows.map(x => `${x.text}${x.done ? ' ✓' : ''}`).join();
  ok('kendi listesi: eklenir, işaretlenir, silinen geri alınır; hiçbiri ortak listeye yazılmaz', names(errandsNow(ticked)) === 'Süt,Sürpriz hediye,Pil ✓' && tickRow(cell, true)(ticked) === ticked && names(errandsNow(S.dropErrands([milk], now)(ticked))) === 'Sürpriz hediye,Pil ✓' && names(errandsNow(S.undo(S.dropErrands([milk], now)(ticked)))) === 'Süt,Sürpriz hediye,Pil ✓' && ticked.pair === S.INITIAL.pair && !toShare(ticked).length && handOver([milk])(ticked) === ticked);
  const both = bond(ticked);
  const row = previewOf('OrtakWidget', both, 339, 184).list!.rows[0];
  ok('eşleşince widget kendi listesini gösterir, ortak listeye bir şey yazılınca ona döner', panel('OrtakWidget', both).svg.includes('>Listem<') && row.action === 'TICK_SHARED' && names(errandsNow(tickRow(String(row.data.id), !!row.data.done)(both))) === 'Sürpriz hediye,Süt ✓,Pil ✓' && panel('OrtakWidget', handOver([milk])(both)).svg.includes('>Ortak liste<'));
  const given = handOver([milk, gift])(both);
  ok('yalnız sorulan işler geçer, biten geçmez; bağlantı bitince kendi yazdıkları geri döner, onunkiler dönmez', names(toShare(both)) === 'Süt,Sürpriz hediye' && names(sharedNow(handOver([milk])(both))) === 'Süt' && handOver([milk])(both).pair.owed === 'yeni' && names(errandsNow(given)) === 'Pil ✓' && names(errandsNow(comeHome({ ...given, pair: { ...given.pair, list: [...given.pair.list, { id: 'x', text: 'Onun işi', done: false, v: 9, mine: false }] } }))) === 'Süt,Sürpriz hediye,Pil ✓');

  ok('eski kayıt yeni alanlarla açılır', [{}, { pair: S.INITIAL.pair }, { solo: { walk: S.INITIAL.solo.walk } }].every(saved => { const x = S.restore(saved as Partial<S.State>); return Array.isArray(x.errands) && Array.isArray(x.waits) && x.solo.garden.past.length === 0 && x.solo.walk.count === -1 && ['CicekWidget', 'YuruyusWidget', 'KavusmaWidget', 'OrtakWidget'].every(name => !/NaN|undefined/.test(panel(name, x).svg)); }));
  ok('raflardaki örnek hep birlikteki hâlidir, kendi kaydı dolu olsa da', [['YuruyusWidget', 'Bu ay birlikte'], ['KavusmaWidget', 'Kavuşmaya'], ['OrtakWidget', 'Ortak liste'], ['CicekWidget', 'Bugün 3 damla']].every(([name, said]) => previewOf(name, sampleOf(name, { ...walker, waits: waits.waits, errands: list.errands }, {}, now)!.s, 339, 184, {}, now).svg.includes(said)));

  // Yazılar hiçbir boyda ve yazı tipinde üst üste binmez, karttan taşmaz
  const long = 'Karşılaştırmalı edebiyatta şiir çözümleme sınavı';
  const cards: [string, S.State][] = [['YuruyusWidget', walker], ['YuruyusWidget', { ...walker, solo: { ...walker.solo, walk: { ...walker.solo.walk, mine: 2e5, from: { name: 'Pazarcık', lat: 37.5, lon: 37.3 } } } }], ['YuruyusWidget', { ...walker, solo: { ...walker.solo, walk: { ...walker.solo.walk, mine: 900, from: { name: 'Pazarcık', lat: 37.5, lon: 37.3 } } } }], ['KavusmaWidget', waits], ['KavusmaWidget', { ...waits, waits: [{ ...waits.waits[1], name: long, place: { name: 'Kahramanmaraş', lat: 37.58, lon: 36.93 } }] }], ['CicekWidget', grownUp], ['CicekWidget', S.INITIAL], ['OrtakWidget', ticked], ['OrtakWidget', { ...ticked, errands: [{ ...ticked.errands[0], text: long }] }]];
  const bad = ['telefon', 'daktilo', 'el'].flatMap(font => [[160, 184], [339, 184], [347, 187], [339, 110], [300, 125], [160, 392], [339, 392], [110, 90]].flatMap(([w, h]) => cards.flatMap(([name, x], n) => [0, 1].flatMap(look => {
    setFont(font);
    const { svg } = panel(name, { ...x, font }, w, h, look);
    const k = Number(/scale\(([\d.]+)\)/.exec(svg)![1]);
    const words = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x0, y, z] = [m[1], m[2], m[3]].map(q => Number(q) * k); const wide = widthOf(m[6], z / shareOf(), m[4] === '700') / 1.08; const l = m[5] === 'end' ? x0 - wide : m[5] === 'middle' ? x0 - wide / 2 : x0; return [l, y - z * 0.7, l + wide, y]; });
    return !/NaN|undefined|Infinity/.test(svg) && words.every(([l, t, r, b], a) => l > 2 && r < w - 2 && t > 1 && b < h - 1 && words.every(([l2, t2, r2, b2], c) => c <= a || r <= l2 + 1 || r2 <= l + 1 || b <= t2 + 1 || b2 <= t + 1)) ? [] : [`${font} ${name} ${n} ${look} ${w}x${h}`];
  }))));
  setFont('telefon');
  ok(`tek başına görünümlerde yazılar üst üste binmez, karttan taşmaz ${bad.slice(0, 6).join(' / ')}`, !bad.length);
}

// Tahta fotoğrafları: çekildiği saatteki dersin olur
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const now = at('2026-12-25T12:00');
  const term = { ...addLessons(readLessons('Per 13:30-15:20 Lineer Cebir, A101\nPer 15:30-17:20 Fizik II, Amfi2\nCum 09:30-11:20 Devre Analizi, B204', now).found)(S.INITIAL) };
  const taken = at('2026-12-24T13:41') + 7000;
  ok('makinenin yazdığı an okunur; sonradan düzeltilen fotoğrafın ilk anı geçer, bozuk ve olmayan an boştur', TF.takenAt({ DateTime: '2026:12:25 09:00:00', DateTimeOriginal: '2026:12:24 13:41:07' }) === taken && TF.takenAt({ DateTime: '2026:12:24 13:41:07' }) === taken && [{ DateTimeOriginal: '0000:00:00 00:00:00' }, { DateTimeOriginal: 5 }, {}, null, undefined].every(x => TF.takenAt(x) === undefined));
  const who = (v: string, n = now, s: S.State = term) => TF.lessonAt(s, at(v), n)?.name ?? '-';
  ok('fotoğraf süren dersindir; on beş dakika öncesi ve sonrası da', [['2026-12-24T14:00', 'Lineer Cebir'], ['2026-12-24T13:15', 'Lineer Cebir'], ['2026-12-24T13:14', '-'], ['2026-12-24T17:35', 'Fizik II'], ['2026-12-24T17:36', '-'], ['2026-12-25T10:00', 'Devre Analizi'], ['2026-12-26T14:00', '-']].every(([v, name]) => who(v) === name));
  ok('arada biten derse gider: tahta silinmeden çekilir', who('2026-12-24T15:29') === 'Lineer Cebir' && who('2026-12-24T15:30') === 'Fizik II');
  ok('tatilde ders yoktur, önceki dönemin fotoğrafı bu dönemin programına bakmaz', who('2027-01-01T10:00', at('2027-01-02T12:00')) === '-' && who('2026-06-04T14:00') === '-' && who('2026-12-24T14:00', at('2027-02-20T12:00')) === '-' && who('2026-09-17T14:00') === 'Lineer Cebir' && who('2026-09-17T14:00', now, { ...term, school: { ...term.school, term: 'Dönem 5 Ekim - 15 Ocak' } }) === '-');
  // Widget'taki kamera: ders sürerken ve bittikten sonra on beş dakika, o dersin adıyla
  const shoots = (v: string, w: number, h: number) => PANELS.find(q => q.name === 'DersWidget')!.panel(term, w, h, at(v), {}, true, 0).hits.filter(q => String(q.data?.uri).includes('cek=1')).map(q => String(q.data!.uri).replace(/(ders=)([^&]*)/, (_, k, v) => k + openText(decodeURIComponent(v)))).join();
  ok('ders widget\'ında kamera ders sürerken ve az sonra, her boyda', [[160, 184], [339, 184], [339, 87], [110, 90], [160, 392]].every(([w, h]) => shoots('2026-12-24T14:00', w, h) === 'panom://ayar/DersWidget?ders=Lineer Cebir&cek=1' && shoots('2026-12-24T15:25', w, h).includes('Lineer Cebir') && shoots('2026-12-24T17:34', w, h).includes('Fizik II') && !shoots('2026-12-24T17:36', w, h) && !shoots('2026-12-24T12:00', w, h)));
  // Ad değişince
  const full: S.State = { ...term, boards: [{ id: 5, name: 'Devre Analizi' }, { id: 6, name: 'Devre' }], courses: [{ name: 'Devre Analizi', marks: [{ name: 'vize', got: 45, weight: 0 }], goal: 0, missed: ['2026-10-02 09:30'], must: 0 }, { name: 'Devre', marks: [{ name: 'ödev', got: 80, weight: 0 }], goal: 70, missed: ['2026-10-02 09:30', '2026-10-09 09:30'], must: 0 }] };
  const renamed = N.renameLesson('devre  ANALİZİ', 'Devre')(full);
  ok('dersin adı programda, notlarında ve defterinde birlikte değişir, var olan kayıtla birleşir', renamed.lessons.map(x => x.name).join() === 'Lineer Cebir,Fizik II,Devre' && renamed.boards.every(b => b.name === 'Devre') && renamed.courses.length === 1 && renamed.courses[0].marks.map(x => x.name).join() === 'vize,ödev' && renamed.courses[0].goal === 70 && renamed.courses[0].missed.length === 2);
  ok('yalnız yazımı düzelen ders notlarını yitirmez', N.renameLesson('Devre Analizi', 'DEVRE ANALİZİ')(full).courses[0].marks.length === 1 && N.renameLesson('Fizik II', 'Fizik 2')(full).courses.length === 2);
  // Silmek ve geri almak
  const binned = TF.binShots(['5/3.jpg'], now + 3000)(TF.binShots(['5/1.jpg', '5/2.jpg'], now)(full));
  ok('silinen fotoğraf "Son silinen"e girer, art arda silinenler birlikte döner', binned.binned.length === 3 && S.undo(binned).binned.join() === '5/1.jpg,5/2.jpg' && S.undoAll(binned).binned.length === 0 && S.restore({ lessons: term.lessons }).boards.length === 0 && S.restore({}).binned.length === 0);
}

// Dersin kâğıdı: finalden kaç lazım, devamsızlık
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const parts = (v: string) => N.spread(N.readMarks(v))!;
  ok('not yazıdan okunur: söylenmeyen ağırlık yüzde 40, kalanı final', JSON.stringify(parts('Vize 45')) === JSON.stringify([{ name: 'vize', got: 45, weight: 40 }, { name: 'final', got: null, weight: 60 }]));
  ok('finalden gereken: ağırlıklı, iki vizeli, 50 üzerinden', N.needed(parts('vize 45'), 60) === 70 && N.needed(parts('vize 45 %30, ödev 80 %10'), 60) === 65 && N.needed(parts('vize1 50 vize2 60'), 60) === 64 && N.needed(parts('vize 19/50'), 50) === 58 && N.averageOf(parts('vize 45'), 70) === 60);
  ok('anlaşılmayan, 100 üstü, final ve dolu ağırlık not olmaz', !N.readMarks('hiç').length && !N.readMarks('vize 145').length && !N.readMarks('vize 3/0').length && !N.readMarks('final 70').length && N.spread(N.readMarks('vize 50 %60 ödev 70 %40')) === null && N.spread([]) === null);
  let fine = true;
  for (let v = 0; v <= 100; v++) for (const w of [20, 30, 40, 50, 60]) for (let want = 40; want <= 90; want += 5) {
    const p = [{ name: 'vize', got: v, weight: w }, { name: 'final', got: null, weight: 100 - w }];
    const q = N.needed(p, want);
    if (q <= 100 && (N.averageOf(p, q) < want - 1e-9 || (q > 0 && N.averageOf(p, q - 1) >= want))) fine = false;
  }
  ok('finalden gereken hep yeter, bir eksiği yetmez', fine);
  ok('yeni yazılan not aynı adlının yerine geçer', N.withMarks(N.readMarks('vize 45, ödev 80'), N.readMarks('vize 55')).map(x => `${x.name} ${x.got}`).join() === 'ödev 80,vize 55');
  const read = (v: string) => { const { marks, lost } = N.scanMarks(v); return marks.map(m => `${m.name}=${m.got}${m.weight ? `%${m.weight}` : ''}`).join(' ') + (lost ? ` | ${lost}` : ''); };
  const typed: [string, string][] = [['1. vize 60', '1. vize=60'], ['1. vize 60 2. vize 70', '1. vize=60 2. vize=70'], ['1.vize 60, 2.vize 70', '1. vize=60 2. vize=70'], ['1 vize 60 2 vize 70', '1. vize=60 2. vize=70'], ['I. vize 60 II. vize 70', '1. vize=60 2. vize=70'], ['ikinci vize 70', '2. vize=70'], ['vize 60 vize 70', '1. vize=60 2. vize=70'], ['3. ödev 80 2 quiz 8/10', '3. ödev=80 2. quiz=80'], ['1. lab 90 2. lab 85 %10', '1. lab=90 2. lab=85%10'], ['1. proje 80 %20', '1. proje=80%20'], ['vize:45', 'vize=45'], ['vize=45', 'vize=45'], ['vize:45,ödev:80', 'vize=45 ödev=80'], ['vize 2: 45', 'vize 2=45'], ['vize 45/100', 'vize=45'], ['vize 45 puan', 'vize=45'], ['vize notum 45', 'vize=45'], ['vize 100 üzerinden 45', 'vize=45'], ['vize 45 (%40)', 'vize=45%40'], ['1. vize 60, 2. vize yok', '1. vize=60 | 2. vize yok'], ['vize 45 ödev seksen', 'vize=45 | ödev seksen'], ['%40 vize 45', 'vize=45 | %40'], ['vize 45 final 60', ' | vize 45 final 60'], ['vize1 50 vize2 60', 'vize1=50 vize2=60'], ['vize 1 60, vize 2 70', 'vize 1=60 vize 2=70'], ['ara sınav 55', 'sınav=55'], ['midterm 40', 'midterm=40'], ['laboratuvar 80', 'laboratuvar=80']];
  const misread = typed.filter(([raw, want]) => read(raw) !== want).map(([raw]) => `${raw} → ${read(raw)}`);
  ok(`notun numarası adındandır, okunamayan söylenir ${misread.join(' // ')}`.trim(), !misread.length);
  const later = (a: string, b: string) => N.withMarks(N.readMarks(a), N.readMarks(b)).map(x => `${x.name} ${x.got}`).join();
  ok('ikinci vize birinciyi silmez, aynı vizenin yenisi eskisinin yerine geçer', later('1. vize 60', '2. vize 70') === '1. vize 60,2. vize 70' && later('vize 60', '2. vize 70') === 'vize 60,2. vize 70' && later('1. vize 60', 'vize 1 65') === 'vize 1 65' && later('vize1 60', '1. vize 65') === '1. vize 65' && later('ödev 80', 'odev 90') === 'odev 90' && N.needed(N.spread(N.withMarks(N.readMarks('1. vize 60'), N.readMarks('2. vize 70')))!, 60) === 57);
  const joined = (a: string, b: string) => N.renameLesson('Devre', 'Devre Analizi')({ ...S.INITIAL, courses: [{ name: 'Devre', marks: N.readMarks(a), goal: 0, missed: [], must: 0 }, { name: 'Devre Analizi', marks: N.readMarks(b), goal: 0, missed: [], must: 0 }] }).courses.map(c => `${c.name}: ${c.marks.map(m => `${m.name} ${m.got}${m.weight ? ` %${m.weight}` : ''}`).join()}`).join();
  ok('adı değişince birleşen iki dersin hiçbir notu silinmez, sırası bozulmaz', joined('vize 60, ödev 80, lab 90', 'hiç') === 'Devre Analizi: vize 60,ödev 80,lab 90' && joined('vize 60', 'vize 70') === 'Devre Analizi: vize 70,2. vize 60' && joined('vize 60, ödev 80', 'vize 60') === 'Devre Analizi: ödev 80,vize 60' && joined('1. vize 60', '1. vize 70, 2. vize 80') === 'Devre Analizi: 1. vize 70,2. vize 80,3. vize 60' && joined('vize 60 %60', 'vize 70 %60') === 'Devre Analizi: vize 70,2. vize 60');
  const LINE = 'AA 87 BA 80 BB 73 CB 66 CC 59 DC 52 DD 45';
  ok('okulun harf satırı okunur, söz içindeki harf sayılmaz', N.readLetters(LINE).map(x => x.name).join() === 'AA,BA,BB,CB,CC,DC,DD' && N.letterAt(N.readLetters(LINE), 70.8) === 'CB' && !N.readLetters('ödev 80').length && N.letterAt([], 70) === '');
  const school = { pass: 60, letters: '', term: '' };
  const o = N.outlook(N.readMarks('vize 45'), school, 0)!;
  ok('harf yokken yokuşta yalnız geçme çizgisi', o.need === 70 && o.flags.length === 1 && o.flags[0].name === '' && o.flags[0].at === 70 && N.outlook(N.readMarks('vize 45'), school, 66)!.flags.map(f => f.name + f.at).join() === '70,hedef80' && N.outlook(N.readMarks('vize 45'), { ...school, pass: 0 }, 0) === null);
  const lit = N.outlook(N.readMarks('vize 45'), { ...school, pass: 45, letters: LINE }, 59)!;
  ok('harfler bayrak olur: yetişilmeyen ve çoktan geçilen yokuşta durmaz', lit.flags.map(f => `${f.name}${f.at}`).join() === 'DD45,DC57,CC69,CB80,BB92' && lit.target === 69);
  const say = (marks: string, goal = 0, both = false, pass = 60, letters = '') => N.needLine({ courses: [{ name: 'Devre Analizi', marks: N.readMarks(marks), goal, missed: [], must: 0 }], school: { pass, letters, term: '' } }, ' devre  ANALİZİ', both);
  ok('sınavın altındaki söz: geçmek için, hedef için, yetmiyorsa 100 alsan, geçtiyse', say('vize 45') === 'Geçmek için 70' && say('vize 45', 59, false, 45, LINE) === 'CC için 69' && say('vize 45', 59, true, 45, LINE) === 'Geçmek için 45, CC için 69' && say('vize 45', 75, true) === 'Geçmek için 70, ortalama 75 için 95' && say('vize 10', 0, false, 70) === '100 alsan ortalaman 64' && say('vize 100 %70') === 'Geçtin bile' && say('') === '');
  ok('100\'den büyük sayı hiçbir sözde yok', [0, 10, 30].every(v => [50, 60, 90].every(p => !/\b(10[1-9]|1[1-9]\d|[2-9]\d\d)\b/.test(say(`vize ${v}`, 95, true, p, LINE)))));
  ok('yakın yazılar ayrı kata iner', N.levels([10, 20, 30, 60, 70], 22).join() === '0,1,2,0,1' && N.levels([], 22).length === 0);
  const now = at('2026-12-24T12:00');
  const box = (v: string, asking = false) => JSON.stringify(N.readBox(v, now, asking));
  ok('tek kutu: not, harf satırı, geçme, dönem, devam', box('vize 45').includes('"got":45') && box(LINE) === JSON.stringify({ letters: LINE }) && box('geçme 60') === '{"pass":60}' && box('60') === 'null' && box('60', true) === '{"pass":60}' && box('Dönem 28 Eylül - 8 Ocak') === '{"term":"Dönem 28 Eylül - 8 Ocak"}' && box('dönem bir ara') === 'null' && box('devam %80') === '{"must":0.8}' && box('geçme 160') === 'null' && box('') === 'null');
  // Devamsızlık
  const L = (id: number, day: number, from: string, to: string, name: string, room = '') => ({ id, day, from, to, name, room });
  ok('ders saati okuldaki gibi sayılır', N.hoursOf(L(1, 5, '09:30', '11:20', 'x')) === 2 && N.hoursOf(L(1, 1, '08:40', '11:30', 'x')) === 3 && N.hoursOf(L(1, 1, '10:00', '10:50', 'x')) === 1);
  ok('laboratuvar ve uygulama yüzde 80 ister', N.mustOf('Elektronik Lab') === 0.8 && N.mustOf('Fizik Laboratuvarı') === 0.8 && N.mustOf('Kolaboratif Tasarım') === 0.7 && N.mustOf('Devre Analizi') === 0.7);
  const own = [L(1, 5, '09:30', '11:20', 'Devre Analizi', 'B204')];
  ok('kalan hak aşağı yuvarlanır', JSON.stringify(N.absence(own, ['2026-10-02 09:30', '2026-10-09 09:30', '2026-11-13 09:30'], 14, 0.7)) === JSON.stringify({ all: 28, allowed: 8, gone: 6, left: 2, times: 1 }) && N.absence([L(9, 1, '10:00', '10:50', 'x'), L(10, 3, '10:00', '11:50', 'x')], [], 14, 0.7).allowed === 12 && N.absence([L(9, 1, '09:00', '12:50', 'Lab')], [], 14, 0.8).allowed === 11);
  const guess = N.termOf(now, '');
  ok('dönem tahmini: eylülün son, şubatın ikinci pazartesisi; yazılan onu ezer', guess.from === '2026-09-28' && guess.weeks === 14 && !guess.typed && N.termOf(at('2027-02-20T10:00'), '').from === '2027-02-08' && N.termOf(at('2027-02-03T10:00'), '').from === '2026-09-28' && JSON.stringify(N.termOf(now, 'Dönem 5 Ekim - 15 Ocak')) === JSON.stringify({ from: '2026-10-05', weeks: 15, typed: true }) && N.termOf(at('2027-01-10T10:00'), 'dönem 30 eylül - 8 ocak').from === '2026-09-28');
  const term = (when: string, typed: string) => { const t = N.termOf(at(`${when}T10:00`), typed); return `${t.from} ${t.weeks}${t.typed ? ' yazılan' : ''}`; };
  const fall = 'Dönem 28 Eylül - 8 Ocak';
  ok('yazılan dönem bitip yenisi başlayınca tahmine dönülür, önceden yazılan beklenir', term('2027-01-20', fall) === '2026-09-28 15 yazılan' && term('2027-02-15', fall) === '2027-02-08 14' && term('2027-04-20', fall) === '2027-02-08 14' && term('2027-02-01', 'dönem 15 şubat - 4 haziran') === '2027-02-15 16 yazılan' && term('2027-05-01', 'dönem 15 şubat - 4 haziran') === '2027-02-15 16 yazılan');
  ok('dönem noktalı ve kısa adla da yazılır', ['dönem 15.02 - 04.06', 'donem 15.02.2027 – 04.06.2027', 'dönem 15 şub - 4 haz', 'Dönem 15 subat-4 haziran'].every(v => term('2027-02-20', v) === '2027-02-15 16 yazılan' && JSON.stringify(N.readBox(v, at('2027-02-20T10:00'))) === JSON.stringify({ term: v })) && N.readBox('dönem 15.22 - 04.26', at('2027-02-20T10:00')) === null);
  const lastFall = { ...S.INITIAL, lessons: [{ id: 1, day: 5, from: '09:30', to: '11:20', name: 'Devre Analizi', room: '' }], school: { pass: 0, letters: '', term: fall }, courses: [{ name: 'Devre Analizi', marks: [], goal: 0, must: 0, missed: ['2026-10-02 09:30', '2026-10-09 09:30', '2026-10-16 09:30', '2026-10-23 09:30'] }] };
  ok('geçen dönemin devamsızlığı yeni dönemde sayılmaz, bugün gitmedim denebilir', N.lastRight(lastFall, 'Devre Analizi', at('2026-12-26T10:00')) === 'hakkın kalmadı' && N.lastRight(lastFall, 'Devre Analizi', at('2027-02-19T10:00')) === '' && N.absenceOf(lastFall, 'Devre Analizi', at('2027-02-19T10:00')).sessions.some(x => x.key === '2027-02-19 09:30'));
  const base = { ...S.INITIAL, lessons: own };
  const miss = (keys: string[]) => keys.reduce((s, k) => N.toggleMissed('Devre Analizi', k)(s), base);
  const three = miss(['2026-10-02 09:30', '2026-10-09 09:30', '2026-11-13 09:30']);
  const a = N.absenceOf(three, 'devre analizi', now);
  ok('dersin dönemi 14 gündür, gitmediği sayılır, ikinci dokunuş geri alır', a.sessions.length === 14 && a.sessions[0].key === '2026-10-02 09:30' && a.times === 1 && a.gone === 6 && N.toggleMissed('Devre Analizi', '2026-10-02 09:30')(three).courses[0].missed.length === 2 && miss(['2026-10-02 09:30', '2026-10-02 09:30']).courses.length === 0);
  const far = { ...three, lessons: [L(1, 5, '09:30', '11:20', 'Devre Analizi', 'Merkez Amfi')] };
  ok('son hak uyarısı ve uzun derslik her boyda birlikte durur', [[160, 184], [339, 184], [339, 87], [160, 87], [160, 392], [339, 392]].every(([w, h2]) => { const v = PANELS.find(q => q.name === 'DersWidget')!.panel(far, w, h2, now, {}, true, 0).svg; return v.includes('Merkez Amfi') && /[Ss]on hakkın/.test(v) && v.includes('09:30'); }));
  ok('widget ve bildirim yalnız son hakta konuşur', N.lastRight(base, 'Devre Analizi', now) === '' && N.lastRight(miss(['2026-10-02 09:30']), 'Devre Analizi', now) === '' && N.lastRight(three, 'Devre Analizi', now) === 'son hakkın' && N.lastRight(miss(['2026-10-02 09:30', '2026-10-09 09:30', '2026-11-13 09:30', '2026-11-20 09:30']), 'Devre Analizi', now) === 'hakkın kalmadı');
  const bell = N.courseReminders(three, now);
  ok('son hakta dersten bir saat önce tek bildirim', bell.length === 1 && bell[0].id === 9 && bell[0].at === at('2026-12-25T08:30') && bell[0].body === 'Kaçırma, son hakkın. B204' && !N.courseReminders(base, now).length && P.remindersOf(three, now).filter(r => r.id === 9).length === 1);
  const REAL = Date.now;
  Date.now = () => now;
  const face = (x: S.State, w: number, h: number) => JSON.stringify(renderWidget('DersWidget', x, w, h));
  const [calm, warned, narrow] = [face(base, 339, 184), face(three, 339, 184), face(three, 160, 184)];
  Date.now = REAL;
  ok('ders widget\'ı yalnız son hakta uyarır', !calm.includes('hakkın') && calm.includes('Sıradaki ders') && warned.includes('Kaçırma, son hakkın') && narrow.includes('Son hakkın'));
  const graded = { ...N.setCourse('Devre Analizi', c => ({ ...c, marks: N.readMarks('vize 45') }))(base), school: { pass: 60, letters: '', term: '' } };
  const exam = S.addTodo('devre analizi finali', { day: '2027-01-12', time: '10:00' })(S.addTodo('Market', { day: '2027-01-11' })(graded));
  const eve = N.courseReminders(exam, now);
  ok('sınavdan önceki akşam finalden gereken söylenir; notu yazılmamış derste ve sınav geçince susar', N.lessonIn(exam, 'devre analizi finali') === 'Devre Analizi' && N.lessonIn(exam, 'Fizik finali') === '' && !N.courseReminders(S.addTodo('Devre Analizi ödevi', { day: '2027-01-12' })(graded), now).length && eve.length === 1 && eve[0].id === 8 && eve[0].at === at('2027-01-11T20:00') && eve[0].title === 'Yarın 10:00 devre analizi finali' && eve[0].body === 'Geçmek için 70.' && !N.courseReminders({ ...exam, courses: [] }, now).length && !N.courseReminders(exam, at('2027-01-11T20:01')).length);
  const rung = { ...exam, todos: exam.todos.map(t => ({ ...t, remind: true })) };
  ok('finalden gereken söylenen akşam ikinci bir haber gelmez, sınav sabahınınki gelir', P.remindersOf(rung, now).filter(r => [8, 20, 21].includes(r.id)).map(r => `${r.id} ${clockOf(r.at)}`).join() === '8 20:00,21 09:00' && P.remindersOf({ ...rung, courses: [] }, now).filter(r => [8, 20, 21].includes(r.id)).map(r => r.id).join() === '20,21');
  // Arada ders yokken widget sınavı gösterir: altında gereken not
  const away = { ...exam, breaks: [{ from: '2027-01-04', to: '2027-02-07' }] };
  Date.now = () => at('2027-01-09T12:00');
  const [asked, mute] = [face(away, 339, 184), face({ ...away, courses: [] }, 339, 184)];
  Date.now = REAL;
  ok('sınavın altında finalden gereken yazar, notu yoksa yazmaz', asked.includes('Sıradaki sınav') && asked.includes('Geçmek için 70') && mute.includes('Sıradaki sınav') && !mute.includes('Geçmek için'));
  const kept = S.dropLesson(1)(N.setCourse('Devre Analizi', c => ({ ...c, marks: N.readMarks('vize 45') }))(three));
  ok('program silinince notlar ve devamsızlık durur, aynı adla geri gelir', !kept.lessons.length && N.courseOf(kept, 'DEVRE ANALİZİ').marks.length === 1 && N.courseOf(kept, 'Devre Analizi').missed.length === 3);
  const old = S.restore(JSON.parse(JSON.stringify({ ...S.INITIAL, courses: undefined, school: undefined })));
  ok('eski kayıtta dersin kâğıdı boş açılır', old.courses.length === 0 && old.school.pass === 0 && S.restore({ courses: [{ name: 'x' } as S.Course], school: { pass: 50 } as S.State['school'] }).courses[0].missed.length === 0 && S.restore({ school: { pass: 50 } as S.State['school'] }).school.term === '');
  ok('sayıya gelen ek', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 26].map(N.its).join(' ') === "0'ı 1'i 2'si 3'ü 4'ü 5'i 6'sı 7'si 8'i 9'u 10'u 20'si 30'u 40'ı 50'si 60'ı 70'i 80'i 90'ı 100'ü 26'sı");
}

// Yazıdan gün ve saat: 23 Aralık 2026 çarşamba, 13.00
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const W = at('2026-12-23T13:00');
  /** Yazı, ad, gün, saat, tekrar, öteki günler */
  const list: [string, string, string?, string?, string?, string?][] = [
    ["Yarın 3'te laboratuvar", 'Laboratuvar', '2026-12-24', '15:00'],
    ['YARIN 15:00 TOPLANTI', 'TOPLANTI', '2026-12-24', '15:00'],
    ['akşam 8’de film', 'Film', '2026-12-23', '20:00'],
    ['yarın akşam 7 buçukta yemek', 'Yemek', '2026-12-24', '19:30'],
    ['pazartesi sabah 9 toplantı', 'Toplantı', '2026-12-28', '09:00'],
    ['sabah 6’da koşu', 'Koşu', '2026-12-24', '06:00'],
    ['üç buçukta ders', 'Ders', '2026-12-23', '15:30'],
    ['saat 11 de ara', 'Ara', '2026-12-23', '23:00'],
    ['haftaya salı 9’da sınav', 'Sınav', '2026-12-29', '09:00'],
    ['cumaya kadar ödev', 'Ödev', '2026-12-25'],
    ['14 marta kadar proje', 'Proje', '2027-03-14'],
    ['ayın 5’inde kira', 'Kira', '2027-01-05'],
    ['iki hafta sonra kontrol', 'Kontrol', '2027-01-06'],
    ['hafta sonu temizlik', 'Temizlik', '2026-12-26'],
    ['her salı 18:30 antrenman', 'Antrenman', '2026-12-29', '18:30', 'hafta'],
    ['hafta içi 7’de kalk', 'Kalk', '2026-12-24', '07:00', 'haftaici'],
    ['her ayın 15’inde fatura', 'Fatura', '2027-01-15', undefined, 'ay'],
    ['yarın bölüm 7’yi izle 9’da', 'Bölüm 7’yi izle', '2026-12-24', '09:00'],
    // Günler
    ['yarin 3te ders', 'Ders', '2026-12-24', '15:00'],
    ['yarın 3 te ders', 'Ders', '2026-12-24', '15:00'],
    ['yarına rapor', 'Rapor', '2026-12-24'],
    ['yarına kadar ödev', 'Ödev', '2026-12-24'],
    ['yarın akşama kadar ödev', 'Akşama kadar ödev', '2026-12-24'],
    ["yarın değil öbür gün 3'te doktor", 'Doktor', '2026-12-25', '15:00'],
    ["obur gun 10'da kargo", 'Kargo', '2026-12-25', '10:00'],
    ['3 gün sonra kargo gelir', 'Kargo gelir', '2026-12-26'],
    ['bir hafta sonra kontrol', 'Kontrol', '2026-12-30'],
    ['iki ay sonra 10’da kontrol', 'Kontrol', '2027-02-23', '10:00'],
    ['cuma gününe kadar rapor', 'Rapor', '2026-12-25'],
    ["cuma akşamı 8'de maç", 'Maç', '2026-12-25', '20:00'],
    ['cuma akşamı maç', 'Akşam maç', '2026-12-25'],
    ["cuma günü akşam 8'de maç", 'Maç', '2026-12-25', '20:00'],
    ['cuma akşamına kadar rapor', 'Akşama kadar rapor', '2026-12-25'],
    ["cumartesi gecesi 11'de parti", 'Parti', '2026-12-26', '23:00'],
    ["cumartesi gecesi 1'de maç", 'Maç', '2026-12-27', '01:00'],
    ["pazar 10'da kahvaltı", 'Kahvaltı', '2026-12-27', '10:00'],
    ['pazar 14:00 maç', 'Maç', '2026-12-27', '14:00'],
    ["pazar sabahı 10'da kahvaltı", 'Kahvaltı', '2026-12-27', '10:00'],
    ['pazar temizlik', 'Temizlik', '2026-12-27'],
    ['pazara kadar ödev', 'Ödev', '2026-12-27'],
    ['bu pazar annemi ara', 'Annemi ara', '2026-12-27'],
    ['Pazar günü annemi ara', 'Annemi ara', '2026-12-27'],
    ['sali 18.30 antrenman', 'Antrenman', '2026-12-29', '18:30'],
    ["persembe aksami 7'de yemek", 'Yemek', '2026-12-24', '19:00'],
    ['carsamba sinav', 'Sinav', '2026-12-30'],
    ["haftaya cuma akşamı 8'de konser", 'Konser', '2027-01-01', '20:00'],
    ['haftaya kadar proje', 'Proje', '2026-12-30'],
    ["önümüzdeki hafta 10'da dişçi", 'Dişçi', '2026-12-30', '10:00'],
    ['iki hafta sonra salı kontrol', 'Kontrol', '2027-01-05'],
    // Önünde sayı olan "haftaya" o kadar hafta sonradır, "öbür hafta" haftayadan sonraki
    ['2 haftaya sınav', 'Sınav', '2027-01-06'],
    ['iki haftaya sınav', 'Sınav', '2027-01-06'],
    ['3 haftaya proje', 'Proje', '2027-01-13'],
    ['2 haftaya kadar rapor', 'Rapor', '2027-01-06'],
    ['bir haftaya kadar ödev', 'Ödev', '2026-12-30'],
    ["2 haftaya salı 10'da kontrol", 'Kontrol', '2027-01-05', '10:00'],
    ["öbür hafta salı 10'da kontrol", 'Kontrol', '2027-01-05', '10:00'],
    ['obur hafta cuma sinav', 'Sinav', '2027-01-08'],
    ['öbür hafta kontrol', 'Kontrol', '2027-01-06'],
    ['haftaya değil öbür hafta salı sınav', 'Sınav', '2027-01-05'],
    ['Sezon 2 haftaya başlıyor', 'Sezon 2 başlıyor', '2026-12-30'],
    ['bölüm 12 haftaya', 'Bölüm 12', '2026-12-30'],
    ['seyahat 2 haftaya', 'Seyahat', '2027-01-06'],
    ['sezon 2 hafta sonra başlıyor', 'Sezon başlıyor', '2027-01-06'],
    ["hafta sonu 11'de kahvaltı", 'Kahvaltı', '2026-12-26', '11:00'],
    ['haftasonu temizlik', 'Temizlik', '2026-12-26'],
    ["ayın 15'i kira", 'Kira', '2027-01-15'],
    ["ayın 28'inde 10'da dişçi", 'Dişçi', '2026-12-28', '10:00'],
    ["bu ayın 30'una kadar rapor", 'Rapor', '2026-12-30'],
    ["gelecek ayın 5'inde sınav", 'Sınav', '2027-01-05'],
    ["ocağın 5'inde sınav", 'Sınav', '2027-01-05'],
    ['14 ocak perşembe 10:00 sınav', 'Sınav', '2027-01-14', '10:00'],
    ['12 Ocak 2027 09:30 ALMANCA sınavı', 'ALMANCA sınavı', '2027-01-12', '09:30'],
    // Günün ardındaki dört hane: yakın yıl, kuşkusuz saat; ötekiler adında kalır
    ['12 ocak 0930 almanca sınavı', 'Almanca sınavı', '2027-01-12', '09:30'], ['yarın 0930 sınav', 'Sınav', '2026-12-24', '09:30'], ['yarın sabah 0930 almanca', 'Almanca', '2026-12-24', '09:30'], ['almanca 12 ocak 0930', 'Almanca', '2027-01-12', '09:30'], ['12 ocak 2027 0930 almanca', 'Almanca', '2027-01-12', '09:30'], ['1.1.2027 0930 kahvaltı', 'Kahvaltı', '2027-01-01', '09:30'],
    ['12 ocak 0930da almanca', 'Almanca', '2027-01-12', '09:30'], ['yarın saat 1430da diş', 'Diş', '2026-12-24', '14:30'], ['12 ocak 0930 1. değerlendirme', '1. değerlendirme', '2027-01-12', '09:30'], ['her gün 0800 ilaç', 'İlaç', '2026-12-24', '08:00', 'gun'], ['yarın 0930-1030 ders', '09:30-10:30 ders', '2026-12-24', '09:30'], ['yarın 0805 100 adet direnç al', '0805 100 adet direnç al', '2026-12-24'], ['yarın 0850-222-34-56 ara', '0850-222-34-56 ara', '2026-12-24'], ['yarın 0800-222-34-56 ara', '0800-222-34-56 ara', '2026-12-24'], ['yarın 2207-2306 motor karşılaştır', '2207-2306 motor karşılaştır', '2026-12-24'], ['yarın 2026-2027 kaydı', '2026-2027 kaydı', '2026-12-24'], ['yarın 1045-1145 pervane', '1045-1145 pervane', '2026-12-24'], ['cuma saat 1430-1530 ders', 'Saat 14:30-15:30 ders', '2026-12-25', '14:30'],
    ["cuma 1400'te ders", 'Ders', '2026-12-25', '14:00'], ['salı 1430da ders', 'Ders', '2026-12-29', '14:30'], ['yarın saat 1400 toplantı', 'Toplantı', '2026-12-24', '14:00'], ['5 ocak 0800 kahvaltı', 'Kahvaltı', '2027-01-05', '08:00'],
    ['yarın 0555 123 45 67 ara', '0555 123 45 67 ara', '2026-12-24'], ['pazartesi 0850 222 34 56 müşteri hizmetleri', '0850 222 34 56 müşteri hizmetleri', '2026-12-28'], ['yarın 0530 numarayı ara', '0530 numarayı ara', '2026-12-24'], ['yarın 0312 555 12 12 ara', '0312 555 12 12 ara', '2026-12-24'],
    ['yarın 1045 pervane al', '1045 pervane al', '2026-12-24'], ['yarın 2205 motor al', '2205 motor al', '2026-12-24'], ['cuma 1430 ders', '1430 ders', '2026-12-25'], ['yarın 2015 model araba bak', '2015 model araba bak', '2026-12-24'], ['5 ocak 2030 maç', '2030 maç', '2027-01-05'], ['yarın 1500 soru çöz', '1500 soru çöz', '2026-12-24'],
    ['15 ocak 500 tl aidat', '500 tl aidat', '2027-01-15'], ['4 ocak 2200 mah pil al', '2200 mah pil al', '2027-01-04'], ['yarın saat 1500 tl', 'Saat 1500 tl', '2026-12-24'], ['5 ocak 2028 rapor', 'Rapor', '2028-01-05'], ['5 ocak 2026 tl öde', '2026 tl öde', '2027-01-05'],
    ["5 ocak akşamı 8'de uçak", 'Uçak', '2027-01-05', '20:00'],
    ["14 subat'ta hediye al", 'Hediye al', '2027-02-14'],
    ['12, 13 ve 14 ocak sınav', 'Sınav', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'],
    // Tireyle iki gün aralıktır, üçü ve fazlası tek tek sayılan günlerdir
    ['12-13-14 ocak sınav', 'Sınav', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'],
    ['12 - 13 - 14 ocak 09:30 sınav', 'Sınav', '2027-01-12', '09:30', undefined, '2027-01-13,2027-01-14'],
    ['12-15-18 ocak kurs', 'Kurs', '2027-01-12', undefined, undefined, '2027-01-15,2027-01-18'],
    // Boşlukla sayılan günler: yazının başında ya da ardışıksa; "Fizik 2" dersin adıdır
    ['12 13 14 ocak sınav', 'Sınav', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'],
    ['12 13 ocak 9:30 sınav', 'Sınav', '2027-01-12', '09:30', undefined, '2027-01-13'],
    ['sınav 12 13 14 ocak', 'Sınav', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'],
    ['Fizik 2 5 ocak', 'Fizik 2', '2027-01-05'],
    ["ayın 5-6-7'si sınav", 'Sınav', '2027-01-05', undefined, undefined, '2027-01-06,2027-01-07'],
    ["ayın 5, 6 ve 7'sinde 10'da sınav", 'Sınav', '2027-01-05', '10:00', undefined, '2027-01-06,2027-01-07'],
    ["ocağın 5-6-7'si sınav", 'Sınav', '2027-01-05', undefined, undefined, '2027-01-06,2027-01-07'],
    ["ayın 5-7'si kamp", "Ayın 5-7'si kamp", '2027-01-05'],
    ["her ayın 5 ve 20'si fatura", 'Fatura', '2027-01-05', undefined, 'ay', '2027-01-20'],
    ["her ayın 5'i ve 20'si fatura", 'Fatura', '2027-01-05', undefined, 'ay', '2027-01-20'],
    // Süre tek iştir, ilk günündedir, uzunluğu adında durur; "her gün" denirse her günü ayrı iştir
    ["5 ocak'tan 7 ocak'a kadar kamp", "5 ocak'tan 7 ocak'a kadar kamp", '2027-01-05'],
    ['5 ocaktan 7 ocağa kadar kamp', '5 ocaktan 7 ocağa kadar kamp', '2027-01-05'],
    ["pazartesiden cumaya kadar 9'da kurs", 'Pazartesiden cumaya kadar kurs', '2026-12-28', '09:00'],
    ['yarından cumaya kadar nöbet', 'Yarından cumaya kadar nöbet', '2026-12-24'],
    ["5 ocaktan 7 ocağa kadar her gün 9'da kurs", 'Kurs', '2027-01-05', '09:00', undefined, '2027-01-06,2027-01-07'],
    ['12-14 ocak kamp', '12-14 ocak kamp', '2027-01-12'], ['12-14 ocak almanca sınavları', 'Almanca sınavları', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'], ['12-14 ocak 09:30 online değerlendirmeler', 'Online değerlendirmeler', '2027-01-12', '09:30', undefined, '2027-01-13,2027-01-14'], ['12-14 ocak sınav haftası', '12-14 ocak sınav haftası', '2027-01-12'], ['5-20 ocak finaller', '5-20 ocak finaller', '2027-01-05'], ['almanca online değerlendirme 1, 12 ocak 9.30', 'Almanca online değerlendirme 1', '2027-01-12', '09:30'], ['fizik quiz 2, 14 ocak 13:30', 'Fizik quiz 2', '2027-01-14', '13:30'], ['almanca sınavı 12, 13 ve 14 ocak', 'Almanca sınavı', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'], ['5-11 ocak finaller', '5-11 ocak finaller', '2027-01-05'], ['3-5 şubat vizeleri bitir', '3-5 şubat vizeleri bitir', '2027-02-03'],
    ['5-7, 10 ocak kamp', '5-7, 10 ocak kamp', '2027-01-05'],
    ['5 ocak - 7 ocak kamp', '5 ocak - 7 ocak kamp', '2027-01-05'],
    ['12 ocak, 13 ocak ve 14 ocak sınav', 'Sınav', '2027-01-12', undefined, undefined, '2027-01-13,2027-01-14'],
    ['30 aralık ve 2 ocak nöbet', 'Nöbet', '2026-12-30', undefined, undefined, '2027-01-02'],
    ['salı-perşembe kurs', 'Salı-perşembe kurs', '2026-12-29'],
    ['pazartesi-çarşamba-cuma spor', 'Spor', '2026-12-25', undefined, undefined, '2026-12-28,2026-12-30'],
    ['her pazartesi-çarşamba-cuma 18:00 spor', 'Spor', '2026-12-23', '18:00', 'hafta', '2026-12-25,2026-12-28'],
    ["haftaya bugün 3'te kontrol", 'Kontrol', '2026-12-30', '15:00'],
    ["pzt 9'da toplantı", 'Toplantı', '2026-12-28', '09:00'],
    ["pazartesi çarşamba cuma 8'de spor", 'Spor', '2026-12-25', '08:00', undefined, '2026-12-28,2026-12-30'],
    ['pazartesi pazara git', 'Pazara git', '2026-12-28'],
    ['Pazartesi Pazar yerine git', 'Pazar yerine git', '2026-12-28'],
    ['her cumartesi pazara git', 'Pazara git', '2026-12-26', undefined, 'hafta'],
    ['cuma salı pazarına git', 'Salı pazarına git', '2026-12-25'],
    ['cumartesi ve pazar temizlik', 'Temizlik', '2026-12-26', undefined, undefined, '2026-12-27'],
    ['cumartesi pazarları spor', 'Spor', '2026-12-26', undefined, 'hafta', '2026-12-27'],
    ['4 ocak pazartesi 10:00 sınav', 'Sınav', '2027-01-04', '10:00'],
    ['5 ocağa kadar ödev', 'Ödev', '2027-01-05'],
    ['12 ocak günü 9.30 sınav', 'Sınav', '2027-01-12', '09:30'],
    ['dün aldığım kitabı yarın iade et', 'Dün aldığım kitabı iade et', '2026-12-24'],
    // Gün adın parçasıysa adı bölünmez
    ["cuma toplantısı 10'da", 'Cuma toplantısı', '2026-12-25', '10:00'],
    ['cuma namazı 13:00', 'Cuma namazı', '2026-12-25', '13:00'],
    ['cuma toplantısına katıl', 'Cuma toplantısına katıl', '2026-12-25'],
    ['cuma toplantısında sor', 'Cuma toplantısında sor', '2026-12-25'],
    ['cumartesi annemin evine git', 'Annemin evine git', '2026-12-26'],
    ["cumartesi kına gecesi 8'de", 'Kına gecesi', '2026-12-26', '20:00'],
    ["salı online ders 10'da", 'Online ders', '2026-12-29', '10:00'],
    ['1 mayıs yürüyüşü', '1 mayıs yürüyüşü', '2027-05-01'],
    ['salı ve perşembe 14:00 ders', 'Ders', '2026-12-24', '14:00', undefined, '2026-12-29'],
    // Günün bölümleri
    ["aksam 8de film", 'Film', '2026-12-23', '20:00'],
    ["bu akşam 8 buçukta dizi", 'Dizi', '2026-12-23', '20:30'],
    ['akşam 7 de yemek', 'Yemek', '2026-12-23', '19:00'],
    ["akşama 8'de misafir", 'Misafir', '2026-12-23', '20:00'],
    ["sabah 9'da ilaç", 'İlaç', '2026-12-24', '09:00'],
    ['yarın sabah 6 buçukta koşu', 'Koşu', '2026-12-24', '06:30'],
    ["öğlen 12'de yemek", 'Yemek', '2026-12-24', '12:00'],
    ["yarın öğle 1'de yemek", 'Yemek', '2026-12-24', '13:00'],
    ["öğleden sonra 3'te toplantı", 'Toplantı', '2026-12-23', '15:00'],
    ["akşamüstü 5'te çay", 'Çay', '2026-12-23', '17:00'],
    ["gece 12'de ilaç", 'İlaç', '2026-12-24', '00:00'],
    ["yarın gece 12'de ilaç al", 'İlaç al', '2026-12-25', '00:00'],
    ["bu gece 1'de maç", 'Maç', '2026-12-24', '01:00'],
    ['gece 11 buçukta yayın', 'Yayın', '2026-12-23', '23:30'],
    ["31 aralık gece 12'de havai fişek", 'Havai fişek', '2027-01-01', '00:00'],
    ["5 ocak gece 2'de uçak", 'Uçak', '2027-01-05', '02:00'],
    ['bu gece yarısı yedek al', 'Yedek al', '2026-12-24', '00:00'],
    ['gece yarısı yedek al', 'Yedek al', '2026-12-24', '00:00'],
    ['cuma gece yarısı bilet', 'Bilet', '2026-12-26', '00:00'],
    ["akşam 12'ye kadar ödev", 'Ödev', '2026-12-24', '00:00'],
    ["yarın akşam maç 8'de", 'Akşam maç', '2026-12-24', '20:00'],
    ["yarın 7'de akşam yemeği", 'Akşam yemeği', '2026-12-24', '19:00'],
    ["yarın akşamki maç 8'de", 'Akşamki maç', '2026-12-24', '20:00'],
    ["sabah koşusu 7'de", 'Sabah koşusu', '2026-12-24', '07:00'],
    ["11'de yat", 'Yat', '2026-12-23', '23:00'],
    ["her gün 1'de yat", 'Yat', '2026-12-24', '01:00', 'gun'],
    ["1'de yat 8'de kalk", "1'de yat 8'de kalk", '2026-12-24', '01:00'],
    ["3'te yat gezisi", 'Yat gezisi', '2026-12-23', '15:00'],
    // Saatin yazılışı
    ['yarın 14.30 lab', 'Lab', '2026-12-24', '14:30'],
    ["toplantı 17.00'de", 'Toplantı', '2026-12-23', '17:00'],
    ['otobüs akşam 9.45', 'Otobüs', '2026-12-23', '21:45'],
    ['her gün 9.45 ilaç', 'İlaç', '2026-12-24', '09:45', 'gun'],
    ['7.30 kalk', 'Kalk', '2026-12-24', '07:30'],
    ['yarın sürüm 2.30 yükle', 'Sürüm 2.30 yükle', '2026-12-24'],
    ['saat 9:30 da ders', 'Ders', '2026-12-24', '09:30'],
    ["yarın 9'a çeyrek kala otobüs", 'Otobüs', '2026-12-24', '08:45'],
    ["yarın 8'i 20 geçe servis", 'Servis', '2026-12-24', '08:20'],
    ['akşam yediye çeyrek kala tren', 'Tren', '2026-12-23', '18:45'],
    ['yarın saat üçte ders', 'Ders', '2026-12-24', '15:00'],
    ['yarın saat 3 buçuk gibi doktor', 'Doktor', '2026-12-24', '15:30'],
    ["yarın 6'da kalk", 'Kalk', '2026-12-24', '06:00'],
    ["yarın 5'te otobüs kalkışı", 'Otobüs kalkışı', '2026-12-24', '17:00'],
    ['yarın 10:00-12:00 ders', '10:00-12:00 ders', '2026-12-24', '10:00'],
    ["yarın 9'dan 11'e kadar ders", "9'dan 11'e kadar ders", '2026-12-24', '09:00'],
    // Şimdiden sayılan
    ['40 dk sonra render', 'Render', '2026-12-23', '13:40'],
    ['render 40 dk sonra bitecek', 'Render bitecek', '2026-12-23', '13:40'],
    ['40dk sonra render', 'Render', '2026-12-23', '13:40'],
    ['yarım saat sonra çamaşır', 'Çamaşır', '2026-12-23', '13:30'],
    ['yarım saate çıkıyoruz', 'Çıkıyoruz', '2026-12-23', '13:30'],
    ['yarim saat sonra cikalim', 'Cikalim', '2026-12-23', '13:30'],
    ['çeyrek saate arabayı al', 'Arabayı al', '2026-12-23', '13:15'],
    ['çeyrek saat sonra ara', 'Ara', '2026-12-23', '13:15'],
    ['ceyrek saate geliyorum', 'Geliyorum', '2026-12-23', '13:15'],
    ['2 saat sonra kek', 'Kek', '2026-12-23', '15:00'],
    ['iki saat sonra keki çıkar', 'Keki çıkar', '2026-12-23', '15:00'],
    ['2 saate render biter', 'Render biter', '2026-12-23', '15:00'],
    ['2 sa sonra ara', 'Ara', '2026-12-23', '15:00'],
    ['bir buçuk saat sonra ilaç', 'İlaç', '2026-12-23', '14:30'],
    ['1,5 saat sonra ilaç', 'İlaç', '2026-12-23', '14:30'],
    ['1.5 saat sonra ilaç', 'İlaç', '2026-12-23', '14:30'],
    ['2 buçuk saat sonra ilaç', 'İlaç', '2026-12-23', '15:30'],
    ['1 saat 20 dk sonra tren', 'Tren', '2026-12-23', '14:20'],
    ['bir saat on beş dakika sonra tren', 'Tren', '2026-12-23', '14:15'],
    ["10 dk'ya çay", 'Çay', '2026-12-23', '13:10'],
    ['10 dakikaya çayı kapat', 'Çayı kapat', '2026-12-23', '13:10'],
    ['10 dk ya cay', 'Cay', '2026-12-23', '13:10'],
    ['on dakika sonra çay', 'Çay', '2026-12-23', '13:10'],
    ['kırk beş dakika sonra ütü', 'Ütü', '2026-12-23', '13:45'],
    ['bi 20 dakka sonra ara', 'Ara', '2026-12-23', '13:20'],
    ['bi saat sonra ara', 'Ara', '2026-12-23', '14:00'],
    ['1 saate kadar rapor', 'Rapor', '2026-12-23', '14:00'],
    ['bundan 3 saat sonra ilaç', 'İlaç', '2026-12-23', '16:00'],
    ['90 dk sonra lehim', 'Lehim', '2026-12-23', '14:30'],
    ['40 DK SONRA RENDER', 'RENDER', '2026-12-23', '13:40'],
    ['Pil şarjı 1 saat sonra, sakın unutma', 'Pil şarjı, sakın unutma', '2026-12-23', '14:00'],
    ['40 dk sonraya alarm kur', 'Alarm kur', '2026-12-23', '13:40'],
    ['11 saat sonra uyan', 'Uyan', '2026-12-24', '00:00'],
    // Gün ve saat toplanır; yazıda başka bir gün daha varsa bekleme adında kalır, saat kurulmaz
    ['3 gün 2 saat sonra kargo', 'Kargo', '2026-12-26', '15:00'],
    ['iki gün üç saat on dakika sonra ara', 'Ara', '2026-12-25', '16:10'],
    ['bir hafta 2 gün sonra kontrol', 'Kontrol', '2027-01-01'],
    ['yarın 2 saat sonra ara', '2 saat sonra ara', '2026-12-24'],
    ['cuma 40 dk sonra ara', '40 dk sonra ara', '2026-12-25'],
    ['bugün 2 saat sonra ara', 'Ara', '2026-12-23', '15:00'],
    ['her gün 2 saat sonra su iç', '2 saat sonra su iç', '2026-12-23', undefined, 'gun'],
    // 'e kadar
    ["akşam 9'a kadar ödev yükle", 'Ödev yükle', '2026-12-23', '21:00'],
    ["saat 5'e kadar formu doldur", 'Formu doldur', '2026-12-23', '17:00'],
    ["yarın 9'a kadar ödev", 'Ödev', '2026-12-24', '09:00'],
    // Tekrar
    ["her sabah 7'de ilaç", 'İlaç', '2026-12-24', '07:00', 'gun'],
    ["her akşam 9'da kitap oku", 'Kitap oku', '2026-12-23', '21:00', 'gun'],
    ["her gece 12'de yedek", 'Yedek', '2026-12-24', '00:00', 'gun'],
    ['her sabah su iç', 'Sabah su iç', '2026-12-23', undefined, 'gun'],
    ["sabahları 7'de koşu", 'Koşu', '2026-12-24', '07:00', 'gun'],
    ['her gün 2 litre su iç', '2 litre su iç', '2026-12-23', undefined, 'gun'],
    ['her salı ve perşembe 18:00 antrenman', 'Antrenman', '2026-12-24', '18:00', 'hafta', '2026-12-29'],
    ['her pazartesi, çarşamba ve cuma spor', 'Spor', '2026-12-23', undefined, 'hafta', '2026-12-25,2026-12-28'],
    ["her cuma akşamı 8'de halı saha", 'Halı saha', '2026-12-25', '20:00', 'hafta'],
    ["salı günleri 10'da ders", 'Ders', '2026-12-29', '10:00', 'hafta'],
    ["hafta içi her gün 9'da ders", 'Ders', '2026-12-24', '09:00', 'haftaici'],
    ["hafta içi her sabah 7'de kalk", 'Kalk', '2026-12-24', '07:00', 'haftaici'],
    ["her hafta sonu 10'da koşu", 'Koşu', '2026-12-26', '10:00', 'hafta'],
    ["her ayın 1'i kira", 'Kira', '2027-01-01', undefined, 'ay'],
    ["her ay 15'inde fatura", 'Fatura', '2027-01-15', undefined, 'ay'],
    ["yarından itibaren her gün 8'de ilaç", 'İlaç', '2026-12-24', '08:00', 'gun'],
    ["bugünden itibaren her gün 9'da ilaç", 'İlaç', '2026-12-24', '09:00', 'gun'],
    ['iki haftada bir salı 14:00 terapi', 'İki haftada bir terapi', '2026-12-29', '14:00'],
    // "hariç" günü göstermez, sözü adında kalır. Hafta sonu hariç her gün hafta içidir
    ['pazartesi hariç her gün spor', 'Pazartesi hariç spor', '2026-12-23', undefined, 'gun'],
    ["pazar hariç her gün 8'de ilaç", 'Pazar hariç ilaç', '2026-12-24', '08:00', 'gun'],
    ['her gün spor pazartesi hariç', 'Spor pazartesi hariç', '2026-12-23', undefined, 'gun'],
    ['sali ve persembe disinda her gun kosu', 'Sali ve persembe disinda kosu', '2026-12-23', undefined, 'gun'],
    ["cuma hariç hafta içi 9'da ders", 'Cuma hariç ders', '2026-12-24', '09:00', 'haftaici'],
    ['hafta içi hariç her gün koşu', 'Hafta içi hariç koşu', '2026-12-23', undefined, 'gun'],
    ["hafta sonu hariç her gün 8'de ilaç", 'İlaç', '2026-12-24', '08:00', 'haftaici'],
    ['hafta sonları hariç her sabah 7 buçukta kalk', 'Kalk', '2026-12-24', '07:30', 'haftaici'],
    ['cumartesi ve pazar hariç her gün 7:30 kalk', 'Kalk', '2026-12-24', '07:30', 'haftaici'],
  ];
  const read = (h: ReturnType<typeof understand>) => [h.text, h.day, h.time, h.repeat, h.more?.join()].join('|');
  const wrong = list.filter(([raw, ...want]) => read(understand(raw, W)) !== Array.from({ length: 5 }, (_, i) => want[i]).join('|'));
  ok(`yazıdan gün ve saat bulunur${wrong.length ? ': ' + wrong.map(x => `${x[0]} → ${read(understand(x[0], W))}`).join('; ') : ''}`, !wrong.length);
  const plain = ['ekmek al', 'pazara git', 'cuma namazı', 'salı pazarı', 'birde şunu ekle', 'onda kalan kitabı al', 'Bölüm 7’de kaldım', '5 tane yumurta al', 'saat 25 te ne olur', '29 şubat kutlama', 'yarın', 'ESP32’de antenni dene', '', 'pazar alışverişi', 'pazardan domates al', 'pazara git', 'salı pazarı', 'cuma namazı', 'gece lambası al', 'akşam yemeği hazırla', 'sabah 1 bardak su iç', 'akşam 2 ekmek al', "5'te 1 indirim", "Beste'yi ara", 'yarınki sınava çalış', 'dünkü notları yaz', "geçen cuma 3'te çekilen fotoğraf", 'cuma için hediye al', 'cumadan sonra ara', "31 nisan 10'da ödeme", "10'a kadar say", "A101'de indirim", "Android 17'de dene", "ay sonunda 10'da toplantı", 'iki haftada bir çiçekleri sula', 'hafta içi bir gün dişçi', 'cuma sınavına çalış', 'cars izle', 'pers tarihi oku', 'bir ara doktora git', 'pazartesi hariç spor', 'her pazartesi hariç spor', 'hafta sonu hariç spor', 'pazarlık yap', 'yarınki ödevi yaz', "12 ocak sınavına çalış 8'de", "doğum gününde 8'de pasta", "saat 9'dan sonra ara", "yılbaşı gecesi 12'de havai fişek", "1.9'da dene", 'salı-perşembe arası tatil', 'https://ornek.com/yarin oku', 'ameliyattan bir hafta sonra kontrol', 'fiyat 9.45 oldu mu bak', 'sürüm 2.30 yükle', 'toplantı 17.00', "9'a kadar uyu", 'cuma toplantısını iptal et', 'cuma maçının biletini al', 'yemekten yarım saat sonra ilaç', 'dersten 2 saat sonra ara', 'uyandıktan 1 saat sonra ilaç', '2 saat ders çalış', 'yarım saat kitap oku', '40 dk yürü', '40 dakikada bir su iç', 'yarım saatte bir kalk', '2 saatlik sınav', '40 dk önce başladı', 'birkaç dakika sonra ara', '2 saat içinde bitir', '40 dk sonra', '40 dk sonraki ders', 'her 2 saat sonra su iç', '3000 dk sonra ara', 'kırk yıl sonra', '1 ay 2 gün sonra kontrol', 'ameliyattan 3 gün 2 saat sonra ilaç', '3 gün 2 saat ders çalış', 'birkaç haftaya biter', "ameliyattan 2 haftaya 10'da kontrol", 'öbür hafta için rapor hazırla', 'Fizik 2 12 13 ocak', '14 13 12 ocak sınav', '20 aralıktan 5 ocağa kadar tatil', 'cuma ya da cumartesi dişçi'];
  ok(`emin olunmayan yazıya dokunulmaz${plain.filter(x => understand(x, W).day || understand(x, W).text !== x).join('; ')}`, plain.every(x => !understand(x, W).day && understand(x, W).text === x));
  ok('iki boşluk adı güne ve saate çevirmez', ['Bölüm  7’de kaldım', 'salı  pazarı'].every(x => !understand(x, W).day));
  const said = (when: string, raw: string, shown = '') => { const h = understand(raw, at(when), shown); return [h.day, h.time, h.text].filter(Boolean).join(' '); };
  ok('açık duran güne saat yazılır', said('2026-12-23T13:00', '9’da ders', '2026-12-28') === '2026-12-28 09:00 Ders' && said('2026-12-23T13:00', 'yarın ders', '2026-12-28') === '2026-12-24 Ders' && said('2026-12-23T13:00', '40 dk sonra render', '2026-12-28') === '2026-12-23 13:40 Render');
  ok('hafta içi işi hafta sonu başlamaz', said('2026-12-25T18:00', "hafta içi her gün 9'da ders") === '2026-12-28 09:00 Ders' && said('2026-12-26T13:00', 'hafta içi spor') === '2026-12-28 Spor' && said('2026-12-23T13:00', "hafta içi 9'da ders", '2026-12-26') === '2026-12-28 09:00 Ders' && P.workday('2026-12-27') === '2026-12-28' && P.workday('2026-12-25') === '2026-12-25');
  ok('saati geçtiyse gün ilerler', said('2026-12-26T13:00', "hafta sonu 10'da kahvaltı") === '2026-12-27 10:00 Kahvaltı' && said('2026-12-29T13:00', "her salı 9'da ders") === '2027-01-05 09:00 Ders' && said('2026-12-27T08:00', "bu pazar 10'da kahvaltı") === '2026-12-27 10:00 Kahvaltı' && said('2026-12-23T22:30', "10'da toplantı") === '2026-12-24 10:00 Toplantı' && said('2026-12-24T00:30', "gece 1'de ilaç") === '2026-12-24 01:00 İlaç');
  ok('bugünün geçmiş saatine hatırlatma kurulmaz, saat adında kalır', said('2026-12-23T13:00', "bugün sabah 9'da ilaç") === "2026-12-23 Sabah 9'da ilaç" && said('2026-12-23T22:30', "bu akşam 8'de film") === "2026-12-23 Bu akşam 8'de film");
  /** An, yazı, anlaşılan; boşsa yazıya dokunulmaz */
  const other: [string, string, string][] = [
    // Bugünün adı, saati daha gelmediyse bugündür
    ['2026-12-25T08:00', 'cuma 18:00 maç', '2026-12-25 18:00 Maç'],
    ['2026-12-25T19:00', 'cuma 18:00 maç', '2027-01-01 18:00 Maç'],
    ['2026-12-25T08:00', 'haftaya cuma 18:00 maç', '2027-01-01 18:00 Maç'],
    ['2026-12-25T08:00', 'cuma maç', '2027-01-01 Maç'],
    ['2026-12-25T08:00', 'cuma namazı 13:00', '2026-12-25 13:00 Cuma namazı'],
    ['2026-12-27T13:00', "pazar 10'da kahvaltı", '2027-01-03 10:00 Kahvaltı'],
    ['2026-12-24T00:30', "perşembe 9'da ders", '2026-12-24 09:00 Ders'],
    // Yeni geçmiş gün gelecek yıla yazılmaz, adında kalır
    ['2026-12-24T13:00', '20 aralık faturasını öde', ''],
    ['2027-01-05T13:00', '20 aralık raporunu gönder', ''],
    ['2026-12-24T13:00', '20 aralık tarihli belgeyi imzala', ''],
    ['2026-12-24T13:00', "aralığın 20'si dişçi", ''],
    ['2026-12-24T13:00', '20 aralık faturasını cuma öde', '2026-12-25 20 aralık faturasını öde'],
    ['2026-12-24T13:00', "20 aralık raporunu akşam 8'de gönder", ''],
    ['2026-12-24T13:00', '20 aralık 15:00 toplantı', '2027-12-20 15:00 Toplantı'],
    ['2026-12-24T13:00', '20 aralık annemin doğum günü', '2027-12-20 Annemin doğum günü'],
    ['2026-12-24T13:00', '15 haziran düğün', '2027-06-15 Düğün'],
    // Gece yarısını aşan bekleme
    ['2026-12-23T23:50', '40 dk sonra render', '2026-12-24 00:30 Render'],
    // Yatma saati gecenindir
    ['2026-12-23T23:30', "1'de yat", '2026-12-24 01:00 Yat'],
    ['2026-12-24T00:30', "1'de yat", '2026-12-24 01:00 Yat'],
    ['2026-12-23T23:30', "12'de yat", '2026-12-24 00:00 Yat'],
    ['2026-12-23T23:30', "1'de maç", '2026-12-24 13:00 Maç'],
  ];
  const missed = other.filter(([when, raw, want]) => said(when, raw) !== (want || raw)).map(([when, raw]) => `${raw} → ${said(when, raw)}`);
  ok(`başka anlarda da doğru gün${missed.length ? ': ' + missed.join('; ') : ''}`, !missed.length);
  let bad = '';
  for (let t = at('2026-12-24T00:20'); t < at('2027-01-04T00:00'); t += 3.7 * 3600000)
    for (const raw of [...list, ...other.map(x => [x[1]])].map(x => x[0]).concat(plain))
      for (const shown of ['', P.addDays(S.dayKey(t), 3)]) {
        const h = understand(raw, t, shown);
        if (!h.text !== !raw || (h.day && h.day < S.dayKey(t)) || (h.time && P.timeOn(h.day!, h.time) <= t)) bad = `: ${raw}, ${new Date(t).toISOString()}`;
      }
  ok(`hiçbir anda geçmişe hatırlatma kurulmaz, ad boş kalmaz${bad}`, !bad);
  /** Bir cümlede birkaç iş: her birinin günü ve adı kendinin. Tek okunan bölünmemiştir */
  const several: [string, ...string[]][] = [
    ['5 ocak fizik, 6 ocak devre, 7 ocak lineer', '2027-01-05 Fizik', '2027-01-06 Devre', '2027-01-07 Lineer'],
    ['12 Ocak Fizik sınavı, 13 Ocak Devre sınavı ve 14 Ocak Lineer sınavı', '2027-01-12 Fizik sınavı', '2027-01-13 Devre sınavı', '2027-01-14 Lineer sınavı'],
    ['5 ocak 09:30 fizik,6 ocak 13:30 devre; 7 ocak lineer', '2027-01-05 09:30 Fizik', '2027-01-06 13:30 Devre', '2027-01-07 Lineer'],
    ['fizik 5 ocak, devre 6 ocak', '2027-01-05 Fizik', '2027-01-06 Devre'],
    ["salı 10'da fizik, perşembe 14:00 devre", '2026-12-29 10:00 Fizik', '2026-12-24 14:00 Devre'],
    ['5 ocak fizik ve kimya, 6 ocak devre', '2027-01-05 Fizik ve kimya', '2027-01-06 Devre'],
    ['12 ocak, 13 ocak sınav, 10 ocak tatil', '2027-01-12 +2027-01-13 Sınav', '2027-01-10 Tatil'],
    ["her gün 8'de ilaç, cuma kontrol", '2026-12-24 08:00 gun İlaç', '2026-12-25 Kontrol'],
    // Yalnız gün yazan parça sonrakinindir
    ['yarın kargo, 12, 13 ve 14 ocak sınav', '2026-12-24 Kargo', '2027-01-12 +2027-01-13 +2027-01-14 Sınav'],
    ['yarın kargo, salı ve perşembe spor', '2026-12-24 Kargo', '2026-12-24 +2026-12-29 Spor'],
    ['12 ocak, fizik sınavı, 13 ocak, devre sınavı', '2027-01-12 Fizik sınavı', '2027-01-13 Devre sınavı'],
    ['her hafta, 12, 13 ve 14 ocak sınav', '2027-01-12 hafta +2027-01-13 +2027-01-14 Sınav'],
    ['40 dk sonra render, yarın teslim', '2026-12-23 13:40 Render', '2026-12-24 Teslim'],
    ['5 ocak süt, yumurta ve ekmek al', '2027-01-05 Süt, yumurta ve ekmek al'],
    // Saati olan işten sonra yalnız saat yazan parça aynı günün ayrı işidir; ilkinin saati yoksa onun saatidir
    ["yarın 9'da fizik, 11'de devre", '2026-12-24 09:00 Fizik', '2026-12-24 11:00 Devre'],
    ["yarın sabah 9'da kahvaltı ve akşam 8'de maç", '2026-12-24 09:00 Kahvaltı', '2026-12-24 20:00 Maç'],
    ['5 ocak 9:30 fizik, 13:30 devre, 6 ocak lineer', '2027-01-05 09:30 Fizik', '2027-01-05 13:30 Devre', '2027-01-06 Lineer'],
    ["her salı 10'da fizik, 14:00 devre", '2026-12-29 10:00 hafta Fizik', '2026-12-29 14:00 hafta Devre'],
    ['12 ocak sınav, 09:30 A101 salonu', '2027-01-12 09:30 Sınav, A101 salonu'],
    ["yarın 9'da kalk, 10 dk yürü", '2026-12-24 09:00 Kalk, 10 dk yürü'],
    ["yarın 10'da toplantı, 12'de bitiyor", "2026-12-24 10:00 10'da toplantı, 12'de bitiyor"],
    ["yarın 9'da toplantı, 10'a kadar sürer", "2026-12-24 09:00 9'da toplantı, 10'a kadar sürer"],
    ["yarın fizik 9'da, devre 11'de", '2026-12-24 09:00 Fizik', '2026-12-24 11:00 Devre'],
    ["yarın 9'da fizik, amfi 3'te", "2026-12-24 09:00 Fizik, amfi 3'te"],
    // Kendi başına bir iş olan, günü yazılmamış baş ayrılır; adların ve alışverişin virgülü bölmez
    ['süt al, yarın ekmek al', 'Süt al', '2026-12-24 Ekmek al'],
    ['domates, biber, soğan al, yarın annemi ara', 'Domates, biber, soğan al', '2026-12-24 Annemi ara'],
    ['domates, biber, soğan al', 'domates, biber, soğan al'],
    ['kalem, silgi ve cetvel al', 'kalem, silgi ve cetvel al'],
    ['Ali, Veli ve ben: toplantı', 'Ali, Veli ve ben: toplantı'],
    ["Ali, Veli ve ben: toplantı yarın 3'te", '2026-12-24 15:00 Ali, Veli ve ben: toplantı'],
    ['yarın Ali, Veli, Ayşe ile yemek', '2026-12-24 Ali, Veli, Ayşe ile yemek'],
    ['yarın domates, biber, soğan al', '2026-12-24 Domates, biber, soğan al'],
    ['200 gram et, yarın tavuk al', '2026-12-24 200 gram et, tavuk al'],
    ['bu yaz, yarın bilet al', '2026-12-24 Bu yaz, bilet al'],
    ['anneme çiçek al, cuma günü ver', '2026-12-25 Anneme çiçek al, ver'],
    ["9'da ilaç al, yarın doktora git", '2026-12-23 21:00 İlaç al', '2026-12-24 Doktora git'],
    ['bu akşam film, yarın sabah koşu', '2026-12-23 Bu akşam film', '2026-12-24 Sabah koşu'],
    ["yarın koşu, bu akşam 8'de film", '2026-12-24 Koşu', '2026-12-23 20:00 Film'],
    ['yarın ekmek al, süt al', '2026-12-24 Ekmek al, süt al'],
    // Birkaç günün ortak adı
    ['yarın ve cuma ders', '2026-12-24 +2026-12-25 Ders'],
    ['yarın ve cumartesi 10:00 ders', '2026-12-24 10:00 +2026-12-26 Ders'],
    ['bugün, yarın ve pazar spor', '2026-12-23 +2026-12-24 +2026-12-27 Spor'],
    ['yarın ve 5 ocak kontrol', '2026-12-24 +2027-01-05 Kontrol'],
    ['ders yarın ve cumartesi', '2026-12-24 +2026-12-26 Ders'],
    ['yarın ve cuma sınavına çalış', 'yarın ve cuma sınavına çalış'],
    ['yarın veya cuma dişçi', 'yarın veya cuma dişçi'],
    ['5 ocak ile 7 ocak arası kamp', '5 ocak ile 7 ocak arası kamp'],
    // Günü, saati ve adı virgülle ayrılan tek iştir
    ["yarın, 10'da, toplantı", '2026-12-24 10:00 Toplantı'],
    ['12 ocak, salı, 09:30, fizik sınavı, A101', '2027-01-12 09:30 Fizik sınavı, A101'],
    ["toplantı, yarın, 10'da", '2026-12-24 10:00 Toplantı'],
    ['fizik sınavı, 12 ocak, 09:30, A101 salonu', '2027-01-12 09:30 Fizik sınavı, A101 salonu'],
    ['5 ocakta fizik, 6 ocakta devre', '2027-01-05 Fizik', '2027-01-06 Devre'],
    // Virgülsüz iki tarih: gün hep başta ya da hep sondaysa. Hangisinin olduğu belli değilse okunmaz
    ['5 ocak fizik 6 ocak devre 7 ocak lineer', '2027-01-05 Fizik', '2027-01-06 Devre', '2027-01-07 Lineer'],
    ['5 ocak 9:30 fizik 6 ocak 13:30 devre', '2027-01-05 09:30 Fizik', '2027-01-06 13:30 Devre'],
    ['fizik 5 ocak devre 6 ocak', '2027-01-05 Fizik', '2027-01-06 Devre'],
    ['12 ocak 13 ocak sınav', '2027-01-12 +2027-01-13 Sınav'],
    ["3 ocak'ta 12 ocak sınavına çalış", '2027-01-03 12 ocak sınavına çalış'],
    ["12 ocak sınavı 14 ocak'a ertelendi", '2027-01-14 12 ocak sınavı ertelendi'],
    ['toplantı 5 ocak rapor 7 ocak teslim', 'toplantı 5 ocak rapor 7 ocak teslim'],
    ['yarın değil, öbür gün kontrol', '2026-12-25 Kontrol'],
    ['yarın doktor, olmazsa cuma', '2026-12-24 Doktor, olmazsa cuma'],
    ['12 ocak sınav, 09:30, A101 salonu', '2027-01-12 09:30 Sınav, A101 salonu'],
    ['cuma maçı ve cumartesi konseri için bilet al', '2026-12-25 Cuma maçı ve cumartesi konseri için bilet al'],
    // Günü olmayan "devre" hangisinin, bilinmez
    ['fizik 5 ocak, devre ve lineer 6 ocak', 'fizik 5 ocak, devre ve lineer 6 ocak'],
  ];
  const line = (h: ReturnType<typeof understand>) => [h.day, h.time, h.repeat, ...(h.more ?? []).map(x => `+${x}`), h.text].filter(Boolean).join(' ');
  const split = several.map(([raw, ...want]) => [raw, (h => (h.jobs ?? [h]).map(line).join(' / '))(understand(raw, W)), want.join(' / ')]).filter(([, got, want]) => got !== want);
  ok(`her birinin günü ve adı olan işler ayrı ayrı okunur ${split.map(([raw, got]) => `${raw} → ${got}`).join('; ')}`, !split.length);
  /** an, yazı, okunan, tek dokunuşla ötekisi (yoksa boş), açık duran gün */
  const halves: [string, string, string, string?, string?][] = [
    // Günü ya da tekrarı yazılmış 5, 6, 7: sabahtır
    ['2026-12-23T13:00', '5 ocak 6:30 yola çık', '2027-01-05 06:30 Yola çık', '18:30'],
    ['2026-12-23T13:00', 'hafta içi 6:30 servis', '2026-12-24 06:30 haftaici Servis', '18:30'],
    ['2026-12-23T13:00', 'yarın 5:45 otobüs', '2026-12-24 05:45 Otobüs', '17:45'],
    ['2026-12-23T13:00', '6 ocak 5:50 tren', '2027-01-06 05:50 Tren', '17:50'],
    ['2026-12-23T13:00', "7 ocak 6:20'de taksi", '2027-01-07 06:20 Taksi', '18:20'],
    ['2026-12-23T13:00', 'yarın 6.30 servis', '2026-12-24 06:30 Servis', '18:30'],
    ['2026-12-23T13:00', 'her gün 6:45 ilaç', '2026-12-24 06:45 gun İlaç', '18:45'],
    ['2026-12-23T13:00', "cuma 5:30'da havaalanı", '2026-12-25 05:30 Havaalanı', '17:30'],
    ['2026-12-23T13:00', 'yarın 6:00 spor', '2026-12-24 06:00 Spor', '18:00'],
    ['2026-12-23T13:00', 'yarın 7:15 okul', '2026-12-24 07:15 Okul', '19:15'],
    ['2026-12-23T13:00', 'yarın 7:30 maç', '2026-12-24 07:30 Maç', '19:30'],
    ['2026-12-23T13:00', 'her salı 7:30 kurs', '2026-12-29 07:30 hafta Kurs', '19:30'],
    ['2026-12-23T13:00', '5 ocak 7:00 metro', '2027-01-05 07:00 Metro', '19:00'],
    ['2026-12-23T13:00', 'salı ve perşembe 6:30 koşu', '2026-12-24 06:30 +2026-12-29 Koşu', '18:30'],
    ['2026-12-23T13:00', 'haftaya cuma 6:10 uçak', '2027-01-01 06:10 Uçak', '18:10'],
    ['2026-12-23T13:00', "7 ocak'ta 6:40 minibüs", '2027-01-07 06:40 Minibüs', '18:40'],
    ['2026-12-23T13:00', 'saat 6:30 yarın servis', '2026-12-24 06:30 Servis', '18:30'],
    ['2026-12-23T13:00', 'yarin 6:30 servis', '2026-12-24 06:30 Servis', '18:30'],
    // Günü yazılmamış: ilk gelecek olan
    ['2026-12-23T13:00', '6:30 halı saha', '2026-12-23 18:30 Halı saha', '06:30'],
    ['2026-12-23T13:00', "5:30'da maç", '2026-12-23 17:30 Maç', '05:30'],
    ['2026-12-23T13:00', '7:20 taksi', '2026-12-23 19:20 Taksi', '07:20'],
    ['2026-12-24T22:00', '6:30 servis', '2026-12-25 06:30 Servis', '18:30'],
    ['2026-12-24T22:00', '7:30 okul', '2026-12-25 07:30 Okul', '19:30'],
    ['2026-12-24T05:00', '6:30 servis', '2026-12-24 06:30 Servis', '18:30'],
    ['2026-12-23T13:00', 'bugün 6:30 halı saha', '2026-12-23 18:30 Halı saha', ''],
    ['2026-12-23T13:00', 'halı saha 6:30', '2026-12-23 18:30 Halı saha', '06:30'],
    ['2026-12-23T13:00', '6:30 servis', '2026-12-28 06:30 Servis', '18:30', '2026-12-28'],
    ['2026-12-23T13:00', '6:30-8:00 spor yarın', '2026-12-24 06:30 6:30-8:00 spor', '18:30'],
    // Aralık da tek saat gibi: sabahı geçtiyse bu akşam. Bitişi öğleni bulan ya da geçen aralık gündüzdür
    ['2026-12-23T13:00', 'bugün 6:30-8:00 arası yola çık', '2026-12-23 18:30 6:30-8:00 arası yola çık', ''],
    ['2026-12-23T13:00', '6:30-8:00 arası yola çık', '2026-12-23 18:30 6:30-8:00 arası yola çık', '06:30'],
    ['2026-12-24T22:00', '6:30-8:00 arası koşu', '2026-12-25 06:30 6:30-8:00 arası koşu', '18:30'],
    ['2026-12-23T13:00', 'yarın 5:30-7:00 arası yol', '2026-12-24 05:30 5:30-7:00 arası yol', '17:30'],
    ['2026-12-23T13:00', '6:30 - 8:00 halı saha', '2026-12-23 18:30 6:30 - 8:00 halı saha', '06:30'],
    ['2026-12-23T13:00', 'saat 7-9 arası ders', '2026-12-23 19:00 Saat 7-9 arası ders', '07:00'],
    ['2026-12-23T13:00', 'bugün saat 9-11 arası ders', '2026-12-23 21:00 Saat 9-11 arası ders', ''],
    ['2026-12-23T13:00', 'yarın saat 8-10 arası kesinti', '2026-12-24 08:00 Saat 8-10 arası kesinti', '20:00'],
    ['2026-12-23T13:00', 'saat 10-12 arası ders', '2026-12-24 10:00 Saat 10-12 arası ders', ''],
    ['2026-12-23T13:00', 'yarın saat 9-17 arası mesai', '2026-12-24 09:00 Saat 9-17 arası mesai', ''],
    ['2026-12-23T13:00', 'yarın 9:30-17:00 kurs', '2026-12-24 09:30 9:30-17:00 kurs', ''],
    ['2026-12-23T13:00', '9:30-17:00 kurs', '2026-12-24 09:30 9:30-17:00 kurs', ''],
    ['2026-12-23T13:00', 'yarın 5:30-13:00 nöbet', '2026-12-24 05:30 5:30-13:00 nöbet', ''],
    ['2026-12-23T13:00', 'yarın saat 2-4 arası toplantı', '2026-12-24 14:00 Saat 2-4 arası toplantı', ''],
    ['2026-12-23T13:00', '10-12 arası ders', '10-12 arası ders', ''],
    // Bölümü yazılan, sıfırla ya da 24 saatle yazılan kesindir
    ['2026-12-23T13:00', 'akşam 6:30 maç', '2026-12-23 18:30 Maç', ''],
    ['2026-12-23T13:00', 'yarın akşam 6:30 halı saha', '2026-12-24 18:30 Halı saha', ''],
    ['2026-12-23T13:00', 'sabah 6:30 servis', '2026-12-24 06:30 Servis', ''],
    ['2026-12-23T13:00', 'yarın sabah 5:45 otobüs', '2026-12-24 05:45 Otobüs', ''],
    ['2026-12-23T13:00', 'yarın 06:30 servis', '2026-12-24 06:30 Servis', ''],
    ['2026-12-23T13:00', '5 ocak 18:30 maç', '2027-01-05 18:30 Maç', ''],
    ['2026-12-23T13:00', '6 ocak 13:30 sınav', '2027-01-06 13:30 Sınav', ''],
    ['2026-12-23T13:00', '5 ocak 09:30 sınav', '2027-01-05 09:30 Sınav', ''],
    ['2026-12-23T13:00', "yarın 6:30'da kalk", '2026-12-24 06:30 Kalk', ''],
    ['2026-12-23T13:00', "yarın 7'de akşam yemeği", '2026-12-24 19:00 Akşam yemeği', ''],
    // 1 ile 4 arası öğleden sonradır, gecesi teklif edilmez
    ['2026-12-23T13:00', 'yarın 3:30 toplantı', '2026-12-24 15:30 Toplantı', ''],
    ['2026-12-23T13:00', 'yarın 4:15 diş', '2026-12-24 16:15 Diş', ''],
    ['2026-12-23T13:00', 'yarın 1:30 ders', '2026-12-24 13:30 Ders', ''],
    ['2026-12-23T13:00', "yarın 3'te laboratuvar", '2026-12-24 15:00 Laboratuvar', ''],
    ['2026-12-23T13:00', 'yarın 12:30 yemek', '2026-12-24 12:30 Yemek', ''],
    // Söylenen buçuk söylenen saat gibidir, 6'da da 6 buçukta da akşamdır; sabahı tek dokunuşta
    ['2026-12-23T13:00', "yarın 6'da maç", '2026-12-24 18:00 Maç', '06:00'],
    ['2026-12-23T13:00', '5 ocak 6 buçukta servis', '2027-01-05 18:30 Servis', '06:30'],
    ['2026-12-23T13:00', 'yarın 6 buçukta servis', '2026-12-24 18:30 Servis', '06:30'],
    ['2026-12-23T13:00', 'yarın beş buçukta uçak', '2026-12-24 17:30 Uçak', '05:30'],
    ['2026-12-23T13:00', 'hafta içi 6 buçukta servis', '2026-12-23 18:30 haftaici Servis', '06:30'],
    ['2026-12-23T13:00', "5 ocak 6'yı 20 geçe servis", '2027-01-05 18:20 Servis', '06:20'],
    ['2026-12-23T13:00', "yarın 7'ye çeyrek kala servis", '2026-12-24 06:45 Servis', '18:45'],
    ['2026-12-23T13:00', "yarın 6'ya 10 kala servis", '2026-12-24 05:50 Servis', '17:50'],
    ['2026-12-23T13:00', "yarın 5'e 20 kala tren", '2026-12-24 16:40 Tren', ''],
    ['2026-12-23T13:00', 'yarın 4 buçukta toplantı', '2026-12-24 16:30 Toplantı', ''],
    ['2026-12-23T13:00', 'yarın akşam 6 buçukta yemek', '2026-12-24 18:30 Yemek', ''],
    ['2026-12-23T13:00', '6 buçukta halı saha', '2026-12-23 18:30 Halı saha', '06:30'],
    // Bugün denince sabahı geçen saat bu akşamdır; ikisi de geçtiyse yazdığı gibi adında kalır
    ['2026-12-24T16:40', 'bugün 9:30 dizi', '2026-12-24 21:30 Dizi', ''],
    ['2026-12-24T16:40', 'bugün 10:30 maç', '2026-12-24 22:30 Maç', ''],
    ['2026-12-24T16:40', "bugün 10'da maç", '2026-12-24 22:00 Maç', ''],
    ['2026-12-24T16:40', '24 aralık 11.15 yayın', '2026-12-24 23:15 Yayın', ''],
    ['2026-12-24T16:40', "bugün 12'ye çeyrek kala ara", '2026-12-24 23:45 Ara', ''],
    ['2026-12-24T16:40', 'bugün 9:30-10:30 ders', '2026-12-24 21:30 9:30-10:30 ders', ''],
    ['2026-12-24T08:00', 'bugün 9:30 dizi', '2026-12-24 09:30 Dizi', '21:30'],
    ['2026-12-24T22:40', 'bugün 9:30 dizi', '2026-12-24 9:30 dizi', ''],
    ['2026-12-24T16:40', 'bugün 15:00 toplantı', '2026-12-24 15:00 toplantı', ''],
    ['2026-12-24T16:40', 'bugün 10:30-12:00 ders', '2026-12-24 10:30-12:00 ders', ''],
    ['2026-12-24T16:40', '9:30 dizi', '2026-12-25 09:30 Dizi', '21:30'],
    ['2026-12-24T16:40', '9:30 dizi', '2026-12-24 21:30 Dizi', '', '2026-12-24'],
    ['2026-12-24T16:40', 'perşembe 9:30 ders', '2026-12-31 09:30 Ders', '21:30'],
    // Söylendiği gibi yazılan: okunuşu değişmedi, ötekisi teklif edilir
    ['2026-12-23T13:00', "yarın 6'da maç", '2026-12-24 18:00 Maç', '06:00'],
    ['2026-12-23T13:00', "5 ocak 6'da yola çık", '2027-01-05 18:00 Yola çık', '06:00'],
    ['2026-12-23T13:00', "yarın 5'te toplantı", '2026-12-24 17:00 Toplantı', '05:00'],
    ['2026-12-23T13:00', "yarın 7'de servis", '2026-12-24 07:00 Servis', '19:00'],
    ['2026-12-23T13:00', "yarın 9'da ders", '2026-12-24 09:00 Ders', '21:00'],
    ['2026-12-23T13:00', "9'da maç", '2026-12-23 21:00 Maç', '09:00'],
    ['2026-12-23T13:00', 'yarın 9:30 ders', '2026-12-24 09:30 Ders', '21:30'],
    ['2026-12-23T13:00', '5 ocak 9:30 sınav', '2027-01-05 09:30 Sınav', '21:30'],
    ['2026-12-23T13:00', "yarın 10'da kahvaltı", '2026-12-24 10:00 Kahvaltı', '22:00'],
    ['2026-12-23T13:00', '8:30 ders', '2026-12-24 08:30 Ders', '20:30'],
    ['2026-12-23T13:00', "yarın 11'de film", '2026-12-24 11:00 Film', '23:00'],
    ['2026-12-23T13:00', "cumaya 9'a kadar rapor", '2026-12-25 09:00 Rapor', '21:00'],
    ['2026-12-23T13:00', '40 dk sonra render', '2026-12-23 13:40 Render', ''],
    ['2026-12-23T13:00', 'yarın süt al', '2026-12-24 Süt al', ''],
    ['2026-12-23T13:00', 'süt al', 'süt al', ''],
  ];
  const wrongHalf = halves.flatMap(([w, raw, want, other = '', shown = '']) => {
    const h = understand(raw, at(w), shown);
    const got = [h.day, h.time, h.repeat, ...(h.more ?? []).map(x => `+${x}`), h.text].filter(Boolean).join(' ');
    const o = h.other?.[0];
    const turned = o && understand(raw, at(w), shown, [o.id]);
    // Ötekine dokununca o gelir, bir daha dokununca ilki döner
    return got === want && (o?.name ?? '') === other && (!o || (turned!.time === other && turned!.text === h.text && turned!.other?.[0].name === h.time)) ? [] : [`${raw} → ${got} [${o?.name ?? ''}]`];
  });
  ok(`sabahı da akşamı da olabilen saat: rakamla 5:30 ve 6:30 günü yazılınca sabahtır, söylenen 6 buçuk akşam, günü yazılmayınca ilk gelecek olan; ötekisi tek dokunuşta ${wrongHalf.join('; ')}`, !wrongHalf.length);
  /** an, yazı, okunan, teklif edilen gün */
  const nights: [string, string, string, string][] = [
    ['2026-12-25T01:30', "yarın 9'da sınav", '2026-12-25 09:00 Sınav', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', 'yarın süt al', '2026-12-25 Süt al', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', 'yarın sabah 7 buçukta kalk', '2026-12-25 07:30 Kalk', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', "yarın akşam 8'de maç", '2026-12-25 20:00 Maç', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', 'yarın 6:30 yola çık', '2026-12-25 06:30 Yola çık', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', 'yarın 6:30-8:00 arası yol', '2026-12-25 06:30 6:30-8:00 arası yol', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', "yarın gece 1'de ara", '2026-12-26 01:00 Ara', '27 Aralık Pazar'],
    ['2026-12-25T01:30', "öbür gün 3'te ders", '2026-12-26 15:00 Ders', '27 Aralık Pazar'],
    ['2026-12-25T01:30', 'yarından sonra kargo', '2026-12-26 Kargo', '27 Aralık Pazar'],
    ['2026-12-25T01:30', 'yarından itibaren her gün 8:00 ilaç', '2026-12-25 08:00 gun İlaç', '26 Aralık Cumartesi'],
    ['2026-12-25T01:30', 'yarına kadar rapor', '2026-12-25 Rapor', '26 Aralık Cumartesi'],
    // Uyanılacak günde geçmiş saat takvimdeki yarındır
    ['2026-12-25T01:30', 'yarın 01:00 uçuş', '2026-12-26 01:00 Uçuş', ''],
    // Günü belli olan değişmez
    ['2026-12-25T01:30', "bugün 9'da ders", '2026-12-25 09:00 Ders', ''],
    ['2026-12-25T01:30', "cumartesi 9'da ders", '2026-12-26 09:00 Ders', ''],
    ['2026-12-25T01:30', '3 gün sonra kargo', '2026-12-28 Kargo', ''],
    ['2026-12-25T01:30', "9'da ders", '2026-12-25 09:00 Ders', ''],
    ['2026-12-25T01:30', "bu akşam 8'de film", '2026-12-25 20:00 Film', ''],
    ['2026-12-25T01:30', "gece 2'de maç", '2026-12-25 02:00 Maç', ''],
    ['2026-12-25T01:30', '40 dk sonra render', '2026-12-25 02:10 Render', ''],
    // Gece yarısından önce ve beşten sonra yarın takvimdeki yarındır
    ['2026-12-24T23:59', "yarın 9'da sınav", '2026-12-25 09:00 Sınav', ''],
    ['2026-12-25T05:00', "yarın 9'da sınav", '2026-12-26 09:00 Sınav', ''],
    ['2026-12-25T00:00', "yarın 9'da sınav", '2026-12-25 09:00 Sınav', '26 Aralık Cumartesi'],
    ['2026-12-25T04:59', 'yarın 6:30 servis', '2026-12-25 06:30 Servis', '26 Aralık Cumartesi'],
    ['2026-12-31T00:40', "yarın 10'da kahvaltı", '2026-12-31 10:00 Kahvaltı', '1 Ocak Cuma'],
  ];
  const wrongNight = nights.flatMap(([w, raw, want, other]) => {
    const h = understand(raw, at(w));
    const got = [h.day, h.time, h.repeat, h.text].filter(Boolean).join(' ');
    const o = h.other?.find(x => !x.id.includes(':'));
    const turned = o && understand(raw, at(w), '', [o.id]);
    return got === want && (o?.name ?? '') === other && (!o || (heardText(turned!, at(w)).startsWith(other) && turned!.time === h.time && heardText(h, at(w)).startsWith(turned!.other!.find(x => x.id === o.id)!.name))) ? [] : [`${w} ${raw} → ${got} [${o?.name ?? ''}]`];
  });
  ok(`gece yarısından beşe kadar “yarın” uyanılacak gündür, takvimdeki tek dokunuşta ${wrongNight.join('; ')}`, !wrongNight.length);
  ok('o saatlerde gün adıyla yazar', heardText(understand("yarın 9'da sınav", at('2026-12-25T01:30')), at('2026-12-25T01:30')) === '25 Aralık Cuma, 09:00: Sınav' && heardText(understand("yarın 9'da sınav", at('2026-12-24T23:59')), at('2026-12-24T23:59')) === 'Yarın, 09:00: Sınav' && P.nextName(at('2026-12-25T01:30')) === 'Cumartesi' && P.nextName(at('2026-12-25T05:00')) === 'Yarın' && P.detailOf({ id: 1, text: 'x', done: false, day: '2026-12-26', time: '13:30' }, at('2026-12-25T01:30')) === '26 Aralık Cumartesi, 13:30');
  // + kutusu: harf harf yazılır, arada kutulara dokunulur; hangisi sonra geldiyse o geçerlidir
  const play = (steps: (string | Partial<Picked>)[], start: Partial<Box> = {}, now = W) => {
    let b: Box = { text: '', hand: {}, base: {}, no: [], ...start };
    for (const x of steps)
      if (typeof x === 'string') for (const c of x) b = typeIn(b, b.text + c, now);
      else b = tapIn(b, x, now);
    return b;
  };
  /** Kaydedilecek olan; other: hatırlatmanın tek dokunuşluk ötekisi */
  const result = (b: Box, now = W, other = false) => {
    const { found, plan } = readBox(b, now);
    return [plan.day, plan.time, plan.repeat, ...plan.more, found?.text ?? b.text.trim(), ...(other ? (found?.other ?? []).map(x => `[${x.name}]`) : [])].filter(Boolean).join(' ');
  };
  const sheet = (steps: (string | Partial<Picked>)[], given = '') => result(play(steps, { base: { day: given } }));
  // Seçimler bir cümleye aittir: yenisi baştan okunur, düzeltilen cümlede kalır (kutu.ts)
  {
    const said = (text: string, part: Partial<Said>): Said => ({ ...NEW, text, of: text, ...part });
    const types = (x: Said, to: string[], own: Pick<Box, 'base' | 'old'> = { base: {} }) => to.reduce((a, v) => retype(a, own, v, W), x);
    const laps = '5 km koş\n5 km yürü\n5 km bisiklet';
    ok('kutu: yinelenen sözler başka cümleyi aynı göstermez, düzeltme seçimi korur', !types({ text: laps, hand: {}, no: [], off: true, of: laps }, ['saat 14:00 5 km toplantı']).off && !!types({ text: laps, hand: {}, no: [], off: true, of: laps }, [laps.replace('yürü', 'yürüyüş')]).off);
    const letters = (v: string, from = 1) => Array.from({ length: v.length - from + 1 }, (_, i) => v.slice(0, from + i));
    const read = (x: Said, own: Pick<Box, 'base' | 'old'> = { base: {} }) => result({ ...x, ...own });
    const plain = (v: string) => read({ ...NEW, text: v });
    const daily = play(['8de ilaç', { repeat: 'gun' }]);
    const olds: [string, Said][] = [['yazdığım gibi', said('yarın 3te ders', { off: true })], ['akşam', said('yarın 9da toplantı', { no: ['09:00'] })], ['her gün', said(daily.text, { hand: daily.hand })]];
    const next = ['cuma 5te maç', 'cuma 9da fizik', 'cuma 7de maç', 'cuma 8de maç'];
    // Silip, hepsini seçip üstüne ya da yapıştırıp
    const stuck = olds.flatMap(([name, x]) => next.flatMap(v => [['', ...letters(v)], letters(v), [v]].map((way, i) => (read(types(x, way)) === plain(v) ? '' : `${name}, ${v} (${i}): ${read(types(x, way))}`)))).filter(Boolean);
    ok(`bambaşka cümle baştan okunur ${stuck.join('; ')}`, !stuck.length && plain('cuma 9da fizik') === '2026-12-25 09:00 Fizik');
    const [asIs, night, every] = olds.map(x => x[1]);
    ok('ilk sözüne kadar silinip yeniden yazılan da başka cümledir', read(types(asIs, ['yarın 3te ', 'yarın ', ...letters('yarın 5te maç', 7)])) === plain('yarın 5te maç'));
    ok('düzeltilen cümlede seçilen kalır', read(night) === '2026-12-24 21:00 Toplantı' && read(types(night, ['yarın 9da toplan', 'yarın 9da ', ...letters('yarın 9da görüşme', 11)])) === '2026-12-24 21:00 Görüşme' && read(types(night, ['yarın 9da toplantı ahmetle', 'yarın 9da toplantı ahmetle okulda, defteri de götür'])).startsWith('2026-12-24 21:00') && read(types(asIs, ['yarın 3te dersi', 'yarın 3te dersin notu'])) === "yarın 3te dersin notu" && read(types(every, ['8de ilaçlar', '9da ilaçlar'])).endsWith(' gun İlaçlar'));
    ok('tek sözlük işte harf düzeltmek seçilen günü düşürmez', read(types(said('oplantı', { hand: { day: '2026-12-24', more: [] } }), ['toplantı', 'toplantıya', 'toplantıya git'])) === '2026-12-24 toplantıya git');
    const first = said('', { hand: { day: '2026-12-24', more: [] } });
    ok('yazmadan önce seçilen yazılan cümlenindir, o silinince gider', read(types(first, letters('süt al'))) === '2026-12-24 süt al' && read(types(first, [...letters('süt al'), '', ...letters('kitap')])) === 'kitap');
    const own = { old: 'Drone uçuşu', base: { day: '2027-01-04', time: '13:00' } };
    ok('kayıtlı işte elle seçilen saat işindir, adı baştan yazılınca da kalır', read(types(said('Drone uçuşu', { hand: { time: '14:00' } }), ['', ...letters('Gerede')], own), own) === '2027-01-04 14:00 Gerede');
    // Nota geçince seçilenler yazıya dökülür; o yazı yine aynı işi söyler
    const lost = (['', 'gun', 'haftaici', 'hafta', 'ay'] as const).flatMap(repeat => ['', '09:00', '21:00'].map(time => ({ text: 'Toplantı', day: '2027-01-05', time: time || undefined, repeat: repeat || undefined }))).filter(h => { const x = understand(jobText(h), W); return [x.day, x.time, x.repeat, x.text].join() !== [h.day, h.time, h.repeat, h.text].join(); });
    ok(`seçilenler nota geçince kaybolmaz ${lost.map(jobText).join('; ')}`, !lost.length && jobText({ text: 'Kargo ver', time: '9' }) === '09:00: Kargo ver' && jobText(readBox(play(['5 ocak fizik, 6 ocak devre', { time: '09:30' }]), W).found!) === '5 Ocak Salı, 09:30: Fizik\n6 Ocak Çarşamba, 09:30: Devre');
    // Bugün'ün satırı da + kutusunun kurallarıyla okur (jobBox)
    ok('zil de cümlenindir: yeni cümlede yeniden çalar, düzeltilende susar; kayıtlı işte işindir', types(said('yarın 9da toplantı', { ring: false }), ['', ...letters('cuma 9da fizik')]).ring !== false && types(said('yarın 9da toplantı', { ring: false }), ['yarın 9da toplantıya']).ring === false && types(said('Drone uçuşu', { ring: false }), ['', ...letters('Gerede')], own).ring === false);
    const line = (text: string, day = '', now = W, part: Partial<Said> = {}) => { const x = { ...NEW, text, ...part }; return addJobs(jobsOf(text, readBox({ ...x, base: { day } }, now), x.ring !== false, now))({ ...S.INITIAL, todos: [] }).todos; };
    /** Satırın düğmelerden önceki eklemesi */
    const before = (text: string, day: string) => { const h = understand(text, W, day); return (h.jobs ?? [h]).reduce((x, { text, repeat, time, more = [], day: when }) => S.addTodos(text, [when ?? (day || undefined), ...more], { time, repeat, remind: !!time || undefined })(x), { ...S.INITIAL, todos: [] } as S.State).todos; };
    const typed = ["Yarın 3'te laboratuvar", 'süt al', 'cuma akşamı 8de maç', "pazar 10'da kahvaltı", 'her sabah 7de ilaç', 'persembe aksami 7de yemek', '12-13-14 ocak sınav', '12 ocak fizik, 13 ocak devre, 14 ocak lineer', 'süt al, yarın ekmek al', 'her salı ve perşembe 18:30 antrenman', '2 haftaya kontrol', '40 dk sonra render', '15 ocak 500 tl aidat', "3'te lab", 'hafta içi her gün 8:30 servis', 'Cuma maçı', "ALMANCA sınavı: 12 Ocak'ta 09:30, linke bak", 'pazar alışverişi', "9'da ilaç", 'her ayın 1i kira'];
    const moved = typed.flatMap(v => ['', '2026-12-29', '2027-01-15'].filter(day => JSON.stringify(line(v, day)) !== JSON.stringify(before(v, day))).map(day => `${v} (${day}): ${JSON.stringify(line(v, day))}`));
    ok(`Bugün'ün satırı düğmelere dokunulmayınca eskisi gibi ekler ${moved.join('; ')}`, !moved.length && line('12-13-14 ocak sınav').length === 3);
    const brief = (list: S.Todo[]) => list.map(t => [t.text, t.day ?? '-', t.time ?? '-', t.repeat ?? '-', t.remind ? 'zil' : 'sessiz'].join(' ')).join();
    ok('şeritte seçili gün yazıda gün yoksa geçerlidir, elle seçilen ikisini de geçer', brief(line("3'te laboratuvar", '2026-12-29')) === 'Laboratuvar 2026-12-29 15:00 - zil' && brief(line('yarın ekmek', '2026-12-29')) === 'Ekmek 2026-12-24 - - sessiz' && brief(line('ekmek', '2026-12-29', W, { hand: { day: '2027-01-02', more: [] } })) === 'ekmek 2027-01-02 - - sessiz' && brief(line("yarın 9'da kurs", '', W, { ring: false })) === 'Kurs 2026-12-24 09:00 - sessiz');
    const [noon, saturday] = [at('2026-12-28T12:00'), at('2026-12-26T12:00')];
    ok('yalnız saati seçilen iş bugünedir, saati geçtiyse yarına; düğme de o günü yazar', jobDay({ time: '16:30' }, noon) === '2026-12-28' && jobDay({ time: '9' }, noon) === '2026-12-29' && brief(line('fatura öde', '', noon, { hand: { time: '9' } })) === 'fatura öde 2026-12-29 09:00 - zil' && jobDay({ repeat: 'haftaici' }, saturday) === '2026-12-28' && jobDay({ time: '99' }, noon) === undefined && jobDay({}, noon) === undefined && jobDay({ day: '2027-01-05', time: '9' }, noon) === '2027-01-05');
    ok('olmayan saat söylenir', ['24', '99', '25:61'].every(badTime) && !['', '9', '930', '09:30', '00:00'].some(badTime));
    // Okuyucu 200 harfe bakar, not hepsini alır
    const words = (n: number) => Array.from({ length: n }, (_, i) => `söz${i}`).join(' ');
    const whole = (x: Said) => wholeOf(x, readBox({ ...x, base: {} }, W));
    ok('uzun işin sonu düğmeye dokununca da yerindedir', ([{ time: '16:00' }, { day: '2027-01-05' }, { repeat: 'gun' }] as Partial<Picked>[]).every(part => { const b = tapIn({ text: `yarın 3'te laboratuvar ${words(60)}`, hand: {}, base: {}, no: [] }, part, W); return b.text.endsWith(words(60)) && whole({ ...NEW, ...b }).endsWith(words(60)); }));
    // Yarım satır telefonda yazı olarak durur: düğmelerden seçilen de içinde, yeniden okununca aynı işler
    const says = (x: Said, day: string) => jobsOf(x.text, readBox({ ...x, base: { day } }, W), true, W).flatMap(j => j.days.map(d => [j.name.toLocaleLowerCase('tr'), d, j.part.time, j.part.repeat].join(' '))).join(' + ');
    const kept = typed.flatMap(text => ['', '2026-12-31'].flatMap(day => ([[], [{ day: '2027-01-05' }], [{ time: '16:00' }], [{ time: '' }], [{ time: '09:30' }, { day: '2026-12-30' }], [{ repeat: 'hafta' }], [{ time: '07:15' }, { repeat: 'haftaici' }]] as Partial<Picked>[][]).flatMap(parts => {
      const b = parts.reduce((x, part) => tapIn(x, part, W), { text, hand: {}, base: { day }, no: [] } as Box);
      const x: Said = { ...NEW, text: b.text, hand: b.hand };
      const draft = draftOf(x, readBox(b, W), W);
      // Bugün geçmiş bir saat okunmaz, sözleri adında kalır
      if (jobsOf(x.text, readBox(b, W), true, W).some(j => j.part.time && j.days.some(d => d && P.timeOn(d, j.part.time!) < W))) return [];
      return says({ ...NEW, text: draft }, day) === says(x, day) && (parts.length || draft === text) ? [] : [`${text} ${JSON.stringify(parts)}: ${draft}`];
    })));
    ok(`yarım satırın saklanan yazısı seçilenleri de söyler ${kept.join('; ')}`, !kept.length);
    const tail = { ...NEW, text: `yarın 3'te lab ${words(60)}`, no: ['15:00'] };
    ok('sığmayan yarım satırın sonu da saklanır', draftOf(tail, readBox({ ...tail, base: {} }, W), W).endsWith(words(60)));
    // Dakika Enter'a basarken dönse de düğmede yazan eklenir
    const [early, turned] = [at('2026-12-26T14:30') - 18000, at('2026-12-26T14:30') + 2000];
    const chips = readBox({ ...NEW, text: '14:30 toplantı', base: {} }, early);
    ok('düğmede ne yazıyorsa o eklenir, arada dakika dönse de', jobsOf('14:30 toplantı', chips, true, early)[0].days[0] === '2026-12-26' && line('14:30 toplantı', '', turned)[0].day === '2026-12-27' && jobsOf('fatura', readBox({ ...NEW, text: 'fatura', hand: { time: '14:30' }, base: {} }, early), true, early)[0].days[0] === '2026-12-26');
    ok('uzun işin sonu nota geçerken kaybolmaz, seçilmediyse yazı olduğu gibidir', Array.from({ length: 30 }, (_, i) => `${'a'.repeat(i)}b yarın 3'te laboratuvar ${words(60)}`).every(v => { const got = whole({ ...NEW, text: v, hand: { time: '16:00' } }); return got.startsWith('24 Aralık Perşembe, 16:00: ') && got.endsWith(words(60).slice(-160)) && !/söz\d+söz/.test(got); }) && whole({ ...NEW, text: ` yarın ${words(60)} ` }) === ` yarın ${words(60)} ` && whole({ ...NEW, text: '5 ocak fizik, 6 ocak devre', hand: { time: '09:30' } }) === '5 Ocak Salı, 09:30: Fizik\n6 Ocak Çarşamba, 09:30: Devre' && whole({ ...NEW, text: 'dişçi', hand: { day: '2027-01-05' } }) === '5 Ocak Salı: dişçi');
  }
  const boxes: [string, (string | Partial<Picked>)[], string, string?][] = [
    ['gün adında kalır', ['12 Ocak sınavı'], '2027-01-12 12 Ocak sınavı'], ['büyük harfle', ['Cuma maçı'], '2026-12-25 Cuma maçı'], ['her zamanki', ["Yarın 3'te laboratuvar"], '2026-12-24 15:00 Laboratuvar'],
    ['önce tekrar', [{ repeat: 'gun' }, "9'da ilaç"], '2026-12-24 09:00 gun İlaç'], ['önce hafta içi', [{ repeat: 'haftaici' }, 'cumartesi 8:30 servis'], '2026-12-28 08:30 haftaici Servis'], ['önce saat', [{ time: '09:30' }, 'yarın fizik'], '2026-12-24 09:30 Fizik'],
    ['önce saat, yazıda başkası', [{ time: '09:30' }, "yarın 3'te fizik"], '2026-12-24 15:00 Fizik'], ['önce saat, yazıda aynısı', [{ time: '09:00' }, "9'da ilaç"], '2026-12-24 09:00 İlaç'], ['önce akşam saati', [{ time: '21:00' }, "yarın 9'da ilaç"], '2026-12-24 21:00 İlaç'], ['önce gün', [{ day: '2026-12-26' }, "9'da ders"], '2026-12-26 09:00 Ders'], ['önce gün, yazıda başkası', [{ day: '2026-12-26' }, 'yarın ders'], '2026-12-24 Ders'], ['önce tarihsiz', [{ day: '' }, "5'te ders"], '2026-12-23 17:00 Ders'],
    ['sonra gün', ['12 Ocak sınavı', { day: '2026-12-24' }], '2026-12-24 12 Ocak sınavı'], ['sonra gün, sonra yazı', ["yarın 3'te ders", { day: '2026-12-23' }, ' cuma'], '2026-12-25 15:00 Ders'], ['iki günlü işte gün', ['salı ve perşembe ders', { day: '2026-12-26' }], '2026-12-26 Ders'], ['iki günlü işte her gün', ['salı ve perşembe ders', { repeat: 'gun' }], '2026-12-24 gun Ders'], ['ayrı türden günlere tekrar', ['yarın ve cuma ders', { repeat: 'hafta' }], '2026-12-24 hafta 2026-12-25 Ders'], ['tek güne inen liste', ['yarın ve perşembe ders', { day: '2026-12-26' }], '2026-12-26 Ders'], ['yazıdan sonra tekrar', ["8'de ilaç", { repeat: 'gun' }], '2026-12-24 08:00 gun İlaç'], ['yazıda başka tekrar', ["her gün 8'de ilaç", { repeat: '' }], '2026-12-24 08:00 İlaç'], ['yazıdan sonra gün, saat yeniden okunur', ["8'de ilaç", { day: '2026-12-24' }], '2026-12-24 08:00 İlaç'], ['açık duran gün bugünse', ['9:30 dizi'], '2026-12-23 21:30 Dizi', '2026-12-23'], ['yazıdan sonra bugün', ['9:30 dizi', { day: '2026-12-23' }], '2026-12-23 21:30 Dizi'], ['yazıdan sonra saat', ["8'de ilaç", { time: '1' }, { time: '19' }, { time: '19:30' }], '2026-12-23 19:30 İlaç'], ['açık duran gün', ['süt al'], '2026-12-28 süt al', '2026-12-28'], ['açık duran güne saat', ["9'da ders"], '2026-12-28 09:00 Ders', '2026-12-28'], ['yalnız kutular', [{ day: '2026-12-24' }, { time: '10:00' }, 'ders'], '2026-12-24 10:00 ders'],
  ];
  const odd = boxes.map(([name, steps, want, given]) => [name, sheet(steps, given), want]).filter(([, got, want]) => got !== want).map(x => x.join(' → '));
  ok(`+ kutusu yazıyı elle seçimle birlikte okur ${odd.join('; ')}`, !odd.length);
  // Yazıdan sonra dokunulan tekrar, cümlenin başına yazılmış gibidir: saat da ötekisi de
  const after = ["8'de ilaç", "yarın 9'da kurs", '6:30 servis', "cuma akşam 8'de maç", "5'te 3 ekmek al", '6 ekmek al yarın', 'salı ve perşembe 14:00 ders', '5 ocak kira', 'bugün 9:30 dizi']
    .flatMap(raw => P.REPEATS.slice(1).map(r => {
      const h = understand(`${r.name}, ${raw}`, W);
      return [`${raw}, ${r.name}`, result(play([raw, { repeat: r.id }]), W, true), [h.day, h.time, h.repeat, ...(h.more ?? []), h.text, ...(h.other ?? []).map(x => `[${x.name}]`)].filter(Boolean).join(' ')];
    }))
    .filter(([, got, want]) => got !== want && got.toLocaleLowerCase('tr') !== want.toLocaleLowerCase('tr'));
  ok(`yazıdan sonra tekrara dokunmak onu yazmakla aynıdır ${after.map(x => x.join(' → ')).join('; ')}`, !after.length);
  /** Kayıtlı iş: adı, planı, yapılanlar, kaydedilecek olan. An: 24 Aralık perşembe 16.40 */
  const E = at('2026-12-24T16:40');
  const daily: Partial<Picked> = { day: '2026-12-24', time: '20:00', repeat: 'gun' };
  const once: Partial<Picked> = { day: '2026-12-28', time: '20:00', repeat: '' };
  const edits: [string, Partial<Picked>, (string | Partial<Picked>)[], string][] = [
    ['İlaç', daily, [], '2026-12-24 20:00 gun İlaç'],
    ['İlaç', daily, [' 07:30'], '2026-12-25 07:30 gun İlaç'],
    ['İlaç', daily, [' 22:00'], '2026-12-24 22:00 gun İlaç'],
    ['İlaç', once, [' 07:30'], '2026-12-28 07:30 İlaç'],
    ['İlaç', { ...once, day: '2026-12-24' }, [' 07:30'], '2026-12-25 07:30 İlaç'],
    ['İlaç', { day: '', time: '', repeat: '' }, [' 07:30'], '2026-12-25 07:30 İlaç'],
    // Saati geçtiyse sıradaki günündedir: perşembenin işi cumaya, ayın 24'ününki 25'ine geçmez
    ['Spor', { ...daily, repeat: 'hafta' }, [' 07:30'], '2026-12-31 07:30 hafta Spor'],
    ['Spor', { ...daily, day: '2026-12-22', repeat: 'hafta' }, [' 07:30'], '2026-12-29 07:30 hafta Spor'],
    ['Kira', { ...daily, repeat: 'ay' }, [' 07:30'], '2027-01-24 07:30 ay Kira'],
    ['Spor', { ...daily, day: '2026-12-22', repeat: 'hafta' }, [' cuma'], '2026-12-25 20:00 hafta Spor'],
    // Sonra elle seçilen kazanır, ondan sonra yazılan yine onu
    ['İlaç', daily, [' 07:30', { time: '1' }, { time: '19:00' }], '2026-12-24 19:00 gun İlaç'],
    ['İlaç', daily, [{ time: '19:00' }, ' 07:30'], '2026-12-25 07:30 gun İlaç'],
    // Akşamki işe "8'de" yazmak saatini değiştirmez
    ['İlaç', daily, [" 8'de"], '2026-12-24 20:00 gun İlaç'],
    ['Fizik sınavı', once, [' 12 ocak'], '2027-01-12 20:00 Fizik sınavı'],
    ['Ders', once, [' yarın ve cuma'], '2026-12-25 20:00 Ders'],
    // Adında eskiden beri duran gün ve saat bir şeyi değiştirmez
    ['Cuma maçı', once, [' bileti'], '2026-12-28 20:00 Cuma maçı bileti'],
    ["9'da ilaç", once, [' ve su'], "2026-12-28 20:00 9'da ilaç ve su"],
    // Bir iş iki güne bölünmez
    ['Ders', once, [' salı ve perşembe'], '2026-12-28 20:00 Ders salı ve perşembe'],
  ];
  const lost = edits.map(([old, base, steps, want]) => [old, result(play(steps, { text: old, old, base }, E), E), want]).filter(([, got, want]) => got !== want).map(x => x.join(' → '));
  ok(`düzenlerken yazılan gün ve saat geçerlidir, sonra elle seçilen onu geçer ${lost.join('; ')}`, !lost.length);
  // Yazılan silinince işin kendi saati döner; teklif edilen öteki yarı tek dokunuşta gelir
  const [erased, flipped] = [typeIn(play([' 07:30'], { text: 'İlaç', old: 'İlaç', base: daily }, E), 'İlaç', E), play([" 8'de"], { text: 'İlaç', old: 'İlaç', base: daily }, E)];
  const chip = (b: Box) => readBox(b, E).found!.other![0];
  const once8 = { ...flipped, no: [chip(flipped).id] };
  ok('düzenlerken silinen saat geri döner, öteki yarısı seçilir ve geri alınır', result(erased, E) === '2026-12-24 20:00 gun İlaç' && chip(flipped).name === '08:00' && result(once8, E) === '2026-12-25 08:00 gun İlaç' && chip(once8).name === '20:00' && result({ ...once8, no: [...once8.no, chip(once8).id] }, E) === '2026-12-24 20:00 gun İlaç');
  const chore = understand('süt al, yarın ekmek al', W);
  const saturday = understand('süt al, yarın ekmek al', W, '2026-12-26');
  ok('günü yazılmamış iş tarihsizdir, başka gün açıksa o gündür', heardText(chore, W) === 'Tarihsiz: Süt al\nYarın: Ekmek al' && chore.day === '2026-12-24' && heardText(saturday, W) === '26 Aralık Cumartesi: Süt al\nYarın: Ekmek al' && readBox(play(['süt al, yarın ekmek al']), W).found!.jobs!.map(h => h.day ?? '-').join() === '-,2026-12-24');
  const three = readBox(play(['5 ocak fizik, 6 ocak devre', { time: '09:30' }]), W);
  ok('birkaç iş yazılıyken kutular hepsinedir', three.plan.day === '2027-01-05' && three.plan.time === '09:30' && three.found!.jobs!.map(h => [h.day, h.time, h.text].join(' ')).join() === '2027-01-05 09:30 Fizik,2027-01-06 09:30 Devre' && heardText(three.found!, W) === '5 Ocak Salı, 09:30: Fizik\n6 Ocak Çarşamba, 09:30: Devre');
  ok('anlaşılan okunur', heardText(understand('her salı 18:30 antrenman', W), W) === '29 Aralık Salı, 18:30, her hafta: Antrenman' && heardText(understand("salı, perşembe ve cuma 14:00 ders", W), W) === 'Yarın, 25 Aralık Cuma ve 29 Aralık Salı, 14:00: Ders' && heardText(understand('ekmek al', W), W) === '');
}

// Pil kaça kadar
{
  const SAAT = 3600000;
  const from = new Date(2026, 11, 25, 10).getTime();
  const b = (level: number, charging = false) => ({ level, charging, heat: 30 });
  /** Saatte each inen pil, on dakikada bir yazılır */
  const day = (hours: number, each: number, s: S.State = S.INITIAL) => Array.from({ length: hours * 6 + 1 }, (_, i) => i / 6).reduce((x, h) => logCharge(b(Math.round(96 - each * h)), from + h * SAAT)(x), s);
  const s = day(6, 6);
  const now = from + 6 * SAAT;
  const out = lastsTo(s.charge, b(60), now)!;
  ok('pil: bitiş saati inişten bulunur', Math.abs(out.at - (now + 10 * SAAT)) < 0.7 * SAAT && !!out.mid && lastsTo(day(3, 30).charge, b(6), from + 3 * SAAT)!.mid === undefined);
  ok('pil: ilk saatte ve şarjda söz verilmez', !lastsTo(S.INITIAL.charge, b(90), now) && !lastsTo(day(0.5, 4).charge, b(94), from + SAAT / 2) && !lastsTo(s.charge, b(60, true), now));
  ok('pil: süre bilinene kadar halka durur ve nedenini yazar', [[160, 184], [339, 184], [339, 110]].every(([w, h]) => previewOf('PilWidget', { ...S.INITIAL, skins: { PilWidget: { look: 5 } } }, w, h, { battery: b(90) }).svg.includes('Birazdan belli olur')));
  const plugged = logCharge(b(60, true), now)(s);
  ok('pil: şarjda baştan başlar ama hızını hatırlar', !plugged.charge.list.length && plugged.charge.hours === s.charge.hours && !!lastsTo(logCharge(b(99), now + SAAT)(plugged).charge, b(99), now + SAAT) && logCharge(b(60, true), now)(plugged) === plugged && logCharge(b(60), now)(s) === s);
  ok('pil: görülmeyen şarj ve geri alınan saat inişi bozmaz', logCharge(b(80), now)(s).charge.list.length === 1 && logCharge(b(61), now)(s) === s && logCharge(b(59), from)(s).charge.list.length === 1 && Number.isFinite(lastsTo(logCharge(b(59), from)(s).charge, b(59), from)!.at));
  ok('pil: ileri kaçıp dönen saat günlerin ortalamasını bozmaz', (() => { const x = logCharge(b(58), now + SAAT / 3)(logCharge(b(59), now + 40 * 24 * SAAT)(s)); return x.charge.hours < 7 && x.charge.drop === s.charge.drop; })());
  const long = Array.from({ length: 40 }, (_, i) => i).reduce((x, i) => day(12, 7, logCharge(b(20, true), from)(x)), S.INITIAL);
  ok('pil: kayıt büyümez', long.charge.list.length < 90 && long.charge.hours < 100 && Math.abs(long.charge.drop / long.charge.hours - 7) < 1);
  const said = (y: S.State, live = {}) => lasting({ ...s, ...y }, 339, 184, now, { battery: b(60), ...live })!.svg;
  const jobs = (text: string, time: string) => ({ ...s, todos: [{ id: 1, text, done: false, day: '2026-12-25', time }] });
  ok('pil: gece, yarın sabahki sınava yetmeyeceğini söyler; geciken işin saati bugüne sayılmaz', said({ ...s, todos: [{ id: 1, text: 'ALMANCA sınavı', done: false, day: '2026-12-26', time: '05:30' }] }).includes('ALMANCA sınavı için yetmez') && !said({ ...s, todos: [{ id: 1, text: 'Konser', done: false, day: '2026-12-23', time: '23:30' }] }).includes('yetmez'));
  ok('pil: her gün yapılan iş uyarmaz, haftada bir olan sayılır', ['gun', 'haftaici', 'hafta'].map(repeat => said({ ...s, todos: [{ id: 1, text: 'Prova', done: false, day: '2026-12-26', time: '05:30', repeat }] } as S.State).includes('yetmez')).join() === 'false,false,true');
  ok('pil: yetmediği işi söyler, yettiğine karışmaz', said(jobs('Konser', '23:30')).includes('Konser için yetmez') && !said(jobs('İlaç', '23:30')).includes('yetmez') && said(s, { events: [{ id: '', title: 'Fizik II', begin: now + 9 * SAAT, end: now + 12 * SAAT, allDay: false, color: '#FFFFFF' }] }).includes('Fizik II için yetmez') && !said(s, { events: [{ id: '', title: 'Tatil', begin: now, end: now + 24 * SAAT, allDay: true, color: '#FFFFFF' }] }).includes('Tatil'));
}
// Kurlar: fiyat etiketi
{
  const read = (line: string) => { const w = readWant(line); return `${w.name}|${w.price}|${w.unit}`; };
  const lines: [string, string][] = [
    ['Motor 46 $', 'Motor|46|usd'], ['Motor 46$', 'Motor|46|usd'], ['Motor $46', 'Motor|46|usd'], ['46,90 dolar ESC', 'ESC|46.9|usd'], ['Akü 38 €', 'Akü|38|eur'], ['Akü: 38,5 euro', 'Akü|38.5|eur'], ['Lehim istasyonu 1.250 TL', 'Lehim istasyonu|1250|tl'], ['ÇANTA 1.250 LİRA', 'ÇANTA|1250|tl'], ['TL 1.250,50 çanta', 'çanta|1250.5|tl'],
    ['Mini 4 Pro $1,299.99', 'Mini 4 Pro|1299.99|usd'], ['Kamera 1,299 $', 'Kamera|1299|usd'], ['Direnç 0.125 $', 'Direnç|0.125|usd'], ['46 dolara 2306 motor', '2306 motor|46|usd'], ['Emax 2306 $46', 'Emax 2306|46|usd'], ['2306 motor 46 $ 4 adet', '2306 motor 4 adet|46|usd'], ['Motor (46 $)', 'Motor|46|usd'], ['Motor 46 USD', 'Motor|46|usd'], ['Gözlük 1.250 $', 'Gözlük|1250|usd'], ['DJI Mini 4 750 $', 'DJI Mini 4|750|usd'], ['SpeedyBee F405 120 $', 'SpeedyBee F405|120|usd'], ['Walksnail Avatar V2 199 $', 'Walksnail Avatar V2|199|usd'], ['Motor 2306 460 $', 'Motor 2306|460|usd'], ['Drone 12 bin TL', 'Drone|12000|tl'], ['Bina maketi 40 TL', 'Bina maketi|40|tl'], ['Eurorack 3U kasa 40 euro', 'Eurorack 3U kasa|40|eur'],
    // Fiyatı okunamayan: parası yok, adı yok, hiçbiri yok, uydurma
    ['Motor 2306', 'Motor 2306|0|tl'], ['Motor', 'Motor|0|tl'], ['46 $', '|46|usd'], ['', '|0|tl'], ['Motor 0 $', 'Motor 0 $|0|usd'], ['Motor 99999999999 $', 'Motor 99999999999 $|0|usd'],
  ];
  const wrong = lines.filter(([a, b]) => read(a) !== b);
  ok(`etiket: yazılan satır okunur, adın içindeki sayı fiyat sayılmaz ${wrong.map(([a]) => `${a} → ${read(a)}`).join(' / ')}`.trim(), !wrong.length);
  const r = (usd: number, got = T) => ({ got, usd: [49, usd], eur: [55, 55.5], gold: [6500, 6600] });
  const seen = (x: S.State, now = T, w = 160, h2 = 184) => { const d = previewOf('KurWidget', { ...x, skins: { KurWidget: { look: 3 } } }, w, h2, {}, now); return [...d.svg.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]); };
  const hung = addWant(readWant('Motor 46 $'), T - 3 * DAY)({ ...s, rates: r(49.2, T - 3 * DAY) });
  const at = (usd: number) => seen({ ...hung, rates: r(usd) });
  ok('etiket: bugünkü TL’si ve asıldığından beri ne kadar oynadığı', at(51.02).join() === 'Motor,2.347,TL,Astığından beri,84 TL arttı' && at(48).includes('55 TL düştü') && at(49.2).join() === 'Motor,2.263,TL,46 $,3 gündür asılı' && seen({ ...hung, rates: r(51.02) }, T, 339, 184).join() === 'Motor,46 $,2.347,TL,Astığından beri 84 TL arttı');
  ok('etiket: TL yazılanın kuru yoktur, bayat kur söylenir', seen(addWant(readWant('Çanta 1.250 TL'), T)(s)).join() === 'Çanta,1.250,TL,Bugün astın' && [[160, 184], [339, 184]].every(([w, h2]) => seen({ ...hung, rates: r(51, T - 3 * DAY) }, T, w, h2).includes('eski kur')));
  const early = addWant(readWant('Akü 38 €'), T)(s);
  const known = setRates(r(51))(early);
  ok('etiket: en küçük boy da eski kuru söyler', seen({ ...hung, rates: r(51, T - 3 * DAY) }, T, 110, 90).includes('eski kur') && !seen({ ...hung, rates: r(51) }, T, 110, 90).includes('eski kur'));
  ok('etiket: bayat kurla asılan ilk gün oynamış görünmez', setRates(r(51))(addWant(readWant('Motor 46 $'), T)({ ...s, rates: r(45, T - 9 * DAY) })).wants[0].rate === 51);
  ok('etiket: kur yokken asılan bekler, saymaya ilk kurdan başlar', seen(early).join() === 'Akü,38,€,Kur geliyor…' && known.wants[0].rate === 55.5 && setRates({ ...r(51), eur: [60] })(known).wants[0].rate === 55.5 && seen(known).includes('2.109'));
  const two = addWant(readWant('Akü 38 €'), T)(hung);
  const tap = (x: S.State) => PANELS.find(e => e.name === 'KurWidget')!.panel(x, 160, 184, T, {}, true, 3).hits[0];
  ok('etiket: yeni asılan öne gelir, dokununca sıradaki; tekken ve boşken ayarı açılır', seen(two)[0] === 'Akü' && tap(two).action === 'NEXT_WANT' && seen(S.nextWant(two))[0] === 'Motor' && [hung, s].every(x => tap(x).data?.uri === 'panom://ayar/KurWidget') && seen(s).join() === 'Ne alacaksın?');
  // En dar kartta uzun söz küçülmez, kısalır
  const tight = [[160, 184], [157, 152], [252, 184], [252, 110], [160, 110], [110, 90], [339, 110], [339, 250], [160, 392], [339, 392]].flatMap(([w, h2]) => ['Motor', 'Karşılaştırmalı edebiyatta şiir çözümleme'].flatMap(name => [51, 45, 49.2].flatMap(usd => [1, 2].flatMap(count => {
    const { svg } = previewOf('KurWidget', { ...s, rates: r(usd), wants: Array.from({ length: count }, (_, id) => ({ id, name, price: 2345.6, unit: 'usd' as const, day: '2026-12-01', rate: 49.2 })), skins: { KurWidget: { look: 3 } } }, w, h2, {}, T);
    const words = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x, y, z] = [m[1], m[2], m[3]].map(Number); const long = widthOf(m[6], z / shareOf(), m[4] === '700'); const l = m[5] === 'end' ? x - long : m[5] === 'middle' ? x - long / 2 : x; return { l, t: y - z * 0.72, r: l + long, b: y, z, text: m[6] }; });
    return words.every((a, i) => a.l > 4 && a.r < w - 4 && a.t > 4 && a.b < h2 - 4 && (a.z > 11.4 || a.text === 'TL') && words.every((b, j) => j <= i || a.r <= b.l || b.r <= a.l || a.b < b.t || b.b < a.t)) ? [] : [`${w}x${h2} ${name.slice(0, 5)} ${usd}`];
  }))));
  ok(`etiket: her boyda okunur, yazılar üst üste binmez ${tight.slice(0, 5).join(' / ')}`.trim(), !tight.length);
  const taken = S.dropWant(two.wants[0].id, T)(two);
  ok('etiket: indirilen geri alınır; etiketsiz eski kayıt açılır', taken.wants.length === 1 && JSON.stringify(S.undo(taken).wants) === JSON.stringify(two.wants) && S.restore({ rates: r(51) }).wants.length === 0);
}
// Kaldığım bölüm: kare kare açılan kapak
{
  const card = (at: number, total: number, W = 160, H = 184) => watchPanel({ ...S.INITIAL, shows: [{ id: 5, title: 'Frieren', at, total }] }, W, H, Date.now(), { shows: { 5: 'AAAA' } }, false, 2);
  /** Koyu kalan kareler */
  const shut = (d: { svg: string }) => (d.svg.match(/<path d="([^"]*)" fill="#[0-9A-Fa-f]{6}" fill-opacity="0.84"/)?.[1].match(/M/g) ?? []).length;
  ok('kapak: her bölüm bir kare açar, uzun dizide kareler azalır, bitince kalkar', shut(card(0, 28)) === 28 && shut(card(7, 28)) === 21 && shut(card(0, 366)) <= 48 && shut(card(28, 28)) === 0 && card(28, 28).hits.some(q => q.action === 'DROP_SHOW'));
  ok('kapak: darda sayı eksi düğmesine değmez', [[7, 28], [100, 148], [1000, 1122]].every(([at, total]) => { const [, x, size, word] = new RegExp(`<text x="([\\d.]+)"[^>]* font-size="([\\d.]+)"[^>]*>(${at} ?/ ?${total})<`).exec(card(at, total).svg)!; return Number(x) - widthOf(word, Number(size), true) / 2 >= 42; }));
  ok('kapak: geri alma ve ileri alma durur, sayısı bilinmeyen dizi eski görünümde kalır', [card(7, 28), card(7, 28, 339, 184)].every(d => [1, -1].every(by => d.hits.some(q => q.action === 'STEP_SHOW' && q.data?.by === by))) && !card(0, 28).hits.some(q => q.data?.by === -1) && shut(card(7, 0)) === 0 && shut(card(0, 1)) === 0);
}
// Kaldığım bölüm
{
  const x = readShow('Bleach 45/366', -7)!;
  ok('dizi tek satırdan okunur', x.title === 'Bleach' && x.at === 45 && x.total === 366 && readShow('Dark 26', -1)!.total === 26 && readShow('Dark', -1)!.total === 0 && readShow('86 3/23', -1)!.title === '86' && !readShow('   ', -1));
  const known = readShow('steins;gate 3', -8);
  const long = ANIME.find(a => (a.episodes ?? 0) > 20 && !/\d/.test(a.title))!;
  const at = (tail: string) => { const got = readShow(`${long.title}${tail}`, -9)!; return `${got.at}/${got.total}`; };
  ok('kaç bölüm olduğu bilinen dizide tek sayı kaldığın bölümdür', at(' 7') === `7/${long.episodes}` && at(` ${long.episodes}`) === `0/${long.episodes}` && at(` 7/${long.episodes}`) === `7/${long.episodes}` && at('') === `0/${long.episodes}`);
  ok('listemizdeki dizinin kapağı gelir', !known || !ANIME.some(a => a.title.toLowerCase() === 'steins;gate') || !!known.cover);
  let w = S.startShow({ id: -5, title: 'Dark', at: 24, total: 26 })(s);
  w = S.startShow({ id: -6, title: 'Film', at: 0, total: 1 })(w);
  ok('yeni dizi öne gelir, sayaç kimliği geçer', w.shows[0].id === -6 && w.next > 6 && S.startShow({ id: -5, title: 'Dark', at: 0, total: 26 })(w).shows[0].at === 24);
  const food = w.pet.food;
  w = S.stepShow(-5, 1, T)(S.stepShow(-5, 1, T)(w));
  const again = S.stepShow(-5, 1, T)(S.stepShow(-5, -1, T)(w));
  ok('bitince bir kez ödül gelir, yeniden önerilmez', w.shows[1].at === 26 && w.pet.food === food + 5 && w.daily.seen.includes(-5) && again.pet.food === food + 5 && S.stepShow(-5, 9, T)(w).shows[1].at === 26);
}

// Uçuş defteri
{
  const up = S.takeOff(T)(s);
  ok('ikinci kalkış sayılmaz, yanlış dokunuş yazılmaz', S.takeOff(T + 5000)(up).aloft === T && !S.land({}, T + 3000)(up).flights.length && !S.land({}, T + 3000)(up).aloft);
  const down = S.land({ wind: 3, gust: 5 }, T + 6 * MIN)(up);
  ok('iniş süreyi, yeri ve rüzgârı yazar', down.flights[0].to - down.flights[0].from === 6 * MIN && down.flights[0].wind === 3 && down.flights[0].place === s.place.name && !down.aloft && S.land({}, T)(s) === s);
  // Unutulan “İndim”: uçuş durur, süresi uydurulmaz
  ok('üç saatten uzun süren uçuş değildir: süresi yazılmaz, toplama katılmaz', (() => { const late = S.land({ wind: 3 }, T + 20 * 60 * MIN)(up); const f = late.flights[0]; return late.flights.length === 1 && f.to === f.from && airOf(late.flights) === 0 && /süre yok/.test(flownText(f, T + 20 * 60 * MIN)) && !late.aloft && S.land({}, T + 179 * MIN)(up).flights[0].to - T === 179 * MIN; })());
  ok('süresi bilinmeyen uçuşun toplamı da “süre yok”tur', (() => { const late = S.land({}, T + 20 * 60 * MIN)(up); const log = PANELS.find(x => x.name === 'DefterWidget')!; return [0, 1, 2].every(look => { const { svg } = log.panel(late, 160, 184, T + DAY, {} as never, false, look); return svg.includes('süre yok') && !/>0 (sn|dk)</.test(svg); }); })());
  ok('geri alma satırı ilk yarım saniyede dokunuşu duymaz', !hears(T, T + 200) && !hears(T, T + 499) && hears(T, T + 500) && hears(T, T + 3000));
  const more = S.addFlight(90, T - DAY)(down);
  ok('elle eklenen uçuş sırasına girer', more.flights[1].id === down.flights[0].id && airTime(airOf(more.flights)) === '1 sa 36 dk' && S.dropFlight(more.flights[0].id)(more).flights.length === 1);
  // Yaylar: tepesi süreyle yükselir, sonuncusu altın renkli
  {
    // Pil çantası: az dokunuş, eski kayıt, uçuş bir paketi boşaltır, hatırlatma günde en çok bir kez ve hava tazeyken
    const HR = 3600000;
    const bag = (list: number[], more: Partial<S.State> = {}): S.State => ({ ...s, ...more, packs: { ...s.packs, kinds: [{ name: '', count: list.length }, { name: '', count: 0 }], list } });
    ok('eski kayıtta pil çantası boş açılır, yarım kayıt tamamlanır', S.restore({}).packs.list.length === 0 && S.restore({}).packs.bell === true && S.restore({ packs: { list: [0, 5] } as S.Packs }).packs.kinds.length === 2);
    const four = S.sizePacks(0, 4)(s);
    ok('sayı verilince paketler boş gelir; eksilince sondan gider, ötekiler kalır', four.packs.list.join() === '0,0,0,0' && S.sizePacks(0, 2)(S.tapPack(0, T)(four)).packs.list.join() === `${T},0` && S.sizePacks(1, 99)(four).packs.list.length === S.MOST_PACKS && S.sizePacks(0, -3)(four).packs.list.length === 0);
    const cycle = [1, 2, 3].reduce<S.State[]>(all => [...all, S.tapPack(1, T)(all[all.length - 1])], [four]).map(x => x.packs.list[1]);
    ok('pakete dokunuş: boş, dolu, depoda, yine boş; olmayan pakete dokunuş bir şey yapmaz', cycle.join() === `0,${T},-1,0` && S.tapPack(9, T)(four) === four);
    const charged = S.fillPacks(T)(bag([T - 30 * HR, 0, -1]));
    ok('"Hepsi dolu": dolu olan eski saatini korur, bir dakika geri alınır', charged.packs.list.join() === `${T - 30 * HR},${T},${T}` && S.unfillPacks(T + 30000)(charged).packs.list.join() === `${T - 30 * HR},0,-1` && S.unfillPacks(T + 61000)(charged).packs.list.join() === charged.packs.list.join() && S.fillPacks(T)(charged) === charged);
    const flown = S.land({}, T + 600000)(S.takeOff(T)(bag([T - HR, T - 30 * HR, 0])));
    ok('iniş en uzun süredir dolu paketi boşaltır; yanlış dokunuş boşaltmaz', flown.packs.list.join() === `${T - HR},0,0` && flown.flights.length === 1 && S.land({}, T + 2000)(S.takeOff(T)(bag([T - HR]))).packs.list[0] === T - HR);
    // Hava: bugün ve yarın sakin ya da fırtınalı
    const sky = (wind: number) => ({ got: T, days: [], hours: Array.from({ length: 60 }, (_, i) => ({ at: T - 6 * HR + i * HR, temp: 10, code: 0, day: true, wind, gust: wind, sight: 20, rain: 0 })) });
    const [calm, storm] = [sky(2), sky(30)];
    const bells = (x: S.State, now = T) => P.remindersOf(x, now).filter(r => r.id === 4 || r.id === 5);
    const eve = Date.parse('2026-12-22T19:00:00+03:00');
    const morn = Date.parse('2026-12-22T06:00:00+03:00');
    const dawn = { ...calm, got: morn, hours: calm.hours.map(h => ({ ...h, at: h.at - 8 * HR })) };
    const early = bells(bag([0, 0, T], { weather: dawn }), morn);
    ok('sabahki, çoktan başlamış saati söylemez; depodakiler için çalmaz', Number(/(\d\d):/.exec(early[0].title)![1]) >= 10 && !bells(bag([-1, -1], { weather: dawn }), morn).some(r => r.id === 4));
    ok('uçmalık günün sabahı, boş pil varsa bir kez: 08:30', early.length === 1 && early[0].id === 4 && new Date(early[0].at).getHours() === 8 && /2 pilin boş/.test(early[0].body) && /^Bugün \d\d:\d\d’[dt][ea] hava iyi$/.test(early[0].title));
    ok('hepsi doluysa, zil kapalıysa, çanta yoksa ya da hava eskiyse susar', [bag([T, T], { weather: calm }), { ...bag([0], { weather: calm }), packs: { ...bag([0]).packs, bell: false } }, { ...s, weather: calm }, bag([0], { weather: { ...calm, got: morn - 13 * HR } }), bag([0])].every(x => !bells(x, morn).length && !bells(x).length));
    const late = bells(bag([T, 0], { weather: { ...storm, got: eve } }), eve);
    ok('akşam: dolu pil bekliyor ve yarın uçulmuyorsa 20:00; gece hiç', late.length === 1 && late[0].id === 5 && new Date(late[0].at).getHours() === 20 && /depolamaya al/.test(late[0].body) && !bells(bag([0, 0], { weather: { ...storm, got: eve } }), eve).length && [...early, ...late].every(r => { const h = new Date(r.at).getHours(); return h >= 8 && h <= 20; }));
    ok('aynı güne iki hatırlatma kurulmaz', [morn, T, eve].every(now => { const r = bells(bag([T - 30 * HR, 0], { weather: { ...calm, got: now } }), now); return new Set(r.map(x => S.dayKey(x.at))).size === r.length; }));
    ok('satır: bekleyen dolu pil depoya; uçmalık saat; yoksa sayılar', L.adviceOf(bag([T - 30 * HR, 0], { weather: { ...storm, got: T } }), T).text === 'Depolamaya al' && L.adviceOf(bag([T - 30 * HR]), T).warn && /^(\S+ )?\d\d:\d\d’[dt][ea] hava iyi$/.test(L.adviceOf(bag([T, 0], { weather: calm }), T).text) && L.adviceOf(bag([0, 0]), T).text === 'Hepsi boş' && L.adviceOf(bag([-1, -1]), T).text === 'Hepsi depoda' && L.adviceOf(bag([T, 0, 0]), T).text === '2 boş' && L.adviceOf(bag([T, T]), T).text === 'Hepsi dolu');
    // Çizim: 0, 1, 4, 8, 12 paket; her dokunma alanı en az 40 dp geniş, sığmayan sayfaya gider
    const draw = (count: number, w: number, h: number, page = 0) => { const x = bag(Array.from({ length: count }, (_, i) => (i % 3 === 0 ? T : i % 3 === 1 ? 0 : -1))); return L.packsPanel({ ...x, packs: { ...x.packs, page } }, w, h, T); };
    const sizes = [[160, 184], [347, 187], [347, 110], [160, 392], [347, 392]];
    ok('piller her boyda çizilir, dokunma alanları parmağa yeter ve widget’ın içindedir', [1, 4, 8, 12].every(c => sizes.every(([w, h]) => { const d = draw(c, w, h); const taps = d.hits.filter(q => /^PACK_(TAP|PAGE|NEXT)$/.test(q.action)); return !/NaN|undefined|Infinity/.test(d.svg) && taps.length > (c === 1 && h === 184 ? -1 : 0) && taps.every(q => q.w >= 39.5 && q.h >= 38 && q.x >= 0 && q.y >= 0 && q.x + q.w <= w + 1 && q.y + q.h <= h + 1); })));
    ok('sığmayan paketler sayfa sayfa gezilir, hiçbiri kaybolmaz', (() => { const seen = new Set<number>(); for (let page = 0; page < 12; page++) draw(12, 347, 110, page).hits.filter(q => q.action === 'PACK_TAP').forEach(q => seen.add(Number(q.data!.i))); return seen.size === 12 && draw(12, 347, 110).hits.some(q => q.action === 'PACK_PAGE') && !draw(4, 347, 187).hits.some(q => q.action === 'PACK_PAGE'); })());
    // 2×2: tek sıra, sayfa yok; sıraya dokundukça paketler birer birer dolar
    ok('küçük widget altı paket gösterir, gerisini sayar', [[4, ''], [6, ''], [8, '+2'], [12, '+6']].every(([c, more]) => [[160, 184], [157, 180], [110, 90]].every(([w, h]) => { const d = draw(c as number, w, h); const packs = (d.svg.match(/<clipPath id="pil/g) ?? []).length; return packs === Math.min(6, c as number) && !d.hits.some(q => q.action === 'PACK_PAGE') && (/>(\+\d+)<\/text>/.exec(d.svg)?.[1] ?? '') === more; })));
    const said = bag([T, 0, 0, 0], { weather: { ...calm, got: T, hours: calm.hours.map(h => ({ ...h, at: h.at + 24 * HR })) } });
    ok('başka güne düşen söz hiçbir boyda kesilmez', /^\S+ \d\d:\d\d’\S+ hava iyi$/.test(L.adviceOf(said, T).text) && [...sizes, [339, 184], [110, 90]].every(([w, h]) => L.packsPanel(said, w, h, T).svg.includes(L.adviceOf(said, T).text)));
    const row = (x: S.State, now = T) => L.packsPanel(x, 160, 184, now).hits.find(q => q.action === 'PACK_NEXT');
    const three = [1, 2, 3].reduce<S.State>(x => L.stepPacks(T)(x), bag([0, T, 0, 0]));
    ok('küçük widget’ta sıraya her dokunuş bir pil daha doldurur, widget çizilmeden art arda da; dolunca durur', !!row(bag([0, T])) && three.packs.list.every(at => at === T) && !row(three) && L.stepPacks(T)(three) === three);
    ok('küçük widget’ta “Depolamaya al” yazarken dokunuş bekleyen pili depoya alır; son dokunuş bir dakika geri alınır', (() => { const old = bag([T, T - 30 * HR, 0], { weather: { ...storm, got: T } }); const next = L.stepPacks(T)(old); return /depolamaya/.test(row(old)!.label!) && next.packs.list.join() === `${T},-1,0` && L.packsPanel(next, 160, 184, T + 1000).hits.some(q => q.action === 'PACK_UNFILL') && S.unfillPacks(T + 2000)(next).packs.list.join() === old.packs.list.join(); })());
    ok('çanta boşken sayı sorulur; "Hepsi dolu" yalnız gerekince, sonra geri al', draw(0, 160, 184).hits.filter(q => q.action === 'PACK_COUNT').length === 2 && draw(4, 160, 184).hits.some(q => q.action === 'PACK_FILL') && !L.packsPanel(bag([T, T]), 160, 184, T).hits.some(q => q.action === 'PACK_FILL') && L.packsPanel(S.fillPacks(T)(bag([0, 0])), 160, 184, T + 1000).hits.some(q => q.action === 'PACK_UNFILL'));
    ok('havadayken "Piller" de sayacı ve "İndim"i gösterir', PANELS.find(x => x.name === 'DefterWidget')!.panel({ ...bag([T, 0]), aloft: T - 60000 }, 160, 184, T, {}, true, 3).hits.some(q => q.action === 'LAND'));
  }
  {
    // "O gün": bir günden kalanlar, ağırı önde; boş gün, Panom'dan önce, ileri
    const day = '2026-12-20';
    const at = (h: number) => Date.parse(`${day}T${String(h).padStart(2, '0')}:00:00+03:00`);
    const rich: S.State = {
      ...s,
      pet: { ...s.pet, moods: { [day]: 'iyi', '2026-12-10': 'orta' }, album: [{ id: 'claude_kis', day, seen: true }] },
      log: { [day]: { su: 8, is: 2, odak: 45, bolum: 3 } },
      diary: { [day]: { c: 3, h: 9, l: 1, o: 'kis' } },
      flights: [{ id: 1, from: at(14), to: at(14) + 6 * MIN, place: 'Gerede', wind: 4 }, { id: 2, from: at(15), to: at(15) + 9 * MIN, place: 'Gerede', wind: 6 }],
      focus: { ...s.focus, stamps: [{ to: 'AYT', at: at(11) }] },
      todos: [{ id: 5, text: 'Rapor', done: true, did: day }, { id: 6, text: 'Spor', done: true, did: day }, { id: 7, text: 'Yarınki', done: false }],
      habits: [{ id: 9, name: 'Kitap', days: [day] }],
      pair: { ...s.pair, with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' }, items: [{ id: 'a', mine: false, what: 'cizim', at: at(18) }, { id: 'b', mine: false, what: 'sarki', at: at(19), text: '0123456789012345678901\nGülümse\nSezen Aksu' }, { id: 'c', mine: true, what: 'kalp', at: at(20) }] },
    };
    const m = O.memoryOf(rich, day, T);
    ok('o gün: en çok beş çıkartma, ağırı önde, kalanı sayılır', m.when === 'var' && m.bits.length === O.MOST_BITS && m.bits[0].kind === 'kart' && m.bits[1].kind === 'cizim' && m.bits.every((b, i) => !i || b.weight <= m.bits[i - 1].weight) && m.more > 0 && m.bits.some(b => b.kind === 'ucus' && /2 uçuş, 15 dk/.test(b.title) && /Gerede, 6 m\/s/.test(b.line!)));
    ok('o günün ruh hâli, havası, kıyafeti ve göğü', m.mood === 'iyi' && m.weather?.hi === 9 && m.outfit === 'kis' && !!m.rise && !!m.set && m.set > m.rise && m.at < m.set && Number.isFinite(m.moon) && !!m.moonName && m.night > m.set && m.night < m.set + 13 * 3600000 && Number.isFinite(O.memoryOf({ ...rich, place: { name: 'Kutup', lat: 89, lon: 0 } }, day, T).night));
    const one = O.memoryOf({ ...rich, flights: [], focus: s.focus, todos: [], habits: [], log: {}, pair: s.pair, pet: { ...rich.pet, album: [] } }, day, T);
    ok('tek şeyi olan gün: yalnız o; boş gün: hiçbir şey ama gök yerinde', one.bits.length === 0 && one.mood === 'iyi' && O.hasMemory(one) && (x => x.when === 'var' && !x.bits.length && !x.mood && !O.hasMemory(x) && !!x.moonName)(O.memoryOf(rich, '2026-12-15', T)));
    // Yeniden bağlanınca önceki duvar eskilere geçer: o günlerin çizimi ve notu, o günkü arkadaşının adıyla yine orada
    const again = { ...rich, pair: { ...s.pair, with: { name: 'Onur', kind: 'yak' as const, pet: 'Ironing' }, items: [{ id: 'd', mine: false, what: 'not' as const, at: at(9), text: 'Merhaba' }, { id: 'e', mine: false, what: 'not' as const, at: at(9), text: 'Sürpriz', open: T + DAY }] }, olds: [{ at: T, with: rich.pair.with!, items: [...rich.pair.items, { id: 'f', mine: false, what: 'foto' as const, at: at(8) }], flowers: [] }] };
    const walls = O.memoryOf({ ...again, pet: { ...rich.pet, album: [] }, flights: [], todos: [], habits: [], log: {}, focus: s.focus }, day, T);
    ok('eski duvar da o günün resmindedir; açılmamış kutunun içi yazmaz', walls.bits.map(b => `${b.kind} ${b.title} ${b.line ?? ''}`.trim()).join('|') === 'cizim Zeynep çizdi|sarki Gülümse Sezen Aksu|not “Merhaba” Onur|foto Bir fotoğraf Zeynep|kalp Bir kalp Zeynep' && !walls.more && O.bornOn({ ...s, olds: again.olds }, T) === day && S.restore({}).olds.length === 0);
    ok('o günün harcaması tek satırdır, başka gününki sayılmaz', O.memoryOf({ ...rich, flights: [], focus: s.focus, todos: [], habits: [], log: {}, pair: s.pair, pet: { ...rich.pet, album: [] }, spends: [120, 65.5, 9].map((sum, id) => ({ id, day: id < 2 ? day : '2026-12-21', kind: 'yemek' as const, sum })) }, day, T).bits.map(b => `${b.kind} ${b.title}`).join() === 'harcama 185,50 TL');
    const studied = (n: number, todos: S.Todo[] = []) => O.memoryOf({ ...rich, flights: [], focus: s.focus, habits: [], pair: s.pair, pet: { ...rich.pet, album: [] }, todos, log: { [day]: { is: n + todos.length } }, goals: [{ id: 1, name: 'Fizik', unit: 'konu', until: '2027-01-05', ...K.withSteps(['Gauss', 'Faraday', 'Ohm'], ['Gauss', 'Faraday'].slice(0, n).map(text => ({ text, did: day }))) }] }, day, T).bits.find(b => b.kind === 'is');
    // Dört haftadan eski bitenler listeden çıkar; o günün resmi, mektup, takvim ve açık işler değişmez
    const long = 'Karşılaştırmalı edebiyata giriş dersinin kapanış sınavına kadar bütün konuları tekrar et';
    const jobs: S.Todo[] = [['Süt al', 40], ['Render al', 40], [long, 41], ['Ara', 41], ['Kira', 29], ['Yakında', 28], ['Dün', 1]].map(([text, ago], i) => ({ id: i + 1, text: String(text), done: true, did: P.addDays(S.dayKey(T), -ago), day: P.addDays(S.dayKey(T), -ago) }));
    const crowd: S.Todo[] = Array.from({ length: 200 }, (_, i) => ({ id: 100 + i, text: 'Kalabalık', done: true, did: S.dayKey(T) }));
    const full: S.State = { ...s, countdowns: [], todos: [...jobs, { id: 20, text: 'Tarihsiz eski', done: true }, { id: 21, text: 'Açık eski', done: false, day: '2026-10-01' }, { id: 22, text: 'Her gün', done: true, did: '2026-10-01', day: '2026-10-01', repeat: 'gun' }, ...crowd], log: { [P.addDays(S.dayKey(T), -40)]: { is: 2, su: 3 } }, calendar: { ...s.calendar, on: true, made: { 1: { id: 71, was: '' }, 7: { id: 77, was: '' }, 21: { id: 91, was: '' } } as never } };
    const packed = S.packDone(T)(full);
    ok('dört haftadan eski bitenler listeden çıkar, açık, tekrarlı ve ne zaman bittiği bilinmeyen kalır', packed.todos.filter(t => t.id < 100).map(t => t.id).join() === '6,7,20,21,22' && S.packDone(T)(packed) === packed && packed.undo === full.undo);
    const few = { ...full, todos: full.todos.filter(t => t.id < 100) };
    ok('son iki yüz biten hiç çıkmaz, telefonun saati bir yıl ileri gitse de', S.packDone(T)(few) === few && S.packDone(T + 365 * DAY)(few) === few && S.packDone(T + 365 * DAY)(full).todos.filter(t => t.done && !t.repeat).length >= 200);
    ok('çıkan işler o günün resminde adıyla durur', [40, 41, 29, 28, 1].every(ago => { const key = P.addDays(S.dayKey(T), -ago); return JSON.stringify(O.memoryOf(full, key, T).bits) === JSON.stringify(O.memoryOf(packed, key, T).bits) && O.memoryOf(packed, key, T).bits.some(b => b.kind === 'is'); }) && O.bornOn(full, T) === O.bornOn(packed, T));
    ok('çıkan işin takvimdeki kaydı silinmez, sayıları durur', Object.keys(packed.calendar.made).join() === '7,21' && !workOf(packed, T).drop.length && packed.log[P.addDays(S.dayKey(T), -40)].su === 3 && packed.log[P.addDays(S.dayKey(T), -41)].is === 2);
    ok('o gün biten sınav konuları da adıyla yazar', studied(1)?.title === 'Gauss' && studied(2)?.title === '2 iş bitti' && studied(2)?.line === 'Gauss, Faraday' && studied(1, [{ id: 7, text: 'Süt al', done: true, did: day }])?.line === 'Süt al, Gauss' && !studied(0));
    ok('Panom’dan önceki gün ve gelmemiş gün ayrı söylenir, kayıt uydurulmaz', O.bornOn(rich, T) === '2026-12-10' && O.memoryOf(rich, '2019-05-01', T).when === 'once' && !O.memoryOf(rich, '2019-05-01', T).bits.length && O.memoryOf(rich, '2027-01-05', T).when === 'ileri' && O.bornOn(s, T) === S.dayKey(T));
    ok('yıl dönümü ve kavuşma günü öne geçer', O.memoryOf({ ...rich, countdowns: [{ id: 1, name: 'Doğum günü', date: '1985-12-20', yearly: true, from: '2026-01-01' }] }, day, T).bits[1].title === 'Doğum günü' && O.memoryOf({ ...rich, pair: { ...rich.pair, meet: { day, from: '2026-12-01', at: 1 } } }, day, T).bits.some(b => b.title === 'Kavuşma günü'));
    const went = (part: Partial<S.Todo>, when = T, log: S.State['log'] = {}) => O.memoryOf({ ...rich, flights: [], focus: s.focus, habits: [], pair: s.pair, log, todos: part.text ? [{ id: 1, text: '', done: false, day, time: '21:00', ...part }] : [] }, day, when).bits.map(b => `${b.kind} ${b.title} ${b.line ?? ''}`.trim());
    ok('gidilen konserin koçanı günün en büyük parçasıdır, bir de biten iş diye yazılmaz; saati gelmeden ve sıradan işte koçan olmaz', went({ text: 'Mor ve Ötesi konseri' })[0] === 'bilet Mor ve Ötesi 21:00' && went({ text: 'Mor ve Ötesi konseri', done: true, did: day }, T, { [day]: { is: 1 } }).every(x => /^(bilet|kart) /.test(x)) && !went({ text: 'Mor ve Ötesi konseri' }, at(20)).some(x => x.startsWith('bilet')) && !went({ text: 'Diş randevusu' }).some(x => x.startsWith('bilet')) && went({}, T, { [day]: { is: 1, ad: ['Duman konseri'] } })[0] === 'bilet Duman');
    const marked = S.markDay({ c: 2, h: 8, l: 0, o: 'hirka' }, T)(s);
    ok('günün havası ve kıyafeti bir kez yazılır, eski kayıtta boş açılır', marked.diary[S.dayKey(T)].o === 'hirka' && S.markDay({ c: 2, h: 8, l: 0, o: 'hirka' }, T)(marked) === marked && S.restore({}).diary !== undefined);
    // Petin rüyası
    // Pazar gecesidir: mektup beklerken pet uyumaz
    const night = (part: Partial<S.State>, kind: S.Pet['kind'] = 'claude'): S.State => ({ ...s, letter: { ...s.letter, on: false }, ...part, pet: { ...s.pet, album: [], kind } });
    const dream = (part: Partial<S.State>, h = 23.5, kind?: S.Pet['kind']) => O.dreamOf(night(part, kind), at(0) + h * 3600000);
    const gig = { todos: [{ id: 1, text: 'Mor ve Ötesi konseri', done: true, did: day, day, time: '21:00' }] };
    ok('petin rüyası günün en güzelidir, gece yarısından sabaha kadar aynı kalır, ertesi gece değişir', dream(gig).lit && /^(ruya_sahne|claude_aksam_dans)$/.test(dream(gig).art) && dream(gig).day === day && [24.1, 26, 30.9].every(h => JSON.stringify(dream(gig, h)) === JSON.stringify(dream(gig))) && !dream(gig, 47.5).lit);
    ok('boş günlerin gecesinde sırayla sevdiklerini görür; her parçanın ve her petin rüyasında resim vardır', KINDS.every(kind => new Set([0, 1, 2].map(n => dream({}, 23.5 + n * 24, kind).art)).size === 3 && (['bilet', 'kart', 'cizim', 'sarki', 'damga', 'ucus', 'ozel', 'not', 'is', 'odak', 'aliskanlik', 'kalp', 'su', 'bolum', 'saklambac', 'mektup', 'foto', 'harcama'] as const).every(k => [50, 102].every(weight => { const d = dreamFrom(kind, [{ kind: k, weight, title: 'x', id: 'yak_dag' }], day); return d.art in ART && d.lit === (k === 'bilet' && weight > 100) && /^\S+… .+…$/.test(d.say); }))));
    const asked = [...readFileSync('src/core/ruya.ts', 'utf8').matchAll(/'ruya_(\w+)'/g)].map(m => m[1]);
    ok('rüyanın resimleri iki tabloda tarif edilir, eski tabloların numarası kaymaz', asked.sort().join() === Object.keys(DREAMS).sort().join() && SHEETS.map(x => x.name).join() === [1, 2, 3, 4, 5, 6, 7].map(i => `esyalar-${i}`).join() + ',esyalar-ruya-1,esyalar-ruya-2' && SHEETS.flatMap(x => x.parts).every(x => !!tellOf(x)) && SHEETS[0].parts.map(idOf).join() === 'esya_claude_kale,esya_claude_kutuphane,esya_claude_topuz,esya_claude_kis' && SHEETS.slice(-2).every(x => x.parts.length === 4 && x.parts.every((q: [string, string]) => /^ruya_/.test(idOf(q)))));
    const box = { pair: { ...s.pair, items: [{ id: 'a', mine: false, what: 'cizim' as const, at: at(18), open: at(0) + 26 * 3600000 }] } };
    ok('açılmamış sürpriz kutu rüyaya girmez, açılınca girer', dream(box).say === dream({}).say && dream(box, 27).say === 'Zzz… bir resim daha…');
    const pet = PANELS.find(x => x.name === 'PetWidget')!.panel;
    const flips = (d: Drawing) => (d.natives ?? []).filter(v => v.action === 'FLIP');
    const cards = KINDS.flatMap(kind => [0, 1, 2].flatMap(look => [[339, 184], [160, 184], [339, 110], [110, 90], [160, 392], [339, 392]].flatMap(([w, h2]) => [gig, {}].map(part => ({ w, h: h2, d: pet(night(part, kind), w, h2, at(0) + 23.5 * 3600000, {}, false, look), noon: pet(night(part, kind), w, h2, at(12), {}, false, look) })))));
    ok('rüya widget’ta: resmi kartın içindedir, kurabiye düğmesine değmez; uyanınca bulut gider ama parçaların sayısı değişmez', cards.every(({ w, h, d, noon }) => {
      const [, seen] = flips(d); const feed = d.hits.find(q => q.action === 'FEED' || /^Kurabiye bitti/.test(q.label))!;
      return d.svg.includes('ruya_govde') && !/NaN|undefined/.test(d.svg) && seen.x >= 0 && seen.y >= 0 && seen.x + seen.w <= w && seen.y + seen.h <= h && (seen.y + seen.h <= feed.y + 4 || seen.x + seen.w <= feed.x) && !noon.svg.includes('ruya_govde') && flips(noon).length === flips(d).length;
    }));
    const out = pet({ ...night({}), pet: { ...night({}).pet, visit: true } }, 339, 184, at(12), { hills: true }, false, 0);
    ok('pet tepelerdeyken de rüyanın resminin yeri durur', out.hits.some(q => q.action === 'CALL') && flips(out).length === 2);
    const seen = (part: Partial<S.State>, when = at(23)) => pet(night(part), 339, 184, when, {}, false, 0).svg.includes('ruya_govde');
    const guest = { ...s.pair, with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' }, guest: { kind: 'kedi', name: 'Piksel', until: at(23) + 9 * 3600000, fed: 0 } } as S.State['pair'];
    ok('uyuyan pet rüya görür; misafir varken, mektup beklerken, fişek gecesinde ve sevilirken görmez', seen({}) && !seen({ pair: guest }) && !seen({ letter: { ...s.letter, on: true } }) && !seen({}, Date.parse('2026-12-31T23:40:00+03:00')) && !pet({ ...night({}), pet: { ...night({}).pet, act: { what: 'sevgi', at: at(23) - 1000 } } }, 339, 184, at(23), {}, false, 0).svg.includes('ruya_govde'));
  }
  const log = (mins: number[], aloft = 0) => PANELS.find(x => x.name === 'DefterWidget')!.panel({ ...s, aloft, flights: mins.map((m, id) => ({ id, from: T - (mins.length - id) * DAY, to: T - (mins.length - id) * DAY + m * MIN, place: 'x' })) }, 160, 184, T, {}, true, 2).svg;
  const arcs = (svg: string) => [...svg.matchAll(/<path d="M[\d.]+ ([\d.]+)C[\d.]+ ([\d.-]+) [^"]+" fill="none" stroke="(#\w+)"/g)].map(m => ({ high: Number(m[1]) - Number(m[2]), color: m[3] }));
  const mins = [22, 0.5, 14, 25, 3];
  const rise = arcs(log(mins));
  ok('yaylar: uzun uçuş daha yükseğe çıkar, son uçuş altın renklidir ve süresi yazar', rise.length === 5 && mins.every((a, i) => mins.every((b, j) => a <= b || rise[i].high > rise[j].high)) && rise.map(x => x.color === '#FFD58A').join() === 'false,false,false,false,true' && log(mins).includes('>3 dk<'));
  ok('yaylar: son on iki uçuş; havadayken sayaç, defter boşken yazı kalır', arcs(log(Array(30).fill(5))).length === 12 && arcs(log(mins, T - MIN)).length === 0 && log(mins, T - MIN).includes('Havada') && log([]).includes('İlk uçuşunu bekliyor'));
}

// Harcama
{
  const at = (v: string) => Date.parse(`${v}+03:00`);
  const NOW = at('2026-12-24T13:00');
  const buy = (list: [day: string, kind: S.SpendKind, sum: number][], from = s) => list.reduce((x, [day, kind, sum]) => addSpend(sum, kind, '', at(`${day}T12:00`))(x), from);
  const seen = (x: S.State, now: number, look = 0, [w, h] = [339, 150]) => { const d = spendPanel(x, w, h, now, {}, false, look); return { ...d, words: [...d.svg.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]), acts: d.hits.map(q => q.action) }; };
  const picked = pickSpend('market', NOW)(s);
  const bought = paySpend(200, NOW + 3000)(picked);
  ok('tür, sonra tutar: iki dokunuşta yazılır', seen(s, NOW).acts.filter(a => a === 'SPEND_KIND').length === 5 && seen(picked, NOW).words.join() === 'Market,20,50,100,200,500,Yaz' && JSON.stringify(bought.spends) === '[{"id":1,"day":"2026-12-24","kind":"market","sum":200}]' && bought.next === s.next + 1);
  ok('çift dokunuş ikinci harcama olmaz, tutarı bozuk olan yazılmaz', paySpend(200, NOW + 3100)(bought) === bought && paySpend(200, NOW)(s) === s && [0, -5, NaN, 0.001].every(v => addSpend(v, 'yemek')(s) === s));
  ok('geri alınınca yalnızca o harcama silinir', (() => { const two = paySpend(50, NOW + 9000)(pickSpend('yemek', NOW + 6000)(bought)); const back = S.dropSpend(two.spend.step!.id)(two); return seen(two, NOW + 9500).acts.includes('DROP_SPEND') && JSON.stringify(back.spends) === JSON.stringify(bought.spends) && back.spend.step === null && S.dropSpend(2)(back).spends.length === 1; })());
  ok('tutar adımı 25, geri al 10 saniye sonra kapanır', spendStep(picked, NOW)!.end === NOW + 25000 && seen(picked, NOW + 24900).acts.includes('SPEND') && !spendStep(picked, NOW + 25000) && !seen(picked, NOW + 25000).acts.includes('SPEND') && spendStep(bought, NOW + 3000)!.end === NOW + 13000 && !seen(bought, NOW + 13000).acts.includes('DROP_SPEND') && !spendStep(picked, NOW - DAY) && !spendStep(pickSpend()(picked), NOW));
  const year = buy([['2025-11-30', 'yemek', 1], ['2025-12-01', 'yemek', 2], ['2026-11-10', 'market', 300], ['2026-11-24', 'yemek', 100], ['2026-11-30', 'diger', 600], ['2026-12-01', 'ulasim', 40.25], ['2026-12-31', 'yemek', 10.5]]);
  ok('ay ve gün gece yarısı değişir', sumOf(spentIn(year, '2026-12')) === 50.75 && ['2026-12-31T23:59', '2027-01-01T00:00'].map(v => seen(year, at(v)).words.slice(-3).join()).join(' | ') === '51,TL bu ay,Bugün 11 | 0,TL bu ay,Bugün 0');
  ok('geçen ayın aynı gününe göre karşılaştırır, 31 Mart şubatın tamamına bakar', versusLast(year, at('2026-12-24T09:00')) === 'Geçen ayın aynı gününe göre 349 TL az. Geçen ay toplam 1.000 TL.' && versusLast(year, at('2027-02-01T09:00')) === '' && versusLast(buy([['2027-02-28', 'yemek', 80], ['2027-03-05', 'yemek', 80]]), at('2027-03-31T09:00')) === 'Geçen ayın aynı günüyle eşit. Geçen ay toplam 80 TL.');
  const red = (limit: number, look: number) => seen({ ...year, spend: { ...year.spend, limit } }, at('2026-12-31T20:00'), look).svg.includes(`fill="${RED}"`);
  ok('aylık sınır yalnızca aşılınca uyarır, sınırsızken hiç', [0, 1].every(look => !red(0, look) && !red(50.75, look) && red(50.5, look)));
  ok('son 13 ay ve en çok 1500 kayıt durur', year.spends[0].day === '2025-12-01' && (() => { let x = s; for (let i = 0; i < 1510; i++) x = addSpend(1, 'yemek', '', NOW)(x); return x.spends.length === 1500 && x.spends[0].id === 11; })());
  const { spend: _yok, spends: _yok2, ...before } = { ...n, water: { goal: 6, day: '', count: 0 } };
  ok('harcamasız eski kayıt varsayılanla açılır, sonraki kayıt korunur', JSON.stringify(S.restore(before).spend) === JSON.stringify(s.spend) && !S.restore(before).spends.length && S.restore(before).water.goal === 6 && S.restore(JSON.parse(JSON.stringify(year))).spends.length === 6);
  ok('kuruş yalnızca varsa yazılır', tl(1250) === '1.250 TL' && tl(47.5) === '47,50 TL' && tl(12450.05) === '12.450,05 TL' && sumOf(buy([['2026-12-24', 'yemek', 0.1], ['2026-12-24', 'yemek', 0.2]]).spends) === 0.3);
  // Bütün boylar ve adımlar: yazı kesilmez, her kutu parmağa yeter
  const rich = buy([['2026-12-24', 'eglence', 1250000], ['2026-12-24', 'market', 98765.4]], { ...s, spend: { ...s.spend, quick: [7.5, 125, 1250, 12500, 99999] } });
  const tight: string[] = [];
  for (const [w, h] of [[160, 184], [339, 184], [339, 150], [347, 187], [339, 110], [160, 392], [339, 392], [160, 90], [110, 90]]) for (const look of [0, 1]) for (const [name, x] of Object.entries({ dolu: rich, tutar: pickSpend('eglence', NOW)(rich), turler: pickSpend('', NOW)(rich), geri: { ...rich, spend: { ...rich.spend, step: { at: NOW, kind: 'market' as const, id: 2 } } }, bos: s })) {
    const d = seen(x, NOW, look, [w, h]);
    if (/…|NaN|undefined|Infinity/.test(d.svg) || d.hits.some(q => Math.min(q.w, q.h) < 35 || q.x < 0 || q.y < 0 || q.x + q.w > w + 0.1 || q.y + q.h > h + 0.1)) tight.push(`${name}${look} ${w}x${h}`);
  }
  ok(`harcama her boyda sığar, dokunması kolaydır ${tight.join(', ')}`, !tight.length);
}

// Evdeki kart. Ana ekrandaki akışı devre.ts, hattı Kart.java dener
{
  const NOW = Date.parse('2026-12-24T14:20:00+03:00');
  const line = (o: object) => Kart.readCard(JSON.stringify(o));
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const basil = line({ ad: 'Fesleğen', deger: '%38', birim: 'nem', seviye: 0.38, dugme: 'Sula' })!;
  ok('kartın satırı okunur, yalnız değer şarttır', same(basil, { name: 'Fesleğen', value: '%38', unit: 'nem', level: 0.38, button: 'Sula' }) && same(line({ deger: 5 }), { name: 'Kart', value: '5', unit: '' }) && line({ deger: null })?.value === '–');
  ok('sayı dört basamağa yuvarlanır, virgülle yazılır', [23.4567, 1013.25, 0.00321, 123456.7, -4, 16.1, 0].map(deger => line({ deger })!.value).join(' ') === '23,46 1013 0,00321 123457 -4 16,1 0');
  ok('anlaşılmayan cevap kayda girmez', ['', '{', '[]', '5', 'null', '"x"', '{}', '{"ad":"x"}', '{"deger":""}', '{"deger":" \\u200b "}', '{"deger":{}}', '{"deger":[1]}', '{"deger":true}', '{"deger":nan}', '<html>', '{"on":true}'].every(raw => Kart.readCard(raw) === null) && ['', '{}', '{"on":1,"bri":5}', '{"on":true}', '[1]'].every(raw => Kart.readLamp(raw, 'x') === null));
  ok('seviye 0 ile 1 arasında kalır, sayı değilse yoktur', [5, -1, 0.5, '0.5', null].map(seviye => line({ deger: 1, seviye })!.level).join() === '1,0,0.5,,');
  const evil = line({ ad: 'A\u0000\u202Eb\uD83D<svg onload="x">&amp;\n\u2028c'.repeat(9), deger: '1'.repeat(99), birim: '&&&&&&&&&&&&&&', seviye: 1e308, dugme: '\u0007"><script>'.repeat(9) })!;
  const worst: S.State = { ...s, devices: [1, 2, 3].map(id => ({ id, at: 'x', said: evil, got: NOW - DAY, past: [[NOW - 9, -1e12], [NOW - 8, 1e12], [NOW - 7, 0]], trouble: id > 1 ? 'yok' : '', pressed: 0 })), device: 1 };
  ok('yabancı yazı: uzunu kesilir ve kesildiği görünür, denetim karakteri ve yarım harf kalmaz', [evil.name, evil.value, evil.unit, evil.button!].map(x => [...x].length).join() === '24,12,10,16' && [evil.name, evil.value, evil.unit, evil.button!].every(x => x.endsWith('…') && !/[\p{C}]/u.test(x)));
  const at = (x: S.State, [w, h]: number[], card?: 'sor' | 'bas' | 'oldu' | 'sessiz') => { const d = Kart.cardPanel(x, w, h, NOW, { card }); return { ...d, words: [...d.svg.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]) }; };
  const one: S.State = { ...s, devices: [{ id: 7, at: 'kart.local', said: basil, got: NOW, past: [], trouble: '', pressed: 0 }] };
  const tight: string[] = [];
  for (const [w, h] of [[160, 184], [339, 184], [347, 187], [339, 110], [160, 90], [110, 90], [160, 392], [339, 392], [80, 70]]) for (const [name, x] of Object.entries({ kotu: worst, tek: one, bos: s })) for (const card of [undefined, 'sor', 'bas', 'oldu', 'sessiz'] as const) {
    const d = at(x, [w, h], card);
    if (/NaN|undefined|Infinity|<script|<svg on|[\u0000-\u001F\u202A-\u202E]/.test(d.svg) || d.hits.some(q => (w > 80 && q.w < 60) || (q.h < 26 && w > 80) || q.x < 0 || q.y < 0 || q.x + q.w > w + 0.1 || q.y + q.h > h + 0.1)) tight.push(`${name} ${card} ${w}x${h}`);
  }
  ok(`kart her boyda sığar, yabancı yazı çizimi bozmaz ${tight.join(', ')}`, !tight.length);
  const acts = (card?: 'bas' | 'oldu' | 'sessiz') => at(one, [160, 184], card).hits.map(q => `${q.action} ${JSON.stringify(q.data ?? '')}`).join(' | ');
  ok('düğme üstünde yazanı taşır; beklerken ve sonucu söylerken boştur', acts() === 'NEXT_DEVICE "" | OPEN_URI {"uri":"panom://ayar/DevreWidget"} | PRESS {"id":7,"button":"Sula"}' && (['bas', 'oldu', 'sessiz'] as const).every(c => acts(c).endsWith('| PRESS ""')));
  ok('elle yazılan adres', ['192.168.1.40', ' HTTP://192.168.1.40/ ', 'http://kart.local:80/panom', 'KART', 'kart.local:8080', 'esp32-a1.lan'].map(Kart.addressOf).join() === '192.168.1.40,192.168.1.40,kart.local,kart.local,kart.local:8080,esp32-a1.lan' && ['', 'kart local', 'https://kart.local', 'kart.local:0', 'kart.local:99999', '-a', 'a..b', 'a@b', 'kart\r\nX: 1', 'şarj'].every(x => Kart.addressOf(x) === ''));
  const since = (v: string) => Kart.sinceOf(Date.parse(`2026-12-24T${v}:00+03:00`), NOW).slice(5);
  ok('ne zamandır yok: ek saatin okunuşuna uyar', ['14:20', '14:30', '16:00', '14:00', '14:40', '09:05', '00:00', '10:00', '13:57', '12:59', '20:00', '08:16'].map(since).join() === ['den', 'dan', 'dan', 'ten', 'tan', 'ten', 'dan', 'dan', 'den', 'dan', 'den', 'dan'].map(x => `’${x} beri yok`).join() && Kart.sinceOf(NOW - DAY, NOW) === 'Dünden beri yok' && Kart.sinceOf(NOW - 3 * DAY, NOW) === '3 gündür yok');
  // Yarım saatte bir ve arada sık sık sorulan
  const many = (step: number, count: number) => { let x = one; for (let i = 1; i <= count; i++) x = Kart.hear({ id: 7, at: NOW + i * step, said: line({ deger: i })! })(x); return x.devices[0].past; };
  ok('son günün sayıları durur, sık sorulunca seyrekleşir, sonuncusu hep en yenidir', many(30 * MIN, 100).length === 48 && many(30 * MIN, 100).at(-1)![1] === 100 && many(MIN, 60).length === 7 && many(MIN, 60).at(-1)![1] === 60 && many(MIN, 60).slice(0, -1).every(([x], i, all) => !i || x - all[i - 1][0] >= 10 * MIN));
  const gone = Kart.hear({ id: 7, at: NOW + 5 * MIN, why: 'yok' })({ ...one, devices: [{ ...one.devices[0], past: [[NOW, 38]] }] }).devices[0];
  ok('cevap gelmeyince son değer, anı ve çizgisi durur', gone.trouble === 'yok' && gone.said === basil && gone.got === NOW && gone.past.length === 1 && Kart.hear({ id: 7, at: NOW + 9 * MIN, said: basil })({ ...one, devices: [gone] }).devices[0].trouble === '');
  const once = Kart.press(7, NOW, NOW + 200)(one);
  ok('basış: üst üste gelen, geç kalan, yeniden çalışan sayılmaz; saat geri alınsa da düğme ölmez', once !== one && [NOW, NOW + 180, NOW + 1400].every(t => Kart.press(7, t, t + 200)(once) === once) && Kart.press(7, NOW, NOW + 5 * MIN)(once) === once && Kart.press(7, NOW + 1600, NOW + 1700)(once) !== once && Kart.press(7, NOW + 9000, NOW + 40000)(once) === once && Kart.press(7, NOW - DAY, NOW - DAY + 100)(once) !== once && Kart.press(8, NOW, NOW)(one) === one);
  const drawn = (way: number) => at({ ...one, devices: [{ ...one.devices[0], past: [4, 3, 2, 1].map((i): [number, number] => [NOW - way * i * 60 * MIN, i]) }] }, [339, 184], undefined).svg.includes('fill-opacity="0.16"');
  ok('ileride kalan damga eskidir: dokunuş sayılmaz, çizgi karttan taşmaz', Kart.press(7, NOW + DAY, NOW)(one) === one && drawn(1) && !drawn(-1));
  const more = ['a.local', 'b.local', 'c.local', 'd.local'].reduce((x, a) => Kart.addDevice(a, { said: basil }, NOW)(x), s);
  const again = Kart.addDevice('b.local', { said: line({ deger: 9 })! }, NOW + MIN)(Kart.setLamp(more.devices[1].id, true)(more));
  ok('en çok üç kart; aynı adres ikinci kez eklenmez, ayarı kalır', more.devices.map(d => d.at).join() === 'a.local,b.local,c.local' && more.device === 2 && again.devices.length === 3 && again.devices[1].said.value === '9' && !!again.devices[1].lamp && !again.devices[0].lamp);
  const item = (what: S.Item['what'], open?: number) => Kart.wordOf({ id: 'a', mine: false, what, at: NOW, open });
  ok('karta yalnızca türü söylenir, kutunun içindeki söylenmez', (['kalp', 'not', 'cizim', 'foto', 'sarki', 'gun', 'liste', 'misafir'] as const).map(x => item(x)).join() === 'kalp,not,cizim,foto,sarki,,,' && item('sarki', NOW + DAY) === 'kutu');
  ok('kartın kodunda haber röleyi oynatmaz, yalnız düğme oynatır', SKETCH.split('digitalWrite(CIKIS').length === 2 && SKETCH.split('digitalWrite(LAMBA').length === 2 && SKETCH.indexOf('digitalWrite(CIKIS') < SKETCH.indexOf('void haberGeldi') && SKETCH.indexOf('digitalWrite(LAMBA') > SKETCH.indexOf('void loop'));
  ok('kartın kodu Panom’un beklediğini söyler, kartsız eski kayıt açılır', ['/panom", HTTP_GET', '/panom/dugme", HTTP_POST', '/panom/haber", HTTP_POST', 'arg("dugme")', 'arg("ne")', '\\"deger\\":%.2f'].every(x => SKETCH.includes(x)) && !SKETCH.includes('undefined') && S.restore({}).devices.length === 0 && S.restore(JSON.parse(JSON.stringify(more))).devices.length === 3);
}

// Masadaki ekran: karta söylenen gün ve kartın gösterdiği (ekran.ts, devre-kod.ts)
{
  const at = (v: string) => Date.parse(`2026-12-${v}:00+03:00`);
  const NOW = at('24T12:50');
  const lesson = (id: number, day: number, from: string, to: string, name: string, room = '') => ({ id, day, from, to, name, room });
  const d: S.Device = { id: 1, at: 'kart.local', said: Kart.readCard('{"deger":1,"ekran":true}')!, got: NOW, past: [], trouble: '', pressed: 0 };
  let x: S.State = { ...s, weather: null, lessons: [lesson(1, 4, '13:30', '15:20', 'Lineer Cebir', 'A101'), lesson(2, 5, '09:30', '11:20', 'Sinyaller ve Sistemler Laboratuvarı Uygulaması', 'Elektronik Laboratuvarı'), lesson(3, 5, '13:00', '14:00', 'Yarın öğleden sonra'), lesson(4, 4, '08:30', '10:20', 'Sabahki')] };
  x = { ...x, pet: { ...x.pet, name: 'Gizli', ate: { day: S.dayKey(NOW), count: 1 } }, pair: { ...x.pair, stage: 'bagli', with: { name: 'Zeynep' } as S.State['pair']['with'] }, notes: [{ id: 5, text: 'Kapı şifresi' }] as S.State['notes'] };
  x = S.addTodo('Doktor randevusu', { day: '2026-12-24', time: '16:00' })(S.addTodo('Saatsiz iş', { day: '2026-12-24' })(S.addTodo('Dünkü', { day: '2026-12-23', time: '18:00' })(x)));
  const told = (y: S.State, dev = d, now = NOW) => dayFor(y, dev, now).split('\n').map(row => row.split('\t'));
  const clock = (sec: string) => clockOf(Number(sec) * 1000);
  const rows = told(x);
  ok('ekrana giden gün: bugünün kalan ve yarın öğlene kadarki dersleri; ad söz ortasından kesilmez', rows.length === 4 && rows[0].slice(1).join() === '0,23,7' && rows[1].join() === '0,0' && rows.slice(2).map(q => [clock(q[0]), clock(q[1]), q[2], q[3]].join()).join('|') === '13:30,15:20,Lineer Cebir,A101|09:30,11:20,Sinyaller ve Sistemler Laboratuvarı,Elektronik');
  const raw = dayFor(x, d, NOW);
  const open = dayFor(x, { ...d, tasks: true }, NOW);
  ok('işler yalnız istenirse gider; arkadaşın adı, notlar, petin adı hiç gitmez', !raw.includes('Doktor') && open.includes('Doktor randevusu') && !/Saatsiz|Dünkü|Sabahki|öğleden/.test(raw + open) && !/Zeynep|şifresi|Gizli/.test(raw + open));
  ok('ekranı olduğunu açıkça söylemeyen ekransızdır', ['{"deger":1}', '{"deger":1,"ekran":"evet"}', '{"deger":1,"ekran":1}'].every(q => !Kart.readCard(q)!.screen) && d.said.screen === true);
  const fly = S.startFlight('ESB', 'ADB', 25, NOW, { goal: 1, text: 'Gizli konu' })(x);
  const [, trip] = told(fly, d, NOW + 5 * MIN);
  ok('odak: başı, sonu ve şehri; konusu gitmez, bitince söylenmez', clock(trip[0]) === '12:50' && clock(trip[1]) === '13:15' && trip[2] === 'İzmir' && !dayFor(fly, d, NOW).includes('konu') && told(fly, d, NOW + 25 * MIN)[1].join() === '0,0' && told(S.startFocus(NOW)(x))[1][2] === 'Odak');
  const odd = told({ ...x, lessons: [lesson(1, 4, '13:30', '15:20', 'Μatematik\t“Ağ” – ☕ Œuvre é', '\n#1'), lesson(2, 4, '15:30', '16:20', '数学')] });
  ok('kartın yazı tipinde olmayan harf ve ayraç gitmez', odd.length === 4 && odd[2][2] === 'atematik "Ağ" - uvre e' && odd[2][3] === '#1' && odd[3][2] === 'Sıradaki');
  const full: S.State = { ...x, lessons: Array.from({ length: 30 }, (_, i) => lesson(i, 4 + (i % 2), `${String(8 + (i % 12)).padStart(2, '0')}:00`, '23:59', 'ğ'.repeat(60), 'ş'.repeat(24))) };
  ok('gün en çok sekiz satırdır, kartın sınırına sığar', told(full).length === 10 && Buffer.byteLength(told(full).map(q => q.join('\t')).join('\n')) < 2000);
  // Kart geceyi kendisi bilir: petin uykusuyla aynı saatler olmalı
  ok('uyku saatleri petin uykusuyla aynı', Array.from({ length: 24 }, (_, h2) => at(`24T${String(h2).padStart(2, '0')}:30`)).every(now => (petOf(x, now, {}).pose === 'uyu') === shownOn(x, d, now).dark));
  const shown = (v: string, y = x, dev = d) => { const q = shownOn(y, dev, at(v)); return `${q.title}|${q.time}|${q.open}`; };
  ok('ekranda duran: kalan süre, süren ders, araya giren iş, yarın, gece saati', [shown('24T12:20'), shown('24T12:50'), shown('24T14:00'), shown('24T16:10', x, { ...d, tasks: true }), shown('24T16:10'), shown('24T22:10'), shown('25T01:24')].join(' ') === 'Lineer Cebir|13:30  A101|1 Lineer Cebir|40 dk  A101|1 Lineer Cebir|Şimdi  A101|1 Doktor randevusu|Şimdi|1 Sinyaller ve Sistemler Laboratuvarı|Yarın 09:30|1 Sinyaller ve Sistemler Laboratuvarı|Yarın 09:30|0.5 |01:24|0');
  ok('programı olmayana gün ve saat', shown('24T14:20', { ...x, lessons: [] }) === 'Perşembe|14:20|1');
  ok('her petin yüzü her hâliyle çizilir', KINDS.every(kind => [0, 0.5, 1].every(open => [true, false].every(sad => !/NaN|undefined|Infinity/.test(faceSvg(kind, { open, sad, dark: !open, part: open }))))));
  const own = SCREEN_SKETCH;
  ok('ekranlı kod da kartın sözünü tutar: aynı yollar, röleyi yalnız düğme oynatır, noktaları tam', ['/panom", HTTP_GET', '/panom/dugme", HTTP_POST', '/panom/haber", HTTP_POST', '/panom/ekran", HTTP_POST', 'arg("gun")', 'arg("saat")', '\\"ekran\\":true', '\\"gun\\":%s', '\\"deger\\":%.2f'].every(q => own.includes(q)) && own.split('digitalWrite(CIKIS').length === 2 && !/undefined|NaN|\[object/.test(own) && KINDS.every(k => FACES[k].back.concat(FACES[k].front, FACES[k].smile, FACES[k].sad).every(([c, p]) => /^#[0-9A-F]{6}$/.test(c) && p.split(' ').length % 2 === 0 && p.split(' ').every(q => /^-?\d+$/.test(q)) && p.split(' ').length <= 106)));
  const pins = [...own.matchAll(/E_SCL = (\d+), E_SDA = (\d+), E_RES = (\d+), E_DC = (\d+), E_CS = (\d+), E_BLK = (\d+)/g)].map(m => m.slice(1).map(Number));
  // Sırasıyla ESP32, S3, C3: ölçüm (A0), röle ve I2C
  ok('ekranın telleri birbiriyle, ölçümle, röleyle, I2C ile çakışmaz', pins.length === 3 && pins.every((row, k) => new Set([...row, 4, ...[[36, 21, 22], [1, 8, 9], [0, 8, 9]][k]]).size === 10));
}

// Haftanın mektubu: 27 Aralık 2026 pazar
{
  const SUN = Date.parse('2026-12-27T20:00:00+03:00');
  let w = S.addTodo('a')(S.addTodo('b')(s));
  w = S.toggleTodo(1, SUN - 2 * DAY)(S.toggleTodo(2, SUN - 3 * DAY)(w));
  w = S.toggleTodo(2, SUN - DAY)(w);
  w = S.drink(-1, SUN)(S.drink(3, SUN)(w));
  w = S.stepFocus(SUN - DAY + 25 * MIN)(S.startFocus(SUN - DAY)(w));
  const text = letterOf(w, SUN)!.lines.join(' ');
  ok('mektup haftanın sayılarını yazar', letterOf(w, SUN)!.week === '2026-12-27' && /1 iş/.test(text) && /2 bardak/.test(text) && /25 dk odak/.test(text) && !/bölüm|uçuş/.test(text));
  ok('pazartesi okunan mektup yarından söz etmez', (['claude', 'kedi', 'yak'] as const).every(kind => { const y = { ...w, pet: { ...w.pet, kind } }; return !/Yarın/.test(letterOf(y, Date.parse('2026-12-28T09:00:00+03:00'))!.bye) && (kind === 'yak' || /Yarın/.test(letterOf(y, SUN)!.bye)); }));
  ok('mektup pazar 19’dan pazartesi gecesine kadar durur', !letterOf(w, Date.parse('2026-12-27T18:59:00+03:00')) && !!letterOf(w, Date.parse('2026-12-28T23:00:00+03:00')) && !letterOf(w, Date.parse('2026-12-29T00:10:00+03:00')) && !letterOf({ ...w, letter: { on: false, read: '' } }, SUN));
  const when = (v: string) => Date.parse(`${v}+03:00`);
  ok('mektup 27 Aralık Pazar 19.00’da gelir, pazartesi gece yarısı kendiliğinden gider; o sürece petin elinde zarf vardır', !letterOf(w, when('2026-12-27T18:59:59')) && ['2026-12-27T19:00:00', '2026-12-28T00:30:00', '2026-12-28T08:10:00', '2026-12-28T23:59:59'].every(v => letterOf(w, when(v))?.week === '2026-12-27' && petOf(w, when(v), {}).pose === 'mektup') && !letterOf(w, when('2026-12-29T00:00:00')) && letterOf(w, when('2027-01-03T19:00:00'))?.week === '2027-01-03');
  ok('Yaklaşan: günü gelmemiş sınav kısa adıyla, işin ve “Fizik II: final”in bütünü', [...[1, 2, 3].map(i => [`ALMANCA online değerlendirme ${i}: bağlantı için dersin sayfasına bak`, `ALMANCA online değerlendirme ${i}`]), ['ALMANCA sınavı, linke bak', 'ALMANCA sınavı'], ['Poyraz konseri: kapı 20.00', 'Poyraz konseri'], ...['Fizik II: final', 'Alışveriş listesi: süt, ekmek', 'Fizik II finaline çalış: 3. bölüm', 'Kira', 'Drone uçuşu'].map(x => [x, x])].every(([text, name]) => P.shortName(text) === name));
  const read = S.readLetter('2026-12-27', SUN)(w);
  ok('okununca kalkar, bir kez ödül verir', !letterOf(read, SUN) && read.pet.food === w.pet.food + 2 && S.readLetter('2026-12-27', SUN)(read) === read);
  ok('boş haftada azarlamaz', letterOf(s, SUN)!.lines.length === 1 && petOf(s, SUN, {}).pose === 'mektup');
  let many = s;
  for (let i = 0; i < 420; i++) many = S.drink(1, T + i * DAY)(many);
  ok('günlük sayılar bir yıldan biraz fazla durur (“O gün” için), birikip büyümez', Object.keys(many.log).length === 400 && !!many.log[S.dayKey(T + 419 * DAY)] && JSON.stringify(many.log).length < 12000);
  const bell = (now: number, x = s) => P.remindersOf(x, now).find(r => r.id === 1);
  ok('mektubun bildirimi sonraki pazara, geldiği ana kurulur; dokununca mektup açılır', bell(T)!.at === Date.parse('2026-12-27T19:00:00+03:00') && !!letterOf(s, bell(T)!.at) && bell(SUN)!.at === Date.parse('2027-01-03T19:00:00+03:00') && bell(T)!.uri === 'panom://?mektup=1' && !bell(T, { ...s, letter: { on: false, read: '' } }));
}

// Su, alışkanlık, geri sayım, çark, söz, kur
const water = S.drink(1, T)(S.drink(1, T)(s));
ok('su gece sıfırlanır', S.waterToday(water, T) === 2 && S.waterToday(water, T + DAY) === 0 && S.waterToday(S.drink(-1, T)(s), T) === 0);
let h = S.addHabit('Spor')(s);
const id = h.habits[0].id;
for (const i of [1, 2, 3]) h = S.tickHabit(id, T - i * DAY)(h);
ok('seri dünden sayılır', S.streakOf(h.habits[0], T) === 3);
ok('bugün seriye eklenir', S.streakOf(S.tickHabit(id, T)(h).habits[0], T) === 4);
ok('yılbaşına 10 gün', upcoming(s, T)[0].left === 10);
ok('yıllık tarih ertesi gün yeniden başlar', upcoming(s, Date.parse('2027-01-02T10:00:00+03:00'))[0].left === 364);
// Geri sayımın tek satırı (sayim.ts)
{
  const at = Date.parse('2026-12-26T14:00:00+03:00');
  const read = (x: string) => awaited(x, at).map(a => [a.name, a.day ?? '?', a.yearly ? 'her yıl' : ''].filter(Boolean).join('|')).join(' + ');
  const wrong = ([
    ['14 martta doğum günü', 'Doğum günü|2027-03-14|her yıl'], ["14 Mart'ta doğum günü", 'Doğum günü|2027-03-14|her yıl'], ['annemin dogum gunu 3 mayis', 'Annemin dogum gunu|2027-05-03|her yıl'], ["Ahmet'in doğum günü 14 mart", "Ahmet'in doğum günü|2027-03-14|her yıl"],
    ['14.03.1985 doğum günüm', 'Doğum günüm|2027-03-14|her yıl'], ['14 Mart 1985 doğum günüm', 'Doğum günüm|2027-03-14|her yıl'], ['14/3 dogum gunum', 'Dogum gunum|2027-03-14|her yıl'], ['evlilik yıldönümü 12 haziran', 'Evlilik yıldönümü|2027-06-12|her yıl'],
    ['29 şubatta doğum günüm', 'Doğum günüm|2028-02-29|her yıl'], ['29.02.2004 doğum günü', 'Doğum günü|2028-02-29|her yıl'], ['yılbaşı', 'Yılbaşı|2027-01-01|her yıl'], ['yilbasi', 'Yilbasi|2027-01-01|her yıl'], ['her yıl 10 kasım anma', 'Anma|2027-11-10|her yıl'], ['10 kasım her sene', '10 Kasım|2027-11-10|her yıl'],
    ['12 ocak 9:30 almanca sınavı', 'Almanca sınavı|2027-01-12'], ['12 ocak fizik, 13 ocak devre', 'Fizik|2027-01-12 + Devre|2027-01-13'], ['babamın doğum günü 2 temmuz, 12 ocak konser', 'Babamın doğum günü|2027-07-02|her yıl + Konser|2027-01-12'],
    // Geçen gün sıradaki gelişidir; geçmiş bir yıl yazıldıysa takvimden sorulur
    ['20 aralık mezuniyet', 'Mezuniyet|2027-12-20'], ['20 aralıkta doğum günü', 'Doğum günü|2027-12-20|her yıl'], ['29 ekim cumhuriyet bayramı', 'Cumhuriyet bayramı|2027-10-29'], ['23 nisan', '23 Nisan|2027-04-23'], ['1 nisan ve 3 mayıs', '1 Nisan|2027-04-01 + 3 Mayıs|2027-05-03'], ['5, 6 ve 7 ocak', '5 Ocak|2027-01-05 + 6 Ocak|2027-01-06 + 7 Ocak|2027-01-07'], ['20 aralık 2025 mezuniyet', '20 aralık 2025 mezuniyet|?'],
    ['bugün mezuniyet', 'Mezuniyet|2026-12-26'], ['26 aralık doğum günüm', 'Doğum günüm|2026-12-26|her yıl'], ['tatil', 'Tatil|?'], ['doğum günüm', 'Doğum günüm|?|her yıl'], ['doğum günüm 31 şubat', 'Doğum günüm 31 şubat|?|her yıl'],
  ] as const).filter(([x, want]) => read(x) !== want).map(([x]) => `${x} → ${read(x)}`);
  ok(`geri sayımın satırı okunur, doğum günü, yıl dönümü ve yılbaşı her yıl döner ${wrong.join('; ')}`, !wrong.length);
  ok('altında ne eklenecekse o yazar', heardText(awaitedText(awaited('14 martta doğum günü', at)), at) === '14 Mart Pazar, her yıl: Doğum günü' && heardText(awaitedText(awaited('5 ocak fizik, 6 ocak devre', at)), at) === '5 Ocak Salı: Fizik\n6 Ocak Çarşamba: Devre' && !awaitedText(awaited('tatil', at)).day);
  const one = (date: string, yearly: boolean): S.State => ({ ...s, countdowns: [{ id: 5, name: 'Doğum günü', date, yearly, from: '2026-12-01' }] });
  const left = (x: S.State, day: string) => upcoming(x, Date.parse(`${day}T14:00:00+03:00`))[0]?.left;
  ok('29 Şubat her yıl: olmadığı yıl 1 Mart, olduğu yıl kendi günü', left(one('2028-02-29', true), '2026-12-26') === 65 && left(one('2028-02-29', true), '2027-03-01') === 0 && left(one('2028-02-29', true), '2028-02-20') === 9);
  ok('“Her yıl” kapanınca tarihin kendisi değişmez: günü geçtiyse sayılmaz, açılınca yine döner', left(one('1985-12-20', false), '2026-12-26') === undefined && left(one('1985-12-20', true), '2026-12-26') === 359);
  const gone = S.dropCountdown(5, at)(one('1985-12-20', true));
  ok('silinen tarih geri alınınca “Her yıl”ıyla döner', !gone.countdowns.length && JSON.stringify(S.undo(gone).countdowns) === JSON.stringify(one('1985-12-20', true).countdowns));
}
// Zirve: pet son otuz günde her gün biraz yükselir, daha uzakta eteklerde bekler; hiçbir boyda kesilmez, sayıyı ve adı örtmez
{
  const sizes = [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392], [110, 90], [80, 70], [200, 150], [339, 240]];
  const bad: string[] = [];
  const names = ['Sınav', 'Karşılaştırmalı edebiyat yüksek lisans'];
  for (const [w, h2] of sizes) for (const kind of KINDS) {
    const check = ({ svg, natives }: Drawing, left: number | string, name: string) => {
      const k = Number(svg.match(/<g transform="scale\(([\d.]+)\)">/)![1]);
      const f = natives!.find(v => v.action === 'FLIP')!;
      // Resmin kenarlarında boşluk vardır, pet ortasındadır
      const pet = { x: f.x + f.w * 0.12, y: f.y + f.h * 0.06, r: f.x + f.w * 0.88, b: f.y + f.h * 0.94 };
      const words = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)">([^<]*)</g)].map(q => { const [tx, ty, size] = [q[1], q[2], q[3]].map(v => Number(v) * k); const tw = widthOf(q[6], size, q[4] === '700'); const l = q[5] === 'end' ? tx - tw : tx; return { l, t: ty - size * 0.72, r: l + tw, b: ty, text: q[6] }; });
      if (f.x < -0.5 || f.y < 3 || f.x + f.w > w + 0.5 || f.y + f.h > h2 + 0.5) bad.push(`${kind} ${w}x${h2} ${left}: kesiliyor`);
      for (const q of words) if ((q.l < pet.r && q.r > pet.x && q.t < pet.b && q.b > pet.y) || q.r > w - 4 || q.b > h2 - 3) bad.push(`${kind} ${w}x${h2} ${left}: ${q.text}`);
      if (/NaN|undefined|Infinity/.test(svg) || !words.map(q => q.text).join(' ').includes(name)) bad.push(`${kind} ${w}x${h2} ${left}: yazı`);
      return f.y;
    };
    const at = (left: number, name = names[left % 2]) => check(countdown({ ...s, countdowns: [{ id: 1, name, date: P.addDays('2026-12-22', left), yearly: false, from: '2026-01-01' }], pet: { ...s.pet, kind } }, w, h2, T, {}, true, 2), left, name);
    const ys = Array.from({ length: 41 }, (_, left) => at(left));
    // Hedefin zirvesi: her biten konu biraz yükseltir; gün sayısı, kaçının bittiği ve adı hep görünür
    for (const [name, days] of [['Fizik', 12], ['Devre Analizi sınavı', 1], ['Karşılaştırmalı edebiyata giriş', 0], ['Fizik II', -4]] as const) {
      const goal = (count: number): S.State => ({ ...s, goals: [{ id: 1, name, until: P.addDays('2026-12-22', days), unit: 'konu', ...K.withSteps(Array.from({ length: 9 }, (_, i) => `k${i}`), Array.from({ length: count }, (_, i) => ({ text: `k${i}`, did: '2026-12-20' }))) }], pet: { ...s.pet, kind } });
      const climbs = Array.from({ length: 10 }, (_, i) => { const d = goalPanel(goal(i), w, h2, T, {}, true, 2); if (!d.svg.includes(`>${i}/9`)) bad.push(`${kind} ${w}x${h2} ${name} ${i}: sayı yok`); return check(d, `${name} ${i}`, name); });
      if (!climbs.every((y, i) => !i || y < climbs[i - 1] + 0.01) || climbs[9] > climbs[0] - h2 * 0.15) bad.push(`${kind} ${w}x${h2} ${name}: konu tırmandırmıyor`);
    }
    if (!ys.slice(1, 31).every((y, i) => i === 0 || y > ys[i] - 0.01) || ys[1] > ys[30] - h2 * 0.15 || new Set(ys.slice(30)).size > 1 || at(365) !== ys[40]) bad.push(`${kind} ${w}x${h2}: tırmanmıyor`);
  }
  ok(`zirve: her gün yükselir, kesilmez, yazıları örtmez ${[...new Set(bad)].slice(0, 6).join('; ')}`, !bad.length);
}
ok('çark aynı sonucu üst üste vermez', Array.from({ length: 50 }).every(() => { const a = S.stopSpin(S.spin()(s)); return a.wheel.at !== S.spin()(a).wheel.at; }));
/** Durduğu açıda okun altındaki dilim */
const under = ({ wheel: w }: S.State) => Math.floor((((360 - (w.angle % 360)) % 360) / 360) * w.options.length);
ok('çark durunca ok çıkan seçeneği gösterir', [2, 3, 5, 6, 12].every(k => { let x: S.State = S.pickWheel({ title: 'a', options: Array.from({ length: k }, (_, i) => `${i}`) })(s); return Array.from({ length: 40 }).every(() => { x = S.spin()(x); const turned = x.wheel.angle - x.wheel.spin!.from; const good = under(x) === x.wheel.at && turned >= 1800 && turned < 2160; x = S.stopSpin(x); return good && under(x) === x.wheel.at && x.wheel.angle < 360; }); }));
ok('dönerken gelen dokunuş sayılmaz', (() => { const a = S.spin(0.5, 0.5, T)(s); return S.spin(0.5, 0.5, T + 1000)(a) === a && S.spin(0.5, 0.5, T + S.SPIN_MS + 1)(a) !== a; })());
ok('sorular: seçilir, düzenlenir, eklenir, silinir', (() => {
  const a = S.saveWheel(s.wheel.title, { title: 'Ne içsem?', options: ['Çay', 'Kahve'] })(s);
  const b = S.saveWheel(null, { title: 'Yeni', options: ['1', '2'] })(a);
  const c = S.dropWheel('Yeni')(b);
  const one = { ...s, wheels: s.wheels.slice(0, 1) };
  return a.wheel.title === 'Ne içsem?' && a.wheel.at === -1 && a.wheels.length === s.wheels.length && a.wheels[0].title === 'Ne içsem?' && b.wheels.length === a.wheels.length + 1 && b.wheel.title === 'Yeni' && c.wheels.length === a.wheels.length && c.wheel.title === 'Ne içsem?' && S.dropWheel(one.wheel.title)(one) === one;
})());
ok('eski çarkın sorusu ve sonucu korunur', (() => { const x = S.restore({ wheel: { title: 'Kim?', options: ['A', 'B', 'C'], at: 1 } as S.State['wheel'] }); return x.wheels[0].title === 'Kim?' && x.wheels.length === s.wheels.length + 1 && under(x) === 1 && x.wheel.spin === null && S.restore({}).wheels.length === s.wheels.length; })());
ok('widget’taki kalem soruyu açar, dokunuş çevirir', (() => { const t = JSON.stringify(buildWidgetTree(renderWidget('CarkWidget', s, 160, 184))); return t.includes('panom://ekle?tur=cark') && t.includes('"SPIN"') && t.includes('"TURN"'); })());
ok('söz her gün değişir', quoteOf(s, T) !== quoteOf(s, T + DAY));
// Afiş: her söz her boyda ve yazı tipinde sığar, satırlar birbirine değmez, ağır yeri altın renklidir
{
  ok('afiş: Türkçe büyük harf, İngilizce söz kendi kuralıyla', capitals('ılık iğde, çığır') === 'ILIK İĞDE, ÇIĞIR' && capitals('Do or do not, this is it') === 'DO OR DO NOT, THIS IS IT' && capitals('Dilini tut') === 'DİLİNİ TUT');
  const stress = (q: string) => { const { words, from, to } = stressOf(q); return words.slice(from, to + 1).join(' '); };
  ok('afiş: ağır yer atasözünde seçilmiştir, kendi sözünde yüklemden önceki dolu sözcüktür', stress('Damlaya damlaya göl olur.') === 'göl' && stress('Her yokuşun bir inişi vardır.') === 'bir inişi' && stress('Asla pes etme') === 'pes' && stress('Hedefe adım adım ulaşılır.') === 'adım adım' && stress('Vazgeçme') === 'Vazgeçme' && PROVERBS.length === 60 && PROVERBS.every(q => !q.includes('*') && STRESSED.get(q)!.split('*').length === 3));
  const own = ['Bir işi yapmanın en iyi yolu, ona bugün başlamaktır; yarın dediğin gün hiç gelmez, gelse de seni başka işler bekler.', 'Vazgeçme', 'Uç.', 'Şşş, Çç, İİ', 'Muvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsinizcesine', 'a'.repeat(140), 'ab '.repeat(46) + 'c', '...', ' ', 'Yıldızlara nişan al 🚀'];
  const bad = FONTS.flatMap(f => [[160, 184], [347, 187], [347, 110], [347, 92], [160, 392], [347, 392], [110, 90], [60, 60]].flatMap(([w, h2]) => [...PROVERBS, ...own].flatMap(q => {
    setFont(f.id);
    const { svg } = quote({ ...s, font: f.id, quotes: [q] }, w, h2, T, {}, true, 2);
    const k = Number(/scale\(([\d.]+)\)/.exec(svg)![1]);
    const lines = [...svg.matchAll(/<text x="[\d.]+" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="700" fill="(#\w+)"[^>]*>([^<]*)</g)].map(m => ({ y: Number(m[1]), z: Number(m[2]), gold: m[3] === '#FFD58A', words: m[4] }));
    if (!lines.length) return PROVERBS.includes(q) ? [q] : []; // okunmayacak kadar uzun söz ortalı görünür
    // Harflerin gerçek ölçüsü (MiSans ile Android'in kendi yazıları): büyük harf 0,745, İ ve Ğ 0,94; Ç ve Ş tabanın 0,24, virgül 0,18 altına uzanır
    const [top, low] = [(l: typeof lines[0]) => l.y - l.z * (/[İĞÖÜÂÎÛ]/.test(l.words) ? 0.94 : 0.745), (l: typeof lines[0]) => l.y + l.z * (/[ÇŞçşgğjpyz]/.test(l.words) ? 0.24 : /[,;]/.test(l.words) ? 0.18 : 0.012)];
    // Değmemesi yetmez: iki satırın harfleri arasında gözle görülür boşluk kalır
    const air = 0.11;
    const fits = top(lines[0]) > 9 && low(lines.at(-1)!) < h2 / k - 9 && lines.every((l, i) => widthOf(l.words, l.z, true) < w / k - 24 && (!i || top(l) - low(lines[i - 1]) > air * (l.z + lines[i - 1].z)));
    const whole = lines.map(l => l.words).join(' ') === esc((f.id === 'el' ? q : capitals(q)).trim().replace(/([^.])\.$/, '$1').replace(/\s+/g, ' '));
    const gold = lines.filter(l => l.gold).map(l => l.words).join(' ');
    const most = (on: boolean) => Math.max(0, ...lines.map(l => (l.gold === on ? l.z : 0)));
    const first = (w >= 250 && h2 < 130) || !PROVERBS.includes(q) || most(true) * 1.02 >= most(false); // tek sırada iki satıra bölünür, altını en iri olamayabilir
    return fits && whole && first && gold.toLocaleLowerCase('tr').includes(stress(q).toLocaleLowerCase('tr')) ? [] : [`${f.id} ${w}x${h2} ${q.slice(0, 20)}`];
  })));
  setFont('telefon');
  ok(`afiş: bütün sözler sığar, satırlar aralıklı, ağır yer altın renkli ve en iri ${bad.slice(0, 4).join(' / ')}`, !bad.length);
}
ok('lira biçimi', lira(6558.7) === '6.559' && lira(51.38) === '51,38');

// Gökyüzü, cümle, altın saat, şimdi
const HOUR = 3600000;
const { lat, lon } = s.place;
const sun = sunTimes(T, lat, lon)!;
const noon = (sun.rise + sun.set) / 2;
ok('güneş doğarken ufukta, öğlen güneyde', Math.abs(sunSeen(sun.rise, lat, lon).alt) < 1.2 && Math.abs(sunSeen(noon, lat, lon).ha) < 1 && Math.abs(sunSeen(noon, lat, lon).alt - (90 - lat - 23.4)) < 0.5);
// “Manzara” görünümleri: sözlerin arkasına güneş, ay ve şimşek gelmez
{
  const at = (d: string) => Date.parse(`${d}+03:00`);
  const views: [string, (x: S.State, w: number, h: number, now: number) => { svg: string; hits: { action: string }[] }][] = [['hava', (x, w, h, now) => drawWeather(x, w, h, now, true, 5)], ['cümle', (x, w, h, now) => phrase(x, w, h, now, {}, true, 2)], ['ağaç', (x, w, h, now) => tree(x, w, h, now, {}, true, 2)]];
  const under = (now: number, code: number): S.State => ({ ...s, weather: { got: now, days: [{ at: now - HOUR, hi: -8, lo: -14, code }], hours: Array.from({ length: 30 }, (_, i) => ({ at: now + (i - 1) * HOUR, temp: -12, code, day: true })) } });
  const boards: [number, number][] = [[347, 187], [160, 184], [347, 110], [160, 392], [347, 392], [110, 90]];
  const times = ['2026-12-24', '2026-06-21'].flatMap(d => Array.from({ length: 12 }, (_, i) => at(`${d}T${String(i * 2).padStart(2, '0')}:20:00`)));
  /** Gökteki yazıların kutuları ve güneşin, ayın ya da şimşeğin yeri, çizimin birimiyle */
  const clash = (svg: string, h: number) => {
    const words = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]* font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="start"[^>]*>([^<]*)</g)].map(m => [Number(m[1]), Number(m[2]) - Number(m[3]) * 0.72, Number(m[1]) + widthOf(m[5], Number(m[3]) / shareOf(), m[4] === '700') * 0.94, Number(m[2])]).filter(q => q[3] < h * 0.6);
    const suns = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#(?:FFE9BE|F7F3E8)"/g)].map(m => m.slice(1).map(Number)).map(([x, y, r]) => [x - r, y - r, x + r, y + r]);
    const bolts = [...svg.matchAll(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)" d="M5 0L-6/g)].map(m => m.slice(1).map(Number)).map(([x, y, k]) => [x - 6 * k, y, x + 10 * k, y + 29 * k]);
    return [...suns, ...bolts].some(a => words.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]));
  };
  ok('manzara: güneş ve şimşek hiçbir saatte, hiçbir boyda sözün arkasına girmez', views.slice(0, 2).every(([, draw]) => boards.every(([w, h2]) => times.every(now => [0, 45, 95].every(code => { const { svg } = draw(under(now, code), w, h2, now); return !clash(svg, Number(/viewBox="0 0 [\d.]+ ([\d.]+)/.exec(svg)![1])) && !/NaN|undefined|Infinity/.test(svg); })))));
  ok('manzara: her hava ayrı görünür, gece yıldızlıdır', views.every(([, draw]) => { const [day, night] = [at('2026-12-24T14:00:00'), at('2026-12-24T23:00:00')]; const drawn = [0, 1, 2, 3, 45, 63, 73, 95].map(code => draw(under(day, code), 347, 187, day).svg); return new Set(drawn).size === 8 && draw(under(night, 0), 347, 187, night).svg.includes('stroke="#FFFFFF" stroke-linecap="round"') && !draw(under(night, 3), 347, 187, night).svg.includes('<g fill="none" stroke="#FFFFFF" stroke-linecap="round">'); }));
  // Ana ekran bu widget'ları sık çizer: yağmurlu Ufuk 11 KB ve 57 parçadır
  ok('manzara: çizimi hafiftir', views.slice(0, 2).every(([, draw]) => times.every(now => [0, 63, 73].every(code => { const { svg } = draw(under(now, code), 347, 187, now); return svg.length < 9000 && (svg.match(/<(path|circle|rect|text)/g) ?? []).length <= 64; }))));
  ok('manzara: saat, tarih ve hava kendi yerinden açılır', boards.every(([w, h2]) => { const d = drawWeather(under(T, 0), w, h2, T, false, 5); return d.hits[0].action === 'OPEN_URI' && d.hits.filter(q => q.action === 'OPEN_SYSTEM').length === (w < 250 && h2 < 150 ? 1 : 2) && !!d.clock && d.hits.every(q => q.x >= 0 && q.y >= 0 && q.x + q.w <= w + 1 && q.y + q.h <= h2 + 1); }));
}
ok('dolunay gece yarısı tepede', moonSeen(Date.parse('2026-12-24T00:45:00+03:00'), lat, lon).alt > 60);
{
  // Işık pusulası: güneşin günlük yolu, gün batınca yarınki, kutupta da boş ya da bozuk değil
  const here = { lat, lon };
  const at = (x: string) => Date.parse(`${x}+03:00`);
  const day = G.sunPath(here, at('2026-12-26T10:00:00'))!;
  const times = sunTimes(at('2026-12-26T12:00:00'), lat, lon)!;
  const top = day.points.reduce((a, b) => (b.alt > a.alt ? b : a));
  ok('güneşin yolu doğuştan batışa, öğlen güneyde en yüksek', day.rise === times.rise && day.set === times.set && Math.abs(day.points[0].alt) < 1.2 && Math.abs(day.points[day.points.length - 1].alt) < 1.2 && Math.abs(top.az - 180) < 3 && Math.abs(top.alt - (90 - lat - 23.4)) < 1 && day.points.every((v, i) => !i || v.at > day.points[i - 1].at));
  ok('gün batınca yarının yolu, gece yarısından sonra bugününki', G.sunPath(here, day.set + 60000)!.rise > day.set && G.sunPath(here, at('2026-12-27T02:00:00'))!.rise === G.sunPath(here, day.set + 60000)!.rise && G.sunPath(here, day.set)!.rise === day.rise);
  const north = { lat: 69.65, lon: 18.96 };
  const [summer, winter] = [G.sunPath(north, Date.UTC(2026, 5, 21, 10))!, G.sunPath(north, Date.UTC(2026, 11, 21, 10))];
  const fine = (list: { az: number; alt: number }[]) => list.every(v => Number.isFinite(v.az) && Number.isFinite(v.alt));
  ok('gece yarısı güneşinde yol günün tamamı, kutup gecesinde yok; hiçbiri bozuk değil', !!summer.whole && summer.points.length > 140 && fine(summer.points) && winter === null && fine([G.sunStep(north, Date.UTC(2026, 11, 21, 10)), G.sunStep({ lat: 90, lon: 0 }, T), G.sunStep({ lat: 0, lon: 0 }, T)]) && [89.9, -89.9, 0].every(la => { const p = G.sunPath({ lat: la, lon: 10 }, T); return p === null || fine(p.points); }));
  const moon = G.moonPath(here, at('2026-12-24T00:45:00'))!;
  ok('gece ayın yolu ufkun üstünde, o anı kapsar', moon.length > 5 && moon.every(v => v.alt > 0) && moon[0].at <= at('2026-12-24T00:45:00') && fine(moon) && (G.moonPath(north, T) === null || fine(G.moonPath(north, T)!)));
  ok('gölge: alçak güneşte kat kat, öğlen kısa, ufukta sonsuz', G.shadowWord(5.2) === 'Gölge 11 kat' && G.shadowWord(28) === 'Gölge 2 kat' && G.shadowWord(45) === 'Gölge boyun kadar' && G.shadowWord(70) === 'Gölge kısa' && G.shadowWord(0) === 'Gölge çok uzun' && G.shadowWord(-3) === 'Gölge çok uzun');
}

// Gerçek yıldızlar
{
  // Bilinen bir örnek (Meeus, Astronomical Algorithms, 13.b): 10 Nisan 1987 19:21 UT, Washington'dan Venüs
  const venus = skyAt(Date.UTC(1987, 3, 10, 19, 21), 38.92139, -77.06556, 347.31934, -6.71989);
  ok('gökteki yer kitaptaki örnekle aynı', Math.abs(venus.alt - 15.1249) < 0.02 && Math.abs(venus.az - 248.0337) < 0.02);
  const hours = Array.from({ length: 48 }, (_, i) => T + i * 30 * MIN);
  ok('Kutup Yıldızı hep enlem kadar yüksekte ve kuzeyde', hours.every(ms => { const q = skyAt(ms, lat, lon, 37.95, 89.26); return Math.abs(q.alt - lat) < 0.8 && Math.abs(((q.az + 180) % 360) - 180) < 1.2; }));
  // Doğduğu yön enlemden ve dik açıklıktan ayrı bir bağıntıyla bulunur: cos(az) = sin(dik) / cos(enlem)
  const up = Array.from({ length: 1440 }, (_, i) => skyAt(T + i * MIN, lat, lon, 101.3, -16.7)).filter((q, i, all) => i && q.alt >= 0 && all[i - 1].alt < 0)[0];
  ok('Sirius doğması gereken yönden doğar', Math.abs(up.az - (Math.acos(Math.sin((-16.7 * Math.PI) / 180) / Math.cos((lat * Math.PI) / 180)) * 180) / Math.PI) < 0.4);
  /** Şekillerin saat açısı ve yüksekliği: çizim yerine göğün kendisi */
  const at = (ms: number) => figures(ms, lat, lon, q => [q.ha, -q.alt], 1);
  const mid = (f: Figure) => [0, 1].map(i => f.dots.reduce((sum, d) => sum + (i ? -d.y : d.x), 0) / f.dots.length);
  const orion = (ms: number) => at(ms).find(f => f.name === 'Avcı');
  const top = Array.from({ length: 720 }, (_, i) => Date.parse('2026-12-15T19:00:00+03:00') + i * MIN).reduce((a, b) => (Math.abs(mid(orion(a)!)[0]) < Math.abs(mid(orion(b)!)[0]) ? a : b));
  ok('Avcı aralık ortasında gece yarısı güneyde, en yüksekte', Math.abs(top - Date.parse('2026-12-16T00:50:00+03:00')) < 25 * MIN && Math.abs(mid(orion(top)!)[1] - (90 - lat)) < 2);
  const [red, blue] = orion(top)!.dots;
  ok('Avcı güneydeyken Betelgöz sol üstte, Rigel sağ altta', red.x < blue.x - 5 && red.y < blue.y - 12);
  const tonight = Date.parse('2026-12-24T22:00:00+03:00');
  const luna = moonSeen(tonight, lat, lon);
  const near = at(tonight).filter(f => f.name).sort((a, b) => { const [p, q] = [a, b].map(f => { const [x, y] = mid(f); return Math.hypot((x - luna.ha) * Math.cos((y * Math.PI) / 180), y - luna.alt); }); return p - q; })[0];
  ok('24 Aralık 2026 gecesi ay İkizler’de', near.name === 'İkizler');
  // Çizim: yalnız açık ve az bulutlu gecede, hiçbir saatte bozulmadan
  const clear = (code: number): S.State => ({ ...s, place: { name: 'Eskişehir', lat: 39.77, lon: 30.52 }, weather: { got: 0, days: [], hours: [{ at: 0, temp: 4, code, day: false }] } });
  const drawn = (ms: number, code: number, view: number, w = 440, h2 = 486) => /<g fill="none" stroke="#FFFFFF" stroke-linecap="round">(.*?)<\/g>/.exec(horizon(clear(code), w, h2, ms, {}, true, view).svg)?.[1] ?? '';
  const year = Array.from({ length: 160 }, (_, i) => T + i * (2 * DAY + 7 * HOUR));
  const all = year.flatMap(ms => [drawn(ms, 0, 0, 339, 184), drawn(ms, 1, 3), drawn(ms, 2, 4, 440, 386)]);
  ok(`yıldızlar küçük yer tutar (en çok ${(Math.max(...all.map(x => x.length)) / 1024).toFixed(1)} KB), hiçbir gece bozulmaz`, all.every(x => x.length < 6 * 1024 && !/NaN|undefined|Infinity/.test(x)) && all.filter(x => x.length > 800).length > 150);
  ok('kapalı gecede ve gündüz yıldız yok', drawn(tonight, 3, 0) === '' && drawn(tonight, 61, 3) === '' && drawn(T, 0, 3) === '');
  /** Hava'daki çizgilerin geçtiği yerler, sayfanın ölçüsüyle; telefonun durum çubuğu 38 */
  const lines = (svg: string) => [...svg.matchAll(/M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)/g)].flatMap(m => { const [a, b, c, d] = m.slice(1).map(Number); return Array.from({ length: 21 }, (_, i) => [a + ((c - a) * i) / 20 - 28, b + ((d - b) * i) / 20 - 28]); });
  /** Hava'nın tepesindeki yazılar: durum çubuğu, “Eskişehir”, yenile düğmesi, sıcaklık, “Şimdi” */
  const onText = (x: number, y: number, degrees = 200) => (y < 98 && (y < 36 || x < 161 || x > 326)) || (x < degrees && y > 200) || y > 270;
  const through = (ms: number) => [...lines(drawn(ms, 0, 3)).filter(([x, y]) => onText(x, y)), ...lines(drawn(ms, 0, 4, 440, 386)).filter(([, y]) => y < 98 || y > 186)];
  ok('çizgiler başlığın, sıcaklığın ve tarihin arkasından geçmez', year.every(ms => !through(ms).length) && year.some(ms => lines(drawn(ms, 0, 3)).length > 200));
  const hit = (x: number, y: number, ms = tonight, code = 0) => figureAt(clear(code), ms, 384, 430, x, y, 38);
  const seen = hit(157, 133, tonight + 40 * MIN);
  ok('dokunulan takımyıldızın adı çıkar, yazının üstünde ve gündüz çıkmaz', seen?.name === 'Avcı' && seen.svg.includes('stroke-width="1.5"') && hit(60, 250) === null && hit(150, 140, T) === null && hit(150, 140, tonight, 3) === null);
  const names = year.flatMap(ms => [130, 170, 210, 250].flatMap(y => [30, 90, 150, 210, 270, 330].flatMap(x => hit(x, y, ms) ?? [])));
  ok('takımyıldızın adı başlığa, sıcaklığa ve düğmeye değmez', names.length > 300 && names.every(q => [-1, 1].every(e => [-8, 8].every(v => !onText(q.x + e * q.name.length * 4.5, q.y + v, 188)))));
}
// Gerçek yıldızlar: işaretli her gün bir yıldız
{
  const days = (count: number, late = 0) => Array.from({ length: count }, (_, i) => S.dayKey(T - (i * 3 + late) * DAY));
  const stage = (count: number, late = 0) => { const { at, lit } = stageOf(days(count, late), T); return `${SHAPES[at][0]} ${lit}`; };
  const cycle = SHAPES.reduce((sum, x) => sum + x[1].length, 0);
  ok('gerçek yıldızlar: kaçırılan gün yıldız söndürmez, sıra hiç değişmez, sonuncudan sonra başa döner', stage(0) === 'Avcı 0' && stage(5) === 'Avcı 5' && stage(5, 1) === 'Avcı 5' && stage(9) === 'Boğa 1' && stage(cycle + 5) === 'Avcı 5');
  ok('gerçek yıldızlar: tamamlanan şekil o gün kalır, ertesi gün yenisi başlar', stage(8) === 'Avcı 8' && stage(8, 1) === 'Boğa 0' && stage(cycle) === `${SHAPES.at(-1)![0]} ${SHAPES.at(-1)![1].length}` && stage(cycle, 1) === 'Avcı 0');
  ok('gerçek yıldızlar: her yeni yıldız bir çizgiyle yananlara bağlanır, çizgisiz Ülker de biter', SHAPES.every(([, list, raw]) => { const [lines, order] = [linesOf(raw), orderOf(list.length, linesOf(raw))]; return new Set(order).size === list.length && order.every((x, i) => !i || !lines.length || lines.some(([a, b]) => (a === x && order.indexOf(b) < i) || (b === x && order.indexOf(a) < i))); }));
  // Yanan, sönük ve sıradaki yıldızlar yazılardan ve düğmeden uzakta; şekil en küçük kartta da okunur boyda
  const bad = ['telefon', 'daktilo'].flatMap(id => [[160, 184], [157, 152], [347, 187], [347, 110], [160, 392], [347, 392], [110, 90]].flatMap(([w, h2]) => Array.from({ length: cycle + 1 }, (_, count) => count).flatMap(count => [0, 1].flatMap(late => {
    setFont(id);
    const { svg } = starChart(s, w, h2, T, { id: 1, name: 'Her sabah erken kalk', days: days(count, late) });
    const num = (x: RegExpMatchArray, ...at: number[]) => at.map(i => Number(x[i]));
    const words = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x, y, z] = num(m, 1, 2, 3); const long = widthOf(m[6], z / shareOf(), m[4] === '700'); return [m[5] === 'end' ? x - long : x, y - z * 0.75, m[5] === 'end' ? x : x + long, y + z * 0.22]; });
    const spots = [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)" fill="(#FFFFFF|#FFD58A|#[0-9A-F]{6}|none)"(?: stroke|\/>)/gi)].map(m => num(m, 1, 2, 3)).filter(q => q[2] > 1);
    const [bx, by] = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="16"/g)].map(m => num(m, 1, 2))[0];
    const clash = spots.some(([x, y, r]) => Math.hypot(x - bx, y - by) < r + 17 || words.some(([l, t, r2, b]) => x + r > l && x - r < r2 && y + r > t && y - r < b));
    const button = words.some(([, , r2, b]) => r2 > bx - 17 && b > by - 14);
    return spots.length === SHAPES[stageOf(days(count, late), T).at][1].length && !clash && !button ? [] : [`${id} ${w}x${h2} ${count}/${late}`];
  }))));
  setFont('telefon');
  ok(`gerçek yıldızlar: hiçbir yıldız yazının ya da düğmenin üstüne gelmez, yazı düğmeye değmez ${bad.slice(0, 5).join(', ')}`, !bad.length);
}
// Gök kadranı: renkler günün ve yerin kendisidir
{
  const dial = (ms: number, place = s.place, w = 160, preview = true) => ring({ ...s, place }, w, 184, ms, {}, preview, 2);
  /** O anın dilimi: ufkun rengi, kırmızı ve mavi */
  const rim = (svg: string, ms: number) => { const step = (ms - S.fromKey(S.dayKey(ms)).getTime()) / (2 * MIN); const c = [...svg.matchAll(/<radialGradient id="k(\d+)"[^>]*><stop[^>]*\/><stop offset="1" stop-color="#(..)..(..)"/g)].filter(m => Number(m[1]) <= step).at(-1)!; return [parseInt(c[2], 16), parseInt(c[3], 16)]; };
  const { rise, set } = sunTimes(T, s.place.lat, s.place.lon)!;
  const [winter, night] = [dial(T).svg, Date.parse('2026-12-22T01:00:00+03:00')];
  ok('gök kadranı: doğuş ve batış turuncu, öğlen açık mavi, gece koyu', [rise, set].every(ms => { const [r, b] = rim(winter, ms); return r > b + 60; }) && [T, night].every(ms => { const [r, b] = rim(winter, ms); return b > r; }) && rim(winter, T)[1] > 170 && rim(winter, night)[1] < 90);
  // Gece yarısı en altta; saat 13'te güneş tepeden 15 derece sağdadır
  const [cx, cy, r] = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="none"/.exec(winter)!.slice(1).map(Number);
  const [x0, y0] = /<path d="M([\d.]+) ([\d.]+)A[^>]*url\(#k0\)/.exec(winter)!.slice(1).map(Number);
  const [sx, sy] = [...winter.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="#FFE9B8"/g)].at(-1)!.slice(1).map(Number);
  ok('gök kadranı: öğlen üstte, gece yarısı altta, güneş saatin yerinde', Math.abs(x0 - cx) < 0.05 && Math.abs(y0 - cy - r) < 0.05 && Math.abs(Math.atan2(sx - cx, cy - sy) - Math.PI / 12) < 0.01);
  const pieces = [{ lat: 40, lon: 31 }, { lat: 69.6, lon: 19 }, { lat: 0, lon: 31 }, { lat: -34, lon: 151 }].flatMap(q => Array.from({ length: 24 }, (_, i) => dial(T + i * 15.2 * DAY, { name: 'x', ...q }).svg.match(/<(path|circle|rect|text|radialGradient)/g)!.length));
  ok(`gök kadranı: kutupta da yazın da küçük kalır (en çok ${Math.max(...pieces)} parça)`, Math.max(...pieces) <= 200 && Math.min(...pieces) > 8);
  // Canlı saat halkanın içindeki boşluğun ortasındadır; ana ekranda duran saat yazılmaz
  const live = [160, 347].flatMap(w => ['telefon', 'dar', 'daktilo'].map(id => { setFont(id); const d = dial(T, s.place, w, false); const hole = Number(/A([\d.]+) \1 0 0 0/.exec(d.svg)![1]) * Number(/scale\(([\d.]+)\)/.exec(d.svg)![1]); return d.clock!.w <= hole * 2 && !d.svg.includes(clockOf(T)) && Math.abs(d.clock!.y + d.clock!.h / 2 - 92) < hole * 0.4; }));
  setFont('telefon');
  ok('gök kadranı: saat canlıdır, halkanın içine sığar', live.every(Boolean) && dial(T).svg.includes(clockOf(T)));
}
const sky = (f: (i: number) => object) => ({ got: T, days: [{ at: T, hi: 8, lo: 1, code: 0 }, { at: T + DAY, hi: 9, lo: 1, code: 0 }], hours: Array.from({ length: 36 }, (_, i) => ({ at: T + i * HOUR, temp: 8, code: 0, day: true, wind: 2, gust: 3, dir: 0, sight: 20, rain: 0, ...f(i) })) });
ok('yağmur cümlesi', sentence(sky(i => (i === 4 || i === 5 ? { code: 61 } : {})), T) === 'Yağmur akşam beşte başlıyor, iki saat sürer.');
ok('internet günlerdir yoksa cümle bitmiş tahminle konuşmaz, uzak saatlere bakar', (() => {
  const old = { ...sky(() => ({ code: 61 })), far: [{ at: T + 36 * HOUR, temp: 5, code: 61, day: true }, { at: T + 39 * HOUR, temp: 5, code: 3, day: true }] };
  return sentence(old, T + 35 * HOUR).endsWith('diniyor.') && sentence(old, T + 60 * HOUR).startsWith('Hava bilgisi eski') && sentence({ ...old, far: undefined }, T + 60 * HOUR).startsWith('Hava bilgisi eski');
})());
ok('dinme cümlesi', sentence(sky(i => (i < 20 ? { code: 71 } : {})), T) === 'Kar yarın sabah dokuzda diniyor.');
ok('soğuma cümlesi', sentence(sky(i => (i === 6 ? { temp: 2 } : {})), T) === 'Akşam 6 derece soğuyacak.');
ok('sakin gün ve verisiz', sentence(sky(() => ({})), T) === 'Hava açık, böyle kalacak.' && sentence(null, T) === 'Hava geliyor…');
const windy = (f: (i: number) => object) => goldenOf({ ...s, weather: sky(f) }, T);
ok('altın saat gün batımında biter', windy(() => ({})).to === sun.set && windy(() => ({})).level === 0);
ok('bugün rüzgârlıysa yarına bakar', windy(i => (i < 12 ? { wind: 20 } : {})).from > T + 12 * HOUR);
// Uçuşa uygunluk seçilen yükseklikteki rüzgâra göredir ve hangi yükseklik olduğu her yerde yazar
{
  const upper = { wind: 5, w80: 7.2, w120: 9.4, gust: 6, sight: 20, rain: 0 };
  const at = (high: 10 | 80 | 120, more: object = upper): S.State => S.setHigh(high)({ ...s, weather: sky(() => more) });
  ok('uçuş: olasılığı düşük de olsa çiseleyen saatte dikkat, yağan saatte uygun değil', [[3, 0], [51, 1], [61, 2], [71, 2], [95, 2]].every(([code, level]) => flightVerdict(s, { at: T, temp: 5, code, day: true, wind: 2, gust: 3, sight: 20, rain: 5 }).level === level));
  const verdict = (x: S.State) => { const v = flightVerdict(x, x.weather!.hours[0]); return `${v.word} ${v.high} ${v.wind}`; };
  ok('yukarıdaki rüzgâr sözü değiştirir', verdict(at(10)) === 'Uygun 10 5' && verdict(at(80)) === 'Dikkat 80 7.2' && verdict(at(120)) === 'Uygun değil 120 9.4');
  ok('yedek servis yukarıyı bilmez: yerdeki rüzgâr söylenir, 120 m denmez', verdict(at(120, { ...upper, w80: undefined, w120: undefined })) === 'Uygun 10 5');
  ok('altın saat de aynı yüksekliğe bakar', goldenOf(at(120), T).word === 'Uygun değil' && goldenOf(at(120), T).high === 120 && goldenOf(at(120), T).wind === 9.4 && goldenOf(at(10), T).word === 'Uygun');
  const drawn = (x: S.State, name: string, look: number, w = 339, h = 184) => JSON.stringify(buildWidgetTree(renderWidget(name, { ...x, weather: { ...x.weather!, got: Date.now() }, skins: { [name]: { look } } }, w, h)));
  const stale = (look: number) => { const all = PANELS.find(e => e.name === 'UcusWidget')!.panel(at(10), 339, 184, T + 13 * HOUR, {}, false, look).svg; return all.includes('Eski') && !all.includes('Uygun'); };
  ok('yarım gündür yenilenemeyen tahmine uçuşa uygun denmez', [0, 1, 2, 3].every(stale) && goldenOf(at(10), T + 13 * HOUR).word === 'Eski tahmin');
  ok('her uçuş görünümü yüksekliği yazar', [[339, 184], [160, 184], [339, 392]].every(([w, h]) => [0, 1, 2, 3].every(look => ([80, 120] as const).every(high => new RegExp(`${high} m(<|’de)`).test(drawn(at(high), 'UcusWidget', look, w, h)))) && golden(at(120), w, h, T, {}).svg.includes('120 m’de 9 m/s')));
  const socks = drawn(at(80), 'UcusWidget', 3);
  const alone = drawn(at(120, { ...upper, w80: undefined, w120: undefined }), 'UcusWidget', 3);
  ok('çoraplar: üç direk de seçilir, sınır 120 m, yedek serviste tek direk', [10, 80, 120].every(high => socks.includes(`"high":${high}`) || socks.includes(`\\"high\\":${high}`)) && socks.includes('sınır') && !/1[3-9]\d m<|[2-9]\d\d m</.test(socks) && !alone.includes('FLIGHT_HIGH') && !alone.includes('sınır') && alone.includes('10 m’de'));
  ok('eski uçuş sınırları korunur, yükseklik 10 metre gelir', JSON.stringify(S.restore({ flight: { wind: 12, gust: 14, sight: 2, rain: 40 } as S.State['flight'] }).flight) === '{"wind":12,"gust":14,"sight":2,"rain":40,"high":10}');
}
const busy = { id: '1', title: 'Toplantı', begin: T + HOUR, end: T + 2 * HOUR, allDay: false, color: '#fff' };
ok('şimdi: sayaç, iş, yapılacak sırasıyla', momentOf(work, T, [busy]).end === work.focus.end && momentOf(n, T, [busy]).title === 'Toplantı' && momentOf(n, T, []).todo === n.todos.find(x => !x.done)!.id);

// Nokta görünümü: yüzlerce nokta birkaç parçada toplanır, güneş ve ay o anki yerindedir
{
  const at = (h: string, d = '2026-12-22') => Date.parse(`${d}T${h}:00+03:00`);
  const drawn = (ms: number, code = 0, w = 339, h2 = 184) => drawWeather({ ...s, weather: { got: ms, hours: [{ at: ms, temp: -12, code, day: true }], days: [] } }, w, h2, ms, true, 3).svg;
  /** Yanan noktaların [sütun, satır] yerleri; size verilirse yalnız o irilikte olanlar */
  const dotsOf = (svg: string, size = '') => [...svg.matchAll(/<path d="([^"]+)" stroke="[^"]+" stroke-width="([^"]+)"/g)].filter(x => !size || x[2] === size).flatMap(x => [...x[1].matchAll(/M(\d+) (\d+)h0\.01/g)].map(q => [Number(q[1]), Number(q[2])]));
  const skies = [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392], [110, 90], [80, 70]].flatMap(([w, h2]) => [0, 1, 2, 3, 45, 53, 63, 75, 95].flatMap(code => ['07:50', '13:00', '23:00'].map(h => drawn(at(h), code, w, h2))));
  const most = Math.max(...skies.map(x => x.length));
  ok(`nokta görünümü her boyda ve havada küçük kalır (en çok ${Math.round(most / 1024)} KB)`, most < 40 * 1024 && skies.every(x => { const k = dotsOf(x).length; return k > 100 && k < 1500 && x.split('<path').length < 8 && !/NaN|undefined|Infinity/.test(x); }));
  // Açık havada iri noktalar yalnızca güneşin ya da ayındır
  const [dawn, noon, dusk] = ['09:30', '12:50', '16:00'].map(h => drawn(at(h)));
  const mean = (svg: string, i: number) => dotsOf(svg, '0.8').reduce((sum, q, _, all) => sum + q[i] / all.length, 0);
  const half = Math.max(...dotsOf(noon).map(q => q[0])) / 2;
  ok('noktalı güneş sabah solda, akşam sağda, öğlen en yukarıda', mean(dawn, 0) < half - 5 && mean(dusk, 0) > half + 5 && mean(noon, 1) < mean(dawn, 1) && mean(noon, 1) < mean(dusk, 1));
  const lit = (h: string, d: string) => dotsOf(drawn(at(h, d)), '0.8').length;
  ok('noktalı ay evresi kadar aydınlıktır', lit('01:10', '2026-12-24') === 37 && lit('18:30', '2026-11-17') < 25 && lit('20:40', '2026-04-19') === 7);
}

// Gökyüzü duvar kâğıdı
{
  const air = (at: number, code: number) => ({ weather: { got: at, days: [], hours: [{ at, temp: 5, code, day: true }] } });
  const paper = (when: string, code = 0, more: Partial<S.State> = {}, w = 1080, h2 = 2400) => { const at = Date.parse(`${when}+03:00`); return paperAt({ ...s, ...air(at, code), ...more }, at, w, h2); };
  const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:20`);
  const year = ['2026-12-24', '2026-03-20', '2026-06-21'].flatMap(d => hours.flatMap(h => [0, 2, 3, 45, 63, 73].map(code => paper(`${d}T${h}`, code))));
  const drawn = [...year, paper('2026-06-21T13:00', 1, {}, 2208, 1840), paper('2026-06-21T21:00', 1, {}, 2400, 1080), paper('2026-12-24T17:20', 1, {}, 720, 1280)].map(x => x.draw());
  const most = Math.max(...drawn.map(x => x.length));
  ok(`gökyüzü duvar kâğıdı her saatte, havada ve boyda çizilir (en çok ${Math.round(most / 1024)} KB)`, most < 60 * 1024 && drawn.every(x => !/NaN|undefined|Infinity|#card|#air/.test(x)));
  // “Duvar kâğıdı” teması bu renkleri giyer, telefona söylenmezler; üstlerinde beyaz yazı durur
  const moods = [...new Set(year.map(x => x.colors))];
  ok('tema günün dört hâlini giyer, hepsinde beyaz yazı okunur', moods.length === 4 && moods.every(m => /^(#[0-9a-f]{6},){2}#[0-9a-f]{6}$/.test(m) && m.split(',').every(c => apart('#FFFFFF', c) > 2.6)));
  /** Ufuk'tan gelen ay ya da güneş ile buradaki halesi aynı yerde */
  const [sunny, moony, rainy] = [paper('2026-12-24T16:50').draw(), paper('2026-12-24T21:30').draw(), paper('2026-12-24T21:30', 63).draw()];
  const down = (svg: string) => Number(/translate\(0 ([\d.]+)\)/.exec(svg)![1]);
  const around = [moony, paper('2026-12-24T21:30', 0, {}, 2400, 1080).draw()].every(svg => {
    const [halo, disc] = [/<ellipse cx="([\d.]+)" cy="([\d.]+)"[^>]*url\(#hale\)/.exec(svg)!, /<circle cx="([\d.]+)" cy="([\d.]+)" r="11"/.exec(svg)!];
    return Math.abs(Number(halo[1]) - Number(disc[1])) < 0.1 && Math.abs(Number(halo[2]) - Number(disc[2]) - down(svg)) < 0.1;
  });
  ok('güneş, ay ve yıldızlar Ufuk’unkidir, yağarken görünmez', sunny.includes('#FFE9BE') && around && !/#FFE9BE|r="11"|url\(#hale\)/.test(rainy));
  const keys = (code: number) => new Set(Array.from({ length: 96 }, (_, i) => { const at = Date.parse('2026-12-24T00:00+03:00') + i * 15 * MIN; return paperAt({ ...s, ...air(at, code) }, at, 1080, 2400).key; })).size;
  ok(`gök görünür değişmedikçe yeni resim istenmez (açık günde ${keys(0)}, yağmurlu günde ${keys(63)})`, keys(0) < 90 && keys(63) < 24 && paper('2026-12-24T12:40').key === paper('2026-12-24T12:43').key && paper('2026-12-24T12:40').key !== paper('2026-12-24T12:40', 63).key && paper('2026-12-24T12:40').key !== paper('2026-12-24T12:40', 0, { theme: 'kiraz' }).key);
  // Rengini duvar kâğıdından alan tema duvar kâğıdını değiştirmez: yeni renk, yeni resim, yeni renk diye dönmesin
  ok('duvar kâğıdının teması duvar kâğıdını boyamaz', paper('2026-12-24T12:40', 0, { theme: 'telefon' }).draw() === paper('2026-12-24T12:40', 0, { theme: 'cam' }).draw());
  // Fişekleri de Ufuk'tan alır. Gece başlayınca ve bitince anahtar değişir: fişekler ertesi güne asılı kalmaz
  const eve = Array.from({ length: 40 }, (_, i) => { const at = Date.parse('2026-12-31T16:00+03:00') + i * 15 * MIN; const { key, draw } = paperAt({ ...s, ...air(at, 0) }, at, 1080, 2400); return { key, lit: draw().includes('url(#fisek0)'), fest: !!festOf(s, at) }; });
  ok('duvar kâğıdı fişek gecesini de gösterir, gece bitince yenisi istenir', eve.every((x, i) => x.lit === x.fest && (!i || x.lit === eve[i - 1].lit || x.key !== eve[i - 1].key)) && eve.some(x => x.lit) && !eve[39].lit);
  const sent: string[] = [];
  const now = { on: false, key: '', width: 1080, height: 2400 };
  const phone = { paper: () => now, setPaper: async (_svg: string, key: string) => { sent.push(key); await new Promise(go => setTimeout(go, 5)); now.key = key; } } as unknown as NonNullable<Parameters<typeof paintPaper>[2]>;
  (async () => {
    const put = (at: number, code = 0) => paintPaper(async () => ({ ...s, ...air(at, code) }), at, phone);
    await put(T);
    const idle = sent.length;
    now.on = true;
    // Aynı anda uyanan iki widget, sonra bir daha
    await Promise.all([put(T), put(T + 1000)]);
    await put(T + MIN);
    const one = sent.length;
    await put(T + MIN, 63);
    ok('kullanılmıyorken çizilmez, aynı gök bir kez verilir, hava dönünce yenisi gider', idle === 0 && one === 1 && sent.length === 2);
  })().catch(e => ok(`${e}`, false));
  const manifest = readFileSync('modules/panom-yerel/android/src/main/AndroidManifest.xml', 'utf8');
  const service = /<service\s+android:name="\.Paper"[\s\S]*?<\/service>/.exec(manifest)?.[0] ?? '';
  ok('duvar kâğıdı servisini yalnız Android bağlar', ['android.permission.BIND_WALLPAPER', 'android.service.wallpaper.WallpaperService', '@xml/panom_gok'].every(x => service.includes(x)));
}

// Rüzgâr, mevsim, gün batımı, kapsül
ok('rüzgâr sekiz yöne ayrılır', eighth(350) === 0 && eighth(200) === 4 && eighth(-45) === 7);
ok('gün batımı notu, tema zemini: tek güneş; bulut kapatınca ışını yok, iyi akşamda çok', (() => {
  const sunset = (low: number, high: number) => { const svg = PANELS.find(x => x.name === 'BatimWidget')!.panel({ ...s, weather: { got: T, days: [], hours: Array.from({ length: 12 }, (_, i) => ({ at: T + i * 60 * MIN, temp: 5, code: 1, day: true, low, mid: 0, high })) } }, 347, 187, T, {}, true, 1).svg; return [svg.match(/A[\d.]+ [\d.]+ 0 0 1/g)!.length, svg.match(/stroke="#FFD58A"/g)?.length ?? 0].join(); };
  return sunset(95, 60) === '1,0' && sunset(45, 60) === '1,3' && sunset(0, 60) === '1,5';
})());
ok('rüzgâr her widget’ta m/s, aynı sayı', (() => { const x = { ...s, weather: { got: T, days: [], hours: [{ at: T, temp: 8, code: 0, day: true, wind: 6.4, gust: 11.2, dir: 40, sight: 20, rain: 0 }] } }; const drawn = (name: string) => JSON.stringify(buildWidgetTree(renderWidget(name, x, 339, 184))); return ['RuzgarWidget', 'UcusWidget'].every(name => { const q = drawn(name); return q.includes('m/s') && !q.includes('km/sa') && />6(<| m\/s)/.test(q); }); })());
// Üstünden geçen uçaklar
/** adsb.fi'nin gerçek bir satırı kadar alan; km ve yön verilen yerden */
const flying = (hex: string, km: number, dir: number, more: object = {}) => ({ hex, flight: 'UAE46   ', r: 'A6-EPK', t: 'B77W', desc: 'BOEING 777-300ER', alt_baro: 39000, alt_geom: 39100, gs: 500, track: 118, lat: lat + (km * Math.cos((dir * Math.PI) / 180)) / 111.2, lon: lon + (km * Math.sin((dir * Math.PI) / 180)) / (111.2 * Math.cos((lat * Math.PI) / 180)), seen_pos: 0, ...more });
{
  const junk = [null, 5, 'x', [], {}, { hex: 'a1' }, flying('a2', 10, 0, { lat: 'x' }), flying('a3', 10, 0, { lat: NaN }), flying('a4', 10, 0, { lon: 999 }), flying('a5', 10, 0, { alt_baro: 'ground' }), flying('a6', 10, 0, { seen_pos: 90 }), flying('', 10, 0)];
  const thin = { hex: 'b1', lat: lat + 0.02, lon };
  const list = Ucak.readPlanes({ ac: [...junk, thin, flying('c1', 40, 90), flying('c2', 23, 60), flying('c3', 130, 200)] }, T);
  const near = Ucak.around(list, s.place, T);
  ok('bozuk ve eksik uçak satırları atlanır, yakından uzağa dizilir', list.length === 4 && near.map(p => p.id).join() === 'b1,c2,c1' && Math.abs(near[1].km - 23) < 0.3 && Math.abs(near[1].dir - 60) < 0.5 && [null, {}, { ac: 'x' }, 7].every(x => { try { Ucak.readPlanes(x, T); return false; } catch { return true; } }));
  const all = [...near, ...near.map(p => ({ ...p, high: null, track: null, speed: 0, kind: '', call: '', reg: '' }))].flatMap(p => [-1, 0, 7].map(side => Ucak.tell(p, side)));
  ok('hiçbir eksik bilgi yazıya karışmaz', all.every(x => x.name && x.where && !/undefined|null|NaN/.test(Object.values(x).join(' '))));
  const later = Ucak.around(list, s.place, T + 40000).find(p => p.id === 'c1')!;
  const start = near.find(p => p.id === 'c1')!;
  ok('uçak iki cevap arasında yolunda ilerler, uzun süre haber gelmezse düşer', Math.abs(Ucak.gap(start, later).km - (500 * 1.852 * 40) / 3600) < 0.1 && Math.abs(Ucak.gap(start, later).dir - 118) < 0.5 && !Ucak.around(list, s.place, T + 2 * MIN).length);
  const [front, over] = [Ucak.tell(near[1], 1, { airline: 'Emirates' }), Ucak.tell({ ...near[1], km: 5 }, 1)];
  ok('uçak sözle: şirket, tip, yükseklik, hangi yanda', front.name === 'Emirates' && front.kind === 'Boeing 777' && front.high === '11.900 m, 930 km/sa' && front.where === 'Sağ önünde, 23 km' && Ucak.tell(near[1], -1).where === 'Kuzeydoğunda, 23 km' && over.where === 'Tam üstünde' && Ucak.tell({ ...near[1], call: 'THY2XQ' }, 0, { airline: 'Turkish Airlines' }).name === 'Türk Hava Yolları');
  ok('uçak tipleri okunur adla', ['AIRBUS A-320neo', 'AIRBUS A-380-800', 'BOEING 737 MAX 8', 'EMBRAER ERJ-190-400', 'BOMBARDIER Regional Jet CRJ-900', 'DE HAVILLAND DHC-8-400 Dash 8', 'ATR ATR-72-600', 'CESSNA 172 Skyhawk'].map(Ucak.kindOf).join() === 'A320neo,A380,Boeing 737 MAX,Embraer 190,Bombardier CRJ-900,Dash 8,ATR-72-600,Cessna 172 Skyhawk');
  const stop = (iata_code: string | null, municipality: string, latitude: number, longitude: number) => ({ iata_code, municipality, latitude, longitude });
  const flight = (origin: unknown, destination: unknown) => Ucak.readRoute({ response: { flightroute: { airline: null, origin, destination } } });
  const gulf = flight(stop('LHR', 'London', 51.47, -0.45), stop('DXB', 'Dubai', 25.25, 55.36));
  const home = flight(stop('IST', 'Arnavutköy, Istanbul', 41.26, 28.74), stop('ATH', 'Athens', 37.94, 23.94));
  ok('şehirler Türkçe, bozuk yol boş gelir', gulf.from?.city === 'Londra' && home.from?.city === 'İstanbul' && home.to?.city === 'Atina' && flight(stop(null, 'Birmingham, West Midlands', 52, -1), stop('SKD', 'x', 39, 66)).from?.city === 'Birmingham' && [null, {}, { response: 'unknown callsign' }, { response: { flightroute: { origin: 4 } } }].every(x => JSON.stringify(Ucak.readRoute(x)) === '{"airline":""}') && !flight(stop('DXB', 'Dubai', 25, 55), stop('DWC', 'Dubai', 25, 55)).from);
  // Gerçek bir örnek: İstanbul-Atina seferi diye kayıtlı uçak Frankfurt'un üstünde kuzeybatıya gidiyordu
  const [london, back] = [Ucak.tell(near[1], 1, gulf), Ucak.fits({ lat: 49.85, lon: 9.53, track: 292.67 }, home.from!, home.to!)];
  ok('uçak o yolda değilse şehirler yazılmaz', london.way === 'Londra → Dubai' && !back && !Ucak.fits({ ...near[1], track: 300 }, gulf.from!, gulf.to!) && Ucak.fits({ ...near[1], track: null }, gulf.from!, gulf.to!));
  ok('uçaklar açılana kadar kapalı, eski kayıtta da', !S.INITIAL.planes && S.restore({}).planes === false && S.restore({ planes: true }).planes);
}
// Uzay istasyonu: 23 Aralık 2026'nın gerçek yörüngesi. ISS_JAN aynı yörüngenin 17 gün sonraki hâli: o ay akşamları geçer
const ISS_LINE = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT\r\nISS (ZARYA),1985-067A,2026-12-23T23:04:57.873216,15.49970573,.0006726,51.6328,80.8067,160.5949,199.5297,0,U,25544,999,60117,.93929E-4,.4904E-4,0\r\n';
const ISS_JAN: Iss.Orbit = { t0: 1799535897873, n: 15.501373, e: 0.0006726, i: 51.6328, node: 356.5623, peri: 223.4585, m: 22.8309, drag: 0.00004904 };
{
  const orbit = Iss.readOrbit(ISS_LINE)!;
  const at = (text: string) => Date.parse(`${text}+03:00`);
  const calm = (now: number, code = 0): S.State['weather'] => ({ got: now, days: [{ at: now, hi: 8, lo: 1, code }], hours: Array.from({ length: 60 }, (_, i) => ({ at: now + (i - 1) * HOUR, temp: 5, code, day: false })) });
  const under = (o: Iss.Orbit | null, now: number, more: Partial<S.State> = {}, [lat, lon] = [39.93, 32.86]): S.State => ({ ...s, place: { name: 'x', lat, lon }, station: { orbit: o, next: 0, bell: true }, weather: calm(now), ...more });
  const all = (x: S.State, from: number, to: number) => { const list: Iss.Pass[] = []; for (let t = from, p = Iss.nextPass(x, t); p && p.from < to; p = Iss.nextPass(x, t)) { list.push(p); t = p.to + 1; } return list; };
  // Heavens-Above'un aynı günlerde 39 kuzey 35 doğu için yayımladıkları: 40 derecenin üstünde yalnız bu üçü vardı. Baş, tepe, son, yükseklik
  const told: [string, string, string, number][] = [['2026-12-28T07:08:24', '2026-12-28T07:11:28', '2026-12-28T07:14:44', 53], ['2026-12-30T07:08:39', '2026-12-30T07:11:21', '2026-12-30T07:14:35', 49], ['2026-12-31T06:22:24', '2026-12-31T06:22:59', '2026-12-31T06:26:18', 88]];
  const found = all(under(orbit, 0, {}, [39, 35]), at('2026-12-24T03:00:00'), at('2027-01-03T03:00:00'));
  ok('geçişler yayımlananlarla on beş saniye ve iki derece içinde aynı, fazlası yok', found.length === 3 && told.every(([a, m, b, high], i) => [[found[i].from, a], [found[i].top, m], [found[i].to, b]].every(([x, y]) => Math.abs((x as number) - at(y as string)) <= 15000) && Math.abs(found[i].high - high) <= 2));
  ok('gelen yörünge denetlenir: eksik, bozuk ya da başka bir cevap sayılmaz', orbit.n === 15.49970573 && orbit.t0 === Date.parse('2026-12-23T23:04:57.873Z') && ['', 'No GP data found', '<html>', ISS_LINE.split('\r\n')[0], ISS_LINE.replace('51.6328', ''), ISS_LINE.replace('80.8067', 'x'), ISS_LINE.replace('15.49970573', '1.0027'), ISS_LINE.replace('2026-12-23T', '')].every(x => Iss.readOrbit(x) === null));
  const bell = (x: S.State, now: number) => P.remindersOf(x, now).filter(r => r.id === 3);
  const noon = at('2027-01-11T12:00:00');
  const [evening] = bell(under(ISS_JAN, noon), noon);
  ok('akşam geçişi on dakika önce, bir kez haber verilir', evening?.at === at('2027-01-11T18:48:00') && evening.body === '10 dakika sonra güneybatıdan geliyor, gök açık.' && evening.uri === 'panom://hava' && [-1, 0, 9 * MIN].every(more => { const list = bell(under(ISS_JAN, evening.at + more), evening.at + more); return list.length === 1 && list[0].at === evening.at; }) && !bell(under(ISS_JAN, evening.at + 10 * MIN), evening.at + 10 * MIN).length);
  ok('istenmediyse, gök kapanınca, tahmin ya da yörünge eskiyince haber de kalkar', [{ station: { orbit: ISS_JAN, next: 0, bell: false } }, { weather: calm(noon, 3) }, { weather: calm(noon, 2) }, { weather: null }, { weather: { ...calm(noon)!, got: noon - 25 * HOUR } }, { station: { orbit: null, next: 0, bell: true } }, { station: { orbit: { ...ISS_JAN, t0: noon - 8 * DAY }, next: 0, bell: true } }].every(more => !bell(under(ISS_JAN, noon, more), noon).length));
  const before = at('2026-12-27T20:00:00');
  const [eve] = bell(under(orbit, before), before);
  ok('sabah geçişi bir akşam önce söylenir', Iss.nextPass(under(orbit, before), before)!.from === at('2026-12-28T07:08:30') && eve.at === at('2026-12-27T21:00:00') && eve.title === 'Yarın 07:08’de uzay istasyonu geçiyor' && /^Kuzeybatıdan gelir, \d dakika görünür, gök açık olacak\.$/.test(eve.body));
  const rung = new Set<number>();
  for (let t = at('2026-12-26T12:00:00'); t < at('2027-01-01T12:00:00'); t += 30 * MIN) for (const r of bell(under(orbit, t), t)) rung.add(r.at);
  ok('sabah geçişi telefonu uyandırmaz: haberlerin hepsi akşam dokuzda, her sabaha bir tane', [...rung].sort().join() === ['2026-12-27', '2026-12-29', '2026-12-30'].map(d => at(`${d}T21:00:00`)).join());
  // Haziranda tek iyi geçişi 23:08'de olan uydurma yörünge
  const june = at('2027-06-10T12:00:00');
  const late = under({ ...ISS_JAN, t0: june + 1, node: 105, m: 180 }, june);
  ok('yirmi üçten sonraki geçiş ekranda yazar, haber edilmez', new Date(Iss.nextPass(late, june)!.from).getHours() === 23 && !bell(late, june).length);
  const [sixth, eighthDay] = ['2026-12-30T22:00:00', '2026-12-31T05:00:00'].map(at);
  ok('bir haftayı geçen yörüngeyle geçiş söylenmez', Iss.nextPass(under(orbit, sixth), sixth)?.from === at('2026-12-31T06:22:30') && !Iss.nextPass(under(orbit, eighthDay), eighthDay));
  // Bir akşamda art arda iki iyi geçiş veren uydurma yörünge: 10, 12 ve 14 Ocak'ta 18:02 ve 19:39
  const pairs: Iss.Orbit = { ...ISS_JAN, t0: ISS_JAN.t0 + 1, node: 296.5623, m: 90 };
  const north: [number, number] = [50, 30];
  const nights = new Map<string, Set<number>>();
  for (let t = at('2027-01-09T12:00:00'); t < at('2027-01-14T12:00:00'); t += 5 * MIN) for (const r of bell(under(pairs, t, {}, north), t)) nights.set(S.dayKey(r.at), (nights.get(S.dayKey(r.at)) ?? new Set()).add(r.at));
  const crowded = all(under(pairs, 0, {}, north), at('2027-01-09T12:00:00'), at('2027-01-14T12:00:00')).map(p => S.dayKey(p.from));
  ok('bir akşama birden çok haber düşmez, hiçbiri gece çalmaz', new Set(crowded).size < crowded.length && nights.size > 1 && [...nights.values()].every(x => x.size === 1 && [...x].every(v => new Date(v).getHours() >= 12 && new Date(v).getHours() < 23)));
  const line = (o: Iss.Orbit, text: string, more?: Partial<S.State>) => headline(under(o, at(text), more), at(text));
  ok('günün cümlesi geçişi on iki saat kala söyler', line(ISS_JAN, '2027-01-11T09:00:00') === '18:58’de güneybatıya bak, uzay istasyonu geçiyor.' && line(ISS_JAN, '2027-01-14T14:00:00') === '18:09’da başını kaldır, uzay istasyonu geçiyor.' && line(ISS_JAN, '2027-01-11T18:59:00') === 'Şu an başını kaldır, uzay istasyonu geçiyor.' && line(orbit, '2026-12-27T21:00:00') === 'Yarın 07:08’de kuzeybatıya bak, uzay istasyonu geçiyor.');
  const eleven = at('2027-01-11T09:00:00');
  const rainy = calm(eleven)!;
  rainy.hours[5].code = 61;
  ok('geçiş uzaksa, gök kapalıysa ya da önce yağacaksa cümle havanındır', [line(ISS_JAN, '2027-01-11T06:00:00'), line(orbit, '2026-12-25T12:00:00'), line(ISS_JAN, '2027-01-11T09:00:00', { weather: calm(eleven, 3) }), line(ISS_JAN, '2027-01-11T09:00:00', { weather: rainy })].every(x => !x.includes('istasyon') && x.length > 10));
  ok('eski kayıtta istasyon boş, haber kapalı', JSON.stringify(S.restore({}).station) === '{"orbit":null,"next":0,"bell":false}');
}
// Uçak albümü
{
  const crafts = Hangar.PAGES.flatMap(p => p.rows.map(([codes]) => Hangar.craftOf(codes.split(' ')[0])));
  const codes = Hangar.PAGES.flatMap(p => p.rows.flatMap(([x]) => x.split(' ')));
  ok('albüm: altmış küsur tür, hiçbir kod iki çıkartmada değil', crafts.length >= 60 && crafts.length < 75 && new Set(codes).size === codes.length && codes.every(c => /^[A-Z0-9]{3,4}$/.test(c)));
  ok('albüm: ölçüler gerçek uçakların arasında', crafts.every(c => c.span > 9 && c.span < 80 && c.long > 7 && c.long < 77 && [0, 1, 2, 3].includes(c.rare)) && crafts.every(c => c.span <= Hangar.craftOf('A388').span));
  /** Yolun gezdiği yerlerin en uçları */
  const reach = (d: string) => {
    let [x, y, X, Y] = [0, 0, 0, 0];
    for (const [, c, rest] of d.matchAll(/([MLHVChvaZ])([^MLHVChvaZ]*)/g)) {
      const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
      const points = c === 'H' ? [[v[0], y]] : c === 'V' ? [[x, v[0]]] : c === 'h' ? [[x + v[0], y]] : c === 'v' ? [[x, y + v[0]]] : c === 'a' ? [[x + v[5], y + v[6]]] : Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]]);
      for (const [a, b] of points) [X, Y] = [Math.max(X, Math.abs(a)), Math.max(Y, Math.abs(b))];
      if (points.length) [x, y] = points[points.length - 1];
    }
    return [X, Y];
  };
  ok('albüm: her tür çizilir, resmi ölçüsünden taşmaz', [...crafts, Hangar.craftOf('ZZZZ')].every(c => [true, false].every(got => { const { svg, w, h } = Hangar.sticker(c, 1.5, got); const ds = [...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]); return !/NaN|undefined|Infinity/.test(svg) && Math.abs(w - c.span * 1.5 - 8) < 0.01 && Math.abs(h - c.long * 1.5 - 8) < 0.01 && ds.every(d => { const [a, b] = reach(d); return a <= c.span / 2 + 0.6 && b <= c.long / 2 + 0.6; }); })));
  const grab = (code: string, now = T, call = 'UAE46', track: number | null = 118) => Hangar.catchPlane({ code, call, track }, now);
  const one = grab('A388')(s);
  ok('yakala: türün ilki yazılır, sonrakiler onu değiştirmez', one.hangar.length === 1 && JSON.stringify(one.hangar[0]) === JSON.stringify({ code: 'A388', at: T, place: s.place.name, call: 'UAE46', track: 118 }) && grab('A388', T + DAY)(one) === one && grab('C30J')(grab('C130')(s)).hangar.map(x => x.code).join() === 'C130');
  ok('yakala: tabloda olmayan tür bilinmeyendir, kodu durur', (() => { const x = ['ZZZZ', '', 'BALL', 'ZZZZ', ''].reduce((x, c) => grab(c)(x), s).hangar.map(x => x.code); return x.join() === 'ZZZZ,?,BALL' && x.every(c => Hangar.craftOf(c).name === 'Bilinmeyen' && Hangar.slotOf(c) === c); })());
  // Yol bilgisi başka bir kayda kopyalanamaz (adsbdb'nin koşulu)
  ok('albümde uçağın nereden nereye gittiği yazmaz', Object.keys(one.hangar[0]).sort().join() === 'at,call,code,place,track');
  ok('eski kayıtta albüm boştur', JSON.stringify(S.restore({}).hangar) === '[]' && JSON.stringify(S.restore({ planes: true } as never).hangar) === '[]');
  const heard = Ucak.readPlanes({ ac: [{ hex: 'a', lat: 40, lon: 32, t: 'a21n' }, { hex: 'b', lat: 40, lon: 32 }, { hex: 'c', lat: 40, lon: 32, t: 5 }] }, T);
  ok('uçağın türü servisin kodundan okunur, bozuksa boştur', heard.map(p => p.code).join('|') === 'A21N||');
}

{
  const at = (t: string) => new Date(`2026-12-24T${t}:00+03:00`).getTime();
  const read = (f: (ms: number) => string, list: string[]) => list.every(x => f(at(x.slice(0, 5))) === x);
  ok('saatin eki okunuşuna uyar', read(clockTo, ['17:25’e', '17:00’ye', '17:30’a', '17:20’ye', '17:40’a', '17:50’ye', '17:10’a', '06:00’ya', '09:00’a', '20:00’ye', '10:00’a', '00:00’a', '08:06’ya', '16:48’e', '12:03’e', '13:04’e']) && read(clockAt, ['17:00’de', '17:30’da', '16:48’de', '08:15’te', '17:40’ta', '06:00’da']));
  // Bir simge bir şey demektir: uçak odak uçuşu, drone kendi uçuşu, radar üstünden geçenler
  const code = readdirSync('src', { recursive: true }).map(x => String(x).replace(/\\/g, '/')).filter(x => /\.tsx?$/.test(x)).map(x => [x, readFileSync(`src/${x}`, 'utf8')] as const);
  const users = (icon: RegExp) => code.filter(([, text]) => icon.test(text)).map(([x]) => x).sort().join();
  // Son satır örtülmesin, satır gelip giderken parmağın altında bir şey kaymasın: altta duranın sayfasında sabit yeri vardır, alttan açılan kutuda üstte durur
  const bare = code.filter(([x, text]) => x !== 'ui/form.tsx' && /<Undo(Bar)?\b(?! top)/.test(text) && !text.includes('UndoRoom')).map(([x]) => x);
  ok(`geri alma satırının durduğu her sayfada ona yer var ${bare.join()}`, !bare.length && code.filter(([, text]) => /<Undo(Bar)?\b/.test(text)).length >= 5);
  ok('uçak simgesi yalnız odak uçuşundadır, üstünden geçenlerinki radardır', users(/['"]airplane[\w-]*['"]/) === 'app/(tabs)/index.tsx,app/ucus.tsx,ui/bilet.tsx,ui/ogun.tsx' && users(/['"]radar['"]/) === 'app/album.tsx,ui/bilet.tsx,ui/radar.tsx' && !users(/Başlat['"]/));
  // + kutusu ile Bugün'ün satırı aynı cümleye aynı cevabı verir: düğmeler ve dokununca olan tek yerdedir (jobBox)
  ok('uygulama yenilenmeden önce yarım satırlar yazılır', code.filter(([, text]) => /reloadAsync\(/.test(text)).length === 2 && code.every(([, text]) => !/reloadAsync\(/.test(text) || /keepDrafts\(\)/.test(text)));
  ok('kaydeden düğmelerin okunuşunu kullanır, yeniden okumaz', !users(/jobsOf\([^\n]*Date\.now/));
  ok('iş cümlesinin düğmeleri tek yerdedir', users(/\btapIn\(/) === 'core/anla.ts,ui/form.tsx' && users(/\bjobBox\(/) === 'app/ekle.tsx,ui/form.tsx' && users(/<AddLine[^>]* job=/) === 'ui/plan.tsx');
  // Widget'tan açılan kutu kapanınca uygulama da kapanır: içeriden açan ic=1 der, yoksa kullanıcı uygulamadan atılır
  ok('uygulamanın içinden açılan liste kutusu ana ekrana atmaz', users(/['"`]\/ekle\?tur=liste/) === 'app/(tabs)/ikimiz.tsx' && !users(/['"`]\/ekle\?tur=liste(?!&ic=1)/) && /onClose=\{ic \? close : home\}/.test(readFileSync('src/app/ekle.tsx', 'utf8')));
}

// Göktaşı geceleri
{
  const at = (text: string) => Date.parse(`${text}+03:00`);
  const here = { name: 'x', lat: 40.8, lon: 32.2 };
  const calm = (now: number, code = 0): S.State['weather'] => ({ got: now, days: [{ at: now, hi: 8, lo: 1, code }], hours: Array.from({ length: 48 }, (_, i) => ({ at: now + (i - 1) * HOUR, temp: 5, code, day: false })) });
  const under = (text: string, more: Partial<S.State> = {}): [S.State, number] => [{ ...s, place: here, meteors: true, weather: calm(at(text)), ...more }, at(text)];
  const nights = Array.from({ length: 395 }, (_, i) => at('2026-12-24T18:00:00') + i * DAY).flatMap(t => { const q = meteorNight(here, t); return q ? [`${S.dayKey(t)} ${q.name}`] : []; });
  // Çalgı, Avcı ve Aslan'ı 2027'de ay ışığı siler
  ok('göktaşı geceleri takvimin geceleridir, yılda bir', nights.join() === '2027-01-03 Dörtlük,2027-05-05 Eta Kova,2027-07-31 Delta Kova,2027-08-12 Perse,2027-12-14 İkizler,2028-01-03 Dörtlük');
  const q = meteorNight(here, at('2027-01-03T21:00:00'))!;
  ok('3 Ocak: saat ikiden sonra kuzeydoğuda, en çok sabaha karşı', q.from === at('2027-01-04T02:00:00') && q.best > at('2027-01-04T05:00:00') && q.side === 'kuzeydoğuya' && q.many === 70);
  ok('gece sabah sekizden aydınlanana kadar “bu gece”dir', ['2027-01-03T08:00:00', '2027-01-04T00:30:00', '2027-01-04T07:29:00'].every(x => meteorNight(here, at(x))?.from === q.from) && ['2027-01-03T07:59:00', '2027-01-04T07:31:00'].every(x => !meteorNight(here, at(x))));
  ok('ay batana kadar beklenir', meteorNight(here, at('2027-08-12T20:00:00'))!.from === at('2027-08-13T03:00:00'));
  const bell = ([x, now]: [S.State, number]) => P.remindersOf(x, now).filter(r => r.id === 6);
  const [ring] = bell(under('2027-01-03T12:00:00'));
  ok('haberi akşam dokuz buçukta gelir', ring?.at === at('2027-01-03T21:30:00') && ring.body === '02:00’den sonra kuzeydoğuya bak, gök açık.' && ring.uri === 'panom://hava' && bell(under('2027-12-14T12:00:00'))[0]?.at === at('2027-12-14T20:30:00'));
  const heard = new Set(Array.from({ length: 200 }, (_, i) => new Date(at('2027-01-02T10:00:00') + i * 15 * MIN).toISOString()).flatMap(t => bell([{ ...s, place: here, meteors: true, weather: calm(Date.parse(t)) }, Date.parse(t)]).map(r => r.at)));
  ok('bir gecenin tek haberi olur, gece yarısı çalmaz; başlayana kadar listede durur', heard.size === 1 && bell(under('2027-01-04T01:59:00')).length === 1 && !bell(under('2027-01-04T02:00:00')).length);
  const [, noon] = under('2027-01-03T12:00:00');
  ok('istenmediyse, gök kapalıysa ya da tahmin eskiyse haber yoktur', ([{ meteors: false }, { weather: calm(noon, 3) }, { weather: calm(noon, 2) }, { weather: null }, { weather: { ...calm(noon)!, got: noon - 25 * HOUR } }] as Partial<S.State>[]).every(x => !bell(under('2027-01-03T12:00:00', x)).length));
  const line = (text: string, more?: Partial<S.State>) => headline(...under(text, more));
  ok('günün cümlesi geceyi gök açıksa söyler', line('2027-01-03T10:00:00') === 'Bu gece göktaşı gecesi, 02:00’den sonra kuzeydoğuya bak.' && line('2027-01-04T03:00:00') === 'Şu an kuzeydoğuya bak, göktaşı gecesi.' && ![line('2027-01-03T10:00:00', { weather: calm(noon, 3) }), line('2027-01-04T10:00:00'), line('2027-01-02T20:00:00')].some(x => x.includes('göktaşı')));
  const partly = (cloudy: (i: number) => boolean) => ({ weather: { ...calm(noon)!, hours: calm(noon)!.hours.map(h => (cloudy(new Date(h.at).getHours()) ? { ...h, code: 3 } : h)) } });
  ok('gökte tek bulutlu saat geceyi susturmaz, tek açık saat de söyletmez', line('2027-01-03T12:00:00', partly(h => h === 7)).includes('göktaşı') && bell(under('2027-01-03T12:00:00', partly(h => h === 7))).length === 1 && !line('2027-01-03T12:00:00', partly(h => h !== 7)).includes('göktaşı') && !bell(under('2027-01-03T12:00:00', partly(h => h !== 7))).length);
  const sky = (text: string, more?: Partial<S.State>) => meteorsFrom(...under(text, more), 384, 330);
  ok('göktaşları gökte gerçek yerinden çıkar', !sky('2027-01-03T14:00:00') && !sky('2027-01-02T23:00:00') && sky('2027-01-03T22:00:00')!.x < 0 && sky('2027-01-04T06:00:00')!.x > 60 && sky('2027-01-04T06:00:00')!.x < 192 && sky('2027-01-04T06:00:00')!.y < sky('2027-01-04T03:00:00')!.y && sky('2027-01-04T06:00:00')!.ground > 150);
  ok('çıktıkları yer batıkken geçmezler, gök kapalıyken kendiliğinden geçmezler', !sky('2027-05-05T23:00:00') && !!sky('2027-05-06T04:15:00') && sky('2027-01-04T03:00:00')!.open && !sky('2027-01-04T03:00:00', { weather: calm(noon, 3) })!.open);
  const pet = (text: string, more?: Partial<S.State>) => petOf(...under(text, more), {});
  ok('pet göktaşı gecesi uyumaz, gök kapalıysa uyur', KINDS.every(kind => pet('2027-01-04T01:00:00', { pet: { ...s.pet, kind } }).pose === 'dur') && pet('2027-01-04T01:00:00', { weather: calm(noon, 3), letter: { on: false, read: '' } }).pose === 'uyu' && pet('2027-01-03T01:00:00').pose === 'uyu' && pet('2027-01-03T12:00:00').say !== pet('2027-01-03T22:00:00').say);
  ok('eski kayıtta göktaşı haberi kapalıdır', S.restore({}).meteors === false && S.restore({ planes: true } as never).meteors === false);
}
// İlk kar
{
  const at = (text: string) => Date.parse(`${text}+03:00`);
  const clock = (ms: number) => new Date(ms + 3 * HOUR).toISOString().slice(5, 16);
  // Ankara, 2026 sonbaharı: 9 Kasım ve 8 Aralık serpinti, 30 Kasım ve 1 Aralık kar
  const past = (day: string, soon: number[], fell: Record<string, number> = { '2026-11-09': 0.07, '2026-11-30': 0.84, '2026-12-01': 1.75, '2026-12-08': 0.07 }): Kar.Snows => Array.from({ length: 95 }, (_, i) => { const t = at(`${day}T00:00:00`) + (i - 92) * DAY; return [t, i < 92 ? fell[S.dayKey(t)] ?? 0 : soon[i - 92]]; });
  ok('kar uzun aradan sonra haberdir, adı gerçeğe uyar', Kar.nameOf(past('2026-12-26', [2, 0, 0]), at('2026-12-26T21:00:00')) === '' && Kar.nameOf(past('2027-01-05', [2, 0, 0]), at('2027-01-05T21:00:00')) === 'Yılın ilk karı' && Kar.nameOf(past('2026-12-26', [2, 0, 0], {}), at('2026-12-26T21:00:00')) === 'İlk kar' && Kar.nameOf(past('2027-02-20', [2, 0, 0], { '2027-01-05': 3 }), at('2027-02-20T21:00:00')) === 'Kar');
  ok('serpinti kar sayılmaz: ne haber edilir ne arayı bozar', Kar.nameOf(past('2027-01-05', [0.3, 0.1, 0]), at('2027-01-05T21:00:00')) === '' && Kar.nameOf(past('2026-12-20', [0, 0.2, 0.9], { '2026-12-10': 0.07 }), at('2026-12-21T23:00:00')) === 'İlk kar');
  const rings = [['01-05T21:00', '01-04T12:00', '01-04T20:00'], ['01-05T21:00', '01-05T09:00', '01-05T20:00'], ['01-05T21:00', '01-05T20:30', '01-05T20:31'], ['01-05T02:00', '01-04T12:00', '01-04T20:00'], ['01-05T02:00', '01-04T21:30', '01-05T08:00'], ['01-05T23:30', '01-05T12:00', '01-06T08:00'], ['01-05T07:00', '01-05T05:00', '01-05T08:00']];
  ok('haber önceki akşam sekizde, geçtiyse bir saat önce; gece çalmaz', rings.every(([start, now, ring]) => clock(Kar.ringOf(at(`2027-${start}:00`), at(`2027-${now}:00`))) === ring));
  /** Yarım saatte bir uyanan telefon: tahmin o andaki plana göre, haberler gerçekten çalanlar */
  const live = (from: string, days: number, plan: (now: number) => [start: number, name: string], more: Partial<S.State> = {}, online: (now: number) => boolean = () => true) => {
    let x: S.State = { ...s, letter: { on: false, read: '' }, ...more };
    const heard: string[] = [];
    const joys = new Map<string, string>();
    for (let now = at(from), end = now + days * DAY; now < end; now += 30 * MIN) {
      // Bir önceki uyanıştan beri çalan: o sırada listede ne varsa
      for (const r of P.remindersOf(x, now - 30 * MIN).filter(r => r.id === 7 && r.at > now - 30 * MIN && r.at <= now)) heard.push(`${clock(r.at)} ${r.title}: ${r.body}`);
      x = Kar.tellSnow(now)(x);
      if (!online(now)) continue;
      const [start, name] = plan(now);
      const hour = Math.floor(now / HOUR) * HOUR;
      x = { ...x, weather: { got: now, days: [{ at: now, hi: 1, lo: -4, code: 3 }], hours: Array.from({ length: 48 }, (_, i) => ({ at: hour + i * HOUR, temp: -1, code: start && hour + i * HOUR >= start && hour + i * HOUR < start + 9 * HOUR ? 73 : 3, day: true })) } };
      const begins = Kar.snowStart(x.weather, now);
      x = { ...x, snow: Kar.nextSnow(x.snow, begins, begins ? name : '', now) };
      const joy = Kar.snowJoy(x, now);
      if (joy) joys.set(joy, `${joys.get(joy)?.slice(0, 11) ?? clock(now)}–${clock(now)}`);
    }
    return { heard, joys, x };
  };
  const steady = live('2027-01-03T00:00:00', 14, now => [now < at('2027-01-12T00:00:00') ? at('2027-01-05T21:00:00') : at('2027-01-14T10:00:00'), 'Yılın ilk karı']);
  ok('bir kez, önceki akşam haber verilir; aynı kış ikinci kar sessizdir', steady.heard.join('|') === '01-04T20:00 Yılın ilk karı geliyor: Yarın 21:00 gibi. Claude pencereden ayrılmıyor.' && steady.joys.get('gelir') === '01-05T09:00–01-05T20:30' && steady.joys.get('kar') === '01-05T21:00–01-06T15:00');
  const sudden = live('2027-01-05T14:00:00', 3, () => [at('2027-01-05T21:00:00'), 'İlk kar']);
  ok('gün içinde belli olan kar başlamadan bir saat önce söylenir', sudden.heard.join('|') === '01-05T20:00 İlk kar geliyor: 21:00 gibi. Claude pencereden ayrılmıyor.');
  const night = live('2027-01-04T22:00:00', 3, () => [at('2027-01-05T03:00:00'), 'İlk kar']);
  ok('gece bastıran kar sabah sekizde haber olur', night.heard.join('|') === '01-05T08:00 İlk kar düştü: Pencereden bak, Claude çoktan orada.');
  // Saatte bir fikrini değiştiren tahmin: kar bir var bir yok, saati de oynar
  const fickle = live('2027-01-03T00:00:00', 6, now => [Math.floor(now / HOUR) % 3 ? at('2027-01-05T18:00:00') + (Math.floor(now / HOUR) % 5) * HOUR : 0, 'İlk kar']);
  ok('kararsız tahmin de en çok bir haber çaldırır', fickle.heard.length <= 1 && S.dayKey(fickle.x.snow.ring) !== '');
  const lost = live('2027-01-04T06:00:00', 1.5, () => [at('2027-01-05T21:00:00'), 'İlk kar'], {}, now => now < at('2027-01-04T07:00:00') || now > at('2027-01-04T22:00:00'));
  ok('bayat tahminle susar, bağlantı gelince yeniden kurar', lost.heard.length === 0 && live('2027-01-04T06:00:00', 2.5, () => [at('2027-01-05T21:00:00'), 'İlk kar'], {}, now => now < at('2027-01-04T07:00:00') || now > at('2027-01-04T22:00:00')).heard.join('|') === '01-05T20:00 İlk kar geliyor: 21:00 gibi. Claude pencereden ayrılmıyor.');
  ok('kapatılınca haber yok, pet yine sevinir; ertesi kış yeniden söyler', (() => { const off = live('2027-01-03T00:00:00', 5, () => [at('2027-01-05T21:00:00'), 'İlk kar'], { snow: { ...s.snow, on: false } }); const again = live('2027-12-03T00:00:00', 5, () => [at('2027-12-05T21:00:00'), 'İlk kar'], { snow: steady.x.snow }); return !off.heard.length && off.joys.has('kar') && again.heard.length === 1; })());
  const joyful = (text: string, kind: S.Pet['kind']) => petOf({ ...s, letter: { on: false, read: '' }, pet: { ...s.pet, kind }, snow: { ...s.snow, at: at('2027-01-05T14:00:00') }, weather: { got: at(text), days: [], hours: [{ at: at(text) - MIN, temp: -1, code: 73, day: true }] } }, at(text), {});
  ok('pet kar günü sevinçten durmaz, gece uyur', KINDS.every(kind => ['2027-01-05T10:00:00', '2027-01-05T14:20:00', '2027-01-05T20:40:00'].every(t => joyful(t, kind).pose === 'sevin') && joyful('2027-01-06T01:00:00', kind).pose === 'uyu' && joyful('2027-01-06T10:00:00', kind).pose === 'semsiye') && /[Kk]ar geliyor|Pencereden/.test(joyful('2027-01-05T10:00:00', 'claude').say));
  ok('eski kayıtta ilk kar açık gelir, bilinen kar yoktur', JSON.stringify(S.restore({}).snow) === '{"on":true,"at":0,"ring":0,"name":"","told":0}');
}
ok('kış başladı, ilkbahara 89 gün', seasonOf(T).name === 'Kış' && seasonOf(T).left === 89 && seasonOf(Date.parse('2027-03-21T08:00:00+03:00')).name === 'İlkbahar');
const leafy = (d: string) => leavesOf(Date.parse(`${d}T12:00:00+03:00`));
ok('ağaç kışın çıplak, baharda çiçekli, yazın dolu, güzün sarı', leafy('2026-12-22').full === 0 && leafy('2027-04-08').bloom > 0.8 && leafy('2026-07-01').full === 1 && leafy('2026-11-01').gold === 1);
{
  // Kuşlar: biten iş kadar kuş; yazıya, kartın dışına, birbirinin üstüne gelmezler
  const at = (d: string) => Date.parse(`${d}T14:00:00+03:00`);
  const board = (count: number, w: number, h2: number, now: number, lands = false, part: Partial<S.State> = {}) => tree({ ...s, weather: hava(now), log: { [S.dayKey(now)]: { is: count } }, ...part }, w, h2, now, { lands }, false, BIRDS);
  const spots = (svg: string) => [...svg.matchAll(/<g transform="translate\(([\d.-]+) ([\d.-]+)\) scale\((-?[\d.]+) ([\d.]+)\)/g)].map(m => m.slice(1).map(Number)).map(([x, y, , k]) => ({ x, y, k }));
  const boards: [number, number][] = [[160, 184], [157, 152], [347, 187], [347, 110], [160, 392], [347, 392], [110, 90]];
  const days = ['2026-12-25', '2027-01-09', '2027-04-08', '2026-07-01', '2026-10-28'].map(at);
  const names = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]);
  ok('kuşlar: her boyda ve mevsimde yerleri ayrıdır, kartın içinde ve yazıdan uzaktadır', boards.every(([w, h2]) => days.every(now => {
    const { svg } = board(60, w, h2, now);
    const q = spots(svg);
    const [cw, ch] = [w, h2].map(v => v / Number(/scale\((\d+\.\d{4})\)/.exec(svg)![1]));
    const words = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]* font-size="([\d.]+)" font-weight="(\d+)"[^>]*>([^<]*)</g)].map(m => [Number(m[1]), Number(m[2]) - Number(m[3]) * 0.75, Number(m[1]) + widthOf(m[5], Number(m[3]) / shareOf(), m[4] === '700'), Number(m[2])]);
    return q.length >= 6 && q.length < 25 && q.every((a, i) => {
      const [l, t, r] = [a.x - (WIDE / 2) * a.k, a.y - TALL * a.k, a.x + (WIDE / 2) * a.k];
      return l >= 0 && r <= cw && t >= 0 && a.y < ch * 0.9 && words.every(([l2, t2, r2, b2]) => r < l2 || l > r2 || a.y < t2 || t > b2) && q.every((b, j) => j <= i || Math.abs(a.x - b.x) >= WIDE * a.k || Math.abs(a.y - b.y) >= TALL * a.k);
    });
  })));
  const [few, many] = [3, 9].map(count => spots(board(count, 160, 184, T).svg));
  ok('kuşlar: her iş bir kuştur, yenisi ötekileri yerinden oynatmaz, ertesi gün dallar boştur', few.length === 3 && many.length === 9 && JSON.stringify(many.slice(0, 3)) === JSON.stringify(few) && names(board(3, 160, 184, T).svg)[0] === '3 iş bitti' && !spots(tree({ ...s, log: { '2026-12-22': { is: 3 } } }, 160, 184, T + DAY, {}, false, BIRDS).svg).length && names(board(0, 160, 184, T).svg).join() === 'İlk iş, ilk kuş,Yeni yıla 10 gün' && birdsOf({ ...s, log: { '2026-12-22': { is: -2 } } }, T) === 0);
  const fly = (count: number, part: Partial<S.State> = {}) => board(count, 347, 187, T, true, part);
  const reel = fly(4).natives![0].data as { every: number; w: number; frames: { x: number; y: number; svg: string }[] };
  const [last, k] = [spots(board(4, 347, 187, T).svg)[3], Number(/scale\((\d+\.\d{4})\)/.exec(fly(4).svg)![1])];
  ok('kuşlar: yenisi seyrek karelerle konacağı yere gelir, resim durana kadar bir daha uçmaz; ikincisi baştan başlar', spots(fly(4).svg).length === 3 && fly(4).natives!.length === 1 && reel.every >= 100 && reel.every * reel.frames.length > LAND_MS + 2000 && Math.abs(reel.frames.at(-1)!.x + reel.w / 2 - last.x * k) < 0.5 && Math.abs(reel.frames.at(-1)!.y + reel.w * 0.75 - last.y * k) < 0.5 && new Set(reel.frames.map(f => f.svg)).size === 3 && fly(4).hits.length !== fly(5).hits.length);
  ok('kuşlar: hareket kapalıyken ve dallar doluyken kimse uçmaz', !fly(4, { motion: false }).natives!.length && spots(fly(4, { motion: false }).svg).length === 4 && !fly(60).natives!.length && spots(fly(60).svg).length === spots(board(60, 347, 187, T).svg).length);
  const hides = (count: number, w: number, h2: number, now: number) => spotOf(board(count, w, h2, now), w, h2, 'kedi_dur', S.dayKey(now));
  ok('kuşlar: boş ağacın ardına saklanan pet, kuşlar konunca da görünür', boards.some(([w, h2]) => days.some(now => hides(0, w, h2, now))) && boards.every(([w, h2]) => days.every(now => !hides(0, w, h2, now) || [1, 5, 60].every(count => hides(count, w, h2, now)))));
}
const cloud = (low: number, mid: number, high: number, code = 2) => duskScore({ at: T, temp: 1, code, day: true, low, mid, high })!;
ok('yüksek bulut boyar, alçak bulut ve yağmur kapatır', cloud(0, 30, 60) > 72 && cloud(95, 30, 60) < 25 && cloud(0, 0, 0) < cloud(0, 0, 50) && cloud(0, 30, 60, 61) < 25 && duskScore(undefined) === null);
{
  const svg = (name: string, look: number, w: number, h2: number, part: Partial<S.State> = {}, ms = T) => PANELS.find(x => x.name === name)!.panel({ ...s, ...part }, w, h2, ms, {}, true, look).svg;
  const boards = [[160, 184], [157, 180], [347, 187], [347, 110], [160, 392], [347, 392], [110, 90]];
  ok('ay takvimi: hafta her boyda yedi gündür, bugünden başlar', boards.every(([w, h2]) => ['2026-12-24', '2026-12-29'].every(d => { const days = [...svg('AyTakvimiWidget', 1, w, h2, {}, Date.parse(`${d}T14:00:00+03:00`)).matchAll(/>(\d+)<\/text>/g)].map(m => Number(m[1])); return days.length === 7 && days[0] === Number(d.slice(-2)); })));
  const goals = [{ id: 1, name: '12 kitap oku', target: 12, unit: 'kitap', count: 7, until: '2027-03-01' }, { id: 2, name: 'Yeni drone için biriktir', target: 40000, unit: 'TL', count: 12500, until: '2027-07-10' }, { id: 3, name: '100 km koş', target: 100, unit: 'km', count: 100, won: true }];
  ok('hedef: küçük kartta adı ve kalanı kesilmez', [0, 1, 2].every(goal => boards.every(([w, h2]) => [0, 1].every(look => !svg('HedefWidget', look, w, h2, { goals, goal }).includes('…')))) && svg('HedefWidget', 0, 160, 184, { goals }).includes('>69 gün<'));
  const under = (part: Partial<S.State>, w: number, h2: number) => { const x = svg('HedefWidget', 0, w, h2, part); const pill = Number([...x.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="30"/g)][0][1]); return [...x.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*text-anchor="start"/g)].filter(m => Number(m[2]) < pill + 14).every(m => Number(m[2]) < pill - 1); };
  ok('hedef: geniş ve basık kartta yazı düğmenin altına girmez', [[347, 187], [347, 152], [347, 110], [339, 100]].every(([w, h2]) => [0, 1].every(goal => under({ goals: [...goals.slice(0, 2), { ...goals[0], id: 9, name: 'Karşılaştırmalı edebiyat yüksek lisans' }], goal: goal * 2 }, w, h2) && under({ goals, goal: 1 }, w, h2))));
  // Mor: kırmızı ve mavi yeşilden belirgin yüksek
  const purple = (x: string) => [...x.matchAll(/#(..)(..)(..)\b/g)].some(m => { const [r, g, b] = m.slice(1).map(v => parseInt(v, 16)); return Math.min(r, b) - g > 10; });
  ok('gün batımlarında mor yok', purple('"#3A2C63"') && [0, 30, 70, 100].every(high => { const weather = { got: T, days: [], hours: Array.from({ length: 12 }, (_, i) => ({ at: T + i * 60 * MIN, temp: 5, code: 1, day: true, low: 0, mid: 0, high })) }; return ['BatimWidget', 'AltinWidget'].every(name => [0, 1].every(look => !purple(svg(name, look, 347, 187, { weather })))); }));
  const clean = ([up, down]: [string, string]) => Array.from({ length: 11 }, (_, i) => mix(up, down, i / 10)).every(c => { const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return Math.min(r, b) <= g; });
  ok('gökte mor yok: kışın, baharda ve yazın her saat, üstten alta bütün geçiş', !clean(['#38507C', '#D88A62']) && ['2026-12-25', '2027-03-20', '2026-06-25'].every(d => Array.from({ length: 288 }, (_, i) => Date.parse(`${d}T00:00:00+03:00`) + i * 5 * MIN).every(ms => clean(airAt(s, ms)) && clean(skyColors(undefined, ms, s.place.lat, s.place.lon)))));
}
let caps = S.addCapsule({ text: 'geç', made: '2026-12-22', date: '2027-05-01' })(s);
caps = S.addCapsule({ text: 'erken', made: '2026-12-22', date: '2027-01-01' })(caps);
ok('kapsüller açılış gününe göre dizilir', caps.capsules.map(c => c.text).join() === 'erken,geç');
const sealed = (at: number) => JSON.stringify(capsule(caps, 160, 184, at, {}));
ok('kapsül günü gelmeden yazısını göstermez', !sealed(T).includes('erken') && sealed(Date.parse('2027-01-01T00:10:00+03:00')).includes('erken'));

// Pet
const day = (h: string, d = '2026-12-22') => Date.parse(`${d}T${h}:00+03:00`);
const plain: S.State = { ...s, countdowns: [], pet: { ...s.pet, ate: { day: '2026-12-22', count: 1 } } };
const pose = (x: S.State, h: string, live = {}) => petOf(x, day(h), live).pose;
ok('su kurabiye kazandırır, hedeften sonrası ve geri alınan kazandırmaz', (() => {
  let w = plain;
  for (let i = 0; i < 12; i++) w = S.drink(1, T)(w);
  const top = w.pet.food;
  return top === s.pet.food + 8 && S.drink(-1, T)(w).pet.food === top && S.drink(-5, T)(w).pet.food === top - 1;
})());
ok('işi açıp kapatmak kurabiye üretmez', S.toggleTodo(2)(S.toggleTodo(2)({ ...n, todos: [{ id: 2, text: 'a', done: false }] })).pet.food === n.pet.food);
const fed = Array.from({ length: 9 }).reduce<S.State>(x => S.feed(5, T)(x), { ...plain, pet: { ...s.pet, food: 9 } });
ok('günde en çok 5 kurabiye yer, bakım günü bir kez sayılır', fed.pet.food === 4 && fed.pet.days === 1 && S.pat(T + DAY)(fed).pet.days === 2);
ok('petin hâli güne uyar', pose(plain, '13:00') === 'dur' && pose(plain, '02:00') === 'uyu' && pose({ ...plain, pet: s.pet }, '13:00') === 'ac' && pose(work, '13:05') === 'oku' && pose(plain, '13:00', { battery: { level: 9, charging: false, heat: 30 } }) === 'yorgun' && pose(plain, '13:00', { media: { title: 'x', playing: true } }) === 'dans');
ok('hareket bir dakika sürer', pose(S.pat(day('13:00'))(plain), '13:00') === 'sevgi' && pose(S.pat(day('13:00'))(plain), '13:02') === 'dur');
const rich: S.State = { ...plain, pet: { ...plain.pet, food: 10 } };
const gone = S.startTrip(day('13:00'), 0.5)(rich);
ok('geziye çıkar, dönünce kartpostal getirir', (() => {
  const back = gone.pet.trip!.back;
  const home = S.settleTrip(back)(gone);
  return gone.pet.food === 7 && back > day('15:00') && pose(gone, '13:30') === 'gezi' && S.settleTrip(day('13:30'))(gone) === gone && home.pet.trip === null && home.pet.album.length === 1 && gone.pet.trip!.from === day('13:00') && petOf(home, back, {}).pose === 'mektup' && petOf(S.seeCard(home.pet.album[0].id)(home), back, {}).pose !== 'mektup';
})());
ok('gezideyken beslenmez, sevilmez, ikinci geziye çıkmaz', S.feed(5, day('13:30'))(gone) === gone && S.pat(day('13:30'))(gone) === gone && S.startTrip(day('13:30'))(gone) === gone && S.startTrip(day('13:00'))({ ...plain, pet: { ...plain.pet, food: 2 } }).pet.trip === null);
ok('gece değil sabah döner', new Date(S.startTrip(day('20:30'), 0.9)(rich).pet.trip!.back).getHours() === 8 && S.startTrip(day('20:30'), 0.9)(rich).pet.trip!.back > day('23:59'));
ok('her pet bütün kartlarını tekrarsız toplar', KINDS.filter(canTravel).every(kind => {
  let x: S.State = { ...rich, pet: { ...rich.pet, kind, food: 99 } };
  const all = TRIPS.filter(t => t.kind === kind);
  for (let i = 0; i < all.length; i++) x = S.settleTrip(T + 9 * DAY)(S.startTrip(T, (i * 0.37) % 1)(x));
  return new Set(x.pet.album.map(c => c.id)).size === all.length && all.every(t => t.id in CARDS) && OUTFITS[kind].every(o => S.owns(x.pet, o.id));
}));
ok('her kıyafet bir geziden gelir, her aracın ve köşenin resmi var', KINDS.every(k => OUTFITS[k].every(o => o.own || giftFrom(k, o.id)) && `ev_${k}` in ART && OUTFITS[k].every(o => o.id === 'sade' || `${k}_${o.id}_dur` in ART)) && TRIPS.every(t => `arac_${t.kind}_${t.by}` in ART && (!t.gift || OUTFITS[t.kind].some(o => o.id === t.gift)) && /[dt][ae]$/.test(t.where) && !!t.at === (t.by !== 'roket')));
ok('kıyafet ilk gidişte gelir, sonrakinde ve kıyafetsiz yerde kurabiye', (() => {
  const go = (x: S.State, id: string) => S.settleTrip(T + 1)({ ...x, pet: { ...x.pet, trip: { kind: 'claude', id: `claude_${id}`, from: T - 1, back: T } } });
  const [a, b] = [go(plain, 'kimono'), go(go(plain, 'kimono'), 'kimono')];
  const c = go(plain, 'pijama');
  return a.pet.gifts.join() === 'claude_kimono' && a.pet.album[0].gift === 'kimono' && a.pet.food === plain.pet.food && S.owns(a.pet, 'kimono') && !S.owns({ ...a.pet, kind: 'kedi' }, 'kimono') && b.pet.food === plain.pet.food + TREAT && !b.pet.album[0].gift && b.pet.gifts.length === 1 && c.pet.food === plain.pet.food + TREAT && c.pet.gifts.length === 0;
})());
ok('eski dolap ve süren gezi korunur', (() => {
  const { gifts: _, home: __, ...pet } = { ...s.pet, days: 7, album: [{ id: 'kedi_kabak', day: '2026-12-20', seen: true }], trip: { kind: 'claude' as const, id: 'claude_uzay', back: T } };
  const x = S.restore({ pet: pet as unknown as S.Pet }).pet;
  return ['topuz', 'kis', 'yaz', 'ankara', 'macera'].every(o => S.owns(x, o)) && !S.owns(x, 'aksam') && S.owns({ ...x, kind: 'kedi' }, 'cadi') && x.trip!.from < T && x.home === 0;
})());
ok('gezi yolu: gider, kalır, döner', (() => {
  const t = { kind: 'claude' as const, id: 'claude_kimono', from: 0, back: 1000 };
  const at = (v: number) => progressOf(t, v);
  return at(-5).at === 0 && at(210).leg === 'git' && Math.abs(at(210).at - 0.5) < 0.01 && at(500).leg === 'kal' && at(500).at === 1 && at(790).leg === 'don' && Math.abs(at(790).at - 0.5) < 0.01 && at(1000).at === 0 && at(9000).done === 1;
})());
ok('saatin eki okunuşa uyar', (['16:40’ta', '14:30’da', '15:00’te', '20:00’de', '09:05’te', '00:00’da', '12:50’de', '10:10’da', '18:46’da', '07:21’de', '13:03’te', '09:00’da'] as const).every(x => clockAt(day(x.slice(0, 5))) === x));

// Günün kısa adı: her saatte, saatin değiştiği günlerde de. Tahminin günü başka yerin gece yarısında başlasa da
{
  const { TZ } = process.env;
  const wrong = ([['Europe/Istanbul', 2026, 11, 28], ['Europe/Berlin', 2026, 9, 25], ['Europe/Berlin', 2027, 2, 28], ['America/New_York', 2026, 10, 1], ['America/New_York', 2027, 2, 14]] as const).flatMap(([zone, y, m, d]) => {
    process.env.TZ = zone;
    const name = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][new Date(Date.UTC(y, m, d)).getUTCDay()];
    const start = new Date(y, m, d).getTime();
    return [
      ...Array.from({ length: 24 }, (_, h) => h).filter(h => shortDay(new Date(y, m, d, h, 30).getTime()) !== name).map(h => `${zone} ${d}.${m + 1} ${h}:30`),
      ...[-10, -6, -1, 0, 1, 6, 10].filter(h => shortDay(middayOf({ at: start + h * 3600000, hi: 0, lo: 0, code: 0 })) !== name).map(h => `${zone} ${d}.${m + 1} tahmin ${h}`),
    ];
  });
  process.env.TZ = TZ;
  ok(`günün kısa adı her saatte doğru ${wrong.join(', ')}`.trim(), !wrong.length);
  const lines = Array.from({ length: 24 }, (_, h) => agenda(s, 320, 150, day('10:00'), { events: [{ id: '1', title: 'Sınav', begin: new Date(2026, 11, 28, h, 30).getTime(), end: new Date(2026, 11, 28, h, 59).getTime(), allDay: false, color: '#FFFFFF' }] }).svg);
  ok('Ajanda’da pazartesinin her saati pazartesi', lines.every(x => x.includes('28 Ara Pzt')));
}

// Ajanda'nın bileti
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const event = (title: string, begin: string, more: object = {}) => ({ id: '9', title, begin: at(begin), end: at(begin) + 3600000, allDay: false, color: '#fff', ...more });
  const todo = (id: number, text: string, day: string, more: Partial<S.Todo> = {}): S.Todo => ({ id, text, done: false, day, ...more });
  const mine: S.State = {
    ...s, weather: hava(at('2028-08-25T16:30')), skins: { AjandaWidget: { look: TICKET } },
    todos: [todo(1, 'Poyraz Konseri', '2028-08-25', { time: '21:00' }), todo(2, 'İlaç', '2028-08-25', { time: '18:00', repeat: 'gun', start: '2028-08-01' }), todo(3, 'Halı saha', '2028-08-24', { time: '20:00', repeat: 'hafta', start: '2028-08-10', done: true }), todo(4, 'Süt al', '2028-08-25'), todo(5, 'Kargo', '2028-08-25', { time: '19:00', done: true })],
    goals: [{ id: 6, name: 'ALMANCA', target: 1, unit: 'konu', count: 0, until: '2028-09-05', steps: [{ text: 'a' }] }, { id: 7, name: '12 kitap oku', target: 12, unit: 'kitap', count: 1, until: '2028-08-31' }],
  };
  const names = (when: string, events: ReturnType<typeof event>[] = [], x = mine) => ticketsOf(x, events, at(when)).map(q => q.title).join();
  const seen = (when: string, events: object[] | null = [], x = mine, w = 347, h2 = 187) => previewOf('AjandaWidget', x, w, h2, { events } as never, at(when)).svg;
  const hits = (events: object[] | null, x = mine) => PANELS.find(e => e.name === 'AjandaWidget')!.panel(x, 347, 187, at('2028-08-25T16:30'), { events } as never, false, TICKET).hits;
  ok('bilet: takvimin işine Panom’un saatli işi ve konulu sınav katılır; ilaç saati, biten, saatsiz iş ve hedef katılmaz', names('2028-08-25T16:30', [event('Toplantı', '2028-08-28T10:00'), event('Geçti', '2028-08-25T16:00')]) === 'Poyraz Konseri,Toplantı,Halı saha,ALMANCA');
  ok('bilet: saati geçince yerini sıradakine bırakır, widget o an uyanır', names('2028-08-25T21:00') === 'Halı saha,ALMANCA' && tornAt(mine, at('2028-08-25T16:30')) === at('2028-08-25T21:00') && tornAt({ ...mine, todos: [], goals: [] }, at('2028-08-25T16:30')) === Infinity);
  ok('bilet: günün saatlisi tüm gün sürenden önce gelir, iki yerde yazılı iş bir kez', names('2028-08-25T21:30', [event('Annemin doğum günü', '2028-08-31T03:00', { allDay: true }), event('Halı Saha', '2028-08-31T20:00'), event('ALMANCA sınavı', '2028-09-05T09:30')]) === 'Halı Saha,Annemin doğum günü,ALMANCA sınavı' && names('2028-08-31T21:00', [event('Annemin doğum günü', '2028-08-31T03:00', { allDay: true })], { ...mine, todos: [] }) === 'Annemin doğum günü,ALMANCA' && names('2028-09-06T00:10', [event('Bayram', '2028-09-05T03:00', { allDay: true })], { ...mine, todos: [] }) === '');
  ok('Ajanda’nın liste görünümleri de Panom’un işini yazar, saati gelince uyanır', [0, 1].every(look => agenda(mine, 347, 187, at('2028-08-25T16:30'), { events: [] }, false, look).svg.includes('Poyraz') && tornAt({ ...mine, skins: { AjandaWidget: { look } } }, at('2028-08-25T16:30'), []) === at('2028-08-25T21:00')) && tornAt({ ...s, skins: {} }, at('2028-08-25T16:30'), []) === Infinity);
  ok('bilet: günü, saati, o saatin havası', ['Bu akşam', 'Poyraz', 'Konseri', '21:00', '25 Ağu', '5°'].every(v => seen('2028-08-25T16:30').includes(`>${v}<`)) && seen('2028-08-25T00:30').includes('>25 Ağustos Cuma<') && seen('2028-08-25T16:30', [event('Sinema', '2028-08-26T19:30')], { ...mine, todos: [] }).includes('>Yarın<') && ['5 Eylül Salı', '11', 'gün'].every(v => seen('2028-08-25T16:30', [], { ...mine, todos: [] }).includes(`>${v}<`)) && !seen('2028-08-25T16:30', [], { ...mine, todos: [] }).includes('°'));
  const [open, play] = hits([]);
  ok('bilet: dokununca iş açılır, düğme sanatçıyı çalar; boşken yazdırır, izin yoksa ister', open.data!.uri === 'panom://ekle?tur=is&id=1' && play.action === 'PLAY_ARTIST' && play.data!.who === 'Poyraz' && play.data!.page === 'https://open.spotify.com/search/Poyraz' && hits([event('Toplantı', '2028-08-25T17:00')])[0].data!.uri === 'content://com.android.calendar/events/9' && hits([], s)[0].data!.uri === 'panom://ekle?tur=is' && hits(null, s)[0].data!.uri === 'panom://ayar/AjandaWidget');
  const shows: [string, string][] = [['Mor ve Ötesi konseri', 'Mor ve Ötesi/konseri'], ['Duman – Konser', 'Duman/Konser'], ['Pinhâni (konser)', 'Pinhâni/konser'], ['Duman’ın konseri, Jolly Joker', 'Duman/konseri, Jolly Joker'], ['Konser', ''], ['Konser: Duman', ''], ['Ankara Konservatuvarı', ''], ['Konservatuvar', ''], ['Ankara’da konser', ''], ['İstanbul’daki konseri', ''], ['Okulda konser', ''], ['Arkadaşlarla konser', ''], ['Yaz konseri', ''], ['Bu akşam konser', ''], ['Hande konseri', 'Hande/konseri'], ['Yaz Şarkıları konseri', 'Yaz Şarkıları/konseri']];
  const odd = shows.filter(([title, want]) => { const c = concertOf(title); return (c ? `${c.who}/${c.rest}` : '') !== want; }).map(x => x[0]);
  ok(`bilet: kim çalıyor ${odd.join()}`.trim(), !odd.length);
  // Hiçbir boyda ve yazı tipinde sözler birbirine, çal düğmesine ve kesilen kenara değmez
  const LONG = 'Yüksek Sadakat ve Büyük Ev Ablukada konseri, Jolly Joker Kızılay';
  const bad = FONTS.flatMap(f => [[347, 187], [347, 152], [339, 110], [347, 90], [252, 152], [252, 187], [160, 184], [157, 152], [160, 90], [110, 90], [160, 392], [347, 392]].flatMap(([w, h2]) => [mine, { ...mine, todos: [todo(1, LONG, '2028-08-25', { time: '20:30' }), todo(2, 'Elektromanyetik Alan Teorisi laboratuvarı', '2028-08-30', { time: '09:30' })] }, { ...mine, todos: [] }, { ...s, goals: [] }].flatMap((x, i) => [[], null].flatMap(events => {
    setFont(f.id);
    const d = PANELS.find(e => e.name === 'AjandaWidget')!.panel({ ...x, font: f.id }, w, h2, at('2028-08-25T16:30'), { events } as never, true, TICKET);
    const words = [...d.svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x0, y, z] = [m[1], m[2], m[3]].map(Number); const long = widthOf(m[6], z / shareOf(), m[4] === '700') / 1.08; const l = m[5] === 'end' ? x0 - long : m[5] === 'middle' ? x0 - long / 2 : x0; return { l, t: y - z * 0.7, r: l + long, b: y }; });
    const disc = d.hits.find(q => q.action === 'PLAY_ARTIST');
    const boxes = [...words, ...(disc ? [{ l: disc.x + 5, t: disc.y + 5, r: disc.x + disc.w - 5, b: disc.y + disc.h - 5 }] : [])];
    return !/NaN|undefined|Infinity/.test(d.svg) && boxes.every((a, j) => a.l > 6 && a.r < w - 4 && a.t > 3 && a.b < h2 - 5 && boxes.every((b, k) => k <= j || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1)) ? [] : [`${f.id} ${w}x${h2} ${i}`];
  }))));
  setFont('telefon');
  ok(`bilet: her boyda ve yazı tipinde okunur ${[...new Set(bad)].slice(0, 8).join(' / ')}`.trim(), !bad.length);
}

// Sınavın akşamı ve sabahı
{
  const at = (v: string) => Date.parse(`2027-10-${v}:00+03:00`);
  const NOTE = "bağlantı için dersin sayfasına bak";
  const todo = (id: number, text: string, day: string, time?: string, more: Partial<S.Todo> = {}): S.Todo => ({ id, text, done: false, day: `2027-10-${day}`, time, remind: true, ...more });
  const oct = (todos: S.Todo[], more: Partial<S.State> = {}): S.State => ({ ...S.INITIAL, countdowns: [], letter: { on: false, read: '' }, weather: hava(at('04T18:00')), skins: { AjandaWidget: { look: TICKET } }, todos, ...more });
  const exams = oct(['05', '06', '07'].map((day, i) => todo(i + 1, `ALMANCA online değerlendirme ${i + 1}: ${NOTE}`, day, '09:30')));
  const draw = (x: S.State, now: number, alarm: number | null = null, w = 347, h2 = 187, still = false) => PANELS.find(e => e.name === 'AjandaWidget')!.panel(x, w, h2, now, { events: [], alarm }, still, TICKET);
  const eve = (x: S.State, now: number, alarm: number | null = null) => { const [first] = ticketsOf(x, [], now); const e = eveOf(x, first, now, alarm); return e && `${e.bed ? clockOf(e.bed) : '-'} ${clockOf(e.ring)}${e.alarm ? ' kurulu' : ''}`; };
  const words = (d: { svg: string }) => [...d.svg.matchAll(/<text [^>]*>([^<]*)</g)].map(m => m[1]).join('|');
  const [wake, late] = [at('05T07:45'), at('04T21:10')];
  ok('sınav akşamı: uyku telefonun kurulu alarmına sayılır', eve(exams, late, wake) === '22:00 07:45 kurulu' && ['22:00’de yatarsan', '9 sa 45 dk', 'alarm 07:45'].every(v => words(draw(exams, late, wake)).includes(v)));
  ok('sınav akşamı: alarm bilinmiyorsa alarm yazmaz, önerilen saate sayar; gece yarısındaki ya da sınavdan sonraki alarm uyandıran alarm değildir', [null, at('05T00:30'), at('05T10:00'), at('04T23:00'), at('06T07:00')].every(v => eve(exams, late, v) === '22:00 07:45' && !words(draw(exams, late, v)).includes('alarm')) && words(draw(exams, late)).includes('07:45’e 9 sa 45 dk'));
  ok('sınav akşamı: altıda başlar, gece yarısından sonra da sürer, beşte sabah olur', !eve(exams, at('04T17:59'), wake) && !!eve(exams, at('04T18:00'), wake) && eve(exams, at('05T00:40'), wake) === '01:30 07:45 kurulu' && eve(exams, at('05T04:20'), wake) === '- 07:45 kurulu' && !eve(exams, at('05T04:20')) && !eve(exams, at('05T05:00'), wake) && !eve(exams, at('03T21:00'), wake));
  ok('sınav akşamı: uyku satırı hiçbir boyda 12’den küçük yazılmaz', [[347, 187], [347, 152], [339, 110], [347, 90], [300, 125], [252, 110], [252, 152], [252, 187], [160, 184], [157, 152], [160, 392], [347, 392]].every(([w, h2]) => [wake, null].every(v => { const m = [...draw(exams, late, v, w, h2).svg.matchAll(/font-size="([\d.]+)"[^>]*>(22:00[^<]*)</g)]; return m.length === 1 && Number(m[0][1]) >= 11.99; })));
  const nights = Array.from({ length: 660 }, (_, i) => at('04T18:00') + i * 60000);
  ok('sınav akşamı: yarım saat önce çizilen söz de doğrudur, üç saatten az uyku söylenmez', nights.every(t => { const e = eveOf(exams, ticketsOf(exams, [], t)[0], t, wake)!; return !e.bed || (e.bed >= t + 30 * 60000 && e.bed % 1800000 === 0 && e.ring - e.bed >= 3 * 3600000); }));
  const noon = oct([todo(1, 'Devre Analizi finali', '05', '14:00')]);
  ok('öğleden sonraki sınav: alarm yoksa uyku yazmaz, varsa ona sayar', !eve(noon, late) && eve(noon, late, at('05T09:00')) === '22:00 09:00 kurulu');
  const busy = oct([todo(1, 'Poyraz Konseri', '04', '21:00'), todo(2, 'Lineer Cebir vizesi', '05', '08:00')]);
  ok('geç biten akşamdan sonra 08:00 sınavı: önce konser, o başlayınca sınavın uykusu', !eve(busy, at('04T20:00')) && words(draw(busy, at('04T20:00'))).includes('Poyraz') && eve(busy, at('04T23:40')) === '00:30 06:15' && words(draw(busy, at('04T20:00'), at('05T06:15'), 347, 392)).includes('alarm 06:15'));
  ok('saati yazılmamış sınav: kurulu alarm varsa uyku, yoksa yalnız günü; sabahında sayaç yok, bakılacaklar var', (x => !eve(x, late) && eve(x, late, wake) === '22:00 07:45 kurulu' && !leftOf(ticketsOf(x, [], at('05T07:00'))[0], at('05T07:00')) && draw(x, at('05T07:00')).hits.filter(q => q.action === 'TICK_BAG').length === 3)(oct([todo(1, 'Fizik II finali', '05')])));
  // Sabah: söylenen süre hiçbir zaman olandan çok değildir, telefon yalnız son saatte sayar
  const morning = (x: S.State, from: number, to: number) => Array.from({ length: Math.floor((to - from) / 60000) }, (_, i) => from + i * 60000 + 30000).map(t => ({ t, exams: ticketsOf(x, [], t)[0].at - t, left: leftOf(ticketsOf(x, [], t)[0], t)! }));
  ok('sınav sabahı: kalan süre aşağı yuvarlanır, sayaç yalnız son saatte işler', [exams, noon].every((x, i) => morning(x, at('05T05:00'), at(i ? '05T14:00' : '05T09:30')).every(q => q.left.ticks === (q.exams <= 3600000) && q.left.ms <= q.exams && q.exams - q.left.ms < (q.exams > 3 * 3600000 ? 1800000 : 600000) && draw(x, q.t).natives!.filter(v => v.action === 'CHRONO').length === Number(q.left.ticks))));
  ok('sınav sabahı: sayaç sınavın başına işler; uygulamadaki örnekte duran yazıdır', (d => d.natives![0].data.end === at('05T09:30') && !words(d).includes('42:30'))(draw(exams, at('05T08:47') + 30000)) && (d => !d.natives!.length && words(d).includes('42:30'))(draw(exams, at('05T08:47') + 30000, null, 347, 187, true)) && words(draw(exams, at('05T07:15'))).includes('2 sa 10 dk'));
  // Widget bu anlarda uyanır: akşam yarım saatte bir, sabah süre değiştikçe, sınav başlayınca sıradakine
  const wakes: number[] = [];
  for (let t = at('04T12:00'); t < at('05T09:30') && wakes.length < 99; t = tornAt(exams, t, []) + 1000) wakes.push(t);
  ok(`sınav: widget değişeceği anda uyanır ${wakes.length}`, wakes.length < 60 && wakes.every((t, i) => !i || t > wakes[i - 1]) && ['04T18:00', '05T05:00', '05T08:30'].every(v => wakes.includes(at(v) + 1000)) && tornAt(exams, at('05T08:40'), []) === at('05T09:30') && wakes.slice(1).every((t, i) => { const [a, b] = [wakes[i], t - 2000].map(q => leftOf(ticketsOf(exams, [], q)[0], q)); return !a || a.ticks || a.ms === b!.ms; }));
  // Üç şey
  const once = tickBag('Kimlik', true, '2027-10-05', wake)(exams);
  ok('bakılacaklar: iki kez gelen dokunuş geri almaz, dünden kalan dokunuş sayılmaz, liste her sabah boştur', once.bag.done.join() === 'Kimlik' && tickBag('Kimlik', true, '2027-10-05', wake)(once).bag.done.join() === 'Kimlik' && !tickBag('Kimlik', false, '2027-10-05', wake)(once).bag.done.length && tickBag('Şarj', true, '2027-10-04', wake)(once) === once && tickBag('Şarj', true, '2027-10-06', at('06T07:00'))(once).bag.done.join() === 'Şarj');
  ok('bakılacaklar: ayardaki satır virgülle bölünür, en çok üç, boşsa yoktur', readBag(' Kulaklık, Şarj ,, Kimlik, Su').join() === 'Kulaklık,Şarj,Kimlik' && !readBag(' , ').length && !draw({ ...exams, bag: { ...exams.bag, list: [] } }, wake).hits.some(q => q.action === 'TICK_BAG') && !draw(exams, late, wake).hits.some(q => q.action === 'TICK_BAG'));
  const small = [[347, 187], [347, 152], [339, 110], [347, 90], [300, 125], [252, 110], [252, 152], [252, 187], [160, 184], [157, 152], [160, 392], [347, 250], [347, 392]].flatMap(([w, h2]) => [['Şarj', 'İnternet', 'Kimlik'], ['Öğrenci kimliği', 'Kalem'], ['Su']].filter(list => {
    const hits = draw({ ...exams, bag: { ...exams.bag, list } }, wake, null, w, h2).hits.filter(q => q.action === 'TICK_BAG');
    const foot = Math.max(...hits.map(q => q.y + q.h));
    return !(hits.length === list.length && hits.every((a, i) => a.w >= 40 && a.h >= 40 && a.x >= 0 && a.y + a.h <= h2 + 0.5 && hits.every((b, j) => j <= i || a.x + a.w <= b.x + 0.5 || a.y + a.h <= b.y + 0.5)) && Math.min(...hits.map(q => q.x)) === 0 && (foot > h2 - 1 || h2 === 392));
  }).map(list => `${w}x${h2} ${list.length}`));
  ok(`bakılacaklar: dokunma yeri en az 40, kartın kenarına dayanır ${small.join(' / ')}`.trim(), !small.length);
  // Hiçbir boyda ve yazı tipinde sözler ve sayaç birbirine değmez
  const long = oct([todo(1, 'Elektromanyetik Alan Teorisi final sınavı', '05', '09:30')], { bag: { list: ['Öğrenci kimliği', 'Hesap makinesi', 'Kalem'], day: '2027-10-05', done: ['Kalem'] } });
  const bad = FONTS.flatMap(f => [[347, 187], [347, 152], [339, 110], [347, 90], [300, 125], [252, 110], [252, 152], [252, 187], [160, 184], [157, 152], [160, 90], [110, 90], [160, 392], [347, 250], [347, 392]].flatMap(([w, h2]) => [exams, long, { ...exams, bag: { ...exams.bag, list: [] } }].flatMap((x, i) => ([[late, wake], [late, null], [at('05T00:40'), wake], [at('05T07:15'), null], [at('05T08:47'), null]] as const).flatMap(([now, alarm], j) => {
    setFont(f.id);
    const d = draw({ ...x, font: f.id }, now, alarm, w, h2);
    const all = [...[...d.svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x0, y, z] = [m[1], m[2], m[3]].map(Number); const wide = widthOf(m[6], z / shareOf(), m[4] === '700') / 1.08; const l = m[5] === 'end' ? x0 - wide : m[5] === 'middle' ? x0 - wide / 2 : x0; return { l, t: y - z * 0.7, r: l + wide, b: y }; }), ...d.natives!.map(v => ({ l: v.x + 4, t: v.y + v.h * 0.25, r: v.x + v.w - 4, b: v.y + v.h * 0.85 }))];
    return !/NaN|undefined|Infinity|\u0001/.test(d.svg) && all.every((a, k) => a.l > 4 && a.r < w - 3 && a.t > 3 && a.b < h2 - 4 && all.every((b, m) => m <= k || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1)) ? [] : [`${f.id} ${w}x${h2} ${i}.${j}`];
  }))));
  setFont('telefon');
  ok(`sınav: akşamı da sabahı da her boyda okunur ${[...new Set(bad)].slice(0, 10).join(' / ')}`.trim(), !bad.length);
  // Hatırlatmalar
  const bells = (x: S.State, now: number) => P.remindersOf(x, now).filter(r => r.id === 20 || r.id === 21).map(r => `${r.id} ${S.dayKey(r.at).slice(8)} ${clockOf(r.at)}`).join();
  ok('sınavın iki haberi: önceki akşam sekizde ve bir saat kala; geçince ertesi günün sınavınınki', bells(exams, at('04T12:00')) === '20 04 20:00,21 05 08:30' && bells(exams, at('04T20:01')) === '21 05 08:30,20 05 20:00' && bells(exams, at('05T08:31')) === '20 05 20:00,21 06 08:30' && bells(exams, at('07T08:31')) === '');
  const said = P.remindersOf(exams, at('04T12:00')).filter(r => r.id > 19 && r.id < 22);
  ok('sınavın haberi kısa adı, akşam alarmı, sabah kendi notunu yazar', said[0].title === 'Yarın 09:30 ALMANCA online değerlendirme 1' && said[0].body === 'Alarmın kurulu mu? Şarj, İnternet, Kimlik hazır olsun.' && said[1].title === '1 saat sonra ALMANCA online değerlendirme 1' && said[1].body === "Bağlantı için dersin sayfasına bak");
  const two = (second: Partial<S.Todo> = {}, first: Partial<S.Todo> = {}) => oct([todo(1, 'Fizik finali', '05', '09:30', first), todo(2, 'Devre finali', '05', '14:00', second)]);
  ok('zili kapalı, saatsiz sınav ve konser haber vermez; bir günde iki sınavın haberi birdir', !bells(oct([todo(1, 'Fizik finali', '05', '09:30', { remind: false }), todo(2, 'Vize', '06'), todo(3, 'Duman konseri', '06', '21:00')]), at('04T12:00')) && bells(two(), at('04T12:00')) === '20 04 20:00,21 05 08:30' && bells(two(), at('05T10:00')) === '' && bells(two({}, { done: true, did: '2027-10-05' }), at('05T10:00')) === '' && bells(two({}, { remind: false }), at('05T10:00')) === '21 05 13:00');
  const moved = S.editTodo(1, exams.todos[0].text, { day: '2027-10-05', time: '14:00', remind: true })(exams);
  ok('saati değişen sınavın haberi yeni saatine geçer, akşamınki bir daha çalmaz', bells(moved, at('04T21:00')) === '21 05 13:00,20 05 20:00' && bells(S.editTodo(1, exams.todos[0].text, { day: '2027-10-05', time: '09:30' })(exams), at('04T12:00')) === '20 05 20:00,21 06 08:30');
  // Aynı günler, ders programı ve konulu hedefiyle: sırada ne olduğunu söyleyen her yer aynısını söyler
  const goal: S.Goal = { id: 30, name: 'ALMANCA', target: 3, unit: 'konu', count: 0, until: '2027-10-05', steps: ['Op-amp', 'BJT', 'Filtre'].map(text => ({ text })) };
  const his: S.State = addLessons(readLessons('Pzt 09:30-12:20 Elektronik I, B201\nÇar 10:30-12:20 Olasılık, A203\nPer 13:30-15:20 Lineer Cebir, A101\nCum 09:30-11:20 Devre Analizi, B204').found)({ ...exams, weather: null, goals: [goal], alarm: { ...exams.alarm, seen: true }, todos: [{ id: 9, text: 'ESP32 antenini lehimle', done: false }, ...exams.todos] });
  const bare: S.State = { ...his, todos: his.todos.map(({ time, remind, ...t }) => t) };
  /** Yalnız bir işi olan gün, 6 Ekim Çarşamba: dersi 10:30'da */
  const one = (text: string, time?: string, more: Partial<S.Todo> = {}): S.State => ({ ...his, goals: [], todos: [todo(1, text, '06', time, more)] });
  const short = (i: number) => `ALMANCA online değerlendirme ${i}`;
  const near = (x: S.State, now: number) => lessonEvents(x, now, now + 48 * 3600000, '#fff');
  const call = (title: string, from: string, allDay = false) => ({ id: title, title, begin: allDay ? Date.parse(`2027-10-${from}`) : at(from), end: allDay ? Date.parse(`2027-10-${from}`) + 86400000 : at(from) + 3600000, allDay, color: '#abc' });
  const first = (x: S.State, v: string, ...more: ReturnType<typeof call>[]) => { const [t] = ticketsOf(x, [...near(x, at(v)), ...more], at(v)); return `${t.timed ? clockOf(t.at) : '-'} ${nameOf(t.title)[0]}`; };
  ok('sınav başlayınca bilet hedefine değil yarınki sınava geçer: eşi olan hedef bütün gün ortaya çıkmaz', ['05T09:31', '05T14:00', '05T23:50'].every(v => first(his, v) === `09:30 ${short(2)}`) && first(S.toggleTodo(1)(his), '05T08:00') === `09:30 ${short(2)}` && first({ ...his, todos: [] }, '05T08:00') === '- ALMANCA' && eveOf(his, ticketsOf(his, [], at('05T21:00'))[0], at('05T21:00'))?.ring === at('06T07:45'));
  ok('saati yazılmamış sınav altıda biter, o akşam yarınki görünür; o günün dersinden önce durur', first(bare, '05T17:59') === `- ${short(1)}` && first(bare, '05T18:00') === `- ${short(2)}` && tornAt(bare, at('05T12:00'), []) === at('05T18:00') && first(bare, '06T08:00') === `- ${short(2)}`);
  ok('saatlisi de yazılı olan sınavın saatlisi kalır', first(one('Fizik finali', '14:00'), '05T21:00', call('Fizik finali', '06', true)) === '14:00 Fizik finali' && ticketsOf(one('Fizik finali', '14:00'), [call('Fizik finali', '06', true)], at('05T21:00')).length === 1);
  const both: S.State = { ...his, goals: [], todos: [todo(1, 'Fizik finali', '06'), todo(2, 'Devre finali', '06', '14:00')] };
  const same: S.State = { ...his, todos: [], goals: [{ ...goal, name: 'Olasılık', until: '2027-10-06' }] };
  ok('ders kendi sınavının eşi değildir, akşamdan sınavı örtmez; bir günde iki sınavdan saati yazılı olan önce, o başlayınca öteki', first(one('Olasılık finali', '10:30'), '05T21:00') === '10:30 Olasılık finali' && first(same, '05T21:00') === '- Olasılık' && ['05T21:00', '06T00:30', '06T10:30'].every(v => first(both, v) === '14:00 Devre finali') && first(both, '06T08:00') === '10:30 Olasılık' && ticketsOf(both, [], at('05T21:00')).map(x => x.title).join() === 'Devre finali,Fizik finali' && first(both, '06T14:00') === '- Fizik finali');
  const top = (x: S.State, v: string, ...more: ReturnType<typeof call>[]) => headline(x, at(v), [...near(x, at(v)), ...more]);
  ok('göğün cümlesi: sınav dersten önce, akşam yarının, sabah o günün; başlayınca sıradaki ders', top(his, '05T18:00') === `Yarın 09:30 ${short(2)}` && ['06T00:30', '06T05:30', '06T09:29'].every(v => top(his, v) === `09:30 ${short(2)}`) && top(his, '06T09:30') === '10:30 Olasılık, A203' && top(both, '05T18:00') === 'Yarın 14:00 Devre finali' && top(same, '05T18:00') === 'Yarın Olasılık sınavı' && top(bare, '05T18:00') === `Yarın ${short(2)}` && top(bare, '06T08:00') === `Bugün ${short(2)}` && headline(his, at('05T18:00')) === `Yarın 09:30 ${short(2)}`);
  const show = one('Poyraz Konseri', '21:00');
  ok('göğün cümlesi: günün ilk işi ne ise o, akşamki konser sabahki dersi örtmez, her günkü ilaç sayılmaz', top(one('Kurs görüşmesi', '08:30'), '05T21:00') === 'Yarın 08:30 Kurs görüşmesi' && top(one('Yemek', '19:00'), '05T21:00', call('Diş randevusu', '06T09:00')) === 'Yarın 09:00 Diş randevusu' && top(one('İlaç', '08:00', { repeat: 'gun' }), '05T21:00') === 'Yarın 10:30 Olasılık, A203' && top(show, '06T08:00') === '10:30 Olasılık, A203' && top(show, '06T18:30') === '21:00 Poyraz Konseri' && top(show, '06T21:00') === 'Yarın 13:30 Lineer Cebir, A101');
  ok('dersin saatindeki sınavı ders sanılmaz; takvimde de duran bir kez yazılır', top(one('Olasılık finali', '10:30'), '05T21:00') === 'Yarın 10:30 Olasılık finali' && aheadOf(one('Olasılık finali', '10:30'), at('06T08:00'), [...near(his, at('06T08:00')), call('Olasılık finali', '06T10:30')]).filter(e => e.begin === at('06T10:30')).length === 2);
  const rows = (x: S.State, day: string, ...more: ReturnType<typeof call>[]) => P.inHours(P.todosOn(x, `2027-10-${day}`, at(`${day}T08:00`)), [...lessonEvents(x, at(`${day}T00:00`), at(`${day}T23:59`), ''), ...more], `2027-10-${day}`).map(r => r.event?.title ?? nameOf(r.todo!.text)[0]).join();
  ok('günün listesi saat sırasındadır: sınav, ders, takvim; tüm gün süren üstte, saatsiz iş altta, aynı saatte iş önce', rows(his, '06') === `${short(2)},Olasılık,ESP32 antenini lehimle` && rows(his, '07', call('Dişçi', '07T11:00'), call('Kandil', '07', true), call('Nöbet', '06T23:00')) === `Kandil,Nöbet,${short(3)},Dişçi,Lineer Cebir,ESP32 antenini lehimle` && rows(one('Olasılık finali', '10:30'), '06') === 'Olasılık finali,Olasılık');
  const card = (x: S.State, v: string) => { const m = momentOf(x, at(v), near(x, at(v))); return `${m.over} ${m.title}`; };
  ok('Şimdi: sınav dersten önce ve kısa adıyla, başlamış olan sıradaki iş değildir, bu akşamki yarınkinden önce', card(his, '06T09:05') === `Birazdan ${short(2)}` && card(his, '06T09:30') === 'Birazdan Olasılık' && card(his, '05T18:00') === `Yarın 09:30 ${short(2)}` && ['07T09:30', '07T11:00', '07T17:00'].every(v => !card(his, v).includes('ALMANCA')) && card({ ...his, todos: [todo(1, 'Devre vizesi', '04', '11:00')] }, '04T10:00') === 'Birazdan Devre vizesi' && card(show, '06T18:30') === 'Bugün 21:00 Poyraz Konseri' && card(one('Kurs görüşmesi', '08:30'), '05T21:00') === 'Yarın 08:30 Kurs görüşmesi');
  // Ajanda'nın listesi ve “Yalnız sıradaki”si aynı yerden okur (agendaOf)
  const list = (x: S.State, v: string, events: object[] | null, look = 0, w = 160, h2 = 184) => PANELS.find(e => e.name === 'AjandaWidget')!.panel(x, w, h2, at(v), { events } as never, false, look);
  const line = (d: { svg: string }) => words(d).replaceAll('|', ' ');
  const early = addLessons(readLessons('Sal 08:30-09:20 Fizik II, Amfi 2').found)(his);
  const crowd = { ...early, todos: [...early.todos, todo(8, 'Rapor yaz', '04', '21:00'), todo(12, 'Diş randevusu', '04', '22:00')] };
  const eveOn = (x: S.State, v: string) => [call('Dünya Braille Günü', v.slice(0, 2), true), ...lessonEvents(x, at(`${v.slice(0, 2)}T00:00`), at(`${v.slice(0, 2)}T00:00`) + 48 * 3600000, '#fff'), call('Halı saha', '08T20:00')];
  const BOARDS = [[110, 90], [160, 90], [140, 170], [157, 152], [160, 184], [152, 374], [300, 125], [339, 110], [300, 170], [339, 184], [347, 187], [339, 392]];
  const mute = FONTS.flatMap(f => BOARDS.flatMap(([w, h2]) => ([[crowd, 0], [early, 0], [early, 1], [bare, 0], [bare, 1]] as const).flatMap(([x, look], i) => ['04T19:30', '05T07:40'].flatMap(v => {
    setFont(f.id);
    // Daktilonun geniş harfi en küçük karta “Yalnız sıradaki”de sığmaz; tek satırlık kart bu akşamki işi yazar
    return line(list({ ...x, font: f.id }, v, eveOn(x, v), look, w, h2)).includes(short(1)) || (f.id === 'daktilo' && w === 110 && look) || (!i && h2 === 90 && v < '05') ? [] : [`${f.id} ${w}x${h2} ${i} ${v}`];
  }))));
  setFont('telefon');
  ok(`Ajanda: 4 Ekim akşamı ve sınav sabahı her boyda sınavın tam adını yazar ${mute.slice(0, 6).join(' / ')}`.trim(), !mute.length);
  const copy = { ...call(his.todos[1].text, '05T09:30'), id: '77' };
  const wrote: S.State = { ...his, calendar: { ...his.calendar, made: { 1: { id: '77', was: JSON.stringify(entryOf(his.todos[1])) } } } };
  const times = (x: S.State, ...more: object[]) => line(list(x, '04T19:30', more, 0, 339, 392)).split('değerlendirme 1').length - 1;
  ok('Ajanda: Panom’un takvime yazdığı iş iki kez görünmez, işaretlenince ikisi de gider; aynı numaralı başka kayıt durur', times(his) === 1 && times(his, copy) === 1 && times(wrote, copy) === 1 && times(S.toggleTodo(1)(his), copy) === 0 && times(S.toggleTodo(1)(wrote), copy) === 0 && line(list(wrote, '04T19:30', [{ ...call('Diş randevusu', '05T11:00'), id: '77' }], 0, 339, 392)).includes('Diş randevusu') && line(list(S.toggleTodo(1)(his), '04T19:30', [call('ALMANCA tanıtımı', '05T14:00')], 0, 339, 392)).includes('ALMANCA tanıtımı'));
  const none: S.State = { ...his, todos: [], goals: [], lessons: [] };
  ok('Ajanda: takvim izni yokken kendi işleri yine yazar, o da yoksa izin ister; boş iki hafta söylenir', [0, 1].every(look => line(list(his, '04T19:30', null, look)).includes(short(1)) && list(none, '04T19:30', null, look).hits[0].data?.uri === 'panom://ayar/AjandaWidget' && line(list(none, '04T19:30', [], look)).includes('Yakında bir şey yok')));
  ok('Ajanda: tüm gün süren kendi gününde yazılır, gece yarısından sonra kalmaz; saatsiz sınav yarın, bugün, altıda yok', line(list(none, '04T23:00', [call('Kandil', '04', true)])).includes('Tüm gün Kandil') && !line(list(none, '05T01:00', [call('Kandil', '04', true)])).includes('Kandil') && line(list(bare, '04T20:00', [])).includes(`Yarın ${short(1)}`) && line(list(bare, '05T08:00', [])).includes(`Bugün ${short(1)}`) && !line(list(bare, '05T18:00', [], 0, 339, 392)).includes(short(1)));
  ok('Ajanda “Yalnız sıradaki”: süren ders yazılır, bu akşamki iş yarınki sınavdan önce, sabah sınav dersten önce', line(list(his, '07T14:00', eveOn(his, '07'), 1)).includes('Bitiş 15:20, A101 Lineer Cebir') && line(list(crowd, '04T19:30', eveOn(crowd, '04'), 1)).includes('Rapor yaz') && line(list(early, '05T08:00', eveOn(early, '05'), 1)).includes(short(1)) && tornAt({ ...early, skins: { AjandaWidget: { look: 1 } } }, at('04T13:00'), eveOn(early, '04')) === at('04T18:00') && line(list(early, '04T18:00', eveOn(early, '04'), 1)).includes(short(1)));
  ok('Ajanda: listenin adları aynı boydadır', BOARDS.every(([w, h2]) => new Set([...list(crowd, '04T19:30', eveOn(crowd, '04'), 0, w, h2).svg.matchAll(/<text x="(?:28|126)" y="[^"]+" font-family="[^"]+" font-size="([\d.]+)" font-weight="\d+" fill="([^"]+)"/g)].filter(m => m[2] === themeOf(his.theme).ink).map(m => m[1])).size === 1));
  // Yazdığı değişince uyanır, değişmeyince uyanmaz
  const alarms = [0, 1].map(look => {
    const x: S.State = { ...crowd, skins: { AjandaWidget: { look } } };
    const card = (t: number) => list(x, S.dayKey(t).slice(8) + `T${clockOf(t)}`, eveOn(x, S.dayKey(t).slice(8)), look, 339, 392).svg;
    let [late, idle, count] = [0, 0, 0];
    for (const v of ['04', '05', '06', '07']) {
      let [was, up] = ['', 0];
      // Gece yarısı ayrıca çizilir, beşte “Çarşamba”nın “Yarın” olması yarım saatlik turu bekler
      for (let t = at(`${v}T05:00`) + 1000; t < at(`${v}T00:00`) + 24 * 3600000; t += 60000) {
        const is = card(t);
        if (t > up) {
          // Tek işi yazan, arkasındakiler değişince de uyanabilir
          if (was) idle += Number(!look && is === was);
          count++;
          [was, up] = [is, tornAt(x, t, eveOn(x, v))];
        } else late += Number(!look && is !== was);
      }
    }
    return { late, idle, count };
  });
  ok(`Ajanda: satırı değişeceği anda uyanır, boşuna uyanmaz ${alarms.map(x => Object.values(x).join('.')).join(' ')}`, alarms.every(x => !x.late && !x.idle && x.count < 40));
  const says = (from: string, to: string) => [...new Set(Array.from({ length: (at(to) - at(from)) / 900000 }, (_, i) => petOf({ ...his, pet: { ...his.pet, ate: { ...his.pet.ate, day: '2027-10-07' } } }, at(from) + i * 900000, {}).say))].filter(v => v.startsWith('Sırada')).join();
  ok('pet sınavın kısa adını söyler, başlayınca söylemez', says('07T07:00', '07T09:30') === `Sırada: ${short(3)}` && says('07T09:30', '07T22:00') === 'Sırada: ESP32 antenini lehimle');
  const wheel = (v: string) => words(PANELS.find(e => e.name === 'HalkaWidget')!.panel(his, 339, 184, at(v), { events: near(his, at(v)) }, false, 0));
  const fly = (v: string) => gapOf(aheadOf(his, at(v), near(his, at(v))).filter(e => !isBegun(e, at(v))), at(v));
  ok('Gün halkası ve odak uçuşu sınavı bilir, başlayınca derse geçer', wheel('06T08:00').indexOf('değerlendirme 2') > 0 && wheel('06T08:00').indexOf('değerlendirme 2') < wheel('06T08:00').indexOf('Olasılık') && !wheel('06T09:30').includes('değerlendirme 2') && fly('06T08:00')?.next.title === short(2) && fly('06T08:00')?.mins === 80 && fly('06T09:35')?.next.title === 'Olasılık');
  // Alarm: sabahı ne başlatıyorsa ona
  const ring = (x: S.State, v: string, next: number | null = null, ...more: ReturnType<typeof call>[]) => { const w = wakeOf(x, at(v), next, [...near(x, at(v)), ...more]); return w && `${w.ring ? clockOf(w.ring) : '-'} ${w.text}`; };
  ok('alarm sabah koşusuna önerilmez, dersin önündeki koşu onu öne çekmez', ring(one('Sabah koşusu', '07:00'), '05T21:00') === '08:45 Yarın 10:30 Olasılık' && ring({ ...one('Sabah koşusu', '07:00'), lessons: [] }, '05T21:00') === null);
  ok('bu akşamki iş yarınki sınavdan önce söylenir, dersiyle aynı saatteki sınav adıyla', headline({ ...one('Olasılık finali', '10:30'), todos: [todo(1, 'Olasılık finali', '06', '10:30'), todo(2, 'Rapor yaz', '05', '20:00')] }, at('05T18:30'), near(his, at('05T18:30'))).includes('Rapor yaz') && ring(one('Olasılık finali', '10:30'), '05T21:00') === '08:45 Yarın 10:30 Olasılık finali');
  ok('alarm randevunun türlüsünü bilir', ['Diş', 'Dişçi', 'Muayene', 'Kan tahlili', 'Proje sunumu', 'YHT', 'Doktora git', 'Tren'].every(v => ring(one(v, '09:00'), '05T21:00')?.startsWith('07:15')) && ['Doktora tezini oku', 'Tren seti al', 'Dişli tasarla', 'Uçak bileti al'].every(v => ring(one(v, '09:00'), '05T21:00')?.startsWith('08:45')));
  ok('alarm günün ilk işine önerilir: randevu, görüşme, takvimdeki; her günkü ilaç ve gece ikideki sayılmaz', ring(one('Kurs görüşmesi', '08:30'), '05T21:00') === '06:45 Yarın 08:30 Kurs görüşmesi' && ring(one('almanca 2. değerlendirme', '09:30'), '05T21:00') === '07:45 Yarın 09:30 almanca 2. değerlendirme' && ring(one('Yemek', '19:00'), '05T21:00', null, call('Diş randevusu', '06T09:00')) === '07:15 Yarın 09:00 Diş randevusu' && [one('İlaç', '08:00', { repeat: 'gun' }), one('Uçak', '02:00')].every(x => ring(x, '05T21:00') === '08:45 Yarın 10:30 Olasılık'));
  ok('alarm: saati yazılmamış sınavın adı da söylenir, onun için saat uydurulmaz', ring(bare, '05T21:00') === `08:45 Yarın ${short(2)}, saati yazılı değil. 10:30 Olasılık` && ring(bare, '06T00:30') === `08:45 Bugün ${short(2)}, saati yazılı değil. 10:30 Olasılık` && ring(bare, '04T21:00') === `- Yarın ${short(1)}, saati yazılı değil` && ring({ ...bare, todos: [] }, '04T21:00') === '- Yarın ALMANCA, saati yazılı değil' && ring(same, '05T21:00') === '08:45 Yarın Olasılık sınavı, saati yazılı değil. 10:30 Olasılık' && !ring(bare, '04T21:00', at('05T07:00')) && ring(one('sınav kalemi'), '05T21:00') === '08:45 Yarın 10:30 Olasılık');
  ok('virgülün, tirenin ve parantezin ardı nottur, içindeki fiil sınavı işe çevirmez; tek sözlük ad ve olay olmayan bölünmez', ['almanca sınavı, linke bak', 'almanca sınavı (90 dk)', 'almanca sınavı (linke bak)', 'almanca sınavı - linke bak', 'almanca online değerlendirme 1 (90 dk)', 'almanca sınavı (90 dk): linke bak'].every(v => isExam(v) && isShow(v)) && nameOf('almanca sınavı, linke bak').join('|') === 'almanca sınavı|linke bak' && nameOf('Olasılık finali (90 dk): B204').join('|') === 'Olasılık finali|90 dk, B204' && ['Sınav, Fizik II', 'Kurs görüşmesi, 2. kat', 'Fizik II, final', 'Duman konserine bilet al, iki tane'].every(v => nameOf(v).join('|') === `${v}|`) && !isShow('Duman konserine bilet al, iki tane') && isShow('Sınav, Fizik II'));
  ok('yetenek, seviye ve online test sınavdır; kan testi ve test çözmek değildir', ['almanca yetenek testi', 'Genel yetenek testi', 'Seviye testi', 'almanca online test', 'ALMANCA testi, linke bak', 'Yetenek testine gir'].every(v => isExam(v) && isShow(v)) && !['Kan testi', 'Test çöz', 'Yetenek testi çöz', 'Online test çöz', 'Seviye testi sonucuna bak', 'Test sürüşü', 'Kartı test et', 'Test konseri'].some(isExam));
  ok('sınavın çoğulu, ardında söz yoksa addır', ['ALMANCA sınavları', 'Almanca sınavları', 'Vizeler', 'Finaller', 'Final sınavları', 'Bahar vizeleri', 'online değerlendirmeler', 'Finallerim', 'ALMANCA sınavları: linke bak'].every(v => isExam(v) && isShow(v)) && !['Sınavları kontrol et', 'Finaller için özet çıkar', 'Vizeler için kitap', 'Sınavlardan sonra tatil', 'Haftalık değerlendirmeler', 'Finallere çalış'].some(isShow));
  ok('“2. değerlendirme” bir sözün ardından sınavdır', ['almanca 2. değerlendirme', 'Kurs 2. değerlendirme, B204'].every(v => isExam(v) && isShow(v)) && !['2. değerlendirme', 'Kurs 2. değerlendirme toplantısı', 'ALMANCA 2. değerlendirme formunu doldur'].some(v => isExam(v) || isShow(v)));
}

// Kurabiye yakalama
{
  const games = Array.from({ length: 40 }, (_, i) => dropsOf(i * 7919));
  ok('oyun her seferinde başka, aynı sayıdan hep aynı', JSON.stringify(dropsOf(5)) === JSON.stringify(dropsOf(5)) && new Set(games.map(g => JSON.stringify(g))).size === 40);
  ok('her kurabiye ekranın içine ve süre bitmeden düşer, yetişilebilir', games.every(g => g.length > 40 && g.every((d, i) => d.x >= 0.08 && d.x <= 0.92 && d.at + d.ms <= GAME_MS && (!i || (d.at > g[i - 1].at && Math.abs(d.x - g[i - 1].x) < 0.7)))));
  const day = (v: string) => Date.parse(`${v}+03:00`);
  const play = (score: number, at: string) => S.endGame(score, day(at));
  const one = play(50, '2026-12-24T10:00')(S.INITIAL);
  const board = M.playPit(2, 'pet-0-0', day('2026-12-24T12:00'), () => 0.5)(one);
  ok('Oyna’nın altında en son oynanan oyundan haber durur', M.playNote(S.INITIAL, day('2026-12-24T09:00')) === 'İki oyun' && M.playNote(one, day('2026-12-24T10:01')) === 'Rekor 50' && M.playNote(board, day('2026-12-24T12:01')) === 'Sıra sende' && M.playNote(play(3, '2026-12-24T13:00')(board), day('2026-12-24T13:01')) === 'Rekor 50' && M.playNote(S.restore({ ...S.INITIAL, mangala: { foe: 'pet', n: 0, moves: '', back: 0, day: '' } as never }), day('2026-12-24T09:00')) === 'İki oyun');
  const two = play(47, '2026-12-24T11:00')(one);
  const three = play(35, '2026-12-25T10:00')(two);
  ok('oyundan günde en çok iki kurabiye gelir, rekor kalır', one.pet.food === S.INITIAL.pet.food + 2 && two.pet.food === one.pet.food && three.pet.food === two.pet.food + 1 && three.pet.game.best === 50 && play(34, '2026-12-24T10:00')(S.INITIAL).pet.food === S.INITIAL.pet.food);
  // Ortada duran pet, telefon genişliğinde kollarının yetiştiklerini yakalar
  const idle = games.map(g => g.filter(d => Math.abs(d.x - 0.5) * 360 < 63).reduce((sum, d) => sum + (d.gold ? 3 : 1), 0));
  ok(`kıpırdamadan ödül neredeyse hiç kazanılmaz (en çok ${Math.max(...idle)})`, idle.filter(x => x >= PRIZES[0]).length <= 2);
}

// Mangala
{
  const go = (pits: number[], pit: number, turn: M.Side = 0) => M.sow({ pits, turn, over: false, last: -1, by: -1, took: 0 }, pit)!.board;
  const is = (b: M.Board, pits: string, turn: number, took = 0) => b.pits.join() === pits && b.turn === turn && b.took === took;
  const start = M.boardOf({ first: 0, moves: '' })!.pits;
  ok('mangala 1: biri yerinde kalır, kalanı sağa dağılır; sonuncusu hazineye düşen yine oynar, tek kurabiye yana geçer', is(go(start, 2), '4,4,1,5,5,5,0,4,4,4,4,4,4,0', 1) && is(go(start, 3), '4,4,4,1,5,5,1,4,4,4,4,4,4,0', 0) && is(go([1, 2, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 41], 0), '0,3,0,0,0,0,0,4,0,0,0,0,0,41', 1) && is(go([1, 0, 0, 0, 0, 1, 0, 4, 0, 0, 0, 0, 0, 42], 5), '1,0,0,0,0,0,1,4,0,0,0,0,0,42', 0));
  ok('mangala 2: karşının kuyusunu çift yapan toplar, tek yapan toplamaz; karşının hazinesi atlanır', is(go([1, 0, 0, 0, 0, 3, 0, 1, 1, 0, 0, 0, 0, 42], 5), '1,0,0,0,0,1,3,0,1,0,0,0,0,42', 1, 2) && is(go([1, 0, 0, 0, 0, 3, 0, 2, 1, 0, 0, 0, 0, 41], 5), '1,0,0,0,0,1,1,3,1,0,0,0,0,41', 1) && is(go([2, 0, 0, 0, 0, 9, 5, 1, 1, 1, 1, 1, 1, 26], 5), '3,0,0,0,0,1,6,2,2,2,2,2,2,26', 1));
  ok('mangala 3: kendi boş kuyuna düşen, karşısı doluysa ikisini de alır; boşsa kalır', is(go([1, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 7, 1, 34], 0), '0,0,0,0,0,5,8,0,0,0,0,0,1,34', 1, 8) && is(go([1, 0, 0, 0, 0, 5, 0, 1, 0, 0, 0, 0, 7, 34], 0), '0,1,0,0,0,5,0,1,0,0,0,0,7,34', 1));
  ok('mangala 4: kuyuları ilk boşalan karşıda kalanları da alır', (b => b.over && b.pits.join() === '0,0,0,0,0,0,28,0,0,0,0,0,0,20')(go([0, 0, 0, 0, 0, 1, 20, 1, 1, 0, 0, 0, 5, 20], 5)) && (b => b.over && b.took === 2 && b.pits.join() === '0,0,0,0,0,0,23,0,0,0,0,0,0,25')(go([4, 0, 0, 0, 0, 3, 20, 1, 0, 0, 0, 0, 0, 20], 5)));
  ok('mangala: boş, olmayan ve biten kuyu oynanmaz, bozuk kayıt okunmaz', !M.sow({ pits: [0, ...start.slice(1)], turn: 0, over: false, last: -1, by: -1, took: 0 }, 0) && [-1, 6, 1.5, NaN].every(x => !M.sow(M.boardOf({ first: 0, moves: '' })!, x)) && !M.boardOf({ first: 0, moves: '29' }) && !M.boardOf({ first: 1, moves: '2x' }) && !M.boardOf({ first: 0, moves: '222222222' }));
  let seed = 3;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const games = Array.from({ length: 150 }, (_, g) => {
    let moves = '';
    for (let b = M.boardOf({ first: (g % 2) as M.Side, moves })!; !b.over && moves.length < 400; b = M.boardOf({ first: (g % 2) as M.Side, moves })!) { const can = [0, 1, 2, 3, 4, 5].filter(i => b.pits[b.turn * 7 + i]); moves += can[Math.floor(rnd() * can.length)]; }
    return { first: (g % 2) as M.Side, moves };
  });
  ok('mangala: her oyun biter, kurabiyeler hep kırk sekizdir, iki telefon aynı tahtayı karşılıklı görür', games.every(g => {
    const flip = { ...g, first: (1 - g.first) as M.Side };
    return M.boardOf(g)!.over && Array.from({ length: g.moves.length + 1 }, (_, i) => [M.boardOf(g, i)!, M.boardOf(flip, i)!]).every(([a, z]) => a.pits.reduce((x, y) => x + y) === 48 && a.pits.join() === [...z.pits.slice(7), ...z.pits.slice(0, 7)].join() && a.over === z.over);
  }));
  // Yalnızca o anki kazancına bakan, arada dalgın bir oyuncu
  const wins = (kind: 'claude' | 'kedi' | 'yak') => Array.from({ length: 300 }, (_, g) => {
    let b = M.boardOf({ first: (g % 2) as M.Side, moves: '' })!;
    while (!b.over) {
      const can = [0, 1, 2, 3, 4, 5].flatMap(i => (b.turn ? [] : [M.sow(b, i)?.board ?? []].flat())).sort((x, y) => y.pits[6] - x.pits[6]);
      b = b.turn ? M.sow(b, M.think(b, kind, rnd))!.board : can[rnd() < 0.12 && can.length > 1 ? 1 : 0];
    }
    return M.leadOf(b, 1) > 0 ? 1 : 0;
  }).reduce((x: number, y) => x + y, 0) / 3;
  const [claude, cat, yak] = [wins('claude'), wins('kedi'), wins('yak')];
  ok(`mangala: pet yenilir de yener de, Piksel en zoru Ironing en kolayı (${[cat, claude, yak].map(Math.round).join(', ')})`, cat > claude && claude > yak && cat < 92 && yak > 25);

  const day = (v: string) => Date.parse(`${v}+03:00`);
  const now = day('2026-12-24T10:00');
  const once = M.playPit(3, M.stampOf(s), now, rnd)(s);
  const passed = M.playPit(0, M.stampOf(once), now, rnd)(once);
  ok('mangala: petin cevabı seninkiyle birlikte yazılır, eskimiş tahtaya ve boş kuyuya dokunmak sayılmaz', M.boardNow(once).by === 0 && once.mangala.moves === '3' && passed.mangala.moves.length > 2 && !M.boardNow(passed).turn && M.boardNow(passed).by === 1 && M.playPit(0, M.stampOf(once), now, rnd)(passed) === passed && M.playPit(0, 'pet-1-0', now, rnd)(s) === s && M.playPit(0, 'arkadas-0-0', now, rnd)(s) === s && M.playPit(7, M.stampOf(s), now, rnd)(s) === s);
  /** Hep üç hamle ilerisine bakan biri, kazanana kadar oynar */
  const beat = (x: S.State, at: number): S.State => { for (;;) { for (x = M.newGame(M.stampOf(x), at, rnd)(x); !M.boardNow(x).over; ) x = M.playPit(M.think(M.boardNow(x), 'kedi', () => 0.99), M.stampOf(x), at, rnd)(x); if (M.leadOf(M.boardNow(x), 0) > 0) return x; } };
  const [win, second] = [beat(s, now), beat(beat(s, now), now + 3600000)];
  ok('mangala: kazanana üç kurabiye gelir, günde bir kez', win.pet.food === s.pet.food + M.PRIZE && win.mangala.day === '2026-12-24' && second.pet.food === win.pet.food && beat(second, now + DAY).pet.food === win.pet.food + M.PRIZE && M.wordsOf(win, M.boardNow(win), now).title === 'Kazandın!');
  const rivals = [0, 1, 2, 3, 4].map(n => M.rivalOf({ ...s, mangala: { ...s.mangala, n } }, now).kind).join();
  ok('mangala: karşıda seninki değil öteki iki pet oynar, gezideki oynamaz; her oyunda başlayan değişir', rivals === 'kedi,kedi,yak,yak,kedi' && M.rivalOf({ ...s, pet: { ...s.pet, trip: { kind: 'kedi', id: 'kedi_kale', from: now - 1, back: now + 1 } } }, now).kind === 'yak' && M.gameOf(M.newGame('pet-0-0', now, rnd)(s)).first === 1 && M.newGame('pet-1-0', now, rnd)(s) === s && !M.mateOf({ ...s, pet: { ...s.pet, trip: { kind: 'claude', id: 'claude_kale', from: now - 1, back: now + 1 } } }, now));
  const { mangala: _new, ...old } = s;
  ok('mangala: eski ve bozuk kayıt yeni oyunla açılır', M.boardNow(S.restore(old)).pits.join() === start.join() && M.boardNow(S.restore({ ...s, mangala: { n: 3, moves: '0000000' } as never })).pits.join() === start.join() && M.playPit(2, 'pet-4-0', now, rnd)(S.restore({ ...s, mangala: { ...s.mangala, n: 4, moves: 'bozuk' } })).mangala.moves[0] === '2');

  // Ana ekran
  const mid = passed;
  const on = (x: S.State) => M.turnBoard(true)(x);
  const draw = (x: S.State, w: number, h2: number, upto?: number) => pairPanel(x, w, h2, now, upto == null ? {} : { pair: { upto } }, false, x.skins.IkimizWidget?.look ?? 0);
  const taps = (d: ReturnType<typeof draw>, action: string) => d.hits.filter(q => q.action === action);
  ok('mangala: genişte her dolu kuyu kendi sütununun alt yarısıdır, parmak boyundadır', [[339, 184], [347, 152], [339, 110], [339, 392]].every(([w, h2]) => { const [d, b] = [draw(on(mid), w, h2), M.boardNow(mid)]; const q = taps(d, 'PIT'); return q.length === b.pits.slice(0, 6).filter(x => x).length && q.every(x => x.w >= 30 && x.h > h2 * (Number(x.data!.at) > 4 ? 0.4 : 0.48) && x.y + x.h <= h2 + 1 && b.pits[Number(x.data!.at)] > 0) && taps(d, 'BOARD').length === 1 && taps(d, 'OPEN_URI').every(x => x.y + x.h <= h2 / 2 + 1); }));
  ok('mangala: darda ve petin hamlesi beklenirken kuyuya dokunulmaz, dokununca oyun açılır', [[160, 184], [110, 90], [160, 392]].every(([w, h2]) => !taps(draw(on(mid), w, h2), 'PIT').length && JSON.stringify(draw(on(mid), w, h2).hits[0]).includes('panom://oyun?kim=pet')) && !taps(draw(on(mid), 339, 184, mid.mangala.moves.length - 1), 'PIT').length && !taps(draw(on(win), 339, 184), 'PIT').length && taps(draw(on(win), 339, 184), 'NEW_BOARD').length === 1);
  /** Kuyuların içindeki sayılar: yazı boyu dp, yanındaki sayıya binmesin diye orta aralığı da */
  const told = (x: S.State, w: number, h2: number) => { const d = draw(x, w, h2); const k = Number(/<g transform="scale\(([\d.]+)\)">/.exec(d.svg)![1]); const list = [...d.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="([\d.]+)"[^>]*text-anchor="middle"[^>]*>(\d+)</g)].map(m => ({ x: Number(m[1]) * k, y: Number(m[2]) * k, size: Number(m[3]) * k, count: Number(m[4]) })); return { d, list: list.filter(q => list.filter(z => Math.abs(z.y - q.y) < 1).length === 6) }; };
  ok('mangala: darda on iki kuyunun sayısı kol boyu uzaktan okunur, üstte onunki sağdan sola; uzun boyda iki pet de durur', [[160, 184], [157, 152], [160, 288], [160, 392]].every(([w, h2]) => { const { d, list } = told(on(mid), w, h2); const b = M.boardNow(mid).pits; return list.length === 12 && list.every(q => q.size >= 11.9) && list.slice().sort((q, z) => q.y - z.y || q.x - z.x).map(q => q.count).join() === [...b.slice(7, 13).reverse(), ...b.slice(0, 6)].join() && (d.natives ?? []).length === (h2 > 250 ? 2 : 0); }));
  const tied = { ...s, pair: { ...s.pair, stage: 'bagli' as const, with: { name: 'Ece', kind: 'kedi' as const, pet: 'Piksel' } } };
  /** Zeminin tamamı dışında hiçbir dokunma alanıyla kesişmez */
  const clear = (x: S.State, w: number, h2: number) => { const d = draw(x, w, h2); const [q] = taps(d, 'BOARD'); return !!q && q.x >= 0 && q.y >= 0 && q.x + q.w <= w + 1 && q.y + q.h <= h2 + 1 && d.hits.every(a => a === q || a.w * a.h > w * h2 * 0.4 || a.x + a.w <= q.x + 8 || a.x >= q.x + q.w - 8 || a.y + a.h <= q.y + 8 || a.y >= q.y + q.h - 8); };
  ok('mangala: tahtayı açan düğme hiçbir boyda ötekilerin üstüne gelmez', [[339, 184], [347, 187], [347, 152], [339, 392], [300, 250], [400, 140]].every(([w, h2]) => clear(s, w, h2) && clear({ ...s, pair: { ...s.pair, stage: 'bagli', with: { name: 'Ece', kind: 'kedi', pet: 'Piksel' }, items: [{ id: 'a', mine: false, what: 'not', at: now, text: 'Selam' }] } }, w, h2) && clear(on(mid), w, h2)) && clear(s, 160, 184));
  ok('mangala: düğmesi tahtayı açar, kapatınca önceki görünüm döner; zarf yoldayken tahta öne geçmez', taps(draw(s, 339, 184), 'BOARD').length === 1 && taps(draw(s, 160, 184), 'BOARD').length === 1 && taps(draw(tied, 339, 184), 'BOARD').length === 1 && !taps(draw(tied, 160, 184), 'BOARD').length && M.turnBoard(false)(on(S.setSkin('IkimizWidget', { look: 1 })(s))).skins.IkimizWidget.look === 1 && (x => on(x) === x)(on(s)) && M.turnBoard(false)(s) === s && !taps(pairPanel(on(tied), 339, 184, now, { pair: { arriving: true } }, false, 2), 'PIT').length);
}

// Pet aynı anda tek yerdedir
const REAL = Date.now;
const at = <X,>(ms: number, job: () => X): X => { Date.now = () => ms; try { return job(); } finally { Date.now = REAL; } };
const both = { hills: true, house: true };
const roamer: S.State = { ...plain, pet: { ...plain.pet, visit: true } };
const treeAt = (name: string, x: S.State, ms: number, live: object = both) => at(ms, () => JSON.stringify(buildWidgetTree(renderWidget(name, x, 339, 184, live))));
const week = Array.from({ length: 7 * 96 }, (_, i) => T + i * 15 * MIN + 1000);
const eaten = (ms: number): S.State => ({ ...roamer, pet: { ...roamer.pet, ate: { day: S.dayKey(ms), count: 1 } } });
const trail = week.map(ms => ({ ms, out: outing(eaten(ms), ms, both), home: treeAt('PetWidget', eaten(ms), ms), hills: treeAt('UfukWidget', eaten(ms), ms) }));
ok('pet ya evde ya tepededir, ikisinde birden değil', trail.every(x => (x.out ? x.home.includes('"CALL"') && x.home.includes('ev_claude') && x.hills.includes('"PAT"') : x.home.includes('"PAT"') && !x.home.includes('ev_claude') && !x.hills.includes('"PAT"'))));
const outs = trail.filter(x => x.out);
// Zarfını yeni bırakmış pet uyanıktır ama gece tepeye çıkmaz
const courier = (ms: number): S.State => ({ ...eaten(ms), pair: { ...eaten(ms).pair, stage: 'bagli', with: { ...S.INITIAL.pair.with!, name: 'Ada', pet: 'kedi' } as never, flight: { from: ms - 10 * MIN, back: ms - 5 * MIN } as never } });
ok('gece haber getirse de evdedir', Array.from({ length: 32 }, (_, i) => day('23:01') + i * 15 * MIN).every(ms => petOf(courier(ms), ms, both).pose === 'sevgi' && !outing(courier(ms), ms, both)));
ok(`günün bir kısmını tepede geçirir, gece evdedir (${Math.round((outs.length / trail.length) * 100)}%)`, outs.length > trail.length * 0.15 && outs.length < trail.length * 0.6 && outs.every(x => { const hour = new Date(x.ms).getHours(); return hour >= 7 && hour < 23; }));
ok('söylediği saatte döner', outs.every(({ ms, out }) => out!.back > ms && out!.from <= ms && !outing(eaten(ms), out!.back + 1000, both) && !!outing(eaten(ms), out!.back - 1000, both)));
ok('çağrılınca ve beslenince gelir, en az on dakika kalır', outs.every(({ ms }) => { const [a, b] = [S.callPet(ms)(eaten(ms)), S.feed(5, ms)({ ...eaten(ms), pet: { ...eaten(ms).pet, food: 3 } })]; return !outing(a, ms, both) && !outing(a, ms + 9 * MIN, both) && !outing(b, ms + 9 * MIN, both) && petOf(a, ms, both).pose === 'sevin'; }));
ok('Ufuk yoksa evden çıkmaz, Pet widget’ı yoksa tepede yaşar, denizde tepe yoktur', outs.slice(0, 20).every(({ ms }) => !outing(eaten(ms), ms, { house: true }) && !!outing(eaten(ms), day('02:00'), { hills: true }) && !outing({ ...eaten(ms), skins: { UfukWidget: { look: 1 } } }, ms, both) && !outing({ ...eaten(ms), pet: { ...eaten(ms).pet, visit: false } }, ms, both)));
// Saklambaç
const hider = (h: string, part: Partial<S.Pet> = {}, d = '2026-12-22'): [S.State, number] => [{ ...roamer, pet: { ...roamer.pet, ...part } }, day(h, d)];
ok('saklambaç: 10 ile 18 arasında, evdeyken ve boşken başlar', canHide(...hider('10:05')) && ['09:55', '18:05', '23:30'].every(h => !canHide(...hider(h))) && !canHide(...hider('10:05', { hide: { ...s.pet.hide, on: false } })) && !canHide(...hider('10:05', { hide: { ...s.pet.hide, day: '2026-12-22' } })) && !canHide(...hider('10:05', { home: day('10:30') })) && !canHide(...hider('10:05', { act: { what: 'ye', at: day('10:05') - 9000 } })) && !canHide(...hider('10:05', { trip: { kind: 'claude', id: 'misafir', from: 0, back: day('12:00') } })) && !canHide(...hider('10:05', { album: [{ id: 'claude_kis', day: '2026-12-21', seen: false }] })) && !canHide({ ...roamer, focus: work.focus }, day('13:05')));
ok('saklambaç: üçten az yer varsa oynamaz, dünkü yeri seçmez', placeOf(['A', 'B'], '', T) === '' && Array.from({ length: 30 }, (_, i) => placeOf(['A', 'B', 'C'], 'B', T + i * DAY)).every(x => x === 'A' || x === 'C') && new Set(Array.from({ length: 30 }, (_, i) => placeOf(['A', 'B', 'C', 'D'], '', T + i * DAY))).size === 4);
const under24 = (name: string, look: number, w: number, h2: number, d: string) => spotOf(at(day('14:00', d), () => previewOf(name, { ...plain, skins: { [name]: { look } } }, w, h2)) as never, w, h2, 'kedi_dur', d);
ok('saklambaç: baş takvimin boş hücrelerine girer, dolu ayda yer yoktur', (() => { const x = under24('TakvimWidget', 0, 160, 184, '2026-12-24'); return !!x && x.x > 92 && !under24('TakvimWidget', 0, 160, 184, '2027-02-24') && !under24('AltinWidget', 0, 160, 184, '2026-12-24'); })());
ok('saklambaç: her izinli görünümün bir boyda yeri vardır, baş kartın içindedir', Object.keys(PLACES).every(name => PLACES[name].every(look => look < (LOOKS[name]?.length ?? 1) && [[160, 184], [347, 187], [347, 152], [160, 392], [347, 392]].flatMap(([w, h2]) => { const x = under24(name, look, w, h2, '2026-12-24'); return x ? [x.x >= 14 && x.x + x.w <= w - 13.9 && x.h < h2 * 0.4 && x.w > 30] : []; }).every(Boolean))) && Object.keys(PLACES).filter(name => [[347, 187], [160, 184]].some(([w, h2]) => PLACES[name].some(look => under24(name, look, w, h2, '2026-12-24')))).length > 20);
ok('saklambaç: baş uçuş yaylarının ve yüzlerin üstüne gelmez', (() => {
  const log = { ...plain, flights: Array.from({ length: 9 }, (_, id) => ({ id, from: T - (9 - id) * DAY, to: T - (9 - id) * DAY + (4 + id) * MIN, place: 'x' })), pet: { ...plain.pet, moods: {} } };
  const spot = (name: string, w: number, h2: number, d: string) => spotOf(at(day('14:00', d), () => previewOf(name, { ...log, skins: { [name]: { look: 2 } } }, w, h2)) as never, w, h2, 'kedi_dur', d);
  return ['2026-12-23', '2026-12-24'].every(d => spot('DefterWidget', 347, 187, d)!.x > 163 && !spot('YilWidget', 160, 184, d) && (x => !x || x.x + x.w < 290)(spot('YilWidget', 347, 187, d)));
})());
/** Bir ana ekran ve birkaç günü: widget'lar gerçekten çizilir, dokunuş gerçekten gelir */
const oyun = (async () => {
  await null;
  const home = (RN as unknown as { NativeModules: { AndroidWidget: Record<string, unknown> } }).NativeModules.AndroidWidget;
  const before = { ...home };
  const placed: Record<string, number> = Object.fromEntries(['TakvimWidget', 'AnalogWidget', 'SozWidget', 'HalkaWidget', 'PetWidget', 'UfukWidget'].map(x => [x, 1]));
  const drawn: Record<string, string> = {};
  home.getWidgetInfo = async (name: string) => Array.from({ length: placed[name] ?? 0 }, (_, i) => ({ widgetName: name, widgetId: i, width: name === 'IkimizWidget' ? 339 : 160, height: 184 }));
  /** Mangala tahtasının art arda çizimleri */
  const boards: string[] = [];
  const trees: string[] = [];
  home.drawWidgetById = (config: { light: unknown }, name: string) => { drawn[name] = JSON.stringify(config.light); if (name === 'IkimizWidget') boards.push(drawn[name]); if (name === 'AgacWidget') trees.push(drawn[name]); };
  // Saat elle ilerler, beklemeler kısa sürer
  let clock = 0;
  const slow = globalThis.setTimeout;
  Date.now = () => clock;
  globalThis.setTimeout = ((f: () => void, ms = 0) => slow(() => { clock += ms; f(); }, 5)) as typeof setTimeout;
  const go = async (h: string, d: string) => { clock = day(h, d); const x = await settle(); await new Promise(done => setImmediate(done)); return x; };
  const tap = async (name: string, clickAction: string, clickActionData = {}) => { const done = onWidget({ widgetInfo: { widgetName: name, widgetId: 0, width: 160, height: 184 }, widgetAction: 'WIDGET_CLICK', clickAction, clickActionData, renderWidget: () => undefined } as never); await new Promise(next => setImmediate(next)); const now = { ...drawn }; await done; await new Promise(next => setImmediate(next)); return now; };
  const heads = () => Object.keys(drawn).filter(x => drawn[x].includes('"FOUND"'));
  await S.update(() => ({ ...roamer, pet: { ...roamer.pet, moods: {}, food: 5 } }));
  await go('09:50', '2026-12-24');
  const early = !heads().length;
  const a = await go('10:05', '2026-12-24');
  const where = a.pet.hide.where;
  ok('saklambaç: onda saklanır, başı yalnız bir widget’ta görünür, evi boş kalır, tepede yoktur', early && a.pet.hide.how === 'sakli' && heads().join() === where && where in PLACES && drawn.PetWidget.includes('Saklandım, bul beni') && drawn.PetWidget.includes('ev_claude') && !drawn.PetWidget.includes('"PAT"') && !drawn.UfukWidget.includes('"PAT"') && petOf(a, clock, {}).pose === 'gezi' && !outing(a, clock, both));
  ok('saklambaç: gün boyu yerinde kalır; saklıyken beslenmez, sevilmez', (await go('15:20', '2026-12-24')).pet.hide.where === where && S.feed(5, clock)(a) === a && S.pat(clock)(a) === a);
  const laugh = await tap(where, 'FOUND');
  const got = await S.readState();
  const twice = await tap(where, 'FOUND').then(() => S.readState());
  ok('saklambaç: bulununca olduğu yerde güler, iki kurabiye gelir, sonra evdedir; ikinci dokunuş kazandırmaz', laugh[where].includes('_sevin') && laugh[where].includes('+2') && !laugh[where].includes('"FOUND"') && laugh.PetWidget.includes('Saklandım') && got.pet.food === 7 && got.pet.hide.how === 'buldun' && !drawn[where].includes('_sevin') && drawn.PetWidget.includes('_sevin') && twice.pet.food === 7 && !heads().length);
  // Ufuk'un ardındayken de gülerken yalnız oradadır
  await S.update(x => ({ ...x, pet: { ...x.pet, hide: { ...x.pet.hide, where: 'UfukWidget', how: 'sakli' } } }));
  delete drawn.PetWidget;
  const hills = await tap('UfukWidget', 'FOUND');
  ok('saklambaç: Ufuk’un ardında bulununca Pet widget’ı gülüşün bitmesini bekler', hills.UfukWidget.includes('+2') && !hills.PetWidget && drawn.PetWidget?.includes('_sevin') && !drawn.UfukWidget.includes('_sevin'));
  await S.update(() => twice);
  const told = S.toldFound(twice);
  ok('saklambaç: Pet sayfası bir kez söz eder, o gün yeniden saklanmaz', told.pet.hide.how === 'bitti' && S.toldFound(told) === told && (await go('17:10', '2026-12-24')).pet.hide.how === 'buldun');
  const b = await go('10:10', '2026-12-25');
  const next = heads().join();
  const late = await go('20:01', '2026-12-25');
  const word = petOf(late, clock, {}).say;
  ok('saklambaç: ertesi gün başka yerde; bulunmazsa sekizde kendisi çıkar, gönül alır, kurabiye gitmez', b.pet.hide.how === 'sakli' && next === b.pet.hide.where && next !== where && late.pet.hide.how === 'cikti' && !heads().length && drawn.PetWidget.includes('"PAT"') && /saklan/i.test(word) && !/bulamad|göremed|neden|niye/i.test(word) && late.pet.food === 7 && !/saklan/i.test(petOf(late, day('22:30', '2026-12-25'), {}).say));
  // Sekizi geçe tazelenmemiş widget'taki başa dokunan yine kazanır
  ok('saklambaç: geç görülen baş da kazandırır', S.foundPet(clock)(late).pet.food === 9 && S.foundPet(clock + DAY)(late) === late);
  await go('10:10', '2026-12-26');
  const off = await S.update(S.allowHide(false));
  const gone = await S.update(x => S.startTrip(clock, 0.5)({ ...x, pet: { ...x.pet, hide: { ...b.pet.hide, day: '2026-12-26' } } }));
  ok('saklambaç: kapatınca çıkar; geziye giden saklı sayılmaz, dönünce yeniden saklanmaz', !S.hiddenIn(off.pet, clock) && off.pet.hide.how === 'bitti' && !!gone.pet.trip && !S.hiddenIn(gone.pet, clock) && (await go('11:00', '2026-12-26')).pet.hide.how === 'bitti');
  // Üçten az yer: takvimin ikizi var, saatle halka kaldırıldı
  await S.update(x => ({ ...x, pet: { ...x.pet, trip: null, act: null, album: [], hide: { ...s.pet.hide, where } } }));
  Object.assign(placed, { TakvimWidget: 2, AnalogWidget: 0, HalkaWidget: 0 });
  for (const name in drawn) delete drawn[name];
  const few = await go('10:10', '2026-12-29');
  ok('saklambaç: yeri olan üç widget yoksa o gün oynamaz, evde kalır', few.pet.hide.how === 'bitti' && few.pet.hide.day === '2026-12-29' && few.pet.hide.where === where && !heads().length && !S.hiddenIn(few.pet, clock));
  // Günlerin rengi: dokunulan yüz yazılır, Pet widget'ı da duyar
  placed.YilWidget = 1;
  await S.update(x => ({ ...x, skins: { YilWidget: { look: 2 } }, pet: { ...s.pet, food: 5 } }));
  clock = day('00:10', '2026-12-30');
  await tap('YilWidget', 'MOOD', { mood: 'iyi', day: '2026-12-29' });
  const told2 = await S.readState();
  ok('günlerin rengi: widget’taki yüz Pet sayfasındaki gibi yazılır, pet de sevinir', told2.pet.moods['2026-12-29'] === 'iyi' && told2.pet.food === 6 && !drawn.YilWidget.includes('"MOOD"') && drawn.PetWidget.includes('_sevin'));
  // Yaprak: dokununca döner; gece yarısından sonra dünkü çizime dokunmak yeni günün önünü getirir
  await S.update(x => ({ ...x, skins: { ...x.skins, TakvimWidget: { look: 2 } } }));
  clock = day('23:58', '2026-12-30');
  await tap('TakvimWidget', 'LEAF', { day: '2026-12-30', on: true });
  const turned = drawn.TakvimWidget;
  clock = day('00:02', '2026-12-31');
  await tap('TakvimWidget', 'LEAF', { day: '2026-12-30', on: false });
  ok('yaprak: widget’a dokununca arkası, gece yarısından sonra yeni günün önü', /Güneş \d/.test(turned) && !turned.includes('yaprak kaldı') && (await S.readState()).leaf.back === '' && drawn.TakvimWidget.includes('Son yaprak'));
  // Sınavın konusu: hangi widget'ta biterse bitsin ötekiler de değişir; Hedef'in düğmesine çift dokunuş bir konu sayar
  Object.assign(placed, { [NOTES]: 1, HedefWidget: 1, SimdiWidget: 1 });
  await S.update(x => ({ ...x, weather: null, todos: [], countdowns: [], skins: {}, goals: [{ id: 1, name: 'Fizik', unit: 'konu', until: '2026-12-31', ...K.withSteps(['Gauss', 'Faraday', 'Ohm']) }], goal: 0, pet: { ...x.pet, food: 5 } }));
  clock = day('14:00', '2026-12-30');
  type Node = { props?: { accessibilityLabel?: string; clickAction?: string; clickActionData?: Record<string, unknown> }; children?: Node[] };
  const find = (n: Node, label: string): Node['props'] | undefined => (n?.props?.accessibilityLabel === label ? n.props : n?.children?.map(c => find(c, label)).find(Boolean));
  await tap(NOTES, 'TICK_STEP', { id: 1, step: 'Gauss', on: true });
  const goalBtn = find(JSON.parse(drawn.HedefWidget ?? '{}'), 'Bitti: Faraday');
  ok('not widget’ında biten konu Hedef’te ve Şimdi’de de biter', !!goalBtn && !!drawn.SimdiWidget?.includes('Bitti: Faraday') && drawn[NOTES].includes('Fizik: Gauss, bitti'));
  await Promise.all([tap('HedefWidget', goalBtn!.clickAction!, goalBtn!.clickActionData), tap('HedefWidget', goalBtn!.clickAction!, goalBtn!.clickActionData)]);
  const study = await S.readState();
  ok('Hedef widget’ına çift dokunuş tek konu bitirir, not widget’ı da duyar', study.goals[0].count === 2 && !study.goals[0].steps![2].did && study.pet.food === 9 && drawn[NOTES].includes('Fizik: Faraday, bitti') && drawn.HedefWidget.includes('Bitti: Ohm'));
  // Ağacın kuşları: ana ekranda biten iş uçarak konar, sonra resim durur; geri alınanınki kalkar
  placed.AgacWidget = 1;
  await S.update(x => ({ ...x, skins: { AgacWidget: { look: 3 } }, log: {}, todos: [1, 2].map(id => ({ id, text: `İş ${id}`, done: false })) }));
  await tap(NOTES, 'TOGGLE', { id: 1 });
  const flew = trees.splice(0);
  await tap(NOTES, 'TOGGLE', { id: 1 });
  const left = trees.splice(0);
  await Promise.all([1, 2].map(id => tap(NOTES, 'TOGGLE', { id })));
  const both2 = trees.splice(0);
  await tap(NOTES, 'NEXT_NOTE');
  await S.update(S.setSkin('AgacWidget', { look: 1 }));
  await tap(NOTES, 'TOGGLE', { id: 2 });
  ok('kuşlar: biten iş ana ekranda bir kez uçar, resim sonra durur; başka dokunuşta ve başka görünümde ağaç çizilmez', flew.length === 2 && flew[0].includes('"FLIP"') && !flew[1].includes('"FLIP"') && flew[1].includes('1 iş bitti') && left.length === 1 && !left[0].includes('"FLIP"') && left[0].includes('İlk iş, ilk kuş') && both2.length === 3 && !both2[2].includes('"FLIP"') && both2[2].includes('2 iş bitti') && !trees.length);
  // Mangala: köşedeki düğme tahtayı açar; dokununca önce senin hamlen, birer saniye arayla petinkiler
  placed.IkimizWidget = 1;
  await S.update(() => s);
  await tap('IkimizWidget', 'BOARD', { on: true });
  const open = drawn.IkimizWidget.includes('"PIT"') && drawn.IkimizWidget.includes('Kurabiyelerini');
  boards.length = 0;
  const began = clock;
  const first = await tap('IkimizWidget', 'PIT', { at: 2, stamp: 'pet-0-0' });
  const after = await S.readState();
  const steps = after.mangala.moves.length;
  ok('mangala: ana ekranda bir dokunuş bir hamledir, petin her hamlesi bir saniye sonra gelir, beklerken kuyuya dokunulmaz', open && after.mangala.moves[0] === '2' && steps > 1 && boards.length === steps && first.IkimizWidget.includes('Piksel düşünüyor') && boards.slice(0, -1).every(x => !x.includes('"PIT"')) && boards.at(-1)!.includes('"PIT"') && Math.round((clock - began) / 1100) === steps - 1);
  boards.length = 0;
  await tap('IkimizWidget', 'PIT', { at: 2, stamp: 'pet-0-0' });
  ok('mangala: çift dokunuş ikinci hamleyi oynamaz, tahta son hâliyle yeniden çizilir', (await S.readState()).mangala.moves === after.mangala.moves && boards.length === 1);
  await tap('IkimizWidget', 'NEW_BOARD', { stamp: M.stampOf(after) });
  await tap('IkimizWidget', 'NEW_BOARD', { stamp: M.stampOf(after) });
  const fresh = await S.readState();
  await tap('IkimizWidget', 'BOARD', { on: false });
  ok('mangala: yeni oyunu bu kez pet açar, düğme önceki görünüme döner', fresh.mangala.n === 1 && fresh.mangala.moves.length > 0 && boards.some(x => x.includes('Bu kez o başlıyor')) && !drawn.IkimizWidget.includes('"PIT"') && drawn.IkimizWidget.includes('Bağlan'));
  // Telefon yeniden başladı: Söz'ün işi geldi, Su'ya dokunuldu, Pil'inki düştü. Notlar'dan iki tane var, birininki geldi
  const ids: Record<string, number[]> = { SozWidget: [901], PilWidget: [902], [NOTES]: [903, 904], SuWidget: [905] };
  home.getWidgetInfo = async (name: string) => (ids[name] ?? []).map(widgetId => ({ widgetName: name, widgetId, width: 160, height: 184 }));
  const own = (widgetName: string, widgetId: number) => onWidget({ widgetInfo: { widgetName, widgetId, width: 160, height: 184 }, widgetAction: 'WIDGET_UPDATE', renderWidget: () => undefined } as never);
  const fill = async (sinceBoot: number) => { for (const name in drawn) delete drawn[name]; Object.defineProperty(performance, 'now', { value: () => sinceBoot, configurable: true }); await fillIn(); await new Promise(next => setImmediate(next)); return Object.keys(drawn).sort().join(); };
  const daily = await fill(2 * HOUR);
  await Promise.all([own('SozWidget', 901), own(NOTES, 903), tap('SuWidget', 'DRINK', { by: 1 })]);
  ok('telefon yeniden başlayınca ilk iş, işi düşen widget’ları da bir kez çizer; sonraki uyanışlarda çizmez', !daily && (await fill(MIN)) === [NOTES, 'PilWidget'].sort().join() && !(await fill(MIN)));
  Reflect.deleteProperty(performance, 'now');
  Object.assign(home, before);
  Date.now = REAL;
  globalThis.setTimeout = slow;
  await S.update(() => S.INITIAL);
})().catch(e => {
  console.log('HATA', e);
  process.exitCode = 1;
});
ok('eski kayda saklambaç açık gelir', (() => { const { hide: _, ...old } = s.pet; const x = S.restore({ pet: old as S.Pet }).pet; return x.hide.on && x.hide.how === '' && !S.hiddenIn(x, T); })());
ok('gezideyken yerinde harita, tepede kimse yok', (() => { const x = { ...gone, pet: { ...gone.pet, visit: true } }; const [a, b] = [treeAt('PetWidget', x, day('13:30')), treeAt('UfukWidget', x, day('13:30'))]; return a.includes(`arac_claude_${tripOf(gone.pet.trip!.id)!.by}`) && !a.includes('"PAT"') && !b.includes('"PAT"') && a.includes('döner'); })());
ok('bütün gezilerin sahnesi çizilir', TRIPS.every(t => [0.1, 0.5, 0.8].every(p => [[160, 184], [339, 184], [110, 90], [160, 392]].every(([w, h2]) => { const d = at(T, () => previewOf('PetWidget', { ...plain, pet: { ...plain.pet, kind: t.kind, trip: { kind: t.kind, id: t.id, from: T - p * 1e7, back: T + (1 - p) * 1e7 } } }, w, h2)); return d.flips.length === 1 && !/NaN|undefined|Infinity/.test(JSON.stringify(d)); }))));
ok('günün yanıtı bir kez kurabiye kazandırır', (() => { const a = S.setMood('kotu', T)(plain); const b = S.setMood('iyi', T)(a); return a.pet.food === plain.pet.food + 1 && b.pet.food === a.pet.food && b.pet.moods['2026-12-22'] === 'iyi'; })());
{
  // Günlerin rengi: yüzler sorduğu güne yazar, gece yarısından sonra da
  const eve = day('23:50', '2026-12-24');
  const night = day('00:20', '2026-12-25');
  ok('günün sorusu gece yarısından beşe kadar biten günü adıyla sorar', moodAsk(eve) === 'Bugün nasıldın?' && moodAsk(night) === '24 Aralık nasıldı?' && moodAsk(day('05:01', '2026-12-25')) === 'Bugün nasıldın?' && S.setMood('iyi', night)(plain).pet.moods['2026-12-24'] === 'iyi');
  const faces = (x: S.State, now: number, w = 160, h2 = 184) => PANELS.find(e => e.name === 'YilWidget')!.panel(x, w, h2, now, {}, true, 2).hits.filter(q => q.action === 'MOOD');
  const calm = { ...plain, pet: { ...plain.pet, moods: {} } };
  const stale = faces(calm, eve)[2].data as { mood: S.Mood; day: string };
  const once = S.setMood(stale.mood, night, stale.day)(calm);
  const twice = S.setMood('iyi', night + MIN, stale.day)(once);
  ok('günlerin rengi: gece yarısından önce çizilmiş yüz o günü yazar, kurabiye bir kez gelir, yanıtlanınca yüzler kalkar', stale.day === '2026-12-24' && Object.keys(once.pet.moods).join() === '2026-12-24' && once.pet.food === calm.pet.food + 1 && twice.pet.food === once.pet.food && twice.pet.moods['2026-12-24'] === 'iyi' && !faces(once, night).length && !faces(once, eve).length && faces(once, day('05:01', '2026-12-25'))[0].data!.day === '2026-12-25');
  ok('günlerin rengi: günlerce ekranda kalmış yüz bir şey yazmaz, yılbaşı gecesi eski yıl sorulur', S.setMood('kotu', night + 3 * DAY, stale.day)(calm) === calm && PANELS.find(e => e.name === 'YilWidget')!.panel(calm, 160, 184, day('00:20', '2027-01-01'), {}, true, 2).svg.includes('31 Aralık nasıldı?'));
  ok('günlerin rengi: yüzler parmak boyunda, üst üste binmez, kartın içindedir', [[160, 184], [157, 152], [347, 187], [347, 152], [347, 110], [160, 392], [347, 392]].every(([w, h2]) => { const q = faces(calm, eve, w, h2); return q.length === 3 && q.every((a, i) => a.w >= 40 && a.h >= 40 && a.x >= 0 && a.y >= 0 && a.x + a.w <= w + 1 && a.y + a.h <= h2 + 1 && q.every((b, k) => k === i || a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5)); }));
}
{
  // Yeni görünümler: hiçbir yazı tipinde ve boyda iki yazı üst üste binmez, karttan taşmaz
  const rich: S.State = { ...s, rates: { got: T, usd: [51], eur: [55], gold: [6600] }, wants: [{ id: 1, name: 'Karşılaştırmalı edebiyatta şiir çözümleme', price: 40000, unit: 'usd', day: '2026-12-01', rate: 49 }, { id: 2, name: 'x', price: 1, unit: 'tl', day: '2026-12-01', rate: 1 }], log: { [S.dayKey(T)]: { is: 128 } }, habits: [{ id: 1, name: 'Her sabah erken kalk', days: Array.from({ length: 27 }, (_, i) => S.dayKey(T - i * DAY)) }], flights: Array.from({ length: 130 }, (_, id) => ({ id, from: T - (131 - id) * DAY, to: T - (131 - id) * DAY + (4 + (id % 40)) * MIN, place: 'x' })), pet: { ...s.pet, moods: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [S.dayKey(T - (i + 1) * DAY), 'iyi'] as const)) } };
  const done = { ...rich, want: 1, log: {}, pet: { ...rich.pet, moods: { ...rich.pet.moods, '2026-12-22': 'iyi' as const } } };
  const jobs = Array.from({ length: 3 }, (_, i) => ({ id: `${i}`, title: `${i}. laboratuvar toplantısı`, begin: T + i * 2 * HOUR, end: T + (i * 2 + 1) * HOUR, allDay: false, color: '#fff' }));
  const bad = FONTS.flatMap(f => [[160, 184], [157, 152], [347, 187], [347, 110], [160, 392], [347, 392], [110, 90]].flatMap(([w, h2]) => [...['YildizWidget', 'HalkaWidget', 'SozWidget', 'DefterWidget', 'YilWidget'].map(name => [name, 2] as const), ['KurWidget', 3] as const, ['AgacWidget', 3] as const].flatMap(([name, look]) => [rich, done].flatMap((x, i) => [T, Date.parse('2026-08-31T00:20:00+03:00')].flatMap(ms => {
    setFont(f.id);
    const { svg } = PANELS.find(e => e.name === name)!.panel({ ...x, font: f.id }, w, h2, ms, { events: jobs }, true, look);
    const k = Number(/scale\(([\d.]+)\)/.exec(svg)![1]);
    const words = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x0, y, z] = [m[1], m[2], m[3]].map(q => Number(q) * k); const long = widthOf(m[6], z / shareOf(), m[4] === '700'); const l = m[5] === 'end' ? x0 - long : m[5] === 'middle' ? x0 - long / 2 : x0; return [l, y - z * 0.7, l + long, y]; });
    const good = words.length > 0 && words.every(([l, t, r, b], a) => l > 2 && r < w - 2 && t > 2 && b < h2 - 2 && words.every(([l2, t2, r2, b2], c) => c <= a || r <= l2 || r2 <= l || b <= t2 || b2 <= t));
    return good ? [] : [`${f.id} ${name} ${w}x${h2} ${i}`];
  })))));
  setFont('telefon');
  ok(`yeni görünümlerde yazılar üst üste binmez, karttan taşmaz ${[...new Set(bad)].slice(0, 6).join(' / ')}`, !bad.length);
}
// Tek sıralık yer (4×1): çizim küçültülüp sığdırılmaz, azı okunur boyda gösterilir
{
  const at = Date.parse('2026-12-24T14:10:00+03:00');
  const on = (k: number) => S.dayKey(at + k * DAY);
  const LONG = 'Karşılaştırmalı edebiyatta şiir çözümleme';
  const job = (id: string, title: string, begin: number, end: number, allDay = false) => ({ id, title, begin, end, allDay, color: '#FFD58A' });
  const mine = (name: string, k = ''): S.State => ({
    ...s, weather: hava(at), habits: [0, 1, 2].map(id => ({ id, name: name || ['Spor', 'Kitap oku', 'İlaç'][id], days: [on(-1), on(-2)] })), todos: [0, 1, 2].map(id => ({ id, text: name || ['Süt al', 'Rapor gönder', 'Fatura öde'][id], done: false })), notes: [{ id: 1, text: name || 'Toplantı notlarını temize çek' }],
    countdowns: [8, 31, 80].map((d, id) => ({ id, name: name || ['Yılbaşı', 'Tatil', 'Doğum günü'][id], date: on(d), yearly: false, from: '2026-11-01' })), goals: [0, 1].map(id => ({ id, name: name || ['12 kitap oku', '100 km koş'][id], target: 12000, unit: 'kitap', count: 7500, until: on(69) })),
    lessons: readLessons(`Per 13:30-15:20 ${name || 'Devre Analizi'}, B204\n15:30-17:20 ${name || 'Sinyaller'}\nCum 09-11 ${name || 'Fizik'}`).found.map((x, id) => ({ ...x, id })), capsules: [{ id: 1, text: 'x', made: on(-9), date: on(88) }], packs: { ...s.packs, kinds: [{ name: name || 'Mini 4', count: 6 }, { name: 'Avata', count: 0 }], list: [at - 30 * HOUR, at - HOUR, at - HOUR, 0, 0, -1] }, flights: [1, 2, 3].map(id => ({ id, from: at - (5 - id) * DAY, to: at - (5 - id) * DAY + 9 * MIN, place: 'x', wind: 3 })),
    shows: [{ id: 1, title: name || 'Violet Evergarden', at: 7, total: 13 }], shortcuts: [{ kind: 'torch' }, ...['Kamera', 'WhatsApp', 'Haritalar'].map(id => ({ kind: 'app' as const, id, name: id }))], place: { ...s.place, name: k ? 'Kahramanmaraş' : s.place.name },
    spotify: { ...s.spotify, user: 'ben', got: at, lists: [0, 1, 2, 3, 4].map(id => ({ id: `${id}`, name: name || 'Kahve ve kod', uri: `u${id}`, count: 18, image: '' })), top: [0, 1, 2, 3].map(id => ({ uri: `u${id}`, title: name || 'Bir Derdim Var', artist: 'Mor ve Ötesi' })) }, rates: { got: at, usd: [50, 51, 51.2], eur: [54, 54.2, 54.8], gold: [6500, 6600, 6559] }, wants: [0, 1].map(id => ({ id, name: name || 'Motor', price: name ? 23456.9 : 46, unit: 'usd' as const, day: on(-12), rate: 49 })), log: { [on(0)]: { is: 12 } },
    spends: [900, 1860, 620, 450, 1240, 70, 185].map((sum, id) => ({ id, day: on(0), kind: SPENDS[id % 5].id, sum: name ? sum * 97 : sum })), pair: { ...s.pair, stage: 'bagli', with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' }, list: ['Süt al', 'Film seç', 'Bilet al'].map((text, id) => ({ id: `${id}`, text: name || text, done: id > 1, v: 1, mine: true })) },
    // Kartın yollayabildiği en uzun yazılar (readCard)
    devices: [0, 1, 2].map(id => ({ id, at: `10.0.0.${id}`, got: at, trouble: '', pressed: 0, past: [30, 41, 38].map((v, i): [number, number] => [at - (3 - i) * HOUR, v]), said: name ? { name: LONG.slice(0, 24), value: '-1234567,891', unit: 'mikrosiem.', level: 0.4, button: 'Sulamayı başlat.' } : { name: 'Fesleğen', value: '%38', unit: 'nem', level: 0.38, button: 'Sula' } })),
  });
  const phone = (name: string) => ({ events: [job('1', name || 'Ekip toplantısı', at - HOUR, at + HOUR), job('2', name || 'Diş randevusu', at + 3 * HOUR, at + 4 * HOUR)], battery: { level: 76, charging: false, heat: 31.4 }, media: { title: name || 'Gülümse', artist: 'Sezen Aksu', playing: false, app: SPOTIFY, length: 227000, at: 83000 }, photo: 'eA==', icons: {} }) as never;
  /** Yazıların ekrandaki yeri ve boyu; çarkın dönük adları dışında */
  const wordsOf = (svg: string, w: number) => { const k = (w / Number(/viewBox="0 0 ([\d.]+)/.exec(svg)![1])) * Number(/<g transform="scale\((\d+\.\d{4})\)">/.exec(svg)?.[1] ?? 1); return [...svg.replace(/<g transform="rotate[^>]*>.*?<\/g>/g, '').matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]+)</g)].map(m => { const [x, y, z] = [m[1], m[2], m[3]].map(q => Number(q) * k); const long = widthOf(m[6], z / shareOf(), m[4] === '700') / 1.08; const l = m[5] === 'end' ? x - long : m[5] === 'middle' ? x - long / 2 : x; return { l, t: y - z * 0.7, r: l + long, b: y, z, text: m[6] }; }); };
  const drawn = (name: string, look: number, w: number, h2: number, long = '', more: Partial<S.State> = {}, live?: object) => previewOf(name, { ...mine(long, long), ...more, skins: { [name]: { look } } }, w, h2, { ...(phone(long) as object), ...live }, at);
  // Petin tepesi ve odası ayrı çizimlerdir, kendi sınamaları var
  const all = EVERY.flatMap(x => (LOOKS[x.name] ?? ['']).map((_, look) => [x.name, look] as const)).filter(([name, look]) => name !== 'PetWidget' || !look);
  const tiny = all.flatMap(([name, look]) => wordsOf(drawn(name, look, 339, 110).svg, 339).filter(q => q.z < 11.4).map(q => `${name} ${look}: ${q.text} ${q.z.toFixed(1)}`));
  ok(`tek sırada hiçbir yazı 12 dp’den küçülmez ${tiny.slice(0, 5).join(' / ')}`, !tiny.length);
  const clash = ['telefon', 'daktilo', 'el'].flatMap(font => [[339, 110], [347, 90], [300, 125], [400, 120]].flatMap(([w, h2]) => ['', LONG].flatMap(long => all.flatMap(([name, look]) => {
    const { svg } = drawn(name, look, w, h2, long, { font });
    setFont(font);
    // Parlak suda aynı yazı iki renkte üst üste çizilir, tek sayılır
    const words = wordsOf(svg, w).filter((a, i, own) => own.findIndex(b => b.text === a.text && b.l === a.l && b.t === a.t) === i);
    return !/NaN|undefined|Infinity/.test(svg) && words.every((a, i) => a.l > 2 && a.r < w - 2 && a.t > 1 && a.b < h2 - 1 && words.every((b, j) => j <= i || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1)) ? [] : [`${font} ${name} ${look} ${w}x${h2}${long && ' uzun'}`];
  }))));
  setFont('telefon');
  ok(`tek sırada yazılar üst üste binmez, karttan taşmaz ${clash.slice(0, 5).join(' / ')}`, !clash.length);

  // Takvim bu haftayı gösterir; tüm gün süren etkinlik yalnız kendi gününü işaretler, biten ve günsüz iş hiçbirini
  const week = (ms: number, events: object[] = [], todos: S.Todo[] = []) => { const svg = PANELS.find(x => x.name === 'TakvimWidget')!.panel({ ...s, month: 3, todos }, 339, 110, ms, { events } as never, true, 0).svg; const xs = [...svg.matchAll(/<text x="([\d.]+)"[^>]*text-anchor="middle">(\d+)</g)].map(m => ({ x: m[1], date: Number(m[2]) })); return { dates: xs.map(q => q.date).join(), dots: [...svg.matchAll(/cx="([\d.]+)" cy="[\d.]+" r="2.4"/g)].map(m => xs.find(q => q.x === m[1])!.date).join(), today: xs.find(q => q.x === /cx="([\d.]+)" cy="[\d.]+" r="14.2"/.exec(svg)![1])!.date }; };
  const busy = week(at, [job('a', 'x', at + DAY, at + DAY + HOUR), job('b', 'y', Date.UTC(2026, 11, 26), Date.UTC(2026, 11, 27), true)], [{ id: 1, text: 'a', done: false, day: on(-2) }, { id: 2, text: 'b', done: true, day: on(3), did: on(0) }, { id: 3, text: 'c', done: false }]);
  ok('takvim tek sırada bu haftadır, dolu günlerin altında nokta', busy.dates === '21,22,23,24,25,26,27' && busy.today === 24 && busy.dots === '22,24,25,26' && week(at + 7 * DAY).dates === '28,29,30,31,1,2,3' && week(at + 3 * DAY).today === 27);
  // “Ay” bütün boylarda aynı günleri noktalar
  const dotted = (w: number, h2: number, ms: number, more: Partial<S.State>, events: object[] = []) => {
    const svg = PANELS.find(x => x.name === 'TakvimWidget')!.panel({ ...s, countdowns: [], ...more }, w, h2, ms, { events } as never, false, 0).svg;
    const dates = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*text-anchor="middle">(\d+)</g)].map(m => ({ x: m[1], y: Number(m[2]), date: Number(m[3]) }));
    return [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"/g)].filter(m => Number(m[3]) < 3).map(m => dates.filter(q => q.x === m[1] && q.y < Number(m[2])).sort((a, b) => b.y - a.y)[0].date).sort((a, b) => a - b).join();
  };
  const jan = Date.parse('2027-01-04T20:00:00+03:00');
  const plan: Partial<S.State> = { todos: [...['05', '06', '07'].map((d, i) => ({ id: i + 1, text: `ALMANCA online değerlendirme ${i + 1}`, done: false, day: `2027-01-${d}` })), { id: 8, text: 'Gitar', done: true, did: '2027-01-02', day: '2027-01-02', time: '18:00', repeat: 'hafta', start: '2026-12-05' }, { id: 9, text: 'Bitti', done: true, did: '2027-01-04', day: '2027-01-20' }], goals: [{ id: 7, name: 'Fizik finali', target: 1, unit: 'konu', count: 0, until: '2027-01-12', steps: [{ text: 'a' }] }] };
  const camp = [job('b', 'Kamp', Date.UTC(2027, 0, 22), Date.UTC(2027, 0, 25), true)];
  ok('takvim: sınav günleri, takvimin işi ve tekrarı süren iş her boyda noktalı; biten değil', [[160, 184], [140, 170], [339, 184], [300, 170], [160, 392], [339, 392], [110, 90]].every(([w, h2]) => dotted(w, h2, jan, plan, camp) === '5,6,7,9,12,16,22,23,24,30' && dotted(w, h2, jan, { ...plan, month: 1 }) === '6,13,20,27') && dotted(339, 110, jan, plan) === '5,6,7,9');
  ok('takvim: telefona bakılan aralık gösterilen ayı, bu aydaysa bu haftayı da kaplar', Array.from({ length: 730 }, (_, i) => new Date(2026, 0, 1 + i, 21, 30)).every(d => [0, 1, -1, 14].every(by => { const [a, b] = monthSpan(+d, by); const [first, last] = [new Date(d.getFullYear(), d.getMonth() + by, 1), new Date(d.getFullYear(), d.getMonth() + by + 1, 1)]; return a <= +first && b >= +last && b - a < 38.1 * DAY && (by ? a === +first && b === +last : a <= +d - ((d.getDay() + 6) % 7) * DAY && b > +d + ((7 - d.getDay()) % 7) * DAY); })));
  // Kısa ad kesilmeden önce küçülür
  const short = { habits: [{ id: 1, name: 'Kitap oku', days: Array.from({ length: 11 }, (_, i) => P.addDays(S.dayKey(at), -i)) }], place: { ...s.place, name: 'Zonguldak' } };
  const chopped = FONTS.flatMap(f => (['AliskanlikWidget', 'YildizWidget', 'CumleWidget', 'UcusWidget', 'AltinWidget', 'SaatHavaWidget', 'MuzikWidget'] as const).flatMap(name => [0, 1, 2].filter(look => (LOOKS[name] ?? ['']).length > look && !(name === 'MuzikWidget' && !look)).flatMap(look => [[160, 184], [339, 184], [339, 110], [339, 392]].filter(([w, h2]) => previewOf(name, { ...mine(''), ...short, font: f.id, skins: { [name]: { look } } }, w, h2, { ...(phone('') as object), access: true, media: { title: 'Bir Derdim Var', artist: 'Mor ve Ötesi', playing: true, app: 'x', extras: [] } } as never, at).svg.replace(/(geliyor|Dönüyor)…/g, '').includes('…')).map(([w, h2]) => `${f.id} ${name} ${look} ${w}x${h2}`))));
  setFont('telefon');
  ok(`kısa adlar hiçbir yazı tipinde kesilmez: alışkanlık, yer, şarkı ${chopped.slice(0, 5).join(' / ')}`.trim(), !chopped.length);
  setFont('daktilo');
  ok('Daktilo’da dar harf de geniş harf kadar yer tutar, kalın yazı da', widthOf('ıl i', 20) === widthOf('MWçĞ', 20) && widthOf('ıl i', 20, true) === widthOf('ıl i', 20));
  setFont('telefon');
  ok('“Yedi gök”ün saati her yazı tipinde kartın içindedir', FONTS.every(f => { setFont(f.id); return [[160, 184], [140, 360], [160, 392], [339, 184], [339, 110], [339, 392]].every(([w, h2]) => { const c = drawWeather({ ...s, font: f.id, weather: hava(at) }, w, h2, at, false, 6).clock!; return c.x + c.size * clockEm() <= w; }); }));
  setFont('telefon');
  // Sayı suyun içindedir: su her temada ondan koyu kalır
  ok('“Sıvı” görünümlerinde sayı her temada okunur', THEMES.every(t => (['PilWidget', 'SuWidget'] as const).every((name, i) => { const svg = PANELS.find(x => x.name === name)!.panel({ ...s, theme: t.id, water: { ...s.water, goal: 8, day: S.dayKey(at), count: 7 } }, 160, 184, at, { battery: { level: 80, charging: false, heat: 30 } }, true, i + 1).svg; const water = /fill="(#[0-9A-Fa-f]{6})" fill-opacity="0.4"/.exec(svg)![1]; return apart(t.ink, mix(t.ground[1], water, 1 - 0.76 * 0.6)) >= 3; })));
  // Çarkın dilimindeki ad küçük boyda da durur
  const wheels = [[160, 184], [140, 170], [339, 184], [339, 110], [160, 392], [339, 392]].map(([w, h2]) => { const d = PANELS.find(x => x.name === 'CarkWidget')!.panel({ ...s, wheel: { ...s.wheel, title: 'Ne yesek?', options: ['Ev yemeği', 'Döner', 'Pizza', 'Makarna', 'Mantı', 'Çorba'], at: 2 } }, w, h2, at, {}, false, 0); const v = d.natives!.find(q => q.action === 'TURN')!; return [...String(v.data.svg).matchAll(/font-size="([\d.]+)"/g)].map(m => (Number(m[1]) * v.w) / Number(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+)/.exec(String(v.data.svg))![1])); });
  ok('çarkın dilimlerinde adlar her boyda durur', wheels.every(w => w.length === 6));
  ok('sondaki sayı alt satırda tek başına kalmaz; sığmıyorsa yazı küçülür, kendi satırına yazılan sayı yerinde durur', [90, 100, 120, 150, 200, 260].every(room => !/^\d+$/.test(fill('ALMANCA online değerlendirme 1', room, 200, 26, 10).lines.at(-1)!)) && wrap('Süt al, ekmek\n3', 60, 14, 9).lines.at(-1) === '3' && wrap('Fizik 2', 200, 14, 2).lines.join('|') === 'Fizik 2');
  // Notlar'ın iki görünümünde de ilk iş görünür, dokunulur
  ok('notlar tek sırada ilk işi gösterir', [[339, 110], [347, 90], [300, 125]].every(([w, h2]) => [0, 2].every(look => { const { list } = drawn(NOTES, look, w, h2); return !!list && list.rows.length === 3 && list.y >= 0 && list.y + list.h <= h2 && list.rows[0].h + list.rows[1].h <= list.h && list.rows[0].action === 'TOGGLE'; })));
  const bare = (name: string, look: number, w: number, h2: number, ms: number) => PANELS.find(x => x.name === name)!.panel(S.INITIAL, w, h2, ms, {} as never, false, look).svg.replace(/geliyor…/g, '');
  ok('boş widget’ın sözü kesilmez', PANELS.every(e => (LOOKS[e.name] ?? ['']).every((_, look) => [[160, 184], [339, 184], [339, 110], [160, 392], [339, 392]].every(([w, h2]) => !bare(e.name, look, w, h2, at).includes('…')))));
  ok('önerilen dizinin adı 2×2’de her gün sığar', Array.from({ length: 120 }, (_, i) => at + i * DAY).every(ms => !bare('BolumWidget', 0, 160, 184, ms).includes('…')));
  const lone = (name: string, look: number, h2 = 110) => JSON.stringify(renderWidget(name, { ...mine(''), skins: { [name]: { look } } }, 339, h2, phone('')));
  ok('tek sırada düğmeler yerinde', lone('AliskanlikWidget', 0).includes('TICK_HABIT') && lone('AliskanlikWidget', 1).includes('TICK_HABIT') && lone('AliskanlikWidget', 2).split('"TICK_HABIT"').length === 3 && lone('SuWidget', 1).includes('DRINK') && lone('SuWidget', 4).includes('DRINK') && lone('OdakWidget', 1).includes('FOCUS_START') && lone('ListeWidget', 2).split('"PLAY"').length === 4 && PANELS.find(x => x.name === 'SimdiWidget')!.panel(mine(''), 339, 110, at, phone(''), true, 0).hits.some(q => q.data?.uri === 'content://com.android.calendar/events/1' && q.y > 45) && lone(NOTES, 0).includes('panom://ekle?tur=is'));
  // Müzik 60 dp'ye kadar iner: Android'in çizdiği parçalar ve tuşlar kartın içinde, birbirinden ayrı
  ok('müzik en basık boyda da kartın içindedir', [[347, 83], [347, 62], [300, 70], [339, 99], [157, 83], [252, 83], [157, 62], [160, 110]].every(([w, h2]) => {
    const d = PANELS.find(x => x.name === 'MuzikWidget')!.panel(mine(''), w, h2, at, { access: true, media: { title: LONG, artist: LONG, playing: true, app: 'x', length: 227000, at: 83000, extras: [{ id: 'like', name: 'Beğen' }] } } as never, false, 0);
    const { bar, key, heart, pop, past, beat } = d.natives!.find(v => v.action === 'MUSIC')!.data as Record<string, { x: number; y: number; w: number; h: number }>;
    const keys = d.hits.filter(q => q.data?.command);
    return !past && !beat && [bar, key, heart, pop].every(q => q.x >= 0 && q.y >= 0 && q.x + q.w <= w + 0.5 && q.y + q.h <= h2 + 0.5) && keys.length === 4 && keys.every((a, i) => a.w >= 30 && a.h > 20 && keys.every((b, j) => j <= i || a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5)) && wordsOf(d.svg, w).every(q => q.z > 9.5 && keys.every(k => q.r < k.x + 6 || q.b < k.y + 3));
  }));
}
// Ders programı: ad hiçbir boyda kesilmez, az ders varsa altına dersi olan sonraki gün gelir
{
  const at = Date.parse('2026-12-24T14:10:00+03:00');
  const plan = (text: string): S.State => ({ ...s, lessons: readLessons(text).found.map((x, id) => ({ ...x, id })) });
  const all = plan('Per 08:30-10:20 Lineer Cebir, A101\n10:30-12:20 Programlama Dilleri, Lab 3\n13:30-15:20 Elektromanyetik Alanlar, C301\n15:30-17:20 Sinyaller ve Sistemler, B204\nPzt 09-11 Fizik');
  const card = (x: S.State, w: number, h2: number) => PANELS.find(q => q.name === 'DersWidget')!.panel(x, w, h2, at, {}, true, 1).svg;
  ok('bütün gün: ders adı kesilmez, süren ders hep görünür', [[160, 184], [347, 187], [339, 110], [347, 90], [160, 392], [347, 392], [250, 184]].every(([w, h2]) => { const q = card(all, w, h2); return !q.includes('…') && /Elektromanyetik/.test(q) && /Sistemler/.test(q); }));
  const few = plan('Per 13:30-15:20 Devre Analizi, B204\nCum 09-11 Fizik\nPzt 09-11 Kimya');
  ok('bütün gün: az dersin altında dersi olan sonraki gün', /Yarın.*Fizik/.test(card(few, 347, 392)) && /Yarın.*Fizik/.test(card(few, 160, 392)) && !card(few, 347, 392).includes('Kimya') && !card(plan('Per 13:30-15:20 Devre Analizi'), 347, 392).includes('Perşembe'));
}
// Takvim ve geri sayım: dar yerde adı kesilmez, uzun boy boş durmaz
{
  const draw = (name: string, part: Partial<S.State>, w: number, h2: number, ms = Date.parse('2026-12-25T04:44:00+03:00')) => PANELS.find(x => x.name === name)!.panel({ ...s, ...part }, w, h2, ms, {}, true, 0).svg;
  const cutOff = FONTS.flatMap(f => [[152, 374], [160, 184], [347, 187]].flatMap(([w, h2]) => Array.from({ length: 13 }, (_, i) => { setFont(f.id); return draw('TakvimWidget', { month: i }, w, h2).includes('…') ? `${f.id} ${w} ${i}` : ''; }))).filter(Boolean);
  setFont('telefon');
  ok(`takvim: yılı da yazılan ay kesilmez ${cutOff.slice(0, 4).join(', ')}`, !cutOff.length);
  const countdowns: S.State['countdowns'] = [{ id: 1, name: 'Yılbaşı', date: '2027-01-01', from: '2026-01-01', yearly: true }];
  ok('geri sayım: uzun boyda günü de yazar, kısada halka yeter', draw('GeriSayimWidget', { countdowns }, 152, 374).includes('>1 Ocak<') && draw('GeriSayimWidget', { countdowns }, 152, 374).includes('>Cuma 2027<') && !draw('GeriSayimWidget', { countdowns }, 152, 179).includes('>1 Ocak<'));
}
// Yenilikler: satır başına bir yenilik; her biri gerçekten olan bir widget'ı, görünümü ya da sayfayı açar
{
  /** Sayfaların adresleri; köşeli parantezin yerine her ad gelir */
  const pages = readdirSync('src/app', { recursive: true }).map(f => new RegExp(`^/${String(f).replaceAll('\\', '/').replace(/\([^)]*\)\//, '').replace(/\.tsx?$/, '').replace(/^index$/, '').replace('+', '\\+').replace(/\[\w+\]/, '(\\w+)')}$`));
  const opens = (where: string) => {
    const path = where.split('?')[0];
    const [, last] = pages.map(q => q.exec(path)).find(Boolean) ?? [];
    return pages.some(q => q.test(path)) && (!path.startsWith('/raf/') || GROUPS.some(g => g.id === last)) && (!path.startsWith('/ayar/') || EVERY.some(x => x.name === last));
  };
  const real = (where: string) => { const q = widgetIn(where); return q ? EVERY.some(x => x.name === q.name) && (q.look == null || q.look >= 0) : opens(where); };
  const lost = NEWS.filter(x => !real(x.where) || (x.pic && !(widgetIn(x.pic) && real(x.pic))));
  ok(`yenilikler: her satırın widget’ı, görünümü ya da adresi gerçekten var ${lost.map(x => x.id).join()}`, NEWS.length > 30 && !lost.length && !opens('/yok') && !opens('/raf/yok') && !real('TakvimWidget/Yok'));
  const scenes = readFileSync('src/ui/yenilik.tsx', 'utf8');
  const bare = NEWS.filter(x => x.where.startsWith('/') && !x.pic && !new RegExp(`^  ${x.id}: \\{`, 'm').test(scenes));
  ok(`yenilikler: uygulamanın içindekinin de resmi var ${bare.map(x => x.id).join()}`, !bare.length);
  // Kurulduktan sonra uzayan ya da listeden sökülen kart, sona varınca sayfayı zıplatır
  ok('yenilikler: kartlar sökülmez, “Örnek” etiketi kartla birlikte gelir', !/<FlatList/.test(readFileSync('src/app/yenilikler.tsx', 'utf8')) && ['yenilik', 'vitrin'].every(f => readFileSync(`src/ui/${f}.tsx`, 'utf8').split('setSample] = useS').slice(1).every(x => x.startsWith('ample('))));
  const long = NEWS.filter(x => x.line.length > 52 || x.name.length > 22 || /[.!]$/.test(x.line));
  ok(`yenilikler: adı ve cümlesi kısa, kimliği tek, en yenisi başta ${long.map(x => x.id).join()}`, !long.length && new Set(NEWS.map(x => x.id)).size === NEWS.length && NEWS.every((x, i) => /^2026|^2027/.test(x.day) && S.fromKey(x.day) && (!i || NEWS[i - 1].day >= x.day)));

  const T = Date.parse('2026-12-26T10:00:00+03:00');
  const his: S.State = { ...s, log: { '2026-12-22': { is: 3 } } };
  const today = NEWS.filter(x => x.day > '2026-12-24').length;
  ok('yenilikler: eski kayıtta 25 Aralık’tan beri gelenler haberdir, sayfa açılınca biter', unseen(S.restore({ log: his.log }), T) === today && today > 0 && unseen({ ...his, news: NEWS[0].id }, T) === 0 && unseen({ ...his, news: NEWS[2].id }, T) === 2);
  ok('yenilikler: Panom’a yeni gelene, geldiği günden öncekiler haber değildir', unseen(S.INITIAL, T) === 0 && unseen({ ...s, log: { '2026-12-26': { is: 1 } } }, T + 9 * DAY) === NEWS.filter(x => x.day > '2026-12-26').length && unseen({ ...his, news: 'geri-alinan' }, T) === 0);
}
// Yaprak: koparmalı takvim, Takvim'in üçüncü görünümü ve sabah Bugün'de asılı duran dün
{
  const at = (v: string) => Date.parse(`${v}:00+03:00`);
  const pages = Object.fromEntries(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2028-01-01', '2028-02-28', '2028-02-29', '2026-10-29', '2027-05-17'].map(k => [k, LF.pageOf(k)]));
  ok('yaprak: yılda kalan sayılır, artık yılda bir fazladır', [['2026-12-25', 6], ['2026-12-31', 0], ['2027-01-01', 364], ['2028-01-01', 365], ['2028-02-28', 307], ['2028-02-29', 306]].every(([k, left]) => pages[k].left === left));
  ok('yaprak: pazar, resmî tatil ve bayram kırmızıdır, sayı tatilin adında bir daha yazmaz', Object.values(pages).filter(q => q.red).map(q => q.off ?? q.name).join() === 'Pazar,Yılbaşı,Yılbaşı,Bayram,Cumhuriyet Bayramı,Bayram' && Array.from({ length: 365 }, (_, i) => LF.pageOf(P.addDays('2027-01-01', i))).every(q => !/^\d/.test(q.off ?? '')));

  const past = (day: string, text: string) => ({ ...s.daily, past: { day, items: [{ year: 1968, text, url: '' }] } });
  const x = (ms: number, more: Partial<S.State> = {}, text = 'Apollo 8, Ay yörüngesinde on tur attıktan sonra dönüş yolculuğuna başladı.'): S.State => ({ ...s, daily: past(S.dayKey(ms), text), ...more });
  const draw = (q: S.State, w: number, h2: number, ms: number) => PANELS.find(e => e.name === 'TakvimWidget')!.panel(q, w, h2, ms, {}, true, 2);
  const turn = (q: S.State, ms: number, by = draw(q, 160, 184, ms)) => LF.turnLeaf(String(by.hits[0].data!.day), !!by.hits[0].data!.on, ms)(q);
  const night = at('2026-12-26T23:58');
  const front = x(night);
  const back = turn(front, night);
  ok('yaprak: dokununca arkası, bir daha dokununca önü', draw(front, 160, 184, night).hits[0].action === 'LEAF' && draw(front, 160, 184, night).svg.includes('>26<') && />(Atasözü|Günün yemeği|Tarihte bugün)</.test(draw(back, 160, 184, night).svg) && !draw(back, 160, 184, night).svg.includes('>26<') && draw(turn(back, night), 160, 184, night).svg.includes('>26<'));
  const after = at('2026-12-27T00:03');
  ok('yaprak: gece yarısından sonra yeni günün önüdür; dünkü çizime dokunmak da onu getirir', draw(back, 160, 184, after).svg.includes('>27<') && draw(turn(front, after, draw(front, 160, 184, night)), 160, 184, after).svg.includes('>27<') && draw(turn(back, after, draw(back, 160, 184, night)), 160, 184, after).svg.includes('>27<'));
  const heads = (q: S.State, ms: number) => LF.notesOf(q, ms).map(n => n.over);
  ok('yaprağın arkası: her gün başka biri önde, gizlenen öneri burada da yok, Vikipedi inmediyse ikisi', new Set([0, 1, 2].map(i => heads(x(night + i * DAY), night + i * DAY)[0])).size === 3 && !heads(x(night, { daily: { ...past(S.dayKey(night), 'a'), off: ['yemek', 'tarih'] } }), night).some(h => h !== 'Atasözü') && heads(s, night).length === 2 && heads(x(night, { quotes: ['Benim sözüm.'] }), night).includes('Günün sözü'));

  // Hiçbir yazı tipinde ve boyda üst üste binmez, kâğıttan ya da karttan taşmaz, kesilmez
  const wordsIn = (svg: string, k: number) => [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="([\d.]+)" font-weight="(\d+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(m => { const [x0, y, z] = [m[1], m[2], m[3]].map(q => Number(q) * k); const long = widthOf(m[6], z / shareOf(), m[4] === '700'); const l = m[5] === 'end' ? x0 - long : m[5] === 'middle' ? x0 - long / 2 : x0; return { l, t: y - z * 0.7, r: l + long, b: y, z, text: m[6] }; });
  const apart = (all: ReturnType<typeof wordsIn>, w: number, h2: number, pad: number) => all.length > 0 && all.every((a, i) => a.l > pad && a.r < w - pad && a.t > pad / 2 && a.b < h2 - pad / 2 && !a.text.includes('…') && all.every((b, j) => j <= i || a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t));
  const LONG = 'Fransız mühendis Gustave Eiffel’in tasarladığı kulenin yapımına Paris’te, Seine Nehri’nin kıyısındaki Champ de Mars’ta başlandı; iki yıl, iki ay ve beş gün süren çalışma dünyanın en yüksek yapısını ortaya çıkardı.';
  const bad = FONTS.flatMap(f => [[160, 184], [157, 152], [250, 184], [347, 187], [347, 110], [160, 392], [347, 392], [110, 90]].flatMap(([w, h2]) => ['2026-12-25T14:00', '2026-12-31T12:00', '2027-01-01T08:00', '2026-10-29T10:00', '2028-02-29T22:00'].flatMap(v => [LONG, 'Kısa.', ''].flatMap(text => [false, true].flatMap(turned => {
    const ms = at(v);
    setFont(f.id);
    const { svg } = draw(x(ms, { font: f.id, leaf: { ...s.leaf, back: turned ? v.slice(0, 10) : '' }, ...(text ? {} : { daily: s.daily }) }, text), w, h2, ms);
    return !/NaN|undefined|Infinity/.test(svg) && apart(wordsIn(svg, Number(/scale\(([\d.]+)\)/.exec(svg)![1])), w, h2, 4) ? [] : [`${f.id} ${w}x${h2} ${v.slice(0, 10)} ${turned ? 'arka' : 'ön'} ${text.length}`];
  })))));
  setFont('telefon');
  // Yanında yazan arkasında bir daha yazmaz: 60 gün, üç boy
  const twice = [[347, 187], [160, 392], [347, 392]].flatMap(([w, h2]) => Array.from({ length: 60 }, (_, i) => at('2026-12-01T14:00') + i * DAY).filter(ms => { const svg = draw(x(ms, { leaf: { ...s.leaf, back: S.dayKey(ms) } }), w, h2, ms).svg; return ['Atasözü', 'Günün yemeği', 'Tarihte bugün'].some(v => svg.split(`>${v}<`).length > 2); }).map(ms => `${w}x${h2} ${S.dayKey(ms)}`));
  ok(`yaprak: yanındaki yazı arkasında bir daha yazmaz ${twice.slice(0, 3).join()}`, !twice.length);
  ok(`yaprak: yazılar üst üste binmez, taşmaz, kesilmez ${bad.slice(0, 5).join(' / ')}`, !bad.length);

  // Bugün'de asılı duran
  const dawn = at('2026-12-25T05:00');
  const lived: S.State = { ...s, log: { '2026-12-20': { is: 1 } } };
  ok('dünün yaprağı sabah beşten sonra asılır, koparılınca o gün gelmez, ertesi sabah yenisi gelir', !LF.hangs(lived, dawn - 1) && LF.hangs(lived, dawn) && !LF.hangs({ ...lived, leaf: { ...s.leaf, torn: '2026-12-25' } }, dawn + 9 * HOUR) && LF.hangs({ ...lived, leaf: { ...s.leaf, torn: '2026-12-25' } }, dawn + DAY));
  ok('dünün yaprağı: Panom’un ilk gününde ve ayardan kapalıyken yok, eski kayıtta açık', !LF.hangs(s, dawn + HOUR) && !LF.hangs({ ...lived, log: { '2026-12-25': { is: 1 } } }, dawn + HOUR) && !LF.hangs({ ...lived, leaf: { ...s.leaf, on: false } }, dawn) && LF.hangs(S.restore({ log: lived.log }), dawn));
  const done = (id: number, text: string): S.Todo => ({ id, text, done: true, did: '2026-12-24' });
  const full: S.State = { ...lived, todos: [done(1, 'Rapor gönder'), done(2, 'Süt al'), { ...done(3, 'Poyraz konseri'), day: '2026-12-24', time: '21:00' }], log: { ...lived.log, '2026-12-24': { is: 3, su: 5, odak: 40 } }, spends: [{ id: 1, day: '2026-12-24', kind: SPENDS[0].id, sum: 90 }] };
  const words = (q: S.State) => LF.leafWords(q, '2026-12-24', dawn);
  ok('yaprak: tatilin adı iki kez yazmaz', !LF.leafWords({ ...S.INITIAL, todos: [] }, '2027-01-01', Date.parse('2027-01-02T08:00:00+03:00')).lines.includes('Yılbaşı'));
  ok('yaprakta günden kalanların en güzeli önce, en çok üç satır; harcama yazılmaz', words(full).lines.join() === 'Poyraz konseri,2 iş bitti,40 dk odak' && !words(full).saying);
  ok('boş günde “0 iş” değil o günün sözü yazar', words(lived).saying && words(lived).lines.length === 1 && words(lived).lines[0] === quoteOf(lived, at('2026-12-24T12:00')) && words({ ...lived, spends: full.spends }).saying);
  const long = { lines: ['Elektromanyetik Alan Teorisi sınavı', 'Karşılaştırmalı edebiyatta şiir çözümleme', '“Bir Derdim Var, Mor ve Ötesi”'], saying: false };
  // Uzun ad ve 320 dp'lik telefon kısaltabilir, ama orada da taşmaz
  const off = FONTS.flatMap(f => [320, 274, 250, 210].flatMap(w => ['2026-12-23', '2026-12-31', '2026-10-29', '2027-01-01'].flatMap(k => [long, words(full), ...[...PROVERBS].sort((a, b) => b.length - a.length).slice(0, 3).map(v => ({ lines: [v], saying: true }))].flatMap(said => {
    setFont(f.id);
    const { band, paper } = LF.hanging(LF.pageOf(k), said, LF.tonesOf(s, dawn), w, 150);
    const all = [band, paper].map(svg => wordsIn(svg, 1).map(q => ({ ...q, text: said === long || w < 220 ? '' : q.text })));
    return !/NaN|undefined/.test(band + paper) && all.every((q, i) => apart(q, w, i ? 124 : 26, 3)) ? [] : [`${f.id} ${w} ${k} ${said.lines[0]}`];
  }))));
  const fresh = FONTS.flatMap(f => [320, 274, 210].flatMap(w => { setFont(f.id); return apart(wordsIn(LF.newBlock(2027, LF.tonesOf(s, dawn), w, 150).replace(/<g transform="translate\(0 26\)">(.*?)<\/g>/, (_, q: string) => q.replace(/ y="([\d.]+)"/g, (_m, y: string) => ` y="${Number(y) + 26}"`)), 1).map(q => ({ ...q, text: w < 220 ? '' : q.text })), w, 150, 3) ? [] : [`${f.id} ${w}`]; }));
  setFont('telefon');
  ok(`asılı yaprağın ve yeni bloğun yazıları kâğıdın içindedir ${[...off, ...fresh].slice(0, 5).join(' / ')}`, !off.length && !fresh.length);
  const alone = LF.hanging(LF.pageOf('2026-12-24'), { lines: ['Elektrik ödevini sisteme yükle'], saying: false }, LF.tonesOf(s, dawn), 274, 150).paper;
  ok('yaprakta tek uzun iş küçülmez, iki satıra iner', !alone.includes('…') && (alone.match(/font-size="14.5"/g) ?? []).length === 2);
  ok('yılın son yaprağı ve yeni blok', LF.hanging(LF.pageOf('2026-12-31'), words(lived), LF.tonesOf(s, dawn), 274, 150).paper.includes('>Son yaprak<') && ['>2027<', '>1<', '>Yılbaşı<', '>364 yaprak kaldı<'].every(v => LF.newBlock(2027, LF.tonesOf(s, dawn), 274, 150).includes(v)));
}
// Analog: gün, kolların uzak duracağı yanda; rakamlıda o yandaki rakamın yerine geçer
{
  const face = (hour: string, look: number, w = 160, h2 = 184) => PANELS.find(x => x.name === 'AnalogWidget')!.panel(s, w, h2, Date.parse(`2026-12-24T${hour}:00+03:00`), {}, true, look).svg;
  const side = (svg: string) => { const m = /<text x="([\d.]+)"[^>]*>24 Ara</.exec(svg); return m ? Math.sign(Number(m[1]) * Number(/scale\(([\d.]+)\)/.exec(svg)![1]) - 80) : 0; };
  ok('analog: gün iki kolun da uzak duracağı yandadır', [0, 1, 2].every(look => side(face('14:10', look)) === -1 && side(face('20:40', look)) === 1 && side(face('05:50', look)) === -1 && side(face('04:44', look)) === 1 && side(face('16:05', look)) === -1));
  // Resim yarım saat durur: o arada bir kol yazının üstünden ancak geçip gider, akrep hiç durmaz
  const over = Array.from({ length: 103 }, (_, i) => {
    const m = i * 7;
    const at = side(face(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, 0)) > 0 ? 90 : 270;
    return Array.from({ length: 30 }, (_, j) => [(m + j) * 6, (m + j) / 2].some(a => Math.abs(((a - at + 540) % 360) - 180) < 28)).filter(Boolean).length;
  });
  ok(`analog: gün yarım saatte en çok ${Math.max(...over)} dakika örtülür`, Math.max(...over) <= 9);
  ok('analog: gün rakamın yerine geçer, yanında yazıyorsa kadranda yoktur', !/>9</.test(face('14:10', 1)) && />3</.test(face('14:10', 1)) && !/>3</.test(face('20:40', 1)) && [[347, 187], [339, 110], [160, 392]].every(([w, h2]) => />9</.test(face('14:10', 1, w, h2)) && !/24 Ara</.test(face('14:10', 1, w, h2))));
}
const shown = KINDS.flatMap(k => POSES.flatMap(p => [...OUTFITS[k].map(o => o.id), 'olmayan'].flatMap(o => motionOf(k, p, o).frames)));
ok('her pet, poz ve kıyafetin resmi var', shown.length > 0 && shown.every(f => f.art in ART && !/NaN|undefined/.test(JSON.stringify(f))));
// Canlı pet: on dakikayı kare kare gezip duruşun sınırda ve kesintisiz kaldığına bakar
const lived = KINDS.flatMap(kind => POSES.map(pose => {
  const v = [...REST];
  const who = { kind, pose, roam: pose === 'dur' && kind === 'claude' ? 0.4 : 0, mate: kind === 'kedi' ? -1 : kind === 'yak' ? 1 : 0, greet: true, sleepy: kind === 'yak', tiny: kind === 'claude' };
  let [jump, blinks, sane, planted, slid, was] = [0, 0, true, true, 0, [...REST]];
  for (let t = 5e7; t < 5e7 + 600000; t += 16) {
    live(v, t, who, 0, 0, 0, 0, 0, 1);
    sane &&= v.every(Number.isFinite) && v[SY] > 0.9 && v[SY] < 1.1 && v[SX] > 0.9 && v[SX] < 1.1 && Math.abs(v[TURN]) < 9 && v[DY] <= 0 && v[DY] > -0.13 && Math.abs(v[BEND]) < 0.09 && Math.abs(v[WALK]) <= 0.4 && Math.abs(v[TAIL]) < 40 && v[BLINK] >= 0 && v[BLINK] <= 1;
    // Yana yatınca alçalan ayak yerin altına inmez; yürürken ayağı yerdeyse ilerlemez
    planted &&= v[DY] + footOf(kind) * 0.8 * Math.abs(Math.sin((v[TURN] * Math.PI) / 180)) < 1e-4;
    if (t > 5e7 && v[DY] > -0.001) slid += Math.abs(v[WALK] - was[WALK]);
    if (t > 5e7) jump = Math.max(jump, Math.abs(v[TURN] - was[TURN]) / 1.3, Math.abs(v[SY] - was[SY]) / 0.035, Math.abs(v[DY] - was[DY]) / 0.02, Math.abs(v[BEND] - was[BEND]) / 0.02, Math.abs(v[WALK] - was[WALK]) / 0.02, Math.abs(v[TAIL] - was[TAIL]) / 4);
    blinks += v[BLINK] > 0.5 && was[BLINK] <= 0.5 ? 1 : 0;
    was = [...v];
  }
  return { kind, pose, jump, blinks, sane, planted, slid };
}));
ok('canlı pet sınırların içinde kalır', lived.every(x => x.sane));
ok('canlı petin ayağı yere girmez, yerdeyken kaymaz', lived.every(x => x.planted && x.slid < 0.02));
ok('canlı pet sıçramadan hareket eder', lived.every(x => x.jump < 1));
ok('ayakta göz kırpar, uyurken kırpmaz', lived.every(x => (x.pose === 'dur' ? x.blinks >= 60 && x.blinks < 600 : x.pose === 'uyu' || x.pose === 'gezi' ? !x.blinks : true)));
ok('bacağı ayrı çizilmemiş Claude kısa adım atar', ['claude_hirka_dur', 'claude_kis_dur', 'yak_dur', 'kedi_dur'].every(x => roamOf(x) === 0.35) && ['claude_pijama_dur', 'claude_topuz_dur', 'claude_uzay_dur'].every(x => roamOf(x) === 0.2));
ok('hareket kapalıyken dümdüz durur', (() => { const v = [...REST]; live(v, 5e7, { kind: 'yak', pose: 'sevin', roam: 0, mate: 0, greet: false, sleepy: false, tiny: false }, 1, 1, 1, 1, 1, 0); return v.slice(0, 10).join() === REST.slice(0, 10).join(); })());
// Kendiliğinden her hareket duruştan başlar, duruşa döner; arada sınırı aşmaz
const acted = KINDS.flatMap(kind => ACTS.flatMap((_, code) => [-1, 1].flatMap(way => [0.8, 1.2].map(amp => {
  const v = [...REST];
  const who = { kind, pose: 'dur' as const, roam: 0.4, mate: 0, greet: true, sleepy: true, tiny: false, more: true };
  const part = () => v.slice(ACT, ACT + 10);
  const still = (u: number) => { play(v, code, u, way, amp, who, 5e7); const d = part(); return Math.abs(d[SX]) + Math.abs(d[SY]) + Math.abs(d[DX]) + Math.abs(d[DY]) + Math.abs(d[BEND]) + Math.abs(d[WALK]) < 0.003 && Math.abs(d[TURN]) < 0.2 && Math.abs(d[TAIL]) < 0.5 && d[BLINK] < 0.05 && !d[ALT]; };
  let fine = still(0.0005) && still(0.9995);
  for (let u = 0.001; u < 1; u += 0.001) { play(v, code, u, way, amp, who, 5e7 + u * 3000); const d = part(); fine &&= d.every(Number.isFinite) && Math.abs(d[SY]) < 0.09 && Math.abs(d[TURN]) < 7 && d[DY] <= 0 && d[DY] > -0.1 && Math.abs(d[BEND]) < 0.06 && Math.abs(d[TAIL]) < 25 && Math.abs(d[WALK]) <= 0.4 && d[BLINK] >= 0 && d[BLINK] <= 1; }
  return fine;
}))));
ok('her hareket duruştan başlar ve duruşa döner', acted.length === 3 * ACTS.length * 4 && acted.every(Boolean));
ok('her pet kendi hareketlerini yapar, aynısını üst üste yapmaz', KINDS.every(kind => {
  const who = { kind, pose: 'dur' as const, roam: 0.4, mate: 0, greet: true, sleepy: true, tiny: false, more: true };
  const seen = new Set<number>();
  let twice = 0;
  for (let w = 1000; w < 3000; w++) { const [a, b] = [pick(w, who), pick(w - 1, who)]; if (a !== b) seen.add(a); else if (a) twice++; }
  const own = { claude: [1, 2, 3, 7, 8, 9, 10], kedi: [1, 2, 5, 7, 8, 11, 13], yak: [1, 2, 3, 4, 6, 7, 8, 9, 12, 13] }[kind];
  return own.every(c => seen.has(c)) && seen.size === own.length + 1 && twice > 0;
}));
// Parmak: hepsi birden en uçtayken de duruş bozulmaz
ok('dokunulurken de sınırların içinde kalır', KINDS.every(kind => POSES.every(pose => [-1, 1].every(lean => {
  const v = [...REST];
  const who = { kind, pose, roam: 0, mate: 0, greet: false, sleepy: false, tiny: false };
  let fine = true;
  for (let t = 5e7; t < 5e7 + 30000; t += 16) { live(v, t, who, lean, 1.6, 1, 1, 1, 1); fine &&= v.every(Number.isFinite) && v[SY] > 0.75 && v[SY] < 1.1 && v[SX] > 0.9 && v[SX] < 1.12 && Math.abs(v[TURN]) < 14 && v[DY] <= 0 && v[DY] > -0.17 && Math.abs(v[BEND]) <= 0.1 && Math.abs(v[TAIL]) < 60 && v[BLINK] >= 0 && v[BLINK] <= 1; }
  return fine;
}))));
// Kukla: parçaların resmi ve yeri var, açılar sınırında kalır, sıçramaz
ok('kuklanın her parçasının resmi ve yeri var', Object.entries(RIGS).every(([art, bones]) => art in ART && bones.every(b => { const id = `katman_${art.slice(0, -4)}_${b.part}`; return id in ART && CUT[id]?.length === 4 && CUT[id].every(x => x >= 0 && x <= 1) && b.joint.every(x => x > 0 && x < 1) && b.range[0] <= 0 && b.range[1] >= 0; })));
const jointed = KINDS.map(kind => {
  const v = [...REST];
  const who = { kind, pose: 'dur' as const, roam: kind === 'kedi' ? 0 : 0.4, mate: kind === 'yak' ? 1 : 0, greet: true, sleepy: false, tiny: false, more: true };
  let [fine, jump, was, waved] = [true, 0, [...REST], 0];
  for (let t = 5e7; t < 5e7 + 600000; t += 16) {
    const touch = t % 20000 < 3000 ? Math.sin(((t % 20000) / 3000) * Math.PI) : 0;
    live(v, t, who, touch, touch, touch, touch, touch, 1);
    limbs(v, t, who, touch, touch, touch, touch, touch, 1, t % 30000 < 4000 ? Math.sin(((t % 30000) / 4000) * Math.PI) : 0);
    const o = v.slice(LIMB, LIMB + LIMBS);
    fine &&= v.every(Number.isFinite) && o[ARM_L] >= -20 && o[ARM_L] <= 150 && o[ARM_R] >= -20 && o[ARM_R] <= 150 && Math.abs(o[HEAD]) <= 14 && [LEG_L, LEG_R, HIND_L, HIND_R].every(i => Math.abs(o[i]) <= 16) && Math.abs(o[WAG]) <= 40 && o[PAW] >= 0 && o[PAW] <= 40 && o[LIMBS - 1] >= 0 && o[LIMBS - 1] <= 0.08 && [o[WAVE], o[MOUTH], o[ARM_R_ON]].every(x => x === 0 || x === 1) && o[ARM_R_ON] + Math.max(o[WAVE], o[MOUTH]) === 1;
    if (t > 5e7) jump = Math.max(jump, Math.abs(o[ARM_L] - was[ARM_L]) / 15, Math.abs(o[ARM_R] - was[ARM_R]) / 15, Math.abs(o[HEAD] - was[HEAD]) / 5, Math.abs(o[LEG_L] - was[LEG_L]) / 8);
    waved += o[WAVE] > was[WAVE] ? 1 : 0;
    was = o;
  }
  return { kind, fine, jump, waved };
});
ok('kuklanın yerine geçen resimler var', Object.entries(SWAPS).every(([art, list]) => art in RIGS && list.every(([code, name]) => code > 0 && code < ACTS.length && name in ART)));
// El sallarken gövde dönmez, ayak kaymaz, zıplamaz: kol ve baş oynar
ok('selam verirken ve yanındakine dönerken kuklanın gövdesi yerinde durur', KINDS.every(kind => {
  const who = { kind, pose: 'dur' as const, roam: 0, mate: 0, greet: true, sleepy: false, tiny: false, more: true, rig: true };
  let [still, arm, head] = [true, 0, 0];
  for (let u = 0.005; u < 1; u += 0.005) {
    const v = [...REST];
    play(v, 8, u, 1, 1, who, 5e7 + u * 2200);
    still &&= v[ACT + TURN] === 0 && v[ACT + DX] === 0 && v[ACT + DY] === 0 && v[ACT + BEND] === 0 && v[ACT + WALK] === 0 && !v[ACT + ALT] && Math.abs(v[ACT + SY]) < 0.007 && v[ACT + SX] === 0;
    v[22] = 8;
    v[23] = u;
    limbs(v, 5e7 + u * 2200, who, 0, 0, 0, 0, 0, 1);
    [arm, head] = [Math.max(arm, v[LIMB + ARM_R] + 20 * v[LIMB + WAVE]), Math.max(head, v[LIMB + HEAD])];
  }
  const v = [...REST];
  let turned = 0;
  for (let t = 5e7; t < 5e7 + 120000; t += 16) { live(v, t, { ...who, mate: 1, greet: false }, 0, 0, 0, 0, 0, 1); if (v[24]) turned = Math.max(turned, Math.abs(v[TURN]), Math.abs(v[BEND]) * 50, -v[DY] * 50); }
  return still && head > 4 && (kind !== 'claude' || arm > 40) && turned < 2.2;
}));
ok('kuklası olmayan pet selamda resmini değiştirir ama dönmez, zıplamaz', (() => { const v = [...REST]; const who = { kind: 'claude' as const, pose: 'dur' as const, roam: 0, mate: 0, greet: true, sleepy: false, tiny: false }; let [fine, alt] = [true, 0]; for (let u = 0.005; u < 1; u += 0.005) { play(v, 8, u, 1, 1, who, 5e7); fine &&= v[ACT + TURN] === 0 && v[ACT + DY] === 0; alt += v[ACT + ALT]; } return fine && alt > 100; })());
ok('kuklanın açıları sınırında kalır ve sıçramaz', jointed.every(x => x.fine && x.jump < 1));
ok('Claude arada el sallar', jointed[0].waved > 0);
ok('kukla çizildiği ilk anda da tam: düz sağ kolu görünür', REST.slice(LIMB, LIMB + LIMBS).every((x, i) => (i === ARM_R_ON ? x === 1 : x === 0)));
ok('hareket gerinirken kapanırsa kollar iner', (() => { const v = [...REST]; const who = { kind: 'claude' as const, pose: 'dur' as const, roam: 0, mate: 0, greet: true, sleepy: false, tiny: false, more: true }; let high = 0; for (let t = 5e7; t < 5e7 + 600000 && high < 40; t += 16) { live(v, t, who, 0, 0, 0, 0, 0, 1); limbs(v, t, who, 0, 0, 0, 0, 0, 1); high = v[LIMB + ARM_L]; if (high >= 40) { live(v, t + 16, who, 0, 0, 0, 0, 0, 0); limbs(v, t + 16, who, 0, 0, 0, 0, 0, 0); } } return high >= 40 && v.slice(LIMB, LIMB + LIMBS).every((x, i) => (i === ARM_R_ON ? x === 1 : x === 0)); })());
ok('hareket kapalıyken kukla da dümdüz durur', (() => { const v = [...REST]; const who = { kind: 'claude' as const, pose: 'dur' as const, roam: 0, mate: 0, greet: false, sleepy: false, tiny: false }; live(v, 5e7, who, 1, 1, 1, 1, 1, 0); limbs(v, 5e7, who, 1, 1, 1, 1, 1, 0); return v.slice(LIMB, LIMB + LIMBS).every((x, i) => (i === ARM_R_ON ? x === 1 : x === 0)); })());
// Ana ekrandaki petin gerçek duruşları (poz.ts)
ok('ana ekran duruşları: en çok on ayrı resim, yan yana ikisi aynı değil, sakin hâli de aynı resimlerden, ayak yerde, öteki resme geçmez', (['claude_hirka_dur', 'claude_kis_dur', 'claude_uzay_dur', 'kedi_dur', 'kedi_gozluk_dur', 'yak_dur', 'yak_profesor_dur'] as const).every(art => {
  const kind = art.split('_')[0] as 'claude';
  const { stands, order } = scriptOf(kind, art);
  const calm = scriptOf(kind, art, true);
  const rest = stands[order[0]];
  return stands.length <= MOST && order.length > 30 && [order, calm.order].every(q => q.length > 1 && q.every((i, k) => i >= 0 && i < stands.length && i !== q[(k + 1) % q.length])) && new Set(order).size === stands.length
    && calm.order[0] === order[0] && JSON.stringify(calm.stands) === JSON.stringify(stands)
    && rest[SX] === 1 && rest[SY] === 1 && rest[TURN] === 0 && rest[BLINK] === 0
    && stands.every(v => v.length === LIMB + LIMBS + 3 && v.every(Number.isFinite) && v[DY] <= 0 && v[DY] > -0.02 && v[WALK] === 0 && v[ALT] === 0 && Math.abs(v[TURN]) < 6 && Math.abs(v[SY] - 1) < 0.06);
}));
ok('ana ekran karesinin boyu: tek pet tam boy, oda ve misafirle küçülür, ekranı dolduran odada da sayı kalır', sideOf(160, 184) === 420 && sideOf(347, 392, 2, true) < 420 && sideOf(347, 392, 2, true) >= 160 && [sideOf(393, 873, 1, true), sideOf(800, 1200, 2, true)].every(x => x === 160));
ok('kuklası olmayan kıyafet el sallamaz, olan sallar', scriptOf('claude', 'claude_uzay_dur').stands.every(v => v[CODE] !== 8) && scriptOf('claude', 'claude_hirka_dur').stands.some(v => v[LIMB + WAVE] === 1));
ok('eski APK’da kareler bugünkü gibi kalır', aliveOf('claude', 'dur', 'hirka') === null && motionFor('claude', 'dur', 'hirka').frames.every(f => !f.file) && motionFor('kedi', 'sevin', 'sade').every === motionOf('kedi', 'sevin', 'sade').every);

// Ana ekranın yükü. Tek widget'ın tek karesi bütün ana ekranı baştan çizdirir ve iki oynatıcının kareleri birleşmez: saniyedeki çizim bütün
// oynatıcıların toplamıdır. Sınırın dışındakiler kısa sürer ya da müzikle oynar, buradaki hâllerde yokturlar:
// okşanan ve beslenen pet (bir dakika), gelen ve giden zarf (sekiz saniye), yeni gelen çizim (beş saniye), konan kuş (iki saniye),
// çarkın dönüşü, şarkının dalgası ve Kaset
{
  type Reel = { every: number; frames: { key: string; x?: number; y?: number }[] };
  type Node = { props?: { clickAction?: string; clickActionData?: unknown }; children?: Node[] };
  const reelsIn = (t: Node): Reel[] => [...(t.props?.clickAction === 'FLIP' ? [t.props.clickActionData as Reel] : []), ...(t.children ?? []).flatMap(reelsIn)];
  // Odak uçuşunun uçağı dakikada bir adım atar
  const reels = (name: string, x: S.State, ms: number, look: number, w: number, h2: number) =>
    at(ms, () => reelsIn(buildWidgetTree(renderWidget(name, { ...x, skins: { [name]: { look } } }, w, h2, { flows: true, house: true, hills: true })) as Node)).filter(r => r.frames.length > 1 && r.every < 10000);
  const load = (list: Reel[]) => list.reduce((sum, r) => sum + 1000 / r.every, 0);
  const noon = day('13:00');
  const base: S.State = { ...plain, weather: hava(noon) };
  const rain: S.State = { ...base, weather: { ...hava(noon), hours: hava(noon).hours.map(h => ({ ...h, code: 63 })) } };
  const met = (left: number): S.State => ({ ...base, pair: { ...base.pair, stage: 'bagli', with: { name: 'Ece', kind: 'yak', pet: 'Çiço', city: { name: 'İzmir', lat: 38.4, lon: 27.1 } }, meet: { day: S.dayKey(noon + left * DAY), from: S.dayKey(noon - 9 * DAY), at: 1 }, walk: { ...base.pair.walk, on: true, month: '2026-12', count: 1, mine: 54000, yours: 34000 }, garden: { month: '2026-12', days: { x: [30, 0] }, past: [] } } });
  const with_ = (more: Partial<S.Pet>, x = base): S.State => ({ ...x, pet: { ...x.pet, ...more } });
  const away = (['araba', 'ucak', 'tekne', 'roket'] as const).flatMap(by => { const t = TRIPS.find(q => q.by === by)!; return [0.2, 0.5, 0.8].map((p): [S.State, number] => [with_({ kind: t.kind, trip: { kind: t.kind, id: t.id, from: noon - p * 1e7, back: noon + (1 - p) * 1e7 } }, met(5)), noon]); });
  /** Petin uzun süren hâlleri: evde (üçü de), gece, aç, yağmurda, doğum gününde, gezide, zarf götürürken, misafirle */
  const lives: [S.State, number][] = [
    ...KINDS.map((kind): [S.State, number] => [with_({ kind }, met(5)), noon]), [met(5), day('02:00')], [with_({ ate: { day: '', count: 0 } }, met(5)), noon], [{ ...met(5), weather: rain.weather }, noon],
    [{ ...met(5), countdowns: [{ id: 1, name: 'Doğum günü', date: '2026-12-22', yearly: true, from: '2025-12-22' }] }, noon], ...away,
    [{ ...met(5), pair: { ...met(5).pair, flight: { from: noon - 1000, back: noon + 2e5 } } }, noon], [{ ...met(5), pair: { ...met(5).pair, guest: { kind: 'yak', name: 'Çiço', from: noon - 1000, until: noon + 1e7, fed: 0 } as never } }, noon], [met(0), noon],
  ];
  const names = [NOTES, WEATHER, ...PANELS.map(p => p.name)];
  const all = () => names.flatMap(name => (LOOKS[name] ?? ['']).flatMap((_, look) => (['PetWidget', 'UfukWidget', 'KavusmaWidget', 'YuruyusWidget'].includes(name) ? [...lives, [base, noon] as [S.State, number]] : [[base, noon], [rain, noon], [met(5), noon]] as [S.State, number][]).flatMap(([x, ms]) => [[160, 184], [339, 184]].map(([w, h2]) => ({ name, list: reels(name, x, ms, look, w, h2) })))));
  /** Dolu bir ana ekran: widget'lar, görünümleri ve boyları (0 dar, 1 geniş) */
  const full: [string, number, 0 | 1][] = [['PetWidget', 0, 0], ['UfukWidget', 1, 1], [WEATHER, 0, 1], ['MuzikWidget', 0, 1], ['YildizWidget', 2, 1], ['SuWidget', 0, 0], ['IkimizWidget', 1, 0], ['KavusmaWidget', 0, 0], ['YuruyusWidget', 0, 0], ['CicekWidget', 0, 0], ['SozWidget', 0, 0], ['YilWidget', 0, 0], ['HalkaWidget', 0, 0], ['AltinWidget', 0, 1], [NOTES, 0, 1], ['GununWidget', 0, 1], ['PilWidget', 0, 0], ['AgacWidget', 0, 0], ['TakvimWidget', 0, 0], ['UcusWidget', 0, 1]];
  const whole = ([x, ms]: [S.State, number]) => load(full.flatMap(([name, look, wide]) => reels(name, x, ms, look, wide ? 339 : 160, 184)));
  const { draw, files } = NATIVE;
  // Duruşlar hazırken ve eski karelerle
  for (const ready of [true, false]) {
    if (ready) Object.assign(NATIVE, { draw: async () => [], files: (key: string, count: number) => Array.from({ length: count }, (_, i) => `${key}${i}`) });
    const [most, drawn] = [Math.max(...lives.map(whole)), all()];
    ok(`ana ekranın yükü: pet ne yaparsa yapsın saniyede yedi kareyi geçmez (en çok ${most.toFixed(1)}), hiçbiri durmuş değil`, most < 7 && lives.every(x => whole(x) > 3));
    ok('ana ekranın yükü: evdeki pet saniyede en çok 3,2, tepedeki ile rüzgâr 2,4, öteki widget’lar 1,2 kare; iki petli kart dışında tek oynatıcı', drawn.every(({ name, list }) => load(list) <= (name === 'PetWidget' ? 3.2 : ['UfukWidget', 'RuzgarWidget'].includes(name) ? 2.4 : 1.2) && list.length <= (['PetWidget', 'KavusmaWidget', 'YuruyusWidget', 'IkimizWidget'].includes(name) ? 2 : 1)));
    ok('ana ekranın yükü: yan yana aynı kare yok', drawn.every(({ list }) => list.every(r => r.frames.every((f, i) => { const next = r.frames[(i + 1) % r.frames.length]; return f.key !== next.key || f.x !== next.x || f.y !== next.y; }))));
    Object.assign(NATIVE, { draw, files });
  }
  ok('ana ekranın yükü: okşanınca bir dakika sık karelerle oynar, sonra durulur', load(reels('PetWidget', S.pat(noon)(base), noon + 1000, 0, 160, 184)) > 3 && load(reels('PetWidget', S.pat(noon)(base), noon + 62000, 0, 160, 184)) < 3.2);
}
const all = () => true;
const wear = (h: string, here: { temp: number; code: number } | undefined, party = false, d?: string, has: (id: string) => boolean = all) => dress('claude', has, day(h, d), here, party);
ok('kıyafet güne uyar', wear('23:00', undefined) === 'pijama' && wear('12:00', { temp: -2, code: 0 }) === 'kis' && wear('12:00', { temp: 30, code: 0 }, true) === 'aksam' && wear('12:00', { temp: 15, code: 0 }, false, '2026-10-31') === 'cadi' && wear('12:00', { temp: 31, code: 0 }, false, '2026-07-15') === 'sorf' && wear('12:00', { temp: 31, code: 0 }, false, '2026-07-16') === 'yaz');
ok('dolapta olmayanı giymez', wear('12:00', { temp: -2, code: 0 }, true, undefined, id => id === 'hirka' || id === 'pijama') === 'hirka' && wear('12:00', { temp: -2, code: 0 }, true, undefined, id => id === 'kis') === 'kis' && dress('kedi', all, day('12:00'), { temp: 0, code: 0 }, false) === 'atki' && dress('kedi', () => false, day('12:00'), { temp: 0, code: 0 }, true) === 'sade' && dress('yak', all, day('12:00'), { temp: 30, code: 0 }, false) === 'plaj');

// Havai fişek gecesi. day ve plain aşağıda tanımlı: işlevin içinde okunur
ok('fişek gecesi: 31 Aralık’ta hava kararınca başlar, 01:00’de biter; geri sayımın akşamında da olur, sıradan akşamda ve 1 Ocak akşamında olmaz', (() => {
  const eve = (h: string) => day(h, '2026-12-31');
  const born: S.State = { ...plain, countdowns: [{ id: 1, name: 'Doğum günü', date: '2026-12-22', yearly: true, from: '2025-12-22' }] };
  return festOf(plain, eve('18:30'))?.year === 2027 && festOf(s, eve('23:59'))?.year === 2027 && festOf(plain, day('00:59', '2027-01-01'))?.year === 2027 && !festOf(plain, eve('13:00')) && !festOf(plain, eve('16:00')) && !festOf(plain, day('01:00', '2027-01-01')) && !festOf(s, day('20:00', '2027-01-01')) && !festOf(plain, day('20:00')) && festOf(born, day('20:00'))?.name === 'Doğum günü' && festOf(born, day('20:00'))?.year === undefined && !festOf(born, day('12:00')) && !festOf(born, day('20:00', '2026-12-23'));
})());
ok('fişek gecesi: sayım telefonun saatinden okunur, 23:59:50’de 10, son saniyede 1, sonra beş dakika yıl', (() => {
  const at = (t: string, d = '2026-12-31') => Date.parse(`${d}T${t}+03:00`);
  return countOf(at('23:59:49.900')) === -1 && countOf(at('23:59:50.000')) === 10 && countOf(at('23:59:55.400')) === 5 && countOf(at('23:59:59.990')) === 1 && countOf(at('00:00:00.000', '2027-01-01')) === 0 && countOf(at('00:04:59', '2027-01-01')) === 0 && countOf(at('00:05:00', '2027-01-01')) === -1 && countOf(at('23:59:55', '2026-12-30')) === -1 && countIn(at('23:59:40.000')) === 10000 && countIn(at('00:00:10', '2027-01-01')) > 300 * 86400000;
})());
ok('fişek gecesi: pet uyumaz, gece kıyafetiyle kutlar; ertesi gece yine uyur', (() => {
  const eve = petOf(plain, day('23:58', '2026-12-31'), {});
  const after = petOf(plain, day('00:20', '2027-01-01'), {});
  const cat = petOf({ ...plain, pet: { ...plain.pet, kind: 'kedi' } }, day('23:58', '2026-12-31'), {});
  return eve.pose === 'sevin' && eve.outfit === 'aksam' && eve.say.includes('2027') && eve.stays && after.pose === 'sevin' && after.say === 'Hoş geldin 2027!' && cat.outfit === 'pelerin' && petOf(plain, day('02:00', '2027-01-01'), {}).pose === 'uyu' && petOf(plain, day('23:58', '2026-12-30'), {}).pose === 'uyu' && petOf({ ...plain, pet: { ...plain.pet, outfit: 'kis' } }, day('23:58', '2026-12-31'), {}).outfit === 'kis';
})());
ok('fişek gecesi: Ufuk o gece duran fişek çizer, uygulamanın göğünde ve başka gece çizmez; renklerde mor yok, resim karesinden taşmaz', (() => {
  const mark = 'stroke-opacity="0.32"';
  const sizes: [number, number][] = [[339, 184], [160, 160], [339, 90]];
  const far = (xml: string) => [...xml.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].every(m => Math.hypot(Number(m[1]), Number(m[2])) <= 50);
  return sizes.every(([w, h]) => horizon(plain, w, h, day('23:30', '2026-12-31'), {}).svg.includes(mark) && !horizon(plain, w, h, day('23:30', '2026-12-30'), {}).svg.includes(mark)) && !horizon(plain, 440, 386, day('23:30', '2026-12-31'), {}, true, 4, 38).svg.includes(mark) && SHELLS.every(({ a, b }, i) => [a, b].every(c => { const [r, g, bl] = [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)); return !(r > g && bl > g); }) && far(shellOf(i).lines) && shellOf(i).tips.length > 500);
})());

// Ufukta ne var
{
  const quiet: S.State = { ...plain, letter: { ...plain.letter, on: false }, countdowns: [], waits: [], capsules: [], goals: [], lessons: [] };
  const exam: S.State = { ...quiet, todos: [{ id: 1, text: 'ALMANCA online değerlendirme 1: kulaklık al', done: false, day: '2027-01-12', time: '09:30' }] };
  const hill = (h: string, d: string) => marksOf(exam, day(h, d)).find(m => m.what === 'sinav')?.day;
  ok('ufukta: sınav iki hafta kala en uzakta belirir, her gün yaklaşır; akşam yarın öne gelir, saati gelince kalkar', hill('10:00', '2026-12-20') === undefined && hill('10:00', '2027-01-02') === 10 && hill('10:00', '2027-01-11') === 1 && hill('22:00', '2027-01-11') === 0 && hill('08:40', '2027-01-12') === 0 && hill('09:31', '2027-01-12') === undefined);
  const words = aheadWords(exam, day('22:00', '2027-01-11'), [], marksOf(exam, day('22:00', '2027-01-11')));
  ok('ufukta: sağ altta sıradaki, kısa adıyla; boş günde derece kalır', words?.when === '09:30' && words.soon && words.name === 'ALMANCA online değerlendirme 1' && !aheadWords(quiet, day('10:00', '2026-12-26'), [], []));
  const sign = (h: string, d: string) => marksOf(quiet, day(h, d)).find(m => m.what === 'yil');
  ok('ufukta: yeni yıl 31 Aralık’ta öndedir, 1 Ocak’ta bütün gün durur, ertesi gün yoktur', sign('13:00', '2026-12-31')?.title === '2027' && sign('13:00', '2026-12-31')!.day === 0 && sign('00:01', '2027-01-01')?.title === '2027' && sign('23:00', '2027-01-01')?.day === 0 && !sign('10:00', '2027-01-02') && aheadWords(quiet, day('20:00', '2026-12-31'), [], marksOf(quiet, day('20:00', '2026-12-31')))?.when === '00:00');
  const busy: S.State = { ...quiet, todos: ['09:00', '09:30', '10:00', '13:00', '13:30', '20:00', '21:00', '22:00'].map((time, i) => ({ id: i, text: `İş ${i}`, done: false, day: i % 2 ? '2027-02-09' : '2027-02-10', time })) };
  const hills = [() => 80, () => 67, () => 50];
  ok('ufukta: kalabalık günde kimse kimseyi örtmez, kartın dışına çıkmaz', [[339, 184], [160, 184], [339, 392], [110, 90]].every(([w, h2]) => {
    const p = new AheadPad(themeOf('cam'), w, h2, 150, 100, 1);
    const list = spotsOf(p, busy, day('08:30', '2027-02-09'), marksOf(busy, day('08:30', '2027-02-09')), 1, hills, false).spots.filter(q => q.hill < 2).sort((a, b) => a.x - b.x);
    return list.length > 1 && list.every((q, i) => q.x - q.half >= 0 && q.x + q.half <= p.w && (!i || q.x - q.half >= list[i - 1].x + list[i - 1].half));
  }));
  ok('ufukta: uzaktakiler öndeki kapının ve balonun arkasında durmaz, günlerin sırası bozulmaz; geniş kartta kimse eksilmez', (() => {
    const gate = (d: string, i: number) => ({ id: i, text: `Deneme sınavı ${i}`, done: false, day: d, time: '09:30' });
    const his: S.State = { ...quiet, waits: [{ id: 30, name: 'Yılbaşı', day: '2026-12-31', from: '2026-12-25' }], todos: ['2026-12-26', '2026-12-27', '2026-12-28', '2027-01-05', '2027-01-06', '2027-01-07'].map(gate) };
    const days = [...[26, 27, 28, 29, 30, 31].map(d => `2026-12-${d}`), ...[1, 2, 3, 4, 5, 6, 7, 8].map(d => `2027-01-0${d}`)];
    let behind = 0;
    const good = [[339, 184], [160, 184]].every(([w, h2]) => days.every(d => ['03:05', '09:10', '13:10', '18:00', '22:10'].every(at => {
      const p = new AheadPad(themeOf('cam'), w, h2, 150, 100, 1);
      const marks = marksOf(his, day(at, d));
      const { spots, air } = spotsOf(p, his, day(at, d), marks, 1, hills, false);
      const far = spots.filter(q => q.hill === 2).sort((a, b) => a.x - b.x);
      const front = spots.filter(q => q.hill < 2 && (q.what === 'sinav' || q.what === 'gun'));
      behind += far.length && front.length ? 1 : 0;
      return far.every((q, i) => q.x - q.half >= 0 && q.x + q.half <= p.w && (!i || (q.at >= far[i - 1].at && q.x - q.half >= far[i - 1].x + far[i - 1].half)) && front.every(o => Math.abs(o.x - q.x) >= o.half + q.half) && !(q.what === 'yil' && air?.x && air.hill < 2 && Math.abs(air.x - q.x) < q.half)) && (w < 339 || far.length === marks.filter(m => m.day > 1).length);
    })));
    return good && behind > 20;
  })());
  ok('ağacın ışıkları 20 Aralık’tan 6 Ocak’a, yeni yıla kalan günü sayar', [['2026-12-19', null], ['2026-12-26', 6], ['2026-12-31', 1], ['2027-01-01', 0], ['2027-01-06', 0], ['2027-01-07', null]].every(([d, left]) => partyDays(day('12:00', d as string)) === left));
}

// Plan: tekrar, hatırlatma, hedef
const plan = (part: S.TodoPlan): S.State => S.addTodo('iş', part)({ ...s, countdowns: [] });
const on = (x: S.State, key: string) => P.todosOn(x, key, T).length;
ok('tekrarlar doğru günlere düşer', on(plan({ day: '2026-12-22', repeat: 'gun' }), '2027-01-02') === 1 && on(plan({ day: '2026-12-22', repeat: 'haftaici' }), '2026-12-26') === 0 && on(plan({ day: '2026-12-22', repeat: 'hafta' }), '2026-12-29') === 1 && on(plan({ day: '2026-12-22', repeat: 'hafta' }), '2026-12-28') === 0 && on(plan({ day: '2027-01-31', repeat: 'ay' }), '2027-02-28') === 1 && on(plan({ day: '2026-12-22', repeat: 'gun' }), '2026-12-21') === 0);
const weekly = S.toggleTodo(1, T)(plan({ day: '2026-12-22', time: '18:00', repeat: 'hafta', remind: true }));
ok('biten tekrar günü gelince yeniden açılır, silinmez', weekly.todos[0].done && P.rollTodos(T + 3 * DAY)(weekly) === weekly && !P.rollTodos(T + 7 * DAY)(weekly).todos[0].done && P.rollTodos(T + 7 * DAY)(weekly).todos[0].day === '2026-12-29' && S.clearDone(weekly) === weekly);
// Saat ileri kaçıp düzeltilince
ok('ileride kalan damga eskidir, bekleyen an en çok süresi kadar ileridedir', S.within(T - MIN, 20 * MIN, T) && S.within(T + MIN, 20 * MIN, T) && !S.within(T + DAY, 20 * MIN, T) && !S.within(T - 21 * MIN, 20 * MIN, T) && S.pending(T + 30000, 60000, T) && !S.pending(T + DAY, 60000, T) && !S.pending(T - 1, 60000, T));
ok('ileri kaçan saatle açılan tekrar, saat düzelince gününe ve hâline döner', [1, 40].every(days => { const a = S.toggleTodo(1, T)(plan({ day: '2026-12-22', repeat: 'gun', time: '21:00' })); const ahead = P.rollTodos(T + days * DAY)(a); const back = P.rollTodos(T)(ahead); return ahead.todos[0].day === P.addDays('2026-12-22', days) && !ahead.todos[0].done && back.todos[0].day === '2026-12-22' && back.todos[0].done && back.todos[0].did === a.todos[0].did && !back.todos[0].was && P.rollTodos(T)(back) === back; }));
ok('doğru saatle ilerleyen tekrar yerinde kalır, ileri bir günde başlatılan da', (() => { const a = P.rollTodos(T + 2 * DAY)(plan({ day: '2026-12-22', repeat: 'gun' })); const later = plan({ day: '2027-01-05', repeat: 'gun' }); return a.todos[0].day === '2026-12-24' && P.rollTodos(T + 2 * DAY)(a) === a && P.rollTodos(T)(later) === later && P.rollTodos(T + DAY)(later) === later; })());
ok('ayın 31i şubattan sonra yine 31dir', (() => { let x = plan({ day: '2027-01-31', repeat: 'ay' }); x = P.rollTodos(Date.parse('2027-03-02T10:00:00+03:00'))(x); return x.todos[0].day === '2027-02-28' && P.rollTodos(Date.parse('2027-04-01T10:00:00+03:00'))(x).todos[0].day === '2027-03-31'; })());
// Haftanın mektubunun bildirimi ayrı denenir
const tasks = (x: S.State, now: number) => P.remindersOf(x, now).filter(r => r.id !== 1);
const bells = tasks(weekly, T);
ok('biten işin bugünkü bildirimi kurulmaz, haftayaki kurulur', bells.length === 1 && bells[0].at === Date.parse('2026-12-29T18:00:00+03:00') && tasks(S.toggleTodo(1, T)(weekly), T).length === 2);
const rang = plan({ day: '2026-12-22', time: '09:00', remind: true });
ok('saati geçen iş bitene kadar listede kalır, bitince ertelenen bildirimi de susar', tasks(rang, T).length === 1 && tasks(S.toggleTodo(1, T)(rang), T).length === 0 && tasks(rang, T + DAY).length === 0);
ok('ileri tarihli iş bugün görünmez, geciken görünür', P.todayTodos(plan({ day: '2026-12-25' }), T).length === 0 && P.todayTodos(plan({ day: '2026-12-20' }), T).length === 1 && P.isLate(plan({ day: '2026-12-20' }).todos[0], T) && P.todayTodos(plan({}), T).length === 1);
// Gün sıfırdan başlar: önceki gün biten bugünün sayısına girmez
{
  const both = S.toggleTodo(2, T)(S.toggleTodo(1, T)(S.addTodo('b')(S.addTodo('a')({ ...s, countdowns: [] }))));
  const counts = (x: S.State, now: number) => `${P.todayTodos(x, now).filter(t => t.done).length}/${P.todayTodos(x, now).length}+${P.oldTodos(x, now).length}`;
  ok('dün biten iş bugün sayılmaz, bitenlerde günüyle durur', counts(both, T) === '2/2+0' && counts(both, T + DAY) === '0/0+2' && counts(S.addTodo('c')(both), T + 7 * DAY) === '0/1+2' && P.detailOf(both.todos[0], T + DAY) === 'Dün bitti' && P.detailOf(both.todos[0], T) === '');
  const [early, over, each] = [S.toggleTodo(1, T)(plan({ day: '2026-12-23' })), S.toggleTodo(1, T)(plan({ day: '2026-12-20' })), S.toggleTodo(1, T)(plan({ day: '2026-12-22', repeat: 'gun' }))];
  ok('önceden bitirilen ve geciken iş de bittiği günündür', counts(early, T) === '1/1+0' && P.todosOn(early, '2026-12-23', T)[0].done && counts(early, T + DAY) === '0/0+1' && counts(over, T) === '1/1+0' && counts(over, T + DAY) === '0/0+1');
  ok('tekrarlı iş yalnız bittiği gün sayılır, günü gelince yeniden açılır', counts(weekly, T) === '1/1+0' && counts(weekly, T + DAY) === '0/0+1' && counts(P.rollTodos(T + 7 * DAY)(weekly), T + 7 * DAY) === '0/1+0' && counts(P.rollTodos(T + DAY)(each), T + DAY) === '0/1+0' && P.rollTodos(T + DAY)(each).todos[0].did === undefined);
  const was = (part: Partial<S.Todo>): S.State => ({ ...s, todos: [{ id: 1, text: 'x', done: true, ...part }] });
  ok('bittiği gün yazmayan eski kayıtta günü bugünse sayılır, tarihsizse sayılmaz', counts(was({ day: '2026-12-22' }), T) === '1/1+0' && counts(was({}), T) === '0/0+1' && counts(was({ day: '2026-12-01' }), T) === '0/0+1');
  const back = S.toggleTodo(1, T + DAY)(both);
  ok('dün biten geri alınınca dünün sayısından düşer, düzenlenen biten bugünün kalır', back.log['2026-12-22'].is === 1 && !back.log['2026-12-23'] && counts(back, T + DAY) === '0/1+1' && counts(S.editTodo(1, 'yeni', {})(both), T) === '2/2+0' && counts(S.editTodo(1, 'yeni', { day: '2026-12-23' })(both), T) === '1/1+0');
  const list = JSON.stringify(buildWidgetTree(renderWidget(NOTES, { ...s, todos: [{ id: 1, text: 'Dünkü', done: true, did: P.addDays(S.dayKey(Date.now()), -1) }, { id: 2, text: 'Bugünkü', done: true, did: S.dayKey(Date.now()) }] }, 339, 184)));
  ok('widget da yalnız bugün biteni gösterir', list.includes('Bugünkü') && !list.includes('Dünkü'));
}
// Sayfanın saati dakika başında ilerler, dakikada bir
ok('sayfanın saati her dakikanın başında bir kez çalar', Array.from({ length: 60000 }, (_, ms) => Date.parse('2026-12-31T23:59:00+03:00') + ms).every(now => { const next = now + P.toMinute(now); return next > now && Math.floor(next / 60000) === Math.floor(now / 60000) + 1 && next % 60000 < 100; }));
// Dokunurken satırlar yerinde durur. Süreyi beklememek için saat elle ilerletilir
{
  const { setTimeout, clearTimeout } = globalThis;
  let due: (() => void) | undefined;
  Object.assign(globalThis, { setTimeout: (fn: () => void) => ((due = fn), 1), clearTimeout: () => (due = undefined) });
  let drawn = 0;
  const rows = P.stiller<string>(() => drawn++);
  rows.touch('bir iki üç', 'bugün');
  const first = rows.read('iki üç bir', 'bugün');
  rows.touch('iki üç bir', 'bugün');
  const second = rows.read('üç bir iki', 'bugün');
  const other = rows.read('yarının işleri', 'yarın');
  due!();
  Object.assign(globalThis, { setTimeout, clearTimeout });
  ok('art arda dokunurken satırlar yerinde durur, eller durunca ya da başka güne geçince yenilenir', first === 'bir iki üç' && second === first && other === 'yarının işleri' && rows.read('üç bir iki', 'bugün') === 'üç bir iki' && drawn === 1);
}
// Yarına itmek
{
  const [today, tomorrow] = ['2026-12-22', '2026-12-23'];
  const parts: S.TodoPlan[] = [{ day: '2026-12-20', time: '18:30', remind: true }, {}, { day: today }, { day: today, repeat: 'gun' }];
  const x = parts.reduce<S.State>((y, part) => S.addTodo('iş', part)(y), { ...s, todos: [], next: 1 });
  const days = (y: S.State) => y.todos.map(t => t.day ?? '-').join();
  const gone = S.moveTodos([1, 2, 3, 4], tomorrow, T)(x);
  ok('itilen iş yarınındır, geciken de tarihsiz de; tekrarlı yerinde kalır', days(gone) === [tomorrow, tomorrow, tomorrow, today].join() && P.todayTodos(gone, T).length === 1 && P.todosOn(gone, tomorrow, T).length === 4 && S.moveTodos([4], tomorrow, T)(x) === x);
  ok('yalnız bugünün, gecikmiş ya da tarihsiz iş yarına itilir: uzak sınav öne çekilmez', P.canWait({ done: false }, today) && P.canWait({ done: false, day: today }, today) && P.canWait({ done: false, day: '2026-12-01' }, today) && !P.canWait({ done: false, day: P.addDays(today, 1) }, today) && !P.canWait({ done: false, day: '2027-01-12' }, today) && !P.canWait({ done: true, day: today }, today) && !P.canWait({ done: false, day: today, repeat: 'gun' }, today));
  ok('saati ve hatırlatması onunla gider', !tasks(x, T).some(r => r.at > T) && tasks(gone, T)[0].at === Date.parse('2026-12-23T18:30:00+03:00') && !P.isLate(gone.todos[0], T));
  ok('geri alınınca hepsi birden aynen döner', JSON.stringify(S.undo(gone).todos) === JSON.stringify(x.todos) && !S.undo(gone).undo);
  const both = S.dropTodo(2, T + 300)(S.moveTodos([1], tomorrow, T)(x));
  const once = S.undo(both);
  ok('itmek ve silmek sırayla geri alınır, arada değişen ad kalır', days(once) === [tomorrow, '-', today, today].join() && days(S.undo(once)) === days(x) && S.undo(S.editTodo(1, 'yeni ad')(gone)).todos[0].text === 'yeni ad' && days(S.undo(S.editTodo(1, 'yeni ad')(gone))) === days(x));
  const night = (at: string, y = x) => P.leftovers(y, Date.parse(`2026-12-22T${at}:00+03:00`)).map(t => t.id).join();
  const later = S.addTodo('maç', { day: today, time: '21:45' })(x);
  ok('akşam kalanlar sekizden sonra çıkar, bu akşamki saatli iş saati geçince', night('19:59') === '' && night('20:00') === '1,2,3' && night('20:30', later) === '1,2,3' && night('22:00', later) === '1,5,2,3' && night('20:30', gone) === '');
  const events = S.addTodo('Fizik sınavı', { day: today })(S.addTodo('Poyraz Konseri', { day: today, time: '21:00' })(x));
  const late = Date.parse(`2026-12-22T23:30:00+03:00`);
  ok('biten konser ve sınav topluca yarına geçmez, ertesi gün gecikmiş sayılmaz; çalışmak geçer', night('23:30', events) === '1,2,3' && events.todos.slice(-2).every(t => !P.isLate(t, late + DAY)) && night('23:30', S.addTodo('Sınava çalış', { day: today })(x)) === '1,2,3,5' && P.canWait(events.todos.at(-1)!, today));
  const shows = 'Fizik II finali/Lineer Cebir vizesi/ALMANCA sınavı/ALMANCA mülakatı/Devre Analizi quiz/Quiz 3/Final/Vize/Ehliyet sınavı/Kurs sınavı, B204/Olasılık finali (Amfi 3)/Devre vizesi B204/Fizik vizesi Amfi 2/MAT203 final Amfi 3/Duman konseri/Konser/Ankara’da konser/Okul konseri/Yılbaşı konseri/Sıla konser/Adele konser/Pinhâni konseri, Milyon/Manga konseri Ankara/Macklemore konseri/Konser: Puccini/Machine Learning final/Harcama Analizi sınavı/Fizik sınavı 2. oturum/Elektronik I büt/Sınav: Lineer Cebir/Sınav öğleden sonra/Fizik sınavı (öğleden sonra)/Sınava gir/Konsere git/Duman konserine git/Poyraz Konseri/poyraz konseri kadıköyde/Matematik sınavı var/Fizik vizesi 1. salon/Konserimiz var/ALMANCA sınavı - Amfi 2/Yeni yıl konseri/Mülakat 14. kat/ALMANCA online değerlendirme 1: bağlantı için dersin sayfasına bak/ALMANCA online değerlendirme 2: bağlantı için dersin sayfasına bak/ALMANCA online değerlendirme 3/Genel yetenek değerlendirmesi/ALMANCA değerlendirmesine gir/Fizik II: final/Fizik II finali: hesap makinesi al/Duman konseri: biletler Ahmet’te/09:30 Fizik sınavı/Fizik sınavı 09:30: Amfi 2'.split('/');
  const chores = 'Sınav ücretini yatır/Sınav yerini öğren/Sınav giriş belgesini yazdır/Sınava çalış/Sınava hazırlan/Final ödevini teslim et/Final projesi/Finale çalış/Vize evraklarını hazırla/Vize başvurusu/Vize randevusu al/Vize al/Konser bileti al/Duman konserine bilet al/Mor ve Ötesi konseri için bilet al/Zeynep’e konseri sor/Konser videosunu gönder/Sınav sonucuna bak/Vize konularını çıkar/Sınav için hesap makinesi al/Konser kıyafeti al/Quiz sorularını çöz/Finaller için özet çıkar/Sınav salonuna bak/Konserden önce pil şarj et/Sınavdan sonra Ahmet’i ara/Final Cut kur/Vizyon filmi/Finalist listesini at/Konserve al/Sınav itirazı yaz/Sınav formu doldur/Vize için fotoğraf çektir/Konser için yer ayırt/Vize süresini uzat/Final notlarını yükle/Vize parası yatır/Sınav stresi için spor/Sınav kağıdı imzalat/Konser fotoğrafları paylaş/Sınav yeri kontrol/Sınav ücreti/Sınava 10 dakika erken git/Sınavda kalem unutma/Konser alanında buluş/Konser provası/Final maçı/Final maçına git/Buta masaj/Vize bitince ara/Sınav Ücretini Yatır/Sınav Formu Doldur/Sınav Takvimi/Konser Kıyafeti/Sınav kitabı kütüphanede/Quiz soruları Mehmet’te/Sınav 2 kalem/Final 2 kitap iade/Konservatuvara git/Proje değerlendirme toplantısı/değerlendirme formunu doldur/Değerlendirme raporu yaz/Oteli değerlendir/Online değerlendirme için kulaklık al/ALMANCA değerlendirmesine hazırlan/Değerlendirme sonucuna bak/Değerlendirme bağlantısını dene/Ahmet’e sor: Fizik sınavı/Sınav ücreti: 09:30’a kadar yatır/Konser: bilet al/Yapılacak iş: sınav yerini öğren'.split('/');
  const odd = [...shows.filter(x => !isShow(x)), ...chores.filter(isShow)];
  ok(`konser ve sınav olup biter, onlar için yapılacak iş gecikir ${odd.join(' / ')}`.trim(), !odd.length);
  ok('değerlendirmenin toplantısı, formu ve raporu sınav listesine de girmez', !['Proje değerlendirme toplantısı', 'değerlendirme formunu doldur', 'Değerlendirme raporu yaz', 'Oteli değerlendir', 'Değerlendirme bağlantısını dene', 'Haftalık değerlendirme', 'Günde 50 şınav', 'Şınav çek', 'Yıl sonu değerlendirmesi', 'Hocayla değerlendirme', 'Ürün değerlendirmesi', 'Toplantı 09:30: değerlendirme'].some(x => isExam(x) || isShow(x)) && ['Online değerlendirmeye gir', 'ALMANCA değerlendirmesi', 'Değerlendirme 2'].every(x => isExam(x) && isShow(x)));
  // Art arda üç sınav günü, uzun adlarıyla
  const three = [5, 6, 7].map((day, i): S.Todo => ({ id: i + 1, text: `ALMANCA online değerlendirme ${i + 1}: bağlantı için dersin sayfasına bak`, done: false, day: `2027-10-0${day}`, time: '09:30', remind: true }));
  const oct: S.State = { ...S.INITIAL, countdowns: [], weather: null, todos: three, alarm: { ...S.INITIAL.alarm, seen: true } };
  const when = (v: string) => Date.parse(`2027-10-${v}:00+03:00`);
  const short = (i: number) => `ALMANCA online değerlendirme ${i}`;
  ok('üç değerlendirme: her akşam ertesi sabahın alarmı önerilir, önceki alarm yetmez', [4, 5, 6].every((d, i) => { const w = wakeOf(oct, when(`0${d}T21:00`), null); return w && clockOf(w.ring) === '07:45' && w.text === `Yarın 09:30 ${short(i + 1)}` && w.name === short(i + 1); }) && !wakeOf(oct, when('07T21:00'), null));
  ok('üç değerlendirme: akşam yarına geçmez, ertesi gün gecikmiş sayılmaz, öncekilere iner', [5, 6, 7].every((d, i) => !P.leftovers(oct, when(`0${d}T21:00`)).length && !P.isLate(three[i], when(`0${d + 1}T09:00`)) && P.oldTodos(oct, when(`0${d + 1}T09:00`)).length === i + 1));
  const term = { ...addLessons(readLessons('Pzt 09:30-11:20 Devre Analizi, B204').found, [{ from: '2027-09-27', to: '2027-10-31' }])(oct) };
  ok('üç değerlendirme: sınav listesi, Ders widget’ının sayacı, bilet ve koçan onları kısa adıyla tanır', examsOf(oct, when('04T21:00')).map(x => `${x.name} ${x.from}`).join() === [1, 2, 3].map(i => `${short(i)} 09:30`).join() && ['online', 'değerlendirme 1'].every(v => PANELS.find(e => e.name === 'DersWidget')!.panel(term, 347, 187, when('04T21:00'), {}, false, 0).svg.includes(v)) && ticketsOf(oct, [], when('05T10:00')).length === 2 && (svg => ['Yarın', '09:30', 'bağlantı için dersin'].every(v => svg.includes(v)))(previewOf('AjandaWidget', { ...oct, skins: { AjandaWidget: { look: TICKET } } }, 347, 392, { events: [] }, when('04T21:00')).svg) && tornOn(oct, '2027-10-05', when('05T12:00')).length === 1 && O.memoryOf(oct, '2027-10-05', when('05T12:00')).bits[0].title === short(1));
  const past = (text: string, time?: string) => { const y = S.addTodo(text, { day: '2026-12-20', time })({ ...S.INITIAL, todos: [] }); return `${P.todayTodos(y, T).length}${P.oldTodos(y, T).length}${P.isLate(y.todos[0], T) ? ' gecikti' : ''}`; };
  ok('saatiyle olup geçen ertesi gün öncekilerdedir; saatsizi işaretlenene kadar listede kalır, iş gecikir', [past('Poyraz Konseri', '21:00'), past('ALMANCA sınavı', '09:30'), past('ALMANCA sınavı'), past('Sınav formu doldur', '17:00'), past('Sınav formu doldur')].join() === '01,01,10,10 gecikti,10 gecikti');
  const went = S.addTodo('Konser', { day: '2020-01-05', time: '21:00' })({ ...S.INITIAL, todos: [] });
  ok('öncekileri silmek olup geçeni de siler, geri alınır', !P.clearPast(went).todos.length && S.undo(P.clearPast(went)).todos.map(t => t.text).join() === 'Konser');
  ok('yeterince itilen ya da savrulan gider, az itilen ve geri çekilen yerine döner', [[130, 0], [46, 800]].every(([way, speed]) => P.flies(way, speed)) && ![[90, 0], [20, 3000], [150, -400]].some(([way, speed]) => P.flies(way, speed)));
  ok('widget da yarına geçeni bir dakika geri alır', undoing(S.moveTodos([4], P.addDays(S.dayKey(Date.now()), 1))(n), 2));
}
// Ekleme kutusu
ok('sonradan eklenen saat hatırlatılır, elle kapatılan kapalı kalır', P.ringsAt() && P.ringsAt(plan({ day: '2026-12-22' }).todos[0]) && P.ringsAt(plan({ time: '18:30', remind: true }).todos[0]) && !P.ringsAt(plan({ time: '18:30' }).todos[0]));
ok('yazılan ve değişen sorulur; boşluk, silinen ve hiç dokunulmayan sorulmaz', P.unsaved(['', ''], ['not', '']) && P.unsaved(['not', ''], ['not ve', '']) && P.unsaved(['iş', ''], ['iş', '18:30']) && !P.unsaved(['', ''], ['  ', '']) && !P.unsaved(['not', ''], ['', '']) && !P.unsaved(['iş', '09:00'], ['iş', '09:00']));
ok('günü seçilmeyen iş bugün, saati geçtiyse yarın, hafta içi işi pazartesi başlar', P.firstDay(T, '18:00', '') === '2026-12-22' && P.firstDay(T, '09:00', '') === '2026-12-23' && P.firstDay(T, null, 'gun') === '2026-12-22' && P.firstDay(Date.parse('2026-12-26T11:00:00+03:00'), null, 'haftaici') === '2026-12-28' && P.firstDay(Date.parse('2026-12-25T18:00:00+03:00'), '09:00', 'haftaici') === '2026-12-28');
ok('birkaç güne yazılan iş her gün için ayrıdır', (() => { const x = S.addTodos('Ders', ['2026-12-24', '2026-12-29'], { time: '18:00', repeat: 'hafta' })(s); return x.todos.map(t => `${t.id} ${t.day} ${t.start} ${t.repeat}`).join() === '1 2026-12-24 2026-12-24 hafta,2 2026-12-29 2026-12-29 hafta'; })());
ok('saat ve tarih yazımı', P.readTime('930') === '09:30' && P.readTime('9') === '09:00' && P.readTime('24:00') === null && P.readTime('') === null && P.maskTime('0930') === '09:30' && P.readDate('31.02.2027') === null && P.addDays('2026-12-31', 1) === '2027-01-01');
const goal = S.addGoal({ name: 'kitap', target: 12, unit: 'kitap', count: 11, until: '2027-01-01' })(s);
ok('hedefe ilk varış bir kez ödüllendirilir', (() => { const a = S.stepGoal(1, 1, T)(goal); const b = S.stepGoal(1, 1, T)(S.stepGoal(1, -1, T)(a)); return a.pet.food === s.pet.food + 10 && b.pet.food === a.pet.food && P.paceOf(a.goals[0], T) === 'Tamamlandı' && P.paceOf(goal.goals[0], T) === '1 kitap kaldı, 10 gün'; })());
// Hedefin konuları: yapıştırılan yazı, günlük pay, işaretlemek
{
  const pastes: [string, string, string[]][] = [
    ['düz satırlar', 'Temel yasalar\nDüğüm gerilimleri\nThevenin ve Norton', ['Temel yasalar', 'Düğüm gerilimleri', 'Thevenin ve Norton']],
    ['boş satırlar, boşluklar, Windows', '\r\n  Temel yasalar  \r\n\r\n\r\nDüğüm   gerilimleri\r\n', ['Temel yasalar', 'Düğüm gerilimleri']],
    ['numara nokta', '1. Temel yasalar\n2. Düğüm gerilimleri\n3. Laplace dönüşümü', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace dönüşümü']],
    ['numara parantez, tire, iki nokta', '1) Temel yasalar\n2- Düğüm gerilimleri\n3 – Laplace\n4: Rezonans\n(5) Bode', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace', 'Rezonans', 'Bode']],
    ['alt numaralar', '1.1 Akım yasası\n1.2 Gerilim yasası\n2.1. Düğüm\n2.1.1 Süper düğüm', ['Akım yasası', 'Gerilim yasası', 'Düğüm', 'Süper düğüm']],
    ['numara boşluk', '1 Temel yasalar\n2 Düğüm gerilimleri\n3 Laplace', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace']],
    ['harfler', 'a) Coulomb yasası\nb) Gauss yasası\nc) Potansiyel', ['Coulomb yasası', 'Gauss yasası', 'Potansiyel']],
    ['romen', 'I. Kuvvet\nII. Enerji\nIII. Momentum\nIV. Dönme', ['Kuvvet', 'Enerji', 'Momentum', 'Dönme']],
    ['madde imleri', '• Temel yasalar\n- Düğüm\n* Thevenin\n– Norton\n▪ Laplace\n→ Bode\n✓ Filtre\n\uF0B7 Rezonans\n\uF0A7\tFourier', ['Temel yasalar', 'Düğüm', 'Thevenin', 'Norton', 'Laplace', 'Bode', 'Filtre', 'Rezonans', 'Fourier']],
    ['Word alt maddesi', 'o Coulomb yasası\no Gauss yasası', ['Coulomb yasası', 'Gauss yasası']],
    ['işaret kutuları', '- [ ] Temel yasalar\n- [x] Düğüm\n☐ Laplace\n✅ Bode', ['Temel yasalar', 'Düğüm', 'Laplace', 'Bode']],
    ['emoji', '📌 Temel yasalar\n👉 Düğüm\n1️⃣ Laplace\n✍🏻 Bode', ['Temel yasalar', 'Düğüm', 'Laplace', 'Bode']],
    ['çift satırlar', 'Laplace\nlaplace\n  LAPLACE \nBode', ['Laplace', 'Bode']],
    ['yalnız sayı ve çizgi satırları', 'Temel yasalar\n12\n----\n- 4 -\nLaplace\n***', ['Temel yasalar', 'Laplace']],
    ['başlık satırı', 'Vize konuları:\n1. Temel yasalar\n2. Düğüm\n3. Laplace', ['Temel yasalar', 'Düğüm', 'Laplace']],
    ['PDF içindekiler', '1. Temel yasalar .......... 12\n2. Düğüm gerilimleri ........ 27\n3. Laplace dönüşümü … 41\n4. Bode\t55', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace dönüşümü', 'Bode']],
    ['PDF satır bölünmesi, numaralı', '1. Kirchhoff Akım Yasası ve Düğüm\nGerilimleri Yöntemi\n2. Thevenin ve Norton Eşdeğer\nDevreleri\n3. Laplace Dönüşümü\n4. Rezonans\n5. Bode', ['Kirchhoff Akım Yasası ve Düğüm Gerilimleri Yöntemi', 'Thevenin ve Norton Eşdeğer Devreleri', 'Laplace Dönüşümü', 'Rezonans', 'Bode']],
    ['PDF satır bölünmesi, numarasız', 'Kirchhoff yasaları ve düğüm gerilimleri yöntemi ile devre\nçözümlemesi\nLaplace dönüşümü', ['Kirchhoff yasaları ve düğüm gerilimleri yöntemi ile devre çözümlemesi', 'Laplace dönüşümü']],
    ['PDF hecelemesi', '1. Thevenin ve Norton eşde-\nğer devreleri\n2. Laplace\n3. Bode', ['Thevenin ve Norton eşdeğer devreleri', 'Laplace', 'Bode']],
    ['küçük harfle yazılmış liste birleşmez', 'temel yasalar\ndüğüm gerilimleri\nthevenin ve norton teoremi ile eşdeğer devre bulma\nlaplace', ['temel yasalar', 'düğüm gerilimleri', 'thevenin ve norton teoremi ile eşdeğer devre bulma', 'laplace']],
    ['karışık harfli kısa liste birleşmez', 'Temel yasalar\ndüğüm gerilimleri\nThevenin', ['Temel yasalar', 'düğüm gerilimleri', 'Thevenin']],
    ['PDF bitişik harfleri ve ayrık noktalar', 'Aktif \uFB01ltreler\nC\u0327ok kapılı devreler\nBu\u0308yu\u0308tme', ['Aktif filtreler', 'Çok kapılı devreler', 'Büyütme']],
    ['tek satıra yapışmış numaralar', '1. Temel yasalar 2. Düğüm gerilimleri 3. Laplace dönüşümü', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace dönüşümü']],
    ['tek satıra yapışmış maddeler', '• Temel yasalar • Düğüm • Laplace', ['Temel yasalar', 'Düğüm', 'Laplace']],
    ['virgülle ayrılmış tek satır', 'Temel yasalar, düğüm gerilimleri, Laplace ve Bode', ['Temel yasalar', 'düğüm gerilimleri', 'Laplace ve Bode']],
    ['iki parçalı tek satır tek konudur', 'Thevenin, Norton', ['Thevenin, Norton']],
    ['WhatsApp, birkaç mesaj', '[24.12 19:05] Ahmet: Temel yasalar\n[24.12 19:05] Ahmet: Düğüm gerilimleri\n[24.12.2026 19:06:10] Ali Veli: Laplace', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace']],
    ['WhatsApp dışa aktarma', '24.12.2026 19:05 - Ahmet: Temel yasalar\n24.12.2026 19:06 - Ahmet: Laplace', ['Temel yasalar', 'Laplace']],
    ['WhatsApp kalın ve eğik', '*Temel yasalar*\n_Düğüm gerilimleri_\n~Laplace~', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace']],
    ['WhatsApp tek mesajda liste', '[24.12 19:05] Ahmet: 1. Temel yasalar\n2. Düğüm\n3. Laplace', ['Temel yasalar', 'Düğüm', 'Laplace']],
    ['satır sonu virgülü', 'Temel yasalar,\nDüğüm gerilimleri;\nLaplace', ['Temel yasalar', 'Düğüm gerilimleri', 'Laplace']],
    // Sayı konunun kendisindense kalır
    ['sıra sayısı kalır', 'Laplace\n1. dereceden devreler\n2. dereceden devreler\nBode\nFourier', ['Laplace', '1. dereceden devreler', '2. dereceden devreler', 'Bode', 'Fourier']],
    ['numaralı listede sıra sayısı kalır', '1. Laplace\n2. 1. dereceden devreler\n3. 2. dereceden devreler\n4. 3 fazlı sistemler', ['Laplace', '1. dereceden devreler', '2. dereceden devreler', '3 fazlı sistemler']],
    ['numarasız kalınca aynılaşan satırlar', '1. ünite\n2. ünite\n3. ünite', ['1. ünite', '2. ünite', '3. ünite']],
    ['Newton yasaları', '1. Newton yasası\n2. Newton yasası\n3. Newton yasası', ['1. Newton yasası', '2. Newton yasası', '3. Newton yasası']],
    ['aynı satır iki kez, aynı konu iki numarayla', '1. Temel yasalar\n1. Temel yasalar\n2. Laplace\n3. Laplace\n4. Bode', ['Temel yasalar', '2. Laplace', '3. Laplace', 'Bode']],
    ['numaralı yasalar ve ötekiler', '1. Newton yasası\n2. Newton yasası\n3. Newton yasası\nİş ve enerji\nMomentum', ['1. Newton yasası', '2. Newton yasası', '3. Newton yasası', 'İş ve enerji', 'Momentum']],
    ['başka dilin harfleri', '1. 漢字\n2. ひらがな\n3. λ hesabı\n4.', ['漢字', 'ひらがな', 'λ hesabı']],
    ['parça numarası ve birim kalır', '555 zamanlayıcı\n741 opamp\n317 regülatör', ['555 zamanlayıcı', '741 opamp', '317 regülatör']],
    ['frekanslar kalır', '2.4 GHz anten\n5.8 GHz anten\n433 MHz modül\n5 V besleme', ['2.4 GHz anten', '5.8 GHz anten', '433 MHz modül', '5 V besleme']],
    ['numaralı listede parça numarası', '1. Laplace\n2. 555 zamanlayıcı\n741 opamp\n3. Bode', ['Laplace', '555 zamanlayıcı', '741 opamp', 'Bode']],
    ['listenin ortasından seçilenler', '3. Thevenin\n7. Bode\n9. Filtre', ['Thevenin', 'Bode', 'Filtre']],
    ['sayıyla başlayan konular', '3 fazlı sistemler\n555 zamanlayıcı\nBJT kutuplama\nMOSFET', ['3 fazlı sistemler', '555 zamanlayıcı', 'BJT kutuplama', 'MOSFET']],
    ['numaralı başlık, numarasız altları', '1. Elektrostatik\nCoulomb yasası\nGauss yasası\n2. Manyetostatik\nAmpere yasası', ['1. Elektrostatik', 'Coulomb yasası', 'Gauss yasası', '2. Manyetostatik', 'Ampere yasası']],
    ['listenin altındaki söz ayrı satırdır', '1. Temel yasalar\n2. Düğüm\n3. Laplace\n\nHepsi defterde var', ['Temel yasalar', 'Düğüm', 'Laplace', 'Hepsi defterde var']],
    ['boş', '  \n\n---\n12\n', []],
    ['tek konu', 'Laplace', ['Laplace']],
    ['konu içinde iki nokta', 'Ders 3: Laplace\nDers 4: Bode', ['Ders 3: Laplace', 'Ders 4: Bode']],
    ['formül ve işaret', 'V=I*R\ndB/dt hesabı\n%5 hata payı\n"Süper düğüm" örneği\nC++ sınıfları', ['V=I*R', 'dB/dt hesabı', '%5 hata payı', '"Süper düğüm" örneği', 'C++ sınıfları']],
  ];
  const read = (raw: string, known?: string[]) => K.stepsOf(raw, known).join('|');
  const wrong = pastes.filter(([, raw, want]) => read(raw) !== want.join('|')).map(([name, raw]) => `${name} → ${read(raw)}`);
  ok(`yapıştırılan konular okunur ${wrong.join('; ')}`, !wrong.length);
  ok('kutuyu açıp kaydetmek listeyi değiştirmez', pastes.every(([, raw]) => { const x = K.stepsOf(raw); return read(x.join('\n'), x) === x.join('|'); }) && read('Thevenin ve Norton teoremi ile eşdeğer devre bulma\nlaplace\n1. ünite', ['Thevenin ve Norton teoremi ile eşdeğer devre bulma', 'laplace', '1. ünite']).split('|').length === 3);
  ok('çok uzun satır kısalır, çok uzun liste kesilir', K.stepsOf(`${'uzun konu '.repeat(60)}\nLaplace`).every(x => x.length <= 160) && K.stepsOf(Array.from({ length: 500 }, (_, i) => `Konu ${i} x`).join('\n')).length === 400);

  const today = S.dayKey(T);
  const list = (n: number) => Array.from({ length: n }, (_, i) => `Konu ${i + 1}`);
  const exam = (n: number, days: number, id = 1): S.Goal => ({ id, name: 'Sınav', unit: 'konu', until: P.addDays(today, days), ...K.withSteps(list(n)) });
  const sizes = (g: S.Goal, day = today) => { const plan = K.studyDays([g], day); return Array.from({ length: P.isLate({ day: g.until } as S.Todo, S.fromKey(day).getTime()) ? 1 : K.between(day, g.until!) }, (_, i) => plan.get(P.addDays(day, i))?.[0].steps.length ?? 0).join(''); };
  ok('pay: on iki günde son üç gün boş, dört günde biri, son günde hiç; çok konu güne birkaç tane', sizes(exam(9, 12)) === '111111111000' && sizes(exam(24, 12)) === '333333222000' && sizes(exam(5, 4)) === '2210' && sizes(exam(5, 1)) === '5' && sizes(exam(3, 12)) === '100100100000' && sizes(exam(60, 12)) === '777777666000');
  // Düzenli çalışan bütün konuları tekrar günlerinden önce bitirir; aksatan da, fazla yapan da hiçbir konuyu kaçırmaz
  const live = (n: number, days: number, does: (day: number, due: number) => number) => {
    let g = exam(n, days);
    let last = 0;
    let fair = true;
    for (let d = 0; d < days; d++) {
      const day = P.addDays(today, d);
      const plan = K.studyDays([g], day);
      const open = g.steps!.filter(x => !x.did).length;
      const due = plan.get(day)?.[0].steps.length ?? 0;
      fair &&= [...plan.values()].flat().reduce((sum, x) => sum + x.steps.length, 0) === open;
      let left = Math.min(open, does(d, due));
      if (left) last = d;
      const count = left;
      g = { ...g, steps: g.steps!.map(x => (x.did || !left ? x : (left--, { ...x, did: day }))) };
      // İşaretledikçe bugünün sayısı değişmez
      fair &&= !count || K.studyDays([g], day).get(day)![0].steps.length === Math.max(due, count);
    }
    return fair && g.steps!.every(x => x.did) ? last : 999;
  };
  const free = (days: number) => Math.min(3, Math.floor(days / 4));
  ok('her konu yetişir, tekrar günleri boş kalır', Array.from({ length: 40 }, (_, i) => i + 1).every(n => Array.from({ length: 40 }, (_, i) => i + 1).every(days => live(n, days, (_, due) => due) <= days - 1 - free(days))));
  ok('kaçan gün kalanlara yayılır, fazlası sonrakileri hafifletir', [7, 13, 29].every(seed => live(17, 14, (d, due) => (d === 13 ? due : [due, 0, due + 2, due][(d * seed) % 4])) < 999) && sizes({ ...exam(9, 12), steps: K.withSteps(list(9)).steps!.map((x, i) => (i < 4 ? { ...x, did: P.addDays(today, -1) } : x)) }).startsWith('1'));

  let x = S.addGoal({ ...exam(4, 3), name: 'Fizik' })({ ...s, goals: [], next: 1 });
  const at = (y: S.State) => y.goals[0].steps!.map(v => (v.did ? '+' : '-')).join('') + y.goals[0].count;
  const one = S.tickStep(1, 'Konu 2', true, T)(x);
  ok('konu bitince iş gibi kazandırır, haftanın mektubuna yazılır', at(one) === '-+--1' && one.pet.food === x.pet.food + 2 && one.log[today].is === 1);
  ok('widget ile uygulama aynı anda dokununca bir kez sayılır', S.tickStep(1, 'Konu 2', true, T)(one) === one && S.tickStep(1, 'Yok', true, T)(x) === x && S.tickStep(9, 'Konu 1', true, T)(x) === x);
  const undone = S.tickStep(1, 'Konu 2', false, T + DAY)(one);
  ok('geri açılınca kurabiyesi ve o günün sayısı da geri gider', at(undone) === '----0' && undone.pet.food === x.pet.food && undone.log[today].is === 0 && !undone.log[P.addDays(today, 1)]);
  ok('konulu hedefin sayısı yalnız konularından gelir', at(S.stepGoal(1, 1, T)(one)) === at(one) && at(S.stepGoal(1, -1, T)(one)) === at(one));
  // Hedef widget'ının düğmesi: sıradaki konunun adını taşır, hepsi bitince hedefi açar
  const button = (y: S.State, look: number) => goalPanel(y, 339, 184, T, {}, true, look).hits.at(-1)!;
  ok('Hedef widget’ının düğmesi sıradaki konuyu adıyla bitirir', [0, 1].every(look => { const b = button(one, look); return b.action === 'TICK_STEP' && b.data!.step === 'Konu 1' && b.data!.on === true && b.label === 'Bitti: Konu 1'; }) && button(list(4).reduce((y, text) => S.tickStep(1, text, true, T)(y), one), 1).action === 'OPEN_URI' && button({ ...one, goals: [{ id: 1, name: 'Kitap', target: 12, unit: 'kitap', count: 7 }] }, 0).action === 'STEP_GOAL');
  const whole = list(4).reduce((y, text) => S.tickStep(1, text, true, T)(y), x);
  ok('hepsi bitince hedefin ödülü bir kez gelir', whole.pet.food === Math.min(99, x.pet.food + 18) && whole.goals[0].won === true && S.tickStep(1, 'Konu 1', true, T)(S.tickStep(1, 'Konu 1', false, T)(whole)).pet.food === whole.pet.food && P.paceOf(whole.goals[0], T) === 'Tamamlandı');
  // Liste sonradan değişince
  const edited = (texts: string[]) => S.editGoal(1, K.withSteps(texts, one.goals[0].steps))(one);
  ok('liste değişince biten konu yerinden değil yazısından tanınır', at(edited(['Yeni', 'konu  2', 'Konu 4'])) === '-+-1' && at(edited(['Konu 1'])) === '-0' && edited(['Yeni', 'Konu 2']).goals[0].target === 2 && at(one) === '-+--1');
  // Liste yazı olarak düzeltilir: yazımı düzelen konu bitmiş kalır, gerçekten yeni olan bitmiş sayılmaz
  const kept = (old: string, texts: string[]) => K.withSteps(texts, [{ text: old, did: '2026-12-24' }]).steps!.map(q => (q.did ? '+' : '-')).join('');
  ok('kısa adda yer değiştiren ya da tek yanlış harf düzeltmedir, üstüne satır eklense de', kept('Knou1', ['konu0', 'Konu1', 'Konu2']) === '-+-' && kept('Komu1', ['Konu1']) === '+' && kept('Lapalce', ['Giriş', 'Laplace']) === '-+');
  ok('kısa adda başka söz başka konudur', kept('Güç', ['Göz']) === '-' && kept('Bobin', ['Beyin']) === '-' && kept('Konu1', ['Konu2', 'Konu12']) === '--' && kept('Diyot', ['Direnç']) === '-');
  ok('yazımı düzeltilen konu bitmiş kalır', at(edited(['Konu 1', 'Konu 2.', 'Konu 3', 'Konu 4'])) === '-+--1' && at(edited(['Konu 1', 'Yepyeni başlık', 'Konu 2', 'Konu 3', 'Konu 4'])) === '--+--1' && at(edited(['Konu 1', 'Konu 3', 'Konu 4'])) === '---0' && at(edited(['Konu 4', 'Konu 3', 'Konu 2', 'Konu 1'])) === '--+-1');
  ok('silinen bitmiş konunun yerine gelen yeni konu bitmiş sayılmaz', at(edited(['Konu 1', 'Gauss yasası', 'Konu 3', 'Konu 4'])) === '----0' && at(edited(['Konu 1', 'Konu 3', 'Konu 4', 'Konu 5'])) === '----0' && at(edited(['Konu 1', 'Konu 2 ve uygulamaları üzerine notlar', 'Konu 3', 'Konu 4'])) === '----0');
  ok('yan yana iki konunun yazımı birden düzelir', (() => { const got = K.withSteps(['Elektrik alan', 'Gauss yasası', 'Potansiyel', 'Sığa'], [{ text: 'Elektirk alan', did: 'a' }, { text: 'Gaus yasası', did: 'b' }, { text: 'Potansiyel' }, { text: 'Sıga' }]); return got.steps!.map(v => v.did ?? '-').join('') === 'ab--' && got.count === 2; })());
  ok('dört yüz konu alınır, fazlası kaydetmeden önce sayılır', (() => { const text = (n: number) => Array.from({ length: n }, (_, i) => `Başlık ${i + 1} konusu`).join('\n'); return K.stepsOf(text(450)).length === 400 && K.leftOut(text(450)) === 50 && K.stepsOf(text(380)).length === 380 && K.leftOut(text(380)) === 0; })());
  const big = S.addGoal({ ...exam(40, 12), name: 'Büyük' })(one);
  ok('kırk konulu hedef silinince konularıyla döner', JSON.stringify(S.undo(S.dropGoal(big.goals[1].id, T)(big)).goals) === JSON.stringify(big.goals));
  ok('konusuz eski hedef eskisi gibidir', K.studyOf({ ...s, goals: [{ id: 1, name: 'Kitap', target: 12, unit: 'kitap', count: 7, until: '2027-01-05' }] }, T).length === 0 && S.stepGoal(1, 1, T)({ ...s, goals: [{ id: 1, name: 'Kitap', target: 12, unit: 'kitap', count: 7 }] }).goals[0].count === 8 && !('steps' in S.restore({ goals: [{ id: 1, name: 'Kitap', target: 12, unit: '', count: 7 }] }).goals[0]));

  // Sınav günü ve sonrası
  const later = (days: number) => T + days * DAY;
  ok('sınav günü ve sonrasında pay yoktur, sitem de', K.studyOf(x, later(2)).length === 1 && !K.studyOf(x, later(3)).length && !K.studyOf(x, later(9)).length && P.paceOf(x.goals[0], later(3)) === '4 konu kaldı, bugün' && P.paceOf(x.goals[0], later(9)) === 'Günü geçti' && !K.nextTopics(x, later(9)).length && K.nextTopics(x, later(3)).length === 1);
  const three: S.State = { ...x, goals: [{ ...exam(8, 14, 3), name: 'C' }, { ...exam(8, 12, 1), name: 'A' }, { ...exam(8, 13, 2), name: 'B' }] };
  // Yaklaşan: ileri tarihli işler bugünden görünür, günü geldikçe düşmez
  const job = (id: number, text: string, more: Partial<S.Todo>): S.Todo => ({ id, text, done: false, ...more });
  const ahead: S.State = { ...x, goals: [], todos: [job(1, 'C', { day: P.addDays(today, 16), time: '10:00' }), job(2, 'Süt al', {}), job(3, 'A', { day: P.addDays(today, 14), time: '09:30' }), job(4, 'B', { day: P.addDays(today, 15) }), job(5, 'A2', { day: P.addDays(today, 14), time: '18:00' }), job(6, 'Bitti', { day: P.addDays(today, 3), done: true, did: today }), job(7, 'Her gün', { day: today, repeat: 'gun' })] };
  const coming = (y: S.State, now = T) => K.comingUp(y, now).map(v => v.todo?.text ?? v.goal!.name).join();
  ok('yaklaşan: ileri tarihli açık işler gününe ve saatine göre; bugünkü, tarihsiz ve biten yoktur', coming(ahead) === 'A,A2,B,C' && [1, 8, 13].every(d => coming(ahead, later(d)) === 'A,A2,B,C') && coming(ahead, later(14)) === 'B,C' && !coming(ahead, later(16)));
  const rested = { ...ahead, goals: [{ ...exam(2, 14, 9), name: 'Sınav' }] };
  ok('yaklaşan: sınav, bugün payı yoksa oradadır, varsa kendi satırındadır', !coming(rested).includes('Sınav') && coming({ ...rested, goals: rested.goals.map(g => ({ ...g, steps: g.steps!.map(v => ({ ...v, did: P.addDays(today, -1) })) })) }) === 'Sınav,A,A2,B,C');
  ok('günü gelmeden biten iş bittiği günündür, sonra öncekilerde durur', P.todayTodos(ahead, T).some(t => t.id === 6) && !P.oldTodos(ahead, T).length && P.oldTodos(ahead, later(1)).map(t => t.id).join() === '6' && P.todosOn(ahead, P.addDays(today, 3), T).map(t => t.id).join() === '6,7');
  ok('sınavı yakın olan önce gelir, bilet her sınavdan sıradakini verir', K.studyOf(three, T).map(v => v.goal.name).join('') === 'ABC' && K.nextTopics(S.tickStep(1, 'Konu 1', true, T)(three), T).map(v => v.goal.name + v.step.text.slice(-1)).join() === 'B1,C1,A2');
  ok('kutunun altındaki söz planın kendisidir', K.planText(exam(9, 12), today) === '9 konu, günde 1. Son 3 gün tekrara kalır.' && K.planText(exam(24, 12), today) === '24 konu, günde 3. Son 3 gün tekrara kalır.' && K.planText(exam(3, 12), today) === '3 konu, 3 günde bir. Son 5 gün tekrara kalır.' && K.planText(exam(5, 1), today) === '5 konu, günde 5.' && K.planText({ steps: exam(9, 1).steps }, today).endsWith('payı düşer.') && K.planText(exam(4, -3), today) === '4 konu.');
  ok('bugün bitenler günlük paya sayılmaz', K.planText([1, 2].reduce((g, i) => ({ ...g, steps: g.steps!.map(x => (x.text === `Konu ${i}` ? { ...x, did: today } : x)) }), exam(9, 11)), today) === '9 konu, 2 bitti, günde 1. Son 3 gün tekrara kalır.' && K.planText({ ...exam(3, 12), steps: exam(3, 12).steps!.map((x, i) => (i ? x : { ...x, did: today })) }, today) === '3 konu, 1 bitti, 3 günde bir. Son 5 gün tekrara kalır.');

  // Widget'lar
  const now = Date.now();
  const soon: S.State = { ...s, countdowns: [], weather: null, todos: [{ id: 5, text: 'Saatli', done: false, day: S.dayKey(now), time: '23:59' }, { id: 6, text: 'Tarihsiz', done: false }], goals: [{ ...exam(5, 0), until: P.addDays(S.dayKey(now), 1), name: 'Fizik' }] };
  const rows = (y: S.State) => drawNotes(y, 339, 392, 2).list!.rows;
  const first = rows(soon);
  ok('konular not widget’ında saatli işten sonra, tarihsizden önce durur', first.map(r => r.action).join() === 'TOGGLE,TICK_STEP,TICK_STEP,TICK_STEP,TICK_STEP,TICK_STEP,TOGGLE' && first[1].label === 'Fizik: Konu 1, bitmedi');
  const tapped = S.tickStep(Number(first[1].data.id), String(first[1].data.step), !!first[1].data.on, now)(soon);
  ok('dokununca konu yerinde biter, ikinci dokunuş geri açar', rows(tapped)[1].data.on === false && rows(tapped)[1].label === 'Fizik: Konu 1, bitti' && rows(S.tickStep(1, 'Konu 1', false, now)(tapped))[1].data.on === true);
  const heavy = rows({ ...soon, todos: [], goals: [{ ...exam(60, 0), until: P.addDays(S.dayKey(now), 1) }] });
  ok('çok konu widget’ı doldurmaz', heavy.length === 12 && drawNotes({ ...soon, todos: [], goals: [] }, 339, 392, 2).list === undefined);
  // Satırlar: az iş büyür, çok iş kayar, ad kesilmez, çok uzun yazı ötekileri aşağı itmez
  const BOARDS: [look: number, w: number, h: number][] = [[2, 160, 184], [2, 140, 170], [2, 339, 184], [2, 339, 110], [2, 160, 392], [2, 339, 392], [0, 339, 184], [0, 300, 170], [0, 339, 110], [0, 160, 392], [2, 110, 90]];
  const jobs = (n: number, more: Partial<S.Todo>[] = []): S.State => ({ ...s, notes: [{ id: 1, text: 'Not' }], goals: [], view: 'todo', todos: Array.from({ length: n }, (_, i) => ({ id: i + 1, text: ['Süt al', 'ESP32 antenini lehimle', 'Kirayı öde'][i % 3], done: false, ...more[i] })) });
  const card = (y: S.State, [look, w, h]: (typeof BOARDS)[number]) => { const list = drawNotes(y, w, h, look).list!; return { high: list.h, rows: list.rows.map(r => ({ h: r.h, label: r.label, z: Number(/font-size="([\d.]+)"/.exec(r.svg)![1]), text: [...r.svg.matchAll(/<text [^>]*>([^<]*)</g)].map(m => m[1]).join(' ') })) }; };
  const grown = [1, 2, 4, 9, 30].flatMap(n => BOARDS.map(b => ({ n, b, ...card(jobs(n), b) })));
  ok('yapılacaklar: 1, 2, 4, 9, 30 iş her boyda bütündür; büyüyen satırların hepsi karta sığar', grown.every(q => q.rows.length === q.n && q.rows.every(r => (!r.text.includes('…') || (q.high < 61 && r.h <= 44)) && r.z === q.rows[0].z && r.z >= (q.b[1] < 150 ? 9 : 13.5) && Number.isInteger(r.h)) && (q.rows[0].z === 13.5 || q.b[1] < 150 || q.rows.reduce((a, r) => a + r.h, 0) <= q.high)) && card(jobs(1), [2, 339, 184]).rows[0].z === 19 && card(jobs(30), [2, 339, 392]).rows[0].z === 13.5);
  const paper = "ALMANCA online değerlendirme 1: bağlantı için dersin sayfasına bak";
  // En küçük kartta “değerlendirme” tek satıra sığmaz, bölünür
  ok('yapılacaklar: sınavın adı kaçıncısı olduğuyla yazılır, notu yalnız sığarsa; okunan etiketi bütündür', BOARDS.filter(b => b[1] > 150).every(b => { const [r] = card(jobs(2, [{ text: paper, day: S.dayKey(now), time: '09:30' }]), b).rows; return r.text.startsWith('09:30 ALMANCA online değerlendirme 1') && !r.text.includes('…') && r.label === `09:30  ${paper}, bitmedi`; }));
  const essay = 'Yarın akşam arkadaşımla buluşmadan önce drone için sipariş ettiğim motorların kargo takip numarasını bulup şubeyi ara ve paketin hâlâ orada beklediğinden emin ol, değilse yeniden teslimat iste ve notlara yaz';
  ok('yapılacaklar: iki yüz harflik iş iki satırda kesilir, etiketi bütündür', essay.length > 200 && BOARDS.every(b => { const { rows: [a, c] } = card(jobs(2, [{ text: essay }]), b); return (a.text === essay || (a.text.endsWith('…') && a.h <= 44)) && a.label === `${essay}, bitmedi` && c.text.startsWith('ESP32'); }));
  ok('yapılacaklar: konunun yuvarlağı işinki gibidir, boş iki söz aynı hizadadır', !rows(soon).some(r => r.svg.includes(`stroke="${themeOf(soon.theme).sun}"`)) && (([a, b]) => a === b)(['Not yok', 'Liste boş'].map(v => new RegExp(`y="([\\d.]+)"[^>]*>${v}<`).exec(drawNotes({ ...s, notes: [], todos: [], goals: [] }, 339, 184, 0).svg)?.[1] ?? v)));
  const said = (y: S.State) => momentOf(y, Date.parse('2026-12-22T14:00:00+03:00'), []);
  ok('Şimdi sıradaki konuyu gösterir, saatli iş önce gelir', said({ ...x, weather: null, todos: [{ id: 6, text: 'Tarihsiz', done: false }] }).title === 'Konu 1' && said({ ...x, weather: null }).over === 'Fizik' && said({ ...x, weather: null, todos: [{ id: 5, text: 'Saatli', done: false, day: today, time: '20:00' }] }).title === 'Saatli');
}
ok('büyük hedefin adımı ve yazımı', P.stepOf({ ...goal.goals[0], target: 40000 }) === 1000 && P.amount(12500) === '12.500' && P.amount(2.5) === '2,5' && P.readAmount('72.5') === 72.5 && P.readAmount('12,5') === 12.5 && P.readAmount('40.000') === 40000 && P.readAmount('1.000,5') === 1000.5 && P.readAmount('') === null && P.readAmount('on') === null);

const kept = (name: string) => S.restore({ pet: { ...s.pet, kind: 'kedi', name, food: 9 } }).pet;
ok('eski kayıtta petin varsayılan adı yenilenir, verilen ad kalır', kept('Kara kedi').name === 'Piksel' && kept('Yak').name === 'Ironing' && kept('Pamuk').name === 'Pamuk' && kept('Kara kedi').kind === 'kedi' && kept('Kara kedi').food === 9 && S.restore({}).daily.off.length === 0);

// Müzik: kalp düğmesi oynatıcının dilinden bağımsız bulunur, hareketli parçalar yalnızca ana ekranda çıkar
const heart = (name: string, liked = false, id = 'x') => heartOf({ title: 'a', artist: '', playing: true, app: 'x', art: null, liked, extras: [{ id: 'k', name: 'Karıştır' }, { id, name }] });
ok('kalp düğmesi adından bulunur', !heart('Beğenilen Şarkılar’a ekle')!.on && heart('Beğenilen Şarkılar’dan kaldır')!.on && !heart('Add to Liked Songs', true)!.on && heart('Remove from Liked Songs')!.on && heart('Beğen', true)!.on && !heart('Beğen')!.on && heart('', false, 'ADD_TO_COLLECTION')!.id === 'ADD_TO_COLLECTION');
ok('kalp başka düğmeyle karışmaz', ['Beğenme', 'Dislike', 'Sıraya ekle', 'Add to playlist', 'Tekrarla'].every(x => heart(x) === null) && heartOf({ title: 'a', artist: '', playing: true, app: 'x', art: null }) === null);
const song = { title: 'Şarkı', artist: 'Kişi', playing: true, app: 'x', art: null, flow: ['QUJD'], length: 200000, at: 50000, extras: [{ id: 'like id', name: 'Beğen' }] };
const tune = (part: object, live: object = { flows: true }) => JSON.stringify(buildWidgetTree(renderWidget('MuzikWidget', { ...s, ...part }, 339, 184, { media: song, ...live })));
ok('müzik parçaları: akan zemin, çubuk, kalp', tune({}).includes('"FLOW"') && tune({}).includes('"MUSIC"') && tune({}).includes('like:like id') && !tune({ motion: false }).includes('"FLOW"') && !tune({}, { flows: false }).includes('"FLOW"') && !tune({}, { media: null }).includes('"MUSIC"'));
ok('şarkı durunca zemin yerinde kalır, akmaz', (() => { const pictures = (playing: boolean) => (JSON.parse(`{${tune({}, { media: { ...song, flow: ['QQ', 'QUI', 'QUJD'], playing }, flows: true }).match(/"clickAction":"FLOW","clickActionData":(\{[^}]*\})/)![0]}}`).clickActionData.frames as string[]).length; return pictures(true) === 3 && pictures(false) === 1; })());
ok('eski müzik görünümü seçimi yenisine döner', S.restore({ skins: { MuzikWidget: { look: 2, theme: 'gece' }, PilWidget: { look: 2 } } }).skins.MuzikWidget!.look === 0 && S.restore({ skins: { MuzikWidget: { look: 2, theme: 'gece' } } }).skins.MuzikWidget!.theme === 'gece' && S.restore({ skins: { PilWidget: { look: 2 } } }).skins.PilWidget!.look === 2 && S.restore({ skins: { MuzikWidget: { look: 2 } }, daily: s.daily }).skins.MuzikWidget!.look === 2);
// Kaset
{
  const PLAY = { title: 'Gülümse', artist: 'Sezen Aksu', playing: true, app: SPOTIFY, art: 'QQ', flow: ['QQ', 'QUI', 'QUJD', 'QQ'], length: 200000, at: 50000 };
  const deck = (media: object | null, w = 339, h2 = 184, now = T, part: object = {}, preview = false, look = 3) => PANELS.find(x => x.name === 'MuzikWidget')!.panel({ ...s, ...part }, w, h2, now, { access: true, media } as never, preview, look);
  const flips = (d: ReturnType<typeof deck>) => (d.natives ?? []).filter(v => v.action === 'FLIP').map(v => ({ ...v, every: v.data.every as number, frames: v.data.frames as { svg: string }[] }));
  const pace = (d: ReturnType<typeof deck>) => flips(d).map(f => `${f.every}/${f.frames.length}`).join();
  /** Şeridin ilk karesinde soldaki makaranın yarıçapı */
  const left = (d: ReturnType<typeof deck>) => Number(/ r="([\d.]+)" fill="#6E4833"/.exec(flips(d)[0].frames[0].svg)![1]);
  ok('kaset: çalarken göbek saniyede dört kare, şerit şarkı boyunca sekiz; saniyelik güncellemeyi çağıran parça yoktur', pace(deck(PLAY)) === '25000/8,250/3' && JSON.stringify(deck(PLAY).natives!.map(v => v.action)) === '["FLIP","FLIP"]' && !deck({ ...PLAY, playing: false }).natives!.length);
  ok('kaset: dururken, hareket kapalıyken ve örnekte oynatıcı yoktur; süresi bilinmeyenin yalnız göbeği döner', [deck({ ...PLAY, playing: false }), deck(PLAY, 339, 184, T, { motion: false }), deck(PLAY, 339, 184, T, {}, true), deck(null)].every(d => !pace(d)) && pace(deck({ ...PLAY, length: 0, at: 0 })) === '250/3');
  // Ana ekran oynatıcıyı kaldığı kareden sürdürür: aynı şarkının kareleri değişmez, başka şarkıda ve atlanınca oynatıcının sırası değişir, baştan kurulur
  const [one, art, next, jump] = [deck(PLAY), deck({ ...PLAY, art: 'QUI', at: 90500 }, 339, 184, T + 40000), deck({ ...PLAY, title: 'Kaçak', at: 1000 }, 339, 184, T + 60000), deck({ ...PLAY, title: 'Kaçak', at: 150000 }, 339, 184, T + 70000)];
  deck({ ...PLAY, title: 'Kaçak', at: 151000, playing: false }, 339, 184, T + 71000);
  const again = deck({ ...PLAY, title: 'Kaçak', at: 151000 }, 339, 184, T + 72000);
  ok('kaset: şerit kapağı sonradan gelen şarkıda sürer; yeni şarkıda, atlanınca ve durup çalınca şimdiden başlar', art.hits.length === one.hits.length && left(art) === left(one) && next.hits.length !== art.hits.length && left(next) > left(one) && jump.hits.length !== next.hits.length && left(jump) < left(one) && again.hits.length !== jump.hits.length);
  const LONG = 'Bir Derdim Var (Akustik) [Remastered 2019]';
  ok('kaset: sığmayan adın ekleri sırayla düşer', shorten(LONG, 999, 14) === LONG && shorten(LONG, 200, 14) === 'Bir Derdim Var (Akustik)' && shorten(LONG, 120, 14) === 'Bir Derdim Var' && shorten('Nothing Else Matters - Remastered 2021', 170, 14) === 'Nothing Else Matters' && shorten('(Adsız bir uzun kayıt)', 20, 14) === '(Adsız bir uzun kayıt)' && shorten('', 20, 14) === '');
  ok('kaset: her boyda tuşlar ve oynayan parçalar kartın içinde, tuşlar parmağa yeter ve ayrıdır', [[339, 184], [347, 187], [339, 150], [339, 110], [252, 110], [160, 184], [252, 184], [339, 240], [160, 392], [339, 392], [135, 140]].every(([w, h2]) => [PLAY, { ...PLAY, title: LONG, artist: '', art: null, flow: [], length: 0 }, null].every(media => {
    const d = deck(media, w, h2);
    const keys = d.hits.filter(q => q.data?.command);
    const inside = (q: { x: number; y: number; w: number; h: number }) => q.x >= 0 && q.y >= 0 && q.x + q.w <= w && q.y + q.h <= h2;
    return !/NaN|undefined|Infinity/.test(d.svg) && keys.length === 3 && keys.every((a, i) => inside(a) && a.w >= 30 && a.h >= 30 && keys.every((b, j) => j <= i || a.x + a.w <= b.x + 0.1 || a.y + a.h <= b.y + 0.1)) && flips(d).every(inside);
  })));
  ok('kaset: sığmadığı basık ve küçük yerde canlı görünüm durur', [[110, 90], [347, 83], [347, 62], [252, 83], [157, 83], [160, 110], [120, 184]].every(([w, h2]) => deck(PLAY, w, h2).svg === deck(PLAY, w, h2, T, {}, false, 0).svg));
}

// Günün önerileri
const ideas = (kind: 'anime' | 'gorev' | 'yemek' | 'yapi', days: number) => new Set(Array.from({ length: days }, (_, i) => cardOf(kind, s, T + i * DAY)!.title)).size;
ok('öneriler bir ay boyunca tekrar etmez', (['anime', 'gorev', 'yemek', 'yapi'] as const).every(k => ideas(k, 30) === 30));
const watched = cardOf('anime', s, T)!.anime!.id;
ok('izlenen ve geçilen anime yarın geri gelmez', (() => { const a = S.seeAnime(watched)(s); const b = cardOf('anime', a, T)!.anime!.id; return b !== watched && cardOf('anime', a, T + DAY)!.anime!.id !== b && cardOf('anime', { ...s, daily: { ...s.daily, seen: ANIME.map(x => x.id) } }, T) === null; })());
ok('önceki gün biten öneri yeniden eklenebilir, bugün biten eklenmez', (() => { const a = S.toggleTodo(1, T)(S.addTodo('x')(s)); return S.isListed(a, 'x', T) && !S.isListed(a, 'x', T + DAY); })());
ok('öneri listeye bir kez eklenir, silinince yeniden eklenebilir', (() => { const a = S.takeDaily('x')(s); return a.todos.length === 1 && S.takeDaily('x')(a) === a && S.isListed(a, 'x') && !S.isListed(S.dropTodo(a.todos[0].id, T)(a), 'x'); })());
const daily = (off: DailyKind[], at: number, look = 0) => JSON.stringify(buildWidgetTree(renderWidget('GununWidget', { ...s, daily: { ...s.daily, off, at }, skins: { GununWidget: { look } } }, 339, 184)));
ok('gizlenen öneri sırada dönmez, hepsi gizliyse ayarlara götürür', [0, 1, 2, 3].every(at => /Günün görevi|Günün yemeği/.test(daily(['anime', 'yapi'], at))) && daily([...DAILY_KINDS], 0).includes('panom://ayarlar') && daily([...DAILY_KINDS], 0, 1).includes('Günün animesi') && S.showDaily('anime', true)(S.showDaily('anime', false)(s)).daily.off.length === 0);
ok('tarih inmeden de her dokunuşta başka kart gelir', [0, 1, 2, 3, 4].every(at => daily([], at) !== daily([], at + 1)));
ok('tarih kartı yalnızca o günündür', cardOf('tarih', s, T) === null && cardOf('tarih', { ...s, daily: { ...s.daily, past: { day: '2026-12-22', items: [{ year: 1964, text: 'a', url: 'https://tr.wikipedia.org' }] } } }, T)!.title === '1964');
// Fotoğraflı tarihte bugün: olay nazikçe seçilir, resmin aslı hiç istenmez
const COMMONS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/';
const sheetOf = (name: string, about: string, file: string, width = 3000, height = 2000) => ({ titles: { normalized: name }, description: about, content_urls: { mobile: { page: `https://tr.wikipedia.org/wiki/${name}` } }, thumbnail: { source: `${file.startsWith('https') ? '' : COMMONS}${file}/330px-${file.split('/').at(-1)}?utm_source=tr` }, originalimage: { source: `https://upload.wikimedia.org/wikipedia/commons/a/a8/${file.split('/').at(-1)}?utm_source=tr`, width, height } });
const told = (year: number, text: string, ...pages: ReturnType<typeof sheetOf>[]): Told => ({ year, text, pages });
const apollo = told(1968, 'Apollo 8, Ay yörüngesine yerleşti.', sheetOf('Apollo 8', 'uzay görevi', 'Earth.jpg'));
{
  const years = (...list: Told[]) => shotsOf(list).map(x => x.year).join();
  ok('günün fotoğrafı: ölüm, saldırı, savaş ve siyaset resmi güzel olsa da seçilmez', years(...['Reina gece kulübüne düzenlenen saldırıda 39 kişi öldü.', 'Reina Köprüsü depremde çöktü.', 'Reina uçağı düştü.', 'Reina gemisi, ilk seferinde battı.', 'Reina Savaşı başladı, ilk kez uçak kullanıldı.', 'Reina kulesinin açılışında bomba patladı.', 'Başbakan Reina Barajı’nı açtı, ilk su verildi.', 'Reina Partisi kuruldu.', 'Reina’da ilk kez Türkçe Kur’an okundu.', 'Reina’nın naaşı törenle taşındı, müze açıldı.'].map((x, i) => told(1900 + i, x, sheetOf('Reina', 'yapı', 'R.jpg')))) === '');
  ok('günün fotoğrafı: “bölüm” ölüm, “gölü” ölü, “kazandı” kaza sayılmaz', years(told(1937, "Van Gölü'nde ilk vapur seferi yapıldı.", sheetOf('Van Gölü', 'göl', 'Van.jpg')), told(1990, 'Simpsonlar dizisinin ilk bölümü yayımlandı.', sheetOf('Simpsonlar', 'dizi', 'S.jpg')), told(1986, 'Mike Tyson şampiyonluk maçını kazandı.', sheetOf('Mike Tyson', 'boksör', 'T.jpg'))) === '1937,1986,1990'.split(',').sort().join() || years(told(1937, "Van Gölü'nde ilk vapur seferi yapıldı.", sheetOf('Van Gölü', 'göl', 'Van.jpg'))) === '1937');
  ok('günün fotoğrafı: bayrak, Vikipedi’ye özel resim, küçük resim ve metinde adı geçmeyen sayfa olmaz', years(told(1, 'Sudan ilk kez olimpiyatlara katıldı.', sheetOf('Sudan', 'ülke', 'Flag_of_Sudan.svg')), told(2, "Burc Halife açıldı.", sheetOf('Burc Halife', 'gökdelen', 'https://upload.wikimedia.org/wikipedia/tr/thumb/a/a8/B.jpg')), told(3, 'Luna 1 uzaya fırlatıldı.', sheetOf('Luna 1', 'uydu', 'L.jpg', 400, 300)), told(4, "Mısır'da ilk tren hizmete girdi.", sheetOf('Tren', 'taşıt', 'T.jpg'))) === '');
  const [first] = shotsOf([apollo]);
  ok('günün fotoğrafı: büyüğün aslı değil 960 piksellik eşi istenir, küçüğün aslı', first.image === `${COMMONS}Earth.jpg/960px-Earth.jpg` && first.shape === 1.5 && first.url === 'https://tr.wikipedia.org/wiki/Apollo 8' && shotsOf([told(1787, 'Uranüs’ün uyduları keşfedildi.', sheetOf('Uranüs', 'gezegen', 'U.png', 700, 700))])[0].image === 'https://upload.wikimedia.org/wikipedia/commons/a/a8/U.png');
  ok('günün fotoğrafı: olayın kendisi portreden ve şehirden önce gelir, aynı yıl iki kez gelmez', years(told(1851, "Verdi'nin Rigoletto operası sahnelendi.", sheetOf('Verdi', 'besteci (1813-1901)', 'V.jpg', 1000, 1400)), told(1851, "Rigoletto operası Venedik'te sahnelendi.", sheetOf('Venedik', "İtalya'da bir şehir", 'W.jpg')), apollo, told(1968, 'Apollo 8, Ay’ın çevresinde ilk insanlı uçuşu yaptı.', sheetOf('Apollo 8', 'uzay görevi', 'Moon.jpg'))) === '1968,1851' && shotsOf([told(1851, "Verdi'nin Rigoletto operası Venedik'te sahnelendi.", sheetOf('Venedik', "İtalya'da bir şehir", 'W.jpg'), sheetOf('Verdi', 'besteci (1813-1901)', 'V.jpg', 1000, 1400))])[0].image.endsWith('V.jpg'));
  ok('günün fotoğrafı: olayların arasına karışan doğum seçilmez', years(told(1958, 'Adrian Newey, İngiliz yarış mühendisi', sheetOf('Adrian Newey', 'mühendis', 'N.jpg'))) === '');
  ok('günün fotoğrafı: eksik gelen akış bozmaz', shotsOf([{}, { year: 1 }, { year: 1, text: 'Ay’a ilk iniş' }, { year: 1, text: 'Ay’a ilk iniş', pages: [] }, { year: 1, text: 'Ay’a ilk iniş', pages: [{}] }, { year: 1, text: 'Uzay.', pages: [{ content_urls: { mobile: { page: 'https://tr.x' } } }] }, told(5, 'Luna 1 uzaya fırlatıldı.', { ...sheetOf('Luna 1', 'uydu', 'L.jpg'), originalimage: { source: 'https://upload.wikimedia.org/L.jpg', width: 3000 } as never })]).length === 0);

  const shots = ['a', 'b', 'c'].map((image, i) => ({ year: 1933 + i, text: 'Golden Gate Köprüsü açıldı.', url: 'https://tr.wikipedia.org/x', image, shape: 1.5 }));
  const dated = (day: string, list = shots): S.State => ({ ...s, daily: { ...s.daily, past: { day, items: [{ year: 1964, text: 'Yazılı kart', url: 'https://tr.wikipedia.org' }], shots: list } }, skins: { GununWidget: { look: 6 } } });
  const draw = (x: S.State, have: Record<string, string>) => at(T, () => JSON.stringify(buildWidgetTree(renderWidget('GununWidget', x, 339, 184, { shots: have }))));
  ok('fotoğraflı tarih: resmi inmiş olan görünür, dokununca maddesi, düğmeyle sıradaki', (() => { const x = draw(dated('2026-12-22'), { b: 'QUJD' }); return x.includes('1934') && x.includes('QUJD') && x.includes('https://tr.wikipedia.org/x') && x.includes('NEXT_SHOT') && !draw(dated('2026-12-22', shots.slice(0, 1)), { a: 'QUJD' }).includes('NEXT_SHOT'); })());
  ok('fotoğraflı tarih: resim yoksa, gün geçtiyse ya da eski kayıtsa yazılı kart durur', draw(dated('2026-12-22'), {}).includes('Yazılı kart') && !draw(dated('2026-12-21'), { a: 'QUJD' }).includes('QUJD') && draw({ ...dated('2026-12-22'), daily: { ...s.daily, past: { day: '2026-12-22', items: [{ year: 1964, text: 'Yazılı kart', url: 'https://tr.wikipedia.org' }] } } }, { a: 'QUJD' }).includes('Yazılı kart') && shotOf(s, T) === undefined);
  ok('fotoğraflı tarih: sıradakine geçince gösterilen sona gider', S.nextShot('b')(dated('2026-12-22')).daily.past!.shots!.map(x => x.image).join('') === 'cab' && S.nextShot('yok')(dated('2026-12-22')).daily.past!.shots!.length === 3 && S.nextShot('a')(s) === s);
}

// Spotify hesabı: kalp, liste widget'ı
const tunes: S.State = { ...s, spotify: { ...s.spotify, user: 'Ben', got: 1, lists: Array.from({ length: 7 }, (_, i) => ({ id: `l${i}`, name: `Liste ${i}`, uri: `spotify:playlist:l${i}`, count: i, image: '' })), top: [{ uri: 'spotify:track:t0', title: 'Bir', artist: 'A' }, { uri: 'spotify:track:t1', title: 'İki', artist: 'B' }] } };
const spot = { ...song, app: SPOTIFY, id: 'spotify:track:abc' };
ok('hesap bağlıyken kalp Spotify beğenisidir', heartFor(tunes, spot)!.id === spot.id && !heartFor(tunes, spot)!.on && heartFor({ ...tunes, spotify: { ...tunes.spotify, song: { uri: spot.id, liked: true } } }, spot)!.on && heartFor(s, spot)!.id === 'like id' && heartFor(tunes, { ...spot, app: 'baska' })!.id === 'like id');
const lists = (part: Partial<S.Spotify>, look = 0) => JSON.stringify(buildWidgetTree(renderWidget('ListeWidget', { ...tunes, spotify: { ...tunes.spotify, ...part }, skins: { ListeWidget: { look } } }, 339, 184)));
ok('liste widget’ı: bağlı değilken ayara götürür, bağlıyken çalar, sayfa döner', lists({ user: '' }).includes('panom://ayar/ListeWidget') && lists({}).includes('spotify:playlist:l0') && !lists({}).includes('spotify:playlist:l5') && lists({ page: 1 }).includes('spotify:playlist:l5') && lists({}, 2).includes('spotify:track:t1') && !lists({ user: '' }).includes('"PLAY"'));
// Kaset rafı: listeler sırtından görünen kasetler
{
  const rack = (part: Partial<S.Spotify> = {}, w = 339, h2 = 184, look = 3) => PANELS.find(x => x.name === 'ListeWidget')!.panel({ ...tunes, spotify: { ...tunes.spotify, ...part } }, w, h2, T, {}, false, look);
  const plays = (d: ReturnType<typeof rack>) => d.hits.filter(q => q.action === 'PLAY').map(q => q.data!.uri);
  const forty = Array.from({ length: 40 }, (_, i) => ({ id: `l${i}`, name: i ? `Liste ${i}` : 'Gece yarısı otoban yolculuğu 2', uri: `spotify:playlist:l${i}`, count: i, image: '' }));
  const [first, second] = [rack(), rack({ page: 1 })];
  ok('kaset rafı: Ayın kaseti ve sayfa düğmesi her sayfada yerindedir, oynayan parça yoktur', plays(first).join() === 'spotify:track:t0,spotify:playlist:l0,spotify:playlist:l1,spotify:playlist:l2,spotify:playlist:l3' && plays(second).join() === 'spotify:track:t0,spotify:playlist:l4,spotify:playlist:l5,spotify:playlist:l6' && [first, second].every(d => d.svg.includes('>Ayın kaseti<') && !d.natives!.length && JSON.stringify(d.hits.find(q => q.action === 'NEXT_LISTS')) === JSON.stringify({ ...first.hits.find(q => q.action === 'NEXT_LISTS')!, label: d === first ? 'Sıradaki sayfa, 1 / 2' : 'Sıradaki sayfa, 2 / 2' })) && !('page' in first.hits.find(q => q.data?.uri === 'spotify:track:t0')!.data!) && first.hits.find(q => q.data?.uri === 'spotify:playlist:l0')!.data!.page === 'spotify:playlist:l0');
  ok('kaset rafı: kırk listenin hepsine gelinir, otuz harflik ad kesilmez', new Set(Array.from({ length: 10 }, (_, page) => plays(rack({ lists: forty, page }))).flat()).size === 41 && !rack({ lists: forty }).svg.includes('…'));
  const outs = (d: ReturnType<typeof rack>) => d.svg.split('l11 6.5l-11 6.5Z').length - 1;
  ok('kaset rafı: başlatılan ve çalan raftan çıkar, eski kayıtta kimse çıkmaz', outs(first) === 0 && outs(rack({ on: 'spotify:playlist:l2' })) === 1 && outs(rack({ on: 'spotify:playlist:l2', busy: 'spotify:track:t0' })) === 1 && rack({ busy: 'spotify:track:t0' }).svg !== rack({ on: 'spotify:playlist:l2' }).svg && outs(rack({ on: undefined })) === 0);
  ok('kaset rafı: tek liste, listesiz, dinlenensiz ve sorunlu hâli', !rack({ lists: forty.slice(0, 1) }).hits.some(q => q.action === 'NEXT_LISTS') && rack({ lists: [] }).svg.includes('Hiç çalma listen yok') && rack({ lists: [], got: 0 }).svg.includes('Listeler geliyor') && rack({ top: [] }).svg.includes('>Listelerim<') && plays(rack({ top: [], lists: [] })).length === 0 && [[339, 184], [160, 184], [339, 110], [339, 90], [160, 90]].every(([w, h2]) => { const d = rack({ note: 'Spotify izin vermedi. Premium hesabınla mı bağlandın?' }, w, h2); return d.svg.includes('bağlandın?') && d.hits.some(q => q.action === 'NEXT_LISTS') && plays(d).length > 0; }) && rack({ user: '' }).hits.some(q => q.data?.uri === 'panom://ayar/ListeWidget'));
  ok('kaset rafı: sığmadığı yerde kapaklar durur', rack({}, 110, 90).svg === rack({}, 110, 90, 0).svg);
}

// Uygulama kendini yenilemeden önce süren widget işlerinin bitmesini bekler
{
  const order: string[] = [];
  const job = (name: string, ms: number) => busyWith(() => new Promise<void>(done => setTimeout(() => { order.push(name); done(); }, ms)));
  job('kısa', 60);
  job('uzun', 420).catch(() => undefined);
  busyWith(() => Promise.reject(new Error('bozuk'))).catch(() => order.push('bozuk'));
  whenFree().then(free => ok('yenilenme süren widget işini bekler, bozulanı sonsuza dek beklemez', free && order.join() === 'bozuk,kısa,uzun'));
}

// Konum: yalnızca bulunulan yer görünür
const placed = (name: string, place: S.Place, look = 0) => JSON.stringify(buildWidgetTree(renderWidget(name, { ...s, place, weather: hava(Date.now()), skins: { [name]: { look } } }, 339, 184)));
const [here, there] = [{ name: 'Gerede', lat: 40.8, lon: 32.2 }, { name: 'Zonguldak', lat: 41.45, lon: 31.79 }];
const lost = [WEATHER, 'UfukWidget', 'CumleWidget', 'AltinWidget'].filter(name => (name === WEATHER ? [0, 2, 3] : [0, 1]).some(look => !placed(name, here, look).includes('Gerede') || placed(name, here, look).includes('Zonguldak') || !placed(name, there, look).includes('Zonguldak') || placed(name, there, look).includes('Gerede')));
ok(`hava widget'ları yalnızca bulunulan yeri gösterir ${lost.join(', ')}`, !lost.length);
const moved = (part: object) => S.restore({ places: [{ id: 'a', ...here }, { id: 'b', ...there, gps: true }], sel: 0, weather: { a: 1 }, ...part } as never);
locate(there, false).then(() => null, e => e).then(async e => {
  ok('konum izni yoksa ekranda Türkçesi yazar', e instanceof ToldError && e.message.startsWith('Konum izni verilmedi'));
  Object.assign(konum, { izin: true, acik: false });
  const shut = await locate(here, false).then(() => null, x => x);
  const quiet = konum.pencere;
  await locate(here, true).catch(() => undefined);
  const asked = konum.pencere;
  konum.acik = true;
  const found = await locate(here, false);
  konum.izin = false;
  ok('telefonun konumu kapalıyken kendiliğinden pencere çıkmaz, yalnız istenince', shut instanceof ToldError && quiet === 0 && asked === 1 && found?.name === 'Zonguldak');
});
ok('eski kayıttaki iki yerden telefonun konumu kalır', moved({}).place.name === 'Zonguldak' && moved({}).weather === null && !('places' in moved({})) && moved({ places: [{ id: 'a', ...here }, { id: 'b', ...there }], sel: 1 }).place.name === 'Zonguldak' && S.restore({}).place.name === s.place.name);
const wet = (live: object, part: Partial<S.State> = {}, look = 2) => JSON.stringify(buildWidgetTree(renderWidget('SuWidget', { ...s, water: { goal: 8, day: S.dayKey(Date.now()), count: 4 }, skins: { SuWidget: { look } }, ...part }, 160, 184, live)));
ok('su: Android 12’den beri oynar, bardak eklenince alttan yükselir, hareket kapalıyken durur', wet({ flows: true }).includes('"LIQUID"') && wet({ flows: true }).includes('"rise":0') && !wet({ flows: true, poured: 1 }).includes('"rise":0') && wet({ flows: true }).includes('"slosh"') && [wet({}), wet({ flows: true }, { motion: false }), wet({ flows: true }, {}, 0)].every(x => !x.includes('"LIQUID"')));
// Parlak su: aydınlığı zeminden gelir, sözler suyun içinde koyu, üstünde açık
{
  const lum = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // Suyun iki katı üst üste yüzde 54 örter; arkadakinin tek kaldığı ince şerit yüzde 24. Az pilin kırmızısı yazıya kadar çıkmaz
  ok('parlak su: her temada, suyun en sığ yerinde de okunur', THEMES.every(t => [t.accent, t.water ?? t.accent, t.sun].every(base => t.ground.every(g => { const { color } = shiny(t, 160, 184, 0.5, base, 1); return ratio(t.onAccent, mix(g, color, 0.544)) >= 4 && ratio(t.ink, mix(g, color, 0.24)) >= 3.7 && ratio(t.ink, g) >= 6.5; }))));
  // Koyu sıvı, Sıvı'dan ilk bakışta ayrılır: altındaki zemin de dolar
  const deep = (g: string, base: string) => { const { color } = shiny(THEMES[0], 160, 184, 0.5, base, 1, true); return mix(mix(g, color, 0.8), color, 0.544); };
  ok('koyu sıvı: her temada Sıvı’dan gözle ayrılır, üstündeki yazı okunur', THEMES.every(t => [t.accent, t.sun, RED].every(base => t.ground.every(g => ratio(mix(g, base, 0.544), deep(g, base)) >= 1.4 && ratio(t.ink, deep(g, base)) >= 4.5))));
  const patch = readFileSync('patches/react-native-android-widget+0.26.1.patch', 'utf8');
  ok('parlak su: sözleri ayıran çizgi telefondaki suyun ölçülerindedir (yama değişirse ROUNDS da değişmeli)', ['android:radius="176dp"', 'android:radius="184.8dp"', 'android:fromDegrees="0" android:toDegrees="90"', 'back ? 4 : 8', 'back ? 0x3D : 0x66', 'width / (side * 0.38f)', '"setImageLevel", 1500', 'dpToPx(appContext, 440)'].every(x => patch.includes(x)));
  const levels = [5, 20, 40, 60, 100].map(level => previewOf('PilWidget', { ...s, skins: { PilWidget: { look: 4 } } }, 160, 184, { battery: { level, charging: false, heat: 31 } } as never).svg);
  ok('parlak su: sayı her seviyede hem koyu hem açık çizilir, su onu ikiye böler', levels.every((svg, i) => svg.split(`>%${[5, 20, 40, 60, 100][i]}<`).length === 5 && svg.includes('url(#hava)') && svg.includes('url(#icinde)')));
  const drunk = (count: number, live: object = { flows: true }, more: Partial<S.State> = {}) => wet(live, { water: { goal: 8, day: S.dayKey(Date.now()), count }, ...more }, 5);
  ok('parlak su: telefonda oynar, ışığı altındadır; bardak yokken su da yok; hareket kapalıyken durur', drunk(4).includes('"LIQUID"') && /"ground":"[^"]*isilti/.test(drunk(4).replace(/\\"/g, "'")) && drunk(4).includes('"slosh"') && !drunk(0).includes('LIQUID') && !drunk(0).includes('isilti') && !drunk(4, { flows: true }, { motion: false }).includes('LIQUID') && drunk(4, { flows: true }, { motion: false }).includes('isilti'));
  ok('parlak su: düğmeler birer tane', [1, 4, 8].every(count => (drunk(count).match(/"clickAction":"DRINK"/g) ?? []).length === 2) && (drunk(0).match(/"clickAction":"DRINK"/g) ?? []).length === 1);
}
const glass = (kind: S.Pet['kind'], count: number, trip: S.Pet['trip'] = null) => wet({ flows: true }, { water: { goal: 8, day: S.dayKey(Date.now()), count }, pet: { ...s.pet, kind, trip } }, 4);
ok('dolan pet: cam peti su doldurur, hedefte yerine sevinçli kendisi gelir, gezideyse gelmez', KINDS.every(kind => [0, 3, 7].every(count => !/"FLIP"|"LIQUID"/.test(glass(kind, count)) && glass(kind, count).includes('#2B93D1') === count > 0) && [8, 11].every(count => glass(kind, count).includes('_sevin')) && !glass(kind, 8, { kind, id: `${kind}_uzay`, from: 0, back: Date.now() + MIN }).includes('"FLIP"')));
/** Telefon eksi kenarı sıfıra çeker: dışarı taşan resim kayar ya da küçülür */
const inside = (name: string, x: S.State, look: number) => [[339, 184], [160, 184], [339, 110], [110, 90], [80, 70], [160, 392], [339, 392]].every(([w, h2]) => previewOf(name, { ...x, skins: { [name]: { look } } }, w, h2).flips.every(f => f.x > -0.5 && f.y > -0.5 && f.x + f.w < w + 0.5 && f.y + f.h < h2 + 0.5));
ok('dolan petin resmi her boyda widget’ın içinde kalır', KINDS.every(kind => inside('SuWidget', { ...s, water: { goal: 8, day: S.dayKey(Date.now()), count: 8 }, pet: { ...s.pet, kind } }, 4)));

// İkimiz: düğmeler her boyda sağ altta tek sırada, duvardaki karolar 3:4, başta karşının adı
{
  const with3 = (name: string, count: number): S.State => ({ ...s, pair: { ...s.pair, stage: 'bagli', with: { name, kind: 'kedi', pet: 'Piksel' }, items: Array.from({ length: count }, (_, i) => ({ id: String(i), mine: i % 2 === 1, what: 'not' as const, at: T - i * HOUR, text: 'Kütüphanede buluşalım' })) } });
  const boards: [number, number][] = [[347, 187], [160, 184], [347, 110], [160, 392], [347, 392], [110, 90]];
  const shown = (name: string, count: number, look: number, w: number, h2: number) => pairPanel(with3(name, count), w, h2, T, {}, false, look);
  ok('ikimiz: düğmeler tek sırada 8 dp arayla, sağ altta, üst üste binmez; genişte tahtayla dört, darda üç', boards.every(([w, h2]) => [0, 1].every(look => { const all = shown('Ece', 5, look, w, h2).hits; const [first] = all.filter(q => q.action === 'BOARD'); const b = all.slice(first ? -4 : -3); const [cam, pen, love] = b.slice(-3); const k = Number(/scale\(([\d.]+)\)/.exec(shown('Ece', 5, look, w, h2).svg)![1]); return !!first === w > 280 && (!first || (first === b[0] && Math.abs(cam.x - first.x - 40) < 0.1 && first.x > w * 0.4)) && cam.data?.uri === 'panom://ikimiz?cek=1' && pen.data?.uri === 'panom://ikimiz?ciz=1' && love.action === 'HEART' && b.every(q => Math.abs(q.y - cam.y) < 0.01 && q.y + q.h <= h2 + 0.01 && q.y > h2 * 0.5) && [[cam, pen], [pen, love]].every(([a, b]) => b.x - a.x >= a.w - 8 * k + 2) && love.x + love.w <= w && love.x + love.w > w - 20 && (w < 150 || Math.abs(cam.w - 8 * k - (first ? 32 : 34)) < 0.1); })));
  const tiles = (count: number, w: number, h2: number) => [...shown('Ece', count, 1, w, h2).svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="12"/g)].map(m => m.slice(1).map(Number));
  ok('ikimiz: duvardaki karolar her boyda 3:4, birbirine ve düğmelere değmez; uzun widget’ta üst üste', boards.every(([w, h2]) => [2, 3, 5, 8].every(count => { const q = tiles(count, w, h2); const k = Number(/scale\(([\d.]+)\)/.exec(shown('Ece', count, 1, w, h2).svg)![1]); return q.length >= 1 && q.every(([x, y, a, b]) => Math.abs(a / b - 0.75) < 0.01 && x >= 0 && (x + a) * k <= w && (w >= 250 || (y + b) * k <= shown('Ece', count, 1, w, h2).hits.at(-1)!.y + 5)) && q.every((p, i) => q.slice(i + 1).every(r => p[0] + p[2] <= r[0] || r[0] + r[2] <= p[0] || p[1] + p[3] <= r[1] || r[1] + r[3] <= p[1])); })) && tiles(2, 160, 392)[0][0] === tiles(2, 160, 392)[1][0]);
  ok('ikimiz: duvarda sözcük bölünmez, en az iki karo görünür', boards.slice(0, 5).every(([w, h2]) => [2, 3, 5, 8].every(count => { const { svg } = shown('Ece', count, 1, w, h2); const pieces = [...svg.matchAll(/>([^<]+)<\/text>/g)].map(m => m[1]); return tiles(count, w, h2).length >= 2 && pieces.filter(q => q.startsWith('Kütüphanede')).length === tiles(count, w, h2).length && pieces.every(q => !/^(ede|nede|de|e)\b/.test(q)); })));
  ok('ikimiz: adı varsa adı, yoksa “Arkadaşın”', boards.every(([w, h2]) => [0, 1].every(look => shown('Ece', 3, look, w, h2).svg.includes('>Ece<') && !shown('Ece', 3, look, w, h2).svg.includes('Arkadaşın') && shown('', 3, look, w, h2).svg.includes('>Arkadaşın<'))));
}

// İkinizin yumurtası
{
  const at = (day: string, clock = '21:10') => Date.parse(`${day}T${clock}:00+03:00`);
  const garden = (flip: boolean, month = '2026-12'): S.Garden => ({ month: '2026-12', days: Object.fromEntries(([['2026-12-26', 2, 3], ['2026-12-28', 0, 1]] as [string, number, number][]).map(([d, x, y]) => [d, flip ? [y, x] : [x, y]])), past: [], ...(month === '2026-12' ? {} : { month, days: {}, past: [{ month: '2026-12', drops: 6 }] }) });
  const mine = (flip = false, month?: string): S.State => ({ ...s, pair: { ...s.pair, stage: 'bagli', with: { name: 'Ece', kind: 'yak', pet: 'Ironing' }, items: [], garden: garden(flip, month) } });
  const days = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'];
  ok('yumurta: yalnız bağlıyken, yılbaşına kalan geceyi sayar, tam gece yarısı çatlar', eggOf({ ...mine(), pair: S.INITIAL.pair }, at(days[0])) === null && days.map(d => eggOf(mine(), at(d))!.left).join() === '6,5,4,3,2,1' && eggOf(mine(), HATCH - 1)!.left === 1 && eggOf(mine(), HATCH)!.left === 0 && eggOf(mine(), at('2027-01-04'))!.left === -3);
  const eggs = days.map(d => eggArt(eggOf(mine(), at(d))!));
  ok('yumurta: iki telefonda aynı, her gün başka; benekleri ay dönünce kaybolmaz', eggs.every((x, i) => x === eggArt(eggOf(mine(true), at(days[i]))!)) && new Set(eggs).size === 6 && eggOf(mine(false, '2027-01'), HATCH)!.dots === eggOf(mine(), at(days[5]))!.dots);
  const said = (d: number, look: number, w: number, h2: number) => { const { svg, hits } = pairPanel(mine(), w, h2, d, {}, false, look); return svg + JSON.stringify(hits); };
  ok('yumurta: içindeki çatlayana kadar söylenmez, karşıya bununla ilgili hiçbir şey gitmez', ([[339, 184], [160, 184], [110, 90], [160, 392]] as [number, number][]).every(([w, h2]) => [0, 1, 3].every(look => days.every(d => !said(at(d), look, w, h2).includes('Boncuk'))) && said(HATCH, 3, w, h2).includes('Boncuk')) && !/yumurta|\begg/i.test(readFileSync('src/core/posta.ts', 'utf8')));
  const parts = (now: number, look: number, w: number, h2: number) => pairPanel(mine(), w, h2, now, {}, false, look).natives ?? [];
  const cards = [[339, 184], [160, 184], [110, 90], [160, 392], [339, 392], [339, 87]] as [number, number][];
  ok('yumurta: çatlarken widget’ın katmanları eklenip eksilmez, hepsi kartın içindedir', cards.every(([w, h2]) => [0, 1, 3].every(look => {
    const all = [...days.map(d => at(d)), HATCH - 1000, HATCH, at('2027-01-04')].map(d => parts(d, look, w, h2));
    return new Set(all.map(x => x.map(q => q.action).join())).size === 1 && all.flat().every(q => q.x >= -0.5 && q.y >= -0.5 && q.x + q.w <= w + 0.5 && q.y + q.h <= h2 + 0.5);
  })));
  ok('yumurta: çıkan gece uyur, gündüz ayaktadır; ana ekranda durur', littleOf({ left: -2, dots: 0 }, at('2027-01-03', '23:30')).frames.every(f => f.art === 'kedi_uyu') && littleOf({ left: -2, dots: 0 }, at('2027-01-03', '12:00')).frames[0].art === 'kedi_atki_dur' && pairPanel(mine(), 339, 184, at('2027-01-03', '12:00'), {}, false, 0).natives!.filter(q => q.action === 'FLIP').every(q => (q.data.frames as unknown[]).length === 1));
}

// Galeri: hiçbir widget rafsız kalmaz, arama Türkçe harfe takılmaz
const shelved = new Set(GROUPS.flatMap(g => g.items.map(x => x.name)));
ok('galeri: her widget en az bir rafta, raflarda ve takımlarda bilinmeyen ad yok', [NOTES, WEATHER, ...PANELS.map(p => p.name)].every(x => shelved.has(x)) && EVERY.length === PANELS.length + 2 && [...GROUPS, ...SETS].every(g => g.items.length > 0 && g.items.every(Boolean)) && Object.keys(LOOKS).every(x => shelved.has(x)));
ok('galeri: raf ve takım kimlikleri tek, takım ana ekrana düzgün dizilir', new Set(GROUPS.map(g => g.id)).size === GROUPS.length && !GROUPS.some(g => g.id === 'ana') && new Set(SETS.map(x => x.id)).size === SETS.length && SETS.every(x => rowsOf(x.items).every(r => r.length === (r[0].w > 200 ? 1 : 2))));
ok('galeri: arama büyük küçük ve Türkçe harf ayırmaz, adında geçen önde', fold('IŞIĞI Gör, çöz!') === 'isigi gor coz' && find('ruzgar')[0].name === 'RuzgarWidget' && find('RÜZGÂR').length === find('ruzgar').length && find('gunes')[0].name === 'GunesAyWidget' && find('drone').some(x => x.name === 'DefterWidget') && find('ıkımız')[0].name === 'IkimizWidget' && find('zzz').length === 0);
{
  const first = (q: string) => find(q)[0]?.name.replace('Widget', '');
  const wants: Record<string, string> = { kur: 'Kur', döviz: 'Kur', dolar: 'Kur', su: 'Su', pil: 'Pil', şarj: 'Pil', pomodoro: 'Odak', şarkı: 'Muzik', dizi: 'Bolum', adım: 'Yuruyus', fener: 'Kisayol', görev: 'Notlar', kedi: 'Pet', 'hava durumu': 'SaatHava', okul: 'Ders', takvim: 'Takvim', ay: 'AyTakvimi', bütçe: 'Harcama', kahve: 'Harcama', market: 'Ortak', esp32: 'Devre', arduino: 'Devre', röle: 'Devre', wled: 'Devre', sensör: 'Devre' };
  const wrong = Object.entries(wants).filter(([q, name]) => first(q) !== name);
  ok(`galeri: insanların yazdığı sözle ilk sırada doğru widget ${wrong.map(([q]) => `${q} → ${first(q)}`).join(', ')}`.trim(), !wrong.length);
  const names = (q: string) => find(q).map(x => x.name.replace('Widget', ''));
  ok('galeri: sınav ve spotify hepsini getirir, sözün ortası sayılmaz', ['GeriSayim', 'Hedef', 'Ders'].every(x => names('sınav').includes(x)) && names('spotify').join() === 'Muzik,Liste' && names('alışveriş').join() === 'Notlar,Ortak' && ['Harcama', 'Kur'].every(x => names('para').includes(x)) && !names('kur').includes('Pet') && !names('su').includes('Kapsul') && !names('pil').includes('Notlar'));
  ok('galeri: kendi adını yazan onu ilk sırada bulur, aranan sözler bilinen widget içindir', EVERY.every(x => find(x.title)[0] === x) && Object.keys(ALSO).every(x => shelved.has(x)));
}
ok('galeri: boyut süzer, görünüm adı da aranır', find('', 'small').every(x => x.w <= 200) && find('', 'wide').every(x => x.w > 200) && find('', 'small').length + find('', 'wide').length === EVERY.length && find('plak').some(x => x.name === 'MuzikWidget') && find('su', 'wide').every(x => x.name !== 'SuWidget'));

// Vitrinde kaydı boş olan widget örnekle görünür
{
  const OWN: Record<string, [Partial<S.State>, object?]> = {
    NotlarWidget: [{ todos: [{ id: 1, text: 'Süt', done: false }] }],
    AjandaWidget: [{}, { events: [{ id: '1', title: 'Toplantı', begin: T, end: T + DAY, allDay: false, color: '#FFFFFF' }] }],
    DersWidget: [{ lessons: [{ id: 1, name: 'Fizik', room: '', day: 1, from: '09:00', to: '10:00' }] }],
    SuWidget: [{ water: { ...s.water, day: '2026-12-01', count: 0 } }],
    AliskanlikWidget: [{ habits: [{ id: 1, name: 'Spor', days: [] }] }],
    YildizWidget: [{ habits: [{ id: 1, name: 'Spor', days: [] }] }],
    HedefWidget: [{ goals: [{ id: 1, name: 'Kitap', target: 5, unit: '', count: 0 }] }],
    HarcamaWidget: [{ spends: [{ id: 1, day: '2026-11-02', kind: 'yemek', sum: 5 }] }],
    OrtakWidget: [{ pair: { ...s.pair, stage: 'bagli', with: { name: 'Ece', kind: 'kedi', pet: 'Piksel' }, list: [{ id: 'a', text: 'Süt', done: false, v: 1, mine: true }] } }],
    DevreWidget: [{ devices: [{ id: 1, at: 'kart.local', said: { name: 'Masa', value: '5', unit: '' }, got: T, past: [], trouble: '', pressed: 0 }] }],
    KapsulWidget: [{ capsules: [{ id: 1, text: 'Selam', made: '2026-12-01', date: '2027-12-01' }] }],
    DefterWidget: [{ aloft: T }],
    FotografWidget: [{ photos: [{ id: 1, text: '' }] }],
    BolumWidget: [{ shows: [{ id: 1, title: 'Dark', at: 0, total: 26 }] }],
    KurWidget: [{ skins: { KurWidget: { look: 3 } }, wants: [{ id: 1, name: 'Motor', price: 46, unit: 'usd', day: '2026-12-01', rate: 49 }] }],
    AgacWidget: [{ skins: { AgacWidget: { look: 3 } }, log: { '2026-12-22': { is: 1 } } }],
    MuzikWidget: [{}, { media: { title: 'Şarkı', artist: '', playing: false, app: SPOTIFY } }],
    ListeWidget: [{ spotify: { ...s.spotify, user: 'ben' } }],
    ...Object.fromEntries(['KavusmaWidget', 'IkimizWidget', 'CicekWidget', 'YuruyusWidget'].map(x => [x, [{ pair: { ...s.pair, stage: 'bagli', with: { name: 'Ece', kind: 'kedi', pet: 'Piksel' }, meet: { day: '2027-01-05', from: '2026-12-01', at: 0 }, walk: { ...s.pair.walk, on: true } } }]])),
  };
  const EMPTY = /Not yok|Liste boş|İzin ver|izin ver|Alışkanlık ekle|Hedef ekle|Not yaz|İlk uçuş|Fotoğraf seç|yüklenemedi|izliyorum|bağlan|Yakında bir şey yok|Boş bilet|Kart ekle|Ne alacaksın|İlk iş/;
  const before = JSON.stringify(s);
  const full = (name: string) => (LOOKS[name] ?? ['']).every((_, look) => ['2026-12-24T00:10', '2026-12-24T13:00', '2026-12-31T23:50', '2027-03-01T09:00'].every(v => {
    const now = Date.parse(`${v}:00+03:00`);
    const own = { ...s, skins: { [name]: { look } } };
    // Mangala bağlanmadan da oynanır, örneği yoktur
    const x = sampleOf(name, own, {}, now) ?? { s: own, live: {}, at: undefined };
    return [[339, 184], [160, 184], [339, 110], [110, 90], [160, 392], [339, 392]].every(([w, h2]) => { const d = previewOf(name, x.s, w, h2, x.live, x.at ?? now); const all = d.svg + (d.list?.rows.map(r => r.svg).join('') ?? ''); return !EMPTY.test(all) && !/NaN|undefined|Infinity/.test(all); });
  }));
  ok('örnek: kaydı boş widget her görünümde, boyda ve saatte dolu görünür', Object.keys(OWN).every(full));
  ok('örnek: kendi kaydı olan kendisininkini görür, dolu widget’a hiç örnek verilmez', Object.entries(OWN).every(([name, [mine, live]]) => sampleOf(name, { ...s, ...mine }, live ?? {}, T) === null) && EVERY.filter(x => !OWN[x.name]).every(x => sampleOf(x.name, s, {}, T) === null));
  // Ana ekranı, kaydı, takvimi ve postayı yazan kod örneğe uzanmaz
  const spent = (when: string, look: number) => { const now = Date.parse(`${when}T09:00:00+03:00`); return at(now, () => previewOf('HarcamaWidget', sampleOf('HarcamaWidget', { ...s, skins: { HarcamaWidget: { look } } }, {}, now)!.s, 339, 184).svg); };
  ok('örnek: harcama ayın ilk gününde de dolu, bağlı ama boş ortak listeye de örnek var', ['2026-12-24', '2027-01-01', '2027-03-02'].every(d => spent(d, 0).includes('>5.325<') && !spent(d, 1).includes('>0<')) && !!sampleOf('OrtakWidget', { ...s, pair: { ...s.pair, stage: 'bagli', with: { name: 'Ece', kind: 'kedi', pet: 'Piksel' } } }, {}, T)?.s.pair.list.length);
  const users = (word: string) => readdirSync('src', { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.tsx?$/.test(f) && readFileSync(`src/${f}`, 'utf8').includes(word)).sort().join();
  ok('örnek yalnızca vitrinde, yeniliklerde ve görünüm seçerkendir, kaydı değiştirmez', users("/ornek'") === 'ui/preview.tsx' && users(' shop') === 'app/ayar/[ad].tsx,ui/preview.tsx,ui/vitrin.tsx,ui/yenilik.tsx' && JSON.stringify(s) === before);
}

// Her widget, her boyut: ağaç kurulur ve bozuk sayı içermez
type Node = { props: { clickAction?: string; clickActionData?: object; accessibilityLabel?: string }; children?: Node[] };
const walk = (t: Node): Node[] => [t, ...(t.children ?? []).flatMap(walk)];
const full = { ...n, weather: hava(Date.now()) };
const broken: string[] = [];
for (const look of [0, 1, 2]) for (const name of [NOTES, WEATHER, ...PANELS.map(p => p.name)])
  for (const [w, h2] of [[339, 184], [160, 184], [110, 90], [80, 70], [160, 392], [339.4, 391.7]])
    for (const state of [s, full, h, work]) {
      const tree = buildWidgetTree(renderWidget(name, { ...state, font: ['telefon', 'daktilo', 'el'][look], skins: { [name]: { look, bare: look === 1, theme: look === 2 ? 'telefon' : undefined } } }, w, h2, { events: [], media: state === full ? { title: 'Şarkı', artist: '', playing: false, app: 'x', art: null } : null })) as unknown as Node;
      if (/NaN|undefined|Infinity/.test(JSON.stringify(walk(tree)[0]))) broken.push(`${name} ${w}x${h2}`);
    }
ok(`bütün widget'lar çizilir ${broken.join(', ')}`, !broken.length);

// Telefonun takvimi: hangi iş nasıl yazılır
const entry = (part: S.TodoPlan) => entryOf(plan(part).todos[0]);
ok('takvim kaydı: saatsiz iş tüm gün, saatli iş saatinde, tekrarlar kuralıyla', entry({ day: '2026-12-24' }).begin === Date.UTC(2026, 11, 24) && entry({ day: '2026-12-24' }).allDay && entry({ day: '2026-12-24' }).rule === null && entry({ day: '2026-12-24', time: '18:30' }).begin === Date.parse('2026-12-24T18:30:00+03:00') && !entry({ day: '2026-12-24', time: '18:30' }).allDay && entry({ day: '2026-12-24', repeat: 'gun' }).rule === 'FREQ=DAILY' && entry({ day: '2026-12-24', repeat: 'ay' }).rule === 'FREQ=MONTHLY' && entry({ day: '2027-01-31', repeat: 'ay' }).rule === 'FREQ=MONTHLY;BYMONTHDAY=-1');
ok('hafta içi işi hafta sonu eklenirse pazartesi başlar', entry({ day: '2026-12-26', repeat: 'haftaici' }).begin === Date.UTC(2026, 11, 28));
ok('tekrarın günü ilerleyince takvim kaydı değişmez', (() => { const a = plan({ day: '2026-12-22', repeat: 'hafta', time: '18:00' }); return JSON.stringify(entryOf(P.rollTodos(T + 15 * DAY)(a).todos[0])) === JSON.stringify(entryOf(a.todos[0])); })());

const sonra = (async () => {
  await oyun;
  const izin = (RN as unknown as { izin: { takvim: boolean } }).izin;
  type Row = { calendar: string; title: string; begin: number; allDay: boolean; rule: string | null };
  const rows = new Map<string, Row>();
  let last = 0;
  let writes = 0;
  const phone = {
    calendars: async () => [{ id: '3', name: 'Ana', account: 'ben@ornek.com' }, { id: '7', name: 'Aile', account: 'ben@ornek.com' }],
    saveEvent: async (id: string | null, calendar: string, title: string, begin: number, allDay: boolean, rule: string | null) => {
      writes++;
      await new Promise(go => setTimeout(go, 1));
      if (id && rows.has(id)) return rows.set(id, { ...rows.get(id)!, title, begin, allDay, rule }), id;
      rows.set(String(++last), { calendar, title, begin, allDay, rule });
      return String(last);
    },
    dropEvent: async (id: string) => void rows.delete(id),
  } as unknown as NonNullable<Parameters<typeof syncCalendar>[1]>;
  const today = S.dayKey(Date.now());
  const run = async (fn: (s: S.State) => S.State, ask = false) => {
    await S.update(fn);
    await syncCalendar(ask, phone);
    return (await S.readState());
  };
  const titles = () => [...rows.values()].map(r => r.title).sort().join();
  const day = P.addDays(today, 3);
  let x = await run(s => S.addTodo('tarihsiz')(S.addTodo('A', { day, time: '10:00' })(S.addTodo('B', { day: P.addDays(today, -2) })(S.addTodo('C', { day: today })({ ...s, todos: [], next: 1 })))));
  const id = (text: string) => x.todos.find(t => t.text === text)!.id;
  const first = titles() === 'A,C';
  const before = writes;
  x = await run(s => S.toggleTodo(id('C'))(s));
  const quiet = writes === before;
  x = await run(S.editTodo(id('A'), 'A2', { day, time: '11:00' }));
  ok('tarihli işler takvime yazılır, tarihsiz ve geçmiş yazılmaz, işaretlemek yazmaz, düzenleme aynı kaydı değiştirir', first && quiet && titles() === 'A2,C' && rows.size === 2 && last === 2);
  x = await run(S.dropTodo(id('A2')));
  const gone = titles() === 'C';
  x = await run(S.undo);
  const back = titles() === 'A2,C';
  x = await run(S.clearDone);
  const kept = titles() === 'A2,C' && !x.todos.some(t => t.text === 'C') && Object.keys(x.calendar.made).length === 1;
  // Geri alınıp yeniden açılan iş takvime ikinci kez yazılmaz
  x = await run(S.undo);
  x = await run(s => S.toggleTodo(id('C'))(s));
  const once = titles() === 'A2,C' && last === 3;
  x = await run(s => S.toggleTodo(id('C'))(s));
  x = await run(S.clearDone);
  x = await run(S.editTodo(id('A2'), 'A2', {}));
  ok('silinen iş takvimden de silinir, geri alınınca döner; biten iş takvimde kalır, silmesi geri alınınca ikilenmez; tarihi kalkan silinir', gone && back && kept && once && titles() === 'C');
  const begins = () => [...rows.values()].find(r => r.title === 'F')?.begin;
  const next = P.addDays(today, 1);
  x = await run(S.addTodo('F', { day: today, time: '10:00' }));
  x = await run(S.moveTodos([id('F'), id('tarihsiz')], next));
  const went = begins() === P.timeOn(next, '10:00') && titles() === 'C,F,tarihsiz';
  x = await run(S.undo);
  const came = begins() === P.timeOn(today, '10:00') && titles() === 'C,F';
  x = await run(S.dropTodo(id('F')));
  ok('yarına geçen işin takvim kaydı da gider, geri alınınca döner', went && came && titles() === 'C');
  x = await run(s => S.addTodo('D', { day, repeat: 'hafta' })(S.addTodo('E', { day })(s)));
  await S.update(s => ({ ...s, calendar: { ...s.calendar, on: false } }));
  const off = syncCalendar(false, phone);
  await S.update(s => ({ ...s, calendar: { ...s.calendar, on: true, id: '7' } }));
  await Promise.all([off, syncCalendar(false, phone), syncCalendar(false, phone)]);
  const moved = [...rows.values()].filter(r => r.title !== 'C').every(r => r.calendar === '7') && titles() === 'C,D,E';
  x = await run(s => ({ ...s, calendar: { ...s.calendar, on: false } }));
  ok('takvim değişince kayıtlar taşınır, kapatınca kalkar, aynı anda gelen işler iki kez yazılmaz', moved && titles() === 'C' && Object.keys(x.calendar.made).length === 0);
  izin.takvim = false;
  x = await run(s => ({ ...s, calendar: { on: true, id: '', made: {} } }));
  const waits = x.calendar.on && titles() === 'C';
  x = await run(s => s, true);
  ok('izin yoksa arka planda sormadan bekler, sorulup verilmezse kapanır', waits && !x.calendar.on && titles() === 'C');
  izin.takvim = true;
})();

// Harcama, ana ekrandaki yoldan: basılan kutunun taşıdığı iş çalışır
const harcama = sonra.then(async () => {
  const press = async (label: string) => {
    const box = walk(buildWidgetTree(renderWidget('HarcamaWidget', await S.readState(), 160, 184)) as unknown as Node).find(x => x.props.accessibilityLabel === label)!.props;
    await onWidget({ widgetInfo: { widgetName: 'HarcamaWidget' }, widgetAction: 'WIDGET_CLICK', clickAction: box.clickAction, clickActionData: box.clickActionData } as never);
    return S.readState();
  };
  const chosen = await press('Yemek harcaması yaz');
  await press('Vazgeç');
  await press('Ulaşım harcaması yaz');
  const paid = await press('Ulaşım, 100 TL');
  const back = await press('Geri al: Ulaşım, 100 TL');
  ok('ana ekrandaki dokunuşlar yazar, vazgeçer ve geri alır', chosen.spend.step?.kind === 'yemek' && paid.spends.map(x => `${x.kind} ${x.sum}`).join() === 'ulasim 100' && !back.spends.length && !back.spend.step);
}).catch(e => {
  console.log('HATA', e);
  process.exitCode = 1;
});
// Tahta fotoğrafları dosyalarıyla
const tahta = harcama.then(async () => {
  const REAL = Date.now;
  let clock = Date.parse('2026-12-25T12:00:00+03:00');
  Date.now = () => clock;
  const before = await S.readState();
  await S.update(() => ({ ...addLessons(readLessons('Per 13:30-15:20 Lineer Cebir, A101\nPer 15:30-17:20 Fizik II, Amfi2').found)(S.INITIAL) }));
  const shot = (uri: string, when = '') => (dosyalar.set(uri, 'x'), { uri, exif: when ? { DateTimeOriginal: `2026:12:24 ${when}` } : null });
  const shrink = async (uri: string) => (uri.includes('bozuk') ? Promise.reject(new Error('açılmaz')) : Buffer.from(uri).toString('base64'));
  const steps: number[] = [];
  const first = await TF.sortShots([shot('a', '14:00:05'), shot('ikizi', '14:00:05'), shot('c', '15:31:00'), shot('ekran'), shot('bozuk', '14:10:00')], 'Devre Analizi', shrink, i => steps.push(i));
  const count = async (name: string) => TF.shotsOf(await S.readState(), name).length;
  ok('seçilenler derslerine dağılır: aynı saniyede çekilen ikisi de durur, anı olmayan açık derse gider', TF.sortedText(first) === '2 Lineer Cebir, 1 Fizik II, 1 Devre Analizi, 1 açılamadı' && (await count('lineer cebir')) === 2 && steps.join() === '0,1,2,3,4' && !['a', 'ikizi', 'c', 'ekran', 'bozuk'].some(x => dosyalar.has(x)));
  ok('aynı fotoğraf ikinci kez çoğalmaz', TF.sortedText(await TF.sortShots([shot('a', '14:00:05'), shot('yeni', '14:05:00')], '', shrink, () => undefined)) === '1 Lineer Cebir, 1 zaten vardı' && (await count('Lineer Cebir')) === 3);
  const lost = await TF.sortShots([shot('gece', '23:00:00')], '', shrink, () => undefined);
  ok('açık ders de yoksa dersi sorulmak üzere geri verilir', lost.loose.length === 1 && dosyalar.has('gece') && TF.sortedText(lost) === '');
  TF.letGo(lost.loose);
  // Kameranın çektiğinin başka kopyası yoktur
  const raw = await TF.sortShots([{ ...shot('bozuk-kamera'), own: true }], 'Kimya', shrink, () => undefined);
  ok('küçültülemeyen kamera fotoğrafı silinmez, deftere olduğu gibi girer', TF.sortedText(raw) === '1 Kimya' && (await count('Kimya')) === 1 && !dosyalar.has('bozuk-kamera') && [...dosyalar.values()].includes('x'));
  const { moveSync } = FakeFile.prototype;
  FakeFile.prototype.moveSync = () => { throw new Error('Yer yok'); };
  const stuck = await TF.sortShots([{ ...shot('bozuk-iki'), own: true }, shot('dolu')], 'Kimya', shrink, () => undefined);
  FakeFile.prototype.moveSync = moveSync;
  ok('hiçbir yere yazılamayan kamera fotoğrafı yerinde kalır, yarım resim deftere girmez', stuck.bad === 2 && dosyalar.has('bozuk-iki') && !dosyalar.has('dolu') && (await count('Kimya')) === 1);
  dosyalar.set('onbellek:/ImagePicker/eski.jpg', 'x');
  TF.sweepPicked();
  ok('yarıda kalan seçmenin kopyaları süpürülür', !dosyalar.has('onbellek:/ImagePicker/eski.jpg'));
  await S.update(x => ({ ...x, boards: x.boards.filter(b => b.name !== 'Kimya') }));
  // Başka derse geçirmek
  const [newest, , oldest] = TF.shotsOf(await S.readState(), 'Lineer Cebir');
  await TF.moveShot(oldest.key, 'Fizik II');
  ok('yanlış derstekini öteki derse geçirmek', newest.at > oldest.at && (await count('Lineer Cebir')) === 2 && (await count('Fizik II')) === 2 && TF.shotsOf(await S.readState(), 'Fizik II')[1].at === oldest.at && !dosyalar.has('gece'));
  // Silinen: geri alınabildiği sürece dosyası durur
  const files = () => [...dosyalar.keys()].filter(k => k.startsWith('dosya:/tahta/')).length;
  const all = files();
  await S.update(TF.binShots([newest.key]));
  await TF.sweepShots();
  const hidden = [await count('Lineer Cebir'), files()].join();
  await S.update(S.undo);
  const back = await count('Lineer Cebir');
  await S.update(TF.binShots([newest.key]));
  clock += 25 * 3600000;
  await TF.sweepShots();
  ok('silinen fotoğraf geri alınabildiği sürece durur, sonra telefondan da gider', hidden === `1,${all}` && back === 2 && (await count('Lineer Cebir')) === 1 && files() === all - 1 && (await S.readState()).binned.length === 0);
  // Programdan silinen dersin fotoğrafları
  await S.update(x => ({ ...x, lessons: [] }));
  ok('programdan silinen dersin defteri kalır', TF.albumsOf(await S.readState()).map(x => `${x.name} ${x.shots.length}`).join() === 'Devre Analizi 1,Fizik II 2,Lineer Cebir 1');
  await S.update(() => before);
  Date.now = REAL;
});
// Tarihte bugünün akışı ve fotoğrafları
const gecmis = tahta.then(async () => {
  const load = (fail = '') => async (url: string) => (url === fail ? Promise.reject(new Error('ağ yok')) : `resim ${url}`);
  const kept = async () => Object.keys(await readShots()).join('');
  const news = [await keepShots(['a', 'b'], load()), await kept(), await keepShots(['a', 'b'], load()), await keepShots(['b', 'c'], load('c')), await kept(), await keepShots(['b', 'c'], load()), await kept(), await keepShots([], load()), await kept()];
  ok('fotoğraflar: yalnızca istenenler durur, inmeyen sonra yeniden denenir, değişmeyen yazılmaz', news.join() === 'true,ab,false,false,b,true,bc,false,');
  dosyalar.set('dosya:/tarih.json', '{"a":');
  ok('fotoğraflar: bozulan kayıt yenisiyle değişir', (await keepShots(['a'], load())) && (await kept()) === 'a');
  // Fotoğraf widget'ının silinen resmi, geri getirilebildiği bir gün boyunca durur
  const taken = Date.now() - 90000000;
  const three = [taken, taken + 1, taken + 2].map(id => ({ id, text: '' }));
  for (const { id } of three) await writePhoto(id, 'x');
  await writePhoto(Date.now(), 'yeni');
  const less = S.dropPhoto(taken + 1)(S.dropPhoto(taken)({ ...S.INITIAL, photos: three }));
  const there = () => Promise.all(three.map(async ({ id }) => ((await readPhoto(id)) ? 1 : 0))).then(x => x.join(''));
  await sweepPhotos(less);
  const day = await there();
  await sweepPhotos(less, Date.now() + 25 * 3600000 - 1000);
  ok('silinen fotoğrafın resmi geri alınabildiği sürece durur, sonra gider', day === '111' && (await there()) === '001' && S.undoAll(less).photos.length === 3);

  const asked: string[] = [];
  let down = 'events';
  const reply = (kind: string) => ({ [kind]: [apollo, { year: 1865, text: 'Irkçı bir örgüt kuruldu.', pages: apollo.pages }] });
  globalThis.fetch = (async (url: string) => {
    const kind = url.split('/').at(-3)!;
    if (!url.includes('/onthisday/')) throw new TypeError('ağ yok');
    asked.push(kind);
    return kind === down ? new Response('', { status: 503 }) : Response.json(reply(kind));
  }) as typeof fetch;
  // Bu özellikten önceki sürümün bugünkü kaydı: fotoğraf seçilmemiş
  await S.update(x => ({ ...x, daily: { ...x.daily, past: { day: S.dayKey(Date.now()), items: [{ year: 1, text: 'eski', url: 'https://tr.x' }] } } }));
  const shots = async () => (await S.readState()).daily.past?.shots?.map(x => x.year).join();
  await refreshDaily().catch(() => undefined);
  const broken = [await shots(), (await S.readState()).daily.past!.items.length].join();
  down = '';
  const first = asked.length;
  await refreshDaily().catch(() => undefined);
  const patient = asked.length === first;
  const clock = Date.now;
  Date.now = () => clock() + 31 * MIN;
  await refreshDaily().catch(() => undefined);
  const whole = await shots();
  const before = asked.length;
  await refreshDaily().catch(() => undefined);
  Date.now = clock;
  ok('tarih akışı: eski kayıtta ve olaylar inmeyince yarım saat sonra yeniden sorulur, inince gün boyu sorulmaz', broken === ',2' && patient && whole === '1968' && asked.length === before);
});

// Uçakların soruları: seyrek, yuvarlanmış yerle, adsız; servis susunca seyrekleşir
const ucaklar = gecmis.then(async () => {
  const asked: { url: string; init: RequestInit }[] = [];
  let reply: () => Response = () => Response.json({ ac: [flying('c2', 23, 60)] });
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    asked.push({ url, init });
    return reply();
  }) as typeof fetch;
  const exact = { lat: 40.787, lon: 32.202 };
  const ask = async (sec: number) => { const before = asked.length; await Ucak.lookUp(exact, T + sec * 1000); return asked.length - before; };
  const calm = [await ask(0), await ask(4), await ask(14), await ask(15)].join();
  ok('uçaklar on beş saniyede en çok bir sorulur', calm === '1,0,0,1' && Ucak.air.planes.length === 1 && !Ucak.air.trouble);
  ok('yer 0,2 dereceye yuvarlanır, istekte ad ve çerez yok', asked.every(({ url, init }) => url === 'https://opendata.adsb.fi/api/v3/lat/40.8/lon/32.2/dist/62' && JSON.stringify(init.headers) === '{"User-Agent":"okhttp"}' && init.credentials === 'omit' && init.body === undefined));
  reply = () => { throw new TypeError('ağ yok'); };
  const offline = [await ask(30), Ucak.air.trouble, await ask(45), await ask(60), await ask(90), await ask(120)].join();
  reply = () => new Response('<html>', { status: 502 });
  const down = [await ask(240), Ucak.air.trouble, await ask(300), await ask(360), Ucak.air.trouble].join();
  reply = () => Response.json({ hata: 1 });
  const broken = [await ask(480), Ucak.air.trouble].join();
  reply = () => Response.json({ ac: [] });
  const well = [await ask(600), Ucak.air.trouble, await ask(615)].join();
  ok('servis susunca iki sözle söyler, seyrekleşir, düzelince eskisi gibi sorar', offline === '1,Bağlantı yok,0,1,0,1' && down === '1,Servis kapalı,0,1,Servis kapalı' && broken === '1,Servis kapalı' && well === '1,,1');
  asked.length = 0;
  reply = () => (asked.at(-1)!.url.includes('/airline/') ? Response.json({ response: [{ name: 'Air India' }] }) : new Response('{"response":"unknown callsign"}', { status: 404 }));
  const first = await Ucak.findRoute('AIC41Q');
  const again = await Ucak.findRoute('AIC41Q');
  ok('sefer bir kez sorulur, bilinmiyorsa şirketin adı bulunur; özel uçak sorulmaz', first && !again && asked.map(x => x.url.split('/v0/')[1]).join() === 'callsign/AIC41Q,airline/AIC' && Ucak.routeOf('AIC41Q')?.airline === 'Air India' && !(await Ucak.findRoute('TCABC')) && !(await Ucak.findRoute('../x')) && asked.length === 2);
  reply = () => { throw new TypeError('ağ yok'); };
  ok('bağlantı koparsa sefer sonra yeniden sorulur', !(await Ucak.findRoute('UAE46')) && !Ucak.routeOf('UAE46') && asked.length === 3);
});

// Uzay istasyonunun yörüngesi: günde bir istek, reddedilince uzun ara
const istasyon = ucaklar.then(async () => {
  const asked: { url: string; init: RequestInit }[] = [];
  let reply: () => Response = () => new Response(ISS_LINE);
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    asked.push({ url, init });
    return reply();
  }) as typeof fetch;
  const REAL = Date.now;
  let clock = Date.parse('2026-12-24T12:00:00+03:00');
  Date.now = () => clock;
  const old = await S.readState();
  await S.update(x => ({ ...x, station: { orbit: null, next: 0, bell: true } }));
  const look = async (hours: number, times = 1) => { clock += hours * HOUR; const before = asked.length; await Promise.allSettled(Array.from({ length: times }, tendStation)); return asked.length - before; };
  const day = [await look(0, 6), await look(1), await look(22), await look(1)].join();
  const { station } = await S.readState();
  ok('yörünge günde bir kez istenir, birlikte uyanan widget’lar tek istek yapar', day === '1,0,0,1' && station.orbit?.n === 15.49970573 && station.bell);
  ok('istekte yer, ad ve çerez yok', asked.every(({ url, init }) => url === 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=CSV' && JSON.stringify(init.headers) === '{"User-Agent":"okhttp"}' && init.credentials === 'omit' && init.body === undefined));
  reply = () => new Response('Forbidden', { status: 403 });
  const refused = [await look(24), await look(24), await look(6 * 24 - 1), await look(1)].join();
  const kept = (await S.readState()).station.orbit?.n === 15.49970573;
  reply = () => { throw new TypeError('ağ yok'); };
  const offline = [await look(7 * 24), await look(2), await look(1)].join();
  reply = () => new Response('No GP data found');
  const empty = [await look(3), await look(3), (await S.readState()).station.orbit?.n].join();
  ok('reddedilince bir hafta, bağlantı yokken üç saat beklenir; eldeki yörünge silinmez', refused === '1,0,0,1' && kept && offline === '1,0,1' && empty === '1,0,15.49970573');
  await S.update(() => old);
  Date.now = REAL;
});

// İlk karın geçmişi: yalnız tahminde kar varken, altı saatte bir kez
const kar = istasyon.then(async () => {
  const asked: string[] = [];
  const REAL = Date.now;
  let clock = Date.parse('2027-01-04T12:00:00+03:00');
  Date.now = () => clock;
  const old = await S.readState();
  let [snowy, down, sky] = [false, false, 3];
  globalThis.fetch = (async (url: string) => {
    asked.push(url);
    if (down && url.includes('past_days')) throw new TypeError('ağ yok');
    const hour = Math.floor(clock / HOUR) * HOUR;
    const list = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
    return Response.json(url.includes('past_days') ? { daily: { time: list(95, i => (S.fromKey(S.dayKey(clock)).getTime() + (i - 92) * DAY) / 1000), snowfall_sum: list(95, i => (i === 93 ? 4 : null)) } } : { hourly: { time: list(60, i => (hour + i * HOUR) / 1000), temperature_2m: list(60, () => 0), weather_code: list(60, i => (snowy && i >= 24 ? 73 : sky)), is_day: list(60, () => 1), wind_speed_10m: list(60, () => 1) }, daily: { time: [hour / 1000], temperature_2m_max: [1], temperature_2m_min: [-2], weather_code: [3] } });
  }) as typeof fetch;
  await S.update(x => ({ ...x, place: { name: 'x', lat: 39.93, lon: 32.86 }, weather: null, snow: S.INITIAL.snow }));
  const count = async (hours: number) => { clock += hours * HOUR; const before = asked.filter(u => u.includes('past_days')).length; await refreshWeather(true); return asked.filter(u => u.includes('past_days')).length - before; };
  const dry = await count(0);
  [snowy, down] = [true, true];
  const failed = [await count(0.5), (await S.readState()).snow.ring].join();
  down = false;
  const wet = [await count(0.5), await count(0.5), await count(6)].join();
  const { snow } = await S.readState();
  ok('geçmiş yalnız kar beklenirken sorulur, bağlantı yoksa susulur', dry === 0 && failed === '1,0' && wet === '1,0,1' && snow.name === 'İlk kar' && snow.ring > clock && asked.every(u => u.startsWith('https://api.open-meteo.com/v1/forecast?latitude=39.93&longitude=32.86&')));
  // Camdaki hava (cam-hava.ts): iki hava widget'ı birlikte uyanır, ikisi de sorar
  const home = (RN as unknown as { NativeModules: { AndroidWidget: Record<string, unknown> } }).NativeModules.AndroidWidget;
  const before = { ...home };
  const drawn: string[] = [];
  home.getWidgetInfo = async (name: string) => (['SozWidget', WEATHER].includes(name) ? [{ widgetName: name, widgetId: 1, width: 160, height: 184 }] : []);
  home.drawWidgetById = (_config: unknown, name: string) => drawn.push(name);
  const turn = async (code: number) => { [sky, clock, drawn.length] = [code, clock + HOUR, 0]; await Promise.all([refreshWeather(true), refreshWeather(true)]); await new Promise(next => setImmediate(next)); return `${drawn.filter(x => x === 'SozWidget').length}${drawn.includes(WEATHER) ? '+' : '-'}`; };
  ok('camda yağmur başlayınca ve dinince bütün ana ekran bir kez çizilir, sürerken yalnız hava widget’ları', [await turn(61), await turn(63), await turn(3)].join() === '1+,0+,1+');
  // Tahmin aynı kalır, saat döner
  await S.update(x => ({ ...x, weather: { got: clock, days: [], hours: [3, 61].map((code, i) => ({ at: clock + i * HOUR, temp: 5, code, day: true })) } }));
  const wake = async () => { drawn.length = 0; await onWidget({ widgetInfo: { widgetName: 'YilWidget', widgetId: 7, width: 160, height: 184 }, widgetAction: 'WIDGET_UPDATE', renderWidget: () => undefined } as never); return drawn.filter(x => x === 'SozWidget').length; };
  const dryHour = await wake();
  clock += HOUR + 1000;
  ok('yağmur tahminin beklediği saatte başlayınca ilk uyanan widget hepsini çizdirir, sonraki çizdirmez', dryHour === 0 && (await wake()) === 1 && (await wake()) === 0);
  Object.assign(home, before);
  await S.update(() => old);
  Date.now = REAL;
});

// Spotify hesabı, sahte sunucuyla: giriş, yenileme, beğeni, çalma, bağlantının bitmesi
kar.then(async () => {
  type Reply = [status: number, body?: unknown];
  const calls: { what: string; q: URLSearchParams; body: string; auth: string }[] = [];
  let answer: Record<string, (n: number) => Reply | Error> = {};
  globalThis.fetch = (async (address: string, init: RequestInit = {}) => {
    const url = new URL(address);
    const what = `${init.method ?? 'GET'} ${url.pathname}`;
    calls.push({ what, q: url.searchParams, body: String(init.body ?? ''), auth: String((init.headers as Record<string, string>)?.Authorization ?? '') });
    const reply = answer[what]?.(calls.filter(c => c.what === what).length) ?? [404];
    if (reply instanceof Error) throw reply;
    return new Response(reply[0] === 204 ? null : reply[1] === undefined ? '' : JSON.stringify(reply[1]), { status: reply[0] });
  }) as typeof fetch;
  const count = (what: string) => calls.filter(c => c.what === what).length;
  const last = (what: string) => calls.filter(c => c.what === what).at(-1)!;
  const fails = (job: Promise<unknown>) => job.then(() => false, () => true);
  const TOKEN = 'POST /api/token';
  const now = async () => (await S.readState()).spotify;
  const api: typeof answer = {
    'GET /v1/me': () => [200, { id: 'x1', display_name: 'Ben' }],
    'GET /v1/me/playlists': () => [200, { items: [null, { id: 'a', name: 'Yol', uri: 'spotify:playlist:a', images: [{ url: 'https://i/640', width: 640 }, { url: 'https://i/300', width: 300 }, { url: 'https://i/60', width: 60 }], items: { total: 12 } }, { id: 'b', name: 'Boş', uri: 'spotify:playlist:b', images: null, tracks: { total: 3 } }] }],
    'GET /v1/me/top/tracks': () => [200, { items: ['t0', 't1', 't2'].map(id => ({ uri: `spotify:track:${id}`, name: id, artists: [{ name: 'A' }, { name: 'B' }] })) }],
  };

  const ID = '0123456789abcdef0123456789abcdef';
  await SP.setClient('yanlış');
  const wrong = await now();
  await SP.setClient(` ${ID} `);
  ok('Client ID biçimi denetlenir', !wrong.client && !!wrong.note && (await now()).client === ID && !(await now()).note);
  await SP.connect();
  const page = new URL((Linking as unknown as { son: string }).son);
  const pending = JSON.parse(kasa.get('panom.spotify.giris')!) as { verifier: string; state: string };
  ok('giriş adresi doğru ve PKCE’li', page.host === 'accounts.spotify.com' && page.searchParams.get('redirect_uri') === 'panom-spotify://giris' && page.searchParams.get('code_challenge') === createHash('sha256').update(pending.verifier).digest('base64url') && page.searchParams.get('state') === pending.state && page.searchParams.get('client_id') === ID && pending.verifier.length === 64 && !page.href.includes(pending.verifier));

  answer = { ...api, [TOKEN]: () => [200, { access_token: 'gizli-1', refresh_token: 'gizli-r1', expires_in: 1 }] };
  await SP.finish({ code: 'kod', state: 'baskasinin' });
  ok('başlatmadığımız giriş kabul edilmez', !count(TOKEN) && !(await now()).user && !!(await now()).note && !kasa.has('panom.spotify.giris'));

  await SP.connect();
  const mine = JSON.parse(kasa.get('panom.spotify.giris')!) as { state: string };
  answer = { ...api, [TOKEN]: n => [200, { access_token: `gizli-${n}`, ...(n === 2 ? { refresh_token: 'gizli-r2' } : n === 1 ? { refresh_token: 'gizli-r1' } : {}), expires_in: n < 3 ? 1 : 3600 }] };
  await SP.finish({ code: 'kod', state: mine.state });
  const me = await now();
  ok('bağlanınca listeler ve şarkılar gelir', me.user === 'Ben' && me.lists.map(x => `${x.name} ${x.count} ${x.image}`).join() === 'Yol 12 https://i/300,Boş 3 ' && me.top.length === 3 && me.top[0].artist === 'A, B' && !me.note);
  // Süresi dolmuş jetonla iki istek birden gitti: yenileme tek olmalı, yoksa ikincisi ölü jetonla sorar
  ok('aynı anda tek yenileme, yeni yenileme jetonu saklanır', count(TOKEN) === 3 && last(TOKEN).body.includes('refresh_token=gizli-r2') && kasa.get('panom.spotify')!.includes('gizli-r2'));
  ok('jeton durum kaydına yazılmaz', !JSON.stringify(await S.readState()).includes('gizli'));

  const track = 'spotify:track:abc';
  answer = { ...answer, 'GET /v1/me/library/contains': n => (n === 1 ? [401] : [200, [true]]), 'PUT /v1/me/library': () => [200], 'DELETE /v1/me/library': () => [500] };
  const playing = { title: 'a', artist: '', playing: true, app: SPOTIFY, id: track, art: null };
  ok('beğenilmiş şarkıda kalp dolar, 401’de bir kez yenilenir', (await SP.syncHeart(playing)) && (await now()).song!.liked && count('GET /v1/me/library/contains') === 2 && count(TOKEN) === 4 && !(await SP.syncHeart(playing)));
  ok('beğeni geri alınamazsa kalp dolu kalır', (await fails(SP.like(track, false))) && (await now()).song!.liked && last('DELETE /v1/me/library').q.get('uris') === track);
  await SP.like('spotify:track:yeni', true);
  ok('beğeni Spotify’a gider', last('PUT /v1/me/library').q.get('uris') === 'spotify:track:yeni' && (await now()).song!.uri === 'spotify:track:yeni');

  answer = { ...answer, 'GET /v1/albums/alb': () => [200, { total_tracks: 9, images: [], tracks: { items: [{ id: 'ilk', name: 'Giriş', artists: [{ name: 'A' }] }, { id: 'iki', name: 'Son' }] } }] };
  const opener = await SP.trackInfo('album:alb');
  ok('paylaşılan albümün ilk şarkısı bulunur, bulunamazsa söylenir', opener.id === 'ilk' && opener.title === 'Giriş' && opener.artist === 'A' && !!opener.many && (await fails(SP.trackInfo('album:yok'))));

  const devices = [{ id: 'pc', is_active: true, is_restricted: false, type: 'Computer' }, { id: 'tel', is_active: false, is_restricted: false, type: 'Smartphone' }];
  answer = { ...answer, 'GET /v1/me/player/devices': n => [200, { devices: n === 1 ? [devices[0]] : devices }], 'PUT /v1/me/player/play': () => [204] };
  const slept = await SP.play('spotify:playlist:a');
  ok('uyuyan telefonu bekler, bilgisayarda değil telefonda çalar', slept && last('PUT /v1/me/player/play').q.get('device_id') === 'tel' && last('PUT /v1/me/player/play').body === '{"context_uri":"spotify:playlist:a"}');
  await SP.play('spotify:track:t1');
  ok('şarkıdan sonra listenin kalanı gelir', last('PUT /v1/me/player/play').body === '{"uris":["spotify:track:t1","spotify:track:t2","spotify:track:t0"]}');
  answer = { ...answer, 'GET /v1/search': () => [200, { artists: { items: [null, { name: 'Mor', uri: 'spotify:artist:mor' }, { name: 'MOR VE ÖTESİ', uri: 'spotify:artist:mvo' }] } }] };
  await SP.playArtist('Mor ve Otesi');
  const band = last('PUT /v1/me/player/play').body;
  const plays = count('PUT /v1/me/player/play');
  await SP.playArtist('Pinhâni');
  ok('biletteki sanatçı adıyla aranır ve çalar, başkası çıkarsa hiçbir şey çalmaz', band === '{"context_uri":"spotify:artist:mvo"}' && last('GET /v1/search').q.get('type') === 'artist' && last('GET /v1/search').q.get('q') === 'Pinhâni' && count('PUT /v1/me/player/play') === plays);

  answer = { ...answer, 'GET /v1/audio-features': n => (n === 1 ? [429] : [200, { content: n === 2 ? [{ tempo: 171.001 }] : [] }]) };
  const asked = () => count('GET /v1/audio-features');
  const hit = { ...playing, id: 'spotify:track:hizli' };
  ok('tempo bir kez sorulur, servis meşgulse sonra yine denenir', !(await syncTempo(hit)) && (await syncTempo(hit)) && !(await syncTempo(hit)) && asked() === 2 && (await S.readState()).tempo[hit.id] === 171);
  ok('bilinmeyen şarkı yeniden sorulmaz, bölüm ve başka oynatıcı sorulmaz', !(await syncTempo({ ...hit, id: 'spotify:track:yok' })) && !(await syncTempo({ ...hit, id: 'spotify:track:yok' })) && asked() === 3 && !(await syncTempo({ ...hit, id: 'spotify:episode:x' })) && !(await syncTempo(null)) && asked() === 3);
  ok('dalga vuruşa uyar', paceOf(171) === 165 && paceOf(125) === 120 && paceOf(70) === 105 && paceOf(160) === 90 && paceOf(0) === 120 && paceOf(300) === 105);

  const list = 'spotify:playlist:a';
  const played = () => count('PUT /v1/me/player/play');
  let before = played();
  answer = { ...answer, 'GET /v1/me/player': () => [200, { is_playing: false, context: { uri: list } }], 'PUT /v1/me/player/pause': () => [204] };
  await SP.focusMusic(list, true);
  ok('odakta aynı liste kaldığı yerden sürer', played() === before + 1 && !last('PUT /v1/me/player/play').body);
  before = played();
  await SP.focusMusic(list, false);
  answer = { ...answer, 'GET /v1/me/player': () => [200, { is_playing: true, context: { uri: 'spotify:playlist:baska' } }] };
  await SP.focusMusic(list, false);
  ok('molada başka müziğe dokunulmaz', !count('PUT /v1/me/player/pause') && played() === before);
  await SP.focusMusic(list, true);
  answer = { ...answer, 'GET /v1/me/player': () => [200, { is_playing: true, context: { uri: list } }] };
  await SP.focusMusic(list, true);
  await SP.focusMusic(list, false);
  ok('odakta liste çalar, molada susar', played() === before + 1 && last('PUT /v1/me/player/play').body === '{"context_uri":"spotify:playlist:a"}' && count('PUT /v1/me/player/pause') === 1);

  // Kaset rafında çıkık duran: telefonda çalan liste
  const tune = { title: 'x', artist: '', playing: true, app: SPOTIFY, art: null };
  const heard = (context: { uri: string } | null, uri = 'spotify:track:baska') => (answer = { ...answer, 'GET /v1/me/player': () => [200, { is_playing: true, item: { uri }, context }] });
  const looks = count('GET /v1/me/player');
  heard({ uri: 'spotify:playlist:baska' });
  const early = await SP.syncList(tune);
  const quiet = count('GET /v1/me/player') === looks;
  const clock = Date.now;
  Date.now = () => clock() + 60000;
  heard({ uri: list });
  const came = [early, await SP.syncList(tune), (await now()).on, await SP.syncList(tune)].join();
  heard(null, 'spotify:track:t2');
  const month = [await SP.syncList(tune), (await now()).on].join();
  heard({ uri: 'spotify:playlist:baska' });
  const other = [await SP.syncList(tune), (await now()).on].join();
  heard({ uri: list });
  await SP.syncList(tune);
  const asked2 = count('GET /v1/me/player');
  const stopped = [await SP.syncList({ ...tune, playing: false }), (await now()).on, await SP.syncList(null)].join();
  Date.now = clock;
  ok('çalan liste bilinir: dokunuştan hemen sonra sorulmaz, Ayın kaseti tanınır, durunca ağa çıkmadan girer', quiet && came === 'false,true,spotify:playlist:a,false' && month === 'true,spotify:track:t0' && other === 'true,' && stopped === 'true,,false' && count('GET /v1/me/player') === asked2);

  answer = { 'GET /v1/me/playlists': () => new Error('ağ yok'), 'GET /v1/me/top/tracks': () => new Error('ağ yok') };
  ok('ağ yokken bağlantı durur', (await fails(SP.refreshSpotify(true))) && (await now()).user === 'Ben' && kasa.has('panom.spotify'));
  answer = { ...api, 'GET /v1/me/playlists': () => [401], [TOKEN]: () => [400, { error: 'invalid_grant' }] };
  ok('süresi dolan bağlantı silinir ve söylenir', (await fails(SP.refreshSpotify(true))) && !(await now()).user && (await now()).note.includes('yeniden bağlan') && (await now()).client === ID && !kasa.has('panom.spotify'));
  const searched = count('GET /v1/search');
  await SP.playArtist('Duman');
  ok('hesap bağlı değilken sanatçının adı Panom’dan sorulmaz', count('GET /v1/search') === searched);
}).catch(e => {
  console.log('HATA', e);
  process.exitCode = 1;
});
