import android.app.Application;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.UnknownHostException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import kotlin.jvm.functions.Function0;
import kotlin.jvm.functions.Function1;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowConnectivityManager;
import org.robolectric.shadows.ShadowNetwork;
import org.robolectric.shadows.ShadowNetworkCapabilities;

/** Evdeki karta tek soru (Card.kt), bu bilgisayarda duran huysuz bir kartla: asılı kalan, damlatan, yalan söyleyen, erken kapatan */
class Kart {
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam kart: " : "  HATA kart: ") + what); }

  interface Cevap { void yaz(OutputStream out) throws Exception; }
  /** Bu bilgisayardaki kart. istek: ona gelenler, olduğu gibi */
  private static class Sahte implements AutoCloseable {
    final ServerSocket door;
    final List<String> istek = new CopyOnWriteArrayList<>();
    final AtomicInteger kapandi = new AtomicInteger();
    Sahte(String at, int port, boolean kapat, Cevap cevap) throws Exception {
      door = new ServerSocket(port, 5, InetAddress.getByName(at));
      Thread t = new Thread(() -> {
        while (!door.isClosed()) try (Socket s = door.accept()) {
          istek.add(oku(s.getInputStream()));
          try { cevap.yaz(s.getOutputStream()); s.getOutputStream().flush(); } catch (Exception e) { /* telefon vazgeçti */ }
          if (kapat) continue;
          // Telefonun hattı kapatmasını bekler
          s.setSoTimeout(5000);
          try { while (s.getInputStream().read() >= 0) ; } catch (java.net.SocketTimeoutException e) { continue; } catch (Exception e) { /* koptu */ }
          kapandi.incrementAndGet();
        } catch (Exception e) { /* kapı kapandı */ }
      });
      t.setDaemon(true);
      t.start();
    }
    Sahte(boolean kapat, Cevap cevap) throws Exception { this("127.0.0.1", 0, kapat, cevap); }
    int port() { return door.getLocalPort(); }
    @Override public void close() throws Exception { door.close(); }
    private static String oku(InputStream in) throws Exception {
      ByteArrayOutputStream all = new ByteArrayOutputStream();
      int more = Integer.MAX_VALUE;
      while (more-- > 0) {
        int c = in.read();
        if (c < 0) break;
        all.write(c);
        String s = all.toString("UTF-8");
        if (more > 100000 && s.endsWith("\r\n\r\n")) {
          java.util.regex.Matcher m = java.util.regex.Pattern.compile("Content-Length: (\\d+)").matcher(s);
          more = m.find() ? Integer.parseInt(m.group(1)) : 0;
        }
      }
      return all.toString("UTF-8");
    }
  }
  private static Cevap de(String head, String body) { return out -> out.write((head + "\r\n\r\n" + body).getBytes("UTF-8")); }
  private static String iyi(String body) throws Exception { return "HTTP/1.0 200 OK\r\nContent-Type: application/json\r\nContent-Length: " + body.getBytes("UTF-8").length + "\r\nConnection: close"; }

  private static final Function1<InetAddress, Boolean> BURASI = InetAddress::isLoopbackAddress;
  private static final Function1<String, InetAddress[]> BUL = ad -> new InetAddress[] {yer("127.0.0.1")};
  private static InetAddress yer(String at) { try { return InetAddress.getByName(at); } catch (UnknownHostException e) { throw new IllegalStateException(e); } }
  private static long sure;
  /** Bulunan ad bu kadar aranmaz */
  private static long aklindaMs = 3600000;
  /** Cevap, yoksa "! neden" */
  private static String sor(Function1<String, InetAddress[]> find, Function1<InetAddress, Boolean> near, Function1<InetAddress, Boolean> home, long nameMs, String host, int port, String path, String body) throws Exception {
    Class<?> type = Class.forName("expo.modules.panom.Way");
    Object way = type.getConstructor(Function1.class, Function0.class, Function1.class, Function1.class, long.class, long.class).newInstance(find, (Function0<Socket>) Socket::new, near, home, nameMs, aklindaMs);
    long start = System.nanoTime();
    try {
      return (String) type.getMethod("ask", String.class, int.class, String.class, String.class).invoke(way, host, port, path, body);
    } catch (InvocationTargetException e) {
      return "! " + e.getCause().getMessage();
    } finally {
      sure = (System.nanoTime() - start) / 1000000;
    }
  }
  private static int kacinci;
  private static String sor(int port, String path, String body) throws Exception { return sor(BUL, at -> true, BURASI, 4500, "kart" + kacinci++ + ".local", port, path, body); }

  static void dene(Application app) throws Exception {
    String line = "{\"ad\":\"Fesleğen\",\"deger\":\"%38\",\"dugme\":\"Işığı söndür\"}";
    try (Sahte k = new Sahte(true, de(iyi(line), line))) {
      String got = sor(BUL, at -> true, BURASI, 4500, "kart.local", k.port(), "/panom", null);
      olsun("söylediği olduğu gibi gelir", line.equals(got));
      olsun("istekte adres ve yoldan başka bir şey yok", k.istek.toString().equals("[GET /panom HTTP/1.0\r\nHost: kart.local:" + k.port() + "\r\n\r\n]"));
      sor(k.port(), "/panom/dugme", "dugme=%C4%B0ki");
      sor(k.port(), "/json/state", "{\"on\":true}");
      olsun("düğme ve lamba yazılır, her biri bir kez", k.istek.size() == 3 && k.istek.get(1).startsWith("POST /panom/dugme HTTP/1.0\r\nHost: kart0.local:") && k.istek.get(1).endsWith("\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: 14\r\n\r\ndugme=%C4%B0ki") && k.istek.get(2).endsWith("\r\nContent-Type: application/json\r\nContent-Length: 11\r\n\r\n{\"on\":true}"));
    }
    try (Sahte k = new Sahte(false, de(iyi(line), line))) {
      olsun("hattı kapatmayan kart beklenmez: " + line.equals(sor(k.port(), "/panom", null)) + ", " + sure + " ms", sure < 900);
    }
    try (Sahte k = new Sahte(true, de("HTTP/1.1 200 OK\nServer: x", line))) {
      olsun("boyunu söylemeyen, satırını eksik bitiren de anlaşılır", line.equals(sor(k.port(), "/panom", null)));
    }
    try (Sahte k = new Sahte(false, out -> {})) {
      String got = sor(k.port(), "/panom/dugme", "dugme=Yak");
      Thread.sleep(600);
      olsun("asılı kalan kart: " + got + ", " + sure + " ms, " + k.istek.size() + " istek, hat kapandı " + k.kapandi, got.equals("! sessiz") && sure >= 1400 && sure < 2300 && k.istek.size() == 1 && k.kapandi.get() == 1);
    }
    try (Sahte k = new Sahte(true, out -> { Thread.sleep(2200); de(iyi(line), line).yaz(out); })) {
      String got = sor(k.port(), "/panom/dugme", "dugme=Yak");
      Thread.sleep(1500);
      olsun("geç kalan kart: beklenmez, istek yinelenmez", got.equals("! sessiz") && sure < 2300 && k.istek.size() == 1);
    }
    try (Sahte k = new Sahte(true, out -> { for (byte b : (iyi(line) + "\r\n\r\n" + line).getBytes("UTF-8")) { out.write(b); out.flush(); Thread.sleep(60); } })) {
      String got = sor(k.port(), "/panom", null);
      olsun("damla damla konuşan: " + got + ", " + sure + " ms", got.equals("! sessiz") && sure < 2300);
    }
    try (Sahte k = new Sahte(true, out -> { de("HTTP/1.0 200 OK", "").yaz(out); for (int i = 0; i < 4000; i++) out.write(new byte[8192]); })) {
      String got = sor(k.port(), "/panom", null);
      olsun("susmayan kart: " + got + ", " + sure + " ms", got.equals("! bozuk") && sure < 900);
    }
    StringBuilder yalan = new StringBuilder();
    for (String head : new String[] {"HTTP/1.0 200 OK\r\nContent-Length: 4000", "HTTP/1.0 200 OK\r\nContent-Length: 999999999", "HTTP/1.0 404 Not Found", "HTTP/1.0 500 Oops\r\nContent-Length: 3", "SSH-2.0-OpenSSH_9.6", "HTTP/9.9 200 OK", "HTTP/1.0 2000 OK", "\u0000\u0001"})
      try (Sahte k = new Sahte(true, de(head, "{}"))) { yalan.append(sor(k.port(), "/panom", null)).append(' '); }
    olsun("yalan söyleyene inanılmaz: " + yalan, yalan.toString().equals("! bozuk ".repeat(8)));
    try (Sahte uzak = new Sahte(true, de(iyi("{}"), "{}")); Sahte k = new Sahte(true, de("HTTP/1.1 302 Found\r\nLocation: http://127.0.0.1:" + uzak.port() + "/panom\r\nContent-Length: 0", ""))) {
      olsun("başka yere yollayanın ardından gidilmez", sor(k.port(), "/panom", null).equals("! bozuk") && uzak.istek.isEmpty());
    }
    try (Sahte k = new Sahte(true, out -> {}); Sahte yarim = new Sahte(true, out -> out.write("HTTP/1.0 200 OK\r\nConte".getBytes()))) {
      olsun("erken kapatan: " + sor(k.port(), "/panom", null) + ", " + sor(yarim.port(), "/panom", null), sor(k.port(), "/panom", null).equals("! sessiz") && sure < 900 && sor(yarim.port(), "/panom", null).equals("! bozuk"));
    }

    // Kime sorulur
    Class<?> kt = Class.forName("expo.modules.panom.CardKt");
    java.lang.reflect.Method atHome = kt.getMethod("atHome", InetAddress.class);
    StringBuilder yanlis = new StringBuilder();
    for (String at : new String[] {"10.0.0.1", "10.255.255.254", "172.16.0.1", "172.31.255.254", "192.168.0.1", "192.168.255.254", "::ffff:192.168.1.4"}) if (!(Boolean) atHome.invoke(null, yer(at))) yanlis.append(at).append(' ');
    for (String at : new String[] {"8.8.8.8", "127.0.0.1", "0.0.0.0", "169.254.1.1", "100.64.0.1", "172.15.0.1", "172.32.0.1", "192.167.1.1", "192.169.1.1", "224.0.0.251", "255.255.255.255", "::1", "fe80::1", "fd00::1", "::ffff:8.8.8.8"}) if ((Boolean) atHome.invoke(null, yer(at))) yanlis.append(at).append(' ');
    olsun("yalnızca evdeki adresler geçer " + yanlis, yanlis.length() == 0);
    Function1<InetAddress, Boolean> kural = at -> { try { return (Boolean) atHome.invoke(null, at); } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); } };
    try (Sahte k = new Sahte(true, de(iyi("{}"), "{}"))) {
      String[] got = {
        sor(ad -> new InetAddress[] {yer("93.184.216.34")}, at -> true, kural, 4500, "disarida.com", k.port(), "/panom", null),
        sor(BUL, at -> true, kural, 4500, "telefon.local", k.port(), "/panom", null),
        sor(ad -> { throw new IllegalStateException(new UnknownHostException(ad)); }, at -> true, BURASI, 4500, "yok.local", k.port(), "/panom", null),
        sor(ad -> { try { Thread.sleep(3000); } catch (InterruptedException e) { /* */ } return new InetAddress[] {yer("127.0.0.1")}; }, at -> true, BURASI, 300, "yavas.local", k.port(), "/panom", null),
      };
      olsun("adı dışarıyı, telefonun kendisini ya da hiçbir yeri gösterene sorulmaz: " + String.join(", ", got), String.join(",", got).equals("! uzak,! uzak,! ad,! ad") && sure < 900 && k.istek.isEmpty());
      olsun("birkaç adresten evdeki seçilir", sor(ad -> new InetAddress[] {yer("93.184.216.34"), yer("::1"), yer("127.0.0.1")}, at -> true, at -> at.getHostAddress().equals("127.0.0.1"), 4500, "coklu.local", k.port(), "/panom", null).equals("{}"));
      int bos;
      try (ServerSocket s = new ServerSocket(0)) { bos = s.getLocalPort(); }
      olsun("kimse yoksa aynı ağda mı diye bakılır", sor(BUL, at -> true, BURASI, 4500, "a.local", bos, "/panom", null).equals("! yok") && sor(BUL, at -> false, BURASI, 4500, "b.local", bos, "/panom", null).equals("! baska"));
    }

    // Ad bir kez aranır; kart başka adrese geçtiyse yeniden
    AtomicInteger arandi = new AtomicInteger();
    String[] nerede = {"127.0.0.1"};
    Function1<String, InetAddress[]> ara = ad -> { arandi.incrementAndGet(); return new InetAddress[] {yer(nerede[0])}; };
    int port;
    try (Sahte k = new Sahte(true, de(iyi("{}"), "{}"))) {
      port = k.port();
      for (int i = 0; i < 3; i++) sor(ara, at -> true, BURASI, 4500, "gezgin.local", port, "/panom", null);
      olsun("ad bir kez aranır", arandi.get() == 1 && k.istek.size() == 3);
    }
    nerede[0] = "127.0.0.2";
    try (Sahte k = new Sahte("127.0.0.2", port, true, de(iyi("{}"), "{}"))) {
      olsun("adresi değişen kart yeniden bulunur", sor(ara, at -> true, BURASI, 4500, "gezgin.local", port, "/panom/dugme", "dugme=Yak").equals("{}") && arandi.get() == 2 && k.istek.size() == 1);
    }

    AtomicInteger soru = new AtomicInteger();
    Function1<String, InetAddress[]> kayip = ad -> { if (soru.incrementAndGet() > 1) throw new IllegalStateException(new UnknownHostException(ad)); return new InetAddress[] {yer("127.0.0.1")}; };
    try (Sahte k = new Sahte(true, de(iyi("{}"), "{}"))) {
      aklindaMs = 0;
      String[] got = {sor(kayip, at -> true, BURASI, 4500, "kayip.local", k.port(), "/panom", null), sor(kayip, at -> true, BURASI, 4500, "kayip.local", k.port(), "/panom", null)};
      aklindaMs = 3600000;
      olsun("havada kaybolan arama kartı yok saydırmaz, son bulunduğu yere sorulur", String.join(",", got).equals("{},{}") && soru.get() == 2 && k.istek.size() == 2);
    }

    // Telefonun ağları
    ConnectivityManager all = (ConnectivityManager) app.getSystemService(Context.CONNECTIVITY_SERVICE);
    ShadowConnectivityManager net = Shadows.shadowOf(all);
    java.lang.reflect.Method ask = kt.getMethod("askCard", Context.class, String.class, int.class, String.class, String.class);
    net.clearAllNetworks();
    StringBuilder neden = new StringBuilder();
    neden.append(((Map<?, ?>) ask.invoke(null, app, "192.168.1.4", 80, "/panom", null)).get("why"));
    int id = 90;
    for (int[] yol : new int[][] {{NetworkCapabilities.TRANSPORT_CELLULAR}, {NetworkCapabilities.TRANSPORT_WIFI, NetworkCapabilities.TRANSPORT_VPN}}) {
      Network n = ShadowNetwork.newInstance(id++);
      NetworkCapabilities can = ShadowNetworkCapabilities.newInstance();
      for (int t : yol) Shadows.shadowOf(can).addTransportType(t);
      net.addNetwork(n, null);
      net.setNetworkCapabilities(n, can);
      neden.append(' ').append(((Map<?, ?>) ask.invoke(null, app, "192.168.1.4", 80, "/panom", null)).get("why"));
    }
    olsun("Wi-Fi yoksa, yalnız mobil veri ya da VPN varsa sorulmaz: " + neden, neden.toString().equals("wifi wifi wifi"));

    // Yönlendirici yeniden başlayınca iki kart adres değiştirmiş olabilir: eski bağlantıda bulunan adresler unutulur. Ad burada aranamaz, yalnız akılda kalana bakılır
    java.lang.reflect.Field known = kt.getDeclaredField("known");
    known.setAccessible(true);
    Map<?, ?> akil = (Map<?, ?>) known.get(null);
    StringBuilder kalan = new StringBuilder();
    try (Sahte k = new Sahte(true, de(iyi("{}"), "{}"))) {
      for (int ag : new int[] {95, 95, 96}) {
        net.clearAllNetworks();
        Network n = ShadowNetwork.newInstance(ag);
        NetworkCapabilities can = ShadowNetworkCapabilities.newInstance();
        Shadows.shadowOf(can).addTransportType(NetworkCapabilities.TRANSPORT_WIFI);
        net.addNetwork(n, null);
        net.setNetworkCapabilities(n, can);
        sor(BUL, at -> true, BURASI, 4500, "akilda.local", k.port(), "/panom", null);
        kalan.append(((Map<?, ?>) ask.invoke(null, app, "baska.local", 80, "/panom", null)).get("why")).append(akil.containsKey("akilda.local") ? " durur, " : " unutulur, ");
      }
    }
    olsun("bağlantı değişince bulunan adresler unutulur: " + kalan, kalan.toString().equals("ad unutulur, ad durur, ad unutulur, "));
  }
}
