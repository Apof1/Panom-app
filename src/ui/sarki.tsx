import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Text, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';

import { vinyl } from '@/core/ikimiz';
import { trackOf } from '@/core/panels';
import { songOf, type Song } from '@/core/sarki';
import { trackInfo } from '@/core/spotify';
import { photoUri } from '@/core/resim';
import { usePick, type Item } from '@/core/store';
import Panom from '../../modules/panom-yerel';
import { C, Card, Icon, Pill, RoundButton, s, useAwake } from './kit';
import { useVisible } from './motion';
import { Svg } from './svg';
import { useUnsaved } from './tazele';

/** Paylaşılan şarkı bu kadar bekler, vazgeçilmezse gider */
const HOLD = 3000;
const SPIN = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };

/** Ortasında kapağıyla plak. spin: döner; sayfa dinlenince olduğu yerde durur, saniyede 120 kez çizdirir */
export function Vinyl({ cover, size, spin }: { cover?: string; size: number; spin: boolean }) {
  const motion = usePick(x => x.motion);
  const turns = [useVisible(), useAwake()].every(Boolean);
  const a = Math.round(size * 0.62);
  const hole = Math.round(size * 0.08);
  return (
    <Animated.View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, spin && motion && { animationName: SPIN, animationDuration: '5s', animationIterationCount: 'infinite', animationTimingFunction: 'linear', animationPlayState: turns ? 'running' : 'paused' }]}>
      <View style={{ position: 'absolute' }}>
        <Svg xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100">${vinyl(50, null, 'x', C.accent)}</svg>`} width={size} height={size} />
      </View>
      {cover ? (
        <>
          <Image source={{ uri: cover }} style={{ width: a, height: a, borderRadius: a / 2 }} accessibilityIgnoresInvertColors />
          <View style={{ position: 'absolute', width: hole, height: hole, borderRadius: hole / 2, backgroundColor: '#0C1214' }} />
        </>
      ) : null}
    </Animated.View>
  );
}

type Found = Song & { cover: string | null; /** Paylaşılan, birden çok şarkılı bir albüm */ many?: boolean };
/** Telefonda o an çalan Spotify şarkısı */
function playing(): Found | null {
  const m = Panom?.media();
  // Podcast bölümünün adresi şarkınınkinden başkadır
  const id = m && /^spotify:track:(\w+)$/.exec(trackOf(m) ?? '')?.[1];
  return id ? { id, title: m.title, artist: m.artist, cover: m.art } : null;
}

/** Şarkı gönder. id: Spotify'dan paylaşılan, üç saniyede gider; boşsa o an çalan, düğmeyle gider. Paylaş menüsünden gelmediyse (bir bağlantı açtıysa) kendiliğinden gitmez */
export function SendSong({ id, who, onSend, onClose, when }: { id: string; who: string; onSend: (song: Song, cover?: string) => void; onClose: () => void; when: string }) {
  const [song, setSong] = useState<Found | null>(null);
  const [error, setError] = useState('');
  const [auto] = useState(() => !!id && !!Panom?.takeShared?.());
  useUnsaved(auto && !error);
  const gone = useRef(false);
  const { width } = useWindowDimensions();
  useEffect(() => {
    if (id) {
      let here = true;
      trackInfo(id).then(
        x => here && setSong(x),
        () => here && setError(id.startsWith('album:') ? 'Bu bir albüm. Şarkının kendisini açıp oradan paylaşırsan gider.' : 'Şarkının adı alınamadı. İnternetine bakıp yeniden paylaş.'),
      );
      return () => {
        here = false;
      };
    }
    const look = () => setSong(playing());
    look();
    // Spotify'da şarkıyı değiştirip dönünce yenisi görünür
    const sub = AppState.addEventListener('change', x => x === 'active' && look());
    return () => sub.remove();
  }, [id]);
  const go = () => {
    if (!song || gone.current) return;
    gone.current = true;
    onSend(song, song.cover ?? undefined);
  };
  useEffect(() => {
    if (!auto || !song) return;
    const timer = setTimeout(go, HOLD);
    // Paylaşıp hemen Spotify'a dönünce de gitsin: arkadaki uygulamada süre işlemez
    const sub = AppState.addEventListener('change', x => x === 'background' && go());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [auto, song]);
  const size = Math.round(Math.min(width - 96, 280));
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 16, paddingHorizontal: 24, paddingTop: 8 }}>
      {song ? (
        <>
          <Vinyl cover={song.cover ? `data:image/jpeg;base64,${song.cover}` : undefined} size={size} spin />
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Text style={[s.h2, { textAlign: 'center' }]} numberOfLines={2}>{song.title}</Text>
            {song.artist ? <Text style={[s.soft, { textAlign: 'center' }]} numberOfLines={1}>{song.artist}</Text> : null}
            {song.many ? <Text style={[s.soft, { textAlign: 'center' }]}>Albümün ilk şarkısı</Text> : null}
          </View>
          {when ? <Text style={[s.soft, { color: C.sun }]}>{when}</Text> : null}
          {auto ? (
            <View style={{ alignItems: 'center', gap: 12 }} accessibilityLiveRegion="polite">
              <Text style={s.strong}>{who} için gidiyor…</Text>
              <Pill text="Vazgeç" icon="close" onPress={onClose} />
            </View>
          ) : (
            <Pill text={`${who} dinlesin`} icon="send" strong onPress={go} />
          )}
        </>
      ) : error ? (
        <Text style={s.error}>{error}</Text>
      ) : id ? (
        <Text style={s.soft}>Şarkıya bakılıyor…</Text>
      ) : (
        <Icon name="music-note-off-outline" size={56} color={C.soft} />
      )}
      {id ? null : (
        <Text style={[s.soft, { textAlign: 'center' }]}>{song ? 'Şu an çalan bu. ' : 'Şu an Spotify’da çalan bir şarkı görünmüyor. '}Başka bir şarkı için Spotify’da Paylaş’a basıp Panom’u seç, doğrudan gider.</Text>
      )}
    </View>
  );
}

/** Duvardaki şarkı */
export function SongCard({ item, width, onPlay }: { item: Item; width: number; onPlay: (id: string) => void }) {
  const song = songOf(item.text);
  const [spin, setSpin] = useState(false);
  if (!song) return null;
  return (
    <Card style={{ width, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: item.mine ? C.card : C.fill }}>
      <Vinyl cover={photoUri(item.id)} size={76} spin={spin} />
      <View style={{ flex: 1 }}>
        <Text style={s.strong} numberOfLines={2}>{song.title}</Text>
        {song.artist ? <Text style={s.soft} numberOfLines={1}>{song.artist}</Text> : null}
      </View>
      <RoundButton
        icon="play"
        label={`${song.title}, Spotify’da çal`}
        size={44}
        strong
        onPress={() => {
          setSpin(true);
          onPlay(song.id);
        }}
      />
    </Card>
  );
}
