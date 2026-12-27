import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { askGame, boardNow, boardOf, canMeet, gameOf, leadOf, mateOf, newGame, playPit, rivalOf, stampOf, wordsOf, type Foe } from '@/core/mangala';
import type { State } from '@/core/store';
import { change, checkMail } from '@/core/widgets';
import { Canli } from './canli';
import { Segment } from './cubuk';
import { feel } from './dokun';
import { C, Card, Pill, s } from './kit';
import { Burst, Gain, Once } from './kutla';
import { Table, useReel } from './mangala';
import { Rise, useVisible } from './motion';
import { useNow } from './plan';
import { ask } from './sor';

const WARM = ['sevin' as const, 'sevgi' as const];
const WIDGETS = ['IkimizWidget', 'PetWidget'];

/** lost: son bakışta internete ulaşılamadı. send: hamleyi arkadaşına yollar. again: baştan başlamak ister misin */
function Game({ state, foe, now, visible, lost, send, again }: { state: State; foe: Foe; now: number; visible: boolean; lost: boolean; send: () => void; again: () => void }) {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const calm = useReducedMotion() || !state.motion;
  const friend = foe === 'arkadas';
  const game = gameOf(state, foe);
  /** Arkadaşının son sırası: sayfa açılınca gözünün önünde yeniden oynanır */
  const [past] = useState(() => {
    let k = 0;
    while (friend && k < game.moves.length && boardOf(game, game.moves.length - k)!.by === 1) k++;
    return k;
  });
  const { shot, busy, skip } = useReel(game, `${game.n}-${game.first}`, calm, past);
  const { board } = shot;
  const { title, line, voice } = wordsOf(state, board, now, foe);
  const [rival, mate] = [rivalOf(state, now, foe), mateOf(state, now)];
  const [prize, setPrize] = useState(0);
  const run = async (fn: (s: State) => State) => {
    const before = state.pet.food;
    setPrize((await change(fn, WIDGETS)).pet.food - before);
    if (friend) send();
  };
  /** Hamle daha telefonda */
  const waits = friend && state.pair.game.owed === 'yeni';
  const gap = leadOf(board, 0);
  const pose = (who: 0 | 1) => (board.over ? (gap && gap > 0 === !who ? 'sevin' : 'sevgi') : board.by === who && board.took > 2 ? 'sevin' : 'dur');
  const running = visible && state.motion;
  const w = Math.min(width - 20, 460);
  /** Başlık, seçiciler ve alttaki düğmeden kalan boy */
  const room = height - top - bottom - 230 - (state.pair.with ? 56 : 0);
  /** Petlerin eni: aralarında söze, altlarında tahtaya yer kalır */
  const pet = Math.min(124, w * 0.29, Math.max(60, (room - 250) / 1.25));
  const h = Math.max(250, Math.min(312, room - pet * 1.25));
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom + 18 }}>
      <View style={{ width: w, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Canli kind={rival.kind} pose={pose(1)} outfit={rival.outfit} width={pet} running={running} mate={1} warm={WARM} talk={voice} />
        {friend ? null : (
          <View style={{ flex: 1, alignSelf: 'flex-start', minHeight: 74, justifyContent: 'center' }}>
            <Rise key={voice} style={{ backgroundColor: '#FFF8EA', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 }}>
              <View style={{ position: 'absolute', left: -5, bottom: 16, width: 13, height: 13, backgroundColor: '#FFF8EA', transform: [{ rotate: '45deg' }] }} />
              <Text style={[s.body, { color: '#4A2A1C' }]} accessibilityLabel={`${rival.name}: ${voice}`}>{voice}</Text>
            </Rise>
          </View>
        )}
        {mate ? <Canli kind={mate.kind} pose={pose(0)} outfit={mate.outfit} width={pet} running={running} mate={-1} warm={WARM} /> : <View style={{ width: pet * 0.3 }} />}
      </View>
      <View>
        {/* Cam hazır resimdir: kurabiyeler onun dışında uçar, her karede yeniden boyanmaz */}
        <Card style={[StyleSheet.absoluteFill, { borderRadius: 32, backgroundColor: C.sheet + 'C4' }]}>{null}</Card>
        <Table shot={shot} busy={busy} calm={calm} width={w} height={h} title={title} line={waits && lost && !busy ? 'İnternet gelince gidecek' : line} onPit={pit => { feel('sec'); run(playPit(pit, stampOf(state, foe))); }} onSkip={skip} />
      </View>
      <View style={{ height: 82, justifyContent: 'flex-end' }}>
        {board.over ? <Pill key="yeni" text="Yeni oyun" icon="play" strong disabled={waits} onPress={() => run(newGame(stampOf(state, foe)))} /> : game.moves ? <Pill key="bastan" text="Baştan" icon="restart" onPress={again} /> : null}
      </View>
      <Once on={board.over && gap > 0} ms={1600}>
        <Burst what="kivilcim" size={26} />
        {prize > 0 ? <Gain count={prize} style={{ left: '44%', top: '46%' }} /> : null}
      </Once>
    </View>
  );
}

/** Mangala: karşıda öteki petlerden biri ya da arkadaşın. Kuyuya dokununca kurabiyeler birer birer dağılır. kim: widget ve bildirim karşısındakini söyler */
export function Mangala({ state, kim }: { state: State; kim?: string }) {
  const visible = useVisible();
  const now = useNow(visible);
  const [wanted, setWanted] = useState<Foe>(kim === 'arkadas' ? kim : kim ? 'pet' : state.mangala.foe);
  const who = state.pair.stage === 'bagli' ? state.pair.with : null;
  const foe: Foe = who ? wanted : 'pet';
  const ready = canMeet(state);
  /** Sayfadaki seçim ana ekrandaki tahtaya da geçer. Arkadaşının hamlesi gelince burası kendiliğinden değişmez, petle oyunun bölünmesin */
  const choose = (next: Foe) => {
    setWanted(next);
    change(x => (x.mangala.foe === next ? x : { ...x, mangala: { ...x.mangala, foe: next } }), WIDGETS.slice(0, 1));
  };
  useEffect(() => {
    if (!kim) return;
    choose(kim === 'arkadas' ? kim : 'pet');
    // Aynı bildirime ya da widget'a yine dokununca yine çalışsın
    setTimeout(() => router.setParams({ kim: undefined }));
  }, [kim]);
  const [lost, setLost] = useState(false);
  const calm = useRef(0);
  const look = () => checkMail().then(news => { if (news.length) calm.current = 0; setLost(false); }, () => setLost(true));
  const send = () => {
    calm.current = 0;
    look();
  };
  // Karşı karşıyayken posta İkimiz'deki gibi yoklanır: ilk dakika ve oynandıkça sık, sonra seyrek. Daha tanışılmadıysa bir kez daha sorulur: ilk haber eski sürüme gitmiş olabilir
  useEffect(() => {
    if (!visible || foe === 'pet') return;
    if (ready) send();
    else change(askGame, []).then(send);
    const timer = setInterval(() => (++calm.current < 10 || calm.current % 4 === 0) && look(), 6000);
    return () => clearInterval(timer);
  }, [visible, foe]);
  const again = () =>
    ask({ title: 'Baştan başlansın mı?', line: foe === 'pet' ? 'Süren oyun silinir.' : 'Süren oyun ikinizde de silinir.', yes: 'Baştan', late: true }).then(ok => void (ok && change(newGame(stampOf(state, foe)), WIDGETS).then(() => foe === 'pet' || send())));
  const open = foe === 'pet' || ready;
  const turn = who && ready && foe === 'pet' && state.pair.game.n > 0 && !boardNow(state, 'arkadas').turn && !boardNow(state, 'arkadas').over;
  return (
    <>
      {who ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
          <Segment options={[{ id: 'pet', name: rivalOf(state, now, 'pet').name }, { id: 'arkadas', name: turn ? `${who.name.split(' ')[0]}, sıra sende` : who.name }]} value={foe} onChange={choose} />
        </View>
      ) : null}
      {open ? (
        <Game key={foe} state={state} foe={foe} now={now} visible={visible} lost={lost} send={send} again={again} />
      ) : who ? (
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 16 }}>
          <Card style={{ gap: 14, alignItems: 'center', paddingVertical: 26, backgroundColor: C.sheet + 'C4' }}>
            <Text style={[s.h2, { textAlign: 'center' }]}>{who.name} daha masada değil</Text>
            <Text style={[s.body, { textAlign: 'center' }]}>Panom’unu güncelleyince oynarsınız.</Text>
          </Card>
        </View>
      ) : null}
    </>
  );
}
