// node araclar/calistir.mjs olcum: her widget'ın ve görünümün bir çiziminin süresi ve giden bayt sayısı; kaydın boyu ve yazma süresi. HAVA=0,-6 ile camda buz varken
import { buildWidgetTree } from 'react-native-android-widget/src/api/build-widget-tree';

import { LOOKS, PANELS } from '../src/core/catalog';
import * as S from '../src/core/store';
import { NOTES, WEATHER, renderWidget } from '../src/core/widgets';
import { hava } from './ornek';

const now = Date.now();
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const base: S.State = { ...S.INITIAL, weather: hava(now), place: { name: 'Ankara', lat: 39.93, lon: 32.86, gps: true } as S.State['place'] };
const sizes: Record<string, [number, number]> = { [NOTES]: [339, 184], [WEATHER]: [339, 184], ...Object.fromEntries(PANELS.map(p => [p.name, [p.w, p.h]])) };
const rows: { name: string; look: string; ms: number; bytes: number }[] = [];
for (const [name, [w, h]] of Object.entries(sizes)) {
  for (const [i, look] of (LOOKS[name] ?? ['']).entries()) {
    const s = { ...base, skins: { [name]: { look: i } } };
    const run = () => JSON.stringify(buildWidgetTree(renderWidget(name, s, w, h)));
    let out = '';
    try {
      for (let k = 0; k < 3; k++) out = run();
    } catch (e) {
      console.log('HATA', name, look, String(e).slice(0, 80));
      continue;
    }
    const times: number[] = [];
    for (let k = 0; k < 15; k++) {
      const t = performance.now();
      run();
      times.push(performance.now() - t);
    }
    rows.push({ name, look, ms: median(times), bytes: out.length });
  }
}
const show = (r: (typeof rows)[number]) => `${r.name.replace('Widget', '').padEnd(12)} ${r.look.padEnd(16)} ${r.ms.toFixed(2).padStart(7)} ms ${(r.bytes / 1024).toFixed(0).padStart(5)} KB`;
console.log(rows.length, 'çizim; toplam', rows.reduce((a, r) => a + r.ms, 0).toFixed(0), 'ms,', (rows.reduce((a, r) => a + r.bytes, 0) / 1048576).toFixed(1), 'MB');
console.log('en yavaş 12:\n' + [...rows].sort((a, b) => b.ms - a.ms).slice(0, 12).map(show).join('\n'));
console.log('en büyük 12:\n' + [...rows].sort((a, b) => b.bytes - a.bytes).slice(0, 12).map(show).join('\n'));
const first = rows.filter(r => LOOKS[r.name]?.[0] === r.look || !LOOKS[r.name]);
console.log('varsayılan görünümlerin ortancası', median(first.map(r => r.ms)).toFixed(2), 'ms,', (median(first.map(r => r.bytes)) / 1024).toFixed(0), 'KB');
console.log('kayıt:', Object.entries(S.INITIAL).map(([k, v]) => `${k}:${JSON.stringify(v).length}`).join(' '));

// Bir yıl yoğun kullanılmış kayıt: boyu, yazma ve okuma süresi, her widget uyanışında ve her dokunuşta yapılan hesaplar
import { remindersOf, rollTodos } from '../src/core/plan';
import { workOf } from '../src/core/takvim';

const DAY = 86400000;
const key = (at: number) => new Date(at).toISOString().slice(0, 10);
const year = Array.from({ length: 365 }, (_, i) => key(now - i * DAY));
const heavy: S.State = {
  ...base,
  notes: Array.from({ length: 300 }, (_, i) => ({ id: i + 1, text: `Not ${i}: ${'kısa bir düşünce '.repeat(5)}` })),
  todos: [
    ...Array.from({ length: 1200 }, (_, i) => ({ id: 1000 + i, text: `Biten iş ${i} markete uğra`, done: true, did: year[i % 365], day: year[i % 365] })),
    ...Array.from({ length: 100 }, (_, i) => ({ id: 3000 + i, text: `Tekrarlı iş ${i}`, done: false, day: year[0], start: year[200], time: '09:30', repeat: (['gun', 'haftaici', 'hafta', 'ay'] as const)[i % 4], remind: true })),
    ...Array.from({ length: 200 }, (_, i) => ({ id: 4000 + i, text: `İleri tarihli iş ${i}`, done: false, day: key(now + (i % 60) * DAY), time: '14:00', remind: i % 2 === 0 })),
  ],
  habits: Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `Alışkanlık ${i}`, days: year.filter((_, k) => (k + i) % 5 !== 0) })),
  flights: Array.from({ length: 300 }, (_, i) => ({ id: i + 1, from: now - i * DAY, to: now - i * DAY + 600000, place: 'Zonguldak', wind: 4, gust: 7 })),
  focus: { ...base.focus, stamps: Array.from({ length: 600 }, (_, i) => ({ to: 'IST', at: now - i * DAY })) },
  pet: { ...base.pet, moods: Object.fromEntries(year.map(d => [d, 'iyi'])) as S.State['pet']['moods'] },
  calendar: { on: true, id: '', made: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [String(4000 + i), { id: String(i), was: `İleri tarihli iş ${i}|${key(now)}|14:00` }])) },
  quotes: Array.from({ length: 100 }, (_, i) => `Kendi sözüm ${i}: ${'söz '.repeat(12)}`),
  next: 5000,
};
const time = (fn: () => unknown, n = 15) => {
  for (let k = 0; k < 3; k++) fn();
  const ts: number[] = [];
  for (let k = 0; k < n; k++) {
    const t = performance.now();
    fn();
    ts.push(performance.now() - t);
  }
  return median(ts).toFixed(2);
};
for (const [label, s] of [['boş', base], ['bir yıl', heavy]] as const) {
  const raw = JSON.stringify(s);
  console.log(`\n${label} kayıt: ${(raw.length / 1024).toFixed(0)} KB; yazıya çevirme ${time(() => JSON.stringify(s))} ms, okuma ${time(() => S.opened(raw, []))} ms`);
  console.log('  en büyük alanlar:', Object.entries(s).map(([k, v]) => [k, JSON.stringify(v).length] as const).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${(n / 1024).toFixed(0)} KB`).join(', '));
  console.log(`  hatırlatmalar ${time(() => JSON.stringify(remindersOf(s, now)))} ms (${remindersOf(s, now).length} tane), tekrarları açma ${time(() => rollTodos(now)(s))} ms, takvim işi ${time(() => workOf(s, now))} ms`);
  for (const name of [NOTES, 'SimdiWidget', 'PetWidget', 'AliskanlikWidget', 'YildizWidget', 'YilWidget']) console.log(`  ${name}: ${time(() => JSON.stringify(buildWidgetTree(renderWidget(name, s, sizes[name][0], sizes[name][1]))))} ms`);
}
