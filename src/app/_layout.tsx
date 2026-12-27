import { Stack, router, usePathname, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { neverAsked } from '@/core/location';
import { refreshSpotify } from '@/core/spotify';
import { checkRelease } from '@/core/surum';
import { readState, useLoaded, usePick, type State } from '@/core/store';
import { PHONE, phoneTheme } from '@/core/themes';
import { listen } from '@/core/zil';
import { readDrafts } from '@/core/yarim';
import { change, checkMail, follow, later, refreshDaily, refreshRates, refreshWeather, settle, tendFocus, tendWalk, withSpotify } from '@/core/widgets';
import { C, paintWindow, useWindowLook } from '@/ui/kit';
import { LessonSheet } from '@/ui/ders-kagidi';
import { Asker } from '@/ui/sor';
import { FreshCode } from '@/ui/tazele';

import { mounted } from './+native-intent';

export const unstable_settings = { initialRouteName: '(tabs)' };

// Açılış resmi, kayıtlar okunup ilk sayfa çizilene kadar kalır: arada boş ya da beyaz ekran görünmez
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 320 });
// Kayıtlar sayfalar kurulurken okunur: önce boş sayfa çizilip atılmasın
readDrafts();
readState().catch(() => undefined);

let paper = '';
/** Duvar kâğıdı değiştiyse ona uyan tema hemen yenilenir, uygulamada da widget'larda da; arkada görünüyorsa zemin yenisine göre incelir */
async function tint(s: State) {
  const seen = paper;
  paper = JSON.stringify(phoneTheme());
  if (!seen || seen === paper) return;
  if (C.wall) paintWindow();
  if ([s.theme, ...Object.values(s.skins).map(x => x.theme)].includes(PHONE)) await change(x => ({ ...x }));
}

/** Uygulama her öne geldiğinde: kayıtlar okunur, konum ve hava tazelenir. Widget'lar açılışı bekletmez, sonra çizilir */
async function wake() {
  await tendFocus();
  const s = await settle();
  await tint(s).catch(() => undefined);
  later();
  // Karşılanana konumu pet sorar; geçene ve elle seçene telefon bir daha sormaz
  await (s.welcome ? follow() : neverAsked().then(follow)).catch(() => undefined);
  await Promise.allSettled([refreshWeather(), refreshRates(), refreshDaily(), checkRelease(), s.spotify.user && withSpotify(refreshSpotify), tendWalk().catch(() => undefined).then(async () => void (s.pair.stage !== 'yok' && (await checkMail()))), s.pair.stage !== 'yok' && listen()]);
}

/** Açılış: beklemiş adresin sayfası açılır, açılış resmi kalkar. Panom'u ilk kez açan önce karşılanır; widget'tan ya da davetten gelenin işi bölünmez, Bugün'e gelince karşılanır */
function Opening(): null {
  const loaded = useLoaded();
  const fresh = usePick(s => s.welcome === 'yeni');
  const greet = usePathname() === '/' && loaded && fresh;
  useEffect(() => {
    // Kayıt okunamasa da uygulama açılır. Karşılanacak olan önce Bugün'ü görmesin: resim karşılama sayfası belirene kadar durur
    const late = setTimeout(SplashScreen.hide, !loaded ? 4000 : greet ? 900 : fresh ? 350 : 0);
    return () => clearTimeout(late);
  }, [loaded, greet]);
  const sent = useRef(false);
  useEffect(() => {
    // Sayfalar kurulmadan gelen adres şimdi açılır
    const page = Platform.OS === 'android' ? mounted(true) : '';
    if (page) router.navigate(page as Href);
    sent.current = !!page;
    return () => void mounted(false);
  }, []);
  useEffect(() => {
    if (greet && !sent.current) router.navigate('/ilk');
    sent.current = false;
  }, [greet]);
  return null;
}

export default function Root() {
  const look = useWindowLook(); // renk değişince zemin de değişsin
  useEffect(() => {
    if (look) paintWindow();
  }, [look]);
  useEffect(() => {
    wake().catch(e => console.warn(e));
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') wake().catch(e => console.warn(e));
    });
    return () => sub.remove();
  }, []);
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <FreshCode />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.wall ? 'transparent' : C.low } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="ayar/[ad]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="raf/[ad]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="takim/[ad]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="tema" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ayarlar" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="yenilikler" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="oyun" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ucus" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="album" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="gun" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="masa" options={{ animation: 'fade', contentStyle: { backgroundColor: '#000000' } }} />
          <Stack.Screen name="giris" options={{ animation: 'fade' }} />
          <Stack.Screen name="ilk" options={{ animation: 'fade' }} />
          <Stack.Screen name="ekle" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
        <LessonSheet />
        <Asker />
        <Opening />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
