#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ROOT=".."
mkdir -p resources/icons resources/sounds
cp "$ROOT/index.html" resources/index.html
cp "$ROOT/style.css" resources/style.css
cp "$ROOT/app.js" resources/app.js
cp "$ROOT/seasonal.js" resources/seasonal.js
cp "$ROOT/sleep-core.js" resources/sleep-core.js
cp "$ROOT"/sounds/*.mp3 resources/sounds/
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/appIcon.png
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/trayIcon.png
# Reuse the Neutralino CLI already installed for OCHAGWU Focus Timer when
# present (same pinned version); otherwise install locally.
NEU="../../ochagwu-focus-timer/windows/node_modules/.bin/neu"
if [ ! -x "$NEU" ]; then
  if [ ! -d node_modules ]; then npm install --no-audit --no-fund; fi
  NEU="./node_modules/.bin/neu"
fi
"$NEU" build --release --embed-resources
ls -lh dist/
