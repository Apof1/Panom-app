import { router } from 'expo-router';
import { startTransition, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayName } from '@/core/plan';
import { dayKey, readState, useLoaded } from '@/core/store';
import { change } from '@/core/widgets';
import { NEWS } from '@/core/yenilikler';
import { RoundButton, Screen, s } from '@/ui/kit';
import { usePage, useSettled } from '@/ui/motion';
import { usePlaced } from '@/ui/preview';
import { NewsCard } from '@/ui/yenilik';

/** Panom'a son gelenler, güne göre. Açılınca hepsi görülmüş sayılır */
export default function News() {
  usePage(); // renk ve yazı tipi değişince yenilenir
  const loaded = useLoaded();
  const placed = usePlaced();
  const { bottom } = useSafeAreaInsets();
  /** En üstte görünen kart; her kartın listedeki yeri tops içinde */
  const [at, setAt] = useState(0);
  const { current: tops } = useRef<number[]>([]);
  // Önce ilk üç kart resimleriyle, sonra gerisi
  const all = useSettled(useSettled(loaded));
  useEffect(() => {
    if (!loaded) return void readState().catch(() => undefined);
    change(x => ({ ...x, news: NEWS[0].id }), []).catch(() => undefined);
  }, [loaded]);
  const today = dayKey(Date.now());
  return (
    <Screen title="Yenilikler" right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {loaded ? (
        // Kartların hepsi dizili durur, yalnız yakındakilerin resmi çizilir. FlatList kartları söküp taktıkça listenin boyu oynuyor, sona varınca sayfa zıplıyor ya da boş kalıyordu
        <ScrollView
          scrollEventThrottle={16}
          onScroll={e => {
            const y = e.nativeEvent.contentOffset.y;
            startTransition(() => setAt(tops.findLastIndex(top => top <= y)));
          }}
          contentContainerStyle={[s.list, { gap: 28, paddingBottom: bottom + 24 }]}>
          {NEWS.slice(0, all ? undefined : 3).map((item, i) => (
            <View key={item.id} onLayout={e => void (tops[i] = e.nativeEvent.layout.y)} style={{ gap: 14 }}>
              {item.day === NEWS[i - 1]?.day ? null : <Text style={[s.h2, { paddingHorizontal: 4, paddingTop: i ? 14 : 0 }]} accessibilityRole="header">{dayName(item.day, today)}</Text>}
              <NewsCard item={item} placed={placed} near={i > at - 3 && i < at + 5} />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
