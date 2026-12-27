import { useEffect, useState, type RefObject } from 'react';
import { BackHandler, Text, TextInput, View } from 'react-native';

import { SLICES } from '@/core/panels';
import { dropWheel, pickWheel, saveWheel, useStore, type Wheel } from '@/core/store';
import { change } from '@/core/widgets';
import { askLoss, useKeep } from './form';
import { C, Pill, RoundButton, paint, s } from './kit';
import { Press, Tap } from './motion';

const MOST = 12;

/** Karar çarkının soruları: widget'taki kalemden ve ayarlardan açılır. Soruya dokununca çark hemen ona geçer. held: kaydedilmemiş yazının adı, widget'tan açılan kutu bilir; kutu kapanınca ana ekrana dönülür */
export function WheelEditor({ onDone, held }: { onDone?: () => void; held?: RefObject<string> }) {
  const { wheel, wheels } = useStore();
  /** Düzenlenen sorunun kayıtlı adı; yeni soruda null */
  const [old, setOld] = useState<string | null>(wheel.title);
  const [title, setTitle] = useState(wheel.title);
  const [options, setOptions] = useState(wheel.options);
  const [more, setMore] = useState('');
  const [error, setError] = useState('');
  const show = (w: Wheel | null) => {
    setOld(w?.title ?? null);
    setTitle(w?.title ?? '');
    setOptions(w?.options ?? []);
    setMore('');
    setError('');
  };
  const add = () => {
    if (more.trim() && options.length < MOST) setOptions([...options, more.trim()]);
    setMore('');
  };
  // Yazılıp artıya basılmamış seçenek de sayılır
  const all = more.trim() && options.length < MOST ? [...options, more.trim()] : options;
  const name = title.trim();
  const saved = wheels.find(w => w.title === old);
  const same = !!saved && name === saved.title && all.join('\n') === saved.options.join('\n');
  const lost = same || !(name || all.length) ? '' : saved ? 'Değişiklikler' : 'Yazdığın';
  const free = useKeep(lost, held && (() => BackHandler.exitApp()));
  useEffect(() => {
    if (held) held.current = lost;
  }, [lost]);
  const leave = (go: () => void) => (lost ? askLoss(lost, go) : go());
  const save = async () => {
    if (!same) {
      if (!name) return setError('Soruyu yaz.');
      if (all.length < 2) return setError('En az iki seçenek yaz.');
      if (name !== old && wheels.some(w => w.title === name)) return setError('Bu soru zaten var, yukarıdan seçebilirsin.');
      await change(saveWheel(old, { title: name, options: all }), ['CarkWidget']);
      show({ title: name, options: all });
    }
    if (!onDone) return;
    free();
    onDone();
  };
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
        {wheels.map(w => {
          const on = w.title === old;
          return (
            <Press
              key={w.title}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[s.pill, paint(on)]}
              onPress={() =>
                leave(() => {
                  show(w);
                  if (w.title !== wheel.title) change(pickWheel(w), ['CarkWidget']);
                })
              }
            >
              <Text style={[s.pillText, { color: on ? C.onAccent : C.ink }]}>{w.title}</Text>
            </Press>
          );
        })}
        <Pill text="Yeni soru" icon="plus" strong={old == null} onPress={() => leave(() => show(null))} />
      </View>
      <TextInput value={title} onChangeText={setTitle} maxLength={24} placeholder="Soru: Ne yesem?" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Soru" style={[s.field, { fontSize: 18, minHeight: 52 }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o, i) => (
          <Press key={i + o} accessibilityRole="button" accessibilityLabel={`${o} seçeneğini sil`} style={[s.pill, { backgroundColor: C.card, paddingHorizontal: 14 }]} onPress={() => setOptions(options.filter((_, j) => j !== i))}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SLICES[i % SLICES.length] }} />
            <Text style={[s.pillText, { color: C.ink }]}>{o}</Text>
            <Text style={[s.pillText, { color: C.hint }]}>✕</Text>
          </Press>
        ))}
      </View>
      {options.length < MOST ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <TextInput value={more} onChangeText={setMore} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" maxLength={20} placeholder="Seçenek ekle" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Yeni seçenek" style={[s.field, { flex: 1 }]} />
          <RoundButton icon="plus" label="Seçeneği ekle" size={46} onPress={add} />
        </View>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
        {saved && wheels.length > 1 ? (
          <Tap
            accessibilityRole="button"
            hitSlop={8}
            style={{ marginRight: 'auto', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
            onPress={async () => {
              const next = await change(dropWheel(saved.title), ['CarkWidget']);
              show(next.wheel);
            }}>
            <Text style={[s.strong, { color: C.late }]}>Soruyu sil</Text>
          </Tap>
        ) : null}
        {onDone || !same ? <Pill text={same ? 'Tamam' : 'Kaydet'} icon="check" strong onPress={save} /> : null}
      </View>
    </>
  );
}
