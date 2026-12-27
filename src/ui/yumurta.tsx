import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { PET_H, PET_W } from '@/core/character';
import type { State } from '@/core/store';
import { HATCH, eggArt, eggOf, eggWords, littleOf } from '@/core/yumurta';
import { feel } from '@/ui/dokun';
import { s, useAwake } from '@/ui/kit';
import { Burst, Once } from '@/ui/kutla';
import { Tap } from '@/ui/motion';
import { PetArt } from '@/ui/pet';
import { Svg } from '@/ui/svg';

const ROCK = { '0%': { transform: [{ rotate: '0deg' }] }, '18%': { transform: [{ rotate: '-9deg' }] }, '42%': { transform: [{ rotate: '7deg' }] }, '66%': { transform: [{ rotate: '-4deg' }] }, '100%': { transform: [{ rotate: '0deg' }] } };
/** Yumurtanın eni; içinden çıkanınki biraz büyüktür */
const [WIDE, SMALL] = [46, 62];
/** İki petin arasında, önlerinde durur: yumurta, yılbaşından sonra içinden çıkan. Dokununca sallanır, kalanı ya da adını söyler */
export function Nest({ state, now, running }: { state: State; now: number; running: boolean }) {
  const [touch, setTouch] = useState(0);
  const still = useReducedMotion();
  // Bir dakika dokunulmayan sayfada o da durur
  const awake = useAwake();
  // Sayfanın saati dakikada bir ilerler; açık sayfada da tam gece yarısı çatlar
  const [, wake] = useState(0);
  useEffect(() => {
    const left = HATCH - Date.now();
    if (left <= 0 || left > 3600000) return;
    const timer = setTimeout(() => wake(x => x + 1), left + 30);
    return () => clearTimeout(timer);
  }, [now]);
  useEffect(() => {
    if (!touch) return;
    const timer = setTimeout(() => setTouch(0), 2200);
    return () => clearTimeout(timer);
  }, [touch]);
  const egg = eggOf(state, Math.max(now, Date.now()));
  const [title, big] = egg ? eggWords(egg) : ['', ''];
  const out = !!egg && egg.left <= 0;
  const xml = useMemo(() => (egg && egg.left > 0 ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 140 150">${eggArt(egg, !!touch)}</svg>` : ''), [egg?.left, egg?.dots, !!touch]);
  const little = useMemo(() => (egg && out ? littleOf(egg, now) : null), [egg?.left, egg?.dots, new Date(now).getHours()]);
  if (!egg) return null;
  const w = out ? SMALL : WIDE;
  return (
    <View style={{ width: w, marginHorizontal: -w / 2 - 1, zIndex: 1 }}>
      <Tap onPress={() => { feel('sec'); setTouch(x => x + 1); }} accessibilityRole="button" accessibilityLabel={`${title}, ${big}`} style={{ alignItems: 'center' }}>
        <Animated.View key={touch} style={[{ transformOrigin: '50% 96%' }, touch && !still ? { animationName: ROCK, animationDuration: 700 } : null]}>
          {little ? <PetArt motion={little} width={w} running={running && awake && state.motion} /> : <Svg xml={xml} width={w * 1.4} height={w * 1.5} />}
        </Animated.View>
      </Tap>
      {touch ? (
        // Petlerin başının üstünde, göğün önünde
        <Text style={[s.huge, s.sky, { position: 'absolute', bottom: 126, left: -90, right: -90, textAlign: 'center', fontSize: 28, lineHeight: 34, color: '#FFFFFF' }]} accessibilityLiveRegion="polite">
          {out ? title : big}
        </Text>
      ) : null}
      <Once on={out}>
        <Burst what="kivilcim" size={22} />
      </Once>
    </View>
  );
}
