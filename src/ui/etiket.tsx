import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { SIGNS, TAG, addWant, priceOf, readWant } from '@/core/etiket';
import { addSpend, money, tl } from '@/core/harcama';
import { dropWant, useStore, type State, type Want } from '@/core/store';
import { change } from '@/core/widgets';
import { Group, Line, useKeep } from './form';
import { C, Drop, Pill, RoundButton, s } from './kit';
import { ask } from './sor';

const put = (fn: (s: State) => State) => change(fn, ['KurWidget']);

/** Kurlar'ın “Etiket” görünümünün ayarı: istediğini yazıp asar, alınca indirir */
export function Tags() {
  const { wants, rates, skins } = useStore();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useKeep(text.trim() && 'Yazdığın');
  if (skins.KurWidget?.look !== TAG) return null;
  const got = readWant(text);
  const today = got.name && got.price ? priceOf(got, rates) : 0;
  // Sonundaki sayının parası yazılmamışsa tek dokunuşla seçilir
  const asks = !got.price && /\d$/.test(text.trim());
  const write = (v: string) => {
    setText(v);
    setError('');
  };
  const hang = () => {
    if (!text.trim()) return;
    if (!got.price) return setError(asks ? 'Hangi parayla, birini seç' : 'Fiyatını da yaz, örneğin Motor 46 $');
    if (!got.name) return setError('Adını da yaz, örneğin Motor 46 $');
    write('');
    put(addWant(got));
  };
  const bought = async (w: Want) => {
    const sum = priceOf(w, rates);
    await put(dropWant(w.id));
    if (sum && (await ask({ title: 'Harcamaya da yazılsın mı?', line: `${w.name}, ${tl(sum)}`, yes: 'Yaz' })))
      // Yazılınca alış kesinleşir: etiketi geri getiren düğme kalkar, yoksa harcaması kalırdı
      change(x => ({ ...addSpend(sum, 'diger', w.name)(x), undo: x.undo?.list === 'wants' ? x.undo.before : x.undo }), ['HarcamaWidget']);
  };
  return (
    <Group title="Etiketlerin">
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TextInput value={text} onChangeText={write} onSubmitEditing={hang} submitBehavior="submit" returnKeyType="done" maxLength={60} editable={wants.length < 20} placeholder="Motor 46 $" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Almak istediğin ve fiyatı" style={[s.field, { flex: 1 }]} />
        {text.trim() ? <RoundButton icon="plus" label="Etiketi as" strong size={46} onPress={hang} /> : null}
      </View>
      {asks ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['usd', 'eur', 'tl'] as const).map(unit => (
            <Pill key={unit} text={SIGNS[unit]} onPress={() => write(`${text.trim()} ${SIGNS[unit]}`)} />
          ))}
        </View>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : today ? <Text style={[s.soft, { color: C.accent, paddingHorizontal: 14 }]}>{`${got.name}, bugün ${tl(today)}`}</Text> : null}
      {wants.map(w => (
        <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ flex: 1, marginRight: 6 }}>
            <Line title={w.name} detail={w.unit === 'tl' || !priceOf(w, rates) ? `${money(w.price)} ${SIGNS[w.unit]}` : `${money(w.price)} ${SIGNS[w.unit]}, bugün ${tl(priceOf(w, rates))}`} />
          </View>
          <Pill text="Aldım" onPress={() => bought(w)} />
          <Drop label={w.name} onPress={() => put(dropWant(w.id))} />
        </View>
      ))}
    </Group>
  );
}
