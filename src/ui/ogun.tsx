import { useEffect, useMemo, useState } from 'react';
import { Image, Text, View } from 'react-native';

import { stubOf } from '@/core/bilet-is';
import { CARDS } from '@/core/cards';
import { motionOf, plainOf, type Pose } from '@/core/character';
import { sketchIn, vinyl } from '@/core/ikimiz';
import type { Bit, Memory } from '@/core/ogun';
import { RED, moon } from '@/core/panels';
import { loadSketch, type Stroke } from '@/core/resim';
import { horizon } from '@/core/scenes';
import { fromKey, type Mood, type State } from '@/core/store';
import { DAYS, HOUR, MONTHS, clockOf, deg } from '@/core/weather';
import { Stamp } from './bilet';
import { C, Icon, s, type IconName } from './kit';
import { PetArt } from './pet';
import { Sky, Svg } from './svg';

/**
 * Bir günün resmi: o günün göğü, ruh hâlinin rengi, pet ve akılda kalanlar çıkartma gibi. Tek parça bir kutudur ve hiç oynamaz:
 * ileride paylaşmak istenirse bu kutunun resmi alınır.
 */
const ICONS: Record<Bit['kind'], IconName> = { bilet: 'ticket-confirmation-outline', kart: 'postage-stamp', cizim: 'draw', sarki: 'music-note', damga: 'airplane', ucus: 'quadcopter', ozel: 'calendar-star', not: 'note-text-outline', is: 'check-circle-outline', odak: 'timer-outline', aliskanlik: 'calendar-check-outline', kalp: 'heart', su: 'cup-water', bolum: 'television-play', saklambac: 'eye-off-outline', mektup: 'email-outline', foto: 'camera-outline', harcama: 'wallet-outline' };
const MOODS: Record<Mood, { word: string; pose: Pose; color: () => string }> = { iyi: { word: 'İyi bir gün', pose: 'sevin', color: () => C.accent }, orta: { word: 'Orta bir gün', pose: 'dur', color: () => C.sun }, kotu: { word: 'Zor bir gün', pose: 'yorgun', color: () => RED } };
const [PAPER, INK, FAINT] = ['#FFF8EA', '#4A2A1C', '#8A6A55'];
const TURNS = [-2.5, 2, -1.5, 2.5];

/** Krem kâğıt çıkartma: simge, başlık, en çok bir satır */
function Paper({ bit, big, turn }: { bit: Bit; big?: boolean; turn: number }) {
  return (
    <View style={{ width: big ? 152 : '47.5%', backgroundColor: PAPER, borderRadius: 12, padding: big ? 12 : 9, gap: big ? 6 : 2, transform: [{ rotate: `${turn}deg` }] }} accessible accessibilityLabel={[bit.title, bit.line].filter(Boolean).join(', ')}>
      <View style={{ flexDirection: big ? 'column' : 'row', alignItems: big ? 'flex-start' : 'center', gap: 6 }}>
        <Icon name={ICONS[bit.kind]} size={big ? 26 : 17} color={bit.kind === 'kalp' ? '#E8566B' : FAINT} />
        <Text style={[s.strong, { color: INK, fontSize: big ? 17 : 14, lineHeight: big ? 22 : 18, flexShrink: 1 }]} numberOfLines={big ? 4 : 2}>{bit.title}</Text>
      </View>
      {bit.line ? <Text style={[s.soft, { color: FAINT, fontSize: 12.5, lineHeight: 16 }]} numberOfLines={2}>{bit.line}</Text> : null}
    </View>
  );
}
/** Arkadaştan gelen ya da gönderilen çizim, beyaz kâğıtta */
function Sketch({ id, title }: { id: string; title: string }) {
  const [strokes, setStrokes] = useState<Stroke[] | null>(null);
  useEffect(() => {
    let on = true;
    loadSketch(id).then(x => on && setStrokes(x), () => undefined);
    return () => {
      on = false;
    };
  }, [id]);
  const xml = useMemo(() => (strokes ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 136">${sketchIn(strokes, 0, 0, 136)}</svg>` : ''), [strokes]);
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderRadius: 8, padding: 6, paddingBottom: 4, transform: [{ rotate: '3deg' }] }} accessible accessibilityLabel={title}>
      <View style={{ width: 136, height: 136 }}>{xml ? <Svg xml={xml} width={136} height={136} /> : null}</View>
      <Text style={[s.soft, { color: FAINT, fontSize: 12.5, textAlign: 'center' }]} numberOfLines={1}>{title}</Text>
    </View>
  );
}
/** En ağır şey büyük yapıştırılır: bilet koçanı, kartpostal, çizim, plak, damga; ötekiler büyük kâğıt */
function Big({ bit }: { bit: Bit }) {
  if (bit.kind === 'bilet')
    return (
      <View style={{ transform: [{ rotate: '5deg' }] }} accessible accessibilityLabel={`Bilet: ${[bit.title, bit.line].filter(Boolean).join(', ')}`}>
        <Svg xml={stubOf(bit.title, bit.line)} width={150} height={168} />
      </View>
    );
  if (bit.kind === 'kart' && bit.id && bit.id in CARDS)
    return (
      <View style={{ backgroundColor: '#FFFFFF', padding: 5, paddingBottom: 4, borderRadius: 8, transform: [{ rotate: '4deg' }] }} accessible accessibilityLabel={`Kartpostal: ${bit.title}, ${bit.line}`}>
        <Image source={CARDS[bit.id]} resizeMethod="resize" style={{ width: 132, height: 176, borderRadius: 5 }} />
        <Text style={[s.soft, { color: FAINT, fontSize: 12.5, textAlign: 'center', width: 132 }]} numberOfLines={1}>{bit.title}</Text>
      </View>
    );
  if (bit.kind === 'cizim' && bit.id) return <Sketch id={bit.id} title={bit.title} />;
  if (bit.kind === 'sarki')
    return (
      <View style={{ alignItems: 'center', gap: 4, transform: [{ rotate: '-3deg' }] }} accessible accessibilityLabel={`Şarkı: ${bit.title}, ${bit.line}`}>
        <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-60 -60 120 120">${vinyl(58, null, 'gun', C.accent)}</svg>`} width={124} height={124} />
        <View style={{ backgroundColor: PAPER, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, maxWidth: 156, marginTop: -18 }}>
          <Text style={[s.strong, { color: INK, fontSize: 14, lineHeight: 18 }]} numberOfLines={1}>{bit.title}</Text>
          {bit.line ? <Text style={[s.soft, { color: FAINT, fontSize: 12 }]} numberOfLines={1}>{bit.line}</Text> : null}
        </View>
      </View>
    );
  if (bit.kind === 'damga') return <Stamp city={bit.title} at={Number(bit.id)} />;
  return <Paper bit={bit} big turn={3} />;
}

/** Altta kâğıtlar varken bir sırasının boyu */
const ROW = 66;
/**
 * today: gün daha bitmedi; boşsa şimdiki gök durur. Manzara resmin tamamını kaplar: kâğıt varsa tepelerin üstüne dizilir,
 * yoksa pet öne gelir ve tek çıkartma ortaya yaklaşır. Hiçbir şeyi olmayan gün o gecedir: yıldızlar, ay, uyuyan pet.
 */
export function DayCard({ state, memory: m, width, high, today, now }: { state: State; memory: Memory; width: number; high: number; today?: boolean; now: number }) {
  const d = fromKey(m.key);
  const { kind } = state.pet;
  const mood = m.mood ? MOODS[m.mood] : undefined;
  const [big, ...rest] = m.bits;
  const quiet = !big && !mood;
  const night = quiet && !today;
  const at = quiet ? (today ? now : m.night) : m.at;
  // O anın göğü: güneşi, ayı, yıldızları ve takımyıldızları gerçek yerinde; havası biliniyorsa bulutu da
  const xml = useMemo(
    () => horizon({ ...state, weather: m.weather ? { got: at, days: [], hours: [{ at: at - HOUR, temp: m.weather.hi, code: m.weather.code, day: !night }] } : null, pet: { ...state.pet, visit: false } }, width, high, at, {}, true, 2).svg,
    [m.key, m.weather?.code, width, high, state.place, state.theme, night, today ? Math.floor(now / 600000) : 0],
  );
  const moonXml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 20 20">${moon(0, 0, 8, m.moon)}</svg>`;
  const word = m.when === 'once' ? 'Daha tanışmamıştık' : m.when === 'ileri' ? 'Daha gelmedi' : !quiet ? '' : today ? 'Gün daha bitmedi' : 'Sakin bir gün';
  // Kâğıtların yeri: alt kenardan yukarı
  const rows = Math.ceil(rest.length / 2);
  const block = rows ? rows * ROW + (m.more ? 22 : 0) : 0;
  const ground = high - 40 - block;
  /** Kâğıt yokken pet öndedir ve büyüktür */
  const front = !rows;
  const petWide = front ? Math.min(168, width * 0.46) : 104;
  const petTall = (petWide * 275) / 220;
  // Kâğıt varken ayakları kâğıtların ardında kalır: havada değil, tepede durur
  const feet = front ? high - 46 : ground + 18;
  const pose: Pose = night && m.when === 'var' ? 'uyu' : (mood?.pose ?? 'dur');
  const tape = mood ? { text: mood.word, back: mood.color(), ink: '#1B2A2C' } : word ? { text: word, back: PAPER, ink: INK } : null;
  return (
    <View collapsable={false} renderToHardwareTextureAndroid style={{ width, height: high, borderRadius: 24, overflow: 'hidden', backgroundColor: C.low }} accessible={false}>
      <View style={{ position: 'absolute' }} pointerEvents="none">
        <Svg xml={xml} width={width} height={high} />
      </View>
      {/* Tarih: resmin kendi üstünde, tek başına da ne günü olduğu okunur */}
      <View style={{ position: 'absolute', left: 18, top: 12 }} accessible accessibilityRole="header" accessibilityLabel={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${DAYS[d.getDay()]}`}>
        <Text style={[s.huge, s.sky, { color: '#FFFFFF', fontSize: 64, lineHeight: 68, letterSpacing: -2 }]}>{d.getDate()}</Text>
        <Text style={[s.strong, s.sky, { color: '#FFFFFF', marginTop: -4 }]}>{MONTHS[d.getMonth()]} {d.getFullYear()}</Text>
        <Text style={[s.soft, s.sky, { color: '#FFFFFF' }]}>{DAYS[d.getDay()]}</Text>
      </View>
      {m.weather ? (
        // Arkasından bulut geçebilir, kar beyazı olabilir: derece kendi koyu camında durur
        <View style={{ position: 'absolute', right: 12, top: 12, height: 36, borderRadius: 18, paddingLeft: 8, paddingRight: 12, backgroundColor: `${C.low}99`, flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${deg(m.weather.hi)}, ${deg(m.weather.lo)}`}>
          <Sky code={m.weather.code} day={!night} size={28} light still />
          <Text style={[s.strong, s.sky, { color: '#FFFFFF' }]}>{deg(m.weather.hi)} / {deg(m.weather.lo)}</Text>
        </View>
      ) : null}
      {/* Büyük çıkartma: kâğıt yokken daha iri ve ortaya yakın */}
      {big ? (
        <View style={front ? { position: 'absolute', left: width * 0.3, right: 6, top: high * 0.2, height: high * 0.46, alignItems: 'center', justifyContent: 'center' } : { position: 'absolute', right: 12, top: m.weather ? 56 : 30, width: 172, height: ground - 40 - (m.weather ? 56 : 30), alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ scale: front ? 1.22 : Math.min(1, (ground - 96) / 230) }] }}>
            <Big bit={big} />
          </View>
        </View>
      ) : null}
      {m.when === 'ileri' ? null : (
        <View style={{ position: 'absolute', left: front ? 4 : 12, top: feet - petTall, opacity: m.when === 'once' ? 0.32 : 1 }} pointerEvents="none">
          <PetArt motion={motionOf(kind, pose, m.outfit ?? plainOf(kind))} width={petWide} running={false} shade={m.when === 'once' ? '#FFFFFF' : undefined} />
        </View>
      )}
      {/* Ruh hâli renkli bir bant; yoksa günün sözü kâğıt bant */}
      {tape ? (
        <View style={{ position: 'absolute', left: front ? petWide - 10 : 10, top: front ? feet - 34 : feet - petTall - 20, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 4, backgroundColor: tape.back, transform: [{ rotate: '-4deg' }] }}>
          <Text style={[s.strong, { color: tape.ink, fontSize: 14 }]}>{tape.text}</Text>
        </View>
      ) : null}
      {rows ? (
        // Alttan yukarı dizilir: uzun yazı kâğıdı büyütse de alttaki satıra taşmaz
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 36, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
          {rest.map((bit, i) => <Paper key={bit.kind + i} bit={bit} turn={TURNS[i % 4]} />)}
          {m.more ? <Text style={[s.soft, s.sky, { width: '100%', textAlign: 'center', fontSize: 13, color: '#FFFFFF' }]}>ve {m.more} şey daha</Text> : null}
        </View>
      ) : null}
      {/* Altta o günün göğü: doğuş, batış, ay */}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${m.rise && m.set ? `Doğuş ${clockOf(m.rise)}, batış ${clockOf(m.set)}, ` : ''}${m.moonName}`}>
        {m.rise && m.set ? (
          <>
            <Icon name="weather-sunset-up" size={16} color="#FFFFFF" />
            <Text style={[s.soft, s.sky, FOOT]}>{clockOf(m.rise)}</Text>
            <View style={{ width: 6 }} />
            <Icon name="weather-sunset-down" size={16} color="#FFFFFF" />
            <Text style={[s.soft, s.sky, FOOT]}>{clockOf(m.set)}</Text>
          </>
        ) : null}
        <View style={{ flex: 1 }} />
        <Svg xml={moonXml} width={18} height={18} />
        <Text style={[s.soft, s.sky, FOOT]} numberOfLines={1}>{m.moonName}</Text>
      </View>
    </View>
  );
}
const FOOT = { color: '#FFFFFF', fontSize: 13 } as const;
