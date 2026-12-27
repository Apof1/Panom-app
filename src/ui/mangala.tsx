import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { boardNow, boardOf, canMeet, pileIn, rivalOf, sow, spotsIn, wordsOf, type Board, type Game } from '@/core/mangala';
import type { State } from '@/core/store';
import { C, s } from './kit';
import { Press, Tap } from './motion';
import { COOKIE } from './pet';
import { Svg } from './svg';

const OUT = cubicBezier(0.3, 0.7, 0.3, 1);
/** Taşınan kurabiye yolda biraz kalkar; aynı hareket art arda oynasın diye iki ad */
const LIFTS = [0, 1].map(i => ({ from: { transform: [{ scale: 1 }] }, '45%': { transform: [{ scale: 1.42 + i * 0.001 }] }, to: { transform: [{ scale: 1 }] } }));
/** Kurabiyeler bu arayla bırakılır; kuyudan toplananlar bundan sonra uçar; öteki bu kadar düşünür */
const [DROP, GRAB, THINK] = [170, 420, 900];

/** Ekrandaki bir an. pits: her kuyudaki kurabiyelerin numaraları, hops: her kurabiyenin kaç kez taşındığı, late: toplu uçanların sırası. ring: son düşen yer. board: yazıların anlattığı hâl. wait: bir önceki andan bu kadar sonra */
type Shot = { pits: number[][]; hops: number[]; late: number[]; ring: number; board: Board; wait: number };
const NONE = Array<number>(48).fill(0);
function still(board: Board, wait = 0): Shot {
  let id = 0;
  return { pits: board.pits.map(count => Array.from({ length: count }, () => id++)), hops: NONE, late: NONE, ring: board.last, board, wait };
}
/** Bir hamlenin anları. calm: hareket istenmiyor, yalnızca sonucu */
function shotsOf(from: Shot, pit: number, calm: boolean): Shot[] {
  const next = sow(from.board, pit);
  if (!next) return [];
  const think = from.board.turn || from.board.by === 1 ? THINK : 0;
  if (calm) return [still(next.board, think)];
  const shots: Shot[] = [];
  let shot = from;
  for (const [a, z, count] of next.way) {
    const pits = shot.pits.map(x => [...x]);
    const moved = pits[a].splice(-count);
    pits[z].push(...moved);
    // Dağıtılan teker teker düşer, toplanan birlikte uçar
    const first = !shots.length;
    const grab = z % 7 === 6 && a !== from.board.turn * 7 + pit;
    shot = { pits, hops: shot.hops.map((h, i) => (moved.includes(i) ? h + 1 : h)), late: NONE.map((_, i) => (grab ? Math.max(0, moved.indexOf(i)) * 40 : 0)), ring: grab ? next.board.last : z, board: from.board, wait: first ? think : grab ? GRAB : DROP };
    shots.push(shot);
  }
  shots[shots.length - 1] = { ...shot, ring: next.board.last, board: next.board };
  return shots;
}

/** Kaydedilen hamleleri sırayla oynatır: kayıt çoktan ilerlemiştir, burası yalnızca gösterir. past: açılışta yeniden oynatılacak son hamleler */
export function useReel(game: Game, id: string, calm: boolean, past = 0): { shot: Shot; busy: boolean; skip: () => void } {
  const [film, setFilm] = useState(() => ({ id, moves: game.moves.slice(0, game.moves.length - past), shots: [still(boardOf(game, game.moves.length - past)!)], at: 0 }));
  useEffect(() => {
    setFilm(old => {
      if (old.id === id && old.moves === game.moves) return old;
      const on = old.id === id && game.moves.startsWith(old.moves);
      // Yeni oyunun açılışı oynanır; çoktan ilerlemiş başka bir oyun baştan izletilmez
      const from = on ? old.moves.length : game.moves.length > 8 ? game.moves.length : 0;
      const shots = on ? old.shots.slice(old.at) : [still(boardOf(game, from)!)];
      for (const x of game.moves.slice(from)) shots.push(...shotsOf(shots[shots.length - 1], Number(x), calm));
      return { id, moves: game.moves, shots, at: 0 };
    });
  }, [id, game.moves, calm]);
  const { shots, at } = film;
  const busy = at < shots.length - 1;
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setFilm(old => ({ ...old, at: Math.min(old.at + 1, old.shots.length - 1) })), shots[at + 1].wait);
    return () => clearTimeout(timer);
  }, [film]);
  return { shot: shots[at], busy, skip: () => setFilm(old => ({ ...old, at: old.shots.length - 1 })) };
}

const Cookie = memo(function Cookie({ x, y, r, k, hop, late, calm }: { x: number; y: number; r: number; /** Boyu: hazinede küçülür */ k: number; hop: number; late: number; calm: boolean }) {
  return (
    <Animated.View style={{ position: 'absolute', left: -r, top: -r, width: r * 2, height: r * 2, zIndex: hop, transform: [{ translateX: x }, { translateY: y }, { scale: k }], transitionProperty: 'transform', transitionDuration: calm ? 0 : 300, transitionDelay: late, transitionTimingFunction: OUT }}>
      <Animated.View style={hop && !calm ? { animationName: LIFTS[hop % 2], animationDuration: 300, animationDelay: late, animationTimingFunction: 'ease-in-out' } : undefined}>
        <Svg xml={COOKIE} width={r * 2} height={r * 2} />
      </Animated.View>
    </Animated.View>
  );
});

/** Hazinedeki kurabiyenin yarıçapı */
const JAR = 6.9;
/** Hazinelerin eni; kuyuların üstündeki ve altındaki sayıların yeri */
const [SIDE, OVER, UNDER] = [56, 30, 34];
/** Oynanan tahta. Alttaki yarının her sütunu bir kuyudur: kuyunun kendisine değil hizasına dokunmak yeter */
export function Table({ shot, busy, calm, width, height, title, line, onPit, onSkip }: { shot: Shot; busy: boolean; calm: boolean; width: number; height: number; title: string; line: string; onPit: (pit: number) => void; onSkip: () => void }) {
  const { pits, hops, late, ring, board } = shot;
  const mine = !busy && !board.turn && !board.over;
  const { rx, ry, r, at, spots } = useMemo(() => {
    const step = (width - SIDE * 2) / 6;
    const rx = step * 0.46;
    const ry = Math.max(rx, (height - OVER - UNDER - 66) / 4);
    const r = rx * 0.53;
    const at = (i: number): [number, number] => (i % 7 === 6 ? [i > 6 ? SIDE / 2 : width - SIDE / 2, height / 2] : i > 6 ? [SIDE + (12.5 - i) * step, OVER + ry] : [SIDE + (i + 0.5) * step, height - UNDER - ry]);
    /** Kuyudaki count kurabiyenin yerleri */
    const spots = (i: number, count: number) => (i % 7 === 6 ? pileIn(count, JAR, height - 76).map(([x, y]) => [at(i)[0] + x, height - 48 + y]) : spotsIn(i, count, rx, ry, r).map(([x, y]) => [at(i)[0] + x, at(i)[1] + y]));
    return { rx, ry, r, at, spots };
  }, [width, height]);
  const cookies = useMemo(() => {
    const list: { x: number; y: number; k: number }[] = [];
    pits.forEach((ids, i) => spots(i, ids.length).forEach(([x, y], n) => (list[ids[n]] = { x, y, k: i % 7 === 6 ? JAR / r : 1 })));
    return list;
  }, [pits, spots]);
  const won = board.over ? Math.sign(board.pits[6] - board.pits[13]) : 0;
  return (
    <Tap onPress={busy ? onSkip : undefined} accessible={false} style={{ width, height }}>
      {pits.map((ids, i) => {
        const [x, y] = at(i);
        const store = i % 7 === 6;
        const [w, h] = store ? [46, height - 20] : [rx * 2, ry * 2];
        const lit = board.over ? store && won === (i > 6 ? -1 : 1) : i === ring;
        const open = mine && i < 6 && !!ids.length;
        return (
          <View key={i} style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: Math.min(w, h) / 2, backgroundColor: '#04101366', borderWidth: lit ? 2.5 : open ? 2 : 1, borderColor: lit ? C.sun : open ? C.accent : '#FFFFFF2B' }} />
        );
      })}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {cookies.map(({ x, y, k }, id) => (
          <Cookie key={id} x={x} y={y} r={r} k={k} hop={hops[id]} late={late[id]} calm={calm} />
        ))}
      </View>
      {pits.map((ids, i) => {
        const [x, y] = at(i);
        const store = i % 7 === 6;
        return (
          <Text key={i} importantForAccessibility="no" style={[s.strong, { position: 'absolute', left: x - 24, width: 48, textAlign: 'center', fontVariant: ['tabular-nums'], top: store ? height - 44 : i > 6 ? 6 : y + ry + 4, fontSize: store ? 21 : i > 6 ? 14 : 17, lineHeight: store ? 26 : 20, fontWeight: i > 6 && !store ? '400' : '700', color: i > 6 ? C.soft : C.ink }]}>
            {ids.length}
          </Text>
        );
      })}
      <View pointerEvents="none" style={{ position: 'absolute', left: SIDE, right: SIDE, top: 0, bottom: 0, paddingBottom: UNDER - OVER, alignItems: 'center', justifyContent: 'center' }}>
        <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[s.h2, { fontSize: 22, lineHeight: 28, color: mine || won > 0 ? C.accent : C.ink }]}>{title}</Text>
        {line ? <Text numberOfLines={1} adjustsFontSizeToFit style={[s.soft, { fontSize: 15 }]}>{line}</Text> : null}
      </View>
      {mine
        ? pits.slice(0, 6).map((ids, i) => (
            <Tap
              key={i}
              disabled={!ids.length}
              onPress={() => onPit(i)}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}. kuyu, ${ids.length} kurabiye`}
              style={({ pressed }) => ({ position: 'absolute', left: at(i)[0] - (width - SIDE * 2) / 12, width: (width - SIDE * 2) / 6, top: height / 2, bottom: 0, borderRadius: 20, backgroundColor: pressed ? C.accent + '2E' : 'transparent' })}
            />
          ))
        : null}
    </Tap>
  );
}

/** Tahtanın küçük resmi: her kuyuda kurabiyesi kadar büyük bir yuvarlak */
const mini = ({ pits }: Board) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 36">${pits.flatMap((count, i) => {
    if (i % 7 === 6) return [];
    const [x, y] = [7 + (i > 6 ? 12 - i : i) * 14, i > 6 ? 9 : 27];
    return [`<circle cx="${x}" cy="${y}" r="6.2" fill="#041013" fill-opacity="0.45"/>`, count ? `<circle cx="${x}" cy="${y}" r="${(1.6 + Math.min(3.6, Math.sqrt(count) * 1.05)).toFixed(1)}" fill="#E2A864"/>` : ''];
  }).join('')}</svg>`;
/** Arkadaşınla süren oyunda sıra sendeyse, duvarın başında. Yapacak bir şey yokken görünmez: oyunun kapısı Pet'teki Oyna'dır */
export function MangalaCard({ state, now }: { state: State; now: number }) {
  if (!canMeet(state) || !state.pair.game.n) return null;
  const board = boardNow(state, 'arkadas');
  if (board.turn || board.over) return null;
  const { name } = rivalOf(state, now, 'arkadas');
  return (
    <Press onPress={() => router.navigate('/oyun?kim=arkadas')} accessibilityRole="button" accessibilityLabel={`${name} ile mangala. Sıra sende. Sen ${board.pits[6]}, ${name} ${board.pits[13]}. Oyunu aç`} renderToHardwareTextureAndroid style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }]}>
      <Svg xml={mini(board)} width={77} height={33} />
      <View style={{ flex: 1 }}>
        <Text style={s.strong} numberOfLines={1}>{name} ile mangala</Text>
        <Text style={[s.soft, { color: C.accent }]}>Sıra sende</Text>
      </View>
      <Text style={[s.h2, { fontVariant: ['tabular-nums'] }]}>{board.pits[6]} – {board.pits[13]}</Text>
    </Press>
  );
}
