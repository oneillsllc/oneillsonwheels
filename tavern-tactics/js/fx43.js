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
    c.lineWidth = 2.2; c.strokeStyle = o.lc ? "rgba(0,0,0,0.20)" : "rgba(10,20,10,0.20)"; c.stroke();
    c.lineWidth = 0.9; c.strokeStyle = o.lc ? "rgba(196,214,200,0.16)" : "rgba(250,226,160,0.20)"; c.stroke();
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
      const gx = W.x - W.r * 0.3 + Math.sin(t * 0.7 + h.v) * W.r * 0.25, ga = 0.18 + 0.12 * Math.sin(t * 1.3 + h.v * 2); // a glint that wanders
      const g = c.createRadialGradient(gx, W.y - W.r * k * 0.2, 0, gx, W.y - W.r * k * 0.2, W.r * 0.35); g.addColorStop(0, (o.lc ? "rgba(210,230,240," : "rgba(255,250,230,") + ga + ")"); g.addColorStop(1, "rgba(255,250,230,0)");
      c.fillStyle = g; c.beginPath(); c.ellipse(gx, W.y - W.r * k * 0.2, W.r * 0.35, W.r * 0.35 * k * 0.4, 0, 0, 7); c.fill();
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
        const g = c.createRadialGradient(x, y, 0, x, y, p.s); const al = (o.lc ? 0.10 : 0.07) * a; g.addColorStop(0, (o.lc ? "rgba(170,196,190," : "rgba(236,232,214,") + al + ")"); g.addColorStop(1, "rgba(200,210,200,0)");
        c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1.8, 0.45); c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.restore(); c.fill();
      } else {
        const blink = p.kind === "fly" ? 0.35 + 0.65 * Math.max(0, Math.sin(o.now / 380 + p.ph * 3)) : 1;
        const col = p.kind === "fly" ? (o.lc ? "196,255,150" : "232,246,150") : p.kind === "ember" ? "255,196,96" : "255,244,214";
        const al = a * blink * (p.kind === "mote" ? 0.55 : 0.9);
        c.globalCompositeOperation = "lighter";
        const g = c.createRadialGradient(x, y, 0, x, y, p.s * 4); g.addColorStop(0, "rgba(" + col + "," + al + ")"); g.addColorStop(0.3, "rgba(" + col + "," + al * 0.35 + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
        c.fillStyle = g; c.beginPath(); c.arc(x, y, p.s * 4, 0, 7); c.fill();
        c.globalCompositeOperation = "source-over";
      }
    }
    c.restore();
    X.stats.parts = P.length;
  };
  // screen-space light: warm lamplight over the tavern table, or moonlight over the drowned parish
  let LG = null, LGk = "";
  X.light = function (ctx, w, h, dpr, lc, night) {
    const k = w + "x" + h + (lc ? "L" : "O") + (night ? "n" : "d");
    if (k !== LGk) {
      LGk = k; LG = document.createElement("canvas"); LG.width = Math.max(1, Math.round(w / 2)); LG.height = Math.max(1, Math.round(h / 2));
      const c = LG.getContext("2d"), W = LG.width, H = LG.height;
      if (lc) {
        const m = c.createRadialGradient(W * 0.82, -H * 0.1, 0, W * 0.82, -H * 0.1, Math.max(W, H) * 0.9); m.addColorStop(0, night ? "rgba(170,200,230,0.16)" : "rgba(190,214,230,0.08)"); m.addColorStop(1, "rgba(170,200,230,0)");
        c.fillStyle = m; c.fillRect(0, 0, W, H);
      } else {
        const m = c.createRadialGradient(W * 0.38, H * 0.3, 0, W * 0.38, H * 0.3, Math.max(W, H) * 0.75); m.addColorStop(0, night ? "rgba(255,214,140,0.06)" : "rgba(255,226,160,0.10)"); m.addColorStop(1, "rgba(255,226,160,0)");
        c.fillStyle = m; c.fillRect(0, 0, W, H);
      }
      const v = c.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.78);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, lc ? "rgba(2,8,10,0.5)" : "rgba(14,8,2,0.38)");
      c.fillStyle = v; c.fillRect(0, 0, W, H);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(LG, 0, 0, w * dpr, h * dpr); ctx.restore();
  };
})();
