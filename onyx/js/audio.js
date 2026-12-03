/* O'Neills Onyx — tiny synthesized sound kit. Off by default. */
(function () {
  const A = (window.OnyxAudio = { on: false });
  let ctx = null, master = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  A.setOn = function (v) { A.on = !!v; if (A.on) ensure(); try { localStorage.setItem("onyx-sound", A.on ? "1" : "0"); } catch (e) {} };
  function tone(freq, dur, type, vol, when, glideTo) {
    const c = ctx, t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, when, freq, q) {
    const c = ctx, t = c.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 2400; f.Q.value = q || 1.2;
    const g = c.createGain(); g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const S = {
    click() { tone(660, 0.06, "triangle", 0.08); },
    select() { tone(520, 0.08, "triangle", 0.1); tone(780, 0.08, "triangle", 0.06, 0.04); },
    dice() { for (let i = 0; i < 6; i++) noise(0.05, 0.35 - i * 0.04, i * 0.09 + Math.random() * 0.03, 2600 + Math.random() * 1600, 3); },
    land() { noise(0.08, 0.4, 0, 1800, 2); tone(220, 0.12, "sine", 0.12); },
    hit() { noise(0.12, 0.5, 0, 700, 0.8); tone(110, 0.18, "sine", 0.25, 0, 60); },
    miss() { noise(0.22, 0.18, 0, 3200, 0.6); },
    crit() { [784, 988, 1319].forEach((f, i) => tone(f, 0.35, "triangle", 0.12, i * 0.07)); noise(0.12, 0.4, 0, 900, 1); },
    coin() { tone(1318, 0.09, "square", 0.05); tone(1760, 0.16, "square", 0.045, 0.07); },
    build() { [0, 0.12, 0.24].forEach((w) => { noise(0.06, 0.35, w, 500, 2); tone(180, 0.08, "sine", 0.12, w); }); },
    level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "triangle", 0.11, i * 0.09)); },
    heal() { [440, 554, 659].forEach((f, i) => tone(f, 0.45, "sine", 0.09, i * 0.06)); },
    horn() { tone(196, 0.5, "sawtooth", 0.05); tone(294, 0.7, "sawtooth", 0.045, 0.25); },
    step() { noise(0.04, 0.12, 0, 900, 1.5); },
    win() { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.8, "triangle", 0.1, i * 0.13)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.7, "sine", 0.12, i * 0.22)); },
  };
  A.play = function (name) { if (!A.on || !ensure() || !S[name]) return; try { S[name](); } catch (e) {} };
})();
