import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cardOf, openKinds, type Card as Daily, type DailyKind } from '@/core/daily';
import { motionOf } from '@/core/character';
import { festOf } from '@/core/fisek';
import { letterOf, type Letter } from '@/core/mektup';
import { petOf } from '@/core/pet';
import { addDays, goalsLine, nextName, notesLine } from '@/core/plan';
import { headline, meteorsFrom, outlook } from '@/core/scenes';
import { mix } from '@/core/svg';
import { showOf } from '@/core/defter';
import { dayKey, drink, fromKey, isListed, nextDaily, readLetter, seeAnime, startShow, takeDaily, undo, useLoaded, waterToday, type State } from '@/core/store';
import { DAYS, HOUR, deg, longDate, nowOf } from '@/core/weather';
import { change, refreshDaily, refreshShows } from '@/core/widgets';
import { Segment } from '@/ui/cubuk';
import { Bright, C, Card, Icon, Pill, RoundButton, Screen, Scroll, UndoBar, UndoRoom, paint, s, useRoom, type IconName } from '@/ui/kit';
import { Press, Tap, usePage, useSettled } from '@/ui/motion';
import { DayPlan, Goals, Notes, useEvents, useNow } from '@/ui/plan';
import { ShowRow } from '@/ui/defter';
import { Dokun, Fisek } from '@/ui/fisek';
import { SlowCard } from '@/ui/form';
import { MeteorTouch, Meteors } from '@/ui/goktasi';
import { PetArt } from '@/ui/pet';
import { Sheet } from '@/ui/sor';
import { Chip, VersionChip, newVersion } from '@/ui/surum';
import { useCharging } from '@/ui/bilet';
import { Buddy, Clouds, Horizon } from '@/ui/ufuk';
import { Yaprak, useLeaf } from '@/ui/yaprak';
import { NewsChip } from '@/ui/yenilik';

const ICONS: Record<DailyKind, IconName> = { anime: 'television-play', gorev: 'lightning-bolt-outline', yemek: 'silverware-fork-knife', tarih: 'history', yapi: 'minecraft' };
/** 1 Ocak'ta gün boyu yeni yılı kutlar */
const hello = (at: Date, hour = at.getHours()) => (at.getMonth() === 0 && at.getDate() === 1 ? 'Mutlu yıllar' : hour < 5 ? 'İyi geceler' : hour < 11 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar');

function DailyCard({ card, took, width }: { card: Daily; took: boolean; width: number }) {
  const { anime } = card;
  const next = () => change(nextDaily(card.kind)).then(refreshDaily).catch(() => undefined);
  return (
    <Card style={{ width, gap: 12, overflow: 'hidden' }}>
      {/* Türünün simgesi köşede büyük ve soluk durur */}
      {anime ? null : (
        <View style={{ position: 'absolute', right: -26, bottom: -30, opacity: 0.13, transform: [{ rotate: '-12deg' }] }} pointerEvents="none">
          <Icon name={ICONS[card.kind]} size={170} color={C.accent} />
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name={ICONS[card.kind]} size={20} color={C.accent} />
        <Text style={[s.soft, { flex: 1, color: C.accent, fontWeight: '700' }]}>{card.over}</Text>
        <RoundButton icon="shuffle-variant" label={`${card.over}, başka öner`} size={36} onPress={next} />
      </View>
      <View style={{ flexDirection: 'row', gap: 14, flex: 1 }}>
        {anime ? <Image source={{ uri: anime.cover }} style={{ width: 96, height: 136, borderRadius: 14, backgroundColor: anime.color }} accessibilityLabel={`${anime.title} kapağı`} /> : null}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h2}>{card.title}</Text>
          {anime ? <Text style={s.soft}>{card.meta}</Text> : null}
          <Text style={s.body}>{card.note}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {anime ? (
          <Pill text={took ? 'İzliyorsun' : 'İzlemeye başla'} icon={took ? 'check' : 'play'} strong={!took} disabled={took} onPress={() => change(startShow(showOf(anime.id)!)).then(refreshShows).catch(() => undefined)} />
        ) : card.todo ? (
          <Pill key="liste" text={took ? 'Listende' : 'Listeme ekle'} icon={took ? 'check' : 'playlist-plus'} strong={!took} disabled={took} onPress={() => change(takeDaily(card.todo))} />
        ) : null}
        {/* Her animede ayrı düğme: çift dokunuş sıradakini de izlenmiş saymasın */}
        {anime ? <Pill key={anime.id} text="İzledim" icon="eye-check-outline" onPress={() => change(seeAnime(anime.id)).then(refreshDaily).catch(() => undefined)} /> : null}
        {card.url ? <Pill text="Devamını oku" icon="open-in-new" onPress={() => Linking.openURL(card.url!)} /> : null}
      </View>
    </Card>
  );
}

/** Uygulama simgesindeki "Bardak su": sayfa açılınca bir bardak yazılır, birkaç saniye geri alınabilir */
function Glass({ state, now }: { state: State; now: number }) {
  const { su } = useLocalSearchParams<{ su?: string }>();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!su) return;
    setTimeout(() => router.setParams({ su: undefined }));
    change(drink(1));
    setShown(true);
  }, [su]);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(false), 5000);
    return () => clearTimeout(timer);
  }, [shown]);
  const room = useRoom();
  if (!shown) return null;
  return (
    <View style={[s.over, s.undo, { bottom: room + 48 }]}>
      <Text style={[s.undoText, { flex: 1 }]} accessibilityLiveRegion="polite">
        Bir bardak yazıldı, bugün {waterToday(state, now)}
      </Text>
      <Tap onPress={() => change(drink(-1)).then(() => setShown(false))} accessibilityRole="button" hitSlop={12}>
        <Text style={[s.undoText, { color: C.accent, fontWeight: '700' }]}>Geri al</Text>
      </Tap>
    </View>
  );
}

/** Pazar akşamı gelen mektup, göğün tepesindeki düğmeden ya da petin elindeki zarftan açılır. Yalnız “Okudum” onu kaldırır */
function LetterSheet({ letter, state, now, onClose }: { letter: Letter; state: State; now: number; onClose: () => void }) {
  const { kind, name } = state.pet;
  const { height, fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  // Kutu altta oturur, açılan sayfa onun ardında kalırdı: önce kapanır
  const leave = (go: () => void) => () => {
    onClose();
    go();
  };
  return (
    <Sheet label="Haftanın mektubu" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PetArt motion={motionOf(kind, 'mektup', petOf(state, now, {}).outfit)} width={76} running={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.soft}>Haftanın mektubu</Text>
          <Text style={s.h2}>{letter.hello}</Text>
        </View>
      </View>
      {/* Dolu haftanın mektubu ekrana sığmaz: yalnız yazısı kayar, düğmeler yerinde kalır. 220: başı, düğmeleri ve kutunun kenarları */}
      <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.86 - bottom - 220 * Math.max(1, fontScale) }} contentContainerStyle={{ gap: 12 }}>
        {[...letter.lines, letter.bye].map(line => (
          <Text key={line} style={s.body}>
            {line}
          </Text>
        ))}
        <Text style={s.strong}>{name}</Text>
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
        <Pill text="O güne bak" icon="calendar-heart" onPress={leave(() => router.push(`/gun?g=${letter.week}`))} />
        <Pill text="Okudum" icon="heart-outline" strong onPress={leave(() => change(readLetter(letter.week)))} />
      </View>
    </Sheet>
  );
}

const FILTERS = [
  { id: 'hepsi', name: 'Hepsi' },
  { id: 'is', name: 'İşler' },
  { id: 'hedef', name: 'Hedefler' },
  { id: 'not', name: 'Notlar' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];
/** "Hepsi"de bu kadarı olduğu gibi durur; fazlası bir bakışlık düğmeye iner */
const FEW = 2;
/** "Hepsi"deki bir bakışlık düğme: listenin adı ve özeti (ad, sayılar): yan yana sığmayınca sayılar alta iner; dokununca kendi sekmesi açılır */
const Glance = ({ icon, title, line, onPress }: { icon: IconName; title: string; line: [string, string]; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}: ${line.join(' ')}`} renderToHardwareTextureAndroid style={{ flex: 1, minHeight: 56, borderRadius: 20, paddingVertical: 9, paddingLeft: 14, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 8, ...paint() }}>
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={16} color={C.accent} />
        <Text style={[s.strong, { fontSize: 15 }]}>{title}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 5 }}>
        {line.map((x, i) => (x ? <Text key={i} style={[s.soft, { fontSize: 13, lineHeight: 17, maxWidth: '100%' }]} numberOfLines={1}>{x}</Text> : null))}
      </View>
    </View>
    <Icon name="chevron-right" size={20} color={C.soft} />
  </Press>
);
/** Tepedeki gökyüzünün boyu */
const SKY = 330;
/** Bu kadar bakılmayan sayfa yine bugünle açılır */
const AWAY = 10 * 60000;

/** Günün kendisi ve planı: hava, işler, hedefler, notlar, öneriler. plan: hatırlatmaya, mektup: mektubun haberine dokunulunca */
export default function Today() {
  const { plan, mektup } = useLocalSearchParams<{ plan?: string; mektup?: string }>();
  const state = usePage();
  const loaded = useLoaded();
  const focused = useIsFocused();
  // Gece yarısını fişekler haber verir: selam ve tarih dakikanın dolmasını beklemez
  const [turned, setTurned] = useState(0);
  const now = Math.max(useNow(focused), turned);
  const today = dayKey(now);
  const [filter, setFilter] = useState<Filter>('hepsi');
  const [picked, setPicked] = useState('');
  const day = picked > today ? picked : today;
  const looked = useRef(now);
  useEffect(() => {
    if (plan || now - looked.current > AWAY) {
      setFilter('hepsi');
      setPicked('');
    }
    // Açılırken yönlendirici ilk anda hazır değildir
    if (plan) setTimeout(() => router.setParams({ plan: undefined }));
    looked.current = now;
  }, [plan, now]);
  const { weather, goals, notes } = state;
  /** Şeritte seçilen ilerideki gün: tepedeki gök, derece ve söz onundur */
  const ahead = useMemo(() => (day > today ? outlook(state, day, now) : null), [state.weather, state.place, state.flight, day, today]);
  const next = day === addDays(today, 1);
  const hour = nowOf(weather, now);
  const soon = useEvents(state, today, focused, now, 2);
  const letter = letterOf(state, now);
  /** Açık duran mektubun haftası: gelecek pazarınki kendiliğinden açılmasın */
  const [reading, setReading] = useState('');
  const open = () => setReading(letter?.week ?? '');
  useEffect(() => {
    if (!mektup || !loaded) return;
    setTimeout(() => router.setParams({ mektup: undefined }));
    open();
  }, [mektup, loaded]);
  const cards = openKinds(state).flatMap(kind => cardOf(kind, state, now) ?? []);
  const all = filter === 'hepsi';
  const below = useSettled(loaded) && all;
  const { width } = useWindowDimensions();
  const room = useRoom();
  const charging = useCharging(focused);
  const [manyGoals, manyNotes] = [goals.length > FEW, notes.length > FEW];
  const fest = festOf(state, now);
  const meteors = meteorsFrom(state, now, width, SKY);
  const leaf = useLeaf(state, loaded && focused && day === today && !fest);
  // Akşam aşağıda kalan sayfa yeni güne tepesinden başlar: yaprak görünmeden asılmasın
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (leaf.day) page.current?.scrollTo({ y: 0, animated: false });
  }, [leaf.day]);
  if (!loaded) return <Screen title="Bugün">{null}</Screen>;
  // Göğün tepesinde en çok üç düğme durur, bekleyemeyen önde: mektup pazartesi gecesi gider, masa saati fişten çekilince. Yenilikler Ayarlar'da da vardır
  const chips = [
    letter ? <Chip key="mektup" icon="email-heart-outline" text="Mektup" label="Haftanın mektubu" onPress={open} /> : null,
    charging ? <Chip key="masa" icon="clock-outline" text="Masa saati" label="Masa saati" onPress={() => router.push('/masa')} /> : null,
    newVersion(state, now) ? <VersionChip key="surum" state={state} now={now} /> : null,
    <NewsChip key="yeni" state={state} now={now} />,
  ].filter(Boolean);
  return (
    <Screen
      title={!ahead ? hello(new Date(now)) : next ? nextName(now) : DAYS[new Date(ahead.at).getDay()]}
      scene={<Horizon high={SKY} clear at={ahead?.at} fine={!!ahead && !ahead.day} />}
      air={
        <>
          {meteors && !ahead ? <Meteors from={meteors} high={SKY} /> : null}
          {ahead && !ahead.day ? null : <Clouds high={SKY} at={ahead?.at} />}
          {fest && !ahead ? <Fisek fest={fest} high={SKY} onYear={() => setTurned(Date.now())} /> : null}
        </>
      }
      high={SKY}
      right={
        <>
          <RoundButton icon="airplane" label="Odak uçuşu" onPress={() => router.push('/ucus')} />
          <RoundButton icon="plus" label="Yeni ekle" strong onPress={() => router.push(filter === 'hedef' || filter === 'not' ? `/ekle?tur=${filter}` : `/ekle?tur=is${day > today ? `&gun=${day}` : ''}`)} />
          <RoundButton icon="cog-outline" label="Ayarlar" onPress={() => router.push('/ayarlar')} />
        </>
      }>
      <Scroll style={s.fill} contentContainerStyle={[s.list, { gap: 14, paddingBottom: room }]} keyboardShouldPersistTaps="handled" onTouchStart={leaf.touch} ref={page}>
        {/* 164: petin rüyası başının üstünde süzülür, tepedeki düğmelere değmez */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 4, height: 164 }}>
          {ahead ? null : fest ? <Dokun high={SKY} /> : meteors ? <MeteorTouch from={meteors} /> : null}
          <Press onPress={() => router.navigate(ahead?.day ? `/hava?gun=${day}` : '/hava')} accessibilityRole="button" accessibilityHint="Hava sayfasını aç" style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingBottom: 6 }}>
            {(ahead ? ahead.day : hour) ? <Text style={[s.huge, s.sky, { fontSize: 62, lineHeight: 70, letterSpacing: -2 }]}>{deg(ahead ? ahead.day!.hi : hour!.temp)}</Text> : null}
            <View style={{ flex: 1, paddingBottom: 9 }}>
              {/* Tepenin boyu sabittir: seçilen günün dört satırı büyük yazıda başlığın altına kayardı */}
              <Bright maxFontSizeMultiplier={ahead ? 1.1 : 1.3} style={[s.strong, { fontSize: 15 }]}>{!ahead ? longDate(now) : next && !ahead.note ? longDate(ahead.at) : `${longDate(ahead.at).replace(/ \S+$/, '')}, ${ahead.note || `${Math.round((fromKey(day).getTime() - fromKey(today).getTime()) / (24 * HOUR))} gün sonra`}`}</Bright>
              <Bright maxFontSizeMultiplier={ahead ? 1.1 : 1.3} style={s.strong}>{ahead ? ahead.said : headline(state, now, soon)}</Bright>
            </View>
          </Press>
          <View>
            <Buddy state={state} now={now} width={74} running={focused} />
            {/* Elinde zarf varken pete dokunmak mektubu açar. Az önceki sevinci sayılmaz: birazdan zarfı yine elindedir */}
            {letter && petOf({ ...state, pet: { ...state.pet, act: null } }, now, {}).pose === 'mektup' ? <Tap onPress={open} accessibilityRole="button" accessibilityLabel="Haftanın mektubu" style={StyleSheet.absoluteFill} /> : null}
          </View>
          {/* Seyrek çıkanlar tek sıradadır, günü aşağı itmez. Dar ekranda sığmayan alt sıraya, petin başına inmez, görünmez. Yaprak asılıyken yerleri onundur */}
          {leaf.day ? null : (
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: 8, rowGap: 20 }}>
              {chips.slice(0, 3)}
            </View>
          )}
        </View>
        <Segment options={FILTERS} value={filter} onChange={setFilter} />
        {all ? <SlowCard /> : null}

        {all || filter === 'is' ? <DayPlan state={state} now={now} soon={soon} on={focused} day={day} onDay={setPicked} /> : null}
        {/* Boş olan yalnızca kendi düğmesinde görünür, günün önerilerini aşağı itmesin */}
        {/* Sınav zaten "Yaklaşan"da durur: düğme önce orada görünmeyen hedefi söyler */}
        {/* "Hepsi" her şeyi tutar: az olan liste olduğu gibi durur, çok olan bir bakışlık düğmeye iner ve kendi sekmesini açar */}
        {below && (manyGoals || manyNotes) ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {manyGoals ? <Glance icon="flag-outline" title="Hedefler" line={goalsLine([...goals.filter(g => !g.steps), ...goals.filter(g => g.steps)])} onPress={() => setFilter('hedef')} /> : null}
            {manyNotes ? <Glance icon="note-text-outline" title="Notlar" line={notesLine(notes)} onPress={() => setFilter('not')} /> : null}
          </View>
        ) : null}
        {(below && goals.length && !manyGoals) || filter === 'hedef' ? <Goals goals={goals} now={now} /> : null}
        {(below && notes.length && !manyNotes) || filter === 'not' ? <Notes notes={notes} /> : null}

        {below && state.shows.length ? (
          <View style={{ gap: 10 }}>
            <Text style={[s.h2, { paddingLeft: 4, paddingTop: 6 }]} accessibilityRole="header">
              Kaldığın yer
            </Text>
            {state.shows.map(x => (
              <ShowRow key={x.id} show={x} />
            ))}
          </View>
        ) : null}

        {below && cards.length ? (
          <>
            <Text style={[s.h2, { paddingLeft: 4, paddingTop: 6 }]} accessibilityRole="header">
              Günün önerileri
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width - 48} decelerationRate="fast" style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
              {cards.map(card => (
                <DailyCard key={card.kind} card={card} width={width - 60} took={card.anime ? state.shows.some(x => x.id === card.anime!.id) : isListed(state, card.todo)} />
              ))}
            </ScrollView>
          </>
        ) : null}
        <UndoRoom />
        {/* Sonda durur: düşerken altındaki kartların önünden geçer, gidince hiçbir şey yer değiştirmez */}
        {leaf.day ? <Yaprak key={leaf.day} state={state} leaf={leaf} /> : null}
      </Scroll>
      <Glass state={state} now={now} />
      <UndoBar onPress={() => change(undo)} />
      {letter && reading === letter.week && focused ? <LetterSheet letter={letter} state={state} now={now} onClose={() => setReading('')} /> : null}
    </Screen>
  );
}
