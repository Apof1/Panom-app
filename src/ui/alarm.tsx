import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { wakeOf } from '@/core/ders';
import type { DayEvent } from '@/core/panels';
import { update, type State } from '@/core/store';
import { later } from '@/core/widgets';
import { clockOf } from '@/core/weather';

import Panom from '../../modules/panom-yerel';
import { C, Card, Icon, Pill, RoundButton, s } from './kit';
import { Press } from './motion';

const keep = (alarm: Partial<State['alarm']>) => update(p => ({ ...p, alarm: { ...p.alarm, ...alarm } }));

/** Yarın sabah ders, sınav ya da iş var, telefonda alarm yok: bir dokunuşla kurulur. soon: bugünün ve yarının dersleri ve takvimi. on: sayfaya bakılıyor */
export function Wake({ state, now, soon, on }: { state: State; now: number; soon: DayEvent[]; on: boolean }) {
  const [next, setNext] = useState(() => Panom?.nextAlarm?.() ?? null);
  const [step, setStep] = useState<'' | 'bekle' | 'kuruldu' | 'yok'>('');
  const look = () => {
    const at = Panom?.nextAlarm?.() ?? null;
    setNext(at);
    if (at && !state.alarm.seen) keep({ seen: true });
    return at;
  };
  useEffect(() => void (on && look()), [now, on]);
  const x = wakeOf(state, now, next, soon);
  const text = step === 'kuruldu' && next ? `${clockOf(next)} alarmı kuruldu` : step === 'yok' ? 'Alarm görünmüyor, saatine bak' : x ? `${x.text}, alarmın yok` : '';
  if (!text) return null;
  const set = (ring: number, name: string) => {
    setStep('bekle');
    Panom?.setAlarm?.(new Date(ring).getHours(), new Date(ring).getMinutes(), name);
    // İstenmesi kurulduğu anlamına gelmez, onu telefon söyler. Söylemiyorsa bu saat alarmını bildirmiyordur: biri görünene dek sorulmaz
    setTimeout(() => {
      const there = Math.abs((look() ?? 0) - ring) < 60000;
      if (!there) keep({ seen: false });
      // Sınavın biletinde alarmın saati yazar
      else later(['AjandaWidget']);
      setStep(there ? 'kuruldu' : 'yok');
      setTimeout(() => setStep(''), 6000);
    }, 1500);
  };
  const shift = (by: number) => {
    const gap = Math.min(240, Math.max(15, state.alarm.gap + by));
    if (wakeOf({ ...state, alarm: { ...state.alarm, gap } }, now, next, soon)) keep({ gap });
  };
  return (
    <Card style={{ paddingVertical: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name={step === 'kuruldu' ? 'alarm-check' : 'alarm-off'} color={step === 'kuruldu' ? C.accent : C.soft} />
        <Text style={[s.body, { flex: 1 }]} accessibilityLiveRegion="polite">{text}</Text>
        {x ? (
          <Press onPress={() => keep({ off: x.day })} hitSlop={8} accessibilityRole="button" accessibilityLabel="Bugünlük gizle" style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={20} color={C.soft} />
          </Press>
        ) : null}
      </View>
      {x?.ring ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundButton icon="minus" label="15 dakika erken" size={40} onPress={() => shift(15)} />
          <Text style={[s.strong, { minWidth: 58, textAlign: 'center' }]}>{clockOf(x.ring)}</Text>
          <RoundButton icon="plus" label="15 dakika geç" size={40} onPress={() => shift(-15)} />
          <View style={{ flex: 1 }} />
          <Pill strong disabled={step === 'bekle'} text="Kur" onPress={() => set(x.ring, x.name)} />
        </View>
      ) : null}
    </Card>
  );
}
