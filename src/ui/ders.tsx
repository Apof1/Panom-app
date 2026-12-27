import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput } from 'react-native';

import { addLessons, breakLine, dayTitle, lessonLine } from '@/core/ders';
import { readLessons } from '@/core/ders-oku';
import { openText } from '@/core/sar';
import { dayKey, dropBreak, dropLesson, useStore } from '@/core/store';
import { change } from '@/core/widgets';
import { showLesson } from './ders-kagidi';
import { Group, Line, useKeep } from './form';
import { C, Pill, s } from './kit';
import { Albums } from './ders-foto';

/** Uygulamada bir derse dokununca: dersin kendi kâğıdı, bulunulan sayfanın üstünde açılır */
export const openLesson = (name: string) => showLesson(name);
/** Dersin tahtasını çekmek: kamera kâğıdın üstünde açılır */
export const shootLesson = (name: string) => showLesson(name, 'tahta', true);

/** Haftalık ders programı: yazılır ya da yapıştırılır, anlaşılan hemen altında görünür */
export function Lessons() {
  const { lessons, breaks } = useStore();
  const [text, setText] = useState('');
  // Widget'taki ve bildirimdeki ders buraya adıyla gelir (lessonPage): kâğıdı açılır, adres temizlenir ki ikinci dokunuş da işlesin
  const { ders, cek } = useLocalSearchParams<{ ders?: string; cek?: string }>();
  useEffect(() => {
    if (!ders) return;
    const timer = setTimeout(() => {
      router.setParams({ ders: undefined, cek: undefined });
      showLesson(openText(ders), cek ? 'tahta' : undefined, !!cek);
    }, 0);
    return () => clearTimeout(timer);
  }, [ders]);
  useKeep(text.trim() && 'Yazdığın');
  const { found, breaks: rests, lost } = readLessons(text);
  const today = dayKey(Date.now());
  const days = [1, 2, 3, 4, 5, 6, 7].filter(d => lessons.some(x => x.day === d));
  return (
    <>
      <Group title="Ders ekle">
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={3000}
          autoCorrect={false}
          placeholder={'Pazartesi 09:30-11:20 Devre Analizi, B204\nSalı 13:30-15:20 Lineer Cebir, A101\nAra 9 Ocak - 7 Şubat'}
          placeholderTextColor={C.hint}
          selectionColor={C.accent}
          accessibilityLabel="Ders programı"
          // Kutu büyüdükçe altındaki düğmeyi klavyenin arkasına itmesin: içi kayar
          style={[s.field, { minHeight: 110, maxHeight: 132, textAlignVertical: 'top' }]}
        />
        {/* Düğme kutunun hemen altındadır: anlaşılanların listesi uzayınca klavyenin arkasına inmesin */}
        <Pill
          text={found.length > 1 ? `${found.length} dersi ekle` : 'Ekle'}
          icon="plus"
          strong
          disabled={!found.length && !rests.length}
          onPress={async () => {
            await change(addLessons(found, rests));
            // Anlaşılmayan satırlar düzeltilsin diye kalır
            setText(lost.join('\n'));
          }}
        />
        {found.map((x, i) => (
          <Text key={i} style={s.soft}>{lessonLine(x)}</Text>
        ))}
        {rests.map(b => (
          <Text key={b.from} style={s.soft}>Ara: {breakLine(b)}</Text>
        ))}
        {lost.length ? <Text style={s.error}>Anlaşılmadı: {lost.join(' / ')}. Gün, saat aralığı ve ders adı gerekiyor.</Text> : null}
        <Text style={s.soft}>Bütün haftayı birden yapıştırabilirsin.</Text>
      </Group>
      {breaks.some(b => b.to >= today) ? (
        <Group title="Ara">
          {breaks.map((b, i) => (b.to < today ? null : <Line key={b.from + b.to} title={breakLine(b)} onDrop={() => change(dropBreak(i))} />))}
        </Group>
      ) : null}
      {days.map(day => (
        <Group key={day} title={dayTitle(day)}>
          {lessons.filter(x => x.day === day).map(x => (
            <Line key={x.id} title={x.name} detail={`${x.from}–${x.to}${x.room ? `, ${x.room}` : ''}`} onDrop={() => change(dropLesson(x.id))} onPress={() => openLesson(x.name)} />
          ))}
        </Group>
      ))}
      <Albums onOpen={name => showLesson(name, 'tahta')} />
    </>
  );
}
