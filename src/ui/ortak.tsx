import { Text, View } from 'react-native';

import { MOST_SHARED, MOST_SHARED_TEXT, addErrand, dropShared, errandsNow, handOver, share, sharedNow, tickErrand, tickShared, toShare } from '@/core/ortak';
import { dropErrands, type Partner, type Shared, type State } from '@/core/store';
import { change, checkMail } from '@/core/widgets';
import { feel } from './dokun';
import { AddLine } from './form';
import { C, Card, Drop, Empty, Icon, Pill, s } from './kit';
import { Item, Press } from './motion';
import { GONE, Rule, useStill } from './plan';
import { ask } from './sor';

/** Hemen gider: Ana ekran tuşuna basılınca sayfanın sayacı durur. Art arda değişenler süren bakışın arkasında birleşir */
const put = (fn: (s: State) => State) => change(fn, ['OrtakWidget']).then(() => checkMail()).catch(() => undefined);

type Deeds = { tick: (id: string) => (s: State) => State; drop: (ids: string[]) => (s: State) => State };
const [OURS, OWN]: Deeds[] = [{ tick: tickShared, drop: dropShared }, { tick: tickErrand, drop: dropErrands }];

/** Listenin satırları, Bugün'ün işleri gibi tek camın içinde. added: eklenince değişir, yeni satır beklemeden görünür */
function Rows({ all, added, who, deeds }: { all: Shared[]; added: number; who?: Partner; deeds: Deeds }) {
  const live = new Map(all.map(x => [x.id, x]));
  const [rows, touch] = useStill(all, String(added));
  const done = all.filter(x => x.done).map(x => x.id);
  if (!rows.length) return null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {rows.map((old, i) => {
        const x = live.get(old.id) ?? old;
        const gone = !live.has(old.id);
        return (
          <Item key={x.id} at={i} style={gone && GONE}>
            {i ? <Rule /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 3 }} pointerEvents={gone ? 'none' : 'auto'}>
              <Press
                style={{ padding: 14, paddingLeft: 16 }}
                onPress={() => {
                  touch();
                  if (!x.done) feel('onay');
                  put(deeds.tick(x.id));
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: x.done }}
                accessibilityLabel={x.text}>
                <Icon name={x.done ? 'check-circle' : 'checkbox-blank-circle-outline'} size={25} color={x.done ? C.accent : C.soft} />
              </Press>
              <View style={{ flex: 1, paddingVertical: 9 }}>
                <Text style={[s.body, x.done && { color: C.soft, textDecorationLine: 'line-through' }]}>{x.text}</Text>
                {who && !x.mine ? <Text style={s.soft}>{who.name} ekledi</Text> : null}
              </View>
              <Drop
                label={x.text}
                onPress={() => {
                  touch();
                  put(deeds.drop([x.id]));
                }}
              />
            </View>
          </Item>
        );
      })}
      {done.length > 1 ? (
        <>
          <Rule />
          <Press onPress={() => put(deeds.drop(done))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18, minHeight: 54 }}>
            <Icon name="playlist-remove" size={22} color={C.soft} />
            <Text style={[s.body, { color: C.soft }]}>{`${done.length} biteni sil`}</Text>
          </Press>
        </>
      ) : null}
    </Card>
  );
}

/** Soruda adıyla sayılan iş: kutu ekrandan uzun olmasın */
const NAMED = 8;
/** Kendi listendekiler arkadaşına ancak buradan, kaç iş ve hangileri olduğu söylenip evet denince gider */
function HandOver({ state }: { state: State }) {
  const [rows, who] = [toShare(state), state.pair.with];
  if (!rows.length || !who) return null;
  const go = async () => {
    const yes = await ask({ title: `${who.name} bu ${rows.length > 1 ? `${rows.length} işi` : 'işi'} görsün mü?`, line: rows.slice(0, NAMED).map(x => x.text).join(', ') + (rows.length > NAMED ? ` ve ${rows.length - NAMED} iş daha` : ''), yes: 'Görsün' });
    if (yes) put(handOver(rows.map(x => x.id)));
  };
  return <Pill text={`${who.name} ile paylaş`} icon="account-heart-outline" onPress={go} />;
}

/** İkinizin ortak yapılacakları: biri ekler, ikisi de işaretler. Tek başınayken yazdıkların altta, yalnız sende durur */
export function SharedList({ state, who }: { state: State; who: Partner }) {
  const [all, own] = [sharedNow(state), errandsNow(state)];
  const full = all.length >= MOST_SHARED;
  return (
    <View style={{ gap: 10 }}>
      <AddLine keep="ortak" placeholder="Birlikte ne yapacaksınız?" max={MOST_SHARED_TEXT} onAdd={text => put(share(text))} disabled={full} />
      {full ? <Text style={[s.soft, { paddingHorizontal: 6 }]}>Liste doldu, bitenleri silersen yer açılır.</Text> : null}
      {all.length ? null : <Empty pose="sevgi" title="Liste boş" line={`Yazdığını ${who.name} de görür.`} />}
      <Rows all={all} added={state.pair.list.filter(x => x.mine).length} who={who} deeds={OURS} />
      {own.length ? (
        <>
          <Text style={[s.h2, { paddingLeft: 4, paddingTop: 10 }]} accessibilityRole="header">Yalnız sende</Text>
          <Rows all={own} added={state.errands.length} deeds={OWN} />
          <HandOver state={state} />
        </>
      ) : null}
    </View>
  );
}

/** Kendi listen: arkadaşın olmadan da çalışır, bağlanınca da yalnız senindir. focus: klavye hemen açılsın */
export function OwnList({ state, focus }: { state: State; focus?: boolean }) {
  const all = errandsNow(state);
  return (
    <View style={{ gap: 10 }}>
      <AddLine keep="listem" focus={focus} placeholder="Süt, pil, kargo…" max={MOST_SHARED_TEXT} onAdd={text => put(addErrand(text))} disabled={state.errands.length >= MOST_SHARED} />
      <Rows all={all} added={state.errands.length} deeds={OWN} />
      <HandOver state={state} />
    </View>
  );
}
