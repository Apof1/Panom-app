import { memo } from 'react';
import { Text, useWindowDimensions } from 'react-native';

import { masts } from '@/core/corap';
import { Pad, RED, flightVerdict } from '@/core/panels';
import { setHigh, usePick } from '@/core/store';
import { setFont } from '@/core/svg';
import { themeOf } from '@/core/themes';
import type { Height, Hour } from '@/core/weather';
import { change } from '@/core/widgets';
import { Card, s } from './kit';
import { Tap } from './motion';
import { Svg } from './svg';

const HIGH = 172;

/** Üç yükseklikte rüzgâr çorabı, Uçuş havası widget'ındaki çizim. Direğe dokununca uygunluk her yerde o yükseklik için söylenir */
export const Socks = memo(function Socks({ hour, old }: { hour: Hour; /** Tahmin eski: uygun denmez */ old: boolean }) {
  const W = Math.round(useWindowDimensions().width) - 32;
  const flight = usePick(x => x.flight);
  const t = themeOf(usePick(x => x.theme));
  setFont(usePick(x => x.font));
  if (hour.wind == null) return null;
  const v = flightVerdict({ flight }, hour);
  const p = new Pad(t, W, HIGH, 330, 150, 1.5);
  masts(p, hour, v.high, old ? 'Eski tahmin' : v.word, old ? t.soft : [t.accent, t.sun, RED, t.soft][v.level]);
  const { svg, hits } = p.done(false);
  return (
    <Card style={{ padding: 0 }}>
      <Svg xml={svg} width={W} height={HIGH} baked />
      {hits.map(({ x, y, w, h, data, label }) => (
        <Tap key={x} onPress={() => change(setHigh(data!.high as Height), ['UcusWidget', 'AltinWidget'])} accessibilityRole="radio" accessibilityState={{ checked: data!.high === v.high }} accessibilityLabel={label} style={{ position: 'absolute', left: x, top: y, width: w, height: h }} />
      ))}
      <Text style={[s.soft, { paddingHorizontal: 18, paddingTop: 2, paddingBottom: 16 }]}>Hava bilgisidir, uçuş izni değildir.</Text>
    </Card>
  );
});
