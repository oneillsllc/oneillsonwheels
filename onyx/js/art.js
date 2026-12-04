/* O'Neills Onyx — procedural tabletop art: onyx slab, gold-inlaid knotwork, terrain tiles and pewter/enamel tokens. */
(function () {
  const Art = (window.OnyxArt = {});
  const SQ3 = Math.sqrt(3);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  Art.reseed = (s) => (seed = s || 7);
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  Art.mk = mk;

  // ---------- noise ----------
  let NOISE = null;
  function noise() {
    if (NOISE) return NOISE;
    const S = 256, out = mk(S, S), o = out.getContext("2d");
    o.fillStyle = "#808080"; o.fillRect(0, 0, S, S);
    [[8, 0.5], [24, 0.35], [64, 0.25], [256, 0.18]].forEach(([n, a]) => {
      const c = mk(n, n), x = c.getContext("2d"), d = x.createImageData(n, n);
      for (let i = 0; i < n * n; i++) { const v = (Math.random() * 255) | 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
      x.putImageData(d, 0, 0);
      o.globalAlpha = a; o.imageSmoothingEnabled = true; o.drawImage(c, 0, 0, S, S);
    });
    o.globalAlpha = 1;
    return (NOISE = out);
  }
  Art.noise = noise;

  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (Math.PI / 180) * (60 * i - 30); const px = x + r * Math.cos(a), py = y + r * Math.sin(a); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath();
  }
  Art.hexPath = hexPath;

  // ---------- onyx slab ----------
  function onyx(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#0b0d0c"); g.addColorStop(0.5, "#060707"); g.addColorStop(1, "#0a0c0b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // banded veins, the way real onyx carries them
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const x0 = rnd() * w * 1.4 - w * 0.2, y0 = rnd() * h;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      let x = x0, y = y0;
      const segs = 4 + ((rnd() * 4) | 0);
      for (let s = 0; s < segs; s++) {
        const nx = x + (rnd() * 0.5 + 0.2) * w * 0.4, ny = y + (rnd() - 0.45) * h * 0.18;
        ctx.bezierCurveTo(x + (nx - x) * 0.3, y + (rnd() - 0.5) * 120, x + (nx - x) * 0.7, ny + (rnd() - 0.5) * 120, nx, ny);
        x = nx; y = ny;
      }
      const fine = rnd() < 0.7;
      ctx.strokeStyle = fine ? `rgba(200,210,195,${0.025 + rnd() * 0.05})` : `rgba(40,70,52,${0.08 + rnd() * 0.1})`;
      ctx.lineWidth = fine ? 0.6 + rnd() * 1.4 : 6 + rnd() * 22;
      ctx.filter = fine ? "none" : "blur(6px)";
      ctx.stroke();
    }
    ctx.filter = "none";
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.08; ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(noise(), 0, 0, w, h); ctx.restore();
    // polish
    const s = ctx.createLinearGradient(0, 0, w * 0.6, h);
    s.addColorStop(0, "rgba(255,255,240,0.07)"); s.addColorStop(0.35, "rgba(255,255,240,0.0)"); s.addColorStop(0.62, "rgba(255,255,240,0.025)"); s.addColorStop(0.7, "rgba(255,255,240,0)");
    ctx.fillStyle = s; ctx.fillRect(0, 0, w, h);
  }

  // ---------- braided gold inlay along a rounded-rect ----------
  function rectPathPoints(x, y, w, h, step) {
    const pts = [];
    const L = 2 * (w + h);
    for (let d = 0; d < L; d += step) {
      let px, py, nx, ny;
      if (d < w) { px = x + d; py = y; nx = 0; ny = -1; }
      else if (d < w + h) { px = x + w; py = y + d - w; nx = 1; ny = 0; }
      else if (d < 2 * w + h) { px = x + w - (d - w - h); py = y + h; nx = 0; ny = 1; }
      else { px = x; py = y + h - (d - 2 * w - h); nx = -1; ny = 0; }
      pts.push([px, py, nx, ny, d]);
    }
    return pts;
  }
  function braid(ctx, x, y, w, h, amp, period) {
    const step = 2;
    const pts = rectPathPoints(x, y, w, h, step);
    const strand = (phase) => pts.map(([px, py, nx, ny, d]) => { const o = Math.sin((d / period) * Math.PI * 2 + phase) * amp; return [px + nx * o, py + ny * o, d]; });
    const A = strand(0), B = strand(Math.PI);
    const seg = (S, from, to) => { ctx.beginPath(); let st = false; for (const p of S) { if (p[2] < from || p[2] > to) continue; st ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); st = true; } };
    const paint = (S, from, to) => {
      seg(S, from, to); ctx.strokeStyle = "#1b1407"; ctx.lineWidth = amp * 0.95; ctx.stroke();
      seg(S, from, to); ctx.strokeStyle = "#9a7735"; ctx.lineWidth = amp * 0.7; ctx.stroke();
      seg(S, from, to); ctx.strokeStyle = "#d2ac5c"; ctx.lineWidth = amp * 0.42; ctx.stroke();
      ctx.save(); ctx.translate(-0.6, -0.8); seg(S, from, to); ctx.strokeStyle = "rgba(255,244,207,0.55)"; ctx.lineWidth = amp * 0.12; ctx.stroke(); ctx.restore();
    };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const L = 2 * (w + h);
    paint(B, 0, L); paint(A, 0, L);
    // re-lay B on top at every other crossing: classic over-under
    const half = period / 2;
    for (let d = half * 0.5, k = 0; d < L; d += half, k++) { if (k % 2 === 0) paint(B, d - half * 0.48, d + half * 0.48); }
  }

  Art.board = function (W, H, scale, M, hexes, R) {
    Art.reseed(4242);
    const c = mk(W * scale, H * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    // slab body with rounded corners
    const rr = 34;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, rr); ctx.clip();
    onyx(ctx, W, H);
    ctx.restore();
    // bevelled rim
    ctx.save();
    ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, rr);
    ctx.lineWidth = 8; const rim = ctx.createLinearGradient(0, 0, W, H);
    rim.addColorStop(0, "rgba(255,250,230,0.22)"); rim.addColorStop(0.5, "rgba(255,255,255,0.03)"); rim.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.strokeStyle = rim; ctx.stroke();
    ctx.restore();
    // channel cut for the inlay
    const inset = 30;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(inset - 13, inset - 13, W - 2 * inset + 26, H - 2 * inset + 26, 18);
    ctx.lineWidth = 26; ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.stroke();
    ctx.restore();
    braid(ctx, inset, inset, W - 2 * inset, H - 2 * inset, 9, 34);
    // thin gold fillets either side of the braid
    ctx.strokeStyle = "rgba(154,119,53,0.9)"; ctx.lineWidth = 1.4;
    ctx.strokeRect(inset - 15, inset - 15, W - 2 * inset + 30, H - 2 * inset + 30);
    ctx.strokeRect(inset + 15, inset + 15, W - 2 * inset - 30, H - 2 * inset - 30);
    // corner knots
    const knot = Art.images.knot;
    if (knot) {
      const ks = 66;
      [[inset, inset], [W - inset, inset], [inset, H - inset], [W - inset, H - inset]].forEach(([x, y]) => {
        ctx.save();
        ctx.fillStyle = "#070807"; ctx.beginPath(); ctx.arc(x, y, ks * 0.52, 0, 7); ctx.fill();
        ctx.strokeStyle = "#9a7735"; ctx.lineWidth = 2; ctx.stroke();
        ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
        ctx.drawImage(knot, x - ks / 2, y - ks / 2, ks, ks);
        ctx.restore();
      });
    }
    // terrain tiles
    for (const hx of hexes) tile(ctx, hx.x, hx.y, R, hx.t, hx.c * 31 + hx.r * 17 + 3);
    return c;
  };

  // ---------- terrain ----------
  const PAL = {
    ".": ["#2a4a33", "#1b3022"],
    f: ["#1e3a27", "#12261a"],
    h: ["#4b4f33", "#2f3522"],
    w: ["#0f2a2b", "#071617"],
    x: ["#3d413f", "#232726"],
    g: ["#4d4c31", "#2e2f1f"],
    G: ["#56522f", "#33301b"],
    p: ["#4d4a2b", "#2f2f1c"],
    r: ["#2a4a33", "#1b3022"],
  };
  function tile(ctx, x, y, R, t, sd) {
    Art.reseed(sd * 977 + 11);
    const r = R - 2.2;
    // shadow onto the slab
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 7; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 4;
    hexPath(ctx, x, y, r); ctx.fillStyle = "#111"; ctx.fill();
    ctx.restore();
    ctx.save();
    hexPath(ctx, x, y, r); ctx.clip();
    const [c1, c2] = PAL[t] || PAL["."];
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.2);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    // mottled grain
    const N = noise(), ox = rnd() * 150, oy = rnd() * 150;
    ctx.globalAlpha = t === "w" ? 0.25 : 0.55; ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(N, ox, oy, 100, 100, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (t === "." || t === "r" || t === "f") tufts(ctx, x, y, r, t === "f" ? 10 : 22);
    if (t === "f") forest(ctx, x, y, r);
    if (t === "h") hills(ctx, x, y, r);
    if (t === "w") water(ctx, x, y, r);
    if (t === "x") crag(ctx, x, y, r);
    if (t === "g" || t === "G") mine(ctx, x, y, r, t === "G");
    if (t === "p") farm(ctx, x, y, r);
    if (t === "r") ruins(ctx, x, y, r);
    ctx.restore();
    // bevel: light from the upper left
    ctx.save(); ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a0 = (Math.PI / 180) * (60 * i - 30), a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
      const na = (a0 + a1) / 2, k = Math.cos(na - (-Math.PI * 0.75));
      ctx.beginPath(); ctx.moveTo(x + (r - 1.2) * Math.cos(a0), y + (r - 1.2) * Math.sin(a0)); ctx.lineTo(x + (r - 1.2) * Math.cos(a1), y + (r - 1.2) * Math.sin(a1));
      ctx.strokeStyle = k > 0 ? `rgba(255,244,207,${0.05 + 0.16 * k})` : `rgba(0,0,0,${0.15 - 0.35 * k})`;
      ctx.stroke();
    }
    hexPath(ctx, x, y, r); ctx.lineWidth = 0.8; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.stroke();
    ctx.restore();
  }
  function tufts(ctx, x, y, r, n) {
    ctx.lineWidth = 0.9;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.8, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(120,160,105,0.35)" : "rgba(8,20,12,0.45)";
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (rnd() - 0.5) * 2.5, py - 2.5 - rnd() * 2.5); ctx.stroke();
    }
  }
  function blob(ctx, x, y, rad, light, mid, dark) {
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(x + rad * 0.35, y + rad * 0.45, rad, rad * 0.85, 0, 0, 7); ctx.fill(); ctx.restore();
    const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
    g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  function forest(ctx, x, y, r) {
    const spots = [];
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.55; spots.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.2 + rnd() * 0.12)]); }
    spots.sort((p, q) => p[1] - q[1]);
    for (const [px, py, s] of spots) {
      blob(ctx, px, py, s, "#5d8a56", "#2f5a3d", "#132a1b");
      for (let k = 0; k < 3; k++) blob(ctx, px + (rnd() - 0.6) * s * 0.7, py + (rnd() - 0.7) * s * 0.7, s * 0.45, "#6f9a62", "#386644", "#1c3a26");
    }
  }
  function hills(ctx, x, y, r) {
    [[-0.25, -0.15, 0.5], [0.3, 0.2, 0.42], [-0.2, 0.38, 0.3]].forEach(([dx, dy, s]) => {
      const cx = x + dx * r, cy = y + dy * r, rad = s * r;
      const g = ctx.createRadialGradient(cx - rad * 0.4, cy - rad * 0.45, rad * 0.05, cx, cy, rad);
      g.addColorStop(0, "rgba(150,150,105,0.75)"); g.addColorStop(0.6, "rgba(80,82,55,0.4)"); g.addColorStop(1, "rgba(20,22,14,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(20,22,12,0.35)"; ctx.lineWidth = 0.8;
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 0.8, cy + k * 0.9, rad * (1 - k * 0.22), rad * (0.85 - k * 0.2), 0.3, 0, 7); ctx.stroke(); }
    });
  }
  function water(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
    g.addColorStop(0, "rgba(70,120,110,0.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = "rgba(220,235,215,0.13)"; ctx.lineWidth = 0.9;
    for (let i = 0; i < 5; i++) { const yy = y - r * 0.5 + i * r * 0.25; ctx.beginPath(); ctx.moveTo(x - r * 0.6 + rnd() * 8, yy); ctx.quadraticCurveTo(x, yy - 3, x + r * 0.5 - rnd() * 8, yy + 1); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,240,0.14)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.07, -0.4, 0, 7); ctx.fill();
  }
  function crag(ctx, x, y, r) {
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.283, d = rnd() * r * 0.45; blob(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.18 + rnd() * 0.16), "#8c908a", "#4d524e", "#1e2120"); }
    ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); let px = x + (rnd() - 0.5) * r, py = y + (rnd() - 0.5) * r; ctx.moveTo(px, py); for (let k = 0; k < 3; k++) { px += (rnd() - 0.5) * 10; py += (rnd() - 0.2) * 8; ctx.lineTo(px, py); } ctx.stroke(); }
  }
  function mine(ctx, x, y, r, big) {
    hills(ctx, x, y - r * 0.05, r * 0.9);
    // timbered adit
    const ax = x - r * 0.05, ay = y - r * 0.08, aw = r * 0.42, ah = r * 0.36;
    ctx.fillStyle = "#050605"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay + ah / 2); ctx.lineTo(ax - aw / 2, ay - ah * 0.1); ctx.quadraticCurveTo(ax, ay - ah * 0.85, ax + aw / 2, ay - ah * 0.1); ctx.lineTo(ax + aw / 2, ay + ah / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5a4a2c"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "rgba(240,212,142,0.25)"; ctx.lineWidth = 0.8; ctx.stroke();
    const n = big ? 11 : 6;
    for (let i = 0; i < n; i++) {
      const px = x + (rnd() - 0.5) * r * (big ? 1.1 : 0.8), py = y + r * (0.22 + rnd() * 0.3), s = r * (0.07 + rnd() * 0.06);
      blob(ctx, px, py, s, "#fff4cf", "#d2ac5c", "#6f5522");
    }
    if (big) { ctx.fillStyle = "rgba(240,212,142,0.2)"; ctx.beginPath(); ctx.arc(x, y + r * 0.35, r * 0.45, 0, 7); ctx.fill(); }
  }
  function farm(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
    for (let i = -6; i <= 6; i++) {
      const yy = i * r * 0.13;
      ctx.strokeStyle = "rgba(25,22,10,0.55)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-r, yy + 1.4); ctx.lineTo(r, yy + 1.4); ctx.stroke();
      ctx.strokeStyle = i % 2 ? "rgba(210,172,92,0.55)" : "rgba(154,119,53,0.55)"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-r, yy); ctx.lineTo(r, yy); ctx.stroke();
      for (let k = -r; k < r; k += 3.5) { ctx.fillStyle = "rgba(240,212,142,0.35)"; ctx.fillRect(k + rnd() * 2, yy - 1.6, 0.9, 1.6); }
    }
    ctx.restore();
    blob(ctx, x + r * 0.32, y + r * 0.28, r * 0.15, "#f0d48e", "#b28c45", "#5c4520");
    blob(ctx, x + r * 0.08, y + r * 0.42, r * 0.12, "#f0d48e", "#b28c45", "#5c4520");
  }
  function ruins(ctx, x, y, r) {
    for (let i = 0; i < 7; i++) {
      if (i === 2 || i === 5) continue;
      const a = (i / 7) * 6.283 + 0.3, px = x + Math.cos(a) * r * 0.48, py = y + Math.sin(a) * r * 0.48;
      blob(ctx, px, py, r * (0.1 + (i % 3) * 0.025), "#d8d4c6", "#8a8a80", "#2e302c");
    }
    ctx.save(); ctx.translate(x + r * 0.05, y + r * 0.02); ctx.rotate(0.5);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(-r * 0.3 + 2, -r * 0.08 + 3, r * 0.6, r * 0.16);
    const g = ctx.createLinearGradient(0, -r * 0.08, 0, r * 0.08); g.addColorStop(0, "#bdb9aa"); g.addColorStop(1, "#5d5d55");
    ctx.fillStyle = g; ctx.fillRect(-r * 0.3, -r * 0.08, r * 0.6, r * 0.16);
    ctx.restore();
    ctx.strokeStyle = "rgba(240,212,142,0.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.14, 0, 7); ctx.stroke();
  }

  // ---------- tokens ----------
  const METAL = {
    p: ["#fff4cf", "#d2ac5c", "#6f5522", "#9a7735", "#f0d48e"],
    e: ["#ece6f2", "#9f97a8", "#3d3646", "#6d6578", "#cfc7d6"],
    n: ["#efe8d6", "#b0a68e", "#4f4838", "#7d7462", "#d8cfb8"],
    q: ["#fffbe6", "#e6d08a", "#8a7436", "#b79f55", "#fff0b8"],
    f: ["#f4eefa", "#b7aec3", "#4a4256", "#82788f", "#ddd5e6"],
  };
  const ENAMEL = {
    p: ["#4f9a68", "#1f5a39", "#0b2416"],
    e: ["#7d5aa0", "#432a5e", "#1a0f27"],
    n: ["#69736d", "#373f3b", "#151a18"],
    q: ["#7fc58f", "#2f8159", "#0e3a28"],
    f: ["#a98bd2", "#5c3f88", "#25143a"],
  };
  function metalGrad(ctx, x, y, r, side) {
    const m = METAL[side], g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, m[0]); g.addColorStop(0.3, m[1]); g.addColorStop(0.55, m[2]); g.addColorStop(0.8, m[3]); g.addColorStop(1, m[4]);
    return g;
  }
  Art.metalGrad = metalGrad;
  const GLYPH = {
    shield(c) { c.beginPath(); c.moveTo(-9, -10); c.lineTo(9, -10); c.lineTo(9, -1); c.quadraticCurveTo(8, 8, 0, 12); c.quadraticCurveTo(-8, 8, -9, -1); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-1.3, -8, 2.6, 17); c.fillRect(-7, -3.5, 14, 2.6); c.restore(); },
    bow(c) { c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); c.arc(-6, 0, 13, -1.05, 1.05); c.stroke(); c.lineWidth = 0.9; c.beginPath(); c.moveTo(0.5, -11.2); c.lineTo(0.5, 11.2); c.stroke(); c.lineWidth = 1.7; c.beginPath(); c.moveTo(-9, 0); c.lineTo(11, 0); c.stroke(); c.beginPath(); c.moveTo(12.5, 0); c.lineTo(8, -3.5); c.lineTo(8, 3.5); c.closePath(); c.fill(); },
    mage(c) { c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(-7, 12); c.lineTo(4, -4); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? 2.6 : 8; c.lineTo(6 + Math.cos(a) * rr, -7 + Math.sin(a) * rr); } c.closePath(); c.fill(); },
    rider(c) { c.lineWidth = 4.2; c.lineCap = "butt"; c.beginPath(); c.arc(0, -1, 9, Math.PI * 0.78, Math.PI * 2.22); c.stroke(); c.save(); c.globalCompositeOperation = "destination-out"; [-0.1, 0.25, 0.75, 1.1].forEach((t) => { const a = Math.PI * (0.95 + t * 1.1); c.beginPath(); c.arc(Math.cos(a) * 9, -1 + Math.sin(a) * 9, 0.9, 0, 7); c.fill(); }); c.restore(); c.fillRect(-9.5, 6.5, 5, 2.6); c.fillRect(4.5, 6.5, 5, 2.6); },
    hero(c) { c.lineWidth = 1.5; c.lineJoin = "round"; const H = []; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; H.push([Math.cos(a) * 13, Math.sin(a) * 13]); } c.beginPath(); H.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -6.5); c.lineTo(6.5, 5); c.lineTo(-6.5, 5); c.closePath(); c.fill(); c.beginPath(); [[0, 1], [2, 1], [3, 2], [4, 2], [0, 5], [5, 4]].forEach(() => {}); c.moveTo(H[0][0], H[0][1]); c.lineTo(0, -6.5); c.moveTo(H[2][0], H[2][1]); c.lineTo(6.5, 5); c.moveTo(H[4][0], H[4][1]); c.lineTo(-6.5, 5); c.moveTo(H[1][0], H[1][1]); c.lineTo(6.5, 5); c.lineTo(H[3][0], H[3][1]); c.moveTo(H[5][0], H[5][1]); c.lineTo(-6.5, 5); c.lineTo(H[3][0], H[3][1]); c.moveTo(H[1][0], H[1][1]); c.lineTo(0, -6.5); c.lineTo(H[5][0], H[5][1]); c.stroke(); },
    crown(c) { c.beginPath(); c.moveTo(-11, 7); c.lineTo(-11, -6); c.lineTo(-5.5, 0); c.lineTo(0, -10); c.lineTo(5.5, 0); c.lineTo(11, -6); c.lineTo(11, 7); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-11, 2.5, 22, 1.6); c.restore(); },
    claw(c) { c.lineCap = "round"; c.lineWidth = 2.6; [-6, 0, 6].forEach((dx) => { c.beginPath(); c.moveTo(dx - 4, -10); c.quadraticCurveTo(dx + 3, -2, dx - 1, 11); c.stroke(); }); },
    wisp(c) { c.lineWidth = 2.2; c.lineCap = "round"; c.beginPath(); for (let t = 0; t < 14; t += 0.2) { const rr = t * 0.85; c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr - 1); } c.stroke(); },
    troll(c) { c.beginPath(); c.moveTo(-10, 11); c.lineTo(-6.5, 13); c.lineTo(5, -2); c.quadraticCurveTo(10, -6, 9, -11); c.quadraticCurveTo(4, -13, 0, -8); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; [[4, -8], [7, -4.5], [1.5, -4]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 1.1, 0, 7); c.fill(); }); c.restore(); [[9.5, -2], [-1, -11.5], [11, -9]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 1.6, 0, 7); c.fill(); }); },
    barrel(c) { c.beginPath(); c.ellipse(0, 0, 9, 11.5, 0, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-10, -6.5, 20, 1.8); c.fillRect(-10, 4.7, 20, 1.8); c.restore(); },
    tower(c) { c.beginPath(); c.moveTo(-8, 12); c.lineTo(-6, -6); c.lineTo(-9, -6); c.lineTo(-9, -12); c.lineTo(-5, -12); c.lineTo(-5, -9); c.lineTo(-2, -9); c.lineTo(-2, -12); c.lineTo(2, -12); c.lineTo(2, -9); c.lineTo(5, -9); c.lineTo(5, -12); c.lineTo(9, -12); c.lineTo(9, -6); c.lineTo(6, -6); c.lineTo(8, 12); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.moveTo(-2.5, 12); c.lineTo(-2.5, 6); c.arc(0, 6, 2.5, Math.PI, 0); c.lineTo(2.5, 12); c.fill(); c.fillRect(-1, -3, 2, 4); c.restore(); },
    anvil(c) { c.beginPath(); c.moveTo(-12, -6); c.lineTo(9, -6); c.quadraticCurveTo(13, -6, 13, -3); c.lineTo(6, -1); c.lineTo(3, 3); c.lineTo(6, 8); c.lineTo(-7, 8); c.lineTo(-4, 3); c.lineTo(-6, -1); c.quadraticCurveTo(-12, -2, -12, -6); c.closePath(); c.fill(); },
    hall(c) { c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -11); c.lineTo(12, 0); c.closePath(); c.fill(); c.fillRect(-9, 1, 18, 10); },
  };
  Art.GLYPH = GLYPH;
  function glyph(ctx, name, side, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    const fn = GLYPH[name];
    // emboss: shadow, highlight, then metal face
    ctx.save(); ctx.translate(0.9, 1.3); ctx.fillStyle = ctx.strokeStyle = "rgba(0,0,0,0.65)"; fn(ctx); ctx.restore();
    ctx.save(); ctx.translate(-0.5, -0.6); ctx.fillStyle = ctx.strokeStyle = "rgba(255,250,235,0.5)"; fn(ctx); ctx.restore();
    const g = ctx.createLinearGradient(-12, -12, 12, 12); const m = METAL[side];
    g.addColorStop(0, m[0]); g.addColorStop(0.45, m[1]); g.addColorStop(1, m[3]);
    ctx.fillStyle = ctx.strokeStyle = g; fn(ctx);
    ctx.restore();
  }
  Art.glyph = glyph;

  const cache = {};
  Art.token = function (side, gname, r, scale, opts) {
    const key = side + gname + r + scale + (opts && opts.studs ? "s" : "");
    if (cache[key]) return cache[key];
    const pad = 10, S = (r + pad) * 2, c = mk(S * scale, S * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = S / 2, y = S / 2;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = metalGrad(ctx, x, y, r, side); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
    if (opts && opts.studs) {
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.9; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.arc(px + 0.4, py + 0.6, 1.4, 0, 7); ctx.fill(); ctx.fillStyle = METAL[side][0]; ctx.beginPath(); ctx.arc(px, py, 1.1, 0, 7); ctx.fill(); }
    }
    const ri = r * (opts && opts.studs ? 0.76 : 0.8);
    const en = ENAMEL[side], g = ctx.createRadialGradient(x - ri * 0.35, y - ri * 0.4, ri * 0.05, x, y, ri);
    g.addColorStop(0, en[0]); g.addColorStop(0.55, en[1]); g.addColorStop(1, en[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.clip(); ctx.globalAlpha = 0.25; ctx.globalCompositeOperation = "overlay"; ctx.drawImage(noise(), 0, 0, 60, 60, x - ri, y - ri, ri * 2, ri * 2); ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,250,230,0.25)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(x, y, ri - 1.2, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
    glyph(ctx, gname, side, x, y, (ri / 13) * 0.82);
    const gl = ctx.createLinearGradient(x - r, y - r, x, y);
    gl.addColorStop(0, "rgba(255,255,245,0.22)"); gl.addColorStop(1, "rgba(255,255,245,0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.35, r * 0.6, r * 0.38, -0.6, 0, 7); ctx.fill();
    c.half = S / 2;
    return (cache[key] = c);
  };
  // raised hex plaque for buildings
  Art.plaque = function (side, gname, r, scale) {
    const key = "pl" + side + gname + r + scale;
    if (cache[key]) return cache[key];
    const pad = 10, S = (r + pad) * 2, c = mk(S * scale, S * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = S / 2, y = S / 2;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 7; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 5; hexPath(ctx, x, y, r); ctx.fillStyle = "#000"; ctx.fill(); ctx.restore();
    hexPath(ctx, x, y, r); ctx.fillStyle = metalGrad(ctx, x, y, r, side); ctx.fill();
    const en = ENAMEL[side], g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r * 0.8);
    g.addColorStop(0, en[0]); g.addColorStop(0.6, en[1]); g.addColorStop(1, en[2]);
    hexPath(ctx, x, y, r * 0.8); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.2; ctx.stroke();
    glyph(ctx, gname, side, x, y, r / 17);
    c.half = S / 2;
    return (cache[key] = c);
  };
  // the Barrow Spire: a cursed amethyst die that always shows a 1
  Art.spire = function (h, scale) {
    const key = "spire" + h + scale;
    if (cache[key]) return cache[key];
    const w = h * 0.78, pad = 14, c = mk((w + pad * 2) * scale, (h + pad * 2) * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = w / 2 + pad, y = h / 2 + pad, R = h / 2;
    const P = []; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; P.push([x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R]); }
    const path = (k) => { ctx.beginPath(); P.forEach((p, i) => { const px = x + (p[0] - x) * k, py = y + (p[1] - y) * k; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6; path(1); ctx.fillStyle = "#000"; ctx.fill(); ctx.restore();
    path(1); ctx.fillStyle = metalGrad(ctx, x, y, R, "e"); ctx.fill();
    path(0.9); ctx.fillStyle = "#120b1a"; ctx.fill();
    const k = 0.84, Q = P.map((p) => [x + (p[0] - x) * k, y + (p[1] - y) * k]);
    const T = [[x, y - R * 0.34], [x + R * 0.36, y + R * 0.27], [x - R * 0.36, y + R * 0.27]];
    const tri = (a, b, cc, col) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(cc[0], cc[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "rgba(207,199,214,0.45)"; ctx.lineWidth = 1; ctx.stroke(); };
    tri(Q[0], Q[1], T[0], "#5b3d78"); tri(Q[1], T[1], T[0], "#7a56a0"); tri(Q[1], Q[2], T[1], "#3c2852");
    tri(Q[2], Q[3], T[1], "#2a1c3b"); tri(Q[3], T[2], T[1], "#3a2650"); tri(Q[3], Q[4], T[2], "#25183a");
    tri(Q[4], Q[5], T[2], "#4a3166"); tri(Q[5], T[0], T[2], "#6a4a8c"); tri(Q[5], Q[0], T[0], "#86629f");
    tri(T[0], T[1], T[2], "#9573b6");
    ctx.font = `600 ${R * 0.36}px Cinzel, Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillText("1", x + 1, y + R * 0.08 + 1.5); ctx.fillStyle = "#e9e2d0"; ctx.fillText("1", x, y + R * 0.08);
    const gl = ctx.createLinearGradient(x - R, y - R, x, y); gl.addColorStop(0, "rgba(255,255,255,0.25)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    path(0.84); ctx.fillStyle = gl; ctx.fill();
    c.ox = x; c.oy = y;
    return (cache[key] = c);
  };

  Art.images = {};
  Art.load = function (map) {
    return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res) => { const im = new Image(); im.onload = () => { Art.images[k] = im; res(); }; im.onerror = () => res(); im.src = src; })));
  };
})();
