import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AppState, Linking, Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import Panom, { type Event } from '../../modules/panom-yerel';
import { MOST_JOB_TEXT } from '@/core/anla';
import { addJobs, jobsOf } from '@/core/kutu';
import { NEAR, lessonEvents, withLessons } from '@/core/ders';
import { comingUp, studyDays } from '@/core/konu';
import { placeOf, type DayEvent } from '@/core/panels';
import { FAR, addDays, amount, canWait, clearPast, dayName, detailOf, flies, inHours, isLate, leftovers, oldTodos, nextName, paceOf, partOf, shortName, stepOf, stiller, toMinute, todayAt, todosOn } from '@/core/plan';
import { wrapText } from '@/core/sar';
import { dayKey, dropNote, dropTodo, fromKey, moveTodos, stepGoal, toggleTodo, usePick, type Goal, type Note, type State, type Todo } from '@/core/store';
import { HOUR, MONTHS, clockOf, deg, shortDay, wordOf } from '@/core/weather';
import { change, settle } from '@/core/widgets';
import { bestOf, skiesOf, skyStrip } from '@/core/yedi-gok';
import { Wave } from './dalga';
import { Wake } from './alarm';
import { openLesson, shootLesson } from './ders';
import { feel } from './dokun';
import { AddLine, DatePicker, useNotify, type JobRead } from './form';
import { Drop, C, Card, Empty, Icon, RoundButton, paint, s } from './kit';
import { StudyLine, Topics } from './konular';
import { Burst, Gain, Once, Tick } from './kutla';
import { Item, Press, Tap, useSettled } from './motion';
import { Svg } from './svg';

/** Şu an: sayfa ya da uygulama öne gelince ve her dakikanın başında ilerler, uygulama arkadayken durur. Gece arkada kalan uygulama sabah dünü göstermesin. */
export function useNow(on: boolean): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, toMinute(Date.now()));
    };
    tick();
    const sub = AppState.addEventListener('change', x => {
      clearTimeout(timer);
      if (x === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [on]);
  return now;
}

/** Kalan dakika. Bitişe göre tam dakikasında iner: odak dakikanın ortasında da biter. end 0: bekleyen yok */
export function useLeft(end: number, on: boolean): number {
  const left = () => Math.max(1, Math.ceil((end - Date.now()) / 60000));
  const [mins, setMins] = useState(left);
  useEffect(() => {
    if (!on || !end) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setMins(left());
      timer = setTimeout(tick, ((((end - Date.now()) % 60000) + 60000) % 60000) + 50);
    };
    tick();
    return () => clearTimeout(timer);
  }, [end, on]);
  return mins;
}

/** Dokunurken satırlar yer değiştirmez: art arda işaretlenen ya da silinenler hep durdukları yerdedir. Durum hemen değişir, sıra eller durunca; dönen işlev değişiklikten önce çağrılır, süre verilirse o kadar bekler */
export function useStill<T>(value: T, key: string): [T, (wait?: number) => void] {
  const [, draw] = useState(0);
  const [rows] = useState(() => stiller<T>(() => draw(x => x + 1)));
  useEffect(() => rows.stop, []);
  return [rows.read(value, key), wait => rows.touch(value, key, wait)];
}
/** Silinenin yeri, öteki satırlar kayana kadar boş durur */
export const GONE = { opacity: 0, transitionProperty: 'opacity', transitionDuration: 140 } as const;

/** O günden başlayan days günün dersleri ve telefon takvimindeki işleri; takvim now ilerledikçe yeniden okunur, izin yoksa yalnız dersler */
export function useEvents(state: State, key: string, on: boolean, now: number, days = 1): DayEvent[] {
  const [events, setEvents] = useState<Event[]>([]);
  const [from, to] = [fromKey(key).getTime(), fromKey(addDays(key, days)).getTime()];
  useEffect(() => {
    if (!on) return;
    let live = true;
    (Panom?.events(from, to) ?? Promise.resolve(null)).then(list => live && setEvents(old => (JSON.stringify(old) === JSON.stringify(list ?? []) ? old : (list ?? []))), () => undefined);
    return () => {
      live = false;
    };
  }, [key, on, now]);
  return withLessons(events, lessonEvents(state, from, to, C.accent)) ?? [];
}
const isOn = (e: DayEvent, now: number) => !e.allDay && e.begin <= now && e.end > now;
/** Ders ya da takvimdeki iş; yazısı altındaki işlerle aynı hizadadır */
export const EventRow = ({ event, now }: { event: DayEvent; now: number }) => (
  <Tap onPress={() => (event.uri ? openLesson(event.title) : void Linking.openURL(`content://com.android.calendar/events/${event.id}`).catch(() => undefined))} accessibilityRole="button" accessibilityLabel={event.uri ? `${event.title}${placeOf(event)}, ${clockOf(event.begin)}` : `${event.title}, takvimde aç`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingRight: 14 }}>
    <View style={{ width: 4, height: 30, marginLeft: 26, marginRight: 25, borderRadius: 2, backgroundColor: event.color }} />
    <View style={{ flex: 1 }}>
      <Text style={s.body} numberOfLines={2}>
        {event.title || 'Adsız'}
      </Text>
      <Text style={[s.soft, isOn(event, now) && { color: C.sun }]}>{event.allDay ? 'Tüm gün' : isOn(event, now) ? `Şimdi, bitiş ${clockOf(event.end)}` : `${clockOf(event.begin)} – ${clockOf(event.end)}`}{placeOf(event)}</Text>
    </View>
    {event.uri && event.begin <= now && now < event.end + NEAR ? <RoundButton icon="camera-outline" label={`${event.title} tahtasını çek`} size={40} onPress={() => shootLesson(event.title)} /> : null}
  </Tap>
);

/** Aynı camın içindeki satırları ayıran ince çizgi */
export const Rule = () => <View style={{ height: 1, marginLeft: 54, backgroundColor: C.ink, opacity: 0.09 }} />;

/** Ekranın solundan bu kadarı telefonun geri hareketinindir, satır oradan itilmez */
const EDGE = 40;
/** İş şeritteki yarına düştü: gün bir kez taşıp yerine oturur */
const land = (pull: SharedValue<number>) => {
  'worklet';
  pull.set(withSequence(withSpring(1.5, { duration: 260, dampingRatio: 0.5 }), withDelay(240, withTiming(0, { duration: 260 }))));
};
/** İtilen satırın altından çıkan yön ve satırın kalkan yüzü; ilk itişte kurulur, duran satır taşımaz */
function Lane({ x, armed }: { x: SharedValue<number>; armed: SharedValue<boolean> }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.get() / FAR)), transform: [{ translateX: Math.min(0, x.get() / 5 - 14) }, { scale: withSpring(armed.get() ? 1.12 : 1, { duration: 260, dampingRatio: 0.6 }) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 18, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8, transformOrigin: 'left' }, style]}>
      <Icon name="arrow-right" size={20} color={C.sun} />
      <Text style={[s.strong, { color: C.sun }]}>{nextName(Date.now())}</Text>
    </Animated.View>
  );
}
function Lift({ x }: { x: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.get() / 20)) }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.sheet, backgroundImage: C.glass, borderTopLeftRadius: 20, borderBottomLeftRadius: 20, boxShadow: C.edge }, style]} />;
}

/**
 * Sağa itilince yarına geçer (onMove); geçemeyen (canWait) esneyip silkinir. pull: itişin ne kadarı tamam, şeritteki yarın onunla kabarır.
 * future: başka günün tekrarı, henüz işaretlenemez. rule: üstünde ayıran çizgi. gone: silindi ya da gitti, yeri duruyor. was: satır yerinde beklerken ilk dokunuştaki hâli. onTouch: işaretlenmeden ve silinmeden hemen önce
 */
export function TodoRow({ item, was, now, at, future, rule, gone, short, onTouch, onMove, pull }: { item: Todo; was: Todo; now: number; at?: number; future?: boolean; rule?: boolean; gone?: boolean; /** Günü gelmemiş sınavın, konserin yalnız adı; notu kendi gününde yazar */ short?: boolean; onTouch: (wait?: number) => void; onMove?: () => void; pull: SharedValue<number> }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [x, armed] = [useSharedValue(0), useSharedValue(false)];
  const [pulled, setPulled] = useState(false);
  const away = useRef(false);
  const go = () => {
    away.current = true;
    onMove?.();
  };
  const start = () => {
    setPulled(true);
    onTouch(10000);
  };
  const free = !!onMove;
  const drag = usePanGesture({
    // Yalnız sağa: aşağı kaydıran parmak listeyi kaydırır
    activeOffsetX: 14,
    failOffsetX: -8,
    failOffsetY: [-12, 12],
    hitSlop: { left: 16 - EDGE },
    onActivate: () => {
      armed.set(false);
      scheduleOnRN(start);
    },
    onUpdate: e => {
      const way = Math.max(0, e.translationX - 14);
      x.set(free ? way : 36 * (1 - Math.exp(-way / 80)));
      if (!free) return;
      const far = way >= FAR;
      if (far !== armed.get()) {
        armed.set(far);
        if (far) scheduleOnRN(feel, 'yakala');
        pull.set(withSpring(far ? 1 : 0.6, { duration: 260, dampingRatio: 0.55 }));
      } else if (!far) pull.set((way / FAR) * 0.6);
    },
    onDeactivate: e => {
      // Yarıda kesilen (geri hareketi, arama) sayılmaz
      if (free && !e.canceled && flies(e.translationX - 14, e.velocityX)) {
        // Fiskeyle giden, yeterince itilmeden yakalanır
        if (!armed.get()) scheduleOnRN(feel, 'yakala');
        if (!still) x.set(withTiming(width, { duration: 240, easing: Easing.out(Easing.quad) }));
        land(pull);
        scheduleOnRN(go);
        return;
      }
      armed.set(false);
      x.set(free || still ? withSpring(0, { duration: 380, dampingRatio: 0.75 }) : withSequence(withTiming(-6, { duration: 110 }), withTiming(4, { duration: 80 }), withTiming(-2, { duration: 70 }), withTiming(0, { duration: 60 })));
      pull.set(withTiming(0, { duration: 200 }));
      scheduleOnRN(onTouch);
    },
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  // Geri alınınca gittiği yerden döner
  useEffect(() => {
    if (gone || !away.current) return;
    away.current = false;
    x.set(still ? 0 : withSpring(0, { duration: 420, dampingRatio: 0.8 }));
  }, [gone]);
  const done = item.done && !future;
  const late = isLate(item, now) && !future;
  const made = usePick(x => !!x.calendar.made[item.id]);
  const written = useRef(made);
  // Silinince takvimdeki kaydı, geri açılınca "Dün bitti" yazısı kalkar; satır beklerken boyu değişmesin
  if (!gone) written.current = made;
  const detail = future ? [item.time, 'tekrarlı'].filter(Boolean).join(', ') : detailOf(item, now) || detailOf(was, now);
  return (
    <Item at={at} style={gone && GONE}>
      {rule ? <Rule /> : null}
      <View>
      {pulled && free ? <Lane x={x} armed={armed} /> : null}
      <GestureDetector gesture={drag}>
      <Animated.View style={[{ flexDirection: 'row', opacity: future ? 0.75 : 1 }, moved]} pointerEvents={gone ? 'none' : 'auto'}>
      {pulled && free ? <Lift x={x} /> : null}
      <Tick
        done={done}
        color={late ? C.late : C.soft}
        disabled={future}
        style={{ padding: 14, paddingLeft: 16 }}
        label={item.text}
        onToggle={() => {
          onTouch();
          change(toggleTodo(item.id));
        }}
      />
      <Once on={done}>
        <Gain count={2} style={{ left: 44, top: 0 }} />
      </Once>
      <Tap style={{ flex: 1, paddingVertical: detail || written.current ? 9 : 15 }} onPress={() => router.push(`/ekle?tur=is&id=${item.id}`)} accessibilityRole="button" accessibilityHint="Düzenle" accessibilityActions={free ? [{ name: 'yarin', label: 'Yarına geçir' }] : undefined} onAccessibilityAction={() => {
        land(pull);
        onMove?.();
      }}>
        <Text style={[s.body, done && { color: C.soft, textDecorationLine: 'line-through' }]}>{short ? shortName(item.text) : item.text}</Text>
        {detail || written.current ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {late ? <Icon name="alert-circle-outline" size={15} color={C.late} /> : null}
            {item.remind ? <Icon name="bell-outline" size={14} color={C.soft} /> : null}
            {written.current ? <Icon name="calendar-check-outline" size={14} color={C.soft} /> : null}
            <Text style={[s.soft, late && { color: C.late }]}>{late ? `Gecikti, ${detail}` : detail || 'Takvimde'}</Text>
          </View>
        ) : null}
      </Tap>
      <Press
        style={{ padding: 16 }}
        onPress={() => {
          onTouch();
          change(dropTodo(item.id));
        }}
        accessibilityRole="button"
        accessibilityLabel={`Sil: ${item.text}`}>
        <Icon name="close" size={18} color={C.hint} />
      </Press>
      </Animated.View>
      </GestureDetector>
      </View>
    </Item>
  );
}

/** Şeritte görünen gün sayısı, bir günün eni ve kabaran günün taşma payı */
const [AHEAD, WIDE, SWELL] = [14, 54, 10];
/** Yaklaşanlardan ve önceki günlerde bitenlerden ilk bu kadarı görünür, gerisi dokununca */
const [NEXT, PAST] = [4, 20];
const More = ({ count, onPress }: { count: number; onPress: () => void }) => (
  <Item>
    <Rule />
    <Press onPress={onPress} accessibilityRole="button" style={{ paddingLeft: 55, minHeight: 50, justifyContent: 'center' }}>
      <Text style={[s.body, { color: C.accent }]}>{count} tane daha</Text>
    </Press>
  </Item>
);

/** is: tarihli iş ya da sınavın kendisi; konu: yalnız sınavın payı, soluk durur */
type Dot = 'is' | 'konu' | undefined;
const Face = ({ name, date, on, dot, sky }: { name: string; date: number; on?: boolean; dot: Dot; /** Arkasında günün göğü var */ sky?: boolean }) => (
  <>
    <Text style={[s.soft, { fontSize: 12, lineHeight: 16 }, on && { color: C.onAccent }, sky && [s.near, { color: '#FFFFFF', fontWeight: '600' }]]}>{name}</Text>
    <Text style={[s.strong, { fontSize: 18 }, on && { color: C.onAccent }, sky && [s.near, { color: '#FFFFFF' }]]}>{date}</Text>
    <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: dot ? (on ? C.onAccent : dot === 'is' ? C.sun : C.soft) : 'transparent', ...(sky && dot ? { boxShadow: `0 0 0 1px ${C.low}99` } : null) }} />
  </>
);
/** İş itilirken kabaran yarın. Şeridin hazır resmi her karede yeniden boyanmasın diye günün eşi onun üstünde büyür */
function Catch({ pull, children }: { pull: SharedValue<number>; children: ReactNode }) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, pull.get() * 4), transform: [{ scale: still ? 1 : 1 + 0.17 * pull.get() }] }));
  return (
    <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', left: 16 + WIDE + 8, top: SWELL, width: WIDE, alignItems: 'center', gap: 2, paddingVertical: 8, borderWidth: 2, borderColor: C.sun, borderRadius: 22, backgroundColor: C.sheet, backgroundImage: C.glass }, style]}>
      {children}
    </Animated.View>
  );
}

/** Haftanın uçuşa en uygun günü: kartın üst kenarına konan drone. Kaba tahminde içi boştur */
const Best = ({ rough }: { rough: boolean }) => (
  <View style={{ position: 'absolute', top: -8.5, width: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: rough ? C.sheet : C.accent, boxShadow: `0 0 0 1.5px ${rough ? C.accent : C.low}` }}>
    <Icon name="quadcopter" size={14} color={rough ? C.accent : C.onAccent} />
  </View>
);

/** İki haftalık şerit: gün, tarih, iş varsa nokta, arkasında günün göğü. Sonundaki düğme daha ilerisi için takvimi açar */
function Days({ state, now, value, onChange, onLater, has, today, pull, strip }: { state: State; now: number; value: string; onChange: (key: string) => void; onLater: () => void; has: (key: string) => Dot; today: string; pull: SharedValue<number>; strip: RefObject<ScrollViewInstance | null> }) {
  const far = value > addDays(today, AHEAD - 1) ? fromKey(value) : null;
  const shown = useSettled() ? AHEAD : 7;
  const next = addDays(today, 1);
  // Bütün gökler tek resimdir: hava değişince ve saatte bir çizilir. Kayarken, gün seçilince, iş bitince aynı kalır
  const skies = useMemo(() => (state.skies && state.weather ? skiesOf(state, now, AHEAD) : []), [state.skies, state.weather, state.place, state.flight, today, Math.floor(now / HOUR)]);
  const best = useMemo(() => [bestOf(skies.slice(0, 7)), bestOf(skies.slice(7))], [skies]);
  const painted = skies.some(x => x);
  // Kartın boyunu yazı tipi belirler: ölçülmeden çizilmez
  const [high, setHigh] = useState(0);
  const xml = useMemo(() => (painted && high ? skyStrip(state, now, skies, WIDE, 8, high) : ''), [skies, high]);
  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16, marginVertical: -SWELL }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: SWELL }}>
      {/* Hazır resim kutusunun dışını çizmez: drone taşabilsin diye üstte pay */}
      <View style={{ flexDirection: 'row', gap: 8, ...(painted ? { paddingTop: SWELL, marginTop: -SWELL } : null) }} renderToHardwareTextureAndroid collapsable={false}>
      {xml ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: SWELL }}><Svg xml={xml} width={AHEAD * (WIDE + 8) - 8} height={high} baked /></View> : null}
      {Array.from({ length: shown }, (_, i) => {
        const key = addDays(today, i);
        const on = key === value;
        const d = fromKey(key);
        const sky = skies[i];
        const fly = best.includes(key);
        return (
          <Press key={key} onPress={() => onChange(key)} onLayout={i ? undefined : e => setHigh(e.nativeEvent.layout.height)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${dayName(key, today)}${has(key) ? ', iş var' : ''}${sky ? `, ${wordOf(sky.code)} ${deg(sky.hi)}` : ''}${fly ? ', uçuş için haftanın en iyi günü' : ''}`} style={{ width: WIDE, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: 22, ...paint(on) }}>
            <Face name={i ? shortDay(d.getTime()) : 'Bugün'} date={d.getDate()} on={on} dot={has(key)} sky={!!sky && !on} />
            {fly ? <Best rough={sky!.faint} /> : null}
          </Press>
        );
      })}
      <Press onPress={onLater} accessibilityRole="button" accessibilityLabel={far ? `${dayName(value, today)} seçili, başka tarih seç` : 'İleri tarih seç'} style={{ minWidth: 84, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 12, borderRadius: 22, ...paint(!!far) }}>
        <Icon name="calendar-plus" size={22} color={far ? C.onAccent : C.ink} />
        <Text style={[s.soft, { fontSize: 12, lineHeight: 16 }, far ? { color: C.onAccent, fontWeight: '700' } : { color: C.ink }]}>{far ? `${far.getDate()} ${MONTHS[far.getMonth()].slice(0, 3)}` : 'İleri tarih'}</Text>
      </Press>
      </View>
      <Catch pull={pull}>
        <Face name={shortDay(fromKey(next).getTime())} date={fromKey(next).getDate()} dot={has(next)} />
      </Catch>
    </ScrollView>
  );
}

function GoalCard({ goal, now, at }: { goal: Goal; now: number; at: number }) {
  const part = partOf(goal);
  const step = stepOf(goal);
  const color = part >= 1 ? C.sun : C.accent;
  const [open, setOpen] = useState(false);
  return (
    <Item at={at}>
    <View style={{ gap: 10, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Tap style={{ flex: 1 }} onPress={() => router.push(`/ekle?tur=hedef&id=${goal.id}`)} accessibilityRole="button" accessibilityHint="Düzenle">
          <Text style={s.strong}>{goal.name}</Text>
          <Text style={s.soft}>
            {amount(goal.count)} / {amount(goal.target)}
            {goal.unit ? ` ${goal.unit}` : ''}. {paceOf(goal, now)}
          </Text>
        </Tap>
        {goal.steps ? null : <RoundButton icon="minus" label={`${goal.name}, ${step} azalt`} size={36} onPress={() => change(stepGoal(goal.id, -step))} />}
        <View>
          {goal.steps ? (
            <RoundButton key="konular" icon={open ? 'chevron-up' : 'chevron-down'} label={`${goal.name}, konular`} size={36} onPress={() => setOpen(x => !x)} />
          ) : (
            <RoundButton key="ekle" icon={part >= 1 ? 'trophy-outline' : 'plus'} label={`${goal.name}, ${step} ekle`} size={36} strong onPress={() => change(stepGoal(goal.id, step))} />
          )}
          <Once on={part >= 1}>
            <Burst what="kivilcim" />
          </Once>
        </View>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.fill }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}>
        <Animated.View style={{ position: 'absolute', height: 8, borderRadius: 4, backgroundColor: color, width: `${part * 100}%`, transitionProperty: ['width', 'backgroundColor'], transitionDuration: 300, transitionTimingFunction: 'ease-out' }} />
      </View>
    </View>
    {open && goal.steps ? <Topics goal={goal} /> : null}
    </Item>
  );
}

/** İlk satır başlık, gerisi altında; tek satırlık not düz yazıdır */
function NoteCard({ note, gone, onTouch }: { note: Note; gone: boolean; onTouch: () => void }) {
  const [first, ...rest] = note.text.split('\n');
  const more = rest.join('\n').trim();
  const link = note.text.match(/https?:\/\/\S+/)?.[0];
  return (
    <View style={[s.card, { padding: 0 }]} pointerEvents={gone ? 'none' : 'auto'}>
      <Press style={{ padding: 16, paddingBottom: 0 }} onPress={() => router.push(`/ekle?tur=not&id=${note.id}`)} accessibilityRole="button" accessibilityHint="Düzenle">
        <Text style={more ? s.strong : s.body} numberOfLines={more ? 2 : 9}>
          {first}
        </Text>
        {more ? (
          <Text style={[s.soft, { marginTop: 4 }]} numberOfLines={8}>
            {more}
          </Text>
        ) : null}
      </Press>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        {link ? (
          <Press style={{ padding: 13 }} onPress={() => Linking.openURL(link).catch(() => undefined)} accessibilityRole="link" accessibilityLabel="Bağlantıyı aç">
            <Icon name="open-in-new" size={19} color={C.accent} />
          </Press>
        ) : null}
        <Drop
          label={note.text}
          onPress={() => {
            onTouch();
            change(dropNote(note.id));
          }}
        />
      </View>
    </View>
  );
}

const Head = ({ title, label, onAdd }: { title: string; label?: string; onAdd?: () => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingTop: 10, minHeight: 48 }}>
    <Text style={[s.h2, { flex: 1 }]} accessibilityRole="header">
      {title}
    </Text>
    {onAdd ? <RoundButton icon="plus" label={label ?? 'Ekle'} size={38} onPress={onAdd} /> : null}
  </View>
);

/** Seçilen günün planı: gün şeridi, hızlı ekleme, saat sırasıyla dersler, takvimdekiler ve yapılacaklar, bitenler */
export function DayPlan({ state, now, soon, on, day, onDay }: { state: State; now: number; /** Bugünün ve yarının dersleri ve takvimi */ soon: DayEvent[]; /** Sayfaya bakılıyor */ on: boolean; day: string; onDay: (key: string) => void }) {
  const today = dayKey(now);
  /** Açık duran takvim: hangi günden başlar, seçilen gün kime gider */
  const [choosing, setChoosing] = useState<{ at: string; pick: (key: string) => void } | null>(null);
  const [allowed, ask] = useNotify(0);
  const { todos } = state;
  const here = day === today;
  // Bugünün bitmiş etkinliği yer tutmasın
  const coming = useEvents(state, day, on, now).filter(e => !here || e.allDay || e.end + (e.uri ? NEAR : 0) > now);
  const list = useMemo(() => todosOn(state, day, now), [todos, day, now]);
  /** Sınavların günlere düşen konuları */
  const plans = useMemo(() => studyDays(state.goals, today), [state.goals, today]);
  /** O gün olan sınavlar ve ötekilerin o güne düşen payı */
  const study = [...state.goals.filter(g => g.steps && g.until === day).map(goal => ({ goal, steps: [] })), ...(plans.get(day) ?? [])];
  const topics = study.flatMap(x => x.steps);
  const dated = (key: string) => todosOn(state, key, now).some(t => key !== today || !t.done) || state.goals.some(g => g.steps && g.until === key);
  const busy = useMemo(() => new Map(Array.from({ length: AHEAD }, (_, i) => addDays(today, i)).map((key): [string, Dot] => [key, dated(key) ? 'is' : plans.get(key)?.some(x => x.steps.some(y => !y.did)) ? 'konu' : undefined])), [todos, plans, today]);
  const all = list.length + topics.length;
  const left = list.filter(t => !t.done).length + topics.filter(x => !x.did).length;
  const rest = here ? leftovers(state, now) : [];
  const fresh = {
    events: coming,
    open: here ? list.filter(t => !t.done) : list,
    done: here ? list.filter(t => t.done) : [],
    old: here ? oldTodos(state, now) : [],
    later: here ? comingUp(state, now) : [],
    /** Yarına kalabilecek iş sayısı */
    night: rest.length,
    /** Sınavların satırında duran konu */
    lines: study.map(x => ({ id: x.goal.id, shown: (x.steps.find(y => !y.did) ?? x.steps.at(-1))?.text ?? '' })),
  };
  // Yeni eklenen iş beklemeden görünür
  const [{ events, open, done, old, later, night, lines }, touch] = useStill(fresh, `${day} ${state.next}`);
  /** Günün kartındakilerin ve Yaklaşan'dakilerin son hâli; kendi listesinde olmayan silinmiş ya da başka güne geçmiştir */
  const live = new Map([...fresh.open, ...fresh.done, ...fresh.old].map(t => [t.id, t]));
  const ahead = new Map([...fresh.later.flatMap(x => x.todo ?? []), ...fresh.done].map(t => [t.id, t]));
  const [opened, setOpened] = useState(false);
  /** Yaklaşanların hepsi */
  const [far, setFar] = useState(false);
  /** Öncekilerden kaçı çizilir: yüzlercesi sayfayı saniyelerce dondurur */
  const [past, setPast] = useState(PAST);
  const tomorrow = addDays(today, 1);
  const pull = useSharedValue(0);
  const strip = useRef<ScrollViewInstance>(null);
  /** Satır itilmeye başlayınca şerit yarını gösterir */
  const hold = (wait?: number) => {
    touch(wait);
    if (wait) strip.current?.scrollTo({ x: 0 });
  };
  const send = (ids: number[]) => {
    touch();
    change(moveTodos(ids, tomorrow));
  };
  const row = (t: Todo, i: number, rule: boolean, future = false, own = live) => {
    const item = own.get(t.id) ?? t;
    return <TodoRow key={t.id} item={item} was={t} gone={!own.has(t.id)} short={own === ahead} onTouch={hold} onMove={canWait(item, today) ? () => send([t.id]) : undefined} pull={pull} now={now} at={i} rule={rule} future={future} />;
  };
  const rows = inHours(open, events, day);
  /** Sınavın konuları saatlilerden sonra, ötekilerden önce durur */
  const first = lines.length ? rows.filter(x => x.at < '99').length : rows.length;
  const line = ({ todo: t, event: e }: (typeof rows)[number], i: number) => {
    const at = i < first ? i : i + lines.length;
    // Art arda dersler tek öbektir, araları çizilmez
    const rule = at > 0 && (at > i || !!t || !!rows[i - 1].todo);
    if (t) return row(t, at, rule, !here && !!t.repeat && t.day !== day);
    return e ? (
      <Item key={e.id + e.begin} at={at}>
        {rule ? <Rule /> : null}
        <View style={{ paddingTop: rows[i - 1]?.event ? 0 : 5, paddingBottom: rows[i + 1]?.event ? 0 : 5 }}>
          <EventRow event={e} now={now} />
        </View>
      </Item>
    ) : null;
  };
  // Uygulama açıkken gün dönerse tekrarlı işler de yeni güne geçer
  const was = useRef(today);
  useEffect(() => {
    if (was.current !== today) settle().catch(() => undefined);
    was.current = today;
  }, [today]);
  /** Yazıda gün yoksa işin günü */
  const given = here ? '' : day;
  /** Gün ve saat yazının içinden bulunur, düğmelerden düzeltilir; saati olan iş, izin varsa hatırlatılır */
  const quick = async (text: string, read: JobRead | null) => {
    const jobs = (rings: boolean) => jobsOf(text, read!, rings, read!.now);
    const rings = jobs(read!.ring).some(x => x.part.remind) && (allowed || (await ask(false)));
    await change(addJobs(jobs(rings)));
  };
  return (
    <View style={{ gap: 10 }}>
      <Days state={state} now={now} value={day} onChange={onDay} onLater={() => setChoosing({ at: day, pick: key => { onDay(key); router.push(`/ekle?tur=is&gun=${key}`); } })} has={key => busy.get(key)} today={today} pull={pull} strip={strip} />
      <AddLine keep="bugun" placeholder={here ? 'Ne yapılacak? Yarın 3’te ders gibi' : `${dayName(day, todayAt(now))} için iş`} max={MOST_JOB_TEXT} onAdd={quick} job={{ day: given, may: () => allowed || ask(), calendar: (at, pick) => setChoosing({ at: at > today ? at : today, pick }) }} long={{ name: 'Nota yaz', go: metin => router.push({ pathname: '/ekle', params: { tur: 'not', metin: wrapText(metin) } }), saved: text => state.notes.some(n => n.text === text) }} />
      {here && Panom?.nextAlarm && Panom.setAlarm ? <Wake state={state} now={now} soon={soon} on={on} /> : null}
      {open.length || done.length || events.length || lines.length ? null : later.length ? <Text style={[s.soft, { textAlign: 'center', paddingVertical: 14 }]}>Bugün boş</Text> : <Empty pose="dans" title={here ? 'Bugün boş' : 'Bu gün boş'} />}
      {open.length || done.length || old.length || events.length || lines.length ? (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {here && (open.length || done.length || topics.length) ? (
            <View style={{ gap: 10, padding: 18, paddingBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={[s.h2, { flex: 1 }]} accessibilityRole="header">{left ? `${left} iş kaldı` : all ? 'Hepsi bitti' : 'Bugün boş'}</Text>
                <Text style={s.soft}>{all - left} / {all}</Text>
              </View>
              <Wave part={all ? 1 - left / all : 0} />
            </View>
          ) : null}
          {rows.slice(0, first).map(line)}
          {lines.map(({ id, shown }, i) => {
            const goal = state.goals.find(g => g.id === id);
            return goal?.steps ? (
              <Item key={`hedef${id}`} at={first + i}>
                {i || first ? <Rule /> : null}
                <StudyLine goal={goal} steps={study.find(x => x.goal.id === id)?.steps ?? []} shown={shown} day={day} onTouch={touch} />
              </Item>
            ) : null;
          })}
          {rows.slice(first).map((x, i) => line(x, first + i))}
          {night ? (
            <Item style={!rest.length && GONE}>
              <Rule />
              <Press
                disabled={!rest.length}
                onPress={() => {
                  land(pull);
                  send(rest.map(t => t.id));
                }}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18, minHeight: 54 }}>
                <Icon name="weather-night" size={22} color={C.accent} />
                <Text style={[s.body, { color: C.accent }]}>{(rest.length || night) > 1 ? `Kalan ${rest.length || night} iş yarına` : 'Kalan iş yarına'}</Text>
              </Press>
            </Item>
          ) : null}
          {done.length || old.length ? (
            <>
              {open.length || events.length || lines.length ? <Rule /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Press onPress={() => setOpened(x => !x)} accessibilityRole="button" accessibilityState={{ expanded: opened }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, paddingLeft: 16, minHeight: 54 }}>
                  <Icon name={opened ? 'chevron-up' : 'chevron-down'} size={25} color={C.soft} />
                  <Text style={[s.body, { color: C.soft }]}>{done.length ? `${done.length} biten` : 'Daha önce bitenler'}</Text>
                </Press>
                {[...done, ...old].some(t => !t.repeat) ? (
                  <Press style={{ padding: 16 }} onPress={() => change(clearPast)} accessibilityRole="button" accessibilityLabel="Bitenleri sil">
                    <Icon name="playlist-remove" size={22} color={C.soft} />
                  </Press>
                ) : null}
              </View>
              {opened ? done.map((t, i) => row(t, i, true)) : null}
              {opened && done.length && old.length ? <Text style={[s.soft, { paddingLeft: 54, paddingTop: 12 }]}>Daha önce</Text> : null}
              {opened ? old.slice(0, past).map((t, i) => row(t, i, !done.length || i > 0)) : null}
              {opened && old.length > past ? <More count={old.length - past} onPress={() => setPast(past + 2 * PAST)} /> : null}
            </>
          ) : null}
        </Card>
      ) : null}
      {later.length ? (
        <>
          <Head title="Yaklaşan" />
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {(far || later.length <= NEXT + 1 ? later : later.slice(0, NEXT)).map(({ todo, goal }, i) => {
              if (todo) return row(todo, i, i > 0, false, ahead);
              const mine = state.goals.find(g => g.id === goal!.id);
              return mine?.steps ? (
                <Item key={`hedef${mine.id}`} at={i}>
                  {i ? <Rule /> : null}
                  <StudyLine goal={mine} steps={[]} shown="" day={today} onTouch={touch} />
                </Item>
              ) : null;
            })}
            {far || later.length <= NEXT + 1 ? null : <More count={later.length - NEXT} onPress={() => setFar(true)} />}
          </Card>
        </>
      ) : null}
      <Modal visible={!!choosing} transparent animationType="fade" onRequestClose={() => setChoosing(null)} statusBarTranslucent>
        <Tap onPress={() => setChoosing(null)} accessibilityLabel="Kapat" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 }}>
          {/* Takvimin içine dokunmak kapatmasın */}
          <Tap style={{ backgroundColor: C.sheet, borderRadius: 24, padding: 16, gap: 14 }}>
            {choosing ? (
              <DatePicker
                value={choosing.at}
                from={today}
                busy={dated}
                onPick={key => {
                  setChoosing(null);
                  choosing.pick(key);
                }}
              />
            ) : null}
          </Tap>
        </Tap>
      </Modal>
    </View>
  );
}

export const Goals = ({ goals, now }: { goals: Goal[]; now: number }) => (
  <View style={{ gap: 10 }}>
    <Head title="Hedefler" label="Hedef ekle" onAdd={() => router.push('/ekle?tur=hedef')} />
    {goals.length ? (
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {goals.map((g, i) => (
          <View key={g.id}>
            {i ? <View style={{ height: 1, marginHorizontal: 18, backgroundColor: C.ink, opacity: 0.09 }} /> : null}
            <GoalCard goal={g} now={now} at={i} />
          </View>
        ))}
      </Card>
    ) : <Empty pose="oku" title="Bir hedef koy" line="12 kitap, 5 kilo, 10.000 TL" pill="Hedef ekle" pillIcon="plus" onPress={() => router.push('/ekle?tur=hedef')} />}
  </View>
);

export function Notes({ notes }: { notes: Note[] }) {
  const [held, touch] = useStill(notes, String(usePick(x => x.next)));
  const live = new Map(notes.map(n => [n.id, n]));
  return (
    <View style={{ gap: 10 }}>
      <Head title="Notlar" label="Not ekle" onAdd={() => router.push('/ekle?tur=not')} />
      {held.length ? (
        // shortcut: bütün notlar birden çizilir, yüzlerce notta yavaşlarsa FlatList masonry'ye geç
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {(held.length > 1 ? [0, 1] : [0]).map(side => (
            <View key={side} style={{ flex: 1, gap: 10 }}>
              {held
                .filter((_, i) => held.length < 2 || i % 2 === side)
                .map((n, i) => (
                  <Item key={n.id} at={i * 2 + side} style={!live.has(n.id) && GONE}>
                    <NoteCard note={live.get(n.id) ?? n} gone={!live.has(n.id)} onTouch={touch} />
                  </Item>
                ))}
            </View>
          ))}
        </View>
      ) : (
        <Empty pose="mektup" title="Not yok" pill="Not yaz" pillIcon="pencil-outline" onPress={() => router.push('/ekle?tur=not')} />
      )}
    </View>
  );
}
