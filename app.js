/* OCHAGWU Sleep Sounds — app wiring + WebAudio loop mixer.
   Gapless looping via AudioBufferSourceNode; per-layer gain, master gain,
   fade-in on play and timer fade-out. Fully offline: sounds ship with the app.
   Author: Isaac Ochagwu Ijachi */
(function () {
  'use strict';
  var C = window.SleepCore;
  var STORE_KEY = 'ochagwu-sleep-sounds-v1';

  var state = {
    mix: {},                 // soundId -> volume 0..1 (active layers only)
    master: C.DEFAULT_MASTER,
    timerMin: 0,
    presetId: null,
    playing: false
  };

  /* ---------- persistence ---------- */
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        mix: state.mix, master: state.master,
        timerMin: state.timerMin, presetId: state.presetId
      }));
    } catch (e) { /* storage unavailable: app still works */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      state.mix = C.sanitizeMix(data.mix);
      state.master = C.clamp01(data.master, C.DEFAULT_MASTER);
      state.timerMin = C.validTimerMin(data.timerMin);
      state.presetId = C.getPreset(data.presetId) ? data.presetId : null;
    } catch (e) { /* ignore corrupt state */ }
  }

  /* ---------- audio engine ---------- */
  var ctx = null, masterGain = null;
  var buffers = {};          // soundId -> AudioBuffer (decoded once)
  var loading = {};          // soundId -> Promise
  var sources = {};          // soundId -> {src, gain}
  var fadeInUntil = 0;

  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function loadBuffer(sound) {
    if (buffers[sound.id]) return Promise.resolve(buffers[sound.id]);
    if (loading[sound.id]) return loading[sound.id];
    loading[sound.id] = new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', sound.file, true);
      xhr.responseType = 'arraybuffer';
      xhr.onload = function () {
        if (xhr.status !== 0 && xhr.status !== 200) { reject(new Error(xhr.status)); return; }
        ensureContext().decodeAudioData(xhr.response, function (buf) {
          buffers[sound.id] = buf;
          resolve(buf);
        }, reject);
      };
      xhr.onerror = reject;
      xhr.send();
    });
    return loading[sound.id];
  }

  function startLayer(sound) {
    if (sources[sound.id]) { updateLayerGain(sound.id); return; }
    loadBuffer(sound).then(function (buf) {
      if (!state.playing || !(sound.id in state.mix) || sources[sound.id]) return;
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;                       // gapless loop
      var gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain); gain.connect(masterGain);
      src.start();
      sources[sound.id] = { src: src, gain: gain };
      updateLayerGain(sound.id, 0.8);        // gentle fade-in per layer
    }).catch(function () {
      setStatus('Could not load ' + sound.name + ' — please reopen the app.');
    });
  }

  function stopLayer(id) {
    var entry = sources[id];
    if (!entry) return;
    delete sources[id];
    var t = ctx.currentTime;
    entry.gain.gain.cancelScheduledValues(t);
    entry.gain.gain.setValueAtTime(entry.gain.gain.value, t);
    entry.gain.gain.linearRampToValueAtTime(0, t + 0.4);
    try { entry.src.stop(t + 0.45); } catch (e) { /* already stopped */ }
  }

  function updateLayerGain(id, rampSeconds) {
    var entry = sources[id];
    if (!entry) return;
    var target = C.layerGain(state.mix[id] || 0, 1); // master applied separately
    var t = ctx.currentTime;
    entry.gain.gain.cancelScheduledValues(t);
    entry.gain.gain.setValueAtTime(entry.gain.gain.value, t);
    entry.gain.gain.linearRampToValueAtTime(target, t + (rampSeconds || 0.15));
  }

  /* Master = user master volume x fade-in x sleep-timer factor. */
  var timerStartedAt = 0;    // performance.now() ms, 0 = timer not running
  function timerElapsed() {
    return timerStartedAt ? (performance.now() - timerStartedAt) / 1000 : 0;
  }
  function applyMaster() {
    if (!ctx || !masterGain) return;
    var factor = C.timerFactor(timerElapsed(), state.timerMin * 60);
    var fadeIn = 1;
    if (fadeInUntil) {
      fadeIn = Math.min(1, Math.max(0, 1 - (fadeInUntil - performance.now()) / 1500));
      if (fadeIn >= 1) fadeInUntil = 0;
    }
    var target = state.playing ? state.master * factor * fadeIn : 0;
    var t = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(t);
    masterGain.gain.setTargetAtTime(target, t, 0.12);
  }

  /* ---------- wake lock (best effort; desktop/streamer friendly) ---------- */
  var wakeLockSentinel = null;
  function refreshWakeLock() {
    var want = state.playing && document.getElementById('wakeLock').checked;
    if (want && navigator.wakeLock && !wakeLockSentinel) {
      navigator.wakeLock.request('screen').then(function (s) {
        wakeLockSentinel = s;
        s.addEventListener('release', function () { wakeLockSentinel = null; });
      }).catch(function () { /* unsupported: ignore */ });
    } else if (!want && wakeLockSentinel) {
      wakeLockSentinel.release().catch(function () {});
      wakeLockSentinel = null;
    }
  }

  /* ---------- play / pause / timer ---------- */
  var tickId = null;
  function play() {
    if (C.activeCount(state.mix) === 0) {
      setStatus('Pick at least one sound below, then press play. 🌙');
      return;
    }
    ensureContext();
    state.playing = true;
    fadeInUntil = performance.now() + 1500;
    if (state.timerMin > 0 && !timerStartedAt) timerStartedAt = performance.now();
    C.SOUNDS.forEach(function (s) { if (s.id in state.mix) startLayer(s); });
    applyMaster(); refreshWakeLock(); render();
    if (!tickId) tickId = setInterval(tick, 250);
  }

  function pause() {
    state.playing = false;
    timerStartedAt = 0;
    Object.keys(sources).forEach(stopLayer);
    applyMaster(); refreshWakeLock(); render();
  }

  function tick() {
    if (!state.playing) return;
    applyMaster();
    renderCountdown();
    if (state.timerMin > 0 &&
        timerElapsed() >= state.timerMin * 60) {
      pause();
      setStatus('Sleep timer finished. Good night. 🌙');
    }
  }

  /* ---------- UI ---------- */
  var els = {};
  function setStatus(text) { els.nowMixing.textContent = text; }

  function mixSummary() {
    var names = C.SOUNDS.filter(function (s) { return s.id in state.mix; })
      .map(function (s) { return s.icon + ' ' + s.name; });
    if (!names.length) return 'Nothing selected yet — tap a sound below.';
    return (state.playing ? 'Now playing: ' : 'Your mix: ') + names.join('  ·  ');
  }

  function renderCountdown() {
    if (state.playing && state.timerMin > 0 && timerStartedAt) {
      var left = C.remainingSeconds(timerElapsed(), state.timerMin * 60);
      els.timerCountdown.textContent = '· ' + C.formatClock(left) + ' left';
    } else if (state.timerMin > 0) {
      els.timerCountdown.textContent = '· ' + C.timerLabel(state.timerMin) + ' when playing';
    } else {
      els.timerCountdown.textContent = '';
    }
  }

  function render() {
    els.playBtn.setAttribute('aria-pressed', String(state.playing));
    els.playIcon.textContent = state.playing ? '⏸' : '▶';
    els.playLabel.textContent = state.playing ? 'Pause' : 'Play mix';
    if (!els.nowMixing.dataset.sticky) setStatus(mixSummary());
    els.masterVolume.value = Math.round(state.master * 100);

    Array.prototype.forEach.call(els.timerChips.children, function (chip) {
      chip.setAttribute('aria-pressed',
        String(Number(chip.dataset.min) === state.timerMin));
    });
    Array.prototype.forEach.call(els.presetGrid.children, function (card) {
      card.setAttribute('aria-pressed', String(card.dataset.preset === state.presetId));
    });
    C.SOUNDS.forEach(function (s) {
      var card = els.cards[s.id];
      var active = s.id in state.mix;
      card.root.classList.toggle('active', active);
      card.toggle.setAttribute('aria-pressed', String(active));
      var vol = active ? state.mix[s.id] : (card.lastVolume || C.DEFAULT_LAYER_VOLUME);
      card.slider.value = Math.round(vol * 100);
      card.output.textContent = Math.round(vol * 100) + '%';
    });
    renderCountdown();
  }

  function clearSticky() { delete els.nowMixing.dataset.sticky; }

  function toggleSound(sound) {
    clearSticky();
    state.presetId = null;
    var card = els.cards[sound.id];
    if (sound.id in state.mix) {
      card.lastVolume = state.mix[sound.id];
      delete state.mix[sound.id];
      if (state.playing) stopLayer(sound.id);
      if (C.activeCount(state.mix) === 0 && state.playing) pause();
    } else {
      state.mix[sound.id] = card.lastVolume || C.DEFAULT_LAYER_VOLUME;
      if (state.playing) startLayer(sound);
    }
    save(); render();
  }

  function applyPreset(preset) {
    clearSticky();
    state.presetId = preset.id;
    state.mix = C.presetMix(preset.id);
    state.timerMin = C.validTimerMin(preset.timerMin);
    timerStartedAt = state.playing && state.timerMin > 0 ? performance.now() : 0;
    if (state.playing) {
      Object.keys(sources).forEach(function (id) {
        if (!(id in state.mix)) stopLayer(id);
      });
      C.SOUNDS.forEach(function (s) { if (s.id in state.mix) startLayer(s); });
      applyMaster();
    }
    save(); render();
  }

  function buildUI() {
    els.playBtn = document.getElementById('playBtn');
    els.playIcon = document.getElementById('playIcon');
    els.playLabel = document.getElementById('playLabel');
    els.nowMixing = document.getElementById('nowMixing');
    els.masterVolume = document.getElementById('masterVolume');
    els.timerChips = document.getElementById('timerChips');
    els.timerCountdown = document.getElementById('timerCountdown');
    els.presetGrid = document.getElementById('presetGrid');
    els.soundGrid = document.getElementById('soundGrid');
    els.cards = {};

    els.playBtn.addEventListener('click', function () {
      clearSticky();
      state.playing ? pause() : play();
    });
    els.masterVolume.addEventListener('input', function () {
      state.master = C.clamp01(Number(els.masterVolume.value) / 100, C.DEFAULT_MASTER);
      applyMaster(); save();
    });
    document.getElementById('wakeLock').addEventListener('change', refreshWakeLock);
    document.getElementById('clearBtn').addEventListener('click', function () {
      clearSticky();
      state.mix = {}; state.presetId = null;
      if (state.playing) pause(); else render();
      save();
    });

    C.TIMER_OPTIONS_MIN.forEach(function (min) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.dataset.min = String(min);
      chip.textContent = C.timerLabel(min);
      chip.setAttribute('aria-pressed', 'false');
      chip.setAttribute('aria-label', 'Sleep timer ' + C.timerLabel(min));
      chip.addEventListener('click', function () {
        state.timerMin = min;
        timerStartedAt = state.playing && min > 0 ? performance.now() : 0;
        applyMaster(); save(); render();
      });
      els.timerChips.appendChild(chip);
    });

    C.PRESETS.forEach(function (preset) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'preset-card';
      card.dataset.preset = preset.id;
      card.setAttribute('aria-pressed', 'false');
      var name = document.createElement('span');
      name.className = 'p-name';
      name.textContent = preset.icon + ' ' + preset.name +
        (preset.timerMin ? ' · ' + C.timerLabel(preset.timerMin) : '');
      var blurb = document.createElement('span');
      blurb.className = 'p-blurb';
      blurb.textContent = preset.blurb;
      card.appendChild(name); card.appendChild(blurb);
      card.addEventListener('click', function () { applyPreset(preset); });
      els.presetGrid.appendChild(card);
    });

    C.SOUNDS.forEach(function (sound) {
      var root = document.createElement('div');
      root.className = 'sound-card';
      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'sound-toggle';
      toggle.setAttribute('aria-pressed', 'false');
      toggle.setAttribute('aria-label', 'Toggle ' + sound.name);
      toggle.innerHTML = '<span class="s-icon" aria-hidden="true"></span>' +
        '<span class="s-name"></span><span class="s-blurb"></span>';
      toggle.querySelector('.s-icon').textContent = sound.icon;
      toggle.querySelector('.s-name').textContent = sound.name;
      toggle.querySelector('.s-blurb').textContent = sound.blurb;
      toggle.addEventListener('click', function () { toggleSound(sound); });

      var row = document.createElement('div');
      row.className = 'vol-row';
      var slider = document.createElement('input');
      slider.type = 'range'; slider.min = '0'; slider.max = '100';
      slider.setAttribute('aria-label', sound.name + ' volume');
      var output = document.createElement('output');
      slider.addEventListener('input', function () {
        var v = C.clamp01(Number(slider.value) / 100, 0);
        els.cards[sound.id].lastVolume = v || C.DEFAULT_LAYER_VOLUME;
        if (v > 0) {
          state.mix[sound.id] = v;
          if (state.playing) { startLayer(sound); updateLayerGain(sound.id); }
        } else if (sound.id in state.mix) {
          delete state.mix[sound.id];
          if (state.playing) stopLayer(sound.id);
        }
        state.presetId = null;
        save(); render();
      });
      row.appendChild(slider); row.appendChild(output);
      root.appendChild(toggle); root.appendChild(row);
      els.soundGrid.appendChild(root);
      els.cards[sound.id] = { root: root, toggle: toggle, slider: slider,
                              output: output, lastVolume: null };
    });
  }

  load();
  buildUI();
  render();
})();
