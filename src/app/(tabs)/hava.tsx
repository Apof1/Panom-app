import * as Location from 'expo-location';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnUI } from 'react-native-worklets';

import { canFollow } from '@/core/location';
import { flightVerdict } from '@/core/panels';
import { SHOWN, figureAt, meteorsFrom } from '@/core/scenes';
import { sunSeen, sunTimes } from '@/core/sky';
import { dayKey, fromKey, setPlace, type Place, type State } from '@/core/store';
import { HOUR, Told, clockOf, deg, hoursOf, isOld, middayOf, nowOf, searchPlaces, shortDate, shortDay, todayOf, wordOf, type Day, type Hour, type Weather } from '@/core/weather';
import { change, follow, refreshWeather } from '@/core/widgets';
import { Bound } from '@/ui/cam';
import { Bright, C, Card, Icon, Pill, RoundButton, Screen, Scroll, paint, s, useLook, useRoom, type IconName } from '@/ui/kit';
import { ask } from '@/ui/sor';
import { Tap, usePage, useSettled } from '@/ui/motion';
import { useNow } from '@/ui/plan';
import { Socks } from '@/ui/corap';
import { useCalm } from '@/ui/fisek';
import { Meteors, streak } from '@/ui/goktasi';
import { Dial, type Sweep } from '@/ui/radar';
import { Sky, Svg } from '@/ui/svg';
import { Clouds, Horizon } from '@/ui/ufuk';

/** Tepedeki gökyüzünün ve denizin boyu: saatlerin yazısı, denizin zemine karıştığı yere düşer */
const SKY = 400;
/** Başlığın altında açık kalan gök; yazılar ve kartlar onun altında başlar */
const OPEN = 214;
/** Gökyüzü bu adımlarla sarılır; ekranın bir ucundan ötekine yaklaşık bir gün */
const STEP = 15 * 60000;
const PER_DAY = 96;
/** İlerideki günün açıldığı adım */
const NOON = SHOWN * 4;
/** Günlük tahminin ilk görünen satırları */
const WEEK = 7;
const keyOf = (d: Day) => dayKey(middayOf(d));
/** Bırakılan gök bu kadar durur, sonra şimdiye döner */
const LINGER = 2600;
/** Dokunulan takımyıldızın parlayıp söndüğü süre */
const LIT = 3600;

/** Bir saatin eni, sistem yazısıyla büyür */
const CELL = 54;
/** wet: görünen saatlerin birinde yağmur var, hepsinde yüzdeye yer ayrılır */
const HourCell = memo(({ hour, first, wet }: { hour: Hour; first: boolean; wet: boolean }) => {
  useLook();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={{ width: CELL * fontScale, alignItems: 'center', gap: 6 }}>
      <Text style={s.soft}>{first ? 'Şimdi' : clockOf(hour.at)}</Text>
      <Sky code={hour.code} day={hour.day} size={30} />
      <Text style={s.strong}>{deg(hour.temp)}</Text>
      {wet ? <Text style={[s.soft, { fontSize: 12, lineHeight: 15, opacity: (hour.rain ?? 0) >= 20 ? 1 : 0 }]}>%{hour.rain ?? 0}</Text> : null}
    </View>
  );
});

type Run = (job: () => Promise<unknown>, message?: string) => Promise<void>;
/** Sayfanın sonundaki küçük düğme: yer hep telefonun olduğu yer olsun ya da elle seçilsin. Ne istediğini ve yerin nereye gittiğini sormadan önce söyler */
function Where({ run, onFind }: { run: Run; onFind: () => void }) {
  const { place, planes } = usePage();
  const focused = useIsFocused();
  const [always, setAlways] = useState(true);
  useEffect(() => {
    if (focused) canFollow().then(setAlways, () => undefined);
  }, [focused, place.gps]);
  if (place.gps && always) return null;
  const offer = () =>
    place.gps
      ? ask({ title: 'Widget seni yolda da izlesin', line: `“Her zaman izin ver” dersen widget’lar gittiğin yere kendi geçer. Yaklaşık konumun yalnızca hava ${planes ? 've uçak servislerine' : 'servisine'} sorulur.`, yes: 'Her zaman izin ver' }).then(ok => void (ok && run(async () => setAlways((await Location.requestBackgroundPermissionsAsync()).granted), 'İzin sorulamadı. Telefonun ayarlarından Panom’a konumu her zaman ver.')))
      : ask({ title: 'Bulunduğun yerin havası', line: `Konum izni verirsen hava da widget’lar da nereye gidersen oraya geçer. Şimdilik ${place.name} gösteriliyor.`, yes: 'Konumumu kullan', also: { text: 'Elle seç', run: onFind } }).then(ok => void (ok && run(() => follow(true), 'Konumun bulunamadı. Telefonun konumunu açıp tekrar dene.')));
  return (
    <View style={{ alignItems: 'center' }}>
      <Pill text={place.gps ? 'Yolda da izlesin' : 'Yeri değiştir'} icon={place.gps ? 'crosshairs-gps' : 'map-marker-outline'} onPress={offer} />
    </View>
  );
}

/** Yeri elle seçme: klavye üstünü örtmesin diye göğün hemen altında açılır */
function FindPlace({ run, onDone }: { run: Run; onDone: () => void }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<(Place & { id: string; area: string })[] | null>(null);
  const pick = ({ name, lat, lon }: Place) =>
    run(async () => {
      onDone();
      await change(setPlace({ name, lat, lon }));
      await refreshWeather();
    });
  const search = () => query.trim().length > 1 && run(async () => setFound(await searchPlaces(query.trim())), 'Arama yapılamadı. İnternetine bakıp tekrar dene.');
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput value={query} onChangeText={setQuery} autoFocus placeholder="İlçe ya da şehir ara" placeholderTextColor={C.hint} selectionColor={C.accent} returnKeyType="search" onSubmitEditing={search} style={[s.field, { flex: 1 }]} />
        <RoundButton icon="close" label="Aramayı kapat" onPress={onDone} />
      </View>
      {found && !found.length ? <Text style={s.soft}>Sonuç yok</Text> : null}
      {found?.map(p => (
        <Tap key={p.id} onPress={() => pick(p)} style={{ paddingVertical: 8 }} accessibilityRole="button">
          <Text style={s.strong}>{p.name}</Text>
          <Text style={s.soft}>{p.area}</Text>
        </Tap>
      ))}
    </Card>
  );
}

/** Saatlik ve günlük tahmin; gökyüzü sarılırken yeniden çizilmez. day: bakılan ilerideki gün, boşsa bugün; saatler onundur */
const Ahead = memo(function Ahead({ w, now, day, onDay }: { w: Weather; now: number; day: string; onDay: (key: string) => void }) {
  useLook();
  const here = nowOf(w, now);
  const today = todayOf(w, now);
  const hours = useMemo(() => (day ? hoursOf(w).filter(h => dayKey(h.at) === day) : here ? [here, ...hoursOf(w).filter(h => h.at > now)].slice(0, 24) : []), [w, day, here?.at]);
  const [open, setOpen] = useState(false);
  const { fontScale } = useWindowDimensions();
  const wet = hours.some(h => (h.rain ?? 0) >= 20);
  const all = today ? w.days.filter(d => d.at >= today.at) : [];
  const days = open || all.slice(WEEK).some(d => keyOf(d) === day) ? all : all.slice(0, WEEK);
  const [low, high] = [Math.min(...days.map(d => d.lo)), Math.max(...days.map(d => d.hi))];
  return (
    <>
      {hours.length ? (
      <Card style={{ padding: 0 }}>
        {/* Kıpırdayan simgeler yalnız kendi kartını boyatır */}
        <Bound fit>
        <FlatList
          key={day}
          horizontal
          data={hours}
          keyExtractor={h => String(h.at)}
          renderItem={({ item, index }) => <HourCell hour={item} first={!index && !day} wet={wet} />}
          initialNumToRender={7}
          windowSize={3}
          getItemLayout={(_, i) => ({ length: CELL * fontScale, offset: 10 + CELL * fontScale * i, index: i })}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 14, paddingHorizontal: 10 }}
        />
        </Bound>
      </Card>
      ) : null}
      <Card style={{ paddingVertical: 10 }}>
        <Bound fit>
        {/* Dokunulan günün havası bütün sayfaya geçer, bir daha dokununca bugüne dönülür */}
        {days.map((d, i) => {
          const [key, name] = [keyOf(d), i || keyOf(d) !== dayKey(now) ? `${shortDay(middayOf(d))} ${new Date(middayOf(d)).getDate()}` : 'Bugün'];
          const on = i ? key === day : !day;
          return (
          <Tap key={d.at} onPress={() => onDay(i && !on ? key : '')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 42, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 14, backgroundColor: on && day ? C.fill : 'transparent' }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}, ${wordOf(d.code)}, ${deg(d.lo)} ile ${deg(d.hi)} arası`}>
            <Text style={[on ? s.strong : s.body, { width: 60 * fontScale }]} numberOfLines={1}>{name}</Text>
            <Sky code={d.code} day size={28} />
            <Text style={[s.soft, { width: 34 * fontScale, textAlign: 'right' }]}>{deg(d.lo)}</Text>
            {/* Haftanın sıcaklık aralığında günün yeri */}
            <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.fill }}>
              <View style={{ position: 'absolute', height: 6, borderRadius: 3, backgroundColor: i ? C.accent : C.sun, left: `${((d.lo - low) / Math.max(1, high - low)) * 100}%`, width: `${Math.max(6, ((d.hi - d.lo) / Math.max(1, high - low)) * 100)}%` }} />
            </View>
            <Text style={[s.strong, { width: 34 * fontScale, textAlign: 'right' }]}>{deg(d.hi)}</Text>
          </Tap>
          );
        })}
        {all.length > days.length ? (
          <Tap onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42 }} accessibilityRole="button">
            <Text style={[s.soft, { color: C.accent, fontWeight: '700' }]}>Sonraki {all.length - days.length} gün</Text>
            <Icon name="chevron-down" size={20} color={C.accent} />
          </Tap>
        ) : null}
        </Bound>
      </Card>
    </>
  );
});

type Lit = NonNullable<ReturnType<typeof figureAt>> & { key: number };
/** Dokunulan takımyıldız: çizgileri parlar, adı yazar, sonra söner */
const Shown = ({ lit, width }: { lit: Lit; width: number }) => (
  <Animated.View style={{ animationName: { '0%': { opacity: 0 }, '8%': { opacity: 1 }, '75%': { opacity: 1 }, '100%': { opacity: 0 } }, animationDuration: LIT, animationFillMode: 'both' }}>
    <Svg xml={lit.svg} width={width} height={SKY} />
    <Text style={[s.strong, s.sky, { position: 'absolute', left: lit.x - 90, width: 180, top: lit.y - 11, textAlign: 'center' }]} accessibilityLiveRegion="polite">{lit.name}</Text>
  </Animated.View>
);

/** O anın sözü: gece, altın saat ya da uçuşa uygunluk */
function momentOf(state: State, at: number, hour: Hour | undefined): [icon: IconName, word: string] {
  const { alt } = sunSeen(at, state.place.lat, state.place.lon);
  if (alt < -6) return ['weather-night', ''];
  if (alt > -4 && alt < 6 && (hour?.code ?? 3) < 3) return ['weather-sunset', 'Altın saat'];
  const { word, high, level } = flightVerdict(state, hour);
  if (state.weather && isOld(state.weather, Date.now())) return ['quadcopter', 'Eski tahmin'];
  return ['quadcopter', level === 3 ? word : `${high} m’de ${word.toLocaleLowerCase('tr')}`];
}

export default function WeatherScreen() {
  const state = usePage();
  const { place, weather: w } = state;
  const room = useRoom();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const now = useNow(focused);
  const { gun } = useLocalSearchParams<{ gun?: string }>();
  const [picked, setPicked] = useState('');
  /** Göğün sağ altındaki düğmenin eni; sarılırken bir iki pikselle oynamaz */
  const [pill, setPill] = useState(0);
  /** Bakılan ilerideki gün, boşsa ya da saatleri bilinmiyorsa bugün. Öyle bir günde adımlar gece yarısından sayılır, gök öğleden sonrada durur */
  const day = picked > dayKey(now) && w && hoursOf(w).some(h => dayKey(h.at) === picked) ? picked : '';
  const rest = day ? NOON : 0;
  /** Gökyüzü şimdiden (ya da o günün başından) kaç adım ileri sarılı */
  const [steps, setSteps] = useState(0);
  const [finding, setFinding] = useState(false);
  const list = useRef<ComponentRef<typeof Scroll>>(null);
  const at = (day ? fromKey(day).getTime() : now) + steps * STEP;
  const moved = steps !== rest;
  // Hızlı sarışta gök arkadan yetişir, rakamlar beklemez
  const seen = useDeferredValue(at);
  // Hava yokken de güneş yolunda gezdirilir: iki güne kadar
  const last = w && hoursOf(w).filter(h => h.at < now + 2 * PER_DAY * STEP).pop();
  const most = day ? PER_DAY - 1 : last ? Math.max(0, Math.floor((last.at + HOUR - now) / STEP) - 1) : 2 * PER_DAY;
  const [lit, setLit] = useState<Lit | null>(null);
  const live = useRef({ steps, most, rest, from: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined, until: 0, touch: (_x: number, _y: number) => {} });
  const calm = useCalm();
  const meteors = meteorsFrom(state, at, width, SKY);
  const touch = (x: number, y: number) => {
    if (meteors) scheduleOnUI(streak, x, y, meteors, calm);
    const hit = figureAt(state, at, Math.round(width), SKY, x, y, top);
    if (!hit) return;
    const key = Date.now();
    live.current.until = key + LIT;
    setLit({ ...hit, key });
  };
  Object.assign(live.current, { steps, most, rest, touch });
  useEffect(() => {
    if (!lit) return;
    const timer = setTimeout(() => setLit(null), LIT);
    return () => clearTimeout(timer);
  }, [lit]);
  /** Saati ileri almanın tek yolu: göğü çekmek de, kadrandaki güneşi tutmak da bunu kullanır */
  const sweep = useMemo<Sweep>(() => {
    const stop = () => clearTimeout(live.current.timer);
    // Şimdiye (bakılan günde açıldığı saate) bir anda değil, geri sarılarak döner
    const home = () => {
      const { rest } = live.current;
      const left = live.current.steps - rest;
      if (!left) return;
      // Dokunulan takımyıldızın adı okunurken gök yerinde durur
      const wait = live.current.until - Date.now();
      if (wait > 0) return void (live.current.timer = setTimeout(home, wait));
      setSteps(rest + (Math.abs(left) > 3 ? Math.trunc(left * 0.62) : 0));
      live.current.timer = setTimeout(home, 45);
    };
    return {
      step: STEP,
      most: () => live.current.most,
      start: () => {
        stop();
        live.current.until = 0;
        setLit(null);
        live.current.from = live.current.steps;
      },
      to: steps => setSteps(Math.max(0, Math.min(live.current.most, steps))),
      end: (wait = LINGER) => {
        stop();
        live.current.timer = setTimeout(home, wait);
      },
    };
  }, []);
  const turn = useMemo(() => {
    const pan = Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-12, 12])
      .failOffsetY([-16, 16])
      .onStart(sweep.start)
      .onUpdate(e => sweep.to(live.current.from + Math.round((e.translationX / width) * PER_DAY)))
      .onFinalize(() => sweep.end());
    const tap = Gesture.Tap()
      .runOnJS(true)
      .maxDistance(10)
      .onEnd((e, done) => {
        if (done) live.current.touch(e.absoluteX, e.absoluteY);
      });
    return Gesture.Race(pan, tap);
  }, [width]);
  useEffect(() => {
    if (focused) return;
    clearTimeout(live.current.timer);
    setPicked('');
    setSteps(0);
    setFinding(false);
  }, [focused]);
  const pick = useCallback((key: string) => {
    sweep.start();
    setPicked(key);
    setSteps(key ? NOON : 0);
    list.current?.scrollTo({ y: 0 });
  }, []);
  // Bakılan gün tahminden düştü (gece yarısı geçti, yer değişti): bugüne dönülür
  useEffect(() => {
    if (picked && !day) pick('');
  }, [picked, day]);
  // Bugün'de seçili günün göğünden gelindi
  useEffect(() => {
    if (!gun) return;
    pick(gun);
    setTimeout(() => router.setParams({ gun: undefined }));
  }, [gun]);
  const hour = nowOf(w, at);
  const today = todayOf(w, at);
  const sun = sunTimes(at, place.lat, place.lon);
  const facts = ([
    ['umbrella-outline', 'Yağış', hour?.rain == null ? null : `%${hour.rain}`],
    ['eye-outline', 'Görüş', hour?.sight == null ? null : `${Math.round(hour.sight)} km`],
    ['weather-sunset-up', 'Doğuş', sun && clockOf(sun.rise)],
    ['weather-sunset-down', 'Batış', sun && clockOf(sun.set)],
  ] as [IconName, string, string | null][]).filter(x => x[2]);
  // Ekrana sığmayanlar açılışı bekletmez
  const below = useSettled(!!hour);
  const find = () => {
    setFinding(true);
    list.current?.scrollTo({ y: 0 });
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (job: () => Promise<unknown>, message = 'Hava alınamadı. İnternetine bakıp tekrar dene.') => {
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (e) {
      setError(e instanceof Told ? e.message : message);
    } finally {
      setBusy(false);
    }
  }, []);
  const refresh = () =>
    run(async () => {
      if (place.gps) await follow().catch(() => undefined);
      await refreshWeather(true);
    });
  const [icon, word] = momentOf(state, at, hour);
  const trouble = error ? <Bright style={[s.error, { paddingHorizontal: 4 }]}>{error}</Bright> : null;
  return (
    <Screen title={place.name} scene={<Horizon high={SKY} sea at={steps || day ? seen : undefined} />} air={<>{meteors ? <Meteors from={meteors} high={SKY} /> : null}<Clouds high={SKY} at={steps || day ? at : undefined} />{lit ? <Shown key={lit.key} lit={lit} width={Math.round(width)} /> : null}</>} high={SKY} right={<><RoundButton icon="refresh" label="Havayı yenile" onPress={refresh} /><RoundButton icon="close" label="Bugün’e dön" onPress={() => router.navigate('/')} /></>}>
      <Scroll
        ref={list}
        contentContainerStyle={[s.list, { gap: 14, paddingBottom: room }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} tintColor={C.accent} colors={[C.onAccent]} progressBackgroundColor={C.accent} />}>
        {hour && today && w ? (
          <>
            {/* Göğü parmakla sağa çekince güneş yolunda ilerler, sayfa o saati gösterir */}
            <View>
            <GestureDetector gesture={turn}>
              <View style={{ height: OPEN, justifyContent: 'flex-end', paddingHorizontal: 4 }} accessible accessibilityLabel={`${deg(hour.temp)}, ${wordOf(hour.code)}`}>
                <Text maxFontSizeMultiplier={1.3} style={[s.huge, s.sky, { fontSize: 96, lineHeight: 104, letterSpacing: -4 }]}>{deg(hour.temp)}</Text>
                {/* Uzun söz sağdaki düğmenin altına girmez, alt satıra iner */}
                <View style={{ paddingRight: pill + 10 }}>
                <Bright style={s.strong}>{`${wordOf(hour.code)}, ${deg(today.hi)}\u00A0/\u00A0${deg(today.lo)}`}</Bright>
                <Bright style={[s.soft, { minHeight: 20 }]}>{steps || day ? word : now - w.got > 48 * HOUR ? `${Math.floor((now - w.got) / (24 * HOUR))} gün önce alındı` : now - w.got > HOUR ? `${Math.floor((now - w.got) / HOUR)} saat önce alındı` : ''}</Bright>
                </View>
              </View>
            </GestureDetector>
              {/* Bakılan günü bırakır; bugünde yalnız saati söyler, parmak altından geçer */}
              <View pointerEvents="box-none" style={{ position: 'absolute', right: 0, bottom: 14 }} onLayout={({ nativeEvent: { layout } }) => setPill(old => (Math.abs(old - layout.width) > 8 ? layout.width : old))}>
              <Tap disabled={!day} onPress={() => pick('')} pointerEvents={day ? 'auto' : 'none'} accessibilityRole={day ? 'button' : undefined} accessibilityHint={day ? 'Bugüne dön' : undefined} renderToHardwareTextureAndroid style={[s.pill, paint(), { minHeight: 38, paddingHorizontal: 14 }]}>
                <Icon name={moved ? icon : day ? 'close' : 'gesture-swipe-horizontal'} size={18} color={C.accent} />
                <Bright style={[s.pillText, { color: C.ink }]}>{day ? `${shortDate(at)} ${clockOf(at)}` : steps ? `${dayKey(at) === dayKey(now) ? '' : `${shortDay(at)} `}${clockOf(at)}` : 'Şimdi'}</Bright>
              </Tap>
              </View>
            </View>
            {trouble}
            {finding ? <FindPlace run={run} onDone={() => setFinding(false)} /> : null}
            <Ahead w={w} now={now} day={day} onDay={pick} />
            {below ? (
              <>
                <Dial hour={hour} at={at} steps={steps} sweep={sweep} />
                <Socks hour={hour} old={isOld(w, now)} />
                <Card style={{ flexDirection: 'row' }}>
                  {facts.map(([icon, name, value]) => (
                    <View key={name} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                      <Icon name={icon} size={20} color={C.accent} />
                      <Text style={[s.strong, { marginTop: 4 }]}>{value}</Text>
                      <Text style={[s.soft, { fontSize: 13, lineHeight: 17 }]}>{name}</Text>
                    </View>
                  ))}
                </Card>
                <Where run={run} onFind={find} />
              </>
            ) : null}
          </>
        ) : (
          <>
            <View style={{ height: OPEN }} />
            {trouble}
            {finding ? <FindPlace run={run} onDone={() => setFinding(false)} /> : null}
            <Card style={{ alignItems: 'center', gap: 14, paddingVertical: 36 }}>
              {busy ? <ActivityIndicator color={C.accent} /> : null}
              <Text style={s.soft}>{busy ? 'Hava alınıyor' : `${place.name} için hava henüz alınmadı`}</Text>
              {busy ? null : <Pill text="Şimdi al" icon="refresh" onPress={refresh} />}
            </Card>
            {/* Işık pusulası hava istemez */}
            <Dial at={at} steps={steps} sweep={sweep} />
            <Where run={run} onFind={find} />
          </>
        )}
      </Scroll>
    </Screen>
  );
}
