import { useIsFocused } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import Panom from '../../modules/panom-yerel';
import { handPaper, paperAt } from '@/core/kagit';
import { C, Card, Icon, Pill, s } from './kit';
import { usePage, useVisible } from './motion';
import { useNow } from './plan';
import { Svg } from './svg';

type Paper = NonNullable<typeof Panom>['paper'];
/** Örnek ekranın eni */
const WIDE = 112;

function Sky({ look }: { look: NonNullable<Paper> }) {
  const state = usePage();
  const now = useNow(useIsFocused());
  const visible = useVisible();
  const [refused, setRefused] = useState(false);
  // Onay sayfasından dönünce yeniden sorulur
  const { on, width, height } = useMemo(look, [visible]);
  const { key, draw } = paperAt(state, now, width, height);
  const xml = useMemo(draw, [key]);
  const choose = () => {
    // Şimdiki gök Android'in örneğinde belirsin; resminin çizilmesi beklenmez
    handPaper(state).catch(() => undefined);
    setRefused(!Panom?.choosePaper?.());
  };
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
      <View style={{ borderRadius: 22, overflow: 'hidden' }} pointerEvents="none" renderToHardwareTextureAndroid>
        <Svg xml={xml} width={WIDE} height={Math.round((WIDE * height) / width)} />
      </View>
      <View style={{ flex: 1, gap: 14, alignItems: 'flex-start' }}>
        <Text style={s.h2}>Gökyüzü duvar kâğıdı</Text>
        {on ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="check-circle" size={20} color={C.accent} />
            <Text style={s.strong}>Kullanımda</Text>
          </View>
        ) : (
          <Pill text="Kullan" icon="cellphone" strong onPress={choose} />
        )}
        {refused ? <Text style={s.soft} accessibilityLiveRegion="polite">Telefon izin vermiyor</Text> : null}
      </View>
    </Card>
  );
}
/** Gökyüzü duvar kâğıdı, o anki hâliyle. Uygulama duvar kâğıdını kendisi değiştirmez: düğme Android'in onay sayfasını açar */
export const SkyPaper = () => (Panom?.paper ? <Sky look={Panom.paper} /> : null);
