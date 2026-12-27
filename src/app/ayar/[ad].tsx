import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Image, Keyboard, Linking, PermissionsAndroid, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';

import Panom, { type App } from '../../../modules/panom-yerel';
import { TICKET, readBag } from '@/core/bilet-is';
import { LOOKS, itemOf } from '@/core/catalog';
import { SPOTIFY, heartOf, upcoming } from '@/core/panels';
import { addDays, amount } from '@/core/plan';
import { readPhoto, sweepPhotos, writePhoto } from '@/core/photos';
import { addCapsule, addCountdown, addHabit, allowHide, dayKey, dropCapsule, dropCountdown, dropHabit, dropPhoto, dropQuote, dropShortcut, fromKey, readState, setHigh, setGoal, setPet, setSkin, streakOf, useLoaded, useStore, type State } from '@/core/store';
import { awaited, awaitedText } from '@/core/sayim';
import { allThemes } from '@/core/themes';
import { HEIGHTS, MONTHS } from '@/core/weather';
import { change } from '@/core/widgets';
import { AddLine, Choice, DatePicker, Group, Line, Permission, SlowCard, Stepper, Toggle, Typing, Undo, useKeep, useNotify } from '@/ui/form';
import { Flights, Shows } from '@/ui/defter';
import { Lessons } from '@/ui/ders';
import { Cards } from '@/ui/devre';
import { Tags } from '@/ui/etiket';
import { Spending } from '@/ui/harcama';
import { C, Drop, Icon, PAD, Pill, RoundButton, Screen, UndoRoom, paint, s } from '@/ui/kit';
import { ask, tell } from '@/ui/sor';
import { Press, Tap, usePage } from '@/ui/motion';
import { Mini, isCounted, pinHelp, Preview, pin, usePlaced } from '@/ui/preview';
import { SpotifyBox } from '@/ui/spotify';
import { WheelEditor } from '@/ui/wheel';
import { Sample } from '@/ui/vitrin';
import { DayLine, GardenSettings, ListSettings, MeetSettings, PairSettings, WalkSettings } from '@/ui/yalniz';

const set = (part: Partial<State>) => (x: State): State => ({ ...x, ...part });

export default function Settings() {
  usePage(); // renk ve yazı tipi değişince yenilenir
  const { ad } = useLocalSearchParams<{ ad: string }>();
  const loaded = useLoaded();
  const entry = itemOf(ad);
  const { width } = useWindowDimensions();
  const placed = usePlaced();
  // İzin ekranından dönünce örnek ve izin satırı yeniden okunur
  const [stamp, setStamp] = useState(0);
  const again = useCallback(() => setStamp(x => x + 1), []);
  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/widgetlar')), []);
  useEffect(() => {
    if (!loaded) readState().catch(() => undefined);
    const app = AppState.addEventListener('change', x => x === 'active' && again());
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => {
      app.remove();
      back.remove();
    };
  }, [loaded, again, close]);
  if (!entry) return <Screen title="Widget bulunamadı" right={<RoundButton icon="close" label="Kapat" onPress={close} />}>{null}</Screen>;
  if (!loaded) return <Screen title={entry.title}>{null}</Screen>;
  const Body = BODIES[entry.name];
  const w = Math.min(entry.w, width - 56);
  const put = async () => {
    if (!(await pin(entry.name))) pinHelp();
  };
  return (
    <Screen title={entry.title} right={<RoundButton icon="close" label="Kapat" onPress={close} />}>
      <Typing>
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 6 }}>
          <Preview name={entry.name} width={Math.round(w)} height={entry.h} stamp={stamp} />
          {/* Telefon cevap verene kadar yeri boş durur: düğme gelip yazıya dönmesin */}
          <View style={{ height: 44, justifyContent: 'center' }}>
            {placed[entry.name] ? (
              <View key="var" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="check" size={18} color={C.accent} />
                <Text style={[s.soft, { fontSize: 15, marginRight: 4 }]}>Ana ekranında</Text>
                <RoundButton icon="plus" label="Bir tane daha ekle" size={40} onPress={put} />
              </View>
            ) : isCounted() ? <Pill key="yok" text="Ana ekrana ekle" icon="plus" strong onPress={put} /> : null}
          </View>
        </View>
        <Look name={entry.name} w={entry.w} h={entry.h} />
        {Body ? <Body again={again} stamp={stamp} /> : null}
        <UndoRoom />
      </Typing>
      <Undo low />
    </Screen>
  );
}

/** Her widget'ta ortak: görünüm, renk, zemin. Kendi kaydı boşken görünümler örnekle çizilir, yoksa hepsi aynı boş kart olurdu */
function Look({ name, w, h }: { name: string; w: number; h: number }) {
  const state = useStore();
  const skin = state.skins[name] ?? {};
  const looks = LOOKS[name];
  /** Örnekle çizilen görünümler */
  const [samples, setSamples] = useState<number[]>([]);
  const put = (part: typeof skin) => change(setSkin(name, part), [name]);
  // Üçüncünün ucu görünsün ki sıranın kaydığı anlaşılsın
  const k = ((looks?.length ?? 0) > 2 ? 116 : 126) / Math.max(w, h);
  const themes = allThemes();
  return (
    <>
      {looks ? (
        <Group title="Görünüm">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {looks.map((title, i) => {
              const on = (skin.look ?? 0) === i;
              return (
                <Tap key={title} onPress={() => put({ look: i })} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={title} style={{ alignItems: 'center', gap: 8, padding: 6, borderRadius: 18, borderWidth: 2, borderColor: on ? C.accent : 'transparent' }}>
                  <Mini name={name} look={i} w={w} h={h} k={k} shop onSample={is => setSamples(old => (old.includes(i) === is ? old : is ? [...old, i] : old.filter(x => x !== i)))} />
                  <Text style={[s.soft, on && { color: C.ink, fontWeight: '600' }]}>{title}</Text>
                  {samples.includes(i) ? <View><Sample /></View> : null}
                </Tap>
              );
            })}
          </ScrollView>
        </Group>
      ) : null}
      <Group title="Renk" amount={themes.find(t => t.id === skin.theme)?.name ?? 'Ortak tema'}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD }} contentContainerStyle={{ gap: 8, paddingHorizontal: PAD - 4 }}>
          {[undefined, ...themes].map(t => (
            <Press key={t?.id ?? ''} onPress={() => put({ theme: t?.id })} accessibilityRole="radio" accessibilityState={{ checked: skin.theme === t?.id }} accessibilityLabel={t?.name ?? 'Ortak tema'} style={{ padding: 4, borderRadius: 26, borderWidth: 2, borderColor: skin.theme === t?.id ? C.accent : 'transparent' }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', ...(t ? { backgroundImage: `linear-gradient(150deg, ${t.ground[0]}, ${t.ground[2]})`, boxShadow: C.edge } : paint()) }}>
                {t ? <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: t.accent }} /> : <Icon name="link-variant" size={18} />}
              </View>
            </Press>
          ))}
        </ScrollView>
        {name === 'UfukWidget' ? null : <Toggle title="Zemini kaldır" value={!!skin.bare} onChange={bare => put({ bare })} />}
      </Group>
    </>
  );
}

function Weather() {
  const { place } = useStore();
  return (
    <Group title="Konum">
      <Text style={s.body}>{place.name}</Text>
      {place.gps ? null : <Text style={s.soft}>Konum izni verirsen bulunduğun yere göre kendi değişir.</Text>}
      <Pill text="Hava sayfası" icon="map-marker-outline" onPress={() => router.dismissTo('/hava')} />
    </Group>
  );
}

const Rates = () => (
  <>
    <Tags />
    <Text style={[s.soft, { paddingHorizontal: 4 }]}>Altın, kuyumcu fiyatı değildir.</Text>
  </>
);

type Props = { again: () => void; stamp: number };

const SPANS = [{ id: 1, name: '1 ay' }, { id: 6, name: '6 ay' }, { id: 12, name: '1 yıl' }];
const longDay = (key: string) => { const d = fromKey(key); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
function Capsules() {
  const { capsules } = useStore();
  const [value, setValue] = useState('');
  /** Açılacağı gün ve onu seçen düğme: kaç ay sonra, 0 takvimden, -1 daha seçilmedi */
  const [at, setAt] = useState({ day: '', by: -1 });
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState('');
  useKeep(value.trim() && 'Yazdığın');
  const today = dayKey(Date.now());
  const after = (months: number) => {
    const d = new Date();
    const [y, m] = [d.getFullYear(), d.getMonth() + months];
    // 31'i olmayan ayda son güne iner
    return dayKey(new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate()), 12).getTime());
  };
  const choose = (by: number) => {
    setError('');
    setChoosing(!by && !choosing);
    if (by) return setAt({ day: after(by), by });
    // Takvim klavyenin üstüne sığmaz
    Keyboard.dismiss();
    if (at.by) setAt({ day: '', by: 0 });
  };
  const seal = async () => {
    // Sessizce kesilse açıldığı güne kadar bilinmezdi
    if (value.trim().length > 5000) return setError(`Kapsül en çok 5.000 harf olur, ${amount(value.trim().length - 5000)} harf uzun`);
    if (at.day <= today) return setError('Bugünden sonraki bir gün seç');
    setError('');
    await change(addCapsule({ text: value.trim(), made: today, date: at.day }));
    setValue('');
    setAt({ day: '', by: -1 });
  };
  // Açılmış kapsül geri alınır; kapalı olanın içi bir daha görülmeyeceği için sorulur
  const drop = async (id: number) => {
    const sealed = (capsules.find(c => c.id === id)?.date ?? '') > dayKey(Date.now());
    if (!sealed || (await ask({ title: 'Kapsül silinsin mi?', line: 'İçindeki not açılmadan gider.', yes: 'Sil', late: true }))) change(dropCapsule(id));
  };
  return (
    <>
      <Group title="Yeni kapsül">
        <TextInput value={value} onChangeText={setValue} multiline placeholder="Gelecekteki kendine yaz" placeholderTextColor={C.hint} selectionColor={C.accent} style={[s.field, { minHeight: 96, maxHeight: 260, paddingVertical: 14, textAlignVertical: 'top' }]} />
        <Choice options={[...SPANS, { id: 0, name: at.day && !at.by ? longDay(at.day).slice(0, -5) : 'Gün seç' }]} value={at.by} onChange={choose} />
        {choosing ? <DatePicker value={at.day || addDays(today, 1)} from={addDays(today, 1)} onPick={day => { setAt({ day, by: 0 }); setChoosing(false); }} /> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Pill text="Mühürle" icon="email-seal-outline" strong disabled={!value.trim() || !at.day} onPress={seal} />
        <Text style={s.soft}>{at.day ? `${longDay(at.day)} açılacak. O güne kadar burada da görünmez.` : 'Mühürlenen not, günü gelene kadar burada da görünmez.'}</Text>
      </Group>
      {capsules.length ? (
        <Group title="Kapsüllerin">
          {capsules.map(c => (
            <Line key={c.id} title={c.date <= today ? c.text : 'Mühürlü'} detail={c.date <= today ? `${longDay(c.date)} açıldı` : `${longDay(c.date)} açılacak`} onDrop={() => drop(c.id)} />
          ))}
        </Group>
      ) : null}
    </>
  );
}

const DailyLink = () => (
  <Group title="Öneriler">
    <Pill text="Önerileri seç" icon="cog-outline" onPress={() => router.push('/ayarlar')} />
  </Group>
);
const GoalLink = () => (
  <Group title="Hedeflerin">
    <Pill text="Bugün sayfası" icon="white-balance-sunny" onPress={() => router.dismissTo('/')} />
  </Group>
);
/** Petin seyrek değişen ayarları; günlük olanlar kendi sayfasındadır */
function PetCare() {
  const { pet } = useStore();
  const usual = PET_NAMES[pet.kind];
  return (
    <>
      <Group title="Adı">
        {/* Her harfte saklanır: klavye açıkken sayfadan çıkanın yazdığı gitmesin */}
        <TextInput key={pet.kind} defaultValue={pet.name} maxLength={16} placeholder="Adı" placeholderTextColor={C.hint} onChangeText={name => change(setPet({ name: name.trim() || usual }))} style={s.field} accessibilityLabel="Petin adı" />
      </Group>
      <Group>
        <Toggle title="Ufuk’ta dolaşsın" detail="Arada Ufuk’un tepelerine çıkar." value={pet.visit} onChange={visit => change(setPet({ visit }))} />
        <Toggle title="Saklambaç oynasın" detail="Günde bir kez bir widget’ın arkasına saklanır. Bulana 2 kurabiye." value={pet.hide.on} onChange={on => change(allowHide(on))} />
      </Group>
      <Group title="Bakım">
        <Pill text="Pet sayfası" icon="paw-outline" onPress={() => router.dismissTo('/pet')} />
      </Group>
    </>
  );
}
const PET_NAMES = { claude: 'Claude', kedi: 'Piksel', yak: 'Ironing' };

const Dusk = () => (
  <>
    <Weather />
    <Text style={[s.soft, { paddingHorizontal: 4 }]}>Bulutlara göre kaba bir tahmindir.</Text>
  </>
);

/** Satırdaki “Her yıl”: sonradan da açılıp kapanır, tarihin kendisi değişmez */
const Each = ({ on, name, onPress }: { on: boolean; name: string; onPress: () => void }) => (
  <Press onPress={onPress} hitSlop={6} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`Her yıl: ${name}`} renderToHardwareTextureAndroid style={[s.pill, paint(on), { minHeight: 36, borderRadius: 18, paddingHorizontal: 13 }]}>
    <Text style={[s.pillText, { fontSize: 14, color: on ? C.onAccent : C.soft }]}>Her yıl</Text>
  </Press>
);
function Countdowns() {
  const state = useStore();
  const now = Date.now();
  const left = new Map(upcoming(state, now).map(c => [c.id, c.left]));
  return (
    <DayLine placeholder="14 Mart’ta doğum günü" read={text => awaitedText(awaited(text, Date.now()))} items={text => awaited(text, Date.now())} add={({ name, yearly }, date) => void change(addCountdown({ name, date, yearly, from: dayKey(now) }))}>
      {state.countdowns.map(c => {
        const d = fromKey(c.date);
        const n = left.get(c.id);
        const year = c.yearly || (n != null && n < 365) ? '' : ` ${d.getFullYear()}`;
        return <Line key={c.id} title={c.name} detail={`${d.getDate()} ${MONTHS[d.getMonth()]}${year}, ${n == null ? 'geçti' : n ? `${n} gün` : 'bugün'}`} right={<Each on={c.yearly} name={c.name} onPress={() => change(x => ({ ...x, countdowns: x.countdowns.map(q => (q.id === c.id ? { ...q, yearly: !q.yearly } : q)) }))} />} onDrop={() => change(dropCountdown(c.id))} />;
      })}
    </DayLine>
  );
}

function Agenda({ again, stamp }: Props) {
  const [granted, setGranted] = useState(true);
  useEffect(() => {
    PermissionsAndroid.check('android.permission.READ_CALENDAR').then(setGranted);
  }, [stamp]);
  const ask = async () => {
    const r = await PermissionsAndroid.request('android.permission.READ_CALENDAR');
    if (r === 'never_ask_again') await Linking.openSettings();
    await change(x => x, ['AjandaWidget', 'HalkaWidget', 'SimdiWidget']);
    again();
  };
  return <Permission granted={granted} why="Telefonunda görünen bütün takvimler gelir. Panom okuduklarını telefonun dışına göndermez." onAsk={ask} />;
}
/** Bilette, sınav sabahı bakılacaklar */
function Tickets(props: Props) {
  const { bag, skins } = useStore();
  return (
    <>
      {skins.AjandaWidget?.look === TICKET ? (
        <Group title="Sınav sabahı bakacakların">
          {/* Her harfte saklanır: klavye açıkken sayfadan çıkanın yazdığı gitmesin */}
          <TextInput defaultValue={bag.list.join(', ')} maxLength={80} placeholder="Boşsa bilette görünmez" placeholderTextColor={C.hint} onChangeText={line => change(x => ({ ...x, bag: { ...x.bag, list: readBag(line) } }), ['AjandaWidget'])} style={s.field} accessibilityLabel="Sınav sabahı bakacakların, en çok üç, virgülle" />
          <Text style={s.soft}>En çok üç, aralarına virgül.</Text>
        </Group>
      ) : null}
      <Agenda {...props} />
    </>
  );
}

function Flight() {
  const { flight } = useStore();
  const put = (part: Partial<State['flight']>) => change(x => ({ ...x, flight: { ...x.flight, ...part } }));
  return (
    <>
      <Group title="Kaç metrede uçuyorsun?">
        <Choice options={HEIGHTS.map(id => ({ id, name: id === 120 ? '120 m, sınır' : `${id} m` }))} value={flight.high} onChange={high => change(setHigh(high))} />
      </Group>
      <Group title="Uçuş sınırların">
        <Stepper label="En çok rüzgâr" unit="m/s" value={flight.wind} min={2} max={25} onChange={wind => put({ wind })} />
        <Stepper label="En çok hamle" unit="m/s" value={flight.gust} min={3} max={35} onChange={gust => put({ gust })} />
        <Stepper label="En az görüş" unit="km" value={flight.sight} min={1} max={10} onChange={sight => put({ sight })} />
        <Stepper label="En çok yağış olasılığı" unit="%" value={flight.rain} min={5} max={100} step={5} onChange={rain => put({ rain })} />
      </Group>
      <Text style={[s.soft, { paddingHorizontal: 4 }]}>Rüzgâr yerden {flight.high} metre içindir{flight.high === 10 ? ', yukarıda daha güçlü olur' : ', hamle 10 metre için'}. Uçuş izni ve yasak bölge bilgisi içermez.</Text>
    </>
  );
}

function Water() {
  const { water } = useStore();
  return (
    <Group>
      <Stepper label="Günlük hedef" unit="bardak" value={water.goal} min={2} max={16} onChange={v => change(setGoal(v))} />
    </Group>
  );
}

function Habits() {
  const { habits } = useStore();
  const drop = (id: number) => change(dropHabit(id));
  return (
    <Group title="Alışkanlıkların">
      <AddLine placeholder="Spor, kitap, ilaç…" max={24} onAdd={v => change(addHabit(v))} disabled={habits.length >= 12} />
      {habits.map(h => (
        <Line key={h.id} title={h.name} detail={`${streakOf(h, Date.now())} gün seri, toplam ${h.days.length} gün`} onDrop={() => drop(h.id)} />
      ))}
    </Group>
  );
}

function Focus({ stamp }: Props) {
  const { focus, spotify } = useStore();
  const [granted, ask] = useNotify(stamp);
  const put = (part: Partial<State['focus']>) => change(x => ({ ...x, focus: { ...x.focus, ...part } }));
  return (
    <>
      <Group>
        <Stepper label="Çalışma" unit="dk" value={focus.work} min={5} max={120} step={5} onChange={work => put({ work })} />
        <Stepper label="Mola" unit="dk" value={focus.rest} min={1} max={60} onChange={rest => put({ rest })} />
        {focus.phase === 'idle' ? null : <Text style={s.soft}>Yeni süre sonraki turda başlar.</Text>}
      </Group>
      <Group title="Odaklanınca müzik">
        {spotify.user ? (
          <>
            <Choice options={[{ id: '', name: 'Kapalı' }, ...spotify.lists.map(x => ({ id: x.uri, name: x.name }))]} value={focus.music} onChange={music => put({ music })} />
            <Text style={s.soft}>Sayaç başlayınca çalar, molada susar.</Text>
          </>
        ) : (
          <>
            <Text style={s.soft}>Spotify’ı bağlarsan sayaç başlayınca seçtiğin liste çalar.</Text>
            <Pill text="Spotify’ı bağla" icon="spotify" onPress={() => router.push('/ayar/ListeWidget')} />
          </>
        )}
      </Group>
      <Permission granted={granted} why="Süre dolunca telefonun haber verir." onAsk={ask} />
    </>
  );
}

function Music({ stamp }: Props) {
  const { spotify } = useStore();
  const granted = useMemo(() => Panom?.hasMediaAccess() ?? false, [stamp]);
  const media = useMemo(() => (granted ? Panom?.media() : null), [granted, stamp]);
  return (
    <>
      {granted ? <SlowCard /> : null}
      <SpotifyBox />
      {media && !(spotify.user && media.app === SPOTIFY) && !heartOf(media) ? <Text style={[s.soft, { paddingHorizontal: 4 }]}>Çalan uygulamada beğeni düğmesi yok, o yüzden kalp görünmüyor.</Text> : null}
      <Permission granted={granted} label="Bildirim erişimini aç" why="Şarkı adı ve kapağı için gerekir. Panom yalnızca çalan oynatıcıya bakar, öteki bildirimlerini okumaz." onAsk={() => Panom?.openMediaAccess()} />
      {granted ? null : (
        <Group title="Panom gri görünüyorsa">
          <Text style={s.body}>Mağaza dışından kurulan uygulamalarda Android bu izni baştan kilitler.</Text>
          <Text style={s.soft}>1. Önce yukarıdaki düğmeden izni açmayı bir kez dene.{'\n'}2. Aşağıdaki düğmeyle uygulama bilgilerini aç.{'\n'}3. Sağ üstteki üç noktadan “Kısıtlanmış ayarlara izin ver”i seç.{'\n'}4. Buraya dönüp izni yeniden aç.</Text>
          <Pill text="Uygulama bilgileri" icon="information-outline" onPress={() => Panom?.openAppInfo()} />
        </Group>
      )}
    </>
  );
}

function Thumb({ id }: { id: number }) {
  const [data, setData] = useState<string | null>(null);
  useEffect(() => {
    readPhoto(id).then(setData);
  }, [id]);
  return data ? <Image source={{ uri: `data:image/jpeg;base64,${data}` }} style={{ width: 56, height: 56, borderRadius: 12 }} /> : <View style={{ width: 56, height: 56 }} />;
}

function Photos() {
  const { photos } = useStore();
  const [busy, setBusy] = useState(false);
  // Silinen resim, geri alınabildiği sürece durur
  useEffect(() => void readState().then(x => sweepPhotos(x)).catch(() => undefined), []);
  const add = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 12 - photos.length });
    if (r.canceled) return;
    setBusy(true);
    let failed = 0;
    for (const a of r.assets) {
      try {
        const base64 = await Panom!.shrinkPhoto(a.uri, 900);
        const id = Date.now() + Math.floor(Math.random() * 1000);
        await writePhoto(id, base64);
        await change(x => ({ ...x, photos: [...x.photos, { id, text: '' }], photo: x.photos.length }));
      } catch {
        failed++;
      }
    }
    setBusy(false);
    if (failed) tell('Bazı fotoğraflar eklenemedi', `${failed} fotoğraf okunamadı.`);
  };
  return (
    <Group title="Fotoğraflar">
      {photos.map(p => (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Thumb id={p.id} />
          <TextInput
            defaultValue={p.text}
            maxLength={40}
            placeholder="Yazı ekle"
            placeholderTextColor={C.hint}
            onChangeText={v => change(x => ({ ...x, photos: x.photos.map(q => (q.id === p.id ? { ...q, text: v.trim() } : q)) }), ['FotografWidget'])}
            style={[s.field, { flex: 1, minWidth: 0 }]}
          />
          <Drop label={p.text || 'Fotoğraf'} onPress={() => change(dropPhoto(p.id))} />
        </View>
      ))}
      {busy ? <ActivityIndicator color={C.accent} /> : <Pill text={photos.length ? 'Fotoğraf ekle' : 'Fotoğraf seç'} icon="image-plus" strong disabled={photos.length >= 12 || !Panom} onPress={add} />}
    </Group>
  );
}

function Quotes() {
  const { quotes } = useStore();
  return (
    <Group title="Kendi sözlerin">
      <AddLine placeholder="Bir söz yaz" max={140} onAdd={v => change(x => ({ ...x, quotes: [...x.quotes, v], quote: 0 }))} disabled={quotes.length >= 100} />
      {quotes.length ? null : <Text style={s.soft}>Söz eklemezsen her gün bir atasözü gelir.</Text>}
      {quotes.map((q, i) => (
        <Line key={i + q} title={q} onDrop={() => change(dropQuote(i))} />
      ))}
    </Group>
  );
}

const Wheel = () => (
  <Group title="Sorular">
    <WheelEditor />
  </Group>
);

function AppIcon({ id }: { id: string }) {
  const [data, setData] = useState<string | null>(null);
  useEffect(() => {
    Panom?.appIcon(id).then(setData);
  }, [id]);
  return data ? <Image source={{ uri: `data:image/png;base64,${data}` }} style={{ width: 40, height: 40 }} /> : <View style={{ width: 40, height: 40 }} />;
}

function Shortcuts() {
  const { shortcuts } = useStore();
  const [apps, setApps] = useState<App[] | null>(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!Panom) return setApps([]);
    Panom.apps().then(list => setApps(list.sort((a, b) => a.name.localeCompare(b.name, 'tr'))));
  }, []);
  const put = (list: State['shortcuts']) => change(set({ shortcuts: list }));
  const torch = shortcuts.some(x => x.kind === 'torch');
  const full = shortcuts.length >= 8;
  const q = query.trim().toLocaleLowerCase('tr');
  const chosen = new Set(shortcuts.map(x => (x.kind === 'app' ? x.id : '')));
  const found = (apps ?? []).filter(a => !chosen.has(a.id) && a.name.toLocaleLowerCase('tr').includes(q));
  return (
    <>
      <Group title="Widget’takiler">
        {shortcuts.map((x, i) => (
          <Line key={x.kind === 'app' ? x.id : 'torch'} title={x.kind === 'app' ? x.name : 'Fener'} left={x.kind === 'app' ? <AppIcon id={x.id} /> : <View style={{ width: 40, alignItems: 'center' }}><Icon name="flashlight" size={26} /></View>} onDrop={() => change(dropShortcut(i))} />
        ))}
        {torch ? null : <Pill text="Feneri ekle" icon="flashlight" disabled={full} onPress={() => put([{ kind: 'torch' }, ...shortcuts])} />}
        {full ? <Text style={s.soft}>En çok 8 kısayol olur.</Text> : null}
      </Group>
      <Group title="Uygulama ekle">
        <TextInput value={query} onChangeText={setQuery} placeholder="Uygulama ara" placeholderTextColor={C.hint} style={s.field} />
        {apps ? null : <ActivityIndicator color={C.accent} />}
        {found.slice(0, q ? 20 : 12).map(a => (
          <Tap key={a.id} disabled={full} onPress={() => put([...shortcuts, { kind: 'app', id: a.id, name: a.name }])} accessibilityRole="button" accessibilityLabel={`${a.name} ekle`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, opacity: full ? 0.4 : 1 }}>
            <AppIcon id={a.id} />
            <Text style={[s.body, { flex: 1 }]}>{a.name}</Text>
            <Icon name="plus" color={C.soft} />
          </Tap>
        ))}
        {apps && found.length > (q ? 20 : 12) ? <Text style={s.soft}>Kalanlar için ara.</Text> : null}
      </Group>
    </>
  );
}

const BODIES: Record<string, ((p: Props) => React.ReactNode) | undefined> = {
  SaatHavaWidget: Weather,
  GunesAyWidget: Weather,
  GeriSayimWidget: Countdowns,
  AjandaWidget: Tickets,
  DersWidget: Lessons,
  UcusWidget: Flight,
  KurWidget: Rates,
  SuWidget: Water,
  BolumWidget: Shows,
  IkimizWidget: PairSettings,
  OrtakWidget: ListSettings,
  KavusmaWidget: MeetSettings,
  YuruyusWidget: WalkSettings,
  CicekWidget: GardenSettings,
  DefterWidget: Flights,
  AliskanlikWidget: Habits,
  HarcamaWidget: Spending,
  OdakWidget: Focus,
  MuzikWidget: Music,
  FotografWidget: Photos,
  SozWidget: Quotes,
  CarkWidget: Wheel,
  KisayolWidget: Shortcuts,
  DevreWidget: Cards,
  UfukWidget: Weather,
  RuzgarWidget: Weather,
  BatimWidget: Dusk,
  KapsulWidget: Capsules,
  CumleWidget: Weather,
  SimdiWidget: Agenda,
  HalkaWidget: Agenda,
  YildizWidget: Habits,
  AltinWidget: Flight,
  PetWidget: PetCare,
  GununWidget: DailyLink,
  HedefWidget: GoalLink,
  ListeWidget: SpotifyBox,
};
