import { memo, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { PET_H, PET_W } from '@/core/character';
import { GAME_MS, MOST_PRIZE, PRIZES, dropsOf, pointsOf, type Drop } from '@/core/oyun';
import { petOf } from '@/core/pet';
import { awayOf, endGame, hiddenIn, readState, type State } from '@/core/store';
import { change } from '@/core/widgets';
import { Canli } from './canli';
import { feel, useEdges } from './dokun';
import { C, Card, Pill, s } from './kit';
import { COOKIE, GOLD } from './pet';
import { Svg } from './svg';

const SIZE = 46;
const PET = 150;
const TALL = (PET * PET_H) / PET_W;

/** Düşen bir kurabiye. fate: 1 yakalandı, 2 kaçtı */
const Falling = memo(function Falling({ drop, i, clock, fate, width, height }: { drop: Drop; i: number; clock: SharedValue<number>; fate: SharedValue<number[]>; width: number; height: number }) {
  const moved = useAnimatedStyle(() => {
    const u = (clock.get() - drop.at) / drop.ms;
    // Görünmeyenler her karede yeniden yerleştirilmesin
    if (u <= 0 || u >= 1 || fate.get()[i] === 1) return { opacity: 0, transform: [{ translateX: 0 }, { translateY: -SIZE }, { rotate: '0deg' }] };
    return {
      opacity: Math.min(1, (1 - u) * 8),
      transform: [{ translateX: drop.x * width - SIZE / 2 }, { translateY: u * height - SIZE }, { rotate: `${Math.round(u * (i % 2 ? 220 : -220))}deg` }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: SIZE, height: SIZE }, moved]} pointerEvents="none">
      <Svg xml={drop.gold ? GOLD : COOKIE} width={SIZE} height={SIZE} />
    </Animated.View>
  );
});

type End = { score: number; best: boolean; prize: number; won: number };

/** Kurabiye yakalama: pet parmağın altında gider gelir, otuz saniye. playing: oyun sürüyor; o sırada sayfanın seçicisi kalkar, yerinde puan ve süre durur. bar: seçicinin boyu */
export function Catch({ state, playing, setPlaying, bar }: { state: State; playing: boolean; setPlaying: (on: boolean) => void; bar: number }) {
  const { bottom } = useSafeAreaInsets();
  const { pet } = state;
  const now = Date.now();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [drops, setDrops] = useState<Drop[]>([]);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(GAME_MS / 1000);
  const [end, setEnd] = useState<End | null>(null);
  /** Oyunun ortasında saklanma saati gelirse pet elinden alınmaz */
  const away = playing || end ? '' : awayOf(pet, now) ? 'evde değil, dönünce' : hiddenIn(pet, now) ? 'saklandı, bulunca' : '';
  const [clock, points, x, hop] = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const fate = useSharedValue<number[]>([]);
  const second = useSharedValue(0);
  const { w, h } = size;
  /** Petin başıyla elleri arası: kurabiye buradayken yakalanır */
  const [top, low] = [h - TALL * 0.98, h - TALL * 0.55];

  const finish = async (n: number) => {
    frame.setActive(false);
    const before = (await readState()).pet;
    const after = (await change(endGame(n), ['PetWidget'])).pet;
    setPlaying(false);
    setEnd({ score: n, best: n > before.game.best, prize: after.food - before.food, won: after.game.won });
  };
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (clock.get() >= GAME_MS) return;
    // Uygulama arkaya gidip gelince süre atlamaz
    const t = clock.get() + Math.min(timeSincePreviousFrame ?? 16, 50);
    clock.set(t);
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const y = ((t - d.at) / d.ms) * h - SIZE / 2;
      if (y < top || fate.get()[i]) continue;
      const near = Math.abs(d.x * w - x.get()) < PET * 0.42;
      if (y <= low && !near) continue;
      const got = y <= low;
      fate.modify(v => {
        'worklet';
        v[i] = got ? 1 : 2;
        return v;
      });
      if (!got) continue;
      points.set(points.get() + pointsOf(d));
      hop.set(withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 160 })));
      scheduleOnRN(setScore, points.get());
      scheduleOnRN(feel, 'yakala');
    }
    const s = Math.max(0, Math.ceil((GAME_MS - t) / 1000));
    if (s !== second.get()) {
      second.set(s);
      scheduleOnRN(setLeft, s);
    }
    if (t >= GAME_MS) scheduleOnRN(finish, points.get());
  }, false);
  const drag = usePanGesture({
    enabled: playing,
    minDistance: 0,
    onBegin: e => {
      x.set(withTiming(Math.min(w - 30, Math.max(30, e.x)), { duration: 90 }));
    },
    onUpdate: e => {
      x.set(Math.min(w - 30, Math.max(30, e.x)));
    },
  });
  // Ekranın kenarından başlayan sürüklemeyi telefon geri hareketi sayıyor: otuz saniyelik oyun yarıda kapanmasın
  const field = useEdges(playing);
  useEffect(() => {
    if (!playing) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [playing]);
  useEffect(() => () => setPlaying(false), []);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() - PET / 2 }, { translateY: -14 * hop.get() }] }));
  const start = () => {
    setDrops(dropsOf(Date.now()));
    clock.set(0);
    points.set(0);
    fate.set([]);
    second.set(GAME_MS / 1000);
    setScore(0);
    setLeft(GAME_MS / 1000);
    setEnd(null);
    setPlaying(true);
    frame.setActive(true);
  };
  const { outfit } = petOf(state, now, {});
  return (
    <>
      <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: bar, marginTop: -bar, paddingHorizontal: 22, opacity: playing ? 1 : 0 }} accessibilityElementsHidden={!playing}>
        <Text style={s.h2}>{score}</Text>
        <Text style={[s.h2, { color: left <= 5 ? C.sun : C.ink }]}>{left} sn</Text>
      </View>
      <View
        ref={field}
        style={{ flex: 1, marginBottom: bottom + 8, overflow: 'hidden' }}
        onLayout={e => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ w: width, h: height });
          if (!playing) x.set(width / 2);
        }}>
        <GestureDetector gesture={drag}>
          <View style={StyleSheet.absoluteFill}>
            {playing ? drops.map((d, i) => <Falling key={i} drop={d} i={i} clock={clock} fate={fate} width={w} height={h} />) : null}
            {w && !away ? (
              <Animated.View style={[{ position: 'absolute', bottom: 0, left: 0 }, moved]} pointerEvents="none">
                <Canli kind={pet.kind} pose={playing ? 'sevin' : end ? 'ye' : 'dur'} outfit={outfit} width={PET} running={!playing && state.motion} />
              </Animated.View>
            ) : null}
          </View>
        </GestureDetector>
        {/* Sürükleme alanının dışında: dokunuşu düğmeden almasın */}
        {playing ? null : (
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <Card style={{ gap: 12, alignItems: 'center', paddingVertical: 22, backgroundColor: C.sheet + 'CC' }}>
              {away ? (
                <Text style={[s.body, { textAlign: 'center' }]}>{pet.name} {away} yakalarsınız.</Text>
              ) : end ? (
                <>
                  <Text style={[s.h2, { fontSize: 30, lineHeight: 38 }]}>{end.score} kurabiye</Text>
                  <Text style={[s.body, { textAlign: 'center' }]}>
                    {end.best ? 'Yeni rekor! ' : `Rekorun ${pet.game.best}. `}
                    {end.prize ? `Kutuna ${end.prize} gerçek kurabiye girdi.` : end.won >= MOST_PRIZE ? 'Bugünkü gerçek kurabiyelerini kazandın.' : `${PRIZES[0]} olunca kutuna bir gerçek kurabiye girer.`}
                  </Text>
                </>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={s.body}>Sarılar 3 puan</Text>
                  {pet.game.best ? <Text style={[s.soft, { color: C.ink, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: C.fill }]}>Rekor {pet.game.best}</Text> : null}
                </View>
              )}
              {away ? null : <Pill text={end ? 'Bir daha' : 'Başla'} icon="play" strong onPress={start} />}
            </Card>
          </View>
        )}
      </View>
    </>
  );
}
