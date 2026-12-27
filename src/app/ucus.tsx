import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aheadOf, gapOf, isBegun, isExam } from '@/core/ders';
import { nextTopics } from '@/core/konu';
import { placeOf } from '@/core/panels';
import { toName } from '@/core/pet';
import { dayKey, flightOf, focusedOf, startFlight, stopFocus, tickStep, useLoaded } from '@/core/store';
import { LENGTHS, cityOf, destOf, homeOf, partOf, pilotOf, portOf, seatOf } from '@/core/ucus';
import { clockOf } from '@/core/weather';
import { change, flyFocus, hushLanding, tendFocus } from '@/core/widgets';
import { Pass, Passport, Stamp, useAwake, useCharging, type Mode, type Ticket } from '@/ui/bilet';
import { Segment } from '@/ui/cubuk';
import { Pill, RoundButton, Screen, s } from '@/ui/kit';
import { ask } from '@/ui/sor';
import { Pencere } from '@/ui/pencere';
import { Burst, Gain } from '@/ui/kutla';
import { usePage, useVisible } from '@/ui/motion';
import { useEvents, useLeft, useNow } from '@/ui/plan';

/** Damgalı bilet inişten sonra bu kadar, yarıda bırakılan bu kadar ekranda kalır */
const [KEEP, QUIT] = [3 * 3600000, 20 * 60000];
/** Sonraki ders ya da iş inişten en çok bu kadar sonraysa iniş onu söyler */
const SOON = 20 * 60000;
/** İniş bildirimi bitişten bu kadar önce susturulur; bu kadar dokunulmayınca sayfa uçağın penceresine döner */
const [HUSH, CALM] = [6000, 60000];

/** Odak uçuşu: süreyi seç, bileti kopar, pet uçarken çalış. Sayaç odak sayacının kendisidir */
export default function Flight() {
  const state = usePage();
  const loaded = useLoaded();
  const visible = useVisible();
  const now = useNow(visible);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const f = state.focus;
  const air = flightOf(f);
  const left = useLeft(air ? f.end : 0, visible);
  /** Seçilen dakika; null: derse kadar, ders yoksa 45 */
  const [chosen, setChosen] = useState<number | null>(null);
  const events = aheadOf(state, now, useEvents(state, dayKey(now), visible, now)).filter(e => !isBegun(e, now));
  const gap = gapOf(events, now);
  const mins = chosen ?? gap?.mins ?? 45;
  const options = [...(gap ? [{ id: 'ders', name: gap.next.id.startsWith('ders:') ? 'Derse' : isExam(gap.next.title) ? 'Sınava' : 'İşe' }] : []), ...LENGTHS.map(x => ({ id: String(x), name: gap ? String(x) : `${x} dk` }))];
  const [again, setAgain] = useState(false);
  const [tear, setTear] = useState(0);
  /** Bu sayfa açıkken inildi: ödül bir kez gösterilir */
  const flew = useRef(false);
  const done = !air && f.air && !again && now < f.air.at + f.air.mins * 60000 + (f.air.landed ? KEEP : QUIT) ? f.air : null;
  const mode: Mode = air ? 'ucuyor' : done ? (done.landed ? 'indi' : 'yarim') : 'yeni';
  const busy = !air && f.phase !== 'idle';
  if (air) flew.current = true;
  useEffect(() => {
    if (air) setAgain(false);
  }, [air?.at]);

  // Biletteki konu: kalkıştan önce sıradakilerden biri, sonra kalkışta yazan. Sonuncunun ardından konusuz bilet gelir
  const [turn, setTurn] = useState(0);
  const topics = useMemo(() => nextTopics(state, now), [state.goals, Math.floor(now / 60000)]);
  const picked = mode === 'yeni' ? topics[turn % (topics.length + 1)] : undefined;
  const topic = mode === 'yeni' ? picked && { goal: picked.goal.id, text: picked.step.text } : (air ?? done)?.topic;
  const goal = state.goals.find(g => g.id === topic?.goal);
  const step = goal?.steps?.find(x => x.text === topic?.text);
  /** İnince konuyu kendisi bitirir, kendiliğinden bitmez */
  const offer = mode === 'indi' && !!step && !step.did;
  const ticket = useMemo<Ticket>(() => {
    const shown = air ?? done;
    const home = homeOf(state.place);
    const from = portOf(shown?.from) ?? home;
    const at = shown?.at ?? now;
    // Her uçuştan ve her vazgeçişten sonra başka bir şehir
    const to = portOf(shown?.to) ?? destOf(from, mins, f.stamps.map(x => x.to), f.stamps.length + Math.floor((f.air?.at ?? 0) / 60000));
    return { from, to, mins: shown?.mins ?? mins, at, pilot: pilotOf(state, at), seat: seatOf(to.code.charCodeAt(0) * 31 + to.code.charCodeAt(2) + f.stamps.filter(x => x.at <= at).length * 11), topic: goal && step ? { text: step.text, goal: goal.name, done: !!step.did } : mode === 'yeni' && topics.length ? { text: 'Konusuz', goal: '', done: false } : undefined };
  }, [goal, step, topics.length, air, done, mins, Math.floor(now / 60000), state.place, state.pet, f.stamps]);

  useAwake(!!air && visible, 'ucus');
  // İniş: sayfa açıkken süre dolunca
  useEffect(() => {
    if (!air || !visible) return;
    const timer = setTimeout(() => tendFocus().catch(() => undefined), Math.max(0, f.end - Date.now()) + 300);
    // Sayfa öndeyken bildirim çalmaz; son saniyelere kadar kurulu kalır: uygulama o arada ölse de haber gider
    const hush = setTimeout(() => hushLanding(true).catch(() => undefined), Math.max(0, f.end - Date.now() - HUSH));
    return () => {
      clearTimeout(timer);
      clearTimeout(hush);
      hushLanding(false).catch(() => undefined);
    };
  }, [air?.at, visible]);
  // Uçuşta bir dakika dokunulmayınca sayfa uçağın penceresi olur; perdesi inikse koyu ekrandır
  const [calm, setCalm] = useState(false);
  const [touched, setTouched] = useState(0);
  const flying = !!air && visible;
  useEffect(() => {
    setCalm(false);
    if (!flying) return;
    const timer = setTimeout(() => setCalm(true), CALM);
    return () => clearTimeout(timer);
  }, [flying, touched]);
  const still = useReducedMotion();
  const charging = useCharging(flying);

  const at = air ? Math.max(now, air.at) : 0;
  const high = Math.max(130, Math.min(300, height - top - bottom - (ticket.topic ? 618 : 566)));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const minute = Math.floor(at / 60000);
  /** Kalkış: sayfa açık beklediyse derse kalan süre yeniden sayılır */
  const fly = () => {
    const at = Date.now();
    const long = chosen ?? gapOf(events, at)?.mins ?? mins;
    const then = events.find(e => e.title && !e.allDay && e.begin >= at + long * 60000 && e.begin < at + long * 60000 + SOON);
    flyFocus(startFlight(ticket.from.code, ticket.to.code, long, at, topic, then && { at: then.begin, text: then.title + placeOf(then) })).catch(() => undefined);
  };
  /** Erken bırakmak: ilk dakikada sorulmaz, sonra ne kaldığı ve neyin gideceği bir kez söylenir */
  const stop = () => {
    const at = Date.now();
    // “Kalkış”a yavaşça iki kez basan hemen inmesin
    if (air && at - air.at < 2000) return;
    const go = () => void flyFocus(stopFocus()).catch(() => undefined);
    const spent = focusedOf(f, at);
    if (!spent) return go();
    void ask({ title: `${Math.max(1, Math.ceil((f.end - at) / 60000))} dakika kaldı`, line: air ? `Şimdi inersen damga basılmaz, uçtuğun ${spent} dakika yine sayılır.` : `Şimdi bırakırsan tur tamamlanmaz, çalıştığın ${spent} dakika yine sayılır.`, yes: air ? 'Erken in' : 'Sayacı bitir', late: true }).then(ok => void (ok && go()));
  };
  return (
    // Kararan sayfa parmak kalkınca aydınlanır: çift dokunuşun ikincisi altındaki “Erken in”e sayılmasın
    <View style={s.fill} onTouchStart={() => calm || setTouched(x => x + 1)}>
    <Screen title="Odak uçuşu" right={<RoundButton icon="close" label="Kapat" onPress={close} />}>
      {loaded ? (
        <View style={{ flex: 1, paddingBottom: bottom + 14, gap: 14 }}>
          <View style={{ height: 46, paddingHorizontal: 16, justifyContent: 'center' }}>
            {mode === 'yeni' && !busy ? (
              <Segment options={options} value={gap && chosen == null ? 'ders' : String(mins)} onChange={x => setChosen(x === 'ders' ? null : Number(x))} />
            ) : (
              <View style={{ paddingHorizontal: 6 }} accessibilityLiveRegion="polite">
                <Text style={s.h2} numberOfLines={1}>
                  {busy ? 'Odak sayacı çalışıyor' : mode === 'ucuyor' ? `${ticket.to.city} yolunda` : mode === 'indi' ? `${toName(ticket.to.city)} hoş geldin` : 'Erken indin'}
                </Text>
                <Text style={s.soft} numberOfLines={1}>
                  {busy ? `Bitiş ${clockOf(f.end)}` : mode === 'ucuyor' ? `İniş ${clockOf(f.end)}` : mode === 'indi' ? (done?.next && now < done.next.at ? `${clockOf(done.next.at)} ${done.next.text}` : `${ticket.mins} dakika odaklandın`) : done?.flown ? `${done.flown} dakikan sayıldı, damga yok` : 'Bu kez damga yok'}
                </Text>
              </View>
            )}
          </View>
          {/* Kopan koçan düğmenin üstünden düşer */}
          <View style={{ paddingHorizontal: 20, zIndex: 1 }}>
            <Pass
              ticket={ticket}
              mode={busy ? 'ucuyor' : mode}
              part={air ? partOf(air, at) : mode === 'indi' ? 1 : (done?.flown ?? 0) / (done?.mins ?? 1)}
              left={air ? left : undefined}
              theme={state.theme}
              width={width - 40}
              high={high}
              motion={state.motion}
              tear={tear}
              onTopic={mode === 'yeni' ? () => setTurn(x => x + 1) : undefined}
              onTear={fly}>
              {mode === 'indi' && done ? (
                <View>
                  <Stamp city={cityOf(done.to)} at={done.at + done.mins * 60000} />
                  {flew.current ? (
                    <>
                      <Burst what="kivilcim" />
                      <Gain count={4} style={{ left: 8, top: -24 }} />
                    </>
                  ) : null}
                </View>
              ) : null}
            </Pass>
          </View>
          {/* Ayrı düğmeler: “Kalkış”a çift dokunuş uçağı hemen indirmesin */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, minHeight: 44 }}>
            {offer ? <Pill key="bitti" text="Konu bitti" icon="check" strong onPress={() => change(tickStep(goal!.id, step.text, true))} /> : null}
            {busy ? (
              <Pill key="bitir" text="Sayacı bitir" icon="stop" onPress={stop} />
            ) : mode === 'yeni' ? (
              <Pill key="kalk" text="Kalkış" icon="airplane-takeoff" strong onPress={() => setTear(x => x + 1)} />
            ) : mode === 'ucuyor' ? (
              <Pill key="in" text="Erken in" icon="airplane-landing" onPress={stop} />
            ) : (
              <Pill key="yeni" text="Yeni bilet" icon="ticket-outline" strong={!offer} onPress={() => setAgain(true)} />
            )}
          </View>
          <View style={{ flex: 1 }} />
          <Passport stamps={f.stamps} />
        </View>
      ) : null}
    </Screen>
      {calm && air && at < f.end ? (
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#04080A', animationName: { from: { opacity: 0 } }, animationDuration: still ? 0 : 900, animationTimingFunction: 'ease-out' }]}>
          <Pencere state={state} air={air} end={f.end} now={at} city={ticket.to.city} kind={ticket.pilot.kind} on={visible} width={width} height={height} top={top} charging={charging} topic={air.topic?.text} onTap={() => setTouched(x => x + 1)} />
        </Animated.View>
      ) : null}
    </View>
  );
}
