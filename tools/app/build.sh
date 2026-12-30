#!/bin/bash
# Builds the Android app: bash tools/app/build.sh <key.p12> <out.apk> [address]
# address = only for tests on a simulated phone: another place for the website, e.g. http://10.0.2.2:8765/ (this machine)
# Needs ANDROID_HOME with "platforms;android-36" and "build-tools;36.0.0" (sdkmanager), and Java 17 or newer. No Gradle, no libraries.
# The key: see README.md. Without the same key nobody can update the app they have.
set -e; D=$(cd "$(dirname "$0")" && pwd); KEY=$(realpath "$1"); OUT=$(realpath -m "$2"); B=$ANDROID_HOME/build-tools/36.0.0; P=$ANDROID_HOME/platforms/android-36/android.jar
V=$(grep -o 'static final int V = [0-9]*' "$D/src/guides/challenge/app/MainActivity.java" | grep -o '[0-9]*$'); W=$(mktemp -d); mkdir -p $W/c $W/x $W/s; cp -r "$D/src" "$D/AndroidManifest.xml" $W/s/
[ -z "$3" ] || { sed -i "s#HOME = \"[^\"]*\"#HOME = \"$3\"#" $W/s/src/guides/challenge/app/MainActivity.java; sed -i 's/usesCleartextTraffic="false"/usesCleartextTraffic="true" android:debuggable="true"/' $W/s/AndroidManifest.xml; }
export JAVA_TOOL_OPTIONS=
$B/aapt2 compile --dir "$D/res" -o $W/res.zip
$B/aapt2 link -I $P --manifest $W/s/AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 36 --version-code $V --version-name $V ${3:+--debug-mode} -o $W/a.apk $W/res.zip --java $W/g --auto-add-overlay
javac -nowarn --release 17 -Xlint:-options -cp $P -d $W/c $(find $W/s/src $W/g -name '*.java')
$B/d8 --release --min-api 26 --lib $P --output $W/x $(find $W/c -name '*.class')
(cd $W/x && python3 -c "import zipfile; z=zipfile.ZipFile('../a.apk','a',zipfile.ZIP_DEFLATED); z.write('classes.dex')")
$B/zipalign -f -p 4 $W/a.apk $W/b.apk
$B/apksigner sign --ks "$KEY" --ks-type PKCS12 --ks-pass pass:challenge-guides --v4-signing-enabled false --out "$OUT" $W/b.apk
$B/apksigner verify --print-certs "$OUT" | grep -i "SHA-256" | head -1; ls -l "$OUT" | awk '{print "version '$V'", $5, "bytes"}'
