import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EVERY, GROUPS, rowsOf } from '@/core/catalog';
import { readState, useLoaded } from '@/core/store';
import { Empty, RoundButton, Screen, s } from '@/ui/kit';
import { usePage } from '@/ui/motion';
import { usePlaced } from '@/ui/preview';
import { Pair } from '@/ui/vitrin';

/** Bir rafın hepsi, gerçek boyutunda. "ana": ana ekranda duranlar */
export default function ShelfPage() {
  usePage(); // renk ve yazı tipi değişince yenilenir
  const { ad } = useLocalSearchParams<{ ad: string }>();
  const loaded = useLoaded();
  const placed = usePlaced();
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    if (!loaded) readState().catch(() => undefined);
  }, [loaded]);
  const group = GROUPS.find(g => g.id === ad);
  const rows = useMemo(() => rowsOf(ad === 'ana' ? EVERY.filter(x => placed[x.name]) : (group?.items ?? [])), [ad, group, placed]);
  return (
    <Screen title={ad === 'ana' ? 'Ana ekranında' : (group?.name ?? 'Raf bulunamadı')} right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/widgetlar'))} />}>
      {!loaded ? null : rows.length ? (
        <FlatList data={rows} keyExtractor={x => x[0].name} renderItem={({ item }) => <Pair row={item} placed={placed} own={ad === 'ana'} />} initialNumToRender={3} maxToRenderPerBatch={2} windowSize={5} contentContainerStyle={[s.list, { gap: 12, paddingBottom: bottom + 24 }]} />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 60 }}><Empty icon="home-outline" title={ad === 'ana' ? 'Ana ekranın boş' : 'Raf boş'} line={ad === 'ana' ? 'Panom widget’ı daha yok.' : undefined} /></View>
      )}
    </Screen>
  );
}
