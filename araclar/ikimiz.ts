// npm test: İkimiz. Gerçek sunucu kodu (sunucu/posta.js) bellekteki bir SQLite ile çalışır; bir uçta uygulamanın kendi kodu, öteki uçta elle yazılmış bir telefon. Mangalada iki uç da uygulamadır: ikincisi ayrı bir iş parçacığında, kendi kaydıyla.
import { kart } from './sahte/telefon.js';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { NativeModules } from 'react-native';
import type { WidgetInfo } from 'react-native-android-widget';

import sunucu from '../sunucu/posta.js';
import * as K from '../src/core/kilit';
import * as P from '../src/core/posta';
import * as R from '../src/core/resim';
import * as S from '../src/core/store';
import { kasa } from './sahte/guvenli.js';
import { dosyalar } from './sahte/dosya.js';
import { depo } from './sahte/kayit.js';
import * as C from '../src/core/cicek';
import * as E from '../src/core/eski';
import type { Row } from '../src/core/drawings';
import { fadeLine, isHalf, isShut, lineAt, meetOf, newsOf, placeOf, shownOf } from '../src/core/ikimiz';
import { addDevice, setLamp } from '../src/core/devre';
import * as M from '../src/core/mangala';
import { addErrand, dropShared, errandsNow, handOver, heardList, packList, share, sharedNow, tickShared } from '../src/core/ortak';
import { songOf, songText, trackIn } from '../src/core/sarki';
import { checkRelease, readRelease } from '../src/core/surum';
import { setCounting, setWalking, stepped, walkOf } from '../src/core/yuruyus';
import { ofName, petOf } from '../src/core/pet';
import { remindersOf } from '../src/core/plan';
import { checkMail, onWidget, previewOf } from '../src/core/widgets';
import * as RN from 'react-native';
import { send } from '../src/core/weather';

const ok = (name: string, pass: boolean) => {
  console.log(pass ? 'tamam' : 'HATA', name);
  if (!pass) process.exitCode = 1;
};
const fails = (p: Promise<unknown>) => p.then(() => '', e => P.explain(e));

// ---- Sunucu
const db = new DatabaseSync(':memory:');
db.exec(readFileSync('sunucu/tablo/0001_ilk.sql', 'utf8'));
type Ask = { sql: string; values: (string | number | null)[] };
const DB = {
  prepare: (sql: string) => ({
    sql,
    values: [] as Ask['values'],
    bind(...values: Ask['values']) { return { ...this, values }; },
    async first() { return db.prepare(this.sql).get(...this.values) ?? null; },
    async all() { return { results: db.prepare(this.sql).all(...this.values) }; },
    async run() { return db.prepare(this.sql).run(...this.values); },
  }),
  async batch(list: Ask[]) {
    db.exec('BEGIN');
    try {
      for (const x of list) db.prepare(x.sql).run(...x.values);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  },
};
const rows = (table: string) => db.prepare(`SELECT * FROM ${table}`).all() as Record<string, unknown>[];
let offline = false;
/** Yalnızca bu istekler ulaşmaz: "DELETE mail" gibi */
let broken: string[] = [];
/** Bu istekler sunucuya ulaşır, cevabı yolda kaybolur */
let lost: string[] = [];
/** Bu isteğin cevabı, söz tutulana kadar gelmez */
let slow: { ask: string; until: Promise<unknown> } | null = null;
let dead = false;
const pushes: string[] = [];
/** Telefonlardan çıkan bütün istekler: adresi ve gövdesi */
const wire: { url: string; raw: string }[] = [];
const jobs: Promise<unknown>[] = [];
globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
  if (String(url).startsWith('https://exp.host')) {
    pushes.push(String(init.body));
    return Response.json({ data: dead ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : { status: 'ok' } });
  }
  // Başlığı gelir, gövdesi hiç gelmez
  if (url === 'https://takilan.test') return new Response(new ReadableStream({ start: c => init.signal!.addEventListener('abort', () => c.error(new Error('süre doldu'))) }));
  const what = `${init.method ?? 'GET'} ${new URL(url).pathname.split('/')[1]}`;
  if (offline || broken.includes(what)) throw new TypeError('ağ yok');
  wire.push({ url, raw: String(init.body ?? '') });
  const reply = await sunucu.fetch(new Request(url, init), { DB }, { waitUntil: (p: Promise<unknown>) => jobs.push(p) });
  if (lost.includes(what)) throw new TypeError('cevap kayboldu');
  if (slow?.ask === what) await slow.until;
  return reply;
}) as typeof fetch;
const call = async (method: string, path: string, body?: unknown, token?: string) => {
  const r = await fetch(`${P.SERVER}/${path}`, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, data: (await r.json()) as { body?: string; more?: boolean; mail?: { id: number; body: string }[] } };
};

// ---- Karşıdaki telefon
const her = { ...K.newKeys(), token: K.newToken(), key: '' };
const about = { name: 'Zeynep', kind: 'kedi', pet: 'Piksel', city: { name: 'İzmir', lat: 38.4, lon: 27.1 } };
const herMail = async () => {
  const all: { id: number; body: string }[] = [];
  for (let more = true; more; ) {
    const { data } = await call('GET', 'mail', undefined, her.token);
    if (data.mail!.length) await call('DELETE', `mail/${data.mail!.at(-1)!.id}`, undefined, her.token);
    all.push(...data.mail!);
    more = !!data.more;
  }
  return all.map(m => K.open(m.body, her.key));
};
const herSend = (data: object, f = her.pub.slice(0, 8)) => call('POST', 'mail', { body: K.seal({ ...data, f, me: about }, her.key) }, her.token);
const pair = async () => (await S.readState()).pair;
/** Başında ölçüsü yazan JPEG, gerisi dolgu: uygulama yalnızca uzunluğa ve ölçüye bakar */
const jpeg = (side: number, letters = 400) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, ...Array(14).fill(1), 0xff, 0xc0, 0, 17, 8, side >> 8, side & 255, side >> 8, side & 255, 3, ...Array(9).fill(1)]).toString('base64').padEnd(letters, 'A');
const sendItem = async (...a: Parameters<typeof P.queueItem>) => {
  await P.queueItem(...a);
  return P.syncMail();
};

// ---- Mangalada karşıdaki telefon: aynı uygulama kodu, ayrı iş parçacığında, kendi kaydı ve anahtarlarıyla. İnterneti sunucunun durduğu yerden geçer
const APP = { P, S, M, E, R, checkMail, share, sharedNow, setWalking, stepped, kasa, depo, dosyalar };
/** Telefonda çalışacak iş; metin olarak gider, yalnızca kendine verileni görür */
type Job<T, A> = (app: typeof APP, arg: A) => T | Promise<T>;
type Phone = <T, A = undefined>(job: Job<T, A>, arg?: A) => Promise<T>;
let herOffline = false;
/** saved: önceki açılıştan kalan kayıt ve anahtarlar */
function turnOn(saved: { kasa: [string, string][]; depo: [string, string][]; dosyalar?: [string, string][] } = { kasa: [], depo: [] }): { phone: Phone; off: () => Promise<unknown> } {
  const worker = new Worker(__filename, { workerData: saved });
  const calls = new Map<number, [(v: never) => void, (e: Error) => void]>();
  let last = 0;
  worker.on('message', async m => {
    if (m.url) {
      const reply = await (herOffline ? Promise.reject(new TypeError('ağ yok')) : fetch(m.url, m.init)).then(async r => ({ status: r.status, body: await r.text() }), () => ({ status: 0, body: '' }));
      worker.postMessage({ reply: m.id, ...reply });
    } else if (m.error) calls.get(m.done)![1](new Error(m.error));
    else calls.get(m.done)![0](m.value as never);
  });
  const phone: Phone = (job, arg) => new Promise((done, fail) => { calls.set(++last, [done, fail]); worker.postMessage({ call: last, job: job.toString(), arg }); });
  return { phone, off: () => worker.terminate() };
}
if (!isMainThread) {
  const waiting = new Map<number, [(r: Response) => void, (e: Error) => void]>();
  let last = 0;
  for (const [k, v] of workerData.kasa) kasa.set(k, v);
  for (const [k, v] of workerData.depo) depo.set(k, v);
  for (const [k, v] of workerData.dosyalar ?? []) dosyalar.set(k, v);
  globalThis.fetch = ((url: string, { method, headers, body }: RequestInit = {}) => new Promise((done, fail) => { waiting.set(++last, [done, fail]); parentPort!.postMessage({ id: last, url: String(url), init: { method, headers, body } }); })) as typeof fetch;
  parentPort!.on('message', async m => {
    if (m.reply) return m.status ? waiting.get(m.reply)![0](new Response(m.body, { status: m.status })) : waiting.get(m.reply)![1](new TypeError('ağ yok'));
    try {
      parentPort!.postMessage({ done: m.call, value: await (0, eval)(`(${m.job})`)(APP, m.arg) });
    } catch (e) {
      parentPort!.postMessage({ done: m.call, error: String(e) });
    }
  });
}

const main = async () => {
  // Kilit
  const sizes = [0, 1, 2, 3, 31, 32, 33, 500];
  ok('metne çevirme geri döner', sizes.every(n => { const d = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255); return K.decode(K.encode(d)).join() === d.join() && !/[^\w-]/.test(K.encode(d)); }));
  const [a, b] = [K.newKeys(), K.newKeys()];
  ok('iki uç aynı anahtarı bulur', K.shared(b.pub, a.sec) === K.shared(a.pub, b.sec) && K.shared(b.pub, a.sec) !== K.shared(K.newKeys().pub, a.sec));
  const key = K.shared(b.pub, a.sec);
  const shut = K.seal({ text: 'Seni özledim 💛 "çok"' }, key);
  const bent = shut.slice(0, 60) + (shut[60] === 'A' ? 'B' : 'A') + shut.slice(61);
  ok('zarf doğru anahtarla açılır, oynanmışı ve yanlış anahtar açmaz', K.open(shut, key)!.text === 'Seni özledim 💛 "çok"' && !K.open(bent, key) && !K.open(shut, K.shared(a.pub, a.sec)) && !K.open('', key));
  ok('zarfın boyu ve kendisi içeriği anlatmaz', K.seal({ t: 'kalp' }, key).length === K.seal({ t: 'not', text: 'uzunca bir not' }, key).length && K.seal({ t: 'kalp' }, key) !== K.seal({ t: 'kalp' }, key));
  const code = K.newCode();
  ok('kod her yazılışıyla okunur', [code, K.showCode(code), K.showCode(code).toLowerCase(), `Panom'da seni bekliyorum: ${P.SERVER}/d#${K.showCode(code)}`, `panom://ikimiz?kod=${K.showCode(code)}`, K.showCode(code).replace(/-/g, ' ')].every(x => K.readCode(x) === code) && K.readCode('O0IL-1111-1111-1111-1111-1111') === '001111111111111111111111' && !K.readCode('ABCD') && !K.readCode('') && !K.readCode(`${P.SERVER}/d`) && !K.readCode('UUUU-1111-1111-1111-1111-1111'));

  // Çizim
  const line = Array.from({ length: 200 }, (_, i) => [i * 5, i < 100 ? 500 : 500 + (i - 100) * 3]).flat();
  ok('düz çizgide fazla nokta atılır, uçlar ve köşe kalır', R.thin(line).length === 6 && R.thin(line).slice(0, 2).join() === '0,500' && R.thin(line).slice(-2).join() === '995,797' && R.thin([1, 2]).join() === '1,2' && R.thin([5, 5, 80, 90, 5, 5]).length === 6);
  const sketch: R.Stroke[] = [{ c: 1, w: 26, p: [10, 20, 300, 400, 900, 20] }, { c: 0, w: 12, p: [5, 5] }];
  const bad: unknown[] = [null, [], [{ c: 9, w: 5, p: [1, 1] }], [{ c: 0, w: 5, p: [1] }], [{ c: 0, w: '5"/><script>', p: [1, 1] }], [{ c: 0, w: 5, p: [1, '2'] }], [{ c: 0, w: 5, p: [1, NaN] }], [{ c: '__proto__', w: 5, p: [1, 1] }], [{ c: 0, w: 5, p: Array(2 * R.MOST_POINTS + 2).fill(1) }]];
  ok('bozuk çizim kabul edilmez', JSON.stringify(R.readSketch(sketch)) === JSON.stringify(sketch) && bad.every(x => !R.readSketch(x)) && !/NaN|undefined/.test(R.drawn(sketch)));

  // Davet: uygulama davet eder, karşı taraf katılır
  await S.update(s => ({ ...s, pair: { ...s.pair, name: 'Burak' } }));
  await P.invite();
  const mine = (await P.codeNow())!;
  const secret = JSON.parse(kasa.get('panom.ikimiz')!) as { sec: string; token: string; pub: string };
  const known = () => JSON.stringify([rows('device'), rows('invite'), rows('mail')]);
  ok('sunucu kodu, adı ve anahtarı bilmez', (await pair()).stage === 'davet' && known().includes(K.placeOf(mine)) && ![mine, mine.slice(8), 'Burak', secret.sec, secret.token, secret.pub].some(x => known().includes(x)));
  ok('anahtarlar durum kaydına yazılmaz', ![mine, secret.sec, secret.token].some(x => JSON.stringify(S.INITIAL).includes(x) || depo.get('panom.state.v1')!.includes(x)));
  const got = K.open((await call('GET', `invite/${K.placeOf(mine)}`)).data.body!, K.keyOf(mine))!;
  her.key = K.shared(got.pub as string, her.sec);
  const joining = { id: K.placeOf(mine), token: her.token, body: K.seal({ pub: her.pub, me: about }, K.keyOf(mine)) };
  const first = await call('POST', 'join', joining);
  ok('davet bir kez kullanılır', (got.me as { name: string }).name === 'Burak' && first.status === 200 && (await call('POST', 'join', { ...joining, token: K.newToken() })).status === 404 && (await call('GET', `invite/${K.placeOf(mine)}`)).status === 404);
  await P.syncMail();
  ok('eşleşince karşının adı, peti ve şehri gelir, kod silinir', (await pair()).stage === 'bagli' && (await pair()).with!.name === 'Zeynep' && (await pair()).with!.kind === 'kedi' && (await pair()).with!.city!.name === 'İzmir' && !(await P.codeNow()) && !rows('mail').length);

  // Bağlanınca liste bir kez kendiliğinden gider: karşının listesi doluysa cevabı gelir
  await P.syncMail();
  await P.syncMail();
  const greeting = await herMail();
  ok('bağlanınca oyunu tanıdığı da bir kez, sessizce söylenir; ad, yer ve saat taşımaz', greeting.length === 2 && JSON.stringify({ ...greeting[1], f: '' }) === '{"t":"mangala","n":0,"b":1,"m":"","f":""}');
  ok('bağlanınca ortak liste bir kez gider', greeting[0]!.t === 'liste' && JSON.stringify(greeting[0]!.l) === '[]' && !greeting[0]!.me && !(await pair()).owed);

  // Gidenler
  await sendItem('not', { text: 'Günaydın “dostum”' });
  await sendItem('cizim', { sketch });
  await sendItem('kalp');
  ok('sunucuda yalnızca kapalı zarf durur', rows('mail').length === 3 && !known().includes('Günaydın') && !known().includes('cizim'));
  const read = await herMail();
  ok('karşı taraf aynısını okur', read.map(x => x!.t).join() === 'not,cizim,kalp' && read[0]!.text === 'Günaydın “dostum”' && JSON.stringify(read[1]!.s) === JSON.stringify(sketch) && (read[0]!.me as { city: { name: string } }).city.name === 'Ankara' && !rows('mail').length);
  ok('pet zarfı götürür', !!(await pair()).flight && (await pair()).items.every(x => x.state === 'gitti'));
  await herSend({ t: 'aldim', ids: [read[0]!.id, 'baska'] });
  await P.syncMail();
  ok('teslim edilen işaretlenir', (await pair()).items.map(x => x.state).join() === 'vardi,gitti,gitti');

  // Gelenler
  await P.tellPush('ExponentPushToken[abcdefghijklmnop]');
  await herSend({ t: 'cizim', id: 'c1', s: sketch });
  await herSend({ t: 'not', id: 'n1', text: 'x'.repeat(5000) });
  await Promise.all(jobs);
  await call('PUT', 'device', { push: 'ExponentPushToken[zeynepzeynepzey]' }, her.token);
  ok('dürtme içerik taşımaz', pushes.length === 2 && Object.keys(JSON.parse(pushes[0])).sort().join() === 'contentAvailable,data,priority,to,ttl' && JSON.stringify(JSON.parse(pushes[0]).data) === '{"posta":1}');
  const fresh = await P.syncMail();
  ok('çizim ve not gelir, uzun not kesilir', fresh.map(x => x.id).join() === 'c1,n1' && fresh[1].text!.length === P.MOST_TEXT && JSON.stringify(await R.loadSketch('c1')) === JSON.stringify(sketch) && !depo.get('panom.state.v1')!.includes('"p":['));
  await Promise.all(jobs);
  const note = (await herMail())[0]!;
  ok('geldiği karşıya söylenir; yeri ele vermez, telefonunu acil uyandırmaz', JSON.stringify(note.ids) === '["c1","n1"]' && !note.me && !JSON.stringify(note).includes('Ankara') && pushes.map(x => JSON.parse(x).priority).join() === 'high,high,normal');
  db.exec(`UPDATE device SET push = NULL WHERE push LIKE '%zeynep%'`);
  await herSend({ t: 'cizim', id: 'c1', s: sketch });
  await herSend({ t: 'cizim', id: 'c2', s: [{ c: 0, w: 5, p: ['"/>'] }] });
  await herSend({ t: 'not', id: 'n2', text: 'yankı' }, secret.pub.slice(0, 8));
  await herSend({ t: 'bilinmeyen', id: 'u1' });
  await call('POST', 'mail', { body: 'A'.repeat(80) }, her.token);
  ok('tekrar, bozuk, yankı ve bilinmeyen zarf sayılmaz, kutu yine boşalır', !(await P.syncMail()).length && JSON.stringify((await herMail()).map(x => x!.ids)) === '[["c1"]]' && !rows('mail').length);

  // Anlık fotoğraf: dosyada durur
  const photo = jpeg(720, R.MOST_PHOTO);
  await sendItem('foto', { photo });
  const seen = await herMail();
  ok('fotoğraf gider, en büyüğü de sığar', seen[0]!.t === 'foto' && seen[0]!.p === photo && !seen[0]!.s && (await pair()).items.at(-1)!.state === 'gitti' && !depo.get('panom.state.v1')!.includes('/9j/'));
  await herSend({ t: 'foto', id: 'f1', p: photo });
  await herSend({ t: 'foto', id: 'f2', p: '/9j/"/><script>' });
  await herSend({ t: 'foto', id: 'f3', p: 'data:image/png;base64,AAAA' });
  await herSend({ t: 'foto', id: 'f4', p: jpeg(60000) }); // birkaç yüz harflik dev resim telefonun belleğini bitirir
  await herSend({ t: 'foto', id: 'f5', p: '/9j/' + 'A'.repeat(400) });
  const shots = await P.syncMail();
  const who = (await pair()).with!;
  ok('gelen fotoğraf dosyaya yazılır, bozuğu sayılmaz', shots.map(x => x.id).join() === 'f1' && (await R.loadPhoto('f1')) === photo && dosyalar.size === 2 && newsOf(shots, who) === 'Zeynep sana bir fotoğraf gönderdi');
  await herMail();

  // Gelen fotoğraf bir gün durur; kutudaki, kutu açıldıktan bir gün sonra gider
  const H = 3600000;
  await herSend({ t: 'foto', id: 'f6', p: photo, o: Date.now() + 10 * H });
  await P.syncMail();
  const at = (await pair()).items.find(x => x.id === 'f1')!.at;
  const names = async () => (await pair()).items.filter(x => x.what === 'foto').map(x => (x.mine ? 'benim' : x.id)).join();
  await E.dropPhotos(at + 24 * H - 1);
  const held = await names();
  const label = [fadeLine((await pair()).items.find(x => x.id === 'f1')!, at + 1000), fadeLine((await pair()).items.find(x => x.id === 'f1')!, at + 23.5 * H), fadeLine((await pair()).items.find(x => x.mine && x.what === 'foto')!, at)];
  await E.dropPhotos(at + 24 * H);
  const [day, still] = [await names(), await R.loadPhoto('f1')];
  await E.dropPhotos(at + 35 * H);
  ok('gelen fotoğraf bir gün sonra dosyasıyla silinir, gönderdiğin durur', held === 'benim,f1,f6' && day === 'benim,f6' && !still && (await names()) === 'benim' && dosyalar.size === 1);
  ok('ne zaman silineceği yazar', label.join('|') === '24 saat sonra silinir|30 dakika sonra silinir|');
  await herMail();

  // Şarkı: adı yazıda, kapağı fotoğraf gibi gider
  const track = { id: '11dFghVXANMlKmJXsNCbNl', title: 'Kötü Kalpler', artist: 'Kozmos' };
  ok('paylaşılan yazıdan şarkı bulunur', trackIn(`Şunu dinle: https://open.spotify.com/track/${track.id}?si=ab12`) === track.id && trackIn(`https://open.spotify.com/intl-tr/track/${track.id}`) === track.id && !trackIn('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M') && !trackIn('spotify:track:kisa'));
  ok('albüm sayfasından paylaşılan da tanınır', trackIn('https://open.spotify.com/album/0tGPJ0bkWOUmH7MEOR77qc?si=SzAN') === 'album:0tGPJ0bkWOUmH7MEOR77qc');
  ok('şarkı yazısı bozulmaz, bozuğu okunmaz', JSON.stringify(songOf(songText({ ...track, title: 'Kötü\nKalpler' }))) === JSON.stringify(track) && !songOf('"/>\nx\ny') && !songOf(track.id) && !songOf());
  await sendItem('sarki', { text: songText(track), photo });
  const tune = (await herMail()).at(-1)!;
  await herSend({ t: 'sarki', id: 's1', text: songText(track), p: photo });
  await herSend({ t: 'sarki', id: 's2', text: songText(track), p: null });
  await herSend({ t: 'sarki', id: 's3', text: 'https://kotu.test\nx' });
  const tunes = await P.syncMail();
  ok('şarkı kapağıyla gider gelir, kapaksızı da gelir, bozuğu gelmez', tune.t === 'sarki' && tune.p === photo && songOf(String(tune.text))?.title === track.title && tunes.map(x => x.id).join() === 's1,s2' && (await R.loadPhoto('s1')) === photo && (await R.loadPhoto('s2')) === null && newsOf([tunes[0]], who) === 'Zeynep sana bir şarkı gönderdi' && shownOf(await S.readState(), Date.now()).last!.id === 's2');
  await herMail();

  // Yarım çizim: biri başlar, öteki tamamlar
  await sendItem('cizim', { sketch, half: true });
  const begunBy = (await herMail()).at(-1)!;
  const whole = [...sketch, { c: 3, w: 12, p: [1, 1, 900, 900] }];
  await herSend({ t: 'cizim', id: 'y1', s: whole, of: begunBy.id });
  const [joined] = await P.syncMail();
  const all = async () => (await pair()).items;
  const mineHalf = (await all()).find(x => x.id === begunBy.id)!;
  ok('yarım çizim gider, tamamlanınca biter', begunBy.h === 1 && mineHalf.half === true && joined.of === begunBy.id && !isHalf(mineHalf, await all()) && isHalf(mineHalf, []) && (await R.loadSketch('y1'))!.length === 3 && newsOf([joined], who) === 'Zeynep çizimini tamamladı');
  await herSend({ t: 'cizim', id: 'y2', s: sketch, h: 1, of: '"/>' });
  const [open] = await P.syncMail();
  await sendItem('cizim', { sketch: whole, of: open.id });
  const closed = (await herMail()).at(-1)!;
  ok('karşının yarımını tamamlamak onu bitirir', open.half === true && !open.of && newsOf([open], who).includes('devamı sende') && closed.of === 'y2' && !closed.h && !isHalf(open, await all()) && shownOf(await S.readState(), Date.now()).last!.of === 'y2');

  // Birlikte yürüyüş
  const midday = (day: string) => new Date(`${day}T12:00:00`).getTime();
  const walked = (...reads: [number, string][]) => reads.reduce((s, [count, day]) => stepped(count, midday(day))(s), setWalking(true)(S.INITIAL)).pair.walk;
  ok('adım: ilk okuyuş başlangıçtır, telefon yeniden açılınca sayaç sıfırdan sayar', walked([9000, '2026-12-01']).mine === 0 && walked([9000, '2026-12-01'], [9500, '2026-12-01'], [120, '2026-12-02']).mine === 620 && walked([3000, '2026-12-01'], [0, '2026-12-02'], [8000, '2026-12-02']).mine === 8000);
  const newYear = walked([0, '2026-12-01'], [80000, '2026-12-20'], [81000, '2027-01-01']);
  ok('yeni ay sıfırdan başlar, geçen ayın toplamı durur', newYear.mine === 1000 && newYear.month === '2027-01' && newYear.was === 80000 && walked([0, '2026-10-01'], [500, '2026-10-02'], [900, '2026-12-01']).was === 0);
  await S.update(setWalking(true));
  await S.update(stepped(1000, Date.now()));
  await P.syncMail();
  await S.update(stepped(1100, Date.now()));
  await P.syncMail();
  const early = rows('mail').length;
  await S.update(stepped(5000, Date.now()));
  await P.syncMail();
  await S.update(stepped(9000, Date.now()));
  await P.syncMail();
  const steps = await herMail();
  ok('adım toplamı art arda gitmez; ad, yer ve saat taşımaz', early === 0 && steps.length === 1 && JSON.stringify(Object.keys(steps[0]!).sort()) === '["f","m","n","t"]' && steps[0]!.n === 4000 && (await pair()).walk.told === 4000);
  const month = S.dayKey(Date.now()).slice(0, 7);
  const kept = (await pair()).items.length;
  await herSend({ t: 'adim', m: month, n: 6000 });
  await herSend({ t: 'adim', m: '2020-01', n: 99 });
  await herSend({ t: 'adim', m: month, n: -5 });
  await herSend({ t: 'adim', m: month, n: '7000"/>' });
  ok('karşının adımları gelir, duvarda görünmez, bozuğu sayılmaz', !(await P.syncMail()).length && (await pair()).walk.yours === 6000 && (await pair()).items.length === kept && !rows('mail').length && walkOf(await S.readState(), Date.now()).all === '9,8 km');
  await S.update(setWalking(false));

  // Ortak liste: tamamı gider, her işin son değişmiş hâli geçerlidir
  const list = async () => sharedNow(await S.readState()).map(x => `${x.text}${x.done ? ' ✓' : ''}${x.mine ? '' : ' (onun)'}`).join();
  await call('PUT', 'device', { push: 'ExponentPushToken[zeynepzeynepzey]' }, her.token);
  await S.update(share('  Süt\n al '));
  await S.update(share('   '));
  await S.update(share('Film seç'));
  pushes.length = 0;
  await P.syncMail();
  await P.syncMail();
  await Promise.all(jobs);
  const [sent, ...extra] = await herMail();
  const lines = sent!.l as unknown[][];
  ok('ortak liste gider, içinde ad, yer ve saat yoktur, ikinci kez gitmez', !extra.length && JSON.stringify(Object.keys(sent!).sort()) === '["f","l","t"]' && JSON.stringify(lines.map(x => x.slice(1))) === '[["Süt al",0,1,1,0],["Film seç",0,2,1,0]]' && pushes.length === 1 && JSON.parse(pushes[0]).priority === 'high' && !(await pair()).owed);
  const [milk, film] = lines.map(x => String(x[0]));
  const row = (id: unknown, text: unknown, done: number, v: unknown, gone = 0) => [id, text, done, v, 1, gone];
  await herSend({ t: 'liste', l: [row(milk, 'Süt al', 1, 9), row(film, 'Film seç', 1, 1), row('yeni', 'Bilet al', 0, 8), row('"/>', 'x', 0, 9), row('bos', ' ', 0, 9), row('sira', 'x', 0, 'dün'), row('kesir', 'x', 0, 1.5), row('sonsuz', 'x', 0, 1e300), 'bozuk', null] });
  const heard = await P.syncMail();
  const fix = await herMail();
  ok('karşının işaretlediği ve eklediği gelir, eskisi ve bozuğu sayılmaz; onda eskiyen düzeltilir', (await list()) === 'Film seç,Bilet al (onun),Süt al ✓' && heard.length === 1 && newsOf(heard, (await pair()).with!) === 'Zeynep ortak listeye bir iş ekledi' && (await pair()).unseen === 1 && !(await pair()).items.some(x => x.what === 'liste') && !(await pair()).owed && fix.length === 1 && fix[0]!.r === 1 && !fix[0]!.me);
  pushes.length = 0;
  await S.update(tickShared(milk));
  await S.update(dropShared([film]));
  await P.syncMail();
  await Promise.all(jobs);
  const back = (await herMail())[0]!.l as unknown[][];
  ok('sonra yapılan geçerli, silinen iz bırakır ve yazısı gider, sessiz gider', (await list()) === 'Süt al,Bilet al (onun)' && back.find(x => x[0] === milk)![3] === 10 && JSON.stringify(back.at(-1)) === JSON.stringify([film, '', 0, 11, 1, 1, 2]) && JSON.parse(pushes[0]).priority === 'normal');
  await herSend({ t: 'liste', l: [row(film, 'Film seç', 0, 6)] });
  await herSend({ t: 'liste', l: 'bozuk' });
  await P.syncMail();
  await herMail();
  const quiet = await S.readState();
  ok('silinen iş eski zarfla geri gelmez, aynı liste bir şey değiştirmez', (await list()) === 'Süt al,Bilet al (onun)' && heardList(packList(quiet.pair.list).map(x => [...x.slice(0, 4), 1 - Number(x[4]), ...x.slice(5)]))(quiet) === quiet);
  // Karşı taraf yeni sürüme geçti, listesi boş: bizimki cevap olarak gider; cevaba cevap verilmez
  await herSend({ t: 'liste', l: [] });
  await P.syncMail();
  const replies = await herMail();
  await herSend({ t: 'liste', l: [], r: 1 });
  await P.syncMail();
  await P.syncMail();
  ok('listesi eksik telefona bizimki cevap gider, cevaba cevap gitmez', replies.length === 1 && replies[0]!.r === 1 && (replies[0]!.l as unknown[][]).filter(x => !x[5]).map(x => x[1]).join() === 'Süt al,Bilet al' && !(await herMail()).length && !(await pair()).owed);
  // İkisi aynı anda: iki sırayla da aynı listede buluşurlar
  const settled = (x: S.State): S.State => ({ ...x, pair: { ...x.pair, owed: '' } });
  const both = settled(share('Ortak')(S.INITIAL));
  const id = both.pair.list[0].id;
  const other = settled(heardList(packList(both.pair.list))(settled(S.INITIAL)));
  const meets = (f: (s: S.State) => S.State, g: (s: S.State) => S.State) => {
    const [x, y] = [f(both), g(other)];
    const [x2, y2] = [heardList(packList(y.pair.list))(x), heardList(packList(x.pair.list))(y)];
    return [x2, y2].map(z => sharedNow(z).map(v => `${v.text}${v.done ? ' ✓' : ''}`).sort().join());
  };
  ok('aynı anda değişen iki liste buluşur, silmek işaretlemeyi yener', JSON.stringify([meets(share('A'), share('B')), meets(tickShared(id), dropShared([id])), meets(tickShared(id), tickShared(id)), meets(tickShared(id), share('C'))]) === '[["A,B,Ortak","A,B,Ortak"],["",""],["Ortak ✓","Ortak ✓"],["C,Ortak ✓","C,Ortak ✓"]]');
  {
    // Geç kalan eski zarf: silindiği, işin kendisinden önce duyulur
    const [early, late] = [packList(both.pair.list), packList(dropShared([id])(both).pair.list)];
    const heard = heardList(late)(settled(S.INITIAL));
    ok('silindiği önce duyulan iş, geç kalan eski zarfla geri gelmez', !sharedNow(heardList(early)(heard)).length && !heard.pair.unseen && heardList(late)(heard) === heard);
  }
  // Silmesi geri alınan iş, silindiğini duyan telefonda da geri gelir
  const paired = (x: S.State): S.State => ({ ...x, pair: { ...x.pair, stage: 'bagli' } });
  const mineGone = dropShared([id])(tickShared(id)(paired(both)));
  const hersGone = heardList(packList(mineGone.pair.list))(other);
  const mineBack = S.undo(mineGone);
  const wall = (x: S.State) => sharedNow(x).map(v => `${v.text}${v.done ? ' ✓' : ''}`).join();
  ok('ortak listeden silinen geri alınınca iki telefonda da döner', wall(mineGone) === '' && wall(hersGone) === '' && wall(mineBack) === 'Ortak ✓' && wall(heardList(packList(mineBack.pair.list))(hersGone)) === 'Ortak ✓' && mineBack.pair.owed === 'sessiz' && wall(S.undo(dropShared([id])(both))) === '');
  {
    // Silinceye kadar bağlantı bitti ya da yenisi kuruldu: kendi yazdığın kendi listene döner, onunki dönmez, yeni arkadaşa bir şey gitmez
    const ended = (part: Partial<S.State['pair']>) => S.undo({ ...mineGone, pair: { ...mineGone.pair, ...part } });
    const [cutOff, renewed] = [ended({ stage: 'yok' }), ended({ list: [], owed: '' })];
    const hersRow = S.undo({ ...dropShared([id])(paired(other)), pair: { ...S.INITIAL.pair } });
    ok('bağlantı bittikten sonra geri alınan kendi işin kaybolmaz, yeni arkadaşa da gitmez', [cutOff, renewed].every(x => x.errands.map(v => `${v.text}${v.done ? ' ✓' : ''}`).join() === 'Ortak ✓' && !x.undo) && !renewed.pair.list.length && !mineBack.errands.length && !hersRow.errands.length);
  }
  // Silindiğini duymadan işaretlediyse geri alınan iş onun işaretiyle döner, haberler hangi sırayla gelirse gelsin
  {
    const told = (to: S.State, from: S.State) => heardList(packList(from.pair.list))(to);
    const wrong: string[] = [];
    for (const was of [false, true]) for (const later of [false, true]) {
      const mine = was ? tickShared(id)(paired(both)) : paired(both);
      // later: önce başka bir iş de eklemiş, işaretinin sırası silmeninkinden büyük; iş kendiliğinden geri gelir
      const yours = tickShared(id)((later ? share('C') : (x: S.State) => x)(told(other, mine)));
      const cut = dropShared([id])(mine);
      for (const x of [S.undo(told(cut, yours)), told(S.undo(cut), yours)]) for (const y of [told(yours, x), told(told(yours, cut), x)])
        for (const z of [x, y, told(x, y)]) if (sharedNow(z).find(v => v.id === id)?.done !== !was || sharedNow(z).length !== (later ? 2 : 1)) wrong.push(`${was} ${later}: ${wall(z)}`);
    }
    ok(`geri almak karşının yeni işaretini ezmez ${wrong.join('; ')}`, !wrong.length);
  }
  // Yıllarca kullanınca: izler birikmez, duran iş kaybolmaz, yeni iş hep ulaşır
  let [mine2, hers2] = [settled(S.INITIAL), settled(S.INITIAL)];
  for (let i = 0; i < 40; i++) mine2 = share(`duran ${i}`)(mine2);
  let reached = true;
  for (let d = 0; d < 400; d++) {
    mine2 = share(`iş ${d}`)(mine2);
    hers2 = heardList(packList(mine2.pair.list))(hers2);
    reached &&= sharedNow(hers2).some(x => x.text === `iş ${d}`);
    mine2 = dropShared([mine2.pair.list.findLast(x => x.text === `iş ${d}`)!.id])(mine2);
    hers2 = heardList(packList(mine2.pair.list))(hers2);
  }
  ok('dört yüz iş eklenip silinince de yenisi ulaşır, duran kaybolmaz', reached && [mine2, hers2].every(x => sharedNow(x).length === 40 && x.pair.list.length === 190) && JSON.stringify(packList(mine2.pair.list)).length < 20000);
  ok('liste elliyi geçmez', sharedNow(Array.from({ length: 60 }, (_, i) => share(`iş ${i}`)).reduce((s, f) => f(s), quiet)).length === 50);
  broken = ['POST mail'];
  await S.update(share('İnternetsiz'));
  await P.syncMail().catch(() => undefined);
  const waits = (await pair()).owed;
  broken = [];
  await P.syncMail();
  ok('internetsiz eklenen, internet gelince gider', waits === 'yeni' && JSON.stringify((await herMail()).at(-1)!.l).includes('İnternetsiz') && !(await pair()).owed);
  // Ana ekrandaki liste: satırın kendi isteği çalışır, karşı telefon gerçek kodla dinler
  const drawn: string[] = [];
  const widgetInfo = { widgetName: 'OrtakWidget', widgetId: 7, width: 160, height: 184 } as WidgetInfo;
  Object.assign(NativeModules.AndroidWidget, { getWidgetInfo: async (name: string) => (name === widgetInfo.widgetName ? [widgetInfo] : []), drawWidgetById: (config: object) => drawn.push(JSON.stringify(config)) });
  const rowNow = async () => previewOf('OrtakWidget', await S.readState(), 160, 184).list!.rows.find(x => x.label.startsWith('Bilet al'))!;
  const press = ({ action, data }: Row) => onWidget({ widgetInfo, widgetAction: 'WIDGET_CLICK', clickAction: action, clickActionData: data, renderWidget: () => undefined });
  let yours = settled(heardList(packList((await pair()).list))(S.INITIAL));
  const ticket = async () => {
    for (const x of await herMail()) yours = settled(heardList(x!.l)(yours));
    return sharedNow(yours).find(x => x.text === 'Bilet al')!;
  };
  const unticked = await rowNow();
  await press(unticked);
  const [ticked, once] = [(await ticket()).done, drawn.length === 1 && drawn[0].includes('Bilet al, bitti')];
  await press(unticked);
  const twice = (await ticket()).done;
  await press(await rowNow());
  ok('widget’tan işaretlenen karşı telefonda da işaretlenir, üst üste dokunuş geri almaz, işaretliye dokunuş alır', ticked && once && twice && !(await ticket()).done);
  const before = drawn.length;
  await herSend({ t: 'liste', l: packList(tickShared((await ticket()).id)(yours).pair.list) });
  await checkMail();
  await herSend({ t: 'kalp', id: 'liste1' });
  await checkMail();
  ok('karşının işaretlediği widget’ı yeniden çizdirir, listeye dokunmayan zarf çizdirmez', drawn.length === before + 1 && drawn.at(-1)!.includes('Bilet al, bitti'));
  await herMail();
  db.exec(`UPDATE device SET push = NULL WHERE push LIKE '%zeynep%'`);

  // Evdeki lamba: gelenin yalnızca türü, yalnızca istenen karta
  const said = { name: 'Raf', value: '1', unit: '' };
  await S.update(s => addDevice('sessiz.local', { said })(addDevice('raf.local', { said })(s)));
  const lamp = async (...mail: object[]) => { kart.soru.length = 0; for (const x of mail) await herSend(x); await checkMail(); await checkMail(); return kart.soru.join(); };
  kart.cevap = () => '{"deger":1}';
  const off = await lamp({ t: 'kalp', id: 'lamba1' });
  await S.update(s => setLamp(s.devices[0].id, true)(s));
  const glow = [await lamp({ t: 'not', id: 'lamba2', text: 'kimse duymasın' }, { t: 'kalp', id: 'lamba3' }), await lamp({ t: 'not', id: 'lamba4', text: 'x', o: Date.now() + 7200000 }), await lamp({ t: 'gun', id: 'lamba5', text: '' })];
  ok('arkadaştan gelen, istenen karta bir kez ve yalnız türüyle söylenir', off === '' && glow.join(' | ') === 'raf.local:80 /panom,raf.local:80 /panom/haber ne=kalp | raf.local:80 /panom,raf.local:80 /panom/haber ne=kutu | ');
  kart.cevap = () => '<html>';
  ok('o adreste kart değil başkası varsa haber gitmez', (await lamp({ t: 'kalp', id: 'lamba6' })) === 'raf.local:80 /panom');
  kart.cevap = () => '!yok';
  await S.update(s => ({ ...s, devices: [], pair: { ...s.pair, items: s.pair.items.filter(x => !x.id.startsWith('lamba')) } }));
  await herMail();

  // Sürpriz kutu
  const hour = 3600000;
  await sendItem('not', { text: 'Doğum günün kutlu olsun', open: Date.now() + 5 * hour });
  const boxed = (await herMail()).at(-1)!;
  await herSend({ t: 'not', id: 'k1', text: 'Sürpriz', o: Date.now() + 2 * hour });
  await herSend({ t: 'not', id: 'k2', text: 'Açık', o: Date.now() - hour });
  await herSend({ t: 'not', id: 'k3', text: 'Çok uzak', o: Date.now() + 4000 * hour });
  const boxes = await P.syncMail();
  const bell = remindersOf(await S.readState(), Date.now()).filter(r => r.id >= 10 && r.id < 100);
  ok('kutu saatiyle gider ve kapalı gelir', Number(boxed.o) > Date.now() && isShut(boxes[0], Date.now()) && !isShut(boxes[0], Date.now() + 3 * hour) && !boxes[1].open && !boxes[2].open && newsOf([boxes[0]], who).includes('sürpriz bir kutu'));
  ok('kutu açılınca haber gelir, içi önceden yazmaz', bell.length === 1 && bell[0].at === boxes[0].open && !JSON.stringify(bell).includes('Sürpriz"') && bell[0].uri === 'panom://ikimiz');
  ok('açılan kutu ana ekranda öne geçer', shownOf(await S.readState(), Date.now()).last!.id === 'k3' && shownOf(await S.readState(), Date.now() + 3 * hour).last!.id === 'k1');
  await herMail();

  // Misafirlik
  await S.update(s => ({ ...s, pet: { ...s.pet, food: 5, trip: null } }));
  const noon = Date.parse('2026-12-24T14:00:00+03:00');
  const night = Date.parse('2026-12-25T06:00:00+03:00');
  const base = await S.readState();
  ok('misafirlik sabah 8.30’a kadar, en az beş saat', S.startStay(noon)(base).pet.trip!.back === Date.parse('2026-12-25T08:30:00+03:00') && S.startStay(night)(base).pet.trip!.back === Date.parse('2026-12-26T08:30:00+03:00') && S.startStay(noon)(S.startStay(noon)(base)).pet.trip!.from === noon);
  await S.update(S.startStay());
  await sendItem('misafir', { text: String((await S.readState()).pet.trip!.back) });
  const visit = (await herMail()).at(-1)!;
  for (let i = 0; i < 4; i++) await herSend({ t: 'ikram', id: `i${i}` });
  await P.syncMail();
  const staying = await S.readState();
  const home = S.settleTrip(staying.pet.trip!.back + 1)(staying);
  // Pazar akşamından pazartesiye petin sözü haftanın mektubudur, burada kapalı
  ok('pet orada kalır, ikram edilenle döner ve anlatır', visit.t === 'misafir' && Number(visit.text) === staying.pet.trip!.back && staying.pet.trip!.treats === 3 && !!S.awayOf(staying.pet, Date.now()) && home.pet.food === 8 && !home.pet.trip && home.pair.story!.text.includes('Zeynep 3 kurabiye') && home.pair.items.at(-1)!.what === 'donus' && petOf({ ...home, letter: { ...home.letter, on: false } }, staying.pet.trip!.back + 60 * 60000, {}).say === home.pair.story!.text);
  await S.update(s => ({ ...s, pet: { ...s.pet, trip: null } }));
  await herMail();
  await herSend({ t: 'misafir', id: 'm0', text: String(Date.now() + 90 * hour) });
  await herSend({ t: 'misafir', id: 'm1', text: String(Date.now() + 10 * hour) });
  const came = await P.syncMail();
  const host = await S.readState();
  let fed = host;
  for (let i = 0; i < 5; i++) fed = S.treatGuest()(fed);
  ok('misafir gelir, en çok üç ikram yer, sabah gider', came.map(x => x.id).join() === 'm1' && S.guestOf(host, Date.now())!.kind === 'kedi' && fed.pet.food === host.pet.food - 3 && !S.canTreat(fed, Date.now()) && !S.guestOf(host, Date.now() + 11 * hour) && newsOf(came, who) === 'Piksel bu gece sende misafir');
  ok('adın iyelik hâli', ['Zeynep', 'Ayşe', 'Nur', 'Gül', 'Burak', 'Banu', 'Işıl'].map(ofName).join(' ') === 'Zeynep’in Ayşe’nin Nur’un Gül’ün Burak’ın Banu’nun Işıl’ın');

  // Hediye kıyafet
  await sendItem('hediye', { text: 'kedi_pelerin' });
  const gift = (await herMail()).at(-1)!;
  await herSend({ t: 'hediye', id: 'h1', text: 'claude_kimono' });
  await herSend({ t: 'hediye', id: 'h2', text: 'claude_"/>' });
  await herSend({ t: 'hediye', id: 'h3', text: '__proto___x' });
  const gifts = await P.syncMail();
  const dressed = await S.readState();
  ok('hediye dolaba girer ve hemen giyilir, bozuğu sayılmaz', gift.text === 'kedi_pelerin' && gifts.map(x => x.id).join() === 'h1' && dressed.pet.outfit === 'kimono' && dressed.pet.gifts.includes('claude_kimono') && dressed.pet.gifts.every(g => !g.includes('"')) && newsOf(gifts, who).includes('hediye'));
  await herSend({ t: 'kalp', id: 'h4' });
  await P.syncMail();
  ok('karşının petinin kıyafeti zarfla gelir', (gift.me as { outfit?: string }).outfit !== undefined && (await pair()).with!.outfit === undefined);
  await S.update(s => ({ ...s, pet: { ...s.pet, outfit: '' } }));
  await herMail();

  // Çiçek: iki telefon aynı hesabı yapar
  const flower = (order: [boolean, number][]) => order.reduce<S.State>((x, [mine, at]) => C.water(mine, at)(x), { ...S.INITIAL, pair: { ...S.INITIAL.pair, stage: 'bagli' } });
  const day1 = Date.parse('2026-12-24T10:00:00+03:00');
  const events: [boolean, number][] = [[true, day1], [true, day1], [true, day1], [true, day1], [false, day1], [false, day1 + 864e5]];
  const mineSide = C.gardenOf(flower(events), day1 + 864e5);
  const herSide = C.gardenOf(flower(events.map(([m, at]) => [!m, at])), day1 + 864e5);
  const january = C.gardenOf(flower(events), Date.parse('2027-01-02T10:00:00+03:00'));
  ok('çiçek iki tarafta aynı büyür, günde üç damla sayılır', mineSide.grown === herSide.grown && mineSide.grown === C.grown(5) && mineSide.today.join() === '0,1' && herSide.today.join() === '1,0');
  ok('yeni ayda yeni tohum, eskisi vazoda; geç gelen eski aya yazılmaz', january.grown === 0 && january.past.length === 1 && january.past[0].drops === 5 && C.gardenOf(C.water(true, day1)(flower([...events, [true, Date.parse('2027-01-02T10:00:00+03:00')]])), Date.parse('2027-01-03T10:00:00+03:00')).grown === C.grown(1));
  ok('her ayın çiçeği her boyda çizilir', Array.from({ length: 12 }, (_, m) => [0, 0.1, 0.35, 0.5, 0.75, 1].map(g => C.plant(`2027-${String(m + 1).padStart(2, '0')}`, g, 1)).join('')).every(x => !/NaN|undefined|Infinity/.test(x)));
  ok('çizim sırayla belirir', R.begun(sketch, 0).length === 1 && R.begun(sketch, 0.5)[0].p.length === 4 && JSON.stringify(R.begun(sketch, 1)) === JSON.stringify(sketch));

  // Kavuşma günü: iki telefonda da sonra seçilen geçerli
  const now = Date.now();
  const inDays = (n: number) => S.dayKey(now + n * 86400000);
  await sendItem('gun', { text: inDays(10) });
  const picked = (await herMail()).at(-1)!;
  ok('seçilen gün karşıya gider', picked.t === 'gun' && picked.text === inDays(10) && meetOf(await S.readState(), now)!.left === 10 && meetOf(await S.readState(), now)!.done === 0);
  await herSend({ t: 'gun', id: 'g0', text: inDays(3), at: now - 60000 });
  await herSend({ t: 'gun', id: 'gx', text: '2027-1-1"', at: now + 5000 });
  await P.syncMail();
  ok('eski ve bozuk seçim sayılmaz', (await pair()).meet!.day === inDays(10) && !(await pair()).items.some(x => x.id === 'gx'));
  await herSend({ t: 'gun', id: 'g1', text: inDays(20), at: now + 9e12 });
  const chosen = await P.syncMail();
  ok('karşının sonraki seçimi geçerli', (await pair()).meet!.day === inDays(20) && newsOf(chosen, who).startsWith('Zeynep kavuşma gününü seçti'));
  // Saati yıllarca ileri telefonun seçimi ötekini kilitlemez: hangi saatle olursa olsun sonra seçilen öne geçer, iki telefon da aynı günü tutar
  const days: string[] = [];
  const pick = async (text: string) => { await sendItem('gun', { text }); days.push((await pair()).meet!.day); return Number((await herMail()).at(-1)!.at); };
  const after = await pick(inDays(7));
  const herPick = async (id: string, text: string, at: number) => { await herSend({ t: 'gun', id, text, at }); await P.syncMail(); days.push((await pair()).meet!.day); };
  await herPick('g2', inDays(5), after);
  await herPick('g3', inDays(9), after);
  await herPick('g4', inDays(8), 1e300);
  const last2 = await pick(inDays(6));
  ok('saati bozuk telefon kilitlemez, aynı anda seçilen iki günden ileri olan kalır', days.join() === [7, 7, 9, 8, 6].map(inDays).join() && after > now + 9e12 && last2 > 8e15 && Number.isSafeInteger(last2) && (await pair()).garden.days[S.dayKey(Date.now())]?.[0] > 0 && Object.keys((await pair()).garden.days).every(d => d <= S.dayKey(Date.now() + 120000)));
  const later = { ...(await S.readState()), pair: { ...(await pair()), meet: { day: inDays(5), from: inDays(-5), at: 1 } } };
  ok('sayaç her gün ilerler, gün gelince dolar, geçince biter', meetOf(later, now)!.done === 0.5 && meetOf(later, now + 5 * 86400000)!.done === 1 && meetOf(later, now + 5 * 86400000)!.left === 0 && !meetOf(later, now + 6 * 86400000));
  await S.update(s => ({ ...s, pair: { ...s.pair, meet: { ...s.pair.meet!, at: 1 } } }));
  await sendItem('gun', { text: '' });
  ok('gün kaldırılır', !meetOf(await S.readState(), now) && (await herMail()).at(-1)!.text === undefined);

  // İnternet yokken
  offline = true;
  const why = await fails(sendItem('not', { text: 'Çevrimdışı' }));
  ok('internetsiz gönderilen telefonda bekler', why.includes('İnternete') && (await pair()).items.at(-1)!.state === 'bekliyor' && (await fails(P.leave())).includes('İnternete') && (await pair()).stage === 'bagli');
  {
    const noon = Date.parse('2026-12-24T13:00:00+03:00');
    const mine = (part: Partial<S.Item>): S.Item => ({ id: 'x', mine: true, what: 'not', at: noon, ...part });
    const states = ['bekliyor', 'olmadi', 'gitti'] as const;
    ok('gitmemiş kutu, kalp ve haber gönderilmiş gibi yazmaz', states.map(state => placeOf(mine({ state, open: noon + 20 * hour }), noon)).join('|') === 'İnternet gelince gidecek. Yarın 09:00’da açılır|Gönderilemedi, 13:00|Yarın 09:00’da açılır, 13:00' && placeOf(mine({ state: 'bekliyor' }), noon) === 'İnternet gelince gidecek, 13:00' && states.map(state => lineAt(mine({ state, what: 'kalp' }), { ...who, name: 'Ada' }, noon)).join('|') === 'Ada için kalp, internet gelince gidecek|Ada için kalp, gönderilemedi|Ada için kalp gönderdin, 13:00' && lineAt(mine({ state: 'bekliyor', what: 'ikram' }), who, noon) === 'Misafire kurabiye ikram ettin, internet gelince gidecek');
  }
  offline = false;
  await Promise.all([P.syncMail(), P.syncMail()]);
  ok('internet gelince bir kez gider', (await herMail()).filter(x => x!.text === 'Çevrimdışı').length === 1 && (await pair()).items.at(-1)!.state === 'gitti');
  for (let i = 0; i < 45; i++) await herSend({ t: 'cizim', id: `s${i}`, s: sketch });
  await P.syncMail();
  for (let i = 0; i < 15; i++) await herSend({ t: 'kalp', id: `h${i}` });
  await P.syncMail();
  ok('eskiler birikmez, kalpler çizimleri itmez', (await pair()).items.filter(x => x.what === 'cizim').length === 40 && (await pair()).items.filter(x => !isShut(x, Date.now())).length === 50 && !dosyalar.size && [...depo.keys()].filter(k => k.startsWith('panom.cizim.')).length === 40);
  ok('açılmamış kutu kalabalıkta kaybolmaz', (await pair()).items.some(x => x.id === 'k1') && (await pair()).items.some(x => x.mine && x.text === 'Doğum günün kutlu olsun'));
  await herMail();
  offline = true;
  await P.queueItem('hediye', { text: 'kedi_pelerin' });
  for (let i = 0; i < 12; i++) await P.queueItem('kalp');
  offline = false;
  await P.syncMail();
  ok('internetsizken gönderilen, ardından gelen kalplerle silinmez', (await herMail()).some(x => x!.t === 'hediye'));
  offline = true;
  for (let i = 1; i <= 45; i++) await P.queueItem('not', { text: `Uzun gün ${i}` });
  offline = false;
  const queued = (await all()).filter(x => x.state === 'bekliyor').length;
  await P.syncMail();
  const longDay = (await herMail()).filter(x => String(x!.text).startsWith('Uzun gün')).map(x => x!.text);
  await sendItem('not', { text: 'Ertesi gün' });
  ok('internetsiz günde yazılanın hiçbiri düşmez, gidince duvar yine son kırkı tutar', queued === 45 && longDay.length === 45 && longDay[0] === 'Uzun gün 1' && (await all()).filter(x => !S.isLine(x) && !x.open).length === P.KEPT);
  await herMail();
  const dots = (n: number): R.Stroke[] => Array.from({ length: n }, () => ({ c: 5, w: 54, p: [1000, 1000] }));
  const most = dots(1).concat(dots(4000)).filter((_, i, all) => R.fits(all.slice(0, i + 1)));
  await sendItem('cizim', { sketch: most });
  // Parmakla çizilmiş gibi: harf sınırından önce nokta sınırına gelir
  const real: R.Stroke[] = [];
  while (R.fits([...real, { c: 1, w: 26, p: Array.from({ length: 80 }, (_, i) => (i * 37) % 999) }])) real.push({ c: 1, w: 26, p: Array.from({ length: 80 }, (_, i) => (i * 37) % 999) });
  ok('tahtaya sığan her çizimi karşıdaki de kabul eder', real.length > 50 && !!R.readSketch(real) && !!R.readSketch(most) && !R.readSketch(dots(5001)));
  ok('tahtaya sığan her çizim zarfa da sığar', most.length > 1000 && (await pair()).items.at(-1)!.state === 'gitti' && ((await herMail()).at(-1)!.s as unknown[]).length === most.length);
  await P.queueItem('cizim', { sketch: dots(16000) });
  await sendItem('not', { text: 'arkadaki' });
  ok('gitmeyecek zarf arkasındakini bekletmez', (await pair()).items.slice(-2).map(x => x.state).join() === 'olmadi,gitti' && (await herMail()).at(-1)!.text === 'arkadaki');

  // Gelen telefondaysa, silme ya da haber isteği ulaşmasa da kullanıcı görür
  await herMail();
  broken = ['DELETE mail', 'POST mail'];
  await herSend({ t: 'not', id: 'yarim', text: 'Geldim' }).catch(() => undefined);
  broken = ['DELETE mail'];
  await herSend({ t: 'not', id: 'yarim', text: 'Geldim' });
  broken = ['DELETE mail', 'POST mail'];
  const half = await P.syncMail();
  broken = [];
  ok('yarım kalan bakışta gelen kaybolmaz, ikinci kez gelmez', half.map(x => x.id).join() === 'yarim' && rows('mail').length === 1 && !(await P.syncMail()).length && JSON.stringify((await herMail()).map(x => x!.ids)) === '[["yarim"]]' && !rows('mail').length);

  // Gönderilemeyen, gelenleri bekletmez
  await P.queueItem('foto', { photo });
  await herSend({ t: 'not', id: 'gelen', text: 'Bekleme' });
  broken = ['POST mail'];
  const meanwhile = await P.syncMail();
  broken = [];
  await P.syncMail();
  ok('gönderilemeyen fotoğraf gelen notu bekletmez, sonra kendisi de gider', meanwhile.map(x => x.id).join() === 'gelen' && (await pair()).items.at(-2)!.state === 'gitti' && (await herMail()).some(x => x!.t === 'foto'));

  const began = Date.now();
  ok('yarıda kalan cevap postayı durdurmaz, süresi dolunca bırakılır', !!(await fails(send('https://takilan.test', {}, 40))) && Date.now() - began < 2000);

  // Bakış sürerken basılan kalp de gider
  let release = () => {};
  slow = { ask: 'GET mail', until: new Promise<void>(done => { release = done; }) };
  const looking = checkMail();
  await new Promise(done => setTimeout(done, 5));
  const pressed = P.queueItem('kalp').then(() => checkMail());
  slow = null;
  release();
  await Promise.all([looking, pressed]);
  ok('bakış sürerken basılan kalp bekletilmez', (await pair()).items.at(-1)!.what === 'kalp' && (await pair()).items.at(-1)!.state === 'gitti');
  await herMail();

  // Değiştirilmiş bir uygulamadan gelebilecekler
  const calm = JSON.stringify((await S.readState()).pet.gifts);
  for (const odd of [{ t: 'not', id: '"><x', text: 'a' }, { t: 'foto', id: '../../x', p: photo }, { t: 'hediye', id: 'o1', text: 'constructor_x' }, { t: 'hediye', id: 'o2', text: 'toString_y' }, { t: 'kalp', id: 'o3', at: -1e20 }, { t: 'kalp', id: 'o4', at: 'dün' }, { t: 'aldim', ids: 'hepsi' }, { t: 'misafir', id: 'o5', text: '1e999' }]) await herSend(odd);
  const survived = await P.syncMail();
  ok('bozuk kimlik, hediye ve tarih kutuyu tıkamaz, çiçeği bozmaz', survived.map(x => x.id).join() === 'o3,o4' && JSON.stringify((await S.readState()).pet.gifts) === calm && !/NaN|Invalid|null-/.test(JSON.stringify((await pair()).garden)) && Object.keys((await pair()).garden.days).every(d => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  const crowd = { ...(await S.readState()), todos: [{ id: 7, text: 'İlaç', done: false, day: S.dayKey(Date.now() + 864e5), time: '09:00', remind: true }] };
  crowd.pair = { ...crowd.pair, items: Array.from({ length: 60 }, (_, i) => ({ id: `b${i}`, mine: false, what: 'not' as const, at: 1, open: Date.now() + 60000 + i })) };
  ok('kutu yağmuru kendi hatırlatmanı silmez', remindersOf(crowd as never, Date.now()).some(r => r.title === 'İlaç') && remindersOf(crowd as never, Date.now()).length <= 12);
  await herMail();

  // Son sürüm: kimlik istemez
  const latest = await call('GET', 'surum');
  await checkRelease();
  const told = (await S.readState()).release;
  await checkRelease();
  ok('sunucu son sürümü söyler, uygulama yarım günde bir sorar', latest.status === 200 && JSON.stringify(readRelease(latest.data)) === JSON.stringify(told.last) && !!told.last && (await S.readState()).release === told);

  // Sunucunun sınırları
  const big = await call('POST', 'mail', { body: 'A'.repeat(440000) }, her.token);
  const odd = [await call('POST', 'mail', 'bozuk', her.token), await call('POST', 'mail', { body: 'boşluklu metin olmaz' }, her.token), await call('POST', 'mail', { body: 7 }, her.token)];
  ok('büyük, bozuk ve kimliksiz istek reddedilir', big.status === 413 && odd.every(x => x.status === 400) && (await call('GET', 'mail')).status === 401 && (await call('GET', 'mail', undefined, K.newToken())).status === 401 && (await call('GET', 'olmayan', undefined, her.token)).status === 404 && (await call('GET', 'invite/')).status === 404);
  await herMail();
  for (let i = rows('mail').length; i < 200; i++) await herSend({ t: 'kalp', id: `k${i}` });
  ok('dolu kutuya zarf konmaz', (await herSend({ t: 'kalp', id: 'fazla' })).status === 429);
  db.exec(`DELETE FROM mail; WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1000) INSERT INTO mail (dest, body, at) SELECT 'yabancı', 'x', 1 FROM n`);
  ok('postanenin tamamı dolarsa durur, veritabanı sınırına varmaz', (await herSend({ t: 'kalp', id: 'fazla2' })).status === 429);
  dead = true;
  db.exec('DELETE FROM mail');
  await herSend({ t: 'kalp', id: 'olu' });
  await Promise.all(jobs);
  ok('ölmüş bildirim adresi silinir', rows('device').every(x => !x.push));
  dead = false;

  // Karşı taraf keser
  await call('DELETE', 'pair', undefined, her.token);
  await checkMail();
  ok('karşı taraf kesince haber verilir, eskiler durur, liste widget’ı kendi listene döner, kendi yazdıkların oradadır', drawn.at(-1)!.includes('Listem') && drawn.at(-1)!.includes('İnternetsiz') && !drawn.at(-1)!.includes('Bilet al') && (await pair()).stage === 'yok' && (await pair()).note.includes('kesildi') && (await pair()).items.length > 0 && !kasa.has('panom.ikimiz') && !rows('device').length && !rows('mail').length);

  await S.update(s => ({ ...s, pair: { ...s.pair, meet: { day: inDays(4), from: inDays(-1), at: 1 } } }));
  const left = (await pair()).items.length;
  await P.invite();
  await P.leave();
  ok('daveti iptal etmek eskileri silmez', (await pair()).stage === 'yok' && (await pair()).items.length === left && !rows('invite').length && !kasa.has('panom.ikimiz'));
  // Davet yer taşımaz: şehir seçimi sonraki adımda görülür, o ana kadar telefondan çıkmaz
  await S.update(s => ({ ...s, pair: { ...s.pair, city: true } }));
  await P.invite();
  const bare = K.open(String(rows('invite')[0].body), K.keyOf((await P.codeNow())!))!.me as { name?: string; city?: object };
  ok('davet şehir taşımaz, seçim yerinde kalır', typeof bare.name === 'string' && !bare.city && (await pair()).city === true && (await pair()).stage === 'davet');
  await P.leave();

  // Bu kez karşı taraf davet eder
  const theirs = K.newCode();
  const again = { ...K.newKeys(), token: K.newToken() };
  await call('POST', 'invite', { id: K.placeOf(theirs), token: again.token, body: K.seal({ pub: again.pub, me: about }, K.keyOf(theirs)) });
  const wrong = theirs.slice(0, 23) + (theirs[23] === '0' ? '1' : '0');
  ok('yanlış, eksik ve bitmiş kod ayrı söylenir', (await fails(P.peek(wrong))).includes('Kod yanlış') && (await fails(P.peek('ABCD-1234'))).includes('eksik') && (await fails(P.peek(K.newCode()))).includes('süresi dolmuş') && rows('invite').length === 1);
  const invited = await P.peek(`Gel: ${P.SERVER}/d#${K.showCode(theirs)}`);
  ok('daveti okumak bağlamaz', invited.from.name === 'Zeynep' && (await pair()).stage === 'yok' && rows('device').length === 1);
  // Kendi daveti açıkken katılmak isteyip katılamazsa kendi daveti durur
  await P.invite();
  const own = await P.codeNow();
  ok('kendi davetine katılınmaz', (await fails(P.peek(own!))).includes('senin davetin'));
  broken = ['POST join', 'GET mail'];
  const refused = await fails(P.join(invited));
  ok('katılamayınca kendi daveti yerinde kalır', refused.includes('İnternete') && (await P.codeNow()) === own && (await pair()).stage === 'davet');
  // Sunucu kabul eder ama cevabı kaybolur: davet harcanmıştır, yine de bağlanılır
  broken = [];
  lost = ['POST join'];
  const last = await pair();
  await P.join(invited);
  lost = [];
  const { olds } = await S.readState();
  ok('katılma cevabı kaybolsa da bağlanır, yeni bağlantı boş başlar', (await pair()).stage === 'bagli' && !(await pair()).meet && !(await pair()).items.length && !(await pair()).garden.month && !rows('invite').length && rows('device').length === 2);
  ok('eski duvar ayrı yerde, çizimleri ve çiçekleriyle durur', olds.length === 1 && olds[0].with.name === 'Zeynep' && olds[0].items.map(x => x.id).join() === last.items.map(x => x.id).join() && olds[0].flowers.length === 1 && (await Promise.all(olds[0].items.filter(x => x.what === 'cizim').map(x => R.loadSketch(x.id)))).every(Boolean));
  const hello = K.open((await call('GET', 'mail', undefined, again.token)).data.mail![0].body, K.keyOf(theirs))!;
  Object.assign(her, again, { key: K.shared(hello.pub as string, again.sec) });
  await herMail();
  await S.update(s => ({ ...s, pair: { ...s.pair, city: false } }));
  await sendItem('kalp');
  const beat = (await herMail())[0]!;
  ok('katılan taraf da yazar, şehir istenmezse gitmez', beat.t === 'kalp' && !(beat.me as { city?: object }).city && (await pair()).items.length === 1);
  await P.leave();
  const files = () => [...depo.keys()].filter(k => k.startsWith('panom.cizim.')).length + dosyalar.size;
  ok('kesince bu bağlantının her şeyi silinir, ad ve eski duvar kalır', (await pair()).stage === 'yok' && (await pair()).name === 'Burak' && !(await pair()).items.length && !rows('device').length && !kasa.has('panom.ikimiz') && JSON.stringify((await S.readState()).olds) === JSON.stringify(olds) && files() === olds[0].items.filter(x => ['cizim', 'foto'].includes(x.what)).length);
  await E.dropOld(olds[0].at);
  ok('eski duvar silinince dosyalarıyla gider', !(await S.readState()).olds.length && !files());

  // Eski kimliğe geç gelen "tanımıyorum", bu arada açılan yeni daveti silmez
  await P.invite();
  db.exec('DELETE FROM device; DELETE FROM invite');
  slow = { ask: 'GET mail', until: new Promise<void>(done => { release = done; }) };
  const stale = P.syncMail();
  await new Promise(done => setTimeout(done, 5));
  slow = null;
  await P.invite();
  const newer = await P.codeNow();
  release();
  await stale;
  ok('geç gelen ret yeni daveti silmez', !!newer && (await P.codeNow()) === newer && (await pair()).stage === 'davet');
  await P.leave();

  // Karşı taraf kestikten sonra "Sil"
  await S.update(s => ({ ...s, pair: { ...s.pair, with: { name: 'Deneme', kind: 'yak', pet: 'Ironing', city: { name: 'Ankara', lat: 39.9, lon: 32.9 } }, note: 'Bağlantı kesildi.', meet: { day: inDays(4), from: inDays(-1), at: 1 } } }));
  await P.clear();
  ok('“Sil” karşıdakinin adını ve şehrini de siler, kendi adın kalır', !(await pair()).with && !(await pair()).meet && !(await pair()).note && (await pair()).name === 'Burak' && (await pair()).stage === 'yok');

  // ---- Mangala. Önce yolun her türlüsü: zarflar kaybolur, ikilenir, sırası karışır; ikisi istediği an oynar ya da baştan başlar
  {
    let seed = 41;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const pick = <X,>(list: X[]) => list[Math.floor(rnd() * list.length)];
    const fresh = (): S.State => ({ ...S.INITIAL, mangala: { ...S.INITIAL.mangala, foe: 'arkadas' }, pair: { ...S.INITIAL.pair, stage: 'bagli', with: { name: 'Zeynep', kind: 'kedi', pet: 'Piksel' }, game: { ...S.INITIAL.pair.game, knows: true, owed: '' } } });
    const [day, wrong] = [Date.parse('2026-12-24T10:00:00+03:00'), [] as string[]];
    let [played, apart] = [0, 0];
    const agree = ([a, b]: S.State[]) => a.pair.game.n === b.pair.game.n && a.pair.game.moves === b.pair.game.moves && (!a.pair.game.n || a.pair.game.first === 1 - b.pair.game.first);
    for (let g = 0; g < 150; g++) {
      const two = [fresh(), fresh()];
      const road: { to: number; raw: Record<string, unknown> }[] = [];
      const post = (i: number) => { const { game } = two[i].pair; if (game.owed) road.push({ to: 1 - i, raw: M.packGame(game) }); two[i] = { ...two[i], pair: { ...two[i].pair, game: { ...game, owed: '' } } }; };
      const hear = (i: number, raw: Record<string, unknown>) => { two[i] = M.heardGame(raw, i === 1, day)(two[i]); };
      for (let k = 0; k < 300; k++) {
        const i = pick([0, 1]);
        const dice = rnd();
        if (dice < 0.5) { const next = M.playPit(pick([0, 1, 2, 3, 4, 5]), M.stampOf(two[i]), day, rnd)(two[i]); played += Number(next !== two[i]); two[i] = next; }
        else if (dice < 0.505 || (dice < 0.6 && M.boardNow(two[i]).over)) two[i] = M.newGame(M.stampOf(two[i]), day, rnd)(two[i]);
        else if (dice < 0.75) post(i);
        else if (road.length) { const at = Math.floor(rnd() * road.length); const { to, raw } = road[at]; if (rnd() < 0.8) hear(to, raw); if (rnd() < 0.75) road.splice(at, 1); }
      }
      // Yolda kalanlar kaybolur, telefonlar o sırada susar
      road.length = 0;
      for (const i of [0, 1]) two[i] = { ...two[i], pair: { ...two[i].pair, game: { ...two[i].pair.game, owed: '' } } };
      apart += Number(!agree(two));
      // Ertesi gün: bekleyen kendininkini yineler, eskisini duyan cevap verir
      for (const i of [0, 1]) if (M.waits(two[i].pair.game, day)) { hear(1 - i, M.packGame(two[i].pair.game)); post(1 - i); for (const { to, raw } of road.splice(0)) hear(to, raw); }
      // Yeni oyunu sessizce açan daha oynamadıysa öteki onu ilk hamlede görür: kimse beklemiyordur, sıra açandadır
      const ahead = two[0].pair.game.n > two[1].pair.game.n ? two[0] : two[1];
      const idle = two[0].pair.game.n !== two[1].pair.game.n && two.every(x => !M.waits(x.pair.game, day)) && !M.boardNow(ahead).turn;
      if (!agree(two) && !idle) wrong.push(JSON.stringify(two.map(x => x.pair.game)));
    }
    ok(`mangala: zarflar kaybolsa, ikilense, karışsa da iki tahta ertesi gün buluşur, kimse boşuna beklemez (${played} hamle, ${apart} kez ayrı düştü) ${wrong.slice(0, 2).join(' ')}`, !wrong.length && played > 1500 && apart > 40);
    const s = fresh();
    ok('mangala: bozuk ya da kurala uymayan oyun kabul edilmez', [{ n: 1.5, b: 1, m: '2' }, { n: -1, b: 1, m: '' }, { n: 1, b: 2, m: '2' }, { n: 1, b: 1, m: 'x' }, { n: 1, b: 1, m: '\n' }, { n: 1, b: 1, m: '29' }, { n: 1, b: 1, m: '222222' }, { n: 0, b: 1, m: '2' }, { n: 1, b: 1, m: 5 }, { n: '1', b: 1, m: '2' }, { n: 1, b: 1, m: '3'.repeat(500) }, { n: 1, b: 1 }, {}].every(raw => M.heardGame(raw, true)(s) === s));
  }
  // Sonra iki gerçek telefon, gerçek sunucu
  {
    await S.update(() => ({ ...S.INITIAL, pair: { ...S.INITIAL.pair, name: 'Burak' } }));
    let seed = 9;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const me: Phone = async (job, arg) => job(APP, arg as never);
    const yours = turnOn();
    let friend = yours.phone;
    await me(({ P }) => P.invite());
    await friend(async ({ P, S }, code) => {
      await S.update(s => ({ ...s, pair: { ...s.pair, name: 'Zeynep' }, pet: { ...s.pet, kind: 'kedi', name: 'Piksel' } }));
      await P.join(await P.peek(code!));
    }, await me(({ P }) => P.codeNow()));
    /** Postaya bakar; gelen mangala haberleri */
    const sync = async (...phones: Phone[]) => { const all: string[] = []; for (const x of phones) all.push(...await x(async ({ checkMail }) => (await checkMail()).filter(v => v.what === 'mangala').map(v => v.text!))); return all; };
    const see = (x: Phone) => x(async ({ S, M }) => { const s = await S.readState(); return { board: M.boardNow(s, 'arkadas'), game: s.pair.game, meets: M.canMeet(s), foe: M.foeOf(s), look: s.skins.IkimizWidget?.look ?? 0, food: s.pet.food, title: M.wordsOf(s, M.boardNow(s, 'arkadas'), Date.now(), 'arkadas').title }; });
    const press = (x: Phone, pit: number) => x(async ({ S, M }, pit) => { const before = await S.readState(); return (await S.update(M.playPit(pit!, M.stampOf(before, 'arkadas')))) !== before; }, pit);
    const again = (x: Phone) => x(async ({ S, M }) => { const before = await S.readState(); return (await S.update(M.newGame(M.stampOf(before, 'arkadas')))) !== before; });
    const same = async () => { const [a, b] = [await see(me), await see(friend)]; return a.game.n === b.game.n && a.game.moves === b.game.moves && a.game.first === 1 - b.game.first && a.board.pits.join() === [...b.board.pits.slice(7), ...b.board.pits.slice(0, 7)].join() && a.board.over === b.board.over && (a.board.over || a.board.turn === 1 - b.board.turn); };
    const rang = () => { const list = pushes.splice(0).map(x => JSON.parse(x).priority); return [list.filter(x => x === 'high').length, list.filter(x => x !== 'high').length].join(); };
    /** Sırası gelen, sıra geçene kadar oynar */
    const move = async (x: Phone, mail = true) => {
      for (;;) {
        const { board } = await see(x);
        if (board.turn || board.over) return;
        const can = [0, 1, 2, 3, 4, 5].filter(i => board.pits[i]);
        await press(x, can[Math.floor(rnd() * can.length)]);
        if (mail && rnd() < 0.5) await sync(x);
      }
    };
    for (let i = 0; i < 3; i++) await sync(me, friend);
    await me(({ P }) => P.tellPush('ExponentPushToken[burakburakburakb]'));
    await friend(({ P }) => P.tellPush('ExponentPushToken[zeynepzeynepzey]'));
    const quiet = rows('mail').length;
    await Promise.all(jobs);
    rang();
    for (let i = 0; i < 3; i++) await sync(me, friend);
    await Promise.all(jobs);
    const met = [await see(me), await see(friend)];
    ok('mangala: bağlanınca iki telefon birbirini tanır, sonra susar; petle oyun yerinde durur', met.every(x => x.meets && x.foe === 'pet' && !x.game.n && !x.game.owed && x.title === 'Sıra sende') && !quiet && !rows('mail').length && rang() === '0,0');

    // İkisi birden başlar
    await press(me, 2);
    await press(friend, 1);
    await sync(friend, me, friend, me);
    const began = await see(me);
    ok('mangala: aynı anda başlayınca iki telefon da aynı oyunu seçer', (await same()) && began.game.n === 1 && ['2', '1'].includes(began.game.moves) && began.look === (began.game.moves === '1' ? 2 : 0));

    // Baştan sona bir oyun: her sırada tek zil, tek haber
    await Promise.all(jobs);
    rang();
    let [turns, news, good] = [0, 0, true];
    for (let over = false; !over; turns++) {
      const first = (await see(me)).board.turn;
      const [x, y] = first ? [friend, me] : [me, friend];
      await move(x);
      await sync(x);
      const told = await sync(y);
      news += told.length;
      good &&= (await same()) && told.length === 1;
      over = (await see(me)).board.over;
    }
    await sync(me, friend);
    await Promise.all(jobs);
    const ends = [await see(me), await see(friend)];
    const [won, lost] = M.leadOf(ends[0].board, 0) > 0 ? ends : [ends[1], ends[0]];
    ok(`mangala: baştan sona oynanır, tahtalar hep aynı; karşıya sıra başına bir haber ve bir zil gider (${turns} sıra)`, good && news === turns && rang() === `${turns},0` && !rows('mail').length && ends.every(x => x.look === 2 && x.foe === 'arkadas'));
    ok('mangala: kazananın kutusuna kurabiye gelir, kaybedeninkine gelmez', won.title === 'Kazandın!' && won.food === S.INITIAL.pet.food + M.PRIZE && lost.food === S.INITIAL.pet.food && lost.title.endsWith(' kazandı'));

    // Yeni oyun: ikisi birden basar; ilk oyunu açmayan başlar
    const opener = (await see(me)).game.first;
    await again(me);
    await again(friend);
    await sync(me, friend, me);
    const second = await see(me);
    ok('mangala: ikisi birden yeni oyun açınca tek oyun olur, başlayan değişir, sırası olmayan oynayamaz', (await same()) && second.game.n === 2 && second.game.first === 1 - opener && !(await press(second.board.turn ? me : friend, 2)));

    // Aynı zarf iki kez, sonra çok geç bir daha
    const [x, y] = second.board.turn ? [friend, me] : [me, friend];
    await move(x, false);
    await sync(x);
    const copy = rows('mail').find(v => v.dest)!;
    db.prepare('INSERT INTO mail (dest, body, at) VALUES (?, ?, ?)').run(copy.dest as string, copy.body as string, 1);
    const twice = await sync(y);
    await move(y, false);
    await sync(y, x);
    await move(x, false);
    await sync(x, y);
    db.prepare('INSERT INTO mail (dest, body, at) VALUES (?, ?, ?)').run(copy.dest as string, copy.body as string, 1);
    const [before, late, after] = [await see(y), await sync(y), await see(y)];
    await sync(y, x);
    ok('mangala: iki kez ve geç gelen zarf ne tahtayı değiştirir ne yeniden haber verir', twice.length === 1 && !late.length && before.game.moves === after.game.moves && (await same()));

    // Yolda kaybolan hamle: ikisi de bekler, ertesi gün sessizce yinelenir
    await move(y, false);
    await sync(y);
    db.exec('DELETE FROM mail');
    await sync(x, y, x, y);
    const [stuck, silent] = [!(await same()), !rows('mail').length];
    await y(({ S }) => S.update(s => ({ ...s, pair: { ...s.pair, game: { ...s.pair.game, at: Date.now() - 25 * 3600000 } } })).then(() => undefined));
    await Promise.all(jobs);
    rang();
    await sync(y);
    const found = await sync(x);
    await Promise.all(jobs);
    ok('mangala: yolda kaybolan hamle ertesi gün sessizce yeniden gider, oyun sürer', stuck && silent && found.length === 1 && rang() === '0,1' && (await same()));

    // Ana ekranda: gelen hamle tahtayı açar, kuyuya dokununca hamle karşıya gider; gelen not tahtanın önüne geçer
    {
      const home = (RN as unknown as { NativeModules: { AndroidWidget: Record<string, unknown> } }).NativeModules.AndroidWidget;
      const was = { ...home };
      let drawn = '';
      home.getWidgetInfo = async (name: string) => (name === 'IkimizWidget' ? [{ widgetName: name, widgetId: 1, width: 339, height: 184 }] : []);
      home.drawWidgetById = (config: { light: unknown }) => { drawn = JSON.stringify(config.light); };
      const tap = async (pit: number) => onWidget({ widgetInfo: { widgetName: 'IkimizWidget', widgetId: 1, width: 339, height: 184 }, widgetAction: 'WIDGET_CLICK', clickAction: 'PIT', clickActionData: { at: pit, stamp: M.stampOf(await S.readState()) }, renderWidget: () => undefined } as never);
      /** Sıra senden çıkana kadar widget'tan oynar */
      const taps = async () => { for (let b = (await see(me)).board; !b.turn && !b.over; b = (await see(me)).board) await tap([5, 4, 3, 2, 1, 0].find(i => b.pits[i])!); };
      if (!(await see(me)).board.turn) await taps();
      await me(({ S, M }) => S.update(M.turnBoard(false)).then(() => undefined));
      await sync(friend);
      await move(friend, false);
      await sync(friend, me);
      const [came, mine] = [drawn, (await see(me)).board];
      await taps();
      const [sent, reached] = [drawn, await sync(friend)];
      const [together, over] = [await same(), (await see(me)).board.over];
      await friend(({ P }) => P.queueItem('not', { text: 'Bu kez kazanacağım' }));
      await sync(friend, me);
      const note = await see(me);
      ok('mangala: ana ekranda gelen hamle tahtayı açar, dokunulan kuyu karşıya gider, gelen not öne geçer', !mine.turn && !mine.over && came.includes('Sıra sende') && came.includes('"PIT"') && reached.length === 1 && together && (over || sent.includes('Sıra Zeynep’te')) && !sent.includes('İnternet') && note.look === 0 && drawn.includes('kazanacağım'));
      await move(friend, false);
      await sync(friend, me);
      offline = true;
      await taps();
      const lonely = drawn;
      offline = false;
      Object.assign(home, was);
      ok('mangala: internet yoksa widget hamlenin beklediğini söyler, internet gelince gider', lonely.includes('İnternet gelince gidecek') && (await sync(me, friend)).length === 1 && (await same()));
    }

    // Biri baştan başlar, o sırada öteki oynar
    const [p, q] = (await see(me)).board.turn ? [friend, me] : [me, friend];
    await move(p, false);
    await again(q);
    await sync(p, q, p, q);
    ok('mangala: biri oynarken öteki baştan başlarsa ikisinde de yeni oyun vardır', (await same()) && (await see(me)).game.n === 3 && !(await see(me)).game.moves);

    // İnternetsiz oynanan bekler, internet gelince bir kez gider
    const [a, b] = (await see(me)).board.turn ? [friend, me] : [me, friend];
    offline = herOffline = true;
    await move(a, false);
    await sync(a).catch(() => undefined);
    const held = (await see(a)).game.owed;
    offline = herOffline = false;
    await sync(a, a);
    ok('mangala: internetsiz oynanan telefonda bekler, sonra bir kez gider', held === 'yeni' && rows('mail').length === 1 && !(await see(a)).game.owed && (await sync(b)).length === 1 && (await same()));

    // Karşının Panom'u eskiyken: zarf sessizce atılır, burada arkadaşla oyun hiç açılmaz; güncelleyince kendiliğinden tanışırlar
    await me(({ S }) => S.update(s => ({ ...s, pair: { ...s.pair, game: S.INITIAL.pair.game } })).then(() => undefined));
    await sync(me);
    db.exec('DELETE FROM mail');
    await sync(me, me);
    const old = await see(me);
    const refused = await press(me, 2);
    const pet = await me(async ({ S, M }) => { const s = await S.update(M.playPit(2, 'pet-0-0')); return M.gameOf(s).moves.length > 1 && M.foeOf(s) === 'pet' && !JSON.stringify(M.boardPanel(s, 339, 184, Date.now(), {}).hits).includes('arkadas'); });
    const saved = await friend(({ kasa, depo }) => {
      const state = JSON.parse(depo.get('panom.state.v1')!);
      delete state.pair.game;
      delete state.mangala;
      return { kasa: [...kasa] as [string, string][], depo: [...depo].map(([k, v]) => [k, k === 'panom.state.v1' ? JSON.stringify(state) : v]) as [string, string][] };
    });
    await yours.off();
    ok('mangala: karşının Panom’u eskiyse arkadaşla oyun açılmaz, hamle boşa gitmez, pet oynar', !old.meets && old.foe === 'pet' && !refused && pet && !rows('mail').length);
    const updated = turnOn(saved);
    friend = updated.phone;
    await sync(friend, me, friend);
    await press(me, 2);
    await sync(me);
    const hello = await sync(friend);
    for (let i = 0; i < 2; i++) await sync(me, friend);
    // Tanışma haberi kaybolduysa sayfayı açmak yeniden sorar, karşı taraf bizi tanısa da cevap verir
    const known = (await see(me)).game;
    await me(({ S }) => S.update(s => ({ ...s, pair: { ...s.pair, game: { ...s.pair.game, knows: false } } })).then(() => undefined));
    await sync(me, friend, me);
    const lonely = (await see(me)).meets;
    const soon = await me(async ({ S, M }) => { const s = await S.readState(); return M.askGame(s) === s; });
    await me(({ S, M }) => S.update(s => M.askGame(s, Date.now() + 25 * 3600000)).then(() => undefined));
    await sync(me, friend, me);
    ok('mangala: tanışmayan telefona günde en çok bir kez sorulur', soon);
    ok('mangala: kaybolan tanışma sayfa açılınca yinelenir, süren oyun yerinde kalır', !lonely && (await see(me)).meets && (await see(me)).game.moves === known.moves && !rows('mail').length);
    ok('mangala: güncelleyen telefonla kendiliğinden tanışılır, oyun hemen başlar, zarflar susar', (await see(me)).meets && (await see(friend)).meets && hello.length === 1 && (await same()) && !rows('mail').length);

    // Oyunun ortasında bağlantı kesilir
    await friend(({ P }) => P.leave());
    await sync(me);
    const cut = await me(async ({ S, M }) => { const s = await S.readState(); return { foe: M.foeOf(s), still: M.playPit(1, M.stampOf(s, 'arkadas'))(s) === s, drawn: M.boardPanel(s, 339, 184, Date.now(), {}).svg.length, pet: M.gameOf(s, 'pet').moves.length }; });
    ok('mangala: ortasında bağlantı kesilirse petle oyun kaldığı yerden görünür, eski tahtaya dokunmak sayılmaz', (await pair()).stage === 'yok' && cut.foe === 'pet' && cut.still && cut.drawn > 1000 && cut.pet > 1);
    await updated.off();
    await P.clear();
  }

  // ---- Bağlantı biter, yenisi kurulur: üç gerçek telefon. Eskisi bu telefonda okunur kalır; yenisine de sunucuya da hiçbir yoldan gitmez
  {
    await S.update(() => ({ ...S.INITIAL, pair: { ...S.INITIAL.pair, name: 'Burak' } }));
    const me: Phone = async (job, arg) => job(APP, arg as never);
    const phones: ReturnType<typeof turnOn>[] = [];
    const named = async (name: string) => {
      const x = turnOn();
      phones.push(x);
      await x.phone(async ({ S }, name) => void (await S.update(s => ({ ...s, pair: { ...s.pair, name: name! } }))), name);
      return x.phone;
    };
    const rounds = async (n: number, ...list: Phone[]) => { for (let i = 0; i < n; i++) for (const x of list) await x(({ checkMail }) => checkMail().then(() => undefined, () => undefined)); };
    /** Gidip gelebilecek her şey, tanınacak bir sözle: yazı, kutu, çizim, yarım çizim, fotoğraf, şarkı, kalp, gün, hediye, liste, mangala, adım */
    const everything = (x: Phone, word: string) =>
      x(async ({ P, S, M, share, setWalking, stepped }, { word, shot }) => {
        const p = [...word].flatMap(c => [c.charCodeAt(0) % 900, 777]);
        await P.queueItem('not', { text: `${word} not` });
        await P.queueItem('not', { text: `${word} kutuda`, open: Date.now() + 3600000 });
        await P.queueItem('cizim', { sketch: [{ c: 1, w: 26, p }] });
        await P.queueItem('cizim', { sketch: [{ c: 2, w: 12, p }], half: true });
        await P.queueItem('foto', { photo: shot });
        await P.queueItem('sarki', { text: `11dFghVXANMlKmJXsNCbNl\n${word} şarkısı\nx`, photo: shot });
        await P.queueItem('kalp');
        await P.queueItem('gun', { text: '2027-03-01' });
        await P.queueItem('hediye', { text: 'kedi_pelerin' });
        await S.update(share(`${word} işi`));
        await S.update(setWalking(true));
        for (const n of [1000, 32000 + word.length]) await S.update(stepped(n, Date.now()));
        const s = await S.readState();
        if (M.canMeet(s) && !M.boardNow(s, 'arkadas').turn) await S.update(M.playPit(2, M.stampOf(s, 'arkadas')));
      }, { word, shot: jpeg(720, 400) + Buffer.from(word).toString('base64').replace(/=/g, 'A').repeat(8) });
    /** İzi kalmış mı: yazı, çizimin noktaları, fotoğraf, adım */
    const traces = (word: string, all: unknown) => {
      const text = JSON.stringify(all);
      return [word, `${word.charCodeAt(0) % 900},777,${word.charCodeAt(1) % 900},777`, Buffer.from(word).toString('base64').replace(/=/g, 'A').repeat(2), String(31000 + word.length)].filter(x => text.includes(x));
    };
    const safeOf = (x: Phone) => x(({ kasa }) => JSON.parse(kasa.get('panom.ikimiz') ?? '{}') as { pub: string; key: string; token: string });
    /** O andan beri çıkmış zarflardan bu anahtarın açtıkları */
    const opened = (key: string, since: number) => wire.slice(since).flatMap(({ raw }): Record<string, unknown>[] => { const body = /^\{"body":"([\w-]+)"/.exec(raw)?.[1]; const d = body ? K.open(body, key) : null; return d ? [d] : []; });
    /** Benden (by) bu telefona çıkmış olanlar */
    const lettersTo = async (x: Phone, since: number, by: string) => opened((await safeOf(x)).key, since).filter(d => d.f === by.slice(0, 8));
    const wallNow = async () => { const s = await S.readState(); return { items: s.pair.items, olds: s.olds, old: E.oldWalls(s, Date.now()), text: JSON.stringify(s) }; };
    const all = (w: S.Old) => w.items.map(x => `${x.mine ? '>' : '<'}${x.what}`).sort().join();
    const EACH = '<cizim,<cizim,<foto,<gun,<hediye,<kalp,<not,<not,<sarki,';

    let old = await named('Eskionur');
    await me(({ P }) => P.invite());
    await old(async ({ P }, code) => P.join(await P.peek(code!)), await P.codeNow());
    for (const [n, way] of (['davet eden', 'katılan', 'bağlıyken katılan'] as const).entries()) {
      const [mineWord, herWord, lateWord, newName] = [`Eskiben${n}`, `Eskionun${n}`, `Bekleyen${n}`, `Yeni${n}`];
      await rounds(3, me, old);
      await everything(me, mineWord);
      await everything(old, herWord);
      await rounds(3, me, old);
      // İnternetsiz yazılanlar: gönderilemeden bağlantı biter
      const gotMine = traces(mineWord, await old(({ S, depo, dosyalar }) => S.readState().then(s => [s.pair, [...depo], [...dosyalar]])));
      offline = true;
      await everything(me, lateWord);
      await rounds(1, me);
      offline = false;
      const before = await wallNow();
      const waiting = before.items.filter(x => x.state === 'bekliyor').length;
      const oldIds = before.items.map(x => x.id);

      const next = await named(newName);
      if (way !== 'bağlıyken katılan') {
        await old(({ P }) => P.leave());
        await rounds(1, me);
      }
      const cutWall = (await wallNow()).old[0];
      const since = wire.length;
      const [host, guest] = way === 'davet eden' ? [me, next] : [next, me];
      const code = (await host(async ({ P }) => { await P.invite(); return P.codeNow(); }))!;
      if (way === 'davet eden') await next(async ({ P }, code) => P.join(await P.peek(code!)), code);
      else {
        const found = await P.peek(code);
        if (way === 'bağlıyken katılan') {
          // Kurulamazsa hiçbir şey değişmez; sunucu bu arada eski arkadaşa gideni götürür
          broken = ['POST join', 'POST mail', 'GET mail'];
          const why = await fails(P.join(found));
          broken = [];
          const same = await wallNow();
          ok('yeni davet kurulamazsa bağlantı ve duvar yerinde kalır', why.includes('İnternete') && (await pair()).stage === 'bagli' && (await pair()).with!.name === `Yeni${n - 1}` && JSON.stringify(same.items) === JSON.stringify(before.items) && rows('device').length === 3);
          // Eski bağlantı sunucudan da silinir; o an ulaşılamazsa sonraki bakışta
          broken = ['DELETE pair'];
          await P.join(found);
          broken = [];
          ok('yerine geçilen bağlantı o an silinemezse sonraki bakışta silinir', rows('device').length === 4 && (await rounds(1, me), rows('device').length === 2));
        } else await P.join(found);
      }
      const mine = await safeOf(me);
      await rounds(5, me, next, old);
      const now = await wallNow();
      const letters = await lettersTo(next, since, mine.pub);
      const yours = await next(({ S, depo, dosyalar }) => S.readState().then(s => ({ pair: s.pair, olds: s.olds, all: JSON.stringify([...depo, ...dosyalar, s]) })));
      const words = [mineWord, herWord, lateWord];
      ok(`${way}: yeni arkadaşa yalnız boş liste ve oyunu tanıdığı gider`, gotMine.length === 4 && waiting === 9 && letters.map(x => x.t).join() === 'liste,mangala' && JSON.stringify(letters[0].l) === '[]' && letters[1].n === 0 && letters[1].m === '');
      ok(`${way}: eskinin hiçbir izi yeni telefonda ve giden isteklerde yoktur`, words.every(w => !traces(w, yours).length && !traces(w, wire.slice(since)).length) && !oldIds.some(id => yours.all.includes(id) || JSON.stringify([letters, wire.slice(since)]).includes(id)) && yours.pair.stage === 'bagli' && yours.pair.with!.name === 'Burak' && !yours.pair.items.length && !yours.pair.list.length && !yours.pair.walk.yours && !yours.pair.game.n && !yours.olds.length);
      const wall = now.olds[0];
      ok(`${way}: duvar boş başlar, eskisi olduğu gibi okunur`, (await pair()).with!.name === newName && !now.items.length && now.olds.length === n + 1 && wall.with.name === (n ? `Yeni${n - 1}` : 'Eskionur') && wall.items.map(x => x.id).join() === oldIds.join() && all(wall) === `${EACH}${'>cizim,'.repeat(4)}>foto,>foto,>gun,>gun,>hediye,>hediye,>kalp,>kalp,${'>not,'.repeat(4)}>sarki,>sarki` && (way === 'bağlıyken katılan' || JSON.stringify({ ...cutWall, at: 0 }) === JSON.stringify({ ...wall, at: 0 })));
      ok(`${way}: gitmemiş olan gitmedi der, çizimi ve fotoğrafı yerindedir, saklananda anahtar yoktur`, wall.items.filter(x => x.state === 'olmadi').length === 9 && !wall.items.some(x => x.state === 'bekliyor') && (await Promise.all(wall.items.filter(x => x.what === 'cizim').map(x => R.loadSketch(x.id)))).every(Boolean) && (await Promise.all(wall.items.filter(x => x.what === 'foto' || x.what === 'sarki').map(x => R.loadPhoto(x.id)))).every(Boolean) && ![mine.pub, mine.token, mine.key, (await safeOf(next)).token, code, code.slice(8)].some(x => now.text.includes(x)));
      const knows = (x: Phone, code: string) => x(({ P }, code) => P.isKnown(code!), code);
      ok(`${way}: bağlandığı davete yeniden dokunan duvarını görür, başkasınınkine dokunan daveti`, (await knows(host, K.showCode(code))) && (await knows(guest, `${P.SERVER}/d#${K.showCode(code)}`)) && !(await knows(me, K.newCode())) && !(await knows(me, 'bozuk')) && !(await P.codeNow()));
      ok(`${way}: eski telefon bağlantının bittiğini öğrenir, kendi duvarı onda kalır`, rows('device').length === 2 && (await old(({ S, E }) => S.readState().then(s => s.pair.stage === 'yok' && !!s.pair.note === !!E.oldWalls(s, Date.now()).length))));

      // Yenisiyle hayat sürer; eski kimlikle gelen zarf ne eskinin üstüne yazar ne cevap alır
      const [draw] = wall.items.filter(x => x.what === 'cizim');
      const kept = JSON.stringify(await R.loadSketch(draw.id));
      const theirs = await safeOf(next);
      await P.queueItem('not', { text: 'Yeni gün' });
      await next(({ P }) => P.queueItem('not', { text: 'Sana da' }));
      for (const x of [{ t: 'cizim', id: draw.id, s: [{ c: 0, w: 5, p: [1, 1] }] }, { t: 'aldim', ids: oldIds }]) await call('POST', 'mail', { body: K.seal({ ...x, f: theirs.pub.slice(0, 8), me: about }, theirs.key) }, theirs.token);
      await rounds(3, me, next);
      const after = await wallNow();
      const said = await lettersTo(next, since, mine.pub);
      ok(`${way}: yeni duvar kendi başına yürür, eski kimlik kullanılamaz`, after.items.map(x => x.text).join() === 'Yeni gün,Sana da' && after.items[0].state === 'vardi' && JSON.stringify(after.olds) === JSON.stringify(now.olds) && JSON.stringify(await R.loadSketch(draw.id)) === kept && said.map(x => x.t).join() === 'liste,mangala,not,aldim' && JSON.stringify(said[3].ids) === JSON.stringify([after.items[1].id]));
      await S.update(s => ({ ...s, pair: { ...s.pair, items: [] } }));
      await next(async ({ S }) => void (await S.update(s => ({ ...s, pair: { ...s.pair, items: [] } }))));
      old = next;
    }

    // Eski fotoğraf da bir gün durur, gönderdiğin kalır; duvarlar tek tek silinir
    const photos = async () => (await wallNow()).old.map(w => w.items.filter(x => x.what === 'foto').map(x => (x.mine ? '>' : '<')).join('')).join('|');
    const early = await photos();
    const files = dosyalar.size;
    await E.dropPhotos(Date.now() + 25 * 3600000);
    ok('eski duvardaki gelen fotoğraf da bir gün sonra dosyasıyla silinir, gönderdiğin durur', early === '><>|><>|><>' && (await photos()) === '>>|>>|>>' && dosyalar.size === files - 3);
    const [first, second, third] = (await wallNow()).olds;
    await E.dropOld(second.at);
    const rest = (await wallNow()).olds;
    ok('silinen eski duvar dosyalarıyla gider, ötekiler durur', rest.map(w => w.at).join() === [first.at, third.at].join() && !(await R.loadSketch(second.items.find(x => x.what === 'cizim')!.id)) && !!(await R.loadSketch(third.items.find(x => x.what === 'cizim')!.id)) && dosyalar.size === files - 8);

    // Süren bakış varken yerine yenisi kurulur: yoldaki zarf eskinindir, cevabı yeniye gitmez
    {
      const next = await named('Yenison');
      const code = await next(async ({ P }) => { await P.invite(); return P.codeNow(); });
      const found = await P.peek(code!);
      await old(({ P }) => P.queueItem('not', { text: 'Son sözüm' }).then(() => P.syncMail()).then(() => undefined));
      let release = () => {};
      slow = { ask: 'GET mail', until: new Promise<void>(done => { release = done; }) };
      const [since, looking] = [wire.length, P.syncMail()];
      await new Promise(done => setTimeout(done, 5));
      const joining = P.join(found);
      await new Promise(done => setTimeout(done, 20));
      const early = wire.slice(since).some(x => x.url.endsWith('/join'));
      slow = null;
      release();
      const came = await looking;
      await joining;
      await rounds(3, me, next);
      const w = await wallNow();
      const mine = await safeOf(me);
      ok('süren bakış bitmeden bağlantı değişmez: gelen eski duvardadır, yenisine ondan söz edilmez', !early && came.map(x => x.text).join() === 'Son sözüm' && !w.items.length && w.olds[0].items.at(-1)!.text === 'Son sözüm' && (await pair()).with!.name === 'Yenison' && (await lettersTo(next, since, mine.pub)).map(x => x.t).join() === 'liste,mangala');
      await P.leave();
    }

    // Bağlantı değişirken kayda yazılan herhangi bir anda uygulama kapanır ya da o yazma tutmaz. Ardından kullanıcı sayfada ne görüyorsa ona yazar:
    // not, çizim, liste, mangala hamlesi. Adını gördüğüne hepsi gider, başkasına hiçbiri; bağlı değil diyorsa kimseye gitmez. Eskisi yenisine gitmez, duvar yitmez
    /** Yazılanın sözü ve hamlesinin oyunu: daha önce oynananla karışmasın */
    const GAMES = { Sonraki: 7, Nihayet: 8 };
    const ALL = 'not,çizim,liste,mangala';
    const dots = (word: string) => [word.charCodeAt(0) % 900, 777, word.charCodeAt(1) % 900, 777];
    const write = (x: Phone, word: keyof typeof GAMES) =>
      x(async ({ P, S, share }, { word, p, n }) => {
        await P.queueItem('not', { text: word });
        await P.queueItem('cizim', { sketch: [{ c: 1, w: 26, p }] });
        await S.update(share(`${word} işi`));
        await S.update(s => ({ ...s, pair: { ...s.pair, game: { n, first: 0, moves: '2', owed: 'yeni', knows: true, at: 0 } } }));
      }, { word, p: dots(word), n: GAMES[word] });
    /** Bu telefona ulaşanlar */
    const reached = (x: Phone, word: keyof typeof GAMES) =>
      x(({ S, depo }, { word, p, n }) => S.readState().then(({ pair }) => {
        const drawn = pair.items.some(v => v.what === 'cizim' && depo.get(`panom.cizim.${v.id}`)?.includes(p));
        return Object.entries({ not: pair.items.some(v => v.text === word), çizim: drawn, liste: pair.list.some(v => v.text === `${word} işi`), mangala: pair.game.n === n }).filter(v => v[1]).map(v => v[0]).join();
      }), { word, p: JSON.stringify(dots(word)), n: GAMES[word] });
    /** Sayfanın söylediği arkadaş, boşsa bağlı değil. "?": bağlı görünür ama kime olduğunu söyleyemez */
    const page = (x: Phone) => x(({ S }) => S.readState().then(({ pair: { stage, with: who } }) => (stage === 'bagli' ? who?.name ?? '?' : '')));
    for (const way of ['bağlıyken katılan', 'davet eden', 'kesen', 'kesilen'] as const) {
      /** Bağlantı biter: o sırada yazılan kimseye gitmez */
      const ends = way === 'kesen' || way === 'kesilen';
      const [mine, was, next] = [await named('Burak'), await named('Eskionur'), await named('Yenizeynep')];
      await mine(({ P }) => P.invite());
      await was(async ({ P }, code) => P.join(await P.peek(code!)), await mine(({ P }) => P.codeNow()));
      await rounds(3, mine, was);
      await everything(was, 'Eskionun');
      await rounds(2, was, mine);
      offline = true;
      await everything(mine, 'Bekleyen');
      offline = false;
      const old = await safeOf(was);
      let code: string | null = null;
      if (way === 'davet eden') {
        await was(({ P }) => P.leave());
        await rounds(1, mine);
        await mine(({ P }) => P.invite());
        await next(async ({ P }, code) => P.join(await P.peek(code!)), await mine(({ P }) => P.codeNow()));
      } else if (way === 'bağlıyken katılan') code = await next(async ({ P }) => { await P.invite(); return P.codeNow(); });
      else if (way === 'kesilen') await was(({ P }) => P.leave());
      type Saved = { kasa: [string, string][]; depo: [string, string][]; dosyalar: [string, string][] };
      const store = (x: Phone) => x(({ kasa, depo, dosyalar }) => ({ kasa: [...kasa], depo: [...depo], dosyalar: [...dosyalar] }) as Saved);
      const [saved, savedWas, savedNext] = [await store(mine), await store(was), await store(next)];
      const ids = await mine(({ S }) => S.readState().then(s => s.pair.items.map(x => x.id).sort().join()));
      const tables = ['device', 'invite', 'mail'].map(t => [t, rows(t)] as const);
      for (const how of ['kapanınca', 'yazamayınca'] as const) {
        const wrong: string[] = [];
        let at = 0;
        for (let whole = false; !whole; at++) {
          for (const [t, list] of tables) {
            db.exec(`DELETE FROM ${t}`);
            for (const r of list) db.prepare(`INSERT INTO ${t} (${Object.keys(r).join()}) VALUES (${Object.keys(r).map(() => '?').join()})`).run(...(Object.values(r) as string[]));
          }
          const first = turnOn(saved);
          const end = await first.phone(async ({ P, kasa, depo, dosyalar }, { way, how, code, at }) => {
            const found = code ? await P.peek(code) : null;
            const go = (): Promise<unknown> => (found ? P.join(found) : way === 'kesen' ? P.leave() : P.syncMail());
            let [writes, live] = [0, false];
            for (const box of [kasa, depo] as Map<string, string>[]) {
              const [set, drop] = [box.set.bind(box), box.delete.bind(box)];
              const count = () => { const n = writes++; if (!live && (how === 'kapanınca' ? n >= at : n === at)) throw new Error('yazılamadı'); };
              box.set = (k, v) => { count(); return set(k, v); };
              box.delete = k => { count(); return drop(k); };
            }
            const done = await go().then(() => true, () => false);
            const whole = writes <= at;
            // Yazma tutmadıysa uygulama açıktır, kullanıcı aynı düğmeye bir daha basar
            live = how === 'yazamayınca';
            if (live && !done) await go();
            return { whole, saved: { kasa: [...kasa], depo: [...depo], dosyalar: [...dosyalar] } as Saved };
          }, { way, how, code, at });
          whole = end.whole;
          if (how === 'kapanınca') await first.off();
          const [again, theirs, others] = [how === 'kapanınca' ? turnOn(end.saved) : first, turnOn(savedNext), turnOn(savedWas)];
          const both = [again.phone, theirs.phone, others.phone];
          const pages = async () => (await Promise.all(both.map(page))).join();
          const since = wire.length;
          const seen = await page(again.phone);
          // Kural: ad yazıyorsa kasadaki onundur. Davet edende anahtar yoksa ona katıldığı kod durur
          const safe = await again.phone(({ kasa }) => JSON.parse(kasa.get('panom.ikimiz') ?? '{}') as { key?: string; code?: string });
          const own = !seen || (safe.key ? (safe.key === old.key) === (seen === 'Eskionur') : !!safe.code && seen === 'Yenizeynep');
          await write(again.phone, 'Sonraki');
          await rounds(3, ...both);
          const inboxes = async (word: keyof typeof GAMES) => `${await reached(theirs.phone, word)}|${await reached(others.phone, word)}`;
          const wanted = (who: string) => (who === 'Yenizeynep' ? `${ALL}|` : who === 'Eskionur' ? `|${ALL}` : '|');
          const got = await inboxes('Sonraki');
          // Eski arkadaşa, adı görünmüyorsa, boş bir haber bile gitmez
          const toOld = opened(old.key, since).filter(d => d.f !== old.pub.slice(0, 8)).length;
          const held = await again.phone(({ S }) => S.readState().then(s => [s.pair, ...s.olds].flatMap(w => w.items.map(x => x.id))));
          const kept = way === 'kesen' || held.filter(id => ids.includes(id)).sort().join() === ids;
          // Bağlı değilse kendisi davet eder; yarıda kalan bağlantıların öteki ucu da öğrenir
          if (way !== 'kesen' && !(await page(again.phone))) {
            const fresh = await again.phone(async ({ P }) => { await P.invite(); return P.codeNow(); });
            await theirs.phone(async ({ P }, code) => P.join(await P.peek(code!)), fresh);
            await rounds(3, ...both);
          }
          // Bir daha kapanıp açılır: bellekte doğru görünen, kayıtta da doğru olmalı
          const reopened = turnOn(await store(again.phone));
          await again.off();
          both[0] = reopened.phone;
          const [last, count] = [await pages(), rows('device').length];
          const good = way === 'kesen' ? last.startsWith(',') : seen === 'Eskionur' && !ends ? last === 'Eskionur,Burak,Burak' && count === 4 : last === 'Yenizeynep,Burak,' && count === 2;
          await write(reopened.phone, 'Nihayet');
          await rounds(3, ...both);
          const then = await inboxes('Nihayet');
          const yours = await theirs.phone(({ S, depo, dosyalar }) => S.readState().then(s => [s.pair, [...depo], [...dosyalar]]));
          const leak = ['Eskionun', 'Bekleyen', ...(seen === 'Yenizeynep' ? [] : ['Sonraki'])].flatMap(w => traces(w, yours));
          if (!own || got !== wanted(ends ? '' : seen) || (toOld && seen !== 'Eskionur') || !kept || !good || then !== wanted(last.split(',')[0]) || leak.length) wrong.push(`${at}: ${JSON.stringify({ seen, own, got, toOld, kept, last, count, then, leak })}`);
          for (const x of [reopened, theirs, others]) await x.off();
        }
        ok(`${way}, ${at} yazmanın birinde ${how}: yazdığı yalnız adını gördüğüne gider, eskisi yenisine gitmez, duvar yitmez, yeniden bağlanılır ${wrong.join(' ')}`, !wrong.length && at > 2);
      }
      if (way === 'bağlıyken katılan') {
        // 1.10.0'ın ilk kodu anahtarı katılmadan önce yazıyordu: açık daveti varken yarıda kapandıysa kasada yeninin anahtarı, duvarda eskiye yazılıp gitmeyenler durur
        const depo = saved.depo.map(([k, v]) => [k, k === 'panom.state.v1' ? JSON.stringify({ ...JSON.parse(v), pair: { ...JSON.parse(v).pair, stage: 'davet' } }) : v]) as [string, string][];
        const half = turnOn({ ...saved, depo });
        const since = wire.length;
        await rounds(2, half.phone);
        const left = await half.phone(({ S, E }) => S.readState().then(s => ({ stage: s.pair.stage, wall: E.oldWalls(s, Date.now())[0].items.length })));
        ok('eski kayıtta yarım kalmış katılma: hiçbir zarf çıkmaz, duvar okunur kalır', left.stage === 'yok' && left.wall === ids.split(',').length && !wire.slice(since).some(x => x.raw));
        await half.off();
      }
      db.exec('DELETE FROM device; DELETE FROM invite; DELETE FROM mail');
    }
    for (const x of phones) await x.off();
  }

  // ---- Tek başınayken biriken (çiçek, adım, beklenen gün, liste): iki yoldan eşleşince de hiçbiri gitmez; liste ve adım ancak evet denince gider
  {
    const now = Date.now();
    const today = S.dayKey(now);
    const alone = [addErrand('Sürpriz hediye'), addErrand('Süt'), S.addWait({ name: 'Gizli buluşma', day: S.dayKey(now + 9 * 86400000), from: today, place: { name: 'Mudurnu', lat: 40.47, lon: 31.21 } }), setCounting(true), stepped(1000, now), stepped(41000, now), (x: S.State): S.State => ({ ...x, log: { [today]: { is: 3 } }, pair: { ...x.pair, name: 'Burak', city: false } }), C.tendGarden(now)].reduce((x, f) => f(x), S.INITIAL);
    const own = ({ errands, waits, solo, log }: S.State) => JSON.stringify({ errands, waits, solo, log });
    const leaks = (all: unknown) => ['Sürpriz', 'Süt', 'buluşma', 'Mudurnu', 'Ankara', '40000', 'adim', '"is"'].filter(x => JSON.stringify(all).includes(x));
    {
      // Not widget'ında biten iş kendi çiçeğine damladır: çiçek o anda çizilir, damla düşmeyen dördüncüde çizilmez
      await S.update(() => ({ ...S.INITIAL, todos: [1, 2, 3, 4].map(id => ({ id, text: `iş ${id}`, done: false })) }));
      const seen: string[] = [];
      Object.assign(NativeModules.AndroidWidget, { getWidgetInfo: async (name: string) => (['NotlarWidget', 'CicekWidget'].includes(name) ? [{ widgetName: name, widgetId: name.length, width: 339, height: 184 }] : []), drawWidgetById: (config: object) => seen.push(JSON.stringify(config).includes(C.flowerName(today)) ? 'çiçek' : 'not') });
      const drew: string[] = [];
      for (const id of [1, 2, 3, 4]) {
        seen.length = 0;
        await onWidget({ widgetInfo: { widgetName: 'NotlarWidget', widgetId: 12, width: 339, height: 184 } as WidgetInfo, widgetAction: 'WIDGET_CLICK', clickAction: 'TOGGLE', clickActionData: { id }, renderWidget: () => undefined });
        drew.push([...seen].sort().join('+'));
      }
      ok('widget’tan biten iş kendi çiçeğini de o anda sular, damla düşmeyince çizdirmez', drew.join() === 'not+çiçek,not+çiçek,not+çiçek,not' && C.gardenOf(await S.readState(), now).today[0] === 3);
    }
    await S.update(() => alone);
    for (const way of ['davet eden', 'katılan'] as const) {
      const before = await S.readState();
      /** Eşleşirken sunucuya kapalı giden kendini tanıtma */
      let hello: unknown;
      Object.assign(her, K.newKeys(), { token: K.newToken() });
      if (way === 'davet eden') {
        await P.invite();
        const code = (await P.codeNow())!;
        hello = K.open((await call('GET', `invite/${K.placeOf(code)}`)).data.body!, K.keyOf(code));
        her.key = K.shared((hello as { pub: string }).pub, her.sec);
        await call('POST', 'join', { id: K.placeOf(code), token: her.token, body: K.seal({ pub: her.pub, me: about }, K.keyOf(code)) });
      } else {
        const code = K.newCode();
        await call('POST', 'invite', { id: K.placeOf(code), token: her.token, body: K.seal({ pub: her.pub, me: about }, K.keyOf(code)) });
        await P.join(await P.peek(K.showCode(code)));
        const { data } = await call('GET', 'mail', undefined, her.token);
        hello = K.open(data.mail![0].body, K.keyOf(code));
        await call('DELETE', `mail/${data.mail![0].id}`, undefined, her.token);
        her.key = K.shared((hello as { pub: string }).pub, her.sec);
      }
      // Günlerce bakılsa, bu arada yürünse de
      for (let i = 0; i < 5; i++) {
        await S.update(stepped(42000 + i * 1000, now));
        await checkMail();
      }
      const mails = await herMail();
      const after = await S.readState();
      ok(`${way} eşleşince yalnızca adı, peti, boş liste ve oyunu tanıdığı gider`, after.pair.stage === 'bagli' && JSON.stringify(Object.keys(hello as object).sort()) === '["me","pub"]' && JSON.stringify(Object.keys((hello as { me: object }).me).sort()) === '["kind","name","outfit","pet"]' && mails.map(x => x!.t).join() === 'liste,mangala' && JSON.stringify(mails[0]!.l) === '[]' && !leaks([hello, mails]).length && !rows('mail').length);
      ok(`${way} kendi biriktirdiğini yitirmez, widget'lar onu göstermeyi sürdürür`, own({ ...after, solo: { ...after.solo, walk: before.solo.walk } }) === own(before) && after.solo.walk.mine > before.solo.walk.mine && previewOf('OrtakWidget', after, 339, 184).svg.includes('>Listem<') && previewOf('KavusmaWidget', after, 339, 184).svg.includes('Gizli buluşma') && previewOf('YuruyusWidget', after, 339, 184).svg.includes('>Bu ay<') && C.ownFlowers(after)[0].drops === 3 && !C.gardenOf(after, now).grown);

      // Evet dediği tek iş gider, sormadığı kalır; satırın biçimi eski sürümün okuduğudur
      const milk = after.errands.find(x => x.text === 'Süt')!.id;
      await S.update(handOver([milk]));
      await checkMail();
      const [given, ...rest] = await herMail();
      await S.update(setWalking(true));
      await checkMail();
      const told = await herMail();
      const steps = (await S.readState()).solo.walk.mine;
      ok(`${way} evet deyince yalnız sorulan iş ve ayın toplamı gider`, !rest.length && JSON.stringify(given!.l) === JSON.stringify([[milk, 'Süt', 0, 1, 1, 0]]) && !leaks(given).filter(x => x !== 'Süt').length && told.length === 1 && JSON.stringify(Object.keys(told[0]!).sort()) === '["f","m","n","t"]' && told[0]!.n === steps && errandsNow(await S.readState()).map(x => x.text).join() === 'Sürpriz hediye');

      // Bağlantı biter: verdiği iş ve ayı kendinde, onun yazdığı değil
      await herSend({ t: 'liste', l: [['onun', 'Onun işi', 0, 1, 1, 0]] });
      await checkMail();
      if (way === 'davet eden') {
        await call('DELETE', 'pair', undefined, her.token);
        await checkMail();
      } else await P.leave();
      const back = await S.readState();
      ok(`${way === 'davet eden' ? 'karşı taraf' : 'kendisi'} kesince kendi yazdıkları, ayı ve günü yerindedir`, back.pair.stage === 'yok' && errandsNow(back).map(x => x.text).sort().join() === 'Sürpriz hediye,Süt' && back.solo.walk.mine === steps && back.solo.walk.on && back.waits.length === 1 && previewOf('YuruyusWidget', back, 339, 184).svg.includes('>Bu ay<') && C.gardenOf(back, now).grown > 0);
    }
    ok('postane kendi kaydını hiç okumaz', !/\.(solo|errands|waits)\b|handOver|toShare/.test(readFileSync('src/core/posta.ts', 'utf8')));
    await P.clear();
  }

  // Gece temizliği ve davet sınırı
  for (let i = 0; i < 40; i++) await P.invite();
  const standing = await P.codeNow();
  ok('açık davet sınırı; yenisi açılamayınca duran davet yerinde kalır', !!standing && (await fails(P.invite())).includes('dolu') && (await P.codeNow()) === standing);
  db.exec(`UPDATE invite SET until = 1; UPDATE device SET at = 1`);
  await sunucu.scheduled(null, { DB });
  ok('gece kullanılmamış davetler silinir', !rows('invite').length && !rows('device').length);

  // Davet sayfası
  const page = await fetch(`${P.SERVER}/d`);
  const html = await page.text();
  const nonce = page.headers.get('Content-Security-Policy')!.match(/script-src 'nonce-([\w-]+)'/)![1];
  ok('davet sayfası yalnız kendi kodunu çalıştırır', html.includes(`<script nonce="${nonce}">`) && page.headers.get('Content-Security-Policy')!.startsWith("default-src 'none'") && page.headers.get('Referrer-Policy') === 'no-referrer' && html.includes('com.panom.widgets'));
};
if (isMainThread) main().catch(e => {
  console.log('HATA', e);
  process.exitCode = 1;
  // Açık kalan telefonlar süreci ayakta tutmasın
  setTimeout(() => process.exit(), 500);
});
