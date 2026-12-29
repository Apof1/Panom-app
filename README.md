<p align="right"><a href="README.md"><img src="docs/dil/tr-on.svg" height="34" alt="Türkçe"></a> <a href="README.en.md"><img src="docs/dil/en-off.svg" height="34" alt="English"></a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/kapak-dark.svg">
  <img src="docs/kapak-light.svg" alt="Panom. Kendi telefonum için yaptığım Android ana ekranı." width="100%">
</picture>

Kendi telefonum için yaptığım uygulama: 44 ana ekran widget'ı, bir günlük planlayıcı ve uyurken gününü rüyasında gören bir kedi.

| | |
|---|---|
| **Bugün** | "Yarın 3'te toplantı" diye yaz, gününü ve saatini kendisi anlasın |
| **Dersler** | Finalden kaç alman gerektiği, devamsızlık, tahta fotoğrafları |
| **Hava** | Parmakla ileri sarılan gökyüzü ve uçuşa uygun saatler |
| **İkimiz** | Uzaktaki arkadaşla çizim, not, şarkı ve ortak liste |
| **Pet** | Claude, kara kedi Piksel ve yak Ironing |

```mermaid
flowchart LR
    U[Uygulama<br>React Native] --> C[Çizim<br>src/core] --> W[Ana ekran widget'ları]
    K[Kotlin modülü<br>müzik, pil, takvim, bildirim] --> U
    U <--> S[İkimiz sunucusu<br>Cloudflare Workers]
```

`Expo` `React Native` `Kotlin` `Cloudflare Workers`

<details>
<summary><b>Kod nerede</b></summary>
<br>

| Yer | Ne |
|---|---|
| `src/core/drawings.ts` | Hava ve not widget'larının çizimi |
| `src/core/panels.ts` | Öteki widget'ların çoğunun çizimi |
| `src/core/widgets.tsx` | Dokunma, yenileme, ana ekrana aktarma |
| `src/app` | Uygulama ekranları |
| `modules/panom-yerel` | Kotlin tarafı: müzik, pil, takvim, bildirim |
| `patches/` | Canlı saat ve dokunma alanı yamaları |

</details>

<details>
<summary><b>Kurulum ve denetim</b></summary>
<br>

1. `npm install`
2. **Firebase:** `google-services.example.json` dosyasını `google-services.json` adıyla kopyala, içini kendi Firebase projenden indirdiğinle değiştir (paket adı `com.panom.widgets`). Arkadaştan gelen haberin telefonu uyandırması için bir de Expo projesi gerekir: `npx eas-cli init`, sonra `npx eas-cli credentials` ile Firebase'in FCM anahtarı. Bunlarsız haber uygulama açılınca gelir.
3. **İkimiz'in sunucusu**, istersen: `sunucu/` klasöründe `npx wrangler d1 create panom`, çıkan kimliği `wrangler.jsonc` içine yaz, sonra `npx wrangler d1 migrations apply panom --remote` ve `npx wrangler deploy`. Yazdığı adres `.env` dosyasına girer, örneği `.env.example`.
4. `npx expo run:android` (Android Studio'nun SDK'sı ve JDK ister)

Denetim: `npm run tip`, `npm test` ve `npx expo export --platform android`. `npm run cizim` bütün widget'ları telefonsuz çizer.

</details>

<details>
<summary><b>Veriler ve haklar</b></summary>
<br>

| Ne | Kimden |
|---|---|
| Hava | [Open-Meteo](https://open-meteo.com/) ve [MET Norway](https://api.met.no/) (CC BY 4.0) |
| Tarihte bugün | [Vikipedi](https://tr.wikipedia.org/) (CC BY-SA), resimler Wikimedia Commons'tan |
| Uçaklar | [adsb.fi](https://adsb.fi/) (yalnız kişisel kullanım) ve [adsbdb](https://www.adsbdb.com/) |
| Uzay istasyonu, göktaşları | [CelesTrak](https://celestrak.org/) ve [IMO](https://www.imo.net/) |
| Kurlar, şarkının temposu | [Frankfurter](https://frankfurter.dev/), [ReccoBeats](https://reccobeats.com/) |
| Günün animesi | [AniList](https://anilist.co/) (yıl, bölüm, puan, kapak) |
| Yıldızlar, kıyılar, havalimanları | Yale Parlak Yıldız Kataloğu, Natural Earth, OurAirports |
| Simgeler | Material Design Icons (Apache 2.0), Spotify'ınki Simple Icons'tan |
| Yuvarlak ekranın açılış ayarları | Adafruit_GC9A01A (BSD, Adafruit Industries), `docs/adafruit-lisans.txt` |
| Widget kitaplığı | [react-native-android-widget](https://github.com/sAleksovski/react-native-android-widget) (MIT, © Stefan Aleksovski), yamaları `patches/` içinde |
| Başlangıç şablonu | Expo (MIT, © 650 Industries), `docs/expo-lisans.txt` |

Pet resimleri ve kartpostallar yapay zekâyla üretildi. Claude Anthropic'in, Spotify Spotify AB'nin markasıdır; Panom'un ikisiyle de bağı yok. Altın, ons fiyatından hesaplanır, kuyumcu fiyatı değildir. Uçuş havası izin ya da yasak bölge bilgisi içermez.

</details>
