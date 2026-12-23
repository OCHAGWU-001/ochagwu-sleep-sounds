# OCHAGWU Sleep Sounds

A calming, fully offline sleep-sounds app with mixable layers and a gentle
fade-out sleep timer, built by **Isaac Ochagwu Ijachi**.

Mix rain under brown noise, crickets around a campfire, or a quiet bed for
your stream — then let the timer fade it all away.

![OCHAGWU Sleep Sounds](screenshot.png)

## Features

- 🌧 8 original generated sounds: **Rain, Ocean, White Noise, Pink Noise,
  Brown Noise, Fan, Night Crickets, Fireplace** — every loop synthesised
  from scratch (see `SOUNDS.md`), no recordings or samples
- 🎚 **Mix layers**: play several sounds at once, each with its own volume,
  plus a master volume; gapless looping via WebAudio
- ⏲ **Sleep timer** (5 min – 2 hr) with a smooth fade-out in the last minute
- ✨ 8 **presets**: Deep Sleep, Rainy Night, Ocean Breeze, Night Camp,
  Baby Sleep, Fan Room, **Streamer Focus** and **Desktop Focus**
- 🖥 Streamer/Desktop presets suit desktops and streaming setups that stay
  awake. Note: laptops may sleep and pause the sound — keep yours plugged
  in and check its sleep settings for all-night play. An optional
  "keep screen on" toggle is included where supported.
- 🎄 Christmas seasonal theme 1–27 December, auto-off from 28 December
- **Fully offline. No account, no ads, no subscription, no tracking, no
  permissions.** Your mix never leaves the device.
- 💎 A future optional **Premium unlock ($1.99 one-off, no subscription)**
  is planned for extra sound packs and saved custom mixes. It is a concept
  only in v1.0 — everything here is free and nothing is locked.

## Run it

- Web: open `index.html` in any browser (serve the folder, e.g.
  `python3 -m http.server`, so the sound files can load).
- Android: install the APK from `builds/` (see below), or build it yourself.
- Windows: run the portable `OchagwuSleepSounds.exe`, the
  `OchagwuSleepSounds-Setup.exe` installer (desktop-shortcut option,
  welcome screen), or the MSIX package.

## Tests

```bash
node tests/test_sleep.js      # 52 tests: catalog, presets, gains, timer fade
node tests/test_seasonal.js   # 18 tests: Christmas window 1-27 Dec, off 28th
```

## Sounds

All audio is original generated work by Isaac Ochagwu Ijachi — synthesised
mathematically with `scripts/generate_sounds.py` (NumPy + ffmpeg), fixed
seeds, seamless 28-second stereo loops, loudness-matched. Full method and
licence note: `SOUNDS.md`. Regenerate any time:

```bash
python3 scripts/generate_sounds.py            # all sounds
python3 scripts/generate_sounds.py crickets   # just one
```

## Android build (Google Play standard)

Package `com.isaac.ochagwusleepsounds`, version 1.0 (code 1),
targetSdk 36 (Android 16), minSdk 24, adaptive icon with monochrome layer,
no permissions, cleartext traffic disabled.

```bash
BUNDLETOOL_JAR=/path/to/bundletool.jar ./android/build-apk.sh
```

Produces a test APK and a Play-format Android App Bundle (.aab). By default
both are **debug-signed** (direct install/testing only, not Play-uploadable).
For a Play release, point `SLEEP_KEYSTORE`, `SLEEP_KS_PASS`,
`SLEEP_KEY_ALIAS` and `SLEEP_KEY_PASS` at the release upload keystore, kept
outside this repository.

## Windows build

Neutralino app (WebView2 on Windows 10/11), resources embedded in a single
portable EXE:

```bash
bash windows/build-windows.sh          # dist/OchagwuSleepSounds-win_x64.exe
python3 windows/build-msix.py 1.0.0.0  # unsigned MSIX (Store re-signs)
makensis windows/installer.nsi         # professional installer
```

## Store assets

512×512 icon, 1024×500 feature graphic and phone screenshots are in
`store/`. Privacy policy: `PRIVACY.md`. Draft Play + Microsoft Store
listing, declarations and what's-new text: `STORE-LISTING.md` and
`STORE-UPDATE-v1.0.md`. Not yet submitted to any store.

## Licence

MIT — original code, artwork and generated sounds by Isaac Ochagwu Ijachi.
No third-party audio, fonts, SDKs or APIs are used. (The Windows build uses
the Neutralinojs runtime, MIT-licensed.)

## Version 1.0 — first release

8 generated sounds, layer mixer, presets (incl. Streamer/Desktop Focus),
sleep timer with fade-out, Christmas seasonal theme. See
`STORE-UPDATE-v1.0.md` for the plain-language what's-new text.
