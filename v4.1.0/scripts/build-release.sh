#!/usr/bin/env bash
set -euo pipefail

# Cross-platform POSIX release builder for Daymark v4.1.0 (macOS & Linux)
# Usage:
#   ./scripts/build-release.sh macos-arm64
#   ./scripts/build-release.sh macos-x64
#   ./scripts/build-release.sh linux-x64
#   ./scripts/build-release.sh linux-arm64

TARGET_KEY="${1:-}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -p "require('${ROOT_DIR}/package.json').version")"

case "$TARGET_KEY" in
  macos-arm64)
    RUST_TARGET="aarch64-apple-darwin"
    BUNDLES="dmg,app"
    ;;
  macos-x64)
    RUST_TARGET="x86_64-apple-darwin"
    BUNDLES="dmg,app"
    ;;
  linux-x64)
    RUST_TARGET="x86_64-unknown-linux-gnu"
    BUNDLES="deb,appimage"
    ;;
  linux-arm64)
    RUST_TARGET="aarch64-unknown-linux-gnu"
    BUNDLES="deb,appimage"
    ;;
  *)
    echo "Usage: $0 <macos-arm64|macos-x64|linux-x64|linux-arm64>" >&2
    exit 1
    ;;
esac

cd "$ROOT_DIR"

echo "[Daymark v${VERSION}] Building $TARGET_KEY ($RUST_TARGET)..."
rustup target add "$RUST_TARGET"

if [ ! -f "$ROOT_DIR/src-tauri/icons/icon.icns" ]; then
  pnpm icons:generate
fi

pnpm tauri build --target "$RUST_TARGET" --bundles "$BUNDLES" -- --locked

OUT_DIR="$ROOT_DIR/releases/$TARGET_KEY"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

BUNDLE_DIR="$ROOT_DIR/src-tauri/target/$RUST_TARGET/release/bundle"

if [[ "$TARGET_KEY" == macos-* ]]; then
  find "$BUNDLE_DIR/dmg" -maxdepth 1 -name '*.dmg' -exec cp -f {} "$OUT_DIR/" \; 2>/dev/null || true
  if [ -d "$BUNDLE_DIR/macos/Daymark.app" ]; then
    tar -czf "$OUT_DIR/Daymark_${VERSION}_${TARGET_KEY}.app.tar.gz" -C "$BUNDLE_DIR/macos" Daymark.app
  fi
else
  find "$BUNDLE_DIR/deb" -maxdepth 1 -name '*.deb' -exec cp -f {} "$OUT_DIR/" \; 2>/dev/null || true
  find "$BUNDLE_DIR/appimage" -maxdepth 1 -name '*.AppImage' -exec cp -f {} "$OUT_DIR/" \; 2>/dev/null || true
  if [ -f "$ROOT_DIR/src-tauri/target/$RUST_TARGET/release/daymark" ]; then
    cp -f "$ROOT_DIR/src-tauri/target/$RUST_TARGET/release/daymark" "$OUT_DIR/Daymark_${VERSION}_${TARGET_KEY}"
  fi
fi

(
  cd "$OUT_DIR"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum * > SHA256SUMS.txt
  else
    shasum -a 256 * > SHA256SUMS.txt
  fi
)

echo "[Daymark v${VERSION}] Staged artifacts in $OUT_DIR:"
ls -lh "$OUT_DIR"
