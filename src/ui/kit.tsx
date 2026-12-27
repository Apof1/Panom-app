import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import * as SystemUI from 'expo-system-ui';
import * as Updates from 'expo-updates';
import { createContext, useContext, useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { AppState, PixelRatio, Platform, StyleSheet, Text, View, processColor, useWindowDimensions, type LayoutChangeEvent, type StyleProp, type TextProps, type ViewProps, type ViewStyle } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { makeMutable, useAnimatedRef, useAnimatedStyle, useScrollOffset, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Panom from '../../modules/panom-yerel';
import { fontOf } from '@/core/fonts';
import { motionOf, plainOf, type Pose } from '@/core/character';
import { awayOf, onState, usePick, type Todo, type Undo } from '@/core/store';
import { hears } from '@/core/dokunus';
import { mix } from '@/core/svg';
import { RED } from '@/core/panels';
import { themeOf, type Theme } from '@/core/themes';
import { Backdrop, Item, Press, Tap } from './motion';
import { PetArt } from './pet';

/** Seçilen temanın uygulamadaki karşılığı */
export const colors = (t: Theme) => ({
  // Zemin temanın renginden açılır: tema değişince uygulama da belirgin değişsin
  top: mix(t.ground[0], t.accent, 0.12), mid: mix(t.ground[0], t.ground[1], 0.7), low: t.ground[2], sheet: mix(t.ground[1], t.accent, 0.08), bar: mix(t.ground[2], t.ground[1], 0.55),
  glow: t.glow ?? [t.accent, mix(t.ground[0], t.accent, 0.4), t.sun],
  ink: t.ink, soft: t.soft, hint: mix(t.soft, t.ground[1], 0.2), accent: t.accent, onAccent: t.onAccent, sun: t.sun,
  // Geciken iş: sıcak temalarda zemine karışmasın diye uyarı renginin açığı
  late: mix(RED, '#FFFFFF', 0.36),
  line: t.accent + '2E', card: t.accent + '1A', fill: t.accent + '26', error: '#FFB4A8',
  // Cam: ışık hep sol üstten vurur, derinliği gölge değil kenardaki parlama verir
  glass: `linear-gradient(168deg, ${t.ink}26 0%, ${t.ink}12 40%, ${t.ink}0D 100%)`, edge: `inset 0 1px 0 ${t.ink}4D, inset 0 0 0 1px ${t.ink}17`,
  // Su: alt çubuktaki damla
  water: `linear-gradient(180deg, ${t.accent}73 0%, ${t.accent}38 100%)`, shine: `inset 0 1px 0 #FFFFFF80, inset 0 0 0 1px ${t.accent}40`,
  // Damlanın kendisi: sol üstte ışığın parıltısı, sağ altta içinden geçen ışık
  drop: `radial-gradient(ellipse at 24% 4%, #FFFFFF80 0%, #FFFFFF00 46%), radial-gradient(ellipse at 84% 104%, ${t.accent}8C 0%, ${t.accent}00 58%), linear-gradient(180deg, ${t.accent}66 0%, ${t.accent}2E 100%)`,
  gleam: `inset 0 1px 0 #FFFFFFB3, inset 0 0 0 1px ${t.accent}4D, 0 4px 12px ${mix(t.ground[2], '#000000', 0.5)}80`,
  // Dolu düğme
  full: `linear-gradient(180deg, ${mix(t.accent, '#FFFFFF', 0.4)} 0%, ${t.accent} 70%)`,
});
/** Telefonda bir sorun çıkarsa güncellemeyle kapatılır: false iken sayfalar yerel kaba girmez, ayarlardan cam kalkar */
const GLASS = true;
/** Camla çöken bir açılıştan sonra kapalıdır, yeni güncelleme bir kez daha dener (Trial.kt). Eski APK'da ve tarayıcıda yok */
const safe = GLASS && !!Panom?.glass?.(Updates.updateId ?? '');
/** Telefonun yapabildiği cam (Glass.kt); bulanığı Android 12'den beri */
export const CAN = { blur: safe && Number(Platform.Version) >= 31, wall: safe };
export const C = { ...colors(themeOf('')), /** Camın arkası bulanık */ blur: false, /** Zemini pencere çizer, altından duvar kâğıdı görünür */ wall: false };
/** Kartın iç boşluğu */
export const PAD = 18;
/** Yüzen alt çubuğun boyu ve ekranın altından yüksekliği (cubuk.tsx) */
export const BAR = { high: 64, lift: 10 };
/** Sekme sayfasının altında çubuğa bırakılacak yer */
export const useRoom = () => useSafeAreaInsets().bottom + BAR.lift + BAR.high + 22;
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = ({ name, size = 22, color = C.ink }: { name: IconName; size?: number; color?: string }) => <MaterialCommunityIcons name={name} size={size} color={color} />;

/** Görünen tema, yazı tipi ve cam; biri değişince yeni nesne olur (dosyanın sonunda). Kayıt okunmadan yazı tipi boştur */
let look = { theme: themeOf(''), font: '', blur: false, wall: false };
const Look = createContext(look);
/** C ve s yerinde değişir: `memo` içindeki parça ve `useMemo` ile saklanan çizim bunu kullanmazsa eski renkte kalır. Sayfa (Screen) verir: bakılmayan sayfa ancak dönülünce yenilenir */
export const useLook = () => useContext(Look);

/** Gök bu kadar kayınca kararmış olur */
const DUSK = 100;
const Offset = createContext<SharedValue<number> | null>(null);
/**
 * Sayfanın dinlenmesi. Kendi başına oynayanlar (bulut, uçuşanlar, kadranın iğnesi) sayfa kayarken durur: kayan sayfa zaten her karede
 * çizilir, üstüne onların çizimi binmesin. Bir dakika dokunulmayan sayfada bulut ve yağış durur, uçuşanlar ağırlaşır; ilk dokunuş uyandırır.
 * useSlide: sayfanın kaydığı yer; sayfa dışında (masa saati) yoktur, orada hiçbiri uygulanmaz
 */
export const useSlide = () => useContext(Offset);
export const ASLEEP = 60000;
/** En son ne zaman dokunuldu ya da sayfa öne geldi */
export const woke = makeMutable(Date.now());
const wakers = new Set<() => void>();
/** Uyanınca haber verilir: dinlenirken saatini durduran (bulut) yeniden kurar */
export const onWake = (fn: () => void) => {
  wakers.add(fn);
  return () => void wakers.delete(fn);
};
let awake = true;
let nap: ReturnType<typeof setTimeout> | undefined;
const wake = () => {
  woke.set(Date.now());
  awake = true;
  clearTimeout(nap);
  nap = setTimeout(() => {
    awake = false;
    wakers.forEach(fn => fn());
  }, ASLEEP);
  wakers.forEach(fn => fn());
};
/** Sayfa uyanık mı: kendi saatiyle oynayan parçalar (hava simgeleri, arkadaşın gölgesi) dinlenen sayfada durur. Sayfa dışında hep uyanıktır */
export function useAwake(): boolean {
  const inside = !!useSlide();
  const now = useSyncExternalStore(onWake, () => awake);
  return now || !inside;
}
// Arkadan öne gelen uygulama da uyanıktır: öndeki sayfa dokunulmayı beklemesin
AppState.addEventListener('change', x => x === 'active' && wake());
const Lift = createContext<(by: number) => void>(() => undefined);
/** Sayfayı bu kadar yukarı kaydırır, eksiyse dokunmaz: klavyenin ardında kalan yukarı çıksın */
export const useLift = () => useContext(Lift);
/** Tepesinde gök olan sayfanın kayan gövdesi. Kaydıkça gök kararır: gündüz kartlar parlak göğün üstüne gelince yazıları okunmuyordu */
export function Scroll({ ref: outer, children, contentContainerStyle, ...props }: Omit<ComponentProps<typeof Animated.ScrollView>, 'children' | 'onLayout' | 'contentContainerStyle'> & { children: ReactNode; contentContainerStyle?: StyleProp<ViewStyle> }) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(outer, () => ref.current!);
  const at = useContext(Offset)!;
  useScrollOffset(ref, at);
  // Yerine başka bir gövde gelirse gök yeniden açılır
  useEffect(() => () => at.set(0), []);
  const high = useRef(0);
  const { hold, onLayout } = useHold(() => [at.get() + high.current, high.current]);
  const [lift] = useState(() => (by: number) => void (by > 0 && ref.current?.scrollTo({ y: at.get() + by })));
  return (
    <Animated.ScrollView {...props} ref={ref} onLayout={e => { high.current = e.nativeEvent.layout.height; }} contentContainerStyle={hold}>
      <View style={contentContainerStyle} onLayout={onLayout}>
        <Lift value={lift}>{children}</Lift>
      </View>
    </Animated.ScrollView>
  );
}
/** Göğün önündeki alacakaranlık: temanın en koyusu, gökten biraz bırakır, altı zemine karışır. Çabuk çöker, sonu yumuşaktır */
function Dusk({ at, high }: { at: SharedValue<number>; high: number }) {
  const shade = useAnimatedStyle(() => {
    const x = Math.max(0, Math.min(1, at.get() / DUSK));
    return { opacity: 0.9 * x * (2 - x) };
  });
  return <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: high, backgroundImage: `linear-gradient(180deg, ${C.low} 0%, ${C.low} 60%, ${C.low}00 100%)` }, shade]} pointerEvents="none" />;
}

/** scene: başlığın arkasında, ekranın tepesinden high kadar aşağı inen resim; altı zemine karışır */
export function Screen({ title, right, children, scene, air, high = 0, open }: { title: string; right?: ReactNode; children: ReactNode; scene?: ReactNode; /** Sahnenin önünde kendi başına oynayan */ air?: ReactNode; high?: number; /** Sahne bütün ekranı kaplar, altı erimez */ open?: boolean }) {
  const { top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Zeminin o yükseklikteki rengi: sahnenin bittiği yer belli olmaz
  const at = high / height;
  const end = at < 0.45 ? mix(C.top, C.mid, at / 0.45) : mix(C.mid, C.low, Math.min(1, (at - 0.45) / 0.55));
  const offset = useSharedValue(0);
  // Açılan ve sekmesine dönülen sayfa uyanıktır
  const focused = useIsFocused();
  useEffect(() => {
    if (focused) wake();
  }, [focused]);
  return (
    <Look value={look}>
    <Offset value={offset}>
    <View style={s.fill} onTouchStart={wake}>
      <Backdrop colors={[C.top, C.mid, C.low]} glow={C.glow} bare={C.wall}>
        {scene ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: high, overflow: 'hidden' }} pointerEvents="none">
            {scene}
            {open ? null : <LinearGradient colors={[end + '00', end + '99', end]} locations={[0.28, 0.76, 0.95]} style={StyleSheet.absoluteFill} />}
          </View>
        ) : null}
        {/* Sahne opaktır: bittiği renk duvar kâğıdına yavaşça açılır */}
        {scene && C.wall ? <LinearGradient colors={[end, end + '00']} style={{ position: 'absolute', top: high, left: 0, right: 0, height: 180 }} /> : null}
      </Backdrop>
      {air ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: high, overflow: 'hidden' }} pointerEvents="none">
          {air}
        </View>
      ) : null}
      {scene && !open ? <Dusk at={offset} high={high} /> : null}
      <View style={[s.head, { paddingTop: top + 14 }]}>
        <Text style={[s.title, scene ? s.sky : null]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
          {title}
        </Text>
        <View style={s.right}>{right}</View>
      </View>
      {children}
    </View>
    </Offset>
    </Look>
  );
}

/** Parlak zemindeki küçük yazı: güneşin önünde de okunur. Android bir yazıya tek gölge verir, dar ve geniş gölge için yazı iki kattır */
export const Bright = ({ style, ...rest }: TextProps) => (
  <View>
    <Text {...rest} style={[style, s.halo]} aria-hidden />
    <Text {...rest} style={[style, s.near, { position: 'absolute', left: 0, right: 0 }]} />
  </View>
);

/**
 * Silmenin tek dili: satırın sağında yumuşak bir çarpı, sormadan siler, geri alma çubuğu çıkar (store.ts `drop`).
 * Soru (sor.tsx) yalnız geri almanın işlemediği yerde sorulur: bağlantıyı kesmek, eski bağlantıdan kalanlar, açılmamış kapsül, gönderilmemiş çizim.
 */
export const Drop = ({ label, onPress }: { /** Neyin silindiği */ label: string; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`Sil: ${label}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name="close" size={20} color={C.soft} />
  </Press>
);

/** Düğmenin yüzü: dolu olan parlak, ötekiler cam */
export const paint = (on?: boolean): ViewStyle => (on ? { backgroundImage: C.full, boxShadow: 'inset 0 1px 0 #FFFFFF99' } : { backgroundImage: C.glass, boxShadow: C.edge });

/** Android her camın köşesini her karede yeniden keser: kart bir kez çizilir, kaydırırken hazır resim olarak kayar */
export const Card = ({ children, style, onFocus }: Pick<ViewProps, 'children' | 'style' | 'onFocus'>) => (
  <View style={[s.card, style]} onFocus={onFocus} renderToHardwareTextureAndroid>
    {children}
  </View>
);

/** Cam düğmeler de Card gibi hazır resimdir: her karede yeniden kırpılmaz */
export function RoundButton({ icon, label, onPress, strong, size = 42 }: { icon: IconName; label: string; onPress: () => void; strong?: boolean; size?: number }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} renderToHardwareTextureAndroid style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', ...paint(strong) }}>
      <Icon name={icon} size={size * 0.52} color={strong ? C.onAccent : C.ink} />
    </Press>
  );
}

export function Pill({ text, icon, onPress, strong, disabled }: { text: string; icon?: IconName; onPress: () => void; strong?: boolean; disabled?: boolean }) {
  // Basılamayan dolu düğme gri kalıp bozuk durmasın, cama döner. Cam göğün önünde de durur, yazısı orada da okunur
  const full = strong && !disabled;
  const [Words, color] = full ? [Text, C.onAccent] : [Bright, C.ink];
  return (
    <Press accessibilityRole="button" disabled={disabled} onPress={onPress} renderToHardwareTextureAndroid style={[s.pill, paint(full)]}>
      {icon ? <Icon name={icon} size={18} color={color} /> : null}
      <Words style={[s.pillText, { color }]}>{text}</Words>
    </Press>
  );
}

/**
 * Boş yerlerin tek biçimi: bir resim, bir başlık, en çok bir satır, en çok bir düğme. Resim durur: duran sayfa hiçbir şey çizmez.
 * pose: sahibinin peti o hâliyle (gezideyse boş köşesi); icon: petin işi olmayan yerde; children: kendi resmi.
 */
export function Empty({ pose, icon, children, title, line, pill, pillIcon, onPress }: { pose?: Pose; icon?: IconName; children?: ReactNode; title: string; line?: string; pill?: string; pillIcon?: IconName; onPress?: () => void }) {
  const kind = usePick(x => x.pet.kind);
  const outfit = usePick(x => x.pet.outfit) || plainOf(kind);
  const away = usePick(x => !!awayOf(x.pet, Date.now()));
  return (
    <View style={{ alignItems: 'center', paddingVertical: 18, gap: 4 }}>
      {children ?? (pose ? <PetArt motion={motionOf(kind, away ? 'gezi' : pose, outfit)} width={96} running={false} /> : icon ? <Icon name={icon} size={48} color={C.accent} /> : null)}
      <Text style={[s.h2, { fontSize: 22, lineHeight: 28, textAlign: 'center', marginTop: 8 }]}>{title}</Text>
      {line ? <Text style={[s.soft, { fontSize: 15, textAlign: 'center' }]}>{line}</Text> : null}
      {pill && onPress ? (
        <View style={{ marginTop: 12 }}>
          <Pill text={pill} icon={pillIcon} strong onPress={onPress} />
        </View>
      ) : null}
    </View>
  );
}

const UNDO_MS = 8000;
/** Satır gidince yeri bu kadar daha boş durur: geç kalan parmak alttaki satırın ×'ine değmesin */
const GONE_MS = 700;
const LOST: Record<Undo['list'], string> = { notes: 'Not', todos: 'İş', ortak: 'İş', goals: 'Hedef', countdowns: 'Tarih', capsules: 'Kapsül', habits: 'Alışkanlık', lessons: 'Ders', breaks: 'Ara', spends: 'Harcama', wants: 'Etiket', flights: 'Uçuş', shows: 'Dizi', quotes: 'Söz', wheels: 'Soru', shortcuts: 'Kısayol', photos: 'Fotoğraf', tahta: 'Fotoğraf', devices: 'Kart', errands: 'İş', waits: 'Gün' };
/** "İş silindi"; art arda silinenler sayılır: "3 iş silindi". Yarına geçen tek iş adıyla söylenir */
export function lostText(undo: Undo): string {
  let n = 0;
  for (let u: Undo | null = undo; u?.list === undo.list && u.moved === undo.moved; u = u.before) n += u.gone.length;
  if (undo.moved) return n > 1 ? `${n} iş yarına geçti` : `Yarına geçti: ${(undo.gone[0].item as Todo).text}`;
  return `${n > 1 ? `${n} ${LOST[undo.list].toLocaleLowerCase('tr')}` : LOST[undo.list]} silindi`;
}
/** Geri alma satırı duruyor mu; süresi dolunca kendiliğinden haber verir */
function useUndo() {
  const undo = usePick(x => x.undo);
  const [, look] = useState(0);
  // İleride kalan damga yanlış saatten kalmadır: satır günlerce durmasın
  const left = undo && undo.when <= Date.now() + 2000 ? undo.when + UNDO_MS - Date.now() : 0;
  useEffect(() => {
    if (!(left > 0)) return;
    const timer = setTimeout(() => look(x => x + 1), left + 50);
    return () => clearTimeout(timer);
  }, [undo]);
  return left > 0 ? undo : null;
}
/**
 * Kaydırılan listenin sonuna konur: geri alma satırı dururken son satır onun altından çıkarılabilsin. İlk silmeyle gelir, satır gidince kalkmaz:
 * kalksa sonuna inilmiş sayfa parmağın altında kayar, sonraki × komşu satıra değerdi. Sayfadan çıkınca kalkar
 */
export function UndoRoom() {
  const undo = !!useUndo();
  const here = useIsFocused();
  const [kept, keep] = useState(false);
  useEffect(() => keep(old => here && (old || undo)), [here, undo]);
  return undo || kept ? <View style={{ height: 64 }} /> : null;
}
/** Satırların altında en çok görünen boyun bu kadarı boş tutulur: alttaki boşluk ve geri alma satırının yeriyle birlikte yarısı */
const SPARE = 0.36;
/**
 * Satır silinince içerik kısalır; sonuna inilmiş sayfada ve alttan açılan kutuda kalanlar parmağın altından kayardı. Silindiği anki boy tutulur,
 * UndoRoom gibi sayfadan çıkınca kalkar. Çok silinince ekran boş kalmasın: yarısı boşaldıktan sonra sayfa satır satır iner.
 * seen: görünen yerin altı (içeriğin başından) ve boyu. hold kayan gövdenin içine (contentContainerStyle), onLayout içindekilerin sarıldığı görünüme verilir
 */
export function useHold(seen: () => [bottom: number, high: number]): { hold: ViewStyle; onLayout: (e: LayoutChangeEvent) => void } {
  const undo = useUndo();
  const here = useIsFocused();
  const [, draw] = useState(0);
  const { current: held } = useRef({ undo, to: 0, spare: 0, tall: 0 });
  if (!here) held.to = 0;
  else if (undo && undo !== held.undo) {
    const [bottom, high] = seen();
    [held.to, held.spare] = [bottom, high * SPARE];
  }
  held.undo = undo;
  return {
    hold: { minHeight: Math.min(held.to, held.tall + held.spare) },
    onLayout: e => {
      held.tall = e.nativeEvent.layout.height;
      if (held.to > held.tall + held.spare) draw(x => x + 1);
    },
  };
}
/** Silinenden ya da yarına geçenden sonra altta görünen geri alma satırı; birkaç saniye sonra kendiliğinden gider. low: altta sekme çubuğu yok. top: alttan açılan kutuda, kararan sayfanın üstünde durur; altta dursa son satırı örter, yer açılsa kutu yükselir, satırlar kayardı */
export function UndoBar({ onPress, low, top }: { onPress: () => void; low?: boolean; top?: boolean }) {
  const undo = useUndo();
  const edge = useSafeAreaInsets().top + 12;
  const bottom = useRoom() - (low ? BAR.high : 10);
  const place = top ? { top: edge } : { bottom };
  const [guard, setGuard] = useState(false);
  useEffect(() => {
    if (!undo) return;
    return () => setGuard(true);
  }, [!undo]);
  useEffect(() => {
    if (!guard) return;
    const timer = setTimeout(() => setGuard(false), GONE_MS);
    return () => clearTimeout(timer);
  }, [guard]);
  if (!undo) return guard ? <View style={[s.over, place, { height: 50 }]} /> : null;
  return (
    <View style={[s.over, place]}>
    <Item key={undo.when} style={s.undo}>
      <Text style={[s.undoText, { flex: 1 }]} numberOfLines={1} accessibilityLiveRegion="polite">
        {lostText(undo)}
      </Text>
      <Tap own="geri" onPress={() => hears(undo.when, Date.now()) && onPress()} accessibilityRole="button" hitSlop={12}>
        <Text style={[s.undoText, { color: C.accent, fontWeight: '700' }]}>Geri al</Text>
      </Tap>
    </Item>
    </View>
  );
}

/** Android gölgenin yarıçapını piksel sayar ve biraz daha geniş yayar */
const blur = (dp: number) => (Platform.OS === 'android' ? dp * PixelRatio.get() * 0.85 : dp);
const styles = (fontFamily?: string) => StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingBottom: 14 },
  title: { fontFamily, flex: 1, fontSize: 34, letterSpacing: -0.6, fontWeight: '700', color: C.ink },
  huge: { fontFamily, fontWeight: '700', color: C.ink },
  /** Göğün üstündeki yazı: arkasından güneş de bulut da geçse okunur */
  sky: { textShadowColor: C.low + 'B3', textShadowRadius: blur(3.8), textShadowOffset: { width: 0, height: 1 } },
  near: { textShadowColor: C.low + 'F2', textShadowRadius: blur(3), textShadowOffset: { width: 0, height: 1 } },
  halo: { textShadowColor: C.low, textShadowRadius: blur(8) },
  right: { flexDirection: 'row', gap: 10 },
  card: { backgroundImage: C.glass, boxShadow: C.edge, borderRadius: 24, padding: PAD },
  pill: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 22, paddingHorizontal: 18 },
  pillText: { fontFamily, fontSize: 15, fontWeight: '600' },
  over: { position: 'absolute', left: 16, right: 16 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, minHeight: 50, borderRadius: 25, backgroundColor: C.sheet, boxShadow: C.edge },
  undoText: { fontFamily, color: C.ink, fontSize: 15 },
  body: { fontFamily, fontSize: 16, lineHeight: 23, color: C.ink },
  soft: { fontFamily, fontSize: 14, lineHeight: 20, color: C.soft },
  strong: { fontFamily, fontSize: 16, fontWeight: '600', color: C.ink },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  h2: { fontFamily, fontSize: 20, fontWeight: '700', color: C.ink },
  field: { fontFamily, color: C.ink, fontSize: 16, backgroundColor: C.card, boxShadow: C.edge, borderRadius: 24, paddingHorizontal: 18, minHeight: 48 },
  error: { fontFamily, fontSize: 14, color: C.error },
});
export const s = styles();

// Aynı nesneler yerinde değişir: durum değişince yeniden çizilen her ekran yeni rengi ve yazıyı görür
onState(state => {
  const now = { theme: themeOf(state.theme), font: state.font, blur: CAN.blur && state.blur, wall: CAN.wall && state.wall };
  if (JSON.stringify(now) === JSON.stringify(look)) return;
  look = now;
  Object.assign(C, colors(now.theme), { blur: now.blur, wall: now.wall });
  Object.assign(s, styles(fontOf(state.font).family));
});
/** Sayfaların dışındakiler (düzenler, pencere) bununla yeniden çizilir: useLook orada hiç değişmez. Kayıt okunmadan boştur */
export const useWindowLook = () => usePick(() => (look.font ? look : null));

export const argb = (color: string) => processColor(color) as number;
/** Zeminin duvar kâğıdını örttüğü pay: bembeyaz kâğıtta da yazı okunur, koyusunda kâğıt belli olur */
const COVER = 0.72;
let shown = false;
/** Pencerenin zemini. Görünüm değişince ve Android ekranı yeniden kurunca çağrılır */
export function paintWindow() {
  const plain = () => SystemUI.setBackgroundColorAsync(C.low).catch(() => undefined);
  // Duvar kâğıdı hiç açılmadıysa pencereye bugünkü yoldan dokunulur
  if (C.wall || shown) Panom!.paperBehind!([C.top, C.mid, C.low].map(argb), C.wall ? COVER : 1).catch(plain);
  else plain();
  shown = C.wall;
}
