import * as Location from 'expo-location';

import type { Place } from './store';
import { Told } from './weather';

/** Aynı yer sayılan uzaklık, derece: yaklaşık 4 km. İlçe içinde gezerken hava yeniden istenmez */
const NEAR = 0.04;

/** Telefonun şu anki yaklaşık yeri; eskisinden uzaklaşmadıysa null. ask: izin yoksa sorar. İzin ya da konum yoksa hata verir */
export async function locate(old: Place, ask: boolean): Promise<Place | null> {
  const { granted } = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
  if (!granted) throw new Told('Konum izni verilmedi. Yeri elle de seçebilirsin.');
  // Kendiliğinden bakarken "konumu aç" penceresi çıkmaz: pencere kapanınca uygulama yeniden öne gelir, yeniden bakar, Panom hiç kullanılamazdı
  if (!ask && !(await Location.hasServicesEnabledAsync())) throw new Told('Telefonun konumu kapalı.');
  const at = (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low, mayShowUserSettingsDialog: ask }));
  const [lat, lon] = [at.coords.latitude, at.coords.longitude].map(v => Math.round(v * 100) / 100);
  if (old.gps && Math.hypot(lat - old.lat, (lon - old.lon) * Math.cos((lat * Math.PI) / 180)) < NEAR) return null;
  const [found] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }).catch(() => []);
  return { name: found?.subregion ?? found?.district ?? found?.city ?? found?.region ?? 'Konumum', lat, lon, gps: true };
}
/** Konum izni daha hiç sorulmadı mı */
export const neverAsked = async () => (await Location.getForegroundPermissionsAsync()).status === 'undetermined';
/** Uygulama kapalıyken de konuma bakabilir mi */
export const canFollow = async () => (await Location.getBackgroundPermissionsAsync()).granted;
