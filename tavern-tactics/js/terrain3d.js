/* O'Neills Tavern Tactics — 2.5D tabletop diorama: tilted, extruded hex blocks with stepped elevation, sunken water,
   upright painted props (trees, crags, mines, barns, standing stones), soft tabletop mist and an oak table surround.
   Purely presentational: game.js asks for geometry (K, EL) and sprites; no rules live here. */
(function () {
  const Art = window.OnyxArt;
  const T3 = (window.OnyxT3 = {});
  const SQ3 = Math.sqrt(3);
  const K = (T3.K = 0.9); // 5.1: less squashed, rows breathe // vertical foreshortening of the tabletop (4.3: a touch more top-down so rows breathe)
  const SLAB = (T3.SLAB = 9); // thickness of every terrain block above the onyx slab
  // tile top height above the meadow level, in board px (negative = sunken)
  const EL = (T3.EL = { ".": 0, p: 0, f: 0, m: -3, d: -5, w: -8, r: 0, g: 0, G: 0, h: 24, x: 0 }); // 7.7: OT2 crags lie flush with the meadow too // 7.7: OT2 landmarks lie flush with the meadow (Last Call restores 2/4/5 in setTheme)
  T3.TOP = 30; // headroom above row 0 for peaks and trees
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const reseed = (s) => (seed = (Math.abs(s | 0) % 2147483646) + 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpCol = (a, b, t) => { const A = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), B = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16)); return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(",") + ")"; };
  const FLAT = (T3.FLAT = { ".": 1, f: 1, p: 1, h: 1 });
  const isFlat = (t) => !!FLAT[t] || t === "g" || t === "G" || t === "r" || t === "x" || t === "w" || t === "d" || t === "m"; // 7.7: OT2 pools lie in the meadow with a soft painted shore, no carved hex rim // 7.7: OT2 landmarks blend into the meadow too // the flocked battle-mat tiles that blend into one another

  // ---------- geometry ----------
  // pointy-top hex, squashed: v0 upper-right, v1 lower-right, v2 bottom, v3 lower-left, v4 upper-left, v5 top
  function pts(x, y, r) { const o = []; for (let i = 0; i < 6; i++) { const a = (Math.PI / 180) * (60 * i - 30); o.push([x + r * Math.cos(a), y + r * Math.sin(a) * K]); } return o; }
  T3.pts = pts;
  function path(ctx, P) { ctx.beginPath(); P.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); }
  T3.hexPath = (ctx, x, y, r) => path(ctx, pts(x, y, r));
  T3.inHex = function (px, py, x, y, r) { // point in squashed hex
    const dx = Math.abs(px - x) / (r * SQ3 / 2), dy = Math.abs(py - y) / (r * K);
    if (dx > 1 || dy > 1) return false;
    return dy <= 1 - dx * 0.5 + 1e-9;
  };
  // the front cliff face hanging under a tile top (lower-left edge, bottom, lower-right edge) dropped by h
  T3.inWall = function (px, py, x, y, r, h) {
    if (h <= 0) return false;
    const P = pts(x, y, r), L = P[3], B = P[2], Rr = P[1];
    if (px < L[0] || px > Rr[0]) return false;
    const yTop = px <= B[0] ? lerp(L[1], B[1], (px - L[0]) / (B[0] - L[0])) : lerp(B[1], Rr[1], (px - B[0]) / (Rr[0] - B[0]));
    return py >= yTop && py <= yTop + h;
  };

  // ---------- noise / textures ----------
  let NZ = null;
  function nz() { if (NZ) return NZ; NZ = Art.noise(); return NZ; }
  function speck(ctx, x, y, w, h, n, cols, s0, s1) {
    for (let i = 0; i < n; i++) { ctx.fillStyle = cols[(rnd() * cols.length) | 0]; const s = s0 + rnd() * (s1 - s0); ctx.fillRect(x + rnd() * w, y + rnd() * h, s, s * (0.6 + rnd() * 0.6)); }
  }
  function blotch(ctx, x, y, w, h, n, col, r0, r1) {
    for (let i = 0; i < n; i++) { const cx = x + rnd() * w, cy = y + rnd() * h, rr = r0 + rnd() * (r1 - r0); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
  }
  // top-down ground texture, 2R x 2R board px (squashed later)
  const TEX = {};
  // 4.3: Last Call repaints the same diorama as a drowned parish: cracked asphalt, overgrown lots, black bayou water,
  // wrecked cars, levees and cypress swamp. Pure presentation; the terrain letters and their rules are unchanged.
  let LCT = false;

  // 5.4: hand-painted seamless world-space terrain textures (0% red, pre-baked WebP)
  const TILE_VER = "u88";
  const TILE_OT2 = { ".": "ot2-meadow", f: "ot2-meadow", w: "ot2-water", d: "ot2-water", m: "ot2-marsh", h: "ot2-meadow", x: "ot2-meadow", r: "ot2-meadow", g: "ot2-meadow", G: "ot2-meadow", p: "ot2-meadow" }; // 7.7: landmarks sit on the same meadow grass as the open ground
  const TILE_REGIONS = { wheat: "ot2-wheat", autumn: "ot2-autumn", highland: "ot2-highland" }; // 7.9.1: varied painted board regions (0% red)
  const TILE_LC  = { ".": "lc-street",  f: "lc-lot",     w: "lc-bayou",  d: "lc-bayou",  m: "lc-swamp",  h: "lc-levee",  x: "lc-levee",  r: "lc-lot",    g: "lc-lot",    G: "lc-lot",    p: "lc-lot" };
  const TILE_IM = {}, TILE_BUSY = {};
  let tileFire = 0;
  function fireTileReady() {
    if (tileFire) return;
    tileFire = setTimeout(() => {
      tileFire = 0;
      for (const k in TEX) delete TEX[k];
      try { window.dispatchEvent(new Event("onyx-terrain")); } catch (e) { /* old browser */ }
    }, 80);
  }
  function loadTileSet(names) {
    if (typeof Image === "undefined") return;
    for (const n of new Set(Object.values(names))) {
      if (TILE_IM[n] || TILE_BUSY[n]) continue;
      TILE_BUSY[n] = true;
      const im = new Image(); im.decoding = "async";
      im.onload = () => { TILE_IM[n] = im; fireTileReady(); };
      im.onerror = () => { TILE_BUSY[n] = false; };
      im.src = "img/tiles/" + n + ".webp?v=" + TILE_VER;
    }
  }
  function tileImgFor(t) {
    const map = LCT ? TILE_LC : TILE_OT2;
    return TILE_IM[map[t] || map["."]] || null;
  }
  T3.tilesReady = () => {
    const map = LCT ? TILE_LC : TILE_OT2;
    return Object.values(map).every((n) => !!TILE_IM[n]);
  };
  // 5.4.1: lazy-load only the active mode's terrain tiles & props when entering a board (not on the title screen)
  const PAT_CACHE = new WeakMap();
  function tilePattern(ctx, im) {
    let m = PAT_CACHE.get(ctx);
    if (!m) { m = new Map(); PAT_CACHE.set(ctx, m); }
    let p = m.get(im);
    if (!p) { p = ctx.createPattern(im, "repeat"); m.set(im, p); }
    return p;
  }
  function fillWorldTile(ctx, im, cx, cy, r, R) {
    const pat = tilePattern(ctx, im);
    if (!pat) return false;
    // Scale 384px tile to ~5.0*R world px so brushwork is rich & continuous across adjacent hexes
    const ps = (R * 5.0) / (im.naturalWidth || 384);
    ctx.save();
    ctx.scale(ps, ps * K);
    ctx.fillStyle = pat;
    const pad = r * 1.35;
    ctx.fillRect((cx - pad) / ps, (cy - pad) / (ps * K), (pad * 2) / ps, (pad * 2) / (ps * K));
    ctx.restore();
    return true;
  }

  // 7.7: in OT2 the landmark hexes (mines, Mother Lode, ruins) lie flush with the meadow instead of standing as raised stone blocks
  const EL_LC_LANDMARK = { g: 0, G: 0, r: 0, x: 0 };
  T3.setTheme = function (th) {
    const lc = th === "lc"; if (lc === LCT) return false;
    LCT = lc;
    for (const k of ["g", "G", "r", "x"]) EL[k] = lc ? EL_LC_LANDMARK[k] : 0; for (const C of [TEX, PROP, CAMP, MIST]) for (const k in C) delete C[k];
    T3.ensureAssets(lc);
    return true;
  };
  T3.theme = () => (LCT ? "lc" : "");
  function groundTex(t, v, R, sc) {
    const k = t + v + R + "|" + sc + (LCT ? "L" : ""); if (TEX[k]) return TEX[k];
    reseed(t.charCodeAt(0) * 7919 + v * 104729 + 17);
    const S = R * 2, c = mk(S * sc, S * sc), x = c.getContext("2d"); x.scale(sc, sc);
    const base = { ".": ["#4c7a3e", "#2c5230"], f: ["#2b4a2a", "#14261a"], h: ["#7d8150", "#4d5434"], p: ["#5f6a36", "#39431f"], r: ["#5b6152", "#343a31"], g: ["#6d5a3e", "#3a2e1e"], G: ["#76603f", "#3c2e1c"], m: ["#3d4a2c", "#1f2a18"], w: ["#6a5f44", "#3b3426"], d: ["#6a6448", "#3a3626"], x: ["#5a5a52", "#2e2f2b"] }[t] || ["#4c7a3e", "#2c5230"];
    if (LCT) { const lb = { ".": ["#4f5a48", "#2b3329"], f: ["#2a3523", "#121a10"], p: ["#5c4a2e", "#2f2517"], r: ["#4d4e4a", "#262725"], m: ["#2e3a24", "#141c0f"], h: ["#56603e", "#323a24"], g: ["#55503f", "#2a2720"], G: ["#56544c", "#2a2a26"] }[t]; if (lb) { base[0] = lb[0]; base[1] = lb[1]; } }
    const MAT = { ".": 1, f: 1, p: 1 }[t];
    const g = x.createRadialGradient(S * 0.3, S * 0.25, S * 0.05, S * 0.55, S * 0.6, S * 0.85); g.addColorStop(0, MAT ? lerpCol(base[0], base[1], 0.3) : base[0]); g.addColorStop(1, MAT ? lerpCol(base[0], base[1], 0.6) : base[1]);
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.55; x.drawImage(nz(), rnd() * 120, rnd() * 120, 120, 120, 0, 0, S, S); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    if (t === "." || t === "h" || t === "p") {
      blotch(x, 0, 0, S, S, 9, t === "h" ? "rgba(150,140,80,0.35)" : "rgba(120,170,90,0.28)", S * 0.08, S * 0.22);
      blotch(x, 0, 0, S, S, 6, "rgba(10,25,12,0.3)", S * 0.06, S * 0.18);
      speck(x, 0, 0, S, S, LCT ? 110 : 260, ["rgba(150,200,110,0.55)", "rgba(20,45,22,0.55)", "rgba(110,150,70,0.5)", "rgba(190,210,130,0.35)"], 0.6, 1.6);
      if (t === "." && !LCT) { // 5.2: painterly grass-blade clusters, mossy pebbles & clover/wildflowers (0% red)
        x.lineCap = "round";
        for (let i = 0; i < 42; i++) {
          const gx = rnd() * S, gy = rnd() * S, gh = 2.6 + rnd() * 4.2, lean = (rnd() - 0.5) * 3.4;
          x.strokeStyle = i % 3 === 0 ? "rgba(182,216,122,0.55)" : i % 3 === 1 ? "rgba(56,104,48,0.62)" : "rgba(18,42,20,0.52)";
          x.lineWidth = 0.85; x.beginPath(); x.moveTo(gx, gy); x.quadraticCurveTo(gx + lean * 0.5, gy - gh * 0.55, gx + lean, gy - gh); x.stroke();
        }
        for (let i = 0; i < 7; i++) {
          const sx = rnd() * S, sy = rnd() * S, sr = 1.2 + rnd() * 2.2;
          x.fillStyle = "rgba(18,28,16,0.42)"; x.beginPath(); x.ellipse(sx + 0.7, sy + 0.9, sr, sr * 0.65, 0, 0, 7); x.fill();
          x.fillStyle = "rgba(128,136,112,0.55)"; x.beginPath(); x.ellipse(sx, sy, sr, sr * 0.65, 0, 0, 7); x.fill();
        }
        for (let i = 0; i < 16; i++) { const fx = rnd() * S, fy = rnd() * S, col = ["rgba(250,244,214,0.9)", "rgba(240,206,96,0.9)", "rgba(196,178,228,0.85)"][(rnd() * 3) | 0]; x.fillStyle = col; for (let q = 0; q < 4; q++) { x.beginPath(); x.arc(fx + Math.cos(q * 1.57) * 0.9, fy + Math.sin(q * 1.57) * 0.9, 0.75, 0, 7); x.fill(); } }
        if (false) { // (v1 per-tile footpath; replaced by board-wide trails)
          x.save(); x.translate(S / 2, S / 2); x.rotate(rnd() * 3.14); x.strokeStyle = "rgba(112,92,58,0.55)"; x.lineWidth = S * 0.09; x.lineCap = "round";
          x.beginPath(); x.moveTo(-S * 0.7, S * 0.08); x.bezierCurveTo(-S * 0.2, -S * 0.1, S * 0.1, S * 0.18, S * 0.7, -S * 0.02); x.stroke();
          x.strokeStyle = "rgba(160,140,100,0.35)"; x.lineWidth = S * 0.03; x.stroke(); speck(x, -S * 0.6, -S * 0.08, S * 1.2, S * 0.2, 40, ["rgba(170,160,130,0.7)", "rgba(60,48,30,0.6)"], 0.8, 1.8); x.restore();
        }
      }
      if (t === "h") { for (let i = 0; i < 8; i++) { const sx = rnd() * S, sy = rnd() * S, s = 1.5 + rnd() * 3; x.fillStyle = "rgba(30,28,20,0.4)"; x.beginPath(); x.ellipse(sx + 0.8, sy + 0.8, s, s * 0.7, 0, 0, 7); x.fill(); x.fillStyle = "rgba(190,186,160,0.75)"; x.beginPath(); x.ellipse(sx, sy, s, s * 0.7, 0, 0, 7); x.fill(); } }
      if (t === "p") { // ploughed rows of golden wheat
        x.save(); x.translate(S / 2, S / 2); x.rotate(-0.5 + v * 0.25);
        for (let i = -9; i <= 9; i++) { const yy = i * S * 0.065; x.fillStyle = "rgba(56,40,18,0.75)"; x.fillRect(-S, yy + 1.6, S * 2, 1.3); x.fillStyle = i % 4 === 0 ? "rgba(96,140,70,0.85)" : `rgba(${214 + rnd() * 30 | 0},${172 + rnd() * 30 | 0},${80 + rnd() * 30 | 0},0.92)`; x.fillRect(-S, yy - 1, S * 2, 2.6); }
        speck(x, -S, -S, S * 2, S * 2, 400, ["rgba(255,236,170,0.8)", "rgba(150,110,40,0.7)"], 0.5, 1.2);
        x.restore();
      }
    }
    if (t === "f") { blotch(x, 0, 0, S, S, 10, "rgba(70,110,60,0.35)", S * 0.06, S * 0.2); speck(x, 0, 0, S, S, 320, ["rgba(110,80,40,0.6)", "rgba(60,90,50,0.6)", "rgba(10,20,12,0.6)", "rgba(150,120,60,0.45)"], 0.6, 1.8); }
    if (t === "r") { // weathered flagstones with moss in the joints
      x.save(); x.translate(S / 2, S / 2); x.rotate(0.25);
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { if (rnd() < 0.18) continue; const fx = j * S * 0.16 + (i & 1) * S * 0.08, fy = i * S * 0.13, w = S * 0.145, h = S * 0.115, l = 150 + rnd() * 40 | 0; x.fillStyle = `rgba(${l},${l + 2},${l - 12},0.55)`; x.fillRect(fx - w / 2, fy - h / 2, w, h); x.strokeStyle = "rgba(40,60,30,0.6)"; x.lineWidth = 0.8; x.strokeRect(fx - w / 2, fy - h / 2, w, h); }
      x.restore(); blotch(x, 0, 0, S, S, 7, "rgba(80,120,60,0.4)", S * 0.05, S * 0.14);
    }
    if (t === "g" || t === "G") {
      speck(x, 0, 0, S, S, 320, ["rgba(150,118,74,0.62)", "rgba(28,20,10,0.65)", "rgba(182,160,124,0.52)"], 0.7, 2.2);
      blotch(x, 0, 0, S, S, 6, "rgba(86,108,58,0.34)", S * 0.06, S * 0.16);
      for (let i = 0; i < (t === "G" ? 16 : 9); i++) {
        const ox = rnd() * S, oy = rnd() * S, orr = 1.2 + rnd() * 2.1;
        x.fillStyle = "rgba(244,206,106,0.78)"; x.beginPath(); x.ellipse(ox, oy, orr, orr * 0.55, rnd() * 3, 0, 7); x.fill();
        x.fillStyle = "rgba(255,248,214,0.85)"; x.fillRect(ox - 0.5, oy - 0.5, 1.1, 1.1);
      }
    }
    if (t === "m") { blotch(x, 0, 0, S, S, 8, "rgba(20,18,8,0.55)", S * 0.08, S * 0.2); for (let i = 0; i < 5; i++) { const px = rnd() * S, py = rnd() * S, w = S * (0.1 + rnd() * 0.1); x.fillStyle = "rgba(40,52,30,0.9)"; x.beginPath(); x.ellipse(px, py, w, w * 0.6, rnd(), 0, 7); x.fill(); x.fillStyle = "rgba(70,96,84,0.65)"; x.beginPath(); x.ellipse(px, py, w * 0.8, w * 0.45, 0, 0, 7); x.fill(); } speck(x, 0, 0, S, S, 200, ["rgba(100,120,60,0.55)", "rgba(10,14,6,0.55)"], 0.6, 1.6); }
    if (t === "w" || t === "d") speck(x, 0, 0, S, S, 260, ["rgba(170,160,120,0.6)", "rgba(40,34,22,0.6)", "rgba(120,120,110,0.6)"], 0.8, 2.6);
    if (t === "x") speck(x, 0, 0, S, S, 300, ["rgba(170,170,160,0.6)", "rgba(30,30,28,0.6)", "rgba(110,120,90,0.45)"], 0.8, 2.6);
    if (LCT) lcGround(x, t, S);
    return (TEX[k] = c);
  }
  // Last Call ground: broken asphalt slabs with weedy cracks on the streets and scavenge lots, faded lane paint on the old roads
  function lcGround(x, t, S) {
    if (t === "." || t === "r" || t === "G" || t === "g") {
      const n = t === "." ? 3 : 6;
      for (let i = 0; i < n; i++) {
        const cx = rnd() * S, cy = rnd() * S, rr = S * (0.16 + rnd() * 0.22), l = 58 + rnd() * 20 | 0;
        x.fillStyle = "rgba(" + l + "," + (l + 2) + "," + (l + 1) + ",0.78)"; x.beginPath();
        for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283 + rnd() * 0.5, d = rr * (0.7 + rnd() * 0.4); q ? x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : x.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
        x.closePath(); x.fill();
        speck(x, cx - rr, cy - rr, rr * 2, rr * 2, 40, ["rgba(120,122,118,0.5)", "rgba(20,20,18,0.5)"], 0.4, 1.1);
      }
      x.lineCap = "round";
      for (let i = 0; i < (t === "." ? 2 : 5); i++) { // branching cracks with weeds pushing through
        let px = rnd() * S, py = rnd() * S, a = rnd() * 6.283; x.strokeStyle = "rgba(14,14,12,0.7)"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(px, py);
        for (let q = 0; q < 6; q++) { a += (rnd() - 0.5) * 1.3; px += Math.cos(a) * S * 0.07; py += Math.sin(a) * S * 0.07; x.lineTo(px, py); if (rnd() < 0.12) { x.fillStyle = "rgba(96,140,64,0.7)"; x.fillRect(px - 0.8, py - 1.8, 1.4, 2.2); } }
        x.stroke();
      }
      if (t === "r") {
        x.save(); x.translate(S / 2, S / 2); x.rotate(rnd() * 3);
        x.fillStyle = "rgba(222,192,108,0.56)"; for (let i = -3; i <= 3; i++) x.fillRect(i * S * 0.16, -1.1, S * 0.085, 2.2);
        x.restore();
      }
      // 5.2: rain puddles with cool moonlit sky reflection & dark atmospheric grime
      for (let i = 0; i < (t === "." ? 2 : 3); i++) {
        const px = S * (0.18 + rnd() * 0.64), py = S * (0.18 + rnd() * 0.64), rx = S * (0.08 + rnd() * 0.09), ry = rx * (0.45 + rnd() * 0.25), rot = rnd() * 3.14;
        x.save(); x.translate(px, py); x.rotate(rot);
        const pg = x.createRadialGradient(-rx * 0.25, -ry * 0.2, 1, 0, 0, rx);
        pg.addColorStop(0, "rgba(156,188,196,0.42)"); pg.addColorStop(0.55, "rgba(24,42,46,0.62)"); pg.addColorStop(1, "rgba(10,16,14,0)");
        x.fillStyle = pg; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill();
        x.strokeStyle = "rgba(200,226,232,0.22)"; x.lineWidth = 0.7;
        x.beginPath(); x.ellipse(-rx * 0.12, -ry * 0.1, rx * 0.62, ry * 0.55, 0, 3.4, 5.8); x.stroke();
        x.restore();
      }
      blotch(x, 0, 0, S, S, 4, "rgba(10,14,10,0.34)", S * 0.05, S * 0.14);
    }
    if (t === "p") { x.strokeStyle = "rgba(40,30,16,0.6)"; x.lineWidth = 1.2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, i * S / 6 + 3); x.lineTo(S, i * S / 6 - 3); x.stroke(); } }
    if (t === "f" || t === "m") { for (let i = 0; i < 26; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(60,96,44,0.6)" : "rgba(20,30,16,0.5)"; x.beginPath(); x.ellipse(rnd() * S, rnd() * S, 1 + rnd() * 3, 0.6 + rnd() * 1.4, 0, 0, 7); x.fill(); } }
  }
  // wall strata texture for a block's cliff face
  const WALLT = {};
  function wallTex(kind, sc) {
    const k = kind + sc; if (WALLT[k]) return WALLT[k];
    reseed(kind.length * 31 + 5);
    const W = 160, H = 60, c = mk(W * sc, H * sc), x = c.getContext("2d"); x.scale(sc, sc);
    const col = { earth: ["#5a4128", "#2a1d10"], rock: ["#77766a", "#34332e"], dark: ["#4a4a44", "#1e1e1b"], bank: ["#5f533a", "#29231a"] }[kind];
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.7; x.drawImage(nz(), 0, 0, 160, 60, 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    for (let i = 0; i < 9; i++) { const yy = 3 + i * 6.5 + rnd() * 2; x.strokeStyle = `rgba(0,0,0,${0.2 + rnd() * 0.25})`; x.lineWidth = 0.7 + rnd() * 0.8; x.beginPath(); x.moveTo(0, yy); for (let xx = 0; xx <= W; xx += 10) x.lineTo(xx, yy + (rnd() - 0.5) * 2.2); x.stroke(); x.strokeStyle = "rgba(255,240,200,0.08)"; x.beginPath(); x.moveTo(0, yy + 1.2); x.lineTo(W, yy + 1.2 + (rnd() - 0.5) * 2); x.stroke(); }
    if (kind === "rock" || kind === "dark") for (let i = 0; i < 26; i++) { x.strokeStyle = "rgba(0,0,0,0.35)"; x.lineWidth = 0.8; const xx = rnd() * W, yy = rnd() * H; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + (rnd() - 0.5) * 4, yy + 4 + rnd() * 6); x.stroke(); }
    if (kind === "earth") speck(x, 0, 0, W, H, 140, ["rgba(170,150,110,0.5)", "rgba(20,12,6,0.6)", "rgba(130,120,100,0.5)"], 0.8, 2.2);
    return (WALLT[k] = c);
  }
  const WALLK = { ".": "earth", p: "earth", f: "earth", m: "earth", w: "bank", d: "bank", r: "rock", g: "rock", G: "rock", h: "rock", x: "dark" };
  const LIP = { ".": "#6e9a4e", p: "#8a8a44", f: "#3f6a3a", m: "#56653a", w: "#7a7050", d: "#7a7254", r: "#7a8070", g: "#857456", G: "#8a7656", h: "#8f9460", x: "#77786e" };

  // draw one terrain block: cliff faces, top (or sunken basin), bevel, cast shadows from taller neighbours
  // T = {t, x, y (flat centre), c, r}, sh = [{dx, dy, d}] shadows from taller neighbours (offsets of their centres)
  function block(ctx, T, R, sc, sh) {
    const t = T.t, el = EL[t] || 0, top = t === "h" ? 0 : Math.max(el, 0), mat = isFlat(t), r = mat ? R + 0.7 : R - 1.3;
    const cx = T.x, cy = T.y - top;
    const P = pts(cx, cy, r), depth = SLAB + top;
    // cliff faces: lower-left (lit a little) and lower-right (in shadow)
    const wt = wallTex(WALLK[t] || "earth", sc);
    const face = (A, B, shade) => {
      ctx.save(); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(B[0], B[1] + depth); ctx.lineTo(A[0], A[1] + depth); ctx.closePath(); ctx.clip();
      const minY = Math.min(A[1], B[1]);
      const sx0 = ((T.c * 37 + T.r * 11) % 60) * sc, sh0 = Math.min(60, depth + Math.abs(A[1] - B[1]) + 2); ctx.drawImage(wt, sx0, 0, 90 * sc, sh0 * sc, A[0], minY, B[0] - A[0], sh0);
      ctx.fillStyle = shade; ctx.fillRect(A[0] - 1, minY - 1, B[0] - A[0] + 2, depth + 30);
      const ao = ctx.createLinearGradient(0, minY + depth - 6, 0, minY + depth + 8); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(0,0,0,0.55)"); ctx.fillStyle = ao; ctx.fillRect(A[0] - 1, minY, B[0] - A[0] + 2, depth + 30);
      ctx.restore();
    };
    face(P[3], P[2], "rgba(20,14,6,0.18)");
    face(P[2], P[1], "rgba(0,4,8,0.5)");
    // crisp edges where faces meet
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(P[2][0], P[2][1]); ctx.lineTo(P[2][0], P[2][1] + depth); ctx.stroke();
    // top (5.4: continuous world-space hand-painted battle-mat terrain)
    const pImg = tileImgFor(t);
    ctx.save(); path(ctx, P); ctx.clip();
    if (pImg) {
      // For sunken water/ford, draw surrounding shoreline bank first, then painted water basin
      const bankImg = (t === "w" || t === "d") ? tileImgFor(LCT ? "h" : "r") || pImg : pImg;
      fillWorldTile(ctx, bankImg, cx, cy, r, R);
    } else {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, K); ctx.drawImage(groundTex(t === "h" ? "." : t, (T.c * 7 + T.r * 13) % 4, R, sc), -R, -R, R * 2, R * 2); ctx.restore();
    }
    if (el < 0) basin(ctx, T, cx, cy, r, -el, R);
    // shadows thrown by taller neighbours behind/left of this block
    for (const s of sh || []) {
      const ox = s.d * 0.55, oy = s.d * 0.45;
      for (const [a, w] of [[0.14, 1.06], [0.18, 0.96]]) { ctx.fillStyle = `rgba(4,8,6,${a})`; path(ctx, pts(cx + s.dx + ox, cy + s.dy + oy, r * w)); ctx.fill(); }
    }
    // 5.4: subtle warm top-left sunlight & cool shade that preserves painterly brushwork
    const lg = ctx.createLinearGradient(cx - r, cy - r * K, cx + r, cy + r * K);
    lg.addColorStop(0, "rgba(255,244,198," + (mat ? 0.08 : 0.16) + ")"); lg.addColorStop(0.5, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(2,10,16," + (mat ? 0.10 : 0.24) + ")");
    ctx.fillStyle = lg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // subtle carved rim AO on elevated/special hexes only (flat mat flows continuously!)
    if (!mat || !pImg) {
      const vg = ctx.createRadialGradient(cx - r * 0.08, cy - r * 0.08, r * 0.58, cx, cy, r * 1.04);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, mat ? "rgba(4,10,6,0.16)" : "rgba(2,8,4,0.32)");
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, K); ctx.translate(-cx, -cy); ctx.fillStyle = vg; ctx.fillRect(cx - r * 1.1, cy - r * 1.1, r * 2.2, r * 2.2); ctx.restore();
    }
    ctx.restore();
    // 5.4: crisp carved bevel on elevated/sunken blocks; whisper-soft antique-gold seam on flat world-map tiles
    ctx.lineCap = "round";
    if (!mat) {
      for (let i = 0; i < 6; i++) {
        const A = P[i], B = P[(i + 1) % 6], mx = (A[0] + B[0]) / 2 - cx, my = (A[1] + B[1]) / 2 - cy, kk = (-(mx) * 0.72 - (my / K) * 0.68) / r;
        ctx.strokeStyle = kk > 0 ? "rgba(246,226,166," + Math.min(0.62, 0.14 + 0.36 * kk) + ")" : "rgba(4,12,8," + Math.min(0.72, 0.22 - 0.38 * kk) + ")";
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
      ctx.strokeStyle = LIP[t] || "#6e9a4e"; ctx.globalAlpha = 0.52; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P[3][0], P[3][1] + 0.8); ctx.lineTo(P[2][0], P[2][1] + 0.8); ctx.lineTo(P[1][0], P[1][1] + 0.8); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (!pImg) {
      ctx.strokeStyle = "rgba(20,30,16,0.16)"; ctx.lineWidth = 0.9; path(ctx, pts(cx, cy, R - 0.2)); ctx.stroke();
    }
    // subtle upright ground tufts only as sparse accents (painted textures already carry rich foliage)
    reseed(T.c * 131 + T.r * 977 + t.charCodeAt(0));
    if (!pImg && (t === "." || t === "f")) tufts(ctx, cx, cy, r, LCT ? (t === "f" ? 6 : 4) : t === "f" ? 8 : 16, t);
    if (t === "m") reeds(ctx, cx, cy, r);
  }
  // 7.7: OT2 water is a painted pool whose shore feathers into the meadow (built once into the cached board, no shadowBlur)
  function shorePool(ctx, T, cx, cy, r, R) {
    const ford = T.t === "d", marsh = T.t === "m";
    const wImg = tileImgFor(T.t);
    reseed(T.c * 613 + T.r * 271 + 11);
    const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
    const base = marsh ? 0.9 : 0.8;
    const N = 48, P = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832;
      const k = base * (1 + 0.07 * Math.sin(3 * a + ph[0]) + 0.045 * Math.sin(5 * a + ph[1]) + 0.03 * Math.sin(8 * a + ph[2]));
      P.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * K]);
    }
    const trace = (sc) => { ctx.beginPath(); P.forEach(([px, py], i) => { const X = cx + (px - cx) * sc, Y = cy + (py - cy) * sc; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); };
    // damp mossy bank: soft olive-emerald ring that fades out into the grass
    ctx.save(); ctx.lineJoin = "round";
    for (const [sc, w, al] of [[1.2, 0.2, 0.1], [1.13, 0.15, 0.14], [1.07, 0.1, 0.18], [1.02, 0.06, 0.2]]) {
      trace(sc); ctx.strokeStyle = `rgba(34,62,30,${al})`; ctx.lineWidth = r * w; ctx.stroke();
    }
    ctx.restore();
    // water on its own layer so the shoreline can feather out without erasing the meadow beneath
    const pad = r * 1.4, sc0 = ctx.getTransform ? ctx.getTransform().a || 1 : 1;
    const ow = Math.ceil(pad * 2 * sc0), oh = Math.ceil(pad * 2 * K * sc0);
    const oc = mk(ow, oh), o = oc.getContext("2d");
    o.setTransform(sc0, 0, 0, sc0, 0, 0); o.translate(pad - cx, pad * K - cy);
    o.save(); o.beginPath(); P.forEach(([px, py], i) => (i ? o.lineTo(px, py) : o.moveTo(px, py))); o.closePath(); o.clip();
    if (wImg) fillWorldTile(o, wImg, cx, cy, r, R || r);
    else { o.fillStyle = ford ? "#3b7a70" : "#0b4a40"; o.fillRect(cx - r, cy - r, r * 2, r * 2); }
    // depth: deeper emerald centre, lighter shallows toward the shore, lit from the top-left
    const dg = o.createRadialGradient(cx - r * 0.12, cy - r * K * 0.12, r * 0.1, cx, cy, r * base);
    dg.addColorStop(0, ford ? "rgba(150,190,150,0.10)" : marsh ? "rgba(10,30,20,0.10)" : "rgba(4,22,20,0.22)");
    dg.addColorStop(0.7, "rgba(8,32,26,0.06)");
    dg.addColorStop(1, "rgba(120,170,120,0.16)");
    o.fillStyle = dg; o.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4);
    o.restore();
    // feather the water edge (destination-out only on this layer)
    o.save(); o.lineJoin = "round";
    for (const [w, al] of [[0.2, 0.16], [0.15, 0.2], [0.1, 0.26], [0.06, 0.34], [0.03, 0.45]]) {
      o.beginPath(); P.forEach(([px, py], i) => (i ? o.lineTo(px, py) : o.moveTo(px, py))); o.closePath();
      o.globalCompositeOperation = "destination-out"; o.strokeStyle = `rgba(0,0,0,${al})`; o.lineWidth = r * w; o.stroke();
    }
    o.restore();
    ctx.drawImage(oc, cx - pad, cy - pad * K, pad * 2, pad * 2 * K);
    if (ford) {
      for (const [ox, oy, sr] of [[-0.36, -0.04, 0.1], [-0.12, 0.08, 0.095], [0.12, -0.06, 0.105], [0.34, 0.06, 0.09]]) {
        const px = cx + ox * r, py = cy + oy * r * K, s = r * sr;
        ctx.fillStyle = "rgba(4,12,10,0.4)"; ctx.beginPath(); ctx.ellipse(px + 1, py + 1.4, s, s * 0.65 * K, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#8f967c"; ctx.beginPath(); ctx.ellipse(px, py, s, s * 0.65 * K, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(236,230,196,0.38)"; ctx.beginPath(); ctx.ellipse(px - s * 0.22, py - s * 0.14 * K, s * 0.45, s * 0.25 * K, 0, 0, 7); ctx.fill();
      }
    }
  }
  function basin(ctx, T, cx, cy, r, d, R) {
    return shorePool(ctx, T, cx, cy, r, R);
    const ford = T.t === "d", marsh = T.t === "m";
    const wImg = tileImgFor(T.t);
    const rr = marsh ? r * 0.94 : r * 0.88, dd = marsh ? d * 0.45 : d * 0.72;
    const WP = pts(cx, cy + dd, rr);
    // sunken bank cut face along the upper rim
    ctx.save(); path(ctx, WP); ctx.clip();
    if (wImg) {
      fillWorldTile(ctx, wImg, cx, cy + dd, rr, R || r);
      // subtle water depth & sunlit sheen without hiding painted ripples/lily pads
      const dg = ctx.createRadialGradient(cx, cy + dd, rr * 0.15, cx, cy + dd, rr * 0.95);
      dg.addColorStop(0, ford ? "rgba(180,210,175,0.14)" : "rgba(4,20,18,0.16)");
      dg.addColorStop(1, LCT ? "rgba(6,16,12,0.42)" : "rgba(8,32,26,0.34)");
      ctx.save(); ctx.translate(cx, cy + dd); ctx.scale(1, K); ctx.translate(-cx, -cy - dd); ctx.fillStyle = dg; ctx.fillRect(cx - r, cy + dd - r, r * 2, r * 2); ctx.restore();
    } else {
      const g = ctx.createLinearGradient(cx, cy - r * K, cx, cy + r * K);
      if (LCT) { g.addColorStop(0, ford ? "#1f3a30" : "#07150f"); g.addColorStop(1, ford ? "#3b5a44" : "#1a3626"); }
      else if (ford) { g.addColorStop(0, "#2f6b66"); g.addColorStop(1, "#4b8a7a"); }
      else { g.addColorStop(0, "#08332f"); g.addColorStop(0.55, "#0b4a40"); g.addColorStop(1, "#1a6a58"); }
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2 + d);
    }
    // far bank shadow cast onto water surface
    const sg = ctx.createLinearGradient(cx, cy + dd - rr * K, cx, cy + dd - rr * K + dd * 2.1 + 5);
    sg.addColorStop(0, "rgba(0,0,0,0.48)"); sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // soft specular water sheen
    const sp = ctx.createRadialGradient(cx - r * 0.28, cy + dd - r * K * 0.22, 1, cx - r * 0.28, cy + dd - r * K * 0.22, r * 0.48);
    sp.addColorStop(0, LCT ? "rgba(218,236,216,0.14)" : "rgba(255,248,214,0.18)"); sp.addColorStop(1, "rgba(255,248,214,0)");
    ctx.fillStyle = sp; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (ford) {
      // weathered mossy stepping stones across the ford
      const stones = [[-0.42, -0.05, 0.11], [-0.20, 0.10, 0.10], [0.02, -0.07, 0.115], [0.23, 0.08, 0.105], [0.43, -0.03, 0.095]];
      for (const [ox, oy, sr] of stones) {
        const px = cx + ox * r, py = cy + dd + oy * r * K, s = r * sr;
        ctx.strokeStyle = LCT ? "rgba(150,192,168,0.28)" : "rgba(214,244,232,0.34)"; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.ellipse(px, py + 0.5, s * 1.24, s * 0.78 * K, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = "rgba(4,12,10,0.45)"; ctx.beginPath(); ctx.ellipse(px + 1, py + 1.4, s, s * 0.65 * K, 0, 0, 7); ctx.fill();
        ctx.fillStyle = LCT ? "#747c70" : "#9ba088"; ctx.beginPath(); ctx.ellipse(px, py, s, s * 0.65 * K, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(244,238,210,0.42)"; ctx.beginPath(); ctx.ellipse(px - s * 0.22, py - s * 0.14 * K, s * 0.45, s * 0.25 * K, 0, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    // sculpted shoreline bevel rim
    ctx.save();
    path(ctx, WP);
    ctx.strokeStyle = LCT ? "rgba(18,26,18,0.62)" : "rgba(12,26,18,0.52)"; ctx.lineWidth = 2.0; ctx.stroke();
    ctx.strokeStyle = LCT ? "rgba(166,196,170,0.22)" : "rgba(226,244,224,0.28)"; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
  }
  T3.waterSpots = (x, y, R, t) => ({ x, y: y + (-(EL[t] || 0)), r: (R - 1.3) * 0.84 });
  function tufts(ctx, cx, cy, r, n, t) {
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.82, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * K, h = 2 + rnd() * 3;
      for (let k = -1; k <= 1; k++) { ctx.strokeStyle = rnd() < 0.5 ? (t === "h" ? "rgba(196,190,120,0.7)" : "rgba(150,200,110,0.7)") : "rgba(14,34,16,0.6)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(px + k, py); ctx.quadraticCurveTo(px + k * 1.4, py - h * 0.6, px + k * 2.2 + (rnd() - 0.5), py - h); ctx.stroke(); }
    }
  }
  function reeds(ctx, cx, cy, r) {
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const px = cx + (rnd() - 0.5) * r * 1.4, py = cy + (rnd() - 0.5) * r * 1.2 * K, h = r * (0.25 + rnd() * 0.2);
      for (let k = -1; k <= 1; k++) { ctx.strokeStyle = k ? "rgba(120,134,70,0.9)" : "rgba(170,160,92,0.95)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + k * 1.4, py); ctx.quadraticCurveTo(px + k * 2.4, py - h * 0.6, px + k * 3.2, py - h); ctx.stroke(); }
      ctx.fillStyle = "#5e4222"; ctx.beginPath(); ctx.ellipse(px, py - h - 1.5, 1.3, 2.8, 0, 0, 7); ctx.fill();
    }
  }

  // ---------- upright props ----------
  // each prop sprite: canvas + (ox, oy) anchor = tile top centre, drawn in board px
  const PROP = {};
  const PW = 2.4, PH = 3.0; // sprite box in R units (width, height above + below)
  function propCanvas(R, sc, pw, ph, oyf) { const W = R * (pw || PW), H = R * (ph || PH), c = mk(W * sc, H * sc), x = c.getContext("2d"); x.scale(sc, sc); c.ox = W / 2; c.oy = H * (oyf || 0.76); c.w = W; c.h = H; return [c, x]; }
  function groundShadow(ctx, x, y, rx, ry, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, 7); ctx.fill(); ctx.restore(); }
  function pine(ctx, x, y, s) {
    ctx.fillStyle = "#3b2a17"; ctx.fillRect(x - s * 0.06, y - s * 0.32, s * 0.12, s * 0.34);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x, y - s * 0.32, s * 0.06, s * 0.34);
    const tiers = 4;
    for (let k = 0; k < tiers; k++) {
      const by = y - s * 0.22 - k * s * 0.33, w = s * (0.5 - k * 0.09), h = s * 0.55;
      ctx.beginPath(); ctx.moveTo(x, by - h);
      const n = 7; for (let i = 0; i <= n; i++) { const tx = x + w * (i / n), ty = by - h + h * (i / n); ctx.lineTo(tx + (i % 2 ? 1.2 : -0.4), ty + (i % 2 ? -0.6 : 0.8)); }
      ctx.quadraticCurveTo(x, by + s * 0.08, x - w, by);
      for (let i = n; i >= 0; i--) { const tx = x - w * (i / n), ty = by - h + h * (i / n); ctx.lineTo(tx - (i % 2 ? 1.2 : -0.4), ty + (i % 2 ? -0.6 : 0.8)); }
      ctx.closePath();
      const g = ctx.createLinearGradient(x - w, by - h, x + w, by); g.addColorStop(0, "#6f9e5e"); g.addColorStop(0.35, "#356a40"); g.addColorStop(0.7, "#1b3f27"); g.addColorStop(1, "#0b2014");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(4,14,8,0.5)"; ctx.lineWidth = 0.6; ctx.stroke();
      // needle texture
      for (let i = 0; i < 10; i++) { const px = x + (rnd() - 0.5) * w * 1.4, py = by - rnd() * h * 0.8; ctx.strokeStyle = px < x ? "rgba(170,210,130,0.35)" : "rgba(0,0,0,0.3)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (px < x ? -1.5 : 1.5), py + 1.6); ctx.stroke(); }
    }
  }
  function oak(ctx, x, y, s) {
    ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = s * 0.14; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.03, y - s * 0.55); ctx.stroke();
    ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(x, y - s * 0.4); ctx.lineTo(x - s * 0.25, y - s * 0.7); ctx.moveTo(x, y - s * 0.45); ctx.lineTo(x + s * 0.28, y - s * 0.72); ctx.stroke();
    const cl = [[0, -1.0, 0.55], [-0.38, -0.82, 0.42], [0.4, -0.8, 0.42], [-0.15, -1.3, 0.4], [0.22, -1.25, 0.38], [0, -0.7, 0.4]];
    for (const [dx, dy, rr] of cl) {
      const bx = x + dx * s, by = y + dy * s, rad = rr * s;
      const g = ctx.createRadialGradient(bx - rad * 0.4, by - rad * 0.45, rad * 0.1, bx, by, rad); g.addColorStop(0, "#86b26c"); g.addColorStop(0.5, "#3d7046"); g.addColorStop(1, "#14321e");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rad, 0, 7); ctx.fill();
      for (let i = 0; i < 14; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * rad * 0.9; ctx.fillStyle = Math.cos(a) < 0 && Math.sin(a) < 0.2 ? "rgba(180,215,140,0.4)" : "rgba(5,20,10,0.35)"; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * d, by + Math.sin(a) * d, 0.9 + rnd() * 0.8, 0, 7); ctx.fill(); }
    }
  }
  function forestTrees(R, v) {
    reseed(v * 7717 + 3);
    const r = R - 1.3, back = [], front = [];
    // ring the hex rim so a piece in the middle stays in plain sight; the tallest stand at the back
    const ring = [[-0.5, -0.78, 1.15], [0.05, -0.9, 1.25], [0.55, -0.74, 1.1], [-0.82, -0.42, 1.0], [0.84, -0.34, 1.0], [-0.28, -0.6, 0.9], [0.3, -0.55, 0.9],
      [-0.9, 0.05, 0.92], [0.9, 0.1, 0.9], [-0.72, 0.45, 0.8], [0.7, 0.5, 0.8], [-0.38, 0.74, 0.5], [0.4, 0.74, 0.5]];
    ring.forEach(([ax, ay, k], i) => {
      if (rnd() < 0.1 && i > 6) return;
      const tx = ax * r + (rnd() - 0.5) * 3, ty = ay * r * K + (rnd() - 0.5) * 2, oakT = rnd() < 0.3, s = r * k * (oakT ? 0.5 : 0.62 + rnd() * 0.12);
      (ay > 0.2 ? front : back).push({ x: tx, y: ty, s, oak: oakT, bush: k <= 0.5 });
    });
    back.sort((a, b) => a.y - b.y); front.sort((a, b) => a.y - b.y);
    return { back, front };
  }
  function drawTrees(ctx, ox, oy, L) { for (const tr of L) (tr.bush ? bush : tr.oak ? oak : pine)(ctx, ox + tr.x, oy + tr.y, tr.s); }
  function bush(ctx, x, y, s) { for (const [dx, dy, rr] of [[-0.45, -0.3, 0.5], [0.4, -0.32, 0.48], [0, -0.55, 0.55]]) { const bx = x + dx * s, by = y + dy * s, rad = rr * s; const g = ctx.createRadialGradient(bx - rad * 0.4, by - rad * 0.4, 0.5, bx, by, rad); g.addColorStop(0, "#7aa862"); g.addColorStop(0.6, "#2f5f38"); g.addColorStop(1, "#102a18"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rad, 0, 7); ctx.fill(); } }
  function peaks(ctx, x, y, r, v) {
    reseed(v * 3301 + 77);
    const L = [[-0.42, -0.12, 0.62, 1.05], [0.36, -0.2, 0.6, 1.25], [-0.02, 0.18, 0.5, 0.82], [0.62, 0.22, 0.34, 0.55], [-0.66, 0.24, 0.32, 0.5]];
    L.sort((a, b) => a[1] - b[1]);
    for (const [dx, dy, w0, h0] of L) {
      const bx = x + dx * r, by = y + dy * r * K, w = r * w0, h = r * h0 * (0.9 + rnd() * 0.25), ax = bx + (rnd() - 0.5) * w * 0.4, ay = by - h;
      const lft = [bx - w, by], rgt = [bx + w, by], mid = [ax + w * 0.12, by + 1];
      // lit facet
      ctx.beginPath(); ctx.moveTo(lft[0], lft[1]); ctx.lineTo(ax - w * 0.55, by - h * 0.45); ctx.lineTo(ax - w * 0.2, by - h * 0.82); ctx.lineTo(ax, ay); ctx.lineTo(ax + w * 0.08, by - h * 0.5); ctx.lineTo(mid[0], mid[1]); ctx.closePath();
      let g = ctx.createLinearGradient(bx - w, ay, ax, by); g.addColorStop(0, "#b4b2a2"); g.addColorStop(0.6, "#8a897c"); g.addColorStop(1, "#5d5d54"); ctx.fillStyle = g; ctx.fill();
      // shadow facet
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + w * 0.3, by - h * 0.7); ctx.lineTo(ax + w * 0.62, by - h * 0.38); ctx.lineTo(rgt[0], rgt[1]); ctx.lineTo(mid[0], mid[1]); ctx.lineTo(ax + w * 0.08, by - h * 0.5); ctx.closePath();
      g = ctx.createLinearGradient(ax, ay, bx + w, by); g.addColorStop(0, "#4a4b46"); g.addColorStop(1, "#1d1f1e"); ctx.fillStyle = g; ctx.fill();
      // cracks, ledges and lichen
      ctx.strokeStyle = "rgba(20,20,18,0.55)"; ctx.lineWidth = 0.7;
      for (let i = 0; i < 5; i++) { const t0 = 0.2 + rnd() * 0.6, px = lerp(ax, bx - w * 0.7, t0 * 0.8), py = lerp(ay, by, t0); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 3 + rnd() * 4, py + 2 + rnd() * 3); ctx.stroke(); }
      ctx.strokeStyle = "rgba(240,236,220,0.35)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - w * 0.2, by - h * 0.82); ctx.lineTo(ax - w * 0.55, by - h * 0.45); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = rnd() < 0.5 ? "rgba(150,160,90,0.55)" : "rgba(200,190,120,0.4)"; ctx.beginPath(); ctx.ellipse(lerp(bx - w * 0.7, ax + w * 0.4, rnd()), lerp(by - h * 0.5, by - 1, rnd()), 1.2 + rnd() * 1.4, 0.8 + rnd() * 0.7, 0, 0, 7); ctx.fill(); }
      // pale stone cap, not snow
      ctx.fillStyle = "rgba(226,222,206,0.55)"; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - w * 0.16, ay + h * 0.16); ctx.lineTo(ax + w * 0.02, ay + h * 0.12); ctx.lineTo(ax + w * 0.14, ay + h * 0.2); ctx.closePath(); ctx.fill();
    }
    // scree at the foot
    for (let i = 0; i < 12; i++) { const px = x + (rnd() - 0.5) * r * 1.4, py = y + r * K * (0.25 + rnd() * 0.4), s = 1.5 + rnd() * 2.5; ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(px + 0.8, py + 0.8, s, s * 0.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = rnd() < 0.5 ? "#8e8c80" : "#5e5d55"; ctx.beginPath(); ctx.ellipse(px, py, s, s * 0.6, 0, 0, 7); ctx.fill(); }
  }
  function knoll(ctx, x, y, r) {
    // grassy rises and an outcrop on the hilltop, kept to the back so a piece can stand in front
    const mound = (mx, my, w, h, lit, dk) => { ctx.beginPath(); ctx.moveTo(mx - w, my); ctx.bezierCurveTo(mx - w * 0.6, my - h, mx + w * 0.3, my - h * 1.05, mx + w, my); ctx.closePath(); const g = ctx.createLinearGradient(mx - w, my - h, mx + w * 0.7, my); g.addColorStop(0, lit); g.addColorStop(1, dk); ctx.fillStyle = g; ctx.fill(); };
    mound(x - r * 0.32, y - r * K * 0.38, r * 0.42, r * 0.3, "#a3a46a", "#4f5332");
    mound(x + r * 0.38, y - r * K * 0.3, r * 0.34, r * 0.22, "#9a9a62", "#474b2e");
    const rock = (px, py, s) => { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(px + s * 0.4, py + s * 0.2, s, s * 0.45, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(px - s, py); ctx.lineTo(px - s * 0.6, py - s * 0.9); ctx.lineTo(px + s * 0.2, py - s * 1.1); ctx.lineTo(px + s, py - s * 0.3); ctx.lineTo(px + s * 0.8, py + s * 0.1); ctx.closePath(); const g = ctx.createLinearGradient(px - s, py - s, px + s, py); g.addColorStop(0, "#cfcbb4"); g.addColorStop(0.5, "#8a8674"); g.addColorStop(1, "#3a3830"); ctx.fillStyle = g; ctx.fill(); };
    rock(x - r * 0.62, y + r * K * 0.05, r * 0.14); rock(x + r * 0.66, y + r * K * 0.12, r * 0.11); rock(x + r * 0.1, y - r * K * 0.62, r * 0.12);
  }
  function mineProp(ctx, x, y, r, big) {
    // rock mound at the back with a timber-framed adit, ore heaps glinting gold, rails to the front
    const by = y - r * K * 0.2;
    ctx.beginPath(); ctx.moveTo(x - r * 0.85, by + 4); ctx.bezierCurveTo(x - r * 0.7, by - r * 0.55, x - r * 0.1, by - r * (big ? 0.85 : 0.72), x + r * 0.35, by - r * 0.6); ctx.bezierCurveTo(x + r * 0.7, by - r * 0.45, x + r * 0.85, by - r * 0.1, x + r * 0.85, by + 4); ctx.closePath();
    let g = ctx.createLinearGradient(x - r, by - r * 0.8, x + r * 0.8, by); g.addColorStop(0, "#9c8a68"); g.addColorStop(0.5, "#5e4c32"); g.addColorStop(1, "#261c10"); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 0.8; for (let k = 0; k < 6; k++) { const px = x - r * 0.6 + k * r * 0.24; ctx.beginPath(); ctx.moveTo(px, by - r * 0.45 + Math.abs(k - 2.5) * 3); ctx.lineTo(px + 2, by); ctx.stroke(); }
    speck(ctx, x - r * 0.7, by - r * 0.5, r * 1.4, r * 0.5, 30, ["rgba(180,160,120,0.6)", "rgba(20,14,8,0.6)"], 0.8, 2);
    const aw = r * 0.42, ah = r * 0.44, ax = x, ay = by + 2;
    ctx.fillStyle = "#050403"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay); ctx.lineTo(ax - aw / 2, ay - ah); ctx.quadraticCurveTo(ax, ay - ah - 4, ax + aw / 2, ay - ah); ctx.lineTo(ax + aw / 2, ay); ctx.closePath(); ctx.fill();
    const gl = ctx.createRadialGradient(ax, ay - ah * 0.3, 1, ax, ay - ah * 0.3, aw * 0.6); gl.addColorStop(0, "rgba(240,180,90,0.45)"); gl.addColorStop(1, "rgba(240,180,90,0)"); ctx.fillStyle = gl; ctx.fillRect(ax - aw, ay - ah, aw * 2, ah);
    const wood = (x0, y0, w, h) => { const wg = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h); wg.addColorStop(0, "#b08a52"); wg.addColorStop(1, "#4a341a"); ctx.fillStyle = wg; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 0.6; ctx.strokeRect(x0, y0, w, h); };
    wood(ax - aw / 2 - 3, ay - ah - 2, 4, ah + 2); wood(ax + aw / 2 - 1, ay - ah - 2, 4, ah + 2); wood(ax - aw / 2 - 6, ay - ah - 6, aw + 12, 4.5);
    // rails running to the front of the tile
    ctx.strokeStyle = "#5b4a32"; ctx.lineWidth = 1.6; for (let k = 0; k < 5; k++) { const yy = ay + 2 + k * r * K * 0.13, sp = aw * (0.24 + k * 0.05); ctx.beginPath(); ctx.moveTo(ax - sp, yy); ctx.lineTo(ax + sp, yy); ctx.stroke(); }
    ctx.strokeStyle = "#c2bcaa"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax - aw * 0.18, ay); ctx.lineTo(ax - aw * 0.46, ay + r * K * 0.6); ctx.moveTo(ax + aw * 0.18, ay); ctx.lineTo(ax + aw * 0.46, ay + r * K * 0.6); ctx.stroke();
    // ore heaps
    const heap = (hx, hy, s) => { groundShadow(ctx, hx + s * 0.4, hy + 1, s * 1.2, s * 0.5, 0.5); for (let i = 0; i < 7; i++) { const px = hx + (rnd() - 0.5) * s * 1.4, py = hy - rnd() * s * 0.7, q = s * (0.22 + rnd() * 0.18); const og = ctx.createRadialGradient(px - q * 0.4, py - q * 0.4, 0.2, px, py, q); const gold = rnd() < (big ? 0.7 : 0.5); og.addColorStop(0, gold ? "#fff2c0" : "#c8c0a8"); og.addColorStop(0.5, gold ? "#d8b056" : "#77705e"); og.addColorStop(1, gold ? "#6a4f1c" : "#2e2b24"); ctx.fillStyle = og; ctx.beginPath(); ctx.arc(px, py, q, 0, 7); ctx.fill(); } };
    heap(x - r * 0.55, y + r * K * 0.25, r * 0.22); heap(x + r * 0.58, y + r * K * 0.18, r * (big ? 0.26 : 0.2));
    const spark = (sx, sy, s) => { ctx.fillStyle = "rgba(255,248,214,0.95)"; ctx.beginPath(); ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.2, sy - s * 0.2); ctx.lineTo(sx + s, sy); ctx.lineTo(sx + s * 0.2, sy + s * 0.2); ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s * 0.2, sy + s * 0.2); ctx.lineTo(sx - s, sy); ctx.lineTo(sx - s * 0.2, sy - s * 0.2); ctx.closePath(); ctx.fill(); };
    spark(x + r * 0.6, y + r * K * 0.05, big ? 4.5 : 3.5); spark(x - r * 0.5, y + r * K * 0.12, 3);
    if (big) { wood(x + r * 0.55, by - r * 0.55, 3, r * 0.5); ctx.fillStyle = "#2f5a3d"; ctx.beginPath(); ctx.moveTo(x + r * 0.58, by - r * 0.55); ctx.lineTo(x + r * 0.8, by - r * 0.48); ctx.lineTo(x + r * 0.58, by - r * 0.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#d2ac5c"; ctx.lineWidth = 0.7; ctx.stroke(); }
  }
  function barn(ctx, x, y, r) {
    // timber barn with a golden thatch, fence along the back, a wheat sheaf
    const bx = x - r * 0.34, by = y - r * K * 0.3, bw = r * 0.5, bh = r * 0.3, dz = r * 0.2;
    // side wall (in shade)
    ctx.beginPath(); ctx.moveTo(bx + bw / 2, by); ctx.lineTo(bx + bw / 2 + dz, by - dz * K); ctx.lineTo(bx + bw / 2 + dz, by - dz * K - bh); ctx.lineTo(bx + bw / 2, by - bh); ctx.closePath(); ctx.fillStyle = "#3e2c16"; ctx.fill();
    // front wall
    let g = ctx.createLinearGradient(bx - bw / 2, by - bh, bx + bw / 2, by); g.addColorStop(0, "#9a7646"); g.addColorStop(1, "#5a4222"); ctx.fillStyle = g; ctx.fillRect(bx - bw / 2, by - bh, bw, bh);
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 0.6; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(bx - bw / 2 + (bw * k) / 6, by - bh); ctx.lineTo(bx - bw / 2 + (bw * k) / 6, by); ctx.stroke(); }
    ctx.fillStyle = "#1a120a"; ctx.fillRect(bx - bw * 0.14, by - bh * 0.7, bw * 0.28, bh * 0.7);
    ctx.strokeStyle = "rgba(240,212,142,0.6)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(bx - bw * 0.14, by - bh * 0.7); ctx.lineTo(bx + bw * 0.14, by); ctx.moveTo(bx + bw * 0.14, by - bh * 0.7); ctx.lineTo(bx - bw * 0.14, by); ctx.stroke();
    // gable + thatch roof
    const rt = by - bh - bh * 0.75;
    ctx.beginPath(); ctx.moveTo(bx - bw / 2 - 2, by - bh + 1); ctx.lineTo(bx, rt); ctx.lineTo(bx + dz, rt - dz * K); ctx.lineTo(bx + bw / 2 + dz + 2, by - bh - dz * K + 1); ctx.lineTo(bx + bw / 2 + 2, by - bh + 1); ctx.closePath();
    g = ctx.createLinearGradient(bx, rt, bx + bw / 2, by - bh); g.addColorStop(0, "#e6c47a"); g.addColorStop(0.5, "#b38a42"); g.addColorStop(1, "#6a4e22"); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(70,50,20,0.45)"; ctx.lineWidth = 0.5; for (let k = 0; k < 9; k++) { const tx = bx - bw / 2 + (k / 8) * (bw + dz); ctx.beginPath(); ctx.moveTo(tx, by - bh + 1 - (k / 8) * dz * K); ctx.lineTo(tx + (bx - tx) * 0.5 + dz * 0.2, rt + 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(bx - bw / 2 - 2, by - bh + 1); ctx.lineTo(bx, rt); ctx.lineTo(bx + bw / 2 + 2, by - bh + 1); ctx.closePath(); ctx.fillStyle = "#7a5a30"; ctx.fill();
    ctx.strokeStyle = "rgba(255,236,170,0.5)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx, rt); ctx.lineTo(bx + dz, rt - dz * K); ctx.stroke();
    // fence along the back right
    ctx.strokeStyle = "#6e5232"; ctx.lineWidth = 1.2;
    const f0 = [x + r * 0.1, y - r * K * 0.62], f1 = [x + r * 0.78, y - r * K * 0.2];
    for (let i = 0; i <= 6; i++) { const px = lerp(f0[0], f1[0], i / 6), py = lerp(f0[1], f1[1], i / 6); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 6); ctx.stroke(); }
    ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(f0[0], f0[1] - 4.5); ctx.lineTo(f1[0], f1[1] - 4.5); ctx.moveTo(f0[0], f0[1] - 2); ctx.lineTo(f1[0], f1[1] - 2); ctx.stroke();
    // sheaf
    const sx = x + r * 0.55, sy = y + r * K * 0.28; groundShadow(ctx, sx + 3, sy, 6, 2.5, 0.5);
    for (let i = -4; i <= 4; i++) { ctx.strokeStyle = i % 2 ? "#e8c470" : "#b8903e"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(sx + i * 0.6, sy); ctx.lineTo(sx + i * 1.3, sy - 10); ctx.stroke(); }
    ctx.strokeStyle = "#6a4e22"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx - 2.5, sy - 5); ctx.lineTo(sx + 2.5, sy - 5); ctx.stroke();
  }
  function stones(ctx, x, y, r, v) {
    // a broken ring of mossy standing stones with faint emerald and gold runes
    reseed(v * 211 + 9);
    const L = [];
    for (let i = 0; i < 6; i++) { const a = Math.PI * (1.05 + i * 0.18) + (rnd() - 0.5) * 0.1; if (i === 3 && v % 2) continue; L.push([x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62 * K + r * K * 0.05, r * (0.1 + rnd() * 0.04), r * (0.38 + rnd() * 0.22), i]); }
    L.sort((a, b) => a[1] - b[1]);
    for (const [px, py, w, h, i] of L) {
      groundShadow(ctx, px + w * 1.2, py + 1, w * 1.8, w * 0.6, 0.45);
      ctx.beginPath(); ctx.moveTo(px - w, py); ctx.lineTo(px - w * 0.92, py - h * 0.9); ctx.quadraticCurveTo(px - w * 0.2, py - h * 1.08, px + w * 0.85, py - h * 0.88); ctx.lineTo(px + w, py); ctx.closePath();
      const g = ctx.createLinearGradient(px - w, py - h, px + w, py); g.addColorStop(0, "#b9b9a6"); g.addColorStop(0.45, "#7c7e70"); g.addColorStop(1, "#33352f"); ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(px + w * 0.35, py - h * 0.86, w * 0.6, h * 0.86);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = "rgba(96,140,70,0.6)"; ctx.beginPath(); ctx.ellipse(px + (rnd() - 0.5) * w * 1.4, py - rnd() * h * 0.5, 1.3 + rnd(), 0.9, 0, 0, 7); ctx.fill(); }
      if (i % 2 === 0) { ctx.strokeStyle = i % 4 ? "rgba(240,212,142,0.6)" : "rgba(120,220,160,0.55)"; ctx.lineWidth = 0.8; ctx.beginPath(); const ry = py - h * 0.6; ctx.moveTo(px - w * 0.3, ry); ctx.lineTo(px, ry - 3); ctx.lineTo(px + w * 0.3, ry); ctx.moveTo(px, ry - 3); ctx.lineTo(px, ry + 4); ctx.moveTo(px - w * 0.3, ry + 3); ctx.lineTo(px + w * 0.3, ry + 3); ctx.stroke(); }
    }
    // fallen lintel at the front right
    const lx = x + r * 0.42, ly = y + r * K * 0.42;
    groundShadow(ctx, lx + 3, ly + 1, r * 0.3, r * 0.08, 0.45);
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.12); const lg = ctx.createLinearGradient(0, -5, 0, 2); lg.addColorStop(0, "#a8a896"); lg.addColorStop(1, "#4a4c42"); ctx.fillStyle = lg; ctx.fillRect(-r * 0.26, -5, r * 0.52, 6); ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 0.6; ctx.strokeRect(-r * 0.26, -5, r * 0.52, 6); ctx.restore();
  }
  // ---------- painted-miniature landmarks (atlas; the procedural props above stay as the fallback) ----------
  const ATL = { idx: {"pines":[0,0,162,250],"crag1":[164,0,220,240],"oak":[386,0,204,240],"mixed":[592,0,208,240],"inn":[802,0,166,240],"mine":[0,252,269,220],"farm":[271,252,253,220],"ruins":[526,252,237,220],"crag2":[0,474,299,220],"lodge":[301,474,248,220],"hill2":[551,474,330,212],"hill1":[0,696,330,200],"hamlet":[332,696,300,193]}, img: null, ok: false };
  T3.atlasReady = () => ATL.ok;
  const LATL = { idx: {"cypress": [0, 0, 260, 277], "liveoak": [262, 0, 260, 232], "deadtree": [524, 0, 260, 291], "scrap": [0, 293, 260, 173], "gas": [262, 293, 260, 198], "garden": [524, 293, 260, 158], "ruinhouse": [0, 493, 260, 206], "wreck1": [262, 493, 260, 174], "wreck2": [524, 493, 260, 156], "levee1": [0, 701, 300, 150], "levee2": [302, 701, 300, 231]}, img: null, ok: false, busy: false };
  function loadLcAtlas() {
    if (LATL.busy || typeof Image === "undefined") return; LATL.busy = true;
    const im = new Image(); im.decoding = "async";
    im.onload = () => { LATL.img = im; LATL.ok = true; for (const k in PROP) delete PROP[k]; fireTileReady(); };
    im.onerror = () => { LATL.busy = false; };
    im.src = "img/lc-terrain-props.webp?v=u90";
  }
  let atlBusy = false;
  function loadOt2Atlas() {
    if (atlBusy || ATL.ok || typeof Image === "undefined") return; atlBusy = true;
    const im = new Image(); im.decoding = "async";
    im.onload = () => { ATL.img = im; ATL.ok = true; for (const k in PROP) delete PROP[k]; for (const k in CAMP) delete CAMP[k]; fireTileReady(); };
    im.onerror = () => { atlBusy = false; };
    im.src = "img/terrain-props.webp?v=u90";
  }
  // 7.0: Painted tabletop board prop sprites (lazy WebP with transparent alpha, 0% red)
  const PROP_IM = {}, PROP_BUSY = {}, PROP_KEYS = ["tavern", "mine", "keep", "shrine", "forest"];
  let PROP_REV = 0;
  function loadPropSprites() {
    if (typeof Image === "undefined") return;
    for (const n of PROP_KEYS) {
      if (PROP_IM[n] || PROP_BUSY[n]) continue;
      PROP_BUSY[n] = true;
      const im = new Image(); im.decoding = "async";
      im.onload = () => { PROP_IM[n] = im; PROP_REV++; for (const k in PROP) delete PROP[k]; fireTileReady(); };
      im.onerror = () => { PROP_BUSY[n] = false; };
      im.src = "img/props/" + n + ".webp?v=u90";
    }
  }
  T3.propImg = function (name) {
    if (!PROP_IM[name] && !PROP_BUSY[name]) loadPropSprites();
    return PROP_IM[name] || null;
  };
  T3.ensureAssets = function (lc) {
    if (lc) { loadLcAtlas(); loadTileSet(TILE_LC); }
    else { loadOt2Atlas(); loadTileSet(TILE_OT2); loadTileSet(TILE_REGIONS); loadPropSprites(); }
  };
  // placements in R units: n = atlas piece, x/y = where its base sits (y already foreshortened), w = width; foot = bottom of the painted base
  const HILLFOOT = 14;
  function painted(t, v) {
    const P = (n, x, y, w) => ({ n, x, y: y * K, w });
    if (LCT && LATL.ok) { // Last Call pieces: "L:" names come from the parish atlas
      if (t === "h") return { back: [{ n: v % 2 ? "L:levee2" : "L:levee1", x: 0.02, y: (EL.h + HILLFOOT) / 40, w: 2.3 }], front: [] };
      if (t === "x") return { back: [v % 2 ? P("L:wreck2", 0.02, 0.5, 1.95) : P("L:wreck1", 0, 0.5, 1.8)], front: [] };
      if (t === "g") return { back: [P("L:scrap", 0.04, 0.2, 1.6)], front: [] };
      if (t === "G") return { back: [P("L:gas", 0.04, 0.22, 1.6)], front: [] };
      if (t === "p") return { back: [P("L:garden", -0.04, 0.12, 1.55)], front: [] };
      if (t === "r") return { back: [P("L:ruinhouse", 0.04, 0.18, 1.5)], front: [] };
      if (t === "f") {
        const a = v % 3, back = [P("L:cypress", 0.02, -0.6, 0.66), P(a === 1 ? "L:liveoak" : "L:cypress", -0.5, -0.3, 0.8), P(a === 2 ? "L:deadtree" : "L:liveoak", 0.5, -0.34, 0.8)];
        if (v % 2) back.reverse();
        return { back, front: [P("L:cypress", -0.68, 0.46, 0.5), P(a ? "L:deadtree" : "L:liveoak", 0.7, 0.42, 0.48)] };
      }
    }
    if (t === "h") return { back: [{ n: v % 2 ? "hill2" : "hill1", x: 0.02, y: (EL.h + HILLFOOT) / 40, w: 2.75 }], front: [] }; // foot sits below the lifted crest where units stand
    if (t === "x") return { back: [v % 2 ? P("crag2", 0.02, 0.5, 2.0) : P("crag1", 0, 0.52, 1.8)], front: [] };
    if (t === "g") return { back: [P("mine", 0.06, 0.18, 1.5)], front: [] };
    if (t === "G") return { back: [P("mine", 0.04, 0.24, 1.72)], front: [], gold: 1 };
    if (t === "p") return { back: [P("farm", -0.12, 0.06, 1.4)], front: [] };
    if (t === "r") return { back: [P("ruins", 0.04, 0.16, 1.45)], front: [] };
    if (t === "f") { // 7.8: lusher, layered emerald woodland canopy hugging the rim so units standing inside stay clear
      const a = v % 3, back = [
        P("pines", 0.04, -0.64, 0.74),
        P(a === 1 ? "oak" : "pines", -0.54, -0.34, 0.92),
        P(a === 2 ? "oak" : "mixed", 0.52, -0.38, 0.96),
        P(a === 0 ? "mixed" : "pines", -0.18, -0.54, 0.68)
      ];
      if (v % 2) back.reverse();
      return { back, front: [P("pines", -0.72, 0.48, 0.56), P(a ? "mixed" : "oak", 0.72, 0.44, 0.54)] };
    }
    return null;
  }
  function stamp(ctx, n, x, y, w) { // draw atlas piece n with its foot at (x, y)
    const L = n.startsWith("L:"), A = L ? LATL : ATL, q = A.idx[L ? n.slice(2) : n]; if (!q || !A.img) return; const h = w * q[3] / q[2];
    ctx.drawImage(A.img, q[0], q[1], q[2], q[3], x - w / 2, y - h, w, h);
  }
  function goldGlints(ctx, x, y, r) { // the Mother Lode spills extra gold onto the mat
    for (const [dx, dy, s] of [[-0.42, 0.42, 1], [0.38, 0.5, 0.8], [-0.1, 0.62, 0.7]]) {
      const hx = x + dx * r, hy = y + dy * r * K; groundShadow(ctx, hx + 2, hy + 1, 6 * s, 2.4 * s, 0.45);
      for (let i = 0; i < 6; i++) { const g = ctx.createRadialGradient(hx - 1, hy - 2, 0, hx, hy - 1, 4 * s); g.addColorStop(0, "#fff1b8"); g.addColorStop(0.5, "#e0b43c"); g.addColorStop(1, "#7a5a12"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(hx + (i % 3 - 1) * 3.2 * s, hy - Math.floor(i / 3) * 2.6 * s, 2.6 * s, 1.9 * s, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = "rgba(255,250,220,0.95)"; ctx.beginPath(); ctx.arc(hx - 1.5 * s, hy - 4 * s, 0.9, 0, 7); ctx.fill();
    }
  }
  // painted camps (Sellsword Inn, Halfling Hamlet, Ranger Lodge); null until the atlas is in
  const CAMP = {};
  const CAMPW = { inn: 1.18, hamlet: 1.75, lodge: 1.5 };
  T3.camp = function (type, R, sc) {
    if (!ATL.ok || !ATL.idx[type]) return null;
    const k = type + R + "|" + sc; if (CAMP[k]) return CAMP[k];
    const [c, x] = propCanvas(R, sc), w = R * (CAMPW[type] || 1.4), q = ATL.idx[type], h = w * q[3] / q[2], fy = c.oy + R * K * 0.42;
    groundShadow(x, c.ox + w * 0.14, fy - h * 0.1, w * 0.62, w * 0.2, 0.55);
    stamp(x, type, c.ox, fy, w);
    return (CAMP[k] = c);
  };
  // props(t, v, R, sc) -> { back, front } sprites (either may be null); anchor = tile top centre
  T3._regMap = {};
  T3.regionAt = (c, r) => (LCT ? "meadow" : (T3._regMap[c + "," + r] || "meadow"));
  function tintPropRegion(c, t, reg) {
    if (!c || LCT || !reg || reg === "meadow") return c;
    const x = c.getContext("2d");
    x.save();
    x.globalCompositeOperation = "source-atop";
    if (reg === "autumn" && t === "f") {
      const g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "rgba(232,190,62,0.42)");
      g.addColorStop(0.55, "rgba(186,144,38,0.28)");
      g.addColorStop(1, "rgba(92,74,22,0.12)");
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    } else if (reg === "highland" && (t === "h" || t === "x")) {
      const g = x.createLinearGradient(0, 0, 0, c.height * 0.72);
      g.addColorStop(0, "rgba(226,238,234,0.42)");
      g.addColorStop(0.5, "rgba(170,196,188,0.20)");
      g.addColorStop(1, "rgba(170,196,188,0)");
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    } else if (reg === "wheat" && t === "f") {
      const g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "rgba(238,216,112,0.22)");
      g.addColorStop(1, "rgba(238,216,112,0)");
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    }
    x.restore();
    return c;
  }
  T3.props = function (t, v, R, sc, reg) {
    const rg = (!LCT && reg && reg !== "meadow" && (t === "f" || t === "h" || t === "x")) ? reg : "";
    const k = t + v + R + "|" + sc + (ATL.ok ? "a" : "") + (LCT ? (LATL.ok ? "L" : "l") : "p" + PROP_REV) + rg; if (k in PROP) return PROP[k];
    const r = R - 1.3; let back = null, front = null;
    const mkS = () => (t === "h" ? propCanvas(R, sc, 3.2, 3.6, 0.68) : propCanvas(R, sc));
    // 7.0: Painted tabletop miniature landmarks (Mine, Relic Shrine, Forest canopy) when loaded (OT2 only)
    if (!LCT) {
      const pName = null; // 7.7: mines, Mother Lode, ruins and forests use the painted terrain-props atlas set (same brushwork as the farmstead, hills and camps); the 7.0 props carried rocky bases and teal crystals that clashed with the meadow
      const pIm = pName && PROP_IM[pName];
      if (pIm) {
        const [c, x] = mkS();
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
        const sz = (t === "G" ? 1.88 : t === "f" ? 1.92 : 1.72) * R;
        const dx = c.ox, dy = c.oy + (t === "f" ? 0.14 : 0.18) * R;
        groundShadow(x, dx + R * 0.08, dy + R * 0.06, sz * 0.44, sz * 0.18, 0.48);
        x.save();
        if (t === "f" && (v & 1)) { x.translate(dx, 0); x.scale(-1, 1); x.drawImage(pIm, -sz / 2, dy - sz * 0.86, sz, sz); }
        else { x.drawImage(pIm, dx - sz / 2, dy - sz * 0.86, sz, sz); }
        x.restore();
        if (t === "g" || t === "G") { goldGlints(x, c.ox, c.oy, r); }
        return (PROP[k] = { back: c, front: null });
      }
    }
    const pp = (LCT ? LATL.ok : ATL.ok) && painted(t, v);
    if (pp) {
      const lay = (L) => { const [c, x] = mkS(); for (const q of L) stamp(x, q.n, c.ox + q.x * R, c.oy + q.y * R, q.w * R); return c; };
      back = lay(pp.back); if (pp.gold) { const ctx = back.getContext("2d"); ctx.save(); ctx.scale(sc, sc); goldGlints(ctx, back.ox, back.oy, r); ctx.restore(); }
      if (pp.front.length) front = lay(pp.front);
    } else if (t === "f") {
      const L = forestTrees(R, v); let c, x;
      [c, x] = mkS(); drawTrees(x, c.ox, c.oy, L.back); back = c;
      if (L.front.length) { [c, x] = mkS(); drawTrees(x, c.ox, c.oy, L.front); front = c; }
    } else if (t === "x") { const [c, x] = mkS(); peaks(x, c.ox, c.oy, r, v); back = c; }
    else if (t === "h") { const [c, x] = mkS(); reseed(v * 5 + 1); knoll(x, c.ox, c.oy + EL.h, r); back = c; } // fallback knoll rests on the mat
    else if (t === "g" || t === "G") { const [c, x] = mkS(); reseed(v * 17 + 4); mineProp(x, c.ox, c.oy, r, t === "G"); back = c; }
    else if (t === "p") { const [c, x] = mkS(); reseed(v * 29 + 2); barn(x, c.ox, c.oy, r); back = c; }
    else if (t === "r") { const [c, x] = mkS(); stones(x, c.ox, c.oy, r, v); back = c; }
    if (rg) { if (back) tintPropRegion(back, t, rg); if (front) tintPropRegion(front, t, rg); }
    return (PROP[k] = back || front ? { back, front } : null);
  };
  // ground shadows thrown by props (baked into the board so pieces stand on top of them)
  function propShadows(ctx, t, v, x, y, R) {
    const r = R - 1.3, pp = (LCT ? LATL.ok : ATL.ok) && painted(t, v);
    if (pp) { // 7.8: soft baked ambient occlusion + directional sun-cast shadow under every painted prop
      if (t === "f") groundShadow(ctx, x, y + R * 0.04, R * 0.94, R * 0.52, 0.34);
      for (const q of [...pp.back, ...pp.front]) {
        const w = q.w * R, n = q.n.startsWith("L:") ? LATL.idx[q.n.slice(2)] : ATL.idx[q.n]; if (!n) continue; const h = w * n[3] / n[2];
        // tight dark AO directly beneath the prop foot
        groundShadow(ctx, x + q.x * R + w * 0.04, y + q.y * R - h * 0.06, w * 0.52, w * 0.18, t === "f" ? 0.56 : 0.62);
        // softer directional shadow cast down-right away from warm top-left sun
        groundShadow(ctx, x + q.x * R + w * 0.22, y + q.y * R - h * 0.04, w * (t === "f" ? 0.68 : 0.74), w * 0.25, t === "f" ? 0.42 : 0.46);
      }
      return;
    }
    if (t === "f") { const L = forestTrees(R, v); for (const tr of [...L.back, ...L.front]) groundShadow(ctx, x + tr.x + tr.s * 0.5, y + tr.y + 1.5, tr.s * 0.75, tr.s * 0.28, 0.5); }
    if (t === "x") groundShadow(ctx, x + r * 0.35, y + r * K * 0.25, r * 1.0, r * 0.4, 0.55);
    if (t === "g" || t === "G") groundShadow(ctx, x + r * 0.25, y - r * K * 0.05, r * 0.9, r * 0.28, 0.45);
    if (t === "p") groundShadow(ctx, x - r * 0.12, y - r * K * 0.22, r * 0.45, r * 0.16, 0.5);
  }

  // macro flocking: moss, clover, dry grass and bare earth drifts that run across hex seams
  function matPatches(ctx, h, R, sc) {
    const paintedReady = !!tileImgFor(h.t);
    reseed(h.c * 7919 + h.r * 104729 + 3);
    ctx.save(); path(ctx, pts(h.x, h.y, R + 0.7)); ctx.clip();
    const cols = LCT ? [[70, 74, 64], [54, 72, 44], [92, 86, 66], [40, 52, 36], [104, 106, 92]] : [[64, 104, 44], [146, 150, 82], [104, 82, 50], [52, 92, 52], [126, 156, 70]], cy0 = h.y;
    // big soft washes on a fixed lattice: every hex paints every wash that reaches it, so drifts run across seams unbroken
    const SX = R * 1.3, SY = R * 1.1 * K;
    for (let gx = Math.floor((h.x - R * 2.2) / SX); gx <= Math.ceil((h.x + R * 2.2) / SX); gx++) for (let gy = Math.floor((cy0 - R * 2) / SY); gy <= Math.ceil((cy0 + R * 2) / SY); gy++) {
      const seed = gx * 92821 + gy * 68917 + 7; const s0 = Math.abs(Math.sin(seed) * 43758.5453) % 1, s1 = Math.abs(Math.sin(seed * 1.7) * 23421.631) % 1, s2 = Math.abs(Math.sin(seed * 3.1) * 9631.17) % 1;
      if (s2 < 0.3) continue;
      const px = (gx + 0.5) * SX + (s0 - 0.5) * R * 0.8, py = (gy + 0.5) * SY + (s1 - 0.5) * R * 0.5, rr = R * (0.55 + s1 * 0.6);
      if (Math.abs(px - h.x) > R + rr * 1.3 || Math.abs(py - cy0) > R + rr) continue;
      const col = cols[Math.floor(s2 * 97) % cols.length], a = paintedReady ? 0.065 : 0.2;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.5})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.save(); ctx.translate(px, py); ctx.scale(1.25, K * 0.9); ctx.translate(-px, -py); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr, 0, 7); ctx.fill(); ctx.restore();
    }
    // clover sprigs and dry stalks scattered over the seams (skipped when hand-painted tiles are active)
    if (!paintedReady) for (let i = 0; i < (LCT ? 10 : 26); i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R * 1.05, px = h.x + Math.cos(a) * d, py = h.y + Math.sin(a) * d * K, kind = rnd();
      if (kind < 0.35) { ctx.fillStyle = rnd() < 0.5 ? "rgba(98,150,70,0.55)" : "rgba(60,104,48,0.55)"; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(px + Math.cos(j * 2.1) * 1.2, py + Math.sin(j * 2.1) * 0.8, 1.1, 0, 7); ctx.fill(); } }
      else if (kind < 0.6) { ctx.strokeStyle = "rgba(198,180,112,0.5)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (rnd() - 0.5) * 3, py - 2 - rnd() * 2.5); ctx.stroke(); }
      else if (kind < 0.7) { ctx.fillStyle = "rgba(92,72,46,0.35)"; ctx.beginPath(); ctx.ellipse(px, py, 2 + rnd() * 2.5, 1 + rnd(), 0, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  // worn footpaths: smooth dirt ribbons with scattered cobbles; P = [[x,y top-of-tile], ...]
  function trails(ctx, L, R) {
    const curve = (P) => { ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; ctx.quadraticCurveTo(P[i][0], P[i][1], mx, my); } const e = P[P.length - 1]; ctx.lineTo(e[0], e[1]); };
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    const all = () => { ctx.beginPath(); for (const P of L) if (P.length > 1) curve(P); };
    if (LCT) { // 5.4: clean weathered Louisiana blacktop ribbon with faded antique-amber dashes
      for (const [col, w] of [["rgba(10,16,10,0.24)", 0.46], ["rgba(38,42,38,0.82)", 0.34], ["rgba(68,72,66,0.26)", 0.24]]) { all(); ctx.strokeStyle = col; ctx.lineWidth = R * w; ctx.stroke(); }
      all(); ctx.setLineDash([R * 0.17, R * 0.21]); ctx.strokeStyle = "rgba(222,190,104,0.52)"; ctx.lineWidth = R * 0.028; ctx.stroke(); ctx.setLineDash([]);
      ctx.restore(); return;
    }
    // 7.8: rich painted tavern trade road — mossy recessed verge, warm sunlit packed earth & worn flagstones
    for (const [col, w] of [["rgba(24,44,18,0.24)", 0.46], ["rgba(48,68,30,0.22)", 0.36], ["rgba(116,98,60,0.56)", 0.25], ["rgba(176,154,104,0.36)", 0.15], ["rgba(218,198,142,0.20)", 0.07]]) { all(); ctx.strokeStyle = col; ctx.lineWidth = R * w; ctx.stroke(); }
    // worn flagstones, sunlit pebbles & grassy verge tufts along each road
    for (let li = 0; li < L.length; li++) {
      const P = L[li]; reseed(li * 131 + P.length * 17 + Math.round(P[0][0]));
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, ay] = P[i], [bx, by] = P[i + 1], len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
        for (let s = 0; s < len; s += 4.2) {
          const f = s / len, x = lerp(ax, bx, f), y = lerp(ay, by, f), o = (rnd() - 0.5) * R * 0.24;
          if (rnd() < 0.58) {
            const px = x + nx * o, py = y + ny * o * K, w = 1.4 + rnd() * 2.1;
            ctx.fillStyle = "rgba(18,22,12,0.34)"; ctx.beginPath(); ctx.ellipse(px + 0.7, py + 0.8, w, w * 0.62, 0, 0, 7); ctx.fill();
            ctx.fillStyle = rnd() < 0.45 ? "rgba(208,194,154,0.82)" : rnd() < 0.75 ? "rgba(164,150,116,0.78)" : "rgba(122,112,86,0.76)";
            ctx.beginPath(); ctx.ellipse(px, py, w, w * 0.62, 0, 0, 7); ctx.fill();
            ctx.fillStyle = "rgba(248,240,210,0.35)"; ctx.beginPath(); ctx.ellipse(px - w * 0.2, py - w * 0.16, w * 0.45, w * 0.26, 0, 0, 7); ctx.fill();
          }
          if (rnd() < 0.28) { ctx.fillStyle = rnd() < 0.5 ? "rgba(74,116,48,0.58)" : "rgba(124,158,66,0.48)"; ctx.beginPath(); ctx.arc(x + nx * R * (0.15 + rnd() * 0.05) * (rnd() < 0.5 ? -1 : 1), y, 1.3 + rnd() * 0.9, 0, 7); ctx.fill(); }
        }
      }
    }
    ctx.restore();
  }
  // ---------- the board ----------
  // B = { W, H, sc, M, R, hexes:[{t,c,r,x,y}], nb(c,r) -> neighbour list [{c,r}] , tileAt(c,r) }
  // returns { img, pad, bodies: { key -> sprite } } ; bodies = elevated blocks to re-stamp over pieces behind them
  T3.board = function (B) {
    T3.ensureAssets(LCT);
    const { W, H, sc, R, hexes } = B, pad = 40;
    const c = mk((W + pad * 2) * sc, (H + pad * 2) * sc), ctx = c.getContext("2d");
    ctx.scale(sc, sc); ctx.translate(pad, pad);
    // 5.4.1: layered soft contact shadow (avoids full-board software shadowBlur Gaussian pass on mobile)
    for (const [ex, a] of [[18, 0.14], [12, 0.22], [6, 0.32], [0, 0.55]]) {
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.beginPath(); ctx.roundRect(4 + 8 - ex, 4 + 16 - ex, W - 8 + ex * 2, H - 8 + 14 + ex * 2, 34 + ex * 0.5); ctx.fill();
    }
    const fg = ctx.createLinearGradient(0, H - 30, 0, H + 12); fg.addColorStop(0, "#0d100e"); fg.addColorStop(0.6, "#060807"); fg.addColorStop(1, "#020302");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.roundRect(4, 4 + 14, W - 8, H - 8, 34); ctx.fill();
    ctx.strokeStyle = "rgba(154,119,53,0.75)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(34, H + 2); ctx.lineTo(W - 34, H + 2); ctx.stroke();
    ctx.drawImage(Art.board(W, H, sc, B.M, [], R), 0, 0, W, H);
    // a recessed bed for the terrain so the blocks read as set into the slab
    const xs = hexes.map((h) => h.x), ys = hexes.map((h) => h.y);
    const bx0 = Math.min(...xs) - R, bx1 = Math.max(...xs) + R, by0 = Math.min(...ys) - R * K - 4, by1 = Math.max(...ys) + R * K + SLAB + 4;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.roundRect(bx0 - 6, by0 - 6, bx1 - bx0 + 12, by1 - by0 + 12, 10); ctx.fill();
    // terrain blocks back to front
    const byKey = {}; for (const h of hexes) byKey[h.c + "," + h.r] = h;
    const order = hexes.slice().sort((a, b) => a.r - b.r || a.c - b.c);
    const shadowsFor = (h) => {
      const out = [], e0 = h.t === "h" ? 0 : Math.max(EL[h.t] || 0, 0);
      for (const n of B.nb(h.c, h.r)) { const o = byKey[n[0] + "," + n[1]]; if (!o) continue; const e1 = o.t === "h" ? 0 : Math.max(EL[o.t] || 0, 0); if (e1 <= e0 + 1) continue; if (o.r > h.r || (o.r === h.r && o.c > h.c)) continue; out.push({ dx: o.x - h.x, dy: (o.y - e1) - (h.y - e0), d: e1 - e0 }); }
      return out;
    };
    const bodies = {};
    for (const h of order) {
      const sh = shadowsFor(h);
      block(ctx, h, R, sc, sh);
      if (isFlat(h.t)) matPatches(ctx, h, R, sc);
      const top = Math.max(EL[h.t] || 0, 0);
      // 7.7.1: an OT2 hill sits flush on the meadow, so its contact shadow spills onto the hexes in front,
      // which are painted later and cut it off along their hex edges (the hard chopped lower/right edge).
      if (LCT || h.t !== "h") propShadows(ctx, h.t, (h.c * 7 + h.r * 13) % 4, h.x, h.y - top, R);
      if (top >= 3 && h.t !== "h") { // keep a copy of the block to lay over pieces standing behind it
        const bw = R * 2.2, bh = R * 2 * K + SLAB + top + 8, s = mk(bw * sc, bh * sc), sx = s.getContext("2d");
        sx.scale(sc, sc); sx.translate(bw / 2 - h.x, R * K + 3 - (h.y - top));
        block(sx, h, R, sc, sh);
        s.ox = bw / 2; s.oy = R * K + 3; s.w = bw; s.h = bh; bodies[h.c + "," + h.r] = s;
      }
    }
    if (LCT) {
      if (window.OnyxLCFX && OnyxLCFX.macroBoard) OnyxLCFX.macroBoard(ctx, hexes, R, K, W);
    }
    if (!LCT) {
      // 7.9.1: Varied Painted Board Regions — deterministic from map seed, smoothly feathered across hexes (0 ms per frame, 0% red)
      const rSeed = ((B.seed || 1) ^ (hexes.length * 2654435761)) >>> 0;
      reseed(rSeed || 791);
      const bw = Math.max(1, bx1 - bx0), bh = Math.max(1, by1 - by0);
      const biomes = ["meadow", "wheat", "autumn", "highland"];
      for (let i = biomes.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [biomes[i], biomes[j]] = [biomes[j], biomes[i]]; }
      // 4 broad quadrant zones with organic jitter so every map showcases all 4 regions harmoniously
      const qCenters = [
        [bx0 + bw * (0.24 + (rnd() - 0.5) * 0.14), by0 + bh * (0.24 + (rnd() - 0.5) * 0.14)],
        [bx0 + bw * (0.76 + (rnd() - 0.5) * 0.14), by0 + bh * (0.26 + (rnd() - 0.5) * 0.14)],
        [bx0 + bw * (0.25 + (rnd() - 0.5) * 0.14), by0 + bh * (0.74 + (rnd() - 0.5) * 0.14)],
        [bx0 + bw * (0.75 + (rnd() - 0.5) * 0.14), by0 + bh * (0.76 + (rnd() - 0.5) * 0.14)],
      ];
      const baseRad = Math.max(R * 3.8, Math.min(bw, bh) * 0.34);
      const zones = biomes.map((name, idx) => {
        const [zx, zy] = qCenters[idx];
        const lobes = [
          { x: zx, y: zy, rx: baseRad * (0.95 + rnd() * 0.25), ry: baseRad * K * (0.95 + rnd() * 0.25) },
          { x: zx + (rnd() - 0.5) * baseRad * 0.9, y: zy + (rnd() - 0.5) * baseRad * K * 0.85, rx: baseRad * (0.72 + rnd() * 0.24), ry: baseRad * K * (0.72 + rnd() * 0.24) },
        ];
        return { name, x: zx, y: zy, lobes };
      });
      // Record dominant region per hex for regional prop highlights (Autumn golden trees, Highland frosted peaks)
      const regMap = {};
      for (const h of hexes) {
        let bestN = "meadow", bestW = 0.08;
        for (const z of zones) {
          let w = 0;
          for (const lb of z.lobes) {
            const dx = (h.x - lb.x) / lb.rx, dy = (h.y - lb.y) / lb.ry;
            const d2 = dx * dx + dy * dy;
            if (d2 < 1.2) w = Math.max(w, Math.max(0, 1 - Math.sqrt(d2)));
          }
          if (w > bestW) { bestW = w; bestN = z.name; }
        }
        regMap[h.c + "," + h.r] = bestN;
      }
      T3._regMap = regMap;
      // Paint each non-meadow region tile through a soft feathered multi-lobe mask clipped to non-water land hexes
      ctx.save();
      ctx.beginPath();
      for (const h of hexes) {
        if (h.t === "w" || h.t === "d") continue;
        const P = pts(h.x, h.y, R + 0.6);
        P.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
      }
      ctx.clip();
      for (const z of zones) {
        if (z.name === "meadow") continue;
        const im = TILE_IM[TILE_REGIONS[z.name]];
        if (!im) continue;
        const rc = mk(c.width, c.height), rx = rc.getContext("2d");
        rx.scale(sc, sc); rx.translate(pad, pad);
        const pat = tilePattern(rx, im);
        if (!pat) continue;
        const ps = (R * 5.0) / (im.naturalWidth || 512);
        rx.save(); rx.scale(ps, ps * K); rx.fillStyle = pat;
        rx.fillRect((bx0 - R) / ps, (by0 - R) / (ps * K), (bw + R * 2) / ps, (bh + R * 2) / (ps * K));
        rx.restore();
        // Soft feathered alpha mask so region edges blend organically into the emerald meadow with 0 hard seams
        const mc = mk(c.width, c.height), mx = mc.getContext("2d");
        mx.scale(sc, sc); mx.translate(pad, pad);
        for (const lb of z.lobes) {
          mx.save();
          mx.translate(lb.x, lb.y);
          mx.scale(1, lb.ry / lb.rx);
          const g = mx.createRadialGradient(0, 0, lb.rx * 0.12, 0, 0, lb.rx);
          g.addColorStop(0, "rgba(255,255,255,0.88)");
          g.addColorStop(0.52, "rgba(255,255,255,0.62)");
          g.addColorStop(0.82, "rgba(255,255,255,0.22)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          mx.fillStyle = g;
          mx.beginPath(); mx.arc(0, 0, lb.rx, 0, 7); mx.fill();
          mx.restore();
        }
        rx.setTransform(1, 0, 0, 1, 0, 0);
        rx.globalCompositeOperation = "destination-in";
        rx.drawImage(mc, 0, 0);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(rc, 0, 0);
        ctx.restore();
      }
      ctx.restore();
      // 7.8: bake organic macro sunlit clearings & cool emerald hollows across the whole board so tiling vanishes (0 ms per frame)
      ctx.save();
      reseed(hexes.length * 37 + Math.round(W));
      for (let i = 0; i < Math.max(10, Math.round(hexes.length / 18)); i++) {
        const h0 = hexes[(rnd() * hexes.length) | 0];
        if (!h0 || h0.t === "w" || h0.t === "d") continue;
        const rad = R * (2.6 + rnd() * 2.8);
        const warm = rnd() < 0.56;
        const g = ctx.createRadialGradient(h0.x, h0.y, rad * 0.08, h0.x, h0.y, rad);
        if (warm) { g.addColorStop(0, "rgba(232,216,120,0.11)"); g.addColorStop(0.55, "rgba(166,196,86,0.06)"); g.addColorStop(1, "rgba(166,196,86,0)"); }
        else { g.addColorStop(0, "rgba(10,42,26,0.13)"); g.addColorStop(0.55, "rgba(16,52,32,0.06)"); g.addColorStop(1, "rgba(16,52,32,0)"); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(h0.x, h0.y, rad, rad * K, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    trails(ctx, B.trails || [], R, hexes);
    return { img: c, pad, bodies };
  };

  // ---------- mist (fog of war) ----------
  const MIST = {};
  T3.mist = function (kind, v, R, sc) { // kind 0 = explored but out of sight, 1 = never seen
    const k = kind + "|" + v + "|" + R + "|" + sc; if (MIST[k]) return MIST[k];
    reseed(kind * 91 + v * 13 + 5);
    const W = R * 2.6, H = R * 2.6, c = mk(W * sc, H * sc), x = c.getContext("2d"); x.scale(sc, sc);
    const cx = W / 2, cy = H * 0.55;
    x.save(); x.filter = "blur(" + (kind ? 6 : 4) * sc + "px)";
    // a soft hex that also drapes the cliff face below
    // 7.8: softer deep forest-emerald enchanted mist instead of stark flat black
    x.fillStyle = kind ? "rgba(7,16,13,0.91)" : "rgba(10,22,19,0.46)";
    const rr = kind ? R * 1.15 : R * 1.03;
    path(x, pts(cx, cy, rr)); x.fill();
    x.fillRect(cx - rr * SQ3 / 2 * 0.98, cy, rr * SQ3 * 0.98, R * K + SLAB + (kind ? 14 : 4));
    x.restore();
    // layered parchment-emerald mist puffs for painterly fog edges
    const n = kind ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const px = cx + (rnd() - 0.5) * R * 1.55, py = cy + (rnd() - 0.58) * R * K * 1.45, rr = R * (0.38 + rnd() * 0.36);
      const g = x.createRadialGradient(px, py, 0, px, py, rr); const a = kind ? 0.17 : 0.12;
      const col = i % 3 === 0 ? "214,202,158" : "138,184,166";
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      x.save(); x.translate(px, py); x.scale(1, 0.55); x.translate(-px, -py); x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); x.restore();
    }
    c.ox = cx; c.oy = cy; c.w = W; c.h = H;
    return (MIST[k] = c);
  };

  // ---------- oak tavern table ----------
  let OAK = null;
  T3.oak = function () {
    if (OAK) return OAK;
    reseed(1234);
    const W = 512, H = 512, c = mk(W, H), x = c.getContext("2d");
    const planks = 5, ph = H / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph, tone = 0.85 + rnd() * 0.3;
      const g = x.createLinearGradient(0, y0, 0, y0 + ph); g.addColorStop(0, `rgb(${74 * tone | 0},${48 * tone | 0},${26 * tone | 0})`); g.addColorStop(0.5, `rgb(${60 * tone | 0},${38 * tone | 0},${20 * tone | 0})`); g.addColorStop(1, `rgb(${46 * tone | 0},${29 * tone | 0},${15 * tone | 0})`);
      x.fillStyle = g; x.fillRect(0, y0, W, ph);
      for (let i = 0; i < 26; i++) { const yy = y0 + rnd() * ph, amp = 1 + rnd() * 3, ph2 = rnd() * 6; x.strokeStyle = rnd() < 0.5 ? "rgba(20,10,4,0.35)" : "rgba(140,96,54,0.18)"; x.lineWidth = 0.6 + rnd() * 1.2; x.beginPath(); for (let xx = 0; xx <= W; xx += 8) { const yv = yy + Math.sin(xx / 60 + ph2) * amp; xx ? x.lineTo(xx, yv) : x.moveTo(xx, yv); } x.stroke(); }
      if (rnd() < 0.6) { const kx = rnd() * W, ky = y0 + ph * (0.3 + rnd() * 0.4); for (let k = 5; k > 0; k--) { x.strokeStyle = `rgba(30,16,6,${0.12 + k * 0.05})`; x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, k * 5, k * 1.8, 0, 0, 7); x.stroke(); } }
      x.fillStyle = "rgba(0,0,0,0.6)"; x.fillRect(0, y0, W, 1.5); x.fillStyle = "rgba(160,110,60,0.12)"; x.fillRect(0, y0 + 1.5, W, 1);
    }
    x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.35; x.drawImage(nz(), 0, 0, 256, 256, 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    return (OAK = c);
  };
})();
