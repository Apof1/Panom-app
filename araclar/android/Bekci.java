import android.app.Activity;
import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.widget.FrameLayout;
import java.time.Duration;
import java.util.List;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowActivityManager;
import org.robolectric.shadows.ShadowProcess;
import org.robolectric.util.ReflectionHelpers;

/** Açılış bekçisi (Trial.kt), gerçek görünümlerle: camla ya da örgü petle çöken açılıştan sonra uygulama onsuz gelir, başka hiçbir şey onu kapatmaz */
class Bekci {
  private static int pid = 5000;
  private final String ad, gorunum;
  private final Object trial;
  private final Activity a = Robolectric.buildActivity(Activity.class).setup().visible().get();
  private final FrameLayout root = new FrameLayout(a);

  private Bekci(String ad, String gorunum, String trial) throws Exception {
    this.ad = ad;
    this.gorunum = gorunum;
    this.trial = Class.forName("expo.modules.panom.TrialKt").getMethod(trial).invoke(null);
    a.setContentView(root);
    gec(100);
    // Önceki sahneler aynı süreçte onu kullanmıştır
    ol(-1, 0);
    kayit().edit().clear().commit();
  }

  private void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + ad + ": " + what); }
  private static void gec(int ms) { Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms)); }
  private View decor() { return a.getWindow().getDecorView(); }
  private SharedPreferences kayit() { return a.getSharedPreferences((String) ReflectionHelpers.getField(trial, "name"), 0); }
  private boolean izlenmiyor() { return kayit().getInt("pid", -1) == 0; }
  /** Pencere hiç öne gelmeden gizlenir, ViewRootImpl'in yaptığı gibi: önce kaydı değişir, sonra görünümlere söylenir */
  private void gizle() {
    Object info = ReflectionHelpers.getField(decor(), "mAttachInfo");
    ReflectionHelpers.setField(info, "mWindowVisibility", View.GONE);
    decor().dispatchWindowVisibilityChanged(View.GONE);
    ReflectionHelpers.setField(info, "mWindowVisibility", View.VISIBLE);
  }

  /** JavaScript açılırken sorar, izin varsa görünüm ekrana gelir. Gösterildi mi */
  private boolean ac(String update) throws Exception {
    boolean may = (boolean) trial.getClass().getMethod("allows", Context.class, String.class).invoke(trial, a, update);
    if (may) root.addView((View) Class.forName("expo.modules.panom." + gorunum).getConstructors()[0].newInstance(a, Class.forName("expo.modules.kotlin.AppContext").getConstructor().newInstance()), new FrameLayout.LayoutParams(200, 200));
    return may;
  }
  /** Süreç ölür, yenisi doğar: bellek boşalır, disk kalır. reason: telefonun bildiği ölüm nedeni, -1 ise bilmiyor */
  private void ol(int reason, int status) {
    if (reason >= 0) Shadows.shadowOf((ActivityManager) a.getSystemService(Context.ACTIVITY_SERVICE)).addApplicationExitInfo(ShadowActivityManager.ApplicationExitInfoBuilder.newBuilder().setProcessName(a.getPackageName()).setPid(pid).setReason(reason).setStatus(status).build());
    ((Handler) ReflectionHelpers.getField(trial, "clock")).removeCallbacksAndMessages(null);
    ReflectionHelpers.setField(trial, "open", false);
    ReflectionHelpers.setField(trial, "held", true);
    root.removeAllViews();
    ReflectionHelpers.setField(trial, "held", false);
    ShadowProcess.setPid(++pid);
  }
  private void cok() { ol(ApplicationExitInfo.REASON_CRASH_NATIVE, 11); }
  private void oldur() { ol(ApplicationExitInfo.REASON_USER_REQUESTED, 0); }

  private void bak() throws Exception {
    olsun("ilk açılışta gösterilir", ac("a"));
    cok();
    olsun("ilk saniyede bir çökme yeter, sonraki açılışlar onsuz gelir", !ac("a") && !ac("a"));
    oldur();
    olsun("onsuz açılmak onu geri getirmez", !ac("a"));
    boolean back = ac("b");
    cok();
    olsun("yeni güncelleme bir kez daha dener, çökerse yine kapanır", back && !ac("b"));
    PackageInfo apk = Shadows.shadowOf(a.getPackageManager()).getInternalMutablePackageInfo(a.getPackageName());
    apk.lastUpdateTime += 1000;
    olsun("yeni APK baştan başlar", ac("b"));

    int[][] ends = {{ApplicationExitInfo.REASON_CRASH, 0}, {ApplicationExitInfo.REASON_ANR, 0}, {ApplicationExitInfo.REASON_SIGNALED, 6}, {ApplicationExitInfo.REASON_UNKNOWN, 0}, {-1, 0}, {ApplicationExitInfo.REASON_SIGNALED, 9}, {ApplicationExitInfo.REASON_LOW_MEMORY, 0}, {ApplicationExitInfo.REASON_FREEZER, 0}, {ApplicationExitInfo.REASON_OTHER, 0}};
    StringBuilder open = new StringBuilder();
    for (int i = 0; i < ends.length; i++) {
      if (i > 0) ac("neden" + i);
      ol(ends[i][0], ends[i][1]);
      open.append(ac(i > 0 ? "neden" + i : "b") ? 1 : 0);
      oldur();
    }
    olsun("çökme, donma ve nedeni bilinmeyen ölüm kapatır; telefonun öldürmesi kapatmaz: " + open, open.toString().equals("000001111"));

    StringBuilder kills = new StringBuilder();
    for (int i = 0; i < 4; i++) {
      kills.append(ac("c") ? 1 : 0);
      oldur();
    }
    olsun("ekrandayken üst üste üç kez öldürülünce de onsuz açılır: " + kills, kills.toString().equals("1110"));

    boolean quick = true;
    for (int i = 0; i < 5; i++) {
      quick &= ac("d") && !izlenmiyor();
      if (i % 2 == 0) decor().dispatchWindowFocusChanged(false);
      else gizle();
      quick &= izlenmiyor();
      oldur();
    }
    olsun("beş kez açıp hemen çıkmak onu kapatmaz", quick && ac("d"));
    decor().dispatchWindowFocusChanged(false);
    // Çıkınca hemen yazılır: donup öldürülen süreç sonradan yazamaz
    boolean clean = izlenmiyor();
    ol(-1, 0);
    olsun("arkada donup ölmek çökme değildir", clean && ac("d"));
    decor().dispatchWindowFocusChanged(false);
    decor().dispatchWindowFocusChanged(true);
    cok();
    olsun("çıkıp geri gelince yine beklenir", !ac("d"));

    ac("e");
    // Çalışırken gelen güncelleme: JavaScript aynı süreçte baştan başlar
    boolean live = ac("f");
    cok();
    olsun("çalışırken yenilenen uygulama çökerse de bilinir", live && !ac("f"));
    ac("g");
    root.removeAllViews();
    cok();
    olsun("yalnız sayfası değişen görünüm bekçiyi göndermez", !ac("g"));

    // Hareket kapalı: kare çizilmese de süre dolar
    ac("h");
    gec(8100);
    cok();
    olsun("sekiz saniye durduysa sonraki çökme ondan bilinmez", ac("h"));
    gec(8100);
    // Uygulama saatlerdir açık, yeni ekran kodu aynı süreçte devreye giriyor
    ac("j");
    cok();
    olsun("durmuş olmak yeni güncellemeye geçmez, onunla yine beklenir", !ac("j"));
    oldur();
    int sdk = Build.VERSION.SDK_INT;
    ReflectionHelpers.setStaticField(Build.VERSION.class, "SDK_INT", Build.VERSION_CODES.Q);
    ac("i");
    oldur();
    boolean old = ac("i");
    ReflectionHelpers.setStaticField(Build.VERSION.class, "SDK_INT", sdk);
    olsun("ölüm nedenini söylemeyen Android 10'da en kötüsü sayılır", !old);
    oldur();
    a.finish();
  }

  /** Ayardan açık kalan "Arkada duvar kâğıdı" da her açılışta gelir */
  private void duvar() throws Exception {
    trial.getClass().getMethod("allows", Context.class, String.class).invoke(trial, a, "duvar");
    Class.forName("expo.modules.panom.GlassKt").getMethod("showWallpaper", Activity.class, List.class, float.class).invoke(null, a, List.of(0xFF6E8A90, 0xFF50666B, 0xFF0C1C1F), 0.72f);
    cok();
    olsun("arkasında duvar kâğıdıyla çöken uygulama sonra düz açılır", !ac("duvar"));
    oldur();
    a.finish();
  }

  static void dene() throws Exception {
    new Bekci("cam", "GlassPage", "getGlassTrial").bak();
    new Bekci("cam", "GlassPage", "getGlassTrial").duvar();
    new Bekci("pet", "PetView", "getPetTrial").bak();
  }
}
