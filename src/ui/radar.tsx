import { memo, useEffect, useMemo, useRef, useState, type ComponentRef, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { meteorNight } from '@/core/goktasi';
import { catchPlane, slotOf } from '@/core/hangar';
import { GOLD, moonPath, shadowWord, sunPath, sunStep, type Path, type Step } from '@/core/gunyolu';
import { nextPass, type Sky } from '@/core/istasyon';
import { dayName } from '@/core/plan';
import { addTodo, dayKey, dropTodo, usePick } from '@/core/store';
import { n, polar } from '@/core/svg';
import { RANGE, air, around, findRoute, lookUp, tell, type Near } from '@/core/ucaklar';
import { FROM, HOUR, clockOf, clockTo, eighth, shortDate, type Hour } from '@/core/weather';
import { change, tendStation } from '@/core/widgets';
import { useCalm } from './fisek';
import { useNotify } from './form';
import { Shower } from './goktasi';
import { feel } from './dokun';
import { Catch } from './hangar';
import { One, Station, craft, trail } from './istasyon';
import { BAR, C, Card, Pill, RoundButton, s, useLook } from './kit';
import { Tap, useVisible } from './motion';
import { Letters, Listen, MID, Turning, rim, useSide, useTurn, type Turn } from './pusula';
import { ask as question } from './sor';
import { Svg } from './svg';

/** Kadranın ekrandaki eni ve boyu */
const SIZE = 164;
/** Kadranda 100 km bu kadar yer tutar, çentiklere değmez; çizimin birimiyle */
const EDGE = 51;
/** Uçaklar en çok bu sıklıkla yer değiştirir, ms */
const STEP = 4000;
/** Güneşin tutulduğu alanın kenarı: parmağa cömert */
const GRIP = 60;
/** Yüzünün baktığı yöne göre rüzgârın geldiği taraf */
const SIDES = ['Karşıdan', 'Sağ önden', 'Sağdan', 'Sağ arkadan', 'Arkadan', 'Sol arkadan', 'Soldan', 'Sol önden'];
/** Burnu yukarı bakan uçak, ortası 0,0 */
const PLANE = 'M0 -8.6C1 -8.6 1.4 -7 1.4 -5.6V-2.4L8.4 2.4V4.4L1.4 2.2L1.1 5.8L3.2 7.4V8.8L0 7.8L-3.2 8.8V7.4L-1.1 5.8L-1.4 2.2L-8.4 4.4V2.4L-1.4 -2.4V-5.6C-1.4 -7 -1 -8.6 0 -8.6Z';

const sheet = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 152 152">${body}</svg>`;
/** Ortada sen, halkalar 50 ve 100 km */
const rings = () => [EDGE / 2, EDGE].map(r => `<circle cx="${MID}" cy="${MID}" r="${r}" fill="none" stroke="${C.ink}" stroke-opacity="0.16"/>`).join('') + `<circle cx="${MID}" cy="${MID}" r="2.8" fill="${C.ink}"/>`;
/** Uçağın kadrandaki yeri, kuzey yukarıdayken */
const spot = (p: Near) => polar(MID, MID, (p.km / RANGE) * EDGE, p.dir);
const fleet = (list: Near[], chosen: string) =>
  // Seçilen en üstte
  [...list].sort((a, b) => Number(a.id === chosen) - Number(b.id === chosen)).map(p => {
    const [x, y] = spot(p);
    const on = p.id === chosen;
    return `<path transform="translate(${n(x)} ${n(y)}) rotate(${Math.round(p.track ?? 0)}) scale(${on ? 1 : 0.64})" d="${PLANE}" fill="${on ? C.sun : C.ink}" fill-opacity="${on ? 1 : 0.8}"/>`;
  }).join('');

/** Gökteki yerin kadrandaki karşılığı: ortası başucu, kenarı ufuk (istasyonun yoluyla aynı) */
const above = (v: { alt: number; az: number }) => polar(MID, MID, ((90 - Math.max(0, v.alt)) / 90) * EDGE, v.az);
const line = (points: Step[]) => `M${points.map(v => above(v).map(n).join(' ')).join('L')}`;
/** Güneşin o günkü yolu: dururken soluk bir çizgi, altın saatleri sarı */
function sunLine(day: Path): string {
  const gold: Step[][] = [];
  day.points.forEach((v, i) => {
    if (v.alt >= GOLD) return;
    if (i && day.points[i - 1].alt < GOLD) gold[gold.length - 1].push(v);
    else gold.push([v]);
  });
  return `<path d="${line(day.points)}" fill="none" stroke="${C.ink}" stroke-opacity="0.3" stroke-width="1.3" stroke-linecap="round"/>` + gold.filter(g => g.length > 1).map(g => `<path d="${line(g)}" fill="none" stroke="${C.sun}" stroke-opacity="0.85" stroke-width="2.2" stroke-linecap="round"/>`).join('');
}
/** Güneşin kendisi. moved: saat ileri alınmış, ışığın geldiği yön ortaya kadar çizilir. Gökte değilse yarınki doğuş yerinde içi boş durur */
function sunMark(v: Step, up: boolean, held: boolean, moved: boolean): string {
  const [x, y] = above(v).map(n);
  // Tutulabildiği iriliğinden ve çevresindeki yumuşak ışıktan belli olur: 16 ve 28 dp, tutulurken biraz daha
  const r = held ? 8.8 : 7.4;
  const halo = `<defs><radialGradient id="tutamak" cx="0.5" cy="0.5" r="0.5"><stop offset="0.3" stop-color="${C.sun}" stop-opacity="${held ? 0.6 : 0.45}"/><stop offset="1" stop-color="${C.sun}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${n(r * 1.75)}" fill="url(#tutamak)"/>`;
  if (!up) return `${halo}<circle cx="${x}" cy="${y}" r="${n(r - 1)}" fill="${C.low}" fill-opacity="0.5" stroke="${C.sun}" stroke-width="2"/>`;
  return (moved ? `<path d="M${x} ${y}L${MID} ${MID}" stroke="${C.sun}" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="0.1 4.2"/>` : '') + `${halo}<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sun}"/>`;
}
/** Gece ayın yolu, noktalı; ay gökteyse yerinde soluk bir yuvarlak (evresi çizilmez) */
function moonLine(points: Step[], at: number): string {
  const here = points.find(v => Math.abs(v.at - at) <= 10 * 60000);
  const [x, y] = here ? above(here).map(n) : [];
  return points.map(v => above(v)).map(([px, py]) => `<circle cx="${n(px)}" cy="${n(py)}" r="0.8" fill="${C.ink}" fill-opacity="0.3"/>`).join('') + (here ? `<circle cx="${x}" cy="${y}" r="3.6" fill="${C.ink}" fill-opacity="0.8"/>` : '');
}
/** Işığın nereden geldiği, yüksekliği, gölgenin boyu; yanında plana ekleme düğmesi */
function Light({ v, now, turn }: { v: Step; now: number; turn: Turn }) {
  const side = useSide(v.az, turn);
  const from = (side < 0 ? FROM[eighth(v.az)] : SIDES[side]).toLocaleLowerCase('tr');
  const near = dayName(dayKey(v.at), dayKey(now));
  const tight = useWindowDimensions().width < 370;
  return (
    <View accessibilityLiveRegion="polite">
      <One style={s.soft} text={`${near.includes(' ') ? shortDate(v.at) : near}${v.alt < GOLD ? ', altın saat' : ''}`} />
      <Text style={[s.huge, { fontSize: 32, lineHeight: 38, fontVariant: ['tabular-nums'] }]}>{clockOf(v.at)}</Text>
      {/* Dar ekranda yön kesilmez: kendi satırına iner, biraz küçülür */}
      <Text style={[s.strong, tight && { fontSize: 13, letterSpacing: -0.2 }]}>{tight ? `Işık\n${from}` : `Işık ${from}`}</Text>
      <Text style={s.soft}>{Math.max(0, Math.round(v.alt))}° yüksekte</Text>
      <Text style={s.soft}>{shadowWord(v.alt)}</Text>
    </View>
  );
}
/** Hava'nın saati ileri alması: göğü çekmekle güneşi tutmak aynı adımları kullanır. step: bir adımın süresi; most: en çok kaç adım */
export type Sweep = { step: number; most: () => number; start: () => void; to: (steps: number) => void; end: (wait?: number) => void };
/** Güneş bırakılınca saat bu kadar durur: plana eklemeye vakit kalsın */
const KEEP = 7000;
/** İlk ziyaretlerde güneşin kendi kayışı: kaç ziyaret, ne kadar ileri (12 derece), ne kadar sürer. Gidip gelmesi üçer yüz ms, arada ışığın sözü okunur */
const [NUDGES, AHEAD, NUDGE] = [3, 48 * 60000, 1800];

/** Kadran gerçekten ekranda mı: sayfa açıkken arada bakılır. Altta yüzen çubuğun arkası sayılmaz */
function useShown(box: RefObject<ComponentRef<typeof View> | null>): boolean {
  const visible = useVisible();
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!visible) return setShown(false);
    // Ölçü geç gelirse sayfadan çıkıldıktan sonra kadranı yeniden açmasın
    let on = true;
    const look = () => box.current?.measureInWindow((_x, y, _w, h) => on && setShown(y + h / 2 > 0 && y + h / 2 < height - BAR.high - BAR.lift));
    look();
    const timer = setInterval(look, 1000);
    return () => {
      on = false;
      clearInterval(timer);
    };
  }, [visible, height]);
  return shown;
}

/** Uçaklar açık ve kadran ekrandayken dört saniyede bir ilerler, vakti gelince yeniden sorulur */
function usePlanes(on: boolean, setNow: (at: number) => void) {
  const place = usePick(x => x.place);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const step = () => {
      const at = Date.now();
      setNow(at);
      // Boş kadran cevabı bekletmez, doluysa yenisi bir sonraki adımda görünür
      const bare = !around(air.planes, place, at).length;
      lookUp(place, at).then(() => live && bare && setNow(Date.now()));
    };
    step();
    const timer = setInterval(step, STEP);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [on, place]);
}
/** Uçaklar kapalıyken saat: istasyon geçerken dört saniyede bir, yoksa dakikada bir ilerler */
function useClock(on: boolean, sky: Sky, setNow: Dispatch<SetStateAction<number>>) {
  useEffect(() => {
    if (!on) return;
    const step = () => {
      const at = Date.now();
      // Biten geçiş bir adım daha sayılır ki yerine sıradaki gelsin
      const pass = nextPass(sky, at - STEP);
      setNow(old => ((pass && at >= pass.from) || Math.abs(at - old) >= 60000 ? at : old));
    };
    step();
    const timer = setInterval(step, STEP);
    return () => clearInterval(timer);
  }, [on, sky]);
}

/** Seçilen ya da en yakın uçak sözle. Yolu bilinmeyince satırı eksilir, altındakiler oynamasın diye yeri durur */
function Words({ plane, now, turn, children }: { plane: Near | undefined; now: number; turn: Turn; /** Yanında duran çıkartma */ children?: ReactNode }) {
  const side = useSide(plane?.dir ?? 0, turn);
  // Nereden nereye gittiği; olmadıysa dakikada bir yeniden denenir
  const [, look] = useState(0);
  const minute = Math.floor(now / 60000);
  useEffect(() => {
    let on = true;
    if (plane?.call) findRoute(plane.call).then(news => on && news && look(x => x + 1));
    return () => {
      on = false;
    };
  }, [plane?.call, minute]);
  const words = plane && tell(plane, side);
  return (
    <View style={{ minHeight: 120, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ flex: 1, gap: 2 }}>
      {words ? (
        <>
          <One style={s.h2} text={words.name} />
          {words.kind ? <One style={s.strong} text={words.kind} /> : null}
          {words.way ? <One style={[s.soft, { color: C.ink }]} text={words.way} /> : null}
          <One style={s.soft} text={words.where} />
          <One style={s.soft} text={words.high} />
        </>
      ) : (
        <>
          <Text style={s.soft}>Üstünden geçen</Text>
          <Text style={s.h2}>{air.trouble || (now - air.got < 60000 ? 'Gök boş' : 'Bakılıyor')}</Text>
        </>
      )}
    </View>
    {children}
    </View>
  );
}

/** Kadranın altındaki satır, çizgisiyle */
const Row = ({ children }: { children: ReactNode }) => (
  <View style={{ gap: 14 }}>
    <View style={{ height: 1, backgroundColor: C.ink, opacity: 0.09 }} />
    {children}
  </View>
);
/** Yaklaşık yer başka bir servise de gider: ne sorulacağı okunup “Göster” denene kadar hiçbir istek gitmez. Ayarlar'dan yine kapanır */
const offer = () => void question({ title: 'Üstünden geçen uçaklar', line: 'Yaklaşık yerin uçak servisine sorulur.', yes: 'Göster' }).then(ok => void (ok && change(x => ({ ...x, planes: true }), [])));

/** Hava'nın tek kadranı, telefonla döner: kenarında rüzgâr, içinde 100 km çevredeki uçaklar ve uzay istasyonunun geçeceği yol. Dokunulan uçak yazılır, yoksa en yakını */
export const Dial = memo(function Dial({ hour, at: when, steps = 0, sweep }: { hour?: Hour; /** Sayfanın gösterdiği an; saat ileri alınmışsa ilerisi */ at?: number; steps?: number; sweep?: Sweep }) {
  useLook();
  const turn = useTurn();
  const box = useRef<ComponentRef<typeof View>>(null);
  const shown = useShown(box);
  const on = usePick(x => x.planes);
  const [station, place] = [usePick(x => x.station), usePick(x => x.place)];
  const sky = useMemo(() => ({ station, place }), [station, place]);
  const [now, setNow] = useState(Date.now);
  usePlanes(on && shown, setNow);
  useClock(!on && shown, sky, setNow);
  useEffect(() => {
    if (shown) tendStation().catch(() => undefined);
  }, [shown]);
  const list = useMemo(() => around(air.planes, place, now), [place, now]);
  const [picked, setPicked] = useState('');
  const visible = useVisible();
  const [fresh, setFresh] = useState('');
  useEffect(() => {
    setPicked('');
    setFresh('');
  }, [visible]);
  const hangar = usePick(x => x.hangar);
  const caught = (p: Near) => hangar.some(x => slotOf(x.code) === slotOf(p.code));
  /** Dokunulan uçağın türü daha yoksa albüme yapışır */
  const grab = (p: Near) => {
    if (caught(p)) return;
    feel('yakala');
    setFresh(slotOf(p.code));
    change(catchPlane(p), []).catch(() => undefined);
  };
  const plane = on ? (list.find(p => p.id === picked) ?? list[0]) : undefined;
  const side = useSide(hour?.dir ?? 0, turn);
  const wind = hour?.wind == null ? undefined : (hour.dir ?? 0);
  const pass = nextPass(sky, now);
  const night = meteorNight(place, now);
  // Uçakların arasında yol ancak geçişe bir saat kala görünür
  const path = pass && (!on || pass.from - now < HOUR) ? pass : undefined;
  const full = on || !!path;
  const at = path && (now >= path.from ? now : path.top);
  const back = useMemo(() => sheet(rim(wind, full) + (full ? rings() : '') + (path ? trail(sky, path, EDGE) : '')), [wind, full, path, sky, C.accent, C.ink, C.sun]);
  const front = useMemo(() => (full ? sheet((on ? fleet(list, plane?.id ?? '') : '') + (at ? craft(sky, at, EDGE) : '')) : ''), [full, on, list, plane?.id, at, sky, C.ink, C.sun]);
  const from = FROM[eighth(hour?.dir ?? 0)];

  // Işık pusulası: güneşin yolu, tutulup gezdirilen güneş. Gün batmışsa yarının yolu, gece ayınki
  const light = when ?? now;
  const tick = Math.floor(light / 60000);
  const day = useMemo(() => sunPath(place, light), [place, tick]);
  const sun = useMemo(() => sunStep(place, light), [place, tick]);
  const up = !!day && light >= day.rise && light <= day.set;
  const [held, setHeld] = useState(false);
  /** Güneşe yalnız dokunuldu: ışığın sözü yine bir süre durur */
  const [tapped, setTapped] = useState(0);
  useEffect(() => {
    if (!tapped) return;
    const timer = setTimeout(() => setTapped(0), KEEP);
    return () => clearTimeout(timer);
  }, [tapped]);
  const moved = up && (held || !!tapped || steps > 0);
  // Ay ancak gök sakinken çizilir: uçakların ve istasyonun arasında kalabalık eder
  const calm = !up && !(on && list.length) && !path;
  const moon = useMemo(() => (calm ? moonPath(place, light) : null), [calm, place, tick]);
  const lines = useMemo(() => (day ? sunLine(day) : '') + (moon ? moonLine(moon, light) : ''), [day, moon, tick, C.ink, C.sun]);
  const mark = useMemo(() => (day ? sheet(sunMark(up ? sun : day.points[0], up, held, moved)) : ''), [day, sun, up, held, moved, C.sun]);
  const [hx, hy] = day ? above(up ? sun : day.points[0]).map(v => (v * SIZE) / 152) : [0, 0];
  const nudged = usePick(x => x.nudged);
  const newest = { day, base: light - steps * (sweep?.step ?? 0), steps, up, nudged };
  /** went: parmak bu tutuşta güneşi oynattı */
  const grip = useRef({ ...newest, went: false, centre: null as [number, number] | null });
  Object.assign(grip.current, newest);
  /** Güneş kendiliğinden kayıyor: vardığı yerdeki ışık */
  const [nudge, setNudge] = useState<Step | null>(null);
  const still = useCalm();
  const visit = useRef(false);
  useEffect(() => {
    if (!visible) visit.current = false;
    if (!shown || still || visit.current) return;
    const timer = setTimeout(() => {
      const { day, up, base, steps, nudged } = grip.current;
      if (!day || steps || nudged >= NUDGES) return;
      visit.current = true;
      const from = up ? base : day.rise;
      // Batmaya az kaldıysa geriye kayar
      setNudge(sunStep(place, from + AHEAD > day.set ? from - AHEAD : from + AHEAD));
      change(x => ({ ...x, nudged: x.nudged + 1 }), []).catch(() => undefined);
    }, 900);
    return () => clearTimeout(timer);
  }, [shown, visible, still]);
  useEffect(() => {
    if (!nudge) return;
    const timer = setTimeout(() => setNudge(null), NUDGE);
    return () => clearTimeout(timer);
  }, [nudge]);
  const slide = useMemo(() => {
    if (!nudge) return null;
    const [x, y] = above(nudge).map((v, i) => (v * SIZE) / 152 - [hx, hy][i]);
    const [rest, there] = [[0, 0], [x, y]].map(([x, y]) => ({ transform: [{ translateX: x }, { translateY: y }] }));
    return { from: rest, '17%': there, '83%': there, to: rest };
  }, [nudge]);
  const drag = useMemo(() => {
    const measure = () => box.current?.measureInWindow((x, y, w, h) => (grip.current.centre = [x + w / 2, y + h / 2]));
    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .onBegin(() => {
        measure();
        grip.current.went = false;
        sweep?.start();
        setNudge(null);
        setHeld(true);
      })
      .onUpdate(e => {
        const { day, base, centre, went } = grip.current;
        // Güneşe dokunan parmağın titremesi saati oynatmaz
        if (!day || !centre || !sweep || (!went && Math.hypot(e.translationX, e.translationY) < 6)) return;
        // Kadran dönmüş olabilir: parmağın yeri kuzeyi yukarıda olan çizime çevrilir
        const [dx, dy] = [e.absoluteX - centre[0], e.absoluteY - centre[1]].map(v => (v * 152) / SIZE);
        const [x, y] = polar(MID, MID, Math.hypot(dx, dy), (Math.atan2(dx, -dy) * 180) / Math.PI - (turn.live ? turn.angle.get() : 0));
        // Yolun parmağa en yakın yeri; geçmiş saatlere dönülmez
        const ahead = day.points.filter(v => v.at >= base);
        if (!ahead.length) return;
        const best = ahead.reduce((a, b) => (Math.hypot(above(b)[0] - x, above(b)[1] - y) < Math.hypot(above(a)[0] - x, above(a)[1] - y) ? b : a));
        const to = Math.round((best.at - base) / sweep.step);
        if (to) grip.current.went = true;
        sweep.to(to);
      })
      .onFinalize(() => {
        setHeld(false);
        const { day, base, up, went } = grip.current;
        // Yalnız dokunuldu: gündüz o anın ışığı okunur, gece yarının doğuşuna gidilir
        if (!went && up) setTapped(Date.now());
        else if (!went && day && sweep) sweep.to(Math.ceil((day.rise - base) / sweep.step));
        sweep?.end(KEEP);
      });
  }, [sweep, turn.live]);
  // Sayfadan çıkılınca tutuş da biter
  useEffect(() => {
    setHeld(false);
    setTapped(0);
  }, [visible]);
  const [allowed, ask] = useNotify(0);
  /** Az önce plana eklenen uçuş: düğme bir süre geri almaya döner */
  const [made, setMade] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    if (!made) return;
    const timer = setTimeout(() => setMade(null), KEEP);
    return () => clearTimeout(timer);
  }, [made]);
  const near = dayName(dayKey(sun.at), dayKey(now));
  /** Bugünse yazılmaz: "17:25’e", "Yarın 08:10’a", "4 Oca Pzt 09:00’a" */
  const dayTag = near === 'Bugün' ? '' : `${near.includes(' ') ? shortDate(sun.at) : near} `;
  const flight = moved && steps ? `${dayTag}${clockTo(sun.at)} uçuş ekle` : '';
  const adding = useRef(false);
  const plan = async () => {
    // Yazılırken ikinci dokunuş aynı uçuşu bir daha eklemesin
    if (adding.current) return;
    adding.current = true;
    try {
      const remind = allowed || (await ask(false));
      const { next } = await change(addTodo(sun.alt < GOLD ? 'Uçuş, altın saat' : 'Uçuş', { day: dayKey(sun.at), time: clockOf(sun.at), remind: remind || undefined }));
      setMade({ id: next - 1, text: `${dayTag}${clockOf(sun.at)} uçuşu` });
      sweep?.end(KEEP);
    } finally {
      adding.current = false;
    }
  };
  const pick = ({ nativeEvent: { locationX, locationY } }: GestureResponderEvent) => {
    // Kadran dönmüş olabilir: parmağın yeri kuzeyi yukarıda olan çizime çevrilir
    const [dx, dy] = [locationX, locationY].map(v => (v * 152) / SIZE - MID);
    const [x, y] = polar(MID, MID, Math.hypot(dx, dy), (Math.atan2(dx, -dy) * 180) / Math.PI - (turn.live ? turn.angle.get() : 0));
    const [best] = list.map(p => ({ p, far: Math.hypot(spot(p)[0] - x, spot(p)[1] - y) })).sort((a, b) => a.far - b.far);
    // Boş yere dokununca yeniden en yakını
    const hit = best?.far < 22 ? best.p : undefined;
    setPicked(hit?.id ?? '');
    if (hit) grab(hit);
  };
  return (
    <Card style={{ gap: 14 }}>
      {turn.live && shown ? <Listen angle={turn.angle} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          {moved || nudge ? (
            <Light v={nudge ?? sun} now={now} turn={turn} />
          ) : hour?.wind == null ? null : (
            <>
              <Text style={s.soft}>Rüzgâr</Text>
              <One style={[s.h2, { fontSize: 18 }]} text={side < 0 ? from : SIDES[side]} />
              {side < 0 ? null : <Text style={s.soft}>{from}</Text>}
              {full ? <Text style={[s.strong, { marginTop: 6 }]}>{Math.round(hour.wind)} m/s</Text> : null}
              <Text style={[s.soft, full ? null : { marginTop: 6 }]}>Hamle {Math.round(hour.gust ?? hour.wind)} m/s</Text>
            </>
          )}
        </View>
        <View ref={box} collapsable={false} style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute' }}>
            <Turning {...turn}>
              <Svg xml={back} width={SIZE} height={SIZE} baked />
              {lines ? (
                <View style={{ position: 'absolute' }}>
                  <Svg xml={sheet(lines)} width={SIZE} height={SIZE} />
                </View>
              ) : null}
              {full ? (
                // Güneş tutulurken uçaklar ve istasyon geri çekilir
                <View style={{ position: 'absolute', opacity: moved ? 0.25 : 1 }}>
                  <Svg xml={front} width={SIZE} height={SIZE} baked />
                </View>
              ) : null}
              <Letters {...turn} size={SIZE} full={full} />
              {mark ? (
                <Animated.View key={nudge?.at ?? 0} style={[{ position: 'absolute' }, slide ? { animationName: slide, animationDuration: NUDGE, animationTimingFunction: 'ease-in-out' } : null]}>
                  <Svg xml={mark} width={SIZE} height={SIZE} />
                </Animated.View>
              ) : null}
            </Turning>
          </View>
          {on ? (
            <Tap onPress={pick} disabled={!list.length} accessibilityLabel={list.length ? `Kadranda ${list.length} uçak` : 'Kadran boş'} style={{ position: 'absolute', width: SIZE, height: SIZE }} />
          ) : full || moved || nudge || hour?.wind == null ? null : (
            <>
              <Text style={[s.huge, { fontSize: 34, lineHeight: 38 }]}>{Math.round(hour.wind)}</Text>
              <Text style={[s.soft, { fontSize: 12, lineHeight: 14 }]}>m/s</Text>
            </>
          )}
          {/* Güneşin tutulacağı yer: kadranla döner, uçakların dokunuşunun üstünde durur. Yalnız buraya inen parmak saati oynatır, sayfanın kaydırması başka yerden sürer */}
          {day && sweep ? (
            <View style={{ position: 'absolute' }} pointerEvents="box-none">
              <Turning {...turn} through>
                <View style={{ width: SIZE, height: SIZE }} pointerEvents="box-none">
                  <GestureDetector gesture={drag}>
                    <View
                      collapsable={false}
                      style={{ position: 'absolute', left: hx - GRIP / 2, top: hy - GRIP / 2, width: GRIP, height: GRIP }}
                      accessible
                      accessibilityRole="adjustable"
                      accessibilityLabel={up ? 'Güneş. Yolunda gezdir: ışığın nereden geleceğini söyler' : 'Yarınki güneş. Yolunda gezdir'}
                      accessibilityValue={{ text: clockOf(sun.at) }}
                      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                      onAccessibilityAction={e => {
                        const first = up ? steps : Math.ceil((day.rise - (light - steps * sweep.step)) / sweep.step);
                        sweep.start();
                        sweep.to(e.nativeEvent.actionName === 'increment' ? first + 2 : steps - 2);
                        sweep.end(KEEP);
                      }}
                    />
                  </GestureDetector>
                </View>
              </Turning>
            </View>
          ) : null}
        </View>
        {/* Uçaklar kapalıyken kartın köşesinde yalnız bir radar durur; güneydoğudan esen rüzgârın okuna değmez */}
        {on ? null : (
          <View style={{ position: 'absolute', right: -10, bottom: -10 }}>
            <RoundButton icon="radar" size={36} label="Üstünden geçen uçaklar" onPress={offer} />
          </View>
        )}
      </View>
      {flight || made ? (
        made ? (
          <Pill key="geri" text={`${made.text} eklendi, geri al`} icon="undo" onPress={() => { change(dropTodo(made.id)); setMade(null); }} />
        ) : (
          <Pill key="ekle" text={flight} icon="quadcopter" strong onPress={plan} />
        )
      ) : null}
      {night ? <Row><Shower night={night} now={now} /></Row> : null}
      {on ? <Row><Words plane={plane} now={now} turn={turn}>{plane ? <Catch code={plane.code} got={caught(plane)} fresh={fresh === slotOf(plane.code)} onCatch={() => grab(plane)} /> : null}</Words></Row> : null}
      {pass ? <Row><Station pass={pass} now={now} turn={turn} /></Row> : null}
    </Card>
  );
});
