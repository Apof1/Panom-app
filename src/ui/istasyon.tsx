import { Text, View, type StyleProp, type TextStyle } from 'react-native';

import { codeAt, comesFrom, partOfDay, viewOf, type Pass, type Sky } from '@/core/istasyon';
import { dayName } from '@/core/plan';
import { dayKey, usePick } from '@/core/store';
import { n, polar } from '@/core/svg';
import { sideName } from '@/core/ucaklar';
import { DAYS, HOUR, MONTHS, clockOf } from '@/core/weather';
import { change } from '@/core/widgets';
import { useNotify } from './form';
import { C, Icon, RoundButton, s, type IconName } from './kit';
import { MID, useSide, type Turn } from './pusula';

export const One = ({ text, style }: { text: string; style: StyleProp<TextStyle> }) => <Text style={style} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{text}</Text>;

/** Gökteki yerin kadrandaki karşılığı: ortası başucu, kenarı (edge) ufuk */
const spot = (v: { alt: number; az: number }, edge: number) => polar(MID, MID, ((90 - v.alt) / 90) * edge, v.az);

/** Geçişin yolu: on beş saniyede bir nokta, sonuncusu iri */
export function trail(q: Sky, p: Pass, edge: number): string {
  const count = Math.max(1, Math.round((p.to - p.from) / 15000));
  return Array.from({ length: count + 1 }, (_, i) => {
    const [x, y] = spot(viewOf(q, p.from + ((p.to - p.from) * i) / count), edge);
    return `<circle cx="${n(x)}" cy="${n(y)}" r="${i < count ? 1.1 : 2.4}" fill="${C.sun}"/>`;
  }).join('');
}
/** O andaki istasyon: güneş kanatları gidişine dik durur */
export function craft(q: Sky, at: number, edge: number): string {
  const [x, y] = spot(viewOf(q, at), edge);
  const [a, b] = [spot(viewOf(q, at - 5000), edge), spot(viewOf(q, at + 5000), edge)];
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 90;
  const wing = [-8, -5, 5, 8].map(v => `M${v} -4.4V4.4`).join('');
  return `<circle cx="${n(x)}" cy="${n(y)}" r="11" fill="${C.sun}" fill-opacity="0.2"/><g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})" stroke-linecap="round"><path d="M-8 0H8" stroke="${C.ink}" stroke-width="1.6"/><path d="${wing}" stroke="${C.sun}" stroke-width="2"/><rect x="-2" y="-3" width="4" height="6" rx="1.6" fill="${C.ink}"/></g>`;
}

/** Zil açıkken yanındaki geçişi ne zaman haber vereceği (bellOf) */
const RINGS = { aksam: 'Gök açıksa 10 dakika önce haber verir.', sabah: 'Gök açıksa bir akşam önce 21:00’de haber verir.', gece: 'Gece geçişini haber vermez.' };

/** Kadranın altında gökte olacak bir şey: adı, ne zamanı, nasılı ve haberini açıp kapayan zil. name: zilin neyi haber verdiği, note: açıkken altında yazar */
export function Coming({ icon, title, head, line, bell, name, note, put }: { icon: IconName; title: string; head: string; line: string; bell: boolean; name: string; note: string; put: (bell: boolean) => Promise<unknown> }) {
  const [allowed, ask] = useNotify(0);
  const ring = async () => put(!bell && (allowed || (await ask())));
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }} accessible>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={icon} size={16} color={C.sun} />
            <Text style={s.soft}>{title}</Text>
          </View>
          <One style={s.h2} text={head} />
          <One style={s.soft} text={line} />
        </View>
        <RoundButton icon={bell ? 'bell-ring' : 'bell-outline'} strong={bell} label={`${name} haber ver${bell ? 'me' : ''}`} onPress={ring} />
      </View>
      {bell ? <Text style={s.soft} accessibilityLiveRegion="polite">{note}</Text> : null}
    </View>
  );
}
/** Sıradaki geçiş sözle; geçerken hangi yanda ve ne kadar yüksekte olduğu */
export function Station({ pass, now, turn }: { pass: Pass; now: number; turn: Turn }) {
  const [station, place, weather] = [usePick(x => x.station), usePick(x => x.place), usePick(x => x.weather)];
  const q = { station, place };
  const live = now >= pass.from;
  const view = viewOf(q, now);
  const side = useSide(live ? view.az : 0, turn);
  const [day, today] = [dayKey(pass.from), dayKey(now)];
  const date = new Date(pass.from);
  const near = dayName(day, today);
  const when = near.includes(' ') ? (pass.from - now < 144 * HOUR ? DAYS[date.getDay()] : `${date.getDate()} ${MONTHS[date.getMonth()]}`) : near;
  const minutes = (ms: number) => Math.max(1, Math.round(ms / 60000));
  const cloudy = (codeAt(weather, pass.from, now) ?? 0) > 2;
  return (
    <Coming
      icon="space-station"
      title={`Uzay istasyonu${live ? ', şu an üstünde' : ''}`}
      head={live ? `${view.alt > 75 ? 'Tam tepende' : sideName(view.az, side)}, ${Math.round(view.alt)}°` : `${when} ${clockOf(pass.from)}`}
      line={live ? `27.600 km/sa, ${minutes(pass.to - now)} dakika daha görünür` : `${comesFrom(q, pass)} gelir, ${cloudy ? 'gök bulutlu olacak' : `${minutes(pass.to - pass.from)} dakika görünür`}`}
      bell={station.bell}
      name="Geçişleri"
      note={RINGS[partOfDay(pass.from)]}
      put={bell => change(x => ({ ...x, station: { ...x.station, bell } }), [])}
    />
  );
}
