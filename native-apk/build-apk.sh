#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/data/user/0/ai.antigem/files/home/.gemini/antigravity-cli/scratch/RJ-Flix"
NATIVE_DIR="$PROJECT_DIR/native-apk"
OUT_DIR="$PROJECT_DIR/dist"
BUILD_DIR="$TMPDIR/rjflix_apk_build"

SDK="$HOME/android-sdk"
ANDROID_JAR="$SDK/platforms/android-35/android.jar"
AAPT2="$(command -v aapt2)"
D8="$(command -v d8)"
APKSIGNER="$(command -v apksigner)"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets/www" "$OUT_DIR"

echo "1/6 Copying web assets..."
cp -r "$PROJECT_DIR/www/"* "$BUILD_DIR/assets/www/"

echo "2/6 Compiling resources with aapt2..."
"$AAPT2" compile --dir "$NATIVE_DIR/res" -o "$BUILD_DIR/res.zip"

echo "3/6 Linking APK & generating R.java..."
"$AAPT2" link \
  -I "$ANDROID_JAR" \
  --manifest "$NATIVE_DIR/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -A "$BUILD_DIR/assets" \
  -o "$BUILD_DIR/unsigned.apk" \
  "$BUILD_DIR/res.zip" \
  --auto-add-overlay

echo "4/6 Compiling Java source..."
javac -source 11 -target 11 \
  -classpath "$ANDROID_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/com/rjflix/premium/R.java" \
  "$NATIVE_DIR/src/com/rjflix/premium/MainActivity.java"

echo "5/6 Dexing with d8 & packaging classes.dex..."
"$D8" --lib "$ANDROID_JAR" --min-api 26 --output "$BUILD_DIR/dex" $(find "$BUILD_DIR/classes" -name '*.class')
(cd "$BUILD_DIR/dex" && zip -q "$BUILD_DIR/unsigned.apk" classes.dex)

echo "6/6 Signing RJ-Flix.apk..."
cp "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

KEYSTORE="$NATIVE_DIR/rjflix-release.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass rjflix123 \
    -keypass rjflix123 \
    -alias rjflix \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=RJ Flix, OU=Mobile, O=RJ Flix Team, C=BD" >/dev/null 2>&1
fi

"$APKSIGNER" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:rjflix123 \
  --key-pass pass:rjflix123 \
  --ks-key-alias rjflix \
  --out "$OUT_DIR/RJ-Flix.apk" \
  "$BUILD_DIR/aligned.apk"

"$APKSIGNER" verify --print-certs "$OUT_DIR/RJ-Flix.apk"
ls -lh "$OUT_DIR/RJ-Flix.apk"
