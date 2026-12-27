import Constants from 'expo-constants';
import { createdAt } from 'expo-updates';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, Text } from 'react-native';

import Panom, { type Calendar } from '../../modules/panom-yerel';
import { DAILY_KINDS, DAILY_NAMES } from '@/core/daily';
import { showDaily, undoAll, useLoaded, useStore, within, type State } from '@/core/store';
import { mayWrite } from '@/core/takvim';
import { MONTHS, clockOf } from '@/core/weather';
import { change } from '@/core/widgets';
import { Choice, Group, Toggle, useNotify } from '@/ui/form';
import { C, Pill, RoundButton, Screen, lostText, s } from '@/ui/kit';
import { ask } from '@/ui/sor';
import { NewVersion } from '@/ui/surum';

/** Xiaomi kendi takvimlerine ad yerine kaynak adı yazıyor, üç tane birden */
const nameless = (c: Calendar) => c.name.startsWith('calendar_displayname');

/** Tarihli işlerin telefonun takvimine de yazılması */
function PhoneCalendar() {
  const { calendar } = useStore();
  const [list, setList] = useState<Calendar[] | null>(null);
  useEffect(() => {
    Panom?.calendars?.().then(setList, () => undefined);
  }, [calendar]);
  const home = list?.find(c => c.id === calendar.id) ?? list?.[0];
  // Adsızlardan yalnızca seçili olan, yoksa ilki görünür
  const own = list?.filter(nameless) ?? [];
  const shown = list?.filter(c => !nameless(c) || c === (own.find(x => x === home) ?? own[0])) ?? [];
  const put = (part: Partial<State['calendar']>) => change(s => ({ ...s, calendar: { ...s.calendar, ...part } }), []);
  const turn = async (on: boolean) => {
    if (on && !(await mayWrite(true))) return void ask({ title: 'Takvim izni yok', line: 'İzinler bölümünden Takvim’i aç, sonra buradan yeniden dene.', yes: 'Ayarları aç' }).then(ok => void (ok && Linking.openSettings()));
    await put({ on });
  };
  return (
    <Group title="Telefonun takvimi">
      <Toggle title="İşleri takvime de yaz" detail="Kapatınca oradan da kalkar." value={calendar.on} onChange={turn} />
      {calendar.on && home && shown.length > 1 ? (
        <Choice
          options={shown.map(c => ({ id: c.id, name: nameless(c) ? 'Telefonda' : c.name || c.account }))}
          value={home.id}
          onChange={async id => {
            // Kayıtlar eski takvimden silinir, yenisine baştan yazılır
            await put({ on: false });
            await put({ on: true, id });
          }}
        />
      ) : null}
    </Group>
  );
}

export default function AppSettings() {
  const state = useStore();
  const { daily, leaf, letter, meteors, pet, planes, skies, snow } = state;
  const loaded = useLoaded();
  const [allowed, ask] = useNotify(0);
  return (
    <Screen title="Ayarlar" right={<RoundButton icon="close" label="Kapat" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {loaded ? (
        <ScrollView contentContainerStyle={[s.list, { gap: 14 }]}>
          <NewVersion state={state} now={Date.now()} />
          <Pill text="Yenilikler" icon="creation" onPress={() => router.push('/yenilikler')} />
          {state.undo && !state.undo.moved && within(state.undo.when, 24 * 3600000, Date.now()) ? (
            <Group title="Son silinen">
              <Text style={s.body}>{lostText(state.undo)}</Text>
              <Pill text="Geri getir" icon="undo-variant" onPress={() => change(undoAll)} />
            </Group>
          ) : null}
          <Group title="Bugün">
            <Toggle title="Şeritte her günün havası" value={skies} onChange={on => change(x => ({ ...x, skies: on }), [])} />
            <Toggle title="Sabah takvim yaprağı" value={leaf.on} onChange={on => change(x => ({ ...x, leaf: { ...x.leaf, on } }), [])} />
          </Group>
          <Group title="Günün önerileri">
            {DAILY_KINDS.map(kind => (
              <Toggle key={kind} title={DAILY_NAMES[kind].over} value={!daily.off.includes(kind)} onChange={on => change(showDaily(kind, on), ['GununWidget'])} />
            ))}
          </Group>
          <PhoneCalendar />
          <Group title="Haftanın mektubu">
            <Toggle title={`${pet.name} pazar akşamı yazsın`} detail="Pazar 19.00’da gelir." value={letter.on} onChange={on => change(x => ({ ...x, letter: { ...x.letter, on } }), ['PetWidget'])} />
          </Group>
          <Group title="Üstünden geçen uçaklar">
            <Toggle title="Hava sayfasında göster" detail="Yaklaşık yerin uçak servisine sorulur." value={planes} onChange={on => change(x => ({ ...x, planes: on }), [])} />
            {/* adsb.fi'nin kullanım koşulu: adı ve ana sayfasına bağlantı */}
            {planes ? <Text style={[s.soft, { color: C.accent }]} accessibilityRole="link" onPress={() => Linking.openURL('https://adsb.fi').catch(() => undefined)}>Uçaklar adsb.fi’den</Text> : null}
          </Group>
          <Group title="Gökten haber">
            <Toggle title="İlk kar" detail="Önceki akşam ya da başlarken." value={snow.on} onChange={async on => change(x => ({ ...x, snow: { ...x.snow, on } }), []).then(() => (on && !allowed ? ask() : undefined))} />
            <Toggle title="Göktaşı geceleri" detail="Gök açıksa akşamdan haber verir." value={meteors} onChange={async on => change(x => ({ ...x, meteors: on }), []).then(() => (on && !allowed ? ask() : undefined))} />
          </Group>
          <Group title="Görünüm">
            <Pill text="Tema ayarları" icon="palette-outline" onPress={() => router.push('/tema')} />
          </Group>
          <Text style={[s.soft, { textAlign: 'center' }]}>Panom {Constants.expoConfig?.android?.version} {Constants.expoConfig?.version}{createdAt ? `, ${createdAt.getDate()} ${MONTHS[createdAt.getMonth()]} ${clockOf(createdAt.getTime())}` : ''}</Text>
        </ScrollView>
      ) : null}
    </Screen>
  );
}
