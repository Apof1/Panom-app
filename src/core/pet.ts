import { PET_H, PET_W, motionOf, plainOf, type Kind, type Motion, type Outfit, type Pose } from './character';
import { motionFor, sideOf, walkFor } from './poz';
import { festOf } from './fisek';
import { meteorNight } from './goktasi';
import { backAt, drawCourier, drawTrip, tripNews } from './gezi';
import { snowJoy } from './kar';
import { letterOf } from './mektup';
import { CLOSE, THINGS, hasRoom, roomOf, thingsOf } from './oda';
import { Pad, isWide, upcoming, type Live } from './panels';
import { nextStep } from './konu';
import { nameOf } from './ders';
import { begun, todayTodos } from './plan';
import { drawDream, type Dream } from './ruya';
import { fallOf, horizon, rnd, sentence } from './scenes';
import { moonAngle } from './sky';
import type { Drawing } from './drawings';
import { HIDE_UNTIL, SLOT, awayOf, canTreat, dayKey, guestOf, hiddenIn, owns, type Guest, type Mood, type State, type Touch } from './store';
import { box, cut, fill, n, text } from './svg';
import { themeOf } from './themes';
import { STAY, tripOf } from './trips';
import { clockAt, nowOf } from './weather';

/** Su içmek, yemek, okşanmak: bu kadar sürer, sonra olağan hâline döner */
export const ACT_MS = 60000;
const acting = ({ act }: State['pet'], now: number) => !!act && now >= act.at && now - act.at < ACT_MS;
/** Günde bu kadar kurabiye yer, fazlasında tok olduğunu söyler */
export const FULL = 5;

const LEVELS: [number, string][] = [[0, 'Yeni tanıştınız'], [3, 'Arkadaşsınız'], [7, 'Yakın arkadaşsınız'], [14, 'Can dostusunuz'], [30, 'Ayrılmazsınız']];
/** Kaç gün bakıldığına göre yakınlık ve sıradakine kalan gün */
export const levelOf = (days: number) => {
  const i = LEVELS.findLastIndex(([d]) => days >= d);
  return { name: LEVELS[i][1], left: i + 1 < LEVELS.length ? LEVELS[i + 1][0] - days : 0 };
};

/** Pet o an ne giyer: özel gün, saat, hava, haftanın günü. İstediği dolabında yoksa sıradakine bakar */
export function dress(kind: Kind, has: (id: Outfit) => boolean, now: number, here: { temp: number; code: number } | undefined, party: boolean): Outfit {
  const d = new Date(now);
  const [hour, week, day] = [d.getHours(), d.getDay(), d.getDate()];
  const falls = here ? fallOf(here.code) : '';
  const evening = hour >= 18;
  const spooky = d.getMonth() === 9 && day >= 25;
  const full = evening && Math.abs(moonAngle(now) - 180) < 8;
  const cold = falls === 'Kar' || (!!here && here.temp <= 3);
  const weekend = week === 0 || week === 6;
  const wishes: Record<Kind, [boolean, Outfit][]> = {
    claude: [
      [party, 'aksam'], [hour >= 22 || hour < 8, 'pijama'], [spooky, 'cadi'], [full, 'uzay'], [day === 1, 'kimono'], [evening && (week === 5 || week === 6), 'aksam'], [cold, 'kis'], [!!falls && hour >= 17, 'siber'],
      [!!here && here.temp >= 26, day % 2 ? 'sorf' : 'yaz'], [!!here && here.temp >= 26, 'yaz'], [weekend && !falls && (!here || here.temp >= 10), 'macera'], [!!here && here.temp <= 10 && day % 2 === 1, 'ankara'], [day % 2 === 1, 'topuz'],
    ],
    kedi: [[party, 'pelerin'], [spooky, 'cadi'], [full, 'uzay'], [cold || (!!here && here.temp <= 7), 'atki'], [!!here && here.temp >= 24, 'denizci'], [week === 0, 'pelerin'], [day % 3 === 1, 'gozluk'], [day % 7 === 2, 'denizci']],
    yak: [[party, 'tac'], [full, 'uzay'], [cold || (!!here && here.temp <= 7), 'dagci'], [!!here && here.temp >= 24, 'plaj'], [hour < 11 && weekend, 'simitci'], [d.getMonth() >= 2 && d.getMonth() <= 4, 'tac'], [day % 3 === 1, 'profesor'], [day % 7 === 2, 'simitci']],
  };
  return wishes[kind].find(([on, id]) => on && has(id))?.[1] ?? plainOf(kind);
}

type Key = Touch | Mood | 'geldi' | 'buldun' | 'ciktim' | 'dolas' | 'kart' | 'soru' | 'uyu' | 'ye' | 'ic' | 'sevin' | 'sevgi' | 'oku' | 'mola' | 'ac' | 'mektup' | 'hafta' | 'pil' | 'gok' | 'gelir' | 'kar' | 'selam';
/** Petlerin lafları, hâllerine göre */
const SAYS: Record<Kind, Record<Key, string[]>> = {
  claude: {
    bas: ['Saçım bozuldu ama değdi.', 'Bir daha okşa, sayıyorum.'],
    gozluk: ['Gözlüğümde parmak izi var artık. Hatıra.', 'Hop! Görmüyorum… şaka, görüyorum.'],
    karin: ['Hihi, gıdıklanıyorum!', 'Dur, kurabiyeler sallanıyor!'],
    ayak: ['Ayağıma bastın! O zaman dans.', 'Botlarım yeni, dikkat.'],
    saril: ['Sarıldım. Bırakmıyorum.', 'Oh be. Buna ihtiyacım varmış.'],
    iyi: ['Yaşasın! Bugünü bir kenara yazdım.'],
    orta: ['Olsun, düz günler de lazım.'],
    kotu: ['Gel buraya. Bugün bitti, yanındayım.'],
    kart: ['Döndüm! Çantamda sana bir şey var.'],
    geldi: ['Çağırdın mı? Koşa koşa geldim.'],
    buldun: ['Hihi, buldun beni! İki kurabiye senin.', 'Gözlüğüm parladı, değil mi? İki kurabiye senin!'],
    ciktim: ['Bugün fazla iyi saklanmışım! Yarın yine oynar mıyız çiçeğim?'],
    dolas: ['Tepelerde hava alıyorum çiçeğim.', 'Ufka doğru yürüyorum, el salla.'],
    soru: ['Bugün nasıldın? Anlat bana.'],
    uyu: ['Zzz… bir elmas daha…'],
    ye: ['Kurabiye mi? Tamamdır çiçeğim, hallederim!', 'Mmm. Bunun tarifini alabilir miyim?'],
    ic: ['Ben de içtim, şerefe!', 'Su gibi aziz ol çiçeğim.'],
    sevin: ['Hallettin! Gördüm, inkâr etme.', 'Bir tane daha bitti, helal olsun!'],
    sevgi: ['Hihi, gözlüğüm kaydı!', 'Ben de seni çiçeğim.'],
    oku: ['Sen çalış, ben sessizce okuyorum.'],
    mola: ['Mola! Kalk bir gerin, su iç.'],
    ac: ['Karnım guruldadı. Senin miydi, benim mi?'],
    mektup: ['Kapsülün açıldı! Geçmişten mektup var.'],
    hafta: ['Haftanı yazdım, mektup Panom’da seni bekliyor.'],
    pil: ['Şarj az çiçeğim, beni prize yaklaştır.'],
    gok: ['Gökten yıldız yağıyor! Dilek tuttum, söylemem.', 'Battaniyemi aldım, göktaşı sayıyorum. Sen de gel çiçeğim.'],
    gelir: ['Kar geliyor! Eldivenlerimi üç kere giyip çıkardım.', 'Pencereden ayrılmıyorum. İlk taneyi ben göreceğim!'],
    kar: ['KAR! KAR! Burnuma bir tane kondu!', 'Kardan adam yapalım! Gözlüğümü ona ödünç veririm.', 'Karda döne döne başım döndü çiçeğim, çok güzel!'],
    selam: ['Buradayım çiçeğim. Ne yapıyoruz?', 'Dur dur, önce bir bakayım.', 'Bugün ne inşa ediyoruz?'],
  },
  kedi: {
    bas: ['Kulağın arkası. Evet, orası.'],
    gozluk: ['Burnuma dokundun. Not aldım.'],
    karin: ['Karın tuzaktı. Yine de sevdim.'],
    ayak: ['Patiye dokunulmaz. Dans edilir.'],
    saril: ['Beş saniye. Sonra gidiyorum. Tamam, on.'],
    iyi: ['İyi. Benim sayemde.'],
    orta: ['Uyu. Ben hep öyle çözüyorum.'],
    kotu: ['Kucağına oturdum. Kalkmak yok.'],
    kart: ['Döndüm. Kapıyı geç açtın.'],
    geldi: ['Çağırdığın için değil. Zaten geliyordum.'],
    buldun: ['Kulağım ele verdi, değil mi? İki kurabiye senin.'],
    ciktim: ['Saklanmak bende yetenek. Yarın kulağımı açıkta bırakırım.'],
    dolas: ['Tepeleri denetliyorum. Minderime oturma.'],
    soru: ['Günün nasıldı? Dinliyor gibi yapacağım.'],
    uyu: ['Mırrr…'],
    ye: ['Kabul edilebilir.'],
    ic: ['Bardağı masadan itebilir miyim?'],
    sevin: ['Fena değilsin, insan.'],
    sevgi: ['Mırrr. Üç kere, dördüncüde ısırırım.'],
    oku: ['Klavyene yatmıyorum. Şimdilik.'],
    mola: ['Mola. Yani benimle ilgilenme vakti.'],
    ac: ['Mama kabı boş. Dünyanın sonu bu.'],
    mektup: ['Sana bir şey getirdim. Fare değil.'],
    hafta: ['Haftanı yazdım. Mektup Panom’da. Oku.'],
    pil: ['Pil bitiyor. Işık sönerse ben görürüm, sen düşün.'],
    gok: ['Göktaşı avındayım. Kımıldama.', 'Bir yıldız düştü. Ben itmedim.'],
    gelir: ['Gökte beyaz bir şey pişiyor. Bekliyorum.'],
    kar: ['Beyaz şey yağıyor. Hepsine pati attım.', 'Koşuyorum çünkü kar. Soru sorma.'],
    selam: ['Miyav.', 'Pencereye bakıyorum. Önemli.'],
  },
  yak: {
    bas: ['Yıldızıma dikkat, düşer.'],
    gozluk: ['Gözlerim zaten ayrı yere bakıyordu.'],
    karin: ['GIDIKLANIYORUM! Kaçın!'],
    ayak: ['Toynağıma bastın. Ben de sana. Ödeştik.'],
    saril: ['Yün banyosu! Tüy toplarsın.'],
    iyi: ['HARİKA! Bir yere toslayıp kutlayalım.'],
    orta: ['Orta iyidir. Çimen de orta boy.'],
    kotu: ['Yaslan bana. Yünüm kalın, taşırım.'],
    kart: ['Döndüm! Kartpostalın köşesi bende kaldı.'],
    geldi: ['GELDİM! Yolda bir ağaca tosladım, iyi o.'],
    buldun: ['BULDUN! Boynuz saklanmıyor ki. İki kurabiye senin!'],
    ciktim: ['Boynuzlarımla nasıl saklandım, ben de şaştım! Yarın yine!'],
    dolas: ['Tepede çimen tadıyorum.', 'Tepedeyim. Kitabı ben yemedim.'],
    soru: ['Günün nasıldı? Bana her şeyi anlat, unutuyorum zaten.'],
    uyu: ['Hırrr… çimen…'],
    ye: ['ÇITIR! Bir de paketini versene.'],
    ic: ['Lıkır lıkır. Kovası yok mu?'],
    sevin: ['KAOS! Yani, tebrikler!'],
    sevgi: ['Yünüm dolandı ama değdi.'],
    oku: ['Okuyorum. Harfler lezzetli duruyor.'],
    mola: ['Mola! Koşup bir yere toslayalım mı?'],
    ac: ['Koltuğu yemeden bana bir şey ver.'],
    mektup: ['Mektup geldi. Köşesini az yedim.'],
    hafta: ['Haftanı yazdım! Mektup Panom’da, mürekkebi tattım.'],
    pil: ['Pil az. Ben de az. Uyusak mı?'],
    gok: ['GÖKTEN TAŞ YAĞIYOR! Boynuzumla yakalarım.', 'Dilek tuttum: çimen. Bol çimen.'],
    gelir: ['KAR GELİYOR! Yünümü kabarttım, hazırım!'],
    kar: ['KAAAR! Memleketim yağıyor!', 'Boynuzumda kar topu var. Kimse kıpırdamasın.'],
    selam: ['Bilgelik 1, kaos 65. Hazırım.', 'Boynuzuma dikkat.'],
  },
};

/** Bu telefonda misafir kalan petin söyledikleri */
const VISITS: Record<Kind, string[]> = {
  claude: ['Bu gece sizdeyim çiçeğim. Yastık var mı?', 'Seninki uyuyunca kurabiyelere bakacağım.', 'Ev sahibi çok tatlı, söylesene ona.'],
  kedi: ['Minderine oturdum. Artık benim.', 'Misafir önce yer. Kural bu.', 'Evi denetledim. Kalabilirim.'],
  yak: ['MİSAFİR GELDİ! Çimen ikram eder misin?', 'Kapıdan sığdım! İlk kez!', 'Halı lezzetli duruyor.'],
};
/** Ekin uyacağı son sesli; ends: ad sesliyle biter, araya harf girer */
const soundOf = (name: string) => {
  const low = name.toLocaleLowerCase('tr');
  const last = low.match(/[aeıioöuü]/g)?.pop() ?? 'e';
  // Sonu ince okunanlar: "Kemal’in", "Hilal’e", "Resul’ün"
  const soft = /(kemal|cemal|celal|bilal|hilal|iclal|nihal|zuhal|meral|ikbal|hayal|resul)$/.test(low);
  return { last: soft ? (last === 'u' ? 'ü' : 'e') : last, ends: /[aeıioöuü]$/.test(low), low };
};
/** "Zeynep’te", "Ayşe’de", "Nur’da" */
export function atName(name: string): string {
  const { last, low } = soundOf(name);
  return `${name}’${/[fstkçşhp]$/.test(low) ? 't' : 'd'}${'aıou'.includes(last) ? 'a' : 'e'}`;
}
/** "Antalya’ya", "İzmir’e": adın yönelme hâli */
export function toName(name: string): string {
  const { last, ends } = soundOf(name);
  return `${name}’${ends ? 'y' : ''}${'aıou'.includes(last) ? 'a' : 'e'}`;
}
/** "Zeynep’in", "Ayşe’nin": adın iyelik hâli */
export function ofName(name: string): string {
  const { last, ends } = soundOf(name);
  const v = 'aı'.includes(last) ? 'ı' : 'ou'.includes(last) ? 'u' : 'öü'.includes(last) ? 'ü' : 'i';
  return `${name}’${ends ? 'n' : ''}${v}n`;
}

/** Göktaşı gecesi: karanlıkta, gök kapalı değilken pet göğe bakar */
const gazes = (s: State, now: number) => now >= (meteorNight(s.place, now)?.dusk ?? Infinity) && (nowOf(s.weather, now)?.code ?? 9) < 3;
/** Bu gece uyku yok: fişek ya da göktaşı var */
export const staysUp = (s: State, now: number) => !!festOf(s, now) || gazes(s, now);

/** Petin o anki hâli: ne yaptığı, ne dediği, ne giydiği. stays: evde işi var, tepelere çıkmaz */
export function petOf(s: State, now: number, live: Live): { pose: Pose; say: string; outfit: Outfit; stays: boolean } {
  const p = s.pet;
  const hour = new Date(now).getHours();
  const today = dayKey(now);
  const slot = Math.floor(now / 900000);
  const said = (key: Key, i = slot) => SAYS[p.kind][key][i % SAYS[p.kind][key].length];
  const { weather } = s;
  const here = nowOf(weather, now);
  const falls = here ? fallOf(here.code) : '';
  const night = hour >= 23 || hour < 7;
  const party = upcoming(s, now).find(c => c.left === 0);
  const fest = festOf(s, now);
  // Yılbaşı gecesi gece kıyafeti dolabında olmasa da giyilir
  const be = (pose: Pose, say: string) => ({ pose, say, outfit: p.outfit || dress(p.kind, id => !!fest?.year || owns(p, id), now, here, !!party || !!fest), stays: night || !!party || !!fest || ['uyu', 'oku', 'ac', 'mektup', 'yorgun'].includes(pose) });

  const trip = awayOf(p, now);
  const to = trip && tripOf(trip.id);
  if (trip?.id === STAY) return be('gezi', `${ofName(s.pair.with?.name ?? 'Arkadaşın')} yanındayım, ${clockAt(trip.back)} dönerim.`);
  if (trip) return be('gezi', `${to ? `${tripNews(trip, to, now)}. ` : ''}${backAt(trip.back, now)}.`);
  if (hiddenIn(p, now)) return be('gezi', 'Saklandım, bul beni.');
  const run = s.pair.flight;
  if (run && now >= run.from && now < run.back) return be('mektup', 'Zarfı götürüyorum, hemen dönerim.');
  if (p.act && acting(p, now)) return be(p.act.what, said(p.act.say ?? (p.act.what as Key), Math.floor(p.act.at / 1000)));
  if (s.focus.phase !== 'idle' && s.focus.end > now) return s.focus.phase === 'work' ? be('oku', said('oku')) : be('ic', said('mola'));
  if (s.capsules.some(c => c.date === today)) return be('mektup', said('mektup'));
  // Yılda birkaç gece: mektubun kendi kartı ve haberi var, sabaha kadar bekler
  if (gazes(s, now)) return be('dur', said('gok'));
  if (letterOf(s, now)) return be('mektup', said('hafta'));
  if ((p.trip && p.trip.kind === p.kind) || p.album.some(c => !c.seen && c.id.startsWith(p.kind))) return be('mektup', said('kart'));
  // Misafirlikten dönünce sabah boyunca anlatır
  if (s.pair.story && now - s.pair.story.at < 3 * 3600000) return be('sevgi', s.pair.story.text);
  if (run && now - run.back < 15 * 60000 && s.pair.with) return be('sevgi', s.pair.items.findLast(x => x.mine && x.what !== 'kalp')?.state === 'vardi' ? `${s.pair.with.name} zarfını aldı.` : 'Zarfı bıraktım, henüz açmamış.');
  // Fişek gecesi uyumaz, kutlar
  if (fest) return be('sevin', !fest.year ? `Bugün ${fest.name}!` : new Date(now).getMonth() ? `Bu gece uyumak yok, ${fest.year} geliyor!` : `Hoş geldin ${fest.year}!`);
  if (night) return be('uyu', said('uyu'));
  const joy = snowJoy(s, now);
  if (joy) return be('sevin', said(joy));
  if (live.battery && live.battery.level <= 15 && !live.battery.charging) return be('yorgun', said('pil'));
  if (live.media?.playing) return be('dans', `♪ ${live.media.title}`);
  if (party) return be('sevin', `Bugün ${party.name}!`);
  // Bulunmadıysa akşam gönlünü alır
  if (p.hide.how === 'cikti' && p.hide.day === today && hour < HIDE_UNTIL + 2) return be('sevgi', said('ciktim'));
  if (falls) return be('semsiye', sentence(weather, now));
  if (hour >= 11 && p.ate.day !== today) return be('ac', said('ac'));
  const todo = todayTodos(s, now).find(t => !t.done && !begun(t, now));
  const job = todo && nameOf(todo.text)[0];
  const next = todo?.time ? job : (nextStep(s, now)?.step.text ?? job);
  const news = [hour >= 19 && !p.moods[today] ? said('soru') : said('selam'), weather ? sentence(weather, now) : '', next ? `Sırada: ${next}` : ''].filter(Boolean);
  // Arada odasındaki eşyalardan söz eder, her seferinde bir başkasından
  const things = thingsOf(p);
  const turn = slot % (news.length + (things.length ? 1 : 0));
  return be('dur', news[turn] ?? THINGS[things[Math.floor(slot / (news.length + 1)) % things.length].id].say);
}

/** Ufuk'un tepelerine çıktıysa ne zamandan ne zamana kadar. Pet aynı anda tek yerdedir: çıkınca kendi widget'ında köşesi kalır */
export function outing(s: State, now: number, live: Live): { from: number; back: number } | null {
  const p = s.pet;
  // Deniz görünümünde tepe yoktur
  if (!p.visit || !live.hills || awayOf(p, now) || hiddenIn(p, now) || s.skins.UfukWidget?.look === 1) return null;
  // Kendi widget'ı ana ekranda değilse tepelerde yaşar
  if (!live.house) return { from: now, back: Infinity };
  /** Dört saatte bir mutlaka eve uğrar */
  const out = (slot: number, at = slot * SLOT) => at >= p.home && slot % 8 !== 0 && rnd(slot, 21) < 0.55 && !petOf(s, at, live).stays;
  const slot = Math.floor(now / SLOT);
  if (!out(slot, now)) return null;
  let [a, b] = [slot, slot + 1];
  while (out(a - 1)) a--;
  while (out(b)) b++;
  return { from: a * SLOT, back: b * SLOT };
}

/** Evin içinde şemsiye açılmaz */
export const indoors = (pose: Pose): Pose => (pose === 'semsiye' ? 'dur' : pose);
/** Peti h yüksekliğinde, sol üst köşesi x, y olacak biçimde koyar. Hareket kapalıysa tek kare. home: odasında */
export function placePet(p: Pad, s: State, now: number, live: Live, x: number, y: number, h: number, home = false, pets = 1) {
  const { pose, outfit } = petOf(s, now, live);
  const act = acting(s.pet, now);
  const { every, frames } = motionFor(s.pet.kind, home ? indoors(pose) : pose, outfit, act, pets > 1 && !act ? 1000 : 0);
  const w = (h * PET_W) / PET_H;
  p.native('FLIP', x, y, w, h, { every, ...sized(frames, p, pets, home), frames: s.motion ? frames : frames.slice(0, 1) });
}
/** Gerçek duruşlu kareler çoktur: belleğe sığacak boyda gösterilir (poz.ts). Eski karelerde bir şey değişmez */
const sized = (frames: Motion['frames'], p: Pad, pets: number, room: boolean) => (frames[0]?.file ? { side: sideOf(p.w * p.k, p.h * p.k, pets, room) } : {});

/** Tepede: olağan hâlinde sırtta yürür, bir işi varsa durup onu yapar. land: o noktada toprağın yüksekliği; at: yürümez, orada bekler */
export function strollPet(p: Pad, s: State, now: number, live: Live, h: number, land: (x: number) => number, at?: number) {
  const { pose, outfit } = petOf(s, now, live);
  const w = (h * PET_W) / PET_H;
  const slot = Math.floor(now / SLOT);
  const run = at == null ? Math.min(p.w - w - 12, 130) : 0;
  const x = at ?? 6 + rnd(slot, 22) * (p.w - w - 12 - run);
  const foot = (left: number) => land(left + w / 2) - h * 0.955;
  p.tap(x, foot(x + run / 2) - 6, run + w, h + 12, { action: 'PAT', label: `${s.pet.name} tepede. Sev` });
  if (pose !== 'dur' || !s.motion || run < 24) return placePet(p, s, now, live, x + run / 2, foot(x + run / 2), h);
  const steps = Math.round(run / 11);
  const xs = Array.from({ length: steps + 1 }, (_, i) => (run * i) / steps);
  const ys = xs.map(dx => foot(x + dx));
  const top = Math.min(...ys) - 4;
  const { every, frames } = walkFor(s.pet.kind, outfit, xs.map(v => v * p.k), ys.map(v => (v - top) * p.k));
  p.native('FLIP', x, top, run + w, h + Math.max(...ys) - top, { every, w: w * p.k, h: h * p.k, frames });
}

/** look 0: tema zemini, 1: tepede, 2: odasında. dreamOf: rüyasını bulan (ogun.ts), kataloğun eliyle gelir */
export const petPanel = (s: State, W: number, H: number, now: number, live: Live, preview = false, look = 0, dreamOf?: (s: State, now: number) => Dream): Drawing => {
  const wide = isWide(W, H);
  const p = new Pad(themeOf(s.theme), W, H, wide ? 300 : 150, wide ? 120 : 172, 1.8);
  const { t } = p;
  const pet = s.pet;
  const away = awayOf(pet, now);
  // Gezideyken yerinde dünya haritası durur
  if (away && tripOf(away.id)) {
    const label = drawTrip(p, s, now, away);
    p.tap(0, 0, p.w, p.h, { action: 'OPEN_URI', data: { uri: 'panom://pet' }, label: `${pet.name}: ${label}. Pet sayfasını aç` });
    return p.done(false);
  }
  // Zarf götürürken de evde değildir
  const run = s.pair.flight;
  if (!preview && run && now >= run.from && now < run.back && s.pair.with) {
    drawCourier(p, s, pet.kind, s.place, s.pair.with.city, `${pet.name} yolda`, `${s.pair.with.name} için zarf taşıyor`);
    p.tap(0, 0, p.w, p.h, { action: 'OPEN_URI', data: { uri: 'panom://ikimiz' }, label: `${pet.name} zarf götürüyor. İkimiz sayfasını aç` });
    return p.done(false);
  }
  const guest = preview ? null : guestOf(s, now);
  // Misafirlikteyken de köşesi kalır
  const stay = away?.id === STAY ? { back: away.back } : null;
  const hid = !preview && !!hiddenIn(pet, now);
  const walk = stay ?? (preview ? null : hid ? { back: now } : outing(s, now, live));
  if (guest) return hosting(p, s, now, live, guest, !!walk, look, W, H);
  const slot = Math.floor(now / SLOT);
  /** Uyurken balonunun yerinde rüyası durur: sözü ve gördüğü bulutun içindedir */
  const dream = !walk && petOf(s, now, live).pose === 'uyu' ? dreamOf?.(s, now) : undefined;
  const say = dream ? dream.say : stay || hid ? petOf(s, now, live).say : walk ? `${SAYS[pet.kind].dolas[slot % SAYS[pet.kind].dolas.length]} ${clockAt(walk.back)} dönerim.` : petOf(s, now, live).say;
  const scene = look === 1;

  /** Odasında ortada durur, balon başının üstündedir: raflar açıkta kalsın. Genişte odaya yakından bakılır (close): pet solda, balon ötekilerdeki gibi yanında */
  const home = look === 2 && hasRoom(pet.kind);
  const close = home ? closeOf(W, H) : undefined;
  const row = wide && !home;
  const h = close ? p.h * (close.shelf ? 0.78 : 0.88) : home ? Math.min(p.h * (wide ? 0.66 : 0.58), p.w * 0.9) : row ? p.h - 10 : Math.min(p.h - (dream ? 66 : 48), p.w * 1.12);
  const w = (h * PET_W) / PET_H;
  const [x, y] = close ? [p.w * close.at - w / 2, p.h - h - 2] : row ? [6, 6] : [(p.w - w) / 2 - (home ? 0 : 8), p.h - h - 2];
  // Konuşma balonu: kısa boyda sığmıyorsa söylemez
  const balloon = home && wide ? Math.min(p.w * 0.52, 180) : p.w - 20;
  const beside = row || !!close;
  const under = belowShelf(p, s, W, H);
  const [bx, by, bw] = close ? [x + w * 0.93, under, p.w - x - w * 0.93 - 14] : row ? [x + w + 6, 14, p.w - x - w - 20] : [(p.w - balloon) / 2, home ? 7 : 9, balloon];
  const room = close ? p.h - 50 - under : row ? p.h - 28 - 46 : walk && !home ? p.h * 0.42 : Math.max(24, y + h * 0.1 - by);
  const { lines, size } = fill(say, bw - 22, room - 10, beside ? 19 : 15, 9.5);
  const bh = lines.length * size * 1.24 + 13;
  const paper = '#FFF8EA';
  // Köşesinde bırakılmış not: konuşan yok, balonun oku da yok
  if (!dream) p.put(box(bx, by, bw, bh, Math.min(14, bh / 2), paper), walk ? '' : beside ? `<path d="M${n(bx + 1)} ${n(by + bh / 2 - 6)}L${n(bx - 8)} ${n(by + bh / 2 + 3)}L${n(bx + 1)} ${n(by + bh / 2 + 6)}Z" fill="${paper}"/>` : `<path d="M${n(p.w * 0.62)} ${n(by + bh - 1)}L${n(p.w * 0.6)} ${n(by + bh + 8)}L${n(p.w * 0.72)} ${n(by + bh - 1)}Z" fill="${paper}"/>`);
  if (!dream) lines.forEach((l, i) => p.put(text(l, bx + 11, by + 6 + size * (0.95 + i * 1.24), size, '#4A2A1C')));
  if (walk) {
    // Boş köşesi kare resimdir; dokununca koşup gelir
    const q = row ? Math.min(h, p.w * 0.36) : Math.min(p.w - 24, p.h - by - bh - 8);
    const { every, frames } = motionOf(pet.kind, 'gezi', '');
    // Odası varken boş oda yeter
    if (!home) p.native('FLIP', row ? 8 : (p.w - q) / 2, p.h - q - (row ? (p.h - q) / 2 : 2), q, q, { every, frames });
    p.tap(0, 0, p.w, p.h, stay || hid ? { action: 'OPEN_URI', data: { uri: stay ? 'panom://ikimiz' : 'panom://pet' }, label: `${pet.name}: ${say}` } : { action: 'CALL', label: `${pet.name}: ${say} Çağır` });
    if (row && !stay && !hid) p.put(text('Çağırmak için dokun', bx + 2, p.h - 22, 13, scene ? '#FFFFFF' : t.soft));
  } else {
    placePet(p, s, now, live, x, y, h, home);
    if (dream) drawDream(p, dream, { x: bx, y: by, w: bw, room }, beside, [x + w * (beside ? 0.82 : 0.62), y + h * 0.16]);
    // Kartpostal beklerken dokunmak Pet sayfasını açar
    p.tap(0, 0, p.w, p.h, pet.album.some(c => !c.seen) ? { action: 'OPEN_URI', data: { uri: 'panom://pet' }, label: `${pet.name}: ${say} Pet sayfasını aç` } : { action: 'PAT', label: `${pet.name}: ${say} Sev` });

    // Kurabiye düğmesi ve kaç tane kaldığı
    const feed = { action: pet.food ? 'FEED' : 'OPEN_URI', data: pet.food ? {} : { uri: 'panom://pet' }, label: pet.food ? `Besle, ${pet.food} kurabiye var` : 'Kurabiye bitti, Pet sayfasını aç' };
    const crumb = (cx: number, cy: number, r: number, o = 1) => `<g fill-opacity="${o}"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#D99B55"/><circle cx="${n(cx - r * 0.35)}" cy="${n(cy - r * 0.3)}" r="${n(r * 0.18)}" fill="#5A3420"/><circle cx="${n(cx + r * 0.3)}" cy="${n(cy + r * 0.25)}" r="${n(r * 0.18)}" fill="#5A3420"/></g>`;
    if (row) {
      const [fx, fy, fw] = [bx, p.h - 46, Math.min(118, bw)];
      p.put(box(fx, fy, fw, 34, 17, t.accent), crumb(fx + 19, fy + 17, 8.5, pet.food ? 1 : 0.4), text(pet.food ? `Besle (${pet.food})` : 'Bitti', fx + 34, fy + 22, 14, t.onAccent, { bold: true }));
      p.tap(fx, fy - 3, fw, 40, feed);
      if (bw - fw > 52) p.put(text(cut(pet.name, bw - fw - 12, 13, true), bx + bw, fy + 22, 13, scene ? '#FFFFFF' : t.soft, { anchor: 'end', bold: true }));
    } else {
      const [cx, cy, r] = [p.w - 25, p.h - 25, 17];
      p.put(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${t.accent}"/>`, crumb(cx, cy, 9.5, pet.food ? 1 : 0.4));
      if (pet.food) p.put(`<circle cx="${n(cx + 12)}" cy="${n(cy - 13)}" r="8.5" fill="${t.sun}"/>`, text(String(pet.food), cx + 12, cy - 9.4, pet.food > 9 ? 9 : 10.5, '#4A2A1C', { anchor: 'middle', bold: true }));
      p.tap(cx - 22, cy - 25, 46, 50, feed);
    }
  }
  // Rüyanın resminin yeri uyanıkken ve dışarıdayken de durur: HyperOS sonradan eklenen parçanın resmini boş bırakabiliyor
  if (!dream && !preview) p.native('FLIP', 0, 0, 1, 1, { every: 3600000, frames: [{ svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>' }] });
  return stage(p, s, now, live, look, !!preview, W, H);
};
/** Bu boyda odaya yakından bakılır mı */
const closeOf = (W: number, H: number) => (W >= 250 && isWide(W, H) ? (H < 150 ? CLOSE.zemin : CLOSE.raf) : undefined);
/** Odaya yakından bakarken balonun üstü: rafta bir şey varsa altında, yoksa onun yerinde */
const belowShelf = (p: Pad, s: State, W: number, H: number) => (closeOf(W, H)?.shelf ? p.h * (thingsOf(s.pet).some(t => !THINGS[t.id].floor) ? 0.35 : 0.12) : 9);
/** Petin arkasındaki: tema zemini, tepeler ya da odası */
function stage(p: Pad, s: State, now: number, live: Live, look: number, preview: boolean, W: number, H: number): Drawing {
  if (look === 1) return onHills(p, s, now, live, preview, W, H);
  if (look !== 2 || !hasRoom(s.pet.kind)) return p.done();
  p.natives.unshift({ action: 'ROOM', x: 0, y: 0, w: W, h: H, data: { layers: roomOf(s, now, W, H, closeOf(W, H)), round: 24 } });
  return p.done(false);
}
/** Tema zemini yerine Ufuk'un tepeleri */
function onHills(p: Pad, s: State, now: number, live: Live, preview: boolean, W: number, H: number): Drawing {
  const hills = horizon({ ...s, pet: { ...s.pet, visit: false } }, W, H, now, live, preview, 2);
  return { ...p.done(), svg: hills.svg.replace(/<\/svg>\s*$/, `<g transform="scale(${p.k.toFixed(4)})">${p.svg}</g></svg>`) };
}
/** Misafir varken iki pet yan yana durur; ev sahibi dışarıdaysa misafir tek kalır. Misafire dokununca ikram edilir */
function hosting(p: Pad, s: State, now: number, live: Live, guest: Guest, alone: boolean, look: number, W: number, H: number): Drawing {
  const { t } = p;
  const scene = look > 0;
  const wide = isWide(W, H);
  const night = petOf({ ...s, pet: { ...s.pet, trip: null, act: null }, pair: { ...s.pair, story: null } }, now, live).pose === 'uyu';
  const turn = Math.floor(now / SLOT) % 2 === 1 || alone;
  const say = night ? 'Zzz…' : turn ? VISITS[guest.kind][Math.floor(now / SLOT / 2) % 3] : petOf(s, now, live).say;
  // Genişte balona yer kalsın diye ikisi birlikte kartın yarısını geçmez
  const h = wide ? Math.min(p.h - 14, alone ? 999 : (p.w * 0.54 * PET_H) / PET_W / 1.86) : Math.min(p.h - 62, p.w * 0.66);
  const w = (h * PET_W) / PET_H;
  const y = p.h - h - (wide ? 4 : 6);
  const [mine, yours] = wide ? [6, alone ? 6 : 6 + w * 0.86] : [p.w / 2 - w * 0.95, alone ? (p.w - w) / 2 : p.w / 2 - w * 0.05];
  const paper = '#FFF8EA';
  const home = look === 2 && hasRoom(s.pet.kind);
  const [bx, by, bw] = wide ? [yours + w + 6, home ? belowShelf(p, s, W, H) : 12, p.w - yours - w - 18] : [10, 8, p.w - 20];
  const f = fill(say, bw - 20, (wide ? p.h - 46 - by : y + h * 0.08 - by) - 10, wide ? 17 : 14, 9.5);
  const bh = f.lines.length * f.size * 1.24 + 12;
  p.put(box(bx, by, bw, bh, Math.min(13, bh / 2), paper));
  f.lines.forEach((l, i) => p.put(text(l, bx + 10, by + 5.5 + f.size * (0.95 + i * 1.24), f.size, '#4A2A1C')));
  if (!alone) placePet(p, s, now, live, mine, y, h, home, 2);
  const { every, frames } = motionFor(guest.kind, night ? 'uyu' : 'dur', guest.outfit ?? plainOf(guest.kind), false, 1150);
  p.native('FLIP', yours, y, w, h, { every, ...sized(frames, p, alone ? 1 : 2, home), frames: s.motion ? frames : frames.slice(0, 1) });
  p.tap(0, 0, p.w, p.h, alone ? { action: 'OPEN_URI', data: { uri: 'panom://ikimiz' }, label: `${guest.name} misafir. İkimiz sayfasını aç` } : { action: 'PAT', label: `${s.pet.name}: ${say} Sev` });
  const more = canTreat(s, now);
  const treat = { action: more ? 'TREAT' : 'OPEN_URI', data: more ? {} : { uri: 'panom://ikimiz' }, label: more ? `${guest.name} misafir, kurabiye ikram et` : `${guest.name} misafir ve tok` };
  p.tap(yours + w * 0.1, y, w * 0.85, h, treat);
  // Odadaki eşyaların üstünde de okunsun
  if (wide && home) p.put(box(bx - 6, p.h - 45, Math.min(bw + 6, 130), 39, 10, '#0C1214', 'fill-opacity="0.5"'));
  if (wide) p.put(text(cut(`${guest.name} misafir`, bw, 12.5, true), bx + 2, p.h - 28, 12.5, scene ? '#FFFFFF' : t.ink, { bold: true }), text(more ? 'Dokun, ikram et' : 'Karnı tok', bx + 2, p.h - 12, 12, scene ? '#FFFFFF' : t.soft));
  return stage(p, s, now, live, look, false, W, H);
}
