import android.app.Activity;
import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;

/** Başka uygulamadan paylaşma ve simgeye uzun basınca çıkanlar (Share.kt) */
class Paylas {
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  private static String baglanti(Application app, String subject, String text) throws Exception {
    Intent share = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, subject).putExtra(Intent.EXTRA_TEXT, text);
    Activity a = Robolectric.buildActivity(Class.forName("expo.modules.panom.ShareActivity").asSubclass(Activity.class), share).create().get();
    Intent next = Shadows.shadowOf(a).getNextStartedActivity();
    if (!a.isFinishing() || !app.getPackageName().equals(next.getPackage())) return "kapanmadı ya da dışarı açıldı";
    return next.getData().getQueryParameter("metin");
  }
  static void dene(Application app) throws Exception {
    olsun("başlık ve adres alt alta gelir", "Bir sayfa & şey\nhttps://ornek.com/a?b=1&c=ç".equals(baglanti(app, "Bir sayfa & şey", "https://ornek.com/a?b=1&c=ç")));
    olsun("yalnız yazı, tekrar eden başlık yazılmaz", "Merhaba".equals(baglanti(app, null, " Merhaba ")) && "Bak: Merhaba".equals(baglanti(app, "Merhaba", "Bak: Merhaba")));
    olsun("uzun yazı 2000 karakterde kesilir, boş paylaşım boş açılır", baglanti(app, null, "a".repeat(9000)).length() == 2000 && "".equals(baglanti(app, null, null)));
    // Şarkı yalnızca paylaş menüsünden gelince kendiliğinden gider: bunu bir kez, hemen ardından söyler
    java.lang.reflect.Method taken = Class.forName("expo.modules.panom.ShareKt").getMethod("takeShared");
    boolean fresh = (boolean) taken.invoke(null), again = (boolean) taken.invoke(null);
    baglanti(app, null, "https://open.spotify.com/track/x");
    android.os.SystemClock.sleep(61000);
    olsun("paylaşıldığını bir kez ve hemen söyler", fresh && !again && !(boolean) taken.invoke(null));
    // Çalma listesine dokununca hem widget'ın işi yapılır hem Spotify açılır
    android.content.ComponentName spotify = new android.content.ComponentName("com.spotify.music", "Ana");
    org.robolectric.shadows.ShadowPackageManager apps = Shadows.shadowOf(app.getPackageManager());
    apps.addActivityIfNotPresent(spotify);
    apps.addIntentFilterForActivity(spotify, new android.content.IntentFilter(Intent.ACTION_MAIN) {{ addCategory(Intent.CATEGORY_LAUNCHER); }});
    android.content.IntentFilter page = new android.content.IntentFilter(Intent.ACTION_VIEW);
    page.addDataScheme("spotify"); page.addCategory(Intent.CATEGORY_DEFAULT);
    apps.addIntentFilterForActivity(spotify, page);
    for (String link : new String[] { "spotify:playlist:a", null }) {
      Shadows.shadowOf(app).clearBroadcastIntents();
      Intent tap = new Intent().setData(android.net.Uri.parse("rnwidget://x/ListeWidget/7/2")).putExtra("provider", "com.panom.widgets.widget.ListeWidget").putExtra("open", "com.spotify.music").putExtra("page", link).putExtra("widgetId", 7).putExtra("clickAction", "PLAY");
      Activity a = Robolectric.buildActivity(Class.forName("expo.modules.panom.TapActivity").asSubclass(Activity.class), tap).create().get();
      Intent next = Shadows.shadowOf(a).getNextStartedActivity();
      java.util.List<Intent> sent = Shadows.shadowOf(app).getBroadcastIntents();
      Intent b = sent.get(0);
      olsun("dokunuş widget'a geçer, Spotify açılır: " + (link == null ? "uygulama" : link), sent.size() == 1 && (app.getPackageName() + ".WIDGET_CLICK").equals(b.getAction()) && "PLAY".equals(b.getStringExtra("clickAction")) && b.getIntExtra("widgetId", 0) == 7 && "rnwidget://x/ListeWidget/7/2".equals(b.getDataString()) && a.isFinishing() && (link == null ? spotify.equals(next.getComponent()) : link.equals(next.getDataString()) && "com.spotify.music".equals(next.getPackage())));
    }
    // Spotify yoksa şarkının sayfası tarayıcıda açılır
    Intent plak = new Intent().setData(android.net.Uri.parse("rnwidget://x/IkimizWidget/7/2")).putExtra("provider", "com.panom.widgets.widget.IkimizWidget").putExtra("open", "com.olmayan").putExtra("page", "https://open.spotify.com/track/x");
    Intent web = Shadows.shadowOf(Robolectric.buildActivity(Class.forName("expo.modules.panom.TapActivity").asSubclass(Activity.class), plak).create().get()).getNextStartedActivity();
    olsun("uygulaması olmayan bağlantı tarayıcıda açılır", web != null && web.getPackage() == null && "https://open.spotify.com/track/x".equals(web.getDataString()));
    Class.forName("expo.modules.panom.ShareKt").getMethod("putShortcuts", Context.class).invoke(null, app);
    StringBuilder s = new StringBuilder();
    for (ShortcutInfo i : app.getSystemService(ShortcutManager.class).getDynamicShortcuts()) s.append(i.getShortLabel()).append(' ').append(i.getIntent().getData()).append("; ");
    olsun("simge kısayolları: " + s, s.toString().contains("İş ekle panom://ekle?tur=is") && s.toString().contains("Not ekle panom://ekle?tur=not") && s.toString().contains("Bardak su panom://?su=1"));
  }
}
