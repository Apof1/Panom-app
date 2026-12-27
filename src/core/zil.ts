import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { tellPush } from './posta';
import { checkMail } from './widgets';

// Yeni zarf gelince sunucu telefonu içeriksiz bir bildirimle uyandırır; zarfı Panom kendisi alır, uygulama kapalıyken de.
const TASK = 'panom-posta';
if (Platform.OS === 'android') {
  TaskManager.defineTask(TASK, () => checkMail().then(() => undefined, () => undefined));
  Notifications.registerTaskAsync(TASK).catch(() => undefined);
}
/** Bu telefonun bildirim adresini sunucuya söyler. Olmazsa posta yine çeyrekte bir yoklanır */
export async function listen(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId });
  await tellPush(data);
}
