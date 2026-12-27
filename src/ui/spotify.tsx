import { useState } from 'react';
import { ActivityIndicator, Linking, Text } from 'react-native';

import { RETURN, connect, disconnect, refreshSpotify, setClient, setSpotify } from '@/core/spotify';
import { useStore } from '@/core/store';
import { withSpotify } from '@/core/widgets';
import { AddLine, Group } from './form';
import { C, Pill, s } from './kit';

/** Spotify hesabını bağlama; müzik ve çalma listesi ayarlarında aynı */
export function SpotifyBox() {
  const { spotify: me } = useStore();
  const [busy, setBusy] = useState(false);
  const run = (job: () => Promise<unknown>) => async () => {
    setBusy(true);
    await withSpotify(job);
    setBusy(false);
  };
  return (
    <Group title="Spotify hesabı">
      <Text style={s.soft}>
        {me.user
          ? `${me.user} olarak bağlı.`
          : 'Kalp Spotify’daki beğenilerine gider, çalma listelerin ana ekrandan çalar. Premium gerekir.'}
      </Text>
      {me.note ? <Text style={s.error}>{me.note}</Text> : null}
      {busy ? <ActivityIndicator color={C.accent} /> : null}
      {me.user ? (
        <>
          <Pill text="Listeleri yenile" icon="refresh" disabled={busy} onPress={run(() => refreshSpotify(true))} />
          <Pill text="Bağlantıyı kes" icon="link-off" disabled={busy} onPress={run(() => disconnect())} />
        </>
      ) : me.client ? (
        <>
          {/* Ayrı düğmeler: “Bağlantıyı kes”e çift dokunuş Client ID’yi silmesin */}
          <Pill key="bagla" text="Spotify’a bağlan" icon="spotify" strong disabled={busy} onPress={run(connect)} />
          <Pill key="kimlik" text="Client ID’yi değiştir" onPress={() => setSpotify({ client: '', note: '' })} />
        </>
      ) : (
        <>
          <Text style={s.body}>Önce bir kez kurman gerekiyor:</Text>
          <Text style={s.soft}>1. Aşağıdaki düğmeyle Spotify Developer’ı aç, kendi hesabınla gir ve “Create app” de.{'\n'}2. Ada ve açıklamaya Panom yaz.{'\n'}3. “Redirect URI” kutusuna şu adresi yaz (üstüne uzun basınca kopyalanır):</Text>
          <Text selectable style={s.strong}>{RETURN}</Text>
          <Text style={s.soft}>4. Kaydet. Açılan sayfadaki “Client ID”yi kopyala, buraya yapıştır. “Client secret” gerekmez, onu kimseye verme.</Text>
          <Pill text="Spotify Developer’ı aç" icon="open-in-new" onPress={() => Linking.openURL('https://developer.spotify.com/dashboard')} />
          <AddLine placeholder="Client ID" max={40} onAdd={setClient} />
        </>
      )}
    </Group>
  );
}
