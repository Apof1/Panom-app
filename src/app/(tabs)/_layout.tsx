import { Tabs } from 'expo-router/js-tabs';

import { usePick } from '@/core/store';
import { underGlass } from '@/ui/cam';
import { Bar, type Tab } from '@/ui/cubuk';
import { C, useWindowLook } from '@/ui/kit';

const TABS: Tab[] = [
  { name: 'index', title: 'Bugün', icon: 'white-balance-sunny', full: 'white-balance-sunny' },
  { name: 'ikimiz', title: 'İkimiz', icon: 'heart-outline', full: 'heart' },
  { name: 'pet', title: 'Pet', icon: 'paw-outline', full: 'paw' },
  { name: 'widgetlar', title: 'Widget’lar', icon: 'widgets-outline', full: 'widgets' },
];

export default function TabLayout() {
  useWindowLook();
  /** Karşıdan gelip daha görülmemiş bir şey var */
  const news = usePick(({ pair }) => !!pair.unseen || pair.items.some(x => !x.mine && x.at > pair.seen));
  const tabs = TABS.map(t => (t.name === 'ikimiz' ? { ...t, news } : t));
  return (
    <Tabs tabBar={props => <Bar {...props} tabs={tabs} />} screenLayout={underGlass} screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: C.wall ? 'transparent' : C.low } }}>
      {TABS.map(t => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
      ))}
      {/* Çubukta yeri yoktur: Bugün'ün göğüne dokununca açılır */}
      <Tabs.Screen name="hava" options={{ title: 'Hava' }} />
    </Tabs>
  );
}
