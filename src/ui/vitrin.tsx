import { router } from 'expo-router';
import { memo, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { LOOKS, SETS, isWide, rowsOf, type Item } from '@/core/catalog';
import { setSkin, usePick } from '@/core/store';
import { change } from '@/core/widgets';
import { C, Icon, Pill, RoundButton, s, useLook } from './kit';
import { Press, useSettled } from './motion';
import { Mini, pinHelp, Preview, pin, useSample } from './preview';

export const add = async (name: string) => {
  if (!(await pin(name))) pinHelp();
};

/** Örnek ilk kareden sonra çizilir: liste açılırken ve kayarken onlarca çizimi beklemez */
function Soon({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return useSettled() ? children : <View style={{ width: w, height: h, borderRadius: 24, backgroundColor: C.card }} />;
}

/** Adın başında: bu widget ana ekranında */
const Placed = () => (
  <>
    <Icon name="check-circle" size={15} color={C.accent} />{' '}
  </>
);

/** Adın altında: gördüğün senin kaydın değil, daha boş */
export const Sample = () => (
  <View style={{ alignSelf: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: C.line, paddingHorizontal: 7 }}>
    <Text style={[s.soft, { fontSize: 12, lineHeight: 17 }]}>Örnek</Text>
  </View>
);

/** Raftaki küçük örnek */
export const SHELF = 0.7;
/** Rafta duran widget: hepsi aynı tabana basar. Dokununca ayarları açılır, eklemek oradan ya da rafın kendi sayfasından */
export const Stand = memo(({ item, on }: { item: Item; on: boolean }) => {
  useLook();
  const [w, h] = [item.w * SHELF, item.h * SHELF];
  const [sample, setSample] = useSample(item.name);
  return (
    <Press onPress={() => router.push(`/ayar/${item.name}`)} accessibilityRole="button" accessibilityLabel={`${item.title}${on ? ', ana ekranında' : ''}${sample ? ', örnek' : ''}, ayarları`} style={{ width: w, gap: 8 }}>
      <View style={{ height: 184 * SHELF, justifyContent: 'flex-end' }}>
        <Soon w={w} h={h}>
          <Mini name={item.name} w={item.w} h={item.h} k={SHELF} shop onSample={setSample} />
        </Soon>
      </View>
      <View style={{ minHeight: 40, gap: 2, paddingHorizontal: 4 }}>
        <Text style={[s.strong, { fontSize: 15, lineHeight: 20 }]} numberOfLines={sample ? 1 : 2}>
          {on ? <Placed /> : null}
          {item.title}
        </Text>
        {sample ? <Sample /> : null}
      </View>
    </Press>
  );
});

/** Gerçek boyutunda widget. Görünümleri varsa yana kaydırınca sırayla gelir; beğenilen "kullan" ile seçilir. own: ana ekrandaki gibi, örneksiz */
export const Tile = memo(({ item, on, own }: { item: Item; on: boolean; own?: boolean }) => {
  useLook();
  const { width } = useWindowDimensions();
  const wide = isWide(item);
  const w = Math.round(wide ? width - 32 : (width - 32 - 12) / 2);
  const h = Math.round(wide ? item.h : (item.h * w) / item.w);
  const looks = LOOKS[item.name] ?? [];
  const saved = usePick(x => x.skins[item.name]?.look ?? 0);
  const [at, setAt] = useState(saved);
  const [sample, setSample] = useSample(own ? undefined : item.name, at);
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const use = () => change(setSkin(item.name, { look: at }), [item.name]);
  // Görünüm ayar sayfasından da değişir
  useEffect(() => {
    setAt(saved);
    strip.current?.scrollTo({ x: saved * w, animated: false });
  }, [saved]);
  return (
    <Press onPress={() => router.push(`/ayar/${item.name}`)} accessibilityRole="button" accessibilityLabel={`${item.title}${on ? ', ana ekranında' : ''}${sample ? ', örnek' : ''}, ayarları`} style={{ flex: 1, gap: 8, paddingBottom: 10 }}>
      <Soon w={w} h={h}>
        {looks.length > 1 ? (
          <ScrollView
            ref={strip}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: saved * w, y: 0 }}
            scrollEventThrottle={64}
            onScroll={e => {
              const i = Math.round(e.nativeEvent.contentOffset.x / w);
              if (i !== at && looks[i]) setAt(i);
            }}
            accessibilityLabel={`${item.title} görünümleri`}
            style={{ width: w, height: h, flexGrow: 0 }}>
            {looks.map((look, i) => (
              // Yalnızca görünen ve iki yanındaki çizilir
              <View key={look} style={{ width: w, height: h }}>
                {Math.abs(i - at) <= 1 ? <Preview name={item.name} width={w} height={h} look={i} shop={!own} onSample={i === at ? setSample : undefined} /> : null}
              </View>
            ))}
          </ScrollView>
        ) : (
          <Preview name={item.name} width={w} height={h} shop={!own} onSample={setSample} />
        )}
      </Soon>
      {looks.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} importantForAccessibility="no-hide-descendants">
          {looks.map((look, i) => (
            <View key={look} style={{ width: i === at ? 14 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? C.ink : C.line }} />
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.strong} numberOfLines={wide ? 1 : 2}>
            {on ? <Placed /> : null}
            {item.title}
          </Text>
          <View style={wide ? { flexDirection: 'row', alignItems: 'center', gap: 8 } : { gap: 2 }}>
            <Text style={[s.soft, { flexShrink: 1 }]} numberOfLines={1} accessibilityLiveRegion="polite">
              {looks[at] ?? item.about}
            </Text>
            {sample ? <Sample /> : null}
          </View>
        </View>
        <RoundButton icon="plus" label={`${item.title} ana ekrana ekle`} size={40} onPress={async () => { if (at !== saved) await use(); await add(item.name); }} />
      </View>
      {at !== saved ? <Pill text={wide ? 'Bu görünümü kullan' : 'Bunu kullan'} icon="check" onPress={use} /> : null}
    </Press>
  );
});

/** Ana ekrandaki dizilişiyle bir satır */
export const Pair = ({ row, placed, own }: { row: Item[]; placed: Record<string, number>; own?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12 }}>
    {row.map(x => (
      <Tile key={x.name} item={x} on={!!placed[x.name]} own={own} />
    ))}
    {!isWide(row[0]) && row.length < 2 ? <View style={{ flex: 1 }} /> : null}
  </View>
);

/** Maketin ölçüleri, ana ekrandaki birimle */
const [WIDE, GAP, EDGE, DOCK] = [339, 16, 14, 64];
const tall = (items: Item[]) => rowsOf(items).reduce((sum, row) => sum + GAP + Math.max(...row.map(x => x.h)), -GAP);
/** Bütün maketler en uzun takımın boyunda */
const TALL = Math.max(...SETS.map(x => tall(x.items)));
export const homeWide = (k: number) => (WIDE + 2 * EDGE) * k;
/** Takımda örnekle görünenler */
export function useSamples() {
  const [names, setNames] = useState<string[]>([]);
  return [names, (name: string, on: boolean) => setNames(old => (old.includes(name) === on ? old : on ? [...old, name] : old.filter(x => x !== name)))] as const;
}

/** Küçük bir ana ekran: takım, kullanıcının kendi verisi ve temasıyla; verisi boş olanı örnekle */
export function Home({ items, k, running, onSample }: { items: Item[]; k: number; running?: boolean; onSample?: (name: string, on: boolean) => void }) {
  const skins = usePick(x => x.skins);
  return (
    <View style={{ width: homeWide(k), height: (TALL + 2 * EDGE + DOCK) * k, padding: EDGE * k, borderRadius: 40 * k, justifyContent: 'space-between', backgroundImage: C.glass, boxShadow: C.edge }} renderToHardwareTextureAndroid={!running} pointerEvents="none">
      <View style={{ gap: GAP * k }}>
        {rowsOf(items).map(row => (
          <View key={row[0].name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {row.map(x => (
              <Soon key={x.name} w={x.w * k} h={x.h * k}>
                <Mini name={x.name} w={x.w} h={x.h} k={k} look={skins[x.name]?.look == null ? x.look : undefined} running={running} shop onSample={onSample && (on => onSample(x.name, on))} />
              </Soon>
            ))}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 * k }}>
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={{ width: 42 * k, height: 42 * k, borderRadius: 14 * k, backgroundColor: C.fill }} />
        ))}
      </View>
    </View>
  );
}
