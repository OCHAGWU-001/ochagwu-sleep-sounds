/* OCHAGWU Sleep Sounds — pure core logic (no DOM, no audio).
   Shared by the web/Android/Windows builds and unit-tested in Node.
   Author: Isaac Ochagwu Ijachi. All sounds are original generated loops. */
(function (global) {
  'use strict';

  var SOUNDS = [
    { id: 'rain',      name: 'Rain',        icon: '\uD83C\uDF27\uFE0F', file: 'sounds/rain.mp3',
      blurb: 'Soft steady rainfall' },
    { id: 'ocean',     name: 'Ocean',       icon: '\uD83C\uDF0A', file: 'sounds/ocean.mp3',
      blurb: 'Slow waves on the shore' },
    { id: 'white',     name: 'White Noise', icon: '\uD83D\uDCE1', file: 'sounds/white.mp3',
      blurb: 'Bright, even masking' },
    { id: 'pink',      name: 'Pink Noise',  icon: '\uD83C\uDF38', file: 'sounds/pink.mp3',
      blurb: 'Balanced, natural hiss' },
    { id: 'brown',     name: 'Brown Noise', icon: '\uD83C\uDF0B', file: 'sounds/brown.mp3',
      blurb: 'Deep, rumbling calm' },
    { id: 'fan',       name: 'Fan',         icon: '\uD83C\uDF00', file: 'sounds/fan.mp3',
      blurb: 'Cosy room fan hum' },
    { id: 'crickets',  name: 'Night Crickets', icon: '\uD83E\uDD97', file: 'sounds/crickets.mp3',
      blurb: 'Warm night chorus' },
    { id: 'fireplace', name: 'Fireplace',   icon: '\uD83D\uDD25', file: 'sounds/fireplace.mp3',
      blurb: 'Gentle crackling fire' }
  ];
  var SOUND_IDS = SOUNDS.map(function (s) { return s.id; });

  /* Presets: mix = { soundId: volume 0..1 }. timerMin 0 = no timer. */
  var PRESETS = [
    { id: 'deep-sleep', name: 'Deep Sleep', icon: '\uD83D\uDE34', timerMin: 60,
      blurb: 'Brown noise under soft rain',
      mix: { brown: 0.75, rain: 0.45 } },
    { id: 'rainy-night', name: 'Rainy Night', icon: '\u2614', timerMin: 45,
      blurb: 'Rain with a crackling fire',
      mix: { rain: 0.8, fireplace: 0.4 } },
    { id: 'ocean-breeze', name: 'Ocean Breeze', icon: '\uD83C\uDF0A', timerMin: 60,
      blurb: 'Waves with a light pink wash',
      mix: { ocean: 0.85, pink: 0.25 } },
    { id: 'night-camp', name: 'Night Camp', icon: '\u26FA', timerMin: 45,
      blurb: 'Crickets around the campfire',
      mix: { crickets: 0.7, fireplace: 0.55 } },
    { id: 'baby-sleep', name: 'Baby Sleep', icon: '\uD83D\uDC76', timerMin: 90,
      blurb: 'Womb-like white and pink blend',
      mix: { white: 0.5, pink: 0.5 } },
    { id: 'fan-room', name: 'Fan Room', icon: '\uD83C\uDF00', timerMin: 120,
      blurb: 'Fan hum with deep brown underneath',
      mix: { fan: 0.8, brown: 0.35 } },
    { id: 'streamer-focus', name: 'Streamer Focus', icon: '\uD83C\uDFA5', timerMin: 0,
      blurb: 'Low background bed for streams and desktop setups that stay awake',
      mix: { brown: 0.35, pink: 0.22 } },
    { id: 'desktop-focus', name: 'Desktop Focus', icon: '\uD83D\uDDA5\uFE0F', timerMin: 0,
      blurb: 'Quiet fan and pink noise for desk work (desktop/streamer friendly)',
      mix: { fan: 0.4, pink: 0.3 } }
  ];

  var TIMER_OPTIONS_MIN = [0, 5, 10, 15, 30, 45, 60, 90, 120];
  var DEFAULT_MASTER = 0.8;
  var DEFAULT_LAYER_VOLUME = 0.7;
  var MAX_FADE_SECONDS = 60;

  function clamp01(v, fallback) {
    /* Corrupt saved values (true/null/'') must use the fallback,
       never coerce to full volume (1) or silence (0). */
    if (typeof v !== 'number' && typeof v !== 'string') return fallback;
    if (typeof v === 'string' && !v.trim()) return fallback;
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.min(1, Math.max(0, n));
  }

  function isSoundId(id) { return SOUND_IDS.indexOf(id) !== -1; }

  /* Keep only known sounds, clamp volumes, drop silent layers. */
  function sanitizeMix(mix) {
    var out = {};
    if (!mix || typeof mix !== 'object') return out;
    /* Iterate the 8 known ids, not the input's keys: a corrupt/huge saved
       mix (or __proto__ keys) cannot make sanitising slow or unsafe. */
    SOUND_IDS.forEach(function (id) {
      if (!Object.prototype.hasOwnProperty.call(mix, id)) return;
      var v = clamp01(mix[id], 0);
      // Drop after rounding: 0.004 rounds to a silent 0.00 layer, which
      // must not survive as an "active" sound that plays nothing.
      var rounded = Math.round(v * 100) / 100;
      if (rounded > 0) out[id] = rounded;
    });
    return out;
  }

  function getPreset(id) {
    for (var i = 0; i < PRESETS.length; i++)
      if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }

  function presetMix(id) {
    var p = getPreset(id);
    return p ? sanitizeMix(p.mix) : {};
  }

  function activeCount(mix) { return Object.keys(sanitizeMix(mix)).length; }

  /* Perceptual-ish layer gain: slider^1.6 keeps low settings truly quiet,
     scaled by master. Result always within 0..1. */
  function layerGain(layerVolume, masterVolume) {
    var v = clamp01(layerVolume, 0);
    var m = clamp01(masterVolume, DEFAULT_MASTER);
    return Math.pow(v, 1.6) * m;
  }

  function validTimerMin(min) {
    var n = Number(min);
    return TIMER_OPTIONS_MIN.indexOf(n) !== -1 ? n : 0;
  }

  /* Fade-out length: last minute, or a quarter of short timers. */
  function fadeSeconds(totalSeconds) {
    var t = Number(totalSeconds);
    if (!isFinite(t) || t <= 0) return 0;
    return Math.min(t, MAX_FADE_SECONDS, Math.max(5, Math.floor(t / 4)));
  }

  /* Master multiplier 1 -> 0 across the fade window at the end. */
  function timerFactor(elapsedSeconds, totalSeconds) {
    var total = Number(totalSeconds), elapsed = Number(elapsedSeconds);
    if (!isFinite(total) || total <= 0) return 1;      // no timer
    if (!isFinite(elapsed) || elapsed <= 0) return 1;
    if (elapsed >= total) return 0;
    var fade = fadeSeconds(total);
    var fadeStart = total - fade;
    if (elapsed <= fadeStart) return 1;
    var x = (elapsed - fadeStart) / fade;              // 0..1 through fade
    return Math.cos(x * Math.PI / 2);                  // smooth equal-power-ish
  }

  function remainingSeconds(elapsedSeconds, totalSeconds) {
    var total = Number(totalSeconds), elapsed = Number(elapsedSeconds);
    if (!isFinite(total) || total <= 0) return 0;
    if (!isFinite(elapsed) || elapsed < 0) elapsed = 0;
    return Math.max(0, Math.ceil(total - elapsed));
  }

  function formatClock(totalSeconds) {
    var raw = Number(totalSeconds);
    var s = isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return h > 0 ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  }

  function timerLabel(min) {
    min = Math.round(Number(min));
    if (!isFinite(min) || min <= 0) return 'Off'; /* never 'Infinity hr NaN min' */
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    return m ? h + ' hr ' + m + ' min' : h + ' hr';
  }

  var api = {
    SOUNDS: SOUNDS, SOUND_IDS: SOUND_IDS, PRESETS: PRESETS,
    TIMER_OPTIONS_MIN: TIMER_OPTIONS_MIN,
    DEFAULT_MASTER: DEFAULT_MASTER, DEFAULT_LAYER_VOLUME: DEFAULT_LAYER_VOLUME,
    MAX_FADE_SECONDS: MAX_FADE_SECONDS,
    clamp01: clamp01, isSoundId: isSoundId, sanitizeMix: sanitizeMix,
    getPreset: getPreset, presetMix: presetMix, activeCount: activeCount,
    layerGain: layerGain, validTimerMin: validTimerMin,
    fadeSeconds: fadeSeconds, timerFactor: timerFactor,
    remainingSeconds: remainingSeconds, formatClock: formatClock,
    timerLabel: timerLabel
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SleepCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
