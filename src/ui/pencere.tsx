import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Kind } from '@/core/character';
import { LAYERS, LIFT, LIP, cloudsOf, glintOf, lightAt, mistOf, poseOf, reach, shadeOf, skyOf, strobeOf, wallOf, windowOf, wingOf, wispsOf } from '@/core/pencere';
import { setShade, type State } from '@/core/store';
import { partOf } from '@/core/ucus';
import { change } from '@/core/widgets';
import { s } from './kit';
import { Tap } from './motion';
import { PetArt } from './pet';
import { useLeft } from './plan';
import { Svg } from './svg';

/**
 * Cam kenarı: uçuş sürerken uçağın penceresi. Gök, bulut katmanları, kanat ve duvar ayrı hazır resimlerdir (core/pencere.ts);
 * hepsini tek saat oynatır: saniyede sekiz kez ilerler, bulutlar bir piksellik adımlarla kayar, uçak ağır ağır yatıp doğrulur.
 * Perde parmağı izler; kapalıyken eski koyu ekrandır, camın ardı sökülür (yaklaşık 80 MB resim) ve dakikadan başka hiçbir şey çizilmez. Şarjda değilken kendiliğinden kapanır.
 */
const TICK = 125;
/** Şarjda değilken pencere bu kadar açık kalır */
const SHUT = 30000;
/** Duvar ekrandan bu kadar taşar: ekran yanmasın diye kayarken kenarı görünmez */
const EDGE = 10;
const INK = '#F3F9FB';

/** Bir bulut katmanı: kendi hızında, bir piksellik adımlarla kayar */
function Strip({ clock, speed, span, top, children }: { clock: SharedValue<number>; speed: number; span: number; top: number; children: ReactNode }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: ((clock.get() * speed) % span) - span }] }));
  return (
    <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top }, move]}>
      {children}
    </Animated.View>
  );
}

type Props = {
  state: State;
  air: { at: number; mins: number };
  /** Uçuşun bitişi ve şimdi (dakikada bir yenilenmesi yeter) */
  end: number;
  now: number;
  city: string;
  kind: Kind;
  /** Sayfaya bakılıyor */
  on: boolean;
  width: number;
  height: number;
  top?: number;
  /** Yan yatmış telefon: pencere sağda, perde yok */
  wide?: boolean;
  charging?: boolean;
  /** Bilette yazan konu: dakika ile şehrin arasında durur */
  topic?: string;
  /** Dokunuldu; perdeyi çekmek dokunuş sayılmaz */
  onTap?: () => void;
};

export function Pencere({ state, air, end, now, city, kind, on, width: W, height: H, top = 0, wide = false, charging = true, topic, onTap }: Props) {
  const calm = [useReducedMotion(), !state.motion].some(Boolean);
  const [closed, setClosed] = useState(!wide && !!state.focus.shade);
  const shade = useSharedValue(closed ? 1 : 0);
  const from = useSharedValue(0);
  /** Kalkıştan beri saniye */
  const clock = useSharedValue((now - air.at) / 1000);
  const win = useMemo(() => windowOf(W, H, top, wide), [W, H, top, wide]);
  const span = Math.round(win.w * 1.6);
  /** Perdenin kapanıp durduğu an: o andan sonra camın ardı yoktur, resimler yenilenmez. 0: perde açık ya da oynuyor */
  const [rest, setRest] = useState(closed ? now : 0);
  const slot = Math.floor((rest || now) / 300000);
  const pics = useMemo(() => {
    const at = slot * 300000;
    return {
      sky: skyOf(state, at, win.w, win.h),
      layers: LAYERS.map((_, i) => cloudsOf(state, at, i, win, span)),
      wing: wingOf(state, at, win.w, win.h, wide),
      wisps: wispsOf(state, at, win, span),
      wall: wallOf(state, at, W + 2 * EDGE, H + 2 * EDGE, { ...win, x: win.x + EDGE, y: win.y + EDGE }),
      shade: shadeOf(state, win.w, win.h),
      glint: glintOf(win.w, win.h, 1 - 0.6 * lightAt(state, at).night),
      mist: mistOf(state, at, win.w, win.h),
      night: lightAt(state, at).night,
    };
  }, [slot, state.theme, state.place, win, W, H, span, wide]);

  const moving = on && !calm && !closed;
  const minute = Math.floor(now / 60000);
  useEffect(() => {
    const set = () => clock.set((Date.now() - air.at) / 1000);
    set();
    if (!moving) return;
    const timer = setInterval(set, TICK);
    return () => clearInterval(timer);
  }, [moving, air.at, minute]);
  useEffect(() => {
    if (wide || charging || closed || !on) return;
    const timer = setTimeout(() => {
      shade.set(withTiming(1, { duration: 1400, reduceMotion: ReduceMotion.Never }));
      setClosed(true);
    }, SHUT);
    return () => clearTimeout(timer);
  }, [wide, charging, closed, on]);

  /** Perdeyi kullanıcı indirdi ya da kaldırdı: seçimi hatırlanır */
  const drag = useRef(0);
  const held = () => {
    drag.current = Infinity;
    setRest(0);
  };
  useEffect(() => {
    if (!closed) return setRest(0);
    if (rest) return;
    // Parmak perdedeyken sökülmez
    const timer = setInterval(() => drag.current === Infinity || setRest(Date.now()), 1500);
    return () => clearInterval(timer);
  }, [closed, rest]);
  const pulled = (shut: boolean) => {
    drag.current = Date.now();
    setClosed(shut);
    change(setShade(shut)).catch(() => undefined);
  };
  const room = win.h - LIP;
  const pull = usePanGesture({
    enabled: !wide,
    activeOffsetY: [-10, 10],
    failOffsetX: [-28, 28],
    onActivate: () => {
      from.set(shade.get());
      scheduleOnRN(held);
    },
    onUpdate: e => {
      shade.set(Math.max(0, Math.min(1, from.get() + e.translationY / room)));
    },
    onDeactivate: e => {
      const shut = Math.abs(e.velocityY) > 300 ? e.velocityY > 0 : shade.get() > 0.5;
      shade.set(withTiming(shut ? 1 : 0, { duration: 240, reduceMotion: ReduceMotion.Never }));
      scheduleOnRN(pulled, shut);
    },
  });

  const [secs, lift] = [air.mins * 60, win.h * LIFT];
  /** Uçak 46 saniyede bir hafifçe yatıp doğrulur */
  const sea = useAnimatedStyle(() => {
    const t = clock.get();
    const bank = Math.sin(t * 0.137);
    return { transform: [{ translateY: poseOf(t / secs)[0] * lift + bank * 2 }, { rotate: `${bank * 0.5}deg` }] };
  });
  const mist = useAnimatedStyle(() => ({ opacity: poseOf(clock.get() / secs)[1] }));
  // Bulutun içinden geçerken iri yığınlar camın önünden hızla akar
  const wisps = useAnimatedStyle(() => ({ opacity: poseOf(clock.get() / secs)[2], transform: [{ translateX: ((clock.get() * 30) % span) - span }] }));
  const wing = useAnimatedStyle(() => {
    const bank = Math.sin(clock.get() * 0.137);
    return { transform: [{ translateY: bank * 1.5 }, { rotate: `${bank * 0.45}deg` }] };
  });
  const glint = useAnimatedStyle(() => {
    const bank = Math.sin(clock.get() * 0.137);
    return { opacity: 0.55 + 0.45 * bank, transform: [{ translateX: bank * win.w * 0.3 }] };
  });
  const strobe = useAnimatedStyle(() => ({ opacity: moving && clock.get() % 1.6 < 0.14 ? 1 : 0 }));
  const blind = useAnimatedStyle(() => ({ transform: [{ translateY: (shade.get() - 1) * room }] }));
  const dark = useAnimatedStyle(() => ({ opacity: shade.get() * 0.95 }));
  // Yolun çizgisi ancak perde kapanırken belirir
  const ghost = useAnimatedStyle(() => ({ opacity: Math.max(0, shade.get() - 0.7) * 2.06 }));
  const words = useAnimatedStyle(() => ({ opacity: 1 - 0.38 * shade.get() }));

  const left = useLeft(end, on);
  const size = wide ? H * 0.36 : 100;
  const ink = [s.huge, { color: INK, fontVariant: ['tabular-nums'], textShadowColor: '#00000066', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } }] as const;
  const light = 5 + 3 * pics.night;
  return (
    // Ekran yanmasın: dakikada bir birkaç piksel kayar
    <Tap disabled={!onTap} onPress={() => (Date.now() - drag.current > 500 ? onTap?.() : undefined)} style={{ width: W, height: H, overflow: 'hidden', backgroundColor: '#04080A' }} accessibilityRole={onTap ? 'button' : undefined} accessibilityLabel={`${left} dakika kaldı, ${city}${topic ? `. ${topic}` : ''}`} accessibilityHint={onTap ? 'Sayfayı geri getir' : undefined}>
      <View style={{ width: W, height: H, transform: [{ translateX: ((minute * 7) % 13) - 6 }, { translateY: ((minute * 5) % 17) - 8 }] }}>
        {/* Düz kenarlı kutu: ovali üstteki duvar keser, oynayan hiçbir şey yuvarlak köşeyle kırpılmaz */}
        <View style={{ position: 'absolute', left: win.x, top: win.y, width: win.w, height: win.h, overflow: 'hidden' }} pointerEvents="none">
          {rest || !on ? null : (
            <>
              <Svg xml={pics.sky} width={win.w} height={win.h} />
              <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, sea]}>
                {pics.layers.map((x, i) => (
                  <Strip key={i} clock={clock} speed={LAYERS[i].speed} span={span} top={x.top}>
                    <Svg xml={x.xml} width={x.w} height={x.h} />
                  </Strip>
                ))}
              </Animated.View>
              <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0 }, wisps]}>
                <Svg xml={pics.wisps} width={reach(span, win)} height={win.h} />
              </Animated.View>
              <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0 }, mist]}>
                <Svg xml={pics.mist} width={win.w} height={win.h} />
              </Animated.View>
              <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '100% 90%' }, wing]}>
                <Svg xml={pics.wing} width={win.w} height={win.h} />
                <Animated.View style={[{ position: 'absolute', left: win.w * strobeOf(wide)[0] - light / 2, top: win.h * strobeOf(wide)[1] - light / 2, width: light, height: light, borderRadius: light, backgroundColor: '#FFFFFF' }, strobe]} />
              </Animated.View>
              <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0 }, glint]}>
                <Svg xml={pics.glint} width={win.w} height={win.h} />
              </Animated.View>
            </>
          )}
          <Animated.View renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0 }, blind]}>
            <Svg xml={pics.shade} width={win.w} height={win.h} />
          </Animated.View>
        </View>
        <View style={{ position: 'absolute', left: -EDGE, top: -EDGE }} pointerEvents="none" renderToHardwareTextureAndroid>
          <Svg xml={pics.wall} width={W + 2 * EDGE} height={H + 2 * EDGE} />
        </View>
        <Animated.View style={[{ position: 'absolute', left: -EDGE, top: -EDGE, right: -EDGE, bottom: -EDGE, backgroundColor: '#04080A' }, dark]} pointerEvents="none" />
        {/* Perde kapalıyken: yolun neresinde olduğu */}
        <Animated.View style={[{ position: 'absolute', left: win.x + win.w / 2 - 110, top: win.y + win.h / 2 - 38, width: 220, height: 76 }, ghost]} pointerEvents="none">
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 10, height: 2, borderRadius: 1, backgroundColor: '#FFFFFF33' }} />
          <View style={{ position: 'absolute', left: partOf(air, now) * (220 - 76), top: 0 }}>
            <PetArt motion={{ every: 0, frames: [{ art: `arac_${kind}_ucak`, sx: 1, sy: 1, turn: 0, dx: 0, dy: 0, over: '' }] }} width={76} height={76} running={false} />
          </View>
        </Animated.View>
        <Animated.View style={[wide ? { position: 'absolute', left: H * 0.14, top: 0, bottom: 0, width: win.x - H * 0.2, justifyContent: 'center' } : { position: 'absolute', left: 0, right: 0, top: win.y + win.h + 30, alignItems: 'center' }, words]} pointerEvents="none">
          {/* Birimi biletteki gibi sayının yanında; yan yatmışta üç haneye yer kalmazsa altına iner */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: 8 }}>
            <Text style={[ink, { fontSize: size, lineHeight: size * 1.06, letterSpacing: -size * 0.04 }]} maxFontSizeMultiplier={1}>
              {left}
            </Text>
            <Text style={[s.strong, { color: '#D4E2E7', fontSize: wide ? 20 : 17, paddingBottom: size * 0.12 }]} maxFontSizeMultiplier={1.2}>dk kaldı</Text>
          </View>
          {topic ? (
            <Text style={[s.strong, { color: INK, opacity: 0.85, fontSize: 17, lineHeight: 22, fontWeight: '600', textAlign: wide ? 'left' : 'center', maxWidth: wide ? undefined : W - 64 }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
              {topic}
            </Text>
          ) : null}
          <Text style={[s.strong, { color: '#D4E2E7', fontSize: topic ? 13 : wide ? 22 : 17, marginTop: topic ? 4 : 0 }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {city}
          </Text>
        </Animated.View>
        {wide ? null : (
          <GestureDetector gesture={pull}>
            <View style={{ position: 'absolute', left: win.x - 24, top: win.y - 24, width: win.w + 48, height: win.h + 48 }} />
          </GestureDetector>
        )}
      </View>
    </Tap>
  );
}
