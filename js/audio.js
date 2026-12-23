/* 天雷只劈我 — sound. No audio files: every string, drum and thunderclap is
 * synthesised here. In play the music is driven by the same beat as the
 * lightning, so you can hear a bolt coming with your eyes shut.
 */
(function (root) {
  'use strict';
  var N = root.NLP, A = (N.audio = { on: true });
  var ac = null, out, sfx, mus, tone0, verb, noise, brown, strings = {}, calm = null, timer = null, nextT = 0, phrase = null, drone = null;

  /* ------------------------------ setup ----------------------------- */
  function boot() {
    var K = root.AudioContext || root.webkitAudioContext; if (!K) return false;
    ac = new K();
    var i, comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.22;
    out = ac.createGain(); out.gain.value = A.on ? 0.9 : 0; out.connect(comp);
    var half = ac.createGain(), soft = ac.createWaveShaper(), cu = new Float32Array(2049); half.gain.value = 0.5; // thunder may lean on the ceiling, never crack through it
    for (i = 0; i < 2049; i++) { var u = i / 512 - 2, m = Math.abs(u); cu[i] = m < 0.55 ? u : (u < 0 ? -1 : 1) * (0.55 + 0.4 * Math.tanh((m - 0.55) / 0.4)); }
    soft.curve = cu; soft.oversample = '2x'; comp.connect(half); half.connect(soft); soft.connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(out);
    tone0 = ac.createBiquadFilter(); tone0.type = 'lowpass'; tone0.frequency.value = 16000; tone0.Q.value = 0.3; tone0.connect(out); mus = ac.createGain(); mus.gain.value = 0.7; mus.connect(tone0);
    var sr = ac.sampleRate, c, len = Math.floor(sr * 3.2), ir = ac.createBuffer(2, len, sr);
    for (c = 0; c < 2; c++) { var d = ir.getChannelData(c), lp = 0; for (i = 0; i < len; i++) { var t = i / len, k = 0.55 - 0.45 * t; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 2.6); } }
    var cv = ac.createConvolver(); cv.buffer = ir; verb = ac.createGain(); verb.gain.value = 0.5; verb.connect(cv); cv.connect(out);
    noise = ac.createBuffer(1, sr * 2, sr); d = noise.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    brown = ac.createBuffer(1, sr * 4, sr); d = brown.getChannelData(0); var l = 0; for (i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.4; }
    return true;
  }
  /** Browsers only allow sound after a touch or key press. */
  A.unlock = function () {
    if (!ac && !boot()) return;
    if (ac.state !== 'running') ac.resume();
    if (calm && !timer) startCalm();
  };
  A.set = function (on) { A.on = on; if (ac) { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.05); } };
  A.sleep = function (yes) { if (ac) { if (yes) ac.suspend(); else ac.resume(); } };

  /* ----------------------------- building blocks -------------------- */
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function node(t, a, peak, d, wet, bus) {
    var g = ac.createGain(); env(g, t, a, peak, d); g.connect(bus || sfx);
    if (wet) { var w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
    return g;
  }
  function tone(t, type, f0, f1, dur, vol, o) {
    o = o || {}; var s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + (o.glide || dur));
    var g = node(t, o.a || 0.003, vol, dur, o.wet, o.bus);
    if (o.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); f.connect(g); } else s.connect(g);
    s.start(t); s.stop(t + dur + 0.2); return s;
  }
  function hiss(t, dur, vol, type, f0, f1, o) {
    o = o || {}; var s = ac.createBufferSource(); s.buffer = o.brown ? brown : noise; s.loop = true; s.playbackRate.value = o.rate || 1;
    var f = ac.createBiquadFilter(); f.type = type; f.Q.value = o.q || 0.7; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = node(t, o.a || 0.002, vol, dur, o.wet, o.bus); s.connect(f);
    if (o.drive) { var w = ac.createWaveShaper(), c = new Float32Array(257); for (var i = 0; i < 257; i++) { var x = i / 128 - 1; c[i] = Math.tanh(x * o.drive); } w.curve = c; f.connect(w); w.connect(g); } else f.connect(g);
    s.start(t, Math.random() * 1.4); s.stop(t + dur + 0.2);
  }
  /** Struck metal: partials that don't line up. */
  function metal(t, f, dur, vol, parts, wet) { (parts || [1, 1.483, 2.02, 2.71, 3.62, 4.31]).forEach(function (p, i) { tone(t, 'sine', f * p, f * p * 0.997, dur / (1 + i * 0.42), vol / (1 + i * 0.75), { wet: wet === undefined ? 0.5 : wet, a: 0.002 + i * 0.002 }); }); }

  /** A plucked silk string (Karplus–Strong), rendered once per pitch. */
  function string(f) {
    var k = Math.round(f * 10); if (strings[k]) return strings[k];
    var sr = ac.sampleRate, sec = f < 130 ? 4.2 : 3, n = Math.floor(sr * sec), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), low = f < 130, p = Math.max(2, Math.round(sr / f - (low ? 1.9 : 0))), r = new Float32Array(p), l = 0, i, m = 0, pk = 0, y = 0;
    for (i = 0; i < p; i++) { l += 0.34 * ((Math.random() * 2 - 1) - l); r[i] = l; m += l; }
    m /= p; for (i = 0; i < p; i++) r[i] -= m;
    var loss = low ? 0.9965 : f < 300 ? 0.997 : 0.9945;
    for (i = 0; i < n; i++) { var j = i % p, q = (j + 1) % p; d[i] = r[j]; var v = 0.5 * r[j] + 0.5 * r[q]; if (low) { y += 0.42 * (v - y); v = y; } r[j] = loss * v; pk = Math.max(pk, Math.abs(d[i])); } // a thick string loses its edge fast, or it hums all night
    for (i = 0; i < n; i++) d[i] *= (0.9 / pk) * (low ? Math.exp(-0.9 * i / sr) : 1) * Math.min(1, i / 60) * Math.min(1, (n - i) / (sr * 0.3));
    return (strings[k] = b);
  }
  function pluck(t, f, vol, o) {
    o = o || {}; var s = ac.createBufferSource(); s.buffer = string(f);
    if (o.slide) { s.playbackRate.setValueAtTime(o.slide, t); s.playbackRate.setTargetAtTime(1, t + 0.05, 0.07); } // the left hand sliding into the note
    if (o.vib) { var L = ac.createOscillator(), G = ac.createGain(); L.frequency.value = 4.6; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(0.011, t + 0.5); G.gain.linearRampToValueAtTime(0, t + 1.7); L.connect(G); G.connect(s.playbackRate); L.start(t); L.stop(t + 1.8); }
    var f1 = ac.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = o.lp || 2600; var g = ac.createGain(); g.gain.value = vol; s.connect(f1); f1.connect(g); g.connect(o.bus || sfx);
    var w = ac.createGain(); w.gain.value = o.wet === undefined ? 0.45 : o.wet; g.connect(w); w.connect(verb); s.start(t);
  }
  // five notes for every world: home, somewhere stranger, somewhere brighter, somewhere far too big. And the other road
  var MODES = [[0, 2, 5, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 2, 3, 7, 8], [0, 1, 5, 7, 8]], P = MODES[0];
  /** Pentatonic degree to frequency; degree 0 is D3. */
  function deg(d, base) { var o = Math.floor(d / 5); return (base || 146.83) * Math.pow(2, o + P[((d % 5) + 5) % 5] / 12); }
  A.deg = deg;

  function thunder(t, k) { // k = how close
    hiss(t, 0.05, 1.5 * k, 'highpass', 1800, 900, { a: 0.0008, drive: 4 });
    hiss(t + 0.012, 0.5, 1.25 * k, 'lowpass', 7600, 240, { a: 0.001, drive: 3.4, wet: 0.5 });
    hiss(t + 0.07, 0.16, 0.6 * k, 'bandpass', 2600, 700, { q: 1.1, drive: 3 });
    tone(t, 'sine', 120, 26, 1.7, 1.15 * k, { a: 0.002, glide: 0.8 });
    tone(t, 'triangle', 62, 24, 1.1, 0.6 * k, { glide: 0.6 });
    hiss(t + 0.05, 3.4, 1.5 * k, 'lowpass', 260, 60, { brown: 1, a: 0.06, wet: 0.8 });
  }


  function taiko(t, v, bus, f) { f = f || 1; tone(t, 'sine', 132 * f, 43 * f, 0.42, 0.95 * v, { glide: 0.16, wet: 0.22, bus: bus }); hiss(t, 0.05, 0.32 * v, 'lowpass', 1100 * f, 300, { bus: bus }); }
  function tock(t, f, v, bus) { tone(t, 'sine', f, f * 0.82, 0.085, v, { wet: 0.22, bus: bus }); tone(t, 'triangle', f * 2.31, f * 1.9, 0.03, v * 0.42, { bus: bus }); }

  /* ----------------------------- the sounds ------------------------- */
  var lastKill = 0, run = 0, lastYear = 0, yearN = 0, lastMark = 0, lastDash = 0, lastSip = 0, sipN = 0, lastZap = 0, lastBite = 0;
  var FX = {
    click: function (t) { tock(t, 720, 0.3); }, hover: function (t) { tone(t, 'sine', 900, 800, 0.03, 0.04); },
    /* J, six ways */
    dash: function (t, who) {
      if (who === 'shade') { hiss(t, 0.16, 0.5, 'bandpass', 380, 3400, { a: 0.05, q: 1.6 }); hiss(t + 0.05, 0.3, 0.4, 'lowpass', 1500, 120, { a: 0.004, wet: 0.5 }); tone(t, 'sine', 96, 50, 0.22, 0.6); tone(t + 0.02, 'triangle', deg(7), deg(5), 0.14, 0.12, { wet: 0.7 }); return; }
      if (who === 'fiend') { hiss(t, 0.22, 0.62, 'bandpass', 260, 2600, { a: 0.02, q: 1.3, drive: 2 }); tone(t, 'sawtooth', 220, 62, 0.24, 0.16, { lp: 1400 }); taiko(t, 0.55, null, 0.8); hiss(t + 0.06, 0.3, 0.3, 'lowpass', 900, 90, { a: 0.01, wet: 0.5 }); return; }
      if (who === 'bell') { taiko(t, 0.75, null, 0.7); metal(t, 164.8, 0.42, 0.24, [1, 1.52, 2.3, 3.4], 0.25); hiss(t, 0.1, 0.36, 'lowpass', 1300, 240, { drive: 2 }); return; }
      if (who === 'bloom') { hiss(t, 0.5, 0.24, 'bandpass', 2400, 7200, { a: 0.05, q: 0.8, wet: 0.5 }); hiss(t, 0.16, 0.2, 'highpass', 4200, 8000, { a: 0.01 }); [9, 12, 14].forEach(function (d, i) { pluck(t + i * 0.035, deg(d), 0.24, { lp: 5200, wet: 0.8 }); }); return; }
      if (who === 'storm') { var up = t < lastDash + 0.7 ? 1.33 : 1; lastDash = t; hiss(t, 0.12, 0.72, 'bandpass', 2400 * up, 7600 * up, { a: 0.002, q: 0.8, drive: 2.4 }); tone(t, 'sawtooth', 260 * up, 980 * up, 0.09, 0.17, { lp: 4200 }); tone(t, 'sine', 420 * up, 170, 0.10, 0.36); return; }
      hiss(t, 0.2, 0.72, 'bandpass', 5200, 700, { a: 0.004, q: 0.9 }); hiss(t, 0.09, 0.32, 'highpass', 3600, 6800, { a: 0.002 }); tone(t, 'sine', 420, 150, 0.12, 0.38);
    },
    /* K, and what comes of it */
    blade: function (t, n) { metal(t, 1046 * Math.pow(1.122, n - 1), 0.7, 0.13, [1, 1.5, 2.76, 4.1], 0.6); hiss(t, 0.6, 0.30 + n * 0.05, 'bandpass', 900, 5200 + n * 700, { a: 0.25, q: 1.4 }); },
    catch: function (t, n) { var f = deg(8 + n * 2); hiss(t, 0.04, 0.5, 'highpass', 3000, 6000, { drive: 2 }); taiko(t, 0.6 + n * 0.12, null, 1.4); pluck(t, f, 0.55, { lp: 5200, wet: 0.6 }); pluck(t + 0.04, f * 1.5, 0.42, { lp: 5200, wet: 0.6 }); metal(t, f * 2, 1.1, 0.13, [1, 2.01, 3.03], 0.7); },
    fumble: function (t) { metal(t, 310, 0.16, 0.34, [1, 1.37, 2.1], 0.1); tone(t, 'square', 170, 120, 0.09, 0.09, { lp: 800 }); },
    home: function (t) { metal(t, 1396, 0.35, 0.11, [1, 1.5], 0.3); hiss(t, 0.05, 0.2, 'highpass', 4000, 7000); }, sheathe: function (t) { tock(t, 520, 0.16); },
    flourish: function (t) { taiko(t, 1.2, null, 0.8); hiss(t, 0.5, 0.7, 'bandpass', 6400, 900, { a: 0.003, q: 0.8, drive: 2, wet: 0.4 }); for (var i = 0; i < 8; i++) metal(t + i * 0.022, 900 + ((i * 5) % 8) * 170, 0.8, 0.075, [1, 1.5, 2.7], 0.6); },
    swap: function (t) { hiss(t, 0.22, 0.6, 'bandpass', 300, 4200, { a: 0.06, q: 1.8 }); hiss(t + 0.05, 0.22, 0.5, 'bandpass', 4200, 300, { a: 0.01, q: 1.8 }); taiko(t + 0.04, 0.9, null, 1.1); pluck(t, deg(5), 0.5, { slide: 0.75, lp: 3000 }); pluck(t + 0.05, deg(10), 0.5, { slide: 1.33, lp: 3600 }); },
    gone: function (t, boom) { hiss(t, 0.3, boom ? 0.7 : 0.16, 'lowpass', 1800, 120, { drive: boom ? 2.6 : 1, wet: 0.4 }); if (boom) { taiko(t, 1); tone(t, 'sine', 90, 30, 0.6, 0.7); } },
    /* the bolt, or somebody's face, meeting bronze */
    clang: function (t, bolt) { metal(t, bolt ? 98 : 146.8, bolt ? 3.4 : 1.4, bolt ? 0.62 : 0.4, [1, 1.5, 2.0, 2.7, 3.36, 4.1, 5.3], bolt ? 0.9 : 0.5); metal(t, bolt ? 784 : 1174, 0.5, 0.14, [1, 1.41, 2.3], 0.3); taiko(t, bolt ? 1.4 : 0.9, null, 0.7); hiss(t, 0.05, 0.5, 'bandpass', 2600, 900, { drive: 3 }); },
    dome: function (t) { metal(t, 65.4, 4.6, 0.7, [1, 1.5, 2, 2.67, 3.4, 4.2], 0.9); taiko(t, 1.4, null, 0.6); hiss(t, 0.5, 0.5, 'lowpass', 1600, 90, { drive: 2 }); [130.8, 196].forEach(function (f, i) { tone(t + 0.05, 'triangle', f, f, 3, 0.07, { a: 0.3, wet: 0.7, lp: 900 }); }); },
    domeEnd: function (t) { metal(t, 87.3, 3, 0.55, [1, 1.5, 2, 2.7, 3.4], 0.9); taiko(t, 1.5, null, 0.55); hiss(t, 0.4, 0.7, 'lowpass', 2200, 90, { drive: 2.4 }); },
    sip: function (t) { if (t < lastSip + 0.02) { lastSip += 0.028; } else lastSip = t; sipN = t < lastSip + 0.25 ? sipN + 1 : 0; if (lastSip > t + 0.35) return; var f = deg(10 + (sipN % 10)); tone(lastSip, 'sine', f * 0.7, f * 1.4, 0.12, 0.10, { wet: 0.5 }); },
    drink: function (t, n) { sipN = 0; hiss(t, 0.55, 0.3, 'bandpass', 500, 5200, { a: 0.3, q: 1.2, wet: 0.5 }); [0, 4, 5, 7, 9, 12].slice(0, 3 + Math.min(3, Math.floor(n / 4))).forEach(function (d, i) { pluck(t + 0.1 + i * 0.05, deg(d), 0.4, { lp: 3600, wet: 0.7 }); }); tone(t + 0.05, 'sine', 146.8, 220, 0.5, 0.2, { a: 0.1, wet: 0.6 }); },
    beckon: function (t) { hiss(t, 0.3, 0.6, 'highpass', 1800, 7200, { a: 0.004, drive: 3, wet: 0.4 }); tone(t, 'sawtooth', 180, 1500, 0.26, 0.13, { lp: 5200 }); taiko(t, 0.9, null, 1.5); hiss(t + 0.08, 0.7, 0.5, 'lowpass', 420, 90, { brown: 1, a: 0.1, wet: 0.6 }); },
    dud: function (t) { tone(t, 'square', 128, 112, 0.05, 0.07, { lp: 700 }); }, kready: function (t) { pluck(t, deg(10), 0.26, { lp: 5200, wet: 0.6 }); pluck(t + 0.06, deg(12), 0.26, { lp: 5200, wet: 0.6 }); },
    /* choosing who to be */
    who: function (t, who) { var d = { sword: [5, 9, 12], shade: [4, 3, 7], bell: [0, 5], bloom: [7, 9, 10, 14], storm: [10, 7, 12], fiend: [0, 1, 3] }[who] || [5]; d.forEach(function (q, i) { pluck(t + i * 0.07, deg(q), 0.4, { lp: 4200, wet: 0.6 }); }); if (who === 'bell') metal(t, 146.8, 2.4, 0.3, [1, 1.5, 2, 2.7], 0.9); if (who === 'storm') hiss(t, 0.25, 0.3, 'highpass', 2400, 7000, { drive: 2 }); if (who === 'shade') hiss(t, 0.4, 0.3, 'bandpass', 300, 1800, { a: 0.2, q: 1.4, wet: 0.5 }); if (who === 'sword') metal(t, 1174, 0.8, 0.10, [1, 1.5, 2.7], 0.6); },
    /* the storm: what heaven writes, and a drum of its breaking */
    verse: function (t, k) { var d = { ring: [0, 5, 0], fork: [2, 7, 4], lance: [0, 5, 10], eight: [1, 6, 3] }[k] || [0, 5]; taiko(t, 1, null, 0.6); d.forEach(function (q, i) { metal(t + i * 0.13, deg(q, 73.42), 1.8, 0.2, [1, 1.5, 2, 2.7], 0.8); }); hiss(t, 0.7, 0.24, 'bandpass', 400, 2600, { a: 0.4, q: 1.2, wet: 0.5 }); },
    fold: function (t, n) { for (var i = 0; i < Math.min(3, n || 1); i++) { taiko(t + i * 0.07, 1.1 + i * 0.15, null, 1.25 - i * 0.2); hiss(t + i * 0.07, 0.22, 0.5, 'bandpass', 1500, 380, { drive: 3, q: 0.8 }); metal(t + i * 0.07, 196 + i * 49, 0.8, 0.16, [1, 1.5, 2.3, 3.1], 0.5); } if (n > 1) [5, 7, 9, 12].forEach(function (d, i) { pluck(t + 0.05 + i * 0.045, deg(d), 0.42, { lp: 5000, wet: 0.6 }); }); },
    fly: function (t) { FX.rise(t); hiss(t, 3.6, 0.5, 'bandpass', 220, 5200, { a: 2.4, q: 0.7, wet: 0.7 }); taiko(t, 1.4, null, 0.55); taiko(t + 0.22, 1.2, null, 0.55); [12, 14, 15, 17, 19].forEach(function (d, i) { pluck(t + 1.5 + i * 0.13, deg(d), 0.36, { lp: 5200, wet: 0.9 }); }); },
    breakout: function (t, r) { taiko(t, 1.3, null, 0.7); metal(t, 293.7, 1.8, 0.2, [1, 1.5, 2, 3], 0.8); hiss(t, 0.5, 0.4, 'bandpass', 700, 6200, { a: 0.02, q: 0.8, wet: 0.5 }); [0, 4, 5, 7, 9, 10].forEach(function (d, i) { pluck(t + i * 0.04, deg(d + (r || 0) % 5), 0.42, { lp: 4600, wet: 0.6 }); }); },
    /* things you find */
    gem: function (t, n) { [7, 9, 12, 14, 17].forEach(function (d, i) { pluck(t + i * 0.05, deg(d + (n || 0)), 0.42, { lp: 6000, wet: 0.8 }); }); metal(t, 1174.7, 1.6, 0.14, [1, 2.01, 3.02], 0.9); tone(t, 'sine', 293.7, 587.3, 0.4, 0.2, { wet: 0.6 }); },
    full: function (t) { [5, 7, 10].forEach(function (d, i) { pluck(t + i * 0.11, deg(d), 0.44, { wet: 0.7, vib: i === 2 }); }); metal(t, 440, 2, 0.12, null, 0.8); },
    book: function (t, r) { metal(t, 587.3, 2.4, 0.14, [1, 1.5, 2.01, 3], 0.9); hiss(t, 0.7, 0.26, 'bandpass', 900, 3800, { a: 0.2, q: 1.5, wet: 0.6 }); pluck(t + 0.05, deg(10), 0.36, { wet: 0.8 }); void r; },
    found: function (t) { for (var i = 0; i < 5; i++) hiss(t + i * 0.055, 0.05, 0.3, 'bandpass', 2600 + i * 300, 1500, { q: 1.4 }); pluck(t + 0.22, deg(5), 0.36, { wet: 0.7 }); },
    learnt: function (t, r) { var u = Math.floor((r || 0) / 3); metal(t, 220, 3, 0.24, [1, 1.5, 2, 3], 0.9); for (var i = 0; i < 4 + u; i++) pluck(t + 0.08 + i * 0.06, deg([0, 5, 7, 9, 12, 14, 17, 19][i]), 0.44, { lp: 4800, wet: 0.7, vib: i === 3 + u }); taiko(t, 1, null, 0.8); },
    fell: function (t) { thunder(t + 0.05, 0.9); metal(t, 61.7, 6, 0.6, [1, 1.41, 2.09, 2.56, 3.39], 0.9); [98, 103.8, 146.8, 155.6].forEach(function (f, i) { tone(t + 0.1, 'sawtooth', f, f * 0.94, 3.4, 0.08, { a: 0.5, lp: 900, wet: 0.8 }); void i; }); [0.5, 0.8, 1.1, 1.3].forEach(function (d) { taiko(t + d, 1.1, null, 0.5); }); },
    /* what comes with the higher realms */
    rift: function (t) { hiss(t, 1.2, 0.36, 'bandpass', 3200, 160, { a: 0.5, q: 1.8, wet: 0.5 }); tone(t, 'sine', 160, 48, 1.2, 0.34, { a: 0.3 }); },
    crush: function (t) { taiko(t, 1.3, null, 0.5); hiss(t, 0.28, 0.7, 'lowpass', 2400, 120, { drive: 3, wet: 0.4 }); tone(t, 'sine', 70, 26, 0.7, 0.9); },
    titan: function (t) { metal(t, 98, 2.6, 0.36, [1, 1.5, 2, 2.67, 3.4], 0.9); hiss(t, 0.6, 0.4, 'bandpass', 240, 1600, { a: 0.45, q: 0.8 }); },
    slam: function (t) { taiko(t, 1.7, null, 0.42); taiko(t, 1.1, null, 0.8); tone(t, 'sine', 84, 22, 1.2, 1.1, { glide: 0.5 }); hiss(t, 0.6, 0.8, 'lowpass', 1500, 70, { drive: 3, wet: 0.5 }); metal(t, 130.8, 2.4, 0.2, [1, 1.5, 2.1, 2.9], 0.8); },
    seal: function (t) { taiko(t + 0.2, 1.1, null, 0.6); metal(t + 0.2, 174.6, 1.2, 0.2, [1, 1.5, 2.3], 0.5); },
    awe: function (t) { [73.4, 110, 146.8, 220].forEach(function (f) { tone(t, 'sawtooth', f, f, 1.8, 0.10, { a: 0.05, lp: 1200, wet: 0.8 }); }); taiko(t, 1.5, null, 0.5); metal(t, 146.8, 3, 0.3, [1, 1.5, 2, 3], 0.9); },
    phoenix: function (t) { hiss(t, 1.4, 0.7, 'bandpass', 500, 4600, { a: 0.1, q: 0.7, drive: 2, wet: 0.6 }); [0, 5, 7, 9, 10, 12, 14, 17].forEach(function (d, i) { pluck(t + 0.1 + i * 0.07, deg(d), 0.46, { lp: 5200, wet: 0.8 }); }); tone(t, 'triangle', 587, 1760, 0.7, 0.16, { wet: 0.8 }); taiko(t, 1.3, null, 0.7); },
    dragon: function (t) { [110, 146.8, 164.8].forEach(function (f) { tone(t, 'sawtooth', f * 0.7, f * 1.3, 0.9, 0.12, { a: 0.1, lp: 1400, wet: 0.6, glide: 0.4 }); }); hiss(t, 1.2, 0.6, 'bandpass', 500, 3800, { a: 0.1, q: 0.9, drive: 2.5, wet: 0.5 }); },
    taiji: function (t) { metal(t, 146.8, 3.2, 0.26, [1, 2, 3], 0.9); metal(t + 0.16, 220, 3, 0.2, [1, 2, 3], 0.9); },
    echo: function (t) { thunder(t + 0.12, 0.4); }, zap: function (t) { if (t < lastZap + 0.1) return; lastZap = t; hiss(t, 0.09, 0.34, 'highpass', 3000, 6600, { a: 0.001, drive: 3 }); tone(t, 'sawtooth', 1300, 500, 0.07, 0.07, { lp: 4600 }); },
    volley: function (t, n) { for (var i = 0; i < Math.min(5, n || 3); i++) { hiss(t + i * 0.035, 0.12, 0.2, 'bandpass', 5200, 1800, { q: 1.4 }); metal(t + 0.12 + i * 0.035, 1300 + i * 170, 0.3, 0.07, [1, 1.5, 2.7], 0.4); } },
    quake: function (t) { taiko(t, 1.4, null, 0.5); hiss(t, 0.7, 0.8, 'lowpass', 500, 60, { brown: 1, drive: 2, wet: 0.3 }); tone(t, 'sine', 60, 24, 0.8, 0.8); },
    bite: function (t) { if (t < lastBite + 0.16) return; lastBite = t; hiss(t, 0.12, 0.12, 'bandpass', 700, 1700, { q: 2.4, wet: 0.6 }); },
    claw: function (t) { if (t < lastBite + 0.09) return; lastBite = t; hiss(t, 0.08, 0.3, 'bandpass', 3400, 1200, { q: 1.2, drive: 2 }); },
    pyre: function (t) { if (t < lastZap + 0.08) return; lastZap = t; hiss(t, 0.2, 0.34, 'lowpass', 1800, 200, { drive: 2 }); tock(t, 380, 0.2); },
    river: function (t) { hiss(t, 1.1, 0.5, 'lowpass', 1300, 160, { a: 0.1, wet: 0.5 }); tone(t, 'sine', 98, 46, 0.9, 0.5, { a: 0.04 }); [3, 1, 0].forEach(function (d, i) { pluck(t + i * 0.08, deg(d), 0.4, { lp: 1800, wet: 0.6 }); }); },
    kin: function (t) { tone(t, 'sawtooth', 92, 150, 0.3, 0.13, { a: 0.05, lp: 1000, wet: 0.5 }); hiss(t, 0.3, 0.24, 'bandpass', 300, 1300, { a: 0.08, q: 1.4 }); },
    martyr: function (t) { thunder(t, 0.4); tone(t, 'sawtooth', 260, 70, 0.5, 0.14, { lp: 1200, wet: 0.7 }); },
    /* gifts: a pearl filling and going off, the twin's cut, ground that rings underfoot, the storm turning on its own */
    pearlOn: function (t) { metal(t, 880, 1.1, 0.10, [1, 2.01, 3.0], 0.8); pluck(t + 0.02, deg(12), 0.26, { lp: 5200, wet: 0.6 }); },
    pearl: function (t) { tone(t, 'sine', 120, 34, 0.7, 0.9, { glide: 0.3, wet: 0.3 }); metal(t, 440, 2.2, 0.24, [1, 1.5, 2, 3.01], 0.8); hiss(t, 0.5, 0.5, 'lowpass', 3600, 200, { drive: 2, wet: 0.4 }); [7, 9, 12].forEach(function (d, i) { pluck(t + 0.02 + i * 0.03, deg(d), 0.32, { lp: 5000, wet: 0.6 }); }); },
    lungeSoul: function (t) { hiss(t, 0.16, 0.34, 'bandpass', 1600, 6200, { q: 1.6, wet: 0.5 }); tone(t, 'triangle', 1400, 500, 0.18, 0.12, { wet: 0.6 }); metal(t + 0.05, 1568, 0.7, 0.08, [1, 1.5, 2.6], 0.8); },
    field: function (t) { metal(t, 196, 2.8, 0.22, [1, 1.5, 2, 3], 0.9); tone(t, 'sine', 98, 98, 1.1, 0.3, { a: 0.05, wet: 0.5 }); },
    answer: function (t) { thunder(t, 0.7); taiko(t, 1.3, null, 0.7); metal(t, 293.7, 2, 0.26, [1, 1.5, 2, 2.67], 0.8); },
    eye: function (t) { taiko(t, 1.3, null, 0.55); taiko(t + 0.2, 1.1, null, 0.55); [73.4, 77.8, 110].forEach(function (f) { tone(t, 'sawtooth', f, f * 0.94, 1.1, 0.09, { a: 0.2, lp: 700, wet: 0.6 }); }); },
    snip: function (t) { metal(t, 2100, 0.2, 0.2, [1, 1.37, 1.9], 0.2); metal(t + 0.07, 2500, 0.16, 0.2, [1, 1.37, 1.9], 0.2); pluck(t + 0.08, 98, 0.5, { slide: 0.8 }); },
    gift: function (t, r) { [0, 5, 7, 9, 12].forEach(function (d, i) { pluck(t + 0.1 + i * 0.09, deg(d + (r || 0)), 0.42, { vib: i === 4 }); }); metal(t + 0.1, 440, 3, 0.14, null, 0.9); },
    ascend: function (t) { [146.8, 220, 293.7, 370, 440, 587.3].forEach(function (f, i) { tone(t + 0.4 + i * 0.25, 'sawtooth', f * (1 + (i % 2 ? 0.003 : -0.003)), f * 1.002, 4.4 - i * 0.2, 0.07, { a: 1.6, lp: 2400, wet: 0.9 }); }); [0, 3, 5, 7, 10, 12, 15, 17].forEach(function (d, i) { pluck(t + 1.1 + i * 0.22, deg(d), 0.44, { wet: 0.8, vib: i === 7 }); }); metal(t + 2.9, 293.7, 6, 0.3, [1, 1.5, 2, 2.67, 3, 4], 0.9); },
    lock: function (t) { metal(t, 1480, 0.22, 0.13, [1, 1.5, 2.7], 0.4); tone(t, 'sine', 240, 120, 0.12, 0.22); },
    warn: function (t, a) { var n = Math.max(1, Math.round(a.sec * 6)), v = a.safe ? 0.07 : 0.17, i; for (i = 0; i < n; i++) { tone(t + i / 6, 'square', 1245, 1245, 0.07, v, { lp: 3400 }); tone(t + i / 6, 'sawtooth', 622, 610, 0.07, v * 0.8, { lp: 2400 }); } },
    lead: function (t) { hiss(t, 0.09, 0.5, 'highpass', 5200, 2600, { a: 0.001, drive: 3 }); tone(t, 'sawtooth', 1900, 2600, 0.09, 0.07, { lp: 5200 }); },
    miss: function (t) { thunder(t + 0.12, 0.3); pluck(t + 0.2, deg(5), 0.22, { wet: 0.8 }); },
    ready: function (t) { tone(t, 'sine', 1320, 1330, 0.05, 0.035); },
    mark: function (t, n) { if (t < lastMark + 0.022) return; lastMark = t; var f = deg(6 + Math.min(14, n || 0)); tone(t, 'triangle', f * 2, f * 2, 0.05, 0.07); hiss(t, 0.016, 0.07, 'highpass', 5000, 7000); },
    ring: function (t, n) { metal(t, 293.7, 1.5, 0.2, [1, 2, 3.01, 4.2], 0.6); pluck(t, deg(0), 0.5, { lp: 1800 }); pluck(t + 0.03, deg(5), 0.45); if (n > 5) pluck(t + 0.07, deg(8), 0.4); hiss(t, 0.3, 0.2, 'bandpass', 900, 5200, { a: 0.12, q: 1.2 }); },
    corner: function (t, n) { var f = deg(9 + Math.min(6, n || 0)); tone(t, 'square', f * 2, f * 2, 0.05, 0.05, { lp: 5200 }); hiss(t, 0.05, 0.14, 'bandpass', 3400, 5200, { q: 2 }); },
    /* your line has just become something */
    form: function (t, k) { var d = { ring: [5, 7], fork: [7, 9], lance: [5, 10], eight: [2, 5, 9] }[k]; d.forEach(function (q, i) { pluck(t + i * 0.035, deg(q), 0.36, { lp: 4200, wet: 0.5 }); }); },
    /* and it's the very thing that captain is afraid of */
    met: function (t, k) { var f = { ring: 1174.7, fork: 1318.5, lance: 1568, eight: 1760 }[k]; metal(t, f, 0.9, 0.16, [1, 2.01, 3.02], 0.7); tone(t, 'sine', f * 1.5, f * 1.5, 0.22, 0.09, { wet: 0.6 }); },
    block: function (t) { metal(t, 220, 0.25, 0.22, [1, 1.52, 2.4, 3.7], 0.2); tone(t, 'square', 150, 110, 0.09, 0.12, { lp: 900 }); },
    /* a sign going up: the captain's own gong, struck once and for all */
    burn: function (t, k) { var at = t + 0.01; taiko(at, 1.2, null, 0.8); metal(at, { ring: 196, fork: 220, lance: 261.6, eight: 146.8 }[k], 3.4, 0.36, [1, 1.5, 2, 2.67, 3.4, 4.2], 0.9); hiss(at, 0.7, 0.4, 'bandpass', 700, 4200, { a: 0.03, q: 0.8, drive: 2, wet: 0.5 }); [5, 7, 9, 10, 12].forEach(function (d, i) { pluck(at + 0.03 + i * 0.03, deg(d), 0.38, { lp: 4200 }); }); if (k === 'eight') { tone(at, 'sine', 90, 24, 1.5, 1, { glide: 0.7 }); hiss(at, 1.1, 0.9, 'lowpass', 2400, 90, { drive: 2.6, wet: 0.5 }); } },
    many: function (t, n) { for (var i = 0; i < n * 2; i++) pluck(t + 0.05 + i * 0.045, deg(7 + i * 2), 0.42, { lp: 5000, wet: 0.7 }); metal(t + 0.05, 880, 1.6, 0.10, [1, 1.5, 2], 0.8); },
    learn: function (t) { [0, 5, 7, 9, 12, 14].forEach(function (d, i) { pluck(t + 0.12 + i * 0.07, deg(d), 0.42, { vib: i === 5 }); }); metal(t + 0.12, 587.3, 2.6, 0.12, null, 0.9); },
    /* a captain walks on: two dry strokes and a horn */
    chief: function (t, k) { taiko(t, 0.9, null, 1.3); taiko(t + 0.16, 1.1, null, 0.9); [146.8, 148.1, 220].forEach(function (f, i) { tone(t + 0.16, 'sawtooth', f * 0.94, f, 0.8, 0.075, { a: 0.09, lp: 900, wet: 0.6, glide: 0.14 }); }); metal(t + 0.02, 520, 0.5, 0.08, [1, 1.7, 2.6]); },
    call: function (t) { taiko(t, 0.45, null, 1.6); taiko(t + 0.09, 0.4, null, 1.6); },
    sword: function (t, i) { var f = 1180 + ((i * 7) % 5) * 172; tone(t, 'triangle', f, f * 0.995, 0.16, 0.055, { wet: 0.4 }); hiss(t, 0.02, 0.10, 'highpass', 4600, 6000); },
    /* k: how much it matters (0..1) */
    strike: function (t, a) { var k = a.dodged ? 0.55 + 0.45 * Math.min(1, a.n / 14) : 0.95; run = 0; thunder(t, k); taiko(t, 0.9 + k * 0.4); taiko(t, 0.7, null, 0.62); if (a.perfect) { metal(t, 1174.7, 1.3, 0.13, [1, 1.5, 2.51, 3.3], 0.8); metal(t + 0.01, 2349, 0.8, 0.05, [1, 1.34], 0.9); } if (!a.dodged) { tone(t + 0.05, 'sawtooth', 90, 38, 0.5, 0.4, { lp: 420 }); pluck(t, 77.8, 0.7, { slide: 1.12 }); } },
    /* a run up the zither, one string for every ghost */
    kill: function (t, a) { var at = Math.max(t, lastKill + 0.019); if (at > t + 0.3) return; lastKill = at; var d = 5 + (run < 15 ? run : 15 + (run % 3)); run++; pluck(at, deg(d), 0.42, { lp: 4200, wet: 0.5 }); hiss(at, 0.045, 0.30, 'bandpass', 1900 + run * 90, 900, { q: 0.8, drive: 2.4 }); tone(at, 'sine', 190, 62, 0.09, 0.34); if (a && a.big) { taiko(at, 1); hiss(at, 0.3, 0.5, 'lowpass', 1400, 160, { drive: 2 }); } },
    hit: function (t) { metal(t, 180, 0.4, 0.2, [1, 1.41, 2.3]); tone(t, 'sine', 160, 70, 0.12, 0.4); },
    ram: function (t) { hiss(t, 0.05, 0.4, 'bandpass', 2600, 1200, { drive: 2 }); tone(t, 'square', 320, 120, 0.06, 0.1, { lp: 1800 }); },
    tally: function (t, n) { if (n < 4) return; [0, 2, 4].forEach(function (d, i) { if (i < 1 + n / 7) pluck(t + i * 0.012, deg(10 + d), 0.4, { vib: 1, lp: 3800 }); }); if (n >= 14) { metal(t, 587.3, 2.4, 0.13, null, 0.9); taiko(t, 0.9); } if (n >= 25) metal(t + 0.05, 146.8, 3.6, 0.4, [1, 1.5, 2, 2.7, 3.4], 0.9); },
    year: function (t) { if (t < lastYear + 0.034) return; yearN = t < lastYear + 0.4 ? yearN + 1 : 0; lastYear = t; var f = deg(12 + (yearN % 9)); tone(t, 'sine', f, f, 0.1, 0.05, { wet: 0.4 }); },
    hurt: function (t) { tone(t, 'sine', 150, 44, 0.4, 0.95); hiss(t, 0.2, 0.55, 'lowpass', 1200, 200, { drive: 2 }); pluck(t, 82.4, 0.6, { slide: 1.2 }); },
    ward: function (t) { metal(t, 440, 1.6, 0.22); taiko(t, 0.7); },
    aim: function (t) { tone(t, 'sawtooth', 240, 420, 0.4, 0.05, { a: 0.3, lp: 1600 }); }, lunge: function (t) { hiss(t, 0.24, 0.34, 'bandpass', 700, 3000, { a: 0.05 }); },
    spit: function (t) { hiss(t, 0.16, 0.2, 'bandpass', 500, 1600, { a: 0.03 }); tone(t, 'sine', 300, 180, 0.1, 0.12); }, fizzle: function (t) { hiss(t, 0.14, 0.24, 'highpass', 2400, 6000); },
    col: function (t) { thunder(t, 0.38); taiko(t, 0.6); }, cast: function (t) { taiko(t, 1.1, null, 0.8); metal(t, 98, 1.5, 0.3, [1, 1.5, 2.1, 2.9]); },
    level: function (t) { [5, 7, 9, 12].forEach(function (d, i) { pluck(t + i * 0.05, deg(d), 0.4); }); metal(t + 0.1, 880, 1.2, 0.07); },
    pick: function (t) { tone(t, 'sine', 118, 44, 0.24, 0.9); hiss(t, 0.09, 0.4, 'lowpass', 700, 200); [5, 9, 12].forEach(function (d, i) { pluck(t + 0.05 + i * 0.05, deg(d), 0.4); }); },
    gate: function (t) { metal(t, 130.8, 5, 0.42, [1, 1.5, 2, 2.67, 3, 4], 0.8); [0, 3, 5, 8].forEach(function (d, i) { pluck(t + 0.1 + i * 0.1, deg(d), 0.45); }); },
    trib: function (t) { hiss(t, 3, 0.55, 'bandpass', 180, 900, { a: 1.7, q: 0.6, wet: 0.5 }); tone(t, 'sine', 36, 44, 3.2, 0.7, { a: 1.2 }); thunder(t, 0.8); [0.5, 1.2, 1.75, 2.1, 2.4].forEach(function (d, i) { taiko(t + d, 0.8 + i * 0.1, null, 0.8); }); },
    rise: function (t) { metal(t, 130.8, 6, 0.45, [1, 1.5, 2, 2.67, 3, 4], 0.8); [0, 2, 3, 4, 5, 7, 8, 10, 12, 15].forEach(function (d, i) { pluck(t + 0.1 + i * 0.1, deg(d), 0.46); }); [146.8, 220, 293.7, 370, 440].forEach(function (f, i) { tone(t + 0.3, 'sawtooth', f * (1 + (i % 2 ? 0.003 : -0.003)), f, 3, 0.06, { a: 1.3, lp: 1500, wet: 0.8 }); }); },
    borrow: function (t) { taiko(t, 1.3, null, 0.6); hiss(t, 0.5, 0.5, 'lowpass', 900, 100, { drive: 2 }); [5, 7, 9].forEach(function (d, i) { pluck(t + 0.2 + i * 0.09, deg(d), 0.36); }); tone(t + 0.12, 'sine', 73.4, 69.3, 2.6, 0.5, { a: 0.4, wet: 0.7 }); tone(t + 0.12, 'sine', 77.8, 73.4, 2.6, 0.3, { a: 0.6, wet: 0.7 }); },
    last: function (t) { metal(t, 65.4, 5, 0.55, [1, 1.47, 2.09, 2.56, 3.39], 0.9); tone(t, 'sine', 5200, 5100, 2.6, 0.03, { a: 0.05 }); },
    end: function (t) { [12, 10, 7, 5, 7, 3, 0].forEach(function (d, i) { pluck(t + 0.4 + i * 0.52 + (i > 5 ? 0.3 : 0), deg(d), 0.40, { wet: 0.8, vib: i > 4 }); }); metal(t + 4.1, 146.8, 6, 0.26, [1, 1.5, 2, 3], 0.9); },
    dead: function (t) { metal(t, 65.4, 6, 0.6, [1, 1.47, 2.09, 2.56, 3.39], 0.9); pluck(t + 0.5, 73.4, 0.6, { vib: 1 }); pluck(t + 1.3, 65.4, 0.5, { vib: 1 }); },
    birth: function (t) { [0, 5, 7, 10, 12].forEach(function (d, i) { pluck(t + i * 0.14, deg(d), 0.42, { vib: i === 4 }); }); hiss(t, 1.4, 0.1, 'bandpass', 700, 2600, { a: 0.7, wet: 0.6 }); },
    soft: function (t) { pluck(t, deg(5), 0.3, { wet: 0.7 }); }
  };
  A.play = function (n, a) { if (!ac || !A.on || ac.state !== 'running' || !FX[n]) return; try { FX[n](ac.currentTime + 0.002, a); } catch (e) { /* a missing sound must never stop the game */ } };

  /* ---------------------------- music in play ----------------------- *
   * Steps are sixteenths of the game's own beat. Everything is placed by
   * how far away the next bolt is, so the bar always leans into it. Each
   * dodge in a row lets another instrument in.
   */
  var step = null, bar = 0, ROOTS = [0, 0, -2, 0, 0, 1, -1, 0], RIFF = [[0, 0, 2, 0, 3, 0, 2, -1], [5, 4, 3, 4, 2, 0, 2, 3], [0, 2, 3, 5, 3, 2, 0, 2], [5, 5, 7, 5, 4, 3, 4, 2]], TUNE = [[10, null, 9, 8, 7, null, 8, null], [7, null, 8, 9, 10, null, 12, null], [12, 11, 10, null, 9, 8, 7, null], [5, 7, 8, null, 7, null, 5, null]];
  A.follow = function (beat, rate, o) {
    P = MODES[o.dark ? 4 : o.world || 0]; if (!ac || ac.state !== 'running') return; var now = ac.currentTime, s = Math.ceil(beat * 4 - 1e-6); if (step === null || Math.abs(step - s) > 6) step = s;
    tone0.frequency.setTargetAtTime(o.focus > 0.1 ? 700 : 16000, now, 0.05);
    while (step / 4 < beat + 0.10 * rate) { if (step >= s) play16(step, now + Math.max(0, (step / 4 - beat) / Math.max(0.2, rate)), o); step++; }
  };
  A.unfollow = function () { step = null; P = MODES[0]; if (ac) tone0.frequency.setTargetAtTime(16000, ac.currentTime, 0.1); };
  function play16(n, t, o) {
    var left = o.at === null ? 99 : Math.round(o.at * 4) - n, L = o.level, i8 = ((n % 32) + 32) % 32, st = o.storm;
    if (i8 % 16 === 0) bar++; var root = ROOTS[bar % 8];
    if (left > 0 && left <= 12 && left % 4 === 0) tock(t, left === 4 ? 940 : left === 8 ? 740 : 620, left === 4 ? 0.42 : 0.26, mus); // the count
    if (left > 0 && left < 4) { tock(t, 980 + (4 - left) * 90, 0.10 + (4 - left) * 0.07, mus); if (st) taiko(t, 0.3 + (4 - left) * 0.12, mus); }
    if (left === 6) hiss(t, 0.62, 0.16 + (st ? 0.1 : 0), 'bandpass', 500, 6400, { a: 0.55, q: 1.1, bus: mus });
    var p = ((left % 16) + 16) % 16; // place in the bar, counting down
    if (p === 10 || (p === 6 && L > 0) || (p === 3 && L > 2)) taiko(t, p === 10 ? 0.62 : 0.4, mus); if (st && (p === 13 || p === 8 || p === 5)) taiko(t, 0.5, mus, 0.75);
    if (L > 1 && n % 2 === 0) hiss(t, 0.035, n % 4 === 2 ? 0.13 : 0.06, 'highpass', 6200, 8200, { bus: mus }); if (L > 6 && n % 2) hiss(t, 0.02, 0.05, 'highpass', 7600, 9000, { bus: mus });
    if (p === 0 || p === 8 || (L > 3 && (p === 11 || p === 5))) pluck(t, deg(root, 73.42), p === 0 ? 0.62 : 0.42, { bus: mus, lp: 720, wet: 0.2 });
    if (L > 3 && n % 2 === 0) { var r = RIFF[(bar >> 1) % 4][(i8 % 16) / 2]; pluck(t, deg(r + root + 5), 0.20 + (n % 8 === 0 ? 0.08 : 0), { bus: mus, lp: 2300, wet: 0.25 }); }
    if (L > 7 && n % 4 === 0) { var q = TUNE[(bar >> 1) % 4][i8 / 4]; if (q !== null) { pluck(t, deg(q), 0.34, { bus: mus, lp: 3600, wet: 0.55, vib: i8 === 0 }); if (L > 11) { pluck(t + 0.055, deg(q), 0.16, { bus: mus, lp: 3600 }); pluck(t + 0.11, deg(q), 0.12, { bus: mus, lp: 3600 }); } } }
    if (st && i8 === 0) { tone(t, 'sawtooth', 73.4, 73.4, 1.6, 0.10, { a: 0.4, lp: 420, wet: 0.4, bus: mus }); tone(t, 'sawtooth', 77.8, 77.8, 1.6, 0.06, { a: 0.6, lp: 420, wet: 0.4, bus: mus }); }
    var w = o.world || 0; // each world brings an instrument of its own
    if (w === 1 && L > 2 && (p === 12 || p === 6)) metal(t, deg([10, 12, 9, 14][bar % 4]) * 2, 1.3, 0.045, [1, 2.76, 5.4], 0.9);
    if (w === 2 && i8 % 16 === 0) [0, 2, 4].forEach(function (d) { var f = deg(d + root, 146.83); tone(t, 'sawtooth', f, f * 1.002, 1.7, 0.028, { a: 0.5, lp: 1500, wet: 0.8, bus: mus }); });
    if (w === 3) { if (p === 14 || p === 4) taiko(t, 0.62, mus, 0.5); if (i8 % 16 === 0) [0, 3].forEach(function (d) { var f = deg(d + root, 73.42); tone(t, 'sawtooth', f, f, 1.2, 0.07, { a: 0.06, lp: 760, wet: 0.6, bus: mus }); }); if (L > 9 && i8 === 16) metal(t, 146.8, 2.4, 0.10, [1, 1.5, 2, 2.7], 0.9); }
    if (o.dark) { if (i8 % 16 === 0) { tone(t, 'sawtooth', 73.4, 69.3, 1.5, 0.085, { a: 0.3, lp: 520, wet: 0.5, bus: mus }); } if (n % 8 === 6) hiss(t, 0.16, 0.10, 'bandpass', 900, 260, { a: 0.08, q: 2, bus: mus }); }
    if (o.low && n % 4 === 0) { tone(t, 'sine', 66, 40, 0.16, 0.5); tone(t + 0.16, 'sine', 58, 36, 0.18, 0.36); }
  }

  /* -------------------------- music between lives ------------------- */
  var PH = { // [degree, beats]; null = rest
    a: [[0, 2], [2, 1], [3, 1], [4, 3], [null, 2]], b: [[4, 1], [5, 1], [4, 1], [3, 1], [2, 3], [null, 1]], c: [[2, 1], [3, 0.5], [2, 0.5], [1, 2], [0, 3], [null, 2]],
    d: [[5, 2], [7, 1], [5, 1], [4, 2], [3, 3], [null, 1]], e: [[3, 1], [4, 1], [5, 3], [null, 1], [4, 0.5], [3, 0.5], [2, 2], [null, 1]], f: [[7, 1.5], [6, 0.5], [5, 2], [3, 1], [2, 1], [0, 3], [null, 3]], g: [[0, 1], [5, 3], [null, 2], [3, 1], [4, 3], [null, 2]]
  };
  var NEXT = { a: 'bbce', b: 'cda', c: 'aeg', d: 'fb', e: 'dfb', f: 'agc', g: 'ebd' };
  /** Slow zither for the title and between lives; null hands over to the beat. */
  A.calm = function (on) { on = on || null; if (calm === on) return; calm = on; phrase = null; if (ac) { stopDrone(); nextT = ac.currentTime + 0.5; if (on) startCalm(); } };
  function startCalm() { if (!timer) { nextT = Math.max(nextT, ac.currentTime + 0.3); timer = setInterval(sched, 120); } if (!drone) startDrone(); }
  function stopDrone() { if (!drone) return; var d = drone; drone = null; d.g.gain.cancelScheduledValues(ac.currentTime); d.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.5); d.s.forEach(function (s) { s.stop(ac.currentTime + 3); }); }
  function startDrone() { if (!calm) return; var g = ac.createGain(), f = ac.createBiquadFilter(); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setTargetAtTime(0.05, ac.currentTime, 1.8); f.type = 'lowpass'; f.frequency.value = 420; f.connect(g); g.connect(mus); var w = ac.createGain(); w.gain.value = 0.5; g.connect(w); w.connect(verb); drone = { g: g, s: [1, 1.003, 1.5, 2].map(function (k) { var s = ac.createOscillator(); s.type = 'triangle'; s.frequency.value = 73.42 * k; s.connect(f); s.start(); return s; }) }; }
  function sched() {
    if (!ac || !calm || ac.state !== 'running') return; var spb = 60 / 52; if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.1; // tab was asleep
    while (nextT < ac.currentTime + 0.4) {
      if (!phrase) { var k = A.last && NEXT[A.last] ? NEXT[A.last].charAt(Math.floor(Math.random() * NEXT[A.last].length)) : 'a'; A.last = k; phrase = PH[k].slice(); pluck(nextT, Math.random() < 0.75 ? 73.42 : 110, 0.42, { bus: mus, lp: 900 }); }
      var q = phrase.shift(); if (!phrase.length) phrase = null;
      if (q[0] !== null) { var f = deg(q[0]), long = q[1] >= 2; pluck(nextT + Math.random() * 0.03, f, 0.3 + Math.random() * 0.1, { bus: mus, vib: long && Math.random() < 0.6, slide: long && Math.random() < 0.35 ? 0.891 : 0, lp: 2100, wet: 0.6 }); if (long && Math.random() < 0.22) pluck(nextT + 0.02, f / 2, 0.2, { bus: mus }); }
      nextT += q[1] * spb;
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
