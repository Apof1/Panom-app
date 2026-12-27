import { File, Paths } from 'expo-file-system';
import * as Linking from 'expo-linking';

import Panom from '../../modules/panom-yerel';
import { wrapText } from '../core/sar';

/** Sayfalar kurulu mu; kurulmadan gelen adres; açılışta okunan adres */
let ready = false;
let early = '';
let first = '';
/** En son istenen adres ve ne zaman istendiği */
export const lastAddress = { url: '', at: 0 };
/** Widget ya da bildirim az önce belli bir şey istedi (kamera, liste): o iş bölünmesin */
export const asked = () => Date.now() - lastAddress.at < 3000 && lastAddress.url.includes('?');

const plain = (v: string) => { try { return decodeURIComponent(v); } catch { return v; } };
/** APK'nın içindeki ve ana ekranda duran eski adresler. Plan artık Bugün'ün, mangala Oyna'nın içinde; İkimiz'i açan duvarı görür, sekme neresinde kalmış olursa olsun. Paylaşılan yazı sarılır (sar.ts) */
const toPage = (url: string) => url.replace(/^([^:]*:?\/+)plan$/, '$1?plan=1').replace(/^([^:]*:?\/+)mangala(?=\?|$)/, '$1oyun').replace(/^([^:]*:?\/+ikimiz)$/, '$1?duvar=1').replace(/([?&]metin=)([^&#]*)/, (_, name: string, v: string) => name + wrapText(plain(v)));

/**
 * Uygulama kendini yenileyince (tazele.ts) dönülecek sayfa, bir kez. Android o sırada ekranın ilk adresini yeniden verir:
 * widget'taki kameradan açılmış uygulama yenilenince kamera yeniden açılmasın. Boş yazı: yenilenemedi.
 */
const kept = () => new File(Paths.cache, 'sayfa.txt');
export const keepPage = (page: string) => kept().writeSync(page);
function keptPage(): string {
  try {
    const file = kept();
    if (!file.exists) return '';
    const page = file.textSync();
    file.delete();
    return page;
  } catch {
    return '';
  }
}

/** Android'in yazdığı adres, bir kez. Eski APK'da yalnızca expo-linking'in ilk gördüğü okunur */
const written = () => {
  const url = Panom?.takeAddress ? Panom.takeAddress() : Linking.getLinkingURL();
  Linking.clearInitialURL();
  return url;
};

/**
 * Widget'taki “+” uygulamanın hangi anına rastlarsa rastlasın istenen sayfa açılır:
 * - Yönlendirici ilk adresi yalnızca 150 ms bekler, uygulama o sırada widget çiziyorsa kaçar. Android'in yazdığı adres hemen okunur.
 *   Okunan silinir, yoksa sonra simgeden açılınca eski sayfa gelir.
 * - Kodu arkada uyanık duran uygulamada adres, ilk okumadan sonra ama sayfalar kurulmadan gelir; yönlendirici onu düşürür. Burada bekler, `mounted` verir.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  const url = written();
  const page = initial && keptPage();
  if (page) return toPage((first = `panom:/${page}`));
  Object.assign(lastAddress, { url: (initial && url) || path, at: Date.now() });
  if (initial) return toPage((first = url ?? path));
  if (ready) return toPage(path);
  if (path !== first) early = path;
  return null;
}

/** Kök sayfa kurulunca (true) ve sökülünce (false) çağrılır. Kurulunca, beklerken gelmiş adresin sayfasını verir */
export function mounted(on: boolean): string {
  const url = on ? early || written() : null;
  const opened = url === first;
  ready = on;
  early = first = '';
  return url && !opened ? toPage(url.replace(/^[^:]+:\/+/, '/')) : '';
}
