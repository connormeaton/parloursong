#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
# ./build.sh → ../ParlourSong.apk
# DEBUG=1 ./build.sh → build/ParlourSong-debug.apk: debuggable, so tests can look inside its WebView (tests/android_test.mjs)
SDK=~/Library/Android/sdk
BT=$SDK/build-tools/34.0.0
JAR=$SDK/platforms/android-34/android.jar
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
OUT=../ParlourSong.apk
rm -rf build && mkdir -p build/classes build/dex; [ "${DEBUG:-}" = 1 ] && OUT=build/ParlourSong-debug.apk
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -o build/unsigned.apk -I $JAR --manifest AndroidManifest.xml -A assets build/res.zip --java build/gen ${DEBUG:+--debug-mode}
$JAVA_HOME/bin/javac -source 8 -target 8 -classpath $JAR -d build/classes src/com/parloursong/*.java build/gen/com/parloursong/R.java 2>&1 | grep -v "warning" || true
$BT/d8 --min-api 24 --lib $JAR --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f 4 build/unsigned.apk build/aligned.apk
[ -f release.keystore ] || $JAVA_HOME/bin/keytool -genkeypair -keystore release.keystore -alias parloursong \
  -keyalg RSA -keysize 2048 -validity 10000 -storepass parloursong -keypass parloursong -dname "CN=Parlour Song" >/dev/null 2>&1
$BT/apksigner sign --ks release.keystore --ks-pass pass:parloursong --key-pass pass:parloursong --out $OUT build/aligned.apk
$BT/apksigner verify $OUT && echo "Built $OUT"
