# React ve Expo'nun widget kitaplığında kullanılan küçük parçalarının yerine geçen sınıflar. Android'in kendisi gerçek (dene.sh indirir).
# "== paket.Sınıf tür" başlığı, altında gövdesi.
import os, re, sys

SPEC = r'''
== com.facebook.react.bridge.ReadableType enum
Null, Boolean, Number, String, Map, Array
== com.facebook.react.bridge.ReadableMap interface
boolean hasKey(@NonNull String k); boolean isNull(@NonNull String k); boolean getBoolean(@NonNull String k); double getDouble(@NonNull String k); int getInt(@NonNull String k); @Nullable String getString(@NonNull String k); @Nullable ReadableMap getMap(@NonNull String k); @Nullable ReadableArray getArray(@NonNull String k); @NonNull ReadableType getType(@NonNull String k); java.util.HashMap<String,Object> toHashMap();
== com.facebook.react.bridge.ReadableArray interface
int size(); @Nullable ReadableMap getMap(int i); @Nullable String getString(int i); double getDouble(int i); int getInt(int i); java.util.ArrayList<Object> toArrayList();
== com.facebook.react.bridge.WritableMap interface extends ReadableMap
void putString(String k,String v); void putArray(String k,ReadableArray v); void putMap(String k,ReadableMap v); void putDouble(String k,double v); void putInt(String k,int v); void putBoolean(String k,boolean v);
== com.facebook.react.bridge.WritableArray interface extends ReadableArray
void pushMap(@Nullable ReadableMap m); void pushString(String s); void pushDouble(double d);
== com.facebook.react.bridge.Veri class
static Object from(Object v) { try { if (v == null || v == org.json.JSONObject.NULL) return null; if (v instanceof org.json.JSONObject) { org.json.JSONObject o = (org.json.JSONObject) v; M m = new M(); java.util.Iterator<String> it = o.keys(); while (it.hasNext()) { String k = it.next(); m.d.put(k, from(o.get(k))); } return m; } if (v instanceof org.json.JSONArray) { A a = new A(); org.json.JSONArray j = (org.json.JSONArray) v; for (int i = 0; i < j.length(); i++) a.d.add(from(j.get(i))); return a; } if (v instanceof java.util.Map) { M m = new M(); for (java.util.Map.Entry<?, ?> e : ((java.util.Map<?, ?>) v).entrySet()) m.d.put((String) e.getKey(), from(e.getValue())); return m; } if (v instanceof java.util.List) { A a = new A(); for (Object x : (java.util.List<?>) v) a.d.add(from(x)); return a; } if (v instanceof Number) return ((Number) v).doubleValue(); return v; } catch (org.json.JSONException e) { throw new RuntimeException(e); } }
static Object plain(Object v) { return v instanceof M ? ((M) v).toHashMap() : v instanceof A ? ((A) v).toArrayList() : v; }
public static WritableMap map(org.json.JSONObject o) { return (WritableMap) from(o); }
static class M implements WritableMap { final java.util.LinkedHashMap<String,Object> d = new java.util.LinkedHashMap<>();
public boolean hasKey(String k){return d.containsKey(k);} public boolean isNull(String k){return d.get(k)==null;} public boolean getBoolean(String k){return (Boolean) d.get(k);} public double getDouble(String k){return ((Number) d.get(k)).doubleValue();} public int getInt(String k){return ((Number) d.get(k)).intValue();} public String getString(String k){return (String) d.get(k);} public ReadableMap getMap(String k){return (ReadableMap) d.get(k);} public ReadableArray getArray(String k){return (ReadableArray) d.get(k);}
public ReadableType getType(String k){Object v=d.get(k); return v==null?ReadableType.Null:v instanceof Boolean?ReadableType.Boolean:v instanceof Number?ReadableType.Number:v instanceof String?ReadableType.String:v instanceof M?ReadableType.Map:ReadableType.Array;}
public java.util.HashMap<String,Object> toHashMap(){java.util.HashMap<String,Object> h=new java.util.LinkedHashMap<>(); for (java.util.Map.Entry<String,Object> e:d.entrySet()) h.put(e.getKey(),plain(e.getValue())); return h;}
public void putString(String k,String v){d.put(k,v);} public void putArray(String k,ReadableArray v){d.put(k,v);} public void putMap(String k,ReadableMap v){d.put(k,v);} public void putDouble(String k,double v){d.put(k,v);} public void putInt(String k,int v){d.put(k,(double) v);} public void putBoolean(String k,boolean v){d.put(k,v);} }
static class A implements WritableArray { final java.util.ArrayList<Object> d = new java.util.ArrayList<>();
public int size(){return d.size();} public ReadableMap getMap(int i){return (ReadableMap) d.get(i);} public String getString(int i){return (String) d.get(i);} public double getDouble(int i){return ((Number) d.get(i)).doubleValue();} public int getInt(int i){return ((Number) d.get(i)).intValue();}
public java.util.ArrayList<Object> toArrayList(){java.util.ArrayList<Object> l=new java.util.ArrayList<>(); for (Object x:d) l.add(plain(x)); return l;}
public void pushMap(ReadableMap m){d.add(m);} public void pushString(String s){d.add(s);} public void pushDouble(double v){d.add(v);} }
== com.facebook.react.bridge.Arguments class
public static WritableMap createMap(){return new Veri.M();} public static WritableArray createArray(){return new Veri.A();} public static WritableMap makeNativeMap(java.util.Map<String,Object> m){return (WritableMap) Veri.from(m);}
public static @Nullable android.os.Bundle toBundle(@Nullable ReadableMap m){ if (m==null) return null; android.os.Bundle b=new android.os.Bundle(); for (java.util.Map.Entry<String,Object> e:m.toHashMap().entrySet()) { Object v=e.getValue(); if (v instanceof Boolean) b.putBoolean(e.getKey(),(Boolean) v); else if (v instanceof Number) b.putDouble(e.getKey(),((Number) v).doubleValue()); else if (v instanceof java.util.Map) b.putBundle(e.getKey(),toBundle((ReadableMap) Veri.from(v))); else b.putString(e.getKey(),v==null?null:v.toString()); } return b; }
public static WritableMap fromBundle(android.os.Bundle b){ Veri.M m=new Veri.M(); if (b!=null) for (String k:b.keySet()) { Object v=b.get(k); m.d.put(k,v instanceof android.os.Bundle?fromBundle((android.os.Bundle) v):v instanceof Number?(Object) ((Number) v).doubleValue():v); } return m; }
== com.facebook.react.bridge.ReactApplicationContext class extends android.content.ContextWrapper
public ReactApplicationContext(android.content.Context c){super(c);}
== com.facebook.react.common.annotations.UnstableReactNativeAPI @interface
== com.facebook.react.uimanager.LengthPercentageType enum
POINT, PERCENT
== com.facebook.react.uimanager.LengthPercentage class
public LengthPercentage(float v,LengthPercentageType t){}
== com.facebook.react.uimanager.Spacing class
public static final int LEFT=0,TOP=1,RIGHT=2,BOTTOM=3;
== com.facebook.react.uimanager.style.BorderRadiusProp enum
BORDER_TOP_RIGHT_RADIUS, BORDER_BOTTOM_RIGHT_RADIUS, BORDER_BOTTOM_LEFT_RADIUS, BORDER_TOP_LEFT_RADIUS
== com.reactnativeandroidwidget.oss.CSSBackgroundDrawable class extends android.graphics.drawable.ColorDrawable
public CSSBackgroundDrawable(android.content.Context c){} public void setBorderColor(int s,Integer c){} public void setBorderWidth(int s,float w){} public void setBorderRadius(com.facebook.react.uimanager.style.BorderRadiusProp p,com.facebook.react.uimanager.LengthPercentage l){} public void setBorderStyle(String s){}
== com.facebook.react.bridge.ReactContext class extends android.content.ContextWrapper
public ReactContext(android.content.Context c){super(c);} public boolean hasActiveReactInstance(){return true;}
== com.facebook.react.bridge.UiThreadUtil class
public static void runOnUiThread(Runnable r){new android.os.Handler(android.os.Looper.getMainLooper()).post(r);}
== com.facebook.react.ReactInstanceEventListener interface
void onReactContextInitialized(com.facebook.react.bridge.ReactContext c);
== com.facebook.react.ReactHost interface
@Nullable com.facebook.react.bridge.ReactContext getCurrentReactContext(); void addReactInstanceEventListener(ReactInstanceEventListener l); void removeReactInstanceEventListener(ReactInstanceEventListener l); void start();
== com.facebook.react.ReactApplication interface
@Nullable ReactHost getReactHost();
== com.facebook.react.jstasks.HeadlessJsTaskEventListener interface
void onHeadlessJsTaskStart(int id); void onHeadlessJsTaskFinish(int id);
== com.facebook.react.jstasks.HeadlessJsTaskConfig class
public final String name; public final com.facebook.react.bridge.WritableMap data; public HeadlessJsTaskConfig(String n,com.facebook.react.bridge.WritableMap d,long t,boolean f){name=n;data=d;}
== com.facebook.react.jstasks.HeadlessJsTaskContext class
public static final java.util.List<HeadlessJsTaskConfig> started=new java.util.ArrayList<>(); static final HeadlessJsTaskContext one=new HeadlessJsTaskContext(); public static HeadlessJsTaskContext getInstance(com.facebook.react.bridge.ReactContext c){return one;} public int startTask(HeadlessJsTaskConfig c){started.add(c);return started.size();} public void addTaskEventListener(HeadlessJsTaskEventListener l){} public void removeTaskEventListener(HeadlessJsTaskEventListener l){}
'''
out = sys.argv[1]
for block in re.split(r'^== ', SPEC, flags=re.M)[1:]:
    head, _, body = block.partition('\n')
    full, kind = head.strip().split(' ', 1)
    pack, name = full.rsplit('.', 1)
    more = ''
    if ' extends ' in kind:
        kind, rest = kind.split(' extends ', 1)
        more = ' extends ' + rest
    p = os.path.join(out, *pack.split('.'))
    os.makedirs(p, exist_ok=True)
    open(os.path.join(p, name + '.java'), 'w', encoding='utf-8').write(f'package {pack};\nimport androidx.annotation.*;\npublic {kind} {name}{more} {{\n{body}\n}}\n')
