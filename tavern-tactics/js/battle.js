/* O'Neills Onyx: Fire Emblem style battle scenes. Purely presentational: the attack is already resolved when a scene
   starts, and the scene reveals that result (the d20 first, then the swing, then damage and HP).
   It never touches game state or Math.random, so dice, online sync, replays, ranked, Undo and sims are unchanged.
   Any tap, click, key or controller button skips it. */
(function () {
  const B = (window.OnyxBattle = { active: false });
  let W = 800; const H = 450, GYL = 318; // logical scene size; portrait phones use a narrower stage so pieces stay big
  let el = null, cv = null, cx = null, skipFn = null, kScale = 1, hideT = 0;
  // a small deterministic generator for scenery (never Math.random)
  const lerpN = (a, b, k) => a + (b - a) * k;
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  function setup() {
    if (el) return;
    el = document.createElement("div"); el.id = "battle"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Battle"); el.hidden = true;
    el.innerHTML = '<div class="bt-frame"><canvas></canvas><div class="bt-skip">Tap to skip</div></div>';
    document.body.appendChild(el);
    cv = el.querySelector("canvas"); cx = cv.getContext("2d");
    const sk = (e) => { if (!B.active) return; e.preventDefault(); e.stopPropagation(); B.skip(); };
    el.addEventListener("pointerdown", sk); el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
    window.addEventListener("keydown", (e) => { if (!B.active) return; if (e.key === "Tab" || e.key === "F5") return; e.preventDefault(); e.stopImmediatePropagation(); B.skip(); }, true);
  }
  function size() {
    const vw = window.innerWidth, vh = window.innerHeight;
    W = vw < vh && vw < 700 ? 560 : 800;
    let w = Math.min(vw * 0.96, 900), h = (w * H) / W;
    if (h > vh * 0.7) { h = vh * 0.7; w = (h * W) / H; }
    const fr = el.querySelector(".bt-frame"); fr.style.width = w + "px"; fr.style.height = h + "px";
    const isPhone = (() => { try { return window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) <= 820; } catch (e) { return false; } })();
    const dpr = Math.min(isPhone ? 1.25 : 2, window.devicePixelRatio || 1); // 5.4.2: crisp 1.25x on phones, 2x desktop
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
    kScale = (w * dpr) / W;
  }
  B.skip = () => { if (skipFn) skipFn(); };
  // ---------------- scenery ----------------
  const GROUND = {
    ".": ["#5f7d3e", "#3e5a2a"], f: ["#3f5e33", "#24391f"], h: ["#7a7448", "#4d4a2e"], w: ["#3f6a78", "#1f3d48"], x: ["#6d6a62", "#3d3b36"],
    g: ["#7a6a3e", "#4a3e22"], G: ["#86743e", "#4f4122"], p: ["#8a8a46", "#5a5a2c"], r: ["#6a6656", "#3e3c32"], m: ["#4f5e3a", "#2d3a24"], d: ["#5a7a6a", "#33503f"],
  };
  function sky(c, wx) {
    const night = wx && wx.night, fog = wx && wx.w === "fog", rain = wx && wx.w === "rain";
    const g = c.createLinearGradient(0, 0, 0, 255);
    if (night) { g.addColorStop(0, "#070b16"); g.addColorStop(1, "#1b2636"); }
    else if (rain) { g.addColorStop(0, "#4d5660"); g.addColorStop(1, "#7f8a8c"); }
    else { g.addColorStop(0, "#6f93ad"); g.addColorStop(0.7, "#c9cfb8"); g.addColorStop(1, "#e6d6a6"); }
    c.fillStyle = g; c.fillRect(0, 0, W, 255);
    if (night) { const R = rng(9); c.fillStyle = "rgba(240,236,220,0.8)"; for (let i = 0; i < 60; i++) { c.fillRect(R() * W, R() * 200, 1.4, 1.4); } c.fillStyle = "#efe8cf"; c.beginPath(); c.arc(660, 70, 22, 0, 7); c.fill(); c.fillStyle = "#1b2636"; c.beginPath(); c.arc(670, 64, 20, 0, 7); c.fill(); }
    else if (!rain) { const sg = c.createRadialGradient(140, 70, 4, 140, 70, 120); sg.addColorStop(0, "rgba(255,244,210,0.9)"); sg.addColorStop(1, "rgba(255,244,210,0)"); c.fillStyle = sg; c.fillRect(0, 0, 300, 220); }
    // distant ridge line
    c.fillStyle = night ? "#162030" : rain ? "#5d676a" : "#8e9f98"; c.beginPath(); c.moveTo(0, 200); const R = rng(3);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, 180 + R() * 30); c.lineTo(W, 255); c.lineTo(0, 255); c.fill();
    return { night, fog, rain };
  }
  function pine(c, x, y, s, col) { c.fillStyle = "#3a2a1a"; c.fillRect(x - s * 0.06, y - s * 0.25, s * 0.12, s * 0.25); c.fillStyle = col; for (let k = 0; k < 3; k++) { const by = y - s * 0.2 - k * s * 0.24, w = s * (0.38 - k * 0.09); c.beginPath(); c.moveTo(x - w, by); c.lineTo(x + w, by); c.lineTo(x, by - s * 0.42); c.closePath(); c.fill(); } }
  function groundHalf(c, t, x0, x1, night, seed) {
    const G = GROUND[t] || GROUND["."], R = rng(seed);
    c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip();
    // backdrop features per terrain
    if (t === "f") for (let i = 0; i < 9; i++) pine(c, x0 + R() * (x1 - x0), 235 + R() * 18, 90 + R() * 70, night ? "#122016" : i % 2 ? "#2c4a30" : "#365a38");
    else if (t === "h" || t === "x" || t === "g" || t === "G") { c.fillStyle = night ? "#232a26" : t === "x" ? "#6a675e" : "#7c7a50"; c.beginPath(); c.moveTo(x0, 255); c.quadraticCurveTo((x0 + x1) / 2, 130 + R() * 30, x1, 245); c.lineTo(x1, 280); c.lineTo(x0, 280); c.fill(); }
    else if (t === "p") { c.fillStyle = night ? "#2a2416" : "#b8a85a"; for (let i = 0; i < 6; i++) c.fillRect(x0 + i * ((x1 - x0) / 6), 240, (x1 - x0) / 6 - 6, 12); }
    else if (t === "r") { c.fillStyle = night ? "#2c2c2a" : "#8a8678"; for (let i = 0; i < 4; i++) { const x = x0 + 30 + i * ((x1 - x0) / 4); c.fillRect(x, 175 + R() * 30, 16, 75); } }
    const g = c.createLinearGradient(0, 245, 0, H); g.addColorStop(0, night ? "#1d2a22" : G[0]); g.addColorStop(1, night ? "#0b120d" : G[1]);
    c.fillStyle = g; c.fillRect(x0, 245, x1 - x0, H - 245);
    if (t === "w" || t === "d") { c.strokeStyle = "rgba(220,235,240,0.35)"; c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const x = x0 + R() * (x1 - x0), y = 262 + R() * 170; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 3, x + 22, y); c.stroke(); } }
    else if (t === "m") { c.strokeStyle = night ? "#2a3a22" : "#6a7a3a"; c.lineWidth = 1.6; for (let i = 0; i < 40; i++) { const x = x0 + R() * (x1 - x0), y = 255 + R() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y - 14 - R() * 10); c.stroke(); } }
    else { c.strokeStyle = night ? "rgba(60,80,60,0.6)" : "rgba(140,170,90,0.55)"; c.lineWidth = 1.2; for (let i = 0; i < 70; i++) { const x = x0 + R() * (x1 - x0), y = 250 + R() * 200; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.5, y - 4 - R() * 5); c.stroke(); } }
    c.restore();
  }
  // v2: painted backdrops per terrain (img/scenes/*.webp), loaded in the background; the code-drawn scenery stays
  // as the fallback while they load or if they fail.
  const BG = { ".": "meadow", f: "forest", h: "hills", g: "hills", G: "hills", x: "crag", p: "farm", r: "ruins", w: "water", d: "ford", m: "marsh" };
  const BGI = {};
  // 4.3: Last Call fights stand in the drowned parish: bayou, broken main street, cypress swamp, scrap yard, levee
  const BG_LC = { ".": "lc-street", r: "lc-street", p: "lc-street", f: "lc-swamp", h: "lc-levee", g: "lc-junk", G: "lc-junk", x: "lc-junk", w: "lc-bayou", d: "lc-bayou", m: "lc-bayou" };
  let LCB = false;
  B.setLc = (on) => { LCB = !!on; };
  B.base = "img/scenes/";
  function bgImg(t) {
    const n = LCB ? BG_LC[t] || "lc-street" : BG[t] || "meadow";
    if (!BGI[n] && !window.__onyxNoArt) { const im = new Image(); im.decoding = "async"; BGI[n] = { im, ok: false }; im.onload = () => { BGI[n].ok = true; }; im.onerror = () => { BGI[n].fail = true; }; im.src = B.base + n + ".webp?v=u78"; }
    return BGI[n] && BGI[n].ok ? BGI[n].im : null;
  }
  B.prime = (ts) => { (ts || Object.keys(LCB ? BG_LC : BG)).forEach(bgImg); };
  B.bgReady = (t) => !!bgImg(t);
  // the far layer: the painting(s), a touch oversized so the camera can drift for parallax
  function backLayer(info, s) {
    const ia = bgImg(info.terrain.a), id = bgImg(info.terrain.d);
    if (!ia || !id) return null;
    const PW = W * 1.12, c = document.createElement("canvas"); c.width = Math.round(PW * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale);
    const cover = (im) => { const k = Math.max(PW / im.width, H / im.height), w = im.width * k, h = im.height * k; x.drawImage(im, (PW - w) / 2, H - h, w, h); };
    cover(ia);
    if (id !== ia) { // the defender's ground fades in across the middle
      const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const tx = t.getContext("2d"); tx.scale(kScale, kScale);
      const k = Math.max(PW / id.width, H / id.height), w = id.width * k, h = id.height * k; tx.drawImage(id, (PW - w) / 2, H - h, w, h);
      tx.globalCompositeOperation = "destination-in"; const g = tx.createLinearGradient(PW * 0.42, 0, PW * 0.62, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)"); tx.fillStyle = g; tx.fillRect(0, 0, PW, H);
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(t, 0, 0); x.setTransform(kScale, 0, 0, kScale, 0, 0);
    }
    // time of day and weather grade the painting
    if (s.night) { x.globalCompositeOperation = "multiply"; x.fillStyle = "#4a5a7e"; x.fillRect(0, 0, PW, H); x.globalCompositeOperation = "source-over"; x.fillStyle = "rgba(8,14,30,0.22)"; x.fillRect(0, 0, PW, H); const m = x.createRadialGradient(PW * 0.8, 62, 4, PW * 0.8, 62, 140); m.addColorStop(0, "rgba(236,232,210,0.55)"); m.addColorStop(0.15, "rgba(200,210,230,0.18)"); m.addColorStop(1, "rgba(200,210,230,0)"); x.fillStyle = m; x.fillRect(0, 0, PW, H); x.fillStyle = "#efe8cf"; x.beginPath(); x.arc(PW * 0.8, 62, 15, 0, 7); x.fill(); }
    else if (s.rain) { x.globalCompositeOperation = "saturation"; x.fillStyle = "rgba(120,120,120,0.55)"; x.fillRect(0, 0, PW, H); x.globalCompositeOperation = "source-over"; x.fillStyle = "rgba(40,50,58,0.32)"; x.fillRect(0, 0, PW, H); }
    else if (s.fog) { x.fillStyle = "rgba(200,208,204,0.22)"; x.fillRect(0, 0, PW, H); }
    else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,236,190,0.08)"); g.addColorStop(1, "rgba(30,20,10,0.12)"); x.fillStyle = g; x.fillRect(0, 0, PW, H); }
    // ground darkens toward the viewer so pieces pop
    const gd = x.createLinearGradient(0, GYL - 40, 0, H); gd.addColorStop(0, "rgba(0,0,0,0)"); gd.addColorStop(1, "rgba(0,0,0,0.42)"); x.fillStyle = gd; x.fillRect(0, GYL - 40, PW, H);
    return { img: c, w: PW };
  }
  // the near layer: dark grass, reeds or stones at the bottom edge, moving faster than the pieces
  function frontLayer(info, s) {
    const PW = W * 1.3, c = document.createElement("canvas"); c.width = Math.round(PW * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale); const R = rng(41);
    const half = (t, x0, x1) => {
      const col = s.night ? "rgba(6,10,8,0.92)" : "rgba(14,22,12,0.85)";
      x.fillStyle = col; x.strokeStyle = col;
      if (t === "w" || t === "d") { for (let i = 0; i < 8; i++) { const cx0 = x0 + R() * (x1 - x0); x.beginPath(); x.ellipse(cx0, H - 4, 30 + R() * 40, 9 + R() * 6, 0, 0, 7); x.fill(); } x.lineWidth = 1.4; for (let i = 0; i < 22; i++) { const xx = x0 + R() * (x1 - x0); x.beginPath(); x.moveTo(xx, H); x.quadraticCurveTo(xx + 3, H - 30, xx + 1 + R() * 6, H - 40 - R() * 40); x.stroke(); } }
      else if (t === "x" || t === "r" || t === "g" || t === "G") { for (let i = 0; i < 6; i++) { const cx0 = x0 + R() * (x1 - x0), rw = 26 + R() * 40, rh = 16 + R() * 24; x.beginPath(); x.moveTo(cx0 - rw, H); x.lineTo(cx0 - rw * 0.6, H - rh); x.lineTo(cx0 + rw * 0.2, H - rh * 1.2); x.lineTo(cx0 + rw, H); x.fill(); } }
      else { x.lineWidth = 2; for (let i = 0; i < 70; i++) { const xx = x0 + R() * (x1 - x0), hh = 14 + R() * (t === "m" ? 60 : t === "f" ? 34 : 26); x.beginPath(); x.moveTo(xx - 3, H); x.quadraticCurveTo(xx, H - hh * 0.6, xx + (R() - 0.5) * 12, H - hh); x.quadraticCurveTo(xx + 1, H - hh * 0.5, xx + 4, H); x.fill(); } }
    };
    half(info.terrain.a, 0, PW / 2); half(info.terrain.d, PW / 2, PW);
    return { img: c, w: PW };
  }
  function scenery(info) {
    const c = document.createElement("canvas"); c.width = Math.round(W * kScale); c.height = Math.round(H * kScale); const x = c.getContext("2d"); x.scale(kScale, kScale);
    const s = sky(x, info.wx);
    const back = backLayer(info, s);
    if (!back) {
      groundHalf(x, info.terrain.a, 0, W / 2 + 40, s.night, 11); groundHalf(x, info.terrain.d, W / 2 - 40, W, s.night, 23);
      const mg = x.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0); mg.addColorStop(0, "rgba(0,0,0,0)"); mg.addColorStop(0.5, "rgba(0,0,0,0.18)"); mg.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = mg; x.fillRect(W / 2 - 60, 245, 120, H);
      if (s.fog) { const fg = x.createLinearGradient(0, 150, 0, H); fg.addColorStop(0, "rgba(220,226,222,0.15)"); fg.addColorStop(0.6, "rgba(220,226,222,0.5)"); fg.addColorStop(1, "rgba(220,226,222,0.2)"); x.fillStyle = fg; x.fillRect(0, 0, W, H); }
    }
    // 5.4.2: bake combined vignette + 5.2 antique-gold corner brackets ONCE (eliminates per-frame full-screen radial gradient)
    const v = document.createElement("canvas"); v.width = c.width; v.height = c.height; const vx = v.getContext("2d"); vx.scale(kScale, kScale);
    const vg = vx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.64); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)"); vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
    const vg2 = vx.createRadialGradient(W * 0.5, H * 0.45, W * 0.28, W * 0.5, H * 0.5, W * 0.72); vg2.addColorStop(0, "rgba(0,0,0,0)"); vg2.addColorStop(1, "rgba(2,8,5,0.42)"); vx.fillStyle = vg2; vx.fillRect(0, 0, W, H);
    vx.strokeStyle = "rgba(240,212,142,0.72)"; vx.lineWidth = 2;
    const cm = 8, cL = 24;
    for (const [cx0, cy0, sx0, sy0] of [[cm, cm, 1, 1], [W - cm, cm, -1, 1]]) {
      vx.beginPath(); vx.moveTo(cx0, cy0 + sy0 * cL); vx.lineTo(cx0, cy0); vx.lineTo(cx0 + sx0 * cL, cy0); vx.stroke();
      vx.fillStyle = "#f3dc9a"; vx.beginPath(); vx.arc(cx0 + sx0 * 5, cy0 + sy0 * 5, 2.2, 0, 7); vx.fill();
    }
    return { img: c, back, front: frontLayer(info, s), vig: v, rain: s.rain, night: s.night, fog: s.fog, painted: !!back };
  }
  const SCENE_CACHE = new Map();
  function getScenery(info) {
    const wx = info.wx, wxK = wx ? ((wx.night ? "n" : "d") + (wx.w || "")) : "d";
    const pReady = !!(bgImg(info.terrain.a) && bgImg(info.terrain.d));
    const key = [LCB ? "lc" : "ot", info.terrain.a, info.terrain.d, wxK, W, Math.round(kScale * 100), pReady ? 1 : 0].join("|");
    if (SCENE_CACHE.has(key)) return SCENE_CACHE.get(key);
    const sc = scenery(info);
    if (SCENE_CACHE.size >= 6) SCENE_CACHE.delete(SCENE_CACHE.keys().next().value);
    SCENE_CACHE.set(key, sc);
    return sc;
  }
  // 5.4.2: cached 64x64 soft radial glow sprites + pre-baked unit ground shadow (zero per-frame createRadialGradient!)
  const GLOW_CACHE = Object.create(null);
  function glowSprite(rgb) {
    let sp = GLOW_CACHE[rgb];
    if (sp) return sp;
    sp = document.createElement("canvas"); sp.width = 64; sp.height = 64;
    const gx = sp.getContext("2d"), g = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + rgb + ",1)"); g.addColorStop(0.42, "rgba(" + rgb + ",0.5)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    gx.fillStyle = g; gx.fillRect(0, 0, 64, 64);
    return (GLOW_CACHE[rgb] = sp);
  }
  let SHADOW_SP = null;
  function shadowSprite() {
    if (SHADOW_SP) return SHADOW_SP;
    const sp = document.createElement("canvas"); sp.width = 210; sp.height = 56;
    const gx = sp.getContext("2d"), cx0 = 90, cy0 = 26;
    const sh = gx.createRadialGradient(cx0 + 14, cy0 + 5, 6, cx0 + 14, cy0 + 5, 84);
    sh.addColorStop(0, "rgba(2,6,4,0.82)"); sh.addColorStop(0.55, "rgba(2,6,4,0.38)"); sh.addColorStop(1, "rgba(2,6,4,0)");
    gx.fillStyle = sh; gx.beginPath(); gx.ellipse(cx0 + 14, cy0 + 5, 84, 16, 0.04, 0, 7); gx.fill();
    const ao = gx.createRadialGradient(cx0, cy0, 2, cx0, cy0, 44);
    ao.addColorStop(0, "rgba(0,0,0,0.88)"); ao.addColorStop(0.65, "rgba(0,0,0,0.42)"); ao.addColorStop(1, "rgba(0,0,0,0)");
    gx.fillStyle = ao; gx.beginPath(); gx.ellipse(cx0, cy0, 44, 9, 0, 0, 7); gx.fill();
    return (SHADOW_SP = sp);
  }
  // ---------------- HUD plates ----------------
  const TEAMC = { p: ["#f0d48e", "#2f6c47", "#d2ac5c", "#163a26"], e: ["#e6d4ff", "#6b38b5", "#c084fc", "#2e1065"], n: ["#e8e0cc", "#4a4a40", "#b0a68e", "#22231e"], q: ["#d6ecff", "#2364cc", "#70bfff", "#0a2150"], f: ["#fff1be", "#c88a1e", "#f3cf68", "#3d2606"] }; // 7.6: 4 distinct zero-red seat colors
  // a little Celtic triquetra-ish knot for the plate corners
  function knot(c, x, y, r, col) { c.save(); c.strokeStyle = col; c.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.55, a + 2.2, a + 2.2 + 3.3); c.stroke(); } c.beginPath(); c.arc(x, y, r * 0.95, 0, 7); c.stroke(); c.restore(); }
  function bakePlate(w, U, flip) {
    const T = (U.seat && TEAMC[U.seat]) || TEAMC[U.team] || TEAMC.n, ph = W < 700, h = ph ? 82 : 72, pad = 4;
    const cvp = document.createElement("canvas"); cvp.width = Math.round((w + pad * 2) * kScale); cvp.height = Math.round((h + pad * 2) * kScale);
    const c = cvp.getContext("2d"); c.scale(kScale, kScale); c.translate(pad, pad);
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "rgba(16,34,24,0.94)"); bg.addColorStop(1, "rgba(6,14,10,0.94)");
    c.fillStyle = bg; rr(c, 0, 0, w, h, 8); c.fill();
    const tw = c.createLinearGradient(flip ? w : 0, 0, flip ? w - 90 : 90, 0); tw.addColorStop(0, T[1] + "aa"); tw.addColorStop(1, T[1] + "00"); c.fillStyle = tw; rr(c, 0, 0, w, h, 8); c.fill();
    const gb = c.createLinearGradient(0, 0, w, h); gb.addColorStop(0, "#f3dc9a"); gb.addColorStop(0.5, "#b88a3e"); gb.addColorStop(1, "#f0d48e");
    c.strokeStyle = gb; c.lineWidth = 2.2; rr(c, 0, 0, w, h, 8); c.stroke();
    c.strokeStyle = "rgba(240,212,142,0.35)"; c.lineWidth = 1; rr(c, 4, 4, w - 8, h - 8, 6); c.stroke();
    knot(c, flip ? 12 : w - 12, 12, 6, "rgba(240,212,142,0.7)");
    c.textAlign = flip ? "right" : "left"; c.textBaseline = "alphabetic";
    const tx = flip ? w - 16 : 16, pf = ph ? 1.3 : 1.05;
    c.font = `700 ${Math.round(19 * pf)}px Cinzel, Georgia, serif`;
    c.fillStyle = "rgba(0,0,0,0.78)"; fitText(c, U.name, tx + 1, (ph ? 29 : 26) + 1.5, w - 40);
    c.fillStyle = T[0]; fitText(c, U.name, tx, ph ? 29 : 26, w - 40);
    c.font = `600 ${Math.round(14 * pf)}px 'Cormorant Garamond', Georgia, serif`;
    c.fillStyle = "rgba(0,0,0,0.72)"; fitText(c, U.sub || "", tx + 1, (ph ? 51 : 45) + 1, w - 34);
    c.fillStyle = U.goldSub ? "#f0d48e" : "rgba(240,232,210,0.92)"; fitText(c, U.sub || "", tx, ph ? 51 : 45, w - 34);
    const nw = ph ? 70 : 64, bx = flip ? 14 + nw : 14, bw = w - 28 - nw, by = h - (ph ? 22 : 19), bh = ph ? 11 : 10;
    c.fillStyle = "rgba(0,0,0,0.65)"; rr(c, bx, by, bw, bh, 4); c.fill(); c.strokeStyle = "rgba(240,212,142,0.45)"; c.lineWidth = 1; rr(c, bx, by, bw, bh, 4); c.stroke();
    return { img: cvp, w: w + pad * 2, h: h + pad * 2, pad, ph, h0: h, bx, bw, by, bh, pf };
  }
  function plate(c, x, w, U, hp, flip, cache) {
    const y = H - cache.h0 - 8;
    c.drawImage(cache.img, x - cache.pad, y - cache.pad, cache.w, cache.h);
    const bx = x + cache.bx, by = y + cache.by, bw = cache.bw, bh = cache.bh;
    const f = clamp(hp.now / U.mhp, 0, 1), tr = clamp(hp.trail / U.mhp, 0, 1);
    if (tr > 0) { c.fillStyle = "rgba(255,244,207,0.6)"; c.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * tr), bh - 2); }
    if (f > 0) { c.fillStyle = f < 0.34 ? "#e6be6a" : "#5bb876"; c.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * f), bh - 2); }
    c.textAlign = flip ? "left" : "right"; c.textBaseline = "alphabetic"; c.fillStyle = "#f3ecd8";
    c.font = `700 ${Math.round(15 * cache.pf)}px Cinzel, Georgia, serif`;
    c.fillText(`${Math.max(0, Math.round(hp.now))}/${U.mhp}`, flip ? x + 14 : x + w - 12, by + bh);
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fitText(c, s, x, y, w) { let fs = parseFloat(c.font.match(/(\d+(\.\d+)?)px/)[1]); const base = c.font; while (c.measureText(s).width > w && fs > 10) { fs -= 1; c.font = base.replace(/\d+(\.\d+)?px/, fs + "px"); } c.fillText(s, x, y); c.font = base; }
  // ---------------- figures ----------------
  // 5.4.2: pre-bake battle-resolution normal + hit-flash unit sprites ONCE per battle (bakes 16-strip turnDraw once!)
  function bakeUnit(U, flip, turn) {
    const k = U.big ? 3.65 : 3.4;
    const mk = (variant) => {
      const s = U.art(variant); if (!s) return null;
      const im = s.img || s;
      const dw = s.dw * k, dh = s.dh * k, ox = s.ox * k, oy = s.oy * k;
      const pad = 20, cw = Math.ceil(dw + pad * 2), ch = Math.ceil(dh + pad * 2);
      const cvu = document.createElement("canvas");
      cvu.width = Math.max(2, Math.round(cw * kScale)); cvu.height = Math.max(2, Math.round(ch * kScale));
      const ux = cvu.getContext("2d"); ux.scale(kScale, kScale);
      ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = "high";
      ux.translate(ox + pad, oy + pad);
      if (flip) ux.scale(-1, 1);
      if (turn && window.OnyxFigs && OnyxFigs.turnDraw) OnyxFigs.turnDraw(ux, im, 0, 0, im.width, im.height, -ox, -oy, dw, dh, turn, 1.15);
      else ux.drawImage(im, -ox, -oy, dw, dh);
      return { img: cvu, x0: -(ox + pad), y0: -(oy + pad), w: cw, h: ch };
    };
    return { norm: mk(null), white: mk("white") };
  }
  function drawUnit(c, U, x, y, o) {
    const al = o.alpha == null ? 1 : o.alpha;
    if (!o.noShadow) {
      const sp = shadowSprite(), scx = o.sx || 1;
      c.save(); c.globalAlpha = al * 0.92;
      c.drawImage(sp, x - 90 * scx, GY - 20, 210 * scx, 56);
      c.restore();
    }
    const bk = o.baked && (o.white ? (o.baked.white || o.baked.norm) : o.baked.norm);
    if (bk) {
      c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.globalAlpha = al;
      if (o.sx || o.sy) c.scale(o.sx || 1, o.sy || 1);
      c.drawImage(bk.img, bk.x0, bk.y0, bk.w, bk.h);
      c.restore();
      return;
    }
    const s = U.art(o.white ? "white" : null); if (!s) return;
    const k = U.big ? 3.65 : 3.4;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.globalAlpha = al;
    if (o.flip) c.scale(-1, 1);
    if (o.sx || o.sy) c.scale(o.sx || 1, o.sy || 1);
    const im = s.img || s;
    c.drawImage(im, -s.ox * k, -s.oy * k, s.dw * k, s.dh * k);
    c.restore();
  }
  function projectile(c, kind, x, y, ang, side) {
    c.save(); c.translate(x, y); c.rotate(ang);
    if (kind === "arrow") { c.strokeStyle = "#5a4028"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-20, 0); c.lineTo(11, 0); c.stroke(); c.fillStyle = "#d9dde0"; c.beginPath(); c.moveTo(16, 0); c.lineTo(9, -4); c.lineTo(9, 4); c.fill(); c.fillStyle = "#e8e0cc"; c.fillRect(-22, -3.5, 7, 2.4); c.fillRect(-22, 1.1, 7, 2.4); }
    else if (kind === "bolt") { c.strokeStyle = "#6a4a2a"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-28, 0); c.lineTo(15, 0); c.stroke(); c.fillStyle = "#cfd4d6"; c.beginPath(); c.moveTo(22, 0); c.lineTo(13, -5.5); c.lineTo(13, 5.5); c.fill(); }
    else if (kind === "axe") { c.rotate(x / 9); c.strokeStyle = "#5a3c22"; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 0); c.lineTo(10, 0); c.stroke(); c.fillStyle = "#a9a39a"; c.beginPath(); c.moveTo(6, -2); c.quadraticCurveTo(15, -10, 16, 1); c.quadraticCurveTo(13, 7, 6, 3); c.fill(); }
    else if (kind === "acid") { glowC(c, 0, 0, 22, "140,230,100", 0.7); c.fillStyle = "#9be86a"; c.beginPath(); c.ellipse(0, 0, 9, 6.5, 0, 0, 7); c.fill(); c.fillStyle = "#d8ffb8"; c.beginPath(); c.arc(-2.5, -2, 2.2, 0, 7); c.fill(); c.fillStyle = "#7fd450"; c.beginPath(); c.arc(-11, 2, 2.6, 0, 7); c.arc(-17, -1, 1.8, 0, 7); c.fill(); }
    else if (kind === "charge") { c.rotate(x / 14); c.fillStyle = "#6b4a2c"; c.fillRect(-9, -4, 18, 8); c.fillStyle = "#3c2a18"; c.fillRect(-9, -4, 3, 8); c.fillRect(6, -4, 3, 8); c.strokeStyle = "#cdb48a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(9, 0); c.quadraticCurveTo(14, -6, 17, -4); c.stroke(); glowC(c, 17, -4, 12, "255,226,140", 0.95); }
    else if (kind === "stone") { c.fillStyle = "#8a8680"; c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fill(); }
    else if (kind === "boulder") { c.rotate(x / 30); const g = c.createRadialGradient(-5, -5, 2, 0, 0, 15); g.addColorStop(0, "#b8b2a8"); g.addColorStop(1, "#4d4a44"); c.fillStyle = g; c.beginPath(); c.moveTo(14, 0); for (let i = 1; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 12 + ((i * 7) % 4); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
    else if (kind === "skull") { glowC(c, 0, 0, 26, "195,155,255", 0.6); c.fillStyle = "#ddd5bf"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.fillStyle = "#2a2234"; c.beginPath(); c.arc(-3, -1, 2, 0, 7); c.arc(3, -1, 2, 0, 7); c.fill(); }
    c.restore();
  }
  function glowC(c, x, y, r, rgb, a) { if (r <= 0 || a <= 0.005) return; const pa = c.globalAlpha; c.globalAlpha = pa * clamp(a, 0, 1); c.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2); c.globalAlpha = pa; }
  // a tapered crescent slash in warm gold: a short sweep that trails the blade, never a full ring
  // 4.3: a distinct strike for every damage type (no red anywhere: gold, amber, ivory, frost, lilac, emerald and green ichor)
  function zig(c, x0, y0, x1, y1, R, n, j) { c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < n; i++) { const f = i / n; c.lineTo(x0 + (x1 - x0) * f + (R() - 0.5) * j, y0 + (y1 - y0) * f + (R() - 0.5) * j * 0.4); } c.lineTo(x1, y1); }
  function dtFx(c, dt, e, x, y, gy, P, lite) { // e = ms since impact
    if (!dt || e < 0) return;
    const k = e / 420, a = Math.max(0, 1 - k);
    c.save();
    if (dt !== "blunt" && dt !== "holy" && dt !== "light") { c.translate(x, y); c.scale(1.7, 1.7); c.translate(-x, -y); } // 4.3: big enough to read on a phone
    if (dt === "slash" && k < 1) { for (let i = 0; i < 2; i++) { c.strokeStyle = "rgba(40,28,8," + (0.45 * a) + ")"; c.lineWidth = 8 - i * 2; c.beginPath(); c.moveTo(x - 60 + i * 14, y - 50 + i * 10); c.quadraticCurveTo(x, y - 4, x + 46 - i * 8, y + 40); c.stroke(); } c.globalCompositeOperation = "lighter"; for (let i = 0; i < 2; i++) { c.strokeStyle = "rgba(255,240,200," + (0.85 * a) + ")"; c.lineWidth = 3 - i; c.beginPath(); c.moveTo(x - 60 + i * 14, y - 50 + i * 10); c.quadraticCurveTo(x, y - 4, x + 46 - i * 8, y + 40); c.stroke(); } }
    else if (dt === "pierce" && k < 1) { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 9; i++) { const ang = (i - 4) * 0.16, L = 24 + 60 * Math.min(1, k * 2.2); c.strokeStyle = "rgba(244,236,214," + (0.85 * a) + ")"; c.lineWidth = i === 4 ? 3 : 1.4; c.beginPath(); c.moveTo(x + Math.cos(ang) * 6, y + Math.sin(ang) * 6); c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke(); } c.globalCompositeOperation = "source-over"; c.fillStyle = "rgba(255,250,232," + a + ")"; c.strokeStyle = "rgba(60,44,14," + (0.6 * a) + ")"; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283, rr = i % 2 ? 5 : 16; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.closePath(); c.fill(); c.stroke(); glowC(c, x, y, 20 + 20 * k, "255,246,220", 0.8 * a); }
    else if (dt === "blunt" && e < 600) { const q = e / 600, b2 = 1 - q; c.strokeStyle = "rgba(255,232,170," + (0.8 * b2) + ")"; c.lineWidth = 5 * b2 + 1; c.beginPath(); c.ellipse(x + 10, gy, 30 + 150 * q, (30 + 150 * q) * 0.22, 0, 0, 7); c.stroke(); c.strokeStyle = "rgba(240,224,190," + (0.5 * b2) + ")"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 18 + 90 * q, 0, 7); c.stroke(); }
    else if (dt === "fire" && e < 900) { c.globalCompositeOperation = "lighter"; const spF = glowSprite("255,204,104"); for (const f of P) { const fe = e - f.d; if (fe < 0 || fe > f.l) continue; const q = fe / f.l, fx = x + f.x + Math.sin(fe / 60 + f.x) * 5, fy = y + f.y - q * f.v; const r = f.r * (1 - q * 0.6); c.globalAlpha = 0.9 * (1 - q); c.drawImage(spF, fx - r, fy - r, r * 2, r * 2); } c.globalAlpha = 1; }
    else if (dt === "frost" && e < 800) { const q = Math.min(1, e / 260), b2 = 1 - Math.max(0, (e - 400) / 400); for (const f of P) { c.save(); c.translate(x + f.x * q, y + f.y * q); c.rotate(f.a); c.fillStyle = "rgba(214,240,255," + (0.85 * b2) + ")"; c.strokeStyle = "rgba(120,170,210," + (0.9 * b2) + ")"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -f.r * 1.8); c.lineTo(f.r * 0.5, 0); c.lineTo(0, f.r * 1.8); c.lineTo(-f.r * 0.5, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); } glowC(c, x, y, 50 * q, "190,230,255", 0.5 * b2); }
    else if (dt === "light" && e < 520) { c.globalCompositeOperation = "lighter"; const R = rng(((e / 70) | 0) + 3), b2 = 1 - e / 520; for (let i = 0; i < (lite ? 1 : 2); i++) { c.strokeStyle = "rgba(222,206,255," + (0.95 * b2) + ")"; c.lineWidth = 3.2 - i; zig(c, x - 30 + i * 30, 0, x, y, R, 9, 46); c.stroke(); c.strokeStyle = "rgba(255,255,250," + b2 + ")"; c.lineWidth = 1.2; c.stroke(); } glowC(c, x, y, 70, "210,196,255", 0.6 * b2); }
    else if (dt === "holy" && e < 800) { const b2 = 1 - e / 800, w = 34 + 20 * Math.min(1, e / 200); c.globalCompositeOperation = "lighter"; const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, "rgba(255,236,170,0)"); g.addColorStop(0.5, "rgba(255,244,200," + (0.6 * b2) + ")"); g.addColorStop(1, "rgba(255,236,170,0)"); c.fillStyle = g; c.fillRect(x - w, 0, w * 2, gy + 6); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + e / 400; c.strokeStyle = "rgba(255,232,150," + (0.6 * b2) + ")"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(an) * 20, y + Math.sin(an) * 20); c.lineTo(x + Math.cos(an) * 64, y + Math.sin(an) * 64); c.stroke(); } }
    else if (dt === "shadow" && e < 900) { const b2 = 1 - e / 900, spS = glowSprite("120,80,170"); c.globalAlpha = 0.7 * b2; for (const f of P) { const q = Math.min(1, e / 500), fx = x + f.x * (1 - q), fy = y + f.y * (1 - q), rr2 = f.r * 2; c.drawImage(spS, fx - rr2, fy - rr2, rr2 * 2, rr2 * 2); } c.globalAlpha = 1; glowC(c, x, y, 40, "176,140,230", 0.5 * b2); }
    else if (dt === "acid" && e < 800) { const b2 = 1 - e / 800; for (const f of P) { const q = e / 800, fx = x + f.x * Math.min(1, e / 200), fy = y + f.y * Math.min(1, e / 200) + q * q * 60; c.fillStyle = "rgba(150,236,110," + (0.85 * b2) + ")"; c.beginPath(); c.arc(fx, fy, f.r * 0.6, 0, 7); c.fill(); } c.fillStyle = "rgba(120,200,80," + (0.45 * b2) + ")"; c.beginPath(); c.ellipse(x + 10, gy, 60, 12, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function mkDtP(dt, n) { const R = rng(dt.length * 97 + 11); return Array.from({ length: n }, () => ({ x: (R() - 0.5) * 70, y: (R() - 0.5) * (dt === "fire" ? 30 : 80), r: 7 + R() * (dt === "fire" ? 18 : 6), v: 60 + R() * 110, l: 360 + R() * 420, d: R() * 260, a: R() * 6.28 })); }
  function slash(c, x, y, r, a0, a1, k, wgt) {
    const a = a0 + (a1 - a0) * Math.min(1, k * 2.2), fade = 1 - seg(k, 0.3, 1), tail = Math.max(a0, a - 1.15);
    if (fade <= 0 || a - tail < 0.05) return;
    const w = (wgt || 6) * 1.3, N = 18;
    const band = (wk, col) => {
      c.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, an = tail + (a - tail) * u, rr2 = r + w * wk * Math.pow(u, 1.4); c.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2); }
      for (let i = N; i >= 0; i--) { const u = i / N, an = tail + (a - tail) * u; c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
      c.closePath(); c.fillStyle = col; c.fill();
    };
    c.save();
    band(1, `rgba(214,160,62,${0.55 * fade})`);
    band(0.55, `rgba(250,214,130,${0.8 * fade})`);
    band(0.22, `rgba(255,240,200,${0.75 * fade})`);
    c.restore();
  }
  // deterministic particles: sparks, dust, embers
  function burst(c, list, t, col, grav, add) {
    c.save(); if (add) c.globalCompositeOperation = "lighter";
    for (const p of list) { const tt = (t - p.t0) / p.life; if (tt < 0 || tt > 1) continue; const px = p.x + p.vx * tt * p.life / 16, py = p.y + p.vy * tt * p.life / 16 + grav * tt * tt * 60; const a = (1 - tt) * p.a;
      if (p.streak) { c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = p.r; c.lineCap = "round"; c.beginPath(); c.moveTo(px, py); c.lineTo(px - p.vx * 1.6, py - p.vy * 1.6); c.stroke(); }
      else { const pr = p.r * (p.grow ? 1 + tt * 2.2 : 1); if (pr < 3) { c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); } else { c.globalAlpha = a * 0.75; c.drawImage(glowSprite(col), px - pr, py - pr, pr * 2, pr * 2); c.globalAlpha = 1; } } }
    c.restore();
  }
  function mkBurst(seed, n, x, y, t0, o) { const R = rng(seed); return Array.from({ length: n }, () => { const a = (o.a0 || 0) + R() * (o.spread || Math.PI * 2), v = (o.v || 6) * (0.4 + R()); return { x: x + (R() - 0.5) * (o.jx || 0), y: y + (R() - 0.5) * (o.jy || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (o.r || 2) * (0.6 + R() * 0.8), life: (o.life || 420) * (0.6 + R() * 0.6), t0: t0 + R() * (o.stagger || 0), a: o.al || 1, streak: o.streak, grow: o.grow }; }); }
  const eOut = (t) => 1 - Math.pow(1 - t, 3), eIn = (t) => t * t * t, eBack = (t) => { const s2 = 1.7; return 1 + (s2 + 1) * Math.pow(t - 1, 3) + s2 * Math.pow(t - 1, 2); };
  // emerald d20, same painter as the dice card; the spin is seeded so this file never calls Math.random
  function dieSpin(value, k, seed) {
    const D = window.OnyxDice, R = rng(seed || (value * 17 + 91));
    const ax = [0.85 + R() * 0.4, R() - 0.5, 0.25 + R() * 0.3], spins = 4.4 * Math.PI * 2, e = 1 - Math.pow(1 - clamp(k, 0, 1), 2.2);
    return { M: D.mul(D.orientFor(value), D.axisAngle(ax, spins * (1 - e))), bounce: Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 20, e };
  }
  function drawDie(c, x, y, size, M, tint, glow) {
    const D = window.OnyxDice; if (!D) return;
    c.save();
    const pa = c.globalAlpha;
    c.globalAlpha = pa * 0.55; c.drawImage(glowSprite("0,0,0"), x - size, y + size * 0.8, size * 2, size * 0.7);
    if (glow) { c.globalAlpha = pa * 0.48; c.drawImage(glowSprite("240,212,142"), x - size * 1.8, y - size * 1.8, size * 3.6, size * 3.6); }
    c.globalAlpha = pa;
    D.draw(c, M, x, y, size, { dpr: kScale, tint: tint || [24, 118, 74] });
    c.restore();
  }
  function dieCaption(c, x, y, text, fs) {
    c.save(); c.font = `700 ${fs || 16}px Cinzel, Georgia, serif`;
    const tw = c.measureText(text).width + 28, th = (fs || 16) + 12;
    const bx = x - tw / 2, by = y;
    c.fillStyle = "rgba(8,16,12,0.9)"; rr(c, bx, by, tw, th, 6); c.fill();
    c.strokeStyle = "rgba(240,212,142,0.7)"; c.lineWidth = 1; rr(c, bx, by, tw, th, 6); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f0d48e"; c.fillText(text, x, by + th / 2 + 1);
    c.restore();
  }
  // ---------------- the scene ----------------
  // info: { a, d, kind, dmg, crit, killed, motion, terrain:{a,d}, wx, speed, sfx(name) }
  // a/d: { name, sub, team, mhp, hp0, hp1, art(variant) -> sprite, big }
  let GY = 306;
  B.play = function (info) {
    setup();
    return new Promise((resolve) => {
      const spd = Math.max(0.5, info.speed || 1);
      size();
      GY = W < 700 ? 318 : 312;
      const scene = getScenery(info);
      const hit = info.kind === "hit" || info.kind === "crit", crit = info.kind === "crit";
      const M = info.motion || "melee";
      const ranged = ["arrow", "bolt", "throw", "sling", "spell", "siege", "tower", "ballista", "cart", "gun", "acid", "lob"].includes(M); // 4.2: gun, acid, lob
      const hasDice = info.roll >= 1 && window.OnyxDice, delay = hasDice ? 600 : 0;
      const T = { in: 220, dice0: hasDice ? 160 : 0, diceLand: hasDice ? 780 : 0, wind: 480 + delay, imp: (ranged ? (M === "siege" || M === "cart" || M === "lob" ? 1250 : M === "gun" ? 900 : 1080) : (M === "charge" ? 980 : M === "swoop" ? 1000 : 900)) + delay };
      T.drain = T.imp + 80; T.drainEnd = T.imp + 560; T.fall = T.drainEnd + 60; T.end = (info.killed ? T.fall + 520 : T.drainEnd + 330) - (crit ? 120 : 0); T.out = T.end + 200;
      // crit slow motion: the 300 ms around the blow play at half speed (scene time runs on a warped clock)
      const SL0 = T.imp - 160, SL1 = T.imp + 140, SLK = 0.5;
      const warp = (r) => !crit || r <= SL0 ? r : r <= SL0 + (SL1 - SL0) / SLK ? SL0 + (r - SL0) * SLK : r - (SL1 - SL0) * (1 / SLK - 1);
      const AX = W * 0.27, DX = W * 0.73;
      const hpA = { now: info.a.hp0, trail: info.a.hp0 }, hpD = { now: info.d.hp0, trail: info.d.hp0 };
      const fired = {};
      const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };
      const bakedA = bakeUnit(info.a, info.a.face === -1, info.a.face ? 0 : 1);
      const bakedD = bakeUnit(info.d, info.d.face === 1, info.d.face ? 0 : -1);
      const pw0 = W / 2 - 20;
      const MIR = !!info.mirror;
      const plateA = bakePlate(pw0, info.a, MIR);
      const plateD = bakePlate(pw0, info.d, !MIR);
      let t0 = 0, done = false, raf = 0;
      clearTimeout(hideT); el.classList.remove("bt-out"); el.hidden = false; B.active = true; document.body.classList.add("bt-on");
      /* MIR bound above */
      const finish = () => {
        if (done) return; done = true; cancelAnimationFrame(raf); B.active = false; skipFn = null;
        if (info.hold) { resolve(); return; } // a counterattack follows in the same scene
        el.classList.add("bt-out"); hideT = setTimeout(() => { el.hidden = true; el.classList.remove("bt-out"); document.body.classList.remove("bt-on"); }, 140);
        resolve();
      };
      B.phase = hasDice ? "rolling" : "action"; B.roll = info.roll || 0; B.need = info.need || 0;
      const unwarp = (tt) => !crit || tt <= SL0 ? tt : tt <= SL1 ? SL0 + (tt - SL0) / SLK : tt + (SL1 - SL0) * (1 / SLK - 1);
      let skipped = false;
      skipFn = () => {
        if (skipped || !hasDice) { finish(); return; }
        skipped = true;
        const now = performance.now();
        t0 = now - unwarp(Math.max(T.drainEnd, T.imp + 200)) / spd;
        B.phase = "result";
        setTimeout(finish, 380);
      };
      const rain = scene.rain ? Array.from({ length: 90 }, (_, i) => { const R = rng(i + 5); return [R() * W, R() * H, 8 + R() * 8, 0.5 + R() * 0.5]; }) : null;
      const motes = Array.from({ length: scene.night ? 14 : 18 }, (_, i) => { const R = rng(i * 7 + 3); return [R() * W, 150 + R() * 200, 0.6 + R() * 1.4, R() * 6.28]; });
      const mist = scene.fog || scene.night ? Array.from({ length: 6 }, (_, i) => { const R = rng(i * 13 + 1); return [R() * W, 200 + R() * 130, 120 + R() * 140, R()]; }) : null;
      const hx0 = DX - 30, hy0 = GY - 100;
      const sparks = hit ? mkBurst(17, crit ? 54 : 34, hx0, hy0, T.imp, { v: crit ? 13 : 9.5, r: 2.8, life: 540, streak: true, a0: -Math.PI * 1.15, spread: Math.PI * 1.65 }) : [];
      const chargeP = mkBurst(19, 14, AX + 18, GY - 92, T.wind - 220, { v: 3.4, r: 2.6, life: 260, a0: -Math.PI * 0.9, spread: Math.PI * 0.8, jx: 40, jy: 50, stagger: 90 });
      const ichorHit = hit && info.d.ichor ? mkBurst(23, crit ? 38 : 24, hx0 + 10, hy0, T.imp, { v: crit ? 9 : 6.5, r: 3.6, life: 680, a0: -Math.PI * 1.1, spread: Math.PI * 1.5, jx: 18, jy: 22 }) : [];
      const gunSmoke = M === "gun" ? mkBurst(25, 14, AX + 74, GY - 144, T.imp - 110, { v: 3.2, r: 13, life: 620, a0: -Math.PI * 0.5, spread: Math.PI * 0.9, grow: 1.5, al: 0.42 }) : [];
      const dust = mkBurst(29, 10, DX + 10, GY + 2, T.imp + 40, { v: 2.2, r: 9, life: 700, a0: -Math.PI, spread: Math.PI, jx: 60, grow: 1, al: 0.35 });
      const dustA = mkBurst(31, 7, AX - 10, GY + 2, T.wind, { v: 1.6, r: 8, life: 600, a0: -Math.PI, spread: Math.PI, jx: 40, grow: 1, al: 0.3 });
      const embers = M === "spell" ? mkBurst(37, 22, DX - 20, GY - 90, T.imp, { v: 4, r: 2.2, life: 800, a0: -Math.PI, spread: Math.PI * 2, jx: 30, jy: 30, stagger: 120 }) : [];
      const fallDust = info.killed ? mkBurst(43, 12, DX, GY + 4, T.fall + 300, { v: 2.6, r: 10, life: 800, a0: -Math.PI, spread: Math.PI, jx: 80, grow: 1, al: 0.35 }) : [];
      // 4.3: the fallen dissolve upward into gold dust (or green ichor for the dead and the monstrous); damage-type particles
      const JL = window.OnyxJuice && window.OnyxJuice.on && !window.OnyxJuice.on();
      const motesD = info.killed ? mkBurst(47, JL ? 18 : 58, DX, GY - 78, T.fall, { v: 3.4, r: 3.2, life: 1120, a0: -Math.PI * 1.05, spread: Math.PI * 1.15, jx: 68, jy: 84, stagger: 320 }) : [];
      const dtP = hit && info.dt ? mkDtP(info.dt, JL ? 6 : info.dt === "fire" ? 18 : 12) : [];
      const psparks = hit && info.parry ? mkBurst(53, 28, hx0 - 30, hy0 - 6, T.imp, { v: 10, r: 1.8, life: 420, streak: true, a0: -Math.PI * 1.25, spread: Math.PI * 1.5 }) : [];
      const sCol = M === "spell" ? (info.glow || "255,214,140") : M === "acid" ? "150,236,110" : "255,226,150";
      // 4.2: a gunshot (muzzle flash + tracer), green acid that splashes, a lobbed charge that blasts
      const GUN0 = T.imp - 110;
      const acidS = M === "acid" ? mkBurst(61, 22, hx0, hy0, T.imp, { v: 5, r: 3.2, life: 620, a0: -Math.PI * 1.2, spread: Math.PI * 1.6, jx: 10, jy: 10 }) : [];
      const blast = M === "lob" ? mkBurst(67, 30, DX - 10, GY - 60, T.imp, { v: 8, r: 3, life: 700, streak: true, a0: -Math.PI, spread: Math.PI * 1.1 }) : [];
      const smoke = M === "lob" ? mkBurst(71, 12, DX - 10, GY - 40, T.imp + 60, { v: 2.4, r: 16, life: 1000, a0: -Math.PI, spread: Math.PI, jx: 50, grow: 1.6, al: 0.4 }) : [];
      // hit-stop (js/juice.js): a crit or a kill holds the frame for a beat at the moment of impact
      const JU = window.OnyxJuice;
      let stopUntil = 0, stopped = false, lastNow = 0;
      function frame(now) {
        if (done) return;
        if (!t0) { t0 = now; lastNow = now; }
        const rawDt = now - lastNow;
        if (rawDt > 65) t0 += rawDt - 65; // 5.4.2: clamp rare frame hitch so animation never teleports
        if (stopUntil) { if (now < stopUntil) t0 += Math.min(rawDt, 65); else stopUntil = 0; }
        lastNow = now;
        let t = warp((now - t0) * spd);
        if (window.__onyxImpHold != null) { const tl = T.imp + window.__onyxImpHold; if (t >= tl) { t = tl; window.__onyxShotHeld = 1; } } // test hook: hold just after the blow
        if (window.__onyxShotHold && ranged) { const tl = T.imp - window.__onyxShotHold; if (t >= tl) { t = tl; window.__onyxShotHeld = 1; } }
        if (!stopped && t >= T.imp && hit && JU && JU.on()) { stopped = true; stopUntil = now + (crit || info.killed ? 85 : 45); JU.stats.stops++; t = warp((now - t0) * spd); }
        const c = cx; c.setTransform(1, 0, 0, 1, 0, 0);
        // 5.3/5.4.2: dynamic camera zoom-in (1.24x on crit/kill, 1.11x on hit) + snappy directional impact shake (stays alive during hit-stop!)
        let zoom = 1, shx = 0, shy = 0;
        const drift = ease(seg(t, 0, T.out)) - 0.5;
        if (crit || info.killed) { const z = seg(t, T.imp - 260, T.imp - 20) - seg(t, T.imp + 340, T.imp + 820); zoom = 1 + 0.24 * eOut(clamp(z, 0, 1)); }
        else { const z = seg(t, T.in, T.wind) - seg(t, T.imp + 220, T.end); zoom = 1 + 0.11 * ease(clamp(z, 0, 1)); }
        if (hit && ((stopUntil && now < stopUntil) || (t > T.imp && t < T.imp + 360))) {
          const k = (stopUntil && now < stopUntil ? 1 : (1 - Math.max(0, t - T.imp) / 360)) * (JU && !JU.on() ? 0 : (crit || info.killed) ? 20 : 11.5);
          const st = stopUntil && now < stopUntil ? now : t;
          shx = Math.sin(st / 11) * k + k * 0.35; shy = Math.cos(st / 16) * k * 0.72;
        }
        if ((M === "siege" || M === "cart") && t > T.imp && t < T.imp + 320) { shy += Math.sin(t / 14) * 7 * (1 - (t - T.imp) / 320); }
        const fx = crit ? (DX * 0.7 + AX * 0.3) : t < T.imp ? lerpN((DX + AX) / 2, AX + 60, seg(t, T.in, T.wind) * (1 - seg(t, T.wind, T.imp))) : (DX + AX) / 2, fy = GY - 60;
        const cam = (par) => { const ex = kScale * (fx - fx * zoom + shx * par - drift * 26 * par), ey = kScale * (fy - fy * zoom + shy * par); if (MIR) c.setTransform(-kScale * zoom, 0, 0, kScale * zoom, kScale * W - ex, ey); else c.setTransform(kScale * zoom, 0, 0, kScale * zoom, ex, ey); };
        const unflip = (x0) => { if (MIR) { c.translate(x0, 0); c.scale(-1, 1); c.translate(-x0, 0); } };
        // far layer
        cam(0.35);
        if (scene.back) c.drawImage(scene.back.img, -(scene.back.w - W) / 2, 0, scene.back.w, H); else c.drawImage(scene.img, 0, 0, W, H);
        // mist banks drift through the far layer
        if (mist) { const spM = glowSprite("214,222,218"), ma = scene.fog ? 0.34 : 0.1; c.save(); c.globalAlpha = ma; for (const m of mist) { const xx = ((m[0] + now * 0.012 * (0.5 + m[3])) % (W + 300)) - 150; c.drawImage(spM, xx - m[2], m[1] - m[2] * 0.32, m[2] * 2, m[2] * 0.64); } c.restore(); }
        // pieces layer
        cam(1);
        // attacker motion: wind-up, an eased lunge with squash and stretch, settle back
        let ax = AX, ay = GY, arot = 0, asx = 1, asy = 1;
        const bobA = Math.sin(now / 360) * 3.4, bobD = Math.sin(now / 410 + 1.4) * 3.2;
        const brA = 1 + Math.sin(now / 360) * 0.018, brD = 1 + Math.sin(now / 410 + 1.4) * 0.016;
        const w = seg(t, T.wind - 220, T.wind), go = seg(t, T.wind, T.imp), back = seg(t, T.imp + 140, T.imp + 520);
        const lunge = (dist) => -18 * eOut(w) * (1 - go) + dist * eIn(go) * (1 - eBack(back) * 0.999);
        // 7.1: snappy anticipation crouch in the last beat of the wind-up, then an elastic stretch through the dash
        const FX71 = !window.__onyxNoAnim && !(JU && JU.on && !JU.on());
        const crouch = FX71 && (!ranged || M === "swoop") ? Math.sin(seg(t, T.wind - 110, T.wind) * Math.PI) * (go > 0 ? 0 : 1) : 0;
        if (M === "melee") { ax = AX + lunge(DX - AX - 125); }
        else if (M === "charge") { ax = AX + lunge(DX - AX - 105); ay = GY - Math.abs(Math.sin(go * Math.PI * 4)) * 7 * (1 - back); }
        else if (M === "swoop") { const k = eIn(go) * (1 - eBack(back) * 0.999); ax = AX + (DX - AX - 115) * k; ay = GY - Math.sin(clamp(go, 0, 1) * Math.PI) * 110 * (1 - back) - 22 * w * (1 - go); }
        else { ax = AX - 10 * eOut(w) * (1 - seg(t, T.wind + 60, T.wind + 220)); }
        if (!ranged || M === "swoop") { // stretch while lunging, squash on the hit, then relax
          if (go > 0 && go < 1) { const st = FX71 ? Math.sin(go * Math.PI) : 0; asx = 1 + 0.1 * go + 0.09 * st; asy = 1 - 0.06 * go - 0.05 * st; }
          else if (t >= T.imp && t < T.imp + 200) { const k = 1 - (t - T.imp) / 200; asx = 1 - 0.07 * k; asy = 1 + 0.05 * k; }
          else if (w > 0 && go === 0) { asx = 1 - 0.05 * w - 0.07 * crouch; asy = 1 + 0.04 * w + 0.05 * crouch; }
        } else if (w > 0 && t < T.wind + 200) { const k = Math.sin(seg(t, T.wind - 220, T.wind + 200) * Math.PI); asx = 1 - 0.05 * k; asy = 1 + 0.04 * k; }
        if (info.kind === "fumble" && t > T.imp - 80) arot = -0.25 * Math.sin(seg(t, T.imp - 80, T.imp + 400) * Math.PI);
        // defender reaction: a flinch on a hit, a side-step on a miss
        let dx = DX, dy = GY, drot = 0, dal = 1, white = false, dsx = 1, dsy = 1;
        if (hit && t >= T.imp && t < T.imp + 70) white = true;
        if (hit) { const k = seg(t, T.imp, T.imp + 380); dx += (crit || info.killed ? 42 : 26) * Math.sin(k * Math.PI) * (1 - k * 0.25);
        if (FX71 && hit && t >= T.imp) { const rk = seg(t, T.imp, T.imp + 150); dx += (crit || info.killed ? 16 : 9) * (1 - rk) * (rk > 0 ? 1 : 0); } // 7.1: crisp knockback recoil
        drot += (crit ? 0.16 : 0.09) * Math.sin(k * Math.PI); if (k > 0 && k < 0.55) { dsx = 1 - 0.12 * Math.sin(k * 1.8 * Math.PI); dsy = 1 + 0.08 * Math.sin(k * 1.8 * Math.PI); } }
        if (!hit) dx += 44 * Math.sin(seg(t, T.imp - 120, T.imp + 320) * Math.PI);
        if (info.killed && t > T.fall) { const k = seg(t, T.fall, T.fall + 480); drot = 0.5 * ease(k); dy += 18 * ease(k); dal = 1 - ease(k); }
        // sound cues
        if (hasDice && t >= T.dice0) once("dice", () => info.sfx && info.sfx("dice"));
        if (hasDice && t >= T.diceLand) once("dland", () => info.sfx && info.sfx("land"));
        if (M === "gun" && t >= GUN0) once("bang", () => info.sfx && info.sfx("gun"));
        if (t >= T.wind) once("launch", () => info.sfx && M !== "gun" && info.sfx(M === "spell" ? "spell" : M === "acid" ? "acid" : M === "lob" ? "swing" : ["arrow", "bolt", "tower", "ballista", "sling", "throw"].includes(M) ? "arrow" : "swing"));
        if (M === "lob" && t >= T.imp) once("blast", () => info.sfx && info.sfx("boom"));
        if (t >= T.imp) once("impact", () => { if (!info.sfx) return; if (hit && info.parry) { info.sfx("parry"); return; } info.sfx(hit ? (M === "siege" || M === "cart" ? "boom" : crit ? "crit" : "hit") : "miss"); });
        if (info.killed && t >= T.fall) once("fall", () => info.sfx && info.sfx("land"));
        // 5.3: dramatic dark backdrop dim during crit/kill impact so blazing gold & elemental VFX pop off the screen
        if (hit && (crit || info.killed) && t >= T.imp - 40 && t < T.imp + 420) {
          const dk = t < T.imp ? seg(t, T.imp - 40, T.imp) : 1 - seg(t, T.imp + 140, T.imp + 420);
          c.save(); c.fillStyle = "rgba(2,8,6," + (0.48 * dk) + ")"; c.fillRect(-200, -100, W + 400, H + 200); c.restore();
        }
        // 5.3: wind-up elemental charge aura & rising sparks before launch
        if (t >= T.wind - 220 && t < T.wind + 80) {
          const wk = seg(t, T.wind - 220, T.wind), wa = t < T.wind ? wk : 1 - seg(t, T.wind, T.wind + 80);
          const wCol = info.dt === "frost" ? "130,234,255" : info.dt === "shadow" ? "196,144,255" : info.dt === "acid" ? "150,242,110" : "255,228,142";
          glowC(c, ax + 12, ay - 96, 48 + 54 * wk, wCol, 0.72 * wa);
          burst(c, chargeP, t, wCol, -0.7, true);
        }
        // dust under attacker's feet & defender skid dust
        if (M === "melee" || M === "charge") burst(c, dustA, t, scene.night ? "96,104,108" : "188,172,138", -0.2);
        if (hit) burst(c, dust, t, scene.night ? "96,104,108" : "188,172,138", -0.22);
        // 5.3: 3 fading dash afterimage ghost silhouettes behind lunging melee/charge/swoop attackers
        if ((!ranged || M === "swoop") && go > 0.08 && go < 0.98) {
          const dDist = M === "melee" ? (DX - AX - 125) : M === "charge" ? (DX - AX - 105) : (DX - AX - 115);
          for (let gi = 3; gi >= 1; gi--) {
            const ggo = Math.max(0, go - gi * 0.14);
            const gx = AX + dDist * eIn(ggo);
            const gy = M === "swoop" ? GY - Math.sin(ggo * Math.PI) * 110 : GY;
            drawUnit(c, info.a, gx, gy + bobA, { baked: bakedA, white: true, noShadow: true, alpha: 0.28 - gi * 0.06, sx: asx, sy: asy });
          }
        }
        // 4.0/4.2: both pieces face each other: side-on art is mirrored, front-facing art is turned toward its foe
        drawUnit(c, info.d, dx, dy + bobD * dal, { baked: bakedD, white, rot: drot, alpha: dal, sx: dsx, sy: dsy * brD });
        drawUnit(c, info.a, ax, ay + bobA, { baked: bakedA, rot: arot, sx: asx, sy: asy * brA });
        if (!window.__onyxSceneFace || window.__onyxSceneFace.k !== info) (window.__onyxSceneLog = (window.__onyxSceneLog || []).slice(-5)).push(window.__onyxSceneFace = { k: info, mirror: !!info.mirror, a: { name: info.a.name, face: info.a.face, flip: info.a.face === -1, turn: info.a.face ? 0 : 1 }, d: { name: info.d.name, face: info.d.face, flip: info.d.face === 1, turn: info.d.face ? 0 : -1 } });
        // projectiles with a fading trail, spell orbs with embers
        if (M === "gun" && t >= GUN0 - 40 && t < T.imp + 40) {
          // 5.3: huge blazing amber muzzle cone + smoke plume + fast bright brass tracer + ejecting spinning shell casing
          burst(c, gunSmoke, t, "196,204,196", -0.35);
          const sx = AX + 64, sy = GY - 145, ex = DX - 24, ey = GY - 128;
          const sk = seg(t, GUN0, GUN0 + 380);
          if (sk > 0 && sk < 1) {
            const shx0 = sx - 18 - sk * 42, shy0 = sy - 10 - Math.sin(sk * Math.PI) * 34 + sk * sk * 46;
            c.save(); c.translate(shx0, shy0); c.rotate(sk * 11); c.fillStyle = "#f4d276"; c.fillRect(-4, -1.6, 8, 3.2); c.restore();
          }
          const fk = seg(t, GUN0 - 40, GUN0 + 50);
          if (fk > 0 && fk < 1) { const a = 1 - fk; glowC(c, sx + 6, sy, 46 * (0.5 + fk), "255,236,170", 0.9 * a); c.save(); c.fillStyle = "rgba(255,248,220," + (0.95 * a) + ")"; c.beginPath(); c.moveTo(sx, sy - 5); c.lineTo(sx + 34 * (0.6 + fk), sy); c.lineTo(sx, sy + 5); c.closePath(); c.fill(); c.beginPath(); c.moveTo(sx + 4, sy); c.lineTo(sx + 14, sy - 16 * a); c.lineTo(sx + 10, sy); c.lineTo(sx + 14, sy + 16 * a); c.closePath(); c.fill(); c.restore(); }
          const k = seg(t, GUN0, T.imp);
          if (k > 0 && k < 1) { const bx = sx + (ex - sx) * k, by = sy + (ey - sy) * k, tx = sx + (ex - sx) * Math.max(0, k - 0.35), ty = sy + (ey - sy) * Math.max(0, k - 0.35);
            c.save(); c.lineCap = "round"; const g0 = c.createLinearGradient(tx, ty, bx, by); g0.addColorStop(0, "rgba(92,64,22,0)"); g0.addColorStop(1, "rgba(92,64,22,0.6)"); c.strokeStyle = g0; c.lineWidth = 7; c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx, by); c.stroke(); const g = c.createLinearGradient(tx, ty, bx, by); g.addColorStop(0, "rgba(240,212,142,0)"); g.addColorStop(0.5, "rgba(246,206,110,0.85)"); g.addColorStop(1, "rgba(255,250,230,1)"); c.strokeStyle = g; c.lineWidth = 3.6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx, by); c.stroke(); glowC(c, bx, by, 18, "246,200,96", 0.95); glowC(c, bx, by, 7, "255,252,240", 1); c.restore(); }
        }
        if (ranged && M !== "gun" && t >= T.wind && t < T.imp) {
          const k = seg(t, T.wind, T.imp), sx = AX + 44, sy = GY - 110, ex = DX - 24, ey = GY - 94;
          const arcH = M === "lob" ? 150 : M === "siege" || M === "cart" ? 230 : M === "spell" || M === "bolt" || M === "ballista" ? 20 : M === "acid" ? 70 : 90;
          const P = (kk) => [sx + (ex - sx) * kk, sy + (ey - sy) * kk - Math.sin(kk * Math.PI) * arcH];
          const [px, py] = P(k), vx = ex - sx, vy = (ey - sy) - Math.cos(k * Math.PI) * Math.PI * arcH;
          if (FX71 && ["arrow", "bolt", "tower", "ballista"].includes(M)) { // 7.1: feathered luminous contrail
            c.save(); c.globalCompositeOperation = "lighter";
            for (let i = 1; i <= 5; i++) {
              const kk = Math.max(0, k - i * 0.03); if (kk <= 0) break;
              const [qx, qy] = P(kk), [nx2, ny2] = P(Math.min(1, kk + 0.01)), an = Math.atan2(ny2 - qy, nx2 - qx), f = 1 - i / 6;
              for (const sd of [-1, 1]) {
                const bx = qx - Math.cos(an) * 7, by = qy - Math.sin(an) * 7;
                c.strokeStyle = `rgba(255,240,200,${0.55 * f})`; c.lineWidth = 1.6 * f + 0.3;
                c.beginPath(); c.moveTo(qx, qy); c.lineTo(bx + Math.cos(an + sd * 2.4) * 6 * f, by + Math.sin(an + sd * 2.4) * 6 * f); c.stroke();
              }
            }
            glowC(c, px, py, 14, "255,236,180", 0.45);
            c.restore();
          }
          if (M !== "spell") { c.save(); c.lineCap = "round"; for (let i = 1; i <= 6; i++) { const [qx, qy] = P(Math.max(0, k - i * 0.025)); const [rx, ry] = P(Math.max(0, k - (i - 1) * 0.025)); c.strokeStyle = M === "acid" ? `rgba(150,236,110,${0.45 * (1 - i / 7)})` : `rgba(255,244,214,${0.32 * (1 - i / 7)})`; c.lineWidth = (M === "siege" || M === "cart" ? 8 : 3) * (1 - i / 8); c.beginPath(); c.moveTo(qx, qy); c.lineTo(rx, ry); c.stroke(); } c.restore(); }
          if (M === "spell") { const col = info.glow || "255,214,140"; for (let i = 1; i <= 5; i++) { const [qx, qy] = P(Math.max(0, k - i * 0.04)); glowC(c, qx, qy, 18 - i * 2.5, col, 0.4 * (1 - i / 6)); } glowC(c, px, py, 38, col, 0.85); glowC(c, px, py, 13, "255,250,235", 0.95); }
          else projectile(c, M === "acid" ? "acid" : M === "lob" ? "charge" : M === "siege" ? "boulder" : M === "cart" ? "skull" : M === "throw" ? "axe" : M === "sling" ? "stone" : M === "bolt" || M === "ballista" ? "bolt" : "arrow", px, py, Math.atan2(vy, vx));
        }
        if (M === "spell" && t > T.wind - 280 && t < T.wind + 80) { const k = seg(t, T.wind - 280, T.wind); glowC(c, AX + 30, GY - 122, 34 * k, info.glow || "255,214,140", 0.8); }
        // 7.1: glowing rotating magic circle on the ground beneath the caster before a spell is loosed (flat strokes, no shadowBlur)
        if (FX71 && M === "spell" && t > T.wind - 420 && t < T.imp + 260) {
          const mk = seg(t, T.wind - 420, T.wind - 60), fade = 1 - seg(t, T.imp, T.imp + 260);
          const col = info.glow || "255,214,140", R0 = 62 * (0.35 + 0.65 * eOut(mk)), rot = t / 380;
          c.save(); c.globalCompositeOperation = "lighter"; c.lineWidth = 2;
          c.strokeStyle = `rgba(${col},${0.85 * fade})`; c.beginPath(); c.ellipse(ax, GY + 2, R0, R0 * 0.3, 0, 0, 7); c.stroke();
          c.strokeStyle = `rgba(255,250,232,${0.6 * fade})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(ax, GY + 2, R0 * 0.7, R0 * 0.21, 0, 0, 7); c.stroke();
          c.beginPath();
          for (let i = 0; i < 6; i++) { const an = rot + i / 6 * 6.283; const px2 = ax + Math.cos(an) * R0 * 0.86, py2 = GY + 2 + Math.sin(an) * R0 * 0.26; if (i % 2) c.lineTo(px2, py2); else c.moveTo(px2, py2); }
          c.closePath(); c.strokeStyle = `rgba(${col},${0.75 * fade})`; c.stroke();
          for (let i = 0; i < 8; i++) { const an = -rot * 0.6 + i / 8 * 6.283; c.fillStyle = `rgba(255,244,205,${0.85 * fade * mk})`; c.fillRect(ax + Math.cos(an) * R0 - 1.8, GY + 2 + Math.sin(an) * R0 * 0.3 - 1.8, 3.6, 3.6); }
          c.restore();
        }
        // impact: gold/white flash, a slash arc for blades, sparks, dust, embers for spells
        if (hit && t >= T.imp && t < T.imp + 900) {
          const k = (t - T.imp) / 300;
          if (k < 1) { c.save(); glowC(c, hx0 - 20, hy0, 30 + 70 * k, sCol, 0.5 * (1 - k)); glowC(c, hx0 - 24, hy0, 12 + 18 * k, "255,236,180", 0.5 * (1 - k)); c.restore(); }
          if (M === "melee" || M === "charge" || M === "swoop") { slash(c, DX - 26, GY - 100, 58, -2.3, 0.6, (t - T.imp) / 320, crit ? 9 : 6); if (crit) slash(c, DX - 18, GY - 94, 46, -0.6, 1.4, (t - T.imp - 50) / 320, 6); }
          // 7.1: glowing curved weapon smear sweeping across the target + multi-ray impact starburst (crits) + layered spell burst rings
          if (FX71) {
            const e71 = t - T.imp, foeSide = !!(info.a && info.a.team === "e");
            if ((M === "melee" || M === "charge" || M === "swoop") && e71 < 260) {
              const k71 = e71 / 260, sw = Math.min(1, k71 * 2.6), fd = 1 - seg(k71, 0.35, 1), R1 = crit ? 104 : 82;
              const band = foeSide ? "196,160,236" : "246,206,110";
              c.save(); c.translate(hx0 - 6, hy0 + 4); c.rotate(-0.55); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
              const a0 = -1.35, a1 = a0 + 2.5 * sw;
              c.strokeStyle = `rgba(${band},${0.5 * fd})`; c.lineWidth = (crit ? 26 : 18) * fd + 1; c.beginPath(); c.arc(0, 0, R1, a0, a1); c.stroke();
              c.strokeStyle = `rgba(255,246,214,${0.85 * fd})`; c.lineWidth = (crit ? 10 : 7) * fd + 0.6; c.beginPath(); c.arc(0, 0, R1, a0 + 0.1, a1); c.stroke();
              c.strokeStyle = `rgba(255,255,250,${0.95 * fd})`; c.lineWidth = (crit ? 3.4 : 2.4) * fd + 0.4; c.beginPath(); c.arc(0, 0, R1, a0 + 0.25, a1); c.stroke();
              c.restore();
            }
            if (crit && e71 < 340) {
              const k71 = e71 / 340, fd = 1 - k71, L0 = 18 + 70 * eOut(k71);
              c.save(); c.translate(hx0, hy0); c.rotate(k71 * 0.35); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
              for (let i = 0; i < 12; i++) {
                const an = i / 12 * 6.283, L = L0 * (i % 2 ? 0.6 : 1);
                c.strokeStyle = i % 2 ? `rgba(255,252,236,${0.9 * fd})` : `rgba(246,206,110,${0.9 * fd})`; c.lineWidth = (i % 2 ? 2 : 3.6) * fd + 0.4;
                c.beginPath(); c.moveTo(Math.cos(an) * L * 0.3, Math.sin(an) * L * 0.3); c.lineTo(Math.cos(an) * L, Math.sin(an) * L); c.stroke();
              }
              c.restore();
            }
            if ((M === "spell" || M === "acid" || M === "lob") && e71 < 620) {
              const cols = M === "acid" ? ["150,236,110", "214,255,180", "120,210,90"] : foeSide ? ["196,160,236", "232,220,255", "246,206,110"] : ["127,227,162", "246,206,110", "255,250,232"];
              c.save(); c.globalCompositeOperation = "lighter";
              for (let i = 0; i < 3; i++) {
                const k71 = (e71 - i * 70) / 420; if (k71 < 0 || k71 > 1) continue;
                const rr3 = 14 + (crit ? 120 : 86) * eOut(k71);
                c.strokeStyle = `rgba(${cols[i]},${0.85 * (1 - k71)})`; c.lineWidth = (5 - i) * (1 - k71) + 0.6;
                c.beginPath(); c.ellipse(hx0, hy0 + 6, rr3, rr3 * 0.62, 0, 0, 7); c.stroke();
              }
              c.restore();
            }
          }
          burst(c, sparks, t, "255,226,150", 1.4, true);
          // 5.3: massive sweeping crescent slash smear + double shockwave rings + vivid green ichor spray for zombies (0% red)
          if (ichorHit.length) burst(c, ichorHit, t, "134,244,108", 1.15);
          {
            const rk = (t - T.imp) / 380;
            if (rk >= 0 && rk < 1) {
              const eCol = info.d.ichor ? "140,244,112" : info.dt === "frost" ? "132,236,255" : info.dt === "shadow" ? "198,148,255" : "255,234,158";
              c.save(); c.globalCompositeOperation = "lighter";
              // outer + inner shockwave rings
              c.strokeStyle = "rgba(" + eCol + "," + (0.9 * (1 - rk)) + ")"; c.lineWidth = (crit ? 6.5 : 4.5) * (1 - rk);
              c.beginPath(); c.ellipse(hx0, hy0, 24 + (crit ? 135 : 92) * eOut(rk), 16 + (crit ? 90 : 62) * eOut(rk), -0.15, 0, 7); c.stroke();
              c.strokeStyle = "rgba(255,252,236," + (0.85 * (1 - rk)) + ")"; c.lineWidth = 2.6 * (1 - rk);
              c.beginPath(); c.ellipse(hx0, hy0, 14 + (crit ? 82 : 56) * eOut(rk), 10 + (crit ? 54 : 38) * eOut(rk), 0.15, 0, 7); c.stroke();
              // sweeping multi-layered crescent slash smear on melee/slash/crit strikes
              if (!ranged || crit) {
                const sa = Math.max(0, 1 - rk * 1.45);
                if (sa > 0) {
                  c.translate(hx0 - 8, hy0 - 6); c.rotate(-0.42 + rk * 0.35);
                  c.strokeStyle = "rgba(" + eCol + "," + (0.85 * sa) + ")"; c.lineWidth = (crit ? 22 : 15) * sa; c.lineCap = "round";
                  c.beginPath(); c.arc(0, 0, crit ? 94 : 74, -1.15, 0.95); c.stroke();
                  c.strokeStyle = "rgba(255,254,242," + (0.95 * sa) + ")"; c.lineWidth = (crit ? 9 : 6) * sa;
                  c.beginPath(); c.arc(0, 0, crit ? 94 : 74, -1.0, 0.85); c.stroke();
                }
              }
              c.restore();
            }
          }
          if (psparks.length) { burst(c, psparks, t, "222,236,244", 1.1, true); const k2 = (t - T.imp) / 260; if (k2 < 1) { glowC(c, hx0 - 30, hy0 - 6, 20 + 46 * k2, "214,232,244", 0.6 * (1 - k2)); c.save(); c.strokeStyle = `rgba(236,244,250,${0.9 * (1 - k2)})`; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(hx0 - 58, hy0 - 34); c.lineTo(hx0 - 2, hy0 + 22); c.moveTo(hx0 - 2, hy0 - 34); c.lineTo(hx0 - 58, hy0 + 22); c.stroke(); c.restore(); } }
          if (M === "spell") burst(c, embers, t, info.glow || "255,214,140", -0.6, true);
          if (M === "acid") { burst(c, acidS, t, "150,236,110", 1.2); const k3 = (t - T.imp) / 420; if (k3 < 1) glowC(c, hx0, hy0 + 10, 30 + 50 * k3, "140,230,100", 0.55 * (1 - k3)); }
          if (M === "siege" || M === "cart" || M === "charge") burst(c, dust, t, scene.night ? "90,96,100" : "170,154,124", -0.25);
          dtFx(c, info.dt, t - T.imp, hx0 - 20, hy0, GY, dtP, JL);
        }
        if (M === "lob" && t >= T.imp && t < T.imp + 1100) {
          // the blast goes off whether or not it hits squarely: flash, shock ring, sparks and smoke
          const k = (t - T.imp) / 380;
          if (k < 1) { glowC(c, DX - 10, GY - 60, 60 + 120 * k, "255,214,130", 0.85 * (1 - k)); glowC(c, DX - 10, GY - 60, 24 + 40 * k, "255,250,232", 0.9 * (1 - k)); c.save(); c.strokeStyle = "rgba(255,236,190," + (0.8 * (1 - k)) + ")"; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.ellipse(DX - 10, GY + 4, 30 + 150 * k, (30 + 150 * k) * 0.28, 0, 0, 7); c.stroke(); c.restore(); }
          burst(c, blast, t, "255,220,140", 1.1, true); burst(c, smoke, t, scene.night ? "70,74,78" : "150,140,124", -0.3);
        }
        if (!hit && t >= T.imp && t < T.imp + 500) { const k = (t - T.imp) / 500; c.save(); c.strokeStyle = `rgba(240,232,210,${0.5 * (1 - k)})`; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(DX - 60 - i * 10, GY - 120 + i * 24); c.lineTo(DX - 90 - i * 10 - 40 * k, GY - 120 + i * 24); c.stroke(); } c.restore(); }
        if (info.killed) { burst(c, fallDust, t, scene.night ? "90,96,100" : "170,154,124", -0.2); burst(c, motesD, t, info.d.ichor ? "150,236,110" : "255,222,140", -0.9, true); if (t > T.fall && t < T.fall + 500) glowC(c, DX, GY - 70, 90, info.d.ichor ? "140,230,100" : "255,220,140", 0.35 * Math.sin(seg(t, T.fall, T.fall + 500) * Math.PI)); }
        if (crit && t >= T.imp && t < T.imp + 200) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(255,232,180,${0.2 * (1 - (t - T.imp) / 200)})`; c.fillRect(0, 0, cv.width, cv.height); c.restore(); cam(1); }
        // ambient motes (day pollen, night fireflies) and the near layer
        c.save(); c.globalCompositeOperation = "lighter"; for (const m of motes) { const xx = (m[0] + now * 0.01 * m[2]) % W, yy = m[1] + Math.sin(now / 900 + m[3]) * 10; const a = scene.night ? 0.5 + 0.5 * Math.sin(now / 300 + m[3]) : 0.35; c.fillStyle = scene.night ? `rgba(230,214,120,${a})` : `rgba(255,246,214,${a})`; c.beginPath(); c.arc(xx, yy, scene.night ? 1.8 : m[2], 0, 7); c.fill(); } c.restore();
        cam(1.6);
        if (scene.front) c.drawImage(scene.front.img, -(scene.front.w - W) / 2, 0, scene.front.w, H);
        if (rain) { c.setTransform(kScale, 0, 0, kScale, 0, 0); c.strokeStyle = "rgba(210,222,232,0.42)"; c.lineWidth = 1.1; for (const r of rain) { const yy = (r[1] + now * 0.6 * r[3] + 40) % (H + 40) - 20, xx = ((r[0] - now * 0.15) % W + W) % W; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 4, yy + r[2]); c.stroke(); } }
        c.setTransform(kScale, 0, 0, kScale, 0, 0);
        c.drawImage(scene.vig, 0, 0, W, H);
        // HP drain
        if (hit) { const k = seg(t, T.drain, T.drainEnd); hpD.now = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(clamp(k * 1.6, 0, 1)); hpD.trail = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(k); }
        // damage number / verdict (camera space, follows the defender)
        cam(1);
        if (t >= T.imp) {
          const k = seg(t, T.imp, T.imp + 900), y = GY - 212 - 26 * eOut(k);
          const txt = hit ? String(info.dmg) : info.kind === "fumble" ? "Fumble" : "Miss";
          c.save(); unflip(DX); c.globalAlpha = 1 - seg(t, T.imp + 700, T.imp + 900) * 0.6; c.textAlign = "center"; c.textBaseline = "middle";
          const pop = 1 - seg(t, T.imp, T.imp + 220), fs = hit ? (crit ? 72 : 54) * (1 + 0.65 * pop * pop) : 38;
          c.font = `700 ${fs}px Cinzel, Georgia, serif`; c.lineWidth = 8; c.strokeStyle = "rgba(6,12,8,0.92)"; c.lineJoin = "round"; c.strokeText(txt, DX, y);
          const tg = c.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); if (hit) { tg.addColorStop(0, "#fff6d6"); tg.addColorStop(1, crit ? "#f0c060" : "#e2b866"); } else { tg.addColorStop(0, "#f6efdc"); tg.addColorStop(1, "#cfc4a8"); }
          c.fillStyle = tg; c.fillText(txt, DX, y);
          c.restore();
        }
        if (info.killed && t >= T.fall + 200) { c.save(); unflip(DX); c.globalAlpha = seg(t, T.fall + 200, T.fall + 400); c.textAlign = "center"; c.font = "600 26px Cinzel, Georgia, serif"; c.lineWidth = 5; c.strokeStyle = "rgba(6,10,8,0.85)"; c.strokeText(info.fallText || "Defeated", DX, GY - 250); c.fillStyle = "#f1e7cf"; c.fillText(info.fallText || "Defeated", DX, GY - 250); c.restore(); }
        // plates, the d20 and banners (screen space, no shake)
        c.setTransform(kScale, 0, 0, kScale, 0, 0);
        if (hasDice) {
          if (t < T.diceLand) B.phase = "rolling";
          else if (t < T.wind) B.phase = "landed";
          else if (t < T.imp) B.phase = "action";
          else B.phase = "result";
        } else if (t >= T.imp) B.phase = "result";
        if (hasDice && t >= T.dice0 && t < T.out) {
          const phone = W < 700, k = seg(t, T.dice0, T.diceLand), landed = t >= T.diceLand;
          const spin = dieSpin(info.roll, k, info.roll * 17 + 91);
          const shrink = 1 - 0.32 * ease(seg(t, T.wind - 60, T.wind + 200));
          const size = (phone ? 48 : 42) * shrink, dx0 = W / 2, dy0 = phone ? 84 : 100, dy1 = phone ? 56 : 60;
          const dy = dy0 + (dy1 - dy0) * (1 - (shrink - 0.68) / 0.32);
          const al = 1 - seg(t, T.end, T.out);
          c.save(); c.globalAlpha = al;
          drawDie(c, dx0, dy - (landed ? 0 : spin.bounce), size, spin.M, info.tint, landed && (crit || info.roll === 20) && t >= T.imp);
          const cap = !landed ? "rolling…" : (info.need ? "needs " + info.need : "");
          if (cap && t < T.imp + 80) { c.globalAlpha = al * (1 - seg(t, T.wind + 40, T.imp - 40)); dieCaption(c, dx0, dy + size * 1.28, cap, phone ? 20 : 16); }
          c.restore();
        }
        if (crit && t >= T.imp) { const k = seg(t, T.imp, T.imp + 120); c.save(); c.globalAlpha = Math.min(1, k * 1.5); c.textAlign = "center"; const cx = W < 700 ? (MIR ? W * 0.7 : W * 0.3) : W / 2, cy = W < 700 ? 62 : 74, fs = (W < 700 ? 30 : 36) * (1 + 0.2 * (1 - k)); c.font = `700 ${fs}px Cinzel, Georgia, serif`; c.lineWidth = 7; c.lineJoin = "round"; c.strokeStyle = "rgba(6,12,8,0.9)"; c.strokeText("Critical!", cx, cy); const g = c.createLinearGradient(0, 50, 0, 80); g.addColorStop(0, "#fff4cf"); g.addColorStop(1, "#e0b45a"); c.fillStyle = g; c.fillText("Critical!", cx, cy); c.restore(); }
        if (info.parry && hit && t >= T.imp) { const k = seg(t, T.imp, T.imp + 140); c.save(); c.globalAlpha = Math.min(1, k * 1.6) * (1 - seg(t, T.imp + 900, T.imp + 1200)); c.textAlign = "center"; const cx = MIR ? W * 0.28 : W * 0.72, cy = W < 700 ? 108 : 126, fs = (W < 700 ? 30 : 34) * (1 + 0.25 * (1 - k)); c.font = `700 ${fs}px Cinzel, Georgia, serif`; c.lineWidth = 7; c.lineJoin = "round"; c.strokeStyle = "rgba(6,12,8,0.9)"; c.strokeText("Parry!", cx, cy); const g = c.createLinearGradient(0, cy - 20, 0, cy + 8); g.addColorStop(0, "#f4fbff"); g.addColorStop(1, "#9fb6c4"); c.fillStyle = g; c.fillText("Parry!", cx, cy); c.restore(); }
        // 5.3: cinematic dark letterbox bars sliding in on Critical Hits & Killing Blows
        if (hit && (crit || info.killed) && t >= T.imp - 160 && t < T.end) {
          const lk = t < T.imp ? eOut(seg(t, T.imp - 160, T.imp)) : 1 - ease(seg(t, T.end - 260, T.end));
          const bh = Math.round((W < 700 ? 34 : 38) * lk);
          if (bh > 0) {
            c.save(); c.fillStyle = "rgba(4,8,6,0.92)";
            c.fillRect(0, 0, W, bh); c.fillRect(0, H - bh, W, bh);
            c.fillStyle = "rgba(240,212,142,0.55)";
            c.fillRect(0, bh - 1.5, W, 1.5); c.fillRect(0, H - bh, W, 1.5);
            c.restore();
          }
        }
        // 5.4.2: combined vignette & antique-gold corner brackets are pre-baked in scene.vig; plates are pre-baked once per battle
        const pw = pw0;
        if (MIR) { plate(c, 12, pw, info.d, hpD, false, plateD); plate(c, W - 12 - pw, pw, info.a, hpA, true, plateA); }
        else { plate(c, 12, pw, info.a, hpA, false, plateA); plate(c, W - 12 - pw, pw, info.d, hpD, true, plateD); }
        if (info.title) { c.save(); c.textAlign = "center"; c.font = "600 18px Cinzel, Georgia, serif"; c.fillStyle = "rgba(8,16,12,0.78)"; const tw = c.measureText(info.title).width + 30, tx = info.chained ? 12 + tw / 2 : W / 2; rr(c, tx - tw / 2, 14, tw, 30, 6); c.fill(); c.strokeStyle = "rgba(240,212,142,0.6)"; c.lineWidth = 1; rr(c, tx - tw / 2, 14, tw, 30, 6); c.stroke(); c.fillStyle = "#f0d48e"; c.fillText(info.title, tx, 35); c.restore(); }
        // fade in / out
        const fi = info.chained ? 0 : 1 - seg(t, 0, T.in), fo = info.hold ? 0 : seg(t, T.end, T.out);
        if (fi > 0 || fo > 0) { c.fillStyle = `rgba(4,6,5,${Math.max(fi, fo)})`; c.fillRect(0, 0, W, H); }
        if (t >= T.out) { finish(); return; }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      // safety net: never hold the game for long, even if frames stall (background tab)
      setTimeout(finish, (T.out + (crit ? (SL1 - SL0) * (1 / SLK - 1) : 0)) / spd + 1500);
    });
  };
  B.durationHint = 2800;
  // close a held scene (a counterattack that never came)
  B.close = function () { if (B.active || !el || el.hidden) return; el.classList.add("bt-out"); hideT = setTimeout(() => { el.hidden = true; el.classList.remove("bt-out"); document.body.classList.remove("bt-on"); }, 140); };
})();
