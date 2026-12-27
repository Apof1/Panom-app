import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.HardwareRenderer;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.RenderNode;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.media.ImageReader;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import java.io.File;
import java.io.FileOutputStream;
import java.util.List;
import org.robolectric.Robolectric;
import org.robolectric.util.ReflectionHelpers;

/** Gerçek cam (Glass.kt): arkada duvar kâğıdı ve sayfayı bulanık gösteren cam. Kareler Android'in kendi çizicisiyle çizilir, cam.png'ye yazılır */
class Cam {
  private static final int W = 420, H = 640;
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }

  /** Sayfanın içi: renkli çizgiler, geri kalanı saydam */
  static class Cizgili extends View {
    int ink = Color.WHITE;
    Cizgili(Context c) { super(c); }
    @Override protected void onDraw(Canvas canvas) {
      Paint p = new Paint();
      p.setColor(ink);
      for (int x = 0; x < getWidth(); x += 40) canvas.drawRect(x, 0, x + 20, getHeight(), p);
    }
  }

  private static View yeni(String name, Context c) throws Exception {
    return (View) Class.forName("expo.modules.panom." + name).getConstructors()[0].newInstance(c, Class.forName("expo.modules.kotlin.AppContext").getConstructor().newInstance());
  }

  private static Bitmap kare(HardwareRenderer renderer, View root) {
    try (ImageReader reader = ImageReader.newInstance(W, H, PixelFormat.RGBA_8888, 1)) {
      root.getViewTreeObserver().dispatchOnPreDraw();
      renderer.setSurface(reader.getSurface());
      renderer.setContentRoot((RenderNode) ReflectionHelpers.callInstanceMethod(root, "updateDisplayListIfDirty"));
      renderer.createRenderRequest().syncAndDraw();
      Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
      b.copyPixelsFromBuffer(reader.acquireNextImage().getPlanes()[0].getBuffer());
      return b;
    }
  }

  /** Bir satırdaki en açık ve en koyu kırmızı değerin farkı: keskin çizgide büyük, bulanıkta küçük */
  private static int fark(Bitmap b, int y, int from, int to) {
    int min = 255, max = 0;
    for (int x = from; x < to; x++) { int v = Color.red(b.getPixel(x, y)); min = Math.min(min, v); max = Math.max(max, v); }
    return max - min;
  }

  private static void pencere() throws Exception {
    // Ekran'ın sınaması duvar kâğıdını boyalı bırakır
    Ekran.Kagit.renk = null;
    Activity a = Robolectric.buildActivity(Activity.class).setup().visible().get();
    View decor = a.getWindow().getDecorView();
    java.lang.reflect.Method show = Class.forName("expo.modules.panom.GlassKt").getMethod("showWallpaper", Activity.class, List.class, float.class);
    int flag = WindowManager.LayoutParams.FLAG_SHOW_WALLPAPER;
    List<Integer> ground = List.of(0xFF6E8A90, 0xFF50666B, 0xFF0C1C1F);
    show.invoke(null, a, ground, 0.72f);
    WindowManager.LayoutParams p = a.getWindow().getAttributes();
    olsun("pencerenin arkasında duvar kâğıdı görünür", (p.flags & flag) != 0 && p.format == PixelFormat.TRANSLUCENT);
    Bitmap b = Bitmap.createBitmap(20, 80, Bitmap.Config.ARGB_8888);
    Drawable veil = decor.getBackground();
    veil.setBounds(0, 0, 20, 80);
    b.eraseColor(Color.WHITE);
    veil.draw(new Canvas(b));
    veil.draw(new Canvas(b));
    int top = b.getPixel(10, 0);
    olsun("örtü eski karenin üstüne birikmez, yerine geçer", Math.abs(Color.alpha(top) - 184) < 2);
    // Telefon rengini söylemezse kâğıt beyaz sayılır: beyazın üstünde bile zemin temanın kendi renginde kalır
    Bitmap page = Bitmap.createBitmap(20, 80, Bitmap.Config.ARGB_8888);
    page.eraseColor(Color.WHITE);
    new Canvas(page).drawBitmap(b, 0, 0, null);
    int seen = page.getPixel(10, 0);
    olsun("beyaz duvar kâğıdında zemin temanın rengi: " + Integer.toHexString(seen), Math.abs(Color.red(seen) - 0x6E) < 4 && Math.abs(Color.green(seen) - 0x8A) < 4 && Math.abs(Color.blue(seen) - 0x90) < 4 && Color.red(page.getPixel(10, 79)) < 80);
    show.invoke(null, a, ground, 1f);
    p = a.getWindow().getAttributes();
    olsun("kapatınca pencere yine dolu", (p.flags & flag) == 0 && p.format == PixelFormat.OPAQUE && ((ColorDrawable) decor.getBackground()).getColor() == 0xFF0C1C1F);
  }

  static void dene(File dir) throws Exception {
    pencere();
    org.robolectric.android.controller.ActivityController<Activity> screen = Robolectric.buildActivity(Activity.class).create();
    Activity a = screen.get();
    a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
    screen.start().postCreate(null).resume().visible();
    FrameLayout root = new FrameLayout(a);
    ViewGroup page = (ViewGroup) yeni("GlassPage", a);
    Cizgili stripes = new Cizgili(a);
    View pane = yeni("GlassPane", a), inside = yeni("GlassPane", a);
    page.addView(stripes);
    root.addView(page, new FrameLayout.LayoutParams(W, H));
    a.setContentView(root, new FrameLayout.LayoutParams(W, H));
    org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(100));
    HardwareRenderer renderer = new HardwareRenderer();
    renderer.setOpaque(false);
    // Sayfa cam kapalıyken de GlassPage'in içindedir: sonradan açılınca yerinden oynamaz
    stripes.layout(0, 0, W, H);
    olsun("cam kapalıyken sayfa olduğu gibi çizilir", fark(kare(renderer, root), 480, 100, 320) > 200 && !((RenderNode) ReflectionHelpers.getField(page, "node")).hasDisplayList());
    page.addView(inside);
    root.addView(pane, new FrameLayout.LayoutParams(300, 160));
    org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(100));
    pane.setTranslationX(60);
    pane.setTranslationY(400);
    for (View v : new View[] {pane, inside}) {
      v.getClass().getMethod("setBlur", float.class).invoke(v, 16f);
      v.getClass().getMethod("setBase", int.class).invoke(v, 0x99102A2E);
    }
    // React Native çocukları kendisi yerleştirir, GlassPage karışmaz
    stripes.layout(0, 0, W, H);
    inside.layout(0, 200, W, 300);
    Bitmap one = kare(renderer, root);
    olsun("sayfa keskin, camın altı bulanık: " + fark(one, 100, 100, 320) + ", " + fark(one, 480, 100, 320), fark(one, 100, 100, 320) > 200 && fark(one, 480, 100, 320) < 40 && Color.red(one.getPixel(210, 480)) > 60);
    olsun("saydam zeminde camın arkası da saydam: " + Color.alpha(one.getPixel(210, 480)), Color.alpha(one.getPixel(210, 480)) > 0x99 && Color.alpha(one.getPixel(210, 480)) < 250);
    olsun("sayfanın içindeki cam çizilmez, sonsuza dönmez", fark(one, 250, 100, 320) > 200);
    // Cam keskin sayfayı silip yerine geçer. Hazır resmin (renderToHardwareTextureAndroid) içinde yalnız o resmi silebilir: cubuk.tsx cam açıkken onu kullanmaz
    pane.setLayerType(View.LAYER_TYPE_HARDWARE, null);
    olsun("hazır resme alınan saydam camdan sayfanın keskin hâli sızar: " + fark(kare(renderer, root), 480, 100, 320), fark(kare(renderer, root), 480, 100, 320) > 10);
    pane.setLayerType(View.LAYER_TYPE_NONE, null);
    // Yalnızca sayfanın içi değişir: cama kimse haber vermez
    stripes.ink = Color.RED;
    stripes.invalidate();
    Bitmap two = kare(renderer, root);
    int glass = two.getPixel(210, 480);
    olsun("sayfa değişince cam aynı karede değişir", Color.red(glass) > Color.green(glass) + 40 && Color.green(glass) < Color.green(one.getPixel(210, 480)) - 40);
    pane.setTranslationY(80);
    Bitmap three = kare(renderer, root);
    olsun("cam kayınca bulanıklık peşinden gelir", fark(three, 160, 100, 320) < 40 && fark(three, 480, 100, 320) > 200);
    root.removeView(page);
    Bitmap four = kare(renderer, root);
    olsun("sayfa yoksa cam hiçbir şey çizmez", four.getPixel(210, 160) == 0);
    Bitmap sheet = Bitmap.createBitmap(3 * (W + 10), H, Bitmap.Config.ARGB_8888);
    Canvas canvas = new Canvas(sheet);
    canvas.drawColor(0xFF3E6F92);
    canvas.drawBitmap(one, 0, 0, null);
    canvas.drawBitmap(two, W + 10, 0, null);
    canvas.drawBitmap(three, 2 * (W + 10), 0, null);
    try (FileOutputStream out = new FileOutputStream(new File(dir, "cam.png"))) { sheet.compress(Bitmap.CompressFormat.PNG, 100, out); }
  }
}
