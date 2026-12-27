import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { feel } from './dokun';
import { C, Icon, s } from './kit';
import { Press } from './motion';
import { COOKIE } from './pet';
import { Svg } from './svg';

/**
 * Yalnızca bir şey olduğunda, bir kez oynayan küçük kutlamalar: iş bitince onay, kazanılan kurabiye, tamamlanan hedef,
 * giden kalp, gelen kartpostal. Hepsi CSS animasyonudur: başladıktan sonra JavaScript'e uğramaz.
 * Telefonda hareket azaltılmışsa yer değiştirme olmaz, yalnızca belirip söner.
 */
const OUT = cubicBezier(0.23, 1, 0.32, 1);
const HEART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -13 26 26"><path d="M0 9C-13 -1 -10 -11 -4 -11C-1.5 -11 0 -9 0 -7.4C0 -9 1.5 -11 4 -11C10 -11 13 -1 0 9Z" fill="#F0566E"/></svg>';
const SPARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13 -13 26 26"><path d="M0 -11Q1.6 -1.6 11 0Q1.6 1.6 0 11Q-1.6 1.6 -11 0Q-1.6 -1.6 0 -11Z" fill="#FFD166"/></svg>';

/** İşin yuvarlağı. İşaretlenince içi dolar, onayı soldan sağa çizilir; iş hemen bitmiş sayılır, satır bir süre yerinde durur (useStill) */
export function Tick({ done, color, onToggle, disabled, label, style }: { done: boolean; /** Boşken çemberin rengi */ color: string; onToggle: () => void; disabled?: boolean; label: string; style?: StyleProp<ViewStyle> }) {
  const last = useRef(0);
  const still = useReducedMotion();
  const draws = done && !still;
  const size = 25;
  return (
    <Press
      disabled={disabled}
      style={style}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={() => {
        // Çift dokunuş işareti geri almasın
        if (Date.now() - last.current < 420) return;
        last.current = Date.now();
        if (!done) feel('onay');
        onToggle();
      }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="checkbox-blank-circle-outline" size={size} color={color} />
        <Animated.View style={{ position: 'absolute', width: size - 4, height: size - 4, borderRadius: size, backgroundColor: C.accent, opacity: done ? 1 : 0, transform: [{ scale: done ? 1 : 0.4 }], transitionProperty: ['transform', 'opacity'], transitionDuration: draws ? 240 : 0, transitionTimingFunction: OUT }} />
        {/* Kendi başına duran, çocuğu tek simge olan küçük parça: genişliği oynatmak yerleşimi yormaz */}
        <Animated.View style={{ position: 'absolute', left: 5, top: 4.5, height: 16, overflow: 'hidden', width: done ? 16 : 0, transitionProperty: 'width', transitionDuration: draws ? 220 : 0, transitionDelay: draws ? 130 : 0, transitionTimingFunction: 'ease-out' }}>
          <Icon name="check-bold" size={15} color={C.onAccent} />
        </Animated.View>
      </View>
    </Press>
  );
}

/** Kazanılan kurabiye: olduğu yerden yükselip söner. Üstünde durduğu şeyin köşesine konur */
export function Gain({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel={`${count} kurabiye kazandın`}
      style={[{ position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 3, animationName: { from: { opacity: 0, transform: [{ translateY: still ? 0 : 6 }, { scale: still ? 1 : 0.7 }] }, '22%': { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] }, '70%': { opacity: 1, transform: [{ translateY: still ? 0 : -8 }, { scale: 1 }] }, to: { opacity: 0, transform: [{ translateY: still ? 0 : -16 }, { scale: 1 }] } }, animationDuration: 900, animationTimingFunction: 'ease-out', animationFillMode: 'both' }, style]}>
      <Svg xml={COOKIE} width={17} height={17} />
      <Text style={[s.soft, { color: C.ink, fontWeight: '700', fontSize: 13 }]}>+{count}</Text>
    </Animated.View>
  );
}

/** Bir noktadan saçılıp sönen parçalar: kalpler yukarı süzülür, kıvılcımlar çevreye dağılır. Üstünde durduğu şeyin ortasına konur */
export function Burst({ what, size = 16 }: { what: 'kalp' | 'kivilcim'; size?: number }) {
  const still = useReducedMotion();
  const ways = what === 'kalp' ? [[-22, -46], [-7, -64], [8, -52], [22, -40], [1, -34]] : [[0, -30], [26, -15], [26, 15], [0, 30], [-26, 15], [-26, -15]];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>
      {ways.map(([x, y], i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: -size / 2, top: -size / 2,
            animationName: { from: { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.5 }] }, '25%': { opacity: 1, transform: [{ translateX: still ? 0 : x * 0.5 }, { translateY: still ? 0 : y * 0.5 }, { scale: 1 }] }, to: { opacity: 0, transform: [{ translateX: still ? 0 : x }, { translateY: still ? 0 : y }, { scale: what === 'kalp' ? 1.1 : 0.6 }] } },
            animationDuration: what === 'kalp' ? 1100 : 650, animationDelay: what === 'kalp' ? i * 70 : 0, animationTimingFunction: 'ease-out', animationFillMode: 'both',
          }}>
          <Svg xml={what === 'kalp' ? HEART : SPARK} width={size} height={size} />
        </Animated.View>
      ))}
    </View>
  );
}

/** on hayırdan evete geçtiği an çocuğunu bir kez gösterir: sayfa açılırken zaten evet olan kutlanmaz */
export function Once({ on, children, ms = 1400 }: { on: boolean; children: ReactNode; ms?: number }) {
  const was = useRef(on);
  const [show, setShow] = useState(0);
  useEffect(() => {
    if (on && !was.current) setShow(x => x + 1);
    was.current = on;
  }, [on]);
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => setShow(0), ms);
    return () => clearTimeout(timer);
  }, [show, ms]);
  return show ? <View key={show} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>{children}</View> : null;
}

/** Sayı artınca yazısı bir kez kabarır */
export function Bump({ value, children }: { value: number; children: ReactNode }) {
  const was = useRef(value);
  const [n, setN] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (value > was.current) setN(x => x + 1);
    was.current = value;
  }, [value]);
  return (
    <Animated.View key={n} style={n && !still ? { transformOrigin: '0% 50%', animationName: { from: { transform: [{ scale: 1.14 }] } }, animationDuration: 420, animationTimingFunction: OUT } : undefined}>
      {children}
    </Animated.View>
  );
}

/** Gelen kartpostal: masaya bırakılır gibi hafif eğik gelip düzelir */
export function Arrive({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  return (
    <Animated.View style={[style, { animationName: still ? { from: { opacity: 0 } } : { from: { opacity: 0, transform: [{ translateY: 36 }, { rotate: '-5deg' }, { scale: 0.92 }] }, '70%': { opacity: 1, transform: [{ translateY: -3 }, { rotate: '0.6deg' }, { scale: 1.005 }] } }, animationDuration: 460, animationTimingFunction: OUT, animationFillMode: 'backwards' }]}>
      {children}
    </Animated.View>
  );
}
