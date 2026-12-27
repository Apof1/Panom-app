import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { dayKey, type State } from '@/core/store';
import { offered } from '@/core/surum';
import { change } from '@/core/widgets';
import { Bright, C, Card, Icon, Pill, paint, s, type IconName } from './kit';
import { Press } from './motion';
import { Sheet } from './sor';

type Offer = NonNullable<ReturnType<typeof offered>>;
/** Yeni sürümün sözü ve düğmeleri. onLater: "Sonra" düğmesi de dursun */
const Body = ({ r, onLater }: { r: Offer; onLater?: () => void }) => (
  <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name="cellphone-arrow-down" size={26} color={C.sun} />
      <Text style={[s.h2, { flex: 1 }]} accessibilityRole="header">{r.name} hazır</Text>
    </View>
    <Text style={s.body}>Üstüne kur, silme: notların gider.</Text>
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
      {onLater ? <Pill text="Sonra" onPress={onLater} /> : null}
      <Pill text="İndir" icon="download" strong onPress={() => Linking.openURL(r.url).catch(() => undefined)} />
    </View>
  </>
);
/** Yeni APK çıktıysa Ayarlar'da hep duran kart */
export function NewVersion({ state, now }: { state: State; now: number }) {
  const r = offered(state, Constants.expoConfig?.version, now);
  return r ? (
    <Card style={{ gap: 12 }}>
      <Body r={r} />
    </Card>
  ) : null;
}
/** Bugün'ün göğünde seyrek çıkanların hepsi bu cam düğmedir: mektup, masa saati, yeni sürüm, yenilikler. Altı koyudur: öğlen ardından bulut geçince de okunur */
export const Chip = ({ icon, text, label, onPress }: { icon: IconName; text: string; label: string; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={{ top: 4, bottom: 12, left: 3, right: 3 }} renderToHardwareTextureAndroid style={{ height: 32, borderRadius: 16, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: `${C.low}66`, ...paint() }}>
    <Icon name={icon} size={15} color={C.ink} />
    <Bright style={[s.pillText, { fontSize: 13, color: C.ink }]} maxFontSizeMultiplier={1.15}>{text}</Bright>
  </Press>
);
/** Göğün tepesinde söylenecek yeni sürüm. "Sonra" denince yarına kadar susar */
export const newVersion = (state: State, now: number) => (state.release.later === dayKey(now) ? null : offered(state, Constants.expoConfig?.version, now));
/** Dokununca Ayarlar'daki söz alttan açılır */
export function VersionChip({ state, now }: { state: State; now: number }) {
  const [open, setOpen] = useState(false);
  const r = newVersion(state, now);
  if (!r) return null;
  const later = () => {
    setOpen(false);
    change(x => ({ ...x, release: { ...x.release, later: dayKey(now) } }), []);
  };
  return (
    <>
      <Chip icon="arrow-down" text={r.name} label={`${r.name} hazır, yeni sürüm`} onPress={() => setOpen(true)} />
      {open ? (
        <Sheet label={`${r.name} hazır`} onClose={() => setOpen(false)}>
          <Body r={r} onLater={later} />
        </Sheet>
      ) : null}
    </>
  );
}
