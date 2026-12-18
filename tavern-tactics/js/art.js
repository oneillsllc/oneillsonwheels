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
  // 5.4.1: pre-bake the onyx veins once into a 512x512 sprite instead of running 14 full-board blur(6px) passes (~10s on mobile!)
  let ONYX_TEX = null;
  function onyxTex() {
    if (ONYX_TEX) return ONYX_TEX;
    const S = 512, c = mk(S, S), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, "#0b0d0c"); g.addColorStop(0.5, "#060707"); g.addColorStop(1, "#0a0c0b");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.save();
    x.lineCap = "round";
    for (let i = 0; i < 40; i++) {
      const x0 = rnd() * S * 1.4 - S * 0.2, y0 = rnd() * S;
      x.beginPath(); x.moveTo(x0, y0);
      let px = x0, py = y0;
      const segs = 4 + ((rnd() * 4) | 0);
      for (let s = 0; s < segs; s++) {
        const nx = px + (rnd() * 0.5 + 0.2) * S * 0.4, ny = py + (rnd() - 0.45) * S * 0.18;
        x.bezierCurveTo(px + (nx - px) * 0.3, py + (rnd() - 0.5) * 48, px + (nx - px) * 0.7, ny + (rnd() - 0.5) * 48, nx, ny);
        px = nx; py = ny;
      }
      const fine = rnd() < 0.7;
      x.strokeStyle = fine ? `rgba(200,210,195,${0.025 + rnd() * 0.05})` : `rgba(40,70,52,${0.08 + rnd() * 0.1})`;
      x.lineWidth = fine ? 0.5 + rnd() * 1.0 : 4 + rnd() * 10;
      x.stroke();
    }
    x.restore();
    x.save(); x.globalAlpha = 0.08; x.globalCompositeOperation = "overlay";
    x.drawImage(noise(), 0, 0, S, S); x.restore();
    const s = x.createLinearGradient(0, 0, S * 0.6, S);
    s.addColorStop(0, "rgba(255,255,240,0.07)"); s.addColorStop(0.35, "rgba(255,255,240,0.0)"); s.addColorStop(0.62, "rgba(255,255,240,0.025)"); s.addColorStop(0.7, "rgba(255,255,240,0)");
    x.fillStyle = s; x.fillRect(0, 0, S, S);
    return (ONYX_TEX = c);
  }
  function onyx(ctx, w, h) {
    ctx.drawImage(onyxTex(), 0, 0, w, h);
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
    const seg = (S, from, to) => { ctx.beginPath(); const i0 = Math.max(0, Math.floor(from / step)), i1 = Math.min(S.length - 1, Math.ceil(to / step)); let st = false; for (let i = i0; i <= i1; i++) { const p = S[i]; if (p[2] < from || p[2] > to) continue; st ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); st = true; } };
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

  const SLAB_CACHE = {};
  Art.board = function (W, H, scale, M, hexes, R) {
    const emptyKey = (!hexes || !hexes.length) ? `${W}|${H}|${scale}|${Art.images.knot ? 1 : 0}` : "";
    if (emptyKey && SLAB_CACHE[emptyKey]) return SLAB_CACHE[emptyKey];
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
    // tiles are pre-rendered once per type and variant, then stamped (fast on big boards)
    for (const hx of hexes) { const sp = tileSprite(hx.t, (hx.c * 7 + hx.r * 13) % 4, R, scale); ctx.drawImage(sp, hx.x - sp.half, hx.y - sp.half, sp.half * 2, sp.half * 2); }
    if (emptyKey) SLAB_CACHE[emptyKey] = c;
    return c;
  };

  // ---------- terrain ----------
  // Every tile type gets its own value and silhouette so it reads at a glance on a phone:
  // meadow mid green grass, forest near-black pines, hills warm ochre ridges, mine brown rock with a timber adit,
  // farm bright wheat rows with a barn, ruins pale grey stone, water deep teal with a sandy shore, crag charcoal.
  const PAL = {
    ".": ["#43703d", "#21412a"],
    f: ["#173322", "#08160d"],
    h: ["#8a7a4a", "#4a4026"],
    w: ["#1d5458", "#06191c"],
    x: ["#3a3d3b", "#161918"],
    g: ["#6a5236", "#2c2116"],
    G: ["#74593a", "#2e2216"],
    p: ["#a88f45", "#5a4a22"],
    r: ["#59615a", "#2b322d"],
    m: ["#4b5a34", "#1d2615"],
    d: ["#3a6c66", "#123230"],
  };
  const TILE_CACHE = {};
  function tileSprite(t, v, R, scale) {
    const k = `${t}|${v}|${R}|${scale}`;
    if (TILE_CACHE[k]) return TILE_CACHE[k];
    const pad = 10, S = R * 2 + pad * 2, c = mk(S * scale, S * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    tile(ctx, S / 2, S / 2, R, t, v * 7919 + t.charCodeAt(0) * 131 + 5);
    c.half = S / 2;
    return (TILE_CACHE[k] = c);
  }
  Art.tileSprite = tileSprite;
  function tile(ctx, x, y, R, t, sd) {
    Art.reseed(sd * 977 + 11);
    const r = R - 2.2;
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
    const N = noise(), ox = rnd() * 150, oy = rnd() * 150;
    ctx.globalAlpha = t === "w" ? 0.2 : 0.5; ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(N, ox, oy, 100, 100, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (t === ".") meadow(ctx, x, y, r);
    if (t === "f") forest(ctx, x, y, r);
    if (t === "h") hills(ctx, x, y, r);
    if (t === "w") water(ctx, x, y, r);
    if (t === "x") crag(ctx, x, y, r);
    if (t === "g" || t === "G") mine(ctx, x, y, r, t === "G");
    if (t === "p") farm(ctx, x, y, r);
    if (t === "r") ruins(ctx, x, y, r);
    if (t === "m") marsh(ctx, x, y, r);
    if (t === "d") ford(ctx, x, y, r);
    // soft vignette so the centre art pops
    const vg = ctx.createRadialGradient(x, y, r * 0.55, x, y, r * 1.05);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.32)");
    ctx.fillStyle = vg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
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
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.85, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(150,190,120,0.45)" : "rgba(8,20,12,0.45)";
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (rnd() - 0.5) * 2.5, py - 2.5 - rnd() * 2.5); ctx.stroke();
    }
  }
  function blob(ctx, x, y, rad, light, mid, dark) {
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(x + rad * 0.35, y + rad * 0.45, rad, rad * 0.85, 0, 0, 7); ctx.fill(); ctx.restore();
    const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
    g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); }
  function meadow(ctx, x, y, r) {
    // mown swathes, dense blades, a few clover flowers
    ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * 3);
    for (let i = -3; i <= 3; i++) { ctx.fillStyle = i % 2 ? "rgba(170,210,130,0.06)" : "rgba(0,0,0,0.05)"; ctx.fillRect(-r, i * r * 0.3 - r * 0.15, r * 2, r * 0.3); }
    ctx.restore();
    ctx.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.92, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, h = 2.5 + rnd() * 3.5, lean = (rnd() - 0.5) * 3;
      ctx.strokeStyle = rnd() < 0.55 ? `rgba(${150 + rnd() * 40 | 0},${195 + rnd() * 30 | 0},120,0.5)` : "rgba(10,30,14,0.5)";
      ctx.lineWidth = 0.7 + rnd() * 0.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + lean * 0.3, py - h * 0.6, px + lean, py - h); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const px = x + (rnd() - 0.5) * r * 1.3, py = y + (rnd() - 0.5) * r * 1.2;
      ctx.fillStyle = rnd() < 0.5 ? "rgba(246,236,200,0.75)" : "rgba(240,212,142,0.75)";
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(px + Math.cos(k * 1.57) * 1, py + Math.sin(k * 1.57) * 1, 0.9, 0, 7); ctx.fill(); }
    }
  }
  function pine(ctx, x, y, s) {
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.ellipse(x + s * 0.35, y + s * 0.15, s * 0.62, s * 0.24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2a18"; ctx.fillRect(x - s * 0.07, y - s * 0.2, s * 0.14, s * 0.3);
    for (let k = 0; k < 3; k++) {
      const by = y - s * 0.15 - k * s * 0.38, w = s * (0.62 - k * 0.15), h = s * 0.62;
      poly(ctx, [[x, by - h], [x + w, by], [x - w, by]]);
      const g = ctx.createLinearGradient(x - w, by - h, x + w, by); g.addColorStop(0, "#5f9455"); g.addColorStop(0.45, "#2c5a37"); g.addColorStop(1, "#0d2416");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 0.6; ctx.stroke();
    }
  }
  function forest(ctx, x, y, r) {
    // leaf litter
    for (let i = 0; i < 24; i++) { ctx.fillStyle = rnd() < 0.5 ? "rgba(60,90,50,0.35)" : "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.arc(x + (rnd() - 0.5) * r * 1.6, y + (rnd() - 0.5) * r * 1.5, 1 + rnd() * 1.5, 0, 7); ctx.fill(); }
    const trees = [];
    // a clump of broadleaf canopies behind, pines in front
    for (let i = 0; i < 3; i++) { const a = rnd() * 6.283, d = r * (0.2 + rnd() * 0.3); trees.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8 - r * 0.1, s: r * (0.22 + rnd() * 0.06), oak: true }); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + rnd() * 0.6, d = r * (0.32 + rnd() * 0.3); trees.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.85 + r * 0.12, s: r * (0.3 + rnd() * 0.1) }); }
    trees.sort((a, b) => a.y - b.y);
    for (const tr of trees) {
      if (tr.oak) { blob(ctx, tr.x, tr.y, tr.s, "#6e9c5c", "#2f5a3a", "#0f2416"); for (let k = 0; k < 3; k++) blob(ctx, tr.x + (rnd() - 0.6) * tr.s * 0.8, tr.y + (rnd() - 0.8) * tr.s * 0.6, tr.s * 0.5, "#7fae68", "#3a6a44", "#173a24"); }
      else pine(ctx, tr.x, tr.y, tr.s);
    }
  }
  function ridge(ctx, cx, cy, w, h, lit, dark) {
    // a rounded, rock-capped ridge lit from the upper left
    const pk = cx - w * (0.1 + rnd() * 0.15);
    ctx.fillStyle = "rgba(0,0,0,0.32)"; ctx.beginPath(); ctx.ellipse(cx + w * 0.2, cy + 1.5, w * 1.05, h * 0.14, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - w, cy); ctx.bezierCurveTo(cx - w * 0.7, cy - h * 0.5, pk - w * 0.35, cy - h, pk, cy - h); ctx.bezierCurveTo(pk + w * 0.4, cy - h, cx + w * 0.7, cy - h * 0.45, cx + w, cy); ctx.closePath();
    const g = ctx.createLinearGradient(cx - w, cy - h, cx + w * 0.6, cy); g.addColorStop(0, lit); g.addColorStop(0.5, dark); g.addColorStop(1, "#2a2414");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(30,24,12,0.45)"; ctx.lineWidth = 0.8;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(pk + w * 0.12 * k, cy - h * (0.95 - k * 0.12)); ctx.quadraticCurveTo(pk + w * 0.2 * k, cy - h * 0.5, pk + w * 0.25 * k, cy - h * 0.08); ctx.stroke(); }
    for (let k = 0; k < 3; k++) { const rx = pk + (k - 1) * w * 0.22, ry = cy - h * (0.88 - Math.abs(k - 1) * 0.15); poly(ctx, [[rx - 3.5, ry + 2], [rx - 1, ry - 2.5], [rx + 3, ry - 1.2], [rx + 3.5, ry + 2]]); ctx.fillStyle = k === 0 ? "#d8d2bc" : "#8f8a78"; ctx.fill(); }
  }
  function hills(ctx, x, y, r) {
    for (let i = 0; i < 30; i++) { ctx.strokeStyle = "rgba(60,50,20,0.4)"; ctx.lineWidth = 0.7; const px = x + (rnd() - 0.5) * r * 1.6, py = y + (rnd() - 0.5) * r * 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 1, py - 2.5); ctx.stroke(); }
    ridge(ctx, x - r * 0.18, y - r * 0.02, r * 0.5, r * 0.5, "#b9a670", "#5c4f2c");
    ridge(ctx, x + r * 0.3, y + r * 0.32, r * 0.42, r * 0.38, "#a8955f", "#4e4325");
    ridge(ctx, x - r * 0.42, y + r * 0.48, r * 0.3, r * 0.24, "#9c8a56", "#463c20");
    for (let i = 0; i < 4; i++) blob(ctx, x + (rnd() - 0.5) * r * 0.9, y + r * (0.05 + rnd() * 0.45), r * (0.05 + rnd() * 0.04), "#cfc9b4", "#7c776a", "#2c2a24");
  }
  function water(ctx, x, y, r) {
    // sandy shoreline just inside the rim, then deep water
    ctx.save();
    hexPath(ctx, x, y, r); ctx.lineWidth = r * 0.24; ctx.strokeStyle = "rgba(150,140,98,0.75)"; ctx.stroke();
    hexPath(ctx, x, y, r * 0.9); ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(230,225,190,0.55)"; ctx.stroke();
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = r * (0.86 + rnd() * 0.1); ctx.fillStyle = rnd() < 0.5 ? "rgba(210,200,160,0.6)" : "rgba(60,55,40,0.6)"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.8 + rnd(), 0, 7); ctx.fill(); }
    ctx.restore();
    const g = ctx.createRadialGradient(x + r * 0.1, y + r * 0.1, 2, x, y, r * 0.85);
    g.addColorStop(0, "rgba(4,22,26,0.7)"); g.addColorStop(1, "rgba(30,90,92,0.15)");
    ctx.fillStyle = g; hexPath(ctx, x, y, r * 0.86); ctx.fill();
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const cx = x + (rnd() - 0.5) * r * 0.6, cy = y + (rnd() - 0.5) * r * 0.5;
      for (let k = 1; k <= 3; k++) { ctx.strokeStyle = `rgba(200,235,225,${0.32 - k * 0.07})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, k * r * 0.1, k * r * 0.045, 0, 0, 7); ctx.stroke(); }
    }
    ctx.strokeStyle = "rgba(220,240,230,0.25)"; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const yy = y - r * 0.45 + i * r * 0.3; ctx.beginPath(); ctx.moveTo(x - r * 0.5 + rnd() * 6, yy); ctx.quadraticCurveTo(x - r * 0.1, yy - 2.5, x + r * 0.1, yy); ctx.quadraticCurveTo(x + r * 0.3, yy + 2.5, x + r * 0.5 - rnd() * 6, yy); ctx.stroke(); }
    // a lily pad
    const lx = x + (rnd() - 0.5) * r * 0.6, ly = y + r * (0.2 + rnd() * 0.2);
    ctx.fillStyle = "#3e7a4a"; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, r * 0.1, 0.4, 6.0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,240,0.18)"; ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.32, r * 0.24, r * 0.06, -0.4, 0, 7); ctx.fill();
  }
  // marsh: dark peaty ground, brown pools, reeds with seed heads
  function marsh(ctx, x, y, r) {
    for (let i = 0; i < 4; i++) {
      const px = x + (rnd() - 0.5) * r * 1.1, py = y + (rnd() - 0.5) * r * 0.9, w = r * (0.2 + rnd() * 0.18), h = w * (0.45 + rnd() * 0.2);
      ctx.fillStyle = "rgba(36,30,14,0.75)"; ctx.beginPath(); ctx.ellipse(px, py, w, h, rnd() * 0.6 - 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(92,108,70,0.55)"; ctx.beginPath(); ctx.ellipse(px - w * 0.1, py - h * 0.15, w * 0.8, h * 0.6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(220,225,180,0.3)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(px - w * 0.25, py - h * 0.3, w * 0.35, h * 0.18, 0, 3.4, 5.6); ctx.stroke();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const px = x + (rnd() - 0.5) * r * 1.4, py = y + (rnd() - 0.5) * r * 1.2, h = r * (0.28 + rnd() * 0.2);
      for (let k = -1; k <= 1; k++) { ctx.strokeStyle = k ? "rgba(120,130,70,0.85)" : "rgba(168,160,92,0.9)"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(px + k * 1.5, py); ctx.quadraticCurveTo(px + k * 2.5, py - h * 0.6, px + k * 3.5, py - h); ctx.stroke(); }
      ctx.fillStyle = "#6b4a26"; ctx.beginPath(); ctx.ellipse(px, py - h - 1.5, 1.4, 3, 0, 0, 7); ctx.fill();
    }
  }
  // ford: shallow water over sand with a line of stepping stones
  function ford(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(150,170,140,0.45)"); g.addColorStop(1, "rgba(20,70,70,0.25)");
    ctx.fillStyle = g; hexPath(ctx, x, y, r * 0.95); ctx.fill();
    ctx.strokeStyle = "rgba(220,240,230,0.3)"; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const yy = y - r * 0.5 + i * r * 0.32; ctx.beginPath(); ctx.moveTo(x - r * 0.7, yy); ctx.quadraticCurveTo(x, yy - 3, x + r * 0.7, yy); ctx.stroke(); }
    for (let i = 0; i < 5; i++) {
      const px = x - r * 0.55 + i * r * 0.28 + (rnd() - 0.5) * 3, py = y + (i % 2 ? 4 : -4) + (rnd() - 0.5) * 3, s = r * (0.12 + rnd() * 0.04);
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(px + 1.5, py + 2, s, s * 0.7, 0, 0, 7); ctx.fill();
      const sg = ctx.createLinearGradient(px - s, py - s, px + s, py + s); sg.addColorStop(0, "#d8d2bb"); sg.addColorStop(1, "#6a6656");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(px, py, s, s * 0.7, 0, 0, 7); ctx.fill();
    }
  }
  function crag(ctx, x, y, r) {
    const rocks = [];
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.283, d = rnd() * r * 0.42; rocks.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.22 + rnd() * 0.16)]); }
    rocks.sort((a, b) => a[1] - b[1]);
    for (const [px, py, s] of rocks) {
      const pts = []; const n = 6; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + rnd() * 0.4; pts.push([px + Math.cos(a) * s * (0.7 + rnd() * 0.3), py + Math.sin(a) * s * (0.6 + rnd() * 0.3)]); }
      ctx.save(); ctx.translate(2, 3); poly(ctx, pts); ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fill(); ctx.restore();
      poly(ctx, pts); const g = ctx.createLinearGradient(px - s, py - s, px + s, py + s); g.addColorStop(0, "#8f938d"); g.addColorStop(0.5, "#4a4f4b"); g.addColorStop(1, "#1a1d1c"); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(220,225,215,0.28)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(px, py - s * 0.2); ctx.lineTo(pts[0][0], pts[0][1]); ctx.stroke();
    }
  }
  function mine(ctx, x, y, r, big) {
    // spoil heaps and a rock face, a timber-framed adit, rails and glinting ore
    for (let i = 0; i < 20; i++) { ctx.fillStyle = rnd() < 0.5 ? "rgba(140,110,70,0.5)" : "rgba(20,14,8,0.5)"; ctx.beginPath(); ctx.arc(x + (rnd() - 0.5) * r * 1.6, y + (rnd() - 0.3) * r * 1.2, 0.8 + rnd() * 1.6, 0, 7); ctx.fill(); }
    poly(ctx, [[x - r * 0.9, y + r * 0.05], [x - r * 0.55, y - r * 0.5], [x - r * 0.1, y - r * 0.72], [x + r * 0.4, y - r * 0.6], [x + r * 0.85, y - r * 0.05], [x + r * 0.9, y + r * 0.15], [x - r * 0.9, y + r * 0.2]]);
    let g = ctx.createLinearGradient(x - r, y - r * 0.7, x + r, y + r * 0.2); g.addColorStop(0, "#8d7a5c"); g.addColorStop(0.5, "#54442e"); g.addColorStop(1, "#231a10"); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 0.8; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - r * 0.6 + k * r * 0.35, y - r * 0.45); ctx.lineTo(x - r * 0.5 + k * r * 0.33, y + r * 0.1); ctx.stroke(); }
    const ax = x, ay = y + r * 0.08, aw = r * 0.5, ah = r * 0.5;
    ctx.fillStyle = "#030303"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay); ctx.lineTo(ax - aw / 2, ay - ah * 0.7); ctx.lineTo(ax + aw / 2, ay - ah * 0.7); ctx.lineTo(ax + aw / 2, ay); ctx.closePath(); ctx.fill();
    const wood = (x0, y0, w, h) => { const wg = ctx.createLinearGradient(x0, y0, x0 + w, y0); wg.addColorStop(0, "#a8834c"); wg.addColorStop(1, "#4a341a"); ctx.fillStyle = wg; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 0.6; ctx.strokeRect(x0, y0, w, h); };
    wood(ax - aw / 2 - 3, ay - ah * 0.78, 4, ah * 0.8); wood(ax + aw / 2 - 1, ay - ah * 0.78, 4, ah * 0.8); wood(ax - aw / 2 - 5, ay - ah * 0.88, aw + 10, 4);
    // rails out of the mouth
    ctx.strokeStyle = "#6c5a40"; ctx.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) { const yy = ay + 2 + k * r * 0.11, sp = aw * (0.22 + k * 0.06); ctx.beginPath(); ctx.moveTo(ax - sp, yy); ctx.lineTo(ax + sp, yy); ctx.stroke(); }
    ctx.strokeStyle = "#b9b4a4"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax - aw * 0.18, ay); ctx.lineTo(ax - aw * 0.42, ay + r * 0.46); ctx.moveTo(ax + aw * 0.18, ay); ctx.lineTo(ax + aw * 0.42, ay + r * 0.46); ctx.stroke();
    const n = big ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, px = x + side * r * (0.35 + rnd() * 0.3), py = y + r * (0.15 + rnd() * 0.4), s = r * (0.06 + rnd() * 0.05);
      blob(ctx, px, py, s, "#fff4cf", "#d2ac5c", "#6f5522");
    }
    const spark = (sx, sy, s) => { ctx.fillStyle = "rgba(255,246,210,0.95)"; poly(ctx, [[sx, sy - s], [sx + s * 0.22, sy - s * 0.22], [sx + s, sy], [sx + s * 0.22, sy + s * 0.22], [sx, sy + s], [sx - s * 0.22, sy + s * 0.22], [sx - s, sy], [sx - s * 0.22, sy - s * 0.22]]); ctx.fill(); };
    spark(x + r * 0.42, y + r * 0.2, big ? 5 : 4); spark(x - r * 0.4, y + r * 0.38, 3);
    if (big) { g = ctx.createRadialGradient(x, y + r * 0.3, 2, x, y + r * 0.3, r * 0.7); g.addColorStop(0, "rgba(240,212,142,0.35)"); g.addColorStop(1, "rgba(240,212,142,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  function farm(ctx, x, y, r) {
    // ploughed rows of wheat and greens, and a timber barn with a slate roof
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.45);
    for (let i = -7; i <= 7; i++) {
      const yy = i * r * 0.15, wheat = i % 3 !== 0;
      ctx.fillStyle = "rgba(50,36,14,0.65)"; ctx.fillRect(-r * 1.2, yy + r * 0.04, r * 2.4, r * 0.05);
      if (wheat) {
        ctx.strokeStyle = "rgba(240,212,142,0.9)"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-r * 1.2, yy); ctx.lineTo(r * 1.2, yy); ctx.stroke();
        for (let k = -r * 1.2; k < r * 1.2; k += 2.6) { ctx.fillStyle = rnd() < 0.5 ? "rgba(255,240,190,0.8)" : "rgba(170,130,60,0.8)"; ctx.fillRect(k, yy - 2.2 - rnd(), 1, 2.4); }
      } else {
        for (let k = -r * 1.2; k < r * 1.2; k += 4.5) blob(ctx, k + rnd(), yy, 1.8, "#9fd59a", "#4f8a50", "#1f3a22");
      }
    }
    ctx.restore();
    // barn
    const bx = x + r * 0.2, by = y - r * 0.18, bw = r * 0.52, bh = r * 0.3;
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(bx - bw / 2 + 3, by - bh * 0.2 + 4, bw, bh * 1.2);
    let g = ctx.createLinearGradient(bx - bw / 2, by, bx + bw / 2, by); g.addColorStop(0, "#8a6a40"); g.addColorStop(1, "#3e2c16"); ctx.fillStyle = g;
    ctx.fillRect(bx - bw / 2, by, bw, bh);
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 0.6; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(bx - bw / 2 + (bw * k) / 6, by); ctx.lineTo(bx - bw / 2 + (bw * k) / 6, by + bh); ctx.stroke(); }
    poly(ctx, [[bx - bw / 2 - 3, by + 1], [bx - bw * 0.25, by - bh * 0.75], [bx + bw * 0.25, by - bh * 0.75], [bx + bw / 2 + 3, by + 1]]);
    g = ctx.createLinearGradient(bx, by - bh, bx, by); g.addColorStop(0, "#5d6b62"); g.addColorStop(1, "#1f2925"); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(220,225,210,0.35)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx - bw * 0.25, by - bh * 0.75); ctx.lineTo(bx + bw * 0.25, by - bh * 0.75); ctx.stroke();
    ctx.fillStyle = "#1a120a"; ctx.fillRect(bx - bw * 0.14, by + bh * 0.3, bw * 0.28, bh * 0.7);
    ctx.strokeStyle = "rgba(240,212,142,0.7)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx - bw * 0.14, by + bh * 0.3); ctx.lineTo(bx + bw * 0.14, by + bh); ctx.moveTo(bx + bw * 0.14, by + bh * 0.3); ctx.lineTo(bx - bw * 0.14, by + bh); ctx.stroke();
    // haystack
    blob(ctx, x - r * 0.42, y + r * 0.3, r * 0.14, "#fff0b8", "#c9a24f", "#5c4520");
  }
  function ruins(ctx, x, y, r) {
    // cracked flagstones, column stumps, a fallen drum, creeping moss
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.2);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if (rnd() < 0.35) continue;
      const fx = j * r * 0.32 + (i % 2) * r * 0.16, fy = i * r * 0.26, w = r * 0.28, h = r * 0.22;
      ctx.fillStyle = `rgba(${170 + rnd() * 30 | 0},${170 + rnd() * 25 | 0},${155 + rnd() * 20 | 0},0.55)`;
      ctx.fillRect(fx - w / 2, fy - h / 2, w, h);
      ctx.strokeStyle = "rgba(20,22,18,0.55)"; ctx.lineWidth = 0.7; ctx.strokeRect(fx - w / 2, fy - h / 2, w, h);
      if (rnd() < 0.4) { ctx.beginPath(); ctx.moveTo(fx - w / 2, fy); ctx.lineTo(fx, fy - h * 0.2); ctx.lineTo(fx + w * 0.3, fy + h / 2); ctx.stroke(); }
    }
    ctx.restore();
    const column = (cx, cy, w, h) => {
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.ellipse(cx + w * 0.6, cy + 2, w * 1.1, w * 0.4, 0, 0, 7); ctx.fill();
      const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0); g.addColorStop(0, "#e9e5d6"); g.addColorStop(0.5, "#a9a594"); g.addColorStop(1, "#4b4a42");
      ctx.fillStyle = g; ctx.fillRect(cx - w, cy - h, w * 2, h);
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 0.6; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + k * w * 0.5, cy - h); ctx.lineTo(cx + k * w * 0.5, cy); ctx.stroke(); }
      ctx.fillStyle = "#d9d5c6"; ctx.beginPath(); poly(ctx, [[cx - w, cy - h], [cx - w * 0.3, cy - h - w * 0.5], [cx + w * 0.2, cy - h + w * 0.1], [cx + w, cy - h - w * 0.3], [cx + w, cy - h + w * 0.3], [cx - w, cy - h + w * 0.3]]); ctx.fill();
    };
    column(x - r * 0.35, y + r * 0.0, r * 0.11, r * 0.42);
    column(x + r * 0.3, y - r * 0.12, r * 0.1, r * 0.26);
    // fallen drum
    ctx.save(); ctx.translate(x + r * 0.1, y + r * 0.38); ctx.rotate(-0.25);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(-r * 0.26 + 2, -r * 0.08 + 3, r * 0.52, r * 0.17);
    const gg = ctx.createLinearGradient(0, -r * 0.09, 0, r * 0.09); gg.addColorStop(0, "#e2ddcc"); gg.addColorStop(1, "#5d5b52");
    ctx.fillStyle = gg; ctx.fillRect(-r * 0.26, -r * 0.09, r * 0.52, r * 0.18);
    ctx.fillStyle = "#c6c1b0"; ctx.beginPath(); ctx.ellipse(r * 0.26, 0, r * 0.04, r * 0.09, 0, 0, 7); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 9; i++) { ctx.fillStyle = "rgba(90,140,80,0.55)"; ctx.beginPath(); ctx.arc(x + (rnd() - 0.5) * r * 1.2, y + (rnd() - 0.4) * r * 1.0, 1.2 + rnd() * 1.8, 0, 7); ctx.fill(); }
  }

  // ---------- built structures: stone wall and watchtower (side-coloured banner) ----------
  const BAN = { p: ["#4f9a68", "#1f5a39"], q: ["#7fc58f", "#2f8159"], e: ["#7d5aa0", "#432a5e"], f: ["#a98bd2", "#5c3f88"], n: ["#69736d", "#373f3b"], m: ["#c9a24f", "#7a5a26"] };
  // neutral camps: a timbered inn with a tankard sign, a round halfling hut, a log lodge with antlers. The banner shows who they side with.
  Art.campSprite = function (kind, side, scale) {
    const key = "camp" + kind + side + scale;
    if (cache[key]) return cache[key];
    const W = 84, H = 84, c = mk(W * scale, H * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = W / 2, y = H - 22;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.ellipse(x + 4, y + 4, 30, 9, 0, 0, 7); ctx.fill();
    const wood = (x0, y0, w, h) => { const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, "#9a7444"); g.addColorStop(0.5, "#6b4b28"); g.addColorStop(1, "#3a2814"); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = "rgba(20,12,6,0.55)"; ctx.lineWidth = 0.7; for (let yy = y0 + 4; yy < y0 + h; yy += 4) { ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w, yy); ctx.stroke(); } };
    if (kind === "inn") {
      for (let i = 0; i < 6; i++) stoneBlock(ctx, x - 24 + i * 8, y - 6, 8, 6);
      wood(x - 22, y - 26, 44, 20);
      ctx.strokeStyle = "#2a1a0c"; ctx.lineWidth = 1.6; [[-22, -26, 22, -6], [22, -26, -22, -6]].forEach(([a, b, cc, d]) => { ctx.beginPath(); ctx.moveTo(x + a, y + b); ctx.lineTo(x + cc, y + d); ctx.stroke(); });
      poly(ctx, [[x - 27, y - 25], [x, y - 44], [x + 27, y - 25]]); let g = ctx.createLinearGradient(x - 27, y - 44, x + 27, y - 25); g.addColorStop(0, "#5d6266"); g.addColorStop(1, "#24272a"); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.stroke();
      ctx.fillStyle = "#f0d48e"; ctx.fillRect(x - 15, y - 21, 6, 6); ctx.fillRect(x + 9, y - 21, 6, 6);
      ctx.fillStyle = "#1a120a"; ctx.fillRect(x - 4, y - 16, 8, 10);
      ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 27, y - 6); ctx.lineTo(x + 27, y - 30); ctx.lineTo(x + 36, y - 30); ctx.stroke();
      ctx.fillStyle = "#d2ac5c"; ctx.fillRect(x + 31, y - 28, 7, 9); ctx.strokeStyle = "#6f5522"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 39, y - 23.5, 2.6, -1.6, 1.6); ctx.stroke();
      ctx.fillStyle = "#fff4cf"; ctx.fillRect(x + 31, y - 29, 7, 2);
    } else if (kind === "hamlet") {
      const g0 = ctx.createRadialGradient(x - 6, y - 16, 2, x, y - 10, 24); g0.addColorStop(0, "#d9c79a"); g0.addColorStop(1, "#7a6a44");
      ctx.fillStyle = g0; ctx.beginPath(); ctx.ellipse(x, y - 10, 22, 13, 0, Math.PI, 0); ctx.lineTo(x + 22, y - 4); ctx.lineTo(x - 22, y - 4); ctx.closePath(); ctx.fill();
      const g1 = ctx.createLinearGradient(x, y - 44, x, y - 14); g1.addColorStop(0, "#9fbf6a"); g1.addColorStop(1, "#3f5e2a");
      ctx.fillStyle = g1; ctx.beginPath(); ctx.ellipse(x, y - 18, 27, 20, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(20,40,14,0.5)"; ctx.lineWidth = 0.8; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 7, y - 18); ctx.quadraticCurveTo(x + i * 5, y - 30, x + i * 2, y - 37); ctx.stroke(); }
      ctx.fillStyle = "#2c6a3f"; ctx.beginPath(); ctx.arc(x, y - 9, 6, Math.PI, 0); ctx.fillRect(x - 6, y - 9, 12, 5); ctx.fill();
      ctx.fillStyle = "#f0d48e"; ctx.beginPath(); ctx.arc(x + 3.5, y - 8, 1, 0, 7); ctx.fill();
      ctx.fillStyle = "#f0d48e"; ctx.beginPath(); ctx.arc(x - 14, y - 12, 2.6, 0, 7); ctx.arc(x + 14, y - 12, 2.6, 0, 7); ctx.fill();
      ctx.fillStyle = "#7a5a32"; ctx.fillRect(x + 12, y - 44, 4, 10); ctx.fillStyle = "rgba(230,225,210,0.35)"; ctx.beginPath(); ctx.arc(x + 15, y - 49, 3, 0, 7); ctx.arc(x + 18, y - 54, 4, 0, 7); ctx.fill();
    } else {
      wood(x - 24, y - 22, 48, 16);
      ctx.fillStyle = "#3a2814"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 24, y - 20 + i * 4, 2, 0, 7); ctx.arc(x + 24, y - 20 + i * 4, 2, 0, 7); ctx.fill(); }
      poly(ctx, [[x - 29, y - 21], [x, y - 40], [x + 29, y - 21]]); const g = ctx.createLinearGradient(x, y - 40, x, y - 21); g.addColorStop(0, "#4f6a3a"); g.addColorStop(1, "#1f3018"); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.stroke();
      ctx.strokeStyle = "#e6dcc2"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      [[-1, 1]].forEach(() => { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y - 41); ctx.quadraticCurveTo(x + sx * 8, y - 48, x + sx * 12, y - 52); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + sx * 6, y - 46); ctx.lineTo(x + sx * 4, y - 52); ctx.stroke(); } });
      ctx.fillStyle = "#1a120a"; ctx.fillRect(x - 4, y - 16, 8, 10); ctx.fillStyle = "#f0d48e"; ctx.fillRect(x - 16, y - 18, 5, 5); ctx.fillRect(x + 11, y - 18, 5, 5);
      pine(ctx, x - 31, y - 4, 16);
    }
    banner(ctx, x - 26, y - 8, side, 10);
    c.ox = x; c.oy = y - 10; c.w = W; c.h = H;
    return (cache[key] = c);
  };
  function stoneBlock(ctx, x, y, w, h) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#d1ccbb"); g.addColorStop(0.55, "#8b877a"); g.addColorStop(1, "#45443d");
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(10,10,8,0.7)"; ctx.lineWidth = 0.8; ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(255,250,235,0.3)"; ctx.beginPath(); ctx.moveTo(x + 0.8, y + h - 0.8); ctx.lineTo(x + 0.8, y + 0.8); ctx.lineTo(x + w - 0.8, y + 0.8); ctx.stroke();
  }
  function banner(ctx, x, y, side, s) {
    const b = BAN[side] || BAN.n;
    ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.6); ctx.stroke();
    poly(ctx, [[x, y - s * 1.6], [x + s, y - s * 1.45], [x + s * 0.75, y - s * 1.2], [x + s, y - s * 0.95], [x, y - s * 0.9]]);
    const g = ctx.createLinearGradient(x, y - s * 1.6, x + s, y - s * 0.9); g.addColorStop(0, b[0]); g.addColorStop(1, b[1]); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(240,212,142,0.95)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#f0d48e"; ctx.beginPath(); ctx.arc(x, y - s * 1.65, 1.6, 0, 7); ctx.fill();
  }
  Art.wallSprite = function (side, scale) {
    const key = "wallS" + side + scale;
    if (cache[key]) return cache[key];
    const W = 74, H = 66, c = mk(W * scale, H * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = W / 2, y = H / 2 + 8;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5; ctx.fillStyle = "#000"; ctx.fillRect(x - 28, y - 14, 56, 24); ctx.restore();
    const bw = 14, bh = 8;
    for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) {
      const off = row % 2 ? bw / 2 : 0, bx = x - 28 + (i + 2) * bw - off, by = y + 10 - (row + 1) * bh;
      const x0 = Math.max(bx, x - 28), x1 = Math.min(bx + bw, x + 28); if (x1 - x0 > 2) stoneBlock(ctx, x0, by, x1 - x0, bh);
    }
    for (let i = 0; i < 4; i++) stoneBlock(ctx, x - 28 + i * 15.5, y - 14 - 7, 9, 7);
    ctx.fillStyle = "rgba(90,140,80,0.6)"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 26 + Math.random() * 52, y + 6 + Math.random() * 4, 1.4 + Math.random(), 0, 7); ctx.fill(); }
    banner(ctx, x + 22, y - 21, side, 9);
    c.ox = x; c.oy = y; c.w = W; c.h = H;
    return (cache[key] = c);
  };
  Art.towerSprite = function (side, scale) {
    const key = "towerS" + side + scale;
    if (cache[key]) return cache[key];
    const W = 70, H = 114, c = mk(W * scale, H * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = W / 2, y = H - 18;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.ellipse(x + 6, y + 4, 26, 9, 0, 0, 7); ctx.fill();
    // tapered stone shaft
    const top = y - 58, wb = 20, wt = 15;
    poly(ctx, [[x - wb, y], [x - wt, top], [x + wt, top], [x + wb, y]]);
    let g = ctx.createLinearGradient(x - wb, 0, x + wb, 0); g.addColorStop(0, "#d6d1c0"); g.addColorStop(0.45, "#9a9586"); g.addColorStop(1, "#3c3b35"); ctx.fillStyle = g; ctx.fill();
    ctx.save(); poly(ctx, [[x - wb, y], [x - wt, top], [x + wt, top], [x + wb, y]]); ctx.clip();
    ctx.strokeStyle = "rgba(15,15,12,0.55)"; ctx.lineWidth = 0.8;
    for (let k = 0; k < 8; k++) { const yy = y - k * 7.5; ctx.beginPath(); ctx.moveTo(x - 30, yy); ctx.lineTo(x + 30, yy); ctx.stroke(); for (let j = -3; j <= 3; j++) { const xx = x + j * 9 + (k % 2) * 4.5; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - 7.5); ctx.stroke(); } }
    ctx.restore();
    // arrow slit and door
    ctx.fillStyle = "#050505"; ctx.fillRect(x - 1.5, top + 16, 3, 10);
    ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x - 6, y - 12); ctx.arc(x, y - 12, 6, Math.PI, 0); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fillStyle = "#1a120a"; ctx.fill();
    ctx.strokeStyle = "rgba(240,212,142,0.55)"; ctx.lineWidth = 0.8; ctx.stroke();
    // timber platform with crenellated parapet
    ctx.fillStyle = "#5a4024"; ctx.fillRect(x - 21, top - 4, 42, 5);
    for (let i = 0; i < 5; i++) stoneBlock(ctx, x - 21 + i * 9, top - 12, 6, 8);
    stoneBlock(ctx, x - 21, top - 6, 42, 3);
    banner(ctx, x + 2, top - 12, side, 13);
    c.ox = x; c.oy = y - 8; c.w = W; c.h = H;
    return (cache[key] = c);
  };

  // ---------- tokens ----------
  const METAL = {
    p: ["#fff4cf", "#d2ac5c", "#6f5522", "#9a7735", "#f0d48e"],
    e: ["#ece6f2", "#9f97a8", "#3d3646", "#6d6578", "#cfc7d6"],
    n: ["#efe8d6", "#b0a68e", "#4f4838", "#7d7462", "#d8cfb8"],
    q: ["#fffbe6", "#e6d08a", "#8a7436", "#b79f55", "#fff0b8"],
    f: ["#f4eefa", "#b7aec3", "#4a4256", "#82788f", "#ddd5e6"],
    m: ["#fff0c8", "#c9a24f", "#5e4320", "#9a7735", "#e8cf8e"],
    // faction rims (rules v5): elves moon-silver, orcs bronze, undead bone
    Felves: ["#f4fbf5", "#b4d3bf", "#3e5a4a", "#77977f", "#dcefe1"],
    Forcs: ["#f6e2c0", "#b48a52", "#4a3218", "#7d5a30", "#ddbd8a"],
    Fundead: ["#fbf6e8", "#d8cfb6", "#5b5444", "#958c74", "#eee6cf"],
    Fdwarves: ["#fff2c4", "#e0b25a", "#5a3e16", "#a47a36", "#f4d68e"], // rules v13: burnished dwarf gold
    Flizardfolk: ["#eaf7d8", "#a9c98a", "#3c5a2c", "#6f8f4e", "#d4ebb6"], // rules v14: mossy jade
    Fdragonborn: ["#fff6d8", "#e8c46a", "#6a4a14", "#b08a3a", "#f8e0a0"], // rules v14: hoard gold
    Fgoblins: ["#fbe9cf", "#cf9a5e", "#5a3818", "#94663a", "#f0cc9a"], // rules v14: scrap copper
  };
  const ENAMEL = {
    p: ["#4f9a68", "#1f5a39", "#0b2416"],
    e: ["#7d5aa0", "#432a5e", "#1a0f27"],
    n: ["#69736d", "#373f3b", "#151a18"],
    q: ["#7fc58f", "#2f8159", "#0e3a28"],
    f: ["#a98bd2", "#5c3f88", "#25143a"],
    m: ["#a6844a", "#5e4524", "#231709"],
  };
  function metalGrad(ctx, x, y, r, side) {
    const m = METAL[side], g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, m[0]); g.addColorStop(0.3, m[1]); g.addColorStop(0.55, m[2]); g.addColorStop(0.8, m[3]); g.addColorStop(1, m[4]);
    return g;
  }
  Art.metalGrad = metalGrad;
  const GLYPH = {
    // rules v14 emblems: a slit reptile eye, a horned drake head, a cog
    scale(c) { c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(0, -13, 13, 0); c.quadraticCurveTo(0, 13, -13, 0); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.ellipse(0, 0, 2.2, 7.2, 0, 0, 7); c.fill(); c.restore(); },
    drake(c) { c.beginPath(); c.moveTo(-11, 11); c.lineTo(-8, -2); c.quadraticCurveTo(-7, -9, 0, -10); c.lineTo(6, -14); c.lineTo(5, -8); c.quadraticCurveTo(11, -6, 13, -1); c.lineTo(5, 1); c.lineTo(9, 5); c.lineTo(1, 5); c.quadraticCurveTo(-2, 8, -2, 12); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(1, -5, 1.7, 0, 7); c.fill(); c.restore(); },
    gear(c) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r = i % 2 ? 9 : 12.5; c.lineTo(Math.cos(a - 0.17) * r, Math.sin(a - 0.17) * r); c.lineTo(Math.cos(a + 0.17) * r, Math.sin(a + 0.17) * r); } c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); c.restore(); },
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
    // cook: a long-handled ladle with a deep bowl
    ladle(c) { c.save(); c.translate(-2, 3); c.rotate(-0.62); c.fillRect(-1.7, -19, 3.4, 15); c.beginPath(); c.arc(0, -19.5, 2.6, 0, 7); c.fill(); c.restore(); c.beginPath(); c.ellipse(-2, 4, 9, 7, -0.3, 0, Math.PI * 2); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.ellipse(-2.4, 1.6, 6.4, 1.6, -0.3, 0, 7); c.fill(); c.restore(); c.beginPath(); c.ellipse(-2.4, 2.2, 5.6, 1.2, -0.3, 0, Math.PI); c.fill(); },
    // forager: a tied grain sack
    sack(c) { c.beginPath(); c.moveTo(-4, -8); c.quadraticCurveTo(-12, -2, -11, 6); c.quadraticCurveTo(-10, 12, 0, 12); c.quadraticCurveTo(10, 12, 11, 6); c.quadraticCurveTo(12, -2, 4, -8); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-5, -9); c.lineTo(-7, -13); c.lineTo(-2, -11); c.lineTo(0, -14); c.lineTo(2, -11); c.lineTo(7, -13); c.lineTo(5, -9); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-5, -8.5, 10, 1.6); c.beginPath(); c.arc(0, 3, 2.4, 0, 7); c.fill(); c.restore(); },
    // stone wall: coursed blocks with crenels
    wall(c) { c.fillRect(-12, -7, 24, 18); c.fillRect(-12, -11, 5, 4); c.fillRect(-2.5, -11, 5, 4); c.fillRect(7, -11, 5, 4); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-12, -1.4, 24, 1.3); c.fillRect(-12, 4.8, 24, 1.3); c.fillRect(-4.5, -7, 1.3, 5.6); c.fillRect(5, -7, 1.3, 5.6); c.fillRect(0.2, -0.1, 1.3, 4.9); c.fillRect(-8.5, -0.1, 1.3, 4.9); c.fillRect(8.4, -0.1, 1.3, 4.9); c.fillRect(-4.5, 6.1, 1.3, 4.9); c.fillRect(5, 6.1, 1.3, 4.9); c.restore(); },
    // sellsword: a straight sword with a cross guard
    sword(c) { c.save(); c.rotate(-0.7); c.fillRect(-1.6, -14, 3.2, 18); c.beginPath(); c.moveTo(-1.6, -14); c.lineTo(0, -17); c.lineTo(1.6, -14); c.fill(); c.fillRect(-7, 3.5, 14, 2.6); c.fillRect(-1.3, 6, 2.6, 6); c.beginPath(); c.arc(0, 13, 2, 0, 7); c.fill(); c.restore(); },
    // dwarf axeman: a bearded axe on a haft
    axe(c) { c.save(); c.rotate(0.35); c.fillRect(-1.4, -12, 2.8, 25); c.beginPath(); c.moveTo(1, -11); c.quadraticCurveTo(12, -13, 12, -3); c.quadraticCurveTo(7, -4, 1, 1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-1, -9); c.quadraticCurveTo(-7, -9, -8, -4); c.lineTo(-1, -3); c.fill(); c.restore(); },
    // ranger: a leaf-bladed arrow
    ranger(c) { c.save(); c.rotate(-0.78); c.fillRect(-1, -6, 2, 19); c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(5, -9, 0, -5); c.quadraticCurveTo(-5, -9, 0, -15); c.fill(); c.beginPath(); c.moveTo(-1, 9); c.lineTo(-5, 14); c.lineTo(-1, 12); c.moveTo(1, 9); c.lineTo(5, 14); c.lineTo(1, 12); c.fill(); c.restore(); },
    // halfling slinger: a sling loop with a stone
    sling(c) { c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(-4, 6, 3, 8); c.moveTo(9, -10); c.quadraticCurveTo(6, 4, 3, 8); c.stroke(); c.beginPath(); c.arc(3, 8, 4, 0, 7); c.fill(); },
    // supply cart: a box on a spoked wheel
    cart(c) { c.fillRect(-12, -8, 22, 9); c.fillRect(10, -5, 4, 2); c.lineWidth = 2; c.beginPath(); c.arc(-3, 6, 6, 0, 7); c.stroke(); c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const a = i * 0.785; c.beginPath(); c.moveTo(-3 + Math.cos(a) * 6, 6 + Math.sin(a) * 6); c.lineTo(-3 - Math.cos(a) * 6, 6 - Math.sin(a) * 6); c.stroke(); } },
    // camps (used for small tokens in the panel)
    mug(c) { c.fillRect(-8, -8, 12, 18); c.lineWidth = 2.4; c.beginPath(); c.arc(5, 1, 5, -1.4, 1.4); c.stroke(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-5, -4, 1.6, 11); c.fillRect(0, -4, 1.6, 11); c.restore(); c.beginPath(); c.arc(-6, -9, 3, 0, 7); c.arc(-1, -10, 3.4, 0, 7); c.arc(3, -9, 2.6, 0, 7); c.fill(); },
    hut(c) { c.beginPath(); c.ellipse(0, -1, 13, 11, 0, Math.PI, 0); c.closePath(); c.fill(); c.fillRect(-10, -1, 20, 10); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(0, 4, 4, Math.PI, 0); c.fill(); c.fillRect(-4, 4, 8, 5); c.restore(); },
    lodge(c) { c.beginPath(); c.moveTo(-13, 0); c.lineTo(0, -10); c.lineTo(13, 0); c.closePath(); c.fill(); c.fillRect(-10, 1, 20, 9); c.lineWidth = 1.6; c.lineCap = "round"; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(sx * 6, -15, sx * 9, -16); c.stroke(); } },
    hall(c) { c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -11); c.lineTo(12, 0); c.closePath(); c.fill(); c.fillRect(-9, 1, 18, 10); },
    // factions (rules v5)
    leaf(c) { c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(12, -3, 0, 13); c.quadraticCurveTo(-12, -3, 0, -13); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -9); c.lineTo(0, 10); c.moveTo(0, -2); c.lineTo(5, -6); c.moveTo(0, -2); c.lineTo(-5, -6); c.moveTo(0, 4); c.lineTo(5, 0); c.moveTo(0, 4); c.lineTo(-5, 0); c.stroke(); c.restore(); },
    tusk(c) { for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 10, -11); c.quadraticCurveTo(sx * 13, 7, sx * 1, 12); c.quadraticCurveTo(sx * 7, 2, sx * 5, -11); c.closePath(); c.fill(); } c.fillRect(-6, -13, 12, 3); },
    skull(c) { c.beginPath(); c.arc(0, -2, 10, 0, 7); c.fill(); c.fillRect(-5.5, 5, 11, 7); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(-4, -2, 3, 0, 7); c.arc(4, -2, 3, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 2); c.lineTo(-1.8, 5.2); c.lineTo(1.8, 5.2); c.closePath(); c.fill(); c.fillRect(-2.6, 8, 1.2, 4); c.fillRect(1.4, 8, 1.2, 4); c.restore(); },
    // rules v5: bigger rosters and hero classes
    // rules v15 hero classes: a beamed note (Bard), a dagger (Rogue), a summoning star (Summoner); the Artificer wears the cog
    note(c) { c.beginPath(); c.ellipse(-6, 8, 4.4, 3.3, -0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(7, 5, 4.4, 3.3, -0.4, 0, 7); c.fill(); c.fillRect(-2.6, -11, 2.4, 19); c.fillRect(10.4, -14, 2.4, 19); c.beginPath(); c.moveTo(-2.6, -11); c.lineTo(12.8, -14); c.lineTo(12.8, -9); c.lineTo(-2.6, -6); c.closePath(); c.fill(); },
    dagger(c) { c.save(); c.rotate(0.62); c.beginPath(); c.moveTo(0, -16); c.lineTo(3, -10); c.lineTo(2.2, 3); c.lineTo(-2.2, 3); c.lineTo(-3, -10); c.closePath(); c.fill(); c.fillRect(-7, 3, 14, 2.6); c.fillRect(-1.5, 5.6, 3, 6.4); c.beginPath(); c.arc(0, 13.4, 2.2, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(-0.5, -12, 1, 13); c.restore(); c.restore(); },
    star(c) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? 5.2 : 13; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(0, 0.6, 2.6, 0, 7); c.fill(); c.restore(); },
    fist(c) { c.beginPath(); c.moveTo(-10, -2); c.quadraticCurveTo(-10, -10, -4, -10); c.lineTo(8, -10); c.quadraticCurveTo(12, -10, 12, -5); c.lineTo(12, 4); c.quadraticCurveTo(12, 12, 4, 12); c.lineTo(-4, 12); c.quadraticCurveTo(-10, 12, -10, 6); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 1.5; for (const x of [-3, 2.5, 7.5]) { c.beginPath(); c.moveTo(x, -10); c.lineTo(x, -3); c.stroke(); } c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-2, -1, 2, 3); c.stroke(); c.restore(); },
    catapult(c) { c.fillRect(-12, 5, 24, 3.4); c.beginPath(); c.arc(-7, 10, 3.4, 0, 7); c.fill(); c.beginPath(); c.arc(7, 10, 3.4, 0, 7); c.fill(); c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(-6, 6); c.lineTo(0, -2); c.lineTo(6, 6); c.stroke(); c.beginPath(); c.moveTo(-9, 4); c.lineTo(8, -10); c.stroke(); c.beginPath(); c.arc(9, -12, 3.6, 0, 7); c.fill(); },
    wing(c) { c.beginPath(); c.moveTo(-12, 9); c.quadraticCurveTo(-10, -8, 11, -12); c.quadraticCurveTo(6, -7, 12, -4); c.quadraticCurveTo(4, -1, 9, 3); c.quadraticCurveTo(0, 4, 4, 9); c.quadraticCurveTo(-5, 8, -12, 9); c.closePath(); c.fill(); },
    spear(c) { c.save(); c.rotate(0.6); c.fillRect(-1.3, -8, 2.6, 22); c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(6, -11, 0, -6); c.quadraticCurveTo(-6, -11, 0, -17); c.fill(); c.restore(); },
    sun(c) { c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fill(); c.lineWidth = 2.2; c.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(Math.cos(a) * 8.2, Math.sin(a) * 8.2); c.lineTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); c.stroke(); } },
    tree(c) { c.fillRect(-2.2, 1, 4.4, 12); c.fillRect(-6, 11, 12, 2.2); c.beginPath(); c.arc(0, -6, 8, 0, 7); c.arc(-7, -1, 5.5, 0, 7); c.arc(7, -1, 5.5, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(-2.5, -6, 1.3, 0, 7); c.arc(2.5, -6, 1.3, 0, 7); c.fill(); c.restore(); },
  };
  Art.GLYPH = GLYPH;
  function glyph(ctx, name, side, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    const fn = GLYPH[name] || GLYPH.shield;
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
    const fm = opts && opts.fac && METAL["F" + opts.fac] ? "F" + opts.fac : side;
    const key = side + gname + r + scale + (opts && opts.studs ? "s" : "") + (fm !== side ? fm : "");
    if (cache[key]) return cache[key];
    const pad = 10, S = (r + pad) * 2, c = mk(S * scale, S * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const x = S / 2, y = S / 2;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = metalGrad(ctx, x, y, r, fm); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
    if (opts && opts.studs) {
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.9; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.arc(px + 0.4, py + 0.6, 1.4, 0, 7); ctx.fill(); ctx.fillStyle = METAL[fm][0]; ctx.beginPath(); ctx.arc(px, py, 1.1, 0, 7); ctx.fill(); }
    }
    const ri = r * (opts && opts.studs ? 0.76 : 0.8);
    const en = ENAMEL[side], g = ctx.createRadialGradient(x - ri * 0.35, y - ri * 0.4, ri * 0.05, x, y, ri);
    g.addColorStop(0, en[0]); g.addColorStop(0.55, en[1]); g.addColorStop(1, en[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.clip(); ctx.globalAlpha = 0.25; ctx.globalCompositeOperation = "overlay"; ctx.drawImage(noise(), 0, 0, 60, 60, x - ri, y - ri, ri * 2, ri * 2); ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, ri, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,250,230,0.25)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(x, y, ri - 1.2, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
    glyph(ctx, gname, fm, x, y, (ri / 13) * 0.82);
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

  const FBAN = {
    humans: { field: ["#3c8a5a", "#1f3a29", "#0c1f14"], trim: "p", emblem: "shield" },
    elves: { field: ["#5fae84", "#24503a", "#0d2419"], trim: "Felves", emblem: "leaf" },
    orcs: { field: ["#7a5530", "#3c2814", "#1a1009"], trim: "Forcs", emblem: "tusk" },
    undead: { field: ["#5b3d78", "#2a1c3b", "#120b1a"], trim: "Fundead", emblem: "skull" },
    dwarves: { field: ["#5e6a72", "#2e363c", "#14191c"], trim: "Fdwarves", emblem: "anvil" },
    lizardfolk: { field: ["#3f8f7a", "#1d4a3e", "#0b2019"], trim: "Flizardfolk", emblem: "scale" },
    dragonborn: { field: ["#4a6aa8", "#24365e", "#0e1628"], trim: "Fdragonborn", emblem: "drake" },
    goblins: { field: ["#8a8a3a", "#44461c", "#1c1e0a"], trim: "Fgoblins", emblem: "gear" },
  };
  Art.FBAN = FBAN;
  Art.facBanner = function (fac, scale) {
    const B = FBAN[fac] || FBAN.humans, key = "fban" + fac + scale;
    if (cache[key]) return cache[key];
    const W = 64, H = 92, c = mk(W * scale, H * scale), ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const L = 10, Rr = W - 10, T = 12, Bt = H - 8, notch = 14;
    // pole
    ctx.fillStyle = metalGrad(ctx, W / 2, 6, 30, B.trim); ctx.fillRect(4, 5, W - 8, 5);
    ctx.beginPath(); ctx.arc(5, 7.5, 3.4, 0, 7); ctx.arc(W - 5, 7.5, 3.4, 0, 7); ctx.fill();
    const shape = () => { ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(Rr, T); ctx.lineTo(Rr, Bt); ctx.lineTo(W / 2, Bt - notch); ctx.lineTo(L, Bt); ctx.closePath(); };
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; shape(); ctx.fillStyle = "#000"; ctx.fill(); ctx.restore();
    shape(); let g = ctx.createLinearGradient(0, T, W, Bt); g.addColorStop(0, B.field[0]); g.addColorStop(0.55, B.field[1]); g.addColorStop(1, B.field[2]); ctx.fillStyle = g; ctx.fill();
    ctx.save(); shape(); ctx.clip(); ctx.globalAlpha = 0.22; ctx.globalCompositeOperation = "overlay"; ctx.drawImage(noise(), 0, 0, 60, 60, 0, 0, W, H); ctx.restore();
    // knot border: an over-under braid just inside the edge
    ctx.save(); shape(); ctx.clip();
    ctx.strokeStyle = metalGrad(ctx, W / 2, H / 2, 46, B.trim); ctx.lineWidth = 1.6;
    for (const off of [0, Math.PI]) { ctx.beginPath(); for (let y = T + 4; y <= Bt - 6; y += 1) { const dx = Math.sin(y / 3.2 + off) * 2.2; ctx.lineTo(L + 4.5 + dx, y); } ctx.stroke(); ctx.beginPath(); for (let y = T + 4; y <= Bt - 6; y += 1) { const dx = Math.sin(y / 3.2 + off) * 2.2; ctx.lineTo(Rr - 4.5 + dx, y); } ctx.stroke(); }
    ctx.restore();
    shape(); ctx.strokeStyle = metalGrad(ctx, W / 2, H / 2, 46, B.trim); ctx.lineWidth = 2; ctx.stroke();
    glyph(ctx, B.emblem, B.trim, W / 2, T + 30, 1.25);
    c.ox = W / 2; c.oy = 6; c.w = W; c.h = H;
    return (cache[key] = c);
  };
  Art.images = {};
  Art.load = function (map) {
    return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res) => { const im = new Image(); im.onload = () => { Art.images[k] = im; res(); }; im.onerror = () => res(); im.src = src; })));
  };
})();
