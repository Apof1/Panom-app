import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NAMES, PET_H, PET_W, plainOf, type Kind } from '@/core/character';
import { callPet, endWelcome, reachWelcome, setPet, setPlace, setSkin, update, type Place } from '@/core/store';
import { searchPlaces } from '@/core/weather';
import { change, follow, refreshWeather } from '@/core/widgets';
import { Canli } from '@/ui/canli';
import { C, Pill, s } from '@/ui/kit';
import { Press, Rise, Tap, usePage, useVisible } from '@/ui/motion';
import { pinHelp, Preview, pin } from '@/ui/preview';
import { Clouds, Horizon } from '@/ui/ufuk';

const OUT = cubicBezier(0.23, 1, 0.32, 1);
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const;
/** Soldan sağa; ortadaki önde durur */
const ROW: { kind: Kind; x: number; k: number }[] = [{ kind: 'kedi', x: -0.33, k: 0.56 }, { kind: 'yak', x: 0.33, k: 0.56 }, { kind: 'claude', x: 0, k: 0.86 }];
/** Her pet kendi ağzıyla konuşur */
const SAYS: Record<Kind, { where: string; type: string; lost: string; here: string; come: string }> = {
  claude: { where: 'Neredeyiz? Söyle de göğü bizim göğümüze boyayayım.', type: 'Tamam, adını yaz, ben bulurum.', lost: 'Bulamadım. Başka türlü yazsana.', here: 'Göğümüz işte böyle.', come: 'Ana ekranına da geleyim mi?' },
  kedi: { where: 'Neredeyiz? Bileyim de doğru göğe bakayım.', type: 'Yaz. Ben pencereden bakıyorum.', lost: 'Öyle bir yer görmedim. Yine yaz.', here: 'Göğü de böyle. Fena değil.', come: 'Ana ekranında yer var mı? Oturacağım.' },
  yak: { where: 'Neredeyiz? Söyle, göğü boyayayım! Boyayı yemem, söz.', type: 'Adını yaz, burnumla bulurum!', lost: 'Kokusunu alamadım. Bir daha yaz!', here: 'Göğü böyleymiş. Çimeni nasıl acaba?', come: 'Ana ekranına da gelsem? Az yer kaplarım!' },
};
/** Yer belli olana kadar görünen örnek gökler: güneşi yüksek bir sabah, akşamüstü, aylı gece */
const [DAY, DUSK, NIGHT] = [new Date(2026, 5, 21, 9, 40), new Date(2026, 9, 2, 17, 50), new Date(2026, 2, 4, 21, 0)].map(d => d.getTime());

const Bubble = ({ text }: { text: string }) => (
  <Rise key={text} style={{ alignItems: 'center' }}>
    <View style={{ maxWidth: 324, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 13, backgroundColor: '#FFF8EA' }} accessibilityLiveRegion="polite">
      <Text style={[s.body, { fontSize: 19, lineHeight: 26, color: '#4A2A1C', textAlign: 'center' }]}>{text}</Text>
    </View>
    <View style={{ width: 16, height: 16, marginTop: -9, backgroundColor: '#FFF8EA', transform: [{ rotate: '45deg' }] }} />
  </Rise>
);

/** Panom'u ilk kez açanın üç kısa adımı: kim gelsin, neredeyiz, ana ekrana gelsin mi. Hepsi geçilir, ömürde bir kez görünür */
export default function First() {
  const state = usePage();
  const [mine] = useState(state.welcome === 'yeni');
  const { width, height: screen } = useWindowDimensions();
  /** Sayfanın gerçek boyu; klavye açılınca kısalmaz */
  const [laid, setLaid] = useState(0);
  const height = laid || screen;
  const { top, bottom } = useSafeAreaInsets();
  const still = useReducedMotion() || !state.motion;
  const running = useVisible() && !still;
  // Yarıda kapatan kaldığı sayfadan sürer
  const [step, setStep] = useState(() => (mine ? Math.min(2, Math.max(0, Math.round(state.welcomeAt) || 0)) : 0));
  const [kind, setKind] = useState<Kind | null>(null);
  const [found, setFound] = useState<(Place & { id: string; area: string })[]>();
  /** Yazılan yer; null: düğmeler durur */
  const [query, setQuery] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);
  /** Gök adımla değişir; yer belli olunca şimdiki gerçek gök gelir (undefined) ve kalır. Yenisi eskisinin üstünde belirir */
  const [skies, setSkies] = useState<(number | undefined)[]>(() => [step === 2 ? NIGHT : step === 1 ? DUSK : DAY]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gone = useRef(false);
  const leave = () => router.dismissTo('/');
  /** Bitti ya da bilerek geçildi: bir daha sorulmaz. Önce yazılır, Bugün yeniden buraya yollamasın */
  const done = async () => {
    await update(endWelcome).catch(() => undefined);
    leave();
  };
  useEffect(() => {
    // Adresle ya da yenilenince buraya düşen eski kullanıcı hiçbir şey görmeden döner
    if (!mine) {
      // Uygulama bu adresle açılıyorsa yönlendirici ilk etkide daha hazır değildir
      const soon = setTimeout(leave);
      return () => clearTimeout(soon);
    }
    return () => {
      gone.current = true;
      clearTimeout(timer.current);
    };
  }, []);
  // Yazma durunca kendiliğinden arar; geç gelen eski cevap yenisinin yerine geçmez
  useEffect(() => {
    const text = query?.trim() ?? '';
    if (text.length < 2) return;
    let on = true;
    const soon = setTimeout(() => searchPlaces(text).then(list => on && setFound(list.slice(0, 4)), () => on && setFound([])), 450);
    return () => {
      on = false;
      clearTimeout(soon);
    };
  }, [query]);
  if (!mine) return <View style={[s.fill, { backgroundColor: C.low }]} />;

  const sky = (next: number | undefined) => setSkies(old => (old.includes(next) || old.includes(undefined) ? old : [...old.slice(-1), next]));
  const wait = (ms: number, job: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(job, still ? Math.min(ms, 1200) : ms);
  };
  const who = kind ?? state.pet.kind;
  const go = (next: number) => {
    clearTimeout(timer.current);
    if (next === 1) sky(DUSK);
    if (next === 2) {
      sky(NIGHT);
      // Örnekte de ana ekranda da çağrılmış gibi sevinçle görünür
      change(callPet());
    }
    setQuery(null);
    setStep(next);
    update(reachWelcome(next)).catch(() => undefined);
  };
  const choose = (next: Kind) => {
    if (kind) return;
    setKind(next);
    change(setPet({ kind: next, name: NAMES[next], outfit: '' }));
    wait(1100, () => go(1));
  };
  const arrived = () => {
    if (gone.current) return;
    setPlaced(true);
    setQuery(null);
    sky(undefined);
    wait(2600, () => go(2));
  };
  const work = async (job: () => Promise<void>) => {
    setBusy(true);
    await job();
    setBusy(false);
  };
  const here = () => work(() => follow(true).then(arrived, () => setQuery('')));
  const pick = ({ name, lat, lon }: Place) =>
    work(async () => {
      await change(setPlace({ name, lat, lon }));
      await refreshWeather().catch(() => undefined);
      arrived();
    });
  const come = async () => {
    await change(x => callPet()(setSkin('PetWidget', { look: 1 })(x)), ['PetWidget']);
    if (!(await pin('PetWidget'))) pinHelp();
    await done();
  };

  const tall = Math.min(270, height * 0.32);
  /** Ayağının bastığı yer; altında iki düğme durur */
  const foot = height - bottom - 24 - 98 - 26;
  const move = { transitionProperty: ['transform', 'opacity'] as ('transform' | 'opacity')[], transitionDuration: still ? 0 : 700, transitionTimingFunction: OUT };
  const typing = step === 1 && query != null && !placed;
  const line = step === 2 ? SAYS[who].come : placed ? `${state.place.name}! ${SAYS[who].here}` : typing ? (found?.length === 0 ? SAYS[who].lost : SAYS[who].type) : SAYS[who].where;
  const card = { width: Math.min(339, width - 44), height: 184 };
  return (
    <View style={[s.fill, { backgroundColor: C.low }]} onLayout={e => setLaid(Math.max(laid, e.nativeEvent.layout.height))}>
      {/* Gök hazır resimdir: önünde pet oynarken yeniden boyanmaz */}
      {skies.map((v, i) => (
        <Animated.View key={String(v)} style={[FILL, { overflow: 'hidden' }, i && !still ? { animationName: { from: { opacity: 0 } }, animationDuration: 900 } : null]} pointerEvents="none" renderToHardwareTextureAndroid collapsable={false}>
          <Horizon high={height} at={v} clear={v == null} fine={v != null} />
        </Animated.View>
      ))}
      {skies.includes(undefined) ? <View style={FILL} pointerEvents="none"><Clouds high={height} /></View> : null}

      {step < 2 ? ROW.map(p => {
        const picked = !!kind || step > 0;
        const [chosen, left] = [picked && who === p.kind, picked && who !== p.kind];
        if (left && step > 0) return null;
        // Seçilen öne koşar, ötekiler tepenin ardına çekilir; yazarken biraz geride durur
        const [x, y, k] = chosen ? [0, typing ? 60 : 0, typing ? 0.72 : 1] : left ? [p.x * width * 1.15, -34, 0.4] : [p.x * width, p.x ? -4 : 34, p.k];
        return (
          <Animated.View key={p.kind} style={[{ position: 'absolute', left: width / 2 - (tall * PET_W) / PET_H / 2, top: foot - tall, zIndex: chosen ? 1 : 0, transformOrigin: '50% 100%', transform: [{ translateX: x }, { translateY: y }, { scale: k }], opacity: left ? 0 : 1 }, move]}>
            <Tap onPress={() => choose(p.kind)} disabled={picked} accessibilityRole="button" accessibilityLabel={`${NAMES[p.kind]}, benimle gelsin`}>
              <Canli kind={p.kind} pose={step ? 'dur' : 'sevin'} outfit={plainOf(p.kind)} width={(tall * PET_W) / PET_H} running={running} greet={chosen} talk={chosen && step ? line : undefined} warm={['dur']} ground />
            </Tap>
          </Animated.View>
        );
      }) : null}

      <View style={{ position: 'absolute', left: 20, right: 20, top: top + 14, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`3 adımın ${step + 1}. adımı`}>
          {[0, 1, 2].map(i => <View key={i} style={{ width: i === step ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? '#FFFFFF' : '#FFFFFF66' }} />)}
        </View>
        {/* Her adımda ayrı düğme: çift dokunuş iki adım birden geçmesin */}
        {step < 2 ? <Pill key={step} text="Geç" onPress={() => go(step + 1)} /> : null}
      </View>

      {step === 0 ? (
        <>
          <Rise style={{ position: 'absolute', left: 24, right: 24, top: top + 84 }}>
            <Text style={[s.title, s.sky, { flex: 0, fontSize: 42, lineHeight: 48, letterSpacing: -1, color: '#FFFFFF' }]} accessibilityRole="header">
              Kim seninle{'\n'}gelsin?
            </Text>
          </Rise>
          {kind ? null : (
            <View style={{ position: 'absolute', left: 0, right: 0, top: foot + 54, flexDirection: 'row' }} pointerEvents="none">
              {(['kedi', 'claude', 'yak'] as const).map(p => <Text key={p} style={[s.h2, s.sky, { flex: 1, textAlign: 'center', color: '#FFFFFF' }]}>{NAMES[p]}</Text>)}
            </View>
          )}
        </>
      ) : step === 1 ? (
        <>
          <View style={[{ position: 'absolute', left: 24, right: 24, zIndex: 2 }, typing ? { top: top + 76, gap: 14 } : { bottom: height - foot + tall + 6 }]}>
            <Bubble text={line} />
            {typing ? (
              <>
                <TextInput value={query} onChangeText={text => { setQuery(text); setFound(undefined); }} autoFocus placeholder="İlçe ya da şehir" placeholderTextColor={C.hint} selectionColor={C.accent} returnKeyType="search" autoCorrect={false} maxLength={40} accessibilityLabel="İlçe ya da şehir" style={[s.field, { backgroundColor: C.sheet, fontSize: 18 }]} />
                {found?.length ? (
                  <Rise style={{ borderRadius: 24, backgroundColor: C.sheet, boxShadow: C.edge, paddingVertical: 6 }}>
                    {found.map(p => (
                      <Press key={p.id} onPress={() => pick(p)} disabled={busy} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.area}`} style={{ paddingHorizontal: 18, paddingVertical: 9 }}>
                        <Text style={s.strong} numberOfLines={1}>{p.name}</Text>
                        <Text style={s.soft} numberOfLines={1}>{p.area}</Text>
                      </Press>
                    ))}
                  </Rise>
                ) : null}
              </>
            ) : null}
          </View>
          {typing || placed ? null : (
            <Rise style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 24, gap: 10 }}>
              <Pill text={busy ? 'Bakıyorum…' : 'Bulunduğum yer'} icon="crosshairs-gps" strong disabled={busy} onPress={here} />
              <Pill text="Elle seç" icon="magnify" disabled={busy} onPress={() => setQuery('')} />
            </Rise>
          )}
        </>
      ) : (
        <>
          <View style={{ position: 'absolute', left: 0, right: 0, top: height * 0.24, alignItems: 'center', gap: 22 }}>
            <Bubble text={line} />
            <Rise at={3} style={card}>
              <Preview name="PetWidget" {...card} look={1} running={running} />
            </Rise>
          </View>
          <Rise style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 24, gap: 10 }}>
            <Pill text="Gel" icon="home-heart" strong onPress={come} />
            <Pill text="Sonra" onPress={done} />
          </Rise>
        </>
      )}
    </View>
  );
}
