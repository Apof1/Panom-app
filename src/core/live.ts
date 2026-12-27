import { Platform } from 'react-native';
import { getWidgetInfo } from 'react-native-android-widget';

import Panom from '../../modules/panom-yerel';
import { keepSeen } from './bilet-is';
import { monthSpan, type Live } from './panels';
import { lessonEvents, withLessons } from './ders';
import { animeOf } from './daily';
import { shownOf } from './ikimiz';
import { BOARD } from './mangala';
import { loadPhoto, loadSketch } from './resim';
import { readCover, readImage, readPhoto, readShots } from './photos';
import { dayKey, fromKey, type Item, type State } from './store';
import { themeOf } from './themes';
import { AHEAD } from './ufukta';
import { HOUR } from './weather';

const safe = async <T,>(job: () => T | Promise<T>): Promise<T | null> => {
  try {
    return await job();
  } catch {
    return null;
  }
};

/** Widget ana ekranda duruyor mu */
const placed = async (name: string) => !!(await safe(() => getWidgetInfo(name)))?.length;
const ANDROID = Platform.OS === 'android' ? Number(Platform.Version) : 0;
/** Oynayan zemin Android 12'den beri */
const FLOWS = { flows: ANDROID >= 31 };

/** Widget çizilirken telefondan okunması gerekenler */
export async function gather(name: string, s: State, now = Date.now()): Promise<Live> {
  /** Takvimin işleri ve dersler; dersler till'e kadar */
  const day = async (from: number, to: number, till = to) => withLessons(await safe(() => Panom?.events(from, to) ?? null), lessonEvents(s, from, till, themeOf(s.skins[name]?.theme ?? s.theme).accent));
  switch (name) {
    case 'SuWidget':
      return FLOWS;
    case 'PilWidget':
      return { battery: await safe(() => Panom?.battery() ?? null), ...(s.skins.PilWidget?.look === 5 ? { events: await day(now, now + 14 * HOUR) } : {}), ...FLOWS };
    case 'MuzikWidget':
      return { media: await safe(() => Panom?.media() ?? null), access: !!(await safe(() => Panom?.hasMediaAccess() ?? false)), ...FLOWS };
    case 'ListeWidget':
      return { covers: Object.fromEntries(await Promise.all(s.spotify.lists.map(async x => [x.id, await safe(() => readImage(x.id, x.image))]))) };
    case 'BolumWidget':
      return { shows: Object.fromEntries(await Promise.all(s.shows.map(async x => [x.id, x.cover ? await safe(() => readImage(`dizi${x.id}`, x.cover!)) : null]))) };
    case 'IkimizWidget': {
      if (s.skins.IkimizWidget?.look === BOARD) return {};
      const { last, wall } = shownOf(s, now);
      const drawings = [...(last ? [last] : []), ...wall].filter(x => x.what === 'cizim');
      const each = async <T,>(list: Item[], job: (id: string) => Promise<T>) => Object.fromEntries(await Promise.all(list.map(async x => [x.id, await safe(() => job(x.id))])));
      // Duvarda her kutuya fotoğraf yüklemek ağır gelir: yalnız görünen görünümünki
      const wanted = s.skins.IkimizWidget?.look === 1 ? wall : last ? [last] : [];
      return { pair: { sketches: await each(drawings, loadSketch), photos: await each(wanted.filter(x => x.what === 'foto' || x.what === 'sarki'), loadPhoto) } };
    }
    case 'GununWidget': {
      if (s.skins.GununWidget?.look === 6) return { shots: (await safe(readShots)) ?? {} };
      const anime = animeOf(s, now);
      return { cover: anime && (await safe(() => readCover(anime.id))) };
    }
    case 'UfukWidget':
    case 'PetWidget': {
      const from = fromKey(dayKey(now)).getTime();
      // “Ufukta ne var” iki haftaya bakar; dersler yarının sonuna kadar
      const ahead = name === 'UfukWidget' && s.skins.UfukWidget?.look === AHEAD ? { events: await day(from, now + 15 * 24 * HOUR, from + 48 * HOUR) } : {};
      if (name === 'UfukWidget' && !s.pet.visit) return ahead;
      return { ...ahead, battery: await safe(() => Panom?.battery() ?? null), media: await safe(() => Panom?.media() ?? null), hills: await placed('UfukWidget'), house: await placed('PetWidget') };
    }
    case 'HalkaWidget': {
      const from = fromKey(dayKey(now)).getTime();
      // Bugünün işi bitince yarının ilki yazılır
      return { events: await day(from, from + 48 * HOUR) };
    }
    case 'TakvimWidget': {
      // Yalnız “Ay” günleri noktalar.
      // shortcut: telefon bir soruşta ilk 40 işi verir (Agenda.kt), daha dolu ayın son günleri noktasız kalır; olursa sınırı APK'da artır
      if (s.skins.TakvimWidget?.look) return {};
      return { events: await safe(() => Panom?.events(...monthSpan(now, s.month)) ?? null) };
    }
    case 'SimdiWidget':
    case 'CumleWidget':
      return { events: await day(now, now + 48 * HOUR) };
    case 'AjandaWidget': {
      // Haftanın dersleri takvimin işlerini aşağı itmesin: yarının sonuna kadar
      // Günün başından: konulu hedefin takvimdeki sınavı bitince de bilinsin (ticketsOf)
      const from = fromKey(dayKey(now)).getTime();
      const events = await day(from, now + 14 * 24 * HOUR, from + 48 * HOUR);
      keepSeen(events);
      return { events, alarm: await safe(() => Panom?.nextAlarm?.() ?? null) };
    }
    case 'FotografWidget':
      return { photo: s.photos.length ? await safe(() => readPhoto(s.photos[s.photo % s.photos.length].id)) : null };
    case 'KisayolWidget': {
      const icons: Record<string, string | null> = {};
      await Promise.all(s.shortcuts.map(async x => x.kind === 'app' && (icons[x.id] = await safe(() => Panom?.appIcon(x.id) ?? null))));
      return { icons };
    }
    default:
      return {};
  }
}
