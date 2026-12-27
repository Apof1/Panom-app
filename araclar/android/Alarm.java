import android.app.Activity;
import android.app.AlarmManager;
import android.app.Application;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.provider.AlarmClock;
import java.lang.reflect.Method;
import org.robolectric.Robolectric;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowPackageManager;

/** Telefonun çalar saati: sıradaki alarmı okumak ve saat uygulamasına kurdurmak (Alarm.kt) */
class Alarm {
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  static void dene(Application app) throws Exception {
    Class<?> kt = Class.forName("expo.modules.panom.AlarmKt");
    Method next = kt.getMethod("nextAlarm", Context.class), set = kt.getMethod("setAlarm", Activity.class, int.class, int.class, String.class);
    AlarmManager alarms = app.getSystemService(AlarmManager.class);
    PendingIntent ring = PendingIntent.getBroadcast(app, 1, new Intent("cal"), PendingIntent.FLAG_IMMUTABLE), show = PendingIntent.getActivity(app, 2, new Intent("goster"), PendingIntent.FLAG_IMMUTABLE);
    double at = System.currentTimeMillis() + 3600000L;
    olsun("alarm yokken boş", next.invoke(null, app) == null);
    alarms.setAlarmClock(new AlarmManager.AlarmClockInfo((long) at, show), ring);
    olsun("kendi kurduğumuz sayılmaz", next.invoke(null, app) == null);
    Shadows.shadowOf(show).setCreatorPackage("com.android.deskclock");
    olsun("saatin alarmı vaktiyle gelir", Double.valueOf(at).equals(next.invoke(null, app)));
    alarms.setAlarmClock(new AlarmManager.AlarmClockInfo((long) at, null), ring);
    olsun("sayfası olmayan alarm da sayılır", Double.valueOf(at).equals(next.invoke(null, app)));
    alarms.cancel(ring);
    olsun("alarm kaldırılınca yine boş", next.invoke(null, app) == null);

    Activity screen = Robolectric.buildActivity(Activity.class).setup().get();
    // Telefondaki gibi: açacak uygulama yoksa Android hata verir
    Shadows.shadowOf(app).checkActivities(true);
    olsun("saat uygulaması yoksa çökmeden hayır der", !(boolean) set.invoke(null, screen, 8, 15, "Ders"));
    ComponentName clock = new ComponentName("com.android.deskclock", "Saat");
    ShadowPackageManager apps = Shadows.shadowOf(app.getPackageManager());
    apps.addActivityIfNotPresent(clock);
    IntentFilter takes = new IntentFilter(AlarmClock.ACTION_SET_ALARM);
    takes.addCategory(Intent.CATEGORY_DEFAULT);
    apps.addIntentFilterForActivity(clock, takes);
    while (Shadows.shadowOf(screen).getNextStartedActivity() != null);
    boolean bad = (boolean) set.invoke(null, null, 8, 15, "Ders");
    for (int[] t : new int[][] { { -1, 0 }, { 24, 0 }, { 8, -1 }, { 8, 60 } }) bad |= (boolean) set.invoke(null, screen, t[0], t[1], "Ders");
    olsun("ekran yokken ve olmayan saatte istenmez", !bad && Shadows.shadowOf(screen).getNextStartedActivity() == null);
    boolean yes = (boolean) set.invoke(null, screen, 0, 5, "Ders ".repeat(100));
    Intent i = Shadows.shadowOf(screen).getNextStartedActivity();
    olsun("saat uygulamasından ekransız istenir, uzun yazı kısalır", yes && AlarmClock.ACTION_SET_ALARM.equals(i.getAction()) && i.getIntExtra(AlarmClock.EXTRA_HOUR, -1) == 0 && i.getIntExtra(AlarmClock.EXTRA_MINUTES, -1) == 5
      && i.getBooleanExtra(AlarmClock.EXTRA_SKIP_UI, false) && i.getStringExtra(AlarmClock.EXTRA_MESSAGE).length() == 60 && i.getExtras().size() == 4 && i.getPackage() == null);
    Shadows.shadowOf(app).checkActivities(false);
  }
}
