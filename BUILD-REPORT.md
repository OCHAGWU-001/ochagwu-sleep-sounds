# Build report — OCHAGWU Sleep Sounds v1.0

Built Wed 23 Dec 2026 (approved by Isaac same day; laptop-sleep note
included in-app, in presets and in the listing). Author: Isaac Ochagwu Ijachi.
Repo: https://github.com/OCHAGWU-001/ochagwu-sleep-sounds (public, pushed).

## What was built

Offline sleep-sounds app, same proven OCHAGWU pattern (single web app →
Android WebView APK/AAB + Neutralino Windows EXE + hand-rolled MSIX):

- **8 original generated sounds** (rain, ocean, white/pink/brown noise,
  fan, night crickets synth, fireplace) — synthesised from scratch with
  `scripts/generate_sounds.py`, fixed seeds, documented in `SOUNDS.md`.
  No recordings/samples/third-party audio. 28.0 s seamless stereo loops,
  MP3 80 kbps, ~274 KB each (~2.2 MB total bundle).
- **Layer mixer**: multiple sounds at once, per-layer volume + master
  volume, gapless WebAudio looping, fade-in per layer, mix persisted.
- **Sleep timer**: Off/5/10/15/30/45/60/90/120 min, countdown, smooth
  fade-out over the last minute (quarter of short timers), then stops.
- **8 presets** incl. **Streamer Focus** and **Desktop Focus** (no forced
  timer) with the laptop-sleep caveat shown in the app and listing;
  optional keep-screen-on (WakeLock, best effort).
- **No ads, no subscription.** Premium $1.99 one-off is a concept card
  only — nothing locked, no IAP in v1.0.
- Calming responsive night UI (phone → desktop), Christmas seasonal theme
  1–27 Dec auto-off 28 Dec (`seasonal.js`, shared pattern), screenshot +
  store graphics in `store/` (PIL-rendered faithful UI render — this VM
  has no headless browser; regenerate from a real device before store
  submission if desired).

## Deliverables

| File | Size | Notes |
|---|---|---|
| `~/workspace/your_files/SleepSounds-v10.apk` | 2.2 MB | debug-signed, direct install |
| `~/workspace/your_files/SleepSounds-v10.exe` | 4.8 MB | portable Windows x64, resources embedded |
| `~/workspace/your_files/SleepSounds-Setup-v10.exe` | 3.1 MB | NSIS installer, desktop-shortcut option, welcome naming Isaac |
| `builds/ochagwu-sleep-sounds-v1.0.aab` | 2.2 MB | Play bundle, debug-signed |
| `builds/OchagwuSleepSounds_1.0.0.0_x64.msix` | 3.3 MB | unsigned MSIX (Store re-signs) |
| `screenshot.png`, `store/*` | — | icon-512, feature graphic, 2 phone shots |

Android: `com.isaac.ochagwusleepsounds`, v1.0 code 1, targetSdk 36,
minSdk 24, adaptive + monochrome icon, **zero permissions**.

## Tests & verification (all run 23 Dec 2026)

- `node tests/test_sleep.js` — **52 tests pass** (catalog/files, mix
  sanitising, presets incl. streamer/desktop, gain curve, timer options,
  fade maths incl. monotonic fade + mid-fade value, clock/labels).
- `node tests/test_seasonal.js` — **18 tests pass** (1–27 Dec on, 28 Dec off).
- Audio: `ffprobe` all 8 MP3s valid, 44.1 kHz stereo, exactly 28.000 s;
  `volumedetect` mean −21.4…−23.1 dB, max −3.4…−8.7 dB (even, no clipping);
  spectral white<pink<brown ordering confirmed; loop seams click-free
  (crickets chirps kept clear of crossfade zone after seam check caught it).
- APK: `apksigner verify` v2+v3 true; `aapt2 dump badging` correct
  package/version/SDKs/label; `aapt2 dump permissions` — none; APK listing
  confirms all 8 sounds + assets embedded.
- EXE: PE32+ GUI x86-64; embedded-resource manifest lists all sounds,
  config and UI files with SHA-256 integrity entries.
- MSIX: zip integrity `testzip` clean, manifest/blockmap/assets present,
  no internetClient capability (offline app), runFullTrust only.
- Web assets served locally: all pages/scripts/sounds return HTTP 200.
- Graphics visually inspected (screenshot + icon); fixed RGBA-blend and
  crescent-cut rendering bugs found on inspection.

## Known limitations (honest)

- APK/AAB are **debug-signed**: fine for Isaac's own install/testing, not
  Play-uploadable until rebuilt with the release keystore.
- Windows EXE/MSIX verified structurally, **not yet run on a real Windows
  machine** — Isaac to smoke-test. (The Linux Neutralino build exits on
  this VM, same as the shipped Focus Timer Linux binary — VM limitation.)
- Android: WebView audio may pause when the screen locks / app is
  backgrounded on some devices (no foreground service, to keep zero
  permissions). Keep-screen-on toggle helps; note for all-night use.
- Screenshot/store shots are faithful PIL renders, not device captures.

## Store readiness (NOT submitted)

- `STORE-LISTING.md`: Play + Microsoft listing, declarations (no ads, no
  IAP v1.0, no data, Everyone expected, 13+), privacy `PRIVACY.md`.
- `STORE-UPDATE-v1.0.md`: plain what's-new text ready to paste + verify.
- Before submission: Isaac's go-ahead; hosted privacy URL; Play Console +
  release keystore + closed testing; Partner Center name reservation —
  confirm MSIX Identity `OCHAGWU.OCHAGWUSleepSounds` matches it exactly.
- Premium ($1.99 one-off) stays concept-only until Isaac approves adding
  a Store add-on / Play IAP and updating declarations.
