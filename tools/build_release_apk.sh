#!/usr/bin/env bash
# Self-contained 64-bit arm64-v8a Release + R8 APK builder for Antigravity Android (com.agy).
# Lives under yhoanes/tools/ so workspace cleanup of yhoanes/build/ never removes it.
set -euo pipefail

export LANG=C.UTF-8
export LC_ALL=C.UTF-8

PROJECT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="$PROJECT/build"
STAGING_DIR="$BUILD_DIR/staging"
ASSETS_DIR="$BUILD_DIR/assets"
GEN_DIR="$BUILD_DIR/gen"
CLASSES_DIR="$BUILD_DIR/classes"
DEX_DIR="$BUILD_DIR/dex"
APK_DIR="$BUILD_DIR/apk"
DIST_DIR="$PROJECT/dist"

log() { printf '[agy-release] %s\n' "$*"; }
die() { printf '[agy-release] ERROR: %s\n' "$*" >&2; exit 1; }

while IFS='=' read -r _k _v || [ -n "$_k" ]; do
    _k="${_k%$'\r'}"
    _v="${_v%$'\r'}"
    case "$_k" in
        ''|'#'*) continue ;;
    esac
    export "$_k=$_v"
done < "$PROJECT/config/app.env"
unset _k _v

set -a
. "$PROJECT/config/paths.env"
. "$PROJECT/config/tools.env"
set +a

if ! command -v aapt >/dev/null 2>&1; then
    for bt in /opt/android/sdk/build-tools/* "${ANDROID_SDK_ROOT:-/nonexistent}/build-tools"/*; do
        if [ -x "$bt/aapt" ]; then
            export PATH="$bt:$PATH"
            break
        fi
    done
fi

for t in python3 javac java aapt zipalign apksigner zip; do
    command -v "$t" >/dev/null 2>&1 || die "Missing tool: $t"
done

MANIFEST_FILE="$PROJECT/app/src/main/AndroidManifest.xml"
RES_DIR="$PROJECT/app/src/main/res"
JAVA_SRC_DIR="$PROJECT/app/src/main/java"
OUT_APK="$DIST_DIR/antigravity.apk"

# 1. Stage & patch arm64 language_server core (hard-locked to verified v2.37.0 RC01 core via persisted <15MB parts)
EXPECTED_CORE_SIZE=223040224
EXPECTED_CORE_GO="go1.28-20261102-RC01"
EXPECTED_CORE_PARTS_SHA256="bddce447c83119e48c2582c75012262f0926952772a7a508f50edc06d3b303dc"
EXPECTED_CORE_FINAL_SHA256="77cd2601bce84fcf010c25ff63fa2857e762ae178f35348ccc45b0332e987df9"

PARTS_DIR="$PROJECT/core/parts"
CORE_TAR="$PROJECT/core/language_server.tar.gz"

mkdir -p "$STAGING_DIR" "$DIST_DIR"
STAGED_CORE="$STAGING_DIR/language_server"

assemble_from_parts() {
    shopt -s nullglob
    local parts=("$PARTS_DIR"/v2370_ls.tar.gz.*)
    shopt -u nullglob
    [ "${#parts[@]}" -gt 0 ] || die "Missing locked core parts under $PARTS_DIR"
    local tmp_tar="$STAGING_DIR/.v2370_assembled.tar.gz"
    cat "${parts[@]}" > "$tmp_tar"
    local actual_parts_sha
    actual_parts_sha="$(sha256sum "$tmp_tar" | awk '{print $1}')"
    if [ "$actual_parts_sha" != "$EXPECTED_CORE_PARTS_SHA256" ]; then
        rm -f "$tmp_tar"
        die "Locked v2.37.0 core parts SHA-256 mismatch ($actual_parts_sha != $EXPECTED_CORE_PARTS_SHA256)"
    fi
    cp -f "$tmp_tar" "$CORE_TAR"
    rm -f "$STAGED_CORE"
    tar -xzf "$tmp_tar" -C "$STAGING_DIR"
    rm -f "$tmp_tar"
}

# Verify part integrity on every build regardless of staging cache or platform tar overwrite
shopt -s nullglob
CORE_PART_FILES=("$PARTS_DIR"/v2370_ls.tar.gz.*)
shopt -u nullglob
[ "${#CORE_PART_FILES[@]}" -gt 0 ] || die "Missing locked core parts under $PARTS_DIR"
ACTUAL_PARTS_SHA256="$(cat "${CORE_PART_FILES[@]}" | sha256sum | awk '{print $1}')"
[ "$ACTUAL_PARTS_SHA256" = "$EXPECTED_CORE_PARTS_SHA256" ] || die "core/parts v2.37.0 SHA-256 mismatch ($ACTUAL_PARTS_SHA256 != $EXPECTED_CORE_PARTS_SHA256)"

if [ ! -f "$STAGED_CORE" ] || [ "$(wc -c < "$STAGED_CORE" | tr -d ' ')" != "$EXPECTED_CORE_SIZE" ] || [ "$(sha256sum "$STAGED_CORE" | awk '{print $1}')" != "$EXPECTED_CORE_FINAL_SHA256" ]; then
    log "Reassembling verified v2.37.0 core from locked <15MB core/parts..."
    assemble_from_parts
elif [ ! -f "$CORE_TAR" ] || [ "$(sha256sum "$CORE_TAR" | awk '{print $1}')" != "$EXPECTED_CORE_PARTS_SHA256" ]; then
    log "Refreshing core/language_server.tar.gz from locked core/parts..."
    cat "${CORE_PART_FILES[@]}" > "$CORE_TAR"
fi

STAGED_SIZE="$(wc -c < "$STAGED_CORE" | tr -d ' ')"
[ "$STAGED_SIZE" = "$EXPECTED_CORE_SIZE" ] || die "Staged core size mismatch ($STAGED_SIZE != $EXPECTED_CORE_SIZE)"
grep -aFq "$EXPECTED_CORE_GO" "$STAGED_CORE" || die "Staged core missing required Go tag $EXPECTED_CORE_GO"
if grep -aFq "go1.28-20261102-RC00" "$STAGED_CORE"; then
    die "Detected obsolete RC00 (212MB) core in staging — aborting!"
fi

log "Verifying/applying fail-closed core patches..."
python3 "$PROJECT/patches/patch_runner.py" "$STAGED_CORE" --no-manifest
ACTUAL_FINAL_SHA256="$(sha256sum "$STAGED_CORE" | awk '{print $1}')"
[ "$ACTUAL_FINAL_SHA256" = "$EXPECTED_CORE_FINAL_SHA256" ] || die "Final patched core SHA-256 mismatch ($ACTUAL_FINAL_SHA256 != $EXPECTED_CORE_FINAL_SHA256)"

# Clean build intermediates (keep staged patched core)
rm -rf "$ASSETS_DIR" "$GEN_DIR" "$CLASSES_DIR" "$DEX_DIR" "$APK_DIR"
mkdir -p "$ASSETS_DIR" "$GEN_DIR" "$CLASSES_DIR" "$DEX_DIR" "$APK_DIR"

# 2. Stage assets/runtime and compute manifest.json
log "Staging assets/runtime..."
RT_DST="$ASSETS_DIR/runtime"
mkdir -p "$RT_DST/bin" "$RT_DST/lib" "$RT_DST/certs" "$RT_DST/seed"
cp -f "$STAGED_CORE" "$RT_DST/bin/liblanguage_server.so"
cp -f "$GLIBC_DIR/ld-linux-aarch64.so.1" "$RT_DST/bin/libloader.so"
for f in "$TOOLS_SRC_DIR"/*; do
    [ -f "$f" ] || continue
    base="$(basename "$f")"
    [ "$base" = "start-antigravity" ] && continue
    cp -f "$f" "$RT_DST/bin/$base"
done
for f in "$GLIBC_DIR"/*.so*; do
    [ -f "$f" ] || continue
    cp -f "$f" "$RT_DST/lib/$(basename "$f")"
done
for f in "$CERTS_DIR"/*; do
    [ -f "$f" ] || continue
    cp -f "$f" "$RT_DST/certs/$(basename "$f")"
done
for f in "$SEED_DIR"/*; do
    [ -f "$f" ] || continue
    cp -f "$f" "$RT_DST/seed/$(basename "$f")"
done
[ -f "$PROJECT/config/AGENTS.md" ] && cp -f "$PROJECT/config/AGENTS.md" "$RT_DST/seed/AGENTS.md"

python3 - "$RT_DST" <<'PY'
import datetime, hashlib, json, os, sys
root = sys.argv[1]
files = {}
for dirpath, _, filenames in os.walk(root):
    for name in filenames:
        if name == "manifest.json":
            continue
        full = os.path.join(dirpath, name)
        rel = os.path.relpath(full, root).replace(os.sep, "/")
        h = hashlib.sha256()
        with open(full, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        files[rel] = h.hexdigest()
out = {
    "files": dict(sorted(files.items())),
    "generated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "schema": 1,
}
with open(os.path.join(root, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print(f"[agy-release] runtime manifest.json written ({len(files)} files)")
PY

# 3. Stage assets/env
log "Staging assets/env..."
mkdir -p "$ASSETS_DIR/env/bootstrap"
cp -a "$ENV_DIR/pkg" "$ASSETS_DIR/env/pkg"
cp -a "$ENV_DIR/overlay" "$ASSETS_DIR/env/overlay"
cp -f "$ENV_DIR/bootstrap/bootstrap.tar.gz" "$ASSETS_DIR/env/bootstrap/bootstrap.tar.gz"

# 4. Build & stage web, bus, agy-providers
log "Building web bundles and staging web/, bus/, agy-providers/..."
bash "$PROJECT/web/build.sh"
mkdir -p "$ASSETS_DIR/web"
for item in "$PROJECT/web"/*; do
    base="$(basename "$item")"
    case "$base" in
        src|build.sh|patch_main.py|src.manifest) continue ;;
    esac
    cp -a "$item" "$ASSETS_DIR/web/$base"
done
if [ -d "$PROJECT/bus" ]; then
    mkdir -p "$ASSETS_DIR/bus"
    cp -a "$PROJECT/bus/." "$ASSETS_DIR/bus/"
    rm -rf "$ASSETS_DIR/bus/run" "$ASSETS_DIR/bus/elements"
fi
# Built-in AgyGateway replaces legacy agy-providers/agy-relay.js; skip bundling unused Node relay scripts.

# 5. Generate BuildConfig.java & R.java
log "Generating BuildConfig.java and R.java..."
PKG_PATH="${PKG//./\/}"
mkdir -p "$GEN_DIR/$PKG_PATH"
cat > "$GEN_DIR/$PKG_PATH/BuildConfig.java" <<EOF
package $PKG;

public final class BuildConfig {
    public static final boolean DEBUG = false;
    public static final String APPLICATION_ID = "$PKG";
    public static final String APP_NAME = "$APP_NAME";
    public static final int PORT = $PORT;
    public static final String OAUTH_SCHEME = "$OAUTH_SCHEME";
    public static final String CORE_VERSION = "$CORE_VERSION";
    public static final int MIN_API = $MIN_API;
    public static final int TARGET_SDK = $TARGET_SDK;
    private BuildConfig() {}
}
EOF
aapt package -f -m -J "$GEN_DIR" -M "$MANIFEST_FILE" -S "$RES_DIR" -I "$ANDROID_JAR"

# 6. Compile Java sources
log "Compiling Java sources..."
JAVA_LIST="$BUILD_DIR/java_sources.txt"
find "$JAVA_SRC_DIR" "$GEN_DIR" -type f -name '*.java' | sort > "$JAVA_LIST"
javac -source 11 -target 11 -encoding UTF-8 -Xlint:-options \
    -cp "$ANDROID_JAR" -d "$CLASSES_DIR" @"$JAVA_LIST"

# 7. Run R8 (--release)
log "Running R8 (--release)..."
CLASS_FILES=()
while IFS= read -r -d '' cf; do
    CLASS_FILES+=("$cf")
done < <(find "$CLASSES_DIR" -type f -name '*.class' -print0)
java -Xmx1024m -cp "$R8_JAR" com.android.tools.r8.R8 \
    --release \
    --min-api "$MIN_API" \
    --lib "$ANDROID_JAR" \
    --output "$DEX_DIR" \
    --pg-conf "$PROJECT/proguard-rules.pro" \
    "${CLASS_FILES[@]}"
log "R8 classes.dex size: $(wc -c < "$DEX_DIR/classes.dex") bytes"

# 8. Package APK (hold bootstrap.tar.gz out of aapt so .gz isn't stripped) + zipalign
log "Packaging and zipaligning APK..."
UNALIGNED_APK="$APK_DIR/app-unaligned.apk"
ALIGNED_APK="$APK_DIR/app-aligned.apk"
BOOTSTRAP_ASSET="$ASSETS_DIR/env/bootstrap/bootstrap.tar.gz"
BOOTSTRAP_TMP="$APK_DIR/bootstrap.tar.gz.hold"
mv -f "$BOOTSTRAP_ASSET" "$BOOTSTRAP_TMP"

aapt package -f \
    -M "$MANIFEST_FILE" \
    -S "$RES_DIR" \
    -A "$ASSETS_DIR" \
    -I "$ANDROID_JAR" \
    -F "$UNALIGNED_APK" \
    --auto-add-overlay

mv -f "$BOOTSTRAP_TMP" "$BOOTSTRAP_ASSET"
(cd "$BUILD_DIR" && zip -q0 "$UNALIGNED_APK" assets/env/bootstrap/bootstrap.tar.gz)
zip -qj "$UNALIGNED_APK" "$DEX_DIR/classes.dex"
zipalign -f -p 4 "$UNALIGNED_APK" "$ALIGNED_APK"

# 9. Sign (V2+V3 fixed release keystore) and verify
log "Signing APK with $KEYSTORE (alias=$KEY_ALIAS)..."
apksigner sign \
    --ks "$KEYSTORE" \
    --ks-key-alias "$KEY_ALIAS" \
    --ks-pass "pass:$STORE_PASS" \
    --key-pass "pass:$KEY_PASS" \
    --v1-signing-enabled false \
    --v2-signing-enabled true \
    --v3-signing-enabled true \
    --out "$OUT_APK" \
    "$ALIGNED_APK"

apksigner verify --verbose --print-certs "$OUT_APK"
log "Done -> $OUT_APK ($(wc -c < "$OUT_APK") bytes)"
