import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Linking } from 'react-native';

import Panom, { type Media } from '../../modules/panom-yerel';
import { fold } from './catalog';
import { SPOTIFY, trackOf } from './panels';
import { readImage, removeImage, saveImage } from './photos';
import { linkOf, type Song } from './sarki';
import { INITIAL, readState, update, type Playlist, type Spotify, within } from './store';
import { HOUR, send } from './weather';

/** Client ID'yi alır; Client Secret hiç kullanılmaz. Biçimi yanlışsa söyler */
export const setClient = (text: string) => {
  const client = text.trim();
  return setSpotify(/^[0-9a-f]{32}$/i.test(client) ? { client, note: '' } : { note: 'Client ID 32 harf ve rakamdan oluşur, yeniden kopyala' });
};
/** Spotify'da kayıtlı dönüş adresiyle harfi harfine aynı olmalı; şeması app.json'da */
export const RETURN = 'panom-spotify://giris';
const SCOPES = 'user-library-read user-library-modify playlist-read-private user-top-read user-read-playback-state user-modify-playback-state';

// ---- Jeton: telefonun şifreli kaydında durur, durum nesnesine ve ekrana hiç yazılmaz
type Token = { access: string; refresh: string; until: number };
const TOKEN = 'panom.spotify';
const PENDING = 'panom.spotify.giris';
/** Bağlantı bitti: 180 günü doldu ya da erişim Spotify'dan kaldırıldı */
class Ended extends Error {}
class Refused extends Error {
  constructor(readonly status: number) {
    super(`Spotify ${status}`);
  }
}
export const noteOf = (e: unknown): string =>
  e instanceof Ended ? 'Spotify bağlantısı bitti, yeniden bağlan' : e instanceof Refused && e.status === 403 ? 'Spotify izin vermedi. Premium hesabınla mı bağlandın?' : e instanceof Refused && e.status === 429 ? 'Spotify biraz beklememizi istiyor' : 'Spotify’a ulaşılamadı, internetine bak';

const query = (q: Record<string, string>) => Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
export const setSpotify = (part: Partial<Spotify>) => update(s => ({ ...s, spotify: { ...s.spotify, ...part } }));

let held: Token | null = null;
async function keep(form: Record<string, string>): Promise<string> {
  const { client } = (await readState()).spotify;
  const r = await send('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: query({ client_id: client, ...form }) });
  const d = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
  if (d.error === 'invalid_grant') throw new Ended();
  if (!r.ok || !d.access_token) throw new Refused(r.status);
  held = { access: d.access_token, refresh: d.refresh_token ?? form.refresh_token, until: Date.now() + (d.expires_in ?? 3600) * 1000 };
  await SecureStore.setItemAsync(TOKEN, JSON.stringify(held));
  return held.access;
}

let turning: Promise<string> | null = null;
/** Geçerli jeton. Aynı anda tek yenileme yapılır: yenileme jetonu bir kez kullanılınca eskisi ölür. */
async function access(force: boolean): Promise<string> {
  held ??= JSON.parse((await SecureStore.getItemAsync(TOKEN)) ?? 'null') as Token | null;
  if (!held) throw new Ended();
  if (!force && held.until - Date.now() > 60000) return held.access;
  turning ??= keep({ grant_type: 'refresh_token', refresh_token: held.refresh }).finally(() => {
    turning = null;
  });
  return turning;
}

async function api<T>(method: 'GET' | 'PUT' | 'DELETE', path: string, body?: object): Promise<T | null> {
  try {
    for (const again of [false, true]) {
      const r = await send(`https://api.spotify.com/v1${path}`, { method, headers: { Authorization: `Bearer ${await access(again)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
      if (r.status === 401) continue;
      if (!r.ok) throw new Refused(r.status);
      const text = await r.text();
      return text ? (JSON.parse(text) as T) : null;
    }
    throw new Ended();
  } catch (e) {
    // Ağ hatasında bağlantı durur; yalnızca gerçekten bittiyse kayıt silinir
    if (e instanceof Ended) await disconnect(noteOf(e));
    throw e;
  }
}

// ---- Giriş
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Spotify'ın kendi giriş sayfasını tarayıcıda açar; şifre Panom'a hiç gelmez */
export async function connect(): Promise<void> {
  const verifier = Array.from(Crypto.getRandomBytes(64), b => LETTERS[b % 64]).join('');
  const state = Crypto.randomUUID();
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 });
  await SecureStore.setItemAsync(PENDING, JSON.stringify({ verifier, state }));
  const { client } = (await setSpotify({ note: '' })).spotify;
  await Linking.openURL(`https://accounts.spotify.com/authorize?${query({ client_id: client, response_type: 'code', redirect_uri: RETURN, state, scope: SCOPES, code_challenge_method: 'S256', code_challenge: hash.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') })}`);
}
/** Tarayıcıdan dönüş. Bizim başlatmadığımız bir giriş kabul edilmez. */
export async function finish(q: { code?: string; state?: string; error?: string }): Promise<void> {
  const mine = JSON.parse((await SecureStore.getItemAsync(PENDING)) ?? 'null') as { verifier: string; state: string } | null;
  await SecureStore.deleteItemAsync(PENDING);
  if (q.error || !q.code || !mine || q.state !== mine.state) {
    await setSpotify({ note: q.error === 'access_denied' ? 'İzin vermedin, bağlanmadı' : 'Giriş tamamlanmadı, yeniden dene' });
    return;
  }
  await keep({ grant_type: 'authorization_code', code: q.code, redirect_uri: RETURN, code_verifier: mine.verifier });
  const me = await api<{ display_name?: string | null; id: string }>('GET', '/me');
  await setSpotify({ user: me?.display_name || me?.id || 'Spotify', note: '' });
  await refreshSpotify(true);
}
export async function disconnect(note = ''): Promise<void> {
  held = null;
  await SecureStore.deleteItemAsync(TOKEN);
  const { spotify } = await readState();
  await setSpotify({ ...INITIAL.spotify, client: spotify.client, note });
  await Promise.all(spotify.lists.map(x => removeImage(x.id)));
}

// ---- Listeler ve en çok dinlenenler
type Listed = { items?: ({ id: string; name: string; uri: string; images?: { url: string; width?: number | null }[] | null; items?: { total: number }; tracks?: { total: number } } | null)[] };
type Top = { items?: { uri: string; name: string; artists?: { name: string }[] }[] };
/** Widget'ta sayfa sayfa gezilen liste sayısı */
const LISTS = 24;
export async function refreshSpotify(force = false): Promise<void> {
  const old = (await readState()).spotify;
  if (!old.user || (!force && within(old.got, 6 * HOUR, Date.now()))) return;
  const [a, b] = await Promise.all([api<Listed>('GET', `/me/playlists?limit=${LISTS}`), api<Top>('GET', '/me/top/tracks?time_range=short_term&limit=20')]);
  const lists: Playlist[] = (a?.items ?? []).flatMap(x => (x ? [{ id: x.id, name: x.name, uri: x.uri, count: x.items?.total ?? x.tracks?.total ?? 0, image: middle(x.images) }] : []));
  const top = (b?.items ?? []).map(x => ({ uri: x.uri, title: x.name, artist: x.artists?.map(y => y.name).join(', ') ?? '' }));
  // Adlar hemen görünür, kapaklar arkadan gelir
  await setSpotify({ lists, top, got: Date.now(), note: '' });
  for (let i = 0; i < lists.length; i += 6) {
    await Promise.all(
      lists.slice(i, i + 6).map(async x => {
        if (!x.image || (await readImage(x.id, x.image))) return;
        const data = await Panom?.fetchPicture(x.image, 240).catch(() => null);
        if (data) await saveImage(x.id, x.image, data);
      }),
    );
  }
  await Promise.all(old.lists.filter(x => !lists.some(y => y.id === x.id)).map(x => removeImage(x.id)));
}

// ---- Tek şarkı
type Images = { url: string; width?: number | null }[] | null | undefined;
/** Büyükten küçüğe gelir: widget'a yeten orta boy, yoksa ilki */
const middle = (images: Images) => (images?.find(i => i.width && i.width >= 150 && i.width <= 400) ?? images?.[0])?.url ?? '';
/**
 * Şarkının adı, söyleyeni, kapağı. Hesap bağlı değilse Spotify'ın herkese açık sayfasından okunur, o söyleyeni vermez.
 * "album:" ile başlayan kimlik albümün ilk şarkısıdır (many: başka şarkısı da var); onu yalnızca bağlı hesap bulur.
 */
export async function trackInfo(id: string): Promise<Song & { cover: string | null; many?: boolean }> {
  type Track = { id: string; name: string; artists?: { name: string }[]; album?: { images?: Images } };
  type Album = { images?: Images; total_tracks?: number; tracks?: { items?: Track[] } };
  const album = /^album:(.+)/.exec(id)?.[1];
  const linked = !!(await readState()).spotify.user;
  const record = linked && album ? await api<Album>('GET', `/albums/${album}`).catch(() => null) : null;
  const first = record?.tracks?.items?.[0];
  if (album && !first) throw new Error('albüm');
  const mine = first ? { ...first, album: record! } : linked ? await api<Track>('GET', `/tracks/${id}`).catch(() => null) : null;
  let found = mine && { title: mine.name, artist: mine.artists?.map(x => x.name).join(', ') ?? '', image: middle(mine.album?.images) };
  if (!found) {
    const r = await send(`https://open.spotify.com/oembed?${query({ url: linkOf(id) })}`);
    if (!r.ok) throw new Refused(r.status);
    const d = (await r.json()) as { title?: string; thumbnail_url?: string };
    found = { title: d.title || 'Şarkı', artist: '', image: d.thumbnail_url ?? '' };
  }
  const { title, artist, image } = found;
  return { id: first?.id ?? id, title, artist, cover: image ? ((await Panom?.fetchPicture(image, 360).catch(() => null)) ?? null) : null, many: (record?.total_tracks ?? 1) > 1 };
}

// ---- Beğeni
let looked = { uri: '', at: 0 };
/** Çalan şarkı beğenilmiş mi, Spotify'a sorar. Kalbin görünüşü değişecekse true */
export async function syncHeart(m: Media | null | undefined): Promise<boolean> {
  const { spotify } = await readState();
  if (!spotify.user || m?.app !== SPOTIFY) return false;
  const uri = trackOf(m) ?? (await api<{ item?: { uri?: string } }>('GET', '/me/player/currently-playing'))?.item?.uri;
  if (!uri || !/^spotify:(track|episode):/.test(uri) || (looked.uri === uri && Date.now() - looked.at < 15000)) return false;
  looked = { uri, at: Date.now() };
  const liked = !!(await api<boolean[]>('GET', `/me/library/contains?${query({ uris: uri })}`))?.[0];
  if (spotify.song?.uri === uri && spotify.song.liked === liked) return false;
  await setSpotify({ song: { uri, liked } });
  return true;
}
/** Önce kalp değişir, Spotify kabul etmezse geri döner */
export async function like(uri: string, on: boolean): Promise<void> {
  looked = { uri, at: Date.now() };
  await setSpotify({ song: { uri, liked: on }, note: '' });
  try {
    await api(on ? 'PUT' : 'DELETE', `/me/library?${query({ uris: uri })}`);
  } catch (e) {
    await setSpotify({ song: { uri, liked: !on } });
    throw e;
  }
}

// ---- Çalma
type Device = { id: string | null; is_active: boolean; is_restricted: boolean; type: string };
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
let startedAt = 0;
/** Telefondaki Spotify'da çalar. Uykudaysa önce uyandırır; yine görünmezse false. opening: uygulama o sırada açılıyor, uyandırılmaz, yalnızca beklenir */
export async function play(uri: string, opening = false): Promise<boolean> {
  const { top } = (await readState()).spotify;
  const at = top.findIndex(t => t.uri === uri);
  const phone = async () => (await api<{ devices?: Device[] }>('GET', '/me/player/devices'))?.devices?.filter(d => d.id && !d.is_restricted && d.type.toLowerCase() === 'smartphone').sort((a, b) => Number(b.is_active) - Number(a.is_active))[0]?.id;
  let id = await phone();
  if (!id) {
    if (!opening) Panom?.wakePlayer(SPOTIFY);
    for (let i = 0; i < (opening ? 9 : 5) && !id; i++) {
      await wait(1000);
      id = await phone();
    }
  }
  if (!id) return false;
  // Şarkıya dokununca listenin kalanı arkasından gelir
  startedAt = Date.now();
  await api('PUT', `/me/player/play?${query({ device_id: id })}`, at < 0 ? (uri.startsWith('spotify:track:') ? { uris: [uri] } : { context_uri: uri }) : { uris: [...top.slice(at), ...top.slice(0, at)].map(t => t.uri) });
  return true;
}
/** Telefonda hangi liste çalıyor: kaset rafında o çıkık durur. Çalan bir şey yoksa Spotify'a sorulmaz. Rafın görünüşü değişecekse true */
export async function syncList(m: Media | null | undefined): Promise<boolean> {
  const { spotify: me } = await readState();
  // Dokunulan listeyi Spotify'ın kendisi birkaç saniye sonra öğrenir
  if (!me.user || me.busy || within(startedAt, 15000, Date.now())) return false;
  const player = m?.playing && m.app === SPOTIFY ? await api<{ is_playing?: boolean; item?: { uri?: string } | null; context?: { uri?: string } | null }>('GET', '/me/player') : null;
  const from = player?.is_playing ? player.context?.uri : undefined;
  // Ayın kaseti şarkı şarkı verilir, Spotify'da listesi yoktur
  const month = player?.is_playing && !from && me.top.some(x => x.uri === player.item?.uri);
  const on = month ? me.top[0].uri : (from && me.lists.find(x => from.endsWith(`:${x.id}`))?.uri) || '';
  if (on === (me.on ?? '')) return false;
  await setSpotify({ on });
  return true;
}
/** Türkçe harf, şapka, aksan ve büyük harf fark etmez */
const bare = (name: string) => fold(name.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
/** Biletteki sanatçıyı telefonda çalar. Adı Spotify'a yalnız burada, dokununca gider. Bulunanlardan hiçbiri o değilse bir şey çalmaz: dokunuş arama sayfasını zaten açtı */
export async function playArtist(who: string): Promise<void> {
  if (!(await readState()).spotify.user) return;
  const found = await api<{ artists?: { items?: ({ name: string; uri: string } | null)[] } }>('GET', `/search?${query({ q: who, type: 'artist', limit: '5' })}`);
  const list = (found?.artists?.items ?? []).flatMap(x => (x && bare(x.name) ? [{ uri: x.uri, name: ` ${bare(x.name)} ` }] : []));
  const name = ` ${bare(who)} `;
  const artist = list.find(x => x.name === name) ?? list.find(x => x.name.includes(name));
  if (artist) await play(artist.uri, true);
}
/** Odak başlayınca seçilen liste çalar, kaldığı yer belliyse oradan sürer. Molada yalnızca o liste çalıyorsa durur */
export async function focusMusic(uri: string, on: boolean): Promise<void> {
  const player = await api<{ is_playing?: boolean; context?: { uri?: string } | null }>('GET', '/me/player');
  const same = player?.context?.uri === uri;
  if (on === (same && !!player?.is_playing)) return;
  if (!on) return void (await api('PUT', '/me/player/pause'));
  if (same) await api('PUT', '/me/player/play');
  else await play(uri);
}
