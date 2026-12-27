import { requireNativeView } from 'expo';
import * as Updates from 'expo-updates';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { AppState, Image, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { PET_H, PET_W, artOf, motionOf, type Pose } from '@/core/character';
import { bonesOf, moreOf, numbersOf, shapeOf, swapsOf } from '@/core/doku';
import { ART } from '@/core/pet-art';
import Panom from '../../modules/panom-yerel';
import type { Props } from './canli';
import { Svg } from './svg';

/**
 * Petin yeni APK'daki hâli: bütün resim tek doku olarak bükülür (Pet.kt). Duruşu Kotlin kendi saatinden hesaplar; buradan yalnız
 * hangi pet olduğu, resimleri ve parmağın etkisi gider. Eski APK'da bu görünüm yoktur, canli.tsx dilimli hâline döner.
 */
type Native = { show: object; warm: string[]; running: boolean; feel?: number[]; onFail?: () => void; style: ViewStyle };
/** Telefonda bir sorun çıkarsa güncellemeyle kapatılır: false iken herkes dilimli peti görür */
const MESH = true;
/** Petle çöken bir açılıştan sonra yoktur, yeni güncelleme bir kez daha dener (Trial.kt) */
const Skin = MESH && Panom?.pets?.(Updates.updateId ?? '') ? Animated.createAnimatedComponent(requireNativeView<Native>('Panom', 'PetView')) : null;
/** Resim bir kez okunamadıysa uygulama kapanana kadar dilimli pet kalır */
let failed = false;
export const meshes = () => !!Skin && !failed;

const uri = (art: string) => Image.resolveAssetSource(ART[art])?.uri ?? '';

/** Petin, resminin kutusundan taşabildiği kadar: iki yana (yürüme ve yana yatma), yukarı (zıplama), aşağı (gölge). Çevresindeki çerçeve (Bound) de bu kadar pay bırakır */
export const reachOf = (width: number, roam = 0): [side: number, top: number, low: number] => [(Math.abs(roam) + 0.3) * width, (0.3 * width * PET_H) / PET_W, (0.06 * width * PET_H) / PET_W];

export function Doku({ kind, pose, outfit, width, running, feel, roam = 0, mate = 0, greet = false, sleepy = false, ground = false, warm, talk, Around, onFail }: Props & { Around: ComponentType<{ pose: Pose; width: number; height: number }>; onFail: () => void }) {
  const height = (width * PET_H) / PET_W;
  const still = useReducedMotion();
  // Uygulama arkadayken açık kalan sayfa da odakta sayılır
  const [front, setFront] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', x => setFront(x === 'active'));
    return () => sub.remove();
  }, []);
  const on = running && front && !still;
  // Zıplama, yürüme ve yana yatma resmin kutusundan taşar: görünüm o kadar büyüktür
  const [side, top, low] = reachOf(width, roam);
  const show = useMemo(() => {
    const art = artOf(kind, pose, outfit);
    const bones = bonesOf(art);
    // Kuklanın selamı el sallamaktır, resmi değişmez
    const hello = greet && pose === 'dur' && !bones ? artOf(kind, 'sevin', outfit) : '';
    const shape = shapeOf(kind, art);
    return {
      kind, pose, roam, mate, greet: greet && pose === 'dur', sleepy, tiny: width < 110, more: moreOf(art), rig: !!bones, ground, ...numbersOf(kind), ...shape,
      // Kuklanın kuyruğu ayrı bir parçadır
      tail: bones ? [] : shape.tail,
      art: uri(art), wink: `${art}_kirp` in ART ? uri(`${art}_kirp`) : '',
      // ALT 1 iken, o anki harekete göre görünen öteki resimler: selam (sevinen resim) ve kuklanın yapamadıkları
      alts: [...(hello ? [{ code: 8, art: hello, grow: 1 }] : []), ...swapsOf(art)].map(x => ({ ...x, art: uri(x.art) })),
      parts: bones?.map(b => ({ ...b, art: uri(b.art), wink: b.wink && uri(b.wink) })) ?? [],
      box: [side, top, width, height],
    };
  }, [kind, pose, outfit, roam, mate, greet, sleepy, ground, width, height, side, top]);
  const soon = useMemo(() => (warm ?? []).map(p => uri(artOf(kind, p, outfit))), [warm, kind, outfit]);
  // Yeni bir söz söylerken iki buçuk saniye eliyle anlatır (canli.tsx'teki gibi)
  const saying = useSharedValue(0);
  useEffect(() => {
    if (talk) saying.set(withSequence(withTiming(1, { duration: 300 }), withDelay(2400, withTiming(0, { duration: 600 }))));
  }, [talk, saying]);
  const touch = useAnimatedProps(() => ({ feel: feel ? [feel.lean.get(), feel.squash.get(), feel.tickle.get(), feel.near.get(), feel.stroke.get(), saying.get()] : [0, 0, 0, 0, 0, saying.get()] }));
  if (!Skin) return null;
  return (
    <View style={{ width, height }} pointerEvents="none">
      <Skin show={show} warm={soon} running={on} animatedProps={touch} onFail={() => { failed = true; onFail(); }} style={{ position: 'absolute', left: -side, top: -top, width: width + 2 * side, height: height + top + low }} />
      {on ? (
        <Around pose={pose} width={width} height={height} />
      ) : (
        // Hareket kapalıyken ana ekrandaki ilk kare
        <View style={{ position: 'absolute' }}>
          <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PET_W} ${PET_H}">${motionOf(kind, pose, outfit).frames[0].over}</svg>`} width={width} height={height} />
        </View>
      )}
    </View>
  );
}
