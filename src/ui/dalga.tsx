import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { usePick } from '@/core/store';
import { C } from './kit';
import { Svg } from './svg';

const [HIGH, CREST, LONG] = [14, 5, 44];
const CALM_MS = 1900;
/** Dört dalga boyu, altı düz; genişliği dolu kısımdan hep fazladır */
const WAVES = 14;
const crest = (color: string) => {
  let d = `M0 ${CREST}`;
  for (let i = 0; i < WAVES; i++) d += `C${i * LONG + LONG * 0.18} ${-CREST * 0.4} ${i * LONG + LONG * 0.32} ${-CREST * 0.4} ${(i + 0.5) * LONG} ${CREST * 0.55}S${(i + 0.82) * LONG} ${CREST * 1.5} ${(i + 1) * LONG} ${CREST}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WAVES * LONG}" height="${CREST}" viewBox="0 0 ${WAVES * LONG} ${CREST}"><path d="${d}L${WAVES * LONG} ${CREST}L0 ${CREST}Z" fill="${color}"/></svg>`;
};

/** Su dolu ilerleme çubuğu: değişince çalkalanır, sonra durulur; ana ekrandaki su gibi. Dolunca güneş rengine döner */
export function Wave({ part }: { part: number }) {
  const still = useReducedMotion();
  const motion = usePick(x => x.motion);
  const [high, run] = [useSharedValue(0), useSharedValue(0)];
  const last = useRef(part);
  useEffect(() => {
    if (last.current === part) return;
    last.current = part;
    if (still || !motion) return;
    high.set(withSequence(withTiming(1, { duration: 180 }), withTiming(0, { duration: CALM_MS, easing: Easing.out(Easing.quad) })));
    run.set(0);
    run.set(withTiming(-3 * LONG, { duration: 180 + CALM_MS, easing: Easing.out(Easing.quad) }));
  }, [part]);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: run.get() }, { scaleY: high.get() }] }));
  const color = part >= 1 ? C.sun : C.accent;
  return (
    <View style={{ height: HIGH, borderRadius: HIGH / 2, backgroundColor: C.fill, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${part * 100}%`, borderRadius: HIGH / 2, overflow: 'hidden', transitionProperty: 'width', transitionDuration: 420, transitionTimingFunction: 'ease-out' }}>
        {/* Dolunca önce çalkalanır, sonra ağzına kadar yükselir */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: part >= 1 ? 0 : CREST - 0.5, bottom: 0, backgroundColor: color, transitionProperty: 'top', transitionDuration: 500, transitionDelay: part >= 1 ? CALM_MS : 0 }} />
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 100%' }, moved]}>
          <Svg xml={crest(color)} width={WAVES * LONG} height={CREST} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
