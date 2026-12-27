import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Modal, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { KINDS, OUTFITS, motionOf, outfitName, plainOf, type Kind, type Pose } from '@/core/character';
import { CARDS } from '@/core/cards';
import { itemOf } from '@/core/catalog';
import { gather } from '@/core/live';
import { backAt } from '@/core/gezi';
import { playNote } from '@/core/mangala';
import { THINGS, hasRoom, roomOf, touchOf } from '@/core/oda';
import { dreamOf } from '@/core/ogun';
import { ART } from '@/core/pet-art';
import { RED, type Live } from '@/core/panels';
import { ACT_MS, FULL, indoors, levelOf, outing, petOf, staysUp } from '@/core/pet';
import { moodAsk } from '@/core/renk';
import { horizon } from '@/core/scenes';
import { awayOf, callPet, feed, fromKey, hiddenIn, mealsToday, moodDay, owns, pat, seeCard, setMood, setPet, settleTrip, startTrip, toldFound, useLoaded, type Mood, type Pet, type State, type Touch } from '@/core/store';
import { STAY, FARE, TRIPS, canTravel, giftFrom, tripOf } from '@/core/trips';
import { MONTHS } from '@/core/weather';
import { change } from '@/core/widgets';
import { Segment } from '@/ui/cubuk';
import { Group, Month, Toggle } from '@/ui/form';
import { C, Icon, Pill, RoundButton, Screen, paint, s, useRoom, type IconName } from '@/ui/kit';
import { tell } from '@/ui/sor';
import { Arrive, Bump } from '@/ui/kutla';
import { Press, Tap, usePage, useVisible } from '@/ui/motion';
import { Bound } from '@/ui/cam';
import { reachOf } from '@/ui/doku';
import { Canli, Sev, squeeze, tickle, useFeel, type Feel } from '@/ui/canli';
import { feel as buzz } from '@/ui/dokun';
import { COOKIE, PetArt } from '@/ui/pet';
import { Preview, Room } from '@/ui/preview';
import { Ruya } from '@/ui/ruya';
import { Svg } from '@/ui/svg';

/** Sahnenin en büyük boyu ve petin onun içindeki payı */
const [STAGE, PET_PART] = [380, 290 / 380];
/** Yuvarlak düğmelerin çapı */
const ROUND = 64;
/** Dokununca geçtiği pozlar */
const WARM: Pose[] = ['sevgi', 'sevin', 'dans', 'ye'];
const NAMES: Record<Kind, string> = { claude: 'Claude', kedi: 'Piksel', yak: 'Ironing' };

/** Yukarı, pete doğru sürüklenir; pet yaklaşan kurabiyeye eğilir. Dokunmak da besler: sürükleyemeyen için. far: petin kurabiyeye yatay uzaklığı */
function Cookie({ onFeed, feel, far }: { /** Yedi mi */ onFeed: () => boolean; feel: Feel; far: number }) {
  const [x, y] = [useSharedValue(0), useSharedValue(0)];
  const drag = usePanGesture({
    onUpdate: e => {
      x.set(e.translationX);
      y.set(e.translationY);
      const near = Math.min(1, Math.max(0, -e.translationY / 110));
      feel.near.set(near);
      feel.lean.set(near * Math.min(1, Math.max(-1, (e.translationX - far) / far)));
    },
    onDeactivate: e => {
      feel.near.set(withSpring(0, { duration: 500, dampingRatio: 0.6 }));
      feel.lean.set(withSpring(0, { duration: 650, dampingRatio: 0.45 }));
      if (e.translationY < -70) scheduleOnRN(onFeed);
      x.set(withSpring(0, { duration: 400, dampingRatio: 0.8 }));
      y.set(withSpring(0, { duration: 400, dampingRatio: 0.8 }));
    },
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: 1 + Math.max(-0.5, Math.min(0, y.get() / 400)) }] }));
  /** Dokununca pete doğru atılır, yerine yenisi gelir */
  const toss = () => {
    if (!onFeed()) return;
    x.set(withSequence(withTiming(far, { duration: 300 }), withTiming(0, { duration: 0 })));
    y.set(withSequence(withTiming(-170, { duration: 300, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 })));
  };
  return (
    <GestureDetector gesture={drag}>
      <Animated.View style={[{ zIndex: 2 }, moved]}>
        <Press onPress={toss} accessibilityRole="button" accessibilityLabel="Kurabiye ver" hitSlop={8}>
          <Svg xml={COOKIE} width={42} height={42} />
        </Press>
      </Animated.View>
    </GestureDetector>
  );
}

/** Yukarıdan aşağı: saç, yüz, gövde, ayak. Yeri bilinmeyen dokunuş yalnızca okşar */
const touchAt = (part: number): Touch | undefined => (!(part >= 0) ? undefined : part < 0.22 ? 'bas' : part < 0.42 ? 'gozluk' : part < 0.76 ? 'karin' : 'ayak');

const MOODS: { id: Mood; name: string; icon: IconName; color: () => string }[] = [
  { id: 'iyi', name: 'İyi', icon: 'emoticon-happy-outline', color: () => C.accent },
  { id: 'orta', name: 'Orta', icon: 'emoticon-neutral-outline', color: () => C.sun },
  { id: 'kotu', name: 'Kötü', icon: 'emoticon-sad-outline', color: () => RED },
];

/** Günün sorusu ve ayın duygu takvimi */
function Moods({ moods, now }: { moods: Pet['moods']; now: number }) {
  const asked = moodDay(now);
  const today = moods[asked];
  const d = fromKey(asked);
  const [year, month] = [d.getFullYear(), d.getMonth()];
  return (
    <Group title={moodAsk(now)}>
      {today ? null : (
        <Text style={[s.soft, { position: 'absolute', right: 16, top: 15, color: '#3A2A12', fontWeight: '700', fontSize: 12.5, lineHeight: 17, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 11, backgroundColor: C.sun, overflow: 'hidden' }]}>+1 kurabiye</Text>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup">
        {MOODS.map(m => {
          const on = today === m.id;
          return (
            <Press key={m.id} onPress={() => change(setMood(m.id, Date.now(), asked))} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={m.name} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 18, backgroundColor: on ? m.color() : C.fill }}>
              <Icon name={m.icon} size={30} color={on ? C.onAccent : m.color()} />
              <Text style={[s.soft, { color: on ? C.onAccent : C.ink }]}>{m.name}</Text>
            </Press>
          );
        })}
      </View>
      <Month
        year={year}
        month={month}
        day={(key, n) => {
          const mood = MOODS.find(m => m.id === moods[key]);
          return (
            // Geçmiş güne dokununca o günün resmi açılır (gun.tsx)
            <Tap onPress={() => router.push(`/gun?g=${key}`)} disabled={key > asked} hitSlop={5} accessibilityRole="button" accessibilityLabel={`${n} ${MONTHS[month]}${mood ? `, ${mood.name}` : ''}, o güne bak`} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: mood ? mood.color() : 'transparent', borderWidth: n === d.getDate() ? 1.5 : 0, borderColor: C.ink }}>
              <Text style={[s.soft, { fontSize: 12, lineHeight: 16 }, mood && { color: C.onAccent, fontWeight: '700' }]}>{n}</Text>
            </Tap>
          );
        }}
      />
    </Group>
  );
}

const day = (key: string) => { const d = fromKey(key); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

/** Açılan kartpostal: gezinin resmi, notu, getirdiği eşya ve kıyafet. Raftaki eşyadan da açılır */
function Postcard({ pet, open, show, width }: { pet: Pet; open: string | null; show: (id: string | null) => void; width: number }) {
  const card = open ? tripOf(open) : undefined;
  const got = pet.album.find(c => c.id === open);
  const full = Math.min(width, 380) - 48;
  return (
    <Modal visible={!!card} transparent animationType="fade" onRequestClose={() => show(null)} statusBarTranslucent>
      <Tap onPress={() => show(null)} accessibilityLabel="Kapat" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        {card ? (
          <Arrive style={{ backgroundColor: '#FFF8EA', borderRadius: 18, padding: 12, gap: 10, width: full + 24 }}>
            <Image source={CARDS[card.id]} style={{ width: full, height: (full * 4) / 3, borderRadius: 10 }} accessibilityLabel={card.title} />
            <Text style={[s.h2, { color: '#4A2A1C' }]}>{card.title}</Text>
            <Text style={[s.body, { color: '#4A2A1C' }]}>{card.note}</Text>
            {got ? <Text style={[s.soft, { color: '#8A6A55' }]}>{`${pet.name}, ${card.to}, ${day(got.day)}`}</Text> : null}
            {card.id in THINGS && `esya_${card.id}` in ART ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 10, backgroundColor: '#F3E6CF' }}>
                <Image source={ART[`esya_${card.id}`]} style={{ width: 52, height: 52 }} />
                <Text style={[s.strong, { color: '#4A2A1C', flex: 1 }]}>Odasına koydu: {THINGS[card.id].name}</Text>
              </View>
            ) : null}
            {got?.gift ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 10, backgroundColor: '#F3E6CF' }}>
                <PetArt motion={motionOf(card.kind, 'dur', got.gift)} width={64} running={false} />
                <View style={{ flex: 1, gap: 8 }}>
                  <Text style={[s.strong, { color: '#4A2A1C' }]}>Dolabına {outfitName(card.kind, got.gift)} geldi</Text>
                  {pet.outfit === got.gift ? null : (
                    <View style={{ alignSelf: 'flex-start' }}>
                      <Pill text="Giydir" icon="hanger" strong onPress={() => { change(setPet({ outfit: got.gift! })); show(null); }} />
                    </View>
                  )}
                </View>
              </View>
            ) : null}
          </Arrive>
        ) : null}
      </Tap>
    </Modal>
  );
}

const mineOf = (pet: Pet) => [...pet.album].reverse().filter(c => c.id.startsWith(`${pet.kind}_`) && tripOf(c.id));
/** Gezilerin kartpostalları, yenisi önde; gidilmemiş yerler soru işaretiyle durur */
function Trips({ pet, width, show, go }: { pet: Pet; width: number; show: (id: string | null) => void; /** Geziye gönder; yapılamıyorsa nedenini söyler */ go: () => void }) {
  const all = TRIPS.filter(t => t.kind === pet.kind);
  const mine = mineOf(pet);
  const w = Math.floor((width - 20) / 3);
  // Son satır tamamlanır
  const blank = Math.min(all.length - mine.length, (3 - (mine.length % 3)) % 3 || 3);
  const fresh = mine.find(c => !c.seen);
  if (!all.length) return <Text style={[s.soft, { textAlign: 'center', paddingVertical: 20 }]}>{pet.name} daha geziye çıkmıyor.</Text>;
  return (
    <View style={{ gap: 12 }}>
      <Text style={[s.soft, { paddingHorizontal: 4 }]}>{mine.length} / {all.length} anı</Text>
      {fresh ? <Pill text="Kartpostal geldi, aç" icon="email-open-outline" strong onPress={() => show(fresh.id)} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {mine.map(c => (
          <Press key={c.id} onPress={() => show(c.id)} accessibilityRole="imagebutton" accessibilityLabel={`${tripOf(c.id)!.title}, ${day(c.day)}`} style={{ borderRadius: 14, overflow: 'hidden' }}>
            <Image source={CARDS[c.id]} resizeMethod="resize" style={{ width: w, height: (w * 4) / 3 }} blurRadius={c.seen ? 0 : 12} />
          </Press>
        ))}
        {Array.from({ length: blank }, (_, i) => (
          <View key={i} style={{ width: w, height: (w * 4) / 3, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="help" size={24} color={C.hint} />
          </View>
        ))}
      </View>
      {mine.length ? null : <Pill key={pet.trip ? 'gezide' : 'gonder'} text={`İlk geziye gönder, ${FARE} kurabiye`} icon="bag-suitcase-outline" onPress={go} />}
    </View>
  );
}

/** Dolap: üç arkadaş ve seçilenin kıyafetleri. Gezilerden gelecek olanlar gölge durur, nereden geleceği yazar */
function Closet({ pet, outfit, width }: { pet: Pet; /** Şu an üstündeki */ outfit: string; width: number }) {
  const w = Math.floor((width - 20) / 3);
  const tile = (on: boolean) => ({ width: w, alignItems: 'center' as const, gap: 4, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 2, borderColor: on ? C.accent : 'transparent', backgroundColor: C.card });
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup">
        {KINDS.map(kind => {
          const on = kind === pet.kind;
          return (
            <Press
              key={kind}
              // Adı değiştirilmediyse yeni arkadaşın adı gelir
              onPress={() => change(setPet({ kind, name: pet.name === NAMES[pet.kind] || !pet.name ? NAMES[kind] : pet.name, outfit: kind === pet.kind ? pet.outfit : '' }))}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={NAMES[kind]}
              style={tile(on)}>
              <PetArt motion={motionOf(kind, 'dur', plainOf(kind))} width={78} running={false} />
              <Text style={[s.soft, on && { color: C.ink, fontWeight: '600' }]} numberOfLines={1}>{on ? pet.name || NAMES[kind] : NAMES[kind]}</Text>
            </Press>
          );
        })}
      </View>
      <Text style={[s.soft, { paddingHorizontal: 4 }]}>{OUTFITS[pet.kind].filter(o => owns(pet, o.id)).length} / {OUTFITS[pet.kind].length} kıyafet</Text>
      <View style={{ paddingHorizontal: 6 }}>
        <Toggle title="Kendi giyinsin" detail="Havaya, saate ve özel günlere göre seçer." value={!pet.outfit} onChange={on => change(setPet({ outfit: on ? '' : outfit }))} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} accessibilityRole="radiogroup">
        {[...OUTFITS[pet.kind]].sort((a, b) => Number(owns(pet, b.id)) - Number(owns(pet, a.id))).map(o => {
          const [on, locked, from] = [o.id === outfit, !owns(pet, o.id), giftFrom(pet.kind, o.id)?.to];
          return (
            <Press
              key={o.id}
              onPress={() => (locked ? void tell(o.name, `${pet.name} bunu ${from} gezisinden getirir. Nereye gideceğini kendi seçer.`) : change(setPet({ outfit: o.id })))}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: locked }}
              accessibilityLabel={locked ? `${o.name}, ${from} gezisinden gelir` : o.name}
              style={tile(on)}>
              <PetArt motion={motionOf(pet.kind, 'dur', o.id)} width={78} running={false} shade={locked ? C.line : undefined} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                {locked ? <Icon name="map-marker" size={13} color={C.hint} /> : null}
                <Text style={[s.soft, { fontSize: 13, flexShrink: 1 }, on && { color: C.ink, fontWeight: '600' }]} numberOfLines={1}>
                  {locked ? from : o.name}
                </Text>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

/** Sahnenin altındaki yuvarlak düğme: üstünde iş, altında adı ve tek satır durum */
function Round({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
      {children}
      <View style={{ alignItems: 'center' }}>
        <Text style={[s.strong, { fontSize: 15 }]} numberOfLines={1}>{label}</Text>
        <Text style={[s.soft, { fontSize: 12.5, lineHeight: 17 }]} numberOfLines={1}>{note}</Text>
      </View>
    </View>
  );
}
const round = { width: ROUND, height: ROUND, borderRadius: ROUND / 2, alignItems: 'center' as const, justifyContent: 'center' as const };

/** Yakınlığın beş basamağı (levelOf): sıradakine ne denir */
const CLOSER = ['', 'Arkadaşlığa', 'Yakın arkadaşlığa', 'Can dostluğuna', 'Ayrılmazlığa'];
/** Kurabiye neyle kazanılır */
const EARN: [IconName, string, number][] = [['cup-water', 'Su', 1], ['check', 'İş', 2], ['eye-off-outline', 'Saklambaç', 2], ['calendar-check-outline', 'Alışkanlık', 3], ['dots-grid', 'Mangala', 3], ['timer-outline', 'Odak', 4]];
const TABS = ['ani', 'dolap', 'gunluk'] as const;
type Tab = (typeof TABS)[number];

export default function PetScreen() {
  const state = usePage();
  const loaded = useLoaded();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const room = useRoom();
  const { pet, motion } = state;
  const [live, setLive] = useState<Live>({});
  const [now, setNow] = useState(Date.now);
  /** Açık kartpostal */
  const [open, setOpen] = useState<string | null>(null);
  // Hareketi bitince, saat ilerleyince ve sayfaya dönünce pet yeniden bakar
  useEffect(() => {
    if (!focused) return;
    const look = () => {
      setNow(Date.now());
      if (pet.trip && Date.now() >= pet.trip.back) change(settleTrip());
      gather('PetWidget', state).then(l => {
        setLive(l);
        // Sayfası açılınca tepelerden koşup gelir
        if (outing(state, Date.now(), l)) change(callPet());
      });
    };
    look();
    const timer = setInterval(look, 30000);
    const next = pet.act && pet.act.at + ACT_MS > Date.now() ? pet.act.at + ACT_MS : pet.trip?.back;
    const act = next ? setTimeout(look, Math.max(0, next + 200 - Date.now())) : undefined;
    return () => {
      clearInterval(timer);
      clearTimeout(act);
    };
  }, [focused, state, pet.act, pet.trip]);

  /** Saklandığı yerde bulunduysa bir kez sözünü eder; sonraki hareketine ya da sayfadan çıkana kadar durur */
  const visible = useVisible();
  const [news, setNews] = useState<{ text: string; act: Pet['act'] } | null>(null);
  useEffect(() => {
    if (!visible) return setNews(null);
    if (pet.hide.how !== 'buldun') return;
    setNews({ text: `Beni “${itemOf(pet.hide.where)?.title}” widget’ının arkasında buldun! İki kurabiye kazandın.`, act: pet.act });
    change(toldFound);
  }, [visible, pet.hide.how]);

  // Az önce yapılan hareket, saatin bir sonraki okunuşunu beklemesin
  const at = Math.max(now, pet.act?.at ?? 0);
  const { pose: mood, say, outfit } = petOf(state, at, live);
  const pose = hasRoom(pet.kind) ? indoors(mood) : mood;
  const feel = useFeel();
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  // Sahne, düğmeler ve sekmeler ilk ekrana sığar; sekmenin içi aşağı uzar
  const [w, h] = [Math.round(width - 32), Math.round(Math.max(250, Math.min(STAGE, height - top - room - 350)))];
  const tall = h * PET_PART;
  const minute = Math.floor(now / 300000);
  /** Odası çizilmediyse tepelerde durur */
  const layers = useMemo(() => (hasRoom(pet.kind) ? roomOf(state, now, w, h) : null), [pet.kind, pet.album, state.place, w, h, Math.floor(now / 300000)]);
  const hills = useMemo(() => horizon({ ...state, pet: { ...state.pet, visit: false } }, w, h, now, {}, true, 2).svg, [w, h, minute, state.weather, state.place, C.low]);
  const spots = useMemo(() => (layers ? touchOf(layers, w, h) : []), [layers, w, h]);
  const dream = useMemo(() => (mood === 'uyu' ? dreamOf(state, now) : null), [mood === 'uyu', state, Math.floor(now / 3600000)]);
  /** Rüyasının bulutunun boyu: petin başına kadar olan yer */
  const puff = Math.round(Math.max(72, Math.min(100, h * 0.285)));
  const level = levelOf(pet.days);
  const near = [3, 7, 14, 30].filter(d => pet.days >= d).length;
  const away = awayOf(pet, now);
  const hidden = !!hiddenIn(pet, now);
  const letter = pet.album.find(c => !c.seen && c.id.startsWith(`${pet.kind}_`));
  const [tab, setTab] = useState<Tab>('ani');
  /** Dokunulan eşya: pet ona döner, sözünü eder, ardından kartı açılır */
  const [seen, setSeen] = useState<{ id: string; side: number } | null>(null);
  /** Petin kendi ağzından kısa söz: neden olmadığını balonda söyler, dört saniye o hâlde durur. Pencere açılmaz */
  const [word, setWord] = useState<{ text: string; pose?: Pose } | null>(null);
  const speak = (text: string, as?: Pose) => setWord({ text, pose: as });
  useEffect(() => {
    if (!word) return;
    const timer = setTimeout(() => setWord(null), 4000);
    return () => clearTimeout(timer);
  }, [word]);
  const show = (id: string | null) => {
    setOpen(id);
    if (!id) setSeen(null);
    if (pet.album.some(c => c.id === id && !c.seen)) change(seeCard(id!));
  };
  useEffect(() => {
    if (!seen) return void feel.lean.set(withSpring(0, { duration: 650, dampingRatio: 0.45 }));
    feel.lean.set(withSpring(seen.side * 0.7, { duration: 420, dampingRatio: 0.7 }));
    const timer = setTimeout(() => show(seen.id), 1300);
    return () => clearTimeout(timer);
  }, [seen]);
  useEffect(() => {
    if (!visible) setSeen(null);
  }, [visible]);
  const meals = mealsToday(pet, now);
  const where = away ? (away.id === STAY ? 'misafirlikte' : 'gezide') : '';
  const give = () => {
    if (away) speak(`${pet.name} ${where}. Dönünce verirsin.`);
    else if (hidden) speak('Saklandım! Önce beni ana ekranında bul.');
    else if (!pet.food) speak('Kurabiye kalmamış. Su iç, bir iş bitir: öyle geliyor.', 'ac');
    else if (meals >= FULL) speak('Tokum, bugünlük yeter. Yarın yine ver.', 'sevgi');
    else {
      buzz('sec');
      change(feed(FULL));
    }
    return !away && !hidden && !!pet.food && meals < FULL;
  };
  const travels = canTravel(pet.kind);
  const go = () => {
    if (!travels) speak('Ben evcimenim, daha geziye çıkmıyorum.');
    else if (away) speak(away.id === STAY ? `${pet.name} ${where}. Sabah döner.` : `${pet.name} ${where}. ${backAt(away.back, now)}.`);
    else if (pet.trip) speak(`${NAMES[pet.trip.kind]} gezide, dönüşünü bekliyorum.`);
    else if (pet.food < FARE) speak(pet.food ? `Gezi ${FARE} kurabiye, bizde ${pet.food} var.` : `Gezi ${FARE} kurabiye, kutu boş.`, 'ac');
    else change(startTrip());
  };
  const tabs = [
    { id: 'ani' as const, name: 'Anılar' },
    { id: 'dolap' as const, name: 'Dolap' },
    { id: 'gunluk' as const, name: 'Günlük' },
  ];
  const bubble = word ? word.text : seen && !open ? THINGS[seen.id]?.say ?? say : news && news.act === pet.act ? news.text : say;
  // Uykusunda söylediği rüyasındadır; başka bir şey derken rüya dağılır, balonu gelir
  const dreaming = !hidden && bubble === say ? dream : null;
  if (!loaded) return <Screen title="Pet">{null}</Screen>;
  return (
    <Screen title={pet.name || 'Pet'} right={<RoundButton icon="cog-outline" label="Pet ayarları" onPress={() => router.push('/ayar/PetWidget')} />}>
      <ScrollView contentContainerStyle={[s.list, { gap: 14, paddingBottom: room }]}>
        <View>
          {away ? (
            <View style={{ borderRadius: 24, overflow: 'hidden' }} accessible accessibilityLabel={`${pet.name}: ${say}`}>
              <Preview name="PetWidget" width={w} height={h} stamp={now} running />
              {/* Pet yokken söz resmin altında durur */}
              {word ? (
                <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14, alignItems: 'center' }} pointerEvents="none">
                  <View style={{ backgroundColor: '#FFF8EA', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 }} accessibilityLiveRegion="polite">
                    <Text style={[s.body, { color: '#4A2A1C', textAlign: 'center' }]}>{word.text}</Text>
                  </View>
                </View>
              ) : null}
            </View>
          ) : (
          // Pet sahnenin dibinde durur: zıplayınca tepeden, gölgesi dipten bu kadar taşabilir
          <Bound style={{ width: w, height: h }} spill={[0, Math.ceil(Math.max(0, reachOf(tall * 0.8)[1] + tall + 6 - h)), 0, Math.ceil(Math.max(0, reachOf(tall * 0.8)[2] - 6))]}>
            {/* Sahne hazır resimdir, pet onun dışında oynar: her karede yuvarlak köşe yeniden kesilmez */}
            <View style={{ position: 'absolute', width: w, height: h, borderRadius: 24, overflow: 'hidden' }} renderToHardwareTextureAndroid>
              {layers ? <Room layers={layers} width={w} height={h} /> : <Svg xml={hills} width={w} height={h} />}
            </View>
            {/* Raflardaki eşyalar: petin altında kalır, üst üste gelirse dokunuş petindir */}
            {spots.map(t => (
              <Tap key={t.id} onPress={() => setSeen({ id: t.id, side: t.x + t.w / 2 < w / 2 ? -1 : 1 })} accessibilityRole="imagebutton" accessibilityLabel={`${THINGS[t.id]?.name ?? 'Eşya'}, kartpostalını aç`} style={{ position: 'absolute', left: t.x, top: t.y, width: t.w, height: t.h }} />
            ))}
            {dreaming ? null : (
            <View style={{ position: 'absolute', top: 14, left: 16, right: 16, alignItems: 'center' }} pointerEvents="none">
              <View style={{ backgroundColor: '#FFF8EA', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 }} accessibilityLiveRegion="polite">
                <Text style={[s.body, { color: '#4A2A1C', textAlign: 'center' }]}>{bubble}</Text>
              </View>
              {hidden ? null : <View style={{ width: 14, height: 14, marginTop: -8, backgroundColor: '#FFF8EA', transform: [{ rotate: '45deg' }] }} />}
            </View>
            )}
            {hidden ? null : (
            <View style={{ position: 'absolute', bottom: 6, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
              <Sev
                feel={feel}
                width={tall * 0.8}
                height={tall}
                onPat={part => {
                  if (letter) return show(letter.id);
                  const where = touchAt(part);
                  if (where === 'karin') tickle(feel);
                  change(pat(Date.now(), where));
                }}
                onHug={() => {
                  squeeze(feel);
                  change(pat(Date.now(), 'saril'));
                }}
                label={letter ? 'Kartpostalı aç' : `${pet.name}, sev`}
                hint="Basılı tutunca sarılır">
                <Canli kind={pet.kind} pose={word?.pose ?? pose} outfit={outfit} width={tall * 0.8} running={focused && motion} feel={feel} ground={!!layers} sleepy={new Date(now).getHours() >= 21 && !staysUp(state, now)} warm={WARM} talk={bubble} />
              </Sev>
            </View>
            )}
            {/* Petin üstünde durur: dokununca petin değil, rüyanın günü açılır */}
            {dreaming ? (
              <View style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
                <Tap onPress={() => router.push(`/gun?g=${dreaming.day}`)} accessibilityRole="button" accessibilityLabel={`${dreaming.say} Rüyasındaki güne bak`}>
                  <Ruya dream={dreaming} height={puff} room={w - 24} running={focused && motion} words />
                </Tap>
              </View>
            ) : null}
          </Bound>
          )}
          {/* Kurabiye buradan pete sürüklenir: sahnenin üstünden geçer */}
          <View style={{ flexDirection: 'row', paddingTop: 16, zIndex: 2 }}>
            <Round label="Ver" note={away ? 'Dönünce' : hidden ? 'Bulunca' : !pet.food ? 'Kurabiye yok' : meals >= FULL ? 'Karnı tok' : `Bugün ${meals}/${FULL}`}>
              <View style={[round, paint(), { zIndex: 2 }]}>
                <Cookie onFeed={give} feel={feel} far={w / 3} />
                <View style={{ position: 'absolute', right: -4, top: -4, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: C.sun }} pointerEvents="none" accessibilityLabel={`${pet.food} kurabiyen var`}>
                  <Bump value={pet.food}>
                    <Text style={[s.strong, { fontSize: 13, lineHeight: 17, color: '#3A2A12' }]}>{pet.food}</Text>
                  </Bump>
                </View>
              </View>
            </Round>
            <Round label="Oyna" note={playNote(state, now)}>
              <Press onPress={() => router.push('/oyun')} accessibilityRole="button" accessibilityLabel={`Oyna, ${playNote(state, now)}`} renderToHardwareTextureAndroid style={[round, paint()]}>
                <Icon name="gamepad-variant-outline" size={30} />
              </Press>
            </Round>
            <Round label="Geziye" note={!travels ? 'Daha çıkmıyor' : away ? (away.id === STAY ? 'Sabah döner' : backAt(away.back, now)) : pet.trip ? 'Sırasını bekliyor' : `${FARE} kurabiye`}>
              {/* Gidince ayrı düğmedir: çift dokunuş gezide olduğunu söyleyen kutuyu açmasın */}
              <Press key={away ? 'gezide' : 'gonder'} onPress={go} accessibilityRole="button" accessibilityLabel={`Geziye gönder, ${FARE} kurabiye`} renderToHardwareTextureAndroid style={[round, paint(), { opacity: !travels || away || pet.trip || pet.food < FARE ? 0.5 : 1 }]}>
                <Icon name="bag-suitcase-outline" size={30} />
              </Press>
            </Round>
          </View>
        </View>

        <Segment options={tabs} value={tab} onChange={setTab} />
        {tab === 'ani' ? (
          <Trips pet={pet} width={w} show={show} go={go} />
        ) : tab === 'dolap' ? (
          <Closet pet={pet} outfit={outfit} width={w} />
        ) : (
          <>
            <Moods moods={pet.moods} now={now} />
            <Group title={level.name}>
              <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`${pet.days} gün ilgilendin`}>
                {CLOSER.map((_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= near ? C.accent : C.fill }} />)}
              </View>
              {level.left ? <Text style={s.soft}>{CLOSER[near + 1]} {level.left} gün</Text> : null}
            </Group>
            <Group title="Kurabiye">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {EARN.map(([icon, name, count]) => (
                  <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: C.fill }} accessible accessibilityLabel={`${name}, ${count} kurabiye`}>
                    <Icon name={icon} size={17} color={C.accent} />
                    <Text style={[s.soft, { color: C.ink }]}>{name}</Text>
                    <Text style={[s.soft, { color: C.ink, fontWeight: '700' }]}>{count}</Text>
                  </View>
                ))}
              </View>
            </Group>
          </>
        )}
      </ScrollView>
      <Postcard pet={pet} open={open} show={show} width={w} />
    </Screen>
  );
}
