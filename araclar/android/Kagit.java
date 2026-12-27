import android.app.Activity;
import android.app.Application;
import android.app.Service;
import android.app.WallpaperColors;
import android.app.WallpaperInfo;
import android.app.WallpaperManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ResolveInfo;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.os.Binder;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.view.Display;
import android.view.SurfaceHolder;
import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;
import org.robolectric.Robolectric;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.annotation.RealObject;
import org.robolectric.shadows.ShadowDisplay;
import org.robolectric.util.ReflectionHelpers;
import org.robolectric.util.ReflectionHelpers.ClassParameter;

/** Gökyüzü duvar kâğıdı (Paper.kt), Android 17'nin kendi motoruna takılı: gelişi, gizlenmesi, yeni gök, değişen boy, ölüp dirilmesi. Göklerin resmi gok.png'de */
class Kagit {
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  private static void don() { Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(20)); }

  /** Yüzeye çizilen kareler. Robolectric'in Surface.lockCanvas'ı boş bir tuval verir, burada gerçek resme çizilir */
  @Implements(className = "com.android.internal.view.BaseSurfaceHolder", isInAndroidSdk = false)
  public static class Yuzey {
    private static final List<Bitmap> kareler = new ArrayList<>();
    @RealObject Object gercek;
    private Bitmap acik;
    @Implementation protected Canvas internalLockCanvas(Rect dirty, boolean hardware) {
      Rect frame = ((SurfaceHolder) gercek).getSurfaceFrame();
      if (!(boolean) ReflectionHelpers.callInstanceMethod(gercek, "onAllowLockCanvas") || !((SurfaceHolder) gercek).getSurface().isValid()) return null;
      acik = Bitmap.createBitmap(frame.width(), frame.height(), Bitmap.Config.ARGB_8888);
      return new Canvas(acik);
    }
    @Implementation protected void unlockCanvasAndPost(Canvas canvas) { synchronized (kareler) { kareler.add(acik); } }
    /** Son bakıştan beri çizilenler */
    static List<Bitmap> al() { synchronized (kareler) { List<Bitmap> all = new ArrayList<>(kareler); kareler.clear(); return all; } }
  }

  /** Açık ekran: kapalıyken Android duvar kâğıdına göründüğünü söylemez */
  @Implements(Display.class)
  public static class Acik extends ShadowDisplay {
    @Implementation protected int getCommittedState() { return Display.STATE_ON; }
  }

  /** Telefonun duvar kâğıdı servisi gibi bağlanan bir gök */
  private static class Duvar {
    Object engine, sky;
    final List<WallpaperColors> renkler = new ArrayList<>();

    Duvar(boolean preview) throws Exception {
      Service service = Robolectric.buildService(Class.forName("expo.modules.panom.Paper").asSubclass(Service.class)).create().get();
      IBinder binder = service.onBind(new Intent("android.service.wallpaper.WallpaperService"));
      Class<?> type = Class.forName("android.service.wallpaper.IWallpaperConnection");
      IBinder token = new Binder();
      Object connection = Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[] {type}, (self, method, args) -> {
        switch (method.getName()) {
          case "asBinder": return token;
          case "hashCode": return token.hashCode();
          case "equals": return self == args[0];
          case "attachEngine": engine = args[0]; return null;
          case "onWallpaperColorsChanged": renkler.add((WallpaperColors) args[0]); return null;
          default: return null;
        }
      });
      for (Method m : binder.getClass().getMethods())
        if (m.getName().equals("attach")) {
          m.setAccessible(true);
          m.invoke(binder, connection, new Binder(), 2013, preview, -1, -1, new Rect(), 0, 1, null, null);
          break;
        }
      don();
      sky = ReflectionHelpers.getField(engine, "mEngine");
    }
    void gorun(boolean on) throws Exception {
      engine.getClass().getMethod("setVisibility", boolean.class).invoke(engine, on);
      don();
    }
    void git() throws Exception {
      engine.getClass().getMethod("destroy").invoke(engine);
      don();
    }
    /** En son çizilen kare; öncekinden beri yenisi yoksa null */
    Bitmap kare() {
      List<Bitmap> all = Yuzey.al();
      return all.isEmpty() ? null : all.get(all.size() - 1);
    }
    /** Ressam işini bitirene kadar gelen kareler */
    List<Bitmap> kareler() throws Exception {
      for (long end = System.currentTimeMillis() + 1500; System.currentTimeMillis() < end; Thread.sleep(20)) don();
      return Yuzey.al();
    }
  }

  private static Method kotlin(String name) throws Exception {
    for (Method m : Class.forName("expo.modules.panom.PaperKt").getDeclaredMethods()) if (m.getName().equals(name)) { m.setAccessible(true); return m; }
    throw new NoSuchMethodException(name);
  }
  /** JavaScript'in verdiği yeni gök; resmi hazır olana kadar bekler */
  private static void ver(Context c, JSONObject gok) throws Exception {
    CountDownLatch done = new CountDownLatch(1);
    kotlin("keepPaper").invoke(null, c, gok.getString("svg"), gok.getString("key"), gok.getString("colors"), (kotlin.jvm.functions.Function0<kotlin.Unit>) () -> { done.countDown(); return kotlin.Unit.INSTANCE; });
    olsun(gok.getString("ad") + " göğü resim oldu", done.await(20, TimeUnit.SECONDS));
    don();
  }
  private static Map<?, ?> simdi(Context c) throws Exception { return (Map<?, ?>) kotlin("paperNow").invoke(null, c); }
  private static Bitmap ciz(JSONObject gok) throws Exception { return (Bitmap) kotlin("render").invoke(null, gok.getString("svg")); }
  private static JSONObject bul(JSONArray gokler, String ad) throws Exception {
    for (int i = 0; i < gokler.length(); i++) if (gokler.getJSONObject(i).getString("ad").equals(ad)) return gokler.getJSONObject(i);
    throw new IllegalArgumentException(ad);
  }
  /** İki resim ortalama kaç basamak ayrı, 0-255 */
  private static double fark(Bitmap a, Bitmap b) {
    Bitmap x = Bitmap.createScaledBitmap(a, 54, 120, true), y = Bitmap.createScaledBitmap(b, 54, 120, true);
    long sum = 0;
    for (int i = 0; i < 54 * 120; i++) {
      int p = x.getPixel(i % 54, i / 54), q = y.getPixel(i % 54, i / 54);
      sum += Math.abs(Color.red(p) - Color.red(q)) + Math.abs(Color.green(p) - Color.green(q)) + Math.abs(Color.blue(p) - Color.blue(q));
    }
    return Math.round(sum / (54 * 120 * 0.3)) / 10.0;
  }
  private static int uyandirilan(Application app) {
    int n = 0;
    for (Intent i : Shadows.shadowOf(app).getBroadcastIntents()) if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(i.getAction())) n++;
    Shadows.shadowOf(app).clearBroadcastIntents();
    return n;
  }

  private static WallpaperInfo panom;
  /** Seçicide görünen adı ve resmi, onay sayfası */
  private static void secim(Application app) throws Exception {
    ServiceInfo service = new ServiceInfo();
    service.packageName = app.getPackageName();
    service.name = "expo.modules.panom.Paper";
    service.applicationInfo = app.getApplicationInfo();
    service.metaData = new Bundle();
    service.metaData.putInt("android.service.wallpaper", app.getResources().getIdentifier("panom_gok", "xml", app.getPackageName()));
    ResolveInfo found = new ResolveInfo();
    found.serviceInfo = service;
    WallpaperInfo info = panom = new WallpaperInfo(app, found);
    Drawable small = info.loadThumbnail(app.getPackageManager());
    olsun("telefonun listesinde resmi var", small != null && small.getIntrinsicWidth() > 200 && small.getIntrinsicHeight() > small.getIntrinsicWidth() * 2);
    StringBuilder chosen = new StringBuilder();
    for (int which : new int[] {0, WallpaperManager.FLAG_SYSTEM, WallpaperManager.FLAG_LOCK}) {
      Ekran.Kagit.secili = which == 0 ? null : info;
      Ekran.Kagit.nerede = which;
      chosen.append(simdi(app).get("on")).append(' ');
    }
    Ekran.Kagit.secili = null;
    olsun("ana ekranda da kilitte de seçili olduğu telefondan öğrenilir: " + chosen, chosen.toString().equals("false true true "));
    org.robolectric.shadows.ShadowApplication shadow = Shadows.shadowOf(app);
    shadow.checkActivities(true);
    Method choose = kotlin("choosePaper");
    boolean none = (boolean) choose.invoke(null, app);
    String[] actions = {"android.service.wallpaper.LIVE_WALLPAPER_CHOOSER", "android.service.wallpaper.CHANGE_LIVE_WALLPAPER"};
    String[] opened = new String[2];
    for (int i = 0; i < 2; i++) {
      ComponentName page = new ComponentName("com.android.wallpaper.livepicker", "Sayfa" + i);
      Shadows.shadowOf(app.getPackageManager()).addActivityIfNotPresent(page);
      IntentFilter filter = new IntentFilter(actions[i]);
      filter.addCategory(Intent.CATEGORY_DEFAULT);
      Shadows.shadowOf(app.getPackageManager()).addIntentFilterForActivity(page, filter);
      if ((boolean) choose.invoke(null, app)) {
        Intent sent = shadow.getNextStartedActivity();
        ComponentName paper = sent.getParcelableExtra("android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT");
        opened[i] = sent.getAction() + (paper == null ? "" : " " + paper.getShortClassName());
      }
      shadow.clearNextStartedActivities();
    }
    shadow.checkActivities(false);
    olsun("onay sayfası yoksa liste açılır, o da yoksa söylenir: " + opened[1], !none && actions[0].equals(opened[0]) && (actions[1] + " expo.modules.panom.Paper").equals(opened[1]));
  }

  private static void omur(Application app, JSONArray gokler) throws Exception {
    Map<?, ?> first = simdi(app);
    olsun("seçilmemişken istenmez, boyu ekranınki: " + first, first.get("on").equals(false) && first.get("key").equals("") && (int) first.get("width") > 1000 && (int) first.get("height") > 2 * (int) first.get("width"));
    uyandirilan(app);
    Duvar once = new Duvar(true);
    Bitmap plain = once.kare();
    olsun("resmi yokken göğün renkleri görünür, siyah değil; bir widget uyandırılır", Color.luminance(plain.getPixel(500, 10)) > 0.05 && Color.luminance(plain.getPixel(500, 2300)) > Color.luminance(plain.getPixel(500, 10)) && uyandirilan(app) == 1 && simdi(app).get("on").equals(true));
    once.git();
    olsun("gösterimden çıkınca yine istenmez", simdi(app).get("on").equals(false));

    JSONObject ogle = bul(gokler, "ogle"), bulutlu = bul(gokler, "bulutlu"), batis = bul(gokler, "batis"), gece = bul(gokler, "gece");
    Duvar d = new Duvar(false);
    d.kare();
    d.gorun(true);
    ver(app, ogle);
    List<Bitmap> frames = d.kareler();
    Bitmap ogleResmi = ciz(ogle), bulutluResmi = ciz(bulutlu), batisResmi = ciz(batis), geceResmi = ciz(gece);
    olsun("ilk gök renklerin içinden belirir: " + frames.size() + " kare, son " + fark(frames.get(frames.size() - 1), ogleResmi), frames.size() > 5 && fark(frames.get(frames.size() - 1), ogleResmi) < 1);
    WallpaperColors told = ReflectionHelpers.callInstanceMethod(d.sky, "onComputeColors");
    olsun("koyu yazı istenmez", (told.getColorHints() & WallpaperColors.HINT_SUPPORTS_DARK_TEXT) == 0);
    olsun("kullanımda, anahtarı biliniyor", simdi(app).get("on").equals(true) && simdi(app).get("key").equals(ogle.getString("key")));

    d.gorun(false);
    d.gorun(true);
    olsun("ana ekrana dönüş hiçbir şey çizdirmez", d.kareler().isEmpty());

    d.gorun(false);
    ver(app, bulutlu);
    boolean quiet = d.kareler().isEmpty();
    d.gorun(true);
    frames = d.kareler();
    double start = fark(frames.get(0), ogleResmi), last = fark(frames.get(frames.size() - 1), bulutluResmi);
    olsun("yeni gök gizliyken bekler, görününce eskisi ona dönüşür: " + frames.size() + " kare, ilk " + start + ", son " + last, quiet && frames.size() > 5 && start < fark(ogleResmi, bulutluResmi) / 2 && last < 1);
    olsun("dönüşme bir kez olur", d.kareler().isEmpty());

    ver(app, batis);
    d.kareler();
    olsun("akşam olunca da telefona renk söylenmez: açık uygulamaları baştan başlatırdı", d.renkler.isEmpty() && told.equals(ReflectionHelpers.callInstanceMethod(d.sky, "onComputeColors")));
    File[] kept = app.getNoBackupFilesDir().listFiles((x, name) -> name.startsWith("gok-"));
    olsun("en çok son iki resim durur: " + java.util.Arrays.toString(kept), kept.length <= 2);

    // Telefon yan döner, sonra yeniden dik
    int w = (int) first.get("width"), h = (int) first.get("height");
    d.gorun(false);
    for (int turn = 0; turn < 2; turn++) {
      RuntimeEnvironment.setQualifiers(turn == 0 ? "+land" : "+port");
      ReflectionHelpers.callInstanceMethod(Class.forName("android.service.wallpaper.WallpaperService$Engine"), d.sky, "updateSurface", ClassParameter.from(boolean.class, true), ClassParameter.from(int.class, 0), ClassParameter.from(boolean.class, true));
      don();
      Bitmap b = d.kare();
      olsun("boy değişince hemen yeniden çizilir, boş yer kalmaz: " + b.getWidth() + "x" + b.getHeight(), b.getWidth() == (turn == 0 ? h : w) && Color.luminance(b.getPixel(3, 3)) > 0.02 && Color.luminance(b.getPixel(b.getWidth() - 3, b.getHeight() - 3)) > 0.005);
      if (turn == 0) olsun("yan dönen uygulamanın arkasındaki boy sayılmaz", simdi(app).get("width").equals(w));
      else olsun("dik dönünce gök eskisi gibi: " + fark(b, batisResmi), fark(b, batisResmi) < 1);
    }

    // Dönüşürken yüzey elinden alınır
    d.gorun(true);
    d.kareler();
    ver(app, gece);
    Thread.sleep(200);
    long at = System.currentTimeMillis();
    d.git();
    olsun("dönüşürken kapanınca beklemeden bırakır: " + (System.currentTimeMillis() - at) + " ms", System.currentTimeMillis() - at < 1000);

    Duvar yeni = new Duvar(false);
    Bitmap back = yeni.kare();
    olsun("durdurulup yeniden açılınca ilk karesi son gök: " + fark(back, geceResmi), fark(back, geceResmi) < 1);
    yeni.gorun(true);
    olsun("arkasından başka kare gelmez", yeni.kareler().isEmpty());
    ReflectionHelpers.callStaticMethod(android.animation.ValueAnimator.class, "setDurationScale", ClassParameter.from(float.class, 0f));
    ver(app, ogle);
    frames = yeni.kareler();
    ReflectionHelpers.callStaticMethod(android.animation.ValueAnimator.class, "setDurationScale", ClassParameter.from(float.class, 1f));
    olsun("animasyonlar kapalıysa doğrudan geçer: " + frames.size() + " kare", frames.size() == 1 && fark(frames.get(0), ogleResmi) < 1);
    yeni.git();

    for (File x : app.getNoBackupFilesDir().listFiles((x, name) -> name.startsWith("gok-"))) try { java.nio.file.Files.delete(x.toPath()); } catch (Exception e) { System.out.println("    " + e); }
    uyandirilan(app);
    Duvar son = new Duvar(false);
    Bitmap lost = son.kare();
    olsun("resmi silinmişse son renkleri kalır, yenisi istenir", Color.blue(lost.getPixel(500, 10)) > 120 && uyandirilan(app) == 1 && simdi(app).get("key").equals("") && simdi(app).get("on").equals(true));
    son.git();
  }

  private static int boyanan(Application app) {
    int n = 0;
    for (Intent i : Shadows.shadowOf(app).getBroadcastIntents()) if ("TINT".equals(i.getStringExtra("clickAction"))) n++;
    Shadows.shadowOf(app).clearBroadcastIntents();
    return n;
  }
  /** Göğün rengini giyen tema telefona sormaz, göğün kendisinden öğrenir */
  private static void renk(Application app, JSONArray gokler) throws Exception {
    Method own = Class.forName("expo.modules.panom.PanomModuleKt").getMethod("wallpaperOf", Context.class);
    Ekran.Kagit.secili = panom;
    Ekran.Kagit.nerede = WallpaperManager.FLAG_SYSTEM;
    StringBuilder told = new StringBuilder();
    boolean same = true;
    boyanan(app);
    for (String ad : new String[] {"ogle", "bulutlu", "batis", "alaca", "gece"}) {
      JSONObject gok = bul(gokler, ad);
      ver(app, gok);
      told.append(boyanan(app));
      same &= String.join(",", (List<String>) own.invoke(null, app)).equalsIgnoreCase(gok.getString("colors"));
    }
    olsun("göğün hâli dönünce rengini giyen widget'lara bir kez haber gider: " + told, told.toString().matches("[01]0101"));
    olsun("tema göğün kendi rengini giyer", same);
    Ekran.Kagit.nerede = WallpaperManager.FLAG_LOCK;
    olsun("gök yalnız kilit ekranındaysa ana ekranın kâğıdına bakılır", ((List<?>) own.invoke(null, app)).isEmpty());
    Ekran.Kagit.secili = null;
  }

  private static int[] pikseller(Bitmap b) {
    int[] all = new int[b.getWidth() * b.getHeight()];
    b.getPixels(all, 0, b.getWidth(), 0, 0, b.getWidth(), b.getHeight());
    return all;
  }
  private static File son(Application app) { return new File(app.getNoBackupFilesDir(), app.getSharedPreferences("panom.gok", 0).getString("resim", "")); }
  /** Saklanan resim çizilenin aynısıdır; önceki sürümün PNG'si de okunur, yenisi gelince silinir */
  private static void bicim(Application app, JSONArray gokler) throws Exception {
    boolean same = true;
    long most = 0;
    for (String ad : new String[] {"gece", "ogle", "yagmur"}) {
      ver(app, bul(gokler, ad));
      same &= java.util.Arrays.equals(pikseller(android.graphics.BitmapFactory.decodeFile(son(app).getPath())), pikseller(ciz(bul(gokler, ad))));
      most = Math.max(most, son(app).length());
    }
    olsun("saklanan resim çizilenin aynısı, geçişi basamaklanmaz; en büyüğü " + most / 1024 + " KB", same);
    File old = new File(app.getNoBackupFilesDir(), "gok-1.png");
    try (FileOutputStream out = new FileOutputStream(old)) { ciz(bul(gokler, "batis")).compress(Bitmap.CompressFormat.PNG, 100, out); }
    app.getSharedPreferences("panom.gok", 0).edit().putString("resim", old.getName()).commit();
    Duvar d = new Duvar(false);
    Bitmap first = d.kare();
    d.git();
    ver(app, bul(gokler, "ogle"));
    olsun("önceki sürümün resmi gösterilir, yenisi gelince silinir", fark(first, ciz(bul(gokler, "batis"))) < 1 && !old.exists() && son(app).exists());
  }

  /** "Arkada duvar kâğıdı": göğün önünde uygulamanın zemini (Glass.kt). Beyaz yazının en zayıf karşıtlığını verir */
  private static double arka(Activity a, Canvas out, JSONObject gok, int which) throws Exception {
    String[] colors = gok.getString("colors").split(",");
    Ekran.Kagit.renk = new WallpaperColors(Color.valueOf(Color.parseColor(colors[0])), Color.valueOf(Color.parseColor(colors[1])), Color.valueOf(Color.parseColor(colors[2])));
    JSONArray ground = gok.getJSONArray("zemin").getJSONArray(which);
    Class.forName("expo.modules.panom.GlassKt").getMethod("showWallpaper", Activity.class, List.class, float.class).invoke(null, a, List.of(Color.parseColor(ground.getString(0)), Color.parseColor(ground.getString(1)), Color.parseColor(ground.getString(2))), 0.72f);
    Bitmap sky = Bitmap.createScaledBitmap(ciz(gok), 270, 600, true), veil = Bitmap.createBitmap(270, 600, Bitmap.Config.ARGB_8888);
    Drawable d = a.getWindow().getDecorView().getBackground();
    d.setBounds(0, 0, 270, 600);
    d.draw(new Canvas(veil));
    new Canvas(sky).drawBitmap(veil, 0, 0, null);
    Bitmap small = Bitmap.createScaledBitmap(sky, 27, 60, true);
    double worst = 21;
    for (int i = 0; i < 27 * 60; i++) worst = Math.min(worst, 1.05 / (Color.luminance(small.getPixel(i % 27, i / 27)) + 0.05));
    out.drawBitmap(sky, 0, 0, null);
    return worst;
  }

  /** Örnek ana ekran: simgeler, adları, alttaki dört simge */
  private static void simgeler(Canvas c) {
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    int[] hues = {0xFFF4F6F8, 0xFF4F8CFF, 0xFF5BC46B, 0xFFF2A33A, 0xFFE2574C, 0xFF2BA8A0, 0xFFFFFFFF, 0xFF3A3F47};
    String[] apps = {"Galeri", "Kamera", "Ayarlar", "Müzik", "Mesajlar", "Haritalar", "Takvim", "Notlar", "Hesap", "Hava", "Dosyalar", "Spotify", "YouTube", "Instagram", "WhatsApp", "Telegram", "Mağaza", "Saat", "Pusula", "Radyo", "Kitaplar", "Sağlık", "Chrome", "Gmail"};
    p.setTextAlign(Paint.Align.CENTER);
    p.setTextSize(33);
    for (int i = 0; i < 28; i++) {
      float x = 180 + (i % 4) * 240, y = i < 24 ? 190 + i / 4 * 300 : 2110;
      p.setColor(hues[i * 3 % 8]);
      c.drawRoundRect(x - 78, y, x + 78, y + 156, 42, 42, p);
      p.setColor(Color.WHITE);
      if (i < 24) c.drawText(apps[i], x, y + 206, p);
    }
    p.setTextSize(40);
    c.drawText("22:09", 120, 86, p);
  }

  static void dene(Application app, File dir, JSONArray gokler) throws Exception {
    secim(app);
    omur(app, gokler);
    renk(app, gokler);
    bicim(app, gokler);
    int n = gokler.length();
    long time = 0;
    Bitmap sheet = Bitmap.createBitmap(8 * 278, (n + 7) / 8 * 608, Bitmap.Config.ARGB_8888);
    Canvas all = new Canvas(sheet);
    for (int i = 0; i < n; i++) {
      long at = System.nanoTime();
      Bitmap b = ciz(gokler.getJSONObject(i));
      time += System.nanoTime() - at;
      if (i % 2 == 0) simgeler(new Canvas(b));
      all.drawBitmap(Bitmap.createScaledBitmap(b, 270, 600, true), i % 8 * 278, i / 8 * 608, null);
      if (i == 0) System.out.printf("  gök: %dx%d, bellekte %.1f MB%n", b.getWidth(), b.getHeight(), b.getAllocationByteCount() / 1048576.0);
    }
    System.out.println("  bir çizim ortalama " + time / n / 1000000 + " ms");
    try (FileOutputStream out = new FileOutputStream(new File(dir, "gok.png"))) { sheet.compress(Bitmap.CompressFormat.PNG, 100, out); }
    sheet.eraseColor(0);
    Activity a = Robolectric.buildActivity(Activity.class).setup().visible().get();
    double worst = 21;
    for (int i = 0; i < 2 * n && i < 16; i++) {
      all.save();
      all.translate(i % 8 * 278, i / 8 * 608);
      worst = Math.min(worst, arka(a, all, gokler.getJSONObject(new int[] {0, 2, 4, 6, 8, 10, 11, 12}[i % 8]), i / 8));
      all.restore();
    }
    Ekran.Kagit.renk = null;
    olsun(String.format("uygulamanın arkasında bu gök varken yazı okunur, karşıtlık en az %.1f", worst), worst > 4.5);
    try (FileOutputStream out = new FileOutputStream(new File(dir, "gok-arka.png"))) { sheet.compress(Bitmap.CompressFormat.PNG, 100, out); }
  }
}
