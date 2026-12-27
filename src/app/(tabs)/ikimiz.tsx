import { router, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { BackHandler, Image, KeyboardAvoidingView, PixelRatio, ScrollView, Share, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KINDS, OUTFITS, PET_H, PET_W, motionOf, outfitName, plainOf, type Outfit } from '@/core/character';
import { gardenOf, ownFlowers } from '@/core/cicek';
import { dropOld, oldWalls } from '@/core/eski';
import { BEAT_MS, fadeLine, isHalf, isShut, isStuck, lineAt, meetOf, opensAt, placeOf, sketchIn, whenOf } from '@/core/ikimiz';
import { inBox } from '@/core/hedef';
import { showCode } from '@/core/kilit';
import { sharedNow } from '@/core/ortak';
import { ofName, petOf } from '@/core/pet';
import { addDays, dayName, maskTime, readTime, timeOn } from '@/core/plan';
import { KEPT, MOST_TEXT, MOST_WAIT, SERVER, clear, codeNow, explain, invite, isKnown, join, leave, peek, queueItem, type Invited } from '@/core/posta';
import { COLORS, WIDTHS, begun, fits, loadSketch, photoUri, type Stroke } from '@/core/resim';
import { songText } from '@/core/sarki';
import { GIFT_COST, TREATS, addNote, awayOf, canTreat, dayKey, hiddenIn, guestOf, isLine, readState, setSkin, startStay, treatGuest, update, useLoaded, type Item, type Old, type Pair, type Partner, type State } from '@/core/store';
import { STAY } from '@/core/trips';
import { MONTHS, clockAt, clockOf } from '@/core/weather';
import { change, checkMail, laterPair, playSong, previewOf, tendWalk } from '@/core/widgets';
import { listen } from '@/core/zil';
import { meteorsFrom } from '@/core/scenes';
import { feel, useEdges } from '@/ui/dokun';
import { MangalaCard } from '@/ui/mangala';
import { DatePicker, Group, Toggle, Undo, useNotify } from '@/ui/form';
import { MeteorTouch, Meteors } from '@/ui/goktasi';
import { Shoot } from '@/ui/kamera';
import { Bound } from '@/ui/cam';
import { reachOf } from '@/ui/doku';
import { Bright, C, Card, Empty, Icon, Pill, RoundButton, Screen, Scroll, UndoRoom, paint, s, useAwake, useLook, useRoom, type IconName } from '@/ui/kit';
import { Sheet, ask as question, tell } from '@/ui/sor';
import { Canli } from '@/ui/canli';
import { Burst, Once } from '@/ui/kutla';
import { Press, Rise, Tap, usePage, useSettled, useVisible } from '@/ui/motion';
import { PetArt } from '@/ui/pet';
import { SharedList } from '@/ui/ortak';
import { useNow } from '@/ui/plan';
import { Scene } from '@/ui/preview';
import { SendSong, SongCard } from '@/ui/sarki';
import { Segment } from '@/ui/cubuk';
import { Buddy, Clouds, Friend, Horizon } from '@/ui/ufuk';
import { Svg } from '@/ui/svg';
import { Nest } from '@/ui/yumurta';
import { Board } from '@/ui/tahta';
import { useUnsaved } from '@/ui/tazele';
import { useBeat } from '@/ui/vurus';
import { JoinWalks, Vase, WalkSwitch } from '@/ui/yalniz';
import { asked } from '../+native-intent';

const setPair = (part: Partial<Pair>) => update(x => ({ ...x, pair: { ...x.pair, ...part } }));

/** Ad kutusu; renkler her çizimde okunur, tema değişince eskimesin */
const nameBox = () => ({ placeholder: 'Adın', placeholderTextColor: C.hint, selectionColor: C.accent, maxLength: 24, accessibilityLabel: 'Adın' }) as const;
/** Şehrin: yalnızca kapalı zarfın içinde, bir şey gönderilince gider; davetin ve katılmanın kendisi yer taşımaz (meOf, posta.ts) */
const City = ({ pair }: { pair: Pair }) => <Toggle title="Şehrim görünsün" detail="Yalnızca ilçen, bir şey gönderdiğinde." value={pair.city} onChange={city => setPair({ city })} />;
/** Bağlıyken: adın ve şehrin */
const Me = ({ pair }: { pair: Pair }) => (
  <>
    <TextInput value={pair.name} onChangeText={name => setPair({ name: name.slice(0, 24) })} {...nameBox()} style={s.field} />
    <City pair={pair} />
  </>
);
/** Açılacağı günü bekleyen kutu sayfanın vuruşunda (vurus.ts) salınır, onunla dinlenir: sürekli animasyon bütün sayfayı saniyede 120 kez çizdirirdi */
function Sway({ children }: { children: ReactNode }) {
  const px = PixelRatio.get();
  const on = [useVisible(), useAwake(), !useReducedMotion()].every(Boolean);
  const y = useBeat(on, ms => Math.round(4 * px * Math.sin((ms / 2800) * Math.PI)) / px);
  return <View style={{ transform: [{ translateY: y }] }}>{children}</View>;
}
/** Daha gelmemiş arkadaşın yeri: soluk bir gölge sırayla üç hayvanı dener */
function Ghost({ width, running: wanted }: { width: number; running: boolean }) {
  const [at, setAt] = useState(0);
  // Dinlenen sayfada gölge de bekler
  const running = useAwake() && wanted;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setAt(x => x + 1), 2600);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <View style={{ width, height: (width * PET_H) / PET_W }} accessible accessibilityLabel="Arkadaşının yeri boş">
      {/* Gölgenin solup belirmesi yalnız kendi kutusunu boyatır */}
      <Bound style={{ width, height: (width * PET_H) / PET_W }}>
      {KINDS.map((kind, i) => (
        <Animated.View key={kind} style={{ position: 'absolute', opacity: at % KINDS.length === i ? 0.3 : 0, transform: [{ scaleX: -1 }], transitionProperty: 'opacity', transitionDuration: running ? 600 : 0 }}>
          <PetArt motion={motionOf(kind, 'dur', plainOf(kind))} width={width} running={false} shade="#FFFFFF" />
        </Animated.View>
      ))}
      </Bound>
      <Text style={[s.huge, s.sky, { position: 'absolute', left: 0, right: 0, top: '34%', textAlign: 'center', fontSize: 36, color: '#FFFFFF' }]}>?</Text>
    </View>
  );
}
/** Göğün altında iki yer: kendi petin ve arkadaşınınki. who: davet eden; yoksa gölge durur */
function Two({ state, now, running, who }: { state: State; now: number; running: boolean; who?: Partner }) {
  const { pose, outfit } = petOf(state, now, {});
  const moving = running && state.motion;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, height: 158 }}>
      {awayOf(state.pet, now) || hiddenIn(state.pet, now) ? <View style={{ width: 98 }} /> : (
        // Tepedeki pet gibi kendi çerçevesinde: yoksa her karesi bütün sayfayı boyatır
        <Bound style={{ width: 98, height: (98 * PET_H) / PET_W }} spill={[Math.ceil(reachOf(98)[0]), Math.ceil(reachOf(98)[1]), Math.ceil(reachOf(98)[0]), Math.ceil(reachOf(98)[2])]}>
          <Canli kind={state.pet.kind} pose={pose} outfit={outfit} width={98} running={moving} mate={1} greet />
        </Bound>
      )}
      {who ? <Friend who={who} width={98} running={moving} /> : <Ghost width={98} running={moving} />}
    </View>
  );
}
/** Adımın başlığı ve en çok bir satırı */
const Say = ({ title, line }: { title: string; line?: string }) => (
  <View style={{ gap: 4, paddingHorizontal: 8 }}>
    <Text style={[s.h2, s.sky, { fontSize: 28, lineHeight: 34, letterSpacing: -0.4, textAlign: 'center' }]} accessibilityRole="header">{title}</Text>
    {line ? <Text style={[s.soft, { fontSize: 15, color: C.ink, textAlign: 'center' }]}>{line}</Text> : null}
  </View>
);
/** Adımın tek büyük düğmesi */
const Big = ({ text, icon, onPress, disabled }: { text: string; icon?: IconName; onPress: () => void; disabled?: boolean }) => (
  <Press accessibilityRole="button" disabled={disabled} onPress={onPress} renderToHardwareTextureAndroid style={{ height: 56, borderRadius: 28, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', ...paint(true) }}>
    {icon ? <Icon name={icon} size={22} color={C.onAccent} /> : null}
    <Text style={[s.pillText, { fontSize: 17, fontWeight: '700', color: C.onAccent }]}>{text}</Text>
  </Press>
);
/** Sessiz ikinci yol */
const Quiet = ({ text, onPress }: { text: string; onPress: () => void }) => (
  <Tap accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
    <Text style={[s.strong, { color: C.soft, textDecorationLine: 'underline' }]}>{text}</Text>
  </Tap>
);
const Wrong = ({ text }: { text: string }) => (text ? <Text style={[s.error, { textAlign: 'center' }]} accessibilityLiveRegion="polite">{text}</Text> : null);

/** Arkadaşın olmadan da senin olanlar: widget'ların kendisi çizer, dokununca onların açtığı sayfa gelir. Buradan karşıya bir şey gitmez */
const ALONE = [['KavusmaWidget', 'Beklediğin gün', '/ayar/KavusmaWidget'], ['YuruyusWidget', 'Yürüyüşün', '/ayar/YuruyusWidget'], ['CicekWidget', 'Çiçeğin', '/ayar/CicekWidget'], ['OrtakWidget', 'Listen', '/ekle?tur=liste&ic=1']] as const;
/** Her biri ayrı parça: dördü birden çizilirken dokunuş araya girebilsin */
function Own({ name, state, w, h, day }: { name: string; state: State; w: number; h: number; day: string }) {
  const look = useLook();
  const drawing = useMemo(() => previewOf(name, state, w, h), [state, w, h, day, look]);
  return <Scene drawing={drawing} width={w} height={h} running={false} />;
}
function Alone({ state, now }: { state: State; now: number }) {
  const { width } = useWindowDimensions();
  // Sayfanın açılışını bekletmez: önce yerleri durur
  const ready = useSettled();
  // Adını yazarken kayıt her harfte değişir: resimler ancak kendilerini ilgilendiren değişince yeniden çizilir
  const kept = useRef(state);
  if ((Object.keys(state) as (keyof State)[]).some(k => k !== 'pair' && state[k] !== kept.current[k])) kept.current = state;
  const w = Math.floor((Math.min(width, 460) - 32 - 12) / 2);
  const h = Math.round(w * 1.1);
  return (
    <View style={{ gap: 12, marginTop: 6 }}>
      <Text style={[s.h2, { paddingLeft: 4 }]} accessibilityRole="header">Şimdiden senin</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {ALONE.map(([name, title, page]) => (
          <Press key={name} onPress={() => router.push(page)} accessibilityRole="button" accessibilityLabel={title} style={{ width: w, height: h, borderRadius: 24 }}>
            {ready ? <Own name={name} state={kept.current} w={w} h={h} day={dayKey(now)} /> : <View style={[s.card, { flex: 1 }]} />}
          </Press>
        ))}
      </View>
    </View>
  );
}

/** Arkadaşını çağır ya da gelen daveti aç. Bağlantıya dokununca kimden geldiği sorulur, kendiliğinden bağlanılmaz. old: bağlıyken açılan davette, evet denirse biteceği söylenen bağlantı */
function Connect({ state, now, running, link, old, children }: { state: State; now: number; running: boolean; link: string; old?: string; children: ReactNode }) {
  const { pair } = state;
  const [raw, setRaw] = useState(link);
  /** Elle yapıştırma adımı açık */
  const [pasting, setPasting] = useState(!!link);
  const [found, setFound] = useState<Invited | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const run = (job: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    job()
      .catch(e => setError(explain(e)))
      .finally(() => setBusy(false));
  };
  const look = (text: string) => run(async () => setFound(await peek(text)));
  useEffect(() => {
    if (!link) return;
    setRaw(link);
    setPasting(true);
    look(link);
  }, [link]);
  const named = !!pair.name.trim();
  /** Adı yoksa önce onu ister */
  const withName = (job: () => Promise<unknown>) => () => {
    if (named) return run(job);
    setError('Önce adını yaz.');
    field.current?.focus();
  };
  const back = () => {
    setFound(null);
    setRaw('');
    setError('');
    setPasting(false);
    router.setParams({ kod: undefined });
  };
  const name = <TextInput ref={field} value={pair.name} onChangeText={text => { setPair({ name: text.slice(0, 24) }); setError(''); }} {...nameBox()} style={[s.field, { minHeight: 52, textAlign: 'center' }]} />;
  return (
    <Scroll contentContainerStyle={[s.list, { gap: 14, paddingBottom: useRoom() }]} keyboardShouldPersistTaps="handled">
      <Two state={state} now={now} running={running} who={found?.from} />
      {found ? (
        <>
          <Say title={`${found.from.name} seni çağırıyor`} line={old ? `Bağlanırsan ${old} ile şimdiki bağlantın biter. Duvarınız bu telefonda kalır, kavuşma günü ve onun listeye yazdıkları gider.` : 'Tanımıyorsan vazgeç.'} />
          {name}
          <View style={{ paddingHorizontal: 8 }}>
            <City pair={pair} />
          </View>
          <Big text={busy ? 'Bağlanıyor…' : 'Bağlan'} icon="heart" disabled={busy} onPress={withName(async () => { await join(found); router.setParams({ kod: undefined }); listen().catch(() => undefined); })} />
          <Wrong text={error} />
          <Quiet text="Vazgeç" onPress={back} />
        </>
      ) : pasting || old ? (
        <>
          <Say title={busy ? 'Davet açılıyor…' : 'Davetini aç'} line={old ? `${old} ile bağlısınız.` : undefined} />
          <TextInput value={raw} onChangeText={text => { setRaw(text); setError(''); }} placeholder="Kodu yapıştır" placeholderTextColor={C.hint} selectionColor={C.accent} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Davet kodu" style={[s.field, { minHeight: 52, textAlign: 'center' }]} />
          {/* Ayrı düğmeler: “Davetim var”a çift dokunuş adımı açıp kapatmasın */}
          <Big key="ac" text="Daveti aç" icon="email-open-outline" disabled={busy || !raw.trim()} onPress={() => look(raw)} />
          <Wrong text={error} />
          <Quiet key="geri" text="Geri" onPress={back} />
        </>
      ) : (
        <>
          <Say title="Arkadaşını çağır" line="Fotoğraf, çizim, not: ana ekranına düşer." />
          {name}
          <Big text={busy ? 'Hazırlanıyor…' : 'Davet oluştur'} disabled={busy} onPress={withName(async () => { await invite(); listen().catch(() => undefined); })} />
          <Wrong text={error} />
          <Quiet text="Davetim var" onPress={() => { setError(''); setPasting(true); }} />
        </>
      )}
      {pair.note && !found && !pasting ? <Text style={[s.soft, { textAlign: 'center', paddingHorizontal: 8 }]}>{pair.note}</Text> : null}
      {found || pasting || old ? null : (
        <>
          {children}
          <Alone state={state} now={now} />
        </>
      )}
    </Scroll>
  );
}

/** Davet yapıldı: gönder, bekle. Arkadaşın açınca sayfa kendiliğinden ikinizin olur */
function Waiting({ state, now, running, children }: { state: State; now: number; running: boolean; children: ReactNode }) {
  const { pair } = state;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    codeNow().then(x => setCode(x ?? ''));
  }, [pair.until]);
  const over = now > pair.until;
  const cancel = () => leave().catch(e => setError(explain(e)));
  const until = `${new Date(pair.until).getDate() === new Date(now).getDate() ? 'bugün' : 'yarın'} ${clockOf(pair.until)}`;
  return (
    <Scroll contentContainerStyle={[s.list, { gap: 14, paddingBottom: useRoom() }]}>
      <Two state={state} now={now} running={running && !over} />
      {over ? (
        <>
          <Say title="Davetin süresi doldu" />
          <Big text="Yenisini oluştur" onPress={cancel} />
        </>
      ) : (
        <>
          <Say title="Davetin hazır" line={`Bir kişi açar. Bitiş: ${until}`} />
          {code ? (
            <>
              <Big text="Daveti gönder" icon="share-variant" onPress={() => Share.share({ message: `Panom’da seni bekliyorum: ${SERVER}/d#${showCode(code)}` }).catch(() => undefined)} />
              <Text selectable style={[s.strong, { fontSize: 15, letterSpacing: 1, textAlign: 'center', color: C.soft }]}>{`${showCode(code).slice(0, 14)}\n${showCode(code).slice(15)}`}</Text>
              <Text style={[s.soft, { textAlign: 'center' }]}>Kod kimdeyse o bağlanır.</Text>
            </>
          ) : null}
          <Card>
            <City pair={pair} />
          </Card>
          <Quiet text="Daveti iptal et" onPress={cancel} />
        </>
      )}
      <Wrong text={error} />
      {children}
    </Scroll>
  );
}

const STATES = { bekliyor: 'clock-outline', gitti: 'email-fast-outline', vardi: 'check', olmadi: 'alert-circle-outline' } as const;
const LINES: Record<string, IconName> = { kalp: 'heart', gun: 'calendar-heart', misafir: 'bag-suitcase-outline', ikram: 'cookie-outline', hediye: 'tshirt-crew-outline', donus: 'home-heart' };
/** Yeni gelen çizim çizildiği sırayla belirir; dokununca baştan çizilir */
function Drawing({ sketch, size, fresh, label }: { sketch: Stroke[]; size: number; fresh: boolean; label: string }) {
  const STEPS = 26;
  const [step, setStep] = useState(fresh ? 1 : STEPS);
  useEffect(() => {
    if (step >= STEPS) return;
    const timer = setTimeout(() => setStep(x => x + 1), 110);
    return () => clearTimeout(timer);
  }, [step]);
  const xml = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${sketchIn(step < STEPS ? begun(sketch, step / STEPS) : sketch, 0, 0, size)}</svg>`, [sketch, size, step]);
  return (
    <Tap onPress={() => setStep(1)} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Baştan çizilir" style={{ width: size, height: size }}>
      <Svg xml={xml} width={size} height={size} />
    </Tap>
  );
}
/** half: yarım ve hâlâ tamamlanmayı bekliyor. old: biten bağlantıdan; yolda mı, vardı mı artık bilinmez */
function Entry({ item, who, now, width, fresh = false, half = false, old = false, onContinue }: { item: Item; who: Partner; now: number; width: number; fresh?: boolean; half?: boolean; old?: boolean; onContinue?: () => void }) {
  const [sketch, setSketch] = useState<Stroke[] | null>(null);
  useEffect(() => {
    if (item.what === 'cizim') loadSketch(item.id).then(setSketch, () => undefined);
  }, [item.id]);
  const w = Math.round(Math.min(width * 0.78, 320));
  const state = item.state && (!old || isStuck(item)) && STATES[item.state];
  if (isLine(item))
    return (
      <View style={{ flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
        <Icon name={state && isStuck(item) ? state : LINES[item.what]} size={16} color={C.sun} />
        <Text style={[s.soft, { flexShrink: 1 }]}>{lineAt(item, who, now)}</Text>
      </View>
    );
  const shut = isShut(item, now);
  const fades = shut ? '' : fadeLine(item, now);
  const from = item.mine ? 'Gönderdiğin' : `${who.name} tarafından gönderilen`;
  return (
    <View style={{ alignSelf: item.mine ? 'flex-end' : 'flex-start', maxWidth: w + 2, gap: 4 }}>
      {shut && !item.mine ? (
        <Card style={{ width: w, alignItems: 'center', gap: 8, backgroundColor: C.fill }}>
          <Sway>
            <Icon name="gift" size={72} color={C.sun} />
          </Sway>
          <Text style={s.strong}>Sürpriz kutu</Text>
          <Text style={s.soft}>{opensAt(item.open!, now)}</Text>
        </Card>
      ) : item.what === 'sarki' ? (
        <SongCard item={item} width={w} onPlay={id => playSong(id).catch(() => tell('Açılamadı', 'Spotify bu telefonda bulunamadı.'))} />
      ) : (
        <Card style={{ padding: item.what === 'not' ? 16 : 0, overflow: 'hidden', backgroundColor: item.mine ? C.card : C.fill }}>
          {item.what === 'foto' ? <Image source={{ uri: photoUri(item.id) }} style={{ width: w, height: w }} accessibilityLabel={`${from} fotoğraf`} /> : item.what === 'not' ? <Text selectable style={s.body}>{item.text}</Text> : sketch ? <Drawing sketch={sketch} size={w} fresh={fresh} label={`${from} çizim`} /> : <View style={{ width: w, height: w }} />}
        </Card>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: item.mine ? 'flex-end' : 'flex-start', paddingHorizontal: 6 }}>
        {state ? <Icon name={shut && !isStuck(item) ? 'gift-outline' : state} size={14} color={C.soft} /> : null}
        <Text style={[s.soft, { fontSize: 12, flexShrink: 1 }]}>
          {item.of ? 'Birlikte çizdiniz, ' : half && item.mine && item.state === 'vardi' ? `${who.name} tamamlayacak, ` : ''}
          {state ? placeOf(item, now) : `${item.mine ? '' : `${who.name}, `}${whenOf(item.at, now)}`}
          {fades ? `, ${fades}` : ''}
        </Text>
      </View>
      {half && !item.mine && !shut && onContinue ? <Pill text="Devamını çiz" icon="draw" strong onPress={onContinue} /> : null}
    </View>
  );
}
/** "Onur, 3 Kasım – 26 Aralık" */
function spanOf({ with: who, items }: Old, now: number): string {
  const day = ({ at }: Item) => { const d = new Date(at); return `${d.getDate()}\u00a0${MONTHS[d.getMonth()]}${d.getFullYear() === new Date(now).getFullYear() ? '' : `\u00a0${d.getFullYear()}`}`; };
  const days = items.length ? [...new Set([day(items[0]), day(items[items.length - 1])])].join(' – ') : '';
  return days ? `${who.name}, ${days}` : who.name;
}
/** Biten bağlantının duvarına kapı, tek sessiz satır: bağlıyken duvarın sonunda, değilken davetin altında */
const OldDoor = ({ wall, now, onPress }: { wall: Old; now: number; onPress: () => void }) => (
  <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={`Eski duvar: ${spanOf(wall, now)}`} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12 }}>
    <Icon name="history" size={20} color={C.soft} />
    <Text style={[s.soft, { flexShrink: 1 }]}>
      <Text style={[s.strong, { color: C.soft, textDecorationLine: 'underline' }]}>Eski duvar</Text>
      {`  ${spanOf(wall, now)}`}
    </Text>
  </Tap>
);
/** Biten bağlantının duvarı, yalnız okunur. Yarım çizim burada tamamlanmaz: yeni arkadaşına giderdi */
const OldWall = ({ wall, now, width }: { wall: Old; now: number; width: number }) => (
  <Scroll contentContainerStyle={[s.list, { gap: 14, paddingBottom: useRoom() }]}>
    <Text style={[s.soft, { paddingHorizontal: 6 }]}>{spanOf(wall, now)}</Text>
    {wall.flowers.length ? <Vase list={wall.flowers} /> : null}
    {[...wall.items].reverse().map(x => <Entry key={x.id} item={x} who={wall.with} now={now} width={width} old />)}
  </Scroll>
);
/** base: karşının yarım bıraktığı; silinmez, üstüne çizilir. Yoksa çizim yarım da gönderilebilir, devamını karşı taraf çizer */
/** Tepedeki gökyüzünün boyu. SHORT: başlığın hemen altında kart başlıyorsa, durum çubuğundan sonrası; yazılar parlak göğün üstüne düşmez */
const [SKY, SHORT] = [320, 112];
/** Gönderilecek şeyin düğmesi: yuvarlak cam, adı altında */
const Act = ({ icon, name, label, onPress }: { icon: IconName; name: string; label?: string; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? name} style={{ flex: 1, alignItems: 'center', gap: 7 }}>
    <View renderToHardwareTextureAndroid style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', ...paint() }}>
      <Icon name={icon} size={26} color={C.accent} />
    </View>
    <Text style={[s.soft, { color: C.ink }]}>{name}</Text>
  </Press>
);

/** Yarım çizim ya da yazı var: geri hareketi sormadan silmesin, uygulama yenilenmesin */
const useHeld = (on: boolean, held: RefObject<boolean>) => {
  useUnsaved(on);
  useEffect(() => {
    held.current = on;
    return () => void (held.current = false);
  }, [on]);
};

/** Bağlantı biterken yarım kalana */
const LOST = 'Bağlantı kesildi, bu artık gidemez.';
/** cut: bağlantı bitti, çizim gidemez; kendisi kapatana kadar durur */
function Draw({ onSend, onClose, when, base, who, held, cut }: { onSend: (s: Stroke[], half: boolean) => void; onClose: () => void; when: string; base: Stroke[]; who: string; held: RefObject<boolean>; cut: boolean }) {
  /** Her çizgi ve her temizlik bir adımdır: geri alınca ikisi de döner */
  const [steps, setSteps] = useState([NONE]);
  const own = steps[steps.length - 1];
  useHeld(!!own.length, held);
  const board = useEdges();
  const strokes = useMemo(() => [...base, ...own], [base, own]);
  const [c, setC] = useState(0);
  const [w, setW] = useState(1);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const size = Math.round(Math.max(200, Math.min(width - 32, height - top - bottom - 300)));
  /** Dolan tahtanın çizgileri; geri alınca ya da temizlenince artık dolu değildir */
  const [full, setFull] = useState<Stroke[]>();
  const add = (x: Stroke) => {
    if (fits([...strokes, x])) return setSteps([...steps, [...own, x]]);
    // Dizi yenilenir ki tahta sığmayan çizgiyi silsin
    const same = [...own];
    setFull(same);
    setSteps([...steps.slice(0, -1), same]);
  };
  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: bottom + 12, gap: 14, alignItems: 'center' }}>
      <View ref={board} style={{ borderRadius: 24, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, overflow: 'hidden' }}>
        <Board strokes={strokes} onAdd={add} c={c} w={WIDTHS[w]} size={size} />
      </View>
      {full === own && !cut ? <Text style={s.soft}>Tahta doldu, böyle gönderebilirsin.</Text> : null}
      {cut || when ? <Text style={[s.soft, { color: C.sun }]} accessibilityLiveRegion="polite">{cut ? LOST : when}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {COLORS.map((color, i) => (
          <Press key={color} onPress={() => setC(i)} accessibilityRole="radio" accessibilityState={{ checked: c === i }} accessibilityLabel={`Renk ${i + 1}`} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c === i ? C.ink : 'transparent' }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color }} />
          </Press>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {WIDTHS.map((x, i) => (
          <Press key={x} onPress={() => setW(i)} accessibilityRole="radio" accessibilityState={{ checked: w === i }} accessibilityLabel={['İnce', 'Orta', 'Kalın'][i]} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: w === i ? C.fill : 'transparent' }}>
            <View style={{ width: 7 + i * 7, height: 7 + i * 7, borderRadius: 12, backgroundColor: COLORS[c] }} />
          </Press>
        ))}
        <RoundButton icon="undo" label="Son çizgiyi geri al" size={44} onPress={() => setSteps(old => (old.length > 1 ? old.slice(0, -1) : old))} />
        <RoundButton icon="broom" label="Tahtayı temizle" size={44} onPress={() => own.length && setSteps([...steps, NONE])} />
      </View>
      {cut ? <Pill key="kapat" text="Kapat" onPress={onClose} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {base.length || when ? <Pill key="cik" text="Vazgeç" onPress={onClose} /> : <Pill text={`Devamını ${who} çizsin`} icon="account-heart-outline" disabled={!own.length} onPress={() => onSend(strokes, true)} />}
          <Pill text={base.length ? 'Tamamladım' : 'Gönder'} icon="send" strong disabled={!own.length} onPress={() => onSend(strokes, false)} />
        </View>
      )}
    </View>
  );
}

/** Kutu yapıştırılanı sessizce kesmez, sığmayanın ne kadar uzun olduğunu söyler. Kendi notun da en çok bu kadar olur */
const PASTE = 10000;
/** cut: bağlantı bitti, yazı gidemez; kendi notun olabilir (onKeep) */
function Write({ onSend, onKeep, onClose, when, held, cut }: { onSend: (text: string) => void; onKeep: (text: string) => void; onClose: () => void; when: string; held: RefObject<boolean>; cut: boolean }) {
  const [text, setText] = useState('');
  const over = cut ? 0 : text.trim().length - MOST_TEXT;
  useHeld(!!text.trim(), held);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, paddingHorizontal: 16, gap: 14 }}>
      <TextInput autoFocus multiline value={text} onChangeText={setText} maxLength={PASTE} placeholder="Ona ne yazmak istersin?" placeholderTextColor={C.hint} selectionColor={C.accent} style={[s.field, { minHeight: 150, maxHeight: 300, textAlignVertical: 'top', fontSize: 18, borderRadius: 20, padding: 16 }]} />
      {over > 0 ? <Text style={[s.error, { paddingHorizontal: 6 }]} accessibilityLiveRegion="polite">{`En çok ${inBox(MOST_TEXT)} harf gider, ${inBox(over)} harf uzun`}</Text> : cut || when ? <Text style={[s.soft, { color: C.sun, paddingHorizontal: 6 }]} accessibilityLiveRegion="polite">{cut ? LOST : when}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
        <Pill text="Vazgeç" onPress={onClose} />
        {cut ? <Pill key="not" text="Notlarıma ekle" icon="note-plus-outline" strong disabled={!text.trim()} onPress={() => onKeep(text.trim())} /> : <Pill key="git" text="Gönder" icon="send" strong disabled={!text.trim() || over > 0} onPress={() => onSend(text.trim())} />}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Kavuşma günü ve haritası. Birinin seçtiği gün ötekinde de değişir */
function Reunion({ state, now, width, running, choosing, setChoosing, onPick }: { state: State; now: number; width: number; running: boolean; /** Takvim açık */ choosing: boolean; setChoosing: (on: boolean) => void; onPick: (day: string) => void }) {
  const m = meetOf(state, now);
  const look = useLook();
  const today = dayKey(now);
  const [w, h] = [Math.min(width, 420), 184];
  const drawing = useMemo(() => (m ? previewOf('KavusmaWidget', setSkin('KavusmaWidget', { look: 0 })(state), w, h) : null), [m?.day, m?.left, state.pair.with, state.pet.kind, look, w]);
  const pick = (day: string) => {
    setChoosing(false);
    onPick(day);
  };
  return (
    <View style={{ gap: 10 }}>
      {drawing ? (
        <View style={{ borderRadius: 24, overflow: 'hidden', alignSelf: 'center' }}>
          <Scene drawing={drawing} width={w} height={h} running={running} />
        </View>
      ) : null}
      {choosing ? (
        <Group title="Ne zaman kavuşuyorsunuz?">
          <DatePicker value={m?.day ?? today} from={today} onPick={pick} />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            {m ? <Pill text="Günü kaldır" onPress={() => pick('')} /> : null}
            <Pill text="Vazgeç" onPress={() => setChoosing(false)} />
          </View>
        </Group>
      ) : null}
    </View>
  );
}

/** Birlikte yürüyüş: bu ay ikinizin attığı adımlar. Üstünde kavuşmanın haritası duruyorsa petler haritada değil düz yolda yürür */
function Walking({ state, who, now, width, running }: { state: State; who: Partner; now: number; width: number; running: boolean }) {
  const { walk } = state.pair;
  const look = useLook();
  const [w, h] = [Math.min(width, 420), 184];
  const flat = !!meetOf(state, now);
  const drawing = useMemo(() => previewOf('YuruyusWidget', setSkin('YuruyusWidget', { look: flat ? 1 : 0 })(state), w, h), [flat, walk, state.solo.walk, who, state.pet.kind, state.place, look, dayKey(now), w]);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ borderRadius: 24, overflow: 'hidden', alignSelf: 'center' }}>
        <Scene drawing={drawing} width={w} height={h} running={running} />
      </View>
      <JoinWalks state={state} who={who} now={now} />
    </View>
  );
}
/** Sürpriz kutunun açılacağı an */
function BoxTime({ now, onPick, onClose }: { now: number; onPick: (open: number) => void; onClose: () => void }) {
  const today = dayKey(now);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  useUnsaved(!!day);
  const set = (key: string, clock: string) => {
    const at = timeOn(key, clock);
    if (at < now + 60000) return setError('Bu saat geçti, ileri bir saat seç.');
    if (at > now + MOST_WAIT) return setError('Kutu en çok 60 gün bekleyebilir.');
    onPick(at);
  };
  return (
    <Group title="Kutu ne zaman açılsın?">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Pill text="Gece yarısı" icon="weather-night" onPress={() => set(addDays(today, 1), '00:00')} />
        <Pill text="Yarın sabah 09:00" icon="weather-sunset-up" onPress={() => set(addDays(today, 1), '09:00')} />
        <Pill text={day ? dayName(day, today) : 'Gün seç'} icon="calendar-heart" strong={!!day} onPress={() => setDay(day ? '' : today)} />
      </View>
      {day ? (
        <>
          <DatePicker value={day} from={today} onPick={setDay} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput value={time} onChangeText={v => setTime(maskTime(v))} keyboardType="number-pad" placeholder="Saat: 21:30" placeholderTextColor={C.hint} selectionColor={C.accent} maxLength={5} accessibilityLabel="Saat" style={[s.field, { flex: 1 }]} />
            <Pill text="Tamam" icon="check" strong disabled={!readTime(time)} onPress={() => set(day, readTime(time)!)} />
          </View>
        </>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Text style={s.soft}>İçindekini o saate kadar göremez.</Text>
      <Pill text="Vazgeç" onPress={onClose} />
    </Group>
  );
}

function Flower({ state, now, width, running }: { state: State; now: number; width: number; running: boolean }) {
  const [w, h] = [Math.min(width, 420), 184];
  const [garden, own] = [gardenOf(state, now), ownFlowers(state)];
  const look = useLook();
  const drawing = useMemo(() => previewOf('CicekWidget', setSkin('CicekWidget', { look: 0 })(state), w, h), [garden.month, garden.grown, garden.today.join(), look, w]);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ borderRadius: 24, overflow: 'hidden', alignSelf: 'center' }}>
        <Scene drawing={drawing} width={w} height={h} running={running} />
      </View>
      {garden.past.length ? <Vase list={garden.past} /> : null}
      {own.length ? (
        <>
          <Text style={[s.soft, { paddingHorizontal: 6 }]}>Tek başına büyüttüklerin</Text>
          <Vase list={own} />
        </>
      ) : null}
    </View>
  );
}

/** Misafirlik: kendi petini yollamak, gelene ikram etmek */
function Visit({ state, who, now, send }: { state: State; who: Partner; now: number; send: Send }) {
  const { pet, pair } = state;
  const guest = guestOf(state, now);
  const go = async () => {
    const s2 = await change(startStay());
    if (s2.pet.trip?.id === STAY) await send('misafir', { text: String(s2.pet.trip.back) });
  };
  const treat = async () => {
    await change(treatGuest());
    await send('ikram');
  };
  return (
    <Group title="Misafirlik">
      {guest ? (
        <>
          <Text style={s.body}>
            {guest.name} bu gece sende, {clockAt(guest.until)} gidecek. Pet widget’ında yan yana duruyorlar.
          </Text>
          <Pill text={guest.fed >= TREATS ? 'Karnı doydu' : state.pet.food ? `Kurabiye ikram et (${TREATS - guest.fed})` : 'Kurabiyen kalmadı'} icon="cookie-outline" disabled={!canTreat(state, now)} onPress={treat} />
        </>
      ) : null}
      {pet.trip?.id === STAY ? (
        <Text style={s.body}>
          {pet.name}, {ofName(who.name)} yanında. {clockAt(pet.trip.back)} dönecek{pet.trip.treats ? `, şimdiden ${pet.trip.treats} kurabiye yedi` : ''}.
        </Text>
      ) : (
        <>
          {pet.trip ? <Text style={s.soft}>Önce geziden dönmesi gerekiyor.</Text> : null}
          <Pill text={`${pet.name} misafirliğe gitsin`} icon="bag-suitcase-outline" disabled={!!pet.trip || pair.stage !== 'bagli'} onPress={go} />
        </>
      )}
    </Group>
  );
}

/** Karşının petine kıyafet hediyesi */
function Gifts({ state, who, send }: { state: State; who: Partner; send: Send }) {
  const given = new Set(state.pair.items.filter(x => x.mine && x.what === 'hediye').map(x => x.text));
  const enough = state.pet.food >= GIFT_COST;
  const give = (id: Outfit) =>
    void question({ title: `${who.pet} için ${outfitName(who.kind, id)}`, line: `Kutundan ${GIFT_COST} kurabiye gider. Gelince hemen giyer.`, yes: 'Hediye et' }).then(ok => void (ok && change(x => ({ ...x, pet: { ...x.pet, food: Math.max(0, x.pet.food - GIFT_COST) } })).then(() => send('hediye', { text: `${who.kind}_${id}` }))));
  return (
    <Group title={`${who.pet} için hediye`}>
      <Text style={s.soft}>{enough ? `Bir kıyafet seç, ${who.pet} giysin. ${GIFT_COST} kurabiye.` : `Hediye için ${GIFT_COST} kurabiye gerekiyor, ${state.pet.food} kurabiyen var.`}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {OUTFITS[who.kind].map(o => {
          const done = given.has(`${who.kind}_${o.id}`);
          return (
            <Press key={o.id} disabled={!enough || done} onPress={() => give(o.id)} accessibilityRole="button" accessibilityLabel={`${o.name}${done ? ', hediye ettin' : ''}`} style={{ width: 84, alignItems: 'center', gap: 4, padding: 6, borderRadius: 16, borderWidth: 1.5, borderColor: who.outfit === o.id ? C.accent : C.line }}>
              <PetArt motion={motionOf(who.kind, 'dur', o.id)} width={64} running={false} />
              <Text style={[s.soft, { fontSize: 12, textAlign: 'center' }]} numberOfLines={1}>{done ? 'Hediye ettin' : o.name}</Text>
            </Press>
          );
        })}
      </ScrollView>
    </Group>
  );
}

type Send = (...what: Parameters<typeof queueItem>) => Promise<void>;
const NONE: Stroke[] = [];
/** Sayfada petin gidip gelmesi bu kadar sürer */
const FLIGHT = 8000;

export default function Together() {
  const { kod, ciz, cek, gun, biz, liste, duvar, sarki, devam } = useLocalSearchParams<{ kod?: string; ciz?: string; cek?: string; gun?: string; biz?: string; liste?: string; duvar?: string; /** Spotify'dan paylaşılan şarkının kimliği */ sarki?: string; /** Tamamlanacak yarım çizim */ devam?: string }>();
  const state = usePage();
  const loaded = useLoaded();
  const onTab = useIsFocused();
  const room = useRoom();
  // Arkadayken gelen görülmüş sayılmasın
  const focused = useVisible();
  const now = useNow(focused);
  const { width } = useWindowDimensions();
  const { pair } = state;
  const who = pair.with;
  const paired = pair.stage === 'bagli' && !!who;
  const [wanted, setMode] = useState<'' | 'ciz' | 'yaz' | 'cek' | 'kutu' | 'sarki' | 'eski'>('');
  /** Tamamlanan yarım çizim */
  const [base, setBase] = useState<{ id: string; sketch: Stroke[] } | null>(null);
  /** Sıradaki gönderilen şey bu ana kadar kutuda kalır */
  const [box, setBox] = useState(0);
  /** Yarım çizim ya da yazı var. Tahtanın kenarından başlayan çizgiyi de telefon geri hareketi sayıyor */
  const held = useRef(false);
  /** Yazarken ya da çizerken bağlantı bitti: gidecek yeri yok ama kendisi bırakana kadar gözünün önünde durur */
  const [cut, setCut] = useState(false);
  const [was, setWas] = useState(paired);
  if (was !== paired) {
    setWas(paired);
    if (!paired && held.current) setCut(true);
    else if (!paired && wanted !== 'eski') {
      setMode('');
      setBase(null);
      setBox(0);
    }
  }
  /** Okunan eski duvar */
  const walls = oldWalls(state, now);
  const [shelf, setShelf] = useState(0);
  const past = wanted === 'eski' ? walls.find(w => w.at === shelf) : undefined;
  if (wanted === 'eski' && !past) setMode('');
  /** Bağlı değilken gönderilecek bir şey yoktur */
  const mode = paired || cut || past ? wanted : '';
  // Saati seçilmiş, içine konacağı bekleyen kutu
  useUnsaved(!!box && !mode);
  const [song, setSong] = useState('');
  const [tab, setTab] = useState<'duvar' | 'liste' | 'biz'>('duvar');
  const [picking, setPicking] = useState(false);
  const [scene, setScene] = useState<{ way: 'leaving' | 'arriving'; at: number } | null>(null);
  const [allowed, ask] = useNotify(0);
  /** Sayfaya her bakışta, o ana kadar görülmemiş olanlar çizilerek belirir */
  const since = useRef<number | null>(null);
  const looking = useRef(false);
  if (loaded && focused && !looking.current) since.current = pair.seen;
  looking.current = loaded && focused;

  /** Bağlıyken dokunulan davet ve yerine geçeceği arkadaş: telefonunu değiştiren yeni davet yollar */
  const [call, setCall] = useState<{ kod: string; old: string } | null>(null);
  const calling = !!kod && call?.kod === kod;
  /** Duvarınız ekranda: ne bir iş ne bir davet önünde */
  const home = paired && !mode && !calling;
  // Kendi davetine dokunan davetini, bağlandığınız davete yeniden dokunan duvarını görür; başkasınınki kendi daveti ya da bağlantısı varken de okunur
  useEffect(() => {
    if (!kod || !loaded) return;
    let here = true;
    const look = async () => {
      const [known, { pair: { stage, with: old } }] = [await isKnown(kod), await readState()];
      if (!here) return;
      if (known) return router.setParams({ kod: undefined });
      setCall(stage === 'bagli' && old ? { kod, old: old.name } : null);
      leaving(back, 'Davet açılacak');
    };
    look().catch(() => undefined);
    return () => {
      here = false;
    };
  }, [kod, loaded]);
  // Çizerken, yazarken, çekerken bütün ekran o işindir
  const navigation = useNavigation();
  useLayoutEffect(() => navigation.setOptions({ tabBarStyle: mode ? { display: 'none' } : undefined }), [mode]);
  // Sekme bırakıldığı yerde durur; görülmemiş bir şey varsa duvardan başlar
  useEffect(() => {
    if (focused && !asked() && pair.items.some(x => !x.mine && x.at > pair.seen)) setTab('duvar');
  }, [focused]);
  // Widget'tan gelen istekler; aynı düğmeye yine basılınca yine çalışsın
  useEffect(() => {
    if (!ciz && !cek && !gun && !biz && !liste && !duvar && !sarki && !devam) return;
    const open = ciz ? 'ciz' : cek ? 'cek' : sarki ? 'sarki' : '';
    if (devam || (open && open !== mode)) leaving(() => { setCut(false); if (devam) finish(devam); else setMode(open); });
    if (gun || biz || liste || duvar) setTab(liste ? 'liste' : duvar ? 'duvar' : 'biz');
    setSong(sarki ?? '');
    setPicking(!!gun);
    // Uygulama bu adresle açılıyorsa yönlendirici ilk anda hazır değildir: istek silinmez, ikinci dokunuş boşa giderdi
    setTimeout(() => router.setParams({ ciz: undefined, cek: undefined, gun: undefined, biz: undefined, liste: undefined, duvar: undefined, sarki: undefined, devam: undefined }));
  }, [ciz, cek, gun, biz, liste, duvar, sarki, devam]);
  // Yalnız bu duvardaki çizim tamamlanır: ana ekranda kalmış eski bir resme dokunmak, önceki arkadaşının çizgilerini yenisine yollatmasın
  const finish = (id: string) =>
    readState().then(x => (x.pair.items.some(v => v.id === id) ? loadSketch(id) : null)).then(sketch => {
      if (!sketch) return;
      setBase({ id, sketch });
      setMode('ciz');
    }, () => undefined);
  // Davet, kesilen bağlantı ve silinenler widget'a da geçsin
  useEffect(laterPair, [pair]);
  // Sayfa açıkken posta sık yoklanır: ilk dakika ve yeni bir şey geldikçe altı saniyede bir, sonra yirmi dört saniyede bir
  const calm = useRef(0);
  const look = async () => {
    try {
      const at = Date.now();
      await tendWalk().catch(() => undefined);
      const news = await checkMail();
      if (news.length) calm.current = 0;
      if (news.some(x => !isLine(x))) setScene({ way: 'arriving', at });
    } catch {
      // İnternet yokken sonraki yoklamada yine denenir
    }
  };
  useEffect(() => {
    if (!focused || pair.stage === 'yok') return;
    calm.current = 0;
    look();
    const timer = setInterval(() => (++calm.current < 10 || calm.current % 4 === 0) && look(), 6000);
    return () => clearInterval(timer);
  }, [focused, pair.stage]);
  useEffect(() => {
    if (!scene) return;
    const timer = setTimeout(() => setScene(null), FLIGHT);
    return () => clearTimeout(timer);
  }, [scene]);
  useEffect(() => {
    if (focused && pair.items.some(x => !x.mine && x.at > pair.seen)) setPair({ seen: Date.now() });
  }, [focused, pair.items]);
  useEffect(() => {
    if (focused && tab === 'liste' && pair.unseen) setPair({ unseen: 0 });
  }, [focused, tab, pair.unseen]);
  const back = () => {
    setMode('');
    setBase(null);
    setSong('');
    setCut(false);
    if (mode !== 'kutu') setBox(0);
  };
  /** Yarım çizim ve yazı sorulmadan gitmez. line: yerine ne açılacağı */
  const leaving = (go: () => void, line?: string) => {
    if (!held.current) return go();
    if (mode === 'ciz') feel('uyari');
    question({ title: mode === 'ciz' ? 'Çizim silinsin mi?' : 'Yazdığın silinsin mi?', line, yes: 'Sil', late: true }).then(ok => ok && go());
  };
  const quit = () => leaving(back);
  // Başka sayfaya geçince kamera arkada açık, seçilen kutu ve takvim ortada kalmasın; yarım çizim ve yazı durur
  useEffect(() => {
    if (onTab) return;
    setPicking(false);
    if (!mode || mode === 'cek') back();
  }, [onTab]);
  useEffect(() => {
    if (!mode || !onTab) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      quit();
      return true;
    });
    return () => sub.remove();
  }, [mode, onTab]);

  const send: Send = async (what, part = {}) => {
    setMode('');
    setBox(0);
    setBase(null);
    setSong('');
    if (!isLine({ what })) {
      setTab('duvar');
      setScene({ way: 'leaving', at: Date.now() });
      await queueItem(what, { ...part, open: box || undefined });
    } else await queueItem(what, part);
    look();
  };
  const [w, h] = [Math.min(width - 32, 420), 190];
  const drawing = useMemo(() => (scene ? previewOf('IkimizWidget', state, w, h, { pair: { [scene.way]: true } }) : null), [scene, w]);
  const beat = pair.items.findLast(x => x.mine && x.what === 'kalp' && Math.abs(now - x.at) < BEAT_MS);
  const items = [...pair.items].reverse().filter(x => !(scene?.way === 'arriving' && !x.mine && x.at >= scene.at));
  const when = box ? `Sürpriz kutuya giriyor: ${opensAt(box, now)}` : '';
  const drop = () =>
    void question({ title: 'Bağlantı kesilsin mi?', line: `${who?.name} ile birbirinize bir şey gönderemezsiniz. Duvarınızdaki çizimler, fotoğraflar, notlar ve onun listeye yazdıkları bu telefondan silinir, onunkiler onda kalır.`, yes: 'Kes', late: true }).then(ok => void (ok && leave().catch(e => tell('Kesilemedi', explain(e)))));
  const forget = ({ at, with: { name } }: Old) =>
    void question({ title: 'Eski duvar silinsin mi?', line: `${name} ile eski çizimleriniz, fotoğraflarınız ve notlarınız bu telefondan silinir, geri gelmez.`, yes: 'Sil', late: true }).then(ok => void (ok && (at ? dropOld(at) : clear()).catch(() => undefined)));
  const doors = walls.map(w => <OldDoor key={w.at} wall={w} now={now} onPress={() => { setShelf(w.at); setMode('eski'); }} />);
  /** Arkadaşının ayarları: adın, şehrin, adımlar ve bağlantıyı kesmek */
  const [setting, setSetting] = useState(false);
  const walking = pair.walk.on || !!pair.walk.yours || state.solo.walk.on;
  const { top } = useSafeAreaInsets();
  const high = mode === 'kutu' ? top + SHORT : SKY;
  const meteors = meteorsFrom(state, now, width, high);
  if (!loaded) return <Screen title="İkimiz">{null}</Screen>;
  return (
    <Screen
      title={{ ciz: base ? 'Tamamla' : 'Çiz', yaz: 'Yaz', cek: 'Çek', kutu: 'Sürpriz kutu', sarki: 'Şarkı', eski: 'Eski duvar', '': paired && !calling ? who.name : 'İkimiz' }[mode]}
      scene={mode && mode !== 'kutu' ? undefined : <Horizon high={high} clear />}
      air={mode && mode !== 'kutu' ? undefined : <>{meteors ? <Meteors from={meteors} high={high} /> : null}<Clouds high={high} /></>}
      high={high}
      right={
        <>
          {home ? <RoundButton icon="cog-outline" label={`${who.name}, ayarlar ve bağlantı`} onPress={() => setSetting(true)} /> : null}
          {home ? (
            <View>
              <RoundButton icon={beat ? 'heart' : 'heart-outline'} label={beat ? `Kalp: ${placeOf(beat, now)}` : 'Kalp gönder: aklımdasın'} strong={!!beat} onPress={() => { if (beat) return; feel('onay'); send('kalp'); }} />
              <Once on={!!beat}>
                <Burst what="kalp" />
              </Once>
            </View>
          ) : null}
          {past ? <RoundButton icon="trash-can-outline" label="Eski duvarı sil" onPress={() => forget(past)} /> : null}
          {mode ? <RoundButton icon="close" label="Kapat" onPress={quit} /> : null}
        </>
      }>
      {mode === 'ciz' ? (
        <Draw held={held} cut={cut} when={when} base={base?.sketch ?? NONE} who={who?.name ?? ''} onSend={(sketch, half) => send('cizim', { sketch, ...(half ? { half } : {}), ...(base ? { of: base.id } : {}) })} onClose={quit} />
      ) : mode === 'yaz' ? (
        <Write held={held} cut={cut} when={when} onSend={text => send('not', { text })} onKeep={text => void change(addNote(text)).then(() => { feel('onay'); back(); }, () => tell('Kaydedilemedi', 'Tekrar dene.'))} onClose={quit} />
      ) : past ? (
        <OldWall wall={past} now={now} width={width - 32} />
      ) : pair.stage === 'davet' && !kod ? (
        <Waiting state={state} now={now} running={focused}>{doors}</Waiting>
      ) : !paired || calling ? (
        <Connect state={state} now={now} running={focused} link={kod ?? ''} old={calling ? call?.old : undefined}>{doors}</Connect>
      ) : mode === 'cek' ? (
        <Shoot when={when} onSend={photo => send('foto', { photo })} onClose={back} />
      ) : mode === 'sarki' ? (
        <SendSong id={song} who={who.name} when={when} onSend={(x, photo) => send('sarki', { text: songText(x), photo })} onClose={back} />
      ) : (
        <Scroll contentContainerStyle={[s.list, { gap: 14, paddingBottom: room }]} keyboardShouldPersistTaps="handled">
          {mode === 'kutu' ? (
            <BoxTime now={now} onClose={back} onPick={open => { setBox(open); setMode(''); }} />
          ) : (
            <>
              {box ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name="gift" size={26} color={C.sun} />
                  <View style={{ flex: 1 }}>
                    <Bright style={s.strong}>İçine ne koyuyorsun? {opensAt(box, now)}.</Bright>
                  </View>
                  <RoundButton icon="close" label="Kutudan vazgeç" size={36} onPress={() => setBox(0)} />
                </View>
              ) : null}
              {/* İkinizin peti aynı göğün altında */}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, height: 158 }}>
                {meteors ? <MeteorTouch from={meteors} /> : null}
                <Buddy state={state} now={now} width={98} running={focused} mate={1} />
                <Nest state={state} now={now} running={focused} />
                <Friend who={who!} width={98} running={focused && state.motion} />
                {/* Arkadaşın az önce katıldı: gölgenin yerine peti geldi */}
                <Once on={paired}>
                  <Burst what="kalp" size={22} />
                </Once>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <Act icon="camera-outline" name="Çek" onPress={() => setMode('cek')} />
                <Act icon="draw" name="Çiz" onPress={() => setMode('ciz')} />
                <Act icon="pencil-outline" name="Yaz" onPress={() => setMode('yaz')} />
                <Act icon="music-note-outline" name="Şarkı" onPress={() => setMode('sarki')} />
                {box ? null : <Act icon="gift-outline" name="Kutu" label="Sürpriz kutu" onPress={() => setMode('kutu')} />}
              </View>
              <Segment options={[{ id: 'duvar', name: 'Duvar' }, { id: 'liste', name: 'Liste', news: !!pair.unseen }, { id: 'biz', name: 'Biz' }]} value={tab} onChange={setTab} />
            </>
          )}
          {drawing && tab !== 'liste' ? (
            <Rise style={{ borderRadius: 24, overflow: 'hidden', alignSelf: 'center' }}>
              <Scene drawing={drawing} width={w} height={h} running={focused && state.motion} />
            </Rise>
          ) : null}
          {tab === 'duvar' ? (
            <>
              <MangalaCard state={state} now={now} />
              {items.map(x => (
                <Entry key={x.id} item={x} who={who} now={now} width={width - 32} fresh={!x.mine && x.at > (since.current ?? now)} half={isHalf(x, pair.items)} onContinue={() => finish(x.id)} />
              ))}
              {!items.length && !drawing ? (
                <Empty title="Duvar boş" line={`İlk çizimi ${state.pet.name} götürsün.`} pill="Çiz" pillIcon="draw" onPress={() => setMode('ciz')}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {[-5, 2, -2].map((turn, i) => <View key={i} style={{ width: 84, height: 104, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.ink + '4D', backgroundColor: C.card, transform: [{ rotate: `${turn}deg` }] }} />)}
                  </View>
                </Empty>
              ) : null}
              {items.filter(x => !isLine(x)).length >= KEPT ? <Text style={[s.soft, { textAlign: 'center' }]}>Duvarda son {KEPT} şey durur.</Text> : null}
              {allowed ? null : (
                <Card style={{ gap: 10 }}>
                  <Text style={s.body}>Bildirim izni verirsen {who.name} bir şey gönderince haberin olur.</Text>
                  <Pill text="İzin ver" icon="bell-outline" onPress={() => ask()} />
                </Card>
              )}
              {doors}
            </>
          ) : tab === 'liste' ? (
            <SharedList state={state} who={who} />
          ) : (
            <>
              {/* Dört resim: kavuşma (günü seçildiyse), yürüyüş, çiçek; ardından misafirlik ve hediye. Ayarlar başlıktaki düğmenin ardında */}
              {/* Kavuşma günü: resimlerin üstüne binmeyen küçük bir düğme, kendi satırında sağda */}
              {picking ? null : (
                <View style={{ alignSelf: 'flex-end', marginBottom: -4 }}>
                  <Press onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={pair.meet ? 'Kavuşma gününü değiştir' : 'Kavuşma gününü seç'} renderToHardwareTextureAndroid style={[s.pill, paint(), { minHeight: 44, paddingHorizontal: 14 }]}>
                    <Icon name="calendar-heart" size={17} />
                    <Text style={[s.pillText, { fontSize: 14, color: C.ink }]}>{pair.meet ? 'Günü değiştir' : 'Gün seç'}</Text>
                  </Press>
                </View>
              )}
              <Reunion state={state} now={now} width={width - 32} running={focused && state.motion} choosing={picking} setChoosing={setPicking} onPick={day => send('gun', { text: day })} />
              {walking ? <Walking state={state} who={who} now={now} width={width - 32} running={focused && state.motion} /> : null}
              <Flower state={state} now={now} width={width - 32} running={focused && state.motion} />
              <Visit state={state} who={who} now={now} send={send} />
              <Gifts state={state} who={who} send={send} />
            </>
          )}
          <UndoRoom />
        </Scroll>
      )}
      {setting && paired ? (
        <Sheet label={`${who.name}, ayarlar`} onClose={() => setSetting(false)}>
          <Text style={s.h2} accessibilityRole="header">{who.name}</Text>
          <Me pair={pair} />
          <WalkSwitch state={state} who={who} now={now} />
          {/* Geri alınamaz: sessizce en altta durur, basınca önce sorulur */}
          <Tap onPress={() => { setSetting(false); drop(); }} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
            <Text style={[s.strong, { color: C.late }]}>Bağlantıyı kes</Text>
          </Tap>
        </Sheet>
      ) : null}
      {mode ? null : <Undo />}
    </Screen>
  );
}
