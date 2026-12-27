/**
 * Ana ekrandaki petin kareleri. Eskiden her kare aynı resmin esnetilmiş ya da döndürülmüş hâliydi (character.ts, motionOf); Billur'dan
 * beri ayakta duran pet kuklanın gerçek duruşlarıdır: göğsü nefes alır, başı döner, eli kalkar, kuyruğu kıvrılır. Duruşlar burada, uygulamadaki
 * hareketlerin kendisinden (canli.ts, iskelet.ts) seçilir; Kotlin her birini bir kez çizip dosyaya yazar (Poz.kt), widget kitaplığı o
 * dosyaları öteki resimler gibi okur. Dosyalar hazır değilken, eski APK'da ve çizim başarısız olunca eski kareler kalır.
 */
import * as Updates from 'expo-updates';
import { Dimensions, Image, PixelRatio } from 'react-native';

import Panom from '../../modules/panom-yerel';
import { ACT, BEND, BLINK, CODE, DX, DY, LIMB, PHASE, REST, SX, SY, TAIL, TURN, WHO, footOf, play, type Who } from './canli';
import { PET_H, PET_W, apart, artOf, motionOf, walkOf, type Kind, type Motion, type Outfit, type Pose } from './character';
import { bonesOf, numbersOf, shapeOf } from './doku';
import { LIMBS, WAVE, limbs } from './iskelet';
import { ART } from './pet-art';

/**
 * Bir duruş: kendiliğinden hareketlerden biri (code, canli.ts'teki ACTS) ve neresi (u, 0 ile 1 arası); air: nefesin doluluğu; shut: göz;
 * t: el sallamanın hangi yanı (limbs saate bakar); rig: yalnız kuklası olan kıyafette
 */
type Stand = { code?: number; u?: number; air?: number; shut?: number; t?: number; rig?: true };
/**
 * Her pet için duruşlar (birer harf) ve sırası; her harf bir kare, every milisaniye durur. Ana ekran her karede baştan çizilir: yan yana iki
 * aynı kare olmaz (apart), nefes sürer gider. Bir hareket hazırlanır, yapılır, biter; döngü bitince baştan başlar.
 * calm: küçük duran ya da yanında başkası olan pet bir iki saniyede bir kıpırdar: nefesi o boyda görülmez, her karesi başka bir şey yapar.
 * Ayrı resim sayısı belleği belirler (MOST): bir widget'ın bütün resimleri ekranın bir buçuk katını geçemez
 */
const SCRIPT: Record<Kind, { every: number; stands: Record<string, Stand>; beat: string; calm: string }> = {
  // Soluklanır, kırpar, bir şeye bakar, ikincisinde eli kalkar; arada el sallar
  claude: {
    every: 340,
    stands: { a: {}, b: { air: 0.5 }, c: { air: 1 }, k: { shut: 1 }, g: { code: 1, u: 0.18 }, G: { code: 1, u: 0.7 }, w: { code: 8, u: 0.82, rig: true }, x: { code: 8, u: 0.4, t: 105, rig: true }, y: { code: 8, u: 0.62, t: 315, rig: true } },
    beat: 'abcb ak abcb a gGg abcb akak abcb a wxyxyxw abcb ak abcb',
    calm: 'a G a xy a w',
  },
  // Ağır solur, gözünü ağır ağır yumar, kuyruğunun ucu oynar, başını çevirip görmezden gelir
  kedi: {
    every: 400,
    stands: { a: {}, b: { air: 0.5 }, c: { air: 1 }, m: { code: 11, u: 0.15 }, n: { code: 11, u: 0.5 }, t: { code: 5, u: 0.15 }, v: { code: 5, u: 0.44 }, w: { code: 5, u: 0.52 }, g: { code: 1, u: 0.2 }, G: { code: 1, u: 0.5 } },
    beat: 'abcb a mnm abcb a tvwvwt abcb a gGg abcb a mnm',
    calm: 'a v w a n a w v a G',
  },
  // Hızlı solur, çift kırpar, iki yana bakar, yerinde tepinir
  yak: {
    every: 320,
    stands: { a: {}, b: { air: 0.5 }, c: { air: 1 }, k: { shut: 1 }, g: { code: 1, u: 0.2 }, h: { code: 1, u: 0.75 }, p: { code: 12, u: 0.1 }, q: { code: 12, u: 0.218 }, r: { code: 12, u: 0.354 }, s: { code: 12, u: 0.49 } },
    beat: 'abcb akak abcb a ghgh abcb ak abcb a pqrsrq abcb ak',
    calm: 'a h a g a q a h a k',
  },
};
/** Karelerin çizildiği boy, piksel: kitaplık bir kareyi en çok bu kenarda gösterir (yamada FRAME_SIDE) */
const HIGH = 420;
const WIDE = (HIGH * PET_W) / PET_H;
/** Bellek ne kadar dar olursa olsun karenin en küçük boyu: on resmi bir megabayt tutmaz */
const SMALL = 160;
/** Bir pet için en çok kaç ayrı resim */
export const MOST = 10;
/** Çizim ya da sıra değişince artar: eski dosyalar bir daha sorulmaz */
const VERSION = 4;

/** code hareketinin u anındaki duruş, live()'ın yazdığı sırayla; ardından nefes ve saçın geride kalışı (Poz.kt böyle okur) */
function stand(who: Who, { code = 0, u = 0, air = 0, shut = 0, t = 105 }: Stand): number[] {
  const v = [...REST];
  if (code) play(v, code, u, 1, 1, who, t);
  v[CODE] = code;
  v[PHASE] = u;
  // Ana ekranda kare üçte bir saniye durur: nefes uygulamadakinden biraz derin
  const breath = WHO[who.kind].deep * 1.4 * air;
  v[SX] = 1 + v[ACT + SX] - 0.35 * breath;
  v[SY] = 1 + v[ACT + SY] + breath;
  v[TURN] = v[ACT + TURN];
  v[DX] = v[ACT + DX];
  // Zıplamaz, yana yatarken alçalan ayağının üstünde döner (live'daki gibi)
  v[DY] = -footOf(who.kind) * 0.8 * Math.abs(Math.sin(v[TURN] * 0.01745));
  v[BEND] = Math.max(-0.1, Math.min(0.1, v[ACT + BEND]));
  v[TAIL] = v[ACT + TAIL];
  const lid = Math.max(shut, v[ACT + BLINK]);
  v[BLINK] = who.kind === 'kedi' ? Math.min(1, lid) : Math.max(0, Math.min(1, (lid - 0.3) * 2.5));
  // Kol gövdenin arkasından gelmez: duran bir kare
  v[LIMB + LIMBS] = v[TURN];
  v[LIMB + LIMBS + 1] = t;
  limbs(v, t, who, 0, 0, 0, 0, 0, 1, 0);
  return [...v.slice(0, LIMB + LIMBS), breath, 0, 0];
}

/** Bu resmin duruşları ve hangi karede hangisinin durduğu. slow: sakin sırası, aynı dosyalarla. Kuklası olmayan kıyafet el sallamaz */
export function scriptOf(kind: Kind, art: string, slow = false): { every: number; stands: number[][]; order: number[] } {
  const { every, stands, beat, calm } = SCRIPT[kind];
  const bones = bonesOf(art);
  const who: Who = { kind, pose: 'dur', roam: 0, mate: 0, greet: false, sleepy: false, tiny: false, more: !!bones?.some(b => b.show === WAVE), rig: !!bones };
  const names = [...new Set(beat.replace(/ /g, ''))].filter(c => bones || !stands[c].rig);
  return { every, stands: names.map(c => stand(who, stands[c])), order: apart([...(slow ? calm : beat).replace(/ /g, '')].map(c => names.indexOf(c)).filter(i => i >= 0)) };
}

function hash(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1b873593];
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b ^ text.charCodeAt(i), 0x85ebca6b) + a;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

const uri = (art: string) => Image.resolveAssetSource(ART[art])?.uri ?? '';
/**
 * Gerçek duruşlu karelerin en uzun kenarı, piksel. Bir widget'ın bütün resimleri ekranın bir buçuk katı kadar bellek tutabilir: önce
 * widget'ın kendi resmi ve varsa arkasındaki oda (room) düşülür, kalan, petlerin (pets) onar resmine bölünür.
 * w, h: widget'ın boyu, dp
 */
export function sideOf(w: number, h: number, pets = 1, room = false): number {
  const [k, screen] = [PixelRatio.get(), Dimensions.get('screen')];
  const limit = screen.width * screen.height * k * k * 4 * 1.5;
  // Ekranı dolduran odalı bir widget'ta pete yer kalmaz: en küçük boyda da olsa görünür
  const left = Math.max(0, limit - (room ? 2 : 1) * w * h * k * k * 4 - 1.5 * 1048576);
  return Math.round(Math.max(SMALL, Math.min(HIGH, Math.sqrt(left / pets / MOST / ((PET_W / PET_H) * 4)))));
}

/** Yerel taraf. Eski APK'da yoktur; araclar/sahne.ts yerine kendi sahtesini koyar */
export const NATIVE = {
  files: (key: string, count: number): string[] => Panom?.poseFiles?.(key, count) ?? [],
  // Çizim bir kez çökerse Kotlin duruşları kapatır; yeni güncelleme bir kez daha denetir (cam ve örgü pet gibi)
  draw: Panom?.drawPoses ? (key: string, look: object, frames: number[][]) => Panom!.drawPoses!(key, look, frames, Updates.updateId ?? '') : undefined,
};
/** Bu açılışta istenmiş, bir daha istenmeyecek çizimler */
const asked = new Set<string>();
let tell = () => {};
/** Kareler hazır olunca çağrılır: widget'lar eski kareleriyle çizilmişti */
export const onPoses = (f: () => void) => {
  tell = f;
};

/** Bu duruşların dosyaları; daha çizilmemişse çizdirir ve null döner */
function filesOf(kind: Kind, art: string, stands: number[][]): string[] | null {
  const draw = NATIVE.draw;
  if (!draw || stands.length > MOST) return null;
  const bones = bonesOf(art);
  const shape = shapeOf(kind, art);
  const key = hash(JSON.stringify([VERSION, art, bones?.map(b => b.art), shape, stands]));
  const files = NATIVE.files(key, stands.length);
  if (files.length === stands.length) return files;
  if (asked.has(key)) return null;
  asked.add(key);
  const look = {
    kind, pose: 'dur', ...numbersOf(kind), ...shape, tail: bones ? [] : shape.tail, box: [0, 0, WIDE, HIGH],
    art: uri(art), wink: `${art}_kirp` in ART ? uri(`${art}_kirp`) : '',
    parts: bones?.map(b => ({ ...b, art: uri(b.art), wink: b.wink && uri(b.wink) })) ?? [],
  };
  draw(key, look, stands).then(done => done.length === stands.length && tell()).catch(() => undefined);
  return null;
}

/** Ayakta duran petin gerçek duruşlarla kareleri; yapılamıyorsa ya da daha hazır değilse null (o zaman motionOf'unkiler kalır) */
export function aliveOf(kind: Kind, pose: Pose, outfit: Outfit, slow = false): Motion | null {
  const art = artOf(kind, pose, outfit);
  if (!NATIVE.draw || pose !== 'dur' || !art.endsWith('_dur')) return null;
  try {
    const { every, stands, order } = scriptOf(kind, art, slow);
    const files = filesOf(kind, art, stands);
    return files && { every, frames: order.map(i => ({ art, file: files[i], sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: '' })) };
  } catch {
    // Kareler süs: bir hata widget'ı boş bırakmasın
    return null;
  }
}
/**
 * Widget'taki petin kareleri: olabiliyorsa gerçek duruşlar, yoksa esnetilen resim. act: motionOf'taki gibi. calm: küçük duran ya da yanında
 * başkası olan pet, bu kadar milisaniyede bir kıpırdar; duruşları hazır değilse iki yana yaslanır
 */
export function motionFor(kind: Kind, pose: Pose, outfit: Outfit, act = false, calm = 0): Motion {
  const m = aliveOf(kind, pose, outfit, calm > 0) ?? motionOf(kind, pose, outfit, act);
  if (!calm) return m;
  return { every: calm, frames: pose === 'dur' && !m.frames[0].file ? [0, 1.6, 0, -1.6].map(turn => ({ ...m.frames[0], turn })) : m.frames };
}

/** Yürürken kalkan ayağın anı (canli.ts'teki yürü, 9): Claude dört, yak üç adım atar */
const STEP: Record<Kind, [number, number]> = { claude: [0.0775, 0.1525], kedi: [0.0775, 0.1525], yak: [0.09, 0.19] };
/** Adım atan petin duruşları: sol ayak, sağ ayak, düz, soluk, göz */
export function stepsOf(kind: Kind, art: string): number[][] {
  const who: Who = { kind, pose: 'dur', roam: 0.35, mate: 0, greet: false, sleepy: false, tiny: false, more: false, rig: !!bonesOf(art) };
  return [{ code: 9, u: STEP[kind][0] }, { code: 9, u: STEP[kind][1] }, {}, { air: 1 }, { shut: 1 }].map(x => stand(who, x));
}
/**
 * Tepede yürüyen pet (walkOf): aynı yol, ama her adımda bacağı ve kolu gerçekten oynar. Dönüşte resim ters çevrilir.
 * Hazır değilse sallanan resim kalır
 */
export function walkFor(kind: Kind, outfit: Outfit, xs: number[], ys: number[]): ReturnType<typeof walkOf> {
  const old = walkOf(kind, outfit, xs, ys);
  try {
    const art = artOf(kind, 'dur', outfit);
    const files = NATIVE.draw ? filesOf(kind, art, stepsOf(kind, art)) : null;
    if (!files) return old;
    const f = (i: number, k: number, sx = 1) => ({ art, file: files[k], sx, sy: 1, turn: 0, dx: 0, dy: 0, over: '', x: xs[i], y: ys[i] });
    const rest = (i: number) => [2, 3, 2, 4, 2, 3].map(k => f(i, k));
    const last = xs.length - 1;
    return { every: old.every, frames: [...xs.map((_, i) => f(i, i % 2)), ...rest(last), ...xs.map((_, i) => f(last - i, i % 2, -1)), ...rest(0)] };
  } catch {
    return old;
  }
}
