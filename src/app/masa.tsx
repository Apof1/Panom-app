import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { motionOf } from '@/core/character';
import { festOf } from '@/core/fisek';
import { petOf } from '@/core/pet';
import { horizon } from '@/core/scenes';
import { sunSeen } from '@/core/sky';
import { awayOf, flightOf, useLoaded } from '@/core/store';
import { cityOf, pilotOf } from '@/core/ucus';
import { clockOf, deg, longDate, nowOf } from '@/core/weather';
import { tendFocus } from '@/core/widgets';
import { useAwake, useCharging } from '@/ui/bilet';
import { Canli } from '@/ui/canli';
import { Bright, RoundButton, s } from '@/ui/kit';
import { Tap, usePage, useVisible } from '@/ui/motion';
import { Pencere } from '@/ui/pencere';
import { PetArt } from '@/ui/pet';
import { Svg } from '@/ui/svg';

/** Çizimin yuvarlak köşeleri ekranın dışında kalsın */
const SPILL = 28;
/** Düğmeler dokununca bu kadar görünür */
const SHOWN = 4000;
/** Telefonun hangi yanına yattığı; uygulama kapanana kadar hatırlanır */
let turned = false;

/** Dakika tam değişirken ilerleyen saat */
function useMinute(on: boolean): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 40);
    };
    tick();
    return () => clearTimeout(timer);
  }, [on]);
  return now;
}

/** Masa saati: şarjda yan yatan telefon. Uygulama yalnız dikey çalıştığı için sayfanın kendisi çeyrek tur döner */
export default function Desk() {
  const state = usePage();
  const loaded = useLoaded();
  const visible = useVisible();
  const now = useMinute(visible);
  const { width, height } = useWindowDimensions();
  const [flip, setFlip] = useState(turned);
  const [shown, setShown] = useState(0);
  // Şarjdan çekilince telefon her zamanki gibi uyur
  const charging = useCharging(visible);
  useAwake(visible && charging, 'masa');
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(0), SHOWN);
    return () => clearTimeout(timer);
  }, [shown]);

  const [w, h] = [Math.max(width, height), Math.min(width, height)];
  const night = sunSeen(now, state.place.lat, state.place.lon).alt < -4;
  const sky = useMemo(() => horizon({ ...state, pet: { ...state.pet, visit: false } }, w + 2 * SPILL, h + 2 * SPILL, now, {}, true, 2).svg, [w, h, Math.floor(now / 300000), state.weather, state.place, state.theme]);
  const min = Math.floor(now / 60000);
  // Ekran yanmasın: resmin tamamı dakikada bir birkaç piksel kayar
  const [dx, dy] = [((min * 7) % 13) - 6, ((min * 5) % 9) - 4];
  const size = Math.min(h * 0.5, (w * 0.6) / 2.75);
  const ink = night ? '#B9C6CF' : '#FFFFFF';
  const hour = nowOf(state.weather, now);
  const { kind } = state.pet;
  const { pose, outfit } = petOf(state, now, {});
  const tall = h * 0.4;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Odak uçuşu sürerken saat yerine uçağın penceresi; inince saat geri gelir
  const end = state.focus.end;
  const air = now < end ? flightOf(state.focus) : null;
  useEffect(() => {
    if (!air || !visible) return;
    const timer = setTimeout(() => tendFocus().catch(() => undefined), Math.max(0, end - Date.now()) + 300);
    return () => clearTimeout(timer);
  }, [air?.at, visible]);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <StatusBar hidden />
      {loaded ? (
        <Tap
          onPress={() => setShown(x => x + 1)}
          accessibilityLabel={`Masa saati, ${clockOf(now)}. Çıkmak için dokun`}
          style={{ position: 'absolute', left: (width - w) / 2, top: (height - h) / 2, width: w, height: h, transform: [{ rotate: flip ? '-90deg' : '90deg' }] }}>
          {air ? (
            <Pencere state={state} air={air} end={end} now={now} city={cityOf(air.to)} kind={pilotOf(state, air.at).kind} on={visible} width={w} height={h} topic={air.topic?.text} wide />
          ) : (
          <View style={{ width: w, height: h, transform: [{ translateX: dx }, { translateY: dy }] }}>
            <View style={{ position: 'absolute', left: -SPILL, top: -SPILL }} pointerEvents="none">
              <Svg xml={sky} width={w + 2 * SPILL} height={h + 2 * SPILL} />
            </View>
            {night ? <View style={{ position: 'absolute', left: -SPILL, top: -SPILL, right: -SPILL, bottom: -SPILL, backgroundColor: '#000000', opacity: 0.45 }} pointerEvents="none" /> : null}
            <Text style={[s.huge, s.sky, { position: 'absolute', left: w * 0.055, top: h * 0.5 - size * 0.72, color: ink, fontSize: size, lineHeight: size * 1.08, letterSpacing: -size * 0.04, fontVariant: ['tabular-nums'] }]} maxFontSizeMultiplier={1}>
              {clockOf(now)}
            </Text>
            <View style={{ position: 'absolute', left: w * 0.068, top: h * 0.5 + size * 0.42 }}>
              <Bright style={[s.strong, { color: ink, fontSize: 22, fontWeight: '500' }]} maxFontSizeMultiplier={1}>{longDate(now)}</Bright>
            </View>
            {hour ? (
              <Text style={[s.huge, s.sky, { position: 'absolute', right: w * 0.055, top: h * 0.1, color: ink, fontSize: 40 }]} maxFontSizeMultiplier={1}>
                {deg(hour.temp)}
              </Text>
            ) : null}
            {awayOf(state.pet, now) ? null : (
              <View style={{ position: 'absolute', right: w * 0.07, bottom: h * 0.03, opacity: night ? 0.7 : 1 }} pointerEvents="none">
                {/* Gece uyur ve kıpırdamaz: karanlık odada ekran oynamasın. Yılbaşı gecesi uyunmaz */}
                {night && !festOf(state, now) ? <PetArt motion={motionOf(kind, 'uyu', outfit)} width={tall * 0.8} running={false} /> : <Canli kind={kind} pose={pose} outfit={outfit} width={tall * 0.8} running={visible && state.motion} />}
              </View>
            )}
          </View>
          )}
          {shown ? (
            <View style={{ position: 'absolute', left: w * 0.055, top: h * 0.08, flexDirection: 'row', gap: 12 }}>
              <RoundButton icon="close" label="Masa saatinden çık" onPress={close} />
              <RoundButton icon="phone-rotate-landscape" label="Öteki yana çevir" onPress={() => setFlip((turned = !flip))} />
            </View>
          ) : null}
        </Tap>
      ) : null}
    </View>
  );
}
