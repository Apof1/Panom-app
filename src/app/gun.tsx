import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasMemory, memoryOf } from '@/core/ogun';
import { addDays } from '@/core/plan';
import { dayKey, fromKey, useLoaded } from '@/core/store';
import { Pill, RoundButton, Screen } from '@/ui/kit';
import { usePage, useVisible } from '@/ui/motion';
import { DayCard } from '@/ui/ogun';
import { useNow } from '@/ui/plan';

const OUT = cubicBezier(0.23, 1, 0.32, 1);
/** Başlık günün ne kadar geride olduğunu söyler: tarihi resmin üstünde yazar */
function agoOf(key: string, today: string): string {
  const days = Math.round((fromKey(today).getTime() - fromKey(key).getTime()) / 86400000);
  const [months, years] = [Math.round(days / 30.4), Math.floor(days / 365.25)];
  return days <= 0 ? 'Bugün' : days === 1 ? 'Dün' : days < 60 ? `${days} gün önce` : years < 1 ? `${months} ay önce` : `${years} yıl önce`;
}
const isDay = (g: unknown): g is string => typeof g === 'string' && /^\d{4}-\d\d-\d\d$/.test(g) && !Number.isNaN(Date.parse(g));

/** "O gün": bir güne dokununca o günün resmi. Parmakla kaydırınca önceki ve sonraki gün; bugünden ilerisi yoktur */
export default function Day() {
  const { g } = useLocalSearchParams<{ g?: string }>();
  const state = usePage();
  const loaded = useLoaded();
  const now = useNow(useVisible());
  const today = dayKey(now);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const still = useReducedMotion() || !state.motion;
  const [at, setAt] = useState<{ key: string; way: number }>({ key: isDay(g) && g <= today ? g : today, way: 0 });
  const key = at.key > today ? today : at.key;
  const move = (by: number) => setAt(old => (addDays(old.key, by) > today ? old : { key: addDays(old.key, by), way: by }));
  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-18, 18])
        .failOffsetY([-18, 18])
        .onEnd(e => {
          if (Math.abs(e.translationX) > 50 || Math.abs(e.velocityX) > 600) move(e.translationX > 0 ? -1 : 1);
        }),
    [today],
  );
  const memory = useMemo(() => memoryOf(state, key, now), [state, key, Math.floor(now / 3600000)]);
  // Bugünün sayfasında, geçen yıl aynı günden bir şey kaldıysa
  const yearAgo = `${Number(key.slice(0, 4)) - 1}${key.slice(4)}`;
  const before = useMemo(() => (key === today && isDay(yearAgo) && hasMemory(memoryOf(state, yearAgo, now))), [state, key, today]);
  // Resim ekranı doldurur ama taşmaz: uzun ekranda boyu, kısa ekranda eni kısalır
  const room = height - top - bottom - 186;
  const w = Math.round(Math.min(width - 32, room / 1.3));
  const high = Math.round(Math.max(w * 1.3, Math.min(w * 1.85, room)));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen
      title={agoOf(key, today)}
      right={<RoundButton icon="close" label="Kapat" onPress={close} />}>
      {loaded ? (
        <GestureDetector gesture={swipe}>
          <View style={{ flex: 1, alignItems: 'center', gap: 14 }} collapsable={false}>
            <Animated.View key={key} style={{ animationName: { from: { opacity: 0, transform: [{ translateX: still ? 0 : at.way * 36 }] } }, animationDuration: at.way ? 260 : 0, animationTimingFunction: OUT }}>
              <DayCard state={state} memory={memory} width={w} high={high} today={key === today} now={now} />
            </Animated.View>
            {/* Oklar resmin altında: başlıkta yer tutmaz, kaydıramayan için de yol olur */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <RoundButton icon="chevron-left" label="Önceki gün" onPress={() => move(-1)} />
              {before ? <Pill key="gecen" text="Geçen yıl bugün" icon="history" onPress={() => setAt({ key: yearAgo, way: -1 })} /> : key < today ? <Pill key="bugun" text="Bugüne dön" icon="calendar-today" onPress={() => setAt({ key: today, way: 1 })} /> : null}
              {key < today ? <RoundButton icon="chevron-right" label="Sonraki gün" onPress={() => move(1)} /> : null}
            </View>
          </View>
        </GestureDetector>
      ) : null}
    </Screen>
  );
}
