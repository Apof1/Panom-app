import { useEffect, useState, type RefObject } from 'react';
import { BackHandler, Text, TextInput, View } from 'react-native';

import { SPENDS, addSpend, money, spendText, spentIn, sumOf, tl, versusLast } from '@/core/harcama';
import { dayName, readAmount } from '@/core/plan';
import { dayKey, dropSpend, useStore, type SpendKind, type State } from '@/core/store';
import { change } from '@/core/widgets';
import { Choice, Group, Line, useKeep } from './form';
import { C, Pill, s } from './kit';

const put = (fn: (s: State) => State) => change(fn, ['HarcamaWidget']);

/** Elle yazılan harcama. onDone: widget'taki “Yaz”dan açıldı, kaydedince oraya dönülür. held: kaydedilmemiş yazının adı, o kutu bilir. also: sayfanın kaydedilmemiş öteki kutusu, ikisi birlikte bir kez sorulur */
export function SpendForm({ start = 'yemek', onDone, held, also = '' }: { start?: SpendKind; onDone?: () => void; held?: RefObject<string>; also?: string }) {
  const [kind, setKind] = useState(start);
  const [sum, setSum] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const lost = sum.trim() || note.trim() ? 'Yazdığın' : also;
  const free = useKeep(lost, held && (() => BackHandler.exitApp()));
  useEffect(() => {
    if (!held) return;
    held.current = lost;
    return () => void (held.current = '');
  }, [lost]);
  const save = async () => {
    const value = readAmount(sum);
    if (!value) return setError('Tutarı sayıyla yaz, örneğin 120');
    // Kutular beklemeden boşalır: ikinci dokunuş aynı harcamayı yeniden yazmasın
    setSum('');
    setNote('');
    setError('');
    try {
      await put(addSpend(value, kind, note.trim()));
    } catch {
      setSum(sum);
      setNote(note);
      return setError('Kaydedilemedi, tekrar dene.');
    }
    if (!onDone) return;
    free();
    onDone();
  };
  return (
    <>
      <Choice options={SPENDS} value={kind} onChange={setKind} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TextInput autoFocus={!!onDone} value={sum} onChangeText={setSum} onSubmitEditing={save} keyboardType="decimal-pad" maxLength={12} placeholder="Kaç TL?" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Tutar" style={[s.field, { flex: 2, minWidth: 0 }]} />
        <TextInput value={note} onChangeText={setNote} onSubmitEditing={save} returnKeyType="done" maxLength={40} placeholder="Not, istersen" placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel="Not" style={[s.field, { flex: 3, minWidth: 0 }]} />
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Pill text="Ekle" icon="plus" strong disabled={!sum.trim()} onPress={save} />
    </>
  );
}

/** Harcama widget'ının ayarı */
export function Spending() {
  const state = useStore();
  const { quick, limit } = state.spend;
  const list = state.spends;
  const [sums, setSums] = useState(quick.map(money));
  const [most, setMost] = useState(limit ? money(limit) : '');
  const [shown, setShown] = useState(10);
  const now = Date.now();
  const versus = versusLast(state, now);
  const next = { quick: sums.map(v => readAmount(v) ?? 0), limit: most.trim() ? readAmount(most) ?? -1 : 0 };
  const same = JSON.stringify(next) === JSON.stringify({ quick, limit });
  const box = (value: string, onChange: (v: string) => void, label: string, placeholder?: string) => (
    <TextInput key={label} value={value} onChangeText={onChange} keyboardType="decimal-pad" maxLength={12} placeholder={placeholder} placeholderTextColor={C.hint} selectionColor={C.accent} accessibilityLabel={label} style={[s.field, { flex: 1, minWidth: 0, paddingHorizontal: 4, textAlign: 'center' }]} />
  );
  return (
    <>
      <Group title="Harcama ekle">
        <SpendForm also={same ? '' : 'Değişiklikler'} />
      </Group>
      <Group title="Hazır tutarlar">
        <View style={{ flexDirection: 'row', gap: 6 }}>{sums.map((v, i) => box(v, x => setSums(sums.map((y, j) => (j === i ? x : y))), `${i + 1}. hazır tutar`))}</View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={[s.body, { flex: 1 }]}>Aylık sınır</Text>
          {box(most, setMost, 'Aylık sınır', 'Yok')}
        </View>
        {same ? null : <Pill text="Kaydet" icon="check" strong disabled={next.limit < 0 || next.quick.includes(0)} onPress={() => put(x => ({ ...x, spend: { ...x.spend, ...next } }))} />}
      </Group>
      {list.length ? (
        <Group title="Son harcamalar" amount={`Bu ay ${tl(Math.round(sumOf(spentIn(state, dayKey(now).slice(0, 7)))))}`}>
          {versus ? <Text style={s.soft}>{versus}</Text> : null}
          {list.slice(-shown).reverse().map(x => (
            <Line key={x.id} title={spendText(x)} detail={[dayName(x.day, dayKey(now)), x.note].filter(Boolean).join(', ')} onDrop={() => put(dropSpend(x.id))} />
          ))}
          {list.length > shown ? <Pill text="Daha eskiler" onPress={() => setShown(shown + 30)} /> : null}
        </Group>
      ) : null}
    </>
  );
}
