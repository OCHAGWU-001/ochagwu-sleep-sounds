#!/usr/bin/env python3
"""Generate every OCHAGWU Sleep Sounds loop from scratch (original synthesis).

No recordings, samples or third-party audio are used anywhere. Each sound is
synthesised mathematically with NumPy from a fixed seed (fully reproducible),
loop-crossfaded so it repeats seamlessly, loudness-normalised to a calm
target RMS with a peak ceiling, then encoded to MP3 with ffmpeg.

Sounds (30 s stereo loops, 44.1 kHz):
  rain        filtered pink/white noise + patter modulation
  ocean       low-passed brown noise with slow wave swells + foam hiss
  white       white noise (gentle low-pass so it is not harsh)
  pink        pink noise (Paul Kellet filter)
  brown       brown/red noise (leaky integrator, high-passed)
  fan         low brown rumble + soft mains hum + blade whoosh
  crickets    synthesised chirp trains over a faint night bed
  fireplace   low rumble + random crackle pops

Usage: python3 scripts/generate_sounds.py
Requires: numpy, ffmpeg on PATH. Output: sounds/<name>.mp3
Author: Isaac Ochagwu Ijachi. Sounds are original generated works.
"""
import os
import subprocess
import sys

import numpy as np

SR = 44100
DUR = 30.0
N = int(SR * DUR)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "sounds")
TARGET_RMS_DB = -21.0   # calm, even level across sounds
PEAK_CEILING = 0.89     # -1 dBFS


def rng(seed):
    return np.random.default_rng(seed)


def white(r, n=N):
    return r.standard_normal(n)


def pink(r, n=N):
    """Paul Kellet pink-noise filter."""
    x = r.standard_normal(n)
    b0 = b1 = b2 = 0.0
    y = np.empty(n)
    for i, v in enumerate(x):
        b0 = 0.99765 * b0 + v * 0.0990460
        b1 = 0.96300 * b1 + v * 0.2965164
        b2 = 0.57000 * b2 + v * 1.0526913
        y[i] = b0 + b1 + b2 + v * 0.1848
    return y


def brown(r, n=N):
    x = r.standard_normal(n)
    y = np.empty(n)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (acc + 0.02 * v) / 1.02
        y[i] = acc * 3.5
    return y


def onepole_lp(x, cutoff):
    a = 1.0 - np.exp(-2.0 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def onepole_hp(x, cutoff):
    return x - onepole_lp(x, cutoff)


def slow_lfo(r, rate_hz, depth, base=1.0):
    """Smooth random-ish slow modulation from summed sines (periodic-safe-ish)."""
    t = np.arange(N) / SR
    ph = r.uniform(0, 2 * np.pi, 3)
    m = (np.sin(2 * np.pi * rate_hz * t + ph[0])
         + 0.6 * np.sin(2 * np.pi * rate_hz * 2.7 * t + ph[1])
         + 0.35 * np.sin(2 * np.pi * rate_hz * 5.3 * t + ph[2])) / 1.95
    return base + depth * m


def stereo(left, right):
    return np.column_stack([left, right])


def make_rain(r):
    chans = []
    for _ in range(2):
        body = onepole_lp(pink(r), 3200) * 0.9 + onepole_hp(white(r), 900) * 0.10
        body = onepole_hp(body, 250)
        patter = slow_lfo(r, 0.35, 0.18)
        chans.append(body * patter)
    return stereo(*chans)


def make_ocean(r):
    chans = []
    swell = slow_lfo(r, 0.07, 0.55)          # ~14 s wave cycle
    foam = np.clip(swell - 0.95, 0, None) * 2.2
    for _ in range(2):
        body = onepole_lp(brown(r), 520) * swell
        hiss = onepole_hp(pink(r), 1400) * 0.16 * (0.35 + foam)
        chans.append(body + hiss)
    return stereo(*chans)


def make_white(r):
    return stereo(onepole_lp(white(r), 9000), onepole_lp(white(r), 9000))


def make_pink(r):
    return stereo(pink(r), pink(r))


def make_brown(r):
    chans = []
    for _ in range(2):
        chans.append(onepole_hp(brown(r), 28))
    return stereo(*chans)


def make_fan(r):
    t = np.arange(N) / SR
    hum = 0.05 * np.sin(2 * np.pi * 100 * t) + 0.025 * np.sin(2 * np.pi * 200 * t)
    whoosh = 1.0 + 0.10 * np.sin(2 * np.pi * 11 * t)
    chans = []
    for _ in range(2):
        body = onepole_lp(brown(r), 420) * whoosh + onepole_lp(pink(r), 900) * 0.12
        chans.append(body + hum)
    return stereo(*chans)


def make_crickets(r):
    t = np.arange(N) / SR
    out = np.zeros((N, 2))
    # faint night bed
    for ch in range(2):
        out[:, ch] += onepole_lp(brown(r), 300) * 0.05
    # several crickets: chirp trains of short sine pulses, different pan/pitch
    for _ in range(7):
        freq = r.uniform(3900, 4700)
        pan = r.uniform(-0.8, 0.8)
        gain_l = np.sqrt((1 - pan) / 2) * 0.20
        gain_r = np.sqrt((1 + pan) / 2) * 0.20
        period = r.uniform(1.6, 3.4)          # seconds between chirp groups
        pulses = int(r.integers(3, 7))
        pulse_len = 0.045
        gap = 0.055
        # Keep chirps clear of the 2 s loop-crossfade zone at both ends.
        start = 2.5 + r.uniform(0, period)
        sig = np.zeros(N)
        s = start
        while s < DUR - 3.0:
            for p in range(pulses):
                a = int((s + p * (pulse_len + gap)) * SR)
                b = min(N, a + int(pulse_len * SR))
                if a >= N:
                    break
                env = np.hanning(b - a)
                sig[a:b] += np.sin(2 * np.pi * freq * t[a:b]) * env
            s += period * r.uniform(0.9, 1.15)
        out[:, 0] += sig * gain_l
        out[:, 1] += sig * gain_r
    return out


def make_fireplace(r):
    chans = []
    for _ in range(2):
        body = onepole_lp(brown(r), 240) * 0.9
        crackle = np.zeros(N)
        n_pops = int(DUR * 14)
        for _ in range(n_pops):
            pos = int(r.integers(0, N - 4000))
            length = int(r.integers(200, 2600))
            amp = r.uniform(0.15, 1.0) ** 2
            decay = np.exp(-np.arange(length) / (length / 4.0))
            burst = onepole_hp(r.standard_normal(length), 1200)
            crackle[pos:pos + length] += burst * decay * amp * 0.5
        chans.append(body + crackle)
    return stereo(*chans)


MAKERS = {
    "rain": (make_rain, 101),
    "ocean": (make_ocean, 202),
    "white": (make_white, 303),
    "pink": (make_pink, 404),
    "brown": (make_brown, 505),
    "fan": (make_fan, 606),
    "crickets": (make_crickets, 707),
    "fireplace": (make_fireplace, 808),
}


def loop_crossfade(x, seconds=2.0):
    """Equal-power crossfade of the tail into the head for a seamless loop."""
    m = int(seconds * SR)
    head, tail = x[:m].copy(), x[-m:].copy()
    fade_in = np.sqrt(np.linspace(0, 1, m))[:, None]
    fade_out = np.sqrt(np.linspace(1, 0, m))[:, None]
    x[:m] = head * fade_in + tail * fade_out
    return x[:-m]


def normalise(x):
    rms = np.sqrt(np.mean(x ** 2))
    target = 10 ** (TARGET_RMS_DB / 20.0)
    x = x * (target / rms)
    peak = np.max(np.abs(x))
    if peak > PEAK_CEILING:
        x = x * (PEAK_CEILING / peak)
    return x


def encode_mp3(x, path):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR),
           "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "80k",
           "-metadata", "title=OCHAGWU Sleep Sounds (original generated)",
           "-metadata", "artist=Isaac Ochagwu Ijachi", path]
    subprocess.run(cmd, input=pcm, check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:] or list(MAKERS)
    for name in only:
        maker, seed = MAKERS[name]
        audio = normalise(loop_crossfade(maker(rng(seed))))
        path = os.path.join(OUT, name + ".mp3")
        encode_mp3(audio, path)
        rms_db = 20 * np.log10(np.sqrt(np.mean(audio ** 2)))
        peak_db = 20 * np.log10(np.max(np.abs(audio)))
        print(f"{name:10s} {len(audio)/SR:5.1f}s  RMS {rms_db:6.1f} dBFS  "
              f"peak {peak_db:5.1f} dBFS  {os.path.getsize(path)//1024} KB")
    print("Done ->", OUT)


if __name__ == "__main__":
    sys.exit(main())
