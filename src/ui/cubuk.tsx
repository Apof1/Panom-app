import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { Glass } from './cam';
import { feel } from './dokun';
import { BAR, Bright, C, Icon, s, type IconName } from './kit';
import { Tap } from './motion';

const { high: HIGH, lift: LIFT } = BAR;
const [PAD, SIDE] = [6, 16];
/** Damlanın içi: simge, yazı ve boşluklar */
const [ICON, BEFORE, BETWEEN, AFTER] = [24, 15, 8, 18];
const WATER = cubicBezier(0.3, 1.16, 0.45, 1);
const CALM = cubicBezier(0.23, 1, 0.32, 1);

/** Damlanın akışı: gittiği yöndeki kenarı önden koşar, öteki arkadan yetişir */
function useFlow(on: number) {
  const still = useReducedMotion();
  const [last, setLast] = useState({ on, before: on });
  if (last.on !== on) setLast({ on, before: last.on });
  const [fast, slow] = still ? [0, 0] : [260, 440];
  return { transitionProperty: ['left', 'right'] as ('left' | 'right')[], transitionDuration: last.on > last.before ? [slow, fast] : [fast, slow], transitionTimingFunction: WATER };
}

/** Eşit bölmeli seçim; seçileni alt çubuktaki damla gösterir */
/** news: o sekmede görülmemiş bir şey var, adının yanında nokta yanar. Adlara sayı yazılmaz. wide: kâğıdın içindeyse eni, yoksa sayfanınki */
export function Segment<T extends string>({ options, value, onChange, wide }: { options: readonly { id: T; name: string; news?: boolean }[]; value: T; onChange: (v: T) => void; wide?: number }) {
  const page = useWindowDimensions().width - 2 * SIDE;
  const inner = (wide ?? page) - 8;
  const on = Math.max(0, options.findIndex(o => o.id === value));
  const w = inner / options.length;
  const flow = useFlow(on);
  return (
    <View accessibilityRole="radiogroup" renderToHardwareTextureAndroid style={{ height: 46, padding: 4, borderRadius: 23, backgroundImage: C.glass, boxShadow: C.edge }}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, borderRadius: 19, left: on * w, right: inner - (on + 1) * w, backgroundImage: C.water, boxShadow: C.shine, ...flow }} />
        {options.map((o, i) => (
          <Tap key={o.id} onPress={() => { if (i !== on) feel('sec'); onChange(o.id); }} accessibilityRole="radio" accessibilityState={{ checked: i === on }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Bright style={[s.pillText, { color: i === on ? C.ink : C.soft }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {o.name}
              {o.news ? <Text style={{ color: C.sun }} accessibilityLabel=", yeni var"> ●</Text> : null}
            </Bright>
          </Tap>
        ))}
      </View>
    </View>
  );
}

/** on seçiliyken her sekmenin yeri: seçili olan yazısı kadar genişler, ötekiler kalanı paylaşır */
export function cells(wide: number, count: number, on: number, inner: number): { x: number; w: number }[] {
  const rest = (inner - wide) / (count - 1);
  let x = 0;
  return Array.from({ length: count }, (_, i) => {
    const w = i === on ? wide : rest;
    x += w;
    return { x: x - w, w };
  });
}

export type Tab = { name: string; title: string; icon: IconName; full: IconName; /** Görülmemiş bir şey var */ news?: boolean };

/**
 * Yüzen cam çubuk. İçindeki damla sekmeden sekmeye akar: gittiği yöndeki kenarı önden koşar, öteki arkadan yetişir.
 * Parmakla kaydırınca da peşinden gelir, bırakılan sekme açılır.
 */
export function Bar({ state, descriptors, emitter, navigateToTab, insets, tabs }: BottomTabBarProps & { tabs: Tab[] }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [typing, setTyping] = useState(false);
  const [down, setDown] = useState(-1);
  /** Parmak kayarken üstünde durulan sekme */
  const [over, setOver] = useState(-1);
  const [words, setWords] = useState<Record<string, number>>({});
  useEffect(() => {
    const [a, b] = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  const here = state.routes[state.index].name;
  // Çubukta yeri olmayan sayfa (Hava) Bugün'den açılır, o yanar
  const on = over < 0 ? Math.max(0, tabs.findIndex(t => t.name === here)) : over;
  const flow = useFlow(on);
  const style = StyleSheet.flatten(descriptors[state.routes[state.index].key].options.tabBarStyle);
  const gone = typing || style?.display === 'none';

  const inner = Math.min(width, 520) - 2 * SIDE - 2 * PAD;
  const wide = BEFORE + ICON + BETWEEN + (words[tabs[on].name] ?? tabs[on].title.length * 8.2) + AFTER;
  const at = cells(wide, tabs.length, on, inner);
  const go = (i: number) => {
    const route = state.routes.find(r => r.name === tabs[i].name)!;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (route.name === here || event.defaultPrevented) return;
    feel('sec');
    navigateToTab(route.key);
  };
  // Hızlı bırakışta çizim yetişmeden okunur: son durulan yer ref'te
  const live = useRef({ at, go, over: -1 });
  Object.assign(live.current, { at, go });
  const slide = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-14, 14])
        .onUpdate(e => {
          const i = Math.max(0, live.current.at.findLastIndex(c => e.x - PAD >= c.x));
          if (i !== live.current.over) setOver((live.current.over = i));
        })
        .onFinalize((_, done) => {
          if (done && live.current.over >= 0) live.current.go(live.current.over);
          setOver((live.current.over = -1));
        }),
    [],
  );
  const ease = { transitionDuration: still ? 0 : 340, transitionTimingFunction: CALM };

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} pointerEvents="box-none">
      {/* Bulanık cam altındaki keskin sayfayı siler, hazır resmin içinde ise yalnız o resmi: duvar kâğıdı arkadayken yazılar sızıyordu */}
      <Animated.View style={{ opacity: gone ? 0 : 1, transform: [{ translateY: gone ? HIGH + insets.bottom + LIFT + 12 : 0 }], transitionProperty: ['transform', 'opacity'], ...ease }} pointerEvents={gone ? 'none' : 'box-none'} renderToHardwareTextureAndroid={!C.blur}>
        {/* Sayfa çubuğun altında eriyip gider */}
        <LinearGradient colors={C.wall ? [C.low + '00', C.low + '80', C.low + 'B3'] : [C.low + '00', C.low + 'E6', C.low]} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: -46 }} pointerEvents="none" />
        <GestureDetector gesture={slide}>
          <View
            accessibilityRole="tablist"
            style={{ height: HIGH, marginBottom: insets.bottom + LIFT, width: inner + 2 * PAD, alignSelf: 'center', padding: PAD, borderRadius: HIGH / 2, backgroundColor: C.bar, backgroundImage: C.glass, boxShadow: C.edge }}>
            <Glass base={C.wall ? C.bar + '99' : C.bar} tint={C.bar + '8C'} corners={{ borderRadius: HIGH / 2 }} />
            <View style={{ flex: 1 }}>
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute', top: 0, bottom: 0, borderRadius: HIGH / 2 - PAD, left: at[on].x, right: inner - at[on].x - at[on].w, backgroundImage: C.drop, boxShadow: C.gleam, ...flow,
                }}
              />
              {tabs.map((t, i) => {
                const [cell, lit] = [at[i], i === on];
                return (
                  <Animated.View
                    key={t.name}
                    pointerEvents="none"
                    importantForAccessibility="no-hide-descendants"
                    style={{ position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'center', gap: BETWEEN, transform: [{ translateX: lit ? cell.x + BEFORE : cell.x + (cell.w - ICON) / 2 }, { scale: down === i ? 0.88 : 1 }], transitionProperty: 'transform', ...ease }}>
                    <View style={{ width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' }}>
                      <Animated.View style={{ position: 'absolute', opacity: lit || t.news ? 0 : 1, transitionProperty: 'opacity', transitionDuration: 180 }}>
                        <Icon name={t.icon} size={ICON} color={C.soft} />
                      </Animated.View>
                      <Animated.View style={{ position: 'absolute', opacity: lit || t.news ? 1 : 0, transitionProperty: 'opacity', transitionDuration: 180 }}>
                        <Icon name={t.full} size={ICON} color={lit ? C.ink : C.soft} />
                      </Animated.View>
                      {t.news ? <View style={{ position: 'absolute', top: -1, right: -3, width: 10, height: 10, borderRadius: 5, backgroundColor: C.sun }} /> : null}
                    </View>
                    <Animated.View style={{ opacity: lit ? 1 : 0, transform: [{ translateX: lit ? 0 : -8 }], transitionProperty: ['opacity', 'transform'], transitionDuration: lit ? 260 : 110, transitionDelay: lit ? 70 : 0 }}>
                      <Text
                        style={[s.pillText, s.near, { color: C.ink, fontWeight: '700' }]}
                        maxFontSizeMultiplier={1.15}
                        numberOfLines={1}
                        onLayout={e => {
                          const w = Math.ceil(e.nativeEvent.layout.width);
                          setWords(old => (old[t.name] === w ? old : { ...old, [t.name]: w }));
                        }}>
                        {t.title}
                      </Text>
                    </Animated.View>
                  </Animated.View>
                );
              })}
              {tabs.map((t, i) => (
                <Tap
                  key={t.name}
                  onPress={() => go(i)}
                  onPressIn={() => setDown(i)}
                  onPressOut={() => setDown(-1)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: t.name === here }}
                  accessibilityLabel={t.news ? `${t.title}, yeni bir şey var` : t.title}
                  style={{ position: 'absolute', top: -PAD, bottom: -PAD, left: at[i].x, width: at[i].w }}
                />
              ))}
            </View>
          </View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}
