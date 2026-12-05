/* O'Neills Onyx: sound and music. Everything is synthesized live with WebAudio, no audio files.
   Two buses (music, effects) under a master gain. Nothing plays until the first tap or key press. */
(function () {
  const KEY = "onyx-audio";
  const A = (window.OnyxAudio = { on: true, unlocked: false, track: null });
  let st = { music: 0.45, sfx: 0.8, mute: false };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") st = Object.assign(st, s); } catch (e) {}
  const clamp = (v) => Math.max(0, Math.min(1, +v || 0));
  st.music = clamp(st.music); st.sfx = clamp(st.sfx); st.mute = !!st.mute;
  A.on = !st.mute;
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null, meter = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const curve = (v) => v * v; // slider feels even to the ear
  function applyVols() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(st.mute ? 0 : 1, t, 0.05);
    sfxBus.gain.setTargetAtTime(curve(st.sfx) * 0.9, t, 0.05);
    musBus.gain.setTargetAtTime(curve(st.music) * 2.8, t, 0.08);
  }
  function ensure() {
    if (!A.unlocked) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC({ latencyHint: "interactive" }); } catch (e) { ctx = new AC(); }
      master = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 3;
      master.connect(comp); comp.connect(ctx.destination);
      meter = ctx.createAnalyser(); meter.fftSize = 2048; comp.connect(meter);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.connect(master);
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
    click(t) { tone(B(), 880, t, 0.045, "triangle", 0.07); noise(B(), t, 0.02, 0.05, "highpass", 4000); },
    select(t) { pluck(B(), 76, t, 0.18, 0.12); pluck(B(), 83, t + 0.05, 0.2, 0.08); },
    dice(t) { for (let i = 0; i < 6; i++) noise(B(), t + i * 0.085 + Math.random() * 0.03, 0.05, 0.32 - i * 0.04, "bandpass", 2600 + Math.random() * 1600, 3); },
    land(t) { noise(B(), t, 0.08, 0.35, "bandpass", 1800, 2); tone(B(), 220, t, 0.12, "sine", 0.12); },
    hit(t) { noise(B(), t, 0.14, 0.5, "bandpass", 700, 0.8); tone(B(), 130, t, 0.18, "sine", 0.28, 55); noise(B(), t, 0.05, 0.2, "highpass", 3000); },
    miss(t) { noise(B(), t, 0.26, 0.2, "bandpass", 2600, 0.5); tone(B(), 500, t, 0.2, "sine", 0.03, 300); },
    crit(t) { noise(B(), t, 0.16, 0.5, "bandpass", 900, 1); tone(B(), 100, t, 0.3, "sine", 0.3, 45); [76, 79, 83, 88].forEach((m, i) => pluck(B(), m, t + 0.06 + i * 0.06, 0.4, 0.11, 5000)); },
    coin(t) { tone(B(), 1568, t, 0.08, "square", 0.04); tone(B(), 2093, t + 0.07, 0.18, "square", 0.04); },
    build(t) { [0, 0.13, 0.26].forEach((w) => { noise(B(), t + w, 0.07, 0.35, "bandpass", 450, 2); tone(B(), 170, t + w, 0.09, "sine", 0.14); }); },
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
    try { S[name](ctx.currentTime + 0.01); } catch (e) {}
  };
  A.sfxNames = Object.keys(S);

  // ---------- music ----------
  // Each track: tempo, steps per bar (eighth notes), key, scale, a chord per bar and an arrangement.
  // Melodies are generated once from a fixed seed, so every loop sounds the same and feels composed.
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], phryg: [0, 1, 3, 5, 7, 8, 10] };
  const TRACKS = {
    tavern:  { title: "The Hearth and the Tankard", bpm: 108, steps: 6, root: 62, scale: "mixo", prog: [0, 6, 0, 4, 0, 6, 3, 4], lead: "pluck", lead2: "flute", bass: [0, 3], drum: { low: "x.....", hi: "...x..", jin: ".x.x.x" }, seed: 11, rate: 0.72 },
    humans:  { title: "Banners Over the Keep", bpm: 100, steps: 8, root: 62, scale: "major", prog: [0, 3, 4, 0, 5, 3, 4, 4], lead: "horn", lead2: "pluck", bass: [0, 4], drum: { low: "x...x...", hi: "..x...xx", jin: "" }, seed: 23, rate: 0.6 },
    elves:   { title: "Moonwell Glade", bpm: 84, steps: 6, root: 57, scale: "dorian", prog: [0, 3, 0, 6, 0, 3, 4, 0], lead: "flute", lead2: "harp", arp: true, bass: [0], drum: { low: "x.....", hi: "", jin: "....x." }, seed: 37, rate: 0.55 },
    orcs:    { title: "Ironjaw Drums", bpm: 92, steps: 8, root: 52, scale: "phryg", prog: [0, 0, 1, 0, 0, 6, 1, 0], lead: "horn", lead2: null, bass: [0, 3, 4, 7], drum: { low: "x..x.xx.", hi: "....x..x", stomp: "x.......", jin: "" }, seed: 41, rate: 0.42, low: true },
    undead:  { title: "The Barrow Spire", bpm: 66, steps: 8, root: 50, scale: "minor", prog: [0, 5, 3, 4, 0, 5, 1, 4], lead: "bell", lead2: "flute", bass: [0], drum: { low: "x.......", hi: "", jin: "" }, seed: 53, rate: 0.35, padType: "triangle" },
  };
  A.tracks = Object.keys(TRACKS).map((k) => ({ id: k, title: TRACKS[k].title }));
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function compose(T) {
    const R = rng(T.seed), sc = SC[T.scale], n = T.prog.length, steps = T.steps;
    const deg = (d) => T.root + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    // rhythm of one bar: which steps start a note
    const rhy = () => { const r = []; for (let i = 0; i < steps; i++) r.push(i === 0 || (i % 2 === 0 ? R() < 0.55 + T.rate * 0.3 : R() < T.rate * 0.45)); return r; };
    const phrase = (start) => {
      let d = start; const bars = [];
      for (let b = 0; b < n; b++) {
        const ch = T.prog[b], tones = [ch, ch + 2, ch + 4], r = rhy(), notes = [];
        for (let i = 0; i < steps; i++) {
          if (!r[i]) continue;
          if (i === 0) { let best = tones[0] + 7; for (const tt of [tones[0], tones[1], tones[2], tones[0] + 7, tones[1] + 7]) if (Math.abs(tt - d) < Math.abs(best - d)) best = tt; d = best; }
          else d += R() < 0.5 ? (R() < 0.5 ? 1 : -1) : (R() < 0.5 ? 2 : -2);
          d = Math.max(2, Math.min(11, d));
          let len = 1; while (i + len < steps && !r[i + len]) len++;
          notes.push({ s: i, d, len });
        }
        bars.push(b === n - 1 ? [{ s: 0, d: start > 6 ? 4 : 7, len: steps }] : notes);
      }
      return { bars, deg };
    };
    return { A: phrase(4), B: phrase(9), deg };
  }
  const songs = {};
  let timer = null, play = null;
  function startTrack(id) {
    stopTrack(true);
    if (!TRACKS[id] || !ensure()) return;
    const T = TRACKS[id], song = songs[id] || (songs[id] = compose(T));
    const tg = ctx.createGain(); tg.gain.value = 0.0001; tg.connect(musBus);
    tg.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5);
    const stepDur = 60 / T.bpm / 2;
    play = { id, T, song, tg, next: ctx.currentTime + 0.15, bar: 0, step: 0 };
    const form = ["A", "A", "B", "A"];
    timer = setInterval(() => {
      if (!play || !ctx || ctx.state !== "running") return;
      const p = play;
      while (p.next < ctx.currentTime + 0.35) {
        const n = T.prog.length, sec = form[Math.floor(p.bar / n) % form.length], bi = p.bar % n;
        const ph = song[sec], notes = ph.bars[bi], t = p.next, ch = T.prog[bi], rootM = song.deg(ch) - 12;
        // chord bed and bass on the downbeat
        if (p.step === 0) {
          pad(tg, [song.deg(ch) - 12, song.deg(ch + 2) - 12, song.deg(ch + 4) - 12], t, stepDur * T.steps * 0.95, T.low ? 0.03 : 0.022, T.padType);
          T.bass.forEach((s) => { if (s < T.steps) bassNote(tg, rootM - 12, t + s * stepDur, stepDur * 1.6, T.low ? 0.13 : 0.09); });
        }
        const has = (pat) => pat && pat[p.step] === "x";
        if (has(T.drum.low)) drumLow(tg, t, T.low ? 0.32 : 0.2);
        if (has(T.drum.hi)) drumHi(tg, t, 0.1);
        if (has(T.drum.jin)) jingle(tg, t, 0.06);
        if (has(T.drum.stomp)) stomp(tg, t, 0.28);
        if (T.arp && p.step % 2 === 0) { const a = [ch, ch + 2, ch + 4, ch + 7][(p.step / 2) % 4]; pluck(tg, song.deg(a), t, stepDur * 2.5, 0.05, 2400); }
        for (const nt of notes) if (nt.s === p.step) {
          const m = song.deg(nt.d) + (T.low ? -12 : 0), dur = nt.len * stepDur;
          const lead = sec === "B" && T.lead2 ? T.lead2 : T.lead, vol = 0.085;
          if (lead === "pluck" || lead === "harp") pluck(tg, m, t, Math.max(0.3, dur * 1.3), vol, lead === "harp" ? 2200 : 3400);
          else if (lead === "flute") flute(tg, m + (T.root < 55 ? 12 : 0), t, dur, vol * 0.75);
          else if (lead === "horn") horn(tg, m, t, dur * 0.95, vol * 0.7);
          else if (lead === "bell") bell(tg, m + 12, t, dur * 3, vol * 0.7);
        }
        p.next += stepDur;
        if (++p.step >= T.steps) { p.step = 0; p.bar++; }
      }
    }, 90);
  }
  function stopTrack(fast) {
    if (timer) { clearInterval(timer); timer = null; }
    if (play && ctx) { const g = play.tg, t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + (fast ? 0.6 : 1.2)); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1500); }
    play = null;
  }
  // Pick a track ("tavern", "humans", "elves", "orcs", "undead") or null for silence.
  A.music = function (id) {
    if (id && !TRACKS[id]) id = "tavern";
    if (A.track === id && (play || !A.unlocked)) return;
    A.track = id || null;
    if (!A.unlocked) return;
    if (!id) stopTrack(false); else startTrack(id);
  };
  A.playing = () => (play ? play.id : null);
  // output level (rms, peak) for tests and a future meter
  A.level = () => { if (!meter) return null; const d = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(d); let s = 0, pk = 0; for (const v of d) { s += v * v; pk = Math.max(pk, Math.abs(v)); } return { rms: Math.sqrt(s / d.length), peak: pk }; };
})();
