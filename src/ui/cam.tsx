import { requireNativeView } from 'expo';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { C, CAN, argb, useLook } from './kit';

/** Glass.kt'deki görünümler; eski APK'da bu adda görünüm yoktur, cam kapalıysa (GLASS, kit.tsx) hiç istenmez */
const Page = CAN.blur ? requireNativeView<ViewProps>('Panom', 'GlassPage') : null;
const Pane = CAN.blur ? requireNativeView<ViewProps & { blur: number; base: number }>('Panom', 'GlassPane') : null;

/**
 * Sekmenin sayfası. Camın altından yalnız bu görünür: çubuk ve pencere onun dışındadır, kendilerini bulanıklaştırmaz.
 * Ayardan kapalıyken de yerindedir: sonradan araya girse React sayfayı baştan kurar, widget'ın açtığı kamera ve yarım çizim kaybolurdu.
 * Telefonda çökerse sayfa doğrudan ekranda durur (CAN)
 */
/** Oynayan parçaların çerçevesi açık mı. Telefonda bir şey kesik ya da dokunulmaz görünürse false yapılır, her şey eskisi gibi çizilir */
export const BOUND = true;
/**
 * İçinde oynayan bir şey olan kutu (bulutlar, pet): içindeki değişince Android yalnız bu kutuyu yeniden boyar, bütün sayfayı değil.
 * React Native'in kutuları çocuklarını kırpmaz (clipChildren kapalı); Android öyle bir kutudaki her değişikliği, kırpan ilk ataya kadar
 * büyütür, o da bütün ekrandı (RenderNode::damageSelf, DamageAccumulator). GlassPage düz bir Android kutusudur, çocuğunu kırpar:
 * değişiklik onun çocuğunun sınırında kalır. O yüzden içindeki, kutunun dışına çizemez: spill (sol, üst, sağ, alt) kadar pay bırakılır.
 * Cam açıkken kullanılmaz: orada GlassPage camın altındaki sayfadır
 */
export function Bound({ style, spill, fit, children }: { style?: ViewStyle; spill?: [number, number, number, number]; /** Boyunu içindekiler belirler */ fit?: boolean; children: ReactNode }) {
  // Cam açılıp kapanınca yeniden kurulur: açıkken GlassPage olarak kalsa cam sayfanın yerine bunu bulanıklaştırırdı
  const { blur } = useLook();
  const Box = Page && BOUND && !blur ? Page : null;
  if (fit) return Box ? <Box><View collapsable={false} style={style}>{children}</View></Box> : <View style={style}>{children}</View>;
  if (!spill) return Box ? <Box style={style}><View collapsable={false} style={{ flex: 1 }}>{children}</View></Box> : <View style={style}>{children}</View>;
  const [l, t, r, b] = spill;
  return (
    <View style={style}>
      {Box ? (
        <Box style={{ position: 'absolute', left: -l, top: -t, right: -r, bottom: -b }}>
          {/* İçindekiler eski kutularında durur: yerleri kendi köşesine göre verilenler de kaymaz */}
          <View collapsable={false} style={{ flex: 1 }}>
            <View style={{ position: 'absolute', left: l, top: t, right: r, bottom: b }}>{children}</View>
          </View>
        </Box>
      ) : (
        children
      )}
    </View>
  );
}

export const underGlass = ({ children }: { children: ReactElement }) => (Page ? <Page style={{ flex: 1 }}>{children}</Page> : children);

/**
 * İçine konduğu kutuyu dolduran gerçek cam: açık olan sayfa altından bulanık görünür. Kapalıyken yer tutmaz, kutunun kendi zemini kalır;
 * altında sayfa yokken de öyle. base: keskin sayfanın yerine geçen renk, tint: camın kendi rengi, edge: kenardaki parlama
 */
export function Glass({ base, tint, corners, edge = C.edge }: { base: string; tint: string; corners: ViewStyle; edge?: string }) {
  if (!Pane || !C.blur) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, corners, { overflow: 'hidden' }]}>
      <Pane blur={24} base={argb(base)} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, corners, { backgroundColor: tint, backgroundImage: C.glass, boxShadow: edge }]} />
    </View>
  );
}
