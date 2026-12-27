import { useEffect, useMemo } from 'react';
import { Image, PixelRatio, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { ART } from '@/core/pet-art';
import { cloudOf, type Dream } from '@/core/ruya';
import { Bound } from './cam';
import { s, useAwake } from './kit';
import { Svg } from './svg';
import { PULSE, hear } from './vurus';

/** Yukarı aşağı bu kadar süzülür, bir turu bu kadar sürer; bulutun sönen kenarı kutusundan bu kadar taşar */
const [DRIFT, LAP, SPILL] = [3, 9000, 12];
const STEP = 1 / PixelRatio.get();

/** Uyuyan petin rüyası: yumuşak bulutun içinde o günden bir şey, sözü de varsa solunda. Sayfa uyanıkken ağır ağır süzülür, onunla birlikte dinlenir */
export function Ruya({ dream, height, room, running, words }: { dream: Dream; height: number; /** Sözlüyse en çok bu kadar geniş */ room?: number; running: boolean; words?: boolean }) {
  // Kısa sözün bulutu dardır
  const width = words ? Math.min(room ?? Infinity, height * (dream.say.length > 16 ? 2.5 : 2.05)) : height * 1.6;
  const on = [running, useAwake(), !useReducedMotion()].every(Boolean);
  const y = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    let was = 0;
    return hear(beat => {
      const to = Math.round((DRIFT * Math.sin(((beat * PULSE) / LAP) * 2 * Math.PI)) / STEP) * STEP;
      // Ancak bir piksel oynayınca çizilir
      if (beat % 2 === 0 && to !== was) y.set((was = to));
    });
  }, [on]);
  const drift = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  // Sözsüzde altında petin başı vardır: resim ona değmez
  const [side, mid] = words ? [height * 0.68, height * 0.52] : [height * 0.72, height * 0.46];
  const wide = side * dream.wide;
  // Yerler sönen kenarı da içine alan büyük kutuya göredir
  const left = SPILL + (words ? width - height * 0.2 - wide : (width - wide) / 2);
  const [W, H] = [width + 2 * SPILL, height + 2 * SPILL];
  const xml = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${cloudOf(SPILL, SPILL, width, height, dream.lit ? left + wide / 2 : undefined)}</svg>`, [W, H, dream.lit, left, wide]);
  return (
    <Bound style={{ width, height }} spill={[SPILL, SPILL + DRIFT, SPILL, SPILL + DRIFT]}>
      {/* Hazır resim kutusunun dışını çizmez: kutu bulutun sönen kenarı kadar büyüktür */}
      <Animated.View style={[{ position: 'absolute', left: -SPILL, top: -SPILL, width: W, height: H }, drift]} renderToHardwareTextureAndroid collapsable={false} pointerEvents="none">
        <Svg xml={xml} width={W} height={H} />
        <Image source={ART[dream.art]} resizeMode="contain" resizeMethod="resize" fadeDuration={0} style={{ position: 'absolute', left, top: SPILL + mid - side / 2, width: wide, height: side }} />
        {words ? (
          <View style={{ position: 'absolute', left: SPILL + height * 0.2, top: 0, bottom: 0, width: left - SPILL - height * 0.24, justifyContent: 'center' }}>
            <Text style={[s.body, { color: '#4A2A1C', textAlign: 'center' }]} maxFontSizeMultiplier={1.2} numberOfLines={3}>{dream.say}</Text>
          </View>
        ) : null}
      </Animated.View>
    </Bound>
  );
}
