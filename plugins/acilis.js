// Expo açılış resmini sürecin yalnızca ilk ekranında bekletir (SplashScreenManager.keepSplashScreenOnScreen). Müzik dinleyicisi süreci
// günlerce yaşattığı için yeniden açılan uygulamada simge hemen sönüyor, sayfa kurulana kadar düz renk kalıyordu.
// Burada her yeni ekranda yeniden bekletilir. `_layout.tsx` her kurulduğunda bırakır; o hiç gelmezse 5 saniyede kendisi gider.
// app.json'da expo-splash-screen'den önce durmalı (sonra yazılan eklenti önce çalışır), R8 kuralı da orada (extraProguardRules).
const { withMainActivity } = require('expo/config-plugins');

const BEFORE = '    SplashScreenManager.registerOnActivity(this)';
const CODE = `    // plugins/acilis.js: Expo holds the splash for the first screen of a process only
    runCatching { SplashScreenManager::class.java.getDeclaredField("keepSplashScreenOnScreen").apply { isAccessible = true }.setBoolean(null, true) }
    android.os.Handler(mainLooper).postDelayed({ SplashScreenManager.hide() }, 5000)
`;

/** Yeri bulunamazsa derleme durur: sessizce eksik kalmasın */
const patch = contents => {
  if (contents.includes('keepSplashScreenOnScreen')) return contents;
  if (contents.split(BEFORE).length !== 2) throw new Error('plugins/acilis.js: MainActivity.kt değişmiş, açılış resmi eklenemedi');
  return contents.replace(BEFORE, CODE + BEFORE);
};

module.exports = config =>
  withMainActivity(config, c => {
    c.modResults.contents = patch(c.modResults.contents);
    return c;
  });
module.exports.patch = patch;
