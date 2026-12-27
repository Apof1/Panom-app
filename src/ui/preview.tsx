import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Image, View } from 'react-native';
import { getWidgetInfo, requestPinWidget } from 'react-native-android-widget';

import { EVERY } from '@/core/catalog';
import { pictureOf } from '@/core/kart';
import { gather } from '@/core/live';
import type { Layer } from '@/core/oda';
import { sampleOf } from '@/core/ornek';
import type { Live } from '@/core/panels';
import { setSkin, usePick } from '@/core/store';
import { previewOf } from '@/core/widgets';
import { C } from './kit';
import { usePage, useVisible } from './motion';
import { Flip } from './pet';
import { Svg } from './svg';
import { tell } from './sor';

/** Zemindeki resimler: petin odası içindekilerle ya da kartpostal */
export const Room = ({ layers, width, height, round = 0 }: { layers: Layer[]; width: number; height: number; round?: number }) => (
  <View style={{ width, height, borderRadius: round, overflow: 'hidden' }}>
    {layers.map(l => (
      <Image key={l.art} source={pictureOf(l.art)} resizeMode="stretch" resizeMethod="resize" fadeDuration={0} style={{ position: 'absolute', left: l.x, top: l.y, width: l.w, height: l.h }} />
    ))}
  </View>
);

/** Hazır çizim ve üstünde oynayan parçaları */
export function Scene({ drawing: { svg, list, flips, room }, width, height, running, mini }: { drawing: ReturnType<typeof previewOf>; width: number; height: number; running: boolean; mini?: boolean }) {
  let y = 0;
  return (
    <View style={{ width, height }} pointerEvents="none">
      {room ? (
        <View style={{ position: 'absolute' }}>
          <Room layers={room} width={width} height={height} round={24} />
        </View>
      ) : null}
      {/* Duran çizim hazır resimdir: sayfa kayarken yeniden çizilmez. Küçültüleni Mini kendi boyunda hazırlar */}
      <View pointerEvents="none" renderToHardwareTextureAndroid={!mini}>
        <Svg xml={svg} width={width} height={height} />
      </View>
      {list ? (
        <View style={{ position: 'absolute', left: list.x, top: list.y, width: list.w, height: list.h, overflow: 'hidden' }}>
          {list.rows.filter(row => (y += row.h) - row.h < list.h).map((row, i) => (
            <Svg key={i} xml={row.svg} width={list.w} height={row.h} />
          ))}
        </View>
      ) : null}
      {flips.map((f, i) => (
        <View key={i} style={{ position: 'absolute', left: f.x, top: f.y, width: f.w, height: f.h }}>
          <Flip reel={f.reel} width={f.w} height={f.h} running={running} />
        </View>
      ))}
    </View>
  );
}

/** Boşluğu yalnızca telefona bakınca anlaşılanlar */
const ASKS = ['AjandaWidget', 'MuzikWidget'];
/** Vitrinde: kendi kaydı boşsa örnekle çizilir, örnek olup olmadığını onSample söyler */
type Shop = { shop?: boolean; onSample?: (on: boolean) => void };
/** “Örnek” etiketi kartla birlikte gelir: resmi beklese kart sonradan uzar, kayan liste zıplardı. Son sözü resim söyler (onSample) */
export function useSample(name: string | undefined, look?: number) {
  const guess = usePick(x => !!name && !!sampleOf(name, look == null ? x : setSkin(name, { look })(x), {}, Date.now()));
  const [told, tell] = useState<boolean>();
  return [told ?? guess, tell] as const;
}
/** Widget'ın ana ekrandakiyle aynı çizimi. Android'in widget'a çevirdiği resmi beklemek yerine doğrudan çizilir. running: oynayan parçalar kıpırdasın */
export function Preview({ name, width, height, stamp = 0, look, running = false, mini, shop, onSample }: { name: string; width: number; height: number; stamp?: number; look?: number; running?: boolean; mini?: boolean } & Shop) {
  const saved = usePage();
  const focused = useIsFocused();
  const state = useMemo(() => (look == null ? saved : setSkin(name, { look })(saved)), [saved, name, look]);
  const [live, setLive] = useState<Live>();
  useEffect(() => {
    if (!focused) return;
    let on = true;
    gather(name, state).then(l => on && setLive(old => (JSON.stringify(old) === JSON.stringify(l) ? old : l)));
    return () => {
      on = false;
    };
  }, [focused, name, state, stamp]);
  const wait = shop && !live && ASKS.includes(name);
  const sample = useMemo(() => (shop && !wait ? sampleOf(name, state, live ?? {}, Date.now()) : null), [shop, wait, name, state, live, stamp]);
  // Telefon cevap verince söylenir: ondan önceki, yeniden kurulan kartın etiketini söndürüp yakardı
  useEffect(() => {
    if (live) onSample?.(!!sample);
  }, [!!live, !!sample, !!onSample]);
  const drawing = useMemo(() => previewOf(name, sample?.s ?? state, width, height, sample?.live ?? live, sample?.at), [name, state, width, height, live, sample, stamp]);
  // Önce izin isteyip sonra dolmasın
  if (wait) return <View style={{ width, height, borderRadius: 24, backgroundColor: C.card }} />;
  return <Scene drawing={drawing} width={width} height={height} running={running && focused && state.motion} mini={mini} />;
}

const PIN_HELP = "Ana ekranda boş bir yere uzun bas, Widget’lar bölümünden Panom’u seç.";
/** Telefon widget'ı kendisi ekleyemediyse yolu söylenir */
export const pinHelp = () => tell('Elle ekle', PIN_HELP);
export const pin = (widgetName: string) => requestPinWidget({ widgetName }).catch(() => false);

/** Gerçek boyutunda çizilip küçültülen örnek: dar yer düzenine geçmesin */
export const Mini = ({ name, w, h, k, ...rest }: { name: string; w: number; h: number; k: number; look?: number; running?: boolean } & Shop) => (
  <View style={{ width: w * k, height: h * k }} pointerEvents="none" renderToHardwareTextureAndroid={!rest.running}>
    <View style={{ width: w, height: h, transformOrigin: 'top left', transform: [{ scale: k }] }}>
      <Preview name={name} width={w} height={h} {...rest} mini />
    </View>
  </View>
);

/** Ana ekranda hangi widget'tan kaç tane var; olmayanlar yazılmaz */
let placed: Record<string, number> = {};
/** Telefon en az bir kez cevap verdi: o zamana kadar “yok” denmez */
let counted = false;
export const isCounted = () => counted;
const watchers = new Set<() => void>();
export async function countPlaced(): Promise<Record<string, number>> {
  const counts = await Promise.all(EVERY.map(x => getWidgetInfo(x.name).then(list => list.length, () => 0)));
  const now = Object.fromEntries(EVERY.map((x, i) => [x.name, counts[i]] as const).filter(x => x[1]));
  if (!counted || JSON.stringify(now) !== JSON.stringify(placed)) {
    counted = true;
    placed = now;
    watchers.forEach(tell => tell());
  }
  return placed;
}
/** Sayfaya her dönüşte yeniden sayılır: widget ana ekrandan eklenir ve kaldırılır */
export function usePlaced(): Record<string, number> {
  const visible = useVisible();
  useEffect(() => {
    if (visible) countPlaced();
  }, [visible]);
  return useSyncExternalStore(
    tell => {
      watchers.add(tell);
      return () => void watchers.delete(tell);
    },
    () => placed,
  );
}
