import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Ana ekrandaki petin gerçek duruşları (Poz.kt). sahne.ts'in topladığı istekleri (poz.json) Kotlin'e çizdirir, dosyaların klasörünü verir;
 * sonra her petin döngüsünü gerçek sırası ve süresiyle film şeridine (poz_<pet>.png), ayrı duruşları üç boyda poz_boy.png'ye dizer
 * ve bugünkü karelerle bellek ve çizim sayısını karşılaştırır.
 */
class Poz {
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  private static Object deger(Object o) throws Exception {
    if (o instanceof JSONArray) { List<Object> out = new ArrayList<>(); for (int i = 0; i < ((JSONArray) o).length(); i++) out.add(deger(((JSONArray) o).get(i))); return out; }
    if (o instanceof JSONObject) { Map<String, Object> out = new HashMap<>(); for (java.util.Iterator<String> i = ((JSONObject) o).keys(); i.hasNext();) { String k = i.next(); out.put(k, deger(((JSONObject) o).get(k))); } return out; }
    return o instanceof Number ? (Object) ((Number) o).doubleValue() : o;
  }

  /** Kitaplığın bir kareyi kutusuna koyması (RNWidget.drawFrame, esnetme ve dönme yokken) */
  private static Bitmap kutuda(Bitmap picture, int high) {
    int wide = high * 4 / 5;
    Bitmap b = Bitmap.createBitmap(wide, high, Bitmap.Config.ARGB_8888);
    Matrix m = new Matrix();
    m.setRectToRect(new RectF(0, 0, picture.getWidth(), picture.getHeight()), new RectF(0, 0, wide, high), Matrix.ScaleToFit.CENTER);
    new Canvas(b).drawBitmap(picture, m, new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG));
    return b;
  }

  private static void yaz(Bitmap sheet, File file) throws Exception { try (FileOutputStream out = new FileOutputStream(file)) { sheet.compress(Bitmap.CompressFormat.PNG, 100, out); } }

  static String hazirla(Context app, File dir) throws Exception {
    File json = new File(dir, "poz.json");
    if (!json.exists()) return "";
    JSONObject all = new JSONObject(new String(Files.readAllBytes(json.toPath()), StandardCharsets.UTF_8));
    JSONArray sets = all.getJSONArray("sets");
    Object poses = Class.forName("expo.modules.panom.Poses").getField("INSTANCE").get(null);
    java.lang.reflect.Method draw = null, files = null;
    for (java.lang.reflect.Method m : poses.getClass().getMethods()) { if (m.getName().equals("draw")) draw = m; if (m.getName().equals("files")) files = m; }
    final java.lang.reflect.Method m_draw = draw;
    String folder = new File(app.getCacheDir(), "poz").getPath().replace('\\', '/');
    Map<String, List<String>> made = new HashMap<>();
    long from = System.nanoTime();
    for (int i = 0; i < sets.length(); i++) {
      JSONObject s = sets.getJSONObject(i);
      CountDownLatch done = new CountDownLatch(1);
      List<String>[] got = new List[1];
      draw.invoke(poses, app, s.getString("key"), deger(s.getJSONObject("look")), deger(s.getJSONArray("frames")), "", (kotlin.jvm.functions.Function1<List<String>, kotlin.Unit>) uris -> { got[0] = uris; done.countDown(); return kotlin.Unit.INSTANCE; });
      boolean ended = done.await(20, TimeUnit.SECONDS);
      int want = s.getJSONArray("frames").length();
      if (!ended || got[0].size() != want) olsun("duruşlar çizildi: " + s.getString("key") + " " + (ended ? got[0].size() : -1) + "/" + want, false);
      else made.put(s.getString("key"), got[0]);
    }
    if (sets.length() > 0) {
      System.out.printf("  %d takım duruş %d ms'de çizildi (bu bilgisayarda, ilk resim okumaları dahil)%n", sets.length(), (System.nanoTime() - from) / 1000000);
      olsun("hazır takım sorulunca dosyaları, eksik takım sorulunca boş gelir", made.size() == sets.length() && ((List<?>) files.invoke(poses, app, sets.getJSONObject(0).getString("key"), 99)).isEmpty() && ((List<?>) files.invoke(poses, app, "yok", 3)).isEmpty());
      // Bozuk tarif çökertmez, boş döner: widget eski kareleriyle kalır
      CountDownLatch done = new CountDownLatch(1);
      List<String>[] got = new List[1];
      draw.invoke(poses, app, "bozuk", new HashMap<String, Object>(), deger(sets.getJSONObject(0).getJSONArray("frames")), "", (kotlin.jvm.functions.Function1<List<String>, kotlin.Unit>) uris -> { got[0] = uris; done.countDown(); return kotlin.Unit.INSTANCE; });
      olsun("bozuk tarif boş döner, çökmez", done.await(20, TimeUnit.SECONDS) && got[0].isEmpty());
      // Yarıda kalan takım: çizilmiş olan durur, eksik olan tamamlanır; iki kez yarıda kalınca üçüncüsü bekler
      JSONObject s = sets.getJSONObject(0);
      String key = s.getString("key");
      File first = new File(made.get(key).get(0).substring(7)), lost = new File(made.get(key).get(1).substring(7));
      long stamp = first.lastModified() - 5000;
      first.setLastModified(stamp);
      lost.delete();
      java.util.function.Supplier<Integer> again = () -> {
        try {
          CountDownLatch end = new CountDownLatch(1);
          int[] count = {-1};
          m_draw.invoke(poses, app, key, deger(s.getJSONObject("look")), deger(s.getJSONArray("frames")), "", (kotlin.jvm.functions.Function1<List<String>, kotlin.Unit>) uris -> { count[0] = uris.size(); end.countDown(); return kotlin.Unit.INSTANCE; });
          end.await(20, TimeUnit.SECONDS);
          return count[0];
        } catch (Exception e) { return -2; }
      };
      olsun("yarıda kalan takım kaldığı yerden tamamlanır", again.get() == s.getJSONArray("frames").length() && lost.length() > 0 && first.lastModified() == stamp);
      lost.delete();
      app.getSharedPreferences("panom_poz_tries", 0).edit().putInt("n" + key, 2).putLong("t" + key, System.currentTimeMillis() - 60000).commit();
      int soon = again.get();
      app.getSharedPreferences("panom_poz_tries", 0).edit().putLong("t" + key, System.currentTimeMillis() - 700000).commit();
      olsun("iki kez yarıda kalan takım üçüncü deneme için bekler, sonra tamamlanır: " + soon, soon == 0 && again.get() == s.getJSONArray("frames").length());
    }
    filmler(all.getJSONArray("films"), made, dir);
    return folder;
  }

  private static void filmler(JSONArray films, Map<String, List<String>> made, File dir) throws Exception {
    Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG), cell = new Paint();
    ink.setColor(Color.WHITE);
    ink.setTextSize(13);
    int[] sizes = {420, 300, 180};
    List<Bitmap> rows = new ArrayList<>();
    for (int f = 0; f < films.length(); f++) {
      JSONObject film = films.getJSONObject(f);
      List<String> uris = made.get(film.optString("key"));
      if (uris == null) { olsun(film.getString("ad") + " için duruşlar var", false); continue; }
      List<Bitmap> stands = new ArrayList<>();
      long bytes = 0;
      for (String u : uris) { File file = new File(u.substring(7)); bytes += file.length(); stands.add(BitmapFactory.decodeFile(file.getPath())); }
      JSONArray order = film.getJSONArray("order");
      JSONObject old = film.getJSONObject("eski");
      int every = film.getInt("every"), high = 190, wide = high * 4 / 5, per = 18, n = order.length();
      // Döngü, gerçek sırasıyla: her hücre bir kare, altında başladığı an
      Bitmap sheet = Bitmap.createBitmap(per * (wide + 3) + 3, ((n + per - 1) / per) * (high + 22) + 3, Bitmap.Config.ARGB_8888);
      Canvas c = new Canvas(sheet);
      c.drawColor(0xFF27414A);
      for (int i = 0; i < n; i++) {
        int x = 3 + (i % per) * (wide + 3), y = 3 + (i / per) * (high + 22);
        // Aynı duruş sürerken zemin aynı kalır: nerede durduğu, nerede oynadığı bir bakışta görülür
        cell.setColor(i > 0 && order.getInt(i) == order.getInt(i - 1) ? 0xFF7FA5B0 : 0xFF9FC4CE);
        c.drawRect(x, y, x + wide, y + high, cell);
        c.drawBitmap(kutuda(stands.get(order.getInt(i)), high), x, y, null);
        c.drawText(i * every + " ms", x + 3, y + high + 15, ink);
      }
      yaz(sheet, new File(dir, "poz_" + film.getString("ad") + ".png"));
      // Ayrı duruşlar üç boyda
      Bitmap row = Bitmap.createBitmap(stands.size() * 340 * 3 / 2 + 6, 426, Bitmap.Config.ARGB_8888);
      Canvas r = new Canvas(row);
      int x = 3;
      for (int size : sizes) for (Bitmap s : stands) {
        cell.setColor(size == 300 ? 0xFF16282E : 0xFF9FC4CE);
        r.drawRect(x, 3, x + size * 4 / 5, 3 + size, cell);
        r.drawBitmap(kutuda(s, size), x, 3, null);
        x += size * 4 / 5 + 3;
      }
      rows.add(row);
      int changes = 0;
      for (int i = 0; i < n; i++) if (order.getInt(i) != order.getInt((i + 1) % n)) changes++;
      System.out.printf("  %s: %d kare, %d ayrı resim, %d ms'de bir (dakikada %d çizim, %d'inde resim değişir), döngü %.1f sn, 420 pikselde %.1f MB, dosyalar %d KB. Bugün: %d kare, %d ayrı resim, %d ms'de bir (dakikada %d çizim), %.1f MB%n",
        film.getString("ad"), n, stands.size(), every, 60000 / every, changes * 60000 / (n * every), n * every / 1000.0, stands.size() * 336 * 420 * 4 / 1048576.0, bytes / 1024,
        old.getInt("kare"), old.getInt("resim"), old.getInt("every"), 60000 / old.getInt("every"), old.getInt("resim") * 336 * 420 * 4 / 1048576.0);
      olsun(film.getString("ad") + ": her kare öncekinden başka, en çok on ayrı resim", changes == n && stands.size() <= 10);
    }
    if (rows.isEmpty()) return;
    int wide = 0, high = 3;
    for (Bitmap b : rows) { wide = Math.max(wide, b.getWidth()); high += b.getHeight() + 3; }
    Bitmap sheet = Bitmap.createBitmap(wide, high, Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(sheet);
    c.drawColor(0xFF27414A);
    int y = 3;
    for (Bitmap b : rows) { c.drawBitmap(b, 0, y, null); y += b.getHeight() + 3; }
    yaz(sheet, new File(dir, "poz_boy.png"));
  }
}
