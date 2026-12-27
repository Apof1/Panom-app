import { useState, type ReactNode } from 'react';
import { Platform, Text } from 'react-native';
import Animated, { SensorType, useAnimatedReaction, useAnimatedSensor, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePick } from '@/core/store';
import { polar } from '@/core/svg';
import { C, s, useSlide } from './kit';
import { useVisible } from './motion';

/** Kadranın çizimi 152 birimlik karededir, ortası 76 */
export const MID = 76;
/** Kadranın çevresi: çentikler ve dışından içeri bakan rüzgâr. dir: rüzgârın geldiği yön, kuzeyden derece; bilinmiyorsa boş. full: içi dolu, dört yönde çentiklerin yeri harflere (Letters) kalır */
export function rim(dir: number | undefined, full: boolean): string {
  const ticks = Array.from({ length: 72 }, (_, i) => (full && (i % 18 < 2 || i % 18 > 16) ? '' : `<path transform="rotate(${i * 5} 76 76)" d="M76 15L76 ${i % 18 ? (i % 6 ? 19 : 22) : 23}" stroke="${C.ink}" stroke-opacity="${i % 6 ? 0.28 : 0.6}" stroke-width="${i % 18 ? 1.2 : 2}" stroke-linecap="round"/>`)).join('');
  // Rüzgârın ucu gittiği yanı gösterir
  const wind = dir == null ? '' : `<path transform="rotate(${dir} 76 76)" d="M68.8 1.4Q76 4.1 83.2 1.4L77.5 11Q76 13 74.5 11Z" fill="${C.accent}" stroke="${C.accent}" stroke-width="2.4" stroke-linejoin="round"/>`;
  return ticks + wind;
}
/** Dört yönün harfi: kadranla birlikte yer değiştirir ama hep dik durur. Turning'in içine konur. size: kadranın eni; full: kadranın içi dolu, harfler çentiklerin arasına çekilir */
export function Letters({ angle, live, size, full }: Turn & { size: number; full: boolean }) {
  const upright = useAnimatedStyle(() => ({ transform: [{ rotate: `${live ? -angle.get() : 0}deg` }] }));
  return ['K', 'D', 'G', 'B'].map((x, i) => {
    const [cx, cy] = polar(MID, MID, full ? 57 : 47.6, i * 90).map(v => (v * size) / (2 * MID));
    return (
      <Animated.View key={x} aria-hidden pointerEvents="none" style={[{ position: 'absolute', left: cx - 10, top: cy - 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }, upright]}>
        <Text allowFontScaling={false} style={[s.strong, { fontSize: 12, lineHeight: 16, fontWeight: '700', color: i ? C.soft : C.sun }]}>{x}</Text>
      </Animated.View>
    );
  });
}

/** Telefonun kuzeye göre dönüşü, derece. live: kadranlar onunla döner; hareket kapalıyken ve tarayıcıda kuzey yukarıda durur. Sayfada bir kez kurulur */
export type Turn = { angle: SharedValue<number>; live: boolean };
export function useTurn(): Turn {
  const live = [useVisible(), usePick(x => x.motion), !useReducedMotion(), Platform.OS === 'android'].every(Boolean);
  return { angle: useSharedValue(0), live };
}
/** Pusulanın kuzeyi Türkiye'de gerçek kuzeyin bu kadar doğusunda, derece. shortcut: başka ülkede birkaç derece yanlıştır, orada kullanılırsa yere göre hesapla */
const EAST = 6;
/** Algılayıcının tek dinleyicisi: yalnız kadran görünürken ekranda durur, yoksa algılayıcı dinlenmez */
export function Listen({ angle }: Pick<Turn, 'angle'>) {
  const { sensor } = useAnimatedSensor(SensorType.ROTATION, { interval: 40 });
  const slide = useSlide();
  const seen = useSharedValue(0);
  useAnimatedReaction(
    () => (sensor.get().yaw * 180) / Math.PI - EAST,
    now => {
      // Sayfa kayarken iğne bekler
      const y = slide ? slide.get() : 0;
      if (y !== seen.get()) return seen.set(y);
      // Algılayıcının titremesi sayfayı boşuna çizdirmesin
      if (Math.abs(now - angle.get()) >= 1) angle.set(now);
    },
  );
  return null;
}
/** Telefon döndükçe içindekiler de döner */
export function Turning({ angle, live, children, through }: Turn & { children: ReactNode; /** Dokunuş içindekilere gider, kendisi tutmaz */ through?: boolean }) {
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${live ? angle.get() : 0}deg` }] }));
  return <Animated.View style={turned} pointerEvents={through ? 'box-none' : 'auto'}>{children}</Animated.View>;
}
/** Kuzeyden dir derecedeki, yüzünün baktığı yöne göre hangi yanda: 0 karşısı, saat yönünde sekizde bir. Kadran durunca -1: sayfa sökülmez, eski yan yazıda kalmasın */
export function useSide(dir: number, { angle, live }: Turn): number {
  const [side, setSide] = useState(-1);
  useAnimatedReaction(
    () => Math.round((((dir + angle.get()) % 360) + 360) / 45) % 8,
    (now, before) => {
      if (now !== before) scheduleOnRN(setSide, now);
    },
  );
  return live ? side : -1;
}
