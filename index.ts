import 'expo-router/entry';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { busyWith } from './src/core/mesgul';
import { fillIn, onWidget } from './src/core/widgets';
import './src/core/zil';

registerWidgetTaskHandler(job => busyWith(async () => void (await Promise.all([onWidget(job), fillIn().catch(() => undefined)]))));
