import { useMemo, useRef } from 'react';
import { Image, View } from 'react-native';

import { PET_H, PET_W, type Frame, type Motion } from '@/core/character';
import { ART } from '@/core/pet-art';
import type { Reel } from '@/core/widgets';
import { useAwake } from './kit';
import { Svg } from './svg';
import { between, useBeat } from './vurus';

export const COOKIE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#D99B55" stroke="#5A2A1C" stroke-width="2.5"/><circle cx="14" cy="15" r="2.8" fill="#5A3420"/><circle cx="25" cy="13" r="2.2" fill="#5A3420"/><circle cx="24" cy="25" r="3" fill="#5A3420"/><circle cx="13" cy="26" r="2.2" fill="#5A3420"/></svg>';
/** Oyunda üç sayılan */
export const GOLD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#FFD166" stroke="#B7791F" stroke-width="2.5"/><circle cx="14" cy="15" r="2.8" fill="#B7791F"/><circle cx="25" cy="13" r="2.2" fill="#B7791F"/><circle cx="24" cy="25" r="3" fill="#B7791F"/><circle cx="13" cy="26" r="2.2" fill="#B7791F"/></svg>';

/** Sayfanın vuruşunda oynayan karelerin hâli, durunca ilki. Araları sürekli kaydırılmaz (geçiş animasyonu): bütün sayfayı saniyede 120 kez çizdiriyordu */
function useStep(frames: Parameters<typeof between>[0], every: number, running: boolean) {
  // Sayfanın saati çoktan işliyor olabilir, oyun yine ilk karesinden başlar: zarfı getiren pet yolun ortasında belirmesin
  const from = useRef<number>(undefined);
  if (!running) from.current = undefined;
  const q = useBeat(running && frames.length > 1, ms => (running ? (ms - (from.current ??= ms)) / every : 0));
  return between(frames, running ? q : 0);
}

/** Petin ve aracının uygulamadaki hâli: ana ekrandakiyle aynı kareler. x, y verilirse o kadar kayar */
export function PetArt({ motion, width, height = (width * PET_H) / PET_W, running, shade }: { /** Yalnız gölgesi, bu renkte */ shade?: string; motion: { every: number; frames: (Frame & { x?: number; y?: number })[] }; width: number; height?: number; running: boolean }) {
  const { every, frames } = motion;
  const { i, at } = useStep(frames, every, running);
  const f = frames[i];
  // Resimler baştan yüklü durur, sırası gelen görünür: göz kırparken titremesin
  const arts = useMemo(() => [...new Set(frames.map(x => x.art))], [frames]);
  if (!f) return <View style={{ width, height }} />;
  return (
    // Dokunuşun yeri petin tamamına göre ölçülsün
    <View style={{ width, height, transform: [{ translateX: at('x') }, { translateY: at('y') }] }} pointerEvents="none">
      <View style={{ width, height, transformOrigin: '50% 96%', transform: [{ translateX: at('dx') * width }, { translateY: at('dy') * height }, { rotate: `${at('turn')}deg` }, { scaleX: at('sx', 1) }, { scaleY: at('sy', 1) }] }}>
        {arts.map(art => (
          <Image key={art} source={ART[art]} resizeMode="contain" resizeMethod={width < 130 ? 'resize' : 'auto'} style={{ position: 'absolute', width, height, opacity: art === f.art ? 1 : 0, tintColor: shade }} fadeDuration={0} />
        ))}
      </View>
      {f.over ? (
        <View style={{ position: 'absolute' }}>
          <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round((PET_H * width) / height)} ${PET_H}">${f.over}</svg>`} width={width} height={height} />
        </View>
      ) : null}
    </View>
  );
}

/** Widget'ın kare kare oynayan parçası: pet, araç, bulut, akan yol */
export function Flip({ reel, width, height, running: wanted }: { reel: Reel; width: number; height: number; running: boolean }) {
  // Dinlenen sayfada o da bekler, dokununca sürer
  const running = useAwake() && wanted;
  const { every, frames, w, h } = reel;
  const drawn = useMemo(() => frames.flatMap(f => ('svg' in f ? [f.svg] : [])), [frames]);
  // Gezen çizim hep aynı resimdir, yalnızca yeri değişir
  const { at } = useStep(frames as Parameters<typeof between>[0], every, running && !!w && drawn.length > 1);
  if (!drawn.length) return <PetArt motion={reel as unknown as Motion} width={w ?? width} height={h ?? height} running={running} />;
  if (!w || !h) return <Svg xml={drawn} every={running ? every : 0} width={width} height={height} />;
  return (
    <View style={{ transform: [{ translateX: at('x') }, { translateY: at('y') }] }}>
      <Svg xml={drawn[0]} width={w} height={h} />
    </View>
  );
}
