# Store listing draft — OCHAGWU Sleep Sounds

Prepared 23 Dec 2026. **Not submitted** to Google Play or Microsoft Store;
publishing needs Isaac's explicit approval (and, for Play, his Play Console
account). What's-new text: `STORE-UPDATE-v1.0.md`.

## Listing (shared)

- **App name:** OCHAGWU Sleep Sounds
- **Short description (≤80 chars):** Offline sleep sounds: mix rain, ocean, noise and more with a fade-out timer.
- **Full description:**
  Drift off to sounds you mix yourself.

  OCHAGWU Sleep Sounds gives you 8 calming, original generated loops —
  Rain, Ocean, White Noise, Pink Noise, Brown Noise, Fan, Night Crickets
  and Fireplace. Layer them together, balance each volume, pick a preset
  like Deep Sleep or Rainy Night, and set the sleep timer to fade
  everything out gently as you fall asleep.

  • Mix multiple layers at once, each with its own volume
  • Sleep timer (5 minutes to 2 hours) with smooth fade-out
  • Presets for sleep, babies, desk work and streamers
  • Works fully offline — no account, no ads, no subscription
  • No permissions requested; your data never leaves your device
  • All sounds are original generated loops, made for this app

  Streamer / Desktop Focus presets suit desktops and streaming setups that
  stay awake. Laptops may sleep and pause playback — keep yours plugged in
  for all-night sound.

  By Isaac Ochagwu Ijachi.
- **Category:** Health & Fitness (Play) / Health + fitness (Microsoft Store)
  — alternative: Lifestyle.
- **Tags:** sleep sounds, white noise, rain sounds, relaxation, meditation,
  sleep timer, brown noise
- **Icon:** `store/icon-512.png` (512×512)
- **Feature graphic:** `store/feature-graphic.png` (1024×500)
- **Phone screenshots:** `store/phone-1.png`, `store/phone-2.png` (720×1280)
- **Premium note:** v1.0 has **no in-app purchases**. A future optional
  Premium unlock ($1.99 one-off, no subscription) is planned; declarations
  must be updated before any version that adds it.

## Google Play declarations (draft answers)

- **Ads:** No ads.
- **In-app purchases:** None in v1.0.
- **Data safety:** No data collected, no data shared. Mix/volumes/timer are
  stored only on the device. No third-party SDKs/APIs. Nothing is
  transmitted; users delete data by clearing app storage/uninstalling.
- **Content rating (IARC):** Everyone expected — no violence, sexual
  content, gambling, user-generated content, chat or location sharing.
- **Target audience:** 13+ (general sleep/relaxation audience; not designed
  for children, despite a "Baby Sleep" preset for parents).
- **Permissions:** None.
- **Privacy policy:** `PRIVACY.md` (host at a public URL before submission).
- **Health claims:** None — listing makes no medical claims; do not add
  cure/treatment language.

## Microsoft Store notes

- **Package:** `builds/OchagwuSleepSounds_1.0.0.0_x64.msix` (unsigned;
  Store re-signs on submission), built by `windows/build-msix.py`.
- **Identity in package:** `OCHAGWU.OCHAGWUSleepSounds`, publisher
  `CN=842A765F-A754-4A08-90F0-3826F04445FE` (same OCHAGWU publisher as the
  live apps). **Confirm the exact Identity Name against the Partner Center
  name reservation before submitting** — it must match the reservation.
- **Age rating:** Everyone / 3+ expected (IARC questionnaire at submission).
- **Pricing:** Free. No add-ons in v1.0 (Premium $1.99 one-off is a future
  concept; add as a Store add-on only with Isaac's approval).
- Category suggestion: Health + fitness > Sleep.

## Release readiness

- Android: targetSdk 36 / minSdk 24, package `com.isaac.ochagwusleepsounds`,
  versionName 1.0, versionCode 1. APK + AAB built, **debug-signed** —
  rebuild with Isaac's release upload keystore and enrol in Play App
  Signing before upload.
- Windows: portable EXE + NSIS installer + unsigned MSIX built and verified
  structurally (PE32+ GUI, embedded resources; MSIX zip/blockmap valid).
  Not yet run on a real Windows machine — Isaac to smoke-test the EXE.
- Remaining before any submission: Isaac's go-ahead, hosted privacy-policy
  URL, Play Console account + closed testing (personal account), Partner
  Center name reservation/identity check for the MSIX.
