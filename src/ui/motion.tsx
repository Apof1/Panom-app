import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { startTransition, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AppState, Pressable, StyleSheet, View, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeOut, LinearTransition, cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { counts } from '@/core/dokunus';
import { isLoaded, usePick, type State } from '@/core/store';

/** Uygulamadaki bütün hareketler. Telefonda "animasyonları kaldır" açıksa yer değiştirme ve büyüme yapılmaz. */
const OUT = cubicBezier(0.23, 1, 0.32, 1);
const EASE = Easing.bezier(0.23, 1, 0.32, 1);
const Touch = Animated.createAnimatedComponent(Pressable);

/** Sayfaların ve örneklerin kullandığı durum: sayfa görünmezken değişiklikler onu yeniden kurmaz, dönülünce son hâli gelir */
export function usePage(): State {
  const focused = useIsFocused();
  const held = useRef<{ s: State; ready: boolean }>(null);
  return usePick(now => {
    // Kayıt okunmadan önceki boş hâl saklanmaz
    if (focused || !held.current?.ready) held.current = { s: now, ready: isLoaded() };
    return held.current.s;
  });
}

/** İlk kare çizilene kadar hayır: ekrana sığmayan bölümler açılışı bekletmesin. useDeferredValue burada olmaz, açılışta kökü defalarca baştan çizdiriyor */
export function useSettled(ready = true): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (ready) startTransition(() => setOn(true));
  }, [ready]);
  return on;
}

/** Sayfaya gerçekten bakılıyor mu: uygulama arkaya geçince açık kalan sayfa da odakta sayılır, bakan yoktur */
export function useVisible(): boolean {
  const focused = useIsFocused();
  const [front, setFront] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', x => setFront(x === 'active'));
    return () => sub.remove();
  }, []);
  return focused && front;
}

/**
 * Çift dokunuşun ikincisi başka düğmeye gitmesin (core/dokunus.ts). Düğme bileşenin kendisidir: yerinde başka bir işe dönüşene ayrı `key` verilir.
 * Zaman dokunuşun kendi saatidir: uygulama meşgulken geç işlenen dokunuş da tanınır.
 */
function useOwn(onPress: PressableProps['onPress'], own?: string) {
  const id = useId();
  const me = own ?? id;
  return (e: GestureResponderEvent) => {
    // İşi olmayan yüzey (kutunun boş yeri) düğme sayılmaz: hemen ardından basılan gerçek düğmenin dokunuşunu yutmasın
    if (!onPress) return;
    const { pageX, pageY, timestamp } = e.nativeEvent;
    // Ekran okuyucunun dokunuşunun yeri yoktur
    if (pageX == null || counts(me, pageX, pageY, timestamp ?? e.timeStamp)) onPress(e);
  };
}

/** Basınca görünüşü değişmeyen düğme. Uygulamada Pressable yerine bu kullanılır. own: her basışta yeniden kurulsa da aynı düğme sayılsın diye adı */
export const Tap = ({ onPress, own, ...rest }: PressableProps & { own?: string }) => <Pressable {...rest} onPress={useOwn(onPress, own)} />;

/** Basınca hafifçe içeri giren düğme; rengi değişince de yumuşak geçer */
export function Press({ style, onPress, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const [down, setDown] = useState(false);
  const calm = useReducedMotion();
  const own = useOwn(onPress);
  // Düğmenin kendi solukluğu ezilmez, basılı hâliyle çarpılır
  const dim = Number(StyleSheet.flatten(style)?.opacity ?? 1);
  return (
    <Touch
      {...rest}
      onPress={own}
      onPressIn={e => {
        setDown(true);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        setDown(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        { transform: [{ scale: down && !calm ? 0.96 : 1 }], opacity: dim * (down ? 0.8 : rest.disabled ? 0.6 : 1) },
        { transitionProperty: ['transform', 'opacity', 'backgroundColor', 'borderColor'], transitionDuration: 160, transitionTimingFunction: OUT },
      ]}
    />
  );
}

/**
 * Açılınca sırayla yükselen parça.
 * Giriş `entering` ile yapılmaz: anahtarı değişen parça bazen hiç görünmüyordu. Bu yol çalışmasa bile içerik ekranda kalır.
 */
export function Rise({ children, at = 0, style }: { children: ReactNode; at?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      style={[
        style,
        { animationName: still ? { from: { opacity: 0 } } : { from: { opacity: 0, transform: [{ translateY: 18 }] } }, animationDuration: 260, animationDelay: Math.min(at, 6) * 30, animationTimingFunction: OUT, animationFillMode: 'backwards' },
      ]}>
      {children}
    </Animated.View>
  );
}

/** Rise ile girer; silinince söner, komşuları yerine kayar. Yalnızca listeler için. */
export const Item = ({ children, at, style }: { children: ReactNode; at?: number; style?: StyleProp<ViewStyle> }) => (
  <Animated.View exiting={FadeOut.duration(140)} layout={LinearTransition.duration(240).easing(EASE)}>
    <Rise at={at} style={style}>
      {children}
    </Rise>
  </Animated.View>
);

const spot = (color: string, power: string) => `radial-gradient(circle closest-side, ${color}${power}, ${color}00)`;

/** Ekran zemini: tema değişince eskisinden yenisine geçer. Kendisi durur: sürekli kıpırdayan zemin kaydırmayı ağırlaştırıyordu. children: sayfanın sahnesi, ışıkların altında */
export function Backdrop({ colors, glow, children, small, bare }: { colors: [string, string, string]; /** sağ üst, sol, sağ alt */ glow: string[]; children?: ReactNode; /** Tema örneğinde: ışıklar da örneğin boyunda */ small?: boolean; /** Rengi pencere çizer, burada yalnız ışıklar ve sahne kalır */ bare?: boolean }) {
  const k = small ? 0.32 : 1;
  const key = [...colors, ...glow].join();
  const now = useRef({ key, colors });
  const before = useRef(colors);
  if (now.current.key !== key) {
    before.current = now.current.colors;
    now.current = { key, colors };
  }
  return (
    // Tek dokuya alınır: ışıklar her kaydırma karesinde yeniden boyanmaz
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" renderToHardwareTextureAndroid={!small}>
      {bare ? null : (
        <>
          <LinearGradient colors={before.current} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <Animated.View key={key} style={[StyleSheet.absoluteFill, { animationName: { from: { opacity: 0 } }, animationDuration: 450, animationTimingFunction: 'ease-out', animationFillMode: 'backwards' }]}>
            <LinearGradient colors={colors} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </>
      )}
      {children}
      <View style={{ position: 'absolute', width: 520 * k, height: 520 * k, top: -230 * k, right: -220 * k, backgroundImage: spot(glow[0], '42') }} />
      <View style={{ position: 'absolute', width: 480 * k, height: 480 * k, top: '34%', left: -300 * k, backgroundImage: spot(glow[1], '3D') }} />
      <View style={{ position: 'absolute', width: 520 * k, height: 520 * k, bottom: -230 * k, right: -250 * k, backgroundImage: spot(glow[2], '38') }} />
    </View>
  );
}
