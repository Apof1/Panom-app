import { usePathname } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { motionOf, plainOf, PET_H, PET_W, type Pose } from '@/core/character';
import { absenceOf, averageOf, courseOf, its, keyOf, letterAt, levels, mustOf, outlook, readBox, renameLesson, setCourse, slotsOf, spread, toggleMissed, tr, whenLine, withMarks, type Flag, type Session } from '@/core/ders-not';
import { lessonsOn } from '@/core/ders';
import { addDays } from '@/core/plan';
import { mid } from '@/core/panels';
import { awayOf, dayKey, fromKey, hiddenIn, useStore, type State } from '@/core/store';
import { n, text as word, widthOf } from '@/core/svg';
import { DAYS, MONTHS } from '@/core/weather';
import { change } from '@/core/widgets';
import { Segment } from './cubuk';
import { feel } from './dokun';
import { C, Icon, Pill, RoundButton, s } from './kit';
import { Press, Tap } from './motion';
import { PetArt } from './pet';
import { useNow } from './plan';
import { Sheet } from './sor';
import { Svg } from './svg';
import { Boards } from './ders-foto';

/**
 * Dersin kendi kâğıdı: finalden kaç lazım, devamsızlık ve tahta fotoğrafları. Derse dokunulan her yerden açılır (`openLesson`, ders.tsx); kökte bir kez durur.
 */
type Tab = 'final' | 'devam' | 'tahta';
const TABS: { id: Tab; name: string }[] = [{ id: 'final', name: 'Final' }, { id: 'devam', name: 'Devam' }, { id: 'tahta', name: 'Tahta' }];
let shown: { /** Her açılış yeni bir kâğıttır: açık duran dersin kamerası istenince de açılır */ id: number; name: string; tab?: Tab; shoot?: boolean } | null = null;
let opened = 0;
const watchers = new Set<() => void>();
const show = (next: typeof shown) => {
  shown = next;
  watchers.forEach(tell => tell());
};
/** tab: açılacağı sekme; yoksa o güne uyanı. shoot: tahta kamerası açık gelir */
export const showLesson = (name: string, tab?: Tab, shoot?: boolean) => show({ id: ++opened, name, tab, shoot });

export function LessonSheet() {
  const paper = useSyncExternalStore(
    tell => {
      watchers.add(tell);
      return () => void watchers.delete(tell);
    },
    () => shown,
  );
  // Altındaki sayfa değişti: kâğıt başka sayfanın üstünde kalmasın
  const page = usePathname();
  useEffect(() => () => show(null), [page]);
  return paper ? <Paper key={paper.id} name={paper.name} first={paper.tab} shoot={paper.shoot} onClose={() => show(null)} /> : null;
}

/** Kâğıttaki değişiklik yalnız ders widget'ını yeniden çizdirir */
const save = (fn: (s: State) => State) => void change(fn, ['DersWidget']);
function Paper({ name, first, shoot, onClose }: { name: string; first?: Tab; shoot?: boolean; onClose: () => void }) {
  const state = useStore();
  const now = useNow(true);
  const window = useWindowDimensions();
  const width = Math.min(window.width, 520) - 44;
  const own = slotsOf(state, name);
  const today = dayKey(now);
  const [tab, setTab] = useState<Tab>(() => first ?? (own.some(x => x.day === (fromKey(today).getDay() || 7)) && !courseOf(state, name).marks.length ? 'devam' : 'final'));
  /** Devam'daki dönem satırından kutuya taşınan yazı */
  const [draft, setDraft] = useState('');
  /** Yazılmakta olan yeni ad; null: ad değiştirilmiyor */
  const [naming, setNaming] = useState<string | null>(null);
  const rename = () => {
    const to = naming?.trim();
    setNaming(null);
    if (!to || to === name) return;
    void change(renameLesson(name, to));
    showLesson(to, tab);
  };
  const high = window.height * 0.86 - 222;
  // Kamera yalnız ilk açılışta kendiliğinden gelir, sekmeye her dönüşte değil
  const camera = useRef(shoot);
  useEffect(() => void (camera.current = false), []);
  return (
    <Sheet onClose={onClose} label={name}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          {naming === null ? (
            <Text style={[s.h2, name.length > 20 ? { fontSize: 19, lineHeight: 24 } : { fontSize: 24, lineHeight: 30 }]} numberOfLines={2} accessibilityRole="header">{name}</Text>
          ) : (
            <TextInput value={naming} onChangeText={setNaming} onSubmitEditing={rename} autoFocus returnKeyType="done" maxLength={60} selectionColor={C.accent} accessibilityLabel="Dersin adı" style={s.field} />
          )}
          {own.length ? <Text style={s.soft} numberOfLines={2}>{whenLine(own)}</Text> : null}
        </View>
        {naming === null ? <RoundButton key="ad" icon="pencil-outline" label="Adını değiştir" onPress={() => setNaming(name)} /> : <RoundButton key="tamam" icon="check" label="Kaydet" strong onPress={rename} />}
        <RoundButton icon="close" label="Kapat" onPress={onClose} />
      </View>
      <Segment options={TABS.filter(x => own.length || x.id !== 'devam')} value={tab} onChange={setTab} wide={width} />
      {tab === 'tahta' ? (
        <Boards state={state} name={name} width={width} high={high - 60} shoot={camera.current} />
      ) : (
        // Kısa ekranda kâğıt ekrandan taşmaz, içi kayar
        <ScrollView style={{ maxHeight: high }} contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {tab === 'final' || !own.length ? (
            <Final key="final" state={state} name={name} now={now} width={width} draft={draft} />
          ) : (
            <Attendance key="devam" state={state} name={name} now={now} width={width} onTerm={text => { setDraft(text); setTab('final'); if (state.school.term) save(x => ({ ...x, school: { ...x.school, term: '' } })); }} />
          )}
        </ScrollView>
      )}
    </Sheet>
  );
}

// ---- Finalden kaç
const markText = (x: { name: string; got: number | null; weight: number }) => `${x.name} ${tr(x.got ?? 0)}, %${tr(x.weight)}`;
function Final({ state, name, now, width, draft }: { state: State; name: string; now: number; width: number; draft: string }) {
  const course = courseOf(state, name);
  const { school } = state;
  const [text, setText] = useState(draft);
  const [typing, setTyping] = useState(false);
  const [wrong, setWrong] = useState('');
  /** Kutunun o an beklediği: harf satırı istenince örneği değişir */
  const [wants, setWants] = useState<'' | 'harf'>('');
  const box = useRef<ComponentRef<typeof TextInput>>(null);
  // Android'de klavye ⌄ ya da geri ile kapanınca kutu odakta kalır, blur gelmez: yokuş klavyenin kendisine bakar, kutu da bırakılır
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setTyping(true)),
      Keyboard.addListener('keyboardDidHide', () => {
        setTyping(false);
        box.current?.blur();
      }),
    ];
    return () => subs.forEach(x => x.remove());
  }, []);
  const parts = spread(course.marks);
  const asking = !!parts && !school.pass;
  const said = readBox(text, now, asking);
  const o = outlook(course.marks, school, course.goal);
  const write = (v: string) => {
    setText(v);
    setWrong('');
  };
  const keep = () => {
    if (!said) return setWrong(!text.trim() ? '' : /^\s*d[öo]nem/i.test(text) ? '“dönem 15 Şubat - 4 Haziran” gibi yaz' : '“vize 45” ya da “vize 45 %40, ödev 80 %10” gibi yaz');
    if ('marks' in said) {
      const marks = withMarks(course.marks, said.marks);
      if (!spread(marks)) return setWrong('Ağırlıklar finale yer bırakmıyor');
      save(setCourse(name, c => ({ ...c, marks, goal: 0 })));
    } else if ('must' in said) save(setCourse(name, c => ({ ...c, must: said.must })));
    else save(x => ({ ...x, school: { ...x.school, ...said } }));
    setWants('');
    // Okunamayan söz kutuda kalır, düzeltilsin
    const lost = 'marks' in said ? said.lost : '';
    write(lost ?? '');
    if (lost) setWrong(`Anlaşılmadı: ${lost}`);
  };
  /** Dokunulan şey kâğıttan kalkar ve kutuya geri döner: düzeltilip yeniden yazılır, kutu boşaltılırsa kalkmış olur */
  const edit = (v: string, undo: (x: State) => State) => {
    save(undo);
    write(v);
    box.current?.focus();
  };
  const chip = (key: string, label: string, onPress: () => void, hint: string) => (
    <Press key={key} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: C.fill }}>
      <Text style={[s.soft, { color: C.ink, fontWeight: '600' }]}>{label}</Text>
    </Press>
  );
  const goalName = o && o.want > school.pass ? letterAt(o.letters, o.want) || `ortalama ${tr(o.want)}` : '';
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput
          ref={box}
          value={text}
          onChangeText={write}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onSubmitEditing={keep}
          submitBehavior="submit"
          returnKeyType="done"
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={160}
          placeholder={wants === 'harf' ? 'Okulunun satırı: AA 90 BA 85 BB 80…' : asking ? 'Başkaysa yaz: 55' : course.marks.length ? 'Not ekle: ödev 80 %10' : 'Notunu yaz: vize 45'}
          placeholderTextColor={C.hint}
          selectionColor={C.accent}
          accessibilityLabel="Not"
          style={[s.field, { flex: 1, minWidth: 0 }]}
        />
        {said ? <RoundButton key="yaz" icon="check" label="Kaydet" strong size={44} onPress={keep} /> : null}
      </View>
      {wrong ? <Text style={s.error} accessibilityLiveRegion="polite">{wrong}</Text> : null}
      {said && 'marks' in said && spread(withMarks(course.marks, said.marks)) ? (
        <Text style={s.soft} accessibilityLiveRegion="polite">{spread(withMarks(course.marks, said.marks))!.map(x => (x.got === null ? `final %${tr(x.weight)}` : markText(x))).join(' · ')}</Text>
      ) : null}
      {!parts ? (
        typing ? null : <Text style={[s.soft, { fontSize: 15, paddingVertical: 6 }]}>Vizeni yaz, finalden kaç gerektiğini söyleyeyim.</Text>
      ) : asking ? (
        <View style={{ gap: 10 }}>
          <Text style={[s.h2, { fontSize: 22 }]}>Kaçla geçiliyor?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[50, 60].map(pass => (
              <Pill key={pass} text={String(pass)} onPress={() => save(x => ({ ...x, school: { ...x.school, pass } }))} />
            ))}
          </View>
        </View>
      ) : o ? (
        <Hill key={`${o.target}|${o.flags.map(f => f.name + f.at).join()}`} o={o} pass={school.pass} width={width} small={typing} motion={state.motion} pet={state.pet} now={now} onGoal={goal => save(setCourse(name, c => ({ ...c, goal })))} />
      ) : null}
      {typing || !parts ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {parts.filter(x => x.got !== null).map(x => chip(x.name, markText(x), () => edit(`${x.name} ${tr(x.got!)}${course.marks.find(m => m.name === x.name)?.weight ? ` %${tr(x.weight)}` : ''}`, setCourse(name, c => ({ ...c, marks: c.marks.filter(m => m.name !== x.name), goal: 0 }))), 'Düzeltmek için dokun'))}
          {school.pass ? chip('gecme', `geçme ${school.pass}`, () => edit(`geçme ${school.pass}`, x => ({ ...x, school: { ...x.school, pass: 0 } })), 'Değiştirmek ya da kaldırmak için dokun') : null}
          {goalName ? chip('hedef', `hedef ${goalName}`, () => save(setCourse(name, c => ({ ...c, goal: 0 }))), 'Hedefi bırakmak için dokun') : null}
          {school.pass ? (school.letters ? chip('harf', 'harfler', () => edit(school.letters, x => ({ ...x, school: { ...x.school, letters: '' } })), 'Değiştirmek ya da kaldırmak için dokun') : chip('harf', '+ harfler', () => { setWants('harf'); box.current?.focus(); }, 'Okulunun harf aralıklarını yapıştır')) : null}
        </View>
      )}
    </>
  );
}

/** Parmağın altındaki tam sayı: yalnız değiştiğinde, yalnız onu okuyan küçük parça yeniden çizilir */
function useWhole(f: SharedValue<number>, first: number): number {
  const [v, set] = useState(first);
  useAnimatedReaction(
    () => Math.round(f.get()),
    (next, before) => {
      if (next !== before) scheduleOnRN(set, next);
    },
  );
  return v;
}
type Look = NonNullable<ReturnType<typeof outlook>>;
const [PW, BASE, RISE, POWER, EDGE] = [58, 168, 88, 1.7, 32];
const PH = (PW * PET_H) / PET_W;
/** Yokuşun çizimi. lit: geçilen kısım, güneş renginde; 'yol' yalnız çizgi, 'yazi' yalnız upTo'ya kadarki bayraklar (yazı ortasından kesilmesin diye yol gibi kırpılmaz) */
function slope(o: Look, pass: number, width: number, high: number, tiers: number[], part: 'zemin' | 'yol' | 'yazi', upTo = 100): string {
  const lit = part !== 'zemin';
  const x = (f: number) => EDGE + (f / 100) * (width - 2 * EDGE);
  const y = (f: number) => BASE - RISE * Math.pow(f / 100, POWER);
  const line = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${n(x(i * 2.5))} ${n(y(i * 2.5))}`).join('');
  const ink = lit ? C.sun : C.soft;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${high}">`];
  if (!lit) out.push(`<defs><linearGradient id="dag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.accent}" stop-opacity="0.34"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0.03"/></linearGradient></defs>`, `<path d="${line}L${n(x(100))} ${BASE + 12}L${n(x(0))} ${BASE + 12}Z" fill="url(#dag)"/>`);
  if (part !== 'yazi') out.push(`<path d="${line}" fill="none" stroke="${lit ? C.sun : C.soft}" stroke-opacity="${lit ? 1 : 0.55}" stroke-width="${lit ? 3.2 : 2}" stroke-linecap="round" stroke-linejoin="round"/>`);
  if (part !== 'yol') o.flags.forEach((f, i) => {
    if (f.at > upTo) return;
    const [fx, fy] = [x(f.at), y(f.at)];
    const gate = f.from === pass;
    // Geçme çizgisi: yokuşun o yüksekliğinden sola uzanır, üstü geçer
    if (gate && !lit) out.push(`<path d="M${n(x(0) - 14)} ${n(fy)}L${n(fx)} ${n(fy)}" stroke="${C.sun}" stroke-opacity="0.7" stroke-width="1.4" stroke-dasharray="3 5" stroke-linecap="round"/>`);
    // Yakın bayrakların direği de yazısı gibi kat kat uzar: flamalar üst üste binmez
    const pole = 24 + tiers[i] * 9;
    out.push(`<path d="M${n(fx)} ${n(fy)}L${n(fx)} ${n(fy - pole)}" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M${n(fx)} ${n(fy - pole)}L${n(fx + 11)} ${n(fy - pole + 4)}L${n(fx)} ${n(fy - pole + 8)}Z" fill="${gate && !lit ? C.sun : ink}"/>`);
    const top = BASE + 30 + tiers[i] * 31;
    out.push(`<path d="M${n(fx)} ${BASE + 13}L${n(fx)} ${BASE + 18}" stroke="${ink}" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round"/>`);
    out.push(word(f.name || 'geçer', fx, top, 12.5, lit ? C.sun : C.ink, { ...mid, bold: true }), word(String(f.at), fx, top + 14, 12, ink, mid));
  });
  return out.join('') + '</svg>';
}
const Climber = memo(({ pose, pet, now }: { pose: Pose; pet: State['pet']; now: number }) =>
  awayOf(pet, now) || hiddenIn(pet, now) ? (
    // Pet evde değilken yokuşta onun yerine bir işaret durur: pet iki yerde görünmez
    <View style={{ position: 'absolute', left: PW / 2 - 13, top: PH - 30, width: 26, height: 26, borderRadius: 13, backgroundColor: C.sun, borderWidth: 3, borderColor: C.ink }} />
  ) : (
    <PetArt motion={motionOf(pet.kind, pose, pet.outfit || plainOf(pet.kind))} width={PW} running={false} />
  ),
);

/** Büyük sayı, yokuş ve hedef düğmesi. small: klavye açıkken yalnız sayı kalır */
function Hill({ o, pass, width, small, motion, pet, now, onGoal }: { o: Look; pass: number; width: number; small: boolean; motion: boolean; pet: State['pet']; now: number; onGoal: (goal: number) => void }) {
  const still = useReducedMotion() || !motion;
  const start = o.need > 100 ? 100 : o.target;
  const f = useSharedValue(start);
  const held = useSharedValue(0);
  const at = useWhole(f, start);
  const tiers = useMemo(() => levels(o.flags.map(x => EDGE + (x.at / 100) * (width - 2 * EDGE)), 27), [o, width]);
  const high = BASE + 50 + Math.max(0, ...tiers) * 31;
  const [base, road] = useMemo(() => (['zemin', 'yol'] as const).map(part => slope(o, pass, width, high, tiers, part)), [o, pass, width, high, tiers]);
  // Geçilen bayrakların yazısı: yalnız bir bayrak geçilince yeniden çizilir
  const reached = o.flags.filter(x => x.at <= at).length;
  useEffect(() => void (held.get() && feel('sec')), [reached]);
  const words = useMemo(() => slope(o, pass, width, high, tiers, 'yazi', o.flags[reached - 1]?.at ?? -1), [o, pass, width, high, tiers, reached]);
  const marks = useMemo(() => o.flags.map(x => x.at), [o]);
  const go = (to: number) => f.set(still ? to : withSpring(to, { duration: 520, dampingRatio: 0.72 }));
  const span = width - 2 * EDGE;
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: e => {
      held.set(still ? 1 : withSpring(1, { duration: 220 }));
      f.set(Math.min(100, Math.max(0, ((e.x - EDGE) / span) * 100)));
    },
    onUpdate: e => {
      f.set(Math.min(100, Math.max(0, ((e.x - EDGE) / span) * 100)));
    },
    onFinalize: () => {
      held.set(still ? 0 : withSpring(0, { duration: 260 }));
      // Bayrağın yanına bırakılan pet bayrağa oturur
      const here = f.get();
      const near = marks.find(m => Math.abs(m - here) <= 2.5);
      const to = near ?? Math.round(here);
      f.set(still ? to : withSpring(to, { duration: 320, dampingRatio: 0.8 }));
    },
  });
  const spot = useAnimatedStyle(() => {
    const p = f.get() / 100;
    return { transform: [{ translateX: EDGE + p * span - PW / 2 }, { translateY: BASE - RISE * Math.pow(p, POWER) - PH + 4 - held.get() * 5 }, { scale: 1 + held.get() * 0.1 }] };
  });
  const cut = useAnimatedStyle(() => ({ width: EDGE + (f.get() / 100) * span }));

  const average = averageOf(o.parts, at);
  const letter = letterAt(o.letters, average);
  const passes = average >= pass - 1e-9;
  const onTarget = at === o.target && o.need <= 100 && o.need > 0;
  const aimed = o.want > pass;
  const [first, second] =
    onTarget ? [aimed ? `${letterAt(o.letters, o.want) || 'Hedef'} için` : 'Geçmek için', 'finalden'] : [o.need > 100 && at === 100 ? 'alsan da yetmiyor' : !o.need && !at ? 'alsan da geçiyorsun' : letter || (passes ? 'Geçiyorsun' : 'Kalıyorsun'), `ortalaman ${tr(average)}`];
  // Hedef: harf varsa o harfin eşiği, yoksa bu ortalama
  const goal = o.letters.length ? (o.letters.find(l => average >= l.from - 1e-9)?.from ?? 0) : Math.floor(average * 10) / 10;
  const offer = !small && at !== start && passes && goal > pass && goal !== o.want;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} accessibilityLiveRegion="polite" accessibilityLabel={`Finalden ${at}, ${first}, ${second}`}>
        <Text style={[s.huge, { fontSize: 64, lineHeight: 70, minWidth: 78, color: !passes ? C.late : onTarget ? C.ink : C.sun, fontVariant: ['tabular-nums'] }]}>{at}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[s.h2, { fontSize: 21 }]} numberOfLines={1}>{first}</Text>
          <Text style={[s.soft, { fontSize: 15 }]} numberOfLines={1}>{second}</Text>
        </View>
        {/* Sayının yanında durur: belirip kaybolurken yokuş parmağın altından kaymasın */}
        {offer ? <Pill key="hedef" text="Hedefim" strong onPress={() => onGoal(goal)} /> : null}
      </View>
      {small ? null : (
        <View style={{ width, height: high }}>
          <Svg xml={base} width={width} height={high} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, height: high, overflow: 'hidden' }, cut]}>
            <Svg xml={road} width={width} height={high} />
          </Animated.View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Svg xml={words} width={width} height={high} />
          </View>
          {/* Modal ayrı penceredir: sürükleme kendi kökünü ister */}
          <GestureHandlerRootView style={{ position: 'absolute', left: 0, top: 0, width, height: BASE + 12 }}>
            <GestureDetector gesture={pan}>
              <Animated.View
                style={{ width, height: BASE + 12 }}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="Finalden alacağın not"
                accessibilityValue={{ min: 0, max: 100, now: at }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={e => go(Math.min(100, Math.max(0, at + (e.nativeEvent.actionName === 'increment' ? 5 : -5))))}>
                <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformOrigin: '50% 100%' }, spot]}>
                  <Climber pose={!passes ? 'yorgun' : onTarget || at > o.target ? 'sevin' : 'dur'} pet={pet} now={now} />
                </Animated.View>
              </Animated.View>
            </GestureDetector>
          </GestureHandlerRootView>
          {/* Sürüklemeden: bayrağın yazısına dokununca pet oraya gider */}
          {o.flags.map((x: Flag, i) => (
            <Tap key={x.name + x.at} onPress={() => go(x.at)} accessibilityRole="button" accessibilityLabel={`${x.name || 'Geçmek'} için ${x.at}`} style={{ position: 'absolute', left: EDGE + (x.at / 100) * span - 17, top: BASE + 14 + tiers[i] * 31, width: 34, height: 36 }} />
          ))}
        </View>
      )}
    </>
  );
}

// ---- Gitmedim
function Attendance({ state, name, now, width, onTerm }: { state: State; name: string; now: number; width: number; onTerm: (text: string) => void }) {
  const a = absenceOf(state, name, now);
  const today = dayKey(now);
  const todays = a.sessions.filter(x => x.key.startsWith(today));
  const mine = todays.find(x => !a.missed.includes(x.key)) ?? todays[0];
  const gone = mine && a.missed.includes(mine.key);
  const over = a.left < 0;
  const cell = Math.min(26, width / a.term.weeks);
  const first = fromKey(a.term.from);
  /** Ayın adı, o ayın ilk haftasının üstünde */
  const months = Array.from({ length: a.term.weeks }, (_, week) => fromKey(addDays(a.term.from, week * 7)).getMonth())
    .map((m, week, all) => (week === 0 || all[week - 1] !== m ? MONTHS[m] : ''))
    // Ayın son haftasında başlayan dönemde iki ad üst üste gelmesin: ilki düşer
    .map((m, week, all) => (m && all.slice(week + 1, week + 3).some(Boolean) ? '' : m));
  const dot = (x: Session) => {
    const missed = a.missed.includes(x.key);
    const day = x.key.slice(0, 10);
    const [future, here] = [day > today, day === today];
    // Tatile ve araya denk gelen gün küçük bir noktadır, dokunulmaz
    const off = !lessonsOn(state, day).some(v => v.id === x.slot.id);
    const size = off ? 4 : future ? 6 : 16;
    const face = (
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: missed ? 'transparent' : future ? C.hint : C.soft, borderWidth: missed ? 2 : 0, borderColor: C.late, boxShadow: here ? `0 0 0 2.5px ${C.sun}` : undefined }}>
        {missed ? <Icon name="close" size={11} color={C.late} /> : null}
      </View>
    );
    const when = `${fromKey(day).getDate()} ${MONTHS[fromKey(day).getMonth()]}`;
    return future || off ? (
      <View key={x.key} style={{ width: cell, height: 40, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no">{face}</View>
    ) : (
      <Tap key={x.key} onPress={() => save(toggleMissed(name, x.key))} accessibilityRole="button" accessibilityLabel={`${when}${here ? ', bugün' : ''}, ${missed ? 'gitmedin' : 'gittin'}`} accessibilityHint={missed ? 'Gittim demek için dokun' : 'Gitmedim demek için dokun'} style={{ width: cell, height: 40, alignItems: 'center', justifyContent: 'center' }}>{face}</Tap>
    );
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} accessibilityLiveRegion="polite">
        <Text style={[s.huge, { fontSize: 64, lineHeight: 70, color: over ? C.late : a.gone && a.times <= 1 ? C.sun : C.ink, fontVariant: ['tabular-nums'] }]}>{a.times}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[s.h2, { fontSize: 21 }]}>{a.times ? 'hakkın kaldı' : 'hakkın kalmadı'}</Text>
          <Text style={[s.soft, { fontSize: 15 }]}>{over ? `sınırı ${-a.left} saat aştın` : a.gone ? `${a.allowed} saatin ${its(a.gone)} gitti` : `${a.allowed} saat kaçırabilirsin`}</Text>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <View style={{ height: 18 }}>
          {months.map((m, week) => {
            const left = week * cell + cell / 2 - 8;
            // Dönemin sonunda başlayan ayın adı kâğıdın kenarında kesilmesin
            return m ? <Text key={week} style={[s.soft, { position: 'absolute', ...(left + widthOf(m, 12) * 1.3 > width ? { right: 0 } : { left }), fontSize: 12, lineHeight: 16 }]}>{m}</Text> : null;
          })}
        </View>
        {a.own.map(slot => (
          <View key={slot.id}>
            {a.own.length > 1 ? <Text style={[s.soft, { fontSize: 12, lineHeight: 16, marginTop: 4, marginLeft: cell / 2 - 8 }]}>{DAYS[slot.day % 7]} {slot.from}</Text> : null}
            <View style={{ flexDirection: 'row' }}>{a.sessions.filter(x => x.slot.id === slot.id).map(dot)}</View>
          </View>
        ))}
      </View>
      {state.school.term && !a.term.typed ? <Text style={s.soft}>Yazdığın dönem bitti, yenisini yaz.</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Press onPress={() => save(setCourse(name, c => ({ ...c, must: (a.must === 0.8 ? 0.7 : 0.8) === mustOf(name) ? 0 : a.must === 0.8 ? 0.7 : 0.8 })))} accessibilityRole="button" accessibilityLabel={`Yüzde ${Math.round(a.must * 100)} devam ister`} accessibilityHint="Değiştirmek için dokun" style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: C.fill }}>
          <Text style={[s.soft, { color: C.ink, fontWeight: '600' }]}>%{Math.round(a.must * 100)} devam</Text>
        </Press>
        <Press onPress={() => onTerm((a.term.typed && state.school.term) || `dönem ${first.getDate()} ${MONTHS[first.getMonth()]} - `)} accessibilityRole="button" accessibilityLabel={`Dönem ${first.getDate()} ${MONTHS[first.getMonth()]} başladı, ${a.term.weeks} hafta`} accessibilityHint="Değiştirmek ya da tahmine dönmek için dokun" style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: C.fill }}>
          <Text style={[s.soft, { color: C.ink, fontWeight: '600' }]}>dönem {first.getDate()} {MONTHS[first.getMonth()]}, {a.term.weeks} hafta</Text>
        </Press>
      </View>
      {mine ? gone ? <Pill key="geri" text="Gittim, geri al" icon="undo" onPress={() => save(toggleMissed(name, mine.key))} /> : <Pill key="gitmedim" text="Bugün gitmedim" strong onPress={() => { feel('onay'); save(toggleMissed(name, mine.key)); }} /> : null}
    </>
  );
}
