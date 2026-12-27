import { memo, useEffect } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { COLORS, SIDE, pathOf, thin, type Stroke } from '@/core/resim';

const Live = Animated.createAnimatedComponent(Path);
const round = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Ink = memo(({ strokes }: { strokes: Stroke[] }) => strokes.map((x, i) => <Path key={i} d={pathOf(x.p)} stroke={COLORS[x.c]} strokeWidth={x.w} {...round} />));

/** Parmakla çizilen kare tahta. Süren çizgi arayüz iş parçacığında büyür: uygulama meşgulken de parmağın arkasında kalmaz */
export function Board({ strokes, onAdd, c, w, size }: { strokes: Stroke[]; onAdd: (s: Stroke) => void; c: number; w: number; size: number }) {
  const line = useSharedValue('');
  const points = useSharedValue<number[]>([]);
  const k = SIDE / size;
  // Biten çizgi kalıcı olarak çizilince oynak olan silinir, arada titreme olmaz
  useEffect(() => line.set(''), [strokes, line]);
  const finish = (p: number[]) => onAdd({ c, w, p: thin(p) });
  const pan = Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .shouldCancelWhenOutside(false)
    .onBegin(e => {
      const [x, y] = [Math.round(Math.max(0, Math.min(SIDE, e.x * k))), Math.round(Math.max(0, Math.min(SIDE, e.y * k)))];
      points.set([x, y]);
      line.set(`M${x} ${y}h0.1`);
    })
    .onUpdate(e => {
      const [x, y] = [Math.round(Math.max(0, Math.min(SIDE, e.x * k))), Math.round(Math.max(0, Math.min(SIDE, e.y * k)))];
      const p = points.get();
      if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 4) return;
      points.set([...p, x, y]);
      line.set(line.get() + `L${x} ${y}`);
    })
    .onFinalize(() => {
      if (points.get().length) scheduleOnRN(finish, points.get());
      points.set([]);
    });
  const live = useAnimatedProps(() => ({ d: line.get() || 'M0 0' }));
  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: size, height: size }} accessibilityLabel="Çizim tahtası">
        <Svg width={size} height={size} viewBox={`0 0 ${SIDE} ${SIDE}`}>
          <Ink strokes={strokes} />
          <Live animatedProps={live} stroke={COLORS[c]} strokeWidth={w} {...round} />
        </Svg>
      </View>
    </GestureDetector>
  );
}
