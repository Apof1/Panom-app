import { useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { airOf, flownText, flownTime, partSeen, readShow, seenText } from '@/core/defter';
import { addFlight, dropFlight, dropShow, namePacks, sizePacks, startShow, stepShow, useStore, type Show } from '@/core/store';
import { change, refreshShows } from '@/core/widgets';
import { AddLine, Group, Line, Toggle } from './form';
import { C, Card, RoundButton, s } from './kit';

/** İzlenen bir dizi, hedef gibi: kapak, kaldığı bölüm, bir ileri bir geri, altında ne kadarı bitti */
export function ShowRow({ show }: { show: Show }) {
  const over = !!show.total && show.at >= show.total;
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {show.cover ? <Image source={{ uri: show.cover }} resizeMethod="resize" style={{ width: 46, height: 64, borderRadius: 10, backgroundColor: show.color }} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={s.strong} numberOfLines={2}>
            {show.title}
          </Text>
          <Text style={s.soft}>{over && show.total > 1 ? 'Bitirdin' : seenText(show)}</Text>
        </View>
        {show.at > 0 && show.total !== 1 ? <RoundButton icon="minus" label={`${show.title}, bir bölüm geri al`} size={36} onPress={() => change(stepShow(show.id, -1))} /> : null}
        {/* Ayrı düğmeler: son bölüme çift dokunuş diziyi listeden silmesin */}
        {over ? <RoundButton key="kaldir" icon="check" label={`${show.title}, listeden kaldır`} strong size={36} onPress={() => change(dropShow(show.id))} /> : <RoundButton key="ileri" icon={show.total === 1 ? 'eye-check-outline' : 'plus'} label={show.total === 1 ? `${show.title}, izledim` : `${show.title}, bir bölüm daha izledim`} strong size={36} onPress={() => change(stepShow(show.id, 1))} />}
      </View>
      {show.total > 1 ? (
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.fill }}>
          <Animated.View style={{ position: 'absolute', height: 8, borderRadius: 4, backgroundColor: over ? C.sun : C.accent, width: `${partSeen(show) * 100}%`, transitionProperty: 'width', transitionDuration: 300, transitionTimingFunction: 'ease-out' }} />
        </View>
      ) : null}
    </Card>
  );
}

/** Kaldığım bölüm widget'ının ayarı */
export function Shows() {
  const { shows, next } = useStore();
  const [error, setError] = useState('');
  const add = (raw: string) => {
    const show = readShow(raw, -next);
    setError(show ? '' : 'Adını da yaz.');
    if (show) change(startShow(show)).then(refreshShows).catch(() => undefined);
    return !!show;
  };
  return (
    <Group title="İzlediklerin">
      <AddLine placeholder="Bleach 45/366 ya da yalnızca adı" max={60} onAdd={add} disabled={shows.length >= 20} />
      {error ? <Text style={s.error}>{error}</Text> : null}
      {shows.map(x => (
        <Line key={x.id} title={x.title} detail={seenText(x)} onDrop={() => change(dropShow(x.id))} />
      ))}
    </Group>
  );
}

/** Pil çantası: en çok iki tür, adı ve sayısı; hatırlatmalar. Paketlerin hâli widget'taki dokunuşlarla değişir */
function Packs() {
  const { packs } = useStore();
  const kinds = [0, 1].map(k => packs.kinds[k] ?? { name: '', count: 0 });
  const total = kinds[0].count + kinds[1].count;
  // Sayıyı 0 ile kalan yer arasında tutan sizePacks'tir
  const size = (i: number, count: number) => change(sizePacks(i, count), ['DefterWidget']);
  return (
    <Group title="Pil çantası" amount={total ? `${total} pil` : undefined}>
      {kinds.map((k, i) =>
        // İkinci tür ancak ilki varken sorulur
        i && !kinds[0].count ? null : (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TextInput defaultValue={k.name} placeholder={i ? 'İkinci tür' : 'Adı: 4S 1500'} placeholderTextColor={C.hint} maxLength={8} onChangeText={name => change(namePacks(i, name), ['DefterWidget'])} style={[s.field, { flex: 1, minWidth: 0 }]} accessibilityLabel={`${i + 1}. türün adı`} />
            <RoundButton icon="minus" label={`${k.name || 'Pil'} azalt`} size={38} onPress={() => size(i, k.count - 1)} />
            <Text style={[s.strong, { minWidth: 22, textAlign: 'center', fontSize: 17, fontWeight: '700' }]} accessibilityLabel={`${k.count} pil`}>{k.count}</Text>
            <RoundButton icon="plus" label={`${k.name || 'Pil'} artır`} size={38} onPress={() => size(i, k.count + 1)} />
          </View>
        ),
      )}
      {total ? <Toggle title="Hatırlat" detail="Uçmalık günde, bir kez." value={packs.bell} onChange={bell => change(x => ({ ...x, packs: { ...x.packs, bell } }), [])} /> : null}
    </Group>
  );
}

/** Uçuş defterinin ayarı: pil çantası ve bütün uçuşlar */
export function Flights() {
  const { flights } = useStore();
  const [error, setError] = useState('');
  const now = Date.now();
  return (
    <>
    <Packs />
    <Group title="Uçuşlar" amount={flights.length ? `${flights.length} uçuş, ${flownTime(airOf(flights))}` : 'Henüz yok'}>
      <AddLine
        placeholder="Unuttuğun uçuş kaç dakikaydı?"
        max={4}
        onAdd={v => {
          const minutes = Number(v.replace(',', '.'));
          const good = minutes > 0 && minutes < 1440;
          setError(good ? '' : 'Dakikayı sayıyla yaz, örneğin 6.');
          if (good) change(addFlight(minutes));
          return good;
        }}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
      {flights.length ? null : <Text style={s.soft}>Kalkarken ve inerken widget’a dokun, yer ve rüzgâr kendiliğinden yazılır.</Text>}
      {[...flights].reverse().map(f => (
        <Line key={f.id} title={flownText(f, now)} detail={f.gust == null ? f.place : `${f.place}, hamle ${Math.round(f.gust)} m/s`} onDrop={() => change(dropFlight(f.id))} />
      ))}
    </Group>
    </>
  );
}
