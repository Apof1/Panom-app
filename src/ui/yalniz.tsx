import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, PermissionsAndroid, Platform, ScrollView, Text, View } from 'react-native';

import { understand, type Heard } from '@/core/anla';
import { flowerName, gardenOf, grown, plant } from '@/core/cicek';
import { countTo } from '@/core/ikimiz';
import { dayName, todayAt } from '@/core/plan';
import { addWait, dayKey, dropWait, readState, useStore, type Garden, type Partner, type State } from '@/core/store';
import { MONTHS } from '@/core/weather';
import { change, tendWalk } from '@/core/widgets';
import { placeIn } from '@/core/yer';
import { setCounting, setWalking, walkOf } from '@/core/yuruyus';
import { AddLine, DatePicker, Group, Line, Toggle, useKeep } from './form';
import { Pill, s } from './kit';
import { OwnList } from './ortak';
import { ask, tell } from './sor';
import { Svg } from './svg';

// Arkadaşın yokken de çalışan dört widget'ın (çiçek, yürüyüş, kavuşma, liste) ayarları; bir kısmı İkimiz sayfasında da kullanılır

/** Sayacı açar, izin yalnız burada istenir. Sayaç cevap vermezse açık görünüp boş durmasın diye kapanır */
async function startCounting(): Promise<boolean> {
  if (Platform.OS === 'android' && Platform.Version >= 29 && (await PermissionsAndroid.request('android.permission.ACTIVITY_RECOGNITION')) !== 'granted') {
    void ask({ title: 'İzin gerekiyor', line: 'Adımlarını sayabilmek için telefonunun “Fiziksel aktivite” izni gerekiyor.', yes: 'Ayarları aç' }).then(ok => void (ok && Linking.openSettings()));
    return false;
  }
  await change(setCounting(true), ['YuruyusWidget']);
  await tendWalk();
  if ((await readState()).solo.walk.count >= 0) return true;
  await change(setCounting(false), ['YuruyusWidget']);
  tell('Adım sayacı cevap vermedi', 'Bu telefonda adım sayacı olmayabilir. Biraz sonra yeniden deneyebilirsin.');
  return false;
}
/** Kendi sayacın */
function CountSwitch() {
  const { solo, pair } = useStore();
  return <Toggle title="Adımlarım sayılsın" detail={pair.walk.on ? undefined : 'Yalnız sen görürsün.'} value={solo.walk.on || pair.walk.on} onChange={on => void (on ? startCounting() : change(setCounting(false), ['YuruyusWidget']))} />;
}

/** Toplamın arkadaşına gitmesi: anahtarın altında ya da soruda ne göreceği yazar */
const tellWalk = async (on: boolean) => {
  if (on && !(await readState()).solo.walk.on && !(await startCounting())) return;
  await change(setWalking(on), ['YuruyusWidget']);
};
/** Bağlıyken, arkadaşının ayarlarında */
export function WalkSwitch({ state, who, now }: { state: State; who: Partner; now: number }) {
  const { solo, pair: { walk } } = state;
  return (
    <>
      <Toggle title="Adımlarımız toplansın" detail={`${who.name} yalnızca bu ayki toplamını görür${solo.walk.on ? `: ${mineOf(state, now)}` : ''}.`} value={walk.on} onChange={tellWalk} />
      {walk.on && !walk.yours ? <Text style={s.soft}>{who.name} de kendi telefonunda açınca adımlarınız toplanır.</Text> : null}
    </>
  );
}
/** Kendi ayın, arkadaşınınki katılmadan */
const mineOf = (state: State, now: number) => walkOf({ ...state, pair: { ...state.pair, stage: 'yok' } }, now).all;
/** Kendi yürüyüşünün altında, bağlıyken: bir cümleyle sorulur, evet denmeden adım gitmez */
export function JoinWalks({ state, who, now }: { state: State; who: Partner; now: number }) {
  if (!state.solo.walk.on || state.pair.walk.on) return null;
  const go = async () => {
    if (await ask({ title: `${who.name} bu ay ${mineOf(state, now)} yürüdüğünü görsün mü?`, yes: 'Görsün' })) await tellWalk(true);
  };
  return <Pill text={`${who.name} ile topla`} icon="shoe-print" onPress={go} />;
}

/** Biten ayların çiçekleri */
export const Vase = ({ list }: { list: Garden['past'] }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 4 }}>
    {[...list].reverse().map(x => {
      const month = MONTHS[Number(x.month.slice(5)) - 1];
      return (
        <View key={x.month} style={{ alignItems: 'center', gap: 2 }} accessible accessibilityLabel={`${month} çiçeği, ${flowerName(x.month)}`}>
          <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">${plant(x.month, grown(x.drops))}</svg>`} width={70} height={84} />
          <Text style={[s.soft, { fontSize: 12 }]}>{month}</Text>
        </View>
      );
    })}
  </ScrollView>
);

/** Beklenen günlerin tek satırı, Kavuşma'da ve Geri sayım'da: "12 Ocak’ta Ankara’da konser" yazılır, yazıda gün yoksa takvimden sorulur. read: altında yazan, items: eklenecek olanlar */
export function DayLine<T extends { name: string; day?: string }>({ placeholder, full, read, items, add, children }: { placeholder: string; full?: boolean; read: (text: string) => Heard; items: (text: string) => T[]; add: (item: T, day: string) => void; children: ReactNode }) {
  const today = dayKey(Date.now());
  /** Günü daha seçilmemiş olanlar, sırayla sorulur */
  const [asked, setAsked] = useState<T[]>([]);
  const [item] = asked;
  useKeep(item ? 'Yazdığın' : '');
  const next = () => setAsked(list => list.slice(1));
  // Takvim kutunun yerine açılır: altında açılsa ekranın dışında kalırdı
  if (item)
    return (
      <Group key="gun" title={`${item.name}, ne zaman?`}>
        <DatePicker value={today} from={today} onPick={day => { add(item, day); next(); }} />
        <View style={{ alignItems: 'flex-end' }}>
          <Pill text="Vazgeç" onPress={next} />
        </View>
      </Group>
    );
  return (
    <Group key="liste" title="Beklediğin günler">
      <AddLine placeholder={placeholder} max={60} read={read} onAdd={text => { const all = items(text); all.forEach(x => x.day && add(x, x.day)); setAsked(all.filter(x => !x.day)); }} disabled={full} />
      {children}
    </Group>
  );
}

/** Beklediğin günler; yazıda şehir varsa pet oraya yürür */
function Days() {
  const { waits } = useStore();
  const now = Date.now();
  /** Yalnız günü okunur: saatin burada yeri yok */
  const read = (text: string): Heard => ({ ...understand(text, Date.now()), time: undefined, other: undefined });
  const items = (text: string) => { const h = read(text); return (h.jobs ?? [h]).flatMap(x => [x.day, ...(x.more ?? [])].map(day => ({ name: x.text, day }))); };
  const add = ({ name }: { name: string }, day: string) => {
    const place = placeIn(name);
    void change(addWait({ name, day, from: dayKey(now), ...(place ? { place } : {}) }), ['KavusmaWidget']);
  };
  return (
    <DayLine placeholder="12 Ocak’ta Ankara’da konser" full={waits.length >= 20} read={read} items={items} add={add}>
      {[...waits].sort((a, b) => a.day.localeCompare(b.day)).map(w => {
        const on = countTo(w.day, w.from, now);
        return <Line key={w.id} title={w.name} detail={[dayName(w.day, todayAt(now)), !on ? 'geçti' : on.left ? `${on.left} gün` : '', w.place?.name].filter(Boolean).join(', ')} onDrop={() => change(dropWait(w.id), ['KavusmaWidget'])} />;
      })}
    </DayLine>
  );
}

/** Dördünün de altında: bağlıyken sayfanız, değilken arkadaşına giden sessiz yol */
function Bond({ quiet }: { quiet?: boolean }) {
  const paired = useStore().pair.stage === 'bagli';
  return (
    <Group>
      <Pill text={paired || !quiet ? 'İkimiz sayfasını aç' : 'Arkadaşınla bağlan'} icon="heart-outline" strong={paired || !quiet} onPress={() => router.dismissTo('/ikimiz')} />
    </Group>
  );
}
export const PairSettings = () => <Bond />;
export function GardenSettings() {
  const state = useStore();
  const { past } = gardenOf(state, Date.now());
  const own = state.pair.stage !== 'bagli';
  return (
    <>
      {own ? (
        <Group title="Vazon">
          {past.length ? <Vase list={past} /> : null}
          <Text style={s.soft}>Biten her iş, alışkanlık, odak turu ve dolan su hedefi bir damla. Ay bitince çiçeğin buraya geçer.</Text>
        </Group>
      ) : null}
      <Bond quiet />
    </>
  );
}
export function WalkSettings() {
  const state = useStore();
  const { stage, with: who } = state.pair;
  return (
    <>
      <Group>
        <CountSwitch />
        {stage === 'bagli' && who ? <WalkSwitch state={state} who={who} now={Date.now()} /> : null}
      </Group>
      <Bond quiet />
    </>
  );
}
export const MeetSettings = () => (
  <>
    <Days />
    <Bond quiet />
  </>
);
export function ListSettings() {
  const state = useStore();
  return (
    <>
      {state.pair.stage === 'bagli' ? null : (
        <Group title="Listem">
          <OwnList state={state} />
        </Group>
      )}
      <Bond quiet />
    </>
  );
}
