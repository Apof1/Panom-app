package com.reactnativeandroidwidget;

import android.app.Application;
import android.content.Context;
import android.content.ContextWrapper;
import android.os.Looper;
import android.os.PowerManager;
import androidx.work.Data;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactHost;
import com.facebook.react.ReactInstanceEventListener;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.jstasks.HeadlessJsTaskContext;
import java.util.List;
import org.robolectric.Shadows;

/** Widget işi: uygulamanın kodu uyanıkken sıraya girmeden hemen çalışır (yamadaki runNow) */
public class Isci {
  static ReactContext awake;
  static class Uygulama extends Application implements ReactApplication {
    public ReactHost getReactHost() {
      return new ReactHost() {
        public ReactContext getCurrentReactContext() { return awake; }
        public void addReactInstanceEventListener(ReactInstanceEventListener l) {}
        public void removeReactInstanceEventListener(ReactInstanceEventListener l) {}
        public void start() {}
      };
    }
  }
  private static void olsun(String what, boolean pass) { System.out.println((pass ? "  tamam " : "  HATA ") + what); }
  public static void dene(Application real) {
    Application fake = new Uygulama();
    Context app = new ContextWrapper(real) { @Override public Context getApplicationContext() { return fake; } };
    List<com.facebook.react.jstasks.HeadlessJsTaskConfig> started = HeadlessJsTaskContext.started;
    Data data = new Data.Builder().putString("widgetName", "MuzikWidget").putInt("widgetId", 5).putString("widgetAction", "WIDGET_UPDATE").build();
    PowerManager power = (PowerManager) real.getSystemService(Context.POWER_SERVICE);
    awake = null;
    olsun("uygulamanın kodu uykudaysa iş sıraya girer", !RNWidgetBackgroundTaskWorker.runNow(app, data) && started.isEmpty());
    awake = new ReactContext(real);
    Shadows.shadowOf(power).turnScreenOn(false);
    olsun("ekran kapalıyken iş sıraya girer", !RNWidgetBackgroundTaskWorker.runNow(app, data) && started.isEmpty());
    Shadows.shadowOf(power).turnScreenOn(true);
    boolean ran = RNWidgetBackgroundTaskWorker.runNow(app, data);
    // Önceki sahneler saati ileri almış olabilir: o ana kadar bekleyenler de işlensin
    Shadows.shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(1));
    olsun("uyanıkken hemen çalışır, bilgisi tamdır", ran && started.size() == 1 && "RNWidgetBackgroundTask".equals(started.get(0).name) && "MuzikWidget".equals(started.get(0).data.getString("widgetName")) && started.get(0).data.getInt("widgetId") == 5 && started.get(0).data.hasKey("screenInfo"));
    long before = System.currentTimeMillis();
    new RNWidgetProvider().onReceive(app, new android.content.Intent(app.getPackageName() + ".WIDGET_CLICK").putExtra("widgetId", 5).putExtra("clickAction", "PRESS").putExtra("clickActionData", new android.os.Bundle()));
    Shadows.shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(1));
    com.facebook.react.bridge.WritableMap tap = started.get(started.size() - 1).data;
    olsun("dokunuş parmağın değdiği anı taşır", started.size() == 2 && "PRESS".equals(tap.getString("clickAction")) && tap.getDouble("clickedAt") >= before && tap.getDouble("clickedAt") <= System.currentTimeMillis());
    awake = null;
  }
}
