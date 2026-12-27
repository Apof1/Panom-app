import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { awayOf, hiddenIn, useLoaded } from '@/core/store';
import { Segment } from '@/ui/cubuk';
import { C, RoundButton, Screen } from '@/ui/kit';
import { Catch } from '@/ui/kurabiye';
import { Mangala } from '@/ui/mangala-oyun';
import { usePage } from '@/ui/motion';
import { Horizon } from '@/ui/ufuk';

const GAMES = [{ id: 'kurabiye' as const, name: 'Kurabiye' }, { id: 'mangala' as const, name: 'Mangala' }];
/** Seçicinin boyu */
const BAR = 46;

/** Oyna: iki oyunun tek kapısı. kim: mangala, karşısında o; widget ve bildirim böyle açar. Yoksa en son oynanan gelir; petin evde değilse mangala, kurabiyeyi o yakalar */
export default function Play() {
  const loaded = useLoaded();
  const { height } = useWindowDimensions();
  return (
    <Screen title="Oyna" scene={<Horizon high={height} />} high={height} open right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/pet'))} />}>
      {loaded ? <Games /> : null}
    </Screen>
  );
}

/** Kayıt okununca kurulur: hangi oyunun geleceğini o söyler */
function Games() {
  const { kim } = useLocalSearchParams<{ kim?: string }>();
  const state = usePage();
  const [game, setGame] = useState<(typeof GAMES)[number]['id']>(() => (kim || state.mangala.newest || awayOf(state.pet, Date.now()) || hiddenIn(state.pet, Date.now()) ? 'mangala' : 'kurabiye'));
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (kim) setGame('mangala');
  }, [kim]);
  return (
    <>
      {/* Öğle göğü parlaktır: seçicinin camı koyu bir zeminde durur, adları okunur */}
      <View style={{ height: BAR, paddingHorizontal: 16 }}>{playing ? null : <View style={{ borderRadius: BAR / 2, backgroundColor: `${C.low}B3` }}><Segment options={GAMES} value={game} onChange={setGame} /></View>}</View>
      {game === 'mangala' ? <Mangala state={state} kim={kim} /> : <Catch state={state} playing={playing} setPlaying={setPlaying} bar={BAR} />}
    </>
  );
}
