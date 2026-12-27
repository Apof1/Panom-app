import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SETS, type Item } from '@/core/catalog';
import { readState, setSkin, useLoaded } from '@/core/store';
import { change } from '@/core/widgets';
import { C, Icon, Pill, RoundButton, Screen, s } from '@/ui/kit';
import { Press, usePage } from '@/ui/motion';
import { pinHelp, countPlaced, pin, usePlaced } from '@/ui/preview';
import { Home, Sample, homeWide, useSamples } from '@/ui/vitrin';

/** Telefonun sorusu bekleniyor. chain: onaylanınca sıradaki de sorulur */
type Wait = { name: string; had: number; chain: boolean; since: number };

/** Hazır takım: ana ekrandaki duruşu ve parçaları. Android her widget'ı ayrı sorar; sırayla eklerken biri onaylanınca öteki kendiliğinden sorulur */
export default function SetPage() {
  usePage(); // renk ve yazı tipi değişince yenilenir
  const { ad } = useLocalSearchParams<{ ad: string }>();
  const loaded = useLoaded();
  const placed = usePlaced();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const [wait, setWait] = useState<Wait>();
  const [samples, setSample] = useSamples();
  const set = SETS.find(x => x.id === ad);
  const items: Item[] = set?.items ?? [];
  useEffect(() => {
    if (!loaded) readState().catch(() => undefined);
  }, [loaded]);

  const ask = async (name: string, chain: boolean) => {
    const look = items.find(x => x.name === name)?.look;
    if (look != null && (await readState()).skins[name]?.look == null) await change(setSkin(name, { look }), [name]);
    if (await pin(name)) return setWait({ name, had: placed[name] ?? 0, chain, since: Date.now() });
    setWait(undefined);
    pinHelp();
  };
  useEffect(() => {
    if (!wait) return;
    /** Sorudan uygulamaya dönülen an */
    let back = 0;
    /** Sayım sürerken ya da sıradaki sorulurken yeniden bakılmaz: aynı soru iki kez çıkardı. over: bekleyiş bitti */
    let [busy, over] = [false, false];
    const app = AppState.addEventListener('change', x => (back = x === 'active' ? Date.now() : 0));
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      const now = await countPlaced();
      busy = false;
      if (over) return;
      if ((now[wait.name] ?? 0) > wait.had) {
        // Soru kapanmadan yenisi sorulmaz
        if (AppState.currentState !== 'active') return;
        const next = wait.chain ? items.find(x => !now[x.name]) : undefined;
        if (!next) return setWait(undefined);
        busy = true;
        ask(next.name, true);
      } else if ((back && Date.now() - back > 2500) || Date.now() - wait.since > 60000) setWait(undefined); // vazgeçildi
    }, 700);
    return () => {
      over = true;
      app.remove();
      clearInterval(timer);
    };
  }, [wait]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/widgetlar'));
  if (!set) return <Screen title="Takım bulunamadı" right={<RoundButton icon="close" label="Kapat" onPress={close} />}>{null}</Screen>;
  const left = items.filter(x => !placed[x.name]);
  const k = Math.min(0.56, (width - 32 - 150) / homeWide(1));
  return (
    <Screen title={set.name} right={<RoundButton icon="close" label="Kapat" onPress={close} />}>
      {loaded ? (
        <ScrollView contentContainerStyle={[s.list, { gap: 18, paddingBottom: bottom + 24 }]}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Home items={items} k={k} running onSample={setSample} />
            <View style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
              {items.map(x => {
                const [on, asked] = [!!placed[x.name], wait?.name === x.name];
                return (
                  <Press key={x.name} onPress={() => router.push(`/ayar/${x.name}`)} accessibilityRole="button" accessibilityLabel={`${x.title}${on ? ', ana ekranında' : ''}, ayarları`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.strong, { fontSize: 15 }]} numberOfLines={2}>
                        {x.title}
                      </Text>
                      {on || asked ? <Text style={[s.soft, { fontSize: 13, color: C.accent }]}>{on ? 'Ana ekranında' : 'Onay bekliyor'}</Text> : samples.includes(x.name) ? <Sample /> : null}
                    </View>
                    {on ? (
                      <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="check-circle" size={24} color={C.accent} />
                      </View>
                    ) : (
                      <RoundButton icon="plus" label={`${x.title} ana ekrana ekle`} size={40} strong={asked} onPress={() => ask(x.name, false)} />
                    )}
                  </Press>
                );
              })}
            </View>
          </View>
          {wait?.chain ? (
            <Pill key="dur" text="Durdur" icon="pause" onPress={() => setWait(undefined)} />
          ) : left.length ? (
            <Pill text={left.length === items.length ? 'Hepsini sırayla ekle' : `Kalan ${left.length} widget’ı ekle`} icon="playlist-plus" strong onPress={() => ask(left[0].name, true)} />
          ) : (
            <Pill key="tamam" text="Hepsi ana ekranında" icon="check" disabled onPress={() => undefined} />
          )}
          {left.length ? (
            <Text style={[s.soft, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
              {wait?.chain ? 'Buraya döndükçe sıradaki sorulur' : 'Telefon her birini ayrı sorar, onaylayıp buraya dön'}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 18 }}>
            {SETS.filter(x => x !== set).map(x => (
              <Pill key={x.id} text={x.name} onPress={() => router.replace(`/takim/${x.id}`)} />
            ))}
          </View>
        </ScrollView>
      ) : null}
    </Screen>
  );
}
