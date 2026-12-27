import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { finish } from '@/core/spotify';
import { withSpotify } from '@/core/widgets';
import { View } from 'react-native';
import { Empty, Screen } from '@/ui/kit';

/** Spotify girişinden dönüş: panom-spotify://giris?code=…&state=… */
export default function Return() {
  const { code, state, error } = useLocalSearchParams<{ code?: string; state?: string; error?: string }>();
  useEffect(() => {
    withSpotify(() => finish({ code, state, error })).finally(() => router.replace('/ayar/ListeWidget'));
  }, []);
  return (
    <Screen title="Spotify">
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 60 }}><Empty icon="spotify" title="Bağlanıyor" line="Listelerin geliyor" /></View>
    </Screen>
  );
}
