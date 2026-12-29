<p align="right"><a href="README.md"><img src="docs/dil/tr-off.svg" height="30" alt="Türkçe"></a> <a href="README.en.md"><img src="docs/dil/en-on.svg" height="30" alt="English"></a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/kapak-en-dark.svg">
  <img src="docs/kapak-en-light.svg" alt="Panom. The Android home screen I built for myself." width="100%">
</picture>

An app I made for my own phone: 44 home screen widgets, a daily planner and a cat that dreams about its day while it sleeps.

| | |
|---|---|
| **Today** | Type "meeting tomorrow at 3" and it works out the day and the time |
| **Classes** | The grade you need on the final, absences, photos of the board |
| **Weather** | A sky you scrub forward with a finger, and the hours fit for flying |
| **The two of us** | Drawings, notes, songs and a shared list with a friend far away |
| **Pet** | Claude, the black cat Piksel and the yak Ironing |

```mermaid
flowchart LR
    U[App<br>React Native] --> C[Drawing<br>src/core] --> W[Home screen widgets]
    K[Kotlin module<br>music, battery, calendar, notifications] --> U
    U <--> S[Shared server<br>Cloudflare Workers]
```

`Expo` `React Native` `Kotlin` `Cloudflare Workers`

<details>
<summary><b>Where the code is</b></summary>
<br>

| Where | What |
|---|---|
| `src/core/drawings.ts` | Drawing of the weather and note widgets |
| `src/core/panels.ts` | Drawing of most other widgets |
| `src/core/widgets.tsx` | Touch, refresh, pushing to the home screen |
| `src/app` | The app screens |
| `modules/panom-yerel` | The Kotlin side: music, battery, calendar, notifications |
| `patches/` | Patches for the live clock and touch areas |

</details>

<details>
<summary><b>Setup and checks</b></summary>
<br>

1. `npm install`
2. **Firebase:** copy `google-services.example.json` to `google-services.json` and replace its contents with the one from your own Firebase project (package name `com.panom.widgets`).
3. **The shared server**, if you want it: in `sunucu/` run `npx wrangler d1 create panom`, put the id it prints into `wrangler.jsonc`, then `npx wrangler d1 migrations apply panom --remote` and `npx wrangler deploy`.
4. `npx expo run:android` (needs the Android Studio SDK and a JDK)

Checks: `npm run tip`, `npm test` and `npx expo export --platform android`. `npm run cizim` draws every widget without a phone.

</details>

<details>
<summary><b>Data and credits</b></summary>
<br>

| What | From |
|---|---|
| Weather | [Open-Meteo](https://open-meteo.com/) and [MET Norway](https://api.met.no/) (CC BY 4.0) |
| On this day | [Wikipedia](https://tr.wikipedia.org/) (CC BY-SA), pictures from Wikimedia Commons |
| Aircraft | [adsb.fi](https://adsb.fi/) (personal use only) and [adsbdb](https://www.adsbdb.com/) |
| Space station, meteors | [CelesTrak](https://celestrak.org/) and [IMO](https://www.imo.net/) |
| Exchange rates, song tempo | [Frankfurter](https://frankfurter.dev/), [ReccoBeats](https://reccobeats.com/) |
| Anime of the day | [AniList](https://anilist.co/) (year, episodes, score, cover) |
| Stars, coastlines, airports | Yale Bright Star Catalogue, Natural Earth, OurAirports |
| Icons | Material Design Icons (Apache 2.0), Spotify's from Simple Icons |
| Round display start-up settings | Adafruit_GC9A01A (BSD, Adafruit Industries), `docs/adafruit-lisans.txt` |
| Widget library | [react-native-android-widget](https://github.com/sAleksovski/react-native-android-widget) (MIT, © Stefan Aleksovski), patches in `patches/` |
| Starter template | Expo (MIT, © 650 Industries), `docs/expo-lisans.txt` |

The pet pictures and postcards were made with AI. Claude is a trademark of Anthropic and Spotify of Spotify AB; Panom is not connected to either. Gold is calculated from the ounce price, it is not the jeweller's price. Flight weather carries no information on permits or no-fly zones.

</details>
