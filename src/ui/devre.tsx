import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import Panom from '../../modules/panom-yerel';
import { MOST_DEVICES, WHY, addDevice, addressOf, meet, setLamp, setTasks, sinceOf, tell } from '@/core/devre';
import { SCREEN_SKETCH, SKETCH } from '@/core/devre-kod';
import { faceSvg, shownOn } from '@/core/ekran';
import { whenOf } from '@/core/ikimiz';
import { dropDevice, useStore, type Device } from '@/core/store';
import { askCards, change } from '@/core/widgets';
import { Group, Line, Toggle, useKeep } from './form';
import { C, Pill, s } from './kit';
import { useNow } from './plan';
import { Svg } from './svg';

/** Kartın ekranında şu an duran yüz ve yazı */
function OnDesk({ d }: { d: Device }) {
  const state = useStore();
  const { kind } = state.pet;
  const { title, time, open, sad, dark, part } = shownOn(state, d, useNow(useIsFocused()));
  const xml = useMemo(() => faceSvg(kind, { open, sad, dark, part }), [kind, open, sad, dark, part]);
  const says = time.replace('  ', ' · ');
  return (
    <>
      <Line left={<Svg xml={xml} width={84} height={84} />} title={title || says} detail={title && says} />
      <Toggle title="Saatli işlerim de ekranda dursun" detail="Adları ev ağından şifresiz geçer." value={!!d.tasks} onChange={on => change(setTasks(d.id, on), []).then(askCards).catch(() => undefined)} />
    </>
  );
}
const CODES = [['Kodu kopyala', SKETCH], ['Ekranlısını kopyala', SCREEN_SKETCH]];

/** Devre widget'ının ayarı: evdeki kartlar ve karta yüklenecek kod. stamp: sayfaya her dönüşte kartlar bir kez sorulur */
export function Cards({ stamp }: { stamp: number }) {
  const { devices, pair } = useStore();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  useKeep(typed.trim() && 'Yazdığın');
  useEffect(() => {
    askCards().catch(() => undefined);
  }, [stamp]);
  const add = async () => {
    const at = addressOf(typed);
    if (!at) return setError('Adresi böyle yaz: kart.local ya da 192.168.1.40');
    setError('');
    setBusy(true);
    const found = await meet(at);
    setBusy(false);
    if ('why' in found) return setError(WHY[found.why]);
    await change(addDevice(at, found), ['DevreWidget']);
    setTyped('');
    // Ekranı günü beklemesin
    if (found.said.screen) askCards().catch(() => undefined);
  };
  const now = Date.now();
  return (
    <>
      {devices.map(d => (
        <Group key={d.id} title={d.said.name}>
          <Line title={`${d.said.value} ${d.said.unit}`.trim()} detail={d.trouble ? `${sinceOf(d.got, now)}. ${WHY[d.trouble]}` : `${whenOf(d.got, now)} · ${d.at}`} name={d.said.name} onDrop={() => change(dropDevice(d.id), ['DevreWidget'])} />
          {d.said.screen ? <OnDesk d={d} /> : null}
          {pair.stage === 'bagli' ? (
            <Toggle
              title="Arkadaşın bir şey gönderince yansın"
              detail="Karta yalnız ne geldiği söylenir: kalp, not, şarkı. Açınca bir kez denenir."
              value={!!d.lamp}
              onChange={on => {
                change(setLamp(d.id, on), []);
                if (on) tell(d, 'kalp').catch(() => undefined);
              }}
            />
          ) : null}
        </Group>
      ))}
      {devices.length < MOST_DEVICES ? (
        <Group title="Kart ekle">
          <TextInput value={typed} onChangeText={setTyped} onSubmitEditing={add} editable={!busy} maxLength={60} autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="done" placeholder="kart.local ya da 192.168.1.40" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Kartın adresi" style={s.field} />
          {error ? <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text> : null}
          <Pill text={busy ? 'Soruluyor…' : 'Dene'} icon="lan-connect" strong disabled={busy || !typed.trim()} onPress={add} />
        </Group>
      ) : null}
      <Group title="Kartın kodu">
        <Text style={s.soft}>Arduino’da aç, Wi-Fi adını ve şifreni içine yaz, ESP32’ye yükle; adresi kart.local olur. WLED lambası kod istemez. Ekranlısı, karta bağlı küçük bir ekranda petinin yüzünü de gösterir.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CODES.map(([name, code]) => (
            <Pill
              key={name}
              text={copied === name ? 'Kopyalandı' : name}
              icon={copied === name ? 'check' : 'content-copy'}
              disabled={!Panom?.copy}
              onPress={() => {
                Panom?.copy?.(code);
                setCopied(name);
              }}
            />
          ))}
        </View>
      </Group>
    </>
  );
}
