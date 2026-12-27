/** İkimiz'de gidip gelen şarkı. Haberin yazısında üç satır durur: Spotify kimliği, adı, söyleyeni. Kapağı fotoğraf gibi ayrı dosyadadır (resim.ts) */
export type Song = { id: string; title: string; artist: string };
const clean = (v: string) => v.replace(/\s+/g, ' ').trim().slice(0, 100);
export const songText = (x: Song) => [x.id, clean(x.title), clean(x.artist)].join('\n');
/** Biçimi bozuksa null: kimlik adrese, ad çizime girer */
export function songOf(text = ''): Song | null {
  const [id, title = '', artist = ''] = text.split('\n');
  return /^[A-Za-z0-9]{22}$/.test(id) && title ? { id, title: clean(title), artist: clean(artist) } : null;
}
/** Paylaşılan yazıdaki Spotify şarkısının kimliği, yoksa boş. Albüm sayfasından paylaşılan (tek şarkılık kayıt da orada durur) "album:" ile başlar */
export const trackIn = (text: string) => {
  const [, kind, id] = /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(track|album)[/:]([A-Za-z0-9]{22})/.exec(text) ?? [];
  return id ? (kind === 'album' ? `album:${id}` : id) : '';
};
export const linkOf = (id: string) => `https://open.spotify.com/track/${id}`;
