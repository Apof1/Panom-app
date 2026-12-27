import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { GROUPS, SETS, find, fold, rowsOf, type Group, type Item, type Size } from '@/core/catalog';
import { keepDrafts } from '@/core/yarim';
import { SlowCard } from '@/ui/form';
import { C, Card, Icon, Pill, RoundButton, Screen, paint, s, useLook, useRoom, type IconName } from '@/ui/kit';
import { Press, Tap, usePage, useVisible } from '@/ui/motion';
import { usePlaced } from '@/ui/preview';
import { Home, Pair, Sample, Stand, homeWide, useSamples } from '@/ui/vitrin';

/** Vitrin: takımlar ve raflar. Aranınca ya da boyut seçilince bulunanların satırları */
type Row = 'sets' | Group | Item[];
/** Bu kadar bakılmayan sayfa yine raflarla açılır */
const AWAY = 10 * 60000;
type Placed = Record<string, number>;

const SIZES: { id: Size; name: string; icon: IconName }[] = [
  { id: 'all', name: 'Bütün boyutlar', icon: 'shape-outline' },
  { id: 'small', name: 'Küçük', icon: 'square-rounded-outline' },
  { id: 'wide', name: 'Geniş', icon: 'rectangle-outline' },
];

/** Widget'ın biçimini çizen üç düğme */
const Sizes = ({ value, onChange }: { value: Size; onChange: (v: Size) => void }) => (
  <View accessibilityRole="radiogroup" renderToHardwareTextureAndroid style={{ flexDirection: 'row', height: 48, padding: 4, borderRadius: 24, backgroundImage: C.glass, boxShadow: C.edge }}>
    {SIZES.map(o => {
      const on = o.id === value;
      return (
        <Tap key={o.id} onPress={() => onChange(o.id)} hitSlop={{ top: 4, bottom: 4 }} accessibilityRole="radio" accessibilityLabel={o.name} accessibilityState={{ checked: on }} style={[{ width: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, on && { backgroundImage: C.water, boxShadow: C.shine }]}>
          <Icon name={o.icon} size={22} color={on ? C.ink : C.soft} />
        </Tap>
      );
    })}
  </View>
);

/** Rafın adı kadar yer tutan kapısı */
const Door = ({ icon, text, to, strong }: { icon: IconName; text: string; to: string; strong?: boolean }) => (
  <Press onPress={() => router.push(to)} accessibilityRole="button" accessibilityLabel={`${text}, hepsini aç`} renderToHardwareTextureAndroid style={[s.pill, { paddingHorizontal: 14 }, paint(strong)]}>
    <Icon name={icon} size={18} color={strong ? C.onAccent : C.ink} />
    <Text style={[s.pillText, { color: strong ? C.onAccent : C.ink }]}>{text}</Text>
  </Press>
);

const across = { marginHorizontal: -16, flexGrow: 0 };

/** Hazır takım: küçük bir ana ekran */
function SetCard({ set, k, placed }: { set: (typeof SETS)[number]; k: number; placed: Placed }) {
  const [samples, setSample] = useSamples();
  const have = set.items.filter(x => placed[x.name]).length;
  return (
    <Press onPress={() => router.push(`/takim/${set.id}`)} accessibilityRole="button" accessibilityLabel={`${set.name} takımı, ${set.items.length} widget, ${have} tanesi ana ekranında${samples.length ? ', örnekli' : ''}`} style={{ gap: 10 }}>
      <Home items={set.items} k={k} onSample={setSample} />
      <View style={{ paddingLeft: 6 }}>
        <Text style={[s.strong, { fontSize: 18 }]}>{set.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={s.soft}>{have ? `${have}/${set.items.length} ana ekranında` : `${set.items.length} widget`}</Text>
          {samples.length ? <Sample /> : null}
        </View>
      </View>
    </Press>
  );
}
const Sets = memo(({ placed }: { placed: Placed }) => {
  useLook();
  // İki maket sığar, üçüncünün kenarı görünür: yana kaydığı belli olsun
  const k = Math.min(0.5, (useWindowDimensions().width - 16 - 2 * 14 - 26) / 2 / homeWide(1));
  return (
    <View style={{ gap: 12, marginTop: 6 }}>
      <Text style={[s.h2, { fontSize: 24, marginLeft: 4 }]} accessibilityRole="header">
        Hazır takımlar
      </Text>
      <FlatList
        horizontal
        data={SETS}
        keyExtractor={x => x.id}
        renderItem={({ item }) => <SetCard set={item} k={k} placed={placed} />}
        initialNumToRender={2}
        maxToRenderPerBatch={1}
        windowSize={3}
        getItemLayout={(_, i) => ({ length: homeWide(k) + 14, offset: (homeWide(k) + 14) * i, index: i })}
        showsHorizontalScrollIndicator={false}
        style={across}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
      />
    </View>
  );
});

/** Bir raf: adı bir bakışta, widget'ları yana kayar. Adına dokununca hepsi gerçek boyutunda açılır */
const Shelf = memo(({ group, placed }: { group: Group; placed: Placed }) => {
  useLook();
  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      <Press onPress={() => router.push(`/raf/${group.id}`)} accessibilityRole="button" accessibilityLabel={`${group.name}, ${group.items.length} widget, hepsini aç`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
        <View renderToHardwareTextureAndroid style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundImage: C.water, boxShadow: C.shine }}>
          <Icon name={group.icon} size={22} />
        </View>
        <Text style={[s.h2, { flex: 1, fontSize: 24 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} accessibilityRole="header">
          {group.name}
        </Text>
        <Text style={s.soft}>{group.items.length}</Text>
        <Icon name="chevron-right" color={C.soft} />
      </Press>
      <FlatList
        horizontal
        data={group.items}
        keyExtractor={x => x.name}
        renderItem={({ item }) => <Stand item={item} on={!!placed[item.name]} />}
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={3}
        showsHorizontalScrollIndicator={false}
        style={across}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
      />
    </View>
  );
});

export default function Widgets() {
  usePage();
  const [text, setText] = useState('');
  const [size, setSize] = useState<Size>('all');
  const placed = usePlaced();
  const room = useRoom();
  const searching = !!fold(text) || size !== 'all';
  /** Boy simgeleri yalnız ararken durur */
  const [typing, setTyping] = useState(false);
  const rows = useMemo<Row[]>(() => (searching ? rowsOf(find(text, size)) : ['sets', ...GROUPS]), [searching, text, size]);
  const have = Object.keys(placed).length;
  const clear = () => {
    setText('');
    setSize('all');
  };
  // Sekme hiç sökülmez: yarım kalan arama günlerce dururdu
  const seen = useVisible();
  const left = useRef(0);
  useEffect(() => {
    if (!seen) left.current = Date.now();
    else if (left.current && Date.now() - left.current > AWAY) clear();
  }, [seen]);
  return (
    <Screen title="Widget’lar" right={<RoundButton icon="palette-outline" label="Tema ayarları" onPress={() => router.push('/tema')} />}>
      <FlatList
        data={rows}
        keyExtractor={x => (x === 'sets' ? x : 'id' in x ? x.id : x[0].name)}
        renderItem={({ item }) => (item === 'sets' ? <Sets placed={placed} /> : 'id' in item ? <Shelf group={item} placed={placed} /> : <Pair row={item} placed={placed} />)}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View renderToHardwareTextureAndroid style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 24, paddingLeft: 16, paddingRight: 4, backgroundColor: C.card, boxShadow: C.edge }}>
                <Icon name="magnify" size={20} color={C.soft} />
                <TextInput value={text} onChangeText={setText} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} placeholder="Widget ara" placeholderTextColor={C.hint} selectionColor={C.accent} returnKeyType="search" autoCorrect={false} maxLength={40} accessibilityLabel="Widget ara" style={[s.body, { flex: 1, minWidth: 0, height: 48, padding: 0 }]} />
                {text ? (
                  <Tap onPress={() => setText('')} hitSlop={4} accessibilityRole="button" accessibilityLabel="Aramayı sil" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="close-circle" size={20} color={C.soft} />
                  </Tap>
                ) : null}
              </View>
              {typing || searching ? <Sizes value={size} onChange={setSize} /> : null}
            </View>
            {searching ? null : (
              <FlatList
                horizontal
                data={GROUPS}
                keyExtractor={x => x.id}
                renderItem={({ item }) => <Door icon={item.icon} text={item.name} to={`/raf/${item.id}`} />}
                ListHeaderComponent={have ? <Door icon="home-outline" text={`Ana ekranında ${have}`} to="/raf/ana" strong /> : undefined}
                ListHeaderComponentStyle={{ marginRight: have ? 8 : 0 }}
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                style={across}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', gap: 14, paddingVertical: 56 }}>
            <Icon name="magnify-close" size={44} color={C.accent} />
            <Text style={[s.body, { color: C.soft, textAlign: 'center' }]} accessibilityLiveRegion="polite">
              {size === 'all' ? `“${text.trim()}” diye bir widget yok` : `“${text.trim()}” bu boyutta yok`}
            </Text>
            <Pill key={size} text={size === 'all' ? 'Aramayı sil' : 'Bütün boyutlarda ara'} onPress={size === 'all' ? clear : () => setSize('all')} />
          </View>
        }
        ListFooterComponent={
          searching ? undefined : (
            <View style={{ gap: 12, marginTop: 22 }}>
              <SlowCard />
              <UpdateCard />
            </View>
          )
        }
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[s.list, { gap: 12, paddingBottom: room }]}
      />
    </Screen>
  );
}

function UpdateCard() {
  const { isUpdatePending } = Updates.useUpdates();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const check = async () => {
    setBusy(true);
    setStatus('Bakılıyor…');
    try {
      const found = await Updates.checkForUpdateAsync();
      if (!found.isAvailable) setStatus('En güncel sürümdesin');
      else {
        setStatus('İndiriliyor…');
        await Updates.fetchUpdateAsync();
        setStatus('Hazır');
      }
    } catch {
      setStatus('Güncellemeye bakılamadı. İnternetine bakıp tekrar dene.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 12 }}>
      {status ? <Text style={s.soft}>{status}</Text> : null}
      {isUpdatePending ? (
        <Pill key="uygula" text="Yeniden başlat ve uygula" icon="restart" strong onPress={() => { keepDrafts(); Updates.reloadAsync(); }} />
      ) : (
        <Pill text="Güncelleme var mı?" icon="cloud-download-outline" disabled={busy || !Updates.isEnabled} onPress={check} />
      )}
    </Card>
  );
}
