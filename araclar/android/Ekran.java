import android.app.Activity;
import android.app.Application;
import android.app.Service;
import android.app.WallpaperColors;
import android.app.WallpaperManager;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Rect;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import java.time.Duration;
import java.util.List;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.shadows.ShadowWallpaperManager;
import org.robolectric.util.ReflectionHelpers;

/** Kenardan geri hareketinin çizerken durması ve titreşim (Touch.kt), duvar kâğıdının değişen rengi (MediaWatch) */
class Ekran {
  /** Rengi istenince verilen, değişince haber veren duvar kâğıdı */
  @Implements(WallpaperManager.class)
  public static class Kagit extends ShadowWallpaperManager {
    static WallpaperColors renk;
    static WallpaperManager.OnColorsChangedListener dinleyen;
    static int soruldu;
    /** Telefonda seçili canlı duvar kâğıdı ve yeri: FLAG_SYSTEM ya da FLAG_LOCK */
    static android.app.WallpaperInfo secili;
    static int nerede;
    @Implementation protected android.app.WallpaperInfo getWallpaperInfo(int which) { return which == nerede ? secili : null; }
    @Implementation protected android.app.WallpaperInfo getWallpaperInfo() { return getWallpaperInfo(WallpaperManager.FLAG_SYSTEM); }
    @Implementation protected WallpaperColors getWallpaperColors(int which) { soruldu++; return which == WallpaperManager.FLAG_SYSTEM ? renk : null; }
    @Implementation protected void addOnColorsChangedListener(WallpaperManager.OnColorsChangedListener l, Handler h) { dinleyen = l; }
    @Implementation protected void removeOnColorsChangedListener(WallpaperManager.OnColorsChangedListener l) { dinleyen = null; }
  }
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  /** Telefonun gezinmesi: GESTURAL_NAVIGATION ya da THREE_BUTTON_NAVIGATION */
  private static Activity ekran(String navigation) throws Exception {
    Class<?> ui = Class.forName("org.robolectric.shadows.SystemUi");
    java.lang.reflect.Method set = ui.getMethod("setNavigationBarBehavior", Class.forName("org.robolectric.shadows.SystemUi$NavigationBarBehavior"));
    set.setAccessible(true);
    set.invoke(ReflectionHelpers.callStaticMethod(ui, "systemUiForDefaultDisplay"), (Object) ReflectionHelpers.getStaticField(ui, navigation));
    Activity a = Robolectric.buildActivity(Activity.class).setup().visible().get();
    Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(200));
    return a;
  }
  /** Gezinme çubuğu isteniyor mu, kenarda kimin olduğu yer */
  private static String hali(Activity a) {
    View decor = a.getWindow().getDecorView();
    int shown = ReflectionHelpers.callInstanceMethod(decor.getWindowInsetsController(), "getRequestedVisibleTypes");
    return ((shown & WindowInsets.Type.navigationBars()) != 0) + " " + decor.getSystemGestureExclusionRects();
  }
  /** Bekletme sanal saatle, karşılaştırma kendi iş parçacığında gerçek saatle geçer: en çok most ms beklenir. Widget'lara giden dokunuşları verir */
  private static String giden(Application app, long most) throws Exception {
    Shadows.shadowOf(app).clearBroadcastIntents();
    Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(1600));
    StringBuilder s = new StringBuilder();
    for (long t = 0; t <= most && s.length() == 0; t += 50) {
      Thread.sleep(50);
      for (Intent i : Shadows.shadowOf(app).getBroadcastIntents()) if (i.hasExtra("clickAction")) s.append(i.getStringExtra("clickAction")).append(' ').append(i.getComponent().getShortClassName()).append(' ').append(i.getIntExtra("widgetId", 0)).append(' ').append(i.getBundleExtra("clickActionData") != null).append(';');
    }
    return s.toString();
  }
  private static void duvar(Application app) throws Exception {
    AppWidgetProviderInfo info = new AppWidgetProviderInfo();
    info.provider = new android.content.ComponentName(app.getPackageName(), app.getPackageName() + ".widget.SuWidget");
    Shadows.shadowOf(AppWidgetManager.getInstance(app)).addInstalledProvidersForProfile(null, info);
    Shadows.shadowOf(AppWidgetManager.getInstance(app)).addBoundWidget(901, info);
    Class<?> module = Class.forName("expo.modules.panom.PanomModuleKt");
    java.lang.reflect.Method colours = module.getMethod("wallpaperOf", android.content.Context.class), last = module.getMethod("lastWallpaperOf", android.content.Context.class);
    Service watch = Robolectric.buildService(Class.forName("expo.modules.panom.MediaWatch").asSubclass(Service.class)).create().get();
    java.lang.reflect.Method connect = watch.getClass().getMethod("onListenerConnected"), leave = watch.getClass().getMethod("onListenerDisconnected");
    boolean none = colours.invoke(null, app).equals(List.of()) && last.invoke(null, app).equals(List.of());
    connect.invoke(watch);
    Kagit.soruldu = 0;
    olsun("rengi olmayan duvar kâğıdına bir kez daha bakılır", none && giden(app, 5000).startsWith("TINT") && Kagit.soruldu == 2);
    Kagit.renk = new WallpaperColors(Color.valueOf(0xFF1D2F5C), Color.valueOf(0xFF6C8FC4), null);
    olsun("duvar kâğıdının renkleri en baskını önce okunur", last.invoke(null, app).equals(List.of("#1D2F5C", "#6C8FC4")));
    WallpaperColors blue = Kagit.renk;
    Kagit.renk = null;
    olsun("telefon rengi söyleyemezse son bilinen giyilir", colours.invoke(null, app).equals(List.of()) && last.invoke(null, app).equals(List.of("#1D2F5C", "#6C8FC4")));
    Kagit.renk = blue;
    Kagit.dinleyen.onColorsChanged(Kagit.renk, WallpaperManager.FLAG_LOCK);
    olsun("kilit ekranınınki sayılmaz", giden(app, 300).isEmpty());
    for (int i = 0; i < 3; i++) Kagit.dinleyen.onColorsChanged(Kagit.renk, WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
    String told = giden(app, 5000);
    olsun("duvar kâğıdı değişince widget'lara bir kez haber gider: " + told, told.matches("TINT \\.widget\\.\\w+ \\d+ true;"));
    watch.onConfigurationChanged(new Configuration());
    Kagit.dinleyen.onColorsChanged(Kagit.renk, WallpaperManager.FLAG_SYSTEM);
    olsun("renk aynıysa haber gitmez", giden(app, 300).isEmpty());
    Kagit.renk = new WallpaperColors(Color.valueOf(0xFF2E7D32), null, null);
    watch.onConfigurationChanged(new Configuration());
    olsun("dinleyici haber vermese de sistemin rengiyle gelir", giden(app, 5000).startsWith("TINT"));
    int sdk = Build.VERSION.SDK_INT;
    ReflectionHelpers.setStaticField(Build.VERSION.class, "SDK_INT", Build.VERSION_CODES.N);
    watch.onConfigurationChanged(new Configuration());
    String old = giden(app, 2500);
    ReflectionHelpers.setStaticField(Build.VERSION.class, "SDK_INT", sdk);
    olsun("rengi bilmeyen eski telefonda hiç bakılmaz", old.isEmpty());
    leave.invoke(watch);
    olsun("dinleyici bırakılır", Kagit.dinleyen == null);
  }
  static void dene(Application app) throws Exception {
    duvar(app);
    java.lang.reflect.Method hold = Class.forName("expo.modules.panom.TouchKt").getMethod("holdEdges", Activity.class, double.class, double.class);
    for (String navigation : new String[] {"GESTURAL_NAVIGATION", "THREE_BUTTON_NAVIGATION"}) {
      boolean buttons = navigation.startsWith("THREE");
      Activity a = ekran(navigation);
      float d = a.getResources().getDisplayMetrics().density;
      String before = hali(a);
      hold.invoke(null, a, 100.0, 452.0);
      List<Rect> board = List.of(new Rect(0, (int) (100 * d), a.getWindow().getDecorView().getWidth(), (int) (452 * d)));
      olsun("çizerken kenar tahtanındır, gezinme " + (buttons ? "düğmeleri yerinde kalır" : "çubuğu gizlenir"), before.equals("true []") && hali(a).equals(buttons + " " + board) && board.get(0).width() > 0);
      hold.invoke(null, a, 0.0, 0.0);
      olsun("bitince eski hâline döner", hali(a).equals(before));
    }
    // Sonraki sahneler yine çubuksuz çizilsin
    Activity a = ekran("NO_NAVIGATION_BAR");
    java.lang.reflect.Method tick = Class.forName("expo.modules.panom.TouchKt").getMethod("tick", Activity.class, String.class);
    int[] felt = new int[3];
    for (int i = 0; i < 3; i++) {
      tick.invoke(null, a, new String[] {"sec", "onay", "uyari"}[i]);
      felt[i] = Shadows.shadowOf(a.getWindow().getDecorView()).lastHapticFeedbackPerformed();
    }
    olsun("seçim, onay ve uyarı ayrı titrer", java.util.Arrays.equals(felt, new int[] {HapticFeedbackConstants.CONTEXT_CLICK, HapticFeedbackConstants.CONFIRM, HapticFeedbackConstants.REJECT}));
  }
}
