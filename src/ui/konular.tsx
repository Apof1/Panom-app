import { useState } from 'react';
import { Text, View } from 'react-native';

import { between } from '@/core/konu';
import { partOf } from '@/core/plan';
import { dayKey, tickStep, type Goal, type Step } from '@/core/store';
import { change } from '@/core/widgets';
import { C, Icon, s } from './kit';
import { Burst, Gain, Once, Tick } from './kutla';
import { Press, Rise, Tap } from './motion';

/** Konunun yuvarlağı ve kazandırdığı. onTouch: işaretlenmeden hemen önce */
function Mark({ goal, step, onTouch }: { goal: Goal; step: Step; onTouch?: () => void }) {
  const done = !!step.did;
  return (
    <View>
      <Tick
        done={done}
        // İşlerle aynı halka: konuyu bayrağı ve sağdaki sayısı ayırır, sarı yalnız onlardadır
        color={C.soft}
        style={{ padding: 14, paddingLeft: 16 }}
        label={step.text}
        onToggle={() => {
          onTouch?.();
          change(tickStep(goal.id, step.text, !done));
        }}
      />
      <Once on={done}>
        <Gain count={2} style={{ left: 44, top: 0 }} />
      </Once>
    </View>
  );
}
const struck = { textDecorationLine: 'line-through' } as const;

/** Bundan uzun liste sıradaki konunun çevresiyle açılır: kart tek resimdir, altmış satırlısı her işarette baştan çizilirdi */
const MANY = 24;
/** Hedefin bütün konuları kendi sırasıyla: önden bitirmek de biteni geri açmak da buradan. today: bugünün payı, ötekiler soluk durur */
export function Topics({ goal, today = goal.steps! }: { goal: Goal; today?: Step[] }) {
  const steps = goal.steps!;
  const [all, setAll] = useState(steps.length <= MANY);
  // İşaretledikçe satırlar kaymaz
  const [from] = useState(() => Math.max(0, steps.findIndex(x => !x.did) - 2));
  return (
    <View style={{ paddingBottom: 6 }}>
      {(all ? steps : steps.slice(from, from + 16)).map(step => (
        <View key={step.text} style={{ flexDirection: 'row' }}>
          <Mark goal={goal} step={step} />
          <Text style={[s.body, { flex: 1, paddingVertical: 15, paddingRight: 18, color: step.did || !today.some(x => x.text === step.text) ? C.soft : C.ink }, step.did && struck]}>{step.text}</Text>
        </View>
      ))}
      {all ? null : (
        // Yerine satırlar gelir: çift dokunuşun ikincisi oradaki konuya sayılmasın diye Press
        <Press onPress={() => setAll(true)} accessibilityRole="button" style={{ paddingLeft: 55, minHeight: 48, justifyContent: 'center' }}>
          <Text style={[s.body, { color: C.accent }]}>{steps.length} konunun hepsi</Text>
        </Press>
      )}
    </View>
  );
}

/**
 * Bugün'de sınavın tek satırı: sıradaki konu ve hangi hedefin olduğu. Açılınca başlığı hedef olur, altında bütün konular durur.
 * steps: o günün payı, payı olmayan günde (Yaklaşan'da ve sınav günü) boş. shown: satırda duran konu; dokunurken değişmez, sıradaki eller durunca gelir (useStill)
 */
export function StudyLine({ goal, steps, shown, day, onTouch }: { goal: Goal; steps: Step[]; shown: string; day: string; onTouch: () => void }) {
  const [open, setOpen] = useState(false);
  const step = goal.steps!.find(x => x.text === shown);
  const left = steps.filter(x => !x.did).length;
  const days = between(day, goal.until!);
  const all = partOf(goal) >= 1;
  return (
    <>
      <View style={{ flexDirection: 'row' }}>
        {open || !step ? (
          <View style={{ width: 55, alignItems: 'center', paddingTop: 15 }}>
            <Icon name="flag-variant" size={22} color={C.sun} />
          </View>
        ) : (
          <Mark key={step.text} goal={goal} step={step} onTouch={onTouch} />
        )}
        <Once on={all}>
          <View style={{ position: 'absolute', left: 28, top: 26 }}>
            <Burst what="kivilcim" />
          </View>
        </Once>
        <Tap onPress={() => setOpen(x => !x)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityHint="Bütün konular" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingRight: 14 }}>
          <Rise key={open ? '' : shown} style={{ flex: 1 }}>
            {open || !step ? (
              <Text style={[s.body, { fontWeight: '600' }]}>{goal.name}</Text>
            ) : (
              <>
                <Text numberOfLines={3} style={[s.body, step.did && [struck, { color: C.soft }]]}>
                  {step.text}
                  {left > 1 && !step.did ? <Text style={s.soft}>{`  +${left - 1} konu`}</Text> : null}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="flag-variant" size={14} color={C.sun} />
                  <Text style={[s.soft, { flex: 1 }]} numberOfLines={2}>{all ? 'Hepsi bitti' : left ? goal.name : 'Bugünlük tamam'}</Text>
                </View>
              </>
            )}
          </Rise>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[s.soft, { color: C.sun, fontWeight: '700' }]}>{goal.count}/{goal.target}</Text>
            <Text style={[s.soft, { fontSize: 12, lineHeight: 16 }]}>{days ? `${days} gün` : day === dayKey(Date.now()) ? 'bugün' : ''}</Text>
          </View>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={C.soft} />
        </Tap>
      </View>
      {open ? <Topics goal={goal} today={steps} /> : null}
    </>
  );
}
