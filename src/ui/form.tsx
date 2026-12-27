import { usePreventRemove } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, PermissionsAndroid, Platform, ScrollView, Switch, Text, TextInput, View, type FocusEvent } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import Panom from '../../modules/panom-yerel';
import { heardText, readBox, tapIn, type Box, type Heard, type Picked } from '@/core/anla';
import { NEW, badTime, draftOf, jobDay, retype, wholeOf, type Said } from '@/core/kutu';
import { REPEATS, addDays, dayNames, maskTime, nextName, readTime, todayAt } from '@/core/plan';
import { dayKey, fromKey, undo } from '@/core/store';
import { DAYS, MONTHS, shortDate } from '@/core/weather';
import { change, checkMail } from '@/core/widgets';
import { drafts, keepDrafts } from '@/core/yarim';
import { C, Card, Drop, Icon, Pill, RoundButton, UndoBar, paint, s, useHold, useLift, type IconName } from './kit';
import { ask } from './sor';
import { Press, Rise, Tap } from './motion';
import { useUnsaved } from './tazele';

/** Kaydedilmemiş yazı sorulmadan silinmez. what: "Yazdığın" ya da kayıtlı bir şey düzenleniyorsa "Değişiklikler" */
export const askLoss = (what: string, go: () => void, stay?: () => void) =>
  void ask({ title: `${what} silinsin mi?`, yes: 'Sil', late: true }).then(ok => (ok ? go() : stay?.()));
/** Kaydedilmemiş yazı varken (what boş değilken) sayfa düğmeyle, geri hareketiyle ya da widget'tan gelen başka bir sayfayla kapanırsa sorar. Kaydettikten sonra kapatacaksan önce dönen işlevi çağır. left: geri dönülerek kapandıysa ardından */
export const useKeep = (what: string, left?: () => void) =>
  usePreventRemove(!!what, ({ data, repeat }) =>
    askLoss(what, () => {
      repeat();
      if (data.action.type === 'GO_BACK') left?.();
    })
  );

/** Son silineni geri getirir; ortak listedense karşıya da hemen gider */
export const Undo = (place: { low?: boolean; top?: boolean }) => <UndoBar {...place} onPress={() => change(undo).then(() => checkMail()).catch(() => undefined)} />;

/** Etiket, eksi, değer, artı */
export function Stepper({ label, value, unit, min, max, step = 1, onChange }: { label: string; value: number; unit?: string; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <RoundButton icon="minus" label={`${label} azalt`} size={40} onPress={() => onChange(Math.max(min, value - step))} />
      <Text style={[s.strong, { minWidth: 62, textAlign: 'center' }]}>
        {value}
        {unit ? ` ${unit}` : ''}
      </Text>
      <RoundButton icon="plus" label={`${label} artır`} size={40} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

/** Yazıdan anlaşılan. İki türlü okunuyorsa ("yarın 6:30" sabah da olur akşam da) ötekisi yanındadır, tek dokunuşla geçilir. no: istenmeyen okunuşlar (anla.ts) */
export const Understood = ({ heard, no, onChange }: { heard: Heard; no: string[]; onChange: (no: string[]) => void }) => (
  <View style={{ flexGrow: 1, flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 6 }}>
    <Text style={[s.soft, { flexShrink: 1, color: C.accent }]} accessibilityLiveRegion="polite">
      {heardText(heard, Date.now())}
    </Text>
    {heard.other?.map(x => (
      <Press key={x.id} onPress={() => onChange(no.includes(x.id) ? no.filter(v => v !== x.id) : [...no, x.id])} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${x.name} olsun`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 34, paddingHorizontal: 12, borderRadius: 17, ...paint(false) }}>
        <Icon name="swap-horizontal" size={16} color={C.ink} />
        <Text style={[s.soft, { color: C.ink, fontWeight: '700' }]}>{x.name}</Text>
      </Press>
    ))}
  </View>
);

/** Cümleden anlaşılan bir şey; dokununca yalnız kendi seçenekleri açılır. name: yazısı yoksa okunan adı */
export const Bit = ({ icon, text = '', name = text, on = false, open, onPress }: { icon: IconName; text?: string; name?: string; on?: boolean; open?: boolean; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={name} accessibilityState={open == null ? { selected: on } : { expanded: open }} renderToHardwareTextureAndroid style={[s.pill, paint(on), { paddingHorizontal: 12, gap: 6 }, open ? { boxShadow: `inset 0 0 0 2px ${on ? C.onAccent : C.accent}` } : null]}>
    <Icon name={icon} size={18} color={on ? C.onAccent : C.soft} />
    {text ? <Text style={[s.pillText, { color: on ? C.onAccent : C.soft }]}>{text}</Text> : null}
  </Press>
);
/** Yana kayan tek satır: yazarken içindekiler değişir, kutunun boyu değişmez. edge: durduğu yerin kenar boşluğu */
export const Strip = ({ children, edge = 20 }: { children: ReactNode; edge?: number }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginHorizontal: -edge }} contentContainerStyle={{ paddingHorizontal: edge, gap: 8, alignItems: 'center' }}>
    {children}
  </ScrollView>
);

/** İş cümlesinin açık duran parçası */
export type JobPart = '' | 'gun' | 'saat' | 'tekrar';
/** Bildirim gelebilir mi; izin yoksa sorar */
type May = () => boolean | Promise<boolean>;
/**
 * İş cümlesi ve düğmeleri. + kutusu da Bugün'ün satırı da yazıyı bununla okur, seçileni bununla yazar: aynı cümleye ikisi aynı cevabı verir.
 * bits: anlaşılanlar, dokununca o parçanın seçenekleri (options) gelir. swaps: yazının öteki okunuşları ("3'te" gece de olur). told: düğmeye sığmayan, birden çok iş ya da gün
 */
export function jobBox({ said, own, put, open, onOpen, may, onTime }: { said: Said; /** Cümleden ve seçimlerden önceki plan: kayıtlı işinki ya da açık duran gün */ own: Pick<Box, 'base' | 'old'>; put: (x: Said) => void; open: string; onOpen: (x: JobPart) => void; may: May; /** Saat kutusunda Enter; yoksa klavye kapanır */ onTime?: () => void }) {
  const now = Date.now();
  const today = dayKey(now);
  const { no, ring = true } = said;
  const box: Box = { ...said, ...own };
  const { found, plan } = readBox(box, now);
  /** Seçim, yapıldığı cümlenindir (of) */
  const choose = (part: Partial<Said>) => put({ ...said, of: said.text, ...part });
  const pick = (part: Partial<Picked>) => {
    const { text, hand } = tapIn(box, part, Date.now());
    choose({ text, hand, of: text });
  };
  /** "12 ocak fizik, 13 ocak devre" iki iştir */
  const timed = !!plan.time || !!found?.jobs?.some(x => x.time);
  /** İşin konacağı gün; yalnız saati seçilmişse de bellidir, düğme onu yazar */
  const day = jobDay(plan, now);
  const when = !day ? 'yok' : plan.more.length ? 'gun' : day === today ? 'bugun' : day === addDays(today, 1) ? 'yarin' : 'gun';
  const days = [...(plan.time || plan.repeat ? [] : [{ id: 'yok', name: 'Tarihsiz' }]), { id: 'bugun', name: todayAt(now) ? 'Bugün' : DAYS[new Date(now).getDay()] }, { id: 'yarin', name: nextName(now) }];
  const setDay = (v: string) => pick({ day: v === 'yok' ? '' : v === 'bugun' ? today : addDays(today, 1) });
  const dayBit = found?.jobs ? `${found.jobs.length} iş` : plan.more.length ? `${plan.more.length + 1} gün` : !day ? 'Gün' : (days.find(d => d.id === when)?.name ?? shortDate(fromKey(day).getTime()));
  const part = (id: JobPart) => ({ open: open === id, onPress: () => onOpen(open === id ? '' : id) });
  const bits = [
    <Bit key="gun" icon="calendar-blank-outline" text={dayBit} on={when !== 'yok'} {...part('gun')} />,
    <Bit key="saat" icon="clock-outline" text={(plan.time && readTime(plan.time)) || plan.time || 'Saat'} on={!!plan.time} {...part('saat')} />,
    timed ? <Bit key="zil" icon={ring ? 'bell-ring-outline' : 'bell-off-outline'} name="Hatırlat" on={ring} onPress={async () => choose({ ring: !ring && (await may()) })} /> : null,
    <Bit key="tekrar" icon="repeat" text={plan.repeat ? REPEATS.find(r => r.id === plan.repeat)!.name : 'Tekrar'} on={!!plan.repeat} {...part('tekrar')} />,
  ];
  const swaps = (clock?: boolean) => found?.other?.filter(x => clock == null || x.id.includes(':') === clock).map(x => <Pill key={x.id} text={x.name} icon="swap-horizontal" onPress={() => choose({ no: no.includes(x.id) ? no.filter(v => v !== x.id) : [...no, x.id] })} />);
  /** Öteki okunuşlar ve hiç okunmamış hâli, ait oldukları parçada durur */
  const readings = (clock: boolean) => (
    <>
      {swaps(clock)}
      {found && (!clock || found.time) ? <Pill text="Yazdığım gibi kalsın" onPress={() => { choose({ off: true }); onOpen(''); }} /> : null}
    </>
  );
  const options = open === 'gun' ? (
    <>
      <Choice options={days} value={when} onChange={v => { setDay(v); onOpen(''); }} />
      {readings(false)}
    </>
  ) : open === 'saat' ? (
    <>
      <TextInput autoFocus={!plan.time} value={plan.time} onChangeText={v => pick({ time: maskTime(v) })} onSubmitEditing={onTime} submitBehavior={onTime ? 'submit' : undefined} keyboardType="number-pad" placeholder="09:30" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Saat" maxLength={5} style={[s.field, { width: 96, minHeight: 44 }]} />
      {plan.time ? <Pill text="Saatsiz" onPress={() => { pick({ time: '' }); onOpen(''); }} /> : null}
      {readings(true)}
    </>
  ) : open === 'tekrar' ? <Choice options={REPEATS} value={plan.repeat} onChange={v => { pick({ repeat: v }); onOpen(''); }} /> : null;
  const told = found?.jobs ? heardText(found, now) : plan.more.length ? dayNames([plan.day, ...plan.more], today) : '';
  // Kaydeden de bu okunuşu kullanır (jobsOf, now ile): arada dakika dönse de düğmede ne yazıyorsa o eklenir
  return { now, found, plan, ring, timed, when, days, setDay, pick, choose, bits, swaps, options, told };
}
export type JobRead = ReturnType<typeof jobBox>;

/** Satır yapıştırılanı sessizce kesmez, sığmayanı eklerken söyler */
const PASTE = 20000;
/** İş satırının altındaki düğmelerin boyu ve üstündeki boşluk. Klavyenin üstüne ancak bir sıra sığar: seçenekler düğmelerin yerine gelir, altlarına değil */
const [ROW, LIFT] = [44, 6];
/** Takvimin penceresi kapanmadan klavye açılmaz */
const SHUT = 350;
/** Tek satırlık metin ve ekleme düğmesi */
export function AddLine({ placeholder, onAdd, max = 80, disabled, read, job, keep = '', focus, long }: { /** Sığmayan yazının gideceği yer. saved: oraya kaydedildi, satır boşalabilir */ long?: { name: string; go: (text: string) => void; saved: (text: string) => boolean }; /** Yarım yazı bu adla saklanır */ keep?: string; /** Klavye hemen açılsın */ focus?: boolean; placeholder: string; /** false: kabul edilmedi, yazı satırda kalır. read: işin düğmelerde yazan okunuşu */ onAdd: (text: string, read: JobRead | null) => unknown; max?: number; disabled?: boolean; /** Yazıda anlaşılan, yazarken altta görünür */ read?: (text: string, no: string[]) => Heard; /** Yazılan iştir: anlaşılan gün, saat ve zil + kutusundaki düğmelerle görünür, düzeltilir. day: yazıda gün yoksa işin günü, boşsa tarihsiz. calendar: sayfanın takvimini açar */ job?: { day: string; may: May; calendar: (at: string, pick: (key: string) => void) => void } }) {
  const [said, put] = useState<Said>(drafts[keep] ?? NEW);
  const { text, no } = said;
  // Saklanan yazı sorulmaz, dönünce yerindedir; uygulama kapansa ya da yenilense de
  const loose = keep ? '' : text.trim();
  useKeep(loose && 'Yazdığın');
  useUnsaved(!!loose);
  const own = { base: { day: job?.day } };
  const [open, setOpen] = useState<JobPart>('');
  // Düğmeye dokunurken odak satırda kalır: yazmak da satıra dokunmak da seçeneklerin yerine düğmeleri getirir
  const shut = () => setOpen('');
  const write = (v: string) => {
    put(retype(said, own, v, Date.now()));
    shut();
  };
  const value = text.trim();
  const over = value.length - max;
  const row = useRef<ComponentRef<typeof View>>(null);
  const box = useRef<ComponentRef<typeof TextInput>>(null);
  const sentence = job && value ? jobBox({ said, own, put, open, onOpen: setOpen, may: job.may, onTime: () => box.current?.focus() }) : null;
  const wrong = sentence ? badTime(sentence.plan.time) : '';
  const whole = (sentence ? wholeOf(said, sentence) : text).trim();
  const draft = sentence ? draftOf(said, sentence, sentence.now) : text;
  useEffect(() => {
    if (!keep) return;
    drafts[keep] = { ...said, whole: draft };
    // Eklenen iş yarım satır olarak geri gelmesin
    if (!value) keepDrafts();
  }, [said, draft]);
  /** Eklenmek istendi, olmadı */
  const [tried, setTried] = useState(false);
  const add = () => {
    if (!value || disabled) return;
    setTried(over > 0 || !!wrong);
    if (over > 0) return;
    if (wrong) return setOpen('saat');
    if (onAdd(value, sentence) === false) return;
    write('');
    // Seçeneklerin birindeyken eklendi: klavye sıradaki iş için satıra döner
    if (open) box.current?.focus();
  };
  const saved = tried && over > 0 && !!long?.saved(whole);
  useEffect(() => {
    if (!saved) return;
    write('');
    setTried(false);
  }, [saved]);
  /** Klavye bu satır için açık: düğmelerin yeri yazmadan önce, bir kez açılır; yazarken alttakiler zıplamaz */
  const [up, setUp] = useState(false);
  const lift = useLift();
  useEffect(() => {
    if (!job) return;
    // Android'de geri hareketi klavyeyi kapatır ama odak satırda kalır, onBlur gelmez
    const subs = [
      Keyboard.addListener('keyboardDidShow', ({ endCoordinates: keys }) => {
        const mine = !!box.current?.isFocused();
        setUp(mine);
        // Kısa ekranda ya da büyük yazıda düğmeler klavyenin ardında kalmasın
        if (mine) row.current?.measureInWindow((_x, y, _w, h) => lift(y + h + LIFT + ROW - keys.screenY));
      }),
      Keyboard.addListener('keyboardDidHide', () => setUp(false)),
    ];
    return () => subs.forEach(x => x.remove());
  }, []);
  const still = useReducedMotion();
  const roomy = up || !!value;
  const heard = over > 0 ? undefined : read?.(value, no);
  /** Üç iş de tek sıraya sığar */
  const tight = (sentence?.told.split('\n').length ?? 0) > 2;
  const tooLong = tried && over > 0 ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14 }}>
      <Text style={[s.error, { flex: 1 }]} accessibilityLiveRegion="polite">{`En çok ${max} harf olur, ${over} harf uzun`}</Text>
      {long ? <Pill text={long.name} icon="note-text-outline" onPress={() => long.go(whole)} /> : null}
    </View>
  ) : null;
  return (
    <View style={{ gap: LIFT }}>
      <View ref={row} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TextInput ref={box} autoFocus={focus} value={text} onChangeText={write} onFocus={() => { setUp(true); shut(); }} onPressIn={shut} onBlur={() => setUp(false)} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" maxLength={PASTE} placeholder={placeholder} placeholderTextColor={C.hint} selectionColor={C.accent} editable={!disabled} style={[s.field, { flex: 1 }]} />
        {text.trim() ? <RoundButton icon="plus" label="Ekle" strong size={46} onPress={add} /> : null}
      </View>
      {job ? (
        <Animated.View accessibilityLiveRegion="polite" accessibilityLabel={sentence?.found ? heardText(sentence.found, Date.now()) : undefined} style={{ height: roomy ? ROW : 0, marginTop: roomy ? 0 : -LIFT, marginHorizontal: -16, paddingHorizontal: 16, overflow: 'hidden', transitionProperty: ['height', 'marginTop'], transitionDuration: still ? 0 : 220 }}>
          {tooLong ?? (sentence ? (
            <Rise>
              <Strip key={open} edge={16}>
                {open === 'gun' ? (
                  <RoundButton icon="calendar-month-outline" label="Takvim" size={ROW} onPress={() => {
                    Keyboard.dismiss();
                    job.calendar(sentence.plan.day, day => {
                      sentence.pick({ day });
                      shut();
                      setTimeout(() => box.current?.focus(), SHUT);
                    });
                  }} />
                ) : null}
                {open ? sentence.options : <>{sentence.bits.filter(x => x?.key !== 'tekrar' || sentence.plan.repeat)}{sentence.swaps()}</>}
                {tried && wrong ? <Text style={s.error} accessibilityLiveRegion="polite">{wrong}</Text> : null}
                {sentence.told && !open ? <Text style={[s.soft, { color: C.accent, fontSize: tight ? 12 : 14, lineHeight: tight ? 14 : 17, maxWidth: 300 }]} numberOfLines={tight ? 3 : 2} maxFontSizeMultiplier={1}>{sentence.told}</Text> : null}
              </Strip>
            </Rise>
          ) : null)}
        </Animated.View>
      ) : tooLong}
      {heard?.day ? (
        <View style={{ paddingHorizontal: 14 }}>
          <Understood heard={heard} no={no} onChange={no => put({ ...said, of: text, no })} />
        </View>
      ) : null}
    </View>
  );
}

/** name: silinenin adı, başlık o değilse */
export function Line({ title, detail, left, right, onDrop, onPress, name = title }: { title: string; detail?: string; left?: ReactNode; /** Çarpının solunda */ right?: ReactNode; onDrop?: () => void; /** Satırın kendisine dokununca */ onPress?: () => void; name?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      {left}
      <Tap style={{ flex: 1, minHeight: 48, justifyContent: 'center' }} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}>
        <Text style={s.body}>{title}</Text>
        {detail ? <Text style={s.soft}>{detail}</Text> : null}
      </Tap>
      {right}
      {onDrop ? <Drop label={name} onPress={onDrop} /> : null}
    </View>
  );
}

type Part = ComponentRef<typeof View>;
const Typed = createContext<((e: FocusEvent) => void) | undefined>(undefined);
/**
 * Yazı kutulu kartların (Group) kayan sayfası. Klavye açılınca Android yalnız kutuyu görünen yere çeker, altındaki düğme ve hata satırı arkada kalıyordu:
 * kartın kalanı da yukarı gelir, sığmıyorsa kutu tepeye kadar çıkar. Hata satırı sonradan çıkınca da böyledir.
 */
export function Typing({ children }: { children: ReactNode }) {
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const page = useRef<Part>(null);
  /** Yazılan kutu ve kartı */
  const on = useRef<[box: Part, card: Part]>(null);
  /** y: kaydırılmış yer, high: görünen boy, tall: klavye kapalıyken görünen */
  const at = useRef({ y: 0, high: 0, tall: 0 });
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { hold, onLayout } = useHold(() => [at.current.y + at.current.high, at.current.high]);
  useEffect(() => () => clearTimeout(wait.current), []);
  const show = () => {
    clearTimeout(wait.current);
    if (!on.current || at.current.high >= at.current.tall) return;
    const [box, card] = on.current;
    // Android kutuyu çeyrek saniyede kendisi kaydırır, ikisi çekişmesin
    wait.current = setTimeout(() => {
      const root = page.current;
      if (!root) return;
      card.measureLayout(root, (_x, y, _w, h) =>
        box.measureLayout(root, (_l, top) => {
          const to = Math.min(y + h + 14 - at.current.high, top - 14);
          if (to > at.current.y + 1) list.current?.scrollTo({ y: to });
        })
      );
    }, 300);
  };
  const pick = ({ target, currentTarget }: FocusEvent) => {
    if (!target || !currentTarget || typeof target === 'number' || typeof currentTarget === 'number') return;
    on.current = [target, currentTarget];
    show();
  };
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        ref={list}
        keyboardShouldPersistTaps="handled"
        onScroll={e => { at.current.y = e.nativeEvent.contentOffset.y; }}
        onLayout={({ nativeEvent: { layout } }) => {
          at.current.high = layout.height;
          at.current.tall = Math.max(at.current.tall, layout.height);
          show();
        }}
        onContentSizeChange={show}
        contentContainerStyle={hold}>
        <View ref={page} style={[s.list, { gap: 14 }]} onLayout={onLayout}>
          <Typed value={pick}>{children}</Typed>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Başlık solda, sayısı ya da seçili değeri sağda soluk: adın içine virgülle, iki noktayla yazılmaz */
export const Group = ({ title, amount, children }: { title?: string; amount?: string; children: ReactNode }) => (
  <Card style={{ gap: 12 }} onFocus={useContext(Typed)}>
    {title ? (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
        <Text style={[s.strong, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {amount ? <Text style={s.soft} numberOfLines={1}>{amount}</Text> : null}
      </View>
    ) : null}
    {children}
  </Card>
);

/** Verilmemiş izin: neden gerektiği ve düğmesi. Verilince yer tutmaz */
export const Permission = ({ granted, why, onAsk, label = 'İzin ver' }: { granted: boolean; why: string; onAsk: () => void; label?: string }) =>
  granted ? null : (
    <Group title="İzin gerekiyor">
      <Text style={s.soft}>{why}</Text>
      <Pill text={label} strong onPress={onAsk} />
    </Group>
  );

/** Yan yana seçenekler, biri seçili. edge: tek satırda yana kayar, kenardaki boşluk bu kadar */
export function Choice<T extends string | number>({ options, value, onChange, edge }: { options: { id: T; name: string }[]; value: T; onChange: (v: T) => void; edge?: number }) {
  if (edge != null)
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginHorizontal: -edge }} contentContainerStyle={{ paddingHorizontal: edge }}>
        <Choice options={options} value={value} onChange={onChange} />
      </ScrollView>
    );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
      {options.map(o => {
        const on = o.id === value;
        return (
          <Press key={o.id} onPress={() => onChange(o.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} renderToHardwareTextureAndroid style={[s.pill, paint(on)]}>
            <Text style={[s.pillText, { color: on ? C.onAccent : C.ink }]}>{o.name}</Text>
          </Press>
        );
      })}
    </View>
  );
}

/** Açıklamalı aç/kapa satırı */
export const Toggle = ({ title, detail, value, onChange }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ flex: 1 }}>
      <Text style={s.body}>{title}</Text>
      {detail ? <Text style={s.soft}>{detail}</Text> : null}
    </View>
    <Switch value={value} onValueChange={onChange} accessibilityLabel={title} trackColor={{ true: C.accent, false: 'rgba(255,255,255,0.25)' }} thumbColor="#FFFFFF" />
  </View>
);

/** Bildirim izni: var mı, iste. settings: telefon artık sormuyorsa ayarları açar */
export function useNotify(stamp: number): [boolean, (settings?: boolean) => Promise<boolean>] {
  const [granted, setGranted] = useState(true);
  useEffect(() => {
    if (Platform.OS === 'android' && Platform.Version >= 33) PermissionsAndroid.check('android.permission.POST_NOTIFICATIONS').then(setGranted);
  }, [stamp]);
  const ask = async (settings = true) => {
    const r = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
    if (r === 'never_ask_again' && settings) await Linking.openSettings();
    setGranted(r === 'granted');
    return r === 'granted';
  };
  return [granted, ask];
}

/** Bir ayın günleri, pazartesiden başlayan yedi sütunda */
export function Month({ year, month, day }: { year: number; month: number; day: (key: string, n: number) => ReactNode }) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
      {Array.from({ length: lead + count }, (_, i) => (
        <View key={`${year}-${month}-${i}`} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
          {i < lead ? null : day(dayKey(new Date(year, month, i - lead + 1, 12).getTime()), i - lead + 1)}
        </View>
      ))}
    </View>
  );
}

/** Takvimden gün seçme; from'dan öncesi seçilemez. busy: altına nokta konacak günler */
export function DatePicker({ value, from, busy, onPick }: { value: string; from: string; busy?: (key: string) => boolean; onPick: (key: string) => void }) {
  const [page, setPage] = useState(() => fromKey(value));
  const [year, month] = [page.getFullYear(), page.getMonth()];
  const turn = (by: number) => setPage(new Date(year, month + by, 1));
  const first = fromKey(from);
  const back = year > first.getFullYear() || month > first.getMonth();
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[s.strong, { flex: 1, paddingLeft: 6 }]} accessibilityLiveRegion="polite">
          {MONTHS[month]} {year}
        </Text>
        {back ? <RoundButton icon="chevron-left" label="Önceki ay" size={38} onPress={() => turn(-1)} /> : null}
        <RoundButton icon="chevron-right" label="Sonraki ay" size={38} onPress={() => turn(1)} />
      </View>
      <View style={{ flexDirection: 'row' }} importantForAccessibility="no-hide-descendants">
        {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => (
          <Text key={d} style={[s.soft, { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12 }]}>
            {d}
          </Text>
        ))}
      </View>
      <Month
        year={year}
        month={month}
        day={(key, n) => {
          const [on, gone] = [key === value, key < from];
          return (
            <Press disabled={gone} onPress={() => onPick(key)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: gone }} accessibilityLabel={`${n} ${MONTHS[month]} ${year}${busy?.(key) ? ', iş var' : ''}`} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accent : key === from ? C.fill : 'transparent' }}>
              <Text style={[s.body, { lineHeight: 20 }, on && { color: C.onAccent, fontWeight: '700' }]}>{n}</Text>
              {busy?.(key) ? <View style={{ position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3, backgroundColor: on ? C.onAccent : C.sun }} /> : null}
            </Press>
          );
        }}
      />
    </View>
  );
}

/** Yalnızca telefon Panom'u arkada uyandırmıyorsa görünür. Ayardan dönünce sayfa yeniden çizilir, izin açıldıysa kalkar */
export function SlowCard() {
  if (Panom?.mayStart?.() !== false) return null;
  return (
    <Card style={{ gap: 12 }}>
      <Text style={s.strong}>Telefon Panom’u uyutuyor</Text>
      <Text style={s.soft}>Açılan listede Panom’u bul, anahtarını aç. O zaman şarkı değişince widget hemen yenilenir, hatırlatmalar ve İkimiz haberleri vaktinde gelir.</Text>
      <Pill text="Otomatik başlatmayı aç" icon="open-in-new" onPress={() => Panom?.openAutostart()} />
    </Card>
  );
}
