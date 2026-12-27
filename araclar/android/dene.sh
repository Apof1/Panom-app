#!/bin/bash
# npm run android-dene [ad parçası]: yamayı ve kaynak dosyalarını gerçek Android 17'ye karşı derler, widget'ları onun içinde kurar,
# kareleri araclar/cikti/android/ içine çizer. Bulutta derleme gerektirmez. Paketler ~/.cache/panom-android içinde durur (paketler.txt).
set -o pipefail
P=$(cygpath -m "$PWD"); K="$HOME/.cache/panom-android"; KM=$(cygpath -m "$K"); O="$P/araclar/cikti/android"
JB=$(ls -d "$HOME"/.gradle/jdks/*/bin | tail -1)
LIB="$P/node_modules/react-native-android-widget/android/src/main"
mkdir -p "$K/x" "$O"
# İlk çalıştırmada eksik paketler iner (yaklaşık 300 MB)
while read -r u; do [ -s "$K/$(basename "$u")" ] || echo "$u"; done < <(tr -d '\r' < "$P/araclar/android/paketler.txt") | xargs -r -P 6 -I{} sh -c 'curl -sSfL --retry 2 -o "$0/$(basename "$1").yarim" "$1" && mv "$0/$(basename "$1").yarim" "$0/$(basename "$1")" || echo "inmedi: $1"' "$K" {}
[ -s "$K/x/android.jar" ] || { curl -sSfL -o "$K/x/platform.zip" https://dl.google.com/android/repository/platform-37.0_r02.zip && unzip -o -q -j "$K/x/platform.zip" "*/android.jar" -d "$K/x" && rm "$K/x/platform.zip"; }
for f in androidsvg-aar-1.4 core-1.13.1 work-runtime-2.12.0 monitor-1.8.0; do [ -s "$K/x/$f.jar" ] || { unzip -o -q "$K/$f.aar" classes.jar -d "$K/x" && mv "$K/x/classes.jar" "$K/x/$f.jar"; }; done
[ -s "$K/x/aapt2.exe" ] || unzip -o -q "$K"/aapt2-*-windows.jar aapt2.exe -d "$K/x"
node araclar/calistir.mjs sahne "$1" & D=$!
CP="$(ls "$KM"/*.jar "$KM"/x/*.jar | grep -v "aapt2\|android-all\|/android.jar" | tr '\n' ';')"
G=$(ls -d "$HOME"/.gradle/wrapper/dists/gradle-*-bin/*/gradle-*/lib | tail -1)
STD=$(cygpath -m "$(ls "$G"/kotlin-stdlib-[0-9]*.jar | head -1)")
J="$LIB/java/com/reactnativeandroidwidget"
KS="$P/modules/panom-yerel/android/src/main/java/expo/modules/panom $P/araclar/android/expo"
# Son başarılı derlemeden beri değişmeyen yeniden derlenmez
eski() { [ ! -s "$1" ] || [ -n "$(find "${@:2}" -type f -newer "$1" -print -quit)" ]; }
if eski "$O/cls/tamam" "$LIB" "$P/modules/panom-yerel/android/src/main/res" "$P"/araclar/android/*.java "$P/araclar/android/vekil.py"; then
  rm -rf "$O/gen" "$O/cls" "$O/vekil"; mkdir -p "$O/gen" "$O/cls/com/android/tools" "$O/vekil"
  "$K/x/aapt2.exe" compile --dir "$LIB/res" -o "$O/lib.zip" & A=$!
  "$K/x/aapt2.exe" compile --dir "$P/modules/panom-yerel/android/src/main/res" -o "$O/mod.zip" & B=$!
  python "$P/araclar/android/vekil.py" "$O/vekil" & C=$!
  wait $A && wait $B || { echo "HATA Kaynak dosyası bozuk"; exit 1; }
  echo '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.panom.widgets"><uses-sdk android:minSdkVersion="24" android:targetSdkVersion="36" /><application android:label="Panom" /></manifest>' > "$O/AndroidManifest.xml"
  "$K/x/aapt2.exe" link -o "$O/app.apk" -I "$KM/x/android.jar" --manifest "$O/AndroidManifest.xml" --java "$O/gen" --extra-packages com.reactnativeandroidwidget:expo.modules.panom --auto-add-overlay "$O/lib.zip" "$O/mod.zip" || exit 1
  wait $C || exit 1
  { find "$O/gen" "$O/vekil" "$J/builder" -name "*.java"; ls "$J"/RNWidget{,Util,Sizing,ImageProvider,CollectionService,Provider,JsCommunication,BackgroundTaskWorker}.java "$J/oss/HeadlessJsTaskWorker.java"; ls "$P"/araclar/android/*.java; } > "$O/kaynak.txt"
  "$JB/javac.exe" -encoding UTF-8 -nowarn -proc:none -cp "$KM/x/android.jar;$CP" -d "$O/cls" @"$O/kaynak.txt" 2>&1 | { grep -v "^Note:" || true; } | head -40
  [ -s "$O/cls/Sahne.class" ] && echo tamam > "$O/cls/tamam"
  rm -f "$O/kt/tamam"
fi
[ -s "$O/cls/tamam" ] && echo "Java tamam" || { echo "HATA Java"; exit 1; }
if eski "$O/kt/tamam" $KS; then
  # Modülün Kotlin'i: Gradle'ın bu bilgisayarda duran derleyicisiyle. O daha yenidir: buluttakinin bilmediği yazımı kabul etmesin
  LV=$(sed -n 's/^kotlin = "\([0-9]*\.[0-9]*\).*/\1/p' "$P/node_modules/@react-native/gradle-plugin/gradle/libs.versions.toml")
  KC=$(ls "$G"/kotlin-*.jar "$G"/annotations-24*.jar "$G"/kotlinx-coroutines*.jar "$G"/trove4j*.jar "$G"/intellij*.jar 2>/dev/null | while read -r f; do cygpath -m "$f"; done | tr '\n' ';')
  rm -rf "$O/kt"; mkdir -p "$O/kt"
  "$JB/java.exe" -Xmx1g -cp "$KC" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 -language-version "$LV" -api-version "$LV" -cp "$STD;$KM/x/android.jar;$CP;$O/cls" -d "$O/kt" $KS > "$O/kotlin.txt" 2>&1 && echo tamam > "$O/kt/tamam"
fi
[ -s "$O/kt/tamam" ] && echo "Kotlin tamam" || { echo "HATA Kotlin"; grep -A3 "error:" "$O/kotlin.txt" | head -40; exit 1; }
wait $D || exit 1
printf 'android_merged_manifest=%s\nandroid_resource_apk=%s\nandroid_custom_package=com.panom.widgets\n' "$O/AndroidManifest.xml" "$O/app.apk" > "$O/cls/com/android/tools/test_config.properties"
OPEN=$(for m in java.lang java.util java.io java.net java.text java.nio sun.nio.ch java.lang.reflect jdk.internal.access; do echo "--add-opens java.base/$m=ALL-UNNAMED"; done)
timeout 180 "$JB/java.exe" -Xmx3g -XX:TieredStopAtLevel=1 $OPEN --enable-native-access=ALL-UNNAMED -Drobolectric.offline=true -Drobolectric.dependency.dir="$KM" -Dpanom.cikti="$O" -Duser.timezone=Europe/Istanbul -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 \
  -cp "$O/cls;$O/kt;$STD;$CP$KM/x/android.jar" org.junit.runner.JUnitCore Sahne 2>"$O/hata.txt" | grep -v "^JUnit\|^\.$\|^$" | head -${2:-400}
grep -v "^WARNING\|^SLF4J" "$O/hata.txt" | grep -i "error\|exception\|W/\|E/" | sort | uniq -c | sort -rn | head -12
