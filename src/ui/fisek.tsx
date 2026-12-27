import { useEffect, useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, cubicBezier, makeMutable, useAnimatedReaction, useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { SHELLS, countIn, countOf, shellOf, type Fest } from '@/core/fisek';
import { hillsAt } from '@/core/scenes';
import { usePick } from '@/core/store';
import { s } from './kit';
import { useVisible } from './motion';
import { Svg } from './svg';

/**
 * Havai fişek gecesi, Bugün'ün göğünde: dokunulan yere tepelerin ardından bir roket kalkar, yavaşlar, parmağın olduğu yerde patlar.
 * Hiçbir kıvılcım ayrı parça değildir: roket başına dört hazır resim (iz, ışık, saçılan çizgiler, asılı kalan uçlar) arayüz iş parçacığında
 * yer değiştirir, büyür ve söner; React'e yalnızca biten roketin sıradaki resmini seçmek için uğranır. Kimse dokunmazken hiçbir şey oynamaz.
 * Yalnızca o akşam kurulur (festOf); Fisek göğün önünde durur, Dokun sayfanın içindeki boş göğü dinler.
 */
const MOST = 5;
/** Sahne ekrandan bu kadar taşar (ufuk.tsx) */
const SPILL = 28;
/** Başlığın altında, sıcaklığın üstünde kalan boş göğün boyu */
const BAND = 82;
/** Dokunuşu dinlenen o boş gök, sayfanın içinde */
export const EMPTY_SKY = { position: 'absolute', left: -16, right: -16, top: 0, height: BAND } as const;
const SIZE = 176;
const OUT = cubicBezier(0.23, 1, 0.32, 1);

/** x0, y0: kalktığı yer; rise, life: tırmanış ve patlamanın süresi (ms); k: boyu; drag: kıvılcımı yavaşlatan hava; drop: süzülme hızı; still: hareket kapalı, yerinde belirip söner */
type Shot = { x: number; y: number; x0: number; y0: number; rise: number; life: number; k: number; turn: number; drag: number; drop: number; still: boolean };
const SHOTS = Array.from({ length: MOST }, () => makeMutable<Shot>({ x: 0, y: 0, x0: 0, y0: 0, rise: 0, life: 0, k: 1, turn: 0, drag: 4, drop: 0, still: false }));
/** Her roketin saati: kalkıştan beri ms */
const CLOCKS = Array.from({ length: MOST }, () => makeMutable(0));
const turn = makeMutable(0);
/** Göğe dokunulabildiği bir kez gösterilir */
let hinted = false;

/** Sıradaki roketi (x, y)'ye yollar; beşi de havadaysa en eskisi yeniden kalkar */
function fire(x: number, y: number, ground: number, still: boolean, k: number) {
  'worklet';
  const i = turn.get();
  turn.set((i + 1) % MOST);
  const rise = still ? 0 : 400 + Math.max(0, ground - y) * 2.2;
  const life = still ? 1300 : 1900 + Math.random() * 500;
  SHOTS[i].set({ x, y, x0: x + (Math.random() - 0.5) * 80, y0: ground + 8, rise, life, k: k * (0.7 + Math.random() * 0.4), turn: Math.random() * 360, drag: 3.6 + Math.random() * 1.6, drop: 14 + Math.random() * 12, still });
  CLOCKS[i].set(0);
  // Hareket azaltılmışken de sönerek gider: durağan hâli still verir
  CLOCKS[i].set(withTiming(rise + life, { duration: rise + life, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
}
/** Patlamadan beri saniye; tırmanırken ve bitince -1 */
function since(ms: number, q: Shot) {
  'worklet';
  const after = ms - q.rise;
  return after < 0 || after >= q.life ? -1 : after / 1000;
}
/** Kıvılcımlar hava direnciyle yayılır, asılı kalır, süzülür: [yayılma 0-1, düşüş] */
function spread(sec: number, q: Shot): [number, number] {
  'worklet';
  if (q.still) return [1, 0];
  const grow = 1 - Math.exp(-q.drag * sec);
  return [grow, q.drop * (sec - grow / q.drag)];
}
const part = (v: number) => {
  'worklet';
  return Math.max(0, Math.min(1, v));
};

const svg = (box: string, inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>`;
const TRAIL = svg('0 0 12 64', '<defs><linearGradient id="iz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3D2"/><stop offset="0.3" stop-color="#FFC977" stop-opacity="0.7"/><stop offset="1" stop-color="#FF9E57" stop-opacity="0"/></linearGradient></defs><path d="M6 2L7.5 8L6 64L4.5 8Z" fill="url(#iz)"/><circle cx="6" cy="4" r="4" fill="#FFE3A6" fill-opacity="0.35"/><circle cx="6" cy="4" r="2.1" fill="#FFFDF2"/>');
const GLOW = svg('0 0 100 100', '<defs><radialGradient id="isik" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.25" stop-color="#FFF1CC" stop-opacity="0.7"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#isik)"/>');
const LIGHT = svg('0 0 300 110', '<defs><radialGradient id="yer" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFEFCB" stop-opacity="0.6"/><stop offset="1" stop-color="#FFEFCB" stop-opacity="0"/></radialGradient></defs><ellipse cx="150" cy="55" rx="150" ry="55" fill="url(#yer)"/>');

const at = (size: number, high = size) => ({ position: 'absolute', left: -size / 2, top: -high / 2, width: size, height: high }) as const;

/** Bir roket ve patlaması. Bitince sıradaki biçime ve renge geçer: art arda atılanlar birbirine benzemez */
function Shell({ i }: { i: number }) {
  const [look, setLook] = useState(i);
  const [t, shot] = [CLOCKS[i], SHOTS[i]];
  const [lines, tips] = useMemo(() => {
    const drawn = shellOf(look);
    return [svg('-50 -50 100 100', drawn.lines), svg('-50 -50 100 100', drawn.tips)];
  }, [look]);
  useAnimatedReaction(
    () => t.get() >= shot.get().rise + shot.get().life,
    (done, was) => {
      if (done && was === false) scheduleOnRN(setLook, (look + 3) % SHELLS.length);
    },
  );
  // Tırmandıkça yavaşlar, izi kısalır
  const trail = useAnimatedStyle(() => {
    const q = shot.get();
    const u = q.rise ? Math.min(1, t.get() / q.rise) : 1;
    const way = 1 - (1 - u) ** 3;
    return { opacity: u >= 1 ? 0 : Math.min(1, u * 10, (1 - u) * 5), transform: [{ translateX: q.x0 + (q.x - q.x0) * way }, { translateY: q.y0 + (q.y - q.y0) * way }, { rotate: `${Math.atan2(q.x - q.x0, q.y0 - q.y)}rad` }, { scaleY: 0.25 + 0.75 * (1 - u) ** 2 }] };
  });
  // Roket yoldayken parmağın altında küçük bir ışık, varınca parlama
  const glow = useAnimatedStyle(() => {
    const q = shot.get();
    const after = t.get() - q.rise;
    const flash = after / 260;
    const [o, k] = after < 0 ? [0.5, 0.16] : after >= q.life || flash >= 1 || q.still ? [0, 1] : [(1 - flash) ** 2, q.k * (0.5 + 1.3 * flash)];
    return { opacity: o, transform: [{ translateX: q.x }, { translateY: q.y }, { scale: k }] };
  });
  const rays = useAnimatedStyle(() => {
    const q = shot.get();
    const sec = since(t.get(), q);
    const [grow, fall] = spread(Math.max(0, sec), q);
    const long = q.life / 1000;
    const o = sec < 0 ? 0 : q.still ? Math.min(1, sec * 8) * part((long - sec) / (long * 0.6)) : part(1 - (sec - 0.22) / 0.55);
    return { opacity: o, transform: [{ translateX: q.x }, { translateY: q.y + fall }, { rotate: `${q.turn}deg` }, { scale: q.k * (0.04 + 0.96 * grow) }] };
  });
  // Uçlar asılı kalır, titreyerek söner; çizgilerden biraz ağırdır
  const dots = useAnimatedStyle(() => {
    const q = shot.get();
    const sec = since(t.get(), q);
    const [grow, fall] = spread(Math.max(0, sec), q);
    const long = q.life / 1000;
    const o = sec < 0 ? 0 : Math.min(1, sec * 14) * part((long - sec) / (long * 0.5)) * (sec > long * 0.45 && !q.still ? 0.78 + 0.22 * Math.sin(sec * 44) : 1);
    return { opacity: o, transform: [{ translateX: q.x }, { translateY: q.y + fall * 1.15 }, { rotate: `${q.turn}deg` }, { scale: q.k * (0.04 + 0.96 * grow) }] };
  });
  return (
    <>
      <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: -6, top: -4, width: 12, height: 64, transformOrigin: '6px 4px' }, trail]}>
        <Svg xml={TRAIL} width={12} height={64} />
      </Animated.View>
      <Animated.View renderToHardwareTextureAndroid style={[at(120), glow]}>
        <Svg xml={GLOW} width={120} height={120} />
      </Animated.View>
      <Animated.View renderToHardwareTextureAndroid style={[at(SIZE), rays]}>
        <Svg xml={lines} width={SIZE} height={SIZE} />
      </Animated.View>
      <Animated.View renderToHardwareTextureAndroid style={[at(SIZE), dots]}>
        <Svg xml={tips} width={SIZE} height={SIZE} />
      </Animated.View>
    </>
  );
}

/** Sayım: yılın son on saniyesinde 10…1, sonra beş dakika 0, başka zaman -1. Tik saymaz, her saniyenin başında telefonun saatini okur: ortasında açılınca da, uygulama akşamdan beri açıkken de, saat ayarlanırsa da doğrudur */
function useCount(on: boolean): number {
  const [left, setLeft] = useState(() => (on ? countOf(Date.now()) : -1));
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = Date.now();
      const count = countOf(now);
      setLeft(count);
      const start = countIn(now);
      // Beklerken en çok bir dakika uyur
      timer = setTimeout(tick, count > 0 ? 1008 - (now % 1000) : Math.max(16, Math.min(60000, start > 0 ? start : 60000)));
    };
    tick();
    return () => clearTimeout(timer);
  }, [on]);
  return left;
}

const groundOf = (high: number) => hillsAt((high + 2 * SPILL) * 0.8, high + 2 * SPILL) - SPILL;
/** Hareket kapalı: telefondan ya da uygulamadan */
export const useCalm = () => [useReducedMotion(), !usePick(x => x.motion)].some(Boolean);

/** Göğün önündeki fişekler, sayım ve yıl. onYear: gece yarısı oldu, sayfa selamını yenilesin */
export function Fisek({ fest, high, onYear }: { fest: Fest; high: number; onYear: () => void }) {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const visible = useVisible();
  const calm = useCalm();
  const left = useCount(!!fest.year && visible);
  const [ground, mid] = [groundOf(high), top + 70 + BAND / 2];
  const [hint, setHint] = useState(false);
  const year = left === 0;
  useEffect(() => {
    if (!year || !visible) return;
    onYear();
    // Yıl gelince gök kendiliğinden dolar: önce üçü birden, sonra birer birer
    const timers = Array.from({ length: 16 }, (_, j) => setTimeout(() => scheduleOnUI(fire, width * (0.12 + 0.76 * ((j * 0.618) % 1)), mid + (((j * 7) % 5) - 2) * 20 - 8, ground, calm, j % 4 ? 1 : 1.3), j < 3 ? j * 140 : 300 + (j - 2) * 620));
    return () => timers.forEach(clearTimeout);
  }, [year, visible]);
  // Açıklama yok: bir parmak izi belirir, roket oraya kalkar
  useEffect(() => {
    if (hinted || !visible || left >= 0) return;
    const timer = setTimeout(() => {
      hinted = true;
      setHint(true);
      scheduleOnUI(fire, width * 0.6, mid, ground, calm, 1.1);
    }, 1500);
    return () => clearTimeout(timer);
  }, [visible, left >= 0]);
  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), 900);
    return () => clearTimeout(timer);
  }, [hint]);
  // Tepelere düşen ışık: en taze patlamanın altında bir an
  const light = useAnimatedStyle(() => {
    let [o, x] = [0, 0];
    for (let i = 0; i < MOST; i++) {
      const q = SHOTS[i].get();
      const sec = since(CLOCKS[i].get(), q);
      const a = sec < 0 ? 0 : Math.min(1, sec * 20) * Math.exp(-sec * 3.2);
      if (a > o) [o, x] = [a, q.x];
    }
    return { opacity: o, transform: [{ translateX: x }, { translateY: ground + 14 }] };
  });
  const big = [s.huge, { color: '#F8FCFF', textAlign: 'center', textShadowColor: '#FFD98A99', textShadowRadius: 22, textShadowOffset: { width: 0, height: 0 } }] as const;
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width, height: high }} pointerEvents="none">
      <Animated.View renderToHardwareTextureAndroid style={[at(300, 110), light]}>
        <Svg xml={LIGHT} width={300} height={110} />
      </Animated.View>
      {Array.from({ length: MOST }, (_, i) => (
        <Shell key={i} i={i} />
      ))}
      {left >= 0 ? (
        <Animated.View key={left} accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, top: mid - 56, height: 112, justifyContent: 'center', animationName: { from: { opacity: 0, transform: [{ scale: calm ? 1 : year ? 0.6 : 1.5 }] } }, animationDuration: year ? 700 : 300, animationTimingFunction: OUT }}>
          <Text style={[big, year ? { fontSize: 78, lineHeight: 90, letterSpacing: -2 } : { fontSize: 96, lineHeight: 108, letterSpacing: -3 }]}>{year ? fest.year : left}</Text>
        </Animated.View>
      ) : null}
      {hint ? (
        <Animated.View style={{ position: 'absolute', left: width * 0.6 - 21, top: mid - 21, width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: '#FFFFFFD9', backgroundColor: '#FFFFFF2E', animationName: { from: { opacity: 0, transform: [{ scale: calm ? 1 : 1.5 }] }, '25%': { opacity: 1, transform: [{ scale: calm ? 1 : 0.9 }] }, '60%': { opacity: 1, transform: [{ scale: 1 }] }, to: { opacity: 0, transform: [{ scale: calm ? 1 : 1.25 }] } }, animationDuration: 800, animationTimingFunction: 'ease-out', animationFillMode: 'both' }} />
      ) : null}
    </View>
  );
}

/** Boş göğü dinler: her parmak bir roket. Dokunuşu tutmaz, sayfa buradan başlayarak da kayar. Sıcaklıktan ve petten önce konur, onların dokunuşu kendilerinde kalır */
export function Dokun({ high }: { high: number }) {
  const calm = useCalm();
  const ground = groundOf(high);
  const tap = useTapGesture({
    onTouchesDown: e => {
      for (let i = 0; i < e.changedTouches.length; i++) fire(e.changedTouches[i].absoluteX, e.changedTouches[i].absoluteY, ground, calm, 1);
    },
  });
  return (
    <GestureDetector gesture={tap}>
      <View style={EMPTY_SKY} />
    </GestureDetector>
  );
}
