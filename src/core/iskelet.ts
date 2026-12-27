/**
 * Petin kuklası: ayakta duran resmin parçaları (gövde, kollar, baş) ve eklemleri. Parçaların resmi assets/pet/katman_*.webp,
 * resimdeki yeri pet-art.ts içindeki CUT. Açıları limbs verir: live ile aynı saat, aynı kişi, aynı dokunuşlar; live'ın az önce
 * yazdığı duruşu okur. Uygulamadaki pet (src/ui/canli.tsx) de, örgü olarak çizilen pet de bu dosyayı okur.
 */
import { ACT, BEND, CODE, DY, LIMB, PAIR, PHASE, SY, TAIL, TURN, type Who } from './canli';

/** limbs'in yazdıkları, v[LIMB]'den başlayarak: kollar derece, gövdeden dışa doğru artı; baş, bacaklar (LEG öndekiler, HIND yakın arkadakileri) ve kuyruk (WAG) derece, saat yönünde artı; PAW kedinin kalkan patisi, derece, PAW_UP ne kadar kalktığı (yüksekliğin katı); gerisi 0 ile 1 arası görünürlük */
export const [ARM_L, ARM_R, HEAD, WAVE, WAVE_TURN, MOUTH, ARM_R_ON, LEG_L, LEG_R, HIND_L, HIND_R, WAG, PAW, PAW_UP] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
/** Kaç değer yazılır; ardından iki hafıza gelir */
export const LIMBS = 14;

/**
 * Bir parça. part: resmin adındaki son ek (katman_<pet>_<part>); joint: döndüğü nokta, resmin katı; range: en az ve en çok kaç derece
 * döner (turn ile aynı yönde); turn: açısını veren değer, yoksa -1; way: o değerin saat yönüne çevrilmesi (1 ya da -1);
 * show: görünürlüğünü veren değer, hep görünüyorsa -1; lid: göz kırpan resmi var; lift: yukarı kalkışını veren değer
 */
export type Bone = { part: string; joint: [number, number]; range: [number, number]; turn: number; way: 1 | -1; show: number; lid?: true; lift?: number };

/** Ayakta duran resmin adı -> parçaları, arkadan öne. Listede olmayan resim tek parça çizilir */
export const RIGS: Record<string, Bone[]> = {
  claude_hirka_dur: [
    // Bacaklar eteğin altında, kalçadan döner
    { part: 'bacak_sol', joint: [0.44, 0.66], range: [-16, 16], turn: LEG_L, way: 1, show: -1 },
    { part: 'bacak_sag', joint: [0.56, 0.66], range: [-16, 16], turn: LEG_R, way: 1, show: -1 },
    { part: 'govde', joint: [0.5, 0.96], range: [0, 0], turn: -1, way: 1, show: -1 },
    { part: 'kol_sol', joint: [0.405, 0.492], range: [-20, 150], turn: ARM_L, way: 1, show: -1 },
    { part: 'kol_sag', joint: [0.595, 0.492], range: [-20, 150], turn: ARM_R, way: -1, show: ARM_R_ON },
    { part: 'bas', joint: [0.5, 0.47], range: [-12, 12], turn: HEAD, way: 1, show: -1, lid: true },
    // Kolun öteki iki duruşu başın önünde durur: el sallar, eli ağzında kıkırdar. Omuzdan aşağısı gövdeyle aynıdır, az döner
    { part: 'kol_sag_selam', joint: [0.62, 0.5], range: [-14, 14], turn: WAVE_TURN, way: 1, show: WAVE },
    { part: 'kol_sag_agiz', joint: [0.6, 0.6], range: [0, 0], turn: -1, way: 1, show: MOUTH },
  ],
  // Yakın dört bacağı ayrıdır; başı gövdenin önünde, boynundan döner
  yak_dur: [
    { part: 'bacak_arka_sol', joint: [0.53, 0.68], range: [-16, 16], turn: HIND_L, way: 1, show: -1 },
    { part: 'bacak_arka_sag', joint: [0.76, 0.65], range: [-16, 16], turn: HIND_R, way: 1, show: -1 },
    { part: 'govde', joint: [0.5, 0.96], range: [0, 0], turn: -1, way: 1, show: -1 },
    { part: 'bacak_on_sol', joint: [0.31, 0.55], range: [-16, 16], turn: LEG_L, way: 1, show: -1 },
    { part: 'bacak_on_sag', joint: [0.61, 0.54], range: [-16, 16], turn: LEG_R, way: 1, show: -1 },
    { part: 'bas', joint: [0.45, 0.6], range: [-14, 14], turn: HEAD, way: 1, show: -1, lid: true },
  ],
  // Kedinin kuyruğu gövdenin arkasında kökünden, bir ön patisi omzundan döner
  kedi_dur: [
    { part: 'kuyruk', joint: [0.745, 0.8], range: [-40, 40], turn: WAG, way: 1, show: -1 },
    { part: 'govde', joint: [0.5, 0.96], range: [0, 0], turn: -1, way: 1, show: -1 },
    { part: 'pati', joint: [0.59, 0.66], range: [0, 40], turn: PAW, way: -1, show: -1, lift: PAW_UP },
    { part: 'bas', joint: [0.5, 0.54], range: [-12, 12], turn: HEAD, way: 1, show: -1, lid: true },
  ],
};
/**
 * Claude'un öteki kıyafetleri, hırkadakiyle aynı eklemlerle. Topuzda kolun öteki duruşları yoktur; bacaklar yalnız kışlıkta ayrıdır
 * (pijamanınki şortuyla geldi). Pijamada boyun yakanın arkasında kalır
 */
for (const [wear, legs, hands, behind] of [['topuz', false, false, false], ['kis', true, true, false], ['pijama', false, true, true]] as const) {
  const bone = (part: string) => RIGS.claude_hirka_dur.find(b => b.part === part)!;
  // Öteki duruşu olmayan kol el sallarken bütün hâliyle kalkar: 108 derecenin üstünde eli saçın arkasında kalıyordu
  const arms: Bone[] = [bone('kol_sol'), hands ? bone('kol_sag') : { ...bone('kol_sag'), show: -1, range: [-20, 108] }];
  RIGS[`claude_${wear}_dur`] = [
    ...(legs ? [bone('bacak_sol'), bone('bacak_sag')] : []),
    ...(behind ? [bone('bas'), bone('govde'), ...arms] : [bone('govde'), ...arms, bone('bas')]),
    ...(hands ? [bone('kol_sag_selam'), bone('kol_sag_agiz')] : []),
  ];
}
/**
 * Kuklanın yerine bütün resmin geçtiği hareketler: ayakta duran resmin adı -> [live'ın yazdığı CODE, resim, büyütme]. Resim, ALT 1 iken
 * görünür. Gerinen kedi çerçeveye sığsın diye küçük çizilmiş: ayaklarının çizgisinden büyütülür
 */
export const SWAPS: Record<string, [number, string, number][]> = {
  kedi_dur: [[2, 'kedi_gerin', 1.18], [13, 'kedi_yala', 1]],
  yak_dur: [[13, 'yak_otur', 1]],
};

function clamp(x: number, lo: number, hi: number): number {
  'worklet';
  return x < lo ? lo : x > hi ? hi : x;
}

/**
 * Parçaların t anındaki açılarını v[LIMB]'den sonrasına yazar. Önce live aynı v, t, who ve dokunuşlarla çağrılmış olmalıdır.
 * Kollar sarkaç gibi asılı durur ve gövdenin arkasından gelir; nefeste, gerinirken ve havadayken açılır; selamda biri kalkıp sallanır;
 * basınca ve sarılınca ikisi açılır, bırakınca kapanır; gıdıklanınca el ağza gider; kurabiyeye o yandaki kol uzanır.
 * talk: konuşuyor (0 ile 1 arası), live'da olmayan tek girdi: Claude eliyle anlatır, yak başını sallar, kedi kuyruğunun ucunu oynatır
 */
export function limbs(v: number[], t: number, who: Who, lean: number, squash: number, tickle: number, near: number, stroke: number, gain: number, talk = 0): void {
  'worklet';
  const turn = v[TURN];
  const swing = v[LIMB + LIMBS] + (turn - v[LIMB + LIMBS]) * clamp((t - v[LIMB + LIMBS + 1]) / 240, 0, 1);
  // Gövde yatınca kol düşeyde kalmaya çalışır, hızlı dönüşte geride kalır
  const hang = -0.7 * turn - 1.6 * (turn - swing);
  const open = 110 * Math.max(0, v[SY] - 1) + 320 * -v[DY];
  let left = hang + open;
  let right = -hang + open;
  // Hareket kapanırken kollar da iner: live'ın bıraktığı hareket katkısı kendiliğinden küçülmez
  const fade = clamp(gain * 1.5, 0, 1);
  let wave = 0;
  let waving = 0;
  let mouth = 0;
  // Havadayken bacaklar hafifçe açılır
  let spread = 150 * -v[DY];
  const code = v[CODE];
  const u = v[PHASE];
  const greet = code === 8 ? clamp(v[ACT + SY] / 0.006, 0, 1) : 0;
  if (who.kind === 'claude') {
    if (code === 2) {
      // Gerinirken kollar iki yana, yukarı açılır
      const up = clamp(v[ACT + SY] / 0.03, 0, 1);
      left += 80 * up;
      right += 80 * up;
    } else if (code === 9) {
      // Yürürken kalkan ayağın yanındaki kol açılır
      // Yan adım: bacaklar açılır, gövde yerdeki ayağın üstünden geçer, kapanır. Bu açıyla yerdeki ayak kaymaz
      const lift = v[ACT + TURN] / 2.4;
      spread += 7 * Math.abs(lift);
      left += 16 * Math.max(0, -lift);
      right += 16 * Math.max(0, lift);
    } else if (code === 1) {
      // İkinci bakışta o yandaki eli hafifçe kalkar
      const again = clamp(v[ACT + SY] / 0.012, 0, 1);
      if (v[ACT + BEND] > 0) right += 16 * again;
      else left += 16 * again;
    } else if (code === 10) {
      left += 6;
      right += 6;
    }
    // Selam verirken ve yanındakine dönerken el sallar: kol hızla kalkarken öteki resme geçilir
    const hello = code === 8 ? greet : clamp(Math.abs(v[PAIR]) * 1.6, 0, 1);
    // El omuzdan sallanır, 100 dp'de de görülecek kadar; gövde bu arada dönmez (canli.ts)
    waving = 14 * Math.sin((t * 6.2832) / 420) * hello;
    if (who.more) {
      // Sallanan kolun dirseğe kadarki kısmı bu açıda durur: geçiş orada olur
      right += 45 * hello;
      wave = hello * gain > 0.7 ? 1 : 0;
      // Gıdıklanınca eli ağzına gider
      mouth = tickle * gain > 0.12 && !wave ? 1 : 0;
    } else {
      // Kolun öteki resimleri olmayan kıyafette düz kol kalkıp sallanır, gıdıklanınca iki kol da çırpınır
      right += (105 + waving) * hello + (10 - 14 * Math.sin((t * 6.2832) / 180)) * tickle * gain;
    }
    left += (10 + 14 * Math.sin((t * 6.2832) / 180)) * tickle * gain;
    // Konuşurken bir eli anlatır: kalkar, söz vurgusuyla iner çıkar; öteki arada katılır
    const say = talk * gain;
    right += say * (16 + 9 * Math.sin((t * 6.2832) / 640) + 4 * Math.sin((t * 6.2832) / 230));
    left += say * 7 * Math.max(0, Math.sin((t * 6.2832) / 1700));
  }
  let hindL = 0;
  let hindR = 0;
  let paw = 0;
  let legL = spread;
  let legR = -spread;
  if (who.kind === 'yak') {
    hindL = 0.6 * spread;
    hindR = -0.6 * spread;
    if (code === 9) {
      // Hoplayarak yürürken ön ve arka bacaklar ters yöne savrulur
      const lift = v[ACT + TURN] / 1.6;
      legL += 12 * lift;
      legR += 12 * lift;
      hindL -= 12 * lift;
      hindR -= 12 * lift;
    } else if (code === 12) {
      // Tepinirken yattığı yanın tersindeki ön toynak kalkar
      const stamp = v[ACT + TURN] / 3.4;
      legL += 14 * Math.max(0, stamp);
      legR -= 14 * Math.max(0, -stamp);
    } else if (code === 6) {
      // Sendelerken ayakları yer arar
      const lost = Math.abs(v[ACT + TURN]) / 5.5;
      legL += 9 * lost * Math.sin(t / 45);
      legR += 9 * lost * Math.sin(t / 45 + 2);
      hindL += 6 * lost * Math.sin(t / 45 + 4);
    }
    // Gıdıklanınca ön ayakları yerinde tepinir
    legL += 10 * tickle * gain * Math.max(0, Math.sin((t * 6.2832) / 200));
    legR -= 10 * tickle * gain * Math.max(0, -Math.sin((t * 6.2832) / 200));
  } else if (who.kind === 'kedi') {
    // Pati: yanındakine tembelce kalkar, okşanırken yoğurur, gıdıklanınca vurur
    paw = Math.abs(v[PAIR]) + (0.3 * stroke * (0.5 + 0.5 * Math.sin((t * 6.2832) / 700)) + tickle * Math.abs(Math.sin((t * 6.2832) / 240))) * gain;
  }
  // Basınca kollar açılır; sarılınca açılıp sarar (içe kapanır), bırakınca yine açılıp iner
  const held = clamp(squash / 0.9, 0, 1);
  const hug = (34 * Math.sin(Math.PI * held) - 18 * held * held) * gain;
  const reach = 55 * near * gain;
  left += hug + 5 * stroke * gain + (lean < 0 ? reach : 0.2 * reach);
  right += hug + 5 * stroke * gain + (lean < 0 ? 0.2 * reach : reach);
  v[LIMB + ARM_L] = clamp(left * fade, -20, 150);
  v[LIMB + ARM_R] = clamp(right * fade, -20, 150);
  // Baş bükülmenin yerini tutar, gövde yatarken biraz dik kalır
  // Konuşurken yak başını sallar
  // Selamda kalkan ele doğru hafifçe eğilir (kedi ile yak başıyla selam verir), yanındakine yalnız başı döner
  v[LIMB + HEAD] = clamp(75 * v[BEND] - 0.35 * turn + (who.kind === 'claude' ? 5 : 7) * greet * gain + 8 * v[PAIR] * gain + (who.kind === 'yak' ? 3 * talk * gain * Math.sin((t * 6.2832) / 520) : 0), -14, 14);
  v[LIMB + WAVE] = wave;
  v[LIMB + WAVE_TURN] = waving;
  v[LIMB + MOUTH] = mouth;
  v[LIMB + ARM_R_ON] = wave || mouth ? 0 : 1;
  v[LIMB + LEG_L] = clamp(legL * fade, -16, 16);
  v[LIMB + LEG_R] = clamp(legR * fade, -16, 16);
  v[LIMB + HIND_L] = clamp(hindL * fade, -16, 16);
  v[LIMB + HIND_R] = clamp(hindR * fade, -16, 16);
  v[LIMB + WAG] = clamp(v[TAIL] + (who.kind === 'kedi' ? 5 * talk * gain * Math.sin((t * 6.2832) / 380) : 0), -40, 40);
  // Pati kayarak değil kalkarak oynar: az döner, yukarı çıkar
  v[LIMB + PAW] = clamp(9 * paw * fade, 0, 40);
  v[LIMB + PAW_UP] = clamp(0.055 * paw * fade, 0, 0.08);
  v[LIMB + LIMBS] = swing;
  v[LIMB + LIMBS + 1] = t;
}
