import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAGES, RARE, craftOf, slotOf } from '@/core/hangar';
import { dayName } from '@/core/plan';
import { dayKey, useLoaded, type State } from '@/core/store';
import { airlineOf } from '@/core/ucaklar';
import { TOWARD, clockOf, eighth } from '@/core/weather';
import { Sticker } from '@/ui/hangar';
import { C, Card, Empty, RoundButton, Screen, s } from '@/ui/kit';
import { Rise, Tap, usePage, useSettled } from '@/ui/motion';

type Caught = State['hangar'][number];
/** En büyüğü (A380) satırın üçte birinden biraz fazlasını kaplar, gerisi aynı ölçektedir */
const scaleOf = (width: number) => Math.min(1.8, (width - 68) / 212);
/** Elle yapıştırılmış gibi: her birinin eğikliği kendine göre, hep aynı */
const leanOf = (code: string) => (([...code].reduce((sum, c) => sum * 7 + c.charCodeAt(0), 3) % 15) - 7) * 1.2;

/** Dokunulan çıkartma, altta: ne zaman, nerede ve ne yana giderken görüldüğü; yoksa ne kadar az geçtiği */
function Slip({ code, hit, onClose }: { code: string; hit: Caught | undefined; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const { name, span, long, rare, page } = craftOf(code);
  const airline = hit ? airlineOf(hit.call) : '';
  return (
    <View style={[s.over, { bottom: bottom + 14 }]}>
      <Rise key={code}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, padding: 16, backgroundColor: C.sheet, boxShadow: C.edge }} accessibilityLiveRegion="polite">
          <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }}>
            <Sticker code={code} k={104 / Math.max(span, long)} got={!!hit} slap={!!hit} turn={hit ? 7 : 0} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.h2}>{name}</Text>
            <Text style={[s.strong, { fontSize: 14, color: rare > 2 ? C.sun : C.accent }]}>{page < 0 ? code.replace('?', '') : RARE[rare]}</Text>
            {hit ? (
              <>
                <Text style={[s.soft, { marginTop: 4 }]}>{dayName(dayKey(hit.at), dayKey(Date.now()))} {clockOf(hit.at)}</Text>
                <Text style={s.soft}>{[hit.place, hit.track == null ? '' : `${TOWARD[eighth(hit.track)]} giderken`].filter(Boolean).join(', ')}</Text>
                {airline ? <Text style={s.soft}>{airline}</Text> : null}
              </>
            ) : (
              <Text style={[s.soft, { marginTop: 4 }]}>Daha yakalanmadı</Text>
            )}
          </View>
          <View style={{ alignSelf: 'flex-start' }}>
            <RoundButton icon="close" label="Kapat" size={34} onPress={onClose} />
          </View>
        </View>
      </Rise>
    </View>
  );
}

/** Uçak albümü: yakalanan türler yapışmış, ötekilerin yeri boş durur. Hepsi aynı ölçektedir. tur: bu çıkartma açık gelsin */
export default function Album() {
  const { tur = '' } = useLocalSearchParams<{ tur?: string }>();
  const { hangar } = usePage();
  const loaded = useLoaded();
  const below = useSettled(loaded);
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState(tur);
  const k = scaleOf(width);
  const got = useMemo(() => new Map(hangar.map(x => [slotOf(x.code), x])), [hangar]);
  const strange = [...got.keys()].filter(code => !craftOf(code).code);
  const sheets = [...PAGES.map(({ name, rows }) => ({ name, codes: rows.map(([codes]) => codes.split(' ')[0]) })), ...(strange.length ? [{ name: 'Bilinmeyen', codes: strange }] : [])];
  return (
    <Screen title="Uçak albümü" right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {loaded ? (
        <ScrollView contentContainerStyle={[s.list, { gap: 14, paddingBottom: bottom + (open ? 170 : 24) }]}>
          {got.size ? null : (
            <Card>
              <Empty icon="radar" title="İlk çıkartma gökte" line="Kadranda bir uçağa dokun, yapışsın." pill="Göğe bak" pillIcon="weather-partly-cloudy" onPress={() => router.dismissTo('/hava')} />
            </Card>
          )}
          {/* Ekrana sığmayan sayfalar açılışı bekletmez */}
          {(below ? sheets : sheets.slice(0, 2)).map(({ name, codes }) => (
            <Card key={name} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Text style={s.strong} accessibilityRole="header">{name}</Text>
                <Text style={s.soft}>{codes.filter(code => got.has(code)).length} / {codes.length}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 4, rowGap: 6 }}>
                {codes.map(code => (
                  <Tap key={code} onPress={() => setOpen(x => (x === code ? '' : code))} accessibilityRole="button" accessibilityLabel={`${craftOf(code).name}${got.has(code) ? '' : ', daha yakalanmadı'}`} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Sticker code={code} k={k} got={got.has(code)} turn={got.has(code) ? leanOf(code) : 0} />
                  </Tap>
                ))}
              </View>
            </Card>
          ))}
        </ScrollView>
      ) : null}
      {open ? <Slip code={open} hit={got.get(open)} onClose={() => setOpen('')} /> : null}
    </Screen>
  );
}
