/* O'Neills Tavern Tactics 4.3: board atmosphere. Purely presentational: rippling water, drifting motes, fireflies and
   mist, a soft hex grid, warm tavern-table light for OT² and a moonlit parish for Last Call. Nothing here reads or writes
   rules. Graphics: Reduced (the juice.js "reduced" mode) keeps the grid and lighting but drops every moving particle.
   Colours stay gold, amber, ivory, emerald, lilac and green: never red. */
(function () {
  const X = (window.OnyxFX43 = {});
  const T3 = window.OnyxT3;
  let P = [], pKey = "";
  const rnd = (a, b) => a + Math.random() * (b - a);
  X.stats = { frames: 0, parts: 0 };
  // o = { ctx, now, lc, night, full, tiles: [{x, y, t, v}], view: {x0, y0, x1, y1}, R }
  X.grid = function (o) {
    if (!T3 || !o.tiles.length) return;
    const c = o.ctx, r = o.R - 0.8;
    c.save(); c.beginPath();
    for (const h of o.tiles) { const P6 = T3.pts(h.x, h.y, r); c.moveTo(P6[0][0], P6[0][1]); for (let i = 1; i < 6; i++) c.lineTo(P6[i][0], P6[i][1]); c.closePath(); }
    // 5.4: delicate recessed antique-gold etched hairlines so hand-painted terrain breathes while every hex stays crisp
    c.lineJoin = "round";
    // 7.7: OT2 hairlines fade to a whisper so neighbouring hexes read as one continuous painted board (still cached with the scene)
    c.lineWidth = 1.4; c.strokeStyle = o.lc ? "rgba(4,8,6,0.20)" : "rgba(8,16,8,0.07)"; c.stroke();
    c.lineWidth = 0.7; c.strokeStyle = o.lc ? "rgba(206,218,192,0.22)" : "rgba(232,198,118,0.09)"; c.stroke();
    c.restore();
  };
  X.water = function (o) {
    if (!o.full) return;
    const c = o.ctx, t = o.now / 1000;
    c.save(); c.lineCap = "round";
    for (const h of o.tiles) {
      if (h.t !== "w" && h.t !== "d" && h.t !== "m") continue;
      const W = T3.waterSpots(h.x, h.y, o.R, h.t), k = T3.K;
      for (let i = 0; i < (h.t === "m" ? 1 : 3); i++) { // slow ripples drifting across the surface
        const ph = (t * 0.22 + i / 3 + h.v * 0.13) % 1, rx = W.r * (0.25 + ph * 0.55), a = Math.sin(ph * Math.PI) * (o.lc ? 0.22 : 0.3);
        c.strokeStyle = o.lc ? "rgba(170,210,180," + a + ")" : "rgba(220,244,236," + a + ")"; c.lineWidth = 1.1;
        c.beginPath(); c.ellipse(W.x + Math.sin(t * 0.5 + i + h.v) * W.r * 0.18, W.y + (i - 1) * W.r * k * 0.3, rx, rx * k * 0.35, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      }
      if (h.t !== "m") { // 5.1: shoreline foam breathing along the bank
        const fa = 0.2 + 0.12 * Math.sin(t * 1.1 + h.v * 1.7);
        if (o.lc) { c.strokeStyle = "rgba(196,224,200," + fa + ")"; c.lineWidth = 1.6;
        c.beginPath(); const P6 = T3.pts(W.x, W.y, W.r * (0.97 + 0.02 * Math.sin(t * 0.8 + h.v))); P6.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.stroke(); }
      }
      // 7.8: animated caustic sun-glint + tiny golden diamond sparkle on water
      const gx = W.x - W.r * 0.28 + Math.sin(t * 0.7 + h.v) * W.r * 0.26, gy = W.y - W.r * k * 0.18 + Math.cos(t * 0.55 + h.v) * W.r * k * 0.1, ga = 0.22 + 0.16 * Math.sin(t * 1.3 + h.v * 2);
      c.drawImage(spr(o.lc ? "204,234,236" : "255,248,214", 0.55, false), gx - W.r * 0.42, gy - W.r * 0.22, W.r * 0.84, W.r * 0.44);
      const sp = Math.max(0, Math.sin(t * 2.4 + h.v * 3.1));
      if (sp > 0.65) {
        const sr = 2.2 * ((sp - 0.65) / 0.35);
        c.fillStyle = o.lc ? "rgba(220,246,240,0.85)" : "rgba(255,250,224,0.92)";
        c.beginPath(); c.moveTo(gx, gy - sr * 1.5); c.lineTo(gx + sr, gy); c.lineTo(gx, gy + sr * 1.5); c.lineTo(gx - sr, gy); c.closePath(); c.fill();
      }
    }
    c.restore();
  };
  function spawn(o, p) {
    const v = o.view, kind = p ? p.kind : 0;
    p = p || {};
    const T = o.tiles.length ? o.tiles[(Math.random() * o.tiles.length) | 0] : null; // drift up from ground the crew can see
    p.x = T ? T.x + rnd(-o.R, o.R) : rnd(v.x0, v.x1); p.y = T ? T.y + rnd(-o.R * 0.8, o.R * 0.3) : rnd(v.y0, v.y1); p.ph = Math.random() * 6.28; p.life = rnd(5000, 11000); p.t0 = o.now - (p.t0 === undefined ? Math.random() * p.life : 0);
    const roll = Math.random();
    p.kind = o.lc ? (roll < 0.55 ? "fly" : roll < 0.8 ? "mist" : "ember") : o.night ? (roll < 0.7 ? "fly" : "mist") : (roll < 0.75 ? "mote" : roll < 0.9 ? "ember" : "mist");
    p.s = p.kind === "mist" ? rnd(40, 90) : p.kind === "fly" ? rnd(1.4, 2.4) : rnd(0.8, 1.8);
    p.vx = p.kind === "mist" ? rnd(3, 7) : rnd(-6, 6); p.vy = p.kind === "ember" ? rnd(-14, -7) : rnd(-4, 2);
    return p;
  }
  // glow sprites, painted once per colour and stamped with drawImage (no per-frame gradients)
  const SPR = {};
  function spr(col, a0, soft) {
    const k = col + a0 + soft; if (SPR[k]) return SPR[k];
    const s = document.createElement("canvas"); s.width = s.height = 64; const x = s.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + col + "," + a0 + ")"); if (!soft) g.addColorStop(0.3, "rgba(" + col + "," + a0 * 0.35 + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (SPR[k] = s);
  }
  X.particles = function (o) {
    if (!o.full) { P.length = 0; return; }
    const key = (o.lc ? "L" : "O") + (o.night ? "n" : "d");
    const want = o.lc ? 44 : o.night ? 34 : 30;
    if (key !== pKey) { P = []; pKey = key; }
    while (P.length < want) P.push(spawn(o));
    const c = o.ctx, v = o.view;
    c.save();
    for (const p of P) {
      let e = o.now - p.t0; if (e > p.life || p.x < v.x0 - 120 || p.x > v.x1 + 120 || p.y < v.y0 - 120 || p.y > v.y1 + 120) { spawn(o, p); p.t0 = o.now; e = 0; }
      const f = e / p.life, a = Math.sin(f * Math.PI), s = e / 1000;
      const x = p.x + p.vx * s + Math.sin(s * 0.9 + p.ph) * 6, y = p.y + p.vy * s + Math.cos(s * 0.7 + p.ph) * 4;
      if (p.kind === "mist") {
        c.globalAlpha = a * (o.lc ? 1 : 0.7); c.drawImage(spr(o.lc ? "170,196,190" : "236,232,214", 0.1, true), x - p.s * 1.8, y - p.s * 0.45, p.s * 3.6, p.s * 0.9);
      } else {
        const blink = p.kind === "fly" ? 0.35 + 0.65 * Math.max(0, Math.sin(o.now / 380 + p.ph * 3)) : 1;
        const col = p.kind === "fly" ? (o.lc ? "196,255,150" : "232,246,150") : p.kind === "ember" ? "255,196,96" : "255,244,214";
        c.globalAlpha = a * blink * (p.kind === "mote" ? 0.55 : 0.9); c.globalCompositeOperation = "lighter";
        c.drawImage(spr(col, 1, false), x - p.s * 4, y - p.s * 4, p.s * 8, p.s * 8);
        c.globalCompositeOperation = "source-over";
      }
      c.globalAlpha = 1;
    }
    c.restore();
    X.stats.parts = P.length;
  };
  // 5.2: warm amber/gold firelight & lantern pools spilling from Taverns, Keeps, Roadside Taverns, and Last Call streetlamps (0% red)
  X.lights = function (o) {
    if (!o.full || !o.lamps || !o.lamps.length) return;
    const c = o.ctx, t = o.now / 1000;
    c.save();
    // 5.4: warm antique-gold lantern glow (source-over, never clips painted Tavern porches to white)
    c.globalCompositeOperation = "source-over";
    for (const L of o.lamps) {
      const flick = 0.92 + 0.08 * Math.sin(t * 5.2 + L.ph) * Math.cos(t * 3.1 + L.ph * 1.7);
      const rad = L.r * (o.night ? 1.32 : o.lc ? 1.12 : 1.05) * (0.96 + 0.04 * flick);
      const a = L.a * (o.night ? 0.85 : o.lc ? 0.62 : 0.55) * flick;
      c.globalAlpha = Math.min(0.36, a);
      c.drawImage(spr(L.col || "255,204,102", 0.52, true), L.x - rad, L.y - rad * 0.74, rad * 2, rad * 1.48);
      c.globalAlpha = Math.min(0.26, a * 0.65);
      c.drawImage(spr("255,218,128", 0.58, false), L.x - rad * 0.26, L.y - rad * 0.21, rad * 0.52, rad * 0.42);
    }
    c.restore();
  };
  // 5.2: diagonal golden sunbeams in clear daytime OT², soft drifting mist/moonbeams at night or Last Call bayou
  let BEAM = null;
  function beam() { // 5.3.1: silky feathered golden shaft, baked once
    if (BEAM) return BEAM;
    const b = document.createElement("canvas"); b.width = 128; b.height = 4; const x = b.getContext("2d");
    const g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(255,242,190,0)");
    g.addColorStop(0.5, "rgba(255,240,182,0.065)");
    g.addColorStop(1, "rgba(255,242,190,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 4);
    return (BEAM = b);
  }
  X.sunbeams = function (o) {
    if (!o.full) return;
    const c = o.ctx, v = o.view, t = o.now / 1000;
    const w = v.x1 - v.x0, h = v.y1 - v.y0;
    if (w <= 0 || h <= 0) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    if (!o.lc && !o.night) {
      // 5.2: silky feathered diagonal warm golden sunbeams (soft radial-feathered shafts, no hard edges)
      for (let i = 0; i < 3; i++) {
        const bx = v.x0 + w * (0.18 + i * 0.32) + Math.sin(t * 0.14 + i * 2.1) * 32;
        const bw = w * (0.24 + (i % 2) * 0.06);
        c.save();
        c.translate(bx, v.y0 + h * 0.45);
        c.rotate(-0.38);
        // 5.3.1: the shaft is a baked sprite (painted once) instead of a fresh linear gradient every frame
        c.drawImage(beam(), -bw / 2, -h * 0.85, bw, h * 1.7);
        c.restore();
      }
    } else {
      // soft drifting moonlit/bayou mist bands
      for (let i = 0; i < 3; i++) {
        const mx = v.x0 + ((t * (10 + i * 4) + i * 310) % (w + 360)) - 180;
        const my = v.y0 + h * (0.2 + i * 0.3);
        c.globalAlpha = o.lc ? 0.14 : 0.11;
        c.drawImage(spr(o.lc ? "168,208,194" : "196,216,238", 0.38, true), mx - 220, my - 70, 440, 140);
      }
    }
    c.restore();
  };
  // screen-space light: warm lamplight over the tavern table, or moonlight over the drowned parish. A CSS layer over the
  // board canvas (composited by the GPU, so it costs the canvas nothing); only its class changes, and only when needed.
  let LE = null, LK = "";
  X.light = function (lc, night, on) {
    const k = on ? (lc ? "lc" : "ot") + (night ? " night" : "") : "off";
    if (k === LK) return; LK = k;
    if (!LE) { LE = document.createElement("div"); LE.id = "fx43light"; LE.setAttribute("aria-hidden", "true"); const b = document.getElementById("board"); if (b && b.parentNode) b.parentNode.insertBefore(LE, b.nextSibling); else document.body.appendChild(LE); }
    LE.className = k;
  };
})();
