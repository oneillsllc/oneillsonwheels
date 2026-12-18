/* O'Neills Onyx: sound and music. Sound effects are synthesized live with WebAudio; the music plays small CC0 instrument samples (lazy-loaded) with a synth fallback.
   Two buses (music, effects) under a master gain. Nothing plays until the first tap or key press. */
(function () {
  const KEY = "onyx-audio";
  const A = (window.OnyxAudio = { on: true, unlocked: false, track: null });
  let st = { music: 0.45, sfx: 0.8, mute: false };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") st = Object.assign(st, s); } catch (e) {}
  const clamp = (v) => Math.max(0, Math.min(1, +v || 0));
  st.music = clamp(st.music); st.sfx = clamp(st.sfx); st.mute = !!st.mute;
  A.on = !st.mute;
  let ctx = null, master = null, sfxBus = null, musBus = null, musIn = null, noiseBuf = null, meter = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const curve = (v) => v * v; // slider feels even to the ear
  function applyVols() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(st.mute ? 0 : 1, t, 0.05);
    sfxBus.gain.setTargetAtTime(curve(st.sfx) * 0.9, t, 0.05);
    musBus.gain.setTargetAtTime(curve(st.music) * 2.8, t, 0.08);
  }
  // ---------- 5.3.1 mobile smoothness ----------
  let MOBILE = false;
  function isMobile() {
    try {
      const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
      const small = Math.min(screen.width || 9999, screen.height || 9999) <= 900;
      return !!(coarse && small) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "");
    } catch (e) { return false; }
  }
  // Live voices (sources started but not yet ended). Finished nodes disconnect themselves so the audio graph never
  // carries dead voices, and on phones a burst of combat sounds can't pile up past a safe polyphony cap.
  let liveSfx = 0, liveMus = 0, inSfx = false;
  const SFX_CAP = 28;
  function hookVoices(c) {
    for (const m of ["createOscillator", "createBufferSource"]) {
      const orig = c[m].bind(c);
      c[m] = function () {
        const n = orig(), st = n.start.bind(n);
        let counted = false;
        n.start = function (...a) {
          if (!counted) {
            counted = true; n.__sfx = inSfx;
            if (inSfx) liveSfx++; else liveMus++;
            n.addEventListener("ended", () => {
              if (n.__sfx) liveSfx = Math.max(0, liveSfx - 1); else liveMus = Math.max(0, liveMus - 1);
              try { n.disconnect(); } catch (e) {}
            });
          }
          return st(...a);
        };
        return n;
      };
    }
  }
  A.voices = () => ({ sfx: liveSfx, music: liveMus, mobile: MOBILE, cap: SFX_CAP });

  function ensure() {
    if (!A.unlocked) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      // 5.3.1: "playback" asks for a comfortably large output buffer. The old "interactive" hint asked for the
      // smallest buffer the device allows, which crackles and chops on phones whenever a frame or the GPU runs long.
      try { ctx = new AC({ latencyHint: "playback" }); } catch (e) { ctx = new AC(); }
      MOBILE = isMobile();
      hookVoices(ctx);
      master = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 3;
      master.connect(comp);
      // 5.3.1: a soft brick-wall limiter after the gentle compressor, so loud battle bursts (crits, guns, drums) never clip or crackle
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
      comp.connect(lim); lim.connect(ctx.destination);
      meter = ctx.createAnalyser(); meter.fftSize = 2048; lim.connect(meter);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.connect(master);
      musIn = musicChain(ctx, musBus);
      const len = ctx.sampleRate * 1.5; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      applyVols();
    }
    if (ctx.state === "suspended" && !document.hidden) ctx.resume();
    return ctx;
  }
  function unlock() {
    if (A.unlocked) return;
    A.unlocked = true;
    ensure();
    // 5.4.1: defer 925KB sample bank fetch slightly so the first tap never competes with board/UI transition,
    // and skip downloading audio banks while muted until sound is turned on.
    if (!st.mute) setTimeout(() => { if (!st.mute) A.loadSamples(); }, 600);
    if (A.track) startTrack(A.track);
    ["pointerdown", "keydown", "touchend"].forEach((e) => window.removeEventListener(e, unlock, true));
  }
  ["pointerdown", "keydown", "touchend"].forEach((e) => window.addEventListener(e, unlock, true));
  A.unlock = unlock;
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

  // ---------- settings ----------
  A.settings = () => Object.assign({}, st);
  A.setMusic = (v) => { st.music = clamp(v); save(); applyVols(); };
  A.setSfx = (v) => { st.sfx = clamp(v); save(); applyVols(); };
  A.setMute = (m) => { st.mute = !!m; A.on = !st.mute; save(); applyVols(); };
  A.setOn = (v) => A.setMute(!v); // older callers

  // ---------- voices ----------
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function env(g, t, a, peak, dec, sus, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    if (sus != null) { g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0002), t + a + dec); g.gain.setValueAtTime(Math.max(sus, 0.0002), end); g.gain.exponentialRampToValueAtTime(0.0001, end + rel); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function osc(type, f, t, stop, out, detune) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune;
    o.connect(out); o.start(t); o.stop(stop); return o;
  }
  function tone(bus, f, t, dur, type, vol, glideTo) {
    const g = ctx.createGain(); g.connect(bus);
    const o = osc(type || "sine", f, t, t + dur + 0.05, g);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    env(g, t, 0.01, vol || 0.2, dur);
  }
  function noise(bus, t, dur, vol, ftype, freq, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = ftype || "bandpass"; f.frequency.value = freq || 2000; f.Q.value = q || 1;
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(bus);
    env(g, t, 0.004, vol || 0.3, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // lute / harp: bright attack that darkens quickly
  function pluck(bus, m, t, dur, vol, bright) {
    const f = hz(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.Q.value = 2;
    lp.frequency.setValueAtTime(bright || 3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + Math.min(0.5, dur));
    lp.connect(g); g.connect(bus);
    const end = t + dur + 0.1;
    osc("triangle", f, t, end, lp); osc("sawtooth", f, t, end, lp, 4);
    env(g, t, 0.004, vol, dur);
  }
  // recorder / flute with a gentle vibrato
  function flute(bus, m, t, dur, vol) {
    const f = hz(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
    lp.connect(g); g.connect(bus);
    const end = t + dur + 0.2, o = osc("sine", f, t, end, lp); osc("triangle", f * 2, t, end, lp).detune.value = 3;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = f * 0.006;
    lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.12); lfo.stop(end);
    env(g, t, 0.06, vol, 0.12, vol * 0.7, 0.12, t + Math.max(0.1, dur - 0.1));
  }
  // brass-ish horn
  function horn(bus, m, t, dur, vol) {
    const f = hz(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.12); lp.frequency.linearRampToValueAtTime(900, t + dur);
    lp.connect(g); g.connect(bus);
    const end = t + dur + 0.25; osc("sawtooth", f, t, end, lp); osc("sawtooth", f, t, end, lp, -6);
    env(g, t, 0.07, vol, 0.15, vol * 0.75, 0.2, t + Math.max(0.1, dur - 0.08));
  }
  function bassNote(bus, m, t, dur, vol) {
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600; lp.connect(g); g.connect(bus);
    osc("triangle", hz(m), t, t + dur + 0.1, lp); osc("sine", hz(m - 12), t, t + dur + 0.1, lp);
    env(g, t, 0.01, vol, dur);
  }
  function bell(bus, m, t, dur, vol) {
    const f = hz(m);
    [[1, 1], [2.76, 0.4], [5.4, 0.18]].forEach(([r, v]) => { const g = ctx.createGain(); g.connect(bus); osc("sine", f * r, t, t + dur + 0.1, g); env(g, t, 0.005, vol * v, dur / r); });
  }
  function pad(bus, ms, t, dur, vol, type) {
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.connect(g); g.connect(bus);
    ms.forEach((m) => { osc(type || "sawtooth", hz(m), t, t + dur + 0.6, lp, 7); osc(type || "sawtooth", hz(m), t, t + dur + 0.6, lp, -7); });
    env(g, t, Math.min(0.8, dur / 3), vol, 0.3, vol * 0.8, 0.5, t + dur);
  }
  function drumLow(bus, t, vol) { tone(bus, 120, t, 0.28, "sine", vol, 48); noise(bus, t, 0.08, vol * 0.35, "lowpass", 400, 0.7); }
  function drumHi(bus, t, vol) { noise(bus, t, 0.06, vol, "bandpass", 1800, 1.4); }
  function jingle(bus, t, vol) { noise(bus, t, 0.12, vol, "highpass", 6500, 0.8); noise(bus, t + 0.03, 0.08, vol * 0.6, "highpass", 8000, 0.8); }
  function stomp(bus, t, vol) { tone(bus, 70, t, 0.4, "sine", vol, 35); noise(bus, t, 0.15, vol * 0.4, "lowpass", 250, 0.6); }

  // ---------- sound effects ----------
  const B = () => sfxBus;
  const S = {
    // battle-scene effects
    swing(t) { noise(B(), t, 0.14, 0.22, "bandpass", 900, 0.9); noise(B(), t + 0.05, 0.12, 0.16, "bandpass", 2400, 1.1); },
    arrow(t) { pluck(B(), 45, t, 0.12, 0.13, 2400); noise(B(), t + 0.005, 0.04, 0.2, "bandpass", 3000, 1.4); noise(B(), t + 0.03, 0.24, 0.14, "bandpass", 1700, 0.6); noise(B(), t + 0.2, 0.05, 0.2, "bandpass", 850, 1.6); tone(B(), 190, t + 0.2, 0.07, "triangle", 0.08, 120); },
    spell(t) { tone(B(), 523, t, 0.4, "sine", 0.06, 1046); tone(B(), 784, t + 0.06, 0.38, "triangle", 0.035, 1568); noise(B(), t, 0.4, 0.06, "highpass", 6000, 0.8); },
    gun(t) { noise(B(), t, 0.012, 0.9, "highpass", 3200, 0.6); noise(B(), t, 0.06, 0.6, "bandpass", 1600, 0.7); noise(B(), t + 0.008, 0.3, 0.55, "lowpass", 650, 0.8); tone(B(), 170, t, 0.14, "sine", 0.42, 45); tone(B(), 62, t, 0.26, "sine", 0.3, 30); noise(B(), t + 0.07, 0.5, 0.1, "bandpass", 520, 0.5); noise(B(), t + 0.16, 0.22, 0.05, "highpass", 4500, 0.6); },
    acid(t) { noise(B(), t, 0.22, 0.18, "bandpass", 1200, 4); tone(B(), 260, t, 0.25, "sine", 0.06, 90); noise(B(), t + 0.12, 0.3, 0.1, "highpass", 3000, 0.6); },
    zap(t) { for (let i = 0; i < 5; i++) noise(B(), t + i * 0.03, 0.03, 0.25, "highpass", 3500 + i * 400, 2); tone(B(), 1200, t, 0.18, "square", 0.03, 300); },
    boom(t) { tone(B(), 95, t, 0.5, "sine", 0.32, 38); noise(B(), t, 0.25, 0.22, "lowpass", 380, 0.7); },
    click(t) { tone(B(), 880, t, 0.045, "triangle", 0.07); noise(B(), t, 0.02, 0.05, "highpass", 4000); },
    select(t) { pluck(B(), 76, t, 0.18, 0.12); pluck(B(), 83, t + 0.05, 0.2, 0.08); },
    dice(t) { for (let i = 0; i < 7; i++) { const tt = t + i * 0.08 + Math.random() * 0.03, v = 0.32 - i * 0.03; noise(B(), tt, 0.045, v, "bandpass", 2400 + Math.random() * 1800, 3.2); tone(B(), 900 + Math.random() * 500, tt, 0.035, "triangle", v * 0.25); } noise(B(), t + 0.6, 0.08, 0.3, "bandpass", 1500, 2); },
    land(t) { noise(B(), t, 0.08, 0.35, "bandpass", 1800, 2); tone(B(), 220, t, 0.12, "sine", 0.12); },
    hit(t) { noise(B(), t, 0.14, 0.5, "bandpass", 700, 0.8); tone(B(), 130, t, 0.18, "sine", 0.28, 55); noise(B(), t, 0.05, 0.24, "highpass", 3000); [[2360, 0.05], [3540, 0.035], [5230, 0.02]].forEach(([f, v]) => tone(B(), f, t + 0.003, 0.32, "sine", v, f * 0.995)); },
    parry(t) { noise(B(), t, 0.04, 0.42, "highpass", 3600, 1); [[1880, 0.085], [2790, 0.06], [3910, 0.045], [5230, 0.03]].forEach(([f, v], i) => tone(B(), f, t + i * 0.004, 0.55 - i * 0.08, "sine", v, f * 0.992)); noise(B(), t + 0.015, 0.2, 0.12, "bandpass", 5200, 4); tone(B(), 240, t, 0.08, "triangle", 0.08); },
    miss(t) { noise(B(), t, 0.26, 0.2, "bandpass", 2600, 0.5); tone(B(), 500, t, 0.2, "sine", 0.03, 300); },
    crit(t) { noise(B(), t, 0.16, 0.5, "bandpass", 900, 1); tone(B(), 100, t, 0.3, "sine", 0.3, 45); [76, 79, 83, 88].forEach((m, i) => pluck(B(), m, t + 0.06 + i * 0.06, 0.4, 0.11, 5000)); },
    coin(t) { [[2093, 0], [2794, 0.07], [2637, 0.15]].forEach(([f, d]) => { tone(B(), f, t + d, 0.22, "sine", 0.07); tone(B(), f * 2.76, t + d, 0.1, "sine", 0.02); }); noise(B(), t, 0.02, 0.08, "highpass", 6000); },
    build(t) { [0, 0.14, 0.28].forEach((w, i) => { noise(B(), t + w, 0.07, 0.36, "bandpass", 450, 2); tone(B(), 170 - i * 8, t + w, 0.1, "sine", 0.16, 90); noise(B(), t + w, 0.025, 0.12, "highpass", 2500); }); noise(B(), t + 0.4, 0.18, 0.12, "lowpass", 500); },
    train(t) { noise(B(), t, 0.06, 0.3, "bandpass", 600, 2); [67, 71, 74].forEach((m, i) => pluck(B(), m, t + 0.05 + i * 0.07, 0.35, 0.1)); },
    hire(t) { for (let i = 0; i < 4; i++) tone(B(), 1400 + Math.random() * 900, t + i * 0.05, 0.08, "square", 0.03); horn(B(), 55, t + 0.15, 0.35, 0.06); horn(B(), 62, t + 0.15, 0.35, 0.05); },
    befriend(t) { [62, 66, 69, 74].forEach((m, i) => flute(B(), m + 12, t + i * 0.1, 0.5 - i * 0.05, 0.06)); pad(B(), [50, 57], t, 0.9, 0.04, "triangle"); },
    level(t) { [72, 76, 79, 84].forEach((m, i) => pluck(B(), m, t + i * 0.08, 0.5, 0.12, 5000)); bell(B(), 96, t + 0.34, 1.2, 0.05); },
    heal(t) { [69, 73, 76].forEach((m, i) => flute(B(), m, t + i * 0.07, 0.5, 0.06)); },
    horn(t) { horn(B(), 50, t, 0.45, 0.08); horn(B(), 57, t + 0.28, 0.6, 0.08); },
    step(t) { noise(B(), t, 0.04, 0.1, "bandpass", 900, 1.5); },
    win(t) { const m = [62, 66, 69, 74, 78, 81]; m.forEach((n, i) => horn(B(), n, t + i * 0.12, 0.5, 0.07)); pad(B(), [62, 66, 69], t + 0.7, 1.6, 0.06); [0, 0.36, 0.72].forEach((w) => drumLow(B(), t + w, 0.4)); bell(B(), 98, t + 0.75, 2, 0.05); },
    lose(t) { [69, 67, 65, 62].forEach((n, i) => horn(B(), n - 12, t + i * 0.34, 0.6, 0.07)); pad(B(), [50, 53, 57], t + 1.3, 1.8, 0.05); stomp(B(), t + 1.3, 0.4); },
  };
  A.play = function (name) {
    if (!A.on || !S[name] || !ensure()) return;
    if (MOBILE && liveSfx >= SFX_CAP) { A.dropped = (A.dropped || 0) + 1; return; } // 5.3.1: drop overflow instead of crackling
    inSfx = true;
    try { S[name](ctx.currentTime + 0.01); } catch (e) {}
    inSfx = false;
  };
  A.sfxNames = Object.keys(S);


  // ---------- OT² 4.3 music: extra synthesized voices ----------
  // steel-string guitar / slide guitar (Karplus-Strong), cached per pitch
  const ksCache = {};
  function ksBuf(m, bright) {
    const key = m + ":" + (bright ? 1 : 0); if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, f = hz(m), N = Math.max(2, Math.round(sr / f)), secs = bright ? 2.4 : 3.2, len = Math.floor(sr * secs);
    const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(N);
    let s = (m * 7919 + 17) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    let lp = 0; const k = bright ? 0.9 : 0.55;
    for (let i = 0; i < N; i++) { lp += (rnd() - lp) * k; ring[i] = lp; }
    const decay = bright ? 0.9962 : 0.9975; let j = 0, prev = 0;
    for (let i = 0; i < len; i++) { const v = ring[j]; d[i] = v; const nx = ring[(j + 1) % N]; ring[j] = decay * 0.5 * (v + nx); prev = ring[j]; j = (j + 1) % N; }
    const fade = Math.floor(sr * 0.08); for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    return (ksCache[key] = b);
  }
  function guitar(dest, m, t, dur, vol, o) {
    o = o || {};
    const src = ctx.createBufferSource(); src.buffer = ksBuf(m, o.bright);
    const g = ctx.createGain(); let tail = g;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp || (o.bright ? 5200 : 3400); src.connect(f); f.connect(g);
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); tail = p; }
    tail.connect(dest);
    if (o.slide) {
      src.playbackRate.setValueAtTime(Math.pow(2, -(o.slide || 2) / 12), t);
      src.playbackRate.exponentialRampToValueAtTime(1, t + (o.slideT || 0.22));
    }
    const end = t + Math.max(0.08, dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setTargetAtTime(vol * 0.35, t + 0.05, 0.5);
    g.gain.setTargetAtTime(0.0001, end, 0.06);
    src.start(t); src.stop(end + 0.4);
  }
  function kick(dest, t, vol) { tone(dest, 150, t, 0.22, "sine", vol, 42); noise(dest, t, 0.02, vol * 0.3, "lowpass", 1200); }
  function heartbeat(dest, t, vol) { tone(dest, 62, t, 0.16, "sine", vol, 38); tone(dest, 55, t + 0.2, 0.2, "sine", vol * 0.7, 34); }
  function cricket(dest, t, vol, pan) {
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.045, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = 4400 + Math.random() * 300;
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(vol, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03);
      o.connect(g); let tail = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; } tail.connect(dest);
      o.start(tt); o.stop(tt + 0.04);
    }
  }
  function groan(dest, t, vol, pan) {
    const dur = 1.6 + Math.random() * 0.8, o = ctx.createOscillator(), o2 = ctx.createOscillator();
    o.type = "sawtooth"; o2.type = "sawtooth";
    const f0 = 78 + Math.random() * 22;
    for (const x of [o, o2]) { x.frequency.setValueAtTime(f0, t); x.frequency.linearRampToValueAtTime(f0 * 0.82, t + dur); }
    o2.detune.value = 14;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.5; lg.gain.value = 3; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.1);
    const fm = ctx.createBiquadFilter(); fm.type = "bandpass"; fm.frequency.value = 520; fm.Q.value = 2.2;
    const fm2 = ctx.createBiquadFilter(); fm2.type = "lowpass"; fm2.frequency.value = 1400;
    const g = ctx.createGain(); o.connect(fm); o2.connect(fm); fm.connect(fm2); fm2.connect(g);
    let tail = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; } tail.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.5); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function riserFx(dest, t, vol, secs) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.5; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + secs);
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + secs * 0.95); g.gain.linearRampToValueAtTime(0.0001, t + secs + 0.3);
    s.start(t); s.stop(t + secs + 0.35);
  }
  function windFx(dest, t, vol, secs) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; f.Q.value = 0.8;
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + secs * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + secs);
    s.start(t); s.stop(t + secs + 0.05);
  }

  // ---------- music ----------
  // Small CC0 instrument samples (VSCO 2 CE and VCSL, see audio/SAMPLES.md) play through the sequencer below, with a generated
  // hall reverb and a synthesized choir. If the sample banks fail to load every part falls back to the old synth voices.
  const VER = "u16";
  const BANK_URL = { A: "audio/bankA.mp3", B: "audio/bankB.mp3" };
  const BANK_IDX = {"A":[{"i":"flute","n":"C4","t":0.1,"d":2.522,"r":72.0,"l":[1.27,2.622]},{"i":"flute","n":"E4","t":2.742,"d":2.522,"r":76.0,"l":[3.912,5.264]},{"i":"flute","n":"A4","t":5.384,"d":2.522,"r":81.0,"l":[6.554,7.906]},{"i":"flute","n":"C5","t":8.026,"d":2.522,"r":84.0,"l":[9.196,10.548]},{"i":"flute","n":"E5","t":10.668,"d":2.522,"r":88.0,"l":[11.838,13.19]},{"i":"flute","n":"A5","t":13.31,"d":2.522,"r":93.0,"l":[14.48,15.832]},{"i":"fiddle","n":"G3","t":15.952,"d":2.522,"r":55.0,"l":[17.122,18.474]},{"i":"fiddle","n":"C4","t":18.594,"d":2.522,"r":60.0,"l":[19.764,21.116]},{"i":"fiddle","n":"E4","t":21.236,"d":2.522,"r":64.0,"l":[22.406,23.758]},{"i":"fiddle","n":"A4","t":23.878,"d":2.522,"r":69.0,"l":[25.048,26.4]},{"i":"fiddle","n":"C5","t":26.52,"d":2.522,"r":72.0,"l":[27.69,29.042]},{"i":"fiddle","n":"E5","t":29.162,"d":2.522,"r":76.0,"l":[30.332,31.684]},{"i":"harp","n":"C2","t":31.804,"d":2.2,"r":48.0,"l":null},{"i":"harp","n":"E2","t":34.124,"d":2.2,"r":52.0,"l":null},{"i":"harp","n":"G#2","t":36.444,"d":2.2,"r":56.0,"l":null},{"i":"harp","n":"C3","t":38.764,"d":2.2,"r":60.0,"l":null},{"i":"harp","n":"E3","t":41.084,"d":2.2,"r":64.0,"l":null},{"i":"harp","n":"G#3","t":43.404,"d":2.2,"r":68.0,"l":null},{"i":"harp","n":"C4","t":45.724,"d":2.2,"r":72.0,"l":null},{"i":"harp","n":"E4","t":48.044,"d":2.2,"r":76.0,"l":null},{"i":"harp","n":"G#4","t":50.364,"d":1.976,"r":80.0,"l":null},{"i":"harp","n":"C5","t":52.46,"d":2.078,"r":84.0,"l":null},{"i":"harp","n":"E5","t":54.658,"d":1.615,"r":88.0,"l":null},{"i":"vlns","n":"D3","t":56.393,"d":2.716,"r":62.0,"l":[57.653,59.109]},{"i":"vlns","n":"A3","t":59.229,"d":2.716,"r":69.0,"l":[60.489,61.945]},{"i":"vlns","n":"C4","t":62.065,"d":2.716,"r":72.0,"l":[63.325,64.781]},{"i":"vlns","n":"E4","t":64.901,"d":2.716,"r":76.0,"l":[66.161,67.617]},{"i":"vlns","n":"G4","t":67.737,"d":2.716,"r":79.0,"l":[68.997,70.453]},{"i":"vlns","n":"B4","t":70.573,"d":2.716,"r":83.0,"l":[71.833,73.289]}],"B":[{"i":"cellos","n":"G1","t":0.1,"d":2.716,"r":43.0,"l":[1.36,2.816]},{"i":"cellos","n":"B1","t":2.936,"d":2.716,"r":47.0,"l":[4.196,5.652]},{"i":"cellos","n":"D2","t":5.772,"d":2.716,"r":50.0,"l":[7.032,8.488]},{"i":"cellos","n":"F2","t":8.608,"d":2.716,"r":53.0,"l":[9.868,11.324]},{"i":"cellos","n":"A2","t":11.444,"d":2.716,"r":57.0,"l":[12.704,14.16]},{"i":"cellos","n":"C3","t":14.28,"d":2.716,"r":60.0,"l":[15.54,16.996]},{"i":"cellos","n":"E3","t":17.116,"d":2.716,"r":64.0,"l":[18.376,19.832]},{"i":"cellos","n":"G3","t":19.952,"d":2.716,"r":67.0,"l":[21.212,22.668]},{"i":"cellos","n":"B3","t":22.788,"d":2.716,"r":71.0,"l":[24.048,25.504]},{"i":"cellospic","n":"G1","t":25.624,"d":0.9,"r":43.0,"l":null},{"i":"cellospic","n":"B1","t":26.644,"d":0.9,"r":47.0,"l":null},{"i":"cellospic","n":"D2","t":27.664,"d":0.9,"r":50.0,"l":null},{"i":"cellospic","n":"F2","t":28.684,"d":0.9,"r":53.0,"l":null},{"i":"cellospic","n":"A2","t":29.704,"d":0.9,"r":57.0,"l":null},{"i":"cellospic","n":"C3","t":30.724,"d":0.9,"r":60.0,"l":null},{"i":"cellospic","n":"E3","t":31.744,"d":0.9,"r":64.0,"l":null},{"i":"horn","n":"D2","t":32.764,"d":2.522,"r":50.0,"l":[33.934,35.286]},{"i":"horn","n":"F2","t":35.406,"d":2.522,"r":53.0,"l":[36.576,37.928]},{"i":"horn","n":"A2","t":38.048,"d":2.522,"r":57.0,"l":[39.218,40.57]},{"i":"horn","n":"C3","t":40.69,"d":2.522,"r":60.0,"l":[41.86,43.212]},{"i":"horn","n":"D4","t":43.332,"d":2.522,"r":74.0,"l":[44.502,45.854]},{"i":"horn","n":"F4","t":45.974,"d":2.522,"r":77.0,"l":[47.144,48.496]},{"i":"pont","n":"D3","t":48.616,"d":2.522,"r":62.0,"l":[49.786,51.138]},{"i":"pont","n":"A3","t":51.258,"d":2.522,"r":69.0,"l":[52.428,53.78]},{"i":"pont","n":"E4","t":53.9,"d":2.522,"r":76.0,"l":[55.07,56.422]},{"i":"pont","n":"B4","t":56.542,"d":2.522,"r":83.0,"l":[57.712,59.064]},{"i":"timp","n":"1","t":59.184,"d":2.6,"r":29.69,"l":null},{"i":"timp","n":"2","t":61.904,"d":2.6,"r":34.46,"l":null},{"i":"timp","n":"3","t":64.624,"d":2.6,"r":56.47,"l":null},{"i":"timp","n":"4","t":67.344,"d":2.6,"r":39.84,"l":null},{"i":"timp","n":"5","t":70.064,"d":2.6,"r":41.97,"l":null},{"i":"timproll","n":"2","t":72.784,"d":3.0,"r":35.25,"l":null},{"i":"timproll","n":"4","t":75.904,"d":3.0,"r":49.21,"l":null},{"i":"bdrum","n":"hit_ff","t":79.024,"d":3.0,"r":null,"l":null},{"i":"bdrum","n":"hit_mf1","t":82.144,"d":3.0,"r":null,"l":null},{"i":"tom","n":"1","t":85.264,"d":1.4,"r":null,"l":null},{"i":"anvil","n":"Hit1_v2","t":86.784,"d":1.51,"r":null,"l":null},{"i":"anvil","n":"Hit3_v2","t":88.414,"d":1.43,"r":null,"l":null},{"i":"bell","n":"C3","t":89.964,"d":4.0,"r":60.0,"l":null},{"i":"bell","n":"E3","t":94.084,"d":4.0,"r":64.0,"l":null},{"i":"bell","n":"G#3","t":98.204,"d":4.0,"r":68.0,"l":null},{"i":"bell","n":"A#3","t":102.324,"d":4.0,"r":70.0,"l":null},{"i":"bell","n":"D4","t":106.444,"d":4.0,"r":74.0,"l":null},{"i":"horn","n":"G1","t":110.564,"d":2.522,"r":43.0,"l":[111.734,113.086]},{"i":"horn","n":"A#1","t":113.206,"d":2.522,"r":46.0,"l":[114.376,115.728]}]};
  const SMP = {}, bankState = { A: 0, B: 0 }; // 0 idle, 1 loading, 2 ready, -1 failed
  const banksReady = () => bankState.A === 2 && bankState.B === 2;
  const banksSettled = () => bankState.A !== 0 && bankState.A !== 1 && bankState.B !== 0 && bankState.B !== 1;
  function decode(c, ab) { return new Promise((res, rej) => { const p = c.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }); }
  function loadBank(k) {
    if (bankState[k] !== 0) return;
    bankState[k] = 1;
    fetch(BANK_URL[k] + "?v=" + VER).then((r) => { if (!r.ok) throw new Error("http " + r.status); return r.arrayBuffer(); })
      .then((ab) => decode(ctx, ab)).then((buf) => {
        for (const e of BANK_IDX[k]) (SMP[e.i] || (SMP[e.i] = [])).push({ buf, t: e.t, d: e.d, r: e.r, l: e.l, n: e.n });
        bankState[k] = 2;
      }).catch(() => { bankState[k] = -1; });
  }
  A.loadSamples = () => { if (ctx) { loadBank("A"); loadBank("B"); } };
  A.samplesReady = () => ({ A: bankState.A, B: bankState.B });
  function pickSmp(inst, m) {
    const L = SMP[inst]; if (!L) return null;
    let best = null, bd = 1e9;
    for (const e of L) { const d = e.r == null ? 0 : Math.abs(m - e.r); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  // one sampled note. o: a attack, r release, lp lowpass hz, rate extra playback rate, pan, cut (fade a one-shot at dur)
  function smp(dest, inst, m, t, dur, vol, o) {
    o = o || {};
    const e = pickSmp(inst, m); if (!e) return false;
    const rate = (e.r == null ? 1 : Math.pow(2, (m - e.r) / 12)) * (o.rate || 1);
    if (rate < 0.4 || rate > 2.6) return false;
    const src = ctx.createBufferSource(); src.buffer = e.buf; src.playbackRate.value = rate;
    if (o.det) src.detune.value = o.det;
    const g = ctx.createGain(); let tail = g;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; f.Q.value = 0.5; src.connect(f); f.connect(g); } else src.connect(g);
    if (o.hp) { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = o.hp; g.connect(f); tail = f; }
    if (o.peak) { const f = ctx.createBiquadFilter(); f.type = "peaking"; f.frequency.value = o.peak[0]; f.gain.value = o.peak[1]; f.Q.value = 0.9; tail.connect(f); tail = f; }
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; tail.connect(p); tail = p; }
    tail.connect(dest);
    const a = o.a != null ? o.a : 0.02, rel = o.r != null ? o.r : 0.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.max(0.004, a));
    let stop;
    if (e.l) {
      src.loop = true; src.loopStart = e.l[0]; src.loopEnd = e.l[1];
      const end = t + Math.max(dur, a + 0.05);
      g.gain.setValueAtTime(vol, end); g.gain.linearRampToValueAtTime(0, end + rel); stop = end + rel + 0.05;
    } else {
      stop = t + (e.d / rate) + 0.05;
      if (o.cut) { const end = Math.min(t + dur, stop - rel); if (end > t + a) { g.gain.setValueAtTime(vol, end); g.gain.linearRampToValueAtTime(0, end + rel); stop = end + rel + 0.05; } }
    }
    src.start(t, e.t); src.stop(stop);
    return true;
  }
  // ---- generated hall reverb: stereo noise with an exponential tail that darkens as it decays
  function makeIR(c, secs) {
    const sr = c.sampleRate, n = Math.floor(secs * sr), b = c.createBuffer(2, n, sr), pre = Math.floor(0.024 * sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let s = 90210 + ch * 7771, lp = 0;
      const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
      for (let i = pre; i < n; i++) {
        const t = (i - pre) / sr, amp = Math.exp(-t * 2.35) * Math.min(1, t * 40 + 0.15), k = 0.55 * Math.exp(-t * 1.25) + 0.06;
        lp += (rnd() - lp) * k; d[i] = lp * amp;
      }
      for (const [ts, a] of [[0.011, 0.5], [0.019, 0.38], [0.031, 0.3], [0.047, 0.22]]) { const j = Math.floor((ts + ch * 0.003) * sr) + pre; if (j < n) d[j] += a * (ch ? -1 : 1); }
    }
    let pk = 0; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i += 7) pk = Math.max(pk, Math.abs(d[i])); }
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] /= pk * 5.5; }
    return b;
  }
  function musicChain(c, out) {
    const inp = c.createGain(), dry = c.createGain(), wet = c.createGain(), conv = c.createConvolver();
    dry.gain.value = 0.8; wet.gain.value = 0.55;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 38;
    inp.connect(hp); hp.connect(dry); dry.connect(out);
    conv.buffer = makeIR(c, MOBILE ? 1.3 : 2.9); // 5.3.1: shorter tail on phones, much cheaper convolution
    hp.connect(conv); conv.connect(wet); wet.connect(out);
    return inp;
  }
  // ---- synthesized choir (aah / ooh): detuned saw ensemble through formant filters, slow attack, delayed vibrato, breath
  const FORM = {
    f: { aa: [[880, 1], [1270, 0.45], [2900, 0.16]], oo: [[390, 1], [760, 0.3], [2800, 0.08]] },
    m: { aa: [[650, 1], [1080, 0.5], [2650, 0.15]], oo: [[300, 1], [870, 0.28], [2240, 0.07]] },
  };
  let loopNoise = null;
  function choir(dest, ms, t, dur, vol, o) {
    o = o || {};
    const F = FORM[o.voice || "f"][o.vowel || "aa"], a = o.a != null ? o.a : Math.min(1.0, dur * 0.4), rel = o.r != null ? o.r : 1.2;
    const out = ctx.createGain(), src = ctx.createGain(), mix = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = o.lp || 3600; lp.Q.value = 0.4; mix.connect(lp); lp.connect(out); out.connect(dest);
    for (const [fr, gn] of F) { const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = fr; bp.Q.value = 6; const g = ctx.createGain(); g.gain.value = gn; src.connect(bp); bp.connect(g); g.connect(mix); }
    const end = t + dur;
    for (const m of ms) {
      const f = hz(m);
      for (const dc of [-13, -4, 5, 14]) {
        const osc1 = ctx.createOscillator(); osc1.type = "sawtooth"; osc1.frequency.value = f; osc1.detune.value = dc;
        const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6 + Math.abs(dc) * 0.04; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(11, t + Math.min(dur * 0.7, 1.4));
        lfo.connect(lg); lg.connect(osc1.detune); osc1.connect(src);
        osc1.start(t); osc1.stop(end + rel + 0.1); lfo.start(t); lfo.stop(end + rel + 0.1);
      }
    }
    if (noiseBuf) { const nz = ctx.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true; const nf = ctx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = F[0][0] * 1.4; nf.Q.value = 1.2; const ng = ctx.createGain(); ng.gain.value = 0.35; nz.connect(nf); nf.connect(ng); ng.connect(src); nz.start(t); nz.stop(end + rel + 0.1); }
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol / Math.sqrt(ms.length * 4) * 0.55, t + a);
    out.gain.setValueAtTime(vol / Math.sqrt(ms.length * 4) * 0.55, end); out.gain.linearRampToValueAtTime(0, end + rel);
  }
  // ---- percussion
  function timp(dest, t, vol, m) {
    const L = SMP.timp; if (!L) { drumLow(dest, t, vol * 1.2); return; }
    let e = L[0], rate = 1;
    if (m != null) { let bd = 99; for (const x of L) if (x.r != null) { const d = Math.abs(m - x.r); if (d < bd) { bd = d; e = x; } } rate = Math.pow(2, (m - e.r) / 12); } else e = L[(Math.random() * L.length) | 0];
    rate = Math.max(0.6, Math.min(1.7, rate));
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e.buf; s.playbackRate.value = rate; s.connect(g); g.connect(dest); g.gain.value = vol * 1.6; s.start(t, e.t); s.stop(t + e.d / rate + 0.05);
  }
  function oneShot(dest, inst, idx, t, vol, rate, lpf) {
    const L = SMP[inst]; if (!L) return false; const e = L[idx % L.length];
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e.buf; s.playbackRate.value = rate || 1; g.gain.value = vol;
    if (lpf) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lpf; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(dest); s.start(t, e.t); s.stop(t + e.d / (rate || 1) + 0.05); return true;
  }
  const taiko = (dest, t, vol) => { if (!oneShot(dest, "bdrum", 0, t, vol * 0.9, 0.82) ) { stomp(dest, t, vol * 0.9); return; } oneShot(dest, "tom", 0, t, vol * 0.8, 0.5, 900); };
  const anvil = (dest, t, vol, i) => { if (!oneShot(dest, "anvil", i || 0, t, vol, 0.9 + (i ? 0.12 : 0))) { noise(dest, t, 0.5, vol * 0.6, "bandpass", 1900, 6); tone(dest, 1300, t, 0.6, "sine", vol * 0.2); } };
  const bodhran = (dest, t, vol, hi) => { if (!oneShot(dest, "tom", 0, t, vol * 0.8, hi ? 0.95 : 0.72, 1800)) drumLow(dest, t, vol * 0.6); };
  function roll(dest, t, vol, secs) {
    const L = SMP.timproll; if (!L) return; const e = L[0], s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = e.buf; s.connect(g); g.connect(dest); g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(vol * 1.2, t + secs * 0.92); g.gain.linearRampToValueAtTime(0, t + secs + 0.35); s.start(t, e.t); s.stop(t + Math.min(secs + 0.4, e.d));
  }
  // ---- scales and the motif composer
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], phryg: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11] };
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const CELLS = {
    6: [[3, 3], [2, 1, 3], [3, 2, 1], [2, 2, 2], [1, 2, 3], [4, 2], [1, 1, 1, 3], [3, 1, 1, 1], [2, 1, 2, 1]],
    8: [[4, 4], [3, 3, 2], [2, 2, 4], [6, 2], [2, 2, 2, 2], [4, 2, 2], [3, 1, 4], [2, 1, 1, 4], [4, 3, 1]],
    10: [[3, 3, 2, 2], [5, 5], [3, 2, 3, 2], [4, 3, 3], [2, 3, 3, 2], [6, 4], [3, 3, 4], [2, 2, 3, 3]],
  };
  const LONG = { 6: [[6], [4, 2], [3, 3], [2, 4]], 8: [[8], [6, 2], [4, 4], [5, 3], [4, 2, 2]], 10: [[10], [6, 4], [5, 5], [4, 6], [7, 3]] };
  const CAD = { 6: [[4, 2], [6], [3, 3], [5, 1]], 8: [[6, 2], [8], [4, 4], [5, 3]], 10: [[7, 3], [10], [6, 4], [5, 5]] };
  const MOVES = [[0, 1, 1, -1], [1, 1, -1, -1], [2, -1, 1, 0], [1, 2, -1, -2], [-1, -1, 2, 1], [0, 2, -1, 1], [2, 0, -2, 1], [1, -1, 1, 1], [3, -1, -1, 1], [-2, 1, 1, 2]];
  function genMel(T, S, kind) {
    const R = rng((S.seed || 1) + (kind === "long" ? 5000 : 0)), steps = T.steps, sc = SC[S.scale || T.scale], n = S.bars, prog = S.prog;
    const pool = kind === "long" ? LONG[steps] : CELLS[steps], lo = S.lo != null ? S.lo : 2, hi = S.hi != null ? S.hi : 11;
    const pick = (a) => a[Math.floor(R() * a.length)];
    const tones = (c) => [c, c + 2, c + 4, c + 7, c + 9, c + 11, c - 3, c - 5];
    const near = (d, c) => { let b = c, bd = 99; for (const x of tones(c)) { const dd = Math.abs(x - d); if (x >= lo && x <= hi && dd < bd) { bd = dd; b = x; } } return b; };
    const out = []; let d = S.start != null ? S.start : 4;
    let mot = null;
    for (let b = 0; b < n; b++) {
      const c = prog[b % prog.length], pb = b % 4, last = b === n - 1, bars = [];
      let cell = last || pb === 3 ? pick(CAD[steps]) : pb === 2 && mot ? mot.cell : pick(pool);
      if (pb === 0) mot = { cell, moves: pick(MOVES), start: d };
      let mv = pb === 2 && mot ? mot.moves : pb === 1 && mot ? mot.moves.map((x) => -x) : pick(MOVES);
      let s0 = 0; const notes = [];
      cell.forEach((len, i) => {
        if (i === 0) { const tgt = pb === 2 && mot ? mot.start + (R() < 0.5 ? 1 : -1) * (1 + Math.floor(R() * 2)) : d; d = near(tgt, c); }
        else { d += mv[(i - 1) % mv.length]; if (R() < 0.18) d += R() < 0.5 ? 2 : -2; }
        d = Math.max(lo, Math.min(hi, d));
        if (i === cell.length - 1 && (pb === 3 || last)) d = last ? near(0 + (d > 6 ? 7 : 0), c) : near(d, c);
        notes.push({ s: s0, d, len }); s0 += len;
      });
      out.push(notes);
    }
    return out;
  }
  // grace the long notes (A'): split a held note into the note and an upper/lower neighbour
  function ornament(mel, seed) {
    const R = rng(seed || 7);
    return mel.map((bar, bi) => bar.flatMap((nt) => (nt.len >= 3 && R() < 0.5 && !(bi % 4 === 3)) ? [{ s: nt.s, d: nt.d, len: nt.len - 1 }, { s: nt.s + nt.len - 1, d: nt.d + (R() < 0.6 ? 1 : -1), len: 1 }] : [nt]));
  }
  const pg = (s) => s.split(" ").map(Number);
  // A section: bars, chord degrees per bar, scale/root (may change per section), melody seed and the layers that play.
  // Layers: role lead (melody), harm (melody a third below), counter (second, slower line), pad, arp, bass, osti, drone, perc, toll, riser.
  const TRACKS = {
    tavern: {
      title: "The Hearth and the Tankard", bpm: 118, steps: 6, root: 62, scale: "mixo", loopFrom: 1, seed: 11, wet: 0.55,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "A2", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 6 0 0") },
        A: { bars: 8, prog: pg("0 6 0 4 0 6 3 0"), seed: 301, lo: 0, hi: 8, start: 3 },
        A2: { bars: 8, prog: pg("0 6 0 4 0 6 3 0"), seed: 301, orn: 1, lo: 0, hi: 8, start: 3 },
        B: { bars: 8, prog: pg("0 2 3 0 5 3 4 0"), seed: 417, scale: "dorian", lo: 0, hi: 8, start: 4 },
        A3: { bars: 8, prog: pg("0 6 0 4 0 6 3 0"), seed: 302, lo: 0, hi: 8, start: 3 },
        C: { bars: 8, prog: pg("0 4 6 0 3 6 4 0"), seed: 555, lo: 2, hi: 10, start: 6 },
      },
      layers: [
        { role: "drone", inst: "cellos", vol: 0.16, hold: 2, on: "I A A2 B A3 C O" },
        { role: "arp", inst: "harp", vol: 0.5, pat: [0, 1, 2, 3, 2, 1], oct: 0, on: "I A2 B A3 C O", dur: 1.6 },
        { role: "arp", inst: "harp", vol: 0.34, pat: [0, 2, 1, 2, 3, 2], oct: 0, on: "A", dur: 1.2 },
        { role: "lead", inst: "flute", vol: 0.46, oct: 12, on: "A A2 B C", legato: 0.96 },
        { role: "lead", inst: "fiddle", vol: 0.5, oct: 0, on: "A3", legato: 0.95 },
        { role: "harm", inst: "fiddle", vol: 0.26, oct: 0, shift: -2, on: "A2 C" },
        { role: "counter", inst: "fiddle", vol: 0.34, oct: 0, on: "B" },
        { role: "pad", inst: "vlns", vol: 0.1, hold: 2, oct: 0, on: "B A3 C O", a: 0.9 },
        { role: "perc", kind: "bodhran", pat: "x..x.x", vol: 0.16, on: "A3 C" },
        { role: "perc", kind: "bodhran", pat: "x.....", vol: 0.13, on: "B" },
        { role: "perc", kind: "jin", pat: ".x.x.x", vol: 0.04, on: "A2 A3 C" },
        { role: "pad", kind: "choir", vowel: "oo", voice: "f", vol: 0.16, hold: 4, oct: 12, on: "B C O", a: 1.5 },
        { role: "bass", inst: "cellos", vol: 0.14, hold: 2, oct: -12, on: "A2 B A3 C O", a: 0.6 },
        { role: "counter", inst: "vlns", vol: 0.16, oct: 0, on: "C", a: 0.3 },
      ],
    },
    humans: {
      title: "Banners Over the Keep", bpm: 88, steps: 8, root: 50, scale: "minor", loopFrom: 1, seed: 23, wet: 0.5,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 5 3 0") },
        A: { bars: 8, prog: pg("0 0 5 3 0 6 3 4"), seed: 811, lo: 4, hi: 11, start: 7 },
        A2: { bars: 8, prog: pg("0 0 5 3 0 6 3 4"), seed: 811, orn: 1, lo: 4, hi: 12 },
        B: { bars: 8, prog: pg("0 4 5 2 3 4 0 4"), seed: 912, scale: "major", root: 53, lo: 3, hi: 11, start: 5, long: 1 },
        A3: { bars: 8, prog: pg("0 0 5 3 0 6 3 4"), seed: 811, orn: 1, lo: 5, hi: 13 },
        C: { bars: 8, prog: pg("5 3 0 4 5 3 6 4"), seed: 1013, scale: "dorian", lo: 5, hi: 13, long: 1, start: 8 },
      },
      layers: [
        { role: "osti", inst: "cellospic", vol: 0.34, pat: "x.xxx.xx", alt: 1, on: "A A2 A3 C", accent: 0.12 },
        { role: "osti", inst: "cellospic", vol: 0.24, pat: "x...x...", alt: 0, on: "B" },
        { role: "bass", inst: "cellos", vol: 0.2, hold: 2, oct: -12, on: "I A A2 B A3 C O" },
        { role: "perc", kind: "timp", pat: "x...x...", vol: 0.28, on: "A A2 A3" },
        { role: "perc", kind: "timp", pat: "x..x..x.", vol: 0.34, on: "C" },
        { role: "perc", kind: "taiko", pat: "x.......", vol: 0.34, on: "C B" },
        { role: "lead", inst: "horn", vol: 0.58, oct: 0, on: "A A2 A3 C", legato: 0.97, a: 0.07 },
        { role: "harm", inst: "horn", vol: 0.28, oct: 0, shift: -2, on: "A2 A3" },
        { role: "lead", inst: "vlns", vol: 0.34, oct: 12, on: "B", long: 1, a: 0.3, legato: 1 },
        { role: "counter", inst: "horn", vol: 0.36, oct: 0, on: "B", a: 0.12 },
        { role: "pad", inst: "vlns", vol: 0.12, hold: 2, oct: 0, on: "B A3 C", a: 0.8 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "f", vol: 0.34, hold: 4, oct: 12, on: "C" },
        { role: "riser", on: "A3", vol: 0.5 }, { role: "riser", on: "B", vol: 0.45 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    elves: {
      title: "Moonwell Glade", bpm: 76, steps: 6, root: 57, scale: "dorian", loopFrom: 1, seed: 37, wet: 0.7,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 3 0 0") },
        A: { bars: 8, prog: pg("0 3 0 6 0 3 4 0"), seed: 2101, lo: 2, hi: 10, start: 5 },
        A2: { bars: 8, prog: pg("0 3 0 6 0 3 4 0"), seed: 2101, orn: 1, lo: 2, hi: 10, start: 5 },
        B: { bars: 8, prog: pg("3 4 0 3 6 4 0 4"), seed: 2202, scale: "lyd", root: 55, lo: 4, hi: 12, start: 7, long: 1 },
        A3: { bars: 8, prog: pg("0 3 0 6 0 3 4 0"), seed: 2103, lo: 3, hi: 11, start: 6 },
        C: { bars: 8, prog: pg("0 6 3 4 0 6 4 0"), seed: 2304, lo: 4, hi: 12, start: 8 },
      },
      layers: [
        { role: "pad", kind: "choir", vowel: "oo", voice: "f", vol: 0.34, hold: 2, oct: 12, on: "I A2 B A3 C O", a: 1.2 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "f", vol: 0.3, hold: 4, oct: 12, on: "C", a: 1.4 },
        { role: "pad", inst: "vlns", vol: 0.1, hold: 2, oct: 12, on: "B A3 C", a: 1.0 },
        { role: "arp", inst: "harp", vol: 0.5, pat: [0, 1, 2, 4, 2, 1], oct: 12, on: "I A A2 B A3 C O", dur: 1.8 },
        { role: "arp", inst: "harp", vol: 0.3, pat: [3, 2, 1, 2, 1, 0], oct: 0, on: "A3 C", dur: 1.4 },
        { role: "lead", inst: "flute", vol: 0.5, oct: 12, on: "A A2 C", legato: 0.98, a: 0.06 },
        { role: "lead", inst: "vlns", vol: 0.32, oct: 0, on: "B", a: 0.3, legato: 1 },
        { role: "lead", inst: "flute", vol: 0.44, oct: 12, on: "A3", legato: 0.98 },
        { role: "harm", inst: "flute", vol: 0.22, oct: 12, shift: -2, on: "A2 A3 C" },
        { role: "drone", inst: "cellos", vol: 0.1, hold: 2, on: "A A2 B A3 C" },
        { role: "toll", inst: "bell", vol: 0.1, every: 2, up: 12, on: "A2 B A3 C" },
        { role: "perc", kind: "timp", pat: "x.....", vol: 0.14, on: "C" },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    orcs: {
      title: "Ironjaw Drums", bpm: 84, steps: 10, root: 40, scale: "phryg", loopFrom: 1, seed: 41, wet: 0.4,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 1 0 0") },
        A: { bars: 8, prog: pg("0 0 1 0 0 0 4 1"), seed: 3301, lo: 6, hi: 12, start: 8 },
        A2: { bars: 8, prog: pg("0 0 1 0 0 0 4 1"), seed: 3301, orn: 1, lo: 6, hi: 13 },
        B: { bars: 8, prog: pg("0 1 0 5 4 1 0 4"), seed: 3412, scale: "harm", lo: 6, hi: 13, long: 1, start: 9 },
        A3: { bars: 8, prog: pg("0 0 1 0 0 0 4 1"), seed: 3303, orn: 1, lo: 7, hi: 14 },
        C: { bars: 8, prog: pg("0 1 0 1 4 1 0 4"), seed: 3504, lo: 7, hi: 14, start: 9 },
      },
      layers: [
        { role: "osti", inst: "cellospic", vol: 0.42, pat: "x.xx.xx.xx", alt: 0, on: "A A2 A3 B C", accent: 0.1, low: 1 },
        { role: "bass", inst: "horn", vol: 0.34, hold: 1, oct: 0, on: "A2 B A3 C", a: 0.15, tri: 1 },
        { role: "perc", kind: "taiko", pat: "x..x..x.x.", vol: 0.5, on: "I A A2 A3 C B" },
        { role: "perc", kind: "timp", pat: "x.........", vol: 0.34, on: "A A2 B A3 C" },
        { role: "perc", kind: "anvil", pat: "..x.....x.", vol: 0.28, on: "A2 A3 C" },
        { role: "perc", kind: "anvil", pat: "....x.....", vol: 0.24, on: "B" },
        { role: "lead", inst: "horn", vol: 0.5, oct: 0, on: "A A2 A3 C", legato: 0.85, a: 0.04 },
        { role: "harm", inst: "horn", vol: 0.34, oct: 0, shift: -1, on: "A3 C", clash: 1 },
        { role: "lead", inst: "horn", vol: 0.44, oct: 0, on: "B", long: 1, a: 0.1, legato: 1 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "m", vol: 0.32, hold: 2, oct: 0, on: "B C", a: 0.5, lp: 2200 },
        { role: "pad", inst: "cellos", vol: 0.12, hold: 2, oct: 12, on: "A2 A3 C", a: 0.4 },
        { role: "riser", on: "A3", vol: 0.55 }, { role: "riser", on: "B", vol: 0.5 }, { role: "riser", on: "C", vol: 0.5 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    undead: {
      title: "The Barrow Spire", bpm: 58, steps: 8, root: 45, scale: "harm", loopFrom: 1, seed: 53, wet: 0.8,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 1 0 0") },
        A: { bars: 8, prog: pg("0 0 5 4 0 1 5 0"), seed: 4401, lo: 5, hi: 12, start: 7, long: 1 },
        A2: { bars: 8, prog: pg("0 0 5 4 0 1 5 0"), seed: 4401, orn: 1, lo: 5, hi: 12, long: 1 },
        B: { bars: 8, prog: pg("0 5 3 4 0 5 1 4"), seed: 4512, scale: "phryg", lo: 5, hi: 12, start: 7 },
        A3: { bars: 8, prog: pg("0 0 5 4 0 1 5 0"), seed: 4403, lo: 6, hi: 13, long: 1 },
        C: { bars: 8, prog: pg("0 1 0 5 4 5 1 0"), seed: 4504, lo: 6, hi: 14, start: 8 },
      },
      layers: [
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.4, hold: 2, oct: 0, on: "I A A2 B A3 C O", a: 1.6, lp: 2000 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "m", vol: 0.34, hold: 4, oct: 12, on: "C B", a: 1.6, lp: 2400 },
        { role: "drone", inst: "cellos", vol: 0.2, hold: 2, on: "I A A2 B A3 C O" },
        { role: "toll", inst: "bell", vol: 0.22, every: 2, up: 0, low: 1, on: "I A A2 B A3 C O" },
        { role: "pad", inst: "pont", vol: 0.16, hold: 2, oct: 12, on: "A2 B A3 C", a: 1.2, peak: 1 },
        { role: "lead", inst: "pont", vol: 0.24, oct: 12, on: "A A2 A3", long: 1, a: 0.5, legato: 1, peak: 1 },
        { role: "lead", inst: "fiddle", vol: 0.3, oct: 0, on: "B C", a: 0.2, legato: 0.98, lp: 2600 },
        { role: "perc", kind: "timp", pat: "x.......", vol: 0.3, on: "A2 B A3 C" },
        { role: "perc", kind: "timp", pat: "....x...", vol: 0.18, on: "B C" },
        { role: "perc", kind: "taiko", pat: "x.......", vol: 0.3, on: "C" },
        { role: "riser", on: "A3", vol: 0.4 }, { role: "riser", on: "C", vol: 0.45 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    // rules v13: the Ironhearth Clan. Low brass over a marching anvil, a deep hall choir on the bridge.
    dwarves: {
      title: "Anvils of the Deep", bpm: 92, steps: 8, root: 43, scale: "dorian", loopFrom: 1, seed: 67, wet: 0.5,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 4 0 0") },
        A: { bars: 8, prog: pg("0 0 3 0 0 6 4 0"), seed: 5501, lo: 5, hi: 11, start: 7 },
        A2: { bars: 8, prog: pg("0 0 3 0 0 6 4 0"), seed: 5501, orn: 1, lo: 5, hi: 12 },
        B: { bars: 8, prog: pg("5 3 0 4 5 3 6 4"), seed: 5612, scale: "minor", lo: 5, hi: 12, long: 1, start: 7 },
        A3: { bars: 8, prog: pg("0 0 3 0 0 6 4 0"), seed: 5503, orn: 1, lo: 6, hi: 13 },
        C: { bars: 8, prog: pg("0 3 4 0 5 3 4 0"), seed: 5704, scale: "mixo", lo: 6, hi: 13, start: 8 },
      },
      layers: [
        { role: "perc", kind: "anvil", pat: "x...x...", vol: 0.3, on: "I A A2 A3 C" },
        { role: "perc", kind: "anvil", pat: "..x...x.", vol: 0.18, on: "A2 A3 C" },
        { role: "perc", kind: "timp", pat: "x.......", vol: 0.34, on: "A A2 B A3 C O" },
        { role: "perc", kind: "taiko", pat: "x...x.x.", vol: 0.32, on: "A2 A3 C" },
        { role: "osti", inst: "cellospic", vol: 0.34, pat: "x.x.x.xx", alt: 0, on: "A A2 A3 C", accent: 0.1, low: 1 },
        { role: "bass", inst: "horn", vol: 0.36, hold: 2, oct: 0, on: "I A A2 B A3 C O", a: 0.2, tri: 1 },
        { role: "lead", inst: "horn", vol: 0.5, oct: 0, on: "A A2 A3 C", legato: 0.9, a: 0.05 },
        { role: "harm", inst: "horn", vol: 0.3, oct: 0, shift: -2, on: "A3 C" },
        { role: "lead", inst: "cellos", vol: 0.3, oct: 0, on: "B", long: 1, a: 0.3, legato: 1 },
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.34, hold: 2, oct: 0, on: "B C O", a: 0.8, lp: 2000 },
        { role: "drone", inst: "cellos", vol: 0.14, hold: 2, on: "I A A2 B A3 C" },
        { role: "toll", inst: "bell", vol: 0.08, every: 4, up: 0, low: 1, on: "B C" },
        { role: "riser", on: "A3", vol: 0.45 }, { role: "riser", on: "C", vol: 0.45 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    // rules v14: the Mireborn. A slow 6/8 swamp: hand drums, eerie bowed strings, a breathy reed and a low hum.
    lizardfolk: {
      title: "Mirefang Hollow", bpm: 68, steps: 6, root: 50, scale: "phryg", loopFrom: 1, seed: 79, wet: 0.75,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 1 0 0") },
        A: { bars: 8, prog: pg("0 0 1 0 0 6 1 0"), seed: 6101, lo: 3, hi: 10, start: 5 },
        A2: { bars: 8, prog: pg("0 0 1 0 0 6 1 0"), seed: 6101, orn: 1, lo: 3, hi: 11, start: 5 },
        B: { bars: 8, prog: pg("5 6 0 1 5 3 1 0"), seed: 6202, scale: "dorian", lo: 4, hi: 12, long: 1, start: 7 },
        A3: { bars: 8, prog: pg("0 0 1 0 0 6 1 0"), seed: 6103, orn: 1, lo: 4, hi: 12 },
        C: { bars: 8, prog: pg("0 1 5 1 0 3 1 0"), seed: 6304, lo: 5, hi: 13, start: 8 },
      },
      layers: [
        { role: "perc", kind: "bodhran", pat: "x..x.x", vol: 0.22, on: "I A A2 A3 C" },
        { role: "perc", kind: "bodhran", pat: "x.....", vol: 0.16, on: "B O" },
        { role: "perc", kind: "timp", pat: "x.....", vol: 0.2, on: "A2 A3 C" },
        { role: "drone", inst: "cellos", vol: 0.18, hold: 2, on: "I A A2 B A3 C O" },
        { role: "pad", inst: "pont", vol: 0.16, hold: 2, oct: 12, on: "A A2 A3 C", a: 1.0, peak: 1 },
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.34, hold: 2, oct: 0, on: "I B C O", a: 1.2, lp: 1800 },
        { role: "arp", inst: "harp", vol: 0.3, pat: [0, 2, 1, 3, 1, 2], oct: 0, on: "A2 B A3 C", dur: 1.6 },
        { role: "lead", inst: "flute", vol: 0.42, oct: 0, on: "A A2 A3 C", legato: 0.95, a: 0.08, lp: 2400 },
        { role: "lead", inst: "fiddle", vol: 0.28, oct: 0, on: "B", long: 1, a: 0.25, legato: 1, lp: 2600 },
        { role: "harm", inst: "flute", vol: 0.18, oct: 0, shift: -2, on: "A3 C" },
        { role: "toll", inst: "bell", vol: 0.07, every: 4, up: 0, low: 1, on: "A2 B C" },
        { role: "riser", on: "A3", vol: 0.35 }, { role: "riser", on: "C", vol: 0.4 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    // rules v14: the Drakeguard. A soaring A-minor march for horns and strings, thunder drums and a full choir.
    dragonborn: {
      title: "Storm Over the Aerie", bpm: 96, steps: 8, root: 45, scale: "minor", loopFrom: 1, seed: 83, wet: 0.6,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 5 6 0") },
        A: { bars: 8, prog: pg("0 5 2 6 0 5 6 0"), seed: 7101, lo: 5, hi: 12, start: 7 },
        A2: { bars: 8, prog: pg("0 5 2 6 0 5 6 0"), seed: 7101, orn: 1, lo: 5, hi: 13, start: 7 },
        B: { bars: 8, prog: pg("2 6 3 0 2 6 4 4"), seed: 7202, scale: "harm", lo: 6, hi: 13, long: 1, start: 9 },
        A3: { bars: 8, prog: pg("0 5 2 6 0 5 6 0"), seed: 7103, orn: 1, lo: 6, hi: 14 },
        C: { bars: 8, prog: pg("5 6 0 0 5 6 4 0"), seed: 7304, scale: "dorian", lo: 7, hi: 14, start: 9 },
      },
      layers: [
        { role: "perc", kind: "timp", pat: "x...x.x.", vol: 0.36, on: "I A A2 B A3 C O" },
        { role: "perc", kind: "taiko", pat: "x..x..x.", vol: 0.38, on: "A2 A3 C" },
        { role: "perc", kind: "taiko", pat: "x.......", vol: 0.3, on: "B" },
        { role: "osti", inst: "cellospic", vol: 0.3, pat: "xx.xx.x.", alt: 0, on: "A A2 A3 C", accent: 0.12, low: 1 },
        { role: "bass", inst: "cellos", vol: 0.3, hold: 2, oct: 0, on: "I A A2 B A3 C O", a: 0.2 },
        { role: "lead", inst: "horn", vol: 0.5, oct: 0, on: "A A2 A3 C", legato: 0.9, a: 0.05 },
        { role: "harm", inst: "horn", vol: 0.3, oct: 0, shift: -2, on: "A2 A3 C" },
        { role: "lead", inst: "vlns", vol: 0.32, oct: 12, on: "B", long: 1, a: 0.3, legato: 1 },
        { role: "counter", inst: "horn", vol: 0.32, oct: 0, on: "B", a: 0.12 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "m", vol: 0.34, hold: 2, oct: 0, on: "B C O", a: 0.6, lp: 2400 },
        { role: "pad", inst: "vlns", vol: 0.1, hold: 2, oct: 12, on: "A3 C", a: 0.8 },
        { role: "toll", inst: "bell", vol: 0.1, every: 2, up: 12, on: "C" },
        { role: "riser", on: "A3", vol: 0.5 }, { role: "riser", on: "B", vol: 0.45 }, { role: "riser", on: "C", vol: 0.5 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },
    // rules v14: the Tinker Guild. A quick, cheeky jig: plucked strings, clanking anvils, a scrappy fiddle and a jangle.
    goblins: {
      title: "Gears and Gold", bpm: 132, steps: 8, root: 50, scale: "mixo", loopFrom: 1, seed: 89, wet: 0.35,
      form: ["I", "A", "A2", "B", "A3", "C", "B", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 4 6 0") },
        A: { bars: 8, prog: pg("0 6 0 4 0 6 4 0"), seed: 8101, lo: 4, hi: 11, start: 7 },
        A2: { bars: 8, prog: pg("0 6 0 4 0 6 4 0"), seed: 8101, orn: 1, lo: 4, hi: 12, start: 7 },
        B: { bars: 8, prog: pg("3 0 3 4 3 0 6 4"), seed: 8202, scale: "dorian", lo: 5, hi: 12, start: 8 },
        A3: { bars: 8, prog: pg("0 6 0 4 0 6 4 0"), seed: 8103, orn: 1, lo: 5, hi: 13 },
        C: { bars: 8, prog: pg("0 3 6 4 0 3 4 0"), seed: 8304, lo: 6, hi: 13, start: 9 },
      },
      layers: [
        { role: "perc", kind: "anvil", pat: "..x...x.", vol: 0.22, on: "A A2 A3 C" },
        { role: "perc", kind: "anvil", pat: "x.....x.", vol: 0.14, on: "B" },
        { role: "perc", kind: "bodhran", pat: "x..x..x.", vol: 0.2, on: "I A A2 B A3 C O" },
        { role: "perc", kind: "jin", pat: ".x.x.x.x", vol: 0.05, on: "A2 A3 C" },
        { role: "osti", inst: "cellospic", vol: 0.36, pat: "x.xxx.x.", alt: 0, on: "I A A2 B A3 C", accent: 0.1, low: 1 },
        { role: "arp", inst: "harp", vol: 0.28, pat: [0, 2, 4, 2, 1, 3, 2, 1], oct: 12, on: "A2 A3 C", dur: 0.8 },
        { role: "lead", inst: "fiddle", vol: 0.46, oct: 0, on: "A A2 A3 C", legato: 0.8, a: 0.03 },
        { role: "harm", inst: "flute", vol: 0.2, oct: 12, shift: -2, on: "A3 C" },
        { role: "lead", inst: "flute", vol: 0.4, oct: 12, on: "B", legato: 0.9, a: 0.04 },
        { role: "counter", inst: "fiddle", vol: 0.26, oct: 0, on: "B" },
        { role: "bass", inst: "horn", vol: 0.24, hold: 1, oct: 0, on: "A2 B A3 C O", a: 0.08, tri: 1 },
        { role: "toll", inst: "bell", vol: 0.08, every: 2, up: 12, on: "A2 C" },
        { role: "riser", on: "A3", vol: 0.4 }, { role: "riser", on: "C", vol: 0.45 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, oct: 12, on: "A A2 A3 B C", a: 1.0 },
        { role: "bass", inst: "cellos", vol: 0.1, hold: 2, oct: -12, on: "A2 A3 C", a: 0.5 },
      ],
    },


    // ================= OT² 4.3 soundtrack =================
    // Calm board loop for the main game: a slow air, harp and soft fiddle, light bodhrán.
    board: {
      title: "Roads Between the Keeps", bpm: 76, steps: 6, root: 57, scale: "dorian", loopFrom: 1, seed: 71, wet: 0.7, gain: 0.85,
      form: ["I", "A", "A2", "B", "A3", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 3 0 0") },
        A: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 7101, lo: 1, hi: 8, start: 2, long: 1 },
        A2: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 7101, orn: 1, lo: 1, hi: 8, long: 1 },
        B: { bars: 8, prog: pg("0 5 3 6 0 5 3 0"), seed: 7202, scale: "minor", lo: 1, hi: 9, start: 4 },
        A3: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 7103, lo: 2, hi: 9, long: 1 },
      },
      layers: [
        { role: "drone", inst: "cellos", vol: 0.14, hold: 2, on: "I A A2 B A3 O" },
        { role: "arp", inst: "harp", vol: 0.42, pat: [0, 2, 1, 3, 1, 2], on: "I A A2 B A3 O", dur: 1.8 },
        { role: "pad", kind: "choir", vowel: "oo", voice: "f", vol: 0.2, hold: 2, oct: 12, on: "A2 B A3 O", a: 1.4 },
        { role: "counter", inst: "cellos", vol: 0.2, oct: 0, on: "B" },
        { role: "lead", inst: "flute", vol: 0.4, oct: 12, on: "A A2 A3", legato: 1, a: 0.08 },
        { role: "lead", inst: "fiddle", vol: 0.36, oct: 0, on: "B", legato: 0.98, a: 0.1 },
        { role: "harm", inst: "fiddle", vol: 0.18, shift: -2, on: "A3" },
        { role: "pad", inst: "vlns", vol: 0.09, hold: 2, on: "B A3 O", a: 1.1 },
        { role: "perc", kind: "timp", pat: "x.....", vol: 0.1, on: "A2 A3 B" },
      ],
    },
    // Intense layer for battle scenes and the late game: driving reel with bodhrán, low strings and horns.
    war: {
      title: "Charge of the Clans", bpm: 104, steps: 6, root: 50, scale: "dorian", loopFrom: 1, seed: 83, wet: 0.42, gain: 0.95,
      form: ["I", "A", "A2", "B", "A3", "B", "A2"],
      sec: {
        I: { bars: 2, prog: pg("0 0") },
        A: { bars: 8, prog: pg("0 0 6 6 0 0 3 6"), seed: 8301, lo: 2, hi: 10, start: 4 },
        A2: { bars: 8, prog: pg("0 0 6 6 0 0 3 6"), seed: 8301, orn: 1, lo: 2, hi: 10 },
        B: { bars: 8, prog: pg("0 5 3 6 0 5 6 0"), seed: 8402, scale: "minor", lo: 3, hi: 11, start: 7 },
        A3: { bars: 8, prog: pg("0 0 6 6 0 0 3 6"), seed: 8303, lo: 3, hi: 11 },
      },
      layers: [
        { role: "osti", inst: "cellospic", vol: 0.46, pat: "x.xx.x", low: 1, on: "I A A2 B A3" },
        { role: "drone", inst: "cellos", vol: 0.14, hold: 2, on: "I A A2 B A3" },
        { role: "perc", kind: "timp", pat: "x...x.", vol: 0.3, on: "I A A2 B A3" },
        { role: "perc", kind: "anvil", pat: "..x..x", vol: 0.14, on: "A2 B A3" },
        { role: "perc", kind: "timp", pat: "x.....", vol: 0.26, on: "A2 B A3" },
        { role: "perc", kind: "taiko", pat: "x..x..", vol: 0.22, on: "B A3" },
        { role: "lead", inst: "horn", vol: 0.56, oct: 0, on: "A A2 A3", legato: 0.9, a: 0.05 },
        { role: "lead", inst: "vlns", vol: 0.4, oct: 12, on: "B", legato: 1, a: 0.25 },
        { role: "harm", inst: "horn", vol: 0.28, shift: -2, on: "A2 A3" },
        { role: "bass", inst: "horn", vol: 0.26, hold: 1, on: "B A3", a: 0.08, tri: 1 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "m", vol: 0.22, hold: 2, on: "B A3", a: 0.5, lp: 2400 },
        { role: "riser", on: "B", vol: 0.5 }, { role: "riser", on: "A3", vol: 0.45 },
      ],
    },
    // Last Call setup / title: eerie, slow, detuned slide guitar over a low drone.
    lctitle: {
      title: "Last Call at the Crossroads", bpm: 60, steps: 8, root: 45, scale: "phryg", loopFrom: 1, seed: 91, wet: 0.85, gain: 1.8,
      form: ["I", "A", "A2", "B", "A3", "O"],
      sec: {
        I: { bars: 2, prog: pg("0 0") }, O: { bars: 4, prog: pg("0 1 0 0") },
        A: { bars: 8, prog: pg("0 0 1 0 0 5 1 0"), seed: 9101, lo: 3, hi: 10, start: 7, long: 1 },
        A2: { bars: 8, prog: pg("0 0 1 0 0 5 1 0"), seed: 9101, orn: 1, lo: 3, hi: 10, long: 1 },
        B: { bars: 8, prog: pg("0 1 0 6 5 1 0 1"), seed: 9202, scale: "harm", lo: 3, hi: 11, start: 5, long: 1 },
        A3: { bars: 8, prog: pg("0 0 1 0 0 5 1 0"), seed: 9103, lo: 4, hi: 11, long: 1 },
      },
      layers: [
        { role: "drone", inst: "cellos", vol: 0.38, hold: 4, on: "I A A2 B A3 O" },
        { role: "wind", vol: 0.095, on: "I A A2 B A3 O" },
        { role: "lead", inst: "pont", vol: 0.494, oct: 12, on: "A A2 B A3", long: 1, a: 0.5, legato: 1, peak: 1 },
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.494, hold: 2, on: "A2 B A3 O", a: 1.8, lp: 1800 },
        { role: "pad", inst: "pont", vol: 0.228, hold: 2, oct: 12, on: "B A3", a: 1.4, peak: 1 },
        { role: "crickets", vol: 0.067, on: "I A A2 B A3 O" },
        { role: "groan", vol: 0.133, on: "B A3" },
        { role: "toll", inst: "bell", vol: 0.19, every: 4, low: 1, on: "A2 B A3" },
      ],
    },
    // Last Call day: tense, sparse bayou. Slide guitar, crickets, low drones, a slow heartbeat pulse.
    lcday: {
      title: "Bayou Daylight", bpm: 72, steps: 8, root: 45, scale: "dorian", loopFrom: 1, seed: 95, wet: 0.7, gain: 0.9,
      form: ["I", "A", "A2", "B", "A3", "B", "A2"],
      sec: {
        I: { bars: 2, prog: pg("0 0") },
        A: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 9501, lo: 2, hi: 9, start: 4, long: 1 },
        A2: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 9501, orn: 1, lo: 2, hi: 9, long: 1 },
        B: { bars: 8, prog: pg("0 6 5 3 0 6 1 0"), seed: 9602, scale: "minor", lo: 2, hi: 10, start: 6, long: 1 },
        A3: { bars: 8, prog: pg("0 0 3 3 0 6 3 0"), seed: 9503, lo: 3, hi: 10, long: 1 },
      },
      layers: [
        { role: "drone", inst: "cellos", vol: 0.17, hold: 2, on: "I A A2 B A3" },
        { role: "crickets", vol: 0.04, on: "I A A2 B A3" },
        { role: "wind", vol: 0.035, on: "I A A2 B A3" },
        { role: "arp", inst: "harp", vol: 0.3, pat: [0, 2, 1, 3, 1, 2], on: "I A A3", dur: 1.6 },
        { role: "lead", inst: "flute", vol: 0.3, oct: 0, on: "A A2", legato: 1, a: 0.2, lp: 2200 },
        { role: "hb", vol: 0.16, pat: "x.......", on: "A2 B A3" },
        { role: "lead", inst: "fiddle", vol: 0.22, oct: 0, on: "B A3", legato: 1, a: 0.25, lp: 2400 },
        { role: "pad", inst: "vlns", vol: 0.07, hold: 2, on: "B", a: 1.2 },
      ],
    },
    // Last Call night: dark pulsing horror. Layers come in with the horde (p.lvl 0..3).
    lcnight: {
      title: "The Horde After Dark", bpm: 96, steps: 8, root: 43, scale: "phryg", loopFrom: 1, seed: 97, wet: 0.6, gain: 0.95,
      form: ["I", "A", "A2", "B", "A3", "B", "A2"],
      sec: {
        I: { bars: 2, prog: pg("0 0") },
        A: { bars: 8, prog: pg("0 0 1 0 0 0 1 0"), seed: 9701, lo: 4, hi: 11, start: 7 },
        A2: { bars: 8, prog: pg("0 0 1 0 0 0 1 0"), seed: 9701, orn: 1, lo: 4, hi: 11 },
        B: { bars: 8, prog: pg("0 1 0 1 5 1 0 1"), seed: 9802, scale: "harm", lo: 4, hi: 12, start: 8 },
        A3: { bars: 8, prog: pg("0 0 1 0 0 0 1 0"), seed: 9703, lo: 5, hi: 12 },
      },
      layers: [
        { role: "drone", inst: "cellos", vol: 0.2, hold: 2, on: "I A A2 B A3" },
        { role: "crickets", vol: 0.025, on: "I A" },
        { role: "hb", vol: 0.26, pat: "x...x...", on: "I A A2 B A3" },
        { role: "osti", inst: "cellospic", vol: 0.4, pat: "x.x.x.x.", low: 1, on: "A A2 B A3" },
        { role: "lead", inst: "fiddle", vol: 0.22, on: "A B", long: 1, a: 0.3, legato: 1, lp: 2200 },
        { role: "pad", inst: "pont", vol: 0.14, hold: 2, oct: 12, on: "A A2 B A3", a: 1.0, peak: 1 },
        { role: "lead", inst: "pont", vol: 0.22, oct: 12, on: "A2 B A3", long: 1, a: 0.4, legato: 1, peak: 1, minLvl: 1 },
        { role: "perc", kind: "taiko", pat: "x...x...", vol: 0.34, on: "A A2 B A3", minLvl: 1 },
        { role: "groan", vol: 0.08, on: "A2 B A3" },
        { role: "perc", kind: "taiko", pat: "..x...x.", vol: 0.3, on: "A2 B A3", minLvl: 1 },
        { role: "perc", kind: "timp", pat: "x.x.x.x.", vol: 0.2, on: "B A3", minLvl: 2 },
        { role: "kick", vol: 0.34, pat: "x...x.x.", on: "A2 B A3", minLvl: 2 },
        { role: "pad", kind: "choir", vowel: "aa", voice: "m", vol: 0.26, hold: 2, on: "B A3", a: 0.8, lp: 2200, minLvl: 2 },
        { role: "perc", kind: "taiko", pat: "x.xxx.xx", vol: 0.34, on: "A3 B", minLvl: 3 },
        { role: "lead", inst: "horn", vol: 0.3, on: "B A3", legato: 0.9, minLvl: 3 },
      ],
    },
    // ---- stingers (played once) ----
    victory: {
      title: "The Table Is Ours", bpm: 104, steps: 6, root: 55, scale: "mixo", loopFrom: 0, once: 1, seed: 5, wet: 0.6,
      form: ["A", "B"], sec: { A: { bars: 2, prog: pg("0 3") }, B: { bars: 3, prog: pg("4 0 0") } },
      layers: [
        { role: "sting", inst: "horn", vol: 0.5, notes: [[0, 0, 0, 2], [0, 2, 2, 2], [0, 4, 4, 2], [1, 0, 7, 6]], on: "A B" },
        { role: "sting", inst: "vlns", vol: 0.36, oct: 12, notes: [[0, 0, 0, 2], [0, 2, 2, 2], [0, 4, 4, 2], [1, 0, 7, 6]], on: "A B" },
        { role: "chord", inst: "vlns", vol: 0.22, bars: [2], on: "A B" },
        { role: "chord", inst: "cellos", vol: 0.2, oct: -12, bars: [0, 1, 2, 3, 4], on: "A B" },
        { role: "perc", kind: "timp", pat: "x..x.x", vol: 0.34, on: "A" }, { role: "perc", kind: "taiko", pat: "x.....x....x.....", vol: 0.4, on: "B" },
        { role: "toll", inst: "bell", vol: 0.16, every: 1, up: 12, on: "B" },
      ],
    },
    defeat: {
      title: "The Lantern Goes Out", bpm: 66, steps: 6, root: 50, scale: "minor", loopFrom: 0, once: 1, seed: 6, wet: 0.8,
      form: ["A", "B"], sec: { A: { bars: 2, prog: pg("0 5") }, B: { bars: 3, prog: pg("3 0 0") } },
      layers: [
        { role: "sting", inst: "horn", vol: 0.42, notes: [[0, 0, 4, 3], [0, 3, 3, 3], [1, 0, 2, 3], [2, 0, 0, 6]], on: "A B" },
        { role: "sting", inst: "cellos", vol: 0.4, oct: -12, notes: [[0, 0, 0, 6], [1, 0, 0, 6], [2, 0, 3, 4], [3, 0, 0, 10]], on: "A B" },
        { role: "chord", inst: "vlns", vol: 0.16, bars: [0, 1, 2, 3, 4], on: "A B" },
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.24, hold: 2, on: "A B", a: 1.2, lp: 1800 },
        { role: "perc", kind: "timp", pat: "x.....", vol: 0.3, on: "A" }, { role: "perc", kind: "taiko", pat: "......x...........", vol: 0.45, on: "B" },
      ],
    },
    lcwin: {
      title: "Rotors Over the Bayou", bpm: 92, steps: 6, root: 50, scale: "major", loopFrom: 0, once: 1, seed: 7, wet: 0.65,
      form: ["A", "B"], sec: { A: { bars: 2, prog: pg("0 5") }, B: { bars: 3, prog: pg("3 4 0") } },
      layers: [
        { role: "sting", inst: "horn", vol: 0.4, notes: [[0, 0, 0, 1], [0, 1, 2, 1], [0, 2, 4, 2], [0, 4, 5, 2], [1, 0, 7, 4], [2, 0, 7, 6], [3, 0, 9, 3], [4, 0, 7, 6]], on: "A B" },
        { role: "sting", inst: "vlns", vol: 0.36, notes: [[0, 0, 4, 3], [0, 3, 5, 3], [1, 0, 7, 6], [3, 0, 9, 3], [4, 0, 7, 6]], on: "A B" },
        { role: "chord", inst: "vlns", vol: 0.18, bars: [2], on: "A B" },
        { role: "chord", inst: "cellos", vol: 0.2, oct: -12, bars: [0, 1, 2, 3, 4], on: "A B" },
        { role: "perc", kind: "timp", pat: "x..x.x", vol: 0.3, on: "A B" },
        { role: "toll", inst: "bell", vol: 0.12, every: 1, up: 12, on: "B" },
      ],
    },
    lclose: {
      title: "Overrun", bpm: 60, steps: 6, root: 43, scale: "phryg", loopFrom: 0, once: 1, seed: 8, wet: 0.85,
      form: ["A", "B"], sec: { A: { bars: 2, prog: pg("0 1") }, B: { bars: 3, prog: pg("1 0 0") } },
      layers: [
        { role: "groan", vol: 0.16, on: "A B" },
        { role: "sting", inst: "cellos", vol: 0.42, oct: -12, notes: [[0, 0, 0, 6], [1, 0, 0, 6], [2, 0, 1, 6], [3, 0, 0, 10]], on: "A B" },
        { role: "sting", inst: "pont", vol: 0.3, notes: [[0, 2, 6, 4], [1, 2, 5, 4], [2, 0, 5, 5], [3, 0, 1, 8]], on: "A B" },
        { role: "pad", kind: "choir", vowel: "oo", voice: "m", vol: 0.28, hold: 2, on: "A B", a: 1.4, lp: 1600 },
        { role: "perc", kind: "taiko", pat: "x.....x.....", vol: 0.42, on: "A" }, { role: "perc", kind: "taiko", pat: "x.................", vol: 0.55, on: "B" },
        { role: "hb", vol: 0.3, pat: "x..x..", on: "B" },
      ],
    },
  };
  A.tracks = Object.keys(TRACKS).map((k) => ({ id: k, title: TRACKS[k].title }));
  A.trackInfo = (id) => { const T = TRACKS[id]; if (!T) return null; let bars = 0; for (const s of T.form) bars += T.sec[s].bars; return { bars, seconds: Math.round(bars * T.steps * 30 / T.bpm) }; };

  const songs = {};
  function compose(T) {
    const song = { sec: {} };
    for (const nm of Object.keys(T.sec)) {
      const s = T.sec[nm]; if (!s.seed) { song.sec[nm] = { s, sc: SC[s.scale || T.scale], root: s.root != null ? s.root : T.root }; continue; }
      const S = Object.assign({ scale: T.scale }, s);
      let mel = genMel(T, S, s.long ? "long" : "tune"); if (s.orn) mel = ornament(mel, s.seed);
      const ctr = genMel(T, Object.assign({}, S, { seed: s.seed + 77, lo: Math.max(0, (s.lo || 2) - 5), hi: Math.max(4, (s.hi || 11) - 4), start: 2 }), "long");
      song.sec[nm] = { s, sc: SC[S.scale], root: s.root != null ? s.root : T.root, mel, ctr };
    }
    return song;
  }
  const degM = (X, d) => X.root + X.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  // everything that sounds on one step: p = { T, song, bar (absolute), step, t, stepDur, sections: [name per absolute bar] }
  function playStep(p, tg) {
    const T = p.T, song = p.song, secName = p.secs[p.si], X = song.sec[secName], s = X.s, bi = p.bi, t = p.t, sd = p.sd;
    const prog = s.prog, ch = prog[bi % prog.length], barDur = sd * T.steps, steps = T.steps;
    const nextName = p.secs[(p.si + 1) % p.secs.length], lastBar = bi === s.bars - 1;
    const tones = [degM(X, ch), degM(X, ch + 2), degM(X, ch + 4), degM(X, ch + 7)];
    for (const L of T.layers) {
      if (!L.on.split(" ").includes(secName)) continue;
      if (L.minLvl && (p.lvl || 0) < L.minLvl) continue;
      const V = (L.vol || 0.3) * (p.gain || 1);
      switch (L.role) {
        case "lead": case "harm": case "counter": {
          const mel = L.role === "counter" ? X.ctr : X.mel; if (!mel) break;
          const inst = L.alt && secName === "A3" && p.loop % 2 ? L.alt : L.inst;
          for (const nt of mel[bi] || []) if (nt.s === p.step) {
            const d = nt.d + (L.shift || 0), m = degM(X, d) + (L.oct || 0), dur = nt.len * sd * (L.legato || 0.95);
            const vel = V * (nt.s === 0 ? 1 : 0.86);
            if (!smp(tg, inst, m, t, dur, vel, { a: L.a != null ? L.a : (inst === "flute" ? 0.05 : 0.04), r: L.r || (inst === "horn" ? 0.35 : 0.22), lp: L.lp, peak: L.peak ? [4200, 6] : null, pan: L.role === "harm" ? 0.25 : L.role === "counter" ? -0.25 : 0 })) {
              if (inst === "flute" || inst === "fiddle") flute(tg, m, t, dur, V * 0.3); else if (inst === "horn" || inst === "pont") horn(tg, m, t, dur, V * 0.22); else pluck(tg, m, t, dur, V * 0.3, 2600);
            }
          }
          break;
        }
        case "pad": if (p.step === 0 && bi % (L.hold || 1) === 0) {
          const nb = Math.min(L.hold || 1, s.bars - bi), dur = nb * barDur * 0.98, ms = tones.slice(0, 3).map((m) => m + (L.oct || 0));
          if (L.kind === "choir") choir(tg, ms.map((m) => (L.voice === "m" ? Math.min(m, 64) : m)), t, dur, V, { vowel: L.vowel, voice: L.voice, a: L.a, lp: L.lp });
          else { let ok = false; ms.forEach((m, i) => { ok = smp(tg, L.inst, m, t + i * 0.03, dur, V, { a: L.a || 0.8, r: 0.9, peak: L.peak ? [3800, 7] : null, pan: [-0.3, 0, 0.3][i] }) || ok; }); if (!ok) pad(tg, ms.map((m) => m - 12), t, dur, V * 0.2, "triangle"); }
        } break;
        case "arp": if (L.pat) { const k = L.pat[p.step % L.pat.length], m = tones[k % 4] + (L.oct || 0) + (k >= 4 ? 12 : 0); if (!smp(tg, "harp", m, t, 1, V * (p.step === 0 ? 1 : 0.75), { r: 0.4, pan: ((p.step % 3) - 1) * 0.2 })) pluck(tg, m, t, L.dur || 1.2, V * 0.12, 2400); } break;
        case "bass": if (p.step === 0 && bi % (L.hold || 1) === 0) {
          const nb = Math.min(L.hold || 1, s.bars - bi), m = tones[0] + (L.oct || 0), dur = nb * barDur * 0.98;
          if (!smp(tg, L.inst, m, t, dur, V, { a: L.a || 0.3, r: 0.6 })) bassNote(tg, m, t, dur * 0.4, V * 0.4);
          if (L.tri) smp(tg, L.inst, m + 6, t + 0.02, dur * 0.5, V * 0.4, { a: 0.4, r: 0.6 });
        } break;
        case "osti": { const c = L.pat[p.step]; if (c && c !== ".") {
          const alt = L.alt ? (p.step % 4 === 3 ? tones[2] : tones[0]) : tones[0], m = alt + (L.low ? 0 : 0) + 12 * (L.oct ? 1 : 0);
          if (!smp(tg, L.inst, m, t, sd * 0.9, V * (p.step === 0 ? 1.15 : 0.85), { cut: 1, r: 0.05 })) bassNote(tg, m - 12, t, sd * 0.8, V * 0.3);
        } } break;
        case "drone": if (p.step === 0 && bi % (L.hold || 2) === 0) {
          const nb = Math.min(L.hold || 2, s.bars - bi), dur = nb * barDur;
          const r1 = smp(tg, L.inst, tones[0] - 12, t, dur, V, { a: 1.4, r: 1.2 }); smp(tg, L.inst, tones[0] - 5, t + 0.05, dur, V * 0.6, { a: 1.8, r: 1.2 });
          if (!r1) pad(tg, [tones[0] - 12, tones[0] - 5], t, dur, V * 0.15, "triangle");
        } break;
        case "perc": { const c = L.pat[p.step % L.pat.length]; if (c && c !== ".") {
          const v = V;
          if (L.kind === "timp") timp(tg, t, v, tones[0] - (L.low ? 12 : 0) - 12 + (p.step % 2 ? 7 : 0));
          else if (L.kind === "taiko") taiko(tg, t, v);
          else if (L.kind === "anvil") anvil(tg, t, v, p.step % 2);
          else if (L.kind === "bodhran") bodhran(tg, t, v, p.step % 3 === 0);
          else if (L.kind === "jin") jingle(tg, t, v);
        } } break;
        case "toll": if (p.step === 0 && bi % (L.every || 2) === 0) {
          const m = tones[bi % 4 > 1 ? 2 : 0] + (L.up || 0) - (L.low ? 12 : 0) + 12;
          if (!smp(tg, "bell", m, t, 4, V, { r: 1.2, a: 0.004, rate: L.up ? 1 : 1 })) bell(tg, m, t, 2.4, V * 0.3);
        } break;
        // ---- OT² 4.3 roles ----
        case "gtr": { const c = L.pat[p.step % L.pat.length]; if (c && c !== ".") {
          const base = tones[0] - 12 + (L.oct || 0);
          if (c === "s") { [0, 2, 4].forEach((k, i) => guitar(tg, base + [0, X.sc[2], X.sc[4]][k === 0 ? 0 : k === 2 ? 1 : 2] + (i === 0 ? 0 : 12), t + i * 0.035, sd * 3, V * (i ? 0.7 : 1), { pan: L.pan })); }
          else guitar(tg, base, t, sd * 1.5, V, { pan: L.pan });
        } break; }
        case "slide": if (X.mel) { for (const nt of X.mel[bi] || []) if (nt.s === p.step) { const m = degM(X, nt.d) + (L.oct || 0); guitar(tg, m, t, nt.len * sd * 0.95, V, { slide: nt.len >= 3 ? 2 : 1, slideT: 0.18, pan: L.pan, lp: 3000 }); } break; }
        case "hb": { const c = L.pat[p.step % L.pat.length]; if (c && c !== ".") heartbeat(tg, t, V); break; }
        case "kick": { const c = L.pat[p.step % L.pat.length]; if (c && c !== ".") kick(tg, t, V); break; }
        case "crickets": if (p.step % 2 === 0 && Math.random() < 0.55) cricket(tg, t + Math.random() * sd, V, (Math.random() - 0.5) * 1.6); break;
        case "groan": if (p.step === 0 && p.bar % 4 === (L.off || 2) && Math.random() < 0.8) groan(tg, t + Math.random() * sd * 3, V, (Math.random() - 0.5) * 1.2); break;
        case "wind": if (p.step === 0 && bi % 2 === 0) windFx(tg, t, V, sd * steps * 2); break;
        case "sting": for (const [nb, ns, d, len] of L.notes) if (nb === p.bar && ns === p.step) {
          const m = degM(X, d) + (L.oct || 0), dur = len * sd;
          if (L.gtr) guitar(tg, m, t, dur, V, { bright: 1 });
          else if (L.slide) guitar(tg, m, t, dur, V, { slide: 3, slideT: 0.4, lp: 2600 });
          else if (!smp(tg, L.inst, m, t, dur, V, { a: L.inst === "horn" ? 0.06 : 0.04, r: 0.4 })) { if (L.inst === "horn") horn(tg, m, t, dur, V * 0.25); else flute(tg, m, t, dur, V * 0.3); }
        } break;
        case "chord": if (p.step === 0 && L.bars.includes(p.bar)) {
          let nb = 1; for (const b2 of L.bars) if (b2 > p.bar && !L.bars.includes(b2 - 1)) break;
          const dur = sd * steps * (L.hold || 2), ms = tones.slice(0, 3).map((m) => m + (L.oct || 0));
          ms.forEach((m, i) => { if (!smp(tg, L.inst, m, t + i * 0.03, dur, V, { a: 0.25, r: 1.2, pan: [-0.3, 0, 0.3][i] })) pad(tg, [m - 12], t, dur, V * 0.2, "triangle"); });
        } break;
        case "riser": if (lastBar && p.step === 0 && L.on.split(" ").includes(secName) && nextName !== secName) { /* handled by the previous bar */ } break;
      }
    }
    // swell into the next section: timpani roll across the last bar of sections marked with a riser layer
    if (lastBar && p.step === 0) {
      const R = T.layers.find((L) => L.role === "riser" && L.on.split(" ").includes(nextName));
      if (R) roll(tg, t + Math.max(0, barDur - 2.8), (R.vol || 0.5) * (p.gain || 1), 2.7);
    }
  }
  let timer = null, play = null, curCue = null;
  const LOOKAHEAD = 0.75; // 5.3.1: was 0.4 s; phones can stall the main thread for 150-350 ms per frame
  function sectionList(T) { return T.form.slice(); }
  function advance(p) {
    const T = p.T, X = p.song.sec[p.secs[p.si]];
    p.t += p.sd;
    if (++p.step >= T.steps) {
      p.step = 0; p.bi++;
      p.bar++;
      if (p.bi >= X.s.bars) { p.bi = 0; p.si++; if (T.once && p.si >= p.secs.length) { p.done = true; return; } if (p.si >= p.secs.length) { p.si = T.loopFrom || 0; p.loop = (p.loop || 0) + 1; } }
    }
  }
  function newPlay(id, T, startT, tg, gain) {
    return { id, T, song: songs[id] || (songs[id] = compose(T)), tg, t: startT, step: 0, bi: 0, si: 0, secs: sectionList(T), sd: 60 / T.bpm / 2, loop: 0, bar: 0, gain: gain || 1, lvl: intensity };
  }
  function fadeOutPlay(p, secs) {
    if (!p || p.faded) return; p.faded = true;
    if (p.timer) { clearInterval(p.timer); p.timer = null; }
    if (ctx) { const g = p.tg, t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); }
    setTimeout(() => { try { p.tg.disconnect(); } catch (e) {} }, secs * 1000 + 600);
  }
  // smooth crossfade: the old track keeps playing while it fades under the new one
  function startTrack(id, fade) {
    if (!TRACKS[id] || !ensure()) return;
    fade = fade || 2.2;
    if (play && !play.faded) fadeOutPlay(play, Math.max(0.8, fade * 0.9));
    const T = TRACKS[id];
    A.loadSamples();
    const tg = ctx.createGain(); tg.gain.value = 0.0001; tg.connect(musIn);
    tg.gain.exponentialRampToValueAtTime(T.gain || 1, ctx.currentTime + fade);
    const p = newPlay(id, T, ctx.currentTime + 0.12, tg, 1); p.deadline = ctx.currentTime + 4.5; p.started = false;
    play = p;
    p.timer = setInterval(() => {
      if (p.faded || !ctx || ctx.state !== "running") return;
      if (!p.started) { if (!banksSettled() && ctx.currentTime < p.deadline) return; p.started = true; p.t = Math.max(p.t, ctx.currentTime + 0.1); }
      p.lvl = intensity;
      let guard = 0;
      // 5.3.1: if the main thread stalled past the whole lookahead, the queued steps are already in the past and would all
      // fire at once (a stutter / bunched beat). Slide the timeline forward so the music carries on in time instead.
      if (p.started && p.t < ctx.currentTime - 0.03) { A.resyncs = (A.resyncs || 0) + 1; p.t = ctx.currentTime + 0.03; }
      while (!p.done && p.t < ctx.currentTime + LOOKAHEAD && guard++ < 96) { try { playStep(p, tg); } catch (e) { A.lastError = String(e && e.stack || e); } advance(p); }
      if (p.done && !p.faded) { fadeOutPlay(p, 1.6); if (play === p) play = null; }
    }, 60);
  }
  function stopTrack(fast) { if (play) { fadeOutPlay(play, fast ? 0.6 : 1.4); play = null; } }

  // ---------- OT² 4.3 adaptive music director ----------
  // Reads the screen, mode and phase from the page (no game-state changes) and crossfades between cues.
  let intensity = 0, gameReq = undefined, battleUntil = 0;
  const history = [];
  function lcNightInfo() {
    const wx = document.getElementById("wx");
    const night = !!(wx && wx.classList.contains("night"));
    const txt = (document.getElementById("wx-t") || {}).textContent || "";
    const m = txt.match(/Night\s+(\d+)/); const n = m ? +m[1] : 1;
    return { night, n };
  }
  const NEWCUE = { board: 1, war: 1, lctitle: 1, lcday: 1, lcnight: 1, victory: 1, defeat: 1, lcwin: 1, lclose: 1 };
  function scene() {
    const s = document.querySelector(".screen.open"), scr = s ? s.id : null, body = document.body, lc = body.classList.contains("lc");
    const inGame = body.classList.contains("in-game");
    if (scr === "result") {
      const win = document.getElementById("result").classList.contains("win");
      return { cue: lc ? (win ? "lcwin" : "lclose") : (win ? "victory" : "defeat"), mode: lc ? "lastcall" : "main", phase: "result", sting: true };
    }
    if (scr === "lastcall") return { cue: "lctitle", mode: "lastcall", phase: "setup" };
    const overlay = scr && ["menu", "howto", "audio", "credits"].includes(scr);
    if (inGame && (!scr || overlay)) {
      if (lc) {
        const N = lcNightInfo();
        if (N.night) { intensity = Math.max(0, Math.min(3, N.n - 1)); return { cue: "lcnight", mode: "lastcall", phase: "night", night: N.n, intensity }; }
        intensity = 0; return { cue: "lcday", mode: "lastcall", phase: "day" };
      }
      const bt = !!(window.OnyxBattle && window.OnyxBattle.active) || body.classList.contains("bt-on");
      if (bt) battleUntil = Date.now() + 14000;
      const turn = parseInt((document.getElementById("r-turn") || {}).textContent || "1", 10) || 1;
      const fac = gameReq && gameReq !== "tavern" && !NEWCUE[gameReq] ? gameReq : null;
      if (bt || Date.now() < battleUntil) { intensity = 2; return { cue: "war", mode: "main", phase: "battle", intensity }; }
      if (turn >= 12) { intensity = 1; return { cue: fac || "war", mode: "main", phase: "late", turn, intensity }; }
      intensity = 0; return { cue: "board", mode: "main", phase: "board", turn };
    }
    intensity = 0;
    return { cue: "tavern", mode: "main", phase: "menu" };
  }
  let curScene = null, curKey = null;
  function direct() {
    const sc = scene(); curScene = sc;
    const key = sc.sting ? sc.cue + ":" + ((document.getElementById("result-title") || {}).textContent || "") : sc.cue;
    if (key === curKey && (play || !A.unlocked || sc.sting)) return;
    const changed = key !== curKey;
    curKey = key; curCue = sc.cue; A.track = sc.cue;
    if (changed) { history.push({ cue: sc.cue, mode: sc.mode, phase: sc.phase, at: Math.round(performance.now()) }); if (history.length > 40) history.shift(); }
    if (!A.unlocked) return;
    startTrack(sc.cue, sc.sting ? 0.6 : 2.2);
  }
  setInterval(() => { try { direct(); } catch (e) { A.lastError = String(e && e.stack || e); } }, 350);
  A.music = function (id) {
    if (id && !TRACKS[id]) id = "tavern";
    gameReq = id || null;
    try { direct(); } catch (e) {}
  };
  A.playing = () => (play && !play.faded ? play.id : null);
  A.scene = () => Object.assign({}, curScene, { playing: A.playing(), unlocked: A.unlocked, ctx: ctx ? ctx.state : "none", samples: A.samplesReady(), history: history.slice(), error: A.lastError || null });
  A.level = () => { if (!meter) return null; const d = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(d); let s = 0, pk = 0; for (const v of d) { s += v * v; pk = Math.max(pk, Math.abs(v)); } return { rms: Math.sqrt(s / d.length), peak: pk }; };

  // Offline render of a theme (used to make preview files; never called in normal play).
  A._render = async function (id, secs, sr) {
    const T = TRACKS[id]; if (!T) return null;
    sr = sr || 44100;
    const oc = new OfflineAudioContext(2, Math.ceil(secs * sr), sr);
    const keep = { ctx, noiseBuf, musIn };
    ctx = oc; { const len = oc.sampleRate * 1.5; noiseBuf = oc.createBuffer(1, len, oc.sampleRate); const d = noiseBuf.getChannelData(0); let s = 1234567; for (let i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; } }
    try {
      for (const k of ["A", "B"]) if (bankState[k] !== 2) { const ab = await (await fetch(BANK_URL[k] + "?v=" + VER)).arrayBuffer(); const buf = await decode(oc, ab); for (const e of BANK_IDX[k]) (SMP[e.i] || (SMP[e.i] = [])).push({ buf, t: e.t, d: e.d, r: e.r, l: e.l, n: e.n }); bankState[k] = 2; }
      const comp = oc.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      const mg = oc.createGain(); mg.gain.value = 1; mg.connect(comp); comp.connect(oc.destination);
      const out = oc.createGain(); out.gain.value = T.gain || 1; out.connect(mg);
      musIn = musicChain(oc, out);
      const tg = oc.createGain(); tg.connect(musIn);
      const p = newPlay(id, T, 0.05, tg, 1);
      // fade in/out on the render
      tg.gain.setValueAtTime(0.0001, 0); tg.gain.exponentialRampToValueAtTime(1, 1.2); tg.gain.setValueAtTime(1, secs - 2.2); tg.gain.exponentialRampToValueAtTime(0.0001, secs - 0.05);
      while (p.t < secs && !p.done) { playStep(p, tg); advance(p); }
      const rendered = await oc.startRendering();
      return rendered;
    } finally { ctx = keep.ctx; noiseBuf = keep.noiseBuf; musIn = keep.musIn; }
  };
})();
