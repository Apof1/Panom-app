import android.graphics.Bitmap;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.lang.reflect.Method;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Arrays;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** İnternetteki resim (Fetch.kt), huysuz bir sunucuyla: cevap vermeyen, susmayan ya da damlatan kimseyi bekletmez, bağlantı her yolda kapanır */
class Ag {
  interface Sunucu { void yaz(OutputStream out) throws Exception; }

  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam ağ: " : "  HATA ağ: ") + what); }
  private static OutputStream basla(OutputStream out, String head) throws Exception { out.write(("HTTP/1.1 " + head + "\r\nContent-Type: image/jpeg\r\n\r\n").getBytes()); out.flush(); return out; }

  /** Gelen; gelmediyse null. sonuc: süre (ms) ve bağlantının kapanıp kapanmadığı */
  private static byte[] iste(int patience, int most, long[] sonuc, Sunucu sunucu) throws Exception {
    Method fetch = Class.forName("expo.modules.panom.FetchKt").getMethod("fetchBytes", String.class, int.class, int.class);
    CountDownLatch closed = new CountDownLatch(1);
    try (ServerSocket door = new ServerSocket(0, 5, InetAddress.getByName("127.0.0.1"))) {
      Thread t = new Thread(() -> {
        try (Socket s = door.accept()) {
          s.setSoTimeout(4000);
          byte[] ask = new byte[4096];
          s.getInputStream().read(ask);
          try { sunucu.yaz(s.getOutputStream()); } catch (Exception e) { /* karşı taraf kapattı */ }
          s.shutdownOutput();
          while (s.getInputStream().read(ask) >= 0) ;
          closed.countDown();
        } catch (java.net.SocketTimeoutException e) { /* dört saniyedir açık duruyor */
        } catch (Exception e) { closed.countDown(); }
      });
      t.setDaemon(true);
      t.start();
      long start = System.nanoTime();
      byte[] got = null;
      try { got = (byte[]) fetch.invoke(null, "http://127.0.0.1:" + door.getLocalPort() + "/resim.jpg", patience, most); } catch (java.lang.reflect.InvocationTargetException e) { /* vazgeçti */ }
      sonuc[0] = (System.nanoTime() - start) / 1000000;
      sonuc[1] = closed.await(3, TimeUnit.SECONDS) ? 1 : 0;
      return got;
    }
  }

  static void dene() throws Exception {
    ByteArrayOutputStream file = new ByteArrayOutputStream();
    Bitmap.createBitmap(1200, 800, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.JPEG, 90, file);
    byte[] photo = file.toByteArray();
    long[] r = new long[2];
    olsun("resim olduğu gibi gelir", Arrays.equals(iste(2000, 1 << 20, r, out -> basla(out, "200 OK").write(photo)), photo) && r[1] == 1);
    olsun("bulunmayan sayfada da bağlantı kapanır", iste(2000, 1 << 20, r, out -> basla(out, "404 Not Found").write(photo)) == null && r[1] == 1);
    olsun("cevap vermeyen sunucu beklenmez: " + (iste(300, 1 << 20, r, out -> Thread.sleep(3000)) == null) + ", " + r[0] + " ms", r[0] >= 250 && r[0] < 1500);
    olsun("susmayan sunucuda sınırda durulur", iste(2000, 1 << 18, r, out -> { basla(out, "200 OK"); for (int i = 0; i < 4000; i++) out.write(photo); }) == null && r[0] < 1500 && r[1] == 1);
    olsun("damla damla gelen de beklenmez: " + (iste(300, 1 << 20, r, out -> { basla(out, "200 OK"); for (int i = 0; i < 40; i++) { out.write(7); out.flush(); Thread.sleep(100); } }) == null) + ", " + r[0] + " ms", r[0] >= 800 && r[0] < 2000);

    Method decode = Class.forName("expo.modules.panom.FetchKt").getMethod("decodeFor", byte[].class, int.class);
    Bitmap small = (Bitmap) decode.invoke(null, photo, 240), whole = (Bitmap) decode.invoke(null, photo, 900);
    olsun("resim istenenden küçük olmaz, gerekenden büyük okunmaz: " + small.getWidth() + ", " + whole.getWidth(), small.getWidth() == 300 && whole.getWidth() == 1200);
    olsun("resim olmayan veri boş döner", decode.invoke(null, "<html>".getBytes(), 240) == null);
  }
}
