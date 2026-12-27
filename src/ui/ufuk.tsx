import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { artOf, PET_H, PET_W, plainOf, type Pose } from '@/core/character';
import { roamOf } from '@/core/doku';
import { dreamOf } from '@/core/ogun';
import { ACT_MS, petOf, staysUp } from '@/core/pet';
import { airAt, drift, fall, fallOf, hillsAt, horizon } from '@/core/scenes';
import { awayOf, hiddenIn, type Partner, type State } from '@/core/store';
import { nowOf } from '@/core/weather';
import { useAwake, useLook, useSlide } from './kit';
import { Press, usePage, useSettled, useVisible } from './motion';
import { Bound } from './cam';
import { Canli } from './canli';
import { reachOf } from './doku';
import { useNow } from './plan';
import { Ruya } from './ruya';
import { Svg } from './svg';
import { PULSE, hear } from './vurus';

/** Çizimin yuvarlak köşeleri ekranın dışında kalsın */
const SPILL = 28;

/** O anki gökyüzü, sayfa başlığının arkasına: Ufuk widget'ının yazısız hâli. Güneş ve ay gerçekten oldukları yerde. sea: tepeler yerine deniz. at: başka bir an. clear: bulutu ve yağışı Clouds çizer. fine: hava ne olursa olsun açık gök */
export function Horizon({ high, sea, at, clear, fine }: { high: number; sea?: boolean; at?: number; clear?: boolean; fine?: boolean }) {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const page = usePage();
  const state = useMemo(() => (fine ? { ...page, weather: null } : page), [page, fine]);
  const tick = useNow(useIsFocused());
  const now = at ?? tick;
  // İlk karede yalnızca göğün rengi: açılış resmin çizilmesini beklemez
  const drawn = useSettled();
  const look = useLook();
  const [w, h] = [Math.round(width) + 2 * SPILL, high + 2 * SPILL];
  const xml = useMemo(() => horizon({ ...state, pet: { ...state.pet, visit: false } }, w, h, now, {}, true, sea ? 3 : clear ? 4 : 2, top).svg, [w, h, sea, clear, top, Math.floor(now / 300000), state.weather, state.place, look]);
  if (!drawn) return <LinearGradient colors={airAt(state, now)} style={{ height: high }} />;
  return (
    <View style={{ position: 'absolute', left: -SPILL, top: -SPILL }}>
      <Svg xml={xml} width={w} height={h} />
    </View>
  );
}

/** Kendini span boyunca tekrar eden katmanı sayfanın vuruşunda (vurus.ts) küçük adımlarla gezdirir: sürekli oynatım ekranı saniyede 120 kez çizdirirdi. speed: saniyede nokta. go: elle iter */
function useDrift(span: number, speed: number, running: boolean) {
  const at = useSharedValue(-span / 2);
  const went = useRef(-span / 2);
  const slide = useSlide();
  const seen = useRef(0);
  const awake = useAwake();
  const go = (by: number) => {
    went.current = ((((went.current + by) % span) + span) % span) - span;
    at.set(went.current);
  };
  // İki vuruşta bir yeter; sert rüzgârın bulutu ve yağış, adımı göze batmasın diye her vuruşta
  const every = Math.abs(speed) > 14 ? 1 : 2;
  useEffect(() => {
    if (!running || !awake) return;
    return hear(beat => {
      if (beat % every) return;
      // Sayfa kayarken bekler
      const y = slide?.get() ?? 0;
      const moving = y !== seen.current;
      seen.current = y;
      if (!moving) go((speed * every * PULSE) / 1000);
    });
  }, [running, awake, span, speed, every]);
  return [at, go] as const;
}

/** Göğün önünde oynayanlar: gerçek rüzgârın hızında ve yönünde süzülen bulutlar, yağıyorsa yağmur ya da kar. Sahneden ayrıdırlar, sahne her adımda yeniden boyanmaz. at: gök sarılırken bulutlar uçar */
export function Clouds({ high, at }: { high: number; at?: number }) {
  const { width } = useWindowDimensions();
  const state = usePage();
  const running = [useVisible(), state.motion, !useReducedMotion()].every(Boolean);
  const tick = useNow(useIsFocused());
  const now = at ?? tick;
  const drawn = useSettled();
  const [w, h] = [Math.round(width) + 2 * SPILL, high + 2 * SPILL];
  const hour = nowOf(state.weather, now);
  const code = hour?.code ?? 0;
  const clouds = useMemo(() => drift(state, now, w, h), [w, h, Math.floor(now / 900000), state.weather, state.place]);
  const drops = useMemo(() => fall(code, w, h), [code, w, h]);
  // Güneye bakan gökte doğudan esen sağa götürür
  const push = Math.sin(((hour?.dir ?? 270) * Math.PI) / 180);
  const speed = Math.sign(push || 1) * Math.max(0.7, Math.abs(push)) * Math.min(18, 5 + 1.3 * (hour?.wind ?? 1));
  const [x, go] = useDrift(w, speed, running && !!clouds);
  const [y] = useDrift(h, fallOf(code) === 'Kar' ? 42 : 760, running && !!drops);
  const before = useRef(now);
  useEffect(() => {
    go(((now - before.current) / 900000) * speed);
    before.current = now;
  }, [now]);
  const across = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const down = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  if (!drawn) return null;
  return (
    // Yağış uzaktaki tepelerin ardında biter, kartların üstüne taşmaz
    <Bound style={{ position: 'absolute', left: -SPILL, top: -SPILL, width: w, height: hillsAt(h * 0.8, h) + 8, overflow: 'hidden' }}>
      {clouds ? (
        <Animated.View style={across}>
          <Svg xml={clouds} width={2 * w} height={h} />
        </Animated.View>
      ) : null}
      {drops ? (
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, down]}>
          <Svg xml={drops} width={w} height={2 * h} />
        </Animated.View>
      ) : null}
    </Bound>
  );
}

/** Petin kutusu ve çevresinde çizebildiği pay (sol, üst, sağ, alt): petin kendi görünümü de bu kadar taşar (doku.tsx) */
const boxOf = (width: number) => ({ width, height: (width * PET_H) / PET_W });
const spillOf = (width: number, roam: number): [number, number, number, number] => {
  const [side, top, low] = reachOf(width, roam);
  return [Math.ceil(side), Math.ceil(top), Math.ceil(side), Math.ceil(low)];
};
/** Sayfanın tepesinde sevinci bu kadar sürer */
const CHEER = 5000;
const CHEERS: Pose[] = ['sevin'];

/** Tepede bekleyen pet; dokununca sayfası açılır. Gezideyken ve saklanırken yoktur. Tek başınayken arada birkaç adım gezinir, selam verir; mate: yanında karşının peti var, arada ona döner */
export function Buddy({ state, now, width, running, mate = 0 }: { state: State; now: number; width: number; running: boolean; mate?: 0 | 1 }) {
  const { kind, name, act } = state.pet;
  // Biten işe kısaca sevinir, sonra durulur
  const [, look] = useState(0);
  useEffect(() => {
    const left = act ? act.at + CHEER - Date.now() : 0;
    if (left <= 0) return;
    const timer = setTimeout(() => look(x => x + 1), left + 60);
    return () => clearTimeout(timer);
  }, [act]);
  const at = Math.max(now, Date.now());
  const { pose, outfit } = petOf(state, act && at > act.at + CHEER ? Math.max(at, act.at + ACT_MS) : at, {});
  const hour = new Date(now).getHours();
  // Rüyası uyurkendir; yanında arkadaşının peti varken görmez. Gün içinde saatte bir yeniden bakılır
  const dream = useMemo(() => (pose === 'uyu' && !mate ? dreamOf(state, now) : null), [pose, mate, state, Math.floor(now / 3600000)]);
  if (awayOf(state.pet, now) || hiddenIn(state.pet, now)) return null;
  return (
    <Press onPress={() => router.navigate('/pet')} accessibilityRole="button" accessibilityLabel={`${name}${dream ? `: ${dream.say}` : ''}, sayfasını aç`}>
      {/* Bulut petin arkasında, başının üstünde: solunda günün yazısı, daha yukarıda yeni sürümün ve masa saatinin düğmeleri durur */}
      {dream ? <View style={{ position: 'absolute', left: -width * 0.17, top: -width * 0.45 }} pointerEvents="none"><Ruya dream={dream} height={width * 0.68} running={running && state.motion} /></View> : null}
      {/* Gezinirken, el sallarken ve zıplarken kutusunun dışına çıkar: o kadar pay */}
      <Bound style={boxOf(width)} spill={spillOf(width, mate ? 0 : 0.35)}>
        <Canli kind={kind} pose={pose} outfit={outfit} width={width} running={running && state.motion} mate={mate} roam={mate ? 0 : roamOf(artOf(kind, pose, outfit))} greet={!mate} sleepy={hour >= 21 && !staysUp(state, now)} warm={CHEERS} />
      </Bound>
    </Press>
  );
}

/** Karşıdakinin peti, son bilinen kıyafetiyle */
export function Friend({ who, width, running }: { who: Partner; width: number; running: boolean }) {
  return (
    <Bound style={boxOf(width)} spill={spillOf(width, 0)}>
      <Canli kind={who.kind} pose="dur" outfit={who.outfit ?? plainOf(who.kind)} width={width} running={running} mate={-1} />
    </Bound>
  );
}
