import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { onGlass } from '@/core/cam-hava';
import { drawWeather } from '@/core/drawings';
import { FONTS } from '@/core/fonts';
import { lightOf } from '@/core/isik';
import { sunTimes } from '@/core/sky';
import { readState, setTheme, useLoaded, useStore, type State } from '@/core/store';
import { setFont, setLight } from '@/core/svg';
import { PHONE, allThemes, type Theme } from '@/core/themes';
import { WEATHER, change } from '@/core/widgets';
import { feel } from '@/ui/dokun';
import { Group, Toggle } from '@/ui/form';
import { SkyPaper } from '@/ui/kagit';
import { C, CAN, Icon, PAD, Pill, RoundButton, Screen, colors, s } from '@/ui/kit';
import { Backdrop, Press } from '@/ui/motion';
import { Preview } from '@/ui/preview';
import { Svg } from '@/ui/svg';

/** Tema paketi: uygulamanın o temadaki küçük bir ekranı */
function Pack({ theme, on, width, onPress }: { theme: Theme; on: boolean; width: number; onPress: () => void }) {
  const c = colors(theme);
  return (
    <Press onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={theme.name} style={{ width, gap: 7 }}>
      <View style={{ height: width * 1.34, borderRadius: 22, overflow: 'hidden', padding: 9, justifyContent: 'space-between' }}>
        <Backdrop colors={[c.top, c.mid, c.low]} glow={c.glow} small />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.sun }} />
          <View style={{ width: '42%', height: 7, borderRadius: 4, backgroundColor: c.ink }} />
        </View>
        <View style={{ height: '34%', borderRadius: 13, backgroundImage: c.glass, boxShadow: c.edge, padding: 9, gap: 6 }}>
          <View style={{ width: '78%', height: 5, borderRadius: 3, backgroundColor: c.ink, opacity: 0.8 }} />
          <View style={{ width: '52%', height: 5, borderRadius: 3, backgroundColor: c.soft, opacity: 0.6 }} />
        </View>
        <View style={{ height: 22, borderRadius: 11, padding: 3, backgroundColor: c.bar, backgroundImage: c.glass, boxShadow: c.edge }}>
          <View style={{ width: '40%', height: 16, borderRadius: 8, backgroundImage: c.water, boxShadow: c.shine }} />
        </View>
        {on ? <View style={[StyleSheet.absoluteFill, { borderRadius: 22, borderWidth: 3, borderColor: C.accent }]} /> : null}
      </View>
      <Text style={[s.soft, { textAlign: 'center' }, on && { color: C.ink, fontWeight: '700' }]} numberOfLines={1}>{theme.name}</Text>
    </Press>
  );
}

/** Duvar kâğıdının teması ötekilerin üstünde, boydan boya */
function Paper({ theme, on, onPress }: { theme: Theme; on: boolean; onPress: () => void }) {
  const c = colors(theme);
  return (
    <Press onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={theme.name}>
      <View style={{ height: 86, borderRadius: 24, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 }}>
        <Backdrop colors={[c.top, c.mid, c.low]} glow={c.glow} small />
        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundImage: c.water, boxShadow: c.shine }}>
          <Icon name="cellphone" size={22} color={c.ink} />
        </View>
        <Text style={[s.strong, { flex: 1, color: c.ink, fontSize: 18 }]}>{theme.name}</Text>
        {[c.accent, c.glow[1], c.sun].map(x => (
          <View key={x} style={{ width: 16, height: 16, borderRadius: 8, marginLeft: -4, backgroundColor: x }} />
        ))}
        {on ? <View style={[StyleSheet.absoluteFill, { borderRadius: 24, borderWidth: 3, borderColor: C.accent }]} /> : null}
      </View>
    </Press>
  );
}

/** Camın üç hâli: güneşi ve havayı izler, yalnız güneşi izler, hep aynı durur */
const PANES = [
  { name: 'Havayla değişir', light: true, drops: true },
  { name: 'Güneşle döner', light: true, drops: false },
  { name: 'Hep aynı', light: false, drops: false },
];
/** Saat widget'ı güneş batarken; havayı izleyen, ayazda buzuyla */
function glass(state: State, w: number, h: number, { light, drops }: (typeof PANES)[number]): string {
  const { lat, lon } = state.place;
  const at = (sunTimes(Date.now(), lat, lon)?.set ?? Date.now()) - 30 * 60000;
  const own = { ...state, place: { ...state.place, name: '' }, ...(drops && { weather: { got: at, days: [], hours: [{ at, temp: -4, code: 0, day: true }] } }) };
  setFont(state.font);
  setLight(light ? lightOf({ ...state, weather: null }, at) : null);
  try {
    const d = drawWeather(own, w, h, at, true, 1);
    return (drops ? onGlass(d, own, WEATHER, w, h, at) : d).svg;
  } finally {
    setLight(null);
  }
}
function Shine({ state, width }: { state: State; width: number }) {
  // Seçili olanın çerçevesi camın dışında durur: kenarındaki ışığı örtmesin
  const sizes = [width - 12, ...[0, 1].map(() => Math.floor(width / 2) - 12)];
  const cards = useMemo(() => PANES.map((pane, i) => glass(state, sizes[i], 104, pane)), [state.theme, state.font, state.weather, state.place, width]);
  const at = state.light ? (state.drops ? 0 : 1) : 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }} accessibilityRole="radiogroup">
      {PANES.map(({ name, ...pane }, i) => {
        const on = i === at;
        return (
          <Press key={name} onPress={() => change(x => ({ ...x, ...pane }))} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} style={{ gap: 7 }}>
            <View style={{ padding: 4, borderRadius: 29, borderWidth: 2, borderColor: on ? C.accent : 'transparent' }}>
              <Svg xml={cards[i]} width={sizes[i]} height={104} />
            </View>
            <Text style={[s.soft, { textAlign: 'center' }, on && { color: C.ink, fontWeight: '700' }]} numberOfLines={1}>{name}</Text>
          </Press>
        );
      })}
    </View>
  );
}

export default function ThemeSettings() {
  const state = useStore();
  const loaded = useLoaded();
  const { width } = useWindowDimensions();
  useEffect(() => {
    if (!loaded) readState().catch(() => undefined);
  }, [loaded]);
  const themes = allThemes();
  const own = Object.values(state.skins).some(x => x.theme);
  const w = Math.min(Math.round(width - 32), 400);
  return (
    <Screen title="Tema ayarları" right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/widgetlar'))} />}>
      {loaded ? (
        <ScrollView contentContainerStyle={[s.list, { gap: 14 }]}>
          <View style={{ alignItems: 'center' }}>
            <Preview name={WEATHER} width={w} height={184} />
          </View>
          <Group title="Temalar">
            {themes[0].id === PHONE ? <Paper theme={themes[0]} on={state.theme === PHONE} onPress={() => { if (state.theme !== PHONE) feel('sec'); change(setTheme(PHONE)); }} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 14 }} accessibilityRole="radiogroup">
              {themes.filter(t => t.id !== PHONE).map(t => (
                <Pack key={t.id} theme={t} on={t.id === state.theme} width={Math.floor((width - 32 - 36 - 20) / 3)} onPress={() => { if (t.id !== state.theme) feel('sec'); change(setTheme(t.id)); }} />
              ))}
            </View>
            {own ? <Pill text="Bütün widget’lar bu rengi kullansın" onPress={() => change(x => ({ ...x, skins: Object.fromEntries(Object.entries(x.skins).map(([k, v]) => [k, { ...v, theme: undefined }])) }))} /> : null}
          </Group>
          <SkyPaper />
          <Group title="Işık">
            <Shine state={state} width={width - 32 - 2 * PAD} />
          </Group>
          <Group title="Yazı tipi">
            {FONTS.map(f => {
              const on = f.id === state.font;
              return (
                <Press key={f.id} onPress={() => change(x => ({ ...x, font: f.id }))} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={f.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 16, paddingHorizontal: 14, backgroundColor: on ? C.fill : 'transparent' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: f.family, fontSize: 19, color: C.ink }}>{f.name}</Text>
                    <Text style={{ fontFamily: f.family, fontSize: 14, color: C.soft }}>Bugün hava güzel 13:20</Text>
                  </View>
                  <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} color={on ? C.accent : C.soft} />
                </Press>
              );
            })}
          </Group>
          <Group title="Hareket">
            <Toggle title="Canlı widget’lar" value={state.motion} onChange={motion => change(x => ({ ...x, motion }))} />
          </Group>
          {CAN.blur || CAN.wall ? (
            <Group title="Cam">
              {CAN.blur ? <Toggle title="Bulanık cam" value={state.blur} onChange={blur => change(x => ({ ...x, blur }), [])} /> : null}
              {CAN.wall ? <Toggle title="Arkada duvar kâğıdı" value={state.wall} onChange={wall => change(x => ({ ...x, wall }), [])} /> : null}
            </Group>
          ) : null}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
