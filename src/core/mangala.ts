import { KINDS, NAMES, PET_H, PET_W, motionOf, plainOf, type Kind, type Outfit } from './character';
import type { Drawing } from './drawings';
import { Pad, fit, isLow, mid, page, type Live } from './panels';
import { atName, dress, petOf } from './pet';
import { awayOf, dayKey, earn, hiddenIn, owns, setSkin, type Duel, type State } from './store';
import { box, cut, fill, icon, n, text, widthOf } from './svg';
import { themeOf } from './themes';
import { nowOf } from './weather';

/**
 * Mangala: iki sıra altışar kuyu ve iki hazine, taş yerine kurabiye. Kurallar Akıl ve Zekâ Oyunları Federasyonu'nun (2023):
 * 1. Kuyundan aldıklarının birini yerine bırakır, kalanı sağa doğru birer birer dağıtırsın; tek kurabiye yandaki kuyuya geçer. Sonuncusu hazinene düşerse yine oynarsın.
 * 2. Karşının hazinesi atlanır. Sonuncusu karşının bir kuyusunu çift yaparsa oradakilerin hepsi senindir.
 * 3. Sonuncusu kendi boş kuyuna düşer ve karşısı doluysa ikisi de senindir.
 * 4. Bir taraf boşalınca oyun biter, boşalan karşıda kalanları da alır.
 * Tahta: 0-5 benim kuyularım soldan sağa, 6 hazinem, 7-12 onun kuyuları, 13 onun hazinesi. Dağıtırken sayı büyür.
 */
export type Side = 0 | 1;
/** last: son kurabiyenin düştüğü yer, by: son oynayan; oyun yeniyse -1. took: son hamlede kuyulardan kazanılan */
export type Board = { pits: number[]; turn: Side; over: boolean; last: number; by: Side | -1; took: number };
/** first: başlayan, 0 ben. moves: oynanan kuyular sırayla, oynayanın kendi solundan 0-5. Tahta hep bunlardan kurulur */
export type Game = { first: Side; moves: string };
/** Kurabiyelerin yolu: nereden, nereye, kaç tane */
export type Step = [from: number, to: number, count: number];

const storeOf = (who: number) => (who ? 13 : 6);
const sideOf = (pits: number[], who: number) => pits.slice(who * 7, who * 7 + 6);
const FRESH = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];

/** Bir hamle ve kurabiyelerin izlediği yol. Oynanamazsa null */
export function sow(b: Board, pit: number): { board: Board; way: Step[] } | null {
  const [me, from, own, his] = [b.turn, b.turn * 7 + pit, storeOf(b.turn), storeOf(1 - b.turn)];
  if (b.over || !(pit >= 0 && pit < 6) || !b.pits[from]) return null;
  const pits = [...b.pits];
  const way: Step[] = [];
  const carry = (a: number, z: number, count: number) => {
    if (!count) return;
    pits[a] -= count;
    pits[z] += count;
    way.push([a, z, count]);
  };
  let at = from;
  for (let left = pits[from] > 1 ? pits[from] - 1 : 1; left; left--) {
    do at = (at + 1) % 14;
    while (at === his);
    carry(from, at, 1);
  }
  let took = 0;
  const home = Math.floor(at / 7) === me;
  if (at !== own && !home && pits[at] % 2 === 0) carry(at, own, (took = pits[at]));
  else if (at !== own && home && pits[at] === 1 && pits[12 - at]) {
    took = 1 + pits[12 - at];
    carry(at, own, 1);
    carry(12 - at, own, took - 1);
  }
  const empty = [0, 1].find(who => sideOf(pits, who).every(x => !x));
  if (empty !== undefined) sideOf(pits, 1 - empty).forEach((count, i) => carry((1 - empty) * 7 + i, storeOf(empty), count));
  return { board: { pits, turn: at === own ? me : ((1 - me) as Side), over: empty !== undefined, last: at, by: me, took }, way };
}
/** upto: yalnızca ilk şu kadar hamle. Oynanamayacak bir hamle varsa null */
export function boardOf({ first, moves }: Game, upto = moves.length): Board | null {
  let b: Board | null = { pits: FRESH, turn: first, over: false, last: -1, by: -1, took: 0 };
  for (const x of moves.slice(0, upto)) if (!(b = b && (sow(b, Number(x))?.board ?? null))) return null;
  return b;
}
/** Hazinelerin farkı, who önünden */
export const leadOf = ({ pits }: Pick<Board, 'pits'>, who: number) => pits[storeOf(who)] - pits[storeOf(1 - who)];

// ---- Pet
/** deep: kaç hamle ilerisine bakar. slip: bu olasılıkla en iyisini değil, sonrakilerden birini oynar. Sıradan bir oyuncuyu Piksel dörtte üç, Ironing yarı yarıya yener */
const MIND: Record<Kind, { deep: number; slip: number }> = { claude: { deep: 2, slip: 0.2 }, kedi: { deep: 3, slip: 0.12 }, yak: { deep: 2, slip: 0.5 } };
function look(b: Board, me: number, deep: number, low: number, high: number): number {
  if (b.over || !deep) return leadOf(b, me);
  const mine = b.turn === me;
  let best = mine ? -99 : 99;
  for (let i = 0; i < 6 && low < high; i++) {
    const next = sow(b, i);
    if (!next) continue;
    const v = look(next.board, me, deep - 1, low, high);
    if (mine) low = Math.max(low, (best = Math.max(best, v)));
    else high = Math.min(high, (best = Math.min(best, v)));
  }
  return best;
}
/** Sırası gelenin seçtiği kuyu */
export function think(b: Board, kind: Kind, random = Math.random): number {
  const { deep, slip } = MIND[kind];
  const list = [0, 1, 2, 3, 4, 5].flatMap(pit => { const next = sow(b, pit); return next ? [{ pit, v: look(next.board, b.turn, deep - 1, -99, 99) }] : []; }).sort((x, y) => y.v - x.v);
  const good = random() < slip && list.length > 1 ? list.slice(1, 3) : list.filter(x => x.v === list[0].v);
  return good[Math.floor(random() * good.length)].pit;
}

// ---- Süren oyun: petle ve arkadaşınla ayrı ayrı durur
/** Karşında kim var */
export type Foe = State['mangala']['foe'];
/** Kazanana gelen kurabiye; günde bir kez, yem asıl bardak su ve biten işle kazanılsın */
export const PRIZE = 3;
/** Arkadaşınla oynanabilir mi: bağlısınız ve onun Panom'u oyunu tanıdığını söyledi. Eski sürüm zarfı sessizce atar, hamle boşa gitmesin */
export const canMeet = (s: State) => s.pair.stage === 'bagli' && !!s.pair.with && s.pair.game.knows;
/** Ana ekrandaki tahtada karşında olan */
export const foeOf = (s: State): Foe => (canMeet(s) ? s.mangala.foe : 'pet');
/** Süren oyun; kaydı bozuksa baştan. Petle iki oyunda bir başlayan değişir */
export function gameOf(s: State, foe = foeOf(s)): Game & { n: number } {
  const { n: count, first, moves } = foe === 'pet' ? { ...s.mangala, first: (s.mangala.n % 2) as Side } : s.pair.game;
  return { n: count, first, moves: boardOf({ first, moves }) ? moves : '' };
}
export const boardNow = (s: State, foe?: Foe, upto?: number): Board => boardOf(gameOf(s, foe), upto)!;
/** Çizimdeki hâlin damgası: ekranda eskimiş tahtaya dokunmak sayılmaz */
export const stampOf = (s: State, foe = foeOf(s)) => { const g = gameOf(s, foe); return `${foe}-${g.n}-${g.moves.length}`; };
/** Damganın hangi oyuna ait olduğu; eskimişse null */
function openGame(s: State, stamp: string): Foe | null {
  const foe: Foe = stamp.startsWith('arkadas') ? 'arkadas' : 'pet';
  return stamp === stampOf(s, foe) && (foe === 'pet' || canMeet(s)) ? foe : null;
}

/** Karşıda oynayan: arkadaşının peti ya da ötekilerden biri. Rövanştan sonra öteki pet geçer; seninki ve gezideki oynamaz */
export function rivalOf(s: State, now: number, foe = foeOf(s)): { kind: Kind; name: string; outfit: Outfit } {
  const who = s.pair.with;
  if (foe === 'arkadas' && who) return { kind: who.kind, name: who.name, outfit: who.outfit ?? plainOf(who.kind) };
  const { kind: own, trip, gifts } = s.pet;
  const free = KINDS.filter(k => k !== own && !(trip?.kind === k && now < trip.back));
  const kind = free[Math.floor(s.mangala.n / 2) % free.length];
  return { kind, name: NAMES[kind], outfit: dress(kind, id => owns({ kind, gifts }, id), now, nowOf(s.weather, now), false) };
}
/** Senin yanındaki pet; evde değilse yeri boş */
export const mateOf = (s: State, now: number): { kind: Kind; outfit: Outfit } | null => (awayOf(s.pet, now) || hiddenIn(s.pet, now) ? null : { kind: s.pet.kind, outfit: petOf(s, now, {}).outfit });

/** Oyun bu hamleyle kazanıldıysa kurabiyesi gelir */
const paid = (s: State, b: Board, now: number): State => (b.over && leadOf(b, 0) > 0 && s.mangala.day !== dayKey(now) ? earn({ ...s, mangala: { ...s.mangala, day: dayKey(now) } }, PRIZE, 'sevin', now) : s);
/** Sıra petteyken sana gelene ya da oyun bitene kadar oynar */
function answer(s: State, now: number, random: () => number): State {
  let game = gameOf(s, 'pet');
  for (let b = boardOf(game)!; !b.over && b.turn; b = boardOf(game)!) game = { ...game, moves: game.moves + think(b, rivalOf(s, now, 'pet').kind, random) };
  return paid({ ...s, mangala: { ...s.mangala, moves: game.moves, newest: true } }, boardOf(game)!, now);
}
const setDuel = (s: State, part: Partial<Duel>): State => ({ ...s, pair: { ...s.pair, game: { ...s.pair.game, ...part } } });
const touch = (s: State): State => ({ ...s, mangala: { ...s.mangala, newest: true } });
/** Kuyuna dokundun. Petin cevabı da aynı anda yazılır, ekran onu sonra gösterir: yarıda kapanan uygulama sırayı pette bırakmaz */
export const playPit = (pit: number, stamp: string, now = Date.now(), random = Math.random) => (s: State): State => {
  const foe = openGame(s, stamp);
  if (!foe) return s;
  const { n: count, first, moves: was } = gameOf(s, foe);
  const next = boardNow(s, foe).turn ? null : sow(boardNow(s, foe), pit)?.board;
  if (!next) return s;
  const moves = was + pit;
  if (foe === 'pet') return answer({ ...s, mangala: { ...s.mangala, moves } }, now, random);
  // Hamle başına değil sıra başına gider: karşının telefonu bir kez çalar
  return paid(setDuel(touch(s), { n: count || 1, first, moves, owed: next.turn || next.over ? 'yeni' : s.pair.game.owed }), next, now);
};
/** Yeni oyun; süreni de siler. Başlayan her oyunda değişir */
export const newGame = (stamp: string, now = Date.now(), random = Math.random) => (s: State): State => {
  const foe = openGame(s, stamp);
  if (foe === 'pet') return answer({ ...s, mangala: { ...s.mangala, n: s.mangala.n + 1, moves: '' } }, now, random);
  const { n: count, first, owed } = s.pair.game;
  // Biten oyunun sonucu gitmeden yenisi açılmaz: arkadaşın onu hiç görmezdi
  if (!foe || (owed === 'yeni' && boardNow(s, foe).over)) return s;
  return setDuel(touch(s), { n: count + 1, first: (1 - first) as Side, moves: '', owed: first ? 'sessiz' : 'yeni' });
};

// ---- Arkadaşınla: her zarf oyunun tamamını taşır (posta.ts, tellGame), tahta iki telefonda da baştan kurulur, ayrı düşemez
/** En uzun oyun yüz hamleyi bulmaz */
const MOST = 400;
/** Zarfın içi. b: gönderen mi başladı. k: seni tanıyorum; yoksa cevap beklenir. r: cevaptır, cevaba cevap verilmez. Ad, yer ve saat yoktur */
export const packGame = ({ n: count, first, moves, knows, owed }: Duel) => ({ n: count, b: 1 - first, m: moves, ...(knows ? { k: 1 } : {}), ...(owed === 'cevap' ? { r: 1 } : {}) });
/** Karşının Panom'u oyunu tanıyor mu, bir daha sorar. Günde en çok bir kez: eski sürümdeki telefon cevap veremez, sorular posta kutusunda birikmesin */
export const askGame = (s: State, now = Date.now()): State => (canMeet(s) || s.pair.game.owed || now - s.pair.game.at < 24 * 3600000 ? s : setDuel(s, { owed: 'sessiz' }));
/** Karşının hamlesinin haberi: 'yeni' oyun açtı, sayı aldığı kurabiye, kazandin, kaybettin, berabere; null: sıra sana gelmedi, haber yok */
export function tidings(old: Duel, now: Duel): string | null {
  if (old.n === now.n && old.first === now.first && old.moves === now.moves) return null;
  const b = boardOf(now)!;
  const gap = leadOf(b, 0);
  if (b.over) return gap > 0 ? 'kazandin' : gap ? 'kaybettin' : 'berabere';
  return b.turn || !b.by ? null : now.moves ? String(b.took) : 'yeni';
}
/**
 * Karşıdan gelen oyun. Sonraki oyun öncekini, uzun liste kısasını yener; geç ya da ikinci kez gelen bir şey değiştirmez.
 * wins: ikiniz aynı anda başladıysanız kimin oyunu kalsın; iki telefon bunu ters görür, ikisi de aynı oyunu seçer.
 */
export const heardGame = (raw: Record<string, unknown>, wins: boolean, now = Date.now()) => (s: State): State => {
  const { n: count, b, m: moves, k, r } = raw;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0 || count > 1e6 || (b !== 0 && b !== 1) || typeof moves !== 'string' || moves.length > MOST || !/^[0-5]*$/.test(moves) || (!count && moves)) return s;
  const board = boardOf({ first: b, moves });
  if (!board) return s;
  const old = s.pair.game;
  const same = count === old.n && (!count || b === old.first);
  const [longer, shorter] = [same && moves.startsWith(old.moves), same && old.moves.startsWith(moves)];
  const equal = longer && shorter;
  const newer = count !== old.n ? count > old.n : longer !== shorter ? longer : !equal && wins;
  // Onunki eskiyse ya da bizi daha tanımıyorsa bizimki cevap olarak gider
  const reply = !r && (!k || (!equal && !newer));
  if (!newer) {
    const owed = equal ? (reply ? 'cevap' : '') : reply && old.owed !== 'yeni' ? 'cevap' : old.owed;
    return old.knows && owed === old.owed ? s : setDuel(s, { knows: true, owed });
  }
  const next = setDuel(s, { n: count, first: b, moves, knows: true, owed: reply ? 'cevap' : '' });
  // Sıra sana geldiyse ana ekranda tahta açılır; az önce gelip daha bakılmamış fotoğrafın üstüne açılmaz
  const photo = s.pair.items.some(x => !x.mine && x.what === 'foto' && x.at > s.pair.seen && now - x.at < 3600000);
  const mine = { ...next, mangala: { ...next.mangala, foe: 'arkadas' as const, newest: true } };
  return tidings(old, next.pair.game) === null ? next : paid(photo ? mine : turnBoard(true)(mine), board, now);
};
/** Sıra karşıda: hamlen yolda kaybolduysa ikiniz de beklersiniz, o yüzden günde bir kez sessizce yinelenir */
export const waits = (g: Duel, now: number) => g.knows && !!g.n && now - g.at > 24 * 3600000 && (b => !b.over && b.turn === 1)(boardOf(g)!);

/** İkimiz widget'ının mangala görünümü (LOOKS) */
export const BOARD = 2;
const PAIR = 'IkimizWidget';
/** Köşedeki düğme: tahta açılır, kapanınca önceki görünüm döner */
export const turnBoard = (on: boolean) => (s: State): State => {
  const now = s.skins[PAIR]?.look ?? 0;
  if ((now === BOARD) === on) return s;
  return setSkin(PAIR, { look: on ? BOARD : s.mangala.back })(on ? { ...s, mangala: { ...s.mangala, back: now } } : s);
};

// ---- Sözler
type Key = 'sira' | 'aldi' | 'verdi' | 'yine' | 'yendi' | 'yenildi' | 'berabere';
const SAYS: Record<Kind, Record<Key, string[]>> = {
  claude: {
    sira: ['Acele yok çiçeğim, düşün.', 'Kurabiye kokusu geliyor.', 'Saymıyorum, yalnızca bakıyorum.'],
    aldi: ['Hop! Bunlar cebime girdi.', 'Kızma çiçeğim, güzel duruyorlardı.'],
    verdi: ['Kurabiyelerim! Helal olsun.', 'Bunu görmemiştim, güzeldi.'],
    yine: ['Bir daha ben, az kaldı.'],
    yendi: ['Bu kez ben! Rövanş ister misin çiçeğim?'],
    yenildi: ['Kurabiyeler senin çiçeğim, kırıntılar benim.'],
    berabere: ['Yarı yarıya yeriz çiçeğim.'],
  },
  kedi: {
    sira: ['Bekliyorum. Patimi yalıyorum.', 'Seni izliyorum. Baskı yok.', 'Kuyuya oturabilir miyim?'],
    aldi: ['Patim kaydı. Benim artık.', 'Boş bırakmayacaktın.'],
    verdi: ['Bırakmıştım zaten.', 'Not aldım. Unutmam.'],
    yine: ['Bir daha ben. Alış.'],
    yendi: ['Şaşırdın mı? Ben şaşırmadım.'],
    yenildi: ['Hak ettin. Kimseye söyleme.'],
    berabere: ['Olsun. Ben daha az yoruldum.'],
  },
  yak: {
    sira: ['Kuyuları kokluyorum, sen oyna.', 'Yemiyorum! Yalnızca bakıyorum.', 'Boynuzumla sayıyorum: çok!'],
    aldi: ['HEPSİ BENİM! Pardon, kapıldım.', 'ÇITIR! Şey, yani hazineye.'],
    verdi: ['AH! Onu yiyecektim.', 'Kurabiyem gitti! Alkışlıyorum.'],
    yine: ['BİR DAHA BEN! Kaos!'],
    yendi: ['KAZANDIM! Kutlamaya bir ağaca toslayalım!'],
    yenildi: ['Yenildim! Kokusu bile yeter bana.'],
    berabere: ['İKİMİZE DE ALKIŞ! Boynuz tokuşturalım!'],
  },
};
/** title: sıra kimde, line: son hamlede ne oldu, voice: karşıdaki petin sözü; arkadaşın kendi konuşur, onunki boştur */
export function wordsOf(s: State, b: Board, now: number, foe = foeOf(s)): { title: string; line: string; voice: string } {
  const { kind, name } = rivalOf(s, now, foe);
  const gap = leadOf(b, 0);
  const friend = foe === 'arkadas';
  const key: Key = b.over ? (gap > 0 ? 'yenildi' : gap ? 'yendi' : 'berabere') : b.took > 2 ? (b.by ? 'aldi' : 'verdi') : b.by === 1 && b.turn ? 'yine' : 'sira';
  const said = SAYS[kind][key];
  return {
    title: b.over ? (gap > 0 ? 'Kazandın!' : gap ? `${name} kazandı` : 'Berabere') : b.turn ? (friend ? `Sıra ${atName(name)}` : `${name} düşünüyor`) : b.by === 0 ? 'Bir daha oyna' : 'Sıra sende',
    line: b.over ? `${b.pits[6]} – ${b.pits[13]}` : b.took ? (b.by ? `${name} ${b.took} kurabiye aldı` : `${b.took} kurabiye aldın`) : b.by === 0 && !b.turn ? 'Son kurabiyen hazinene düştü' : b.by < 0 ? (b.turn ? 'Bu kez o başlıyor' : friend && !s.pair.game.n ? 'İlk dokunan başlar' : 'Kurabiyelerini hazinene topla') : friend && b.by && !b.turn ? `${name} oynadı` : '',
    voice: friend ? '' : said[(s.mangala.n + b.pits[6] + b.pits[13]) % said.length],
  };
}

/** Pet sayfasında Oyna'nın altında: en son hangi oyun oynandıysa ondan haber */
export function playNote(s: State, now: number): string {
  if (!s.mangala.newest) return s.pet.game.best ? `Rekor ${s.pet.game.best}` : 'İki oyun';
  const b = boardNow(s);
  return b.turn || b.over ? wordsOf(s, b, now).title : 'Sıra sende';
}

// ---- Çizim
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Kuyudaki kurabiyelerin ortadan uzaklığı: içten dışa açılan sarmal, her kuyuda başka yana döner. rx, ry: kuyunun yarıçapları, r: kurabiyenin. Çoğalınca üst üste binerler */
export function spotsIn(at: number, count: number, rx: number, ry: number, r: number): [number, number][] {
  const out = Math.sqrt(Math.max(1, count - 0.5));
  const across = Math.min(r * 1.3, (rx * 0.92 - r) / out);
  // Enine sığmayan boyuna yayılır
  const along = Math.min((r * r * 1.7) / across, (ry * 0.92 - r) / out);
  const list = Array.from({ length: count }, (_, i): [number, number] => { const [a, d] = [i * GOLDEN + at * 1.9, Math.sqrt(i + 0.35)]; return [Math.cos(a) * d * across, Math.sin(a) * d * along]; });
  // Az kurabiyeli sarmal bir yana kaçar: ortası kuyunun ortasına çekilir
  const [mx, my] = [0, 1].map(k => list.reduce((sum, v) => sum + v[k], 0) / Math.max(1, count));
  return list.map(([x, y]) => [x - mx, y - my]);
}
/** Hazinedekiler kavanoz gibi alttan dolar: bir sıra üç, bir sıra iki. Tabanın ortasından ölçülür; high'a sığmayınca sıralar sıkışır */
export function pileIn(count: number, r: number, high = Infinity): [number, number][] {
  const rowOf = (i: number) => Math.floor(i / 5) * 2 + (i % 5 > 2 ? 1 : 0);
  const lift = Math.min(r * 1.62, (high - r * 2) / Math.max(1, rowOf(count - 1)));
  return Array.from({ length: count }, (_, i) => [(i % 5 > 2 ? (i % 5) - 3.5 : (i % 5) - 1) * r * 1.95, -r - rowOf(i) * lift]);
}
const cookie = (x: number, y: number, r: number) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#E2A864" stroke="#7A4A26" stroke-width="${n(r * 0.17)}"/>${[[-0.32, -0.28, 0.2], [0.36, 0.1, 0.22], [-0.14, 0.42, 0.17]].map(([dx, dy, k]) => `<circle cx="${n(x + dx * r)}" cy="${n(y + dy * r)}" r="${n(k * r)}" fill="#5A3420"/>`).join('')}`;
/** Bundan çoğu üst üste biner, sayısı zaten yanında yazar */
const SHOWN = 16;
const heap = (at: number, cx: number, cy: number, rx: number, ry: number, count: number, r: number) => spotsIn(at, Math.min(count, SHOWN), rx, ry, r).map(([x, y]) => cookie(cx + x, cy + y, r)).join('');
/** Karanlık oyuk ve kenarı. lit: son kurabiye buraya düştü, mine: oynayabilirsin */
const hole = (p: Pad, cx: number, cy: number, rx: number, ry: number, lit: boolean, mine = false) => {
  const [color, power, wide] = lit ? [p.t.sun, 1, 2] : mine ? [p.t.accent, 0.8, 1.5] : ['#FFFFFF', 0.17, 1];
  p.put(box(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(rx, ry), '#041013', 'fill-opacity="0.36"'), box(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(rx, ry), 'none', `stroke="${color}" stroke-opacity="${power}" stroke-width="${wide}"`));
};
/** Kurabiyelerin seçilmediği boylarda kuyunun içinde sayısı yazar; kendi sıran kalın */
const tell = (p: Pad, cx: number, cy: number, r: number, count: number, size: number, own: boolean, lit: boolean, mine: boolean) => {
  hole(p, cx, cy, r, r, lit, mine);
  p.put(text(String(count), cx, cy + size * 0.36, size, own && count ? p.t.ink : p.t.soft, { ...mid, bold: own }));
};
/** Ayakta duran pet; ana ekranı baştan çizdirmesin diye tek karedir. y: bastığı yer */
const stand = (p: Pad, { kind, outfit }: { kind: Kind; outfit: Outfit }, happy: boolean, x: number, y: number, h: number) => {
  const w = (h * PET_W) / PET_H;
  p.native('FLIP', x - w / 2, y - h * 0.955, w, h, { every: 60000, frames: motionOf(kind, happy ? 'sevin' : 'dur', outfit).frames.slice(0, 1) });
};
const SHUT = { action: 'BOARD', data: { on: false }, label: 'Son geleni göster' };

/** Mangala tahtası. Dört sütun genişte oynanır, darda sıra ve sayılar durur. live.pair.upto: hamlelerin yalnızca başı, gerisi birazdan */
export function boardPanel(s: State, W: number, H: number, now: number, live: Live): Drawing {
  const upto = live.pair?.upto;
  const foe = foeOf(s);
  const b = boardNow(s, foe, upto);
  // Az önce dokunulduysa daha yoldadır; sonra da gitmediyse internet yoktur
  const stuck = foe === 'arkadas' && s.pair.game.owed === 'yeni' && upto == null;
  const { title, voice, ...words } = wordsOf(s, b, now, foe);
  const line = stuck ? 'İnternet gelince gidecek' : words.line;
  const again = { action: 'NEW_BOARD', data: { stamp: stampOf(s, foe) }, label: 'Yeni oyun' };
  const open = page(`panom://oyun?kim=${foe}`, 'Oyunu aç');
  const rival = rivalOf(s, now, foe);
  const mate = mateOf(s, now);
  const later = upto != null && upto < gameOf(s, foe).moves.length;
  const mine = !b.turn && !b.over && !later;
  const label = `Mangala. ${title}. Sen ${b.pits[6]}, ${rival.name} ${b.pits[13]}`;
  const ask = (i: number) => ({ action: 'PIT', data: { at: i, stamp: stampOf(s, foe) }, label: `${i + 1}. kuyu, ${b.pits[i]} kurabiye. Dağıt` });
  /** Dar yerde rakibin adı sığmaz */
  const brief = b.turn && !b.over ? 'Sıra onda' : title;
  const color = (t: Pad['t']) => (mine || (b.over && leadOf(b, 0) > 0) ? t.accent : b.over ? t.ink : t.soft);

  if (W < 280) {
    const small = H < 120;
    const p = new Pad(themeOf(s.theme), W, H, small ? 104 : 150, small ? 84 : 168, 1.7);
    const { t } = p;
    p.tap(0, 0, p.w, p.h, { ...open, label: `${label}. Oyunu aç` });
    const room = p.w - (small ? 20 : 56);
    const size = fit(brief, room, small ? 14 : 16.5, 9.5);
    p.put(text(cut(brief, room, size, true), small ? p.w / 2 : 14, small ? 27 : 29, size, color(t), { bold: true, ...(small ? mid : {}) }));
    const score = small || b.over ? 30 : 28 / p.k;
    const [a, z] = [String(b.pits[6]), String(b.pits[13])];
    /** Uzun boyda petler sıraların üstünde ve altında, hazineleri yanlarında */
    const step = (p.w - 14) / 6;
    const r = step * 0.46;
    const rows = 4 * r + 8;
    const tall = Math.min(96, (p.h - 56 - rows - 40) / 2);
    const high = !small && !b.over && tall > 47;
    if (!small) {
      const free = p.h - 44 - score - 26;
      if (b.over) {
        // Kazanan ortada sevinir, berabereyse ikisi birden
        const gap = leadOf(b, 0);
        const cast = [gap >= 0 ? mate : null, gap <= 0 ? rival : null].filter(x => !!x);
        const h = Math.min(free + 6, (p.w * 0.9) / cast.length, 130);
        cast.forEach((x, i) => stand(p, x, true, p.w / 2 + (i - (cast.length - 1) / 2) * h * 0.8, 44 + (free + h) / 2, h));
      } else {
        const cy = high ? (44 + p.h - 12) / 2 : 44 + free / 2 + 4;
        const size = p.read(12);
        for (let i = 0; i < 6; i++) for (const [at, y] of [[12 - i, cy - r - 4], [i, cy + r + 4]]) tell(p, 7 + (i + 0.5) * step, y, r, b.pits[at], size, at < 6, at === b.last, mine && at < 6 && !!b.pits[at]);
        if (high) {
          for (const [who, count, foot, ink] of [[rival, z, cy - rows / 2 - 10, t.soft], [mate, a, cy + rows / 2 + 10 + tall, t.ink]] as const) {
            if (who) stand(p, who, false, p.w * 0.36, foot, tall);
            p.put(text(count, p.w * (who ? 0.75 : 0.5), foot - tall / 2 + 13, 36, ink, { ...mid, bold: true }));
          }
        }
      }
      p.round('swap', p.w - 23, 23, 12, false, SHUT);
    }
    if (high) return p.done();
    const y = small ? p.h - 20 : p.h - 21;
    // Üçü birlikte ortalanır: iki haneli sayı yanındakini kaydırmasın
    const [wa, gap] = [widthOf(a, score, true), score * 0.68];
    const x = (p.w - wa - gap - widthOf(z, score, true)) / 2;
    p.put(text(a, x, y, score, t.ink, { bold: true }), text('–', x + wa + gap / 2, y - score * 0.06, score * 0.62, t.soft, mid), text(z, x + wa + gap, y, score, t.soft, { bold: true }));
    return p.done();
  }

  const flat = isLow(W, H);
  const p = new Pad(themeOf(s.theme), W, H, 330, flat ? 104 : 168, 1.7);
  const { t } = p;
  // Oynanan yarıda boş kuyuya dokunmak uygulamayı açmasın
  p.tap(0, 0, p.w, mine || later ? p.h / 2 : p.h, { ...open, label: `${label}. Oyunu aç` });
  /** Kuyuların sütunları; dokunma alanı alttaki yarının tamamıdır */
  const [left, right] = flat ? [108, 10] : [58, 58];
  const step = (p.w - left - right) / 6;
  const x = (i: number) => left + (i + 0.5) * step;
  const taps = () => {
    // Köşedeki düğme son sütunun üstündedir
    if (mine) for (let i = 0; i < 6; i++) if (b.pits[i]) p.tap(left + i * step, p.h / 2 + (i > 4 && !flat ? 15 : 0), step, p.h / 2 - (i > 4 && !flat ? 15 : 0), ask(i));
  };

  if (flat) {
    const room = left - 22;
    const size = fit(brief, room, 15.5, 10);
    const [a, z] = [String(b.pits[6]), String(b.pits[13])];
    p.put(text(cut(brief, room, size, true), 14, 28, size, color(t), { bold: true }), text(a, 14, 58, 26, t.ink, { bold: true }), text(`– ${z}`, 14 + widthOf(a, 26, true) + 6, 58, 26, t.soft, { bold: true }));
    p.round('swap', 26, p.h - 21, 11.5, false, SHUT);
    if (b.over && stuck) p.put(text(cut(line, p.w - left - right, 14), (left + p.w - right) / 2, p.h / 2 + 5, 14, t.soft, mid));
    else if (b.over) p.pill('Yeni oyun', left + 34, p.h / 2 - 19, p.w - left - right - 68, 38, again);
    else {
      const [r, top, low] = [Math.min(step * 0.45, 17), p.h * 0.25, p.h * 0.69];
      for (let i = 0; i < 6; i++) {
        tell(p, x(i), top, r * 0.82, b.pits[12 - i], 13.5, false, 12 - i === b.last, false);
        tell(p, x(i), low, r, b.pits[i], 17.5, true, i === b.last, mine && !!b.pits[i]);
      }
      taps();
    }
    return p.done();
  }

  // Hazineler, üstlerinde petler
  for (const [cx, at, who, won] of [[30, 13, rival, leadOf(b, 1) > 0], [p.w - 30, 6, mate, leadOf(b, 0) > 0]] as const) {
    const tall = Math.min(62, p.h * 0.36);
    hole(p, cx, p.h / 2, 21, p.h / 2 - 13, b.over ? won : at === b.last);
    const high = p.h - 44 - (18 + tall);
    const r = 5.3;
    p.put(pileIn(Math.min(b.pits[at], Math.floor((high / r - 0.4) / 1.62) * 2.5), r).map(([dx, dy]) => cookie(cx + dx, p.h - 44 + dy, r)).join(''), text(String(b.pits[at]), cx, p.h - 24, 20, at === 6 ? t.ink : t.soft, { ...mid, bold: true }));
    if (who) stand(p, who, b.over && won, cx, 17 + tall, tall);
  }
  const cx = p.w / 2;
  const room = p.w - left - right - 8;
  if (b.over) {
    const said = fill(voice || line, room - 6, 42, voice ? 15 : 18, 11);
    const y = p.h / 2 - (said.lines.length * said.size * 1.24) / 2;
    p.put(text(cut(title, room, fit(title, room, 25, 15), true), cx, y - 18, fit(title, room, 25, 15), color(t), { ...mid, bold: true }));
    said.lines.forEach((l, i) => p.put(text(l, cx, y + i * said.size * 1.24 + 5, said.size, t.soft, mid)));
    if (!stuck) p.pill('Yeni oyun', cx - 62, y + said.lines.length * said.size * 1.24 + 6, 124, 36, again);
  } else {
    const high = Math.min(step * 1.05, (p.h - 46 - 52) / 4);
    const wide = Math.min(step * 0.455, high);
    const [top, low] = [26 + high, p.h - 26 - high];
    for (let i = 0; i < 6; i++) {
      for (const [at, cy] of [[12 - i, top], [i, low]]) {
        hole(p, x(i), cy, wide, high, at === b.last, mine && at < 6 && !!b.pits[at]);
        p.put(heap(at, x(i), cy, wide, high, b.pits[at], wide * 0.36));
      }
      p.put(text(String(b.pits[12 - i]), x(i), top - high - 7, p.read(12.5), t.soft, mid), text(String(b.pits[i]), x(i), low + high + 16, 14, t.ink, { ...mid, bold: true }));
    }
    taps();
    // Büyük kazançta karşıdaki kendisi konuşur
    const said = !line || (voice && b.took > 2 && b.by === 1) ? voice : line;
    const space = room - 44;
    /** Uzun boyda sıralar arasında yer çoktur, yazı büyür */
    const k = Math.max(1, Math.min(1.5, (low - top - high * 2) / 90));
    const head = widthOf(title, 12, true) > space ? brief : title;
    const [big, thin] = [fit(head, space, 16.5 * k, 12), Math.min(13 * k, fit(said, space, 13 * k, 10) * 1.06)];
    p.put(text(cut(head, space, big, true), cx, p.h / 2 + (said ? -2 : 5), big, color(t), { ...mid, bold: true }), text(cut(said, space, thin), cx, p.h / 2 + 1.5 + thin, thin, t.soft, mid));
  }
  p.round('swap', p.w - right - 15, b.over ? 24 : p.h / 2 - 1, 11.5, false, SHUT);
  return p.done();
}
