# Sound generation & licence note — OCHAGWU Sleep Sounds

**Every sound in this app is an original generated work by
Isaac Ochagwu Ijachi.** No recordings, samples, stock audio, AI-music
services or third-party sounds of any kind were used, so there are no
third-party audio licences to comply with. The sounds are released under
the same MIT licence as the app code.

## How each loop was made

Generated 23 December 2026 with `scripts/generate_sounds.py`
(Python + NumPy synthesis, ffmpeg MP3 encode). Fixed random seeds make the
output fully reproducible — rerunning the script recreates the same loops.

Common pipeline for all 8 sounds:

1. Synthesise 30 s of stereo audio at 44.1 kHz (decorrelated channels).
2. Equal-power crossfade the last 2 s into the head and trim to a
   **28.0 s seamless loop** (no click at the join; crickets/fireplace
   events are kept clear of the crossfade zone).
3. Loudness-normalise to **−21 dBFS RMS** with a −1 dBFS peak ceiling, so
   every layer sits at an even, calm level in the mix.
4. Encode MP3, 80 kbps stereo (~274 KB per loop, ~2.2 MB for all eight),
   tagged "OCHAGWU Sleep Sounds (original generated)" /
   artist "Isaac Ochagwu Ijachi".

Per sound:

| Sound | Synthesis |
|---|---|
| Rain | Pink noise low-passed at 3.2 kHz + a touch of high-passed white "pat patter", high-passed at 250 Hz, slow patter modulation |
| Ocean | Brown noise low-passed at 520 Hz under a ~14 s wave swell, plus foam hiss that rises with each wave |
| White Noise | Gaussian white noise, gently low-passed at 9 kHz so it is not harsh |
| Pink Noise | Paul Kellet pink-noise filter (−3 dB/octave) |
| Brown Noise | Leaky-integrator brown/red noise (−6 dB/octave), high-passed at 28 Hz |
| Fan | Brown rumble low-passed at 420 Hz + soft 100/200 Hz hum + 11 Hz blade whoosh |
| Night Crickets | Seven synthesised crickets: 3.9–4.7 kHz sine chirp trains (45 ms pulses), varied pan/pitch/rhythm, over a faint night bed |
| Fireplace | Low brown rumble (240 Hz) + ~14 random crackle pops per second (decaying high-passed bursts) |

## Verification (23 Dec 2026)

- `ffprobe`: all 8 files valid MP3, 44.1 kHz stereo, exactly 28.000 s.
- `ffmpeg volumedetect`: mean volume −21.4 to −23.1 dB, max volume
  −3.4 to −8.7 dB (no clipping, even levels).
- Spectral check: low/high band ratio rises white (0.6 dB) < pink (15.9 dB)
  < brown (28.2 dB), confirming correct noise colours; loop-seam sample
  step is within normal signal movement (no click).
