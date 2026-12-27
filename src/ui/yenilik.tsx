import { router, type Href } from 'expo-router';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { understand } from '@/core/anla';
import { itemOf } from '@/core/catalog';
import { motionOf, plainOf } from '@/core/character';
import { comingLessons } from '@/core/ders';
import { craftOf, sticker } from '@/core/hangar';
import { DEMO } from '@/core/ikimiz';
import { paperAt } from '@/core/kagit';
import { memoryOf } from '@/core/ogun';
import { addDays, timeOn } from '@/core/plan';
import { horizon } from '@/core/scenes';
import { INITIAL, dayKey, setSkin, type State } from '@/core/store';
import { box, setFont, text } from '@/core/svg';
import { HOUR, clockOf, longDate, shortDay, type Weather } from '@/core/weather';
import { change, previewOf } from '@/core/widgets';
import { BAND, RIM, hanging, leafWords, pageOf, tonesOf } from '@/core/yaprak';
import { skiesOf, skyStrip } from '@/core/yedi-gok';
import { unseen, widgetIn, type New } from '@/core/yenilikler';
import { showLesson } from './ders-kagidi';
import { Understood } from './form';
import { C, Pill, s, useLook } from './kit';
import { usePage, useSettled } from './motion';
import { DayCard } from './ogun';
import { PetArt } from './pet';
import { Preview, Scene, useSample } from './preview';
import { Chip } from './surum';
import { Svg } from './svg';
import { Sample, add } from './vitrin';

/** Bugün'ün göğünde: sayfa en son açıldığından beri gelenlerin sayısı. Sayfa açılınca gider */
export function NewsChip({ state, now }: { state: State; now: number }) {
  const count = useMemo(() => unseen(state, now), [state.news, dayKey(now)]);
  return count ? <Chip icon="creation" text={`Yenilikler ${count}`} label={`${count} yenilik`} onPress={() => router.push('/yenilikler')} /> : null;
}

const HIGH = 232;
/** Resimlerin arkasındaki gök hep aynıdır: aysız bir günün ikindisi, karanlık isteyenlerde akşamı */
const [DAY, DARK] = [Date.parse('2026-12-08T16:20:00+03:00'), Date.parse('2026-12-08T19:30:00+03:00')];
/** Sahneler bu ene çizilir, dar ekranda küçülür */
const WIDE = 352;
type Shown = { state: State; now: number };
/** Widget'ın resme sığan boyu */
const sizeOf = (name: string, w: number) => {
  const e = itemOf(name)!;
  const k = Math.min((w - 36) / e.w, (HIGH - 34) / e.h);
  return [Math.round(e.w * k), Math.round(e.h * k)] as const;
};
/** Widget'ın seçilmiş bir andaki hâli: uyuyan pet, karlı cam */
const moment = (name: string, look: number, state: State, at: number) => {
  const [width, height] = sizeOf(name, WIDE);
  return <Scene drawing={previewOf(name, setSkin(name, { look })(state), width, height, {}, at)} width={width} height={height} running={false} />;
};
/** Kar yağan bir an */
const snowy = (at: number): Weather => ({ got: at, days: [], hours: [0, 1, 2, 3, 4, 5].map(i => ({ at: at + (i - 1) * HOUR, temp: -2, code: 75, day: false })) });
/** Fotoğrafı çekilmiş tahta */
const board = (lines: [string, number, number, number][]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 104" width="132" height="104">${box(0, 0, 132, 104, 6, '#FFFFFF')}${box(6, 6, 120, 82, 3, '#2C5B4B')}${lines.map(([v, x, y, z]) => text(v, x, y, z, '#EAF3EC')).join('')}</svg>`;

/** Uygulamanın içindekilerin resmi, kendi parçalarıyla */
const SCENES: Record<string, { dark?: boolean; draw: (x: Shown) => ReactNode }> = {
  ruya: { dark: true, draw: ({ state, now }) => moment('PetWidget', 0, { ...state, focus: INITIAL.focus, pair: { ...state.pair, story: null }, pet: { ...state.pet, trip: null, act: null, hide: INITIAL.pet.hide } }, timeOn(dayKey(now), '02:00')) },
  cam: { draw: ({ state, now }) => moment('SaatHavaWidget', 1, { ...state, drops: true, weather: snowy(now) }, now) },
  yalniz: { draw: ({ state, now }) => moment('YuruyusWidget', 0, { ...state, pair: INITIAL.pair, solo: { ...state.solo, walk: { ...state.solo.walk, on: true, month: dayKey(now).slice(0, 7), mine: 41500 } } }, now) },
  ikimiz: { draw: ({ state, now }) => moment('IkimizWidget', 0, { ...state, pair: DEMO }, now) },
  dun: {
    draw: ({ state, now }) => {
      const day = addDays(dayKey(now), -1);
      setFont(state.font);
      const { band, paper } = hanging(pageOf(day), leafWords(state, day, now), tonesOf(state, timeOn(dayKey(now), '12:00')), 266, 150);
      return (
        <View style={{ width: 266, height: 164 }}>
          <View style={{ position: 'absolute', left: -RIM, top: BAND - 3, transformOrigin: `${RIM}px 0px`, transform: [{ rotate: '6deg' }] }}><Svg xml={paper} width={266 + 2 * RIM} height={132} baked /></View>
          <View style={{ position: 'absolute', left: -RIM, top: 0 }}><Svg xml={band} width={266 + 2 * RIM} height={BAND + 6} baked /></View>
        </View>
      );
    },
  },
  kutu: {
    draw: ({ now }) => (
      <View style={{ width: WIDE - 64, gap: 14, padding: 20, borderRadius: 26, backgroundColor: C.sheet, boxShadow: C.edge }}>
        <Text style={[s.h2, { fontSize: 23, lineHeight: 30 }]} maxFontSizeMultiplier={1.1}>Yarın 3’te laboratuvar</Text>
        <Understood heard={understand('Yarın 3’te laboratuvar', now)} no={[]} onChange={() => undefined} />
      </View>
    ),
  },
  serit: {
    dark: true,
    draw: ({ state, now }) => {
      const [W, G, H, many] = [56, 8, 112, 5];
      const skies = skiesOf(state, now, many);
      return (
        <View style={{ width: many * (W + G) - G, height: H }}>
          {skies.some(Boolean) ? <View style={{ position: 'absolute' }}><Svg xml={skyStrip(state, now, skies, W, G, H)} width={many * (W + G) - G} height={H} baked /></View> : null}
          {skies.map((_, i) => {
            const at = timeOn(addDays(dayKey(now), i), '12:00');
            return (
              <View key={i} style={{ position: 'absolute', left: i * (W + G), width: W, height: H, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF40' }}>
                <Text style={[s.soft, s.near, { color: '#FFFFFF', fontWeight: '600' }]} maxFontSizeMultiplier={1}>{i ? shortDay(at) : 'Bugün'}</Text>
                <Text style={[s.h2, s.near, { color: '#FFFFFF' }]} maxFontSizeMultiplier={1}>{new Date(at).getDate()}</Text>
              </View>
            );
          })}
        </View>
      );
    },
  },
  tahta: {
    draw: ({ state }) => {
      setFont(state.font);
      const shots: [number, number, number, [string, number, number, number][]][] = [
        [0, 16, -8, [['U = ½CV²', 13, 42, 15], ['Sığa', 13, 64, 13]]],
        [184, 18, 7, [['∇·E = ρ/ε₀', 46, 42, 13], ['Gauss', 46, 64, 13]]],
        [92, 0, -1, [['F = qv × B', 18, 42, 19], ['Manyetik alan', 18, 68, 14]]],
      ];
      return <View style={{ width: 316, height: 130 }}>{shots.map(([left, top, turn, lines]) => <View key={left} style={{ position: 'absolute', left, top, transform: [{ rotate: `${turn}deg` }], boxShadow: '0 4px 12px #00000059', borderRadius: 7 }}><Svg xml={board(lines)} width={132} height={104} baked /></View>)}</View>;
    },
  },
  masa: {
    dark: true,
    draw: ({ state, now }) => (
      <View style={{ width: WIDE - 44, flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Text style={[s.huge, s.sky, { color: '#FFFFFF', fontSize: 84, lineHeight: 94, letterSpacing: -4 }]} maxFontSizeMultiplier={1}>{clockOf(now)}</Text>
          <Text style={[s.strong, s.sky, { color: '#FFFFFF' }]} maxFontSizeMultiplier={1}>{longDate(now)}</Text>
        </View>
        <PetArt motion={motionOf(state.pet.kind, 'dur', state.pet.outfit || plainOf(state.pet.kind))} width={72} running={false} />
      </View>
    ),
  },
  ogun: {
    // Uzun sayfa için dizilmiştir: kendi boyunda kurulur, sonra küçülür
    draw: ({ state, now }) => (
      <View style={{ transform: [{ rotate: '-4deg' }, { scale: 0.6 }], borderRadius: 30, padding: 9, backgroundColor: '#FFFFFF', boxShadow: '0 6px 20px #00000066' }}>
        <DayCard state={state} memory={memoryOf(state, addDays(dayKey(now), -1), now)} width={260} high={330} now={now} />
      </View>
    ),
  },
  album: {
    draw: () => (
      <View style={{ width: 300, height: 170 }}>
        {([['A388', 1.5, 20, 8, -24], ['B738', 2.3, 166, 62, 14], ['C172', 5.2, 214, 2, -40]] as const).map(([code, k, left, top, turn]) => {
          const { svg, w, h } = sticker(craftOf(code), k, true);
          return <View key={code} style={{ position: 'absolute', left, top, transform: [{ rotate: `${turn}deg` }] }}><Svg xml={svg} width={w} height={h} baked /></View>;
        })}
      </View>
    ),
  },
  kagit: {
    draw: ({ state, now }) => (
      <View style={{ flexDirection: 'row', gap: 18 }}>
        {['12:30', '17:20', '23:00'].map(at => (
          <View key={at} style={{ width: 88, height: 184, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: '#0B1518' }}>
            <Svg xml={paperAt({ ...state, weather: null }, timeOn(dayKey(now), at), 88, 184).draw()} width={84} height={180} baked />
            <Text style={[s.strong, s.sky, { position: 'absolute', top: 14, left: 0, right: 0, textAlign: 'center', color: '#FFFFFF' }]} maxFontSizeMultiplier={1}>{at}</Text>
          </View>
        ))}
      </View>
    ),
  },
};

/** Bir yenilik: büyük resmi, adı, tek cümlesi, düğmesi. Widget'ın resmi kendi çizimidir, kendi kaydı boşsa örnekle. near: ekranda ya da yakınında; uzaktakinin resmi bırakılır, boyu değişmez */
export const NewsCard = memo(({ item, placed, near }: { item: New; placed: Record<string, number>; near: boolean }) => {
  const look = useLook();
  const { width } = useWindowDimensions();
  const w = width - 32;
  const state = usePage();
  const [now] = useState(Date.now);
  const own = widgetIn(item.where);
  const shown = own ?? (item.pic ? widgetIn(item.pic) : null);
  const entry = shown && itemOf(shown.name)!;
  const scene = SCENES[item.id];
  const [sample, setSample] = useSample(shown?.name, shown?.look);
  // Resim ilk kareden sonra gelir: liste kayarken çizimi beklemez
  const ready = useSettled(near) && near;
  const sky = useMemo(() => {
    if (!ready) return '';
    const calm = { ...state, place: INITIAL.place, weather: item.id === 'cam' ? snowy(DAY) : null, pet: { ...state.pet, visit: false } };
    // Güneşin yuvarlağı çıkarılır: camın arkasından yazıya karışırdı
    return horizon(calm, w, HIGH, scene?.dark ? DARK : DAY, {}, true, 2).svg.replace(/<circle[^>]*url\(#glow\)"\/><circle[^>]*\/>/, '');
  }, [ready, w, look]);
  // Resim durur: kayıt değiştikçe değil, görünüm değişince baştan çizilir
  const picture = useMemo(() => (ready && !shown ? scene?.draw({ state, now }) : null), [ready, look]);
  const [wide, tall] = shown ? sizeOf(shown.name, w) : [0, 0];

  const on = !!own && !!placed[own.name];
  const used = on && (own.look == null || (state.skins[own.name]?.look ?? 0) === own.look);
  const go = async () => {
    if (own) {
      if (own.look != null) await change(setSkin(own.name, { look: own.look }), [own.name]);
      return on ? undefined : add(own.name);
    }
    // Derslerin varsa sıradakinin kâğıdı “Tahta”sında açılır
    const lesson = item.id === 'tahta' && comingLessons(state, Date.now())[0];
    if (lesson) return showLesson(lesson.name, 'tahta');
    const page = item.where as Href;
    // Sekmeler bu sayfanın altındadır
    return /^\/(pet|ikimiz|hava)?$/.test(item.where) ? router.dismissTo(page) : router.push(page);
  };
  const label = !own ? 'Aç' : used ? 'Kullanılıyor' : on ? 'Kullan' : 'Ana ekrana ekle';
  return (
    <View style={{ gap: 12 }}>
      <View style={{ width: w, height: HIGH, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card }} renderToHardwareTextureAndroid={ready} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        {ready ? (
          <>
            <View style={{ position: 'absolute' }}><Svg xml={sky} width={w} height={HIGH} /></View>
            {shown && entry ? <Preview name={shown.name} look={shown.look} width={wide} height={tall} shop onSample={setSample} /> : <View style={{ width: WIDE, alignItems: 'center', transform: [{ scale: Math.min(1, w / WIDE) }] }}>{picture}</View>}
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }}>
        <View style={{ flex: 1, gap: 1 }}>
          {own && entry && entry.title !== item.name ? <Text style={[s.soft, { color: C.accent, fontWeight: '700' }]}>{entry.title}</Text> : null}
          <Text style={s.h2}>{item.name}</Text>
          <Text style={s.soft}>{item.line}</Text>
          {sample ? <View style={{ marginTop: 5 }}><Sample /></View> : null}
        </View>
        <Pill key={label} text={label} icon={used ? 'check' : undefined} strong disabled={used} onPress={() => void go().catch(() => undefined)} />
      </View>
    </View>
  );
});
