import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BackHandler, Dimensions, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOST_JOB_TEXT, type Box } from '@/core/anla';
import { SPENDS } from '@/core/harcama';
import { UNTOUCHED, aimOf, dayText, fresher, goalText, hasTopics, inBox } from '@/core/hedef';
import { MOST_TOPICS, leftOut, planText, stepsOf, withSteps } from '@/core/konu';
import { NEW, addJobs, addressOf, badTime, jobsOf, paramsOf, retype, wholeOf, type Said } from '@/core/kutu';
import { REPEATS, addDays, canWait, dayName, dayNames, maskTime, nextName, ringsAt, timeOn, todayAt, unsaved } from '@/core/plan';
import { trackIn } from '@/core/sarki';
import { outlook } from '@/core/scenes';
import { HOUR, deg, nowOf, wordOf } from '@/core/weather';
import { addGoal, addNote, dayKey, dropGoal, fromKey, editGoal, editNote, editTodo, moveTodos, useLoaded, usePick, useStore, type State } from '@/core/store';
import { change } from '@/core/widgets';
import { Glass } from '@/ui/cam';
import { Bit, Choice, DatePicker, Strip, Toggle, Understood, Undo, askLoss, jobBox, useKeep, useNotify, type JobPart } from '@/ui/form';
import { SpendForm } from '@/ui/harcama';
import { OwnList } from '@/ui/ortak';
import { C, Pill, s, useHold } from '@/ui/kit';
import { Rise, Tap } from '@/ui/motion';
import { answered, ask, asking } from '@/ui/sor';
import { Sky } from '@/ui/svg';
import { WheelEditor } from '@/ui/wheel';

type Kind = 'is' | 'not' | 'hedef';
const KINDS: { id: Kind; name: string }[] = [
  { id: 'is', name: 'İş' },
  { id: 'not', name: 'Not' },
  { id: 'hedef', name: 'Hedef' },
];

/** Klavye zaten açıkken kurulan kutu onun açıldığını duymaz, arkasında kalırdı: ilk haberine kadar klavyenin üstünde durur */
function useOpenKeys(): number {
  const [high, setHigh] = useState(() => { const keys = Keyboard.metrics?.(); return keys ? Math.max(0, Dimensions.get('screen').height - keys.screenY) : 0; });
  useEffect(() => {
    const subs = (['keyboardDidShow', 'keyboardDidHide'] as const).map(e => Keyboard.addListener(e, () => setHigh(0)));
    return () => subs.forEach(x => x.remove());
  }, []);
  return high;
}
/** Alttan açılan kutu; boşluğa ya da geri tuşuna basınca kapanır. foot kaymaz, klavye açıkken de görünür */
function Sheet({ onClose, foot, children }: { onClose: () => void; foot?: ReactNode; children: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const keys = useOpenKeys();
  /** Kayan gövdenin ve içindekinin boyu */
  const size = useRef({ high: 0, tall: 0 });
  const { hold, onLayout } = useHold(() => [size.current.tall, size.current.high]);
  const [corners, edge] = [{ borderTopLeftRadius: 32, borderTopRightRadius: 32 }, `inset 0 1px 0 ${C.ink}4D`];
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  });
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', paddingTop: top + 8, marginBottom: keys }}>
      <Tap style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={onClose} accessibilityLabel="Kapat" />
      <Rise style={{ backgroundColor: C.sheet, backgroundImage: C.glass, boxShadow: edge, ...corners, maxHeight: height * 0.86, flexShrink: 1 }}>
        <Glass base={C.sheet} tint={C.sheet + 'B8'} corners={corners} edge={edge} />
        <ScrollView style={{ flexGrow: 0 }} onLayout={e => { size.current.high = e.nativeEvent.layout.height; }} onContentSizeChange={(_w, h) => { size.current.tall = h; }} contentContainerStyle={hold} keyboardShouldPersistTaps="handled">
          <View style={{ padding: 20, paddingBottom: foot ? 4 : bottom + 20, gap: 14 }} onLayout={onLayout}>{children}</View>
        </ScrollView>
        {foot ? <View style={{ gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom + 16 }}>{foot}</View> : null}
      </Rise>
    </KeyboardAvoidingView>
  );
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Anlaşılan gün ve kaç gün kaldığı: "12 Ocak Salı, 14 gün" */
const endText = (key: string, today: string) => {
  const days = Math.round((fromKey(key).getTime() - fromKey(today).getTime()) / 86400000);
  return `${dayName(key, today)}${days > 1 ? `, ${days} gün` : days < 0 ? ', geçti' : ''}`;
};

/** Widget'tan açılan kutu kapanınca ana ekrana, widget'ın yanına dönülür */
const home = () => {
  close();
  BackHandler.exitApp();
};
/** Kaydedilmemiş yazı varken kapanmaz, sorar (useKeep) */
const leave = (held: RefObject<string>) => (held.current ? close() : home());
/** Karar çarkındaki kalem */
const WheelSheet = ({ held }: { held: RefObject<string> }) => (
  <>
    <Sheet onClose={() => leave(held)}>
      <Text style={s.strong}>Karar çarkı</Text>
      <WheelEditor onDone={home} held={held} />
    </Sheet>
    <Undo top />
  </>
);
/** Harcama widget'ındaki “Yaz” */
const SpendSheet = ({ kind, held }: { kind?: string; held: RefObject<string> }) => (
  <Sheet onClose={() => leave(held)}>
    <Text style={s.strong}>Harcama</Text>
    <SpendForm start={SPENDS.find(k => k.id === kind)?.id} onDone={home} held={held} />
  </Sheet>
);

/** Ortak liste widget'ının tek başınaykenki +'sı: kendi listen, arkadaşın görmez */
function ListSheet() {
  const state = useStore();
  /** Uygulamanın içinden açıldı (İkimiz): kapanınca ana ekrana değil o sayfaya dönülür, klavye beklemez */
  const { ic } = useLocalSearchParams<{ ic?: string }>();
  return (
    <>
      <Sheet onClose={ic ? close : home}>
        <Text style={s.strong}>Listem</Text>
        <OwnList state={state} focus={!ic} />
      </Sheet>
      <Undo top />
    </>
  );
}

/** Bu sayfa kapanır, alttaki sekmelerde İkimiz açılır; Redirect ise üstüne ikinci bir sekme takımı koyardı */
function ToPair({ song }: { song: string }) {
  useEffect(() => router.dismissTo({ pathname: '/ikimiz', params: { sarki: song } }), [song]);
  return null;
}

/** Sorunun cevabı bu kadarda yerine gelir: kutu kapanır ya da yenisi kurulur */
const SETTLE = 350;
/** Widget'taki + buraya açılır: panom://ekle?tur=not, tur=is, tur=hedef, tur=cark, tur=liste ya da &cins= ile tur=harcama; düzenlemede &id=, belli bir güne işte &gun=, başka uygulamadan paylaşılınca &metin= */
export default function Add() {
  const asked = addressOf(useLocalSearchParams());
  /** Kaydedilmemiş yazının adı (askLoss), yoksa boş */
  const held = useRef('');
  const [at, open] = useState(asked);
  const { tur, id, gun, metin, cins } = at;
  const now = useRef(at);
  useEffect(() => void (now.current = at), [at]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  /** Gelen adresler sıraya girer */
  const line = useRef(Promise.resolve());
  // Kutu açıkken başka widget'ın +'sına dokunulunca ya da bir şey paylaşılınca yarım yazı sorulmadan gitmez. Vazgeçince adres de geri döner ki aynı + yeniden sorsun
  useEffect(() => {
    if (asked.tur === tur && asked.id === id && asked.gun === gun && asked.metin === metin && asked.cins === cins) return;
    line.current = line.current.then(async () => {
      // Soru ekrandayken paylaşılan kaybolmaz: önce onun cevabı beklenir. Cevap kutuyu kapattıysa yenisi açılır
      if (asking()) await answered().then(() => new Promise(done => setTimeout(done, SETTLE)));
      if (!alive.current) return router.push({ pathname: '/ekle', params: paramsOf(asked) });
      // Art arda paylaşılanlar aynı kutuda toplanır: ilki kaydedilmeden silinmesin
      const next = !held.current && now.current.metin && asked.metin && ![now.current.metin, asked.metin].some(trackIn) ? { ...asked, metin: `${now.current.metin}\n\n${asked.metin}` } : asked;
      if (held.current && !(await ask({ title: `${held.current} silinsin mi?`, line: asked.metin ? 'Paylaşılan yazı açılacak' : undefined, yes: 'Sil', late: true }))) return router.setParams(paramsOf(now.current));
      open(next);
      router.setParams(paramsOf(next));
      await new Promise(done => setTimeout(done, SETTLE));
    }).catch(() => undefined);
  }, [asked.tur, asked.id, asked.gun, asked.metin, asked.cins]);
  const loaded = useLoaded();
  const paired = usePick(s => s.pair.stage === 'bagli');
  if (tur === 'cark') return loaded ? <WheelSheet held={held} /> : null;
  if (tur === 'liste') return loaded ? <ListSheet /> : null;
  if (tur === 'harcama') return loaded ? <SpendSheet key={cins} kind={cins} held={held} /> : null;
  // Spotify'dan paylaşılan şarkı İkimiz'e gider; bağlı değilsen not olur
  const song = trackIn(metin ?? '');
  if (song && !loaded) return null;
  if (song && paired) return <ToPair song={song} />;
  // Düzenlemede eski metin yüklenmeden boş kutu gösterilmez
  return id && !loaded ? null : <Editor key={`${tur}-${id}-${gun}-${metin}`} start={tur === 'is' || tur === 'hedef' ? tur : 'not'} id={id ? Number(id) : undefined} day={gun} shared={metin} held={held} />;
}

/** Kısa kutuda açık duran parça; hedefte sayı, bitiş, konular */
type Part = JobPart | 'sayi' | 'son' | 'konu';
/** Kutunun kendisi yapıştırılanı sessizce keser: sınırı yüksektir, sığmayanı kaydederken yazı söyler (build) */
const BOX = 20000;
/** Not en çok bu kadardır */
const NOTE = 10000;
/** Başka uygulamadan paylaşılanı telefondaki parça burada keser (Share.kt), sonu buraya hiç gelmez */
const CUT = 2000;
/** Son paylaşılan orada mı kesildi: tek başına ya da öncekinin ardına eklenmiş (next) */
const isCut = (v: string) => v.length >= CUT && ['', '\n\n'].includes(v.slice(-CUT - 2, -CUT));
/** Kısa kutudaki sözün satır aralığı */
const TIGHT = 18;

function Editor({ start, id, day: given, shared = '', held }: { start: Kind; id?: number; day?: string; /** Başka uygulamadan paylaşılan yazı */ shared?: string; held: RefObject<string> }) {
  const state = useStore();
  const [kind, setKind] = useState(start);
  const today = dayKey(Date.now());
  const note = kind === 'not' ? state.notes.find(x => x.id === id) : undefined;
  const todo = kind === 'is' ? state.todos.find(x => x.id === id) : undefined;
  const goal = kind === 'hedef' ? state.goals.find(x => x.id === id) : undefined;
  /** Biletin, hatırlatmanın işi silinmiş: kutu açılmaz, Bugün gelir. Açıkken silinirse yazılan gitmesin diye yalnız açılışta bakılır */
  const [gone] = useState(id != null && !note && !todo && !goal);
  useEffect(() => {
    if (gone) router.dismissTo('/');
  }, []);
  const [said, put] = useState<Said>({ ...NEW, text: (note ?? todo)?.text ?? goal?.name ?? shared, ring: ringsAt(todo) });
  const { text, no } = said;
  /** Üç satıra sığmayan iş başından görünür: Android imleci sona koyar, başı kutunun dışında kalırdı. Yalnız açılışta */
  const [caret, setCaret] = useState(id != null && kind !== 'not' && (text.length > 90 || text.split('\n').length > 3) ? { start: 0 } : undefined);
  useEffect(() => setCaret(undefined), []);
  const [error, setError] = useState(isCut(shared) ? 'Yazı uzundu, ilk 2.000 harfi alındı' : '');
  const [busy, setBusy] = useState(false);
  // İş
  /** Takvim açık */
  const [other, setOther] = useState(false);
  /** Elle seçilmeyeni yazı, o da söylemiyorsa kayıtlı işin kendi planı söyler (anla.ts) */
  const own: Pick<Box, 'base' | 'old'> = { base: todo ? { day: todo.day ?? '', time: todo.time ?? '', repeat: todo.repeat ?? '' } : { day: given }, old: todo?.text };
  const [allowed, ask] = useNotify(0);
  /** Kısa kutu */
  const brief = !state.rows;
  const [open, setOpen] = useState<Part>('');
  const go = (x: Part) => {
    // Takvim klavyenin üstüne sığmaz; yazı kutusu olan parçada klavye kalır
    if (x === 'gun' || x === 'son') Keyboard.dismiss();
    setOpen(x);
  };
  const flip = (x: Part) => go(open === x ? '' : x);
  const sentence = jobBox({ said: kind === 'is' ? said : { ...said, off: true }, own, put, open, onOpen: go, may: () => allowed || ask() });
  const { found, plan, ring, timed, when, days, setDay, pick, choose, bits: jobBits, options, told } = sentence;
  /** İşin konduğu ilerideki günün havası */
  const sky = kind === 'is' && plan.day > today ? outlook(state, plan.day, Date.now()) : null;
  /** Saati de yazılan işin o saatteki havası */
  const then = sky && plan.time ? timeOn(plan.day, plan.time) : 0;
  const near = then ? nowOf(state.weather, then) : undefined;
  const hour = near && Math.abs(then - near.at) < 3 * HOUR ? near : undefined;
  /** Anlaşılanların altındaki söz yazarken gelir ve gider: üç satırlık yeri baştan ayrılır ki kutu oynamasın, büyüyünce bir daha küçülmez */
  const [tall, setTall] = useState(3 * TIGHT);
  // Hedef
  /** Kutulara elle yazılanlar */
  const [mine, setMine] = useState(UNTOUCHED);
  /** Kısa kutudan “Hepsi”ne geçildi: hedefin cümlesi orada da okunur, doldurduğu kutular onunla değişir. Doğrudan bütün satırlarla açılan kutuda eskisi gibi okunmaz */
  const [reads, setReads] = useState(false);
  /** Yapıştırılan konular ve onlardan anlaşılan liste; varsa hedefin sayısını o söyler */
  const [topics, setTopics] = useState(goal?.steps?.map(x => x.text).join('\n') ?? '');
  const lines = useMemo(() => stepsOf(topics, goal?.steps?.map(x => x.text)), [topics]);
  const steps = useMemo(() => withSteps(lines, goal?.steps), [lines, goal?.steps]);
  /** Sınırı aşıp dışarıda kalan konu sayısı */
  const over = useMemo(() => (lines.length < MOST_TOPICS ? 0 : leftOut(topics, goal?.steps?.map(x => x.text))), [lines, goal?.steps]);
  /** Kaydedilecek hedef */
  const aim = aimOf(text, mine, Date.now(), goal, kind !== 'hedef' || !(brief || reads));
  const { until: ends } = aim;
  /** Hedefin kutularında duran */
  const shown = { target: mine.target ?? (aim.target ? inBox(aim.target) : ''), unit: mine.unit ?? aim.unit, count: mine.count ?? (goal ? inBox(goal.count) : ''), until: mine.until ?? (ends ? dayText(ends) : '') };
  /** Konulu hedefin sayısı konularıdır; elle yazılmış bir sayı yine de görünür ve sorulmadan silinmez */
  const numbered = [mine.target, mine.unit, mine.count].some(x => x?.trim());
  const written = [text, plan.time, ...Object.values(mine).map(x => x ?? ''), topics];
  const [first] = useState(written);
  const lost = busy || !unsaved(first, written) ? '' : id == null ? 'Yazdığın' : 'Değişiklikler';
  const free = useKeep(lost);
  useEffect(() => {
    held.current = lost;
    return () => void (held.current = '');
  }, [lost]);

  /** Kaydedilecek değişiklik ya da eksik olanı söyleyen yazı */
  const build = (on = plan.day): Parameters<typeof change>[0] | string => {
    const value = found?.text ?? text.trim();
    // Bütün kayıt tek satırda durur, telefon iki megabayttan uzununu okuyamaz
    if (kind === 'not' && state.notes.reduce((sum, x) => sum + (x.id === note?.id ? 0 : x.text.length), value.length) > 500000) return 'Notların doldu, eskilerden silip yeniden kaydet';
    if (kind === 'not') return value.length > NOTE ? `Not en çok 10.000 harf olur, ${inBox(value.length - NOTE)} harf uzun` : note ? editNote(note.id, value) : addNote(value);
    if (kind === 'is') {
      if (text.trim().length > MOST_JOB_TEXT) return `İş en çok ${MOST_JOB_TEXT} harf olur. Uzun yazıyı not olarak kaydet.`;
      if (badTime(plan.time)) return badTime(plan.time);
      const jobs = jobsOf(text, { found, plan: { ...plan, day: on } }, ring, sentence.now);
      return todo ? editTodo(todo.id, value, { ...jobs[0].part, day: jobs[0].days[0] }) : addJobs(jobs);
    }
    if (aim.name.length > 60) return `Hedefin adı en çok 60 harf olur, ${inBox(aim.name.length - 60)} harf uzun`;
    if (!lines.length && !aim.target) return brief && hasTopics(aim.name) ? 'Konularını yaz ya da kaça ulaşmak istediğini' : 'Kaça ulaşmak istediğini yaz, örneğin 12';
    if (!lines.length && aim.count == null) return 'Şu ana kadarki sayıyı düzelt';
    if (mine.until?.trim() && !ends) return 'Günü anlayamadım. “12 Ocak” ya da “3 hafta sonra” gibi yaz';
    const part = { name: aim.name, target: aim.target ?? 0, count: aim.count ?? 0, unit: lines.length ? 'konu' : aim.unit, until: ends, steps: undefined };
    // Bitenler kaydedildiği anki listeden tanınır: kutu açıkken widget'tan biten de kalır
    return x => {
      const all = lines.length ? { ...part, ...withSteps(lines, x.goals.find(g => g.id === goal?.id)?.steps) } : part;
      return (goal ? editGoal(goal.id, all) : addGoal(all))(x);
    };
  };
  /** later: yarına geçer, yazılan da kaydedilir; geri alınınca eski gününe döner. sure: konulu hedefte elle yazılan sayıdan vazgeçildi */
  const save = async (later = false, sure = false): Promise<void> => {
    if (!text.trim() || busy) return;
    const job = build(later ? (todo?.day ?? '') : undefined);
    if (typeof job === 'string') {
      // Eksik olanın kutusu açılır
      const counted = !!lines.length || (!!aim.target && aim.count != null);
      if (brief && kind === 'hedef' && aim.name.length <= 60) setOpen(counted ? 'son' : !aim.target && hasTopics(aim.name) ? 'konu' : 'sayi');
      if (brief && kind === 'is' && badTime(plan.time)) setOpen('saat');
      return setError(job);
    }
    if (kind === 'hedef' && lines.length && numbered && !sure) return askLoss('Elle yazdığın sayı', () => save(later, true));
    setBusy(true);
    try {
      // İzin yoksa burada sorulur; verilmezse bildirimin gelmeyeceği baştan belli olsun
      if (kind === 'is' && timed && ring && !allowed && !(await ask(false))) {
        choose({ ring: false });
        setBusy(false);
        return setError('Bildirim izni yok. Böyle kaydedersen hatırlatma gelmez.');
      }
      await change(later ? (x: State) => moveTodos([todo!.id], addDays(today, 1))(job(x)) : job);
      free();
      close();
    } catch {
      setError('Kaydedilemedi, tekrar dene.');
      setBusy(false);
    }
  };
  // Sormadan siler: Bugün'de geri alma çubuğu çıkar
  const dropping = () => {
    setBusy(true);
    change(dropGoal(goal!.id)).then(() => {
      free();
      close();
    });
  };

  const box = (value: string, onChange: (v: string) => void, placeholder: string, keys: 'number-pad' | 'decimal-pad' | 'default' = 'number-pad') => (
    <TextInput value={value} onChangeText={onChange} keyboardType={keys} placeholder={placeholder} placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel={placeholder} maxLength={keys === 'default' ? 16 : 12} style={[s.field, { flex: 1, minWidth: 0 }]} />
  );
  const write = (v: string) => {
    // İşte ve hedefte Enter yeni satır değil kaydetmektir, tuşu kendisi yazan klavyede de
    if (kind !== 'not' && v.length === text.length + 1 && v.replace(/\n/g, '') === text.replace(/\n/g, '')) return void save();
    put(retype(said, own, v, Date.now()));
    if (brief && kind === 'hedef') setMine(fresher(mine, text, v, Date.now(), !!goal));
  };
  /** Kutudaki her şey yazı olarak: kutulara yazılan ve düğmeyle seçilen de içinde */
  const whole = (): string => (kind === 'hedef' ? goalText(text, mine, aim, topics) : kind === 'is' ? wholeOf(said, sentence) : text);
  /** İş, not ve hedef arasında geçerken yazılan hiçbir şey gözden kaybolmaz, hepsi yazıya geçer. Yazıya dokunmadan dönünce her şey bıraktığı yerdedir */
  const left = useRef<Partial<Record<Kind, { as: string; said: Said; mine: typeof mine; topics: string }>>>({});
  const turn = (to: Kind) => {
    if (to === kind) return;
    const as = whole();
    left.current[kind] = { as, said, mine, topics };
    const was = left.current[to];
    // Yapıştırılan liste hedefin konuları olur
    const list = to === 'hedef' && as.trim().includes('\n');
    const next = was?.as === as ? was : { said: { ...NEW, text: list ? '' : as }, mine: UNTOUCHED, topics: list ? as : '' };
    put(next.said);
    setMine(next.mine);
    setTopics(next.topics);
    setKind(to);
    setOther(false);
    setOpen('');
    setError('');
  };
  /** Kısa kutu ile bütün satırlar arasında geçer */
  const flipRows = () => {
    setReads(true);
    setOpen('');
    setError('');
    change(x => ({ ...x, rows: !x.rows }), []);
  };
  const foot = (
    <>
      {/* Anladığı gün ve plan: burada klavye açıkken de görünür, çıkınca konuların kutusunu aşağı itmez */}
      {kind === 'hedef' ? (
        <Text style={[s.soft, lines.length ? { color: C.accent } : null, brief ? { minHeight: 40 } : null]} accessibilityLiveRegion="polite">
          {ends ? <Text style={{ color: C.ink, fontWeight: '600' }}>{endText(ends, today)}. </Text> : null}
          {over ? `İlk ${MOST_TOPICS} konu alınır, ${over} konu dışarıda kalır. ` : ''}
          {lines.length ? planText({ ...steps, until: ends }, today) : 'Tamamlayınca 10 kurabiye.'}
        </Text>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
        {goal ? (
          <Tap onPress={dropping} accessibilityRole="button" accessibilityLabel="Hedefi sil" hitSlop={8} style={{ marginRight: 'auto', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={[s.strong, { color: C.late }]}>Sil</Text>
          </Tap>
        ) : null}
        {todo && canWait({ done: todo.done, repeat: todo.repeat || plan.repeat || undefined, day: plan.day || undefined }, today) ? <Pill text={todayAt(Date.now()) ? 'Yarına' : nextName(Date.now())} icon="arrow-right" onPress={() => save(true)} /> : null}
        <Pill text="Vazgeç" onPress={close} />
        <Pill text="Kaydet" icon="check" strong disabled={!text.trim() || busy} onPress={() => save()} />
      </View>
    </>
  );
  /** O günün havası */
  const air = sky?.day ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }} accessible>
      <Sky code={hour?.code ?? sky.code} day={hour?.day ?? true} size={28} still />
      <Text style={s.strong}>{deg(hour?.temp ?? sky.day.hi)}</Text>
      <Text style={[s.soft, { flex: 1 }, brief ? { lineHeight: TIGHT } : null]}>{sky.note ? `${sky.note.charAt(0).toLocaleUpperCase('tr')}${sky.note.slice(1)}. ` : ''}{hour ? `Saat ${plan.time}, ${wordOf(hour.code).toLocaleLowerCase('tr')}. ${hour.day ? (sky.fly ?? '').replace(`, ${wordOf(hour.code).toLocaleLowerCase('tr')}.`, '.') : ''}`.trim() : sky.said}</Text>
    </View>
  ) : null;
  const topicBox = (
    <TextInput
      multiline
      value={topics}
      onChangeText={setTopics}
      maxLength={BOX}
      placeholder="Konular, her satıra bir tane"
      placeholderTextColor={C.hint}
      selectionColor={C.accent}
      accessibilityLabel="Konular"
      style={[s.field, { minHeight: 84, maxHeight: 200, textAlignVertical: 'top', borderRadius: 16, padding: 14 }]}
    />
  );
  const job = (
    <>
      <Strip>{jobBits}</Strip>
      {open === 'gun' ? (
        <>
          <Strip>{options}</Strip>
          <DatePicker value={plan.day > today ? plan.day : today} from={today} onPick={key => { pick({ day: key }); setOpen(''); }} />
        </>
      ) : (
        <View style={{ minHeight: tall }}>
          {options ? <Strip>{options}</Strip> : (
            <View onLayout={e => { const h = e.nativeEvent.layout.height; setTall(x => Math.max(x, h)); }}>
              {told ? <Text style={[s.soft, { color: C.accent, lineHeight: TIGHT }]} accessibilityLiveRegion="polite">{told}</Text> : air}
            </View>
          )}
        </View>
      )}
    </>
  );
  const bits = [
    lines.length && !numbered ? null : <Bit key="sayi" icon="flag-outline" text={aim.target ? `${aim.count ? `${inBox(aim.count)} / ` : ''}${inBox(aim.target)}${aim.unit ? ` ${aim.unit}` : ''}` : 'Kaç tane'} on={!!aim.target} open={open === 'sayi'} onPress={() => flip('sayi')} />,
    <Bit key="son" icon="calendar-blank-outline" text={ends ? dayText(ends).slice(0, ends > addDays(today, 365) ? undefined : -5) : 'Ne zamana'} on={!!ends} open={open === 'son'} onPress={() => flip('son')} />,
    <Bit key="konu" icon="format-list-bulleted" text={lines.length ? `${lines.length} konu` : 'Konular'} on={!!lines.length} open={open === 'konu'} onPress={() => flip('konu')} />,
  ];
  /** Hedefin günü kalkar, adı bu olur */
  const endless = (name: string) => {
    put({ ...said, text: name });
    setMine({ ...mine, until: '' });
    setOpen('');
  };
  const aimed = (
    <>
      {/* Sınavda önce konuları */}
      <Strip>{hasTopics(aim.name) || lines.length ? bits.reverse() : bits}</Strip>
      {open === 'sayi' && (!lines.length || numbered) ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {box(shown.target, target => setMine({ ...mine, target }), 'Kaç: 12', 'decimal-pad')}
          {box(shown.unit, unit => setMine({ ...mine, unit }), 'Birim', 'default')}
          {box(shown.count, count => setMine({ ...mine, count }), 'Şu an: 0', 'decimal-pad')}
        </View>
      ) : open === 'son' ? (
        <>
          {ends ? (
            <Strip>
              <Pill text="Günsüz" onPress={() => endless(aim.name)} />
              {aim.name === text.trim() ? null : <Pill text="Yazdığım gibi kalsın" onPress={() => endless(text)} />}
            </Strip>
          ) : null}
          <DatePicker value={ends && ends > today ? ends : today} from={today} onPick={key => { put({ ...said, text: aim.name }); setMine({ ...mine, until: dayText(key) }); setOpen(''); }} />
        </>
      ) : open === 'konu' ? topicBox : null}
    </>
  );
  if (gone) return null;
  return (
    <Sheet onClose={close} foot={foot}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          {id == null ? <Choice options={KINDS} value={kind} onChange={turn} /> : <Text style={s.strong}>{kind === 'is' ? 'İşi düzenle' : kind === 'not' ? 'Notu düzenle' : 'Hedefi düzenle'}</Text>}
        </View>
        {kind === 'not' ? null : (
          <Tap key={String(brief)} onPress={flipRows} hitSlop={8} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={[s.soft, { fontWeight: '600' }]}>{brief ? 'Hepsi' : 'Kısa'}</Text>
          </Tap>
        )}
      </View>
      <TextInput
        autoFocus
        multiline
        submitBehavior={kind === 'not' ? 'newline' : 'submit'}
        selection={caret}
        value={text}
        onChangeText={write}
        onFocus={() => setOpen('')}
        onSubmitEditing={kind === 'not' ? undefined : () => save()}
        returnKeyType={kind === 'not' ? 'default' : 'done'}
        maxLength={BOX}
        placeholder={kind === 'not' ? 'Notunu yaz' : kind === 'is' ? 'Ne yapılacak? Yarın 3’te ders gibi' : lines.length ? 'Adı ne? Fizik sınavı gibi' : brief ? '12 kitap oku, 30 hazirana kadar' : 'Hedefin ne? 12 kitap oku gibi'}
        placeholderTextColor={C.hint}
        selectionColor={C.accent}
        style={[s.field, { fontSize: 18, minHeight: kind === 'not' ? 120 : 52, maxHeight: kind === 'not' ? 240 : 100, textAlignVertical: kind === 'not' ? 'top' : 'center', borderRadius: 16, padding: 14 }]}
      />
      {brief ? (kind === 'is' ? job : kind === 'hedef' ? aimed : null) : (
        <>
          {found ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Understood heard={found} no={no} onChange={no => choose({ no })} />
              <Pill text="Yazdığım gibi kalsın" onPress={() => choose({ off: true })} />
            </View>
          ) : null}
          {kind === 'is' ? (
            <>
              <Choice
                edge={20}
                options={[...days, ...(when === 'gun' ? [{ id: 'gun', name: dayNames([plan.day, ...plan.more], today) }] : []), { id: 'secili', name: 'Tarih seç' }]}
                value={other ? 'secili' : when}
                onChange={v => {
                  setOther(v === 'secili' && !other);
                  if (v !== 'secili' && v !== 'gun') setDay(v);
                }}
              />
              {other ? (
                <DatePicker
                  value={plan.day > today ? plan.day : today}
                  from={today}
                  onPick={key => {
                    pick({ day: key });
                    setOther(false);
                  }}
                />
              ) : null}
              {air}
              <View style={{ flexDirection: 'row' }}>{box(plan.time, v => pick({ time: maskTime(v) }), 'Saat, isteğe bağlı: 09:30')}</View>
              <Choice edge={20} options={REPEATS} value={plan.repeat} onChange={v => pick({ repeat: v })} />
              {timed ? <Toggle title="Hatırlat" value={ring} onChange={async on => choose({ ring: on && (allowed || (await ask())) })} /> : null}
            </>
          ) : null}
          {kind === 'hedef' ? (
            <>
              {lines.length && !numbered ? null : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {box(shown.target, target => setMine({ ...mine, target }), 'Hedef: 12', 'decimal-pad')}
                  {box(shown.unit, unit => setMine({ ...mine, unit }), 'Birim: kitap', 'default')}
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {lines.length && !numbered ? null : box(shown.count, count => setMine({ ...mine, count }), 'Şu an: 0', 'decimal-pad')}
                <TextInput value={shown.until} onChangeText={until => setMine({ ...mine, until })} placeholder="Ne zamana? 12 Ocak gibi" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Bitiş günü" maxLength={24} autoCorrect={false} style={[s.field, { flex: lines.length ? 1 : 1.6, minWidth: 0 }]} />
              </View>
              {topicBox}
            </>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
