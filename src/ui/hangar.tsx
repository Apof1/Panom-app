import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { Text, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { craftOf, slotOf, sticker } from '@/core/hangar';
import { C, s, useLook } from './kit';
import { Burst } from './kutla';
import { Press } from './motion';
import { Svg } from './svg';

/** Uçak çıkartması. k: metresi kaç dp; got: yapışmış mı, yoksa boş yeri mi; slap: şimdi yapıştı, tepeden inip oturur; turn: eğikliği, derece */
export const Sticker = memo(function Sticker({ code, k, got, slap, turn = 0 }: { code: string; k: number; got: boolean; slap?: boolean; turn?: number }) {
  useLook();
  const still = useReducedMotion();
  const { svg, w, h } = useMemo(() => sticker(craftOf(code), k, got, C.ink), [code, k, got, C.ink]);
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={{ width: w, height: h, transform: [{ rotate: `${turn}deg` }], ...(slap ? { animationName: { from: { opacity: 0, transform: [{ rotate: `${turn - 16}deg` }, { scale: still ? 1 : 2.2 }] } }, animationDuration: 320, animationTimingFunction: cubicBezier(0.3, 1.5, 0.5, 1), animationFillMode: 'backwards' as const } : null) }}>
      <Svg xml={svg} width={w} height={h} />
    </Animated.View>
  );
});

/** Yanındaki uçağın çıkartması bu kareye sığar, dp */
const BOX = 66;
/** Kadranda seçili uçağın çıkartması: yakalanmadıysa yeri boş durur, dokununca yapışır; yakalandıysa albümdeki yerini açar. fresh: az önce yakalandı */
export function Catch({ code, got, fresh, onCatch }: { code: string; got: boolean; fresh: boolean; onCatch: () => void }) {
  const { name, span, long } = craftOf(code);
  return (
    // Yapışınca ayrı bir düğmedir: çift dokunuşun ikincisi albümü açmasın
    <Press key={got ? 'album' : 'yakala'} onPress={got ? () => router.push(`/album?tur=${slotOf(code)}`) : onCatch} accessibilityRole="button" accessibilityLabel={got ? `${name} albümde, albümü aç` : `${name}, albüme yapıştır`} style={{ width: 82, alignItems: 'center', gap: 4 }}>
      <View style={{ height: BOX + 8, justifyContent: 'center' }}>
        <Sticker key={`${slotOf(code)}${got}`} code={code} k={BOX / Math.max(span, long)} got={got} slap={fresh} turn={got ? 8 : 0} />
        {fresh ? <Burst what="kivilcim" /> : null}
      </View>
      <Text style={[s.soft, { fontSize: 13, lineHeight: 17, color: fresh ? C.sun : got ? C.soft : C.accent, fontWeight: got && !fresh ? '400' : '700' }]}>{fresh ? 'Yeni!' : got ? 'Albümde' : 'Yakala'}</Text>
    </Press>
  );
}
