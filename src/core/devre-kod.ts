import { KINDS, type Kind } from './character';
import { FACES } from './ekran';

/** Devre widget'ının ESP32'ye yüklenecek kodu; ayarındaki “Kodu kopyala” panoya koyar. ESP32 çekirdeği 3.3.12 ile derlendi: esp32, esp32s3, esp32c3 */
export const SKETCH = String.raw`// Panom kartı: ESP32, Arduino çekirdeği 3.x. Başka kitaplık gerekmez.
// A0'daki gerilimi Panom'un Devre widget'ında gösterir, widget'taki düğmeyle bir röleyi ya da ışığı açıp kapatır,
// arkadaşından bir şey gelince kartın üstündeki LED'i yakıp söndürür.
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>

const char *WIFI_ADI = "Wi-Fi adın";
const char *WIFI_SIFRESI = "Wi-Fi şifren";
const char *KART = "kart";  // Panom'a yazacağın adres: kart.local

// Hangi pin ne işe yarar:             ESP32     S3           C3
//   OLCUM  ölçülen gerilim, 0-3,3 V   36 (VP)   1            0
//   CIKIS  düğmenin rölesi, ışığı     4         4            4
//   LAMBA  haber gelince yanan LED    2, mavi   48, renkli   8, renkli
#ifndef LED_BUILTIN
#define LED_BUILTIN 2  // "ESP32 Dev Module" kendi LED'ini söylemez
#endif
const int OLCUM = A0;
const int CIKIS = 4;
const int LAMBA = LED_BUILTIN;

WebServer sunucu(80);
bool acik = false;
int kirpma = 0;  // LAMBA'nın kalan yanıp sönmesi: tekken yanar, çiftken söner
unsigned long sonKirpma = 0;

// Widget'ta görünen her şey bu satırdadır; yalnız deger şarttır.
// deger sayıysa son günü çizgi olur. seviye 0 ile 1 arasıysa zemin su gibi dolar. dugme yoksa düğme çıkmaz.
// En çok: ad 24, deger 12, birim 10, dugme 16 harf.
void anlat() {
  float volt = analogReadMilliVolts(OLCUM) / 1000.0;
  char satir[200];
  snprintf(satir, sizeof(satir),
           "{\"ad\":\"Masa\",\"deger\":%.2f,\"birim\":\"V\",\"seviye\":%.2f,\"dugme\":\"%s\"}",
           volt, volt / 3.3, acik ? "Söndür" : "Yak");
  sunucu.send(200, "application/json", satir);
}

// Düğmede ne yazıyorsa o gelir. Çıkışı tersine çevirme, yazılanı yap: istek iki kez gelse de sonuç aynı kalır.
// Aynı Wi-Fi'daki herkes basabilir: kapı kilidi, ısıtıcı gibi şeyler bağlama.
void dugmeyeBasildi() {
  acik = sunucu.arg("dugme") == "Yak";
  digitalWrite(CIKIS, acik);
  anlat();
}

// Panom'da açtıysan gelir: kalp, not, cizim, foto, sarki ya da kutu (açılmamış sürpriz)
void haberGeldi() {
  kirpma = sunucu.arg("ne") == "kalp" ? 12 : 6;
  sunucu.send(204);
}

void setup() {
  Serial.begin(115200);
  pinMode(CIKIS, OUTPUT);
  pinMode(LAMBA, OUTPUT);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_ADI, WIFI_SIFRESI);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
  }
  MDNS.begin(KART);
  Serial.println(WiFi.localIP());  // kart.local bulunmazsa Panom'a bunu yaz
  sunucu.on("/panom", HTTP_GET, anlat);
  sunucu.on("/panom/dugme", HTTP_POST, dugmeyeBasildi);
  sunucu.on("/panom/haber", HTTP_POST, haberGeldi);
  sunucu.begin();
}

void loop() {
  sunucu.handleClient();  // Buraya uzun delay() koyma: kart o sırada cevap veremez
  if (kirpma > 0 && millis() - sonKirpma > 400) {
    sonKirpma = millis();
    kirpma--;
    digitalWrite(LAMBA, kirpma % 2);
  }
}
`;

/** Yüzler C diline: renk, nokta sayısı (eksiyse aynadaki eşiyle), noktalar */
const shapes = (kind: Kind, part: 'back' | 'front' | 'smile' | 'sad') =>
  `const int ${kind.toUpperCase()}_${{ back: 'ARKA', front: 'ON', smile: 'GULEN', sad: 'UZGUN' }[part]}[] = {\n${FACES[kind][part].map(([c, at, pair]) => `  ${hex(c)}, ${pair ? '-' : ''}${at.split(' ').length / 2}, ${at.replaceAll(' ', ',')},`).join('\n')}\n  -1};`;
const hex = (c: string) => `0x${c.slice(1)}`;
const face = (kind: Kind) => {
  const { ground, title, time, eye: e, glasses: g } = FACES[kind];
  const part = (x: [string, number, number]) => `${hex(x[0])}, ${x[1]}, ${x[2]}`;
  const K = kind.toUpperCase();
  return `  {"${kind}", ${hex(ground)}, ${hex(title)}, ${hex(time)}, ${e.dx}, ${e.y}, ${part(e.white)}, ${part(e.iris)}, ${part(e.pupil)}, ${hex(e.lid)}, ${hex(e.lash)}, ${hex(e.shut)}, ${e.off}, ${g ? part(g) : '0, 0, 0'}, ${K}_ARKA, ${K}_ON, ${K}_GULEN, ${K}_UZGUN},`;
};

/** Ekranlı kartın kodu: ekransızın (SKETCH) yaptığına petin yüzünü ekler. Yüzler ekran.ts'ten gelir. Çekirdek 3.3.12 ve Adafruit GFX 2.0.0 ile derlendi: esp32, esp32s3, esp32c3 */
export const SCREEN_SKETCH = String.raw`// Panom kartı, ekranlı: ESP32, S3 ya da C3, Arduino çekirdeği 3.x ve kitaplık yöneticisinden "Adafruit GFX Library".
// Telefondaki petin yüzü masanda durur. Altında sıradaki dersin, odakta kalan dakikan yazar; arkadaşından bir şey gelince gözleri kalp olur, gece uyur.
// Telefon günü değiştikçe söyler. Saati ve sırayı kart kendisi yürütür: telefon evden çıksa da, elektrik gidip gelse de doğru gösterir.
// Ekransız kartın yaptığını da yapar: A0'daki gerilimi ölçer, widget'taki düğmeyle bir röleyi ya da ışığı açıp kapatır.
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <Adafruit_SPITFT.h>
#include <Fonts/FreeSansBold24pt7b.h>

const char *WIFI_ADI = "Wi-Fi adın";
const char *WIFI_SIFRESI = "Wi-Fi şifren";
const char *KART = "kart";    // Panom'a yazacağın adres: kart.local. İkinci kartına başka ad ver

const bool YUVARLAK = true;   // yuvarlak GC9A01; kare ST7789 ise false. İkisi de 240x240
const bool TERS = false;      // yüz baş aşağı duruyorsa true
const int HIZ = 40000000;     // görüntü karıncalanıyorsa 20000000
const int GECE = 25;          // uyurken arka ışık, 255 üzerinden
const char *SAAT_DILIMI = "<+03>-3";  // Türkiye

// Ekranın telleri: VCC -> 3V3, GND -> GND, gerisi aşağıda. SCL yerine SCK ya da CLK, SDA yerine DIN ya da MOSI yazabilir; CS'i, BLK'si olmayan ekranda o tel boş kalır.
// I2C'nin kendi pinleri boş kalır, sensör takılabilir. C3'ün pinleri hazır ESP32-2424S012 kartınınkidir, onda tel yoktur
#if CONFIG_IDF_TARGET_ESP32
const int E_SCL = 18, E_SDA = 23, E_RES = 26, E_DC = 27, E_CS = 5, E_BLK = 19;
#elif CONFIG_IDF_TARGET_ESP32S3
const int E_SCL = 12, E_SDA = 11, E_RES = 14, E_DC = 13, E_CS = 10, E_BLK = 18;
#else
const int E_SCL = 6, E_SDA = 7, E_RES = 1, E_DC = 2, E_CS = 10, E_BLK = 3;
#endif
const int OLCUM = A0;         // ölçülen gerilim, 0-3,3 V: ESP32'de 36 (VP), S3'te 1, C3'te 0
const int CIKIS = 4;          // düğmenin rölesi, ışığı

// ---- Ekran. Kitaplık SPI'ı ve yazı tipini verir, iki ekranın açılışı burada ----
// GC9A01'in açılış ayarları Adafruit_GC9A01A kitaplığından: komut, kaç bayt, baytlar
const uint8_t GC9A01[] = {
  0xEF, 0, 0xEB, 1, 0x14, 0xFE, 0, 0xEF, 0, 0xEB, 1, 0x14, 0x84, 1, 0x40, 0x85, 1, 0xFF, 0x86, 1, 0xFF, 0x87, 1, 0xFF, 0x88, 1, 0x0A,
  0x89, 1, 0x21, 0x8A, 1, 0x00, 0x8B, 1, 0x80, 0x8C, 1, 0x01, 0x8D, 1, 0x01, 0x8E, 1, 0xFF, 0x8F, 1, 0xFF, 0xB6, 2, 0x00, 0x00,
  0x90, 4, 0x08, 0x08, 0x08, 0x08, 0xBD, 1, 0x06, 0xBC, 1, 0x00, 0xFF, 3, 0x60, 0x01, 0x04, 0xC3, 1, 0x13, 0xC4, 1, 0x13, 0xC9, 1, 0x22,
  0xBE, 1, 0x11, 0xE1, 2, 0x10, 0x0E, 0xDF, 3, 0x21, 0x0C, 0x02, 0xF0, 6, 0x45, 0x09, 0x08, 0x08, 0x26, 0x2A, 0xF1, 6, 0x43, 0x70, 0x72, 0x36, 0x37, 0x6F,
  0xF2, 6, 0x45, 0x09, 0x08, 0x08, 0x26, 0x2A, 0xF3, 6, 0x43, 0x70, 0x72, 0x36, 0x37, 0x6F, 0xED, 2, 0x1B, 0x0B, 0xAE, 1, 0x77, 0xCD, 1, 0x63, 0xE8, 1, 0x34,
  0x62, 12, 0x18, 0x0D, 0x71, 0xED, 0x70, 0x70, 0x18, 0x0F, 0x71, 0xEF, 0x70, 0x70, 0x63, 12, 0x18, 0x11, 0x71, 0xF1, 0x70, 0x70, 0x18, 0x13, 0x71, 0xF3, 0x70, 0x70,
  0x64, 7, 0x28, 0x29, 0xF1, 0x01, 0xF1, 0x00, 0x07, 0x66, 10, 0x3C, 0x00, 0xCD, 0x67, 0x45, 0x45, 0x10, 0x00, 0x00, 0x00, 0x67, 10, 0x00, 0x3C, 0x00, 0x00, 0x00, 0x01, 0x54, 0x10, 0x32, 0x98,
  0x74, 7, 0x10, 0x85, 0x80, 0x00, 0x00, 0x4E, 0x00, 0x98, 2, 0x3E, 0x07, 0};
struct Ekran : Adafruit_SPITFT {
  Ekran() : Adafruit_SPITFT(240, 240, E_CS, E_DC, E_RES) {}
  void komut(uint8_t k, int bayt = -1) { uint8_t b = bayt; sendCommand(k, &b, bayt >= 0); }
  void begin(uint32_t hiz) override {
    SPI.begin(E_SCL, -1, E_SDA, -1);
    initSPI(hiz, YUVARLAK ? SPI_MODE0 : SPI_MODE3);  // CS'i olmayan ST7789'lar yalnız MODE3 ile çalışır
    komut(0x01);                                      // RES bağlı değilse de baştan başlasın
    delay(150);
    if (YUVARLAK) for (const uint8_t *a = GC9A01; *a; a += 2 + a[1]) sendCommand(a[0], a + 2, a[1]);
    komut(0x3A, 0x55);                                // renk başına 16 bit
    komut(0x36, YUVARLAK ? (TERS ? 0x88 : 0x48) : (TERS ? 0xC0 : 0x00));
    komut(0x21);                                      // IPS ekranda renkler böyle doğrudur; ters çıkarsa 0x20
    komut(0x11);
    delay(120);
  }
  void setAddrWindow(uint16_t x, uint16_t y, uint16_t w, uint16_t h) override {
    if (!YUVARLAK && TERS) y += 80;                   // ST7789'un belleği 320 satırdır, ters durunca görüneni alttadır
    writeCommand(0x2A); SPI_WRITE16(x); SPI_WRITE16(x + w - 1);
    writeCommand(0x2B); SPI_WRITE16(y); SPI_WRITE16(y + h - 1);
    writeCommand(0x2C);
  }
} ekran;

// ---- Çizim. Resim 20 satırlık şeritlerde hazırlanır, her noktaya yalnız son rengi gider: titremez, bellek de yetmezlik etmez ----
struct Harf { uint16_t kod; char harf, isaret; };  // Arduino işlevleri ilkinden önce bildirir: kullandıkları tür burada durmalı
uint16_t serit[240 * 20];
int sol, sag, ust, alt;               // hazırlanan şeridin yeri; sag ve alt içinde değil
int kx[320], ky[320], koseler = 0;    // boyanacak şeklin köşeleri, pikselin on altıda biri
int kisik = 256;                      // renklerin parlaklığı, 256 tam

uint16_t renk(int c) { return ((c >> 16) * kisik >> 11) << 11 | ((c >> 8 & 255) * kisik >> 10) << 5 | (c & 255) * kisik >> 11; }
/** b'yi a'nın üstüne koyar, k: 0-64 */
uint16_t karistir(uint32_t a, uint32_t b, int k) {
  return (((a & 0xF81F) * (64 - k) + (b & 0xF81F) * k) >> 6 & 0xF81F) | (((a & 0x07E0) * (64 - k) + (b & 0x07E0) * k) >> 6 & 0x07E0);
}
void kose(int x, int y) {
  if (koseler < 320) { kx[koseler] = x; ky[koseler++] = y; }
}
/** Köşelerin çevrelediği alanı kenarlarını yumuşatarak boyar */
void boya(uint16_t r) {
  int x0 = 1 << 20, x1 = -x0, y0 = x0, y1 = x1;
  for (int i = 0; i < koseler; i++) { x0 = min(x0, kx[i]); x1 = max(x1, kx[i]); y0 = min(y0, ky[i]); y1 = max(y1, ky[i]); }
  x0 = max(sol, x0 >> 4);
  x1 = min(sag, (x1 >> 4) + 1);
  for (int y = max(ust, y0 >> 4); y < min(alt, (y1 >> 4) + 1) && x0 < x1; y++) {
    static uint8_t kap[240];          // pikselin ne kadarı şeklin içinde, 0-64
    memset(kap + x0, 0, x1 - x0);
    static uint16_t kenar[320];       // bu satırdan geçen kenarlar
    int kenarlar = 0;
    for (int i = 0, j = koseler - 1; i < koseler; j = i++) if (max(ky[i], ky[j]) > y * 16 && min(ky[i], ky[j]) < y * 16 + 16 && ky[i] != ky[j]) kenar[kenarlar++] = i;
    for (int s = y * 16 + 2; s < y * 16 + 16; s += 4) {
      int kes[32], yon[32], n = 0;
      for (int e = 0; e < kenarlar && n < 32; e++) {
        int i = kenar[e], j = i ? i - 1 : koseler - 1;
        if ((ky[i] <= s) == (ky[j] <= s)) continue;
        int x = kx[j] + (s - ky[j]) * (kx[i] - kx[j]) / (ky[i] - ky[j]), k = n++;
        for (; k && kes[k - 1] > x; k--) { kes[k] = kes[k - 1]; yon[k] = yon[k - 1]; }
        kes[k] = x;
        yon[k] = ky[i] <= s ? 1 : -1;
      }
      for (int k = 0, ic = 0; k + 1 < n; k++) {
        if (!(ic += yon[k])) continue;
        int a = max(kes[k], x0 * 16), b = min(kes[k + 1], x1 * 16);
        for (int p = a >> 4; p * 16 < b; p++) kap[p] += min(b, p * 16 + 16) - max(a, p * 16);
      }
    }
    uint16_t *h = serit + (y - ust) * (sag - sol) - sol;
    for (int x = x0; x < x1; x++) if (kap[x]) h[x] = kap[x] == 64 ? r : karistir(h[x], r, kap[x]);
  }
  koseler = 0;
}
/** Elips yayı: a'dan b'ye, derece. 270 yukarısıdır. Sinüs bir kez hesaplanır: C3 kesirli sayıyı yavaş çarpar */
void yay(float x, float y, float rx, float ry, int a, int b) {
  static int sinus[450];
  if (!sinus[90]) for (int i = 0; i < 450; i++) sinus[i] = lroundf(sinf(i * DEG_TO_RAD) * 4096);
  int n = 2 + abs(b - a) / (rx > 60 ? 4 : 10), X = x * 16, Y = y * 16, RX = rx * 16, RY = ry * 16;
  for (int i = 0; i <= n; i++) {
    int d = (a + (b - a) * i / n) % 360;
    kose(X + (RX * sinus[d + 90] >> 12), Y + (RY * sinus[d] >> 12));
  }
}
void elips(float x, float y, float rx, float ry, int c) {
  if (y + ry < ust || y - ry > alt) return;
  yay(x, y, rx, ry, 0, 360);
  boya(renk(c));
}
void halka(float x, float y, float r, float w, int a, int b, int c) {
  yay(x, y, r, r, a, b);
  yay(x, y, r - w, r - w, b, a);
  boya(renk(c));
}
/** Yuvarlak köşeli şekil: çizgi noktaların ortalarından geçer, iki kez yazılan nokta köşedir. x0, y0, o: yeri ve boyu, on altıda bir */
void egri(const int *v, int n, int x0, int y0, int o, int yan, int c) {
  int tepe = 1 << 20, dip = -tepe;
  for (int i = 0; i < n; i++) { tepe = min(tepe, v[2 * i + 1]); dip = max(dip, v[2 * i + 1]); }
  if (y0 + dip * o < ust * 16 || y0 + tepe * o > alt * 16) return;
  for (int i = 0; i < n; i++) {
    const int *a = v + (i + n - 1) % n * 2, *b = v + i * 2, *d = v + (i + 1) % n * 2;
    bool duz = (a[0] == b[0] && a[1] == b[1]) || (b[0] == d[0] && b[1] == d[1]);
    for (int t = 0; t < (duz ? 1 : 6); t++) {
      int p = (6 - t) * (6 - t), q = 4 * t * (6 - t), s = t * t;
      kose(x0 + yan * o * ((a[0] + b[0]) * p + b[0] * q + (b[0] + d[0]) * s) / 72, y0 + o * ((a[1] + b[1]) * p + b[1] * q + (b[1] + d[1]) * s) / 72);
    }
  }
  boya(renk(c));
}
void sekiller(const int *v) {
  for (; *v >= 0; v += 2 + 2 * abs(v[1])) {
    egri(v + 2, abs(v[1]), 0, 0, 16, 1, v[0]);
    if (v[1] < 0) egri(v + 2, -v[1], 240 * 16, 0, 16, -1, v[0]);
  }
}

// ---- Yazı. Kitaplığın yazı tipinde Türkçe harf yoktur: harfin kendisi çizilir, işareti üstüne konur ----
const Harf TURKCE[] = {{0xE7, 'c', ','}, {0xC7, 'C', ','}, {0x15F, 's', ','}, {0x15E, 'S', ','}, {0x11F, 'g', 'u'}, {0x11E, 'G', 'u'}, {0xF6, 'o', ':'}, {0xD6, 'O', ':'},
                       {0xFC, 'u', ':'}, {0xDC, 'U', ':'}, {0x131, 'i', '-'}, {0x130, 'I', '.'}, {0xE2, 'a', '^'}, {0xEE, 'i', '^'}, {0xFB, 'u', '^'}};
const int CENGEL[] = {-2,0, -2,0, 2,0, 2,0, 1,4, 6,4, 6,11, -1,11, -5,9, -5,9, -4,7, 0,8, 2,8, 2,6, -3,6, -3,6};
const int SAPKA[] = {0,-9, 0,-9, 8,-1, 8,-1, 3,-1, 3,-1, 0,-4, 0,-4, -3,-1, -3,-1, -8,-1, -8,-1};
/** s'nin sıradaki harfi; bilinmeyen harf boşluktur */
Harf oku(const char *&s) {
  uint16_t k = (uint8_t)*s++;
  if (k >= 0xC0) k = (*s & 0xC0) == 0x80 ? (k & 0x1F) << 6 | (*s++ & 0x3F) : ' ';
  for (const Harf &h : TURKCE) if (h.kod == k) return h;
  return {k, k > 0x20 && k < 0x7F ? (char)k : ' ', 0};
}
const GFXglyph &sekli(char h) { return FreeSansBold24pt7bGlyphs[h - 0x20]; }
/** Yazının genişliği, büyük harfleri 34 piksel yüksekken */
int genis(const char *s) {
  int w = 0;
  while (*s) w += sekli(oku(s).harf).xAdvance;
  return w;
}
/** x: ortası, y: satırın altı, boy: büyük harfin yüksekliği */
void yaz(const char *s, int x, int y, int boy, int c) {
  if (y + boy / 2 < ust || y - boy * 3 / 2 > alt) return;
  uint16_t r = renk(c);
  int sola = x * 34 - genis(s) * boy / 2;   // piksel çarpı 34
  while (*s) {
    Harf h = oku(s);
    const GFXglyph &g = sekli(h.harf);
    int bas = h.isaret == '-' || (h.isaret == '^' && h.harf == 'i') ? 9 : 0;   // ı: i'nin noktasız hâli
    // Her piksele yazı tipinin on altı noktasından bakılır
    for (int py = max(ust, y + (g.yOffset * boy) / 34 - 1); py < min(alt, y + (g.yOffset + g.height) * boy / 34 + 2); py++)
      for (int px = max(sol, (sola + g.xOffset * boy) / 34 - 1); px < min(sag, (sola + (g.xOffset + g.width) * boy) / 34 + 2); px++) {
        int k = 0;
        for (int i = 0; i < 16; i++) {
          int u = ((px * 8 + i % 4 * 2 + 1) * 34 - sola * 8) / boy, v = ((py - y) * 8 + i / 4 * 2 + 1) * 34 / boy;
          u = (u >> 3) - g.xOffset;
          v = (v >> 3) - g.yOffset;
          int bit = v * g.width + u;
          if (u >= 0 && u < g.width && v >= bas && v < g.height && FreeSansBold24pt7bBitmaps[g.bitmapOffset + bit / 8] & (0x80 >> bit % 8)) k += 4;
        }
        uint16_t *p = serit + (py - ust) * (sag - sol) + px - sol;
        if (k) *p = karistir(*p, r, k);
      }
    // İşaretin yeri: harfin ortası; büyük harfte daha yukarıda
    float o = boy / 34.0, mx = sola / 34.0 + (g.xOffset + g.width / 2.0) * o, my = y - (g.height > 30 && h.harf != 'g' && h.harf != 'i' ? 37 : 28) * o;
    if (h.isaret == ':') for (int i = -1; i <= 1; i += 2) elips(mx + i * 6.5 * o, my - 3 * o, 3.6 * o, 3.6 * o, c);
    if (h.isaret == '.') elips(mx, my - 3 * o, 3.8 * o, 3.8 * o, c);
    if (h.isaret == 'u') halka(mx, my - 8 * o, 9 * o, 4.5 * o, 15, 165, c);
    if (h.isaret == ',') egri(CENGEL, 16, mx * 16, y * 16, boy * 16 / 34, 1, c);
    if (h.isaret == '^') egri(SAPKA, 12, mx * 16, my * 16, boy * 16 / 34, 1, c);
    sola += g.xAdvance * boy;
  }
}

// ---- Yüzler. Her satır bir şekil: renk, nokta sayısı (eksiyse aynadaki eşiyle), noktalar ----
${KINDS.map(k => (['back', 'front', 'smile', 'sad'] as const).map(p => shapes(k, p)).join('\n')).join('\n')}
struct Yuz {
  const char *ad;
  int zemin, ustYazi, altYazi;                    // renkler
  int ara, y;                                     // gözlerin ortadan uzaklığı, yüksekliği
  int ak, akx, aky, iris, irx, iry, bebek, bbx, bby, kapak, kirpik, kapali, kayx, kayy;
  int gozluk, gr, gw;
  const int *arka, *on, *gulen, *uzgun;
};
const Yuz YUZLER[] = {
${KINDS.map(face).join('\n')}
};
const int KALP[] = {0,-9, 0,-9, 6,-22, 25,-22, 26,-2, 14,12, 0,24, 0,24, -14,12, -26,-2, -25,-22, -6,-22};
const int KIRMIZI = 0xF0506B, SARI = 0xFFC23D;

// ---- Kartın bildiği gün ve o anki hâli ----
struct Is { time_t bas, son; String ad, yer; };
Is isler[8], odak;                    // sıradaki dersler ve işler; süren odak
int kac = 0, pet = 1, keyif = 0, yatis = 23, kalkis = 7;  // keyif: 1 neşeli, -1 aç ya da yorgun
bool gunGeldi = false;
String haber;                         // "Kalp geldi"
unsigned long haberBasi = 0;

enum { AYIK, GEC, ODAK, UYKU, KALPLI } hal = AYIK;
struct Satir { String s; int y, boy; } satirlar[3];
float bx = 0, by = 0, ac = 0, vuru = 1;  // bakışın yeri, kapağın açıklığı, kalbin büyüklüğü
unsigned long yaziBasi = 0, kirp = 0; // yazının değiştiği, gözün kırpılmaya başladığı an
long tut = 0;                         // gözün kapalı kaldığı süre
bool gulen = false;                   // gülerek kapanıyor
int dolan = 0;                        // odağın geçen payı, derece

void goz(int yan) {
  const Yuz &z = YUZLER[pet];
  float x = 120 + yan * z.ara, y = z.y;
  if (y + z.aky + 4 < ust || y - z.aky - 4 > alt) return;
  if (hal == KALPLI) return egri(KALP, 12, x * 16, y * 16, vuru * z.akx * 16 / 26, 1, KIRMIZI);
  // Bebek gözün dışına taşmaz
  float px = bx + (yan > 0 ? z.kayx : 0), py = by + (yan > 0 ? z.kayy : 0);
  float uzak = max(1.0f, hypotf(px / (z.akx - max(z.irx, z.bbx)), py / (z.aky - max(z.iry, z.bby))));
  px = x + px / uzak;
  py = y + py / uzak;
  elips(x, y, z.akx, z.aky, z.ak);
  if (z.irx) elips(px, py, z.irx, z.iry, z.iris);
  elips(px, py, z.bbx, z.bby, z.bebek);
  elips(px + z.bbx * 0.4, py - z.bby * 0.45, z.bbx * 0.36, z.bbx * 0.36, 0xFFFFFF);
  // İki kapak gözün biraz altında buluşur, gülerken biraz üstünde
  float bul = gulen ? 0.3 : -0.4, u = z.aky * (bul + (1 - bul) * ac), a = z.aky * (bul - (1.05 + bul) * ac), rx = z.akx + 1.5;
  for (int kat = 0; kat < 2; kat++) {
    float dis = kat ? -z.aky - 1.5 : z.aky + 1.5;
    yay(x, y, rx, dis, 180, 360);
    yay(x, y, rx, kat ? a : u, 360, 180);
    boya(renk(z.kapak));
  }
  yay(x, y, rx, u + 1.8, 180, 360);
  yay(x, y, rx, u - 2, 360, 180);
  boya(renk(ac < 0.1 ? z.kapali : z.kirpik));
}
void sahne() {
  const Yuz &z = YUZLER[pet];
  std::fill(serit, serit + (sag - sol) * (alt - ust), renk(z.zemin));
  sekiller(z.arka);
  if (hal != KALPLI) { goz(-1); goz(1); }
  sekiller(z.on);
  if (hal == KALPLI) { goz(-1); goz(1); }  // kalpler perçemin önünde
  sekiller(keyif < 0 ? z.uzgun : z.gulen);
  if (z.gr) for (int yan = -1; yan <= 1; yan += 2) halka(120 + yan * z.ara, z.y, z.gr, z.gw, 0, 360, z.gozluk);
  for (int i = 0; i < 3; i++) yaz(satirlar[i].s.c_str(), 120, satirlar[i].y + satirlar[i].boy, satirlar[i].boy, i < 2 ? z.ustYazi : z.altYazi);
  if (hal == ODAK) {
    halka(120, 120, 118, 8, 0, 360, 0x10181A);
    halka(120, 120, 118, 8, 270, 270 + dolan, SARI);
  }
}
void tazele(int x, int y, int w, int h) {
  sol = x;
  sag = x + w;
  for (ust = y; ust < y + h; ust = alt) {
    alt = min(ust + 20, y + h);
    sahne();
    ekran.startWrite();
    ekran.setAddrWindow(sol, ust, w, alt - ust);
    ekran.writePixels(serit, w * (alt - ust));
    ekran.endWrite();
  }
}

/** Üstü y'de duran yazının yuvarlağa sığan en büyük boyu */
int sigan(const String &s, int y, int boy) {
  int w = genis(s.c_str()), r = hal == ODAK ? 107 : 115;
  while (boy > 9 && sq(w * boy / 68) + sq(y + boy - 120) > r * r) boy--;
  return boy;
}
/** Petin göğsündeki yazı: ad ve altında saati. Sığmayan ad en dengeli yerinden ikiye bölünür. Değiştiyse true */
bool yerlestir(const String &ad, const String &saat) {
  static String eski;
  if (eski == ad + "\n" + saat) return false;
  eski = ad + "\n" + saat;
  int boy = sigan(ad, 178, 17), yer = -1, y = 201;
  if (boy < 14) for (int i = ad.indexOf(' '), en = 1 << 20; i > 0; i = ad.indexOf(' ', i + 1)) {
    int w = max(genis(ad.substring(0, i).c_str()), genis(ad.substring(i + 1).c_str()));
    if (w < en) { en = w; yer = i; }
  }
  satirlar[0] = {yer < 0 ? ad : ad.substring(0, yer), 178, boy};
  satirlar[1] = {yer < 0 ? String() : ad.substring(yer + 1), 194, 0};
  if (yer >= 0) {
    satirlar[0].y = 175;
    satirlar[0].boy = satirlar[1].boy = min(sigan(satirlar[0].s, 175, 13), sigan(satirlar[1].s, 194, 13));
    y = 212;
  }
  satirlar[2] = {saat, y, sigan(saat, y, 24)};
  return true;
}
String saatYaz(time_t t) {
  char b[6];
  tm s;
  localtime_r(&t, &s);
  strftime(b, sizeof(b), "%H:%M", &s);
  return b;
}

// ---- Telefonun söylediği gün: satırlar, içleri sekmeyle ayrılmış ----
//   kedi  1  23  7                             pet, keyfi, yattığı ve kalktığı saat
//   1798104600  1798107600  İzmir              odak: başı, sonu (1970'ten beri saniye), adı; odak yoksa 0 0
//   1798108200  1798114800  Lineer Cebir  A101 sıradaki ders ya da iş; en çok 8 satır
String soz(const String &s, int i) {
  int a = 0;
  while (i--) if (!(a = s.indexOf('\t', a) + 1)) return "";
  int b = s.indexOf('\t', a);
  return b < 0 ? s.substring(a) : s.substring(a, b);
}
void gunuOku(const String &g) {
  kac = 0;
  for (int n = 0, a = 0, b; a < (int)g.length() && kac < 8; n++, a = b + 1) {
    b = g.indexOf('\n', a);
    if (b < 0) b = g.length();
    String s = g.substring(a, b);
    if (!n) {
      for (int i = 0; i < 3; i++) if (soz(s, 0) == YUZLER[i].ad) pet = i;
      keyif = soz(s, 1).toInt();
      yatis = constrain(soz(s, 2).toInt(), 0, 23);
      kalkis = constrain(soz(s, 3).toInt(), 0, 23);
    } else {
      Is x = {(time_t)soz(s, 0).toInt(), (time_t)soz(s, 1).toInt(), soz(s, 2), soz(s, 3)};
      if (n == 1) odak = x; else isler[kac++] = x;
    }
  }
  gunGeldi = true;
}

/** O anda ne gösterilecek. Resmin tamamı değiştiyse true */
bool simdi() {
  time_t t = time(nullptr);
  tm s;
  localtime_r(&t, &s);
  bool saatli = t > 1700000000;       // saat daha öğrenilmediyse 1970'tedir
  bool gece = saatli && (yatis > kalkis ? s.tm_hour >= yatis || s.tm_hour < kalkis : s.tm_hour >= yatis && s.tm_hour < kalkis);
  auto onceki = hal;
  hal = haber.length() && millis() - haberBasi < 60000 ? KALPLI : saatli && odak.bas <= t && t < odak.son ? ODAK : gece ? UYKU : saatli && yatis && s.tm_hour == yatis - 1 ? GEC : AYIK;
  if (hal != KALPLI) haber = "";
  // Odak bitince ve kalpler gidince güler
  if (hal != onceki && (onceki == ODAK || onceki == KALPLI) && hal != KALPLI) { gulen = true; kirp = millis(); tut = 3000; }
  // Geceleri hem renkler hem arka ışık kısılır: her ekranın arka ışık ucu yoktur. Elektrik gece gelirse de odayı aydınlatmasın
  bool los = (gece || (!saatli && gunGeldi)) && hal != ODAK;
  static int eskiDolan = -1, eskiPet = -1, eskiKeyif = 0;
  dolan = hal == ODAK ? (int)(180LL * (t - odak.bas) / (odak.son - odak.bas)) * 2 : 0;
  bool degisti = hal != onceki || dolan != eskiDolan || pet != eskiPet || keyif != eskiKeyif || los != (kisik < 256);
  eskiDolan = dolan;
  eskiPet = pet;
  eskiKeyif = keyif;
  if (los != (kisik < 256)) analogWrite(E_BLK, los ? GECE : 255);
  kisik = los ? 112 : 256;

  String ad, saat;
  if (hal == KALPLI) { ad = "Arkadaşından"; saat = haber; }
  else if (!saatli || !gunGeldi) {
    bool var = WiFi.status() == WL_CONNECTED;
    ad = var ? String(KART) + ".local" : "Wi-Fi aranıyor";
    if (var) saat = WiFi.localIP().toString();
  } else if (hal == ODAK) { ad = odak.ad; saat = String((long)(odak.son - t + 59) / 60) + " dk"; }
  else {
    const char *GUNLER[] = {"Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"};
    if (hal != UYKU) ad = GUNLER[s.tm_wday];
    saat = saatYaz(t);
    // Süren varsa en son başlayanı, yoksa sıradaki
    int secilen = -1;
    for (int i = 0; i < kac && hal != UYKU; i++) if (isler[i].son > t && (secilen < 0 || isler[i].bas <= t)) secilen = i;
    if (secilen >= 0) {
      const Is &x = isler[secilen];
      tm o;
      localtime_r(&x.bas, &o);
      bool bugun = o.tm_yday == s.tm_yday;
      long kalan = x.bas - t;
      ad = x.ad;
      saat = kalan <= 0 ? String("Şimdi") : kalan < 3600 ? String((kalan + 59) / 60) + " dk" : (bugun ? "" : "Yarın ") + saatYaz(x.bas);
      if (bugun && x.yer.length()) saat += "  " + x.yer;
    }
  }
  if (yerlestir(ad, saat)) { degisti = true; yaziBasi = millis(); }
  return degisti;
}

// ---- Gözler: gezinir, ağır ağır kırpılır, yazı değişince ona bakar ----
void gozler() {
  static unsigned long bak = 0;
  static float hx = 0, hy = 0, taban = 0;
  static int eski[4];
  unsigned long t = millis();
  if (hal == UYKU || hal == KALPLI) hx = hy = 0;
  else if (t - yaziBasi < 2500) { hx = 0; hy = 9; }
  else if ((long)(t - bak) >= 0) {
    bool uzaga = random(3);
    hx = uzaga ? random(-9, 10) : 0;
    hy = hal == ODAK ? 5 : uzaga ? random(-5, 6) : 0;
    bak = t + random(1200, 5000);
  }
  bx += (hx - bx) * 0.35;
  by += (hy - by) * 0.35;
  taban += ((hal == UYKU ? 0 : hal == ODAK ? 0.6 : hal == GEC ? 0.5 : keyif < 0 ? 0.75 : 1) - taban) * 0.2;
  // Çeyrek saniyede kapanır, tut kadar kapalı kalır, çeyrek saniyede açılır
  long g = t - kirp;
  if (g > tut + 500) {
    kirp = t + random(2500, 7000);
    gulen = keyif > 0 && hal == AYIK && !random(3);
    tut = gulen ? 900 : 0;
    g = -1;
  }
  ac = taban * (g < 0 ? 1 : g < 250 ? 1 - g / 250.0 : g < 250 + tut ? 0 : min(1.0, (g - 250 - tut) / 250.0));
  vuru = 1 + 0.1 * sinf(t / 160.0);
  int yeni[4] = {(int)lroundf(bx * 8), (int)lroundf(by * 8), (int)lroundf(ac * 100), hal == KALPLI ? (int)lroundf(vuru * 100) : 0};
  if (!memcmp(yeni, eski, sizeof(eski))) return;
  memcpy(eski, yeni, sizeof(eski));
  const Yuz &z = YUZLER[pet];
  int en = z.ara + z.akx + 4;
  tazele(120 - en, z.y - z.aky - 4, 2 * en, 2 * z.aky + 8);
}

// ---- Kartın kapısı: Panom'un Devre widget'ı buradan sorar, buraya söyler. Aynı Wi-Fi'daki herkes de öyle: kapı kilidi, ısıtıcı bağlama ----
WebServer sunucu(80);
Preferences kalici;                   // elektrik gidince unutulmayan: son gün
bool acik = false;

// Panom günü yalnız "ekran":true diyene söyler; "gun":false, günü ya da saati bilmiyorum demektir, yeniden söyler
void anlat() {
  float volt = analogReadMilliVolts(OLCUM) / 1000.0;
  char satir[200];
  snprintf(satir, sizeof(satir), "{\"ad\":\"Masa\",\"deger\":%.2f,\"birim\":\"V\",\"seviye\":%.2f,\"dugme\":\"%s\",\"ekran\":true,\"gun\":%s}", volt, volt / 3.3, acik ? "Söndür" : "Yak", gunGeldi && time(nullptr) > 1700000000 ? "true" : "false");
  sunucu.send(200, "application/json", satir);
}
void dugmeyeBasildi() {
  acik = sunucu.arg("dugme") == "Yak";
  digitalWrite(CIKIS, acik);
  anlat();
}
void haberGeldi() {
  String ne = sunucu.arg("ne");
  haber = ne == "kalp" ? "Kalp geldi" : ne == "not" ? "Not geldi" : ne == "cizim" ? "Çizim geldi" : ne == "foto" ? "Fotoğraf geldi" : ne == "sarki" ? "Şarkı geldi" : "Kutu geldi";
  haberBasi = millis();
  sunucu.send(204);
}
void gunVerildi() {
  String g = sunucu.arg("gun");
  if (!g.length() || g.length() > 2000) return sunucu.send(400);
  // İnternet yoksa saati de telefondan öğrenir, şaşarsa telefona uyar
  time_t saat = sunucu.arg("saat").toInt();
  if (saat > 1700000000 && llabs((long long)(saat - time(nullptr))) > 60) {
    timeval v = {saat, 0};
    settimeofday(&v, nullptr);
  }
  gunuOku(g);
  kalici.putString("gun", g);
  anlat();
}

void setup() {
  pinMode(CIKIS, OUTPUT);
  pinMode(E_BLK, OUTPUT);             // ilk resim hazır olana kadar karanlık
  setenv("TZ", SAAT_DILIMI, 1);
  tzset();
  kalici.begin("panom");
  String g = kalici.getString("gun");
  if (g.length()) gunuOku(g);
  ekran.begin(HIZ);
  simdi();
  tazele(0, 0, 240, 240);
  ekran.komut(0x29);
  analogWrite(E_BLK, kisik < 256 ? GECE : 255);
  sunucu.on("/panom", HTTP_GET, anlat);
  sunucu.on("/panom/dugme", HTTP_POST, dugmeyeBasildi);
  sunucu.on("/panom/haber", HTTP_POST, haberGeldi);
  sunucu.on("/panom/ekran", HTTP_POST, gunVerildi);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_ADI, WIFI_SIFRESI);  // koparsa kendisi yeniden bağlanır; yüz o sırada da yaşar
}

void loop() {
  static bool bagli = false;
  static unsigned long son = 0;
  if (!bagli && WiFi.status() == WL_CONNECTED) {
    bagli = true;
    MDNS.begin(KART);
    sunucu.begin();
    configTzTime(SAAT_DILIMI, "pool.ntp.org");
  }
  if (bagli) sunucu.handleClient();
  delay(2);
  if (millis() - son < 40) return;
  son = millis();
  if (simdi()) tazele(0, 0, 240, 240);
  gozler();
}
`;
