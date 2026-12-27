import { LOOKS } from './catalog';
import { bornOn } from './ogun';
import type { State } from './store';

/**
 * “Yenilikler” sayfası, en yenisi başta. Yeni bir şey çıkınca en üste bir satır eklenir; onarım yazılmaz, satır silinmez ve kimliği değişmez.
 * where: widget'ın adı ve görünümü ya da uygulamanın içindeki adres. pic: adresin resmi bir widget'ın çizimiyse o, yoksa resmi ui/yenilik.tsx içindedir.
 */
export type New = { id: string; day: string; name: string; line: string; where: string; pic?: string };
const n = (id: string, day: string, name: string, line: string, where: string, pic?: string): New => ({ id, day, name, line, where, pic });
export const NEWS: New[] = [
  n('yumurta', '2026-12-26', 'Yumurta', 'İkinizin: yılbaşı gecesi iki telefonda birden çatlar', 'IkimizWidget/Yuva'),
  n('ufukta', '2026-12-26', 'Ufukta ne var', 'Sınavın uzak tepede, her gün biraz yaklaşıyor', 'UfukWidget/Ufukta ne var'),
  n('isiklar', '2026-12-26', 'Yılbaşı ışıkları', 'Mevsim ağacı 6 Ocak’a kadar ışıl ışıl', 'AgacWidget/Gökyüzü'),
  n('ajanda', '2026-12-26', 'Ajanda', 'Panom’daki saatli işlerin ve sınavların da listede', 'AjandaWidget/Liste'),
  n('sayim', '2026-12-26', 'Geri sayım', 'Tek satır yaz: 14 Mart’ta doğum günü', 'GeriSayimWidget/Halka'),
  n('ruya', '2026-12-25', 'Petin rüyası', 'Uyurken rüyasında o gün yaptıklarını görüyor', '/pet'),
  n('dun', '2026-12-25', 'Dünün yaprağı', 'Sabah göğün önünde asılı, çek kopsun', '/'),
  n('yaprak', '2026-12-25', 'Yaprak', 'Koparmalı takvim, dokun arkasını çevir', 'TakvimWidget/Yaprak'),
  n('kutu', '2026-12-25', 'Tek cümle yeter', 'Yaz, gününü ve saatini kendisi anlasın', '/ekle?tur=is'),
  n('yedi-gok', '2026-12-25', 'Yedi gök', 'Haftanın her günü kendi göğüyle', 'SaatHavaWidget/Yedi gök'),
  n('serit', '2026-12-25', 'Günlerin göğü', 'Şeritte bir güne dokun, havası tepeye gelsin', '/'),
  n('bilet', '2026-12-25', 'Bilet', 'Sıradaki işin bir bilet, sınav gecesi uykunu sayar', 'AjandaWidget/Bilet'),
  n('raf', '2026-12-25', 'Kaset rafı', 'Listelerin kaset olup rafa dizildi', 'ListeWidget/Kaset rafı'),
  n('yalniz', '2026-12-25', 'Tek başına da', 'Çiçek, yürüyüş, sayaç ve liste arkadaşını beklemiyor', '/raf/ikimiz'),
  n('kuslar', '2026-12-25', 'Kuşlar', 'Bitirdiğin her iş dala konan bir kuş', 'AgacWidget/Kuşlar'),
  n('etiket', '2026-12-25', 'Etiket', 'İstediğin şeyi as, fiyatı kurla değişsin', 'KurWidget/Etiket'),
  n('cam', '2026-12-25', 'Camda hava', 'Dışarıda kar varsa widget’ların camı da karlanır', '/tema'),
  n('tahta', '2026-12-25', 'Tahta fotoğrafları', 'Derste çek, her biri kendi dersine gitsin', '/ayar/DersWidget'),
  n('kaset', '2026-12-25', 'Kaset', 'Şarkı ilerledikçe şeridi sarılır', 'MuzikWidget/Kaset'),
  n('kare', '2026-12-25', 'Kare kare', 'Her bölüm kapaktan bir kare açar', 'BolumWidget/Kare kare'),
  n('pil', '2026-12-25', 'Kaça kadar', 'Pil saat kaça kadar gider, hangi işe yetmez', 'PilWidget/Kaça kadar'),
  n('ucus', '2026-12-24', 'Odak uçuşu', 'Çalışacağın süre kadar uzağa bilet al', '/ucus', 'OdakWidget/Odak uçuşu'),
  n('masa', '2026-12-24', 'Masa saati', 'Şarjda yan yatır, büyük bir saat olsun', '/masa'),
  n('ogun', '2026-12-24', 'O gün', 'Yaşadığın bir gün, tek resimde', '/gun'),
  n('album', '2026-12-24', 'Uçak albümü', 'Üstünden geçen uçağa dokun, çıkartması yapışsın', '/album'),
  n('kagit', '2026-12-24', 'Gökyüzü duvar kâğıdı', 'Duvar kâğıdın dışarının o anki göğü olsun', '/tema'),
  n('mangala', '2026-12-24', 'Mangala', 'Petinle karşı karşıya', '/oyun', 'IkimizWidget/Mangala'),
  n('zirve', '2026-12-24', 'Zirve', 'Konu bitirdikçe pet tepeye yaklaşır', 'HedefWidget/Zirve'),
  n('bayrak', '2026-12-24', 'Zirve', 'Beklediğin gün tepede, pet ona tırmanıyor', 'GeriSayimWidget/Zirve'),
  n('yildizlar', '2026-12-24', 'Gerçek yıldızlar', 'Alışkanlığını yaptığın her gün bir yıldız yanar', 'YildizWidget/Gerçek yıldızlar'),
  n('renkler', '2026-12-24', 'Günlerin rengi', 'Günün nasıl geçtiyse noktası o renk', 'YilWidget/Günlerin rengi'),
  n('kadran', '2026-12-24', 'Gök kadranı', 'Bugünün göğü tek halkada', 'HalkaWidget/Gök kadranı'),
  n('afis', '2026-12-24', 'Afiş', 'Günün sözü, boydan boya', 'SozWidget/Afiş'),
  n('foto', '2026-12-24', 'Fotoğraf', 'Tarihte bugünden gerçek bir kare', 'GununWidget/Fotoğraf'),
  n('kartpostal', '2026-12-24', 'Kartpostal', 'Havaya ve saate uyan bir kart, petinden', 'SaatHavaWidget/Kartpostal'),
  n('manzara', '2026-12-24', 'Manzara', 'Saatin arkasında dışarının göğü', 'SaatHavaWidget/Manzara'),
  n('nokta', '2026-12-24', 'Nokta', 'Aynı gök, ışıklı noktalardan', 'SaatHavaWidget/Nokta'),
  n('parlak-su', '2026-12-24', 'Parlak su', 'Telefonu eğince çalkalanır', 'SuWidget/Parlak su'),
  n('dolan-pet', '2026-12-24', 'Dolan pet', 'Sen içtikçe cam pet dolar', 'SuWidget/Dolan pet'),
  n('corap', '2026-12-24', 'Üç çorap', 'Rüzgâr 10, 80 ve 120 metrede', 'UcusWidget/Üç çorap'),
  n('yaylar', '2026-12-24', 'Yaylar', 'Her uçuşun havada bir yay', 'DefterWidget/Yaylar'),
  n('piller', '2026-12-24', 'Piller', 'Drone pillerinden kaçı dolu, şimdi ne yapmalı', 'DefterWidget/Piller'),
  n('devre', '2026-12-24', 'Devre', 'Kendi ESP32’n ana ekranında', 'DevreWidget'),
  n('harcama', '2026-12-24', 'Harcama', 'İki dokunuşla yaz, ayın toplamını gör', 'HarcamaWidget'),
  n('oda', '2026-12-24', 'Petin odası', 'Gezilerden getirdikleri odasında durur', 'PetWidget/Odasında'),
  n('ders', '2026-12-24', 'Sıradaki ders', 'Hangi ders, hangi derslik, kaç dakika var', 'DersWidget'),
  n('ikimiz', '2026-12-23', 'İkimiz', 'Arkadaşına çiz, yaz, şarkı yolla', '/ikimiz'),
  n('liste', '2026-12-23', 'Çalma listelerim', 'Spotify listelerin, dokununca çalar', 'ListeWidget/Kapaklar'),
];

/** "TakvimWidget/Yaprak": widget ve görünümünün sırası. Adresse null */
export function widgetIn(where: string): { name: string; look?: number } | null {
  const [name, look] = where.split('/');
  return name ? { name, look: look ? LOOKS[name].indexOf(look) : undefined } : null;
}
/** Sayfa en son açıldığından beri gelenler. Panom'la ilk günden öncekiler yeni gelene haber değildir: arkadaşının listesi boş başlar */
export function unseen(s: State, now: number): number {
  const born = bornOn(s, now);
  // Bulunamayan kimlik, geri alınmış bir güncellemedendir: o zaman da haber yok
  return NEWS.slice(0, Math.max(0, NEWS.findIndex(x => x.id === s.news))).filter(x => x.day > born).length;
}
