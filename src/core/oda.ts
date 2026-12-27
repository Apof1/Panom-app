import type { Kind } from './character';
import { ART } from './pet-art';
import { sunTimes } from './sky';
import type { Pet, State } from './store';
import { tripOf } from './trips';

/** Her geziden odaya gelen eşya; resmi esya_ + gezinin kimliği (araclar/esya.mjs). floor: rafa değil yere konur */
export const THINGS: Record<string, { name: string; /** Petin arada söylediği */ say: string; floor?: true }> = {
  claude_kale: { name: 'Simitli güvercin', say: 'Güvercinin simidine göz koymuyorum. Bakıyorum sadece.' },
  claude_kutuphane: { name: 'Ekose lamba', say: 'Ekose lambayı yaktım, bir bölüm daha okuyacağım.' },
  claude_topuz: { name: 'Kurdeleli kitaplar', say: 'Kitapların kurdelesini çözmeye kıyamıyorum.' },
  claude_kis: { name: 'Kar küresi', say: 'Kar küresini salladım, içeride kar yağdı.' },
  claude_yaz: { name: 'Badem sepeti', say: 'Badem sepeti hâlâ dolu. Şüpheli değil mi?' },
  claude_sorf: { name: 'Kürek tahtası', say: 'Kürek tahtası duvarda, aklım denizde.', floor: true },
  claude_maden: { name: 'Elmas parçaları', say: 'Elmasları saydım, yine aynı çıktı.' },
  claude_cadi: { name: 'Kabak fener', say: 'Kabak fener bana göz kırptı sanki.', floor: true },
  claude_teras: { name: 'Işıklı şehir', say: 'Küçük şehrimin ışıklarını yaktım.' },
  claude_siber: { name: 'Atari', say: 'Atarideki rekoruma üç can kaldı.', floor: true },
  claude_pijama: { name: 'Vantilatör', say: 'Vantilatöre “aaa” dedim, sesim robot oldu.', floor: true },
  claude_uzay: { name: 'Uydu maketi', say: 'Uydu maketinin tozunu aldım, yörüngede.' },
  claude_kimono: { name: 'Akçaağaç bonsai', say: 'Bonsaiden bir yaprak düştü, saklıyorum.' },
  kedi_kale: { name: 'Taç yastığı', say: 'Taç yastığında yatan kraldır.' },
  kedi_kitaplik: { name: 'Gök saati', say: 'Gök saati yemek vaktini gösteriyor. Hep.' },
  kedi_tekne: { name: 'Balık kasası', say: 'Kasadaki balıkları saymadım. Kokladım.', floor: true },
  kedi_kabak: { name: 'Yumak kazanı', say: 'Yumak kazanına dokunma, sırası var.', floor: true },
  kedi_uzay: { name: 'Düşmeyen bardak', say: 'Bu bardağı bir türlü düşüremedim.' },
  kedi_kar: { name: 'Çikolata kutusu', say: 'Çikolata kutusu boş. Kutu benim.' },
  yak_dag: { name: 'Zirve taşı', say: 'Zirve taşına bakınca nefesim açılıyor.' },
  yak_deniz: { name: 'Deniz simidi', say: 'Deniz simidi belimden geçmedi. Kolye oldu.', floor: true },
  yak_simit: { name: 'Simit tepsisi', say: 'Tepsideki susamlar benim.', floor: true },
  yak_kitaplik: { name: 'Isırık papirüs', say: 'Papirüsü ısırdım. Tarih tuzluymuş.' },
  yak_uzay: { name: 'Ay taşı', say: 'Ay taşını hafif sanmıştım. Değilmiş.' },
  yak_cicek: { name: 'Çıngırak', say: 'Çıngırağı çaldım, dağdan ses geldi.' },
};
/** Oda resminin en boy oranı */
const WIDE = 16 / 9;
/**
 * Eşyanın bastığı nokta, oda resminin 0-1'i; üç oda da aynı düzendedir. Geliş sırasına göre dolar:
 * ortaya yakın olanlar önce, çünkü kare widget'ta yalnızca onlar görünür.
 */
const [LOW, HIGH] = [0.538, 0.358];
const SHELF = [[0.31, LOW], [0.69, LOW], [0.31, HIGH], [0.69, HIGH], ...[0.207, 0.104].flatMap(x => [[x, LOW], [1 - x, LOW], [x, HIGH], [1 - x, HIGH]])];
const FLOOR = [[0.33, 0.93], [0.67, 0.93], [0.14, 0.92], [0.86, 0.92]];
/** Eşya resminin kenarı, oda yüksekliğinin katı; eşya karenin altına basar */
const [SMALL, BIG] = [0.15, 0.27];

export type Thing = { id: string; name: string; from: string };
/** Petin geziden getirdikleri, geliş sırasına göre */
export const thingsOf = (pet: Pick<Pet, 'kind' | 'album'>): Thing[] =>
  pet.album.flatMap(({ id }) => (id.startsWith(`${pet.kind}_`) && id in THINGS && `esya_${id}` in ART ? [{ id, name: THINGS[id].name, from: tripOf(id)?.to ?? '' }] : []));
export const thingCount = (kind: Kind) => Object.keys(THINGS).filter(id => id.startsWith(`${kind}_`)).length;
export const hasRoom = (kind: Kind) => `oda_${kind}` in ART;

export type Layer = { art: string; x: number; y: number; w: number; h: number };
/** Geniş widget odaya yakından bakar. zoom: oda widget'tan kaç kat yüksek; foot: odanın widget'ın altına gelen yeri; at: odanın ortası widget'ın neresinde */
export type Close = { zoom: number; foot: number; at: number; shelf: boolean };
/** Halının üstü, sağdaki alt raf ve pencerenin yarısı; basık yerde yalnız duvar ve zemin */
export const CLOSE = { raf: { zoom: 1.65, foot: 0.985, at: 0.26, shelf: true }, zemin: { zoom: 3.9, foot: 0.9, at: 0.155, shelf: false } };
/** w x h'lik yere sığdırılmış oda, içindekilerle: resim yeri doldurur, taşanı kesilir, zemin hep görünür. Güneş batınca akşam hâli */
export function roomOf(s: State, now: number, w: number, h: number, close?: Close): Layer[] {
  const { kind } = s.pet;
  const sun = sunTimes(now, s.place.lat, s.place.lon);
  const dark = !!sun && (now < sun.rise || now > sun.set);
  // Yakından bakarken de sağı boş kalmasın
  const H = close ? Math.max(close.zoom * h, (2 * (1 - close.at) * w) / WIDE) : Math.max(h, w / WIDE);
  const W = H * WIDE;
  const [x0, y0] = close ? [close.at * w - W / 2, h - close.foot * H] : [(w - W) / 2, h - H];
  const place = (list: Thing[], spots: number[][], side: number): Layer[] =>
    list.slice(0, spots.length).map(({ id }, i) => ({ art: `esya_${id}`, x: x0 + spots[i][0] * W - (side * H) / 2, y: y0 + (spots[i][1] - side) * H, w: side * H, h: side * H }));
  const things = thingsOf(s.pet);
  const [small, big] = [things.filter(t => !THINGS[t.id].floor), things.filter(t => THINGS[t.id].floor)];
  return [
    { art: dark && `oda_${kind}_gece` in ART ? `oda_${kind}_gece` : `oda_${kind}`, x: x0, y: y0, w: W, h: H },
    // Tek raf görünürken son gelenler ondadır
    ...(!close ? [...place(small, SHELF, SMALL), ...place(big, FLOOR, BIG)] : close.shelf ? [...place(small.slice(-3), [0.69, 0.793, 0.896].map(x => [x, LOW]), SMALL), ...place(big.slice(-1), [[0.37, 0.93]], BIG)] : []),
    // Görünmeyen eşya boşuna yüklenmesin
  ].filter((l, i) => !i || (l.x > -l.w * 0.5 && l.x < w - l.w * 0.5));
}

/** Odadaki eşyaların dokunma yerleri: parmağa yetecek kadar büyük, sahnenin içinde. id: gezinin kimliği, kartpostalı onunla açılır */
export const touchOf = (layers: Layer[], w: number, h: number): { id: string; x: number; y: number; w: number; h: number }[] =>
  layers.filter(l => l.art.startsWith('esya_')).map(l => {
    const side = Math.max(48, l.w);
    return { id: l.art.slice(5), x: Math.max(0, Math.min(w - side, l.x + (l.w - side) / 2)), y: Math.max(0, Math.min(h - side, l.y + l.h - side)), w: side, h: side };
  });
