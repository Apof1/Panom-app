import { requireNativeView } from 'expo';
import { useIsFocused } from 'expo-router';
import { memo, useId, useMemo, type ComponentType } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { usePick } from '@/core/store';
import { skyMoves } from '@/core/svg';
import { useAwake, useLook } from './kit';
import { useBeat } from './vurus';

type Props = { frames: string[]; every: number; style?: StyleProp<ViewStyle> };
/** Çizimi arka planda okuyup tek parça olarak gösteren Android görünümü (SvgView.kt). Yazı tipi çözücüsü ana ekrandakiyle aynıdır */
const Native = Platform.OS === 'android' ? requireNativeView<Props>('Panom') : null;

/** Tarayıcı denemesinde Android görünümü yoktur. Orada bütün çizimler tek belgededir: aynı adlı renk geçişleri karışmasın */
const Web: ComponentType<Props & { width: number; height: number }> = ({ frames, every, width, height }) => {
  const own = useId().replace(/\W/g, '');
  const i = useBeat(every > 0 && frames.length > 1, ms => (every ? Math.floor(ms / every) : 0));
  return <SvgXml xml={(frames[i % frames.length] ?? '').replaceAll('font-family="android-', 'font-family="').replace(/( id="|url\(#|href="#)(\w+)/g, `$1$2${own}`)} width={width} height={height} />;
};

/** xml: tek çizim ya da sırayla dönen kareler. Yüzlerce parçalı çizim bile uygulamada tek görünümdür */
export const Svg = memo(({ xml, width, height, every = 0, baked }: { xml: string | string[]; width: number; height: number; every?: number; /** Duran, çok parçalı çizim hazır resme alınır: sayfa kayarken her karede yolları baştan boyanmaz */ baked?: boolean }) => {
  const frames = useMemo(() => (typeof xml === 'string' ? [xml] : xml), [xml]);
  const view = Native ? <Native frames={frames} every={every} style={{ width, height }} /> : <Web frames={frames} every={every} width={width} height={height} />;
  // collapsable: çizim gerçekten bu kutunun içinde dursun, yoksa doku boş kalır
  return baked ? <View renderToHardwareTextureAndroid collapsable={false} pointerEvents="none" style={{ width, height }}>{view}</View> : view;
});

/** Canlı hava simgesi, ana ekrandaki kareleriyle. light: gökyüzü zemininde beyaz bulut. still: durur */
export function Sky({ code, day, size, light, still }: { code: number; day: boolean; size: number; light?: boolean; still?: boolean }) {
  const { theme } = useLook();
  const motion = usePick(s => s.motion);
  const focused = useIsFocused();
  // Her simge kendi karesini çizdirir: bir dakikadır dokunulmayan sayfada dururlar
  const awake = useAwake();
  const { frames, every } = useMemo(() => skyMoves(light ? { ...theme, ink: '#FFFFFF', accent: '#D6ECFF', sun: '#FFD98A' } : theme, code, day), [theme, code, day, light]);
  // Hazır resim: kayan sayfada onlarca simgenin yolları her karede baştan boyanıyordu (Hava kayarken kare başına 50 yol)
  return <Svg xml={frames} every={motion && focused && awake && !still ? every : 0} width={size} height={size} baked />;
}
