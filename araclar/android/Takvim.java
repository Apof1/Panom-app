import android.content.ContentProvider;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import java.lang.reflect.InvocationTargetException;
import java.util.Map;
import java.util.TreeMap;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowContentResolver;

/** Modülün takvim kodu (Agenda.kt), Android'in takviminin kurallarını uygulayan bir sahtesiyle: CalendarProvider2.validateEventData */
class Takvim extends ContentProvider {
  private final Map<Long, ContentValues> kayit = new TreeMap<>();
  private String son = "";
  private long sira = 40;

  private static void denetle(ContentValues v) {
    boolean end = v.getAsLong("dtend") != null, length = v.getAsString("duration") != null, rule = v.getAsString("rrule") != null;
    if (v.getAsLong("calendar_id") == null || v.getAsString("eventTimezone") == null || v.getAsLong("dtstart") == null) throw new IllegalArgumentException("eksik alan " + v);
    if (end == length) throw new IllegalArgumentException("dtend ya da duration, ikisi birden değil " + v);
    if (rule && !length) throw new IllegalArgumentException("tekrarlı kayda duration gerekir " + v);
    if (v.getAsInteger("allDay") == 1 && (!"UTC".equals(v.getAsString("eventTimezone")) || v.getAsLong("dtstart") % 86400000 != 0)) throw new IllegalArgumentException("tüm gün UTC gece yarısı başlar " + v);
  }

  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri uri) { return null; }
  @Override public Uri insert(Uri uri, ContentValues v) {
    denetle(v);
    kayit.put(++sira, new ContentValues(v));
    return ContentUris.withAppendedId(uri, sira);
  }
  @Override public int update(Uri uri, ContentValues v, String s, String[] a) {
    ContentValues old = kayit.get(ContentUris.parseId(uri));
    if (old == null) return 0;
    ContentValues all = new ContentValues(old);
    all.putAll(v);
    denetle(all);
    kayit.put(ContentUris.parseId(uri), all);
    return 1;
  }
  @Override public int delete(Uri uri, String s, String[] a) { return kayit.remove(ContentUris.parseId(uri)) == null ? 0 : 1; }
  @Override public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
    MatrixCursor c = new MatrixCursor(columns);
    if (uri.getPath().contains("calendars")) {
      c.addRow(new Object[] {1, "Telefon", "Telefon", "LOCAL", 0});
      c.addRow(new Object[] {4, "Aile", "ben@ornek.com", "com.google", 0});
      c.addRow(new Object[] {5, "ben@ornek.com", "ben@ornek.com", "com.google", 1});
    } else c.addRow(new Object[] {9, "Diş", 1000L, 2000L, 0, 0xFF3366CC});
    son = where + " " + java.util.Arrays.toString(args);
    return c;
  }

  private static Object cagir(String name, Object... args) throws Exception {
    for (java.lang.reflect.Method m : Class.forName("expo.modules.panom.AgendaKt").getMethods())
      if (m.getName().equals(name)) try { return m.invoke(null, args); } catch (InvocationTargetException e) { throw new Exception(name + ": " + e.getCause()); }
    throw new NoSuchMethodException(name);
  }
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }

  static void dene(android.app.Application app) throws Exception {
    Takvim t = new Takvim();
    ShadowContentResolver.registerProviderInternal("com.android.calendar", t);
    olsun("izin yokken sessizce boş döner", cagir("calendarsOf", app) == null && cagir("eventsBetween", app, 0L, 1L) == null);
    Shadows.shadowOf(app).grantPermissions("android.permission.READ_CALENDAR", "android.permission.WRITE_CALENDAR");
    olsun("ana Google takvimi önce gelir", String.valueOf(cagir("calendarsOf", app)).matches("\\[\\{id=5,.*id=4,.*id=1,.*"));
    long gun = 1798761600000L; // 1 Ocak 2027, UTC gece yarısı
    String id = (String) cagir("saveEvent", app, null, "5", "Saatli", gun + 1, false, null);
    ContentValues v = t.kayit.get(Long.parseLong(id));
    olsun("saatli iş bir saat sürer, Panom damgası taşır", v.getAsLong("dtend") - v.getAsLong("dtstart") == 3600000 && app.getPackageName().equals(v.getAsString("customAppPackage")) && v.getAsLong("calendar_id") == 5);
    olsun("aynı kayıt tekrarlı olur", id.equals(cagir("saveEvent", app, id, "5", "Tekrarlı", gun + 1, false, "FREQ=WEEKLY")) && "P3600S".equals(t.kayit.get(Long.parseLong(id)).getAsString("duration")));
    olsun("aynı kayıt tüm gün olur", id.equals(cagir("saveEvent", app, id, "5", "Tüm gün", gun, true, null)) && t.kayit.get(Long.parseLong(id)).getAsLong("dtend") == gun + 86400000 && t.kayit.size() == 1);
    olsun("tüm gün tekrarlı", "P1D".equals(t.kayit.get(Long.parseLong((String) cagir("saveEvent", app, null, "5", "Her ay", gun, true, "FREQ=MONTHLY"))).getAsString("duration")));
    cagir("dropEvent", app, id);
    String yeni = (String) cagir("saveEvent", app, id, "5", "Yeniden", gun, true, null);
    olsun("takvimden silinmiş kayıt yeniden yazılır", !id.equals(yeni) && t.kayit.size() == 2);
    String okunan = String.valueOf(cagir("eventsBetween", app, 0L, 5000L));
    olsun("okurken Panom'un yazdıkları gelmez", okunan.contains("title=Diş") && t.son.contains("customAppPackage IS NULL OR customAppPackage != ?") && t.son.contains(app.getPackageName()));
  }
}
