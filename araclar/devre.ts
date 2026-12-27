// npm test: Devre widget'ı, ana ekrandaki yoldan. Kart sahtedir (sahte/telefon.js), dokunuşlar ve çizimler uygulamanın kendisi. Gerçek hattı android-dene dener (Kart.java)
import { kart } from './sahte/telefon.js';
import * as RN from 'react-native';

import { addDevice, meet, readCard, setLamp, setTasks, tell } from '../src/core/devre';
import * as S from '../src/core/store';
import { askCards, flyFocus, onWidget, tendFocus } from '../src/core/widgets';
import { depo } from './sahte/kayit.js';

const ok = (name: string, pass: boolean) => {
  console.log(pass ? 'tamam' : 'HATA', name);
  if (!pass) process.exitCode = 1;
};
const MIN = 60000;
let clock = Date.parse('2026-12-24T14:20:00+03:00');
Date.now = () => clock;
// Beklemeler kısa sürer, saat o kadar ilerler
const slow = globalThis.setTimeout;
globalThis.setTimeout = ((f: () => void, ms = 0) => slow(() => { clock += ms; f(); }, 5)) as typeof setTimeout;

const home = (RN as unknown as { NativeModules: { AndroidWidget: Record<string, unknown> } }).NativeModules.AndroidWidget;
let drawn: string[] = [];
home.getWidgetInfo = async (name: string) => (name === 'DevreWidget' ? [{ widgetName: name, widgetId: 0, width: 160, height: 184 }] : []);
home.drawWidgetById = (config: { light: unknown }) => { drawn.push(JSON.stringify(config.light)); };
/** Çizimdeki sözler: her yeni çizimin en alttaki sözü, düğmede ne yazdığıdır */
const seen = () => drawn.map(d => [...d.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]));
const start = () => { drawn = []; kart.soru.length = 0; };
const turn = () => onWidget({ widgetInfo: { widgetName: 'DevreWidget', widgetId: 0, width: 160, height: 184 }, widgetAction: 'WIDGET_UPDATE', renderWidget: () => undefined } as never);
/** at: parmağın değdiği an */
const tap = (clickAction: string, clickActionData: object = {}, at = clock) => onWidget({ widgetInfo: { widgetName: 'DevreWidget', widgetId: 0, width: 160, height: 184, clickedAt: at }, widgetAction: 'WIDGET_CLICK', clickAction, clickActionData, renderWidget: () => undefined } as never);
const line = (deger: number | string, dugme?: string, ad = 'Masa') => JSON.stringify({ ad, deger, birim: '°C', dugme });
const device = async (i = 0) => (await S.readState()).devices[i];

/** Karttaki röle. Panom ne derse onu yapar */
let on = false;
const card = (path: string, body: string | null) => {
  if (path === '/panom/dugme') on = body === 'dugme=I%C5%9F%C4%B1%C4%9F%C4%B1%20yak';
  return line(23.4, on ? 'Işığı söndür' : 'Işığı yak');
};
const posts = () => kart.soru.filter(x => x.includes('/panom/dugme')).length;

(async () => {
  await turn();
  await tap('NEXT_DEVICE');
  ok('kart yokken hiçbir şey sorulmaz', !kart.soru.length);

  kart.cevap = card;
  const found = await meet('kart.local');
  await S.update(addDevice('kart.local', found as { said: S.Said }));
  const { id } = await device();

  start();
  clock += 30 * MIN;
  await Promise.all([turn(), turn()]);
  const once = kart.soru.join();
  clock += 30 * MIN;
  await turn();
  const drawnOnce = drawn.length === 2 && seen()[1].includes('15:20');
  ok('yarım saatlik turda bir kez sorulur, iki widget varsa da', once === 'kart.local:80 /panom' && kart.soru.length === 2 && (await device()).past.length === 3 && (await device()).got === clock && drawnOnce);

  start();
  kart.cevap = () => line(25.1, 'Işığı yak');
  await tap('NEXT_DEVICE');
  ok('dokununca sorulur: önce “Soruluyor”, sonra yeni değer', kart.soru.length === 1 && seen().length === 2 && seen()[0].includes('Soruluyor…') && seen()[1].includes('25,1') && seen()[1].includes('15:20'));

  // Düğme
  start();
  kart.cevap = async (path, body) => {
    // Karta gittiği an basış diskte yazılı: süreç burada ölse de ikinci kez gitmez
    if (path === '/panom/dugme' && !depo.get('panom.state.v1').includes(`"pressed":${clock}`)) console.log('HATA basış yazılmadan gitti');
    return card(path, body);
  };
  const press = { id, button: 'Işığı yak' };
  const finger = clock;
  await Promise.all([tap('PRESS', press), tap('PRESS', press, clock + 180)]);
  ok('düğme: bekler, olur, yeni sözünü söyler; iki hızlı dokunuş bir kez gider', posts() === 1 && kart.soru.length === 1 && on && seen().map(x => x.at(-1)).join() === 'Bekleniyor…,Oldu,Işığı söndür' && !(await device()).trouble);
  start();
  await tap('PRESS', press, finger);
  clock += 5 * MIN;
  await tap('PRESS', press, finger);
  await tap('PRESS', { id, button: 'Işığı söndür' }, clock - MIN);
  await tap('PRESS', {});
  ok('Android’in yeniden çalıştırdığı, bir dakika beklettiği dokunuş ve beklerken düğmeye dokunmak hiçbir şey göndermez', !kart.soru.length && on);
  await tap('PRESS', { id, button: 'Işığı söndür' });
  ok('sonraki dokunuş gider', posts() === 1 && !on);

  start();
  clock += MIN;
  kart.cevap = (path, body) => { const said = card(path, body); return path === '/panom/dugme' ? '!sessiz' : said; };
  await tap('PRESS', press);
  ok('cevabı geç kalan kart: düğmeye yeniden basılmaz, ne olduğu sorulur', posts() === 1 && kart.soru.length === 2 && on && seen().map(x => x.at(-1)).join() === 'Bekleniyor…,Oldu,Işığı söndür');
  start();
  clock += MIN;
  kart.cevap = (path, body) => { const said = card(path, body); return path === '/panom/dugme' ? 'tamam' : said; };
  await tap('PRESS', { id, button: 'Işığı söndür' });
  ok('düğmeye “tamam” deyip geçen kartın yeni hâli ayrıca sorulur', posts() === 1 && kart.soru.length === 2 && !on && seen().map(x => x.at(-1)).join() === 'Bekleniyor…,Oldu,Işığı yak');
  start();
  const last = clock;
  clock += 40 * MIN;
  kart.cevap = () => '!sessiz';
  await tap('PRESS', press);
  const silent = seen();
  const { said, trouble, got } = await device();
  ok('hiç cevap vermeyen: son değer solar, ne zamandır yok olduğu yazar', posts() === 1 && kart.soru.length === 2 && silent.map(x => x.at(-1)).join() === 'Bekleniyor…,Cevap gelmedi,Işığı yak' && silent[1].includes('15:27’den beri yok') && drawn[1].includes('opacity=\\"0.45\\"') && said.value === '23,4' && trouble === 'sessiz' && got > last - 3 * MIN);
  start();
  clock += MIN;
  kart.cevap = () => '!yok';
  await tap('PRESS', press);
  ok('ulaşılamayan karta ikinci soru gitmez', kart.soru.length === 1 && seen()[1].at(-1) === 'Cevap gelmedi');

  // Yarım saatlik soruşun yolda kalan eski cevabı, basıştan sonra gelir
  start();
  clock += 30 * MIN;
  on = false;
  let late = () => {};
  kart.cevap = (path, body) => (path === '/panom' ? new Promise<string>(done => { late = () => done(line(20, 'Işığı yak')); }) : card(path, body));
  const slowly = turn();
  for (let i = 0; i < 20 && !kart.soru.length; i++) await new Promise(next => setImmediate(next));
  clock += 500;
  await tap('PRESS', press);
  late();
  await slowly;
  ok('basıştan önce sorulmuş, geç gelen cevap yeni hâlin üstüne yazılmaz', (await device()).said.button === 'Işığı söndür' && (await device()).said.value === '23,4');

  // Ekranlı kart: önce sorulur, gün ancak "ekranım var" diyene ve değiştiyse gider
  let knows = true;
  const desk = (path: string) => (path.startsWith('/panom') ? JSON.stringify({ ad: 'Masa', deger: 21, birim: '°C', ekran: true, gun: knows }) : '!bozuk');
  const paths = () => kart.soru.map(x => x.split(' ')[1]).join();
  const days = () => kart.soru.filter(x => x.includes('gun=')).map(x => decodeURIComponent(x.split('gun=')[1]).split('\n'));
  const round = async () => { start(); clock += 30 * MIN; await turn(); };
  kart.cevap = desk;
  await round();
  const learnt = paths();
  ok('ekranı olduğunu söyleyen kart ardından günü öğrenir', learnt === '/panom,/panom/ekran' && /^kart\.local:80 \/panom\/ekran saat=\d{10}&gun=(claude|kedi|yak)%09/.test(kart.soru[1]) && (await device()).said.value === '21');
  await round();
  const same = paths();
  knows = false;
  await round();
  const forgot = paths();
  knows = true;
  await round();
  ok('gün değişmedikçe tek istek gider; unuttuğunu söyleyen kart yeniden öğrenir', [same, forgot, paths()].join(' | ') === '/panom | /panom,/panom/ekran | /panom');
  start();
  await flyFocus(S.startFlight('ESB', 'ADB', 25, clock));
  ok('kalkış o anda söylenir', paths() === '/panom,/panom/ekran' && days()[0][1].endsWith('İzmir'));
  start();
  clock += 25 * MIN;
  await tendFocus();
  await tendFocus();
  ok('iniş de; sonra yeniden söylenmez', paths() === '/panom,/panom/ekran' && days()[0][1] === '0\t0');
  start();
  const focus = (clickAction: string) => onWidget({ widgetInfo: { widgetName: 'OdakWidget', widgetId: 0, width: 160, height: 184, clickedAt: clock }, widgetAction: 'WIDGET_CLICK', clickAction, clickActionData: {}, renderWidget: () => undefined } as never);
  await focus('FOCUS_START');
  await focus('FOCUS_STOP');
  ok('widget’tan başlayan odak da', days().length === 2 && days()[0][1].endsWith('Odak') && days()[1][1] === '0\t0');
  // Soru yoldayken kapatılan işler gitmez
  start();
  const later = new Date(clock + 60 * MIN);
  await S.update(S.addTodo('Doktor', { day: S.dayKey(later.getTime()), time: `${String(later.getHours()).padStart(2, '0')}:30` }));
  await S.update(setTasks(id, true));
  await askCards();
  kart.cevap = async path => { if (path === '/panom') await S.update(setTasks(id, false)); return desk(path); };
  await S.update(S.startFocus(clock));
  await askCards();
  ok('işler istenince gider, soru yoldayken kapatılınca gitmez', days().length === 2 && days()[0].join().includes('Doktor') && !days()[1].join().includes('Doktor'));
  await S.update(S.stopFocus(clock));
  // Başka bir Wi-Fi: aynı adreste kart değil başkası var, ya da kimse
  await S.update(setTasks(id, true));
  await S.update(setLamp(id, true));
  const strangers: string[] = [];
  for (const answer of ['<html>', '{"ekran":true}', '{"deger":1}', '!sessiz', '!yok', '!bozuk']) {
    kart.cevap = () => answer;
    await S.update(x => ({ ...x, devices: x.devices.map(d => ({ ...d, said: { ...d.said, screen: true } })) }));
    await round();
    await flyFocus(S.startFlight('ESB', 'ADB', 25, clock));
    await flyFocus(S.stopFocus(clock));
    if (answer !== '{"deger":1}') await tell(await device(), 'kalp');
    strangers.push(...kart.soru);
  }
  ok('adresteki kart olduğunu göstermeden ne gün ne haber gider', strangers.length > 20 && strangers.every(x => x === 'kart.local:80 /panom'));
  const phone = RN.AppState as { currentState: string };
  phone.currentState = 'active';
  kart.cevap = () => new Promise<string>(() => undefined);
  await S.update(x => ({ ...x, devices: x.devices.map(d => ({ ...d, said: { ...d.said, screen: true } })) }));
  const free = await Promise.race([flyFocus(S.startFlight('ESB', 'ADB', 25, clock)).then(() => true), new Promise(done => slow(done, 800))]);
  phone.currentState = 'background';
  await S.update(S.stopFocus(clock));
  ok('açık uygulama kartın cevabını beklemez', free === true);
  // Karta ekransız kod geri yüklendi
  kart.cevap = path => (path === '/panom' ? line(22) : '!bozuk');
  await round();
  await flyFocus(S.startFlight('ESB', 'ADB', 25, clock));
  await flyFocus(S.stopFocus(clock));
  ok('ekransız koda dönen karta gün bir daha söylenmez', paths() === '/panom' && !(await device()).said.screen && (await device()).said.value === '22');
  await S.update(setLamp(id, false));

  // Birden çok kart
  await S.update(addDevice('192.168.1.41:8080', { said: readCard(line(5, undefined, 'Kiler'))! }));
  await S.update(addDevice('192.168.1.42', { said: readCard(line(6, undefined, 'Balkon'))! }));
  await S.update(addDevice('192.168.1.43', { said: readCard(line(7))! }));
  start();
  kart.cevap = (_path, _body, host) => line(1, undefined, host);
  await tap('NEXT_DEVICE');
  const first = kart.soru.join();
  await tap('NEXT_DEVICE');
  ok('birden çok kart: dokununca sıradaki görünür, yalnız o sorulur; en çok üç kart', (await S.readState()).devices.length === 3 && first === 'kart.local:80 /panom' && kart.soru.join() === 'kart.local:80 /panom,192.168.1.41:8080 /panom' && seen()[2].includes('Kiler') && seen()[3].includes('192.168.1.41'));
  start();
  await askCards();
  ok('ayar sayfası açılınca hepsine bir kez sorulur', kart.soru.length === 3);

  // Lamba
  start();
  let state = { on: true, bri: 128, nl: { on: false, dur: 60, mode: 1, tbri: 0 }, seg: [{ id: 0, col: [[1, 2, 3]], fx: 0 }, { id: 1, col: [[4, 5, 6]], fx: 9 }] };
  const before = JSON.stringify(state);
  kart.cevap = (path, body) => {
    if (path === '/json/info') return '{"name":"Raf \\u0000ışığı"}';
    if (path !== '/json/state') return '!bozuk';
    if (body) state = { ...state, ...JSON.parse(body) };
    return JSON.stringify(state);
  };
  const lamp = await meet('wled.local');
  ok('WLED lambası kodsuz tanınır', 'wled' in lamp && JSON.stringify(lamp.said) === '{"name":"Raf ışığı","value":"%50","unit":"ışık","level":0.5019607843137255,"button":"Söndür"}');
  await S.update(x => addDevice('wled.local', lamp as { said: S.Said; wled: boolean })({ ...x, devices: [] }));
  const { id: lampId } = await device();
  start();
  clock += MIN;
  await tap('PRESS', { id: lampId, button: 'Söndür' });
  ok('lambanın düğmesi', kart.soru.join() === 'wled.local:80 /json/state {"on":false,"v":true}' && (await device()).said.value === 'Kapalı' && (await device()).said.button === 'Yak');
  state = JSON.parse(before);
  start();
  const two = await device();
  await Promise.all([tell(two, 'kalp'), tell(two, 'not')]);
  ok('haber gelince lamba soluk alır, sonra bulunduğu gibi kalır', kart.soru.length === 3 && kart.soru[1].includes('"fx":2') && kart.soru[1].includes('"tbri":128') && JSON.stringify({ on: state.on, bri: state.bri, nl: state.nl, seg: state.seg }) === before);
  start();
  await S.update(x => setLamp(1, true)({ ...x, devices: [] }));
  kart.cevap = () => '!yok';
  const nobody = await meet('10.0.0.9');
  kart.cevap = () => '<html>';
  const router = await meet('192.168.1.1');
  ok('kimse yoksa bir kez, başkası çıkarsa bir de lamba mı diye sorulur', JSON.stringify([nobody, router]) === '[{"why":"yok"},{"why":"bozuk"}]' && kart.soru.length === 3);
})().catch(e => {
  console.log('HATA', e);
  process.exitCode = 1;
});
