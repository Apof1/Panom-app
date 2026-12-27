import { useEffect, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, makeMutable, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { nightCode, type MeteorNight } from '@/core/goktasi';
import { meteorsFrom } from '@/core/scenes';
import { usePick } from '@/core/store';
import { clockAt } from '@/core/weather';
import { change } from '@/core/widgets';
import { EMPTY_SKY, useCalm } from './fisek';
import { Coming } from './istasyon';
import { Bound } from './cam';
import { useVisible } from './motion';
import { Svg } from './svg';

/**
 * Göktaşı gecesi, uygulamanın göğünde: göktaşı gerçek çıkış noktasından uzağa doğru kayar, o noktaya yakınsa kısa, uzaksa uzun iz bırakır.
 * Sayfa dururken dakikada bir iki kez kendiliğinden geçer, dokununca hemen; aradaki sürede hiçbir şey çizilmez. Yalnızca o gece ve bakılan sayfada kurulur.
 */
type Source = NonNullable<ReturnType<typeof meteorsFrom>>;
const MOST = 4;
/** İki göktaşı arası, ms: en az ve üstüne eklenen */
const [REST, MORE] = [20000, 25000];
/** Resmin eni ve boyu; başı sağ ucundan 8 geride */
const [LONG, WIDE] = [140, 16];

/** x, y: başladığı yer; ux, uy: yönü; way: yolu; k: boyu; still: hareket kapalı, yolunun ortasında belirip söner */
type Fall = { x: number; y: number; ux: number; uy: number; way: number; k: number; still: boolean };
const FALLS = Array.from({ length: MOST }, () => makeMutable<Fall>({ x: 0, y: 0, ux: 1, uy: 0, way: 0, k: 1, still: false }));
/** Her birinin saati, 0-1; 1: geçti */
const CLOCKS = Array.from({ length: MOST }, () => makeMutable(1));
const turn = makeMutable(0);

/** (x, y)'den bir göktaşı geçirir */
export function streak(x: number, y: number, from: Source, still: boolean) {
  'worklet';
  const i = turn.get();
  turn.set((i + 1) % MOST);
  const mid = Math.min(y, from.ground - 24);
  const far = Math.max(1, Math.hypot(x - from.x, mid - from.y));
  const [ux, uy] = [(x - from.x) / far, (mid - from.y) / far];
  const way = Math.max(80, Math.min(240, far * 0.7));
  // Tepelerin önüne düşmez
  const after = uy > 0.02 ? Math.min(way * 0.55, (from.ground - 6 - mid) / uy) : way * 0.55;
  const before = way * 0.45;
  FALLS[i].set({ x: x - ux * before, y: mid - uy * before, ux, uy, way: before + after, k: Math.min(1, way / 190) * (0.75 + Math.random() * 0.35), still });
  CLOCKS[i].set(0);
  // Hareket azaltılmışken de sönerek gider: durağan hâli still verir
  const ms = still ? 1100 : 380 + way * 1.7;
  CLOCKS[i].set(withTiming(1, { duration: ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
}

const STREAK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LONG} ${WIDE}"><defs><linearGradient id="iz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#BFE3FF" stop-opacity="0"/><stop offset="0.7" stop-color="#DDF0FF" stop-opacity="0.65"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient><radialGradient id="bas" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.6"/><stop offset="1" stop-color="#CFE9FF" stop-opacity="0"/></radialGradient></defs><circle cx="131.5" cy="8" r="6" fill="url(#bas)"/><path d="M0 8L128 6.6Q133.6 8 128 9.4Z" fill="url(#iz)"/></svg>`;

function Fall({ i }: { i: number }) {
  const [t, fall] = [CLOCKS[i], FALLS[i]];
  const style = useAnimatedStyle(() => {
    const q = fall.get();
    const v = t.get();
    const go = (q.still ? 0.6 : v) * q.way;
    return { opacity: v >= 1 ? 0 : Math.min(1, v * 6) * Math.min(1, (1 - v) * 2.6), transform: [{ translateX: q.x + q.ux * go }, { translateY: q.y + q.uy * go }, { rotate: `${Math.atan2(q.uy, q.ux)}rad` }, { scale: q.k }] };
  });
  return (
    <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 8 - LONG, top: -WIDE / 2, width: LONG, height: WIDE, transformOrigin: `${LONG - 8}px ${WIDE / 2}px` }, style]}>
      <Svg xml={STREAK} width={LONG} height={WIDE} />
    </Animated.View>
  );
}

/** Göğün önünde, bulutların arkasında geçenler */
export function Meteors({ from, high }: { from: Source; high: number }) {
  const { width } = useWindowDimensions();
  const visible = useVisible();
  const calm = useCalm();
  const source = useRef(from);
  source.current = from;
  const running = visible && !calm && from.open;
  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const pass = () => {
      scheduleOnUI(streak, width * (0.12 + 0.76 * Math.random()), high * (0.26 + 0.3 * Math.random()), source.current, false);
      timer = setTimeout(pass, REST + MORE * Math.random());
    };
    timer = setTimeout(pass, 1600);
    return () => clearTimeout(timer);
  }, [running, width, high]);
  if (!visible) return null;
  return (
    // Kayan yıldız yalnız göğün bandını boyatır, bütün sayfayı değil
    <Bound style={{ position: 'absolute', left: 0, top: 0, width, height: high }}>
      {FALLS.map((_, i) => (
        <Fall key={i} i={i} />
      ))}
    </Bound>
  );
}
/** Boş göğe değen her parmak bir göktaşı; sayfada Dokun'un (fisek.tsx) yerine durur */
export function MeteorTouch({ from }: { from: Source }) {
  const calm = useCalm();
  const tap = useTapGesture({
    onTouchesDown: e => {
      for (let i = 0; i < e.changedTouches.length; i++) streak(e.changedTouches[i].absoluteX, e.changedTouches[i].absoluteY, from, calm);
    },
  });
  return (
    <GestureDetector gesture={tap}>
      <View style={EMPTY_SKY} />
    </GestureDetector>
  );
}

/** Kadranın altında bu gecenin sözü: ne zaman, ne yana bakılacağı */
export function Shower({ night, now }: { night: MeteorNight; now: number }) {
  const [weather, bell] = [usePick(x => x.weather), usePick(x => x.meteors)];
  const live = now >= night.from;
  const cloudy = (nightCode(weather, night, now) ?? 0) > 2;
  const side = night.side.charAt(0).toLocaleUpperCase('tr') + night.side.slice(1);
  return (
    <Coming
      icon="meteor"
      title={`${night.name} göktaşı yağmuru`}
      head={live ? `Şimdi ${night.side} bak` : `Bu gece ${clockAt(night.from)}n sonra`}
      line={live ? (cloudy ? 'Gök bulutlu' : `Karanlıkta saatte ${night.many} göktaşı`) : `${side} bak, ${cloudy ? 'gök bulutlu olacak' : `karanlıkta saatte ${night.many}`}`}
      bell={bell}
      name="Göktaşı gecelerini"
      note="Gök açıksa akşamdan haber verir."
      put={meteors => change(x => ({ ...x, meteors }), [])}
    />
  );
}
