// node araclar/hareket.mjs: müzik widget'ının oynayan parçalarının kaynak dosyalarını kitaplığa yazar; ardından npx patch-package react-native-android-widget.
// Hareket, HyperOS'ta çalıştığı bilinen kare oynatıcısıyladır (ViewFlipper). Görünüm animasyonu kullanılmaz: sürdükçe bütün ana ekran saniyede 120 kez çizilir.
import { rmSync, writeFileSync } from 'node:fs';

const RES = 'node_modules/react-native-android-widget/android/src/main/res';
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const n = v => String(Math.round(v * 1000) / 1000);
const put = (file, xml) => writeFileSync(`${RES}/${file}.xml`, xml.trim() + '\n');

// Müziğin her vuruşunda dört kare döner, vuruşta yükselip iner. Kare süresi (ms) şarkının temposundan seçilir: her süre için ayrı yerleşim
export const PACES = [90, 105, 120, 140, 165];
const FALL = [1, 0.62, 0.36, 0.2];
// Beş çubuk, sekiz kare: iki vuruş
const BEATS = 8;
for (let k = 0; k < BEATS; k++) {
  const bars = [[0.55, 0.9], [1, 0.6], [0.7, 1], [0.95, 0.7], [0.6, 0.85]].map((loud, i) => {
    const half = 1.2 + 6.6 * (loud[k < 4 ? 0 : 1] * FALL[k % 4] + 0.12 * ((i + k) % 3));
    return `<path android:pathData="M${3 + i * 4.5},${n(10 - half)}L${3 + i * 4.5},${n(10 + half)}" android:strokeColor="#FFFFFFFF" android:strokeWidth="2.7" android:strokeLineCap="round" />`;
  });
  put(`drawable/rn_widget_music_beat_${k}`, `<vector ${NS} android:width="24dp" android:height="20dp" android:viewportWidth="24" android:viewportHeight="20">\n${bars.join('\n')}\n</vector>`);
}

// Çalan kısmın dalgası: uzun tek çizim, dört vuruşta iki dalga boyu sağa kayar, yüksekliği nefes alır. Her kare üçe bölünür, saniyede 18-33 kare olur
const [WIDE, LONG, FINE] = [480, 18, 3];
let d = `M0,7`;
for (let x = 0, up = -1; x < WIDE; x += LONG / 2, up = -up) d += `C${n(x + LONG * 0.18)},${n(7 + up * 4.6)} ${n(x + LONG * 0.32)},${n(7 + up * 4.6)} ${n(x + LONG / 2)},7`;
put('drawable/rn_widget_music_squiggle', `<vector ${NS} android:width="${WIDE}dp" android:height="14dp" android:viewportWidth="${WIDE}" android:viewportHeight="14">\n<path android:pathData="${d}" android:strokeColor="#F2FFFFFF" android:strokeWidth="3" android:strokeLineCap="round" />\n</vector>`);
const shape = (color, r) => `<shape ${NS} android:shape="rectangle">\n<corners android:radius="${r}dp" />\n<solid android:color="${color}" />\n</shape>`;
put('drawable/rn_widget_music_flat', shape('#F2FFFFFF', 2));
put('drawable/rn_widget_music_rest', shape('#47FFFFFF', 2));
put('drawable/rn_widget_music_knob', shape('#FFFFFFFF', 5));

// Dört vuruş: ilki en güçlü
const HIGH = [1.25, 1, 1.12, 0.96].flatMap(loud => FALL.map(f => loud * (0.42 + 0.58 * f)));
const WAVE = HIGH.flatMap((h, i) => Array.from({ length: FINE }, (_, k) => h + ((HIGH[(i + 1) % HIGH.length] - h) * k) / FINE));
/** Dalga iki vuruşta, yani sekiz karede bir boy ilerler */
const LAP = 8 * FINE;
const image = (id, src, more) => `<ImageView${id ? ` android:id="@+id/${id}"` : ''} ${more} android:contentDescription="@null" android:scaleType="fitXY" android:src="@drawable/${src}" />`;
const full = 'android:layout_width="match_parent" android:layout_height="match_parent"';
const spot = (name, inner) => `<FrameLayout android:id="@+id/rn_widget_music_${name}_spot" ${full}>\n${inner}\n</FrameLayout>`;
const clock = (name, more) => spot(name, `<Chronometer android:id="@+id/rn_widget_music_${name}" ${full} android:fontFamily="sans-serif-medium" android:fontFeatureSettings="tnum" android:includeFontPadding="false" android:singleLine="true" android:textColor="#CCFFFFFF" ${more} />`);
// 0: şarkı duruyor, içinde dönen parça yok. ViewFlipper gizliyken de döner ve ana ekranı boşuna çalıştırır
for (const every of [...PACES, 0]) put(
  `layout/rn_widget_music_${every || 'rest'}`,
  `<FrameLayout ${NS} android:id="@+id/rn_widget_music" ${full} android:importantForAccessibility="noHideDescendants">
${spot('bar', `<ProgressBar android:id="@+id/rn_widget_music_bar" style="?android:attr/progressBarStyleHorizontal" android:layout_width="match_parent" android:layout_height="5dp" android:layout_gravity="center_vertical" android:max="1000" android:minHeight="0dp" android:progressDrawable="@drawable/rn_widget_music_bar" />
<LinearLayout android:id="@+id/rn_widget_music_line" ${full} android:baselineAligned="false" android:gravity="center_vertical" android:orientation="horizontal">
<FrameLayout android:id="@+id/rn_widget_music_done" android:layout_width="0dp" android:layout_height="match_parent">
${every ? `<ViewFlipper android:id="@+id/rn_widget_music_wavy" ${full} android:autoStart="true" android:flipInterval="${Math.round(every / FINE)}">
${WAVE.map((h, i) => image('', 'rn_widget_music_squiggle', `android:layout_width="${WIDE}dp" android:layout_height="14dp" android:layout_gravity="center_vertical" android:scaleY="${n(h)}" android:translationX="${n(-2 * LONG + ((i % LAP) * LONG) / LAP)}dp"`)).join('\n')}
</ViewFlipper>` : ''}
${image('rn_widget_music_flat', 'rn_widget_music_flat', 'android:layout_width="match_parent" android:layout_height="4dp" android:layout_gravity="center_vertical"')}
</FrameLayout>
${image('', 'rn_widget_music_knob', 'android:layout_width="10dp" android:layout_height="10dp"')}
${image('', 'rn_widget_music_rest', 'android:layout_width="0dp" android:layout_height="4dp" android:layout_weight="1"')}
</LinearLayout>`)}
${clock('past', 'android:gravity="start|center_vertical"')}
${clock('left', 'android:countDown="true" android:format="-%s" android:gravity="end|center_vertical"')}
${spot('beat', every ? `<ViewFlipper android:id="@+id/rn_widget_music_beat" ${full} android:autoStart="true" android:flipInterval="${every}">
${Array.from({ length: BEATS }, (_, k) => `<ImageView ${full} android:contentDescription="@null" android:scaleType="fitCenter" android:src="@drawable/rn_widget_music_beat_${k}" />`).join('\n')}
</ViewFlipper>` : '')}
${['key', 'heart'].map(name => spot(name, `<ImageView android:id="@+id/rn_widget_music_${name}" ${full} android:contentDescription="@null" android:scaleType="fitCenter" />`)).join('\n')}
${spot('pop', `<ViewFlipper android:id="@+id/rn_widget_music_pop" ${full} android:visibility="gone">
${Array.from({ length: 9 }, (_, k) => `<ImageView ${full} android:contentDescription="@null" android:scaleType="fitCenter"${k < 8 ? ` android:src="@drawable/rn_widget_music_pop_${k}"` : ''} />`).join('\n')}
</ViewFlipper>`)}
</FrameLayout>`,
);

// Kalbe basınca: büyüyen halka ve dağılan sekiz ışın. Karelerini Media.kt sırayla gösterir
for (let k = 0; k < 8; k++) {
  const t = (k + 1) / 8;
  const out = 1 - (1 - t) ** 3;
  const alpha = v => Math.round(255 * Math.max(0, Math.min(1, v))).toString(16).padStart(2, '0').toUpperCase();
  const r = 6 + 12 * out;
  const rays = Array.from({ length: 8 }, (_, i) => {
    const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
    const [a, b] = [12 + 9.5 * Math.max(0, out * 1.15 - 0.3), 12 + 9.5 * Math.min(1, out * 1.15)];
    return `<path android:pathData="M${n(24 + c * a)},${n(24 + s * a)}L${n(24 + c * b)},${n(24 + s * b)}" android:strokeColor="#${alpha(1.3 - t * 1.3)}${i % 2 ? 'FF4D6D' : 'FFC2CC'}" android:strokeWidth="2.4" android:strokeLineCap="round" />`;
  });
  put(`drawable/rn_widget_music_pop_${k}`, `<vector ${NS} android:width="96dp" android:height="96dp" android:viewportWidth="48" android:viewportHeight="48">\n<path android:pathData="M24,${n(24 - r)}A${n(r)},${n(r)} 0 1 1 23.99,${n(24 - r)}Z" android:strokeColor="#${alpha(0.9 - t * 0.95)}FF4D6D" android:strokeWidth="${n(3 * (1 - t * 0.6))}" />\n${rays.join('\n')}\n</vector>`);
}

// Petin, suyun ve çarkın kapları
const flipper = `<ViewFlipper android:id="@+id/rn_widget_flip" ${full} android:autoStart="true" android:clickable="false" android:flipInterval="420" android:importantForAccessibility="no" />`;
put('layout/rn_widget_flip', `<FrameLayout ${NS} android:id="@+id/rn_widget_flip_positioner" ${full}>\n${flipper}\n</FrameLayout>`);
// Kartın köşeleri; zemini saydam temalarda duvar kâğıdı görünsün diye renksiz
put('drawable/rn_widget_card_shape', `<shape ${NS} android:shape="rectangle"><solid android:color="#00000000" /><corners android:radius="24dp" /></shape>`);
// Sıvı: yüzeyin altında yavaşça dönen, köşeleri yuvarlak iki büyük kare; üst kenarları dalga gibi görünür.
// ProgressBar kendi resmini döndürür: Xiaomi'nin ana ekranı da yükleniyor simgesini böyle oynatıyor.
// Ama dönerken bütün ana ekran saniyede 120 kez çizilir, öteki sayfalardayken bile. O yüzden su aynı şekillerin duran hâlidir,
// dönenler yalnızca Slosh.kt çalkalarken görünür.
const SEA = 440;
for (const [name, r, from, to] of [['front', 0.42, 0, 90], ['back', 0.4, 90, 0]])
  put(`drawable/rn_widget_liquid_${name}`, `<rotate ${NS} android:fromDegrees="${from}" android:toDegrees="${to}" android:pivotX="50%" android:pivotY="50%">\n<shape android:shape="rectangle"><size android:width="${SEA}dp" android:height="${SEA}dp" /><solid android:color="#FFFFFFFF" /><corners android:radius="${n(SEA * r)}dp" /></shape>\n</rotate>`);
const rest = name => `<ImageView android:id="@+id/rn_widget_liquid_${name}_calm" android:layout_width="${SEA}dp" android:layout_height="${SEA}dp" android:contentDescription="@null" android:src="@drawable/rn_widget_liquid_${name}" />`;
const sea = (name, ms) => `<ProgressBar android:id="@+id/rn_widget_liquid_${name}" android:layout_width="${SEA}dp" android:layout_height="${SEA}dp" android:indeterminate="true" android:indeterminateOnly="true" android:indeterminateDrawable="@drawable/rn_widget_liquid_${name}" android:indeterminateBehavior="repeat" android:indeterminateDuration="${ms}" android:interpolator="@android:anim/linear_interpolator" android:importantForAccessibility="no" />`;
put('layout/rn_widget_liquid', `<FrameLayout ${NS} ${full} android:background="@drawable/rn_widget_card_shape" android:clipToOutline="true" android:outlineProvider="background" android:clipChildren="false">\n<ImageView android:id="@+id/rn_widget_liquid_ground" ${full} android:contentDescription="@null" android:scaleType="fitXY" />\n<FrameLayout android:id="@+id/rn_widget_liquid_sea" ${full} android:clipChildren="false">\n<FrameLayout android:id="@+id/rn_widget_liquid_calm" ${full} android:clipChildren="false">\n${rest('back')}\n${rest('front')}\n</FrameLayout>\n<FrameLayout android:id="@+id/rn_widget_liquid_moving" ${full} android:clipChildren="false" android:visibility="gone">\n${sea('back', 5200)}\n${sea('front', 3800)}\n</FrameLayout>\n</FrameLayout>\n</FrameLayout>`);
put('layout/rn_widget_flip_sprite', `<ImageView ${NS} android:id="@+id/rn_widget_flip_frame" android:layout_width="wrap_content" android:layout_height="wrap_content" android:contentDescription="@null" android:scaleType="fitXY" />`);
put('layout/rn_widget_turn', `<FrameLayout ${NS} android:id="@+id/rn_widget_turn_positioner" ${full}>\n<ImageView android:id="@+id/rn_widget_turn" ${full} android:contentDescription="@null" android:scaleType="fitXY" />\n</FrameLayout>`);
for (const old of ['layout/rn_widget_music', ...['', ...PACES.map(p => `_${p}`)].map(p => `anim/rn_widget_music_run${p}`), 'drawable/rn_widget_music_wave', 'drawable/rn_widget_music_pop', 'layout/rn_widget_flip_under']) rmSync(`${RES}/${old}.xml`, { force: true });
