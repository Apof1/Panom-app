import android.app.Activity;
import android.app.Application;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Parcel;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.Veri;
import com.facebook.react.bridge.WritableMap;
import com.reactnativeandroidwidget.RNWidget;
import com.reactnativeandroidwidget.RNWidgetCollectionService;
import com.reactnativeandroidwidget.RNWidgetImageProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.annotation.RealObject;
import org.robolectric.shadows.ShadowAppWidgetManager;
import org.robolectric.shadows.SensorEventBuilder;
import org.robolectric.shadows.ShadowBuild;
import org.robolectric.shadows.ShadowChoreographer;
import org.robolectric.shadows.ShadowSensor;
import org.robolectric.util.ReflectionHelpers;

/**
 * Widget'ı gerçek Android 17 kodunun içinde kurar ve istenen anlarda resmini çeker. Telefon gerekmez.
 * Girdi: araclar/cikti/android/sahne.json (sahne.ts yazar). Çıktı: aynı klasörde <ad>.png, kareler yan yana.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 37, application = Application.class, qualifiers = "w392dp-h872dp-440dpi", shadows = {Sahne.Yonetici.class, Sahne.Ev.class, Sahne.Satirlar.class, Ekran.Kagit.class, Kagit.Yuzey.class, Kagit.Acik.class})
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class Sahne {
  /** Sistemdeki gibi: küçük güncelleme saklananla birleşir, ana ekrana hep bütünü gider */
  @Implements(AppWidgetManager.class)
  public static class Yonetici extends ShadowAppWidgetManager {
    @Implementation
    protected void noteAppWidgetTapped(int id) {}

    static final Map<Integer, RemoteViews> son = new HashMap<>();
    static final Map<Integer, AppWidgetHostView> ekran = new HashMap<>();

    static RemoteViews kopya(RemoteViews v) {
      Parcel p = Parcel.obtain();
      try {
        v.writeToParcel(p, 0);
        p.setDataPosition(0);
        return new RemoteViews(p);
      } finally {
        p.recycle();
      }
    }

    private static void goster(int id, RemoteViews v) {
      if (Looper.myLooper() == Looper.getMainLooper()) ekran.get(id).updateAppWidget(v);
      else new Handler(Looper.getMainLooper()).post(() -> ekran.get(id).updateAppWidget(v));
    }

    @Implementation
    protected void updateAppWidget(int id, RemoteViews v) {
      son.put(id, v);
      goster(id, kopya(v));
    }

    @Implementation
    protected void partiallyUpdateAppWidget(int[] ids, RemoteViews v) {
      for (int id : ids) {
        ReflectionHelpers.callInstanceMethod(son.get(id), "mergeRemoteViews", ReflectionHelpers.ClassParameter.from(RemoteViews.class, kopya(v)));
        goster(id, kopya(son.get(id)));
      }
    }
  }

  /** Robolectric'in taklidi yerine Android'in kendi ana ekran görünümü */
  @Implements(AppWidgetHostView.class)
  public static class Ev extends org.robolectric.shadows.ShadowViewGroup {}

  /** Kayan listenin satırları: telefon bunları Panom'un servisine bağlanıp alır, burada aynı servisten doğrudan alınır */
  @Implements(RemoteViews.class)
  public static class Satirlar {
    @RealObject RemoteViews gercek;

    @Implementation
    protected void setRemoteAdapter(int id, android.content.Intent intent) {
      RemoteViewsService.RemoteViewsFactory rows = Robolectric.setupService(RNWidgetCollectionService.class).onGetViewFactory(intent);
      RemoteViews.RemoteCollectionItems.Builder items = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(rows.hasStableIds()).setViewTypeCount(rows.getViewTypeCount());
      for (int i = 0; i < rows.getCount(); i++) items.addItem(rows.getItemId(i), rows.getViewAt(i));
      gercek.setRemoteAdapter(id, items.build());
    }
  }

  private static void dondur(Context context, String widget, float from, float to) {
    try {
      Class.forName("expo.modules.panom.TurnKt").getMethod("turnWidget", Context.class, String.class, float.class, float.class, int.class).invoke(null, context, widget, from, to, 3400);
    } catch (Exception e) {
      System.out.println("HATA dönüş: " + (e.getCause() == null ? e : e.getCause()));
    }
  }

  /** Telefonda duran bir uygulama: simgesi var, sorulan işi de yapıyor */
  private static void uygulama(Context context, String name, String action, String category) throws Exception {
    org.robolectric.shadows.ShadowPackageManager apps = Shadows.shadowOf(context.getPackageManager());
    android.content.ComponentName screen = new android.content.ComponentName(name, name + ".Ekran");
    apps.addActivityIfNotPresent(screen);
    android.content.IntentFilter icon = new android.content.IntentFilter(android.content.Intent.ACTION_MAIN);
    icon.addCategory(android.content.Intent.CATEGORY_LAUNCHER);
    apps.addIntentFilterForActivity(screen, icon);
    android.content.IntentFilter job = new android.content.IntentFilter(action);
    job.addCategory(android.content.Intent.CATEGORY_DEFAULT);
    if (category != null) job.addCategory(category);
    apps.addIntentFilterForActivity(screen, job);
  }

  /** Uygulamadaki çizim parçası: arka planda okur, kareleri sırayla gösterir */
  private static void cizim(android.app.Activity screen, JSONObject c, float d, File dir) throws Exception {
    java.util.List<String> frames = new java.util.ArrayList<>();
    for (int i = 0; i < c.getJSONArray("svg").length(); i++) frames.add(c.getJSONArray("svg").getString(i));
    // Kotlin, bu dosyadan sonra derlenir
    Class<?> type = Class.forName("expo.modules.panom.SvgView");
    android.view.View view = (android.view.View) type.getConstructors()[0].newInstance(screen, Class.forName("expo.modules.kotlin.AppContext").getConstructor().newInstance());
    int w = Math.round(c.getInt("w") * d), h = Math.round(c.getInt("h") * d);
    screen.setContentView(view, new FrameLayout.LayoutParams(w, h));
    type.getMethod("setEvery", int.class).invoke(view, c.getInt("every"));
    type.getMethod("show", java.util.List.class).invoke(view, frames);
    Thread.sleep(700); // okuyan iş parçacığı gerçek saatle çalışır
    JSONArray times = c.getJSONArray("kareler");
    Bitmap sheet = Bitmap.createBitmap(times.length() * (w + 12) + 12, h + 24, Bitmap.Config.ARGB_8888);
    Canvas canvas = new Canvas(sheet);
    canvas.drawColor(0xFF3E6F92);
    long now = 0;
    for (int k = 0; k < times.length(); k++) {
      bekle(times.getJSONArray(k).getLong(0) - now);
      now = times.getJSONArray(k).getLong(0);
      canvas.save();
      canvas.translate(12 + k * (w + 12), 12);
      view.draw(canvas);
      canvas.restore();
    }
    try (FileOutputStream out = new FileOutputStream(new File(dir, c.getString("ad") + ".png"))) {
      sheet.compress(Bitmap.CompressFormat.PNG, 100, out);
    }
  }

  private static String basilan;

  /** Ana ekranın dokunuşta göndereceği işi, göndermeden yazar */
  private static void dinle(AppWidgetHostView host) throws Exception {
    Class<?> handler = Class.forName("android.widget.RemoteViews$InteractionHandler");
    Object catcher = java.lang.reflect.Proxy.newProxyInstance(handler.getClassLoader(), new Class<?>[] {handler}, (self, method, args) -> {
      if (!"onInteraction".equals(method.getName())) return method.getReturnType() == boolean.class ? (Object) false : null;
      android.content.Intent intent = new android.content.Intent(Shadows.shadowOf((android.app.PendingIntent) args[1]).getSavedIntent());
      // Listede satırın kendi işi, bütün satırların ortak isteğini tamamlar
      android.util.Pair<android.content.Intent, ?> own = ReflectionHelpers.callInstanceMethod(args[2], "getLaunchOptions", ReflectionHelpers.ClassParameter.from(View.class, args[0]));
      intent.fillIn(own.first, 0);
      Bundle extras = intent.getExtras();
      StringBuilder text = new StringBuilder(String.valueOf(intent.getAction()));
      if (intent.getData() != null) text.append(' ').append(intent.getData());
      if (intent.getComponent() != null) text.append(' ').append(intent.getComponent().getShortClassName());
      if (extras != null) for (String key : new java.util.TreeSet<>(extras.keySet())) {
        // Boyu sorulan paket açılır, içi yazılır
        if (extras.get(key) instanceof Bundle) extras.getBundle(key).size();
        text.append(' ').append(key).append('=').append(extras.get(key));
      }
      basilan = text.toString();
      return true;
    });
    java.lang.reflect.Method set = AppWidgetHostView.class.getMethod("setInteractionHandler", handler);
    set.invoke(host, catcher);
  }

  private static boolean gercekSaat;

  private static void bekle(long ms) throws InterruptedException {
    if (gercekSaat) Thread.sleep(ms);
    for (long t = 0; t < ms; t += 16) Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(Math.min(16, ms - t)));
  }

  private static void egim(SensorManager sensors, float x, float y) {
    SensorEvent e = SensorEventBuilder.newBuilder().setSensor(sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)).setValues(new float[] {x, y, 1f}).setTimestamp(0).build();
    Shadows.shadowOf(sensors).sendSensorEventToListeners(e);
  }

  /** Modülün suyu eğime uyduran kodu (Slosh.kt) */
  private static void calkala(Context context, float kick) throws Exception {
    Class<?> type = Class.forName("expo.modules.panom.Slosh");
    type.getMethod("start", Context.class, float.class, long.class).invoke(type.getField("INSTANCE").get(null), context, kick, 2500L);
  }

  /** Media.kt'deki pushMusic: saniyede bir gelen küçük güncelleme, ana ekran onda bütün widget'ı yeniden uygular */
  private static void tik(Application app, int id) {
    android.content.res.Resources r = app.getResources();
    RemoteViews v = new RemoteViews(app.getPackageName(), r.getIdentifier("rn_widget", "layout", app.getPackageName()));
    v.setViewLayoutWidth(r.getIdentifier("rn_widget_music_done", "id", app.getPackageName()), 40, android.util.TypedValue.COMPLEX_UNIT_DIP);
    AppWidgetManager.getInstance(app).partiallyUpdateAppWidget(new int[] {id}, v);
  }

  /** Görünen oynatıcılar: kaçıncı kare / kaç kare */
  private static String oynatici(View v) {
    if (v.getVisibility() != View.VISIBLE) return "";
    if (v instanceof android.widget.ViewFlipper) return " " + ((android.widget.ViewFlipper) v).getDisplayedChild() + "/" + ((ViewGroup) v).getChildCount();
    StringBuilder all = new StringBuilder();
    if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) all.append(oynatici(((ViewGroup) v).getChildAt(i)));
    return all.toString();
  }

  private static void yaz(View v, String kok, int derin) {
    String ad = "";
    try { if (v.getId() != View.NO_ID) ad = v.getResources().getResourceEntryName(v.getId()); } catch (Exception e) { ad = "?"; }
    System.out.println("  ".repeat(derin) + v.getClass().getSimpleName() + " " + ad + " " + v.getLeft() + "," + v.getTop() + " " + v.getWidth() + "x" + v.getHeight() + (v.getVisibility() == View.VISIBLE ? "" : " gizli") + (v.getAnimation() != null ? " oynuyor" : ""));
    if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) yaz(((ViewGroup) v).getChildAt(i), kok, derin + 1);
  }

  @Test
  public void ciz() throws Exception {
    // Kareler sanal saatle gelir: yoksa sürekli kare isteyen çizim saati ilerletmeden döner durur
    ShadowBuild.setManufacturer("Xiaomi");
    uygulama(RuntimeEnvironment.getApplication(), "com.android.deskclock", android.provider.AlarmClock.ACTION_SHOW_ALARMS, null);
    uygulama(RuntimeEnvironment.getApplication(), "com.android.calendar", android.content.Intent.ACTION_MAIN, android.content.Intent.CATEGORY_APP_CALENDAR);
    ShadowChoreographer.setPaused(true);
    ShadowChoreographer.setFrameDelay(Duration.ofMillis(16));
    Application app = RuntimeEnvironment.getApplication();
    File dir = new File(System.getProperty("panom.cikti"));
    // Petin gerçek duruşları önce çizilir: widget'ların kareleri onların dosyalarıdır
    String poz = Poz.hazirla(app, dir);
    JSONArray all = new JSONArray(new String(Files.readAllBytes(new File(dir, "sahne.json").toPath()), StandardCharsets.UTF_8).replace("@POZ@", poz));
    ReactApplicationContext react = new ReactApplicationContext(app);
    Robolectric.setupContentProvider(RNWidgetImageProvider.class, app.getPackageName() + ".rnwidget.imageprovider");
    ShadowAppWidgetManager shadow = Shadows.shadowOf(AppWidgetManager.getInstance(app));
    float d = app.getResources().getDisplayMetrics().density;
    long limit = (long) (app.getResources().getDisplayMetrics().widthPixels * (long) app.getResources().getDisplayMetrics().heightPixels * 4 * 1.5);
    Activity screen = Robolectric.buildActivity(Activity.class).setup().visible().get();
    SensorManager sensors = (SensorManager) app.getSystemService(Context.SENSOR_SERVICE);
    Shadows.shadowOf(sensors).addSensor(ShadowSensor.newInstance(Sensor.TYPE_ACCELEROMETER));
    int id = 100;
    for (int i = 0; i < all.length(); i++) {
      JSONObject c = all.getJSONObject(i);
      String name = c.getString("ad");
      try {
        id++;
        // Bildirilen boyut; "ev" ana ekranda gerçekten ayrılan yerdir: HyperOS'ta yüzde 98'i
        int[] told = {c.getInt("w"), c.getInt("h")};
        double[] real = {c.optDouble("evW", told[0] * 0.981), c.optDouble("evH", told[1] * 0.981)};
        AppWidgetProviderInfo info = new AppWidgetProviderInfo();
        info.provider = new ComponentName(app.getPackageName(), app.getPackageName() + ".widget." + c.getString("widget"));
        shadow.addInstalledProvider(info);
        shadow.addBoundWidget(id, info);
        Bundle options = new Bundle();
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, told[0]);
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, told[0]);
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, told[1]);
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, told[1]);
        AppWidgetManager.getInstance(app).updateAppWidgetOptions(id, options);

        if (c.has("modul")) {
          Takvim.dene(app);
          Paylas.dene(app);
          Ekran.dene(app);
          com.reactnativeandroidwidget.Isci.dene(app);
          Cam.dene(dir);
          Bekci.dene();
          Ag.dene();
          Kart.dene(app);
          Alarm.dene(app);
          Kagit.dene(app, dir, c.getJSONArray("gokler"));
          continue;
        }
        if (c.has("doku")) {
          Doku.dene(screen, c.getJSONObject("doku"), dir);
          continue;
        }
        if (c.has("svg")) {
          cizim(screen, c, d, dir);
          continue;
        }
        FrameLayout root = new FrameLayout(screen);
        AppWidgetHostView host = new AppWidgetHostView(screen);
        dinle(host);
        int w = (int) Math.round(real[0] * d), h = (int) Math.round(real[1] * d);
        root.addView(host, new FrameLayout.LayoutParams(w, h));
        screen.setContentView(root);
        Yonetici.ekran.put(id, host);

        gercekSaat = c.has("dondur") || c.has("calkala");
        JSONArray steps = c.getJSONArray("agaclar");
        JSONArray times = c.getJSONArray("kareler");
        int count = times.length();
        Bitmap sheet = Bitmap.createBitmap(count * (w + 12) + 12, h + 24, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(sheet);
        Paint wall = new Paint();
        wall.setShader(new LinearGradient(0, 0, sheet.getWidth(), sheet.getHeight(), new int[] {0xFF000000, 0xFF10202A, 0xFF3E6F92}, null, Shader.TileMode.CLAMP));
        canvas.drawPaint(wall);
        long now = 0;
        int drawn = -1;
        boolean oynadi = false;
        for (int k = 0; k < count; k++) {
          JSONArray t = times.getJSONArray(k); // [ms, kaçıncı ağaç]
          // [ms, kaçıncı ağaç, yatay ivme, dikey ivme]: son ikisi telefonu eğer. Sensör saniyede beş kez okunur
          for (long left = t.getLong(0) - now; left > 0; left -= 200) {
            if (t.length() > 2) egim(sensors, (float) t.getDouble(2), (float) t.getDouble(3));
            bekle(Math.min(200, left));
            if (c.optBoolean("tik") && (t.getLong(0) - left) % 1000 < 200) tik(app, id);
          }
          now = t.getLong(0);
          if (t.getInt(1) != drawn) {
            drawn = t.getInt(1);
            WritableMap config = Arguments.createMap();
            config.putMap("light", Veri.map(steps.getJSONObject(drawn)));
            config.putMap("dark", null);
            new RNWidget(react, config, c.getString("widget")).drawWidget(id);
            bekle(16);
            if (c.has("calkala")) calkala(app, (float) c.getDouble("calkala"));
            if (k == 0) {
              long used = ((Number) ReflectionHelpers.callInstanceMethod(Yonetici.son.get(id), "estimateMemoryUsage")).longValue();
              System.out.printf("%s: resim belleği %.1f MB, sınırın %%%d'i%n", name, used / 1048576.0, used * 100 / limit);
              if (c.optBoolean("agac")) yaz(host, "", 1);
              if (c.has("dondur")) {
                // Modülün kendi Kotlin'i, gerçek saatle: ana ekran saati de onunla ilerler
                JSONArray a = c.getJSONArray("dondur");
                float from = (float) a.getDouble(0), to = (float) a.getDouble(1);
                String widget = c.getString("widget");
                new Thread(() -> dondur(app, widget, from, to)).start();
              }
            }
          }
          // Ekrana çizilmediği için çizim saati ilerlemez, kendi dönen parçalar onu okur
          ReflectionHelpers.setField(ReflectionHelpers.getField(host, "mAttachInfo"), "mDrawingTime", android.os.SystemClock.uptimeMillis());
          canvas.save();
          canvas.translate(12 + k * (w + 12), 12);
          // Yazılımla çizim kartın köşelerini kırpmaz, telefonda kırpılır
          android.graphics.Path card = new android.graphics.Path();
          card.addRoundRect(0, 0, w, h, 24 * d, 24 * d, android.graphics.Path.Direction.CW);
          canvas.clipPath(card);
          host.draw(canvas);
          canvas.restore();
          if (c.optBoolean("tik")) System.out.println("  " + now + " ms, " + drawn + ". çizim:" + oynatici(host));
          if (c.has("calkala")) oynadi |= host.findViewById(app.getResources().getIdentifier("rn_widget_liquid_moving", "id", app.getPackageName())).getVisibility() == View.VISIBLE;
        }
        if (c.has("calkala")) {
          View moving = host.findViewById(app.getResources().getIdentifier("rn_widget_liquid_moving", "id", app.getPackageName()));
          for (int k = 0; k < 60 && moving.getVisibility() == View.VISIBLE; k++) bekle(100);
          System.out.println((oynadi && moving.getVisibility() == View.GONE ? "tamam " : "HATA ") + name + ": su çalkalandı, sonra duruldu");
        }
        JSONArray taps = c.optJSONArray("dokun");
        for (int k = 0; taps != null && k < taps.length(); k++) {
          float x = (float) (taps.getJSONArray(k).getDouble(0) * d), y = (float) (taps.getJSONArray(k).getDouble(1) * d);
          basilan = "boşa gitti";
          long at = android.os.SystemClock.uptimeMillis();
          for (int act : new int[] {android.view.MotionEvent.ACTION_DOWN, android.view.MotionEvent.ACTION_UP}) {
            root.dispatchTouchEvent(android.view.MotionEvent.obtain(at, at + 40, act, x, y, 0));
            bekle(48);
          }
          System.out.println("  dokunuş " + taps.getJSONArray(k) + " -> " + basilan);
        }
        try (FileOutputStream out = new FileOutputStream(new File(dir, name + ".png"))) {
          sheet.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
      } catch (Throwable e) {
        System.out.println("HATA " + name + ": " + e);
        for (int k = 0; k < Math.min(9, e.getStackTrace().length); k++) System.out.println("    " + e.getStackTrace()[k]);
      }
    }
  }
}
