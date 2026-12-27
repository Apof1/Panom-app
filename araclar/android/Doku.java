import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.HardwareRenderer;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.RenderNode;
import android.media.ImageReader;
import android.os.Looper;
import android.view.View;
import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import org.robolectric.Shadows;
import org.robolectric.util.ReflectionHelpers;

/**
 * Petin doku görünümü (Pet.kt). Önce Kotlin'deki duruşun (Canli.kt) JavaScript'tekiyle (canli.ts, doku.ts) aynı olduğuna bakar,
 * sonra görünümü bir dizi anda çizip doku_*.png tabakalarına dizer. Kareler telefon çözünürlüğündedir (dp başına 2,8 piksel).
 */
class Doku {
  private static final String PAKET = "expo.modules.panom.";
  /** Resmin kutusu; görünüm iki yandan ve üstten taşar (doku.tsx'teki gibi) */
  private static final double UST = 0.3, ALT = 0.06;
  private double YAN = 0.3;
  private static final double T0 = 5e7;
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }

  private static Object liste(JSONArray a) throws Exception {
    List<Object> out = new ArrayList<>();
    for (int i = 0; i < a.length(); i++) out.add(deger(a.get(i)));
    return out;
  }
  private static Object deger(Object o) throws Exception {
    if (o instanceof JSONArray) return liste((JSONArray) o);
    if (o instanceof JSONObject) return harita((JSONObject) o);
    return o instanceof Number ? (Object) ((Number) o).doubleValue() : o;
  }
  private static Map<String, Object> harita(JSONObject o) throws Exception {
    Map<String, Object> out = new HashMap<>();
    for (java.util.Iterator<String> i = o.keys(); i.hasNext();) { String k = i.next(); out.put(k, deger(o.get(k))); }
    return out;
  }
  private static double[] sayilar(JSONArray a) throws Exception {
    double[] out = new double[a.length()];
    for (int i = 0; i < out.length; i++) out[i] = a.getDouble(i);
    return out;
  }

  private static Object kim(JSONObject c) throws Exception {
    String kind = c.getString("kind");
    return Class.forName(PAKET + "Who").getConstructors()[0].newInstance(kind.equals("kedi") ? 1 : kind.equals("yak") ? 2 : 0, c.getString("pose"), c.getDouble("roam"), c.getDouble("mate"), c.getBoolean("greet"), c.getBoolean("sleepy"), c.getBoolean("tiny"), c.getBoolean("more"), c.optBoolean("rig"), sayilar(c.getJSONArray("numbers")), sayilar(c.getJSONArray("acts")), sayilar(c.getJSONArray("len")));
  }
  private static double[] duz() { double[] v = new double[64]; v[0] = 1; v[1] = 1; v[31] = 1; return v; }

  /** Aynı girdilerle iki taraf aynı duruşu ve aynı uzuv açılarını verir: saatin getirdikleri, sonra her hareket tek tek baştan sona */
  private static void esle(JSONObject data) throws Exception {
    Class<?> who = Class.forName(PAKET + "Who"), kt = Class.forName(PAKET + "CanliKt");
    Method live = kt.getMethod("live", double[].class, double.class, who, double.class, double.class, double.class, double.class, double.class, double.class);
    Method limbs = kt.getMethod("limbs", double[].class, double.class, who, double.class, double.class, double.class, double.class, double.class, double.class, double.class);
    Method play = kt.getMethod("play", double[].class, int.class, double.class, double.class, double.class, who, double.class);
    double worst = 0;
    int count = 0;
    String where = "";
    JSONArray runs = data.getJSONArray("runs"), acts = data.getJSONArray("acts");
    for (int r = 0; r < runs.length() + acts.length(); r++) {
      boolean act = r >= runs.length();
      JSONObject c = act ? acts.getJSONObject(r - runs.length()) : runs.getJSONObject(r);
      Object w = kim(c);
      double[] f = act ? null : sayilar(c.getJSONArray("feel")), v = duz();
      JSONArray out = c.getJSONArray("out");
      for (int i = 0; i < out.length(); i++) {
        if (act) {
          // JavaScript'teki döngü gibi toplanır: u aynı kayan sayı olsun
          double u = 0.002;
          for (int k = 0; k < i; k++) u += 0.004;
          double t = c.getDouble("from") + u * 3000;
          play.invoke(null, v, c.getInt("code"), u, c.getDouble("way"), c.getDouble("amp"), w, t);
          v[22] = c.getInt("code");
          v[23] = u;
          limbs.invoke(null, v, t, w, 0.3 * c.getDouble("way"), 0.0, 0.2, 0.0, 0.0, 1.0, 0.5);
        } else {
          double t = c.getDouble("from") + i * c.getDouble("step");
          live.invoke(null, v, t, w, f[0], f[1], f[2], f[3], f[4], c.getDouble("gain"));
          limbs.invoke(null, v, t, w, f[0], f[1], f[2], f[3], f[4], c.getDouble("gain"), f.length > 5 ? f[5] : 0.0);
        }
        JSONArray want = out.getJSONArray(i);
        for (int k = 0; k < want.length(); k++) {
          double d = Math.abs((k < 10 ? v[(act ? 12 : 0) + k] : v[25 + k - 10]) - want.getDouble(k));
          if (!(d <= worst)) { worst = d; where = c.getString("kind") + " " + (act ? "hareket " + c.getInt("code") : c.getString("pose")) + " kare " + i + " alan " + k; }
        }
        count++;
      }
    }
    olsun("Kotlin'deki duruş ve uzuv açıları JavaScript'tekiyle aynı: " + runs.length() + " akış, " + acts.length() + " hareket, " + count + " an, en büyük fark " + worst + (worst > 1e-9 ? " (" + where + ")" : ""), count > 40000 && worst < 1e-6);
  }

  private static Object cagir(Object on, String name, Object... args) throws Exception {
    for (Method m : on.getClass().getMethods()) if (m.getName().equals(name) && m.getParameterCount() == args.length) return m.invoke(on, args);
    throw new NoSuchMethodException(name);
  }
  private static void bosalt(int ms) throws Exception {
    for (int i = 0; i < ms / 20; i++) { Thread.sleep(20); Shadows.shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(20)); }
  }

  private final Activity screen;
  private final JSONObject data;
  private final File dir;
  private View view;
  private int w, h, vw, vh;
  private double t;
  private Map<String, Object> look;
  /** Kuklası olsa da tek doku olarak çizilir */
  private boolean tek;
  /** Hareket baştan kapalı: görünüm hiç saat görmeden çizer */
  private boolean durgun;
  private Method at;
  private double[] v;
  private Doku(Activity screen, JSONObject data, File dir) { this.screen = screen; this.data = data; this.dir = dir; }

  private static String adres(String art) { return new File(art.contains("/") ? art : "assets/pet/" + art + ".webp").toURI().toString(); }

  /** Yeni bir pet; width: kutunun piksel genişliği */
  private void kur(String kind, String art, String pose, int width, Map<String, Object> extra) throws Exception {
    w = width;
    h = width * 5 / 4;
    vw = (int) Math.round(w * (1 + 2 * YAN));
    vh = (int) Math.round(h * (1 + UST + ALT));
    view = (View) Class.forName(PAKET + "PetView").getConstructors()[0].newInstance(screen, Class.forName("expo.modules.kotlin.AppContext").getConstructor().newInstance());
    view.layout(0, 0, vw, vh);
    look = harita(data.getJSONObject("looks").getJSONObject(kind));
    double d = screen.getResources().getDisplayMetrics().density;
    look.put("box", List.of(w * YAN / d, h * UST / d, w / d, h / d));
    look.put("greet", false);
    if (extra != null) look.putAll(extra);
    poz(art, pose);
    t = T0;
    at = view.getClass().getMethod("at", double.class);
    v = ReflectionHelpers.getField(view, "v");
    if (durgun) return;
    cagir(view, "run", true);
    ilerle(1200);
  }
  private void poz(String art, String pose) throws Exception {
    look.put("pose", pose);
    look.put("art", adres(art));
    look.put("wink", new File("assets/pet/" + art + "_kirp.webp").exists() ? adres(art + "_kirp") : "");
    // Kuklası olan resim parçalarıyla ve öteki resimleriyle çizilir, uygulamadaki gibi (doku.tsx)
    List<Object> parts = new ArrayList<>(), alts = new ArrayList<>();
    JSONObject rig = tek ? null : data.getJSONObject("rigs").optJSONObject(art);
    for (int i = 0; rig != null && i < rig.getJSONArray("parts").length(); i++) {
      Map<String, Object> p = harita(rig.getJSONArray("parts").getJSONObject(i));
      p.put("art", adres((String) p.get("art")));
      if (!"".equals(p.get("wink"))) p.put("wink", adres((String) p.get("wink")));
      parts.add(p);
    }
    for (int i = 0; rig != null && i < rig.getJSONArray("alts").length(); i++) {
      Map<String, Object> p = harita(rig.getJSONArray("alts").getJSONObject(i));
      p.put("art", adres((String) p.get("art")));
      alts.add(p);
    }
    if (rig == null && look.get("greet") == Boolean.TRUE && pose.equals("dur")) alts.add(Map.of("code", 8.0, "art", adres(art.substring(0, art.length() - 4) + "_sevin"), "grow", 1.0));
    look.put("parts", parts);
    look.put("alts", alts);
    look.put("more", rig != null && rig.getBoolean("more"));
    look.put("rig", rig != null);
    if (rig != null) look.put("tail", List.of());
    cagir(view, "show", new HashMap<>(look));
    for (int i = 0; i < 150 && !(boolean) cagir(view, "getReady"); i++) bosalt(20);
    bosalt(120);
    if (!(boolean) cagir(view, "getReady")) System.out.println("  HATA resim gelmedi: " + art + " " + Class.forName("expo.modules.kotlin.viewevent.Sent").getField("last").get(null));
  }
  private void ilerle(double ms) throws Exception { for (double end = t + ms; t < end; t += 16) at.invoke(view, t); }
  private void his(double lean, double squash, double tickle, double near, double stroke, double ms) throws Exception {
    cagir(view, "feel", List.of(lean, squash, tickle, near, stroke));
    ilerle(ms);
  }
  private Bitmap kare() {
    Bitmap b = Bitmap.createBitmap(vw, vh, Bitmap.Config.ARGB_8888);
    view.draw(new Canvas(b));
    return b;
  }
  /** Dokunun çizgileri üstünde */
  private Bitmap tel() {
    Bitmap b = kare();
    Canvas c = new Canvas(b);
    Paint p = new Paint();
    p.setColor(0xB0FFE14D);
    for (Object m : (List<?>) ReflectionHelpers.getField(view, "meshes")) {
      float[] at = ReflectionHelpers.getField(m, "now");
      int cols = ReflectionHelpers.getField(m, "cols"), rows = ReflectionHelpers.getField(m, "rows");
      for (int r = 0; r <= rows; r++) for (int k = 0; k <= cols; k++) {
        int i = (r * (cols + 1) + k) * 2;
        if (k < cols) c.drawLine(at[i], at[i + 1], at[i + 2], at[i + 3], p);
        if (r < rows) c.drawLine(at[i], at[i + 1], at[i + 2 * (cols + 1)], at[i + 2 * (cols + 1) + 1], p);
      }
    }
    return b;
  }

  /** Kareleri satır satır dizer; her karenin altında ne olduğu yazar */
  private static class Tabaka {
    final List<List<Bitmap>> rows = new ArrayList<>();
    final List<List<String>> names = new ArrayList<>();
    void satir() { rows.add(new ArrayList<>()); names.add(new ArrayList<>()); }
    void ekle(Bitmap b, String name) { rows.get(rows.size() - 1).add(b); names.get(names.size() - 1).add(name); }
    void yaz(File file) throws Exception {
      int wide = 0, high = 0;
      for (List<Bitmap> row : rows) { int x = 0, y = 0; for (Bitmap b : row) { x += b.getWidth() + 6; y = Math.max(y, b.getHeight()); } wide = Math.max(wide, x); high += y + 26; }
      Bitmap sheet = Bitmap.createBitmap(wide + 6, high + 6, Bitmap.Config.ARGB_8888);
      Canvas c = new Canvas(sheet);
      c.drawColor(0xFF27414A);
      Paint cell = new Paint(), ink = new Paint(Paint.ANTI_ALIAS_FLAG);
      ink.setColor(Color.WHITE);
      ink.setTextSize(15);
      int y = 6;
      for (int r = 0; r < rows.size(); r++) {
        int x = 6, tall = 0;
        for (int i = 0; i < rows.get(r).size(); i++) {
          Bitmap b = rows.get(r).get(i);
          // Açık ve koyu zemin yan yana: kenarda kalan saydam pikseller ikisinden birinde görünür
          cell.setColor(i % 2 == 0 ? 0xFF9FC4CE : 0xFF16282E);
          c.drawRect(x, y, x + b.getWidth(), y + b.getHeight(), cell);
          c.drawBitmap(b, x, y, null);
          c.drawText(names.get(r).get(i), x + 4, y + b.getHeight() + 17, ink);
          x += b.getWidth() + 6;
          tall = Math.max(tall, b.getHeight());
        }
        y += tall + 26;
      }
      try (FileOutputStream out = new FileOutputStream(file)) { sheet.compress(Bitmap.CompressFormat.PNG, 100, out); }
    }
  }

  /** Bir pet: kendi kendine, dokunulurken, poz değişirken */
  private void pet(String kind, String art) throws Exception {
    Tabaka s = new Tabaka();
    String worn = art.substring(0, art.length() - 4);
    kur(kind, art, "dur", 300, Map.of("greet", true, "ground", true));
    s.satir();
    for (int i = 0; i < 9; i++) { s.ekle(kare(), "kendi kendine +" + Math.round(t - T0) + " ms"); ilerle(1100); }
    s.satir();
    his(-1, 0.2, 0, 0, 0, 400); s.ekle(kare(), "parmak solda");
    his(1, 0.2, 0, 0, 0, 400); s.ekle(kare(), "parmak sağda");
    his(0, 0, 0, 0, 0, 100); s.ekle(kare(), "bıraktı +100: saç geride");
    ilerle(140); s.ekle(kare(), "+240");
    his(0, 0.9, 0, 0, 0, 400); s.ekle(kare(), "sarılma");
    his(0, 0, 1, 0, 0, 200); s.ekle(kare(), "gıdık");
    ilerle(48); s.ekle(kare(), "gıdık +48");
    his(0, 0, 0, 1, 0, 500); s.ekle(kare(), "kurabiye yakın");
    his(0.6, 0, 0, 0, 1, 500); s.ekle(kare(), "okşama");
    his(0, 0, 0, 0, 0, 900);
    s.satir();
    s.ekle(kare(), "dur");
    poz(worn + "_sevin", "sevin");
    ilerle(48); s.ekle(kare(), "sevin'e geçiş +48");
    ilerle(48); s.ekle(kare(), "+96");
    ilerle(64); s.ekle(kare(), "+160");
    ilerle(300); s.ekle(kare(), "sevin");
    ilerle(200); s.ekle(kare(), "sevin");
    for (String p : new String[] {"dans", "sevgi", "ye"}) { poz(worn + "_" + p, p); ilerle(900); s.ekle(kare(), p); }
    s.yaz(new File(dir, "doku_" + kind + ".png"));
  }

  /** 70, 110, 160 ve 240 dp, dokunun çizgileriyle: büküldüğü yerde yeterince ince mi */
  private void boylar() throws Exception {
    Tabaka s = new Tabaka();
    for (String kind : new String[] {"claude_hirka", "kedi", "yak"}) {
      s.satir();
      for (int dp : new int[] {70, 110, 160, 240}) {
        kur(kind.split("_")[0], kind + "_dur", "dur", (int) Math.round(dp * 2.8125), Map.of("tiny", dp < 110));
        his(1, 0.3, 0, 0, 1, 500);
        s.ekle(kare(), dp + " dp");
        s.ekle(tel(), "doku");
      }
    }
    s.yaz(new File(dir, "doku_boy.png"));
  }

  /** Başka kıyafetler: gözlük, şapka, atkı, boynuz; göz açık ve kapalı */
  private void kiyafetler() throws Exception {
    Tabaka s = new Tabaka();
    String[][] rows = {{"claude_kis", "claude_uzay", "claude_cadi", "claude_topuz"}, {"kedi_gozluk", "kedi_atki", "kedi_pelerin", "yak_profesor", "yak_tac"}};
    for (String[] row : rows) {
      s.satir();
      for (String worn : row) {
        kur(worn.split("_")[0], worn + "_dur", "dur", 300, null);
        his(-1, 0.2, 0, 0, 0, 500); s.ekle(kare(), worn + " sola");
        his(1, 0.5, 0, 0, 1, 500); s.ekle(kare(), "sağa, gözü kapalı");
      }
    }
    s.yaz(new File(dir, "doku_kiyafet.png"));
  }

  /** Kukla yakından: her parça kendi dokusu, kollar, baş, bacaklar; yanında aynı anın tek doku hâli */
  private void kukla() throws Exception {
    Tabaka s = new Tabaka();
    for (int pass = 0; pass < 2; pass++) {
      tek = pass == 1;
      kur("claude", "claude_hirka_dur", "dur", 380, Map.of("ground", true));
      s.satir();
      String ad = tek ? "tek doku: " : "";
      cagir(view, "run", false);
      ilerle(400); s.ekle(kare(), ad + "duruyor");
      cagir(view, "run", true);
      ilerle(1200); s.ekle(tel(), ad + "doku");
      his(-1, 0.2, 0, 0, 0, 400); s.ekle(kare(), ad + "parmak solda");
      his(1, 0.2, 0, 0, 0, 400); s.ekle(kare(), ad + "parmak sağda");
      his(0, 0.3, 0, 0, 0, 400); s.ekle(kare(), ad + "basınca");
      his(0, 0.9, 0, 0, 0, 400); s.ekle(kare(), ad + "sarılınca");
      s.satir();
      his(0.8, 0, 0, 1, 0, 400); s.ekle(kare(), ad + "kurabiye sağda");
      his(0, 0, 0, 0, 0, 500);
      his(0, 0, 1, 0, 0, 32); s.ekle(kare(), ad + "gıdık +32: el ağza geçerken");
      ilerle(48); s.ekle(kare(), ad + "+80");
      ilerle(120); s.ekle(tel(), ad + "+200");
      his(0, 0, 0, 0, 1, 400); s.ekle(kare(), ad + "okşama");
      his(0, 0, 0, 0, 0, 600);
    }
    tek = false;
    // Selam: kendi kendine yaptıklarından biri, ilk rastlananı
    kur("claude", "claude_hirka_dur", "dur", 380, Map.of("greet", true, "ground", true));
    for (int i = 0; i < 20000 && v[22] != 8; i++) ilerle(16);
    s.satir();
    for (int i = 0; i < 9 && v[22] == 8; i++) { s.ekle(i == 3 ? tel() : kare(), "selam " + Math.round(v[23] * 100) + "%"); ilerle(i < 3 ? 64 : 260); }
    s.satir();
    YAN = 0.65;
    kur("claude", "claude_hirka_dur", "dur", 380, Map.of("roam", 0.35, "ground", true));
    for (int code : new int[] {9, 2}) {
      for (int i = 0; i < 40000 && v[22] != code; i++) ilerle(16);
      for (int i = 0; i < 5 && v[22] == code; i++) { ilerle(code == 9 ? 330 : 420); s.ekle(kare(), (code == 9 ? "yürü " : "gerin ") + Math.round(v[23] * 100) + "%"); }
    }
    YAN = 0.3;
    s.yaz(new File(dir, "doku_kukla.png"));
    // Kedi ve yak: dokunuşlar, sonra kendi hareketleri; kuklanın yapamadığında bütün resim geçer
    s = new Tabaka();
    for (String kind : new String[] {"kedi", "yak"}) {
      YAN = kind.equals("yak") ? 0.65 : 0.3;
      kur(kind, kind + "_dur", "dur", 340, Map.of("roam", 0.35, "ground", true));
      s.satir();
      s.ekle(tel(), kind + ": her parça kendi dokusu");
      his(-1, 0.2, 0, 0, 0, 400); s.ekle(kare(), "parmak solda");
      his(0.6, 0, 0, 0, 1, 900); s.ekle(kare(), "okşama");
      his(0, 0, 1, 0, 0, 200); s.ekle(kare(), "gıdık");
      ilerle(64); s.ekle(kare(), "gıdık +64");
      his(0, 0.9, 0, 0, 0, 400); s.ekle(kare(), "sarılma");
      his(0, 0, 0, 0, 0, 600);
      for (int[] act : kind.equals("kedi") ? new int[][] {{2, 5, 400}, {13, 6, 700}, {5, 4, 500}} : new int[][] {{9, 6, 600}, {12, 4, 300}, {13, 6, 700}, {6, 4, 250}}) {
        s.satir();
        for (int i = 0; i < 60000 && v[22] != act[0]; i++) ilerle(16);
        for (int i = 0; i < act[1] && v[22] == act[0]; i++) { s.ekle(kare(), "hareket " + act[0] + ": " + Math.round(v[23] * 100) + "%"); ilerle(i == 0 ? 96 : act[2]); }
      }
    }
    YAN = 0.3;
    s.yaz(new File(dir, "doku_kukla2.png"));
  }

  /** El sallama kare kare, 220 ve 100 dp: ayakların altındaki çizgi ve iki ayağın dış kenarları bütün selam boyunca yerinde kalmalı */
  private void selam() throws Exception {
    Tabaka s = new Tabaka();
    for (int dp : new int[] {220, 100}) {
      kur("claude", "claude_hirka_dur", "dur", (int) Math.round(dp * 2.8125), Map.of("greet", true));
      for (int i = 0; i < 40000 && v[22] != 8; i++) ilerle(16);
      s.satir();
      int[] first = null;
      int slide = 0, low0 = 0, sink = 0;
      for (int i = 0; i < 16 && v[22] == 8; i++) {
        Bitmap b = kare();
        // Tabanların hizası: bilekler gövdeyle birlikte hafifçe doğrulur, taban yerinden oynamaz
        int[] feet = ayak(b, 0.925, 0.955);
        int low = 0;
        for (int y = b.getHeight() - 1; y > 0 && low == 0; y--) for (int x = feet[0]; x <= feet[1]; x += 2) if (Color.alpha(b.getPixel(x, y)) > 128) { low = y; break; }
        if (first == null) { first = feet; low0 = low; }
        slide = Math.max(slide, Math.max(Math.abs(feet[0] - first[0]), Math.abs(feet[1] - first[1])));
        sink = Math.max(sink, Math.abs(low - low0));
        Canvas c = new Canvas(b);
        Paint p = new Paint();
        p.setColor(Color.RED);
        c.drawRect(0, low0 + 1, b.getWidth(), low0 + 3, p);
        c.drawRect(first[0] - 2, low0 - 40, first[0], low0 + 3, p);
        c.drawRect(first[1] + 1, low0 - 40, first[1] + 3, low0 + 3, p);
        s.ekle(b, dp + " dp, selam " + Math.round(v[23] * 100) + "%: gövde " + String.format("%.2f", v[2]) + "°");
        ilerle(144);
      }
      olsun("el sallarken ayaklar yerinde, " + dp + " dp: yana " + slide + ", aşağı yukarı " + sink + " piksel", slide <= 1 && sink <= 1);
    }
    s.yaz(new File(dir, "doku_selam.png"));
  }

  private static double fark(Bitmap a, Bitmap b) {
    long sum = 0;
    for (int y = 0; y < a.getHeight(); y += 2) for (int x = 0; x < a.getWidth(); x += 2) {
      int p = a.getPixel(x, y), q = b.getPixel(x, y);
      sum += Math.abs(Color.alpha(p) - Color.alpha(q)) + Math.abs(Color.red(p) * Color.alpha(p) - Color.red(q) * Color.alpha(q)) / 255 + Math.abs(Color.green(p) * Color.alpha(p) - Color.green(q) * Color.alpha(q)) / 255;
    }
    return sum * 4.0 / (a.getWidth() * a.getHeight());
  }
  /** Ayakların durduğu şeritte resmin sol ve sağ ucu */
  private int[] ayak(Bitmap b) { return ayak(b, 0.9, 0.95); }
  private int[] ayak(Bitmap b, double from, double to) {
    int y0 = (int) (h * (UST + from)), y1 = (int) (h * (UST + to)), l = vw, r = 0;
    for (int y = y0; y < y1; y++) for (int x = 0; x < vw; x++) if (Color.alpha(b.getPixel(x, y)) > 128) { l = Math.min(l, x); r = Math.max(r, x); }
    return new int[] {l, r};
  }

  private void olcu() throws Exception {
    // Hareket baştan kapalı (ayarlardan ya da az hareket): saat hiç çalışmaz
    durgun = true;
    kur("claude", "claude_hirka_dur", "dur", 675, null);
    durgun = false;
    Bitmap first = kare();
    // Düz hâli resmin kendisi
    Bitmap plain = Bitmap.createBitmap(vw, vh, Bitmap.Config.ARGB_8888);
    Paint smooth = new Paint(Paint.FILTER_BITMAP_FLAG);
    Bitmap art = android.graphics.BitmapFactory.decodeFile("assets/pet/claude_hirka_dur.webp");
    new Canvas(plain).drawBitmap(art, null, new android.graphics.RectF((float) (w * YAN), (float) (h * UST), (float) (w * YAN + w), (float) (h * UST + h)), smooth);
    olsun("hareket baştan kapalıyken resmin kendisi, kolun tek hâli: fark " + fark(first, plain), fark(first, plain) < 3);
    kur("claude", "claude_hirka_dur", "dur", 675, null);
    Bitmap just = kare();
    cagir(view, "run", false);
    ilerle(400);
    Bitmap rest = kare();
    olsun("hareket kapanınca yine resmin kendisi: fark " + fark(rest, plain), fark(rest, plain) < 3);
    int[] flat = ayak(rest);
    cagir(view, "run", true);
    ilerle(1500);
    // Kendi hâlinde saniyede kaç kez çizdiriyor, bir hesap ne kadar sürüyor
    List<?> meshes = ReflectionHelpers.getField(view, "meshes");
    int points = 0, drawn = 0, steps = 0;
    List<float[]> now = new ArrayList<>(), before = new ArrayList<>();
    for (Object m : meshes) { float[] at = ReflectionHelpers.getField(m, "now"); now.add(at); before.add(at.clone()); points += at.length / 2; }
    long from = System.nanoTime();
    for (double end = t + 20000; t < end; t += 16, steps++) {
      cagir(view, "at", t);
      boolean changed = false;
      for (int i = 0; i < now.size(); i++) if (!java.util.Arrays.equals(before.get(i), now.get(i))) { changed = true; before.set(i, now.get(i).clone()); }
      if (changed) drawn++;
    }
    // Yalnız hesabın kendisi: sınamanın karşılaştırması ve ad araması dışarıda
    Method at = view.getClass().getMethod("at", double.class);
    from = System.nanoTime();
    for (int i = 0; i < 3000; i++, t += 16) at.invoke(view, t);
    double micro = (System.nanoTime() - from) / 1000.0 / 3000;
    System.out.println("  240 dp, " + meshes.size() + " parça, " + points + " nokta: kendi hâlinde saniyede " + drawn / 20.0 + " çizim (60 hesaptan), hesap başına " + Math.round(micro) + " µs (bu bilgisayarda)");
    olsun("kendi hâlinde her karede çizdirmez", drawn / 20.0 < 45);
    his(1, 0, 0, 0, 0, 500);
    int[] right = ayak(kare());
    his(-1, 0, 0, 0, 0, 500);
    int[] left = ayak(kare());
    int slide = Math.max(Math.abs(right[0] - left[0]), Math.abs(right[1] - left[1]));
    olsun("parmak bir yandan öbürüne giderken ayaklar yerinde kalır: " + slide + " piksel (675 pikselde; duruşun kendi kayması 16), dururken " + flat[0] + "-" + flat[1], slide <= 24 && flat[1] > flat[0]);
    his(0, 0, 0, 0, 0, 100);
    // Telefondaki çizici (HardwareRenderer) aynı kareyi verir
    Bitmap soft = kare();
    try (ImageReader reader = ImageReader.newInstance(vw, vh, PixelFormat.RGBA_8888, 1)) {
      HardwareRenderer renderer = new HardwareRenderer();
      renderer.setOpaque(false);
      renderer.setSurface(reader.getSurface());
      RenderNode node = new RenderNode("pet");
      node.setPosition(0, 0, vw, vh);
      view.draw(node.beginRecording());
      node.endRecording();
      renderer.setContentRoot(node);
      renderer.createRenderRequest().syncAndDraw();
      Bitmap hard = Bitmap.createBitmap(vw, vh, Bitmap.Config.ARGB_8888);
      hard.copyPixelsFromBuffer(reader.acquireNextImage().getPlanes()[0].getBuffer());
      olsun("donanım çizicisi aynı kareyi verir: fark " + fark(hard, soft) + ", dolu " + Color.alpha(hard.getPixel(vw / 2, vh / 2)), fark(hard, soft) < 3 && Color.alpha(hard.getPixel(vw / 2, vh / 2)) > 200);
    }
    // Okunamayan resim uygulamayı düşürmez, JavaScript'e haber gider
    Class<?> sent = Class.forName("expo.modules.kotlin.viewevent.Sent");
    sent.getField("last").set(null, null);
    look.put("art", "file:///yok/boyle-bir-resim.webp");
    look.put("parts", List.of());
    cagir(view, "show", new HashMap<>(look));
    bosalt(300);
    kare();
    olsun("okunamayan resim haber verir, çökmez: " + sent.getField("last").get(null), sent.getField("last").get(null) != null);
    look.remove("numbers");
    cagir(view, "show", new HashMap<>(look));
    olsun("eksik tarif çökmez", true);
  }

  static void dene(Activity screen, JSONObject data, File dir) throws Exception {
    esle(data);
    Doku d = new Doku(screen, data, dir);
    d.olcu();
    d.pet("claude", "claude_hirka_dur");
    d.pet("kedi", "kedi_dur");
    d.pet("yak", "yak_dur");
    d.boylar();
    d.kiyafetler();
    d.kukla();
    d.selam();
  }
}
