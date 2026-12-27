import { requireOptionalNativeModule } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, cubicBezier, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import Panom from '../../modules/panom-yerel';
import type { Kind } from '@/core/character';
import { kmOf } from '@/core/gezi';
import { mapOf, passportOf, type Port } from '@/core/ucus';
import { usePick, type State } from '@/core/store';
import { MONTHS, clockOf } from '@/core/weather';
import { feel } from './dokun';
import { C, Icon, s } from './kit';
import { Tap } from './motion';
import { Gain, Once } from './kutla';
import { PetArt } from './pet';
import { Svg } from './svg';

/** Kurulu uygulamanın içinde var (expo onunla gelir); yoksa ekran kendi süresinde kapanır */
const Awake = requireOptionalNativeModule<{ activate?(tag: string): Promise<void>; deactivate?(tag: string): Promise<void> }>('ExpoKeepAwake');
/** Sayfaya bakılırken ekran açık kalır */
export function useAwake(on: boolean, tag: string): void {
  useEffect(() => {
    if (!on) return;
    try {
      Awake?.activate?.(tag)?.catch(() => undefined);
    } catch {}
    return () => {
      try {
        Awake?.deactivate?.(tag)?.catch(() => undefined);
      } catch {}
    };
  }, [on, tag]);
}
/** Telefon şarjda mı; sayfaya bakılırken on saniyede bir sorulur. Sorulana kadar hayır */
export function useCharging(on: boolean): boolean {
  const [is, setIs] = useState(false);
  useEffect(() => {
    if (!on) return;
    const look = () => {
      try {
        setIs(!!Panom?.battery().charging);
      } catch {}
    };
    look();
    const timer = setInterval(look, 10000);
    return () => clearInterval(timer);
  }, [on]);
  return is;
}

/** Biniş kartı: haritası, kodları, delikli çizgisi ve parmakla koparılan koçanı. Koçan kopunca uçuş başlar */
export type Ticket = { from: Port; to: Port; mins: number; at: number; pilot: { kind: Kind; name: string }; seat: string; /** Seferde çalışılacak konu ve hedefi */ topic?: { text: string; goal: string; done: boolean } };
/** yeni: koçanı duruyor. ucuyor, indi, yarim (erken inildi): koçan kopmuş */
export type Mode = 'yeni' | 'ucuyor' | 'indi' | 'yarim';

const OUT = cubicBezier(0.23, 1, 0.32, 1);
/** Koçanın boyu; çekince en çok bu kadar esner; bu kadar çekilince kopar */
const [STUB, GIVE, TEAR] = [78, 30, 104];
const day = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };

const Cell = ({ name, value }: { name: string; value: string }) => (
  <View style={{ flex: 1 }}>
    <Text style={[s.soft, { fontSize: 12, lineHeight: 16 }]} numberOfLines={1}>{name}</Text>
    <Text style={[s.strong, { fontSize: 17 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text>
  </View>
);

/** İnince bilete düşen damga: şehir ve gün */
export function Stamp({ city, at, small }: { city: string; at: number; small?: boolean }) {
  const still = useReducedMotion();
  const k = small ? 0.72 : 1;
  return (
    <Animated.View
      accessibilityLabel={`${city} damgası, ${day(at)}`}
      style={{
        borderWidth: 2, borderColor: C.sun, borderRadius: 10 * k, padding: 3 * k, transform: [{ rotate: small ? '-4deg' : '-9deg' }],
        ...(small ? null : { animationName: { from: { opacity: 0, transform: [{ rotate: '-9deg' }, { scale: still ? 1 : 2.4 }] } }, animationDuration: 320, animationDelay: 250, animationTimingFunction: cubicBezier(0.3, 1.5, 0.5, 1), animationFillMode: 'backwards' as const }),
      }}>
      <View style={{ borderWidth: 1, borderColor: C.sun, borderRadius: 7 * k, paddingHorizontal: 10 * k, paddingVertical: 4 * k, alignItems: 'center' }}>
        <Text style={[s.strong, { color: C.sun, fontSize: 17 * k, letterSpacing: 1.2, fontWeight: '700' }]} numberOfLines={1}>{city.toLocaleUpperCase('tr')}</Text>
        <Text style={[s.soft, { color: C.sun, fontSize: 12 * k, lineHeight: 15 * k, letterSpacing: 0.6 }]}>{day(at)} {new Date(at).getFullYear()}</Text>
      </View>
    </Animated.View>
  );
}


/**
 * part: uçuşun neresi (0-1). left: kalan dakika, haritanın üstünde büyük yazılır. high: haritanın boyu.
 * onTear: koçan koptu. tear: düğmeden koparmak isteyen sayı, her artışta bir kez koparır.
 */
export function Pass({ ticket, mode, part, left, theme, width, high, onTear, tear, motion, onTopic, children }: { ticket: Ticket; mode: Mode; part: number; left?: number; theme: string; width: number; high: number; onTear: () => void; tear: number; /** Kalkıştan önce başka sınavın konusuna geçer */ onTopic?: () => void; /** Uygulamada hareket açık */ motion: boolean; /** Damga */ children?: ReactNode }) {
  const { from, to, mins, at, pilot, seat } = ticket;
  const still = useReducedMotion() || !motion;
  const map = useMemo(() => mapOf(theme, width, high, from, to, part, pilot.kind), [theme, width, high, from, to, part, pilot.kind]);
  const wide = width - 112;
  const bars = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} 40" fill="${C.ink}" fill-opacity="0.9">${Array.from({ length: Math.floor(wide / 6.2) }, (_, i) => `<rect x="${(i * 6.2).toFixed(1)}" width="${[1.4, 2.6, 4][(i * 7 + 3) % 3]}" height="40"/>`).join('')}</svg>`, [theme, wide]);
  const dots = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width - 20} 2"><path d="M1 1H${width - 21}" stroke="${C.ink}" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 7"/></svg>`, [theme, width]);

  /** Parmağın gittiği yol; cut: koptu; torn: kopunca parmağa yetişir (0-1); drop, spin, gone: bırakılınca düşer */
  const [fx, fy, cut, torn, drop, spin, gone] = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(mode === 'yeni' ? 0 : 1)];
  /** Bu sayfada koparıldı: düşüşü yarıda kesilmez */
  const tore = useRef(false);
  const go = () => {
    tore.current = true;
    onTear();
  };
  const fall = (vx: number) => {
    'worklet';
    drop.set(withTiming(760, { duration: 640, easing: Easing.in(Easing.quad) }));
    fx.set(withTiming(fx.get() + vx * 0.3, { duration: 640 }));
    spin.set(withTiming(vx < 0 ? -32 : 32, { duration: 640 }));
    gone.set(withDelay(360, withTiming(1, { duration: 260 })));
  };
  const drag = usePanGesture({
    enabled: mode === 'yeni',
    onUpdate: e => {
      fx.set(e.translationX);
      fy.set(e.translationY);
      // Delikli çizgi bir yere kadar dayanır; hızlı çekiş daha erken koparır
      if (!cut.get() && (e.translationY > TEAR || (e.translationY > TEAR * 0.55 && e.velocityY > 1500))) {
        cut.set(1);
        scheduleOnRN(feel, 'yakala');
        torn.set(withSpring(1, { duration: 300, dampingRatio: 0.55 }));
      }
    },
    onDeactivate: e => {
      // Parmak bırakmadan kesildiyse (arama geldi, uygulama arkaya gitti) uçuş başlamaz
      if (cut.get() && !e.canceled) {
        if (still) gone.set(1);
        else fall(e.velocityX);
        scheduleOnRN(go);
      } else {
        // Erken bırakıldı: yerine yaylanır, bilet sağlam
        cut.set(0);
        torn.set(withSpring(0, { duration: 420, dampingRatio: 0.8 }));
        fx.set(withSpring(0, { duration: 420, dampingRatio: 0.6 }));
        fy.set(withSpring(0, { duration: 420, dampingRatio: 0.5 }));
      }
    },
  });
  useEffect(() => {
    if (!tear || mode !== 'yeni') return;
    feel('yakala');
    if (still) return go();
    cut.set(1);
    fy.set(withTiming(46, { duration: 200 }));
    torn.set(withSpring(1, { duration: 300, dampingRatio: 0.55 }));
    drop.set(withDelay(160, withTiming(760, { duration: 640, easing: Easing.in(Easing.quad) })));
    spin.set(withDelay(160, withTiming(24, { duration: 640 })));
    gone.set(withDelay(520, withTiming(1, { duration: 260 })));
    const timer = setTimeout(go, 260);
    return () => clearTimeout(timer);
  }, [tear]);
  // Yeni bilet: koçan yerine döner. Uçuş başka yerden başladıysa koçan kendiliğinden gider
  useEffect(() => {
    if (mode !== 'yeni') return void (tore.current || gone.set(1));
    tore.current = false;
    for (const v of [fx, fy, cut, torn, drop, spin]) v.set(0);
    gone.set(withTiming(0, { duration: still ? 0 : 260 }));
  }, [mode]);

  const stub = useAnimatedStyle(() => {
    const pull = Math.max(0, fy.get());
    const held = GIVE * (1 - Math.exp(-pull / 80));
    const t = torn.get();
    return {
      opacity: 1 - gone.get(),
      transform: [{ translateX: fx.get() * t }, { translateY: held + (fy.get() - held) * t + drop.get() }, { rotate: `${(fx.get() / 34) * (0.25 + 0.75 * t) + spin.get()}deg` }],
    };
  });
  /** Bilet de çekilir, kopunca geri seker */
  const body = useAnimatedStyle(() => {
    const pull = Math.max(0, fy.get());
    return { transform: [{ translateY: GIVE * 0.22 * (1 - Math.exp(-pull / 80)) * (1 - torn.get()) }] };
  });
  const line = useAnimatedStyle(() => ({ opacity: (1 - torn.get()) * (1 - gone.get()) }));

  return (
    <View style={{ width }}>
      <Animated.View style={[{ borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, overflow: 'hidden', backgroundImage: C.glass, boxShadow: C.edge }, body]}>
        <View style={{ width, height: high }} accessibilityLabel={`${from.city} ${to.city} haritası`}>
          <Svg xml={map.svg} width={width} height={high} />
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: map.x }, { translateY: map.y }], transitionProperty: 'transform', transitionDuration: mode === 'ucuyor' && !still ? 900 : 0, transitionTimingFunction: OUT }}>
            <PetArt motion={{ every: 0, frames: [map.frame] }} width={map.V} height={map.V} running={false} />
          </Animated.View>
          {/* Sayı yolun alt ucunun, damga varış yerinin öteki yanında durur: uçağı ve iğneyi örtmezler */}
          {left != null ? (
            <>
              <LinearGradient colors={['#06141A00', '#06141AB3']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 }} pointerEvents="none" />
              <View style={[{ position: 'absolute', bottom: 8, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }, map.low ? { right: 20 } : { left: 20 }]} accessibilityLabel={`${left} dakika kaldı`}>
                <Text style={[s.huge, { color: '#FFFFFF', fontSize: 72, lineHeight: 76, letterSpacing: -3, fontVariant: ['tabular-nums'] }]}>{left}</Text>
                <Text style={[s.strong, { color: '#E8F1F1', paddingBottom: 13 }]}>dk kaldı</Text>
              </View>
            </>
          ) : null}
          {children ? <View style={[{ position: 'absolute', bottom: 16 }, map.left ? { right: 18 } : { left: 18 }]}>{children}</View> : null}
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View accessibilityLabel={`Kalkış ${from.city}`}>
              <Text style={[s.huge, { fontSize: 44, lineHeight: 48, letterSpacing: -1 }]}>{from.code}</Text>
              <Text style={s.soft} numberOfLines={1}>{from.city}</Text>
            </View>
            <View style={{ alignItems: 'center', gap: 3 }}>
              <Text style={s.soft}>{mins} dk</Text>
              <Icon name="airplane" size={18} color={C.soft} />
              <Text style={s.soft}>{kmOf(from, to)} km</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }} accessibilityLabel={`Varış ${to.city}`}>
              <Text style={[s.huge, { fontSize: 44, lineHeight: 48, letterSpacing: -1 }]}>{to.code}</Text>
              <Text style={s.soft} numberOfLines={1}>{to.city}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Cell name="Kalkış" value={clockOf(at)} />
            <Cell name="İniş" value={clockOf(at + mins * 60000)} />
            <Cell name="Koltuk" value={seat} />
            <Cell name="Pilot" value={pilot.name} />
          </View>
          {ticket.topic ? (
            <Tap onPress={onTopic} disabled={!onTopic} accessibilityRole={onTopic ? 'button' : 'text'} accessibilityLabel={`Sefer: ${ticket.topic.text}, ${ticket.topic.goal}`} accessibilityHint={onTopic && 'Başka konu seç'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Cell name={['Sefer', ticket.topic.goal].filter(Boolean).join(', ')} value={ticket.topic.text} />
              {ticket.topic.done || onTopic ? <Icon name={ticket.topic.done ? 'check-circle' : 'swap-horizontal'} size={22} color={ticket.topic.done ? C.sun : C.soft} /> : null}
              <Once on={ticket.topic.done}>
                <Gain count={2} style={{ right: 0, top: -4 }} />
              </Once>
            </Tap>
          ) : null}
        </View>
      </Animated.View>
      <Animated.View style={[{ height: 5, justifyContent: 'center', alignItems: 'center' }, line]} pointerEvents="none">
        <Svg xml={dots} width={width - 20} height={2} />
      </Animated.View>
      <View style={{ height: STUB }}>
        <GestureDetector gesture={drag}>
          <Animated.View
            pointerEvents={mode === 'yeni' ? 'auto' : 'none'}
            accessibilityElementsHidden={mode !== 'yeni'}
            importantForAccessibility={mode === 'yeni' ? 'auto' : 'no-hide-descendants'}
            style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, backgroundImage: C.glass, boxShadow: C.edge, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, transformOrigin: '50% 0%' }, stub]}>
            <Svg xml={bars} width={wide} height={40} />
            <Icon name="chevron-double-down" size={24} color={C.soft} />
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

/** İnilen şehirlerin damgaları; boşken yerleri soluk durur */
export function Passport({ stamps }: { stamps: State['focus']['stamps'] }) {
  const list = passportOf(stamps);
  const planes = usePick(x => x.hangar.length);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 24 }}>
        <Text style={[s.strong, { fontSize: 15 }]} accessibilityRole="header">Pasaport</Text>
        <Text style={[s.soft, { flexShrink: 1 }]} numberOfLines={1}>{list.length ? `${list.length} şehir` : 'İlk damga ilk inişte'}</Text>
        <Tap onPress={() => router.push('/album')} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Uçak albümü, ${planes} tür`} style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="radar" size={17} color={C.accent} />
          <Text style={[s.strong, { fontSize: 15, color: C.accent }]}>Uçak albümü{planes ? ` ${planes}` : ''}</Text>
        </Tap>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 22, paddingVertical: 6, alignItems: 'center', minHeight: 52 }}>
        {list.length
          ? list.map(x => <Stamp key={x.port.code} city={x.count > 1 ? `${x.port.city} ×${x.count}` : x.port.city} at={x.at} small />)
          : [0, 1, 2, 3].map(i => <View key={i} style={{ width: 78, height: 40, borderRadius: 8, borderWidth: 1.5, borderColor: C.ink + '2E', borderStyle: 'dashed', transform: [{ rotate: i % 2 ? '3deg' : '-4deg' }] }} />)}
      </ScrollView>
    </View>
  );
}
