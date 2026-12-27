import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, View, useWindowDimensions } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { lastAddress } from '@/app/+native-intent';
import { counts } from '@/core/dokunus';
import { addDays } from '@/core/plan';
import { dayKey, type State } from '@/core/store';
import { setFont } from '@/core/svg';
import { change } from '@/core/widgets';
import { BAND, RIM, hanging, hangs, leafWords, newBlock, pageOf, tonesOf } from '@/core/yaprak';
import { feel } from './dokun';
import { useCalm } from './fisek';
import { useSlide } from './kit';
import { Burst } from './kutla';
import { Svg } from './svg';

/** Uygulamadan son çıkış. Ondan sonra gelen adres (widget'taki “+”, bildirim) bu açılışı başka bir iş için istemiştir: yaprak araya girmez */
let left = 0;
AppState.addEventListener('change', x => {
  if (x === 'background') left = Date.now();
});
const wanted = () => lastAddress.at > left && lastAddress.url.includes('?');

/**
 * Dünün yaprağı, o sabah Bugün'e ilk bakışta asılır. on: sayfa önde ve bugünde, fişek yok.
 * Yaprağın dışına her dokunuş, kaydırma ve sayfadan çıkış onu düşürür; o gün bir daha gelmez.
 */
export function useLeaf(state: State, on: boolean) {
  /** Asılı duranın günü */
  const [day, setDay] = useState('');
  const [falls, setFalls] = useState(false);
  const own = useRef(false);
  const torn = () => void change(s => ({ ...s, leaf: { ...s.leaf, torn: dayKey(Date.now()) } }), []).catch(() => undefined);
  const drop = () => {
    if (!day || falls) return;
    setFalls(true);
    torn();
  };
  useLayoutEffect(() => {
    if (!on) return;
    const look = () => {
      const now = Date.now();
      const last = addDays(dayKey(now), -1);
      if (!wanted() && hangs(state, now)) {
        setFalls(false);
        setDay(last);
      } else setDay(was => (wanted() || was !== last ? '' : was));
    };
    look();
    const sub = AppState.addEventListener('change', x => x === 'active' && look());
    return () => sub.remove();
  }, [on, state.leaf]);
  useEffect(() => {
    if (on) return;
    if (wanted()) setDay('');
    else drop();
  }, [on]);
  return {
    day, falls, drop, torn,
    done: () => setDay(''),
    /** Yaprağın kendisine dokunuldu: sayfaya da ulaşan aynı dokunuş onu düşürmesin */
    own: () => { own.current = true; },
    touch: () => {
      if (!own.current) drop();
      own.current = false;
    },
  };
}

const HIGH = 150;
/** Bu kadar çekilince kopar */
const TEAR = 62;
/** Kopana kadar sağından en çok bu kadar açılır, derece */
const OPEN = 13;
const FADE = { duration: 240, reduceMotion: ReduceMotion.Never };

/** Bugün'ün göğünde asılı yaprak. Çekince sağ köşesinden açılır, delikli yerinden kopar, bırakınca düşer; dokununca kendiliğinden kopar */
export function Yaprak({ state, leaf }: { state: State; leaf: ReturnType<typeof useLeaf> }) {
  const { day, falls, done, drop } = leaf;
  const { width } = useWindowDimensions();
  const still = useCalm();
  // Altındaki sıcaklığı ve cümleyi ucuna kadar örter, petin yanında biter
  const w = Math.min(340, width - 110);
  const { page, words, band, paper, block } = useMemo(() => {
    const now = Date.now();
    setFont(state.font);
    const [page, words, tones] = [pageOf(day), leafWords(state, day, now), tonesOf(state, now)];
    // Yılın son yaprağının altında yeni yılın bloğu bekler
    return { page, words, ...hanging(page, words, tones, w, HIGH), block: page.left ? '' : newBlock(page.year + 1, tones, w, HIGH) };
  }, [day, w]);
  const [stage, setStage] = useState<'asili' | 'dustu' | 'yeni' | 'bitti'>('asili');
  /** open: delikli yerin ne kadarı açıldı, 0-1. loose: kopan kâğıt parmağa yetişir, 0-1. down, spin: düşüşü */
  const [open, fx, fy, cut, loose, down, spin, seen, strip] = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(1)];
  /** Kopmuş kâğıt parmağın hızıyla düşer, bant peşinden silinir */
  const fall = (vx: number, vy: number, wait: number) => {
    'worklet';
    if (still) {
      seen.set(withTiming(0, FADE));
      strip.set(withTiming(0, FADE));
      return;
    }
    const start = Math.min(1.5, Math.max(-0.6, vy / 1125));
    down.set(withDelay(wait, withTiming(720, { duration: 640, easing: t => {
      'worklet';
      return start * t + (1 - start) * t * t;
    } })));
    fx.set(withDelay(wait, withTiming(fx.get() + vx * 0.25, { duration: 640 })));
    spin.set(withDelay(wait, withTiming(vx < -200 ? -26 : 24, { duration: 640 })));
    strip.set(withDelay(wait + 200, withTiming(0, { duration: 260 })));
    seen.set(withDelay(wait + 380, withTiming(0, { duration: 240 })));
  };
  /** Kendiliğinden kopar: önce sağından açılır */
  const tearOff = () => {
    'worklet';
    if (cut.get()) return;
    cut.set(1);
    if (!still) open.set(withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }));
    fall(0, 0, 130);
  };
  const go = () => {
    setStage('dustu');
    leaf.torn();
  };
  const pan = usePanGesture({
    activeOffsetY: 6,
    activeOffsetX: [-14, 14],
    failOffsetY: -8,
    onUpdate: e => {
      const pull = Math.max(0, e.translationY + Math.max(0, -e.translationX) * 0.5);
      if (!still) {
        fx.set(e.translationX);
        fy.set(e.translationY);
        if (!cut.get()) open.set(1 - Math.exp(-pull / 46));
      }
      if (cut.get() || !(pull > TEAR || (pull > TEAR * 0.55 && e.velocityY > 1500))) return;
      cut.set(1);
      scheduleOnRN(feel, 'yakala');
      if (!still) loose.set(withSpring(1, { duration: 300, dampingRatio: 0.62 }));
    },
    onDeactivate: e => {
      if (cut.get()) {
        fall(e.velocityX, e.velocityY, 0);
        scheduleOnRN(go);
      } else open.set(withSpring(0, { duration: 420, dampingRatio: 0.45 }));
    },
  });
  const tap = useTapGesture({
    // Sınırsızken yukarı fiske de dokunuş sayılır
    maxDistance: 10,
    onActivate: () => {
      scheduleOnRN(feel, 'yakala');
      tearOff();
      scheduleOnRN(go);
    },
  });
  const both = useExclusiveGestures(pan, tap);
  // Üstünden başlayan kaydırma da sayfayadır
  const slide = useSlide();
  useAnimatedReaction(() => (slide?.get() ?? 0) > 12, (away, was) => {
    if (away && was === false) scheduleOnRN(drop);
  });
  useEffect(() => {
    seen.set(withTiming(1, FADE));
    // Bir kez kalkıp iner: çekilebildiğini yazı değil bu söyler
    if (!still) open.set(withDelay(900, withSequence(withTiming(0.3, { duration: 260, easing: Easing.out(Easing.quad) }), withSpring(0, { duration: 620, dampingRatio: 0.4 }))));
  }, []);
  useEffect(() => {
    if (stage === 'asili') {
      if (!falls) return;
      scheduleOnUI(tearOff);
      return setStage('dustu');
    }
    const next = stage === 'yeni' ? 'bitti' : stage === 'dustu' && block && !falls ? 'yeni' : '';
    const timer = setTimeout(() => (next ? setStage(next) : done()), stage === 'dustu' ? 800 : stage === 'bitti' ? 300 : falls ? 0 : 2400);
    return () => clearTimeout(timer);
  }, [stage, falls]);

  const sheet = useAnimatedStyle(() => {
    const [o, l] = [open.get(), loose.get()];
    return {
      opacity: seen.get(),
      transform: [{ translateX: fx.get() * l }, { translateY: o * 3 * (1 - l) + fy.get() * l + down.get() }, { rotate: `${o * OPEN * (1 - l * 0.55) + (fx.get() / 30) * l + spin.get()}deg` }],
    };
  });
  const nail = useAnimatedStyle(() => ({ opacity: cut.get() ? strip.get() : seen.get() }));
  const under = useAnimatedStyle(() => ({ opacity: cut.get() || open.get() > 0.02 ? 1 : 0 }));
  const at = (x: number, y: number) => ({ position: 'absolute', left: x - RIM, top: y }) as const;
  return (
    <GestureDetector gesture={both}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Dünün yaprağı, ${page.day} ${page.month} ${page.name}: ${words.lines.join(', ')}`}
        accessibilityActions={[{ name: 'activate', label: 'Kopar' }]}
        onAccessibilityAction={() => {
          scheduleOnUI(tearOff);
          go();
        }}
        onTouchStart={e => {
          leaf.own();
          // Çift dokunuşun ikincisi, kopan yaprağın altından çıkan sıcaklığa sayılmaz
          const { pageX, pageY } = e.nativeEvent.changedTouches?.[0] ?? e.nativeEvent;
          counts('yaprak', pageX, pageY, e.nativeEvent.timestamp ?? e.timeStamp);
        }}
        pointerEvents={stage === 'asili' ? 'auto' : 'none'}
        style={{ position: 'absolute', left: 18, top: 4, width: w, height: HIGH }}>
        {block ? (
          <Animated.View style={[at(0, 0), under]}>
            <Animated.View style={{ opacity: stage === 'bitti' || (falls && stage === 'dustu') ? 0 : 1, transitionProperty: 'opacity', transitionDuration: 260 }}>
              <Svg xml={block} width={w + 2 * RIM} height={HIGH + 8} baked />
            </Animated.View>
            {stage === 'yeni' && !still ? [[0.08, 16], [0.94, 34], [0.78, 128], [0.3, 104]].map(([x, y]) => <View key={x} style={{ position: 'absolute', left: RIM + w * x, top: y }}><Burst what="kivilcim" size={20} /></View>) : null}
          </Animated.View>
        ) : null}
        {/* Dişli kenarı bandın altına girer: duran yaprakta arası görünmez */}
        <Animated.View style={[at(0, BAND - 3), { transformOrigin: `${RIM}px 0px` }, sheet]}>
          <Svg xml={paper} width={w + 2 * RIM} height={HIGH - BAND + 8} baked />
        </Animated.View>
        <Animated.View style={[at(0, 0), nail]}>
          <Svg xml={band} width={w + 2 * RIM} height={BAND + 6} baked />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
