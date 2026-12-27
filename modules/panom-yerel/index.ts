import { requireOptionalNativeModule } from 'expo';

export type Battery = { level: number; charging: boolean; heat: number };
export type Media = {
  /** Oynatıcının şarkıya verdiği kimlik; Spotify'da şarkının adresi */
  id?: string;
  title: string;
  artist: string;
  playing: boolean;
  app: string;
  art: string | null;
  /** Kapaktan çıkan dört yumuşak renk alanı, JPEG */
  flow?: string[];
  /** Şarkının boyu ve o anki yeri, milisaniye */
  length?: number;
  at?: number;
  /** Oynatıcının ek düğmeleri: beğen, karıştır gibi */
  extras?: { id: string; name: string }[];
  /** Bu şarkıya widget'tan kalp atıldı */
  liked?: boolean;
};
export type Event = { id: string; title: string; begin: number; end: number; allDay: boolean; color: string };
export type App = { id: string; name: string };
export type Calendar = { id: string; name: string; account: string };

export type Palette = { ink: string; soft: string; accent: string; top: string; mid: string; low: string; sun: string };

type Native = {
  /** Telefonun kendi renkleri; çoğunda duvar kâğıdından gelir, hazır bir renk seçilmişse hep o. Android 12'den eskide null */
  palette?(): Palette | null;
  /** Duvar kâğıdının kendi renkleri, en baskını önce, #RRGGBB, en çok üç; telefon o an söyleyemezse son bilinenler, hiç bilinmiyorsa boş. Her çağrı telefona sorar */
  wallpaper?(): string[];
  /**
   * Yerel sayfa, cam ve arkadaki duvar kâğıdı (Glass.kt) ile örgü pet (Pet.kt) gösterilebilir mi. Onunla çöken bir açılıştan sonra false'tur,
   * yeni bir güncelleme ya da APK bir kez daha dener (Trial.kt). tag: çalışan güncellemenin kimliği
   */
  glass?(tag: string): boolean;
  pets?(tag: string): boolean;
  /** Petin ana ekran için çizilmiş duruşları (Poz.kt): key'in count dosyası da duruyorsa adresleri, yoksa boş */
  poseFiles?(key: string, count: number): string[];
  /** Duruşları çizip dosyaya yazar: look PetView'ınki gibi (kutusu piksel), frames her duruş için live() ve limbs()'in yazdıkları, ardından nefes ve saçın gecikmesi. Olmazsa boş döner */
  drawPoses?(key: string, look: object, frames: number[][], tag: string): Promise<string[]>;
  /** Uygulamanın arkasında telefonun duvar kâğıdı. ground: zeminin yukarıdan aşağı üç rengi (ARGB), cover: kâğıdı ne kadar örttüğü; 1 ise kâğıt görünmez */
  paperBehind?(ground: number[], cover: number): Promise<void>;
  /** Gökyüzü duvar kâğıdı (Paper.kt). on: telefonda seçili. key: son resmin anahtarı, resim yoksa ''. width, height: resmin boyu, piksel */
  paper?(): { on: boolean; key: string; width: number; height: number };
  /** Yeni gök, çizimin boyu piksel. colors: göğün üç rengi, "#RRGGBB,…"; değişince onu giyen widget'lar yeniden boyanır, telefonun paleti değişmez. Resim hazır olunca biter */
  setPaper?(svg: string, key: string, colors: string): Promise<void>;
  /** Android'in bu duvar kâğıdı için onay sayfasını açar. false: telefon açtırmadı */
  choosePaper?(): boolean;
  battery(): Battery;
  hasMediaAccess(): boolean;
  openMediaAccess(): void;
  openAppInfo(): void;
  /** Telefon Panom'u arkada uyandırıyor mu. Xiaomi'de “Otomatik başlatma” kapalıysa false */
  mayStart?(): boolean;
  /** O iznin sayfası. mayStart false değilse o sayfa telefonda olmayabilir */
  openAutostart(): void;
  media(): Media | null;
  /** Panom'un kendi yazdıkları gelmez. İzin yoksa null */
  events(from: number, to: number): Promise<Event[] | null>;
  /** Yazılabilen takvimler, ilk sıradaki Google hesabının ana takvimi. İzin yoksa null */
  calendars?(): Promise<Calendar[] | null>;
  /** id: değiştirilecek kayıt; yoksa ya da silinmişse yenisi yazılır. rule: tekrar kuralı (RRULE). Kaydın kimliğini verir */
  saveEvent?(id: string | null, calendar: string, title: string, begin: number, allDay: boolean, rule: string | null): Promise<string>;
  dropEvent?(id: string): Promise<void>;
  apps(): Promise<App[]>;
  appIcon(id: string): Promise<string | null>;
  shrinkPhoto(uri: string, max: number): Promise<string>;
  /** Ortadaki kare, side piksel, base64 JPEG */
  squarePhoto(uri: string, side: number): Promise<string>;
  /** İnternetteki resim, en çok max piksel, base64 JPEG; gelmezse ya da okunamazsa null */
  fetchPicture(url: string, max: number): Promise<string | null>;
  /** Ev ağındaki karta tek soru (Card.kt); body varsa POST. text: cevabı. why: cevap yoksa nedeni (WHY, devre.ts), varsa '' */
  askCard?(host: string, port: number, path: string, body: string | null): Promise<{ text: string; why: string }>;
  /** Yazıyı panoya koyar */
  copy?(text: string): void;
  /** Uyuyan oynatıcıyı uyandırır */
  wakePlayer(app: string): void;
  /** at: 0 iptal eder */
  refreshLater(widget: string, at: number, exact: boolean): void;
  /** { id, at, title, body, uri? } listesi, JSON. Eskisinin yerine geçer */
  setReminders(json: string): Promise<void>;
  /** Telefonun çalar saatinin çalacağı ilk an, hangi uygulama kurmuş olursa olsun; kurulu değilse null */
  nextAlarm?(): number | null;
  /** Saat uygulamasına, o saate ilk gelişte bir kez çalacak alarm kurdurur. false: ekran ya da kuracak uygulama yok; true istendiğini söyler, kurulduğunu nextAlarm gösterir */
  setAlarm?(hour: number, minute: number, label: string): boolean;
  notify(title: string, body: string, uri: string): void;
  /** Widget'lardaki su çalkalanır, birkaç saniye telefonun eğimini izler */
  slosh?(): void;
  /** Az önce paylaş menüsünden Panom seçildi mi; bir kez söyler. Bir web sayfasının açtığı aynı adreste false */
  takeShared?(): boolean;
  /** Widget'ın ya da paylaş menüsünün istediği en son sayfanın adresi, bir kez (plugins/adres.js) */
  takeAddress?(): string | null;
  /** Pencerenin top ile bottom arasında (dp) ekranın kenarından başlayan sürükleme geri hareketi sayılmaz, o sürece gezinme çubuğu gizlenir. İkisi de 0: eski hâli */
  holdEdges?(top: number, bottom: number): void;
  /** Parmağın altında küçük titreşim: seçim, onay, uyarı. İzin istemez, telefonun dokunma ayarı kapalıysa susar */
  tick?(kind: 'sec' | 'onay' | 'uyari' | 'tut' | 'yakala'): void;
  /** Telefon açılalı beri atılan adım. İzin ya da sayaç yoksa, bir de Android arkadaki uygulamaya vermezse null */
  steps?(): Promise<number | null>;
  /** Widget'ın dönen resmini from açısından to açısına yavaşlayarak çevirir; durunca biter */
  turn(widget: string, from: number, to: number, ms: number): Promise<void>;
};

/** Eski APK'da null olur: ekran kodu yeni gelse bile uygulama çökmez */
export default requireOptionalNativeModule<Native>('Panom');
