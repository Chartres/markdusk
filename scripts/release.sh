#!/bin/bash
set -euo pipefail

# Required env vars for a real release:
#   APPLE_TEAM_ID            — 10-char Developer Team ID (e.g. ABCDE12345)
#   APPLE_SIGNING_IDENTITY   — full keychain identity name
# Notarization auth — provide EITHER:
#   MARKDUSK_NOTARY_PROFILE  — `notarytool store-credentials` keychain profile (preferred)
#   …or APPLE_ID + APPLE_PASSWORD (app-specific password)
# Optional:
#   MARKDUSK_VERSION         — overrides version in tauri.conf.json
#   MARKDUSK_SKIP_QL=1       — skip the Quick Look extension (no full Xcode)

if [ -z "${APPLE_TEAM_ID:-}" ]; then
  echo "APPLE_TEAM_ID not set — building unsigned dev bundle"
  echo "For real release, see docs/release.md"
  pnpm tauri build --debug
  exit 0
fi

# Notarization credentials: prefer a stored keychain profile so no secret
# touches the environment; fall back to apple-id + app-specific password.
if [ -n "${MARKDUSK_NOTARY_PROFILE:-}" ]; then
  NOTARY_AUTH=(--keychain-profile "$MARKDUSK_NOTARY_PROFILE")
else
  NOTARY_AUTH=(--apple-id "$APPLE_ID" --password "$APPLE_PASSWORD" --team-id "$APPLE_TEAM_ID")
fi

echo "==> Building release bundle"
pnpm tauri build

APP="target/release/bundle/macos/Markdusk.app"
DMG_DIR="target/release/bundle/dmg"

if [ ! -d "$APP" ]; then
  echo "Build did not produce $APP"
  exit 1
fi

echo "==> Building Quick Look extension"
# ponytail: QL needs full Xcode (xcodebuild). With only CommandLineTools, or
# MARKDUSK_SKIP_QL=1, skip it — the main app notarizes fine without QL.
# Install full Xcode + drop this skip to ship the Finder-preview extension.
if [ "${MARKDUSK_SKIP_QL:-}" != "1" ] && xcodebuild -version >/dev/null 2>&1; then
  ./scripts/build-quicklook.sh "$APP"
else
  echo "    skipped (no full Xcode, or MARKDUSK_SKIP_QL=1)"
fi

echo "==> Signing $APP"
codesign --force --deep --options runtime \
  --entitlements crates/markdusk-app/entitlements.plist \
  --sign "$APPLE_SIGNING_IDENTITY" \
  --timestamp \
  "$APP"

echo "==> Verifying signature"
codesign --verify --deep --strict --verbose=2 "$APP"
spctl --assess --verbose=4 "$APP" || echo "spctl failed — expected if not yet notarized"

echo "==> Creating zip for notarization"
ZIP="target/release/Markdusk.zip"
ditto -c -k --keepParent "$APP" "$ZIP"

echo "==> Submitting for notarization"
xcrun notarytool submit "$ZIP" "${NOTARY_AUTH[@]}" --wait

echo "==> Stapling notarization ticket"
xcrun stapler staple "$APP"

echo "==> Verifying stapled bundle"
xcrun stapler validate "$APP"
spctl --assess --verbose=4 "$APP"

echo "==> Creating DMG"
mkdir -p "$DMG_DIR"
DMG="$DMG_DIR/Markdusk.dmg"
rm -f "$DMG"
BG="scripts/dmg-assets/background.png"
if command -v create-dmg >/dev/null 2>&1 && [ -f "$BG" ]; then
  # Styled installer window: herbal Art Nouveau background, app icon on the
  # left, /Applications drop-link on the right. create-dmg picks up the retina
  # background@2x.png automatically. It exits non-zero on a benign AppleScript
  # timing quirk, so check the artifact exists rather than trusting $?.
  create-dmg \
    --volname "Markdusk" \
    --background "$BG" \
    --window-pos 200 120 \
    --window-size 660 460 \
    --icon-size 120 \
    --icon "Markdusk.app" 165 200 \
    --app-drop-link 495 200 \
    --no-internet-enable \
    "$DMG" "$APP" || true
  [ -f "$DMG" ] || { echo "create-dmg produced no DMG"; exit 1; }
else
  # ponytail: plain fallback — no background art, still a valid signed DMG.
  echo "    (create-dmg or background art missing — plain DMG)"
  hdiutil create \
    -volname "Markdusk" \
    -srcfolder "$APP" \
    -ov -format UDZO \
    "$DMG"
fi

echo "==> Signing DMG"
codesign --force --sign "$APPLE_SIGNING_IDENTITY" --timestamp "$DMG"

echo "==> Notarizing DMG"
xcrun notarytool submit "$DMG" "${NOTARY_AUTH[@]}" --wait

xcrun stapler staple "$DMG"
xcrun stapler validate "$DMG"

echo ""
echo "==> Release complete: $DMG"
echo "    SHA256: $(shasum -a 256 "$DMG" | awk '{print $1}')"
