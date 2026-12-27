import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useState } from 'react';
import { AppState, Image, PixelRatio, View, type GestureResponderEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ALT, BEND, BLINK, CODE, DX, DY, LAST, LIMB, REST, SX, SY, TAIL, TURN, WALK, live, type Who } from '@/core/canli';
import { ARM_L, ARM_R, ARM_R_ON, HEAD, LEG_L, MOUTH, PAW, PAW_UP, RIGS, LIMBS, SWAPS, WAVE, WAVE_TURN, limbs, type Bone } from '@/core/iskelet';
import { PET_H, PET_W, artOf, bitsOf, motionOf, type Bit, type Kind, type Outfit, type Pose } from '@/core/character';
import { ART, CUT } from '@/core/pet-art';
import { Tap } from './motion';
import { ASLEEP, useAwake, useSlide, woke } from './kit';
import { Svg } from './svg';
import { PULSE, hear } from './vurus';
import { feel as buzz } from './dokun';
import { Doku, meshes } from './doku';

/**
 * Uygulamadaki canlı pet. Duruşu her karede arayüz iş parçacığında hesaplanır (core/canli.ts), React yeniden çizmez.
 * Tek resim belden yukarı yatay dilimlere bölünür; her dilim altındakinin üstünde aynı küçük açıyla döner,
 * böylece gövde ve saç yay gibi bükülür. Kedinin kuyruğu ayrı bir parçadır.
 */

/** Bükülmenin başladığı yer ve gözlerin bandı, resmin katı */
const SHAPE: Record<Kind, { waist: number; eyes: [number, number] }> = { claude: { waist: 0.62, eyes: [0.2, 0.42] }, kedi: { waist: 0.5, eyes: [0.25, 0.47] }, yak: { waist: 0.62, eyes: [0.24, 0.48] } };
/**
 * Kedinin ayakta duran her resminde kuyruk aynı yerdedir. Gövdeyle arasındaki boşluk eğik bir çizgidir: dik kesilince kuyruğun
 * bir şeridi gövdede kalıyordu. top: kuyruğun başladığı yükseklik, x: çizginin oradaki yeri, slope: aşağı indikçe sağa kayması
 * (genişliğin katı, yüksekliğin katı başına), root: gövdeye bağlandığı yer
 */
const TAIL_CUT = { top: 0.54, x: 0.699, slope: 0.267, root: [0.745, 0.8] };
/** Dilimler genişliğin bu katı kadar üst üste biner: en çok büküldüğünde de aralarında çizgi açılmaz */
const OVER = 0.015;
const DAY = 86400000;
/** Bir fiziksel piksel */
const STEP = 1 / PixelRatio.get();

/** Parmağın ve kurabiyenin pete etkisi; hepsi arayüz iş parçacığında değişir */
export type Feel = { lean: SharedValue<number>; near: SharedValue<number>; squash: SharedValue<number>; tickle: SharedValue<number>; /** Okşanıyor */ stroke: SharedValue<number> };
export function useFeel(): Feel {
  const [lean, near, squash, tickle, stroke] = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  return useMemo(() => ({ lean, near, squash, tickle, stroke }), [lean, near, squash, tickle, stroke]);
}
const BACK = { duration: 650, dampingRatio: 0.45 };
/** Gıdıklanır: bir saniye kıkırdayarak titrer */
export const tickle = (feel: Feel) => feel.tickle.set(withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 950 })));
/** Sıkıca sarılınca ezilir, bırakınca yaylanır */
export const squeeze = (feel: Feel) => feel.squash.set(withSequence(withTiming(0.9, { duration: 180 }), withDelay(260, withSpring(0, BACK))));

type Strip = { top: number; high: number; wide: number };
/** Resmin bir dilimi; wink: göz kırpan resmin aynı dilimi */
function Cut({ art, wink, lid, width, height, top, high, wide }: Strip & { art: string; wink?: string; lid: object; width: number; height: number }) {
  const image = { position: 'absolute' as const, top: -top, width, height };
  return (
    <View style={{ position: 'absolute', width: wide, height: high, overflow: 'hidden' }}>
      <Image source={ART[art]} resizeMode="contain" resizeMethod={width < 130 ? 'resize' : 'auto'} fadeDuration={0} style={image} />
      {wink ? (
        <Animated.View style={[{ position: 'absolute', width, height: high }, lid]}>
          <Image source={ART[wink]} resizeMode="contain" resizeMethod={width < 130 ? 'resize' : 'auto'} fadeDuration={0} style={image} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Belden yukarısı: k'ıncı dilim, üstündekileri de taşır */
function Spine({ k, count, joint, ...p }: { k: number; count: number; joint: object; art: string; wink?: string; lid: object; width: number; height: number; waist: number; eyes: [number, number] }) {
  const high = (p.waist * p.height) / count;
  const top = p.waist * p.height - (k + 1) * high;
  const seen = !!p.wink && top < p.eyes[1] * p.height && top + high > p.eyes[0] * p.height;
  return (
    <Animated.View style={[{ position: 'absolute', top: k ? -high : top, width: p.width, height: high, transformOrigin: '50% 100%' }, joint]}>
      <Cut art={p.art} wink={seen ? p.wink : undefined} lid={p.lid} width={p.width} height={p.height} top={top} high={high + OVER * p.width} wide={p.width} />
      {k + 1 < count ? <Spine k={k + 1} count={count} joint={joint} {...p} /> : null}
    </Animated.View>
  );
}

/** Kuklanın bir parçası: ekleminin çevresinde döner, gerekince görünür. Açısı ve görünürlüğü core/iskelet.ts'ten gelir */
function Limb({ bone, art, beat, lid, width, height }: { bone: Bone; art: string; beat: SharedValue<number[]>; lid: object; width: number; height: number }) {
  const { turn, way, show, range, lift = -1 } = bone;
  const pose = useAnimatedStyle(() => {
    const b = beat.get();
    return { opacity: show < 0 ? 1 : b[LIMB + show], transform: [{ translateY: lift < 0 ? 0 : -b[LIMB + lift] * height }, { rotate: `${turn < 0 ? 0 : Math.max(range[0], Math.min(range[1], b[LIMB + turn])) * way}deg` }] };
  });
  const box = CUT[art];
  const image = { position: 'absolute' as const, left: box[0] * width, top: box[1] * height, width: box[2] * width, height: box[3] * height };
  const method = width < 130 ? ('resize' as const) : ('auto' as const);
  return (
    <Animated.View style={[{ position: 'absolute', width, height, transformOrigin: `${bone.joint[0] * 100}% ${bone.joint[1] * 100}%` }, pose]}>
      <Image source={ART[art]} resizeMethod={method} fadeDuration={0} style={image} />
      {bone.lid && `${art}_kirp` in ART ? (
        <Animated.View style={[{ position: 'absolute', width, height }, lid]}>
          <Image source={ART[`${art}_kirp`]} resizeMethod={method} fadeDuration={0} style={image} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** Bir hareketin süresince petin yerine geçen bütün resim */
function Swap({ code, art, grow, beat, width, height }: { code: number; art: string; grow: number; beat: SharedValue<number[]>; width: number; height: number }) {
  const shown = useAnimatedStyle(() => ({ opacity: beat.get()[ALT] && beat.get()[CODE] === code ? 1 : 0 }));
  return (
    <Animated.View style={[{ position: 'absolute', width, height, transformOrigin: '50% 92.3%', transform: [{ scale: grow }] }, shown]}>
      <Image source={ART[art]} resizeMode="contain" resizeMethod={width < 130 ? 'resize' : 'auto'} fadeDuration={0} style={{ width, height }} />
    </Animated.View>
  );
}

/** Uçuşanların bir turu, sırayla başlamaları için arası ve en hızlı anında saniyede kaç birim (220'de) gittiği */
const FLOAT = {
  yuksel: { ms: 1700, gap: 560, speed: 28 },
  parla: { ms: 1000, gap: 250, speed: 30 },
  yag: { ms: 760, gap: 127, speed: 171 },
  salin: { ms: 1500, gap: 0, speed: 4 },
};
/** Uçuşanların en hızlısı milisaniyede kaç nokta gider: bir nokta oynayınca çizilirler */
const rushOf = (bits: Bit[], width: number) => (bits.length ? (Math.max(...bits.map(b => FLOAT[b.how].speed)) * width) / PET_W / 1000 : 0);
/**
 * Petin çevresinde uçuşanlardan biri: kalp, nota, uykunun Z'si, yağmur. Yeri petin saatinden hesaplanır ve onunla birlikte, ancak bir
 * piksel oynayınca yazılır: durmadan dönen animasyon, üç küçük Z için bütün sayfayı her karede çizdiriyordu
 */
function Float({ bit, order, beat, u, height }: { bit: Bit; order: number; beat: SharedValue<number[]>; u: number; height: number }) {
  const { how } = bit;
  const { ms, gap } = FLOAT[how];
  const size = 26 * bit.k * u;
  const place = useAnimatedStyle(() => {
    const t = beat.get()[LAST] - order * gap;
    const p = (((t % ms) + ms) % ms) / ms;
    if (how === 'yuksel') {
      // Çabuk çıkar, yavaşlayarak söner
      const q = 1 - (1 - p) * (1 - p);
      const born = Math.min(1, q / 0.18);
      return { opacity: q < 0.18 ? born : 1 - (q - 0.18) / 0.82, transform: [{ translateY: (q < 0.18 ? -5 * born : -5 - 31 * ((q - 0.18) / 0.82)) * u }, { scale: 0.6 + 0.4 * born }] };
    }
    if (how === 'parla') {
      const lit = 0.5 - 0.5 * Math.cos(p * 2 * Math.PI);
      return { opacity: lit, transform: [{ scale: 0.4 + 0.6 * lit }, { rotate: `${80 * p}deg` }] };
    }
    if (how === 'yag') return { opacity: 0.9 * (1 - p), transform: [{ translateY: 130 * u * p }] };
    return { opacity: 1, transform: [{ translateY: -2 * u * Math.cos((beat.get()[LAST] * Math.PI) / ms) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: bit.x * u - size / 2, top: (bit.y * height) / PET_H - size / 2 }, place]}>
      <Svg xml={bit.svg} width={size} height={size} />
    </Animated.View>
  );
}

const ZEDS = bitsOf('uyu');
/** Uyuyanın Z'leri sayfanın saatinden (vurus.ts) yükselir: bütün gece görünürler, bulutla ve rüyayla aynı çizimde oynarlar. Dinlenen sayfada ağırlaşırlar */
function Zeds({ width, height }: { width: number; height: number }) {
  const beat = useSharedValue<number[]>([...REST]);
  const every = useAwake() ? 2 : 8;
  useEffect(() => hear(n => {
    if (n % every === 0) beat.set(REST.map((x, i) => (i === LAST ? n * PULSE : x)));
  }), [every]);
  return ZEDS.map((b, i) => <Float key={i} bit={b} order={i} beat={beat} u={width / PET_W} height={height} />);
}

/** Örgü petin (doku.tsx) çevresinde uçuşanlar: duruşunu Kotlin kendi saatinden hesaplar, buradaki saat yalnız bunlar içindir ve onlar varken işler */
function Around({ pose, width, height }: { pose: Pose; width: number; height: number }) {
  // Uyuyanın Z'leri ayrıdır (Zeds)
  const bits = useMemo(() => (pose === 'uyu' ? [] : bitsOf(pose)), [pose]);
  const beat = useSharedValue<number[]>([...REST]);
  const rush = rushOf(bits, width);
  const slide = useSlide();
  const seen = useSharedValue(0);
  const tick = useCallback(() => {
    'worklet';
    const at = Date.now();
    const [t, was] = [at % DAY, beat.get()[LAST]];
    // Sayfa kayarken durur, bir dakikadır dokunulmamışsa dörtte bir sıklıkta çizilir (kit.tsx, useSlide)
    const y = slide ? slide.get() : 0;
    if (y !== seen.get()) return seen.set(y);
    if ((t - was) * rush < (slide && at - woke.get() > ASLEEP ? 4 : 1) && t >= was) return;
    beat.modify(v => {
      'worklet';
      v[LAST] = t;
      return v;
    });
  }, [rush, beat, slide, seen]);
  const frame = useFrameCallback(tick, false);
  useEffect(() => frame.setActive(bits.length > 0), [frame, bits]);
  if (pose === 'uyu') return <Zeds width={width} height={height} />;
  return <>{bits.map((b, i) => <Float key={pose + i} bit={b} order={i} beat={beat} u={width / PET_W} height={height} />)}</>;
}

export type Props = {
  kind: Kind;
  pose: Pose;
  outfit: Outfit;
  width: number;
  /** Ekranda ve hareket açık */
  running: boolean;
  feel?: Feel;
  /** Arada bu kadar yürür, genişliğinin katı */
  roam?: number;
  /** Yanındaki pet hangi yanda: arada ona döner */
  mate?: -1 | 0 | 1;
  /** Arada selam verir */
  greet?: boolean;
  sleepy?: boolean;
  /** Ayağının altında gölge: zemini olan sahnelerde */
  ground?: boolean;
  /** Birazdan gösterilecek pozlar: resimleri önceden yüklenir, geçişte boş kare görünmez */
  warm?: Pose[];
  /** Söylediği söz: değişince birkaç saniye eliyle koluyla anlatır */
  talk?: string;
};

function Dilimli({ kind, pose: wanted, outfit: worn, width, running, feel, roam = 0, mate = 0, greet = false, sleepy = false, ground = false, warm, talk }: Props) {
  const height = (width * PET_H) / PET_W;
  const still = useReducedMotion();
  // Uygulama arkadayken açık kalan sayfa da odakta sayılır
  const [front, setFront] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', x => setFront(x === 'active'));
    return () => sub.remove();
  }, []);
  const on = running && front && !still;
  const own = useFeel();
  const { lean, near, squash, tickle: itch, stroke } = feel ?? own;
  /** beat: ekrandaki duruş; next: son hesaplanan, kendi hafızasıyla */
  const [beat, next] = [useSharedValue<number[]>([...REST]), useSharedValue<number[]>([...REST])];
  const [gain, pop, saying] = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  useEffect(() => {
    if (talk) saying.set(withSequence(withTiming(1, { duration: 300 }), withDelay(2400, withTiming(0, { duration: 600 }))));
  }, [talk, saying]);
  // Poz değişince resim, küçük bir ezilip yaylanmanın en ezik anında değişir
  const [held, setHeld] = useState({ pose: wanted, outfit: worn });
  useEffect(() => {
    if (held.pose === wanted && held.outfit === worn) return;
    if (!on) return setHeld({ pose: wanted, outfit: worn });
    pop.set(withSequence(withTiming(0.7, { duration: 70 }), withSpring(0, { duration: 520, dampingRatio: 0.42 })));
    const timer = setTimeout(() => setHeld({ pose: wanted, outfit: worn }), 70);
    return () => clearTimeout(timer);
  }, [wanted, worn, held, on, pop]);
  const { pose, outfit } = held;
  const art = artOf(kind, pose, outfit);
  const wink = `${art}_kirp` in ART ? `${art}_kirp` : undefined;
  // Parçalarının resmi olan pet kukla olarak çizilir: kolları ve başı ayrı oynar, selamı el sallamaktır
  const layer = `katman_${art.slice(0, -4)}_`;
  const rig = RIGS[art]?.every(b => layer + b.part in ART) ? RIGS[art] : undefined;
  // Öteki pozların ve kolun öteki duruşlarının resmi sayfa oturduktan sonra yüklenir
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(timer);
  }, []);
  // Claude'un selamı el sallamaktır; ötekiler sevinen resmine geçer
  const hello = greet && pose === 'dur' && !(rig && kind === 'claude') ? artOf(kind, 'sevin', outfit) : undefined;
  /** Bu resmin hareket sırasında yerine geçenleri; sayfa oturmadan yüklenmez, o hareketler de yapılmaz */
  const swaps = useMemo<[number, string, number][]>(() => [...(hello ? ([[8, hello, 1]] as [number, string, number][]) : []), ...(settled && rig ? (SWAPS[art] ?? []) : [])], [hello, settled, rig, art]);
  const more = settled && !!rig && (rig.some(b => b.show === WAVE) || art in SWAPS);
  const who = useMemo<Who>(() => ({ kind, pose, roam, mate, greet: greet && pose === 'dur', sleepy, tiny: width < 110, more, rig: !!rig }), [kind, pose, roam, mate, greet, sleepy, width, more, rig]);
  const [jointed, swapping] = [!!rig, swaps.length > 0];

  /** Kuyruğu ayrı oynayan resim: ötekilerde kuyruk değeri ekranı değiştirmez, çizdirmez */
  const tailed = kind === 'kedi' && art.endsWith('_dur');
  // Uyuyanın Z'leri ayrıdır (Zeds)
  const bits = useMemo(() => (pose === 'uyu' ? [] : bitsOf(pose)), [pose]);
  const rush = rushOf(bits, width);
  const tick = useCallback(() => {
    'worklet';
    const t = Date.now() % DAY;
    // Saniyede 60 hesap yeter: 120 Hz ekranda her ikinci kare atlanır
    const [c, b] = [next.get(), beat.get()];
    if (Math.abs(t - c[LAST]) < 14) return;
    live(c, t, who, lean.get(), squash.get() + pop.get(), itch.get(), near.get(), stroke.get(), gain.get());
    if (jointed) limbs(c, t, who, lean.get(), squash.get() + pop.get(), itch.get(), near.get(), stroke.get(), gain.get(), saying.get());
    // Ekrana ancak bir piksel oynayacaksa yazılır: yavaş nefes sayfayı saniyede 60 kez değil, 10-25 kez çizdirir
    // Kuklanın parçaları: en çok oynayan kolun, bacağın ve başın ucunun kaç piksel gittiği
    let [arms, legs] = [0, 0];
    if (jointed) {
      arms = Math.max(Math.max(Math.abs(c[LIMB + ARM_L] - b[LIMB + ARM_L]), Math.abs(c[LIMB + ARM_R] - b[LIMB + ARM_R])) * (width < 110 ? 0.1 : 0.25), Math.abs(c[LIMB + HEAD] - b[LIMB + HEAD]) * (width < 110 ? 0.2 : 0.4));
      for (let i = LIMB + LEG_L; i <= LIMB + PAW; i++) if (i !== LIMB + PAW - 1) legs = Math.max(legs, Math.abs(c[i] - b[i]));
      arms = Math.max(arms, legs * (width < 110 ? 0.1 : 0.2), Math.abs(c[LIMB + PAW_UP] - b[LIMB + PAW_UP]) * 57, Math.abs(c[LIMB + WAVE_TURN] - b[LIMB + WAVE_TURN]) * 0.2);
    }
    // Parçalar ayrı ayrı oynar: en çok gideni sayılır, toplamı değil
    const turned = Math.max(Math.abs(c[TURN] - b[TURN]), tailed ? Math.abs(c[TAIL] - b[TAIL]) * 0.3 : 0, arms) * 0.0175;
    const moved = Math.max(Math.abs(c[SY] - b[SY]), Math.abs(c[DY] - b[DY]), turned) * height + Math.max(Math.abs(c[SX] - b[SX]), Math.abs(c[DX] + c[WALK] - b[DX] - b[WALK]), jointed ? 0 : Math.abs(c[BEND] - b[BEND])) * width;
    // Göz kapağı beş adımda iner: her ara değer için sayfa çizilmez
    const lids = c[BLINK] !== b[BLINK] && (c[BLINK] === 0 || c[BLINK] === 1 || Math.abs(c[BLINK] - b[BLINK]) >= 0.2);
    let swapped = c[ALT] !== b[ALT] || (c[ALT] > 0 && c[CODE] !== b[CODE]);
    // Kolun öteki resmine geçiş
    swapped ||= c[LIMB + WAVE] !== b[LIMB + WAVE] || c[LIMB + MOUTH] !== b[LIMB + MOUTH] || c[LIMB + ARM_R_ON] !== b[LIMB + ARM_R_ON];
    // Uçuşanlar bir nokta (yaklaşık üç piksel) gidince çizilir: Pet sayfasında saniyede 30, Bugün'deki Z'ler 10 kez
    if (moved < STEP && !lids && !swapped && (t - b[LAST]) * rush < 1 && t >= b[LAST]) return;
    beat.modify(v => {
      'worklet';
      for (let i = 0; i < 10; i++) v[i] = c[i];
      for (let i = LIMB; i < LIMB + LIMBS; i++) v[i] = c[i];
      v[CODE] = c[CODE];
      v[LAST] = t;
      return v;
    });
  }, [who, jointed, tailed, rush, lean, squash, itch, near, stroke, beat, next, gain, pop, saying, width, height]);
  const frame = useFrameCallback(tick, false);
  useEffect(() => {
    if (on) {
      frame.setActive(true);
      gain.set(withTiming(1, { duration: 500 }));
      return;
    }
    // Durunca düz hâline döner, sonra hesap da durur
    gain.set(withTiming(0, { duration: 180 }));
    const timer = setTimeout(() => frame.setActive(false), 260);
    return () => clearTimeout(timer);
  }, [on, frame, gain]);

  // Yatan ve boş köşe resimleri bükülmez
  const count = pose === 'uyu' || pose === 'gezi' || rig ? 0 : width >= 160 ? 8 : width >= 110 ? 5 : 3;
  const { waist, eyes } = SHAPE[kind];
  /** Tepenin genişliğin bir katı kayması için her eklemin dönmesi gereken derece */
  const per = count ? ((2 * width) / (((waist * height) / count) * count * (count + 1))) * (180 / Math.PI) : 0;

  const body = useAnimatedStyle(() => {
    const b = beat.get();
    return { transform: [{ translateX: (b[DX] + b[WALK]) * width }, { translateY: b[DY] * height }, { rotate: `${b[TURN]}deg` }, { scaleX: b[SX] }, { scaleY: b[SY] }] };
  });
  const joint = useAnimatedStyle(() => ({ transform: [{ rotate: `${beat.get()[BEND] * per}deg` }] }));
  const lid = useAnimatedStyle(() => ({ opacity: beat.get()[BLINK] }));
  const wag = useAnimatedStyle(() => ({ transform: [{ rotate: `${beat.get()[TAIL]}deg` }] }));
  const self = useAnimatedStyle(() => ({ opacity: swapping ? 1 - beat.get()[ALT] : 1 }));
  const shadow = useAnimatedStyle(() => {
    const b = beat.get();
    // Havadayken küçülüp solar, ezilince yayılır
    return { opacity: 1 + b[DY] * 5, transform: [{ translateX: (b[DX] + b[WALK]) * width }, { scaleX: b[SX] + b[DY] * 3 }] };
  });

  const full = { art, lid, width, height };
  const low = waist * height;
  // Kuyruğun kesildiği çizgi: p kuyruğun başladığı yerdeki, q onun yukarı uzatılmış noktası; iki kutunun da bir kenarı bu çizgidedir
  const cut = TAIL_CUT;
  const tilt = (Math.atan((cut.slope * width) / height) * 180) / Math.PI;
  const p = [cut.x * width, cut.top * height];
  const q = [p[0] - cut.slope * 0.1 * width, p[1] - 0.1 * height];
  // Kuyruk çizginin biraz solundan başlar: gövdeyle birleştiği yerde kesik, ince bir çizgi olarak görünmesin
  const lap = Math.max(0.75, 0.004 * width);
  const small = width < 130 ? 'resize' : 'auto';
  return (
    <View style={{ width, height }} pointerEvents="none">
      {ground ? <Animated.View style={[{ position: 'absolute', left: width * 0.14, top: height * 0.915, width: width * 0.72, height: height * 0.085, backgroundImage: 'radial-gradient(ellipse closest-side, #00000052, #00000000)' }, shadow]} /> : null}
      <Animated.View style={[{ width, height, transformOrigin: '50% 96%' }, body]}>
        <Animated.View style={[{ width, height }, self]}>
          {rig ? (
            rig.map(b => <Limb key={b.part} bone={b} art={layer + b.part} beat={beat} lid={lid} width={width} height={height} />)
          ) : !count ? (
            <Cut {...full} top={0} high={height} wide={width} />
          ) : tailed ? (
            <>
              <View style={{ position: 'absolute', top: low }}>
                <Cut {...full} top={low} high={p[1] - low + 1} wide={width * 0.77} />
              </View>
              {/* Gövde çizginin solunda kalır: altında kendi kuyruğu görünmez. Üstteki şerit de kuyruğun ucuna varmaz */}
              <View style={{ position: 'absolute', top: p[1], width, height: height - p[1], overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: q[0] - width, top: q[1] - p[1], width, height: height * 0.62, overflow: 'hidden', transformOrigin: '100% 0%', transform: [{ rotate: `${-tilt}deg` }] }}>
                  <Image source={ART[art]} resizeMode="contain" resizeMethod={small} fadeDuration={0} style={{ position: 'absolute', left: width - q[0], top: -q[1], width, height, transformOrigin: [q[0], q[1], 0], transform: [{ rotate: `${tilt}deg` }] }} />
                </View>
              </View>
              <Animated.View style={[{ position: 'absolute', width, height, transformOrigin: `${cut.root[0] * 100}% ${cut.root[1] * 100}%` }, wag]}>
                <View style={{ position: 'absolute', left: p[0] - lap, top: p[1], width: width * 0.42, height: height * 0.4, overflow: 'hidden', transformOrigin: '0% 0%', transform: [{ rotate: `${-tilt}deg` }] }}>
                  <Image source={ART[art]} resizeMode="contain" resizeMethod={small} fadeDuration={0} style={{ position: 'absolute', left: lap - p[0], top: -p[1], width, height, transformOrigin: [p[0] - lap, p[1], 0], transform: [{ rotate: `${tilt}deg` }] }} />
                </View>
              </Animated.View>
            </>
          ) : (
            <View style={{ position: 'absolute', top: low }}>
              <Cut {...full} top={low} high={height - low} wide={width} />
            </View>
          )}
          {count ? <Spine k={0} count={count} joint={joint} {...full} wink={wink} waist={waist} eyes={eyes} /> : null}
        </Animated.View>
        {swaps.map(([code, name, grow]) => <Swap key={name} code={code} art={name} grow={grow} beat={beat} width={width} height={height} />)}
        {(settled ? warm : undefined)?.map(p => artOf(kind, p, outfit)).filter(a => a !== art).map(a => <Image key={a} source={ART[a]} resizeMode="contain" resizeMethod={width < 130 ? 'resize' : 'auto'} fadeDuration={0} style={{ position: 'absolute', width, height, opacity: 0 }} />)}
      </Animated.View>
      {on ? (
        pose === 'uyu' ? <Zeds width={width} height={height} /> : bits.map((b, i) => <Float key={pose + i} bit={b} order={i} beat={beat} u={width / PET_W} height={height} />)
      ) : (
        // Hareket kapalıyken ana ekrandaki ilk kare
        <View style={{ position: 'absolute' }}>
          <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PET_W} ${PET_H}">${motionOf(kind, pose, outfit).frames[0].over}</svg>`} width={width} height={height} />
        </View>
      )}
    </View>
  );
}

/** Yeni APK'da tek doku olarak bükülen pet (doku.tsx); o görünüm yoksa ya da resmini okuyamadıysa dilimler */
export function Canli(p: Props) {
  const [whole, setWhole] = useState(meshes);
  return whole ? <Doku {...p} Around={Around} onFail={() => setWhole(false)} /> : <Dilimli {...p} />;
}

/**
 * Peti sevmek: basınca parmağa doğru eğilip hafifçe ezilir, yana doğru okşarken parmağı izler, bırakınca yaylanarak döner.
 * part: dokunulan yer, tepeden 0, ayaktan 1. Dikey kaydırma sayfanındır.
 */
export function Sev({ feel, width, height, onPat, onHug, label, hint, children }: { feel: Feel; width: number; height: number; onPat: (part: number) => void; onHug: () => void; label: string; hint?: string; children: ReactNode }) {
  const { lean, squash, stroke: stroked } = feel;
  const stroke = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-16, 16],
    onActivate: () => {
      stroked.set(withTiming(1, { duration: 220 }));
    },
    onUpdate: e => {
      lean.set(Math.max(-1, Math.min(1, (e.x - width / 2) / (width * 0.45))));
    },
    onDeactivate: e => {
      // Gözünü hemen açmaz: tadı biraz daha sürer
      stroked.set(withDelay(250, withTiming(0, { duration: 450 })));
      lean.set(withSpring(0, BACK));
      squash.set(withSpring(0, BACK));
      if (Math.abs(e.translationX) > 28) scheduleOnRN(onPat, e.y / height);
    },
  });
  const press = (e: GestureResponderEvent) => {
    lean.set(withSpring(Math.max(-1, Math.min(1, (e.nativeEvent.locationX - width / 2) / (width * 0.45))) * 0.6, { duration: 260, dampingRatio: 0.8 }));
    squash.set(withSpring(0.28, { duration: 220, dampingRatio: 0.7 }));
  };
  const release = () => {
    lean.set(withSpring(0, BACK));
    squash.set(withSpring(0, BACK));
  };
  return (
    <GestureDetector gesture={stroke}>
      <Animated.View>
        <Tap onPressIn={press} onPressOut={release} onPress={e => { buzz('sec'); onPat(e.nativeEvent.locationY / height); }} onLongPress={() => { buzz('tut'); onHug(); }} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} style={{ width, height }}>
          {children}
        </Tap>
      </Animated.View>
    </GestureDetector>
  );
}
