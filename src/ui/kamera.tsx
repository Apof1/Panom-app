import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOST_PHOTO } from '@/core/resim';
import Panom from '../../modules/panom-yerel';
import { C, Icon, Pill, RoundButton, s } from './kit';
import { Press } from './motion';
import { useUnsaved } from './tazele';

/** Çekilen bu kadar bekler, vazgeçilmezse gider */
const HOLD = 3000;
/** En son kullanılan kamera; uygulama açık kaldıkça hatırlanır */
let side: CameraType = 'front';

/** Anlık fotoğraf: düğmeye basınca çekilir ve gider. Galeriden seçilmez, üstüne çizilmez */
export function Shoot({ onSend, onClose, when }: { onSend: (photo: string) => void; onClose: () => void; /** Sürpriz kutuya giriyorsa ne zaman açılacağı */ when: string }) {
  const [permission, ask] = useCameraPermissions();
  const [facing, setFacing] = useState(side);
  const [shot, setShot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useUnsaved(busy || !!shot);
  const camera = useRef<CameraView>(null);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const size = Math.round(Math.max(200, Math.min(width - 32, height - top - bottom - 290)));
  useEffect(() => {
    if (!shot) return;
    const timer = setTimeout(() => onSend(shot), HOLD);
    return () => clearTimeout(timer);
  }, [shot]);
  const take = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    let uri: string | undefined;
    try {
      uri = (await camera.current?.takePictureAsync({ quality: 0.9, shutterSound: false }))?.uri;
      if (!uri) throw new Error('Kamera hazır değil');
      for (const px of [720, 600, 480]) {
        const photo = await Panom!.squarePhoto(uri, px);
        if (photo.length > MOST_PHOTO) continue;
        setShot(photo);
        break;
      }
    } catch {
      setError('Çekilemedi, bir daha dene.');
    } finally {
      setBusy(false);
      // Kameranın tam boy kaydı telefonda kalmasın: vazgeçilen fotoğraf gerçekten silinmiş olsun
      if (uri) new File(uri).delete();
    }
  };
  if (!permission) return null;
  if (!permission.granted)
    return (
      <View style={[s.list, { gap: 14, paddingTop: 20, alignItems: 'center' }]}>
        <Icon name="camera-outline" size={44} color={C.accent} />
        <Text style={[s.body, { textAlign: 'center' }]}>Anlık fotoğraf için kamera izni gerekiyor.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pill text="Vazgeç" onPress={onClose} />
          <Pill text="İzin ver" icon="camera-outline" strong onPress={() => (permission.canAskAgain ? ask() : Linking.openSettings())} />
        </View>
      </View>
    );
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 18, paddingBottom: bottom + 12 }}>
      <View style={{ width: size, height: size, borderRadius: 28, overflow: 'hidden', backgroundColor: '#000000' }}>
        {shot ? <Image source={{ uri: `data:image/jpeg;base64,${shot}` }} style={{ width: size, height: size }} accessibilityLabel="Çekilen fotoğraf" /> : <CameraView ref={camera} style={{ width: size, height: size }} facing={facing} mirror={facing === 'front'} animateShutter={false} />}
      </View>
      {when ? <Text style={[s.soft, { color: C.sun }]}>{when}</Text> : null}
      {shot ? (
        <View style={{ alignItems: 'center', gap: 12 }} accessibilityLiveRegion="polite">
          <Text style={s.strong}>Gidiyor…</Text>
          <Pill text="Vazgeç" icon="close" onPress={() => setShot('')} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 34 }}>
          <RoundButton icon="close" label="Vazgeç" size={48} onPress={onClose} />
          <Press onPress={take} disabled={busy} accessibilityRole="button" accessibilityLabel="Çek ve gönder" style={{ width: 82, height: 82, borderRadius: 41, borderWidth: 5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.accent }} />
          </Press>
          <RoundButton
            icon="camera-flip-outline"
            label="Kamerayı çevir"
            size={48}
            onPress={() => {
              side = facing === 'front' ? 'back' : 'front';
              setFacing(side);
            }}
          />
        </View>
      )}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}
