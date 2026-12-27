import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState, Keyboard } from 'react-native';

import { asked, keepPage } from '@/app/+native-intent';
import { whenFree } from '@/core/mesgul';
import { keepDrafts } from '@/core/yarim';
import { C } from './kit';

/** Bu kadar arkada kaldıysa yenilenir: kısa bir gidiş geliş bölünmesin */
const AWAY = 60000;
/** Bundan sık sorulmaz */
const LOOK = 10 * 60000;
const CALM = ['/', '/ikimiz', '/hava', '/pet', '/widgetlar', '/ayarlar', '/tema'];

let held = 0;
/** Yarım bir iş (çizim, yazı, açık kutu) dururken uygulama yenilenmesin. Elinde bir şey olan kendisi söyler: boş sayfa günlerce açık kalabilir */
export function useUnsaved(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    held++;
    return () => void held--;
  }, [on]);
}
/** Yarım bir iş ya da açık klavye var */
export const unfinished = (): boolean => held > 0 || Keyboard.isVisible();

/**
 * Uygulamanın yeni kodu kendiliğinden gelsin. expo-updates yalnızca süreç başlarken bakar; müzik dinleyicisi (MediaWatch) süreci günlerce
 * yaşattığı için "kapat, yeniden aç" yetmiyordu. Uygulama öne gelince aranır ve iner; bir dakikadan uzun arkada kaldıktan sonra yeniden
 * açılınca devreye girer. Arkadayken yenilenmez: expo-updates o sırada uygulamayı önde sayar, sayfalar boşuna çalışır.
 */
export function FreshCode(): null {
  const { isUpdatePending } = Updates.useUpdates();
  const path = usePathname();
  const now = useRef({ path, isUpdatePending });
  now.current = { path, isUpdatePending };
  useEffect(() => {
    const sub = AppState.addEventListener('change', x => x === 'background' && keepDrafts());
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!Updates.isEnabled) return;
    let [looked, left, renewing] = [0, 0, false];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const seek = async () => {
      if (now.current.isUpdatePending || (Date.now() >= looked && Date.now() - looked < LOOK)) return;
      looked = Date.now();
      if ((await Updates.checkForUpdateAsync()).isAvailable) await Updates.fetchUpdateAsync();
    };
    const renew = async () => {
      // Bir widget çizilirken yenilenince eski kodun saati durmaz: uygulama arkadayken de saniyede 120 kez uyanır (React Native, JavaTimerManager). Bitmiyorsa sonraki açılışa kalır
      // Belli bir iş için gelindiyse de (widget'tan Çiz): widget'lar beklenirken istenen boş sayfa elinden alınmasın
      if (renewing || asked()) return;
      renewing = true;
      const free = await whenFree();
      const page = now.current.path;
      if (!free || AppState.currentState !== 'active' || unfinished() || asked() || !CALM.includes(page)) return void (renewing = false);
      keepPage(page);
      keepDrafts();
      await Updates.reloadAsync({ reloadScreenOptions: { backgroundColor: C.low, spinner: { enabled: false } } }).catch(() => {
        renewing = false;
        keepPage('');
      });
    };
    // İnternet yoksa sonraki açılışta yeniden bakılır
    seek().catch(() => undefined);
    const sub = AppState.addEventListener('change', x => {
      clearTimeout(timer);
      if (x === 'background') left = Date.now();
      if (x !== 'active') return;
      seek().catch(() => undefined);
      if (now.current.isUpdatePending && left && Date.now() - left > AWAY) timer = setTimeout(() => renew().catch(() => undefined), 500);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return null;
}
