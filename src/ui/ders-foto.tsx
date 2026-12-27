import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FlatList, Image, Linking, Modal, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { keyOf } from '@/core/ders-not';
import { dayKey, update, useStore, type State } from '@/core/store';
import { albumsOf, binShots, letGo, moveShot, shotUri, shotsOf, shotsTurn, sortShots, sortedText, sweepPicked, sweepShots, watchShots, type Picked, type Shot } from '@/core/ders-foto';
import { clockOf, longDate } from '@/core/weather';
import Panom from '../../modules/panom-yerel';
import { feel } from './dokun';
import { Group, Line, Undo } from './form';
import { C, Empty, Icon, Pill, RoundButton, UndoRoom, s } from './kit';
import { Press, Tap, useSettled } from './motion';
import { Sheet, tell } from './sor';
import { useUnsaved } from './tazele';

const shrink = (uri: string, side: number) => Panom!.shrinkPhoto(uri, side);
/** Galeriden seçilenleri derslerine dağıtır. open: hiçbir derse düşmeyenin gideceği ders; boşsa onlar loose'da bekler, dersi sorulur */
function useGather(open: string) {
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [loose, setLoose] = useState<Picked[]>([]);
  // Seçmek bir dakikadan uzun sürer: dönünce uygulama kendini yenileyip seçilenleri yitirmesin
  useUnsaved(busy || loose.length > 0);
  const sort = async (list: Picked[], name: string, before = '') => {
    setBusy(true);
    setLoose([]);
    const r = await sortShots(list, name, shrink, n => setSaid(`${n + 1} / ${list.length}`));
    setSaid([before, sortedText(r)].filter(Boolean).join(', '));
    setLoose(r.loose);
    setBusy(false);
  };
  const pick = async () => {
    setBusy(true);
    // Telefon seçilenleri kopyalarken sayfa bununla durur
    setSaid('Fotoğraflar alınıyor');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 0, quality: 1, exif: true }).catch(() => null);
    setBusy(false);
    if (!r || r.canceled) return setSaid(r ? '' : 'Galeri açılamadı');
    await sort(r.assets, open);
  };
  const leave = () => {
    letGo(loose);
    setLoose([]);
  };
  return { said, busy, loose, pick, sort, leave };
}

/** Hangi ders: programdakiler ve fotoğrafı olanlar; listede olmayanın adı yazılır */
function Which({ state, title, skip = '', onPick, onClose }: { state: State; title: string; skip?: string; onPick: (name: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const names = [...new Map([...state.boards, ...state.lessons].map(x => [keyOf(x.name), x.name])).values()].filter(x => keyOf(x) !== keyOf(skip));
  const done = () => text.trim() && onPick(text.trim());
  return (
    <Sheet onClose={onClose} label={title}>
      <Text style={s.h2} accessibilityRole="header">{title}</Text>
      {names.length ? (
        <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} keyboardShouldPersistTaps="handled">
          {names.map(x => <Pill key={x} text={x} onPress={() => onPick(x)} />)}
        </ScrollView>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={done} returnKeyType="done" maxLength={60} placeholder={names.length ? 'Başka ders' : 'Dersin adı'} placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Dersin adı" style={[s.field, { flex: 1, minWidth: 0 }]} />
        {text.trim() ? <RoundButton icon="check" label="Bu derse koy" strong size={44} onPress={done} /> : null}
      </View>
    </Sheet>
  );
}

// ---- Dersin kâğıdındaki sekme
const [COLS, GAP, HEAD] = [3, 6, 34];
type Row = { key: string; day: number } | { key: string; shots: Shot[] };
/** Yenisi önce, gün gün */
function rowsOf(shots: Shot[]): Row[] {
  const rows: Row[] = [];
  let day = '';
  for (const x of shots) {
    const last = rows.at(-1);
    if (dayKey(x.at) !== day) {
      day = dayKey(x.at);
      rows.push({ key: day, day: x.at }, { key: x.key, shots: [x] });
    } else if (last && 'shots' in last && last.shots.length < COLS) last.shots.push(x);
    else rows.push({ key: x.key, shots: [x] });
  }
  return rows;
}
const Thumb = memo(({ shot, width, height, onOpen }: { shot: Shot; width: number; height: number; onOpen: (key: string) => void }) => (
  <Tap onPress={() => onOpen(shot.key)} accessibilityRole="imagebutton" accessibilityLabel={`${longDate(shot.at)}, ${clockOf(shot.at)}`}>
    {/* resize: küçük kare için resmin tamamı açılmaz */}
    <Image source={{ uri: shotUri(shot.key) }} resizeMethod="resize" resizeMode="cover" fadeDuration={0} style={{ width, height, borderRadius: 10, backgroundColor: C.fill }} />
  </Tap>
));
export function Boards({ state, name, width, high, shoot = false }: { state: State; name: string; width: number; /** Listenin en çok alacağı boy */ high: number; /** Kamera açık gelir */ shoot?: boolean }) {
  const turn = useSyncExternalStore(watchShots, shotsTurn);
  const { said, busy, pick } = useGather(name);
  const [open, setOpen] = useState('');
  const [snap, setSnap] = useState(shoot);
  useEffect(() => void sweepShots().then(sweepPicked).catch(() => undefined), []);
  const shots = useMemo(() => shotsOf(state, name), [state.boards, state.binned, name, turn]);
  const rows = useMemo(() => rowsOf(shots), [shots]);
  const cell = Math.floor((width - (COLS - 1) * GAP) / COLS);
  const tall = Math.round(cell * 0.75);
  const spots = useMemo(() => {
    let at = 0;
    return rows.map((x, index) => {
      const length = 'day' in x ? HEAD : tall + GAP;
      at += length;
      return { length, offset: at - length, index };
    });
  }, [rows, tall]);
  return (
    <>
      {shots.length ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pill text="Çek" icon="camera-outline" strong onPress={() => setSnap(true)} />
          <Pill text="Galeriden ekle" icon="image-plus-outline" disabled={busy} onPress={pick} />
        </View>
      ) : (
        <>
          <Empty icon="image-multiple-outline" title="Tahta fotoğrafın yok" line="Galeriden seçtiğin, çekildiği saatteki derse gider." />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, paddingBottom: 8 }}>
            <Pill text="Çek" icon="camera-outline" strong onPress={() => setSnap(true)} />
            <Pill text="Galeriden seç" icon="image-plus-outline" disabled={busy} onPress={pick} />
          </View>
        </>
      )}
      {said ? <Text style={[s.soft, shots.length ? null : { textAlign: 'center' }]} accessibilityLiveRegion="polite">{said}</Text> : null}
      {shots.length ? (
        <FlatList
          data={rows}
          keyExtractor={x => x.key}
          getItemLayout={(_, i) => spots[i]}
          initialNumToRender={9}
          maxToRenderPerBatch={8}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: high, flexGrow: 0 }}
          ListFooterComponent={UndoRoom}
          renderItem={({ item }) =>
            'day' in item ? (
              <Text style={[s.soft, { height: HEAD, lineHeight: HEAD }]}>{longDate(item.day)}</Text>
            ) : (
              <View style={{ flexDirection: 'row', gap: GAP, height: tall + GAP }}>
                {item.shots.map(x => <Thumb key={x.key} shot={x} width={cell} height={tall} onOpen={setOpen} />)}
              </View>
            )
          }
        />
      ) : null}
      {open && shots.length ? <Viewer state={state} name={name} shots={shots} start={Math.max(0, shots.findIndex(x => x.key === open))} onClose={() => setOpen('')} /> : <Undo low />}
      {snap ? <Snap name={name} last={shots[0]} onClose={() => setSnap(false)} /> : null}
    </>
  );
}

/** Ders programının altında: fotoğrafı olan bütün dersler, programdan silinenler de. Programı yazılmamış olan buradan başlar */
export function Albums({ onOpen }: { onOpen: (name: string) => void }) {
  const state = useStore();
  const turn = useSyncExternalStore(watchShots, shotsTurn);
  const ready = useSettled();
  const { said, busy, loose, pick, sort, leave } = useGather('');
  const albums = useMemo(() => (ready ? albumsOf(state) : []), [ready, state.boards, state.binned, turn]);
  return (
    <Group title="Tahta fotoğrafları">
      {albums.map(x => <Line key={x.name} title={x.name} detail={`${x.shots.length} fotoğraf`} onPress={() => onOpen(x.name)} />)}
      <Pill text="Galeriden ekle" icon="image-plus-outline" disabled={busy} onPress={pick} />
      {said || !albums.length ? <Text style={s.soft} accessibilityLiveRegion="polite">{said || 'Her fotoğraf, çekildiği saatteki derse gider.'}</Text> : null}
      {loose.length ? <Which state={state} title={loose.length > 1 ? `${loose.length} fotoğraf hangi dersin?` : 'Bu fotoğraf hangi dersin?'} onPick={name => sort(loose, name, said)} onClose={leave} /> : null}
    </Group>
  );
}

// ---- Derste kamera
/** Her dokunuş bir fotoğraf, kamera açık kalır. Küçültmek ve yazmak arkada sürer, sıradaki çekimi bekletmez */
function Snap({ name, last, onClose }: { name: string; /** Derse en son giren fotoğraf */ last?: Shot; onClose: () => void }) {
  const [permission, ask] = useCameraPermissions();
  const { width: W, height: H } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  /** Kamera bağlanmadan basılan deklanşöre telefon hiç cevap vermez */
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [error, setError] = useState('');
  /** Telefonun en çok büyütmesinin payı; 0: olduğu gibi */
  const [zoom, setZoom] = useState(0);
  const from = useSharedValue(0);
  useUnsaved(true);
  const granted = !!permission?.granted;
  const able = granted && ready;
  useEffect(() => void (permission && !permission.granted && permission.canAskAgain && ask()), [!permission]);
  // Sayfanın ortasındaki kare 3:4'tür: ekranda görünen neyse o çekilir
  const high = Math.min(Math.round((W * 4) / 3), H - top - bottom - 200);
  const pinch = usePinchGesture({
    onActivate: () => {
      from.set(Math.max(zoom, 0.1));
    },
    onUpdate: e => {
      const to = Math.round(Math.min(1, from.get() * e.scale) * 50) / 50;
      scheduleOnRN(setZoom, to <= 0.1 ? 0 : to);
    },
  });
  const take = async () => {
    setBusy(true);
    setError('');
    try {
      // skipProcessing: resim olduğu gibi gelir, küçültürken düz çevrilir
      const shot = await camera.current?.takePictureAsync({ quality: 1, skipProcessing: true, shutterSound: false });
      if (!shot) throw new Error('Kamera hazır değil');
      feel('onay');
      void sortShots([{ uri: shot.uri, own: true }], name, shrink, () => undefined).then(r => (r.bad ? setError('Kaydedilemedi, bir daha çek') : setCount(x => x + 1)));
    } catch {
      setError('Çekilemedi, bir daha dene');
    }
    setBusy(false);
  };
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ width: W, height: H, backgroundColor: C.bar, paddingTop: top + 8, paddingBottom: bottom + 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 }}>
          <Text style={[s.strong, { flex: 1 }]} numberOfLines={1}>{name}</Text>
          <RoundButton icon="close" label="Kapat" onPress={onClose} />
        </View>
        {granted ? (
          <GestureDetector gesture={pinch}>
            <View style={{ width: W, height: high, overflow: 'hidden' }}>
              <CameraView ref={camera} facing="back" ratio="4:3" zoom={zoom} onCameraReady={() => setReady(true)} onMountError={() => setError('Kamera açılamadı')} style={{ width: W, height: high }} />
            </View>
          </GestureDetector>
        ) : (
          <View style={{ height: high, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 30 }}>
            <Icon name="camera-outline" size={44} color={C.accent} />
            <Text style={[s.body, { textAlign: 'center' }]}>Tahtayı çekmek için kamera izni gerekiyor.</Text>
            {permission ? <Pill text="İzin ver" strong onPress={() => (permission.canAskAgain ? ask() : Linking.openSettings())} /> : null}
          </View>
        )}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30 }}>
          {/* Son çekilen: dokununca dersin fotoğraflarına dönülür */}
          <Press onPress={onClose} disabled={!count} accessibilityRole="button" accessibilityLabel={`${count} fotoğraf çekildi, bitir`} style={{ width: 62, height: 62, alignItems: 'center', justifyContent: 'center' }}>
            {count && last ? <Image source={{ uri: shotUri(last.key) }} resizeMethod="resize" fadeDuration={0} style={{ width: 56, height: 56, borderRadius: 12 }} /> : null}
          </Press>
          <Press onPress={take} disabled={busy || !able} accessibilityRole="button" accessibilityLabel="Çek" style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', opacity: able ? 1 : 0.4 }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: C.accent, opacity: busy ? 0.4 : 1 }} />
          </Press>
          <View style={{ width: 62, alignItems: 'center' }}>
            <Text style={[s.h2, { fontSize: 24 }]} accessibilityLiveRegion="polite">{count || ''}</Text>
          </View>
        </View>
        {error ? <Text style={[s.error, { textAlign: 'center' }]} accessibilityLiveRegion="polite">{error}</Text> : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

// ---- Tam ekran
/** İki resmin arası, en çok büyütme, çift dokunuşunki */
const [BETWEEN, MOST, CLOSE] = [16, 6, 2.6];
const limit = (v: number, most: number) => {
  'worklet';
  return Math.min(most, Math.max(-most, v));
};
type Zoom = { held: SharedValue<number>; k: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number> };
const Page = memo(({ uri, label, at, left, width, height, zoom: { held, k, x, y }, onSize }: { uri: string; label: string; at: number; left: number; width: number; height: number; zoom: Zoom; onSize: (uri: string, w: number, h: number) => void }) => {
  const look = useAnimatedStyle(() => (held.get() === at ? { transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: k.get() }] } : { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top: 0, width, height }, look]}>
      {/* scale: resim ekran boyuna küçültülmeden açılır, büyütünce tebeşir net kalır */}
      <Image source={{ uri }} resizeMode="contain" resizeMethod="scale" fadeDuration={0} onLoad={e => onSize(uri, e.nativeEvent.source.width, e.nativeEvent.source.height)} style={{ width, height }} accessibilityLabel={label} />
    </Animated.View>
  );
});
/** Tahta tam ekranda: iki parmakla ya da çift dokunuşla büyür, büyükken gezilir, kenarından çekince sıradaki gelir */
function Viewer({ state, name, shots, start, onClose }: { state: State; name: string; shots: Shot[]; start: number; onClose: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const still = useReducedMotion() || !state.motion;
  const [picked, setAt] = useState(start);
  const [moving, setMoving] = useState(false);
  const last = shots.length - 1;
  const at = Math.min(picked, last);
  const shot = shots[at];
  const step = W + BETWEEN;
  /** Arayüz iş parçacığının sayfası ve şeridin yeri */
  const page = useSharedValue(at);
  const pos = useSharedValue(at * step);
  /** Büyütülen resim: sayfa dönerken öncekinin büyütmesi yenisine geçmesin */
  const held = useSharedValue(at);
  const k = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  /** Parmağın sınırsız yeri: resmin kenarını geçen kısmı şeridi çeker */
  const free = useSharedValue(0);
  /** Resmin ekrandaki boyu, büyütülmeden */
  const box = useSharedValue([W, H]);
  const sizes = useRef(new Map<string, number[]>());
  const uri = shotUri(shot.key);
  useEffect(() => box.set(sizes.current.get(uri) ?? [W, H]), [uri, W, H]);
  // Silinen ya da taşınan fotoğrafın yerine sıradaki geçer
  useEffect(() => {
    page.set(at);
    held.set(at);
    pos.set(at * step);
    k.set(1);
    x.set(0);
    y.set(0);
  }, [shots.length, step]);
  const size = (of: string, w: number, h: number) => {
    const fit = Math.min(W / w, H / h);
    sizes.current.set(of, [w * fit, h * fit]);
    if (of === uri) box.set([w * fit, h * fit]);
  };
  const ease = { duration: still ? 0 : 230 };
  const take = () => {
    'worklet';
    if (held.get() !== page.get()) {
      held.set(page.get());
      k.set(1);
      x.set(0);
      y.set(0);
    }
    cancelAnimation(x);
    cancelAnimation(y);
    free.set(x.get() - (pos.get() - page.get() * step));
  };
  /** Büyütmeyi to'ya, resmi de ekranı doldurduğu yere getirir */
  const rest = (to: number, toX: number, toY: number) => {
    'worklet';
    const [w, h] = box.get();
    const [nx, ny] = [limit(toX, Math.max(0, (w * to - W) / 2)), limit(toY, Math.max(0, (h * to - H) / 2))];
    k.set(withTiming(to, ease));
    x.set(withTiming(nx, ease));
    y.set(withTiming(ny, ease));
    free.set(nx);
  };
  const pan = usePanGesture({
    averageTouches: true,
    onActivate: () => {
      take();
    },
    onUpdate: e => {
      const [w, h] = box.get();
      if (e.numberOfPointers > 1) {
        x.set(x.get() + e.changeX);
        y.set(y.get() + e.changeY);
        free.set(x.get());
        return;
      }
      free.set(free.get() + e.changeX);
      const nx = limit(free.get(), Math.max(0, (w * k.get() - W) / 2));
      const off = nx - free.get();
      const wall = (off < 0 && page.get() === 0) || (off > 0 && page.get() === last);
      x.set(nx);
      y.set(limit(y.get() + e.changeY, Math.max(0, (h * k.get() - H) / 2)));
      pos.set(page.get() * step + (wall ? off * 0.3 : off));
    },
    onDeactivate: e => {
      const off = pos.get() - page.get() * step;
      const to = page.get() + (off > 0 ? 1 : -1);
      if (Math.abs(off) > 8 && to >= 0 && to <= last && (Math.abs(off) > W * 0.28 || (off > 0 ? -e.velocityX : e.velocityX) > 500)) {
        page.set(to);
        pos.set(withTiming(to * step, ease));
        k.set(withTiming(1, ease));
        x.set(withTiming(0, ease));
        y.set(withTiming(0, ease));
        scheduleOnRN(setAt, to);
        return;
      }
      pos.set(withTiming(page.get() * step, ease));
      if (k.get() <= 1 || still) return;
      const [w, h] = box.get();
      const [mx, my] = [Math.max(0, (w * k.get() - W) / 2), Math.max(0, (h * k.get() - H) / 2)];
      if (Math.abs(x.get()) > mx || Math.abs(y.get()) > my) return;
      x.set(withDecay({ velocity: e.velocityX, clamp: [-mx, mx] }));
      y.set(withDecay({ velocity: e.velocityY, clamp: [-my, my] }));
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      take();
    },
    onUpdate: e => {
      const to = Math.min(MOST, Math.max(0.8, k.get() * e.scaleChange));
      const by = to / k.get();
      const [fx, fy] = [e.focalX - W / 2, e.focalY - H / 2];
      k.set(to);
      // Parmakların arasındaki nokta yerinde kalır
      x.set(fx - (fx - x.get()) * by);
      y.set(fy - (fy - y.get()) * by);
      free.set(x.get());
    },
    onDeactivate: () => {
      rest(Math.max(1, k.get()), x.get(), y.get());
    },
  });
  const twice = useTapGesture({
    numberOfTaps: 2,
    onActivate: e => {
      take();
      const to = k.get() > 1.05 ? 1 : CLOSE;
      rest(to, to > 1 ? (e.x - W / 2) * (1 - to) : 0, to > 1 ? (e.y - H / 2) * (1 - to) : 0);
    },
  });
  const all = useSimultaneousGestures(pan, pinch, twice);
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: -pos.get() }] }));
  const zoom = useMemo(() => ({ held, k, x, y }), []);
  const bar = { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: `${C.bar}C7` } as const;
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ width: W, height: H, backgroundColor: C.bar }}>
        <GestureDetector gesture={all}>
          <Animated.View style={{ width: W, height: H, overflow: 'hidden' }}>
            <Animated.View style={[{ width: W, height: H }, strip]}>
              {[at - 1, at, at + 1].filter(i => shots[i]).map(i => (
                <Page key={shots[i].key} uri={shotUri(shots[i].key)} label={`${name}, ${longDate(shots[i].at)}`} at={i} left={i * step} width={W} height={H} zoom={zoom} onSize={size} />
              ))}
            </Animated.View>
          </Animated.View>
        </GestureDetector>
        <View style={[bar, { top: 0, paddingTop: top + 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.strong} numberOfLines={1}>{longDate(shot.at)}, {clockOf(shot.at)}</Text>
            <Text style={s.soft} numberOfLines={1}>{name}, {at + 1} / {shots.length}</Text>
          </View>
          <RoundButton icon="close" label="Kapat" onPress={onClose} />
        </View>
        <View style={[bar, { bottom: 0, paddingBottom: bottom + 12 }]}>
          <Pill text="Taşı" icon="folder-move-outline" onPress={() => setMoving(true)} />
          <Pill text="Galeride aç" icon="open-in-new" onPress={() => new File(uri).preview({ mimeType: 'image/jpeg' }).catch(() => tell('Açılamadı'))} />
          <View style={{ marginLeft: 'auto' }}>
            <RoundButton icon="trash-can-outline" label="Fotoğrafı sil" size={44} onPress={() => { feel('onay'); void update(binShots([shot.key])); }} />
          </View>
        </View>
        {/* Alttaki düğmelerin üstünde */}
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 46, height: 100 }}>
          <Undo low />
        </View>
        {moving ? (
          <Which
            state={state}
            title="Hangi derse geçsin?"
            skip={name}
            onClose={() => setMoving(false)}
            onPick={to => {
              setMoving(false);
              moveShot(shot.key, to).catch(() => tell('Taşınamadı'));
            }}
          />
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}
