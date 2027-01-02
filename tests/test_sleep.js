'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../sleep-core.js');
let n = 0; const t = fn => { fn(); n++; };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// Catalog: 8 sounds, unique ids, files exist on disk and are non-trivial.
t(() => assert.strictEqual(C.SOUNDS.length, 8));
t(() => assert.strictEqual(new Set(C.SOUND_IDS).size, 8));
t(() => C.SOUNDS.forEach(s => {
  const p = path.join(__dirname, '..', s.file);
  assert.ok(fs.existsSync(p), s.file + ' missing');
  assert.ok(fs.statSync(p).size > 100 * 1024, s.file + ' suspiciously small');
}));
t(() => ['rain','ocean','white','pink','brown','fan','crickets','fireplace']
  .forEach(id => assert.ok(C.isSoundId(id), id)));
t(() => assert.strictEqual(C.isSoundId('thunder'), false));

// Mix sanitising.
t(() => assert.deepStrictEqual(C.sanitizeMix(null), {}));
t(() => assert.deepStrictEqual(C.sanitizeMix('rain'), {}));
t(() => assert.deepStrictEqual(
  C.sanitizeMix({ rain: 0.5, bogus: 1, ocean: 0, fan: 2, pink: -1, brown: 'x' }),
  { rain: 0.5, fan: 1 }));
t(() => assert.strictEqual(C.activeCount({ rain: 0.5, ocean: 0.2 }), 2));
t(() => assert.strictEqual(C.activeCount({}), 0));

// Presets: all valid, streamer/desktop present with no forced timer.
t(() => assert.ok(C.PRESETS.length >= 8));
t(() => C.PRESETS.forEach(p => {
  assert.ok(C.activeCount(p.mix) >= 1, p.id);
  assert.deepStrictEqual(C.sanitizeMix(p.mix), p.mix, p.id + ' mix not clean');
  assert.strictEqual(C.validTimerMin(p.timerMin), p.timerMin, p.id + ' timer');
}));
t(() => assert.strictEqual(C.getPreset('streamer-focus').timerMin, 0));
t(() => assert.strictEqual(C.getPreset('desktop-focus').timerMin, 0));
t(() => assert.ok(C.getPreset('deep-sleep').timerMin > 0));
t(() => assert.strictEqual(C.getPreset('nope'), null));
t(() => assert.deepStrictEqual(C.presetMix('nope'), {}));
t(() => { const m = C.presetMix('deep-sleep'); m.rain = 0.01;
  assert.notStrictEqual(C.getPreset('deep-sleep').mix.rain, 0.01); }); // copy, not ref

// Gains: bounded, monotonic, perceptual curve below linear mid-point.
t(() => assert.strictEqual(C.layerGain(0, 1), 0));
t(() => assert.strictEqual(C.layerGain(1, 1), 1));
t(() => assert.ok(near(C.layerGain(1, 0.5), 0.5)));
t(() => assert.ok(C.layerGain(0.5, 1) < 0.5));
t(() => assert.ok(C.layerGain(0.3, 1) < C.layerGain(0.6, 1)));
t(() => assert.ok(C.layerGain(5, 5) <= 1));
t(() => assert.strictEqual(C.clamp01('x', 0.8), 0.8));

// Timer options + fade maths.
t(() => assert.deepStrictEqual(C.TIMER_OPTIONS_MIN, [0, 5, 10, 15, 30, 45, 60, 90, 120]));
t(() => assert.strictEqual(C.validTimerMin(30), 30));
t(() => assert.strictEqual(C.validTimerMin(7), 0));
t(() => assert.strictEqual(C.validTimerMin('x'), 0));
t(() => assert.strictEqual(C.fadeSeconds(3600), 60));       // capped at 1 min
t(() => assert.strictEqual(C.fadeSeconds(300), 60));        // 5-min timer: 60 s fade
t(() => assert.strictEqual(C.fadeSeconds(120), 30));        // quarter of short timer
t(() => assert.strictEqual(C.fadeSeconds(0), 0));
t(() => assert.strictEqual(C.timerFactor(100, 0), 1));      // no timer
t(() => assert.strictEqual(C.timerFactor(0, 1800), 1));
t(() => assert.strictEqual(C.timerFactor(1700, 1800), 1));  // before fade window
t(() => assert.ok(near(C.timerFactor(1800, 1800), 0)));     // done
t(() => assert.ok(near(C.timerFactor(9999, 1800), 0)));     // past done
t(() => { const mid = C.timerFactor(1770, 1800);            // mid-fade
  assert.ok(mid > 0.6 && mid < 0.8, 'mid-fade ' + mid); });
t(() => { let prev = 1;                                     // monotonic fade
  for (let e = 1740; e <= 1800; e += 5) {
    const f = C.timerFactor(e, 1800);
    assert.ok(f <= prev + 1e-9, 'not monotonic at ' + e); prev = f;
  } });
t(() => assert.strictEqual(C.remainingSeconds(0, 1800), 1800));
t(() => assert.strictEqual(C.remainingSeconds(1799.2, 1800), 1));
t(() => assert.strictEqual(C.remainingSeconds(5000, 1800), 0));
t(() => assert.strictEqual(C.remainingSeconds(10, 0), 0));
t(() => assert.strictEqual(C.formatClock(0), '0:00'));
t(() => assert.strictEqual(C.formatClock(61), '1:01'));
t(() => assert.strictEqual(C.formatClock(3600), '1:00:00'));
t(() => assert.strictEqual(C.formatClock(3661), '1:01:01'));
t(() => assert.strictEqual(C.formatClock(-5), '0:00'));
t(() => assert.strictEqual(C.timerLabel(0), 'Off'));
t(() => assert.strictEqual(C.timerLabel(45), '45 min'));
t(() => assert.strictEqual(C.timerLabel(120), '2 hr'));

// Edge cases: very short timers, non-finite clock, 90-min label.
t(() => assert.strictEqual(C.fadeSeconds(4), 4));          // fade never exceeds timer
t(() => assert.strictEqual(C.fadeSeconds(10), 5));
t(() => assert.strictEqual(C.timerFactor(0.001, 4) <= 1, true));
t(() => assert.strictEqual(C.formatClock(Infinity), '0:00'));
t(() => assert.strictEqual(C.formatClock(NaN), '0:00'));
t(() => assert.strictEqual(C.timerLabel(90), '1 hr 30 min'));
t(() => assert.strictEqual(C.timerLabel(60), '1 hr'));
t(() => assert.strictEqual(C.timerLabel(-5), 'Off'));

// Edge cases (25 Dec 2026): timer label never shows Infinity/NaN/fractions.
t(() => assert.strictEqual(C.timerLabel(Infinity), 'Off'));
t(() => assert.strictEqual(C.timerLabel(NaN), 'Off'));
t(() => assert.strictEqual(C.timerLabel(45.6), '46 min'));
t(() => assert.strictEqual(C.timerLabel('30'), '30 min'));

// Edge cases (26 Dec 2026): a layer that rounds to 0.00 is dropped,
// not kept as a silent "active" sound.
t(() => assert.deepStrictEqual(C.sanitizeMix({ rain: 0.004, ocean: 0.01 }), { ocean: 0.01 }));
t(() => assert.strictEqual(C.activeCount({ rain: 0.001 }), 0));

t(() => assert.deepStrictEqual(C.sanitizeMix(JSON.parse('{"__proto__":1,"rain":0.5}')), { rain: 0.5 }));
t(() => assert.strictEqual({}.polluted, undefined));
// Edge cases (2 Jan 2027): corrupt saved volumes use fallback, not 1/0.
t(() => assert.deepStrictEqual(C.sanitizeMix({ rain: true, ocean: 0.5 }), { ocean: 0.5 }));
t(() => assert.strictEqual(C.clamp01('', 0.8), 0.8));
t(() => assert.strictEqual(C.clamp01(null, 0.8), 0.8));
t(() => assert.strictEqual(C.clamp01('0.5', 0), 0.5)); // numeric string still works
console.log(`All ${n} sleep-core tests passed.`);
