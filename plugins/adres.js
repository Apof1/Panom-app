// Süreç arkada ölmüş ama ekranın kaydı duruyorsa Android ekranı eski adresle kurar, yeni adresi hemen ardından onNewIntent ile verir.
// Expo yüklenmesi bitmeden gelen adresi düşürür (ReactActivityDelegateWrapper.onNewIntent, loadAppReady): widget'taki “+” ana sayfayı açardı.
// Burada ekrana yazılır, `takeAddress` (PanomModule.kt) oradan okur.
const { withMainActivity } = require('expo/config-plugins');

const BEFORE = '  override fun onCreate(';
const CODE = `  // plugins/adres.js: Expo drops an address that comes before the app has loaded
  override fun onNewIntent(intent: android.content.Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

`;

/** Yeri bulunamazsa derleme durur: sessizce eksik kalmasın */
const patch = contents => {
  if (contents.includes('fun onNewIntent')) return contents;
  if (contents.split(BEFORE).length !== 2) throw new Error('plugins/adres.js: MainActivity.kt değişmiş, onNewIntent eklenemedi');
  return contents.replace(BEFORE, CODE + BEFORE);
};

module.exports = config =>
  withMainActivity(config, c => {
    c.modResults.contents = patch(c.modResults.contents);
    return c;
  });
module.exports.patch = patch;
