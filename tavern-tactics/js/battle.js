/* O'Neills Onyx: Fire Emblem style battle scenes (7.8.3 Cinematic Overhaul, tuned).
   Purely presentational: the attack is already resolved when a scene starts, and the scene reveals that result
   (the d20 first, then the swing, then damage and HP). Never touches game state or Math.random, so dice, online
   sync, replays, ranked, Undo and sims are unchanged. Any tap, click, key or controller button skips it.
   Zero shadowBlur, zero red anywhere (emerald, antique gold, ivory, sapphire P2, royal lilac foes, green ichor). */
(function () {
  const B = (window.OnyxBattle = { active: false });
  let W = 800; const H = 450, GYL = 320; // logical stage size; portrait phones use 560x450 so fighters stay big
  let el = null, cv = null, cx = null, skipFn = null, kScale = 1, hideT = 0;

  // Deterministic PRNG for scenery/particles (never Math.random)
  const lerpN = (a, b, k) => a + (b - a) * k;
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const ease = (t) => t * t * (3 - 2 * t);
  const eOut = (t) => 1 - (1 - t) * (1 - t);
  const eIn = (t) => t * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  function setup() {
    if (el) return;
    el = document.createElement("div"); el.id = "battle"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Battle"); el.hidden = true;
    el.innerHTML = '<div class="bt-frame"><canvas></canvas><div class="bt-skip">Tap to skip</div></div>';
    document.body.appendChild(el);
    cv = el.querySelector("canvas"); cx = cv.getContext("2d");
    const sk = (e) => { if (!B.active) return; e.preventDefault(); e.stopPropagation(); B.skip(); };
    el.addEventListener("pointerdown", sk);
    el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
    window.addEventListener("keydown", (e) => { if (!B.active) return; if (e.key === "Tab" || e.key === "F5") return; e.preventDefault(); e.stopImmediatePropagation(); B.skip(); }, true);
  }

  function size() {
    const vw = window.innerWidth, vh = window.innerHeight;
    W = vw < vh && vw < 700 ? 560 : 800;
    let w = Math.min(vw * 0.96, 900), h = (w * H) / W;
    if (h > vh * 0.72) { h = vh * 0.72; w = (h * W) / H; }
    const fr = el.querySelector(".bt-frame"); fr.style.width = w + "px"; fr.style.height = h + "px";
    const isPhone = (() => { try { return window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) <= 820; } catch (e) { return false; } })();
    const dpr = Math.min(isPhone ? 1.25 : 2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
    kScale = (w * dpr) / W;
  }
  B.skip = () => { if (skipFn) skipFn(); };

  // ---------------- scenery & painted backdrops ----------------
  const GROUND = {
    ".": ["#5f7d3e", "#3e5a2a"], f: ["#3f5e33", "#24391f"], h: ["#7a7448", "#4d4a2e"], w: ["#3f6a78", "#1f3d48"],
    x: ["#6d6a62", "#3d3b36"], g: ["#7a6a3e", "#4a3e22"], G: ["#86743e", "#4f4122"], p: ["#8a8a46", "#5a5a2c"],
    r: ["#6a6656", "#3e3c32"], m: ["#4f5e3a", "#2d3a24"], d: ["#5a7a6a", "#33503f"], t: ["#6a6448", "#353324"],
  };
  const BG = {
    ".": "meadow", f: "forest", h: "hills", g: "mine", G: "mine", t: "tavern",
    x: "crag", p: "farm", r: "ruins", w: "water", d: "ford", m: "marsh"
  };
  const BG_LC = {
    ".": "lc-street", r: "lc-street", p: "lc-street", t: "lc-street",
    f: "lc-swamp", h: "lc-levee", g: "lc-junk", G: "lc-junk", x: "lc-junk",
    w: "lc-bayou", d: "lc-bayou", m: "lc-bayou"
  };
  const BGI = {};
  let LCB = false;
  B.setLc = (on) => { LCB = !!on; };
  B.base = "img/scenes/";
  function bgImg(t) {
    const n = LCB ? BG_LC[t] || "lc-street" : BG[t] || "meadow";
    if (!BGI[n] && !window.__onyxNoArt) {
      const im = new Image(); im.decoding = "async";
      BGI[n] = { im, ok: false };
      im.onload = () => { BGI[n].ok = true; };
      im.onerror = () => { BGI[n].fail = true; };
      im.src = B.base + n + ".webp?v=u84";
    }
    return BGI[n] && BGI[n].ok ? BGI[n].im : null;
  }
  B.prime = (ts) => { (ts || Object.keys(LCB ? BG_LC : BG)).forEach(bgImg); };
  B.bgReady = (t) => !!bgImg(t);

  function resolveWeather(info) {
    const wx = info.wx || null;
    const bf = info.bfWx || "clear";
    const moonlit = bf === "moonlit" || !!(wx && wx.night);
    const storm = bf === "storm" || !!(wx && wx.w === "rain");
    const mist = bf === "mist" || !!(wx && wx.w === "fog");
    const label = bf === "mist" ? "Tavern Mist" : bf === "storm" ? "Emerald Storm" : bf === "moonlit" ? "Moonlit Siege" : (wx && wx.night ? "Nightfall" : wx && wx.w === "rain" ? "Rain" : wx && wx.w === "fog" ? "Fog" : "");
    return { night: moonlit, moonlit, storm, rain: storm, mist, fog: mist, bf, label };
  }

  function sky(c, s) {
    const g = c.createLinearGradient(0, 0, 0, 260);
    if (s.night) { g.addColorStop(0, "#060e16"); g.addColorStop(0.6, "#10212b"); g.addColorStop(1, "#1c3335"); }
    else if (s.storm) { g.addColorStop(0, "#1c2d2b"); g.addColorStop(0.6, "#2f4742"); g.addColorStop(1, "#4a6359"); }
    else if (s.mist) { g.addColorStop(0, "#5e7872"); g.addColorStop(0.65, "#94ada4"); g.addColorStop(1, "#c7d6ca"); }
    else { g.addColorStop(0, "#4b7485"); g.addColorStop(0.65, "#b7c5a6"); g.addColorStop(1, "#e7d49c"); }
    c.fillStyle = g; c.fillRect(0, 0, W, 260);
    if (s.night) {
      const R = rng(9); c.fillStyle = "rgba(235,242,226,0.75)";
      for (let i = 0; i < 55; i++) c.fillRect(R() * W, R() * 195, 1.4, 1.4);
      const mg = c.createRadialGradient(W * 0.78, 66, 6, W * 0.78, 66, 110);
      mg.addColorStop(0, "rgba(220,242,228,0.45)"); mg.addColorStop(1, "rgba(180,220,200,0)");
      c.fillStyle = mg; c.fillRect(0, 0, W, 220);
      c.fillStyle = "#eef2dc"; c.beginPath(); c.arc(W * 0.78, 66, 18, 0, 7); c.fill();
    } else if (!s.storm) {
      const sg = c.createRadialGradient(W * 0.22, 68, 4, W * 0.22, 68, 130);
      sg.addColorStop(0, "rgba(255,244,205,0.85)"); sg.addColorStop(1, "rgba(255,244,205,0)");
      c.fillStyle = sg; c.fillRect(0, 0, W, 220);
    }
    c.fillStyle = s.night ? "#112024" : s.storm ? "#2c403c" : "#6d8476";
    c.beginPath(); c.moveTo(0, 205); const R = rng(3);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, 182 + R() * 28);
    c.lineTo(W, 260); c.lineTo(0, 260); c.fill();
  }

  function pine(c, x, y, s, col) {
    c.fillStyle = "#342818"; c.fillRect(x - s * 0.06, y - s * 0.25, s * 0.12, s * 0.25);
    c.fillStyle = col;
    for (let k = 0; k < 3; k++) {
      const by = y - s * 0.2 - k * s * 0.24, w = s * (0.38 - k * 0.09);
      c.beginPath(); c.moveTo(x - w, by); c.lineTo(x + w, by); c.lineTo(x, by - s * 0.42); c.closePath(); c.fill();
    }
  }

  function groundHalf(c, t, x0, x1, night, seed) {
    const G = GROUND[t] || GROUND["."], R = rng(seed);
    c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip();
    if (t === "f") for (let i = 0; i < 9; i++) pine(c, x0 + R() * (x1 - x0), 235 + R() * 18, 90 + R() * 70, night ? "#122016" : i % 2 ? "#2c4a30" : "#365a38");
    else if (t === "h" || t === "x" || t === "g" || t === "G") { c.fillStyle = night ? "#1d2824" : t === "x" ? "#5f615a" : "#70744e"; c.beginPath(); c.moveTo(x0, 255); c.quadraticCurveTo((x0 + x1) / 2, 132 + R() * 28, x1, 245); c.lineTo(x1, 280); c.lineTo(x0, 280); c.fill(); }
    else if (t === "p") { c.fillStyle = night ? "#2a2416" : "#b8a85a"; for (let i = 0; i < 6; i++) c.fillRect(x0 + i * ((x1 - x0) / 6), 240, (x1 - x0) / 6 - 6, 12); }
    else if (t === "r" || t === "t") { c.fillStyle = night ? "#242824" : "#7a7c6e"; for (let i = 0; i < 4; i++) { const x = x0 + 30 + i * ((x1 - x0) / 4); c.fillRect(x, 175 + R() * 30, 18, 75); } }
    const g = c.createLinearGradient(0, 245, 0, H); g.addColorStop(0, night ? "#17251d" : G[0]); g.addColorStop(1, night ? "#09110c" : G[1]);
    c.fillStyle = g; c.fillRect(x0, 245, x1 - x0, H - 245);
    c.restore();
  }

  // Layer 1 (Far): oversized painted backdrop with weather grading + ground pop
  function backLayer(info, s) {
    const ia = bgImg(info.terrain.a), id = bgImg(info.terrain.d);
    if (!ia || !id) return null;
    const PW = W * 1.14, c = document.createElement("canvas");
    c.width = Math.round(PW * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale);
    const cover = (im) => {
      const k = Math.max(PW / im.width, H / im.height), w = im.width * k, h = im.height * k;
      x.drawImage(im, (PW - w) / 2, H - h, w, h);
    };
    cover(ia);
    if (id !== ia) {
      const t = document.createElement("canvas"); t.width = c.width; t.height = c.height;
      const tx = t.getContext("2d"); tx.scale(kScale, kScale);
      const k = Math.max(PW / id.width, H / id.height), w = id.width * k, h = id.height * k;
      tx.drawImage(id, (PW - w) / 2, H - h, w, h);
      tx.globalCompositeOperation = "destination-in";
      const g = tx.createLinearGradient(PW * 0.40, 0, PW * 0.62, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
      tx.fillStyle = g; tx.fillRect(0, 0, PW, H);
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(t, 0, 0); x.setTransform(kScale, 0, 0, kScale, 0, 0);
    }
    // Weather & time-of-day grading (0% red: emerald, antique gold, silver-teal)
    // 7.8.3: lighter weather grading so painted arenas stay as bright and clear as before 7.8.2
    if (s.night) {
      x.globalCompositeOperation = "multiply";
      x.fillStyle = "#8ea6b8"; x.fillRect(0, 0, PW, H);
      x.globalCompositeOperation = "source-over";
      x.fillStyle = "rgba(8,20,26,0.08)"; x.fillRect(0, 0, PW, H);
      const m = x.createRadialGradient(PW * 0.78, 66, 6, PW * 0.78, 66, 155);
      m.addColorStop(0, "rgba(232,244,226,0.58)");
      m.addColorStop(0.22, "rgba(170,224,204,0.22)");
      m.addColorStop(1, "rgba(140,200,185,0)");
      x.fillStyle = m; x.fillRect(0, 0, PW, H);
      x.fillStyle = "#f2f5e4"; x.beginPath(); x.arc(PW * 0.78, 66, 14, 0, 7); x.fill();
    } else if (s.storm) {
      x.globalCompositeOperation = "multiply";
      x.fillStyle = "#b4c6be"; x.fillRect(0, 0, PW, H);
      x.globalCompositeOperation = "source-over";
      const sg = x.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, "rgba(14,32,28,0.16)");
      sg.addColorStop(0.55, "rgba(22,48,40,0.06)");
      sg.addColorStop(1, "rgba(10,20,16,0.12)");
      x.fillStyle = sg; x.fillRect(0, 0, PW, H);
    } else if (s.mist) {
      const mg = x.createLinearGradient(0, 0, 0, H);
      mg.addColorStop(0, "rgba(206,228,216,0.12)");
      mg.addColorStop(0.65, "rgba(214,232,222,0.08)");
      mg.addColorStop(1, "rgba(16,32,24,0.04)");
      x.fillStyle = mg; x.fillRect(0, 0, PW, H);
    } else {
      const cg = x.createLinearGradient(0, 0, 0, H);
      cg.addColorStop(0, "rgba(255,240,196,0.08)");
      cg.addColorStop(0.6, "rgba(255,244,210,0.02)");
      cg.addColorStop(1, "rgba(10,18,12,0.03)");
      x.fillStyle = cg; x.fillRect(0, 0, PW, H);
      // gentle lift: brighten the painted backdrop slightly without washing out its colours
      x.save(); x.globalCompositeOperation = "lighter"; x.fillStyle = "rgba(255,246,222,0.07)"; x.fillRect(0, 0, PW, H); x.restore();
    }
    // Subtle ground darkening so fighters & shadows read crisply
    const gd = x.createLinearGradient(0, GYL - 56, 0, H);
    gd.addColorStop(0, "rgba(4,10,6,0)");
    gd.addColorStop(0.55, "rgba(4,10,6,0.06)");
    gd.addColorStop(1, "rgba(4,10,6,0.22)");
    x.fillStyle = gd; x.fillRect(0, GYL - 56, PW, H - (GYL - 56));
    return { img: c, w: PW };
  }

  // Layer 2 (Mid): pre-baked atmospheric light shafts & horizon haze for true 3-layer parallax
  function midLayer(info, s) {
    const PW = W * 1.22, c = document.createElement("canvas");
    c.width = Math.round(PW * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale);
    // Soft horizon rim glow behind the fighters
    const hz = x.createLinearGradient(0, GYL - 120, 0, GYL + 10);
    if (s.night) { hz.addColorStop(0, "rgba(140,210,190,0)"); hz.addColorStop(0.7, "rgba(140,210,190,0.08)"); hz.addColorStop(1, "rgba(140,210,190,0)"); }
    else if (s.storm) { hz.addColorStop(0, "rgba(110,215,160,0)"); hz.addColorStop(0.7, "rgba(110,215,160,0.10)"); hz.addColorStop(1, "rgba(110,215,160,0)"); }
    else if (s.mist) { hz.addColorStop(0, "rgba(210,234,220,0)"); hz.addColorStop(0.65, "rgba(210,234,220,0.08)"); hz.addColorStop(1, "rgba(210,234,220,0)"); }
    else { hz.addColorStop(0, "rgba(255,232,168,0)"); hz.addColorStop(0.7, "rgba(255,232,168,0.09)"); hz.addColorStop(1, "rgba(255,232,168,0)"); }
    x.fillStyle = hz; x.fillRect(0, GYL - 120, PW, 130);

    // Angled volumetric light shafts (sunbeams, moonbeams, or emerald storm shafts)
    const beamCol = s.night ? "190,236,216" : s.storm ? "130,224,174" : s.mist ? "214,236,222" : "255,236,178";
    const beamAlpha = s.night ? 0.09 : s.storm ? 0.08 : s.mist ? 0.07 : 0.11;
    const shafts = s.night
      ? [[PW * 0.72, 95, -0.32], [PW * 0.56, 70, -0.28], [PW * 0.86, 65, -0.34]]
      : [[PW * 0.24, 105, 0.30], [PW * 0.44, 78, 0.28], [PW * 0.68, 88, 0.32]];
    for (const [bx, bw, ang] of shafts) {
      x.save(); x.translate(bx, 0); x.rotate(ang);
      const bg = x.createLinearGradient(0, 0, 0, GYL + 60);
      bg.addColorStop(0, `rgba(${beamCol},${beamAlpha})`);
      bg.addColorStop(0.7, `rgba(${beamCol},${beamAlpha * 0.45})`);
      bg.addColorStop(1, `rgba(${beamCol},0)`);
      x.fillStyle = bg; x.fillRect(-bw / 2, -20, bw, GYL + 80);
      x.restore();
    }
    return { img: c, w: PW };
  }

  // Layer 3 (Near): dark framing grass/reeds/stones at bottom corners, moving fastest for depth
  function frontLayer(info, s) {
    const PW = W * 1.32, c = document.createElement("canvas");
    c.width = Math.round(PW * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale); const R = rng(41);
    const half = (t, x0, x1) => {
      const col = s.night ? "rgba(5,12,10,0.62)" : "rgba(10,20,12,0.52)";
      x.fillStyle = col; x.strokeStyle = col;
      if (t === "w" || t === "d") {
        for (let i = 0; i < 6; i++) { const cx0 = x0 + R() * (x1 - x0); x.beginPath(); x.ellipse(cx0, H - 4, 28 + R() * 34, 8 + R() * 5, 0, 0, 7); x.fill(); }
        x.lineWidth = 1.5;
        for (let i = 0; i < 16; i++) { const xx = x0 + R() * (x1 - x0); x.beginPath(); x.moveTo(xx, H); x.quadraticCurveTo(xx + 3, H - 26, xx + 1 + R() * 6, H - 34 - R() * 28); x.stroke(); }
      } else if (t === "x" || t === "r" || t === "g" || t === "G" || t === "t") {
        for (let i = 0; i < 5; i++) {
          const cx0 = x0 + R() * (x1 - x0), rw = 24 + R() * 34, rh = 12 + R() * 18;
          x.beginPath(); x.moveTo(cx0 - rw, H); x.lineTo(cx0 - rw * 0.55, H - rh); x.lineTo(cx0 + rw * 0.25, H - rh * 1.15); x.lineTo(cx0 + rw, H); x.fill();
        }
      } else {
        for (let i = 0; i < 48; i++) {
          const xx = x0 + R() * (x1 - x0), hh = 12 + R() * (t === "m" ? 42 : t === "f" ? 28 : 22);
          x.beginPath(); x.moveTo(xx - 2.5, H); x.quadraticCurveTo(xx, H - hh * 0.6, xx + (R() - 0.5) * 10, H - hh); x.quadraticCurveTo(xx + 1, H - hh * 0.5, xx + 3.5, H); x.fill();
        }
      }
    };
    half(info.terrain.a, 0, PW * 0.36);
    half(info.terrain.d, PW * 0.64, PW);
    return { img: c, w: PW };
  }

  function scenery(info) {
    const c = document.createElement("canvas"); c.width = Math.round(W * kScale); c.height = Math.round(H * kScale);
    const x = c.getContext("2d"); x.scale(kScale, kScale);
    const s = resolveWeather(info);
    sky(x, s);
    const back = backLayer(info, s);
    if (!back) {
      groundHalf(x, info.terrain.a, 0, W / 2 + 40, s.night, 11);
      groundHalf(x, info.terrain.d, W / 2 - 40, W, s.night, 23);
      const mg = x.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0);
      mg.addColorStop(0, "rgba(0,0,0,0)"); mg.addColorStop(0.5, "rgba(0,0,0,0.22)"); mg.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = mg; x.fillRect(W / 2 - 60, 245, 120, H);
    }
    const mid = midLayer(info, s);
    const front = frontLayer(info, s);
    // Pre-bake soft cinematic vignette + subtle antique-gold corner brackets
    const vig = document.createElement("canvas"); vig.width = Math.round(W * kScale); vig.height = Math.round(H * kScale);
    const vx = vig.getContext("2d"); vx.scale(kScale, kScale);
    const vg = vx.createRadialGradient(W / 2, H * 0.48, H * 0.38, W / 2, H * 0.5, W * 0.72);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(0.8, "rgba(4,10,6,0.05)");
    vg.addColorStop(1, "rgba(3,8,5,0.22)");
    vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
    return { img: c, back, mid, front, vig, ...s };
  }

  let SCENE_CACHE = { key: "", val: null };
  function getScenery(info) {
    const s = resolveWeather(info);
    const key = [W, kScale, LCB ? 1 : 0, info.terrain.a, info.terrain.d, s.night ? 1 : 0, s.storm ? 1 : 0, s.mist ? 1 : 0, B.bgReady(info.terrain.a) ? 1 : 0, B.bgReady(info.terrain.d) ? 1 : 0].join("|");
    if (SCENE_CACHE.key === key && SCENE_CACHE.val) return SCENE_CACHE.val;
    const val = scenery(info);
    SCENE_CACHE = { key, val };
    return val;
  }

  // ---------------- cached glow & shadow sprites (0 shadowBlur, 0 per-frame gradients) ----------------
  const GLOW_CACHE = Object.create(null);
  function glowSprite(rgb) {
    let sp = GLOW_CACHE[rgb];
    if (sp) return sp;
    sp = document.createElement("canvas"); sp.width = 64; sp.height = 64;
    const gx = sp.getContext("2d"), g = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + rgb + ",1)");
    g.addColorStop(0.38, "rgba(" + rgb + ",0.52)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    gx.fillStyle = g; gx.fillRect(0, 0, 64, 64);
    return (GLOW_CACHE[rgb] = sp);
  }
  function glowC(c, x, y, r, rgb, a) {
    if (r <= 0 || a <= 0.005) return;
    const pa = c.globalAlpha;
    c.globalAlpha = pa * clamp(a, 0, 1);
    c.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = pa;
  }

  let SHADOW_SP = null;
  function shadowSprite() {
    if (SHADOW_SP) return SHADOW_SP;
    const sp = document.createElement("canvas"); sp.width = 230; sp.height = 64;
    const gx = sp.getContext("2d"), cx0 = 96, cy0 = 30;
    // Soft directional cast shadow
    const sh = gx.createRadialGradient(cx0 + 18, cy0 + 6, 8, cx0 + 18, cy0 + 6, 94);
    sh.addColorStop(0, "rgba(2,8,5,0.78)");
    sh.addColorStop(0.5, "rgba(2,8,5,0.36)");
    sh.addColorStop(1, "rgba(2,8,5,0)");
    gx.fillStyle = sh; gx.beginPath(); gx.ellipse(cx0 + 18, cy0 + 6, 94, 18, 0.04, 0, 7); gx.fill();
    // Tight grounded contact ambient occlusion under feet
    const ao = gx.createRadialGradient(cx0, cy0, 3, cx0, cy0, 48);
    ao.addColorStop(0, "rgba(0,0,0,0.92)");
    ao.addColorStop(0.6, "rgba(0,0,0,0.46)");
    ao.addColorStop(1, "rgba(0,0,0,0)");
    gx.fillStyle = ao; gx.beginPath(); gx.ellipse(cx0, cy0, 48, 10, 0, 0, 7); gx.fill();
    return (SHADOW_SP = sp);
  }

  // ---------------- HUD plates (emerald & antique gold, 0% red) ----------------
  const TEAMC = {
    p: ["#f3dc9a", "#266842", "#6fd695", "#0f2e1d", "127,227,162"], // P1 Emerald
    e: ["#ebd8ff", "#6434ad", "#c590ff", "#240e4a", "197,144,255"], // Foe Royal Lilac
    n: ["#ede4ce", "#4b4b40", "#bfb397", "#20221c", "210,200,170"], // Neutral
    q: ["#d6ecff", "#2364cc", "#70bfff", "#0a2150", "112,191,255"], // P2 Sapphire Blue
    f: ["#fff1be", "#c88a1e", "#f3cf68", "#3d2606", "243,207,104"], // FFA Seat 4 Burnished Gold
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function fitText(c, s, x, y, w) {
    const m = c.font.match(/(\d+(?:\.\d+)?)px/);
    let fs = m ? parseFloat(m[1]) : 16;
    const base = c.font;
    while (c.measureText(s).width > w && fs > 10) { fs -= 1; c.font = base.replace(/\d+(?:\.\d+)?px/, fs + "px"); }
    c.fillText(s, x, y);
    c.font = base;
  }
  function knot(c, x, y, r, col) {
    c.save(); c.strokeStyle = col; c.lineWidth = 1.25;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      c.beginPath(); c.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.55, a + 2.2, a + 5.5); c.stroke();
    }
    c.beginPath(); c.arc(x, y, r * 0.92, 0, 7); c.stroke();
    c.restore();
  }

  function bakePlate(w, U, flip) {
    const T = (U.seat && TEAMC[U.seat]) || TEAMC[U.team] || TEAMC.n;
    const ph = W < 700, h = ph ? 82 : 74, pad = 5;
    const cvp = document.createElement("canvas");
    cvp.width = Math.round((w + pad * 2) * kScale); cvp.height = Math.round((h + pad * 2) * kScale);
    const c = cvp.getContext("2d"); c.scale(kScale, kScale); c.translate(pad, pad);

    // Rich beveled emerald-obsidian panel
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "rgba(18,38,26,0.95)");
    bg.addColorStop(0.55, "rgba(10,22,16,0.96)");
    bg.addColorStop(1, "rgba(5,12,8,0.97)");
    c.fillStyle = bg; rr(c, 0, 0, w, h, 9); c.fill();

    // Team color atmospheric wash on the outer edge
    const tw = c.createLinearGradient(flip ? w : 0, 0, flip ? w - 125 : 125, 0);
    tw.addColorStop(0, T[1] + "cc"); tw.addColorStop(0.55, T[1] + "44"); tw.addColorStop(1, T[1] + "00");
    c.fillStyle = tw; rr(c, 0, 0, w, h, 9); c.fill();

    // Subtle top glass sheen
    const sh = c.createLinearGradient(0, 2, 0, h * 0.42);
    sh.addColorStop(0, "rgba(255,244,210,0.12)"); sh.addColorStop(1, "rgba(255,244,210,0)");
    c.fillStyle = sh; rr(c, 2, 2, w - 4, h * 0.42, 7); c.fill();

    // Solid team accent bar on outer side
    c.fillStyle = T[2];
    if (flip) rr(c, w - 6, 8, 4, h - 16, 2);
    else rr(c, 2, 8, 4, h - 16, 2);
    c.fill();

    // Double antique-gold filigree border
    const gb = c.createLinearGradient(0, 0, w, h);
    gb.addColorStop(0, "#f8e4a8"); gb.addColorStop(0.45, "#b7883a"); gb.addColorStop(0.75, "#f0d48e"); gb.addColorStop(1, "#9a6f2d");
    c.strokeStyle = gb; c.lineWidth = 2.2; rr(c, 0, 0, w, h, 9); c.stroke();
    c.strokeStyle = "rgba(240,212,142,0.32)"; c.lineWidth = 1; rr(c, 4, 4, w - 8, h - 8, 6); c.stroke();

    // Corner Celtic knot + team crest diamond
    knot(c, flip ? 14 : w - 14, 14, 5.5, "rgba(240,212,142,0.72)");
    const cx0 = flip ? w - 17 : 17, cy0 = ph ? 23 : 21;
    c.save(); c.translate(cx0, cy0); c.rotate(Math.PI / 4);
    c.fillStyle = T[2]; c.fillRect(-4.5, -4.5, 9, 9);
    c.strokeStyle = "#f8e4a8"; c.lineWidth = 1.2; c.strokeRect(-4.5, -4.5, 9, 9);
    c.restore();

    // Typography
    c.textAlign = flip ? "right" : "left"; c.textBaseline = "alphabetic";
    const tx = flip ? w - 30 : 30, pf = ph ? 1.22 : 1.04;
    c.font = `700 ${Math.round(18 * pf)}px Cinzel, Georgia, serif`;
    c.fillStyle = "rgba(0,0,0,0.82)"; fitText(c, U.name, tx + 1, (ph ? 29 : 26) + 1.5, w - 58);
    c.fillStyle = T[0]; fitText(c, U.name, tx, ph ? 29 : 26, w - 58);
    c.font = `600 ${Math.round(13.5 * pf)}px 'Cormorant Garamond', Georgia, serif`;
    c.fillStyle = "rgba(0,0,0,0.74)"; fitText(c, U.sub || "", tx + 1, (ph ? 48 : 44) + 1, w - 52);
    c.fillStyle = U.goldSub ? "#f5d88e" : "rgba(238,230,210,0.9)"; fitText(c, U.sub || "", tx, ph ? 48 : 44, w - 52);

    // HP bar trough
    const nw = ph ? 72 : 66, bx = flip ? 14 + nw : 14, bw = w - 28 - nw, by = h - (ph ? 22 : 20), bh = ph ? 12 : 11;
    c.fillStyle = "rgba(3,8,5,0.82)"; rr(c, bx, by, bw, bh, 5); c.fill();
    c.strokeStyle = "rgba(240,212,142,0.52)"; c.lineWidth = 1.1; rr(c, bx, by, bw, bh, 5); c.stroke();
    return { img: cvp, w: w + pad * 2, h: h + pad * 2, pad, ph, h0: h, bx, bw, by, bh, pf, T };
  }

  function plate(c, x, y, w, U, hp, flip, cache, flash) {
    c.drawImage(cache.img, x - cache.pad, y - cache.pad, cache.w, cache.h);
    const bx = x + cache.bx, by = y + cache.by, bw = cache.bw, bh = cache.bh;
    const f = clamp(hp.now / U.mhp, 0, 1), tr = clamp(hp.trail / U.mhp, 0, 1);
    const iw = bw - 2, ih = bh - 2;
    // Damage-drain / heal ghost bar
    if (tr > f) {
      c.fillStyle = "rgba(255,244,205,0.78)";
      rr(c, bx + 1, by + 1, Math.max(2, iw * tr), ih, 4); c.fill();
    } else if (f > tr) {
      c.fillStyle = "rgba(155,242,184,0.65)";
      rr(c, bx + 1, by + 1, Math.max(2, iw * f), ih, 4); c.fill();
    }
    if (f > 0) {
      const hg = c.createLinearGradient(0, by + 1, 0, by + bh - 1);
      if (f < 0.34) { hg.addColorStop(0, "#f7dc8d"); hg.addColorStop(1, "#b88936"); } // low HP = antique gold, never red
      else { hg.addColorStop(0, "#7ee09b"); hg.addColorStop(0.55, "#46a866"); hg.addColorStop(1, "#2a7544"); }
      c.fillStyle = hg;
      rr(c, bx + 1, by + 1, Math.max(3, iw * f), ih, 4); c.fill();
      // Subtle top bar sheen
      c.fillStyle = "rgba(255,255,240,0.22)";
      c.fillRect(bx + 3, by + 2, Math.max(0, iw * f - 4), 2.5);
    }
    // Subtle 25% tick notches on HP bar
    c.fillStyle = "rgba(6,14,10,0.35)";
    for (let i = 1; i <= 3; i++) c.fillRect(bx + Math.round(bw * i * 0.25), by + 1, 1, ih);
    // Hit/heal flash rim on plate
    if (flash > 0.02) {
      c.save(); c.globalAlpha = flash * 0.55;
      c.strokeStyle = "#fff4cf"; c.lineWidth = 2.5; rr(c, x, y, w, cache.h0, 9); c.stroke();
      c.restore();
    }
    c.textAlign = flip ? "left" : "right"; c.textBaseline = "alphabetic";
    c.font = `700 ${Math.round(16 * cache.pf)}px Cinzel, Georgia, serif`;
    const hpTxt = `${Math.max(0, Math.round(hp.now))}/${U.mhp}`;
    c.fillStyle = "rgba(0,0,0,0.8)"; c.fillText(hpTxt, (flip ? x + 14 : x + w - 12) + 1, by + bh + 0.5);
    c.fillStyle = "#f5eed9"; c.fillText(hpTxt, flip ? x + 14 : x + w - 12, by + bh - 0.5);
  }

  // ---------------- figures with pre-baked key light & rim light (0 per-frame cost, 0 shadowBlur) ----------------
  function bakeUnit(U, flip, turn, s) {
    const k = U.big ? 3.68 : 3.45;
    const T = (U.seat && TEAMC[U.seat]) || TEAMC[U.team] || TEAMC.n;
    const rimRgb = s && s.night ? "196,238,220" : T[4];
    const keyCol = s && s.night ? "rgba(212,240,228,0.22)" : s && s.storm ? "rgba(176,236,204,0.20)" : "rgba(255,242,196,0.24)";

    const mk = (variant) => {
      const sp = U.art(variant); if (!sp) return null;
      const im = sp.img || sp;
      const dw = sp.dw * k, dh = sp.dh * k, ox = sp.ox * k, oy = sp.oy * k;
      const pad = 22, cw = Math.ceil(dw + pad * 2), ch = Math.ceil(dh + pad * 2);
      const cvu = document.createElement("canvas");
      cvu.width = Math.max(2, Math.round(cw * kScale)); cvu.height = Math.max(2, Math.round(ch * kScale));
      const ux = cvu.getContext("2d"); ux.scale(kScale, kScale);
      ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = "high";

      const drawRaw = (ctx) => {
        ctx.save();
        ctx.translate(ox + pad, oy + pad);
        if (flip) ctx.scale(-1, 1);
        if (turn && window.OnyxFigs && OnyxFigs.turnDraw) OnyxFigs.turnDraw(ctx, im, 0, 0, im.width, im.height, -ox, -oy, dw, dh, turn, 1.15);
        else ctx.drawImage(im, -ox, -oy, dw, dh);
        ctx.restore();
      };

      drawRaw(ux);

      // Bake warm key light + grounded foot shading + crisp silhouette rim light on normal variant
      if (variant !== "white") {
        // 1. Directional key light + subtle foot ambient occlusion (source-atop clips strictly to figure alpha)
        ux.save();
        ux.globalCompositeOperation = "source-atop";
        const kg = ux.createLinearGradient(pad, pad, pad + dw * 0.85, pad + dh);
        kg.addColorStop(0, keyCol);
        kg.addColorStop(0.55, "rgba(0,0,0,0)");
        kg.addColorStop(1, "rgba(4,12,8,0.24)");
        ux.fillStyle = kg; ux.fillRect(0, 0, cw, ch);
        ux.restore();

        // 2. Crisp 1.8px silhouette rim light (pre-baked once per unit, zero shadowBlur!)
        const rim = document.createElement("canvas"); rim.width = cvu.width; rim.height = cvu.height;
        const rx = rim.getContext("2d"); rx.scale(kScale, kScale);
        rx.drawImage(cvu, 0, 0, cw, ch);
        rx.globalCompositeOperation = "source-in";
        rx.fillStyle = `rgba(${rimRgb},0.72)`;
        rx.fillRect(0, 0, cw, ch);
        // Punch out shifted interior to leave only the upper-facing rim edge
        rx.globalCompositeOperation = "destination-out";
        const rxOff = flip ? 2.2 : -2.2;
        rx.drawImage(cvu, rxOff, 1.6, cw, ch);
        ux.save();
        ux.globalCompositeOperation = "lighter";
        ux.globalAlpha = 0.58;
        ux.drawImage(rim, 0, 0, cw, ch);
        ux.restore();
      }
      return { img: cvu, x0: -(ox + pad), y0: -(oy + pad), w: cw, h: ch };
    };
    return { norm: mk(null), white: mk("white") };
  }

  function drawUnit(c, U, x, y, GY, o) {
    const al = o.alpha == null ? 1 : o.alpha;
    if (!o.noShadow) {
      const sp = shadowSprite(), scx = (o.sx || 1) * (o.air ? clamp(1 - o.air / 180, 0.55, 1) : 1);
      c.save(); c.globalAlpha = al * (o.air ? clamp(0.92 - o.air / 200, 0.35, 0.92) : 0.94);
      c.drawImage(sp, x - 96 * scx, GY - 22, 230 * scx, 64);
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
    const k = U.big ? 3.68 : 3.45;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.globalAlpha = al;
    if (o.flip) c.scale(-1, 1);
    if (o.sx || o.sy) c.scale(o.sx || 1, o.sy || 1);
    const im = s.img || s;
    c.drawImage(im, -s.ox * k, -s.oy * k, s.dw * k, s.dh * k);
    c.restore();
  }

  // ---------------- 2x upgraded combat VFX (0% red, 0 shadowBlur) ----------------

  // True tapered crescent blade slash (filled sharp-tip to sharp-tail crescent, never a boxy tube!)
  function drawCrescentSlash(c, x, y, R1, a0, a1, maxW, outerRgb, alpha) {
    if (alpha <= 0.01 || a1 <= a0 + 0.02) return;
    const steps = 16;
    const drawLayer = (widthScale, col, aScale) => {
      c.fillStyle = col;
      c.globalAlpha = alpha * aScale;
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const f = i / steps, an = a0 + (a1 - a0) * f;
        const taper = Math.sin(f * Math.PI) * Math.pow(f, 0.35);
        const rOut = R1 + maxW * widthScale * taper * 0.58;
        const px = x + Math.cos(an) * rOut, py = y + Math.sin(an) * rOut;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      for (let i = steps; i >= 0; i--) {
        const f = i / steps, an = a0 + (a1 - a0) * f;
        const taper = Math.sin(f * Math.PI) * Math.pow(f, 0.35);
        const rIn = R1 - maxW * widthScale * taper * 0.42;
        c.lineTo(x + Math.cos(an) * rIn, y + Math.sin(an) * rIn);
      }
      c.closePath(); c.fill();
    };
    c.save();
    c.globalCompositeOperation = "lighter";
    // 7.8.3: normal blending with a crisp antique-gold edge and an ivory core, so the arc reads cleanly over the fighter
    c.globalCompositeOperation = "source-over";
    drawLayer(1.25, `rgba(${outerRgb},0.85)`, 0.8);
    drawLayer(0.85, "rgba(246,212,124,0.95)", 0.95);
    drawLayer(0.32, "rgba(255,252,236,1)", 1.0);
    c.restore();
  }

  // Clean 8-point tapered diamond crit starburst (replaces messy overlapping lines)
  function drawCritStarburst(c, x, y, r, rot, alpha) {
    if (alpha <= 0.01) return;
    c.save(); c.translate(x, y); c.rotate(rot);
    c.globalCompositeOperation = "lighter";
    // 7.8.3: a crisp four-point antique-gold star with an emerald inner glint, open enough to keep the fighter visible
    c.globalCompositeOperation = "source-over";
    const star = (R, col, rot2) => {
      c.save(); c.rotate(rot2); c.beginPath();
      for (let i = 0; i < 8; i++) {
        const an = (i / 8) * Math.PI * 2 - Math.PI / 2, rr2 = i % 2 ? R * 0.2 : R;
        const px = Math.cos(an) * rr2, py = Math.sin(an) * rr2;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fillStyle = col; c.fill();
      c.strokeStyle = "rgba(52,36,8," + (0.6 * alpha) + ")"; c.lineWidth = 1.2; c.stroke();
      c.restore();
    };
    star(r * 0.78, "rgba(244,204,104," + (0.92 * alpha) + ")", 0);
    star(r * 0.46, "rgba(255,246,214," + (0.95 * alpha) + ")", 0);
    star(r * 0.2, "rgba(120,222,156," + (0.9 * alpha) + ")", Math.PI / 4);
    c.restore();
  }

  // Rotating runic casting circle under spellcasters / healers
  function drawRuneCircle(c, x, y, rx, ry, rot, rgb, alpha) {
    if (alpha <= 0.01) return;
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = `rgba(${rgb},${0.85 * alpha})`; c.lineWidth = 2.2;
    c.beginPath(); c.arc(0, 0, rx, 0, 7); c.stroke();
    c.strokeStyle = `rgba(255,246,214,${0.75 * alpha})`; c.lineWidth = 1.4;
    c.beginPath(); c.arc(0, 0, rx * 0.78, 0, 7); c.stroke();
    // Inscribed rotating hexagram / rune nodes
    c.rotate(rot);
    c.strokeStyle = `rgba(${rgb},${0.65 * alpha})`; c.lineWidth = 1.6;
    for (let t = 0; t < 2; t++) {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + t * Math.PI / 3;
        const px = Math.cos(a) * rx * 0.92, py = Math.sin(a) * rx * 0.92;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.stroke();
    }
    c.fillStyle = `rgba(255,250,230,${0.92 * alpha})`;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath(); c.arc(Math.cos(a) * rx * 0.92, Math.sin(a) * rx * 0.92, 3.2, 0, 7); c.fill();
    }
    c.restore();
  }

  // Tapered projectile motion trail
  function drawProjTrail(c, x0, y0, x1, y1, rgb, w0, alpha) {
    if (alpha <= 0.01) return;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    c.save(); c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(0.65, `rgba(${rgb},${0.45 * alpha})`);
    g.addColorStop(1, `rgba(255,252,235,${0.92 * alpha})`);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 + nx * w0, y1 + ny * w0);
    c.lineTo(x1 - nx * w0, y1 - ny * w0);
    c.closePath(); c.fill();
    c.restore();
  }

  function projectile(c, kind, x, y, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    if (kind === "arrow") {
      glowC(c, 12, 0, 14, "246,216,138", 0.55);
      c.strokeStyle = "#6e4e2e"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-24, 0); c.lineTo(14, 0); c.stroke();
      c.fillStyle = "#eef2f4"; c.beginPath(); c.moveTo(20, 0); c.lineTo(10, -4.8); c.lineTo(12, 0); c.lineTo(10, 4.8); c.closePath(); c.fill();
      c.fillStyle = "#f2e6c8"; c.beginPath(); c.moveTo(-24, 0); c.lineTo(-16, -4.5); c.lineTo(-13, 0); c.lineTo(-16, 4.5); c.closePath(); c.fill();
    } else if (kind === "bolt") {
      glowC(c, 14, 0, 16, "240,212,142", 0.55);
      c.strokeStyle = "#704f2c"; c.lineWidth = 3.8; c.beginPath(); c.moveTo(-30, 0); c.lineTo(17, 0); c.stroke();
      c.fillStyle = "#e6ecee"; c.beginPath(); c.moveTo(25, 0); c.lineTo(14, -6); c.lineTo(14, 6); c.closePath(); c.fill();
    } else if (kind === "axe") {
      c.rotate(x / 8);
      c.strokeStyle = "#6a4726"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.stroke();
      c.fillStyle = "#cfd6d4"; c.beginPath(); c.moveTo(6, -2); c.quadraticCurveTo(17, -12, 18, 1); c.quadraticCurveTo(14, 8, 6, 3); c.fill();
    } else if (kind === "acid") {
      glowC(c, 0, 0, 26, "140,236,104", 0.78);
      c.fillStyle = "#9be86a"; c.beginPath(); c.ellipse(0, 0, 11, 7.5, 0, 0, 7); c.fill();
      c.fillStyle = "#e0ffc4"; c.beginPath(); c.arc(-3, -2, 2.8, 0, 7); c.fill();
      c.fillStyle = "#7fd450"; c.beginPath(); c.arc(-13, 2, 3, 0, 7); c.arc(-20, -1, 2, 0, 7); c.fill();
    } else if (kind === "charge") {
      c.rotate(x / 13);
      c.fillStyle = "#6b4a2c"; c.fillRect(-10, -4.5, 20, 9);
      c.fillStyle = "#3c2a18"; c.fillRect(-10, -4.5, 3.5, 9); c.fillRect(6.5, -4.5, 3.5, 9);
      c.strokeStyle = "#dfca9e"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, 0); c.quadraticCurveTo(15, -7, 19, -4); c.stroke();
      glowC(c, 19, -4, 15, "255,228,140", 0.95);
    } else if (kind === "stone") {
      c.fillStyle = "#9c988f"; c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fill();
    } else if (kind === "boulder") {
      c.rotate(x / 28);
      const g = c.createRadialGradient(-5, -5, 2, 0, 0, 16); g.addColorStop(0, "#c8c2b6"); g.addColorStop(1, "#4d4a44");
      c.fillStyle = g; c.beginPath(); c.moveTo(15, 0);
      for (let i = 1; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 13 + ((i * 7) % 4); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill();
    } else if (kind === "skull") {
      glowC(c, 0, 0, 28, "195,155,255", 0.68);
      c.fillStyle = "#e6dec8"; c.beginPath(); c.arc(0, 0, 9.5, 0, 7); c.fill();
      c.fillStyle = "#261c34"; c.beginPath(); c.arc(-3.2, -1, 2.2, 0, 7); c.arc(3.2, -1, 2.2, 0, 7); c.fill();
    }
    c.restore();
  }

  function zig(c, x0, y0, x1, y1, R, n, j) {
    c.beginPath(); c.moveTo(x0, y0);
    for (let i = 1; i < n; i++) {
      const f = i / n;
      c.lineTo(x0 + (x1 - x0) * f + (R() - 0.5) * j, y0 + (y1 - y0) * f + (R() - 0.5) * j * 0.45);
    }
    c.lineTo(x1, y1);
  }

  // Damage-type impact FX (0% red: emerald, gold, ivory, frost, royal lilac, green ichor)
  function dtFx(c, dt, e, x, y, gy, P, lite) {
    if (!dt || e < 0) return;
    const k = e / 420, a = Math.max(0, 1 - k);
    if (a <= 0.01) return;
    c.save();
    if (dt === "slash") {
      const sw = eOut(clamp(e / 220, 0, 1));
      drawCrescentSlash(c, x - 6, y + 4, 62, -1.45, -1.45 + 2.65 * sw, 18 * a, "246,206,110", a);
    } else if (dt === "pierce") {
      c.globalCompositeOperation = "lighter";
      const L = 76 * eOut(clamp(e / 180, 0, 1));
      c.strokeStyle = `rgba(255,250,232,${a})`; c.lineWidth = 4.2 * a + 0.6;
      c.beginPath(); c.moveTo(x - L * 0.65, y - L * 0.16); c.lineTo(x + L * 0.72, y + L * 0.16); c.stroke();
      c.strokeStyle = `rgba(246,206,110,${0.85 * a})`; c.lineWidth = 2.4 * a;
      c.beginPath(); c.arc(x, y, 16 + 52 * eOut(k), 0, 7); c.stroke();
    } else if (dt === "blunt") {
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = `rgba(232,216,174,${0.8 * a})`; c.lineWidth = 3.5 * a;
      c.beginPath(); c.ellipse(x, gy - 6, 26 + 76 * eOut(k), 8 + 18 * eOut(k), 0, 0, 7); c.stroke();
      c.strokeStyle = `rgba(255,244,205,${0.75 * a})`; c.lineWidth = 2 * a;
      c.beginPath(); c.arc(x, y, 14 + 48 * eOut(k), 0, 7); c.stroke();
    } else if (dt === "fire") {
      // Emerald-gold tavern fire (0% red!)
      c.globalCompositeOperation = "lighter";
      glowC(c, x, y, 64 * (0.6 + 0.6 * k), "246,210,112", 0.85 * a);
      glowC(c, x, y - 16 * k, 42 * (0.5 + 0.5 * k), "127,227,162", 0.65 * a);
    } else if (dt === "frost") {
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = `rgba(196,238,255,${0.92 * a})`; c.lineWidth = 2.4 * a + 0.5;
      const r = 18 + 54 * eOut(k);
      for (let i = 0; i < 6; i++) {
        const an = (i / 6) * Math.PI * 2 + 0.25;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); c.stroke();
      }
      glowC(c, x, y, 52, "172,232,255", 0.6 * a);
    } else if (dt === "light") {
      c.globalCompositeOperation = "lighter";
      const R = rng(73 + Math.floor(e / 45));
      c.strokeStyle = `rgba(150,242,188,${0.9 * a})`; c.lineWidth = 4.2 * a;
      zig(c, x - 34, y - 140, x, y + 6, R, 7, 30); c.stroke();
      c.strokeStyle = `rgba(255,252,236,${0.95 * a})`; c.lineWidth = 1.8 * a;
      zig(c, x - 34, y - 140, x, y + 6, R, 7, 16); c.stroke();
      glowC(c, x, y, 56, "150,242,188", 0.42 * a);
    } else if (dt === "holy") {
      c.globalCompositeOperation = "lighter";
      const pg = c.createLinearGradient(x - 36, 0, x + 36, 0);
      pg.addColorStop(0, "rgba(255,244,196,0)"); pg.addColorStop(0.5, `rgba(255,244,196,${0.62 * a})`); pg.addColorStop(1, "rgba(255,244,196,0)");
      c.fillStyle = pg; c.fillRect(x - 36, 20, 72, gy - 14);
      glowC(c, x, y, 66, "255,232,148", 0.75 * a);
    } else if (dt === "dark") {
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = `rgba(198,154,255,${0.88 * a})`; c.lineWidth = 3.2 * a;
      c.beginPath(); c.arc(x, y, 20 + 62 * eOut(k), 0, 7); c.stroke();
      glowC(c, x, y, 62, "180,130,246", 0.72 * a);
    } else if (dt === "acid") {
      c.globalCompositeOperation = "lighter";
      glowC(c, x, y, 56, "148,236,104", 0.78 * a);
      c.strokeStyle = `rgba(192,255,146,${0.85 * a})`; c.lineWidth = 2.6 * a;
      c.beginPath(); c.arc(x, y, 16 + 48 * eOut(k), 0, 7); c.stroke();
    }
    if (P && P.length && !lite) {
      c.globalCompositeOperation = "lighter";
      const col = dt === "frost" ? "196,238,255" : dt === "dark" ? "198,154,255" : dt === "acid" ? "150,236,110" : dt === "light" ? "148,242,186" : "255,228,144";
      for (const p of P) {
        const px = x + p[0] * k * 84, py = y + p[1] * k * 84 + 24 * k * k;
        c.fillStyle = `rgba(${col},${a * 0.88})`;
        c.beginPath(); c.arc(px, py, Math.max(0.8, p[2] * a), 0, 7); c.fill();
      }
    }
    c.restore();
  }

  function mkDtP(dt, n) {
    const R = rng(dt.charCodeAt(0) * 31 + n), out = [];
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, sp = 0.4 + R() * 0.9;
      out.push([Math.cos(a) * sp, Math.sin(a) * sp - 0.35, 2 + R() * 3.2]);
    }
    return out;
  }

  // ---------------- particles ----------------
  function mkBurst(seed, n, x, y, t0, o) {
    const R = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const a = (o.a0 || 0) + (R() - 0.5) * (o.spread || Math.PI * 2);
      const sp = (o.v || 6) * (0.45 + R() * 0.75);
      out.push({
        x: x + (R() - 0.5) * (o.jx || 0), y: y + (R() - 0.5) * (o.jy || 0),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: (o.r || 3) * (0.6 + R() * 0.8), t0: t0 + R() * (o.stagger || 0),
        life: (o.life || 500) * (0.7 + R() * 0.5),
        streak: !!o.streak, grow: o.grow || 0, al: o.al || 1
      });
    }
    return out;
  }
  function burst(c, list, t, rgb, grav, add) {
    if (!list || !list.length) return;
    c.save(); if (add) c.globalCompositeOperation = "lighter";
    for (const p of list) {
      const e = t - p.t0; if (e < 0 || e > p.life) continue;
      const k = e / p.life, al = (1 - k) * p.al;
      const dt = e / 16.6, x = p.x + p.vx * dt, y = p.y + p.vy * dt + 0.5 * (grav || 0) * dt * dt;
      c.fillStyle = `rgba(${rgb},${al})`;
      if (p.streak) {
        c.strokeStyle = `rgba(${rgb},${al})`; c.lineWidth = Math.max(1, p.r * (1 - k * 0.5));
        c.lineCap = "round";
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * 2.4, y - p.vy * 2.4); c.stroke();
      } else {
        const pr = Math.max(0.6, p.r * (1 + k * p.grow));
        if (pr < 3.5) { c.beginPath(); c.arc(x, y, pr, 0, 7); c.fill(); }
        else { const pa = c.globalAlpha; c.globalAlpha = pa * al * 0.75; c.drawImage(glowSprite(rgb), x - pr, y - pr, pr * 2, pr * 2); c.globalAlpha = pa; }
      }
    }
    c.restore();
  }

  // ---------------- d20 helper (exact emerald 3D d20 via OnyxDice) ----------------
  function dieSpin(value, k, seed) {
    const D = window.OnyxDice, R = rng(seed || (value * 17 + 91));
    if (!D || !D.orientFor) return { M: null, bounce: Math.abs(Math.sin(k * Math.PI * 3)) * 18 * (1 - k) };
    const ax = [0.85 + R() * 0.4, R() - 0.5, 0.25 + R() * 0.3], spins = 4.4 * Math.PI * 2, e = 1 - Math.pow(1 - clamp(k, 0, 1), 2.2);
    return { M: D.mul(D.orientFor(value), D.axisAngle(ax, spins * (1 - e))), bounce: Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 20, e };
  }
  function drawDie(c, x, y, size, M, tint, glow) {
    const D = window.OnyxDice; if (!D || !M) return;
    c.save();
    const pa = c.globalAlpha;
    c.globalAlpha = pa * 0.55; c.drawImage(glowSprite("0,0,0"), x - size, y + size * 0.8, size * 2, size * 0.7);
    if (glow) { c.globalAlpha = pa * 0.52; c.drawImage(glowSprite("240,212,142"), x - size * 1.8, y - size * 1.8, size * 3.6, size * 3.6); }
    c.globalAlpha = pa;
    D.draw(c, M, x, y, size, { dpr: kScale, tint: tint || [24, 118, 74] });
    c.restore();
  }
  function dieCaption(c, x, y, text, fs) {
    c.save(); c.font = `700 ${fs || 15}px Cinzel, Georgia, serif`;
    const tw = c.measureText(text).width + 24, th = (fs || 15) + 10;
    const bx = x - tw / 2, by = y;
    c.fillStyle = "rgba(7,16,11,0.92)"; rr(c, bx, by, tw, th, 6); c.fill();
    c.strokeStyle = "rgba(240,212,142,0.72)"; c.lineWidth = 1.2; rr(c, bx, by, tw, th, 6); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f4e6c2";
    c.fillText(text, x, by + th / 2 + 0.5);
    c.restore();
  }

  // ---------------- main battle scene player ----------------
  // 7.8.3: figure sheets load lazily. If a fighter's painted sheet is still streaming in, wait briefly (max ~600 ms)
  // so the scene bakes the painted miniature instead of the plain fallback sculpt.
  const artPending = (U) => { try { const s = U && U.art && U.art(null); return !!s && s.art === false; } catch (e) { return false; } };
  B.play = async function (info) {
    setup();
    for (let i = 0; i < 12 && (artPending(info.a) || artPending(info.d)); i++) await new Promise((r) => setTimeout(r, 50));
    return new Promise((resolve) => {
      const spd = Math.max(0.5, info.speed || 1);
      size();
      const GY = W < 700 ? 320 : 316;
      const scene = getScenery(info);
      const isHeal = info.kind === "heal" || info.motion === "heal";
      const hit = !isHeal && (info.kind === "hit" || info.kind === "crit");
      const crit = !isHeal && info.kind === "crit";
      const M = isHeal ? "heal" : (info.motion || "melee");
      const ranged = ["arrow", "bolt", "throw", "sling", "spell", "siege", "tower", "ballista", "cart", "gun", "acid", "lob", "heal"].includes(M);
      const hasDice = !isHeal && info.roll >= 1 && window.OnyxDice;
      const delay = hasDice ? 500 : 0;

      // 7.8.2 Snappier timing (~15% shorter than 7.8 while keeping crit slow-mo weighty!)
      const T = {
        in: 170,
        dice0: hasDice ? 110 : 0,
        diceLand: hasDice ? 640 : 0,
        wind: 390 + delay,
        imp: (isHeal ? 820 : ranged ? (M === "siege" || M === "cart" || M === "lob" ? 1080 : M === "gun" ? 780 : 940) : (M === "charge" ? 840 : M === "swoop" ? 860 : 770)) + delay,
      };
      T.drain = T.imp + 60;
      T.drainEnd = T.imp + 460;
      T.fall = T.drainEnd + 45;
      T.end = (info.killed ? T.fall + 440 : T.drainEnd + 270) - (crit ? 70 : 0);
      T.out = T.end + 170;

      // Crit slow-mo + hit-stop freeze around impact
      const SL0 = T.imp - 130, SL1 = T.imp + 130, SLK = 0.45;
      const warp = (r) => !crit || r <= SL0 ? r : r <= SL0 + (SL1 - SL0) / SLK ? SL0 + (r - SL0) * SLK : r - (SL1 - SL0) * (1 / SLK - 1);
      const unwarp = (tt) => !crit || tt <= SL0 ? tt : tt <= SL1 ? SL0 + (tt - SL0) / SLK : tt + (SL1 - SL0) * (1 / SLK - 1);

      const AX = W * 0.27, DX = W * 0.73;
      const hpA = { now: info.a.hp0, trail: info.a.hp0 }, hpD = { now: info.d.hp0, trail: info.d.hp0 };
      const fired = {};
      const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };

      const bakedA = bakeUnit(info.a, info.a.face === -1, info.a.face ? 0 : 1, scene);
      const bakedD = bakeUnit(info.d, info.d.face === 1, info.d.face ? 0 : -1, scene);
      const pw0 = W / 2 - 20;
      const MIR = !!info.mirror;
      const plateA = bakePlate(pw0, info.a, MIR);
      const plateD = bakePlate(pw0, info.d, !MIR);

      let t0 = 0, done = false, raf = 0;
      clearTimeout(hideT); el.classList.remove("bt-out"); el.hidden = false; B.active = true; document.body.classList.add("bt-on");

      const finish = () => {
        if (done) return; done = true; cancelAnimationFrame(raf); B.active = false; skipFn = null;
        if (info.hold) { resolve(); return; }
        el.classList.add("bt-out");
        hideT = setTimeout(() => { el.hidden = true; el.classList.remove("bt-out"); document.body.classList.remove("bt-on"); }, 140);
        resolve();
      };
      B.phase = hasDice ? "rolling" : "action"; B.roll = info.roll || 0; B.need = info.need || 0;

      let skipped = false;
      skipFn = () => {
        if (skipped || !hasDice) { finish(); return; }
        skipped = true;
        const now = performance.now();
        t0 = now - unwarp(Math.max(T.drainEnd, T.imp + 180)) / spd;
        B.phase = "result";
        setTimeout(finish, 320);
      };

      const JL = window.OnyxJuice && window.OnyxJuice.on && !window.OnyxJuice.on();
      const rain = scene.rain ? Array.from({ length: JL ? 40 : 85 }, (_, i) => { const R = rng(i + 5); return [R() * W, R() * H, 10 + R() * 10, 0.6 + R() * 0.5]; }) : null;
      const motes = Array.from({ length: JL ? 8 : (scene.night ? 16 : 20) }, (_, i) => { const R = rng(i * 7 + 3); return [R() * W, 110 + R() * 220, 0.7 + R() * 1.5, R() * 6.28]; });
      const mistBands = scene.mist ? Array.from({ length: 6 }, (_, i) => { const R = rng(i * 13 + 1); return [R() * W, 185 + R() * 135, 130 + R() * 140, R()]; }) : null;

      const hx0 = DX - 26, hy0 = GY - 98;
      const sparks = hit ? mkBurst(17, JL ? 8 : (crit ? 14 : 12), hx0, hy0, T.imp, { v: crit ? 13.5 : 9.8, r: 2.8, life: 500, streak: true, a0: -Math.PI * 1.15, spread: Math.PI * 1.65 }) : [];
      const chargeP = mkBurst(19, JL ? 6 : 14, AX + 18, GY - 90, T.wind - 200, { v: 3.4, r: 2.6, life: 250, a0: -Math.PI * 0.9, spread: Math.PI * 0.8, jx: 38, jy: 46, stagger: 80 });
      const ichorHit = hit && info.d.ichor ? mkBurst(23, JL ? 12 : (crit ? 36 : 22), hx0 + 10, hy0, T.imp, { v: crit ? 9.2 : 6.6, r: 3.6, life: 620, a0: -Math.PI * 1.1, spread: Math.PI * 1.5, jx: 18, jy: 22 }) : [];
      const gunSmoke = M === "gun" ? mkBurst(25, 14, AX + 74, GY - 142, T.imp - 100, { v: 3.2, r: 13, life: 580, a0: -Math.PI * 0.5, spread: Math.PI * 0.9, grow: 1.5, al: 0.42 }) : [];
      const dust = mkBurst(29, 10, DX + 10, GY + 2, T.imp + 30, { v: 2.3, r: 9, life: 640, a0: -Math.PI, spread: Math.PI, jx: 56, grow: 1, al: 0.36 });
      const dustA = mkBurst(31, 8, AX - 8, GY + 2, T.wind, { v: 1.8, r: 8, life: 520, a0: -Math.PI, spread: Math.PI, jx: 38, grow: 1, al: 0.32 });
      const embers = (M === "spell" || M === "heal") ? mkBurst(37, JL ? 10 : 24, DX - 12, GY - 86, T.imp, { v: 4.2, r: 2.6, life: 740, a0: -Math.PI * 0.5, spread: Math.PI * 1.6, jx: 34, jy: 38, stagger: 110 }) : [];
      const fallDust = info.killed ? mkBurst(43, 12, DX, GY + 4, T.fall + 240, { v: 2.6, r: 10, life: 720, a0: -Math.PI, spread: Math.PI, jx: 78, grow: 1, al: 0.35 }) : [];
      const motesD = info.killed ? mkBurst(47, JL ? 18 : 54, DX, GY - 76, T.fall, { v: 3.5, r: 3.3, life: 1020, a0: -Math.PI * 1.05, spread: Math.PI * 1.15, jx: 68, jy: 82, stagger: 280 }) : [];
      const dtP = hit && info.dt ? mkDtP(info.dt, JL ? 6 : info.dt === "fire" ? 18 : 12) : [];
      const psparks = hit && info.parry ? mkBurst(53, 28, hx0 - 28, hy0 - 6, T.imp, { v: 10.5, r: 2.0, life: 400, streak: true, a0: -Math.PI * 1.25, spread: Math.PI * 1.5 }) : [];

      const foeSide = info.a.team === "e";
      const seatT = (info.a.seat && TEAMC[info.a.seat]) || TEAMC[info.a.team] || TEAMC.p;
      const spellRgb = isHeal ? "132,238,168" : (info.dt === "dark" || (foeSide && info.a.ichor)) ? "198,154,255" : info.dt === "frost" ? "172,232,255" : info.dt === "holy" ? "255,232,148" : (info.glow || seatT[4]);
      const sCol = M === "spell" || M === "heal" ? spellRgb : M === "acid" ? "150,236,110" : seatT[4];

      function frame(now) {
        if (done) return;
        if (!t0) t0 = now;
        const raw = (now - t0) * spd;
        let t = warp(raw);
        if (window.__onyxImpHold != null && t >= T.imp + window.__onyxImpHold) { t = T.imp + window.__onyxImpHold; window.__onyxShotHeld = 1; }
        if (window.__onyxShotHold != null && t >= T.wind + window.__onyxShotHold) { t = T.wind + window.__onyxShotHold; window.__onyxShotHeld = 1; }

        // Brief hit-stop freeze on solid hits so impact reads with crisp weight
        const hsLen = crit ? 70 : (hit ? 38 : 0);
        const tAnim = (hit && t > T.imp && t < T.imp + hsLen) ? T.imp + (t - T.imp) * 0.15 : t;

        // Cinematic camera push-in, tracking & damped shake
        const zoomIn = 0.045 * ease(seg(t, 0, T.wind)) + (crit ? 0.17 : 0.095) * ease(seg(t, T.wind, T.imp + 60)) - (crit ? 0.07 : 0.04) * ease(seg(t, T.imp + 240, T.end));
        const zoom = 1 + clamp(zoomIn, 0, 0.22);
        const panTo = (DX - W / 2) * 0.42 * ease(seg(t, T.wind, T.imp + 40)) * (1 - 0.3 * ease(seg(t, T.drainEnd, T.end)));
        const shT = (hit && t >= T.imp) ? seg(t, T.imp, T.imp + (crit ? 340 : 210)) : 0;
        const shMag = (hit && shT > 0 && shT < 1) ? (crit ? 14 : info.killed ? 11 : 6.5) * (1 - shT) : 0;
        const shX = shMag ? Math.sin(t * 0.13) * shMag : 0;
        const shY = shMag ? Math.cos(t * 0.17) * shMag * 0.55 : 0;

        const c = cx;
        const cam = (p) => {
          c.setTransform(kScale, 0, 0, kScale, 0, 0);
          if (MIR) { c.translate(W, 0); c.scale(-1, 1); }
          c.translate(W / 2 + shX * p, H * 0.52 + shY * p);
          c.scale(1 + (zoom - 1) * p, 1 + (zoom - 1) * p);
          c.translate(-W / 2 - panTo * p, -H * 0.52);
        };
        const unflip = (x) => { if (!MIR) return; c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); };

        // 1. Far parallax layer
        c.setTransform(kScale, 0, 0, kScale, 0, 0);
        if (scene.back) {
          cam(0.45);
          c.drawImage(scene.back.img, -(scene.back.w - W) / 2, 0, scene.back.w, H);
        } else {
          c.drawImage(scene.img, 0, 0, W, H);
        }

        // 2. Mid parallax layer (volumetric sunbeams / moonbeams / mist horizon)
        if (scene.mid) {
          cam(0.76);
          c.drawImage(scene.mid.img, -(scene.mid.w - W) / 2, 0, scene.mid.w, H);
        }
        if (mistBands) {
          cam(0.82);
          c.save();
          for (const mb of mistBands) {
            const mx = ((mb[0] + now * (0.012 + mb[3] * 0.01)) % (W + 240)) - 120;
            glowC(c, mx, mb[1], mb[2], "205,232,218", 0.10);
          }
          c.restore();
        }

        // Emerald Storm sky flash on impact
        if (scene.storm && hit && t >= T.imp && t < T.imp + 160) {
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter";
          c.fillStyle = `rgba(150,242,190,${0.16 * (1 - (t - T.imp) / 160)})`;
          c.fillRect(0, 0, cv.width, cv.height);
          c.restore();
        }

        // 3. Stage layer (fighters + VFX)
        cam(1);

        // Attacker motion (gentle idle breath, anticipation crouch, snappy lunge, follow-through)
        let ax = AX, ay = GY, arot = 0, asx = 1, asy = 1, aAir = 0;
        const idleBreath = Math.sin(tAnim * 0.0055) * 0.018;
        asx -= idleBreath * 0.5; asy += idleBreath;
        const w = seg(tAnim, T.wind - 220, T.wind);
        const go = seg(tAnim, T.wind, T.imp);
        const ret = seg(tAnim, T.imp + 150, T.imp + 480);

        if (!ranged) {
          const crouch = M === "charge" ? Math.sin(w * Math.PI) : 0;
          const reach = (DX - AX) - 108;
          ax = AX - 22 * Math.sin(w * Math.PI) + reach * (eOut(go) - eIn(ret) * 0.85);
          if (M === "swoop") { aAir = 66 * Math.sin(go * Math.PI); ay = GY - aAir; }
          else if (M === "charge") { aAir = 14 * Math.sin(go * Math.PI); ay = GY - aAir; }
          arot = -0.09 * Math.sin(w * Math.PI) + (M === "charge" ? 0.17 : 0.14) * Math.sin(go * Math.PI);
          if (go > 0 && go < 1) { asx = 1 + 0.10 * Math.sin(go * Math.PI); asy = 1 - 0.07 * Math.sin(go * Math.PI); }
          else if (tAnim >= T.imp && tAnim < T.imp + 180) { const k = 1 - (tAnim - T.imp) / 180; asx = 1 - 0.08 * k; asy = 1 + 0.06 * k; }
          else if (w > 0 && go === 0) { asx = 1 - 0.05 * w - 0.06 * crouch; asy = 1 + 0.05 * w + 0.05 * crouch; }
        } else if (w > 0 && tAnim < T.wind + 200) {
          const k = Math.sin(seg(tAnim, T.wind - 200, T.wind + 200) * Math.PI);
          asx = 1 - 0.05 * k; asy = 1 + 0.05 * k;
          ax = AX - 10 * k;
        }
        if (info.kind === "fumble" && tAnim > T.imp - 70) arot = -0.26 * Math.sin(seg(tAnim, T.imp - 70, T.imp + 360) * Math.PI);

        // Defender motion (crisp recoil + squash-stretch on hit, dodge sidestep + afterimage on miss, lift on heal)
        let dx = DX, dy = GY, drot = 0, dal = 1, white = false, dsx = 1, dsy = 1, dAir = 0;
        dsx -= idleBreath * 0.4; dsy += idleBreath * 0.8;
        if (hit && t >= T.imp && t < T.imp + 45) white = true; // 7.8.3: shorter flash so the painted defender stays readable
        if (hit) {
          const k = seg(tAnim, T.imp, T.imp + 340);
          const rk = seg(tAnim, T.imp, T.imp + 130);
          dx += (crit || info.killed ? 46 : 28) * Math.sin(k * Math.PI) * (1 - k * 0.25) + (crit || info.killed ? 15 : 8) * (1 - rk) * (rk > 0 ? 1 : 0);
          drot += (crit ? 0.18 : 0.10) * Math.sin(k * Math.PI);
          if (k > 0 && k < 0.55) { dsx = 1 - 0.13 * Math.sin(k * 1.8 * Math.PI); dsy = 1 + 0.09 * Math.sin(k * 1.8 * Math.PI); }
        } else if (!isHeal) {
          dx += 48 * Math.sin(seg(tAnim, T.imp - 110, T.imp + 290) * Math.PI);
        } else {
          // Gentle joyful lift during heal
          const hk = seg(tAnim, T.imp, T.imp + 420);
          dAir = 10 * Math.sin(hk * Math.PI); dy = GY - dAir;
        }
        if (info.killed && t > T.fall) {
          const k = seg(t, T.fall, T.fall + 420);
          drot = 0.48 * ease(k); dy += 18 * ease(k); dal = 1 - ease(k);
        }

        // Sound cues
        const GUN0 = T.imp - 105;
        if (hasDice && t >= T.dice0) once("dice", () => info.sfx && info.sfx("dice"));
        if (hasDice && t >= T.diceLand) once("dland", () => info.sfx && info.sfx("land"));
        if (M === "gun" && t >= GUN0) once("bang", () => info.sfx && info.sfx("gun"));
        if (t >= T.wind) once("launch", () => info.sfx && M !== "gun" && info.sfx(M === "spell" || M === "heal" ? "spell" : M === "acid" ? "acid" : M === "lob" ? "swing" : ["arrow", "bolt", "tower", "ballista", "sling", "throw"].includes(M) ? "arrow" : "swing"));
        if (t >= T.imp) once("imp", () => info.sfx && info.sfx(isHeal ? "heal" : crit ? "crit" : hit ? "hit" : "miss"));
        if (info.killed && t >= T.fall) once("fall", () => info.sfx && info.sfx("fall"));

        // Rotating caster rune circle under spellcaster / healer
        if ((M === "spell" || M === "heal") && t >= T.wind - 220 && t < T.imp + 380) {
          const ra = seg(t, T.wind - 220, T.wind) * (1 - seg(t, T.imp + 120, T.imp + 380));
          drawRuneCircle(c, ax, GY + 2, 64, 18, t * 0.0028, spellRgb, ra);
          if (M === "heal" && t >= T.imp - 60) {
            const ha = seg(t, T.imp - 60, T.imp + 60) * (1 - seg(t, T.imp + 260, T.imp + 520));
            drawRuneCircle(c, DX, GY + 2, 70, 20, -t * 0.0032, "248,224,138", ha);
          }
        }

        // Subtle lunge speed-lines behind melee attacker
        if (!ranged && go > 0.12 && go < 0.96) {
          const sa = Math.sin(go * Math.PI) * 0.55;
          c.save(); c.globalCompositeOperation = "lighter";
          c.strokeStyle = `rgba(${sCol},${sa})`; c.lineWidth = 2.4; c.lineCap = "round";
          for (let i = 0; i < 4; i++) {
            const ly = GY - 48 - i * 28, lx = ax - 26 - i * 12;
            c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx - 48 - i * 10, ly); c.stroke();
          }
          c.restore();
        }

        // Dodge afterimage ghost on Miss
        if (!hit && !isHeal && t >= T.imp - 90 && t < T.imp + 240) {
          const ga = 0.34 * Math.sin(seg(t, T.imp - 90, T.imp + 240) * Math.PI);
          drawUnit(c, info.d, DX, GY, GY, { baked: bakedD, alpha: ga, noShadow: true });
        }

        // Ground dust under feet
        burst(c, dustA, t, scene.night ? "95,112,108" : "188,172,138", -0.04);
        burst(c, dust, t, scene.night ? "95,112,108" : "188,172,138", -0.03);

        // Draw Defender & Attacker (attacker in front during melee lunge)
        drawUnit(c, info.d, dx, dy, GY, { baked: bakedD, rot: drot, alpha: dal, white, sx: dsx, sy: dsy, air: dAir });
        drawUnit(c, info.a, ax, ay, GY, { baked: bakedA, rot: arot, sx: asx, sy: asy, air: aAir });

        // Wind-up charge aura + motes
        if (t >= T.wind - 220 && t < T.wind + 140) {
          const ca = Math.sin(seg(t, T.wind - 220, T.wind + 140) * Math.PI);
          glowC(c, ax + 16, GY - 92, 48, sCol, ca * 0.42);
          burst(c, chargeP, t, sCol, -0.08, true);
        }

        // Ranged projectiles & trails
        if (ranged && t >= T.wind && t <= T.imp + 50) {
          const fk = seg(t, T.wind, T.imp);
          if (M === "spell") {
            // Multi-strand arcane energy beam + bolt from caster to target
            const bx0 = ax + 34, by0 = GY - 102, bx1 = DX - 18, by1 = GY - 94;
            const px = lerpN(bx0, bx1, eOut(fk)), py = lerpN(by0, by1, eOut(fk)) - Math.sin(fk * Math.PI) * 28;
            drawProjTrail(c, bx0, by0, px, py, spellRgb, 11, 0.9);
            const R = rng(19 + Math.floor(t / 30));
            c.save(); c.globalCompositeOperation = "lighter";
            c.strokeStyle = `rgba(${spellRgb},0.88)`; c.lineWidth = 3.2;
            zig(c, bx0, by0, px, py, R, 6, 18); c.stroke();
            c.strokeStyle = "rgba(255,252,236,0.92)"; c.lineWidth = 1.4;
            zig(c, bx0, by0, px, py, R, 6, 9); c.stroke();
            c.restore();
            glowC(c, px, py, 26, spellRgb, 0.8);
            glowC(c, px, py, 10, "255,252,238", 0.8);
          } else if (M === "heal") {
            // Rising sanctuary motes arcing from healer to ally
            const bx0 = ax + 24, by0 = GY - 106, bx1 = DX, by1 = GY - 92;
            const px = lerpN(bx0, bx1, ease(fk)), py = lerpN(by0, by1, ease(fk)) - Math.sin(fk * Math.PI) * 58;
            drawProjTrail(c, bx0, by0, px, py, "148,242,186", 9, 0.85);
            glowC(c, px, py, 28, "248,224,138", 0.9);
            glowC(c, px, py, 14, "255,255,240", 0.95);
          } else if (M === "gun") {
            if (t >= GUN0) {
              const gk = seg(t, GUN0, T.imp);
              const mx = ax + 74, my = GY - 134, tx = DX - 20, ty = GY - 96;
              if (gk < 0.35) glowC(c, mx, my, 36 * (1 - gk * 2.5), "255,232,148", 0.95);
              drawProjTrail(c, mx, my, lerpN(mx, tx, gk), lerpN(my, ty, gk), "255,232,148", 4.5, 1 - gk * 0.4);
            }
            burst(c, gunSmoke, t, "186,194,188", -0.05);
          } else {
            const arcH = M === "siege" || M === "cart" || M === "lob" ? 115 : M === "throw" || M === "acid" ? 62 : 34;
            const x0 = ax + 32, y0 = GY - 106, x1 = DX - 16, y1 = GY - 94;
            const px = lerpN(x0, x1, fk), py = lerpN(y0, y1, fk) - Math.sin(fk * Math.PI) * arcH;
            const pk = Math.max(0, fk - 0.14);
            const tx0 = lerpN(x0, x1, pk), ty0 = lerpN(y0, y1, pk) - Math.sin(pk * Math.PI) * arcH;
            const ang = Math.atan2(py - ty0, px - tx0);
            if (fk < 0.25) glowC(c, x0, y0, 22 * (1 - fk * 4), sCol, 0.7);
            drawProjTrail(c, tx0, ty0, px, py, sCol, M === "bolt" || M === "siege" ? 7 : 4.5, 0.85);
            const pkind = M === "bolt" || M === "tower" || M === "ballista" ? "bolt" : M === "throw" ? "axe" : M === "acid" ? "acid" : M === "lob" ? "charge" : M === "sling" ? "stone" : M === "siege" || M === "cart" ? "boulder" : "arrow";
            projectile(c, pkind, px, py, ang);
          }
        }

        // Heal sanctuary pillars + golden sparkle halo at impact
        if (isHeal && t >= T.imp && t < T.imp + 620) {
          const hk = (t - T.imp) / 620, ha = Math.sin(hk * Math.PI);
          c.save(); c.globalCompositeOperation = "lighter";
          const pg = c.createLinearGradient(DX - 52, 0, DX + 52, 0);
          pg.addColorStop(0, "rgba(130,236,168,0)");
          pg.addColorStop(0.5, `rgba(130,236,168,${0.48 * ha})`);
          pg.addColorStop(1, "rgba(130,236,168,0)");
          c.fillStyle = pg; c.fillRect(DX - 52, 48, 104, GY - 42);
          // Rising emerald-gold halo ring
          const hy = GY - 18 - hk * 125;
          c.strokeStyle = `rgba(248,224,138,${0.9 * (1 - hk)})`; c.lineWidth = 3.2 * (1 - hk) + 0.8;
          c.beginPath(); c.ellipse(DX, hy, 52 * (0.85 + 0.25 * hk), 14, 0, 0, 7); c.stroke();
          // Floating golden + sparkles
          for (let i = 0; i < 6; i++) {
            const sx = DX + Math.sin(i * 2.1 + hk * 4) * 38, sy = GY - 30 - ((hk * 130 + i * 26) % 140);
            const sa = (1 - hk) * 0.9;
            c.strokeStyle = `rgba(255,248,214,${sa})`; c.lineWidth = 2;
            c.beginPath(); c.moveTo(sx - 5, sy); c.lineTo(sx + 5, sy); c.moveTo(sx, sy - 5); c.lineTo(sx, sy + 5); c.stroke();
          }
          c.restore();
          burst(c, embers, t, "164,244,188", -0.22, true);
        }

        // Impact VFX (hits & crits)
        if (hit && t >= T.imp) {
          const e = t - T.imp;
          if (e < 440) dtFx(c, info.dt, e, hx0, hy0, GY, dtP, JL);

          // Tapered melee crescent slash (+ secondary cross-slash on Crits!)
          if (!ranged && e < 320) {
            const k = e / 320, fd = 1 - k, sw = eOut(clamp(e / 170, 0, 1));
            drawCrescentSlash(c, hx0 - 8, hy0 + 10, crit ? 76 : 60, -1.5, -1.5 + 2.75 * sw, (crit ? 22 : 16) * fd, sCol, fd);
            if (crit && e > 35) {
              const sw2 = eOut(clamp((e - 35) / 160, 0, 1));
              drawCrescentSlash(c, hx0 + 6, hy0 - 6, 68, 2.2, 2.2 - 2.5 * sw2, 16 * fd, "255,246,204", fd * 0.9);
            }
          }

          // Spell / acid / lob layered runic detonation rings
          if ((M === "spell" || M === "acid" || M === "lob") && e < 540) {
            const cols = M === "acid" ? ["150,236,110", "214,255,180", "120,210,90"] : [spellRgb, "246,214,126", "255,252,236"];
            c.save(); c.globalCompositeOperation = "source-over";
            for (let i = 0; i < 3; i++) {
              const rk = (e - i * 60) / 380; if (rk < 0 || rk > 1) continue;
              const rr3 = 16 + (crit ? 115 : 82) * eOut(rk);
              c.strokeStyle = `rgba(${cols[i]},${0.8 * (1 - rk)})`; c.lineWidth = (3.2 - i * 0.7) * (1 - rk) + 0.6;
              c.beginPath(); c.arc(hx0 + 10, hy0, rr3, 0, 7); c.stroke();
            }
            c.restore();
            burst(c, embers, t, spellRgb, -0.18, true);
          }

          // Clean 8-point diamond crit starburst + expanding shockwave
          if (crit && e < 260) {
            const ck = e / 260, fd = 1 - ck;
            drawCritStarburst(c, hx0, hy0, 30 + 50 * eOut(ck), ck * 0.4, fd);
          }

          // Parry hexagonal ward & crossed-gold clang
          if (info.parry && e < 380) {
            const pk = e / 380, pa = 1 - pk;
            c.save(); c.globalCompositeOperation = "lighter";
            c.strokeStyle = `rgba(248,220,136,${0.92 * pa})`; c.lineWidth = 3 * pa + 0.8;
            const pr = 26 + 34 * eOut(pk);
            c.beginPath();
            for (let i = 0; i < 6; i++) {
              const an = (i / 6) * Math.PI * 2 - Math.PI / 2;
              const px = hx0 - 24 + Math.cos(an) * pr, py = hy0 + Math.sin(an) * pr;
              if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.stroke();
            c.restore();
            burst(c, psparks, t, "255,244,200", 0.28, true);
          }

          burst(c, sparks, t, crit ? "250,222,140" : "240,206,120", 0.32, false);
          if (ichorHit.length) burst(c, ichorHit, t, "142,236,104", 0.26, false);
        }

        // Miss wind-whoosh arcs
        if (!hit && !isHeal && t >= T.imp && t < T.imp + 420) {
          const mk = (t - T.imp) / 420, ma = 0.65 * (1 - mk);
          c.save(); c.strokeStyle = `rgba(240,236,218,${ma})`; c.lineWidth = 2.2; c.lineCap = "round";
          for (let i = 0; i < 3; i++) {
            const wy = GY - 122 + i * 24, wx = DX - 54 - i * 10 - 38 * mk;
            c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx - 18, wy - 6, wx - 36, wy); c.stroke();
          }
          c.restore();
        }

        // Defeat dissolve (gold spirit embers or emerald-green ichor, 0% red)
        if (info.killed) {
          burst(c, fallDust, t, scene.night ? "86,98,96" : "172,156,126", -0.18);
          burst(c, motesD, t, info.d.ichor ? "148,238,108" : "255,224,142", -0.85, true);
          if (t > T.fall && t < T.fall + 460) {
            glowC(c, DX, GY - 72, 92, info.d.ichor ? "140,234,102" : "255,222,138", 0.38 * Math.sin(seg(t, T.fall, T.fall + 460) * Math.PI));
          }
        }

        // Crit gold-white additive screen flash + subtle corner speed-lines
        if (crit && t >= T.imp && t < T.imp + 200) {
          const fk = 1 - (t - T.imp) / 200;
          c.save(); c.setTransform(kScale, 0, 0, kScale, 0, 0);
          c.globalCompositeOperation = "lighter";
          c.fillStyle = `rgba(255,240,192,${0.08 * fk})`;
          c.fillRect(0, 0, W, H);
          c.strokeStyle = `rgba(255,244,204,${0.16 * fk})`; c.lineWidth = 1.5;
          for (let i = 0; i < 10; i++) {
            const an = (i / 10) * Math.PI * 2 + 0.1;
            c.beginPath();
            c.moveTo(W / 2 + Math.cos(an) * W * 0.34, H / 2 + Math.sin(an) * H * 0.34);
            c.lineTo(W / 2 + Math.cos(an) * W * 0.62, H / 2 + Math.sin(an) * H * 0.62);
            c.stroke();
          }
          c.restore();
          cam(1);
        }

        // Ambient motes (golden sun pollen / moonlit fireflies / storm sparks)
        c.save(); c.globalCompositeOperation = "lighter";
        for (const m of motes) {
          const xx = (m[0] + now * 0.011 * m[2]) % W;
          const yy = m[1] + Math.sin(now / 850 + m[3]) * 9;
          const a = scene.night ? 0.45 + 0.45 * Math.sin(now / 320 + m[3]) : 0.36;
          c.fillStyle = scene.storm ? `rgba(150,242,188,${a})` : scene.night ? `rgba(218,242,184,${a})` : `rgba(255,246,204,${a})`;
          c.beginPath(); c.arc(xx, yy, scene.night ? 1.8 : m[2], 0, 7); c.fill();
        }
        c.restore();

        // 4. Near parallax foreground layer
        cam(1.45);
        if (scene.front) c.drawImage(scene.front.img, -(scene.front.w - W) / 2, 0, scene.front.w, H);

        // Diagonal storm rain streaks
        if (rain) {
          c.setTransform(kScale, 0, 0, kScale, 0, 0);
          c.strokeStyle = scene.storm ? "rgba(186,232,216,0.44)" : "rgba(210,224,232,0.40)";
          c.lineWidth = 1.2;
          for (const r of rain) {
            const yy = (r[1] + now * 0.65 * r[3] + 40) % (H + 40) - 20;
            const xx = ((r[0] - now * 0.18) % W + W) % W;
            c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 5, yy + r[2]); c.stroke();
          }
        }

        // Vignette
        c.setTransform(kScale, 0, 0, kScale, 0, 0);
        c.drawImage(scene.vig, 0, 0, W, H);

        // HP bar drain / heal fill
        if (hit || isHeal) {
          const k = seg(t, T.drain, T.drainEnd);
          hpD.now = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(clamp(k * 1.55, 0, 1));
          hpD.trail = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(k);
        }

        // Sleek cinematic letterbox bars (top & bottom, widen slightly on Crits!)
        const barBase = W < 700 ? 0 : 8; // 7.8.3: thinner bars; none on phone portrait so the arena gets the space
        const barIn = ease(seg(t, 0, T.in + 80));
        const barCrit = crit ? 8 * Math.sin(seg(t, T.imp - 100, T.imp + 520) * Math.PI) : 0;
        const bh = Math.round((barBase + barCrit) * barIn);
        if (bh > 1) {
          c.fillStyle = "#050b07";
          c.fillRect(0, 0, W, bh);
          c.fillRect(0, H - bh, W, bh);
          c.fillStyle = "rgba(240,212,142,0.58)";
          c.fillRect(0, Math.max(0, bh - 1.2), W, 1.2);
          c.fillRect(0, H - bh, W, 1.2);
        }

        // Safe-framed damage / heal / miss / parry readout (screen-space X synced to defender, NEVER clipped at top!)
        if (t >= T.imp) {
          const dk = seg(t, T.imp, T.imp + 840);
          const pop = 1 - seg(t, T.imp, T.imp + 200);
          const tx = MIR ? W - DX : DX;
          const phone = W < 700;
          const txt = isHeal ? ("+" + info.dmg) : hit ? String(info.dmg) : info.kind === "fumble" ? "FUMBLE" : "MISS";
          // 7.8.3: big punchy numbers again (at least the pre-7.8.2 size), kept fully inside the frame
          const fs = isHeal ? 58 * (1 + 0.35 * pop * pop) : hit ? (crit ? 84 : 62) * (1 + 0.5 * pop * pop) : 40;
          const labH = (crit || (hit && info.parry)) ? (phone ? 40 : 44) : 0;
          const baseY = clamp(GY - 172 - 22 * eOut(dk), bh + 8 + labH + fs * 0.5, H - 150);
          c.save();
          c.globalAlpha = 1 - seg(t, T.imp + 640, T.imp + 840) * 0.55;
          c.textAlign = "center"; c.textBaseline = "middle";
          c.font = `700 ${Math.round(fs)}px Cinzel, Georgia, serif`;
          c.lineWidth = 7.5; c.strokeStyle = "rgba(4,12,8,0.94)"; c.lineJoin = "round";
          c.strokeText(txt, tx, baseY);
          const tg = c.createLinearGradient(0, baseY - fs / 2, 0, baseY + fs / 2);
          if (isHeal) { tg.addColorStop(0, "#e8ffec"); tg.addColorStop(1, "#6de096"); }
          else if (hit) { tg.addColorStop(0, "#fffbe6"); tg.addColorStop(0.55, "#f7dc8d"); tg.addColorStop(1, crit ? "#e6b446" : "#d4a64a"); }
          else { tg.addColorStop(0, "#f5efde"); tg.addColorStop(1, "#c4baa0"); }
          c.fillStyle = tg; c.fillText(txt, tx, baseY);

          // 7.8.3: big "Critical!" / "Parry!" lettering like before 7.8.2, safely below the top edge
          if (crit || (hit && info.parry)) {
            const label = crit ? "Critical!" : "Parry!";
            const lfs = (phone ? 34 : 38) * (1 + 0.2 * pop);
            const ry = Math.max(bh + 6 + lfs * 0.55, baseY - fs * 0.5 - lfs * 0.62);
            const ltx = clamp(tx, 120, W - 120);
            c.font = `700 ${Math.round(lfs)}px Cinzel, Georgia, serif`;
            c.lineWidth = 7; c.strokeStyle = "rgba(4,12,8,0.94)"; c.strokeText(label, ltx, ry);
            const lg = c.createLinearGradient(0, ry - lfs / 2, 0, ry + lfs / 2);
            lg.addColorStop(0, "#fff6d2"); lg.addColorStop(1, "#e2b04a");
            c.fillStyle = lg; c.fillText(label, ltx, ry);
          }
          c.restore();
        }

        // Defeated / Falls! / Destroyed banner (safe-framed)
        if (info.killed && t >= T.fall + 150) {
          const tx = MIR ? W - DX : DX;
          c.save();
          c.globalAlpha = seg(t, T.fall + 150, T.fall + 340);
          c.textAlign = "center"; c.textBaseline = "middle";
          c.font = "700 22px Cinzel, Georgia, serif";
          const ft = (info.fallText || "Defeated").toUpperCase();
          const fw = c.measureText(ft).width + 32, fy = Math.max(bh + 28, GY - 196);
          c.fillStyle = "rgba(7,16,11,0.9)"; rr(c, tx - fw / 2, fy - 15, fw, 30, 7); c.fill();
          c.strokeStyle = "rgba(240,212,142,0.72)"; c.lineWidth = 1.4; rr(c, tx - fw / 2, fy - 15, fw, 30, 7); c.stroke();
          c.fillStyle = "#f6ebd0"; c.fillText(ft, tx, fy + 1);
          c.restore();
        }

        // Phase & d20 (strictly below top letterbox bar!)
        if (hasDice) {
          if (t < T.diceLand) B.phase = "rolling";
          else if (t < T.wind) B.phase = "landed";
          else if (t < T.imp) B.phase = "action";
          else B.phase = "result";
        } else if (t >= T.imp) B.phase = "result";

        if (hasDice && t >= T.dice0 && t < T.out) {
          const phone = W < 700, k = seg(t, T.dice0, T.diceLand), landed = t >= T.diceLand;
          const spin = dieSpin(info.roll, k, info.roll * 17 + 91);
          const shrink = 1 - 0.34 * ease(seg(t, T.wind - 50, T.wind + 180));
          const sz = (phone ? 42 : 38) * shrink, dx0 = W / 2;
          const dy0 = bh + (phone ? 54 : 58), dy1 = bh + (phone ? 34 : 36);
          const dy = dy0 + (dy1 - dy0) * (1 - (shrink - 0.66) / 0.34);
          const al = 1 - seg(t, T.end, T.out);
          c.save(); c.globalAlpha = al;
          drawDie(c, dx0, dy - (landed ? 0 : spin.bounce), sz, spin.M, info.tint, landed && (crit || info.roll === 20) && t >= T.imp);
          const cap = !landed ? "rolling…" : (info.need ? "needs " + info.need : "");
          if (cap && t < T.imp + 60) {
            c.globalAlpha = al * (1 - seg(t, T.wind + 30, T.imp - 30));
            dieCaption(c, dx0, dy + sz * 1.24, cap, phone ? 17 : 14);
          }
          c.restore();
        }

        // Subtle weather badge in top-left when special weather is active
        if (scene.label && !info.title) {
          c.save(); c.font = "600 12px Cinzel, Georgia, serif";
          const lw = c.measureText(scene.label).width + 20, ly = bh + 10;
          c.fillStyle = "rgba(8,18,12,0.82)"; rr(c, 12, ly, lw, 22, 6); c.fill();
          c.strokeStyle = "rgba(240,212,142,0.52)"; c.lineWidth = 1; rr(c, 12, ly, lw, 22, 6); c.stroke();
          c.fillStyle = "#ebd8a2"; c.textAlign = "left"; c.textBaseline = "middle";
          c.fillText(scene.label, 22, ly + 11.5);
          c.restore();
        }

        // Name plates (sit cleanly just above bottom letterbox bar)
        const plateY = H - plateA.h0 - Math.max(8, bh + 4);
        const dFlash = (hit || isHeal) && t >= T.imp && t < T.imp + 260 ? 1 - (t - T.imp) / 260 : 0;
        if (MIR) {
          plate(c, 12, plateY, pw0, info.d, hpD, false, plateD, dFlash);
          plate(c, W - 12 - pw0, plateY, pw0, info.a, hpA, true, plateA, 0);
        } else {
          plate(c, 12, plateY, pw0, info.a, hpA, false, plateA, 0);
          plate(c, W - 12 - pw0, plateY, pw0, info.d, hpD, true, plateD, dFlash);
        }

        // Optional title banner (e.g., Counterattack)
        if (info.title) {
          c.save(); c.textAlign = "center"; c.textBaseline = "middle";
          c.font = "700 16px Cinzel, Georgia, serif";
          const tw = c.measureText(info.title).width + 28, tx = info.chained ? 12 + tw / 2 : W / 2, ty = bh + 22;
          c.fillStyle = "rgba(8,18,12,0.88)"; rr(c, tx - tw / 2, ty - 13, tw, 26, 6); c.fill();
          c.strokeStyle = "rgba(240,212,142,0.68)"; c.lineWidth = 1.2; rr(c, tx - tw / 2, ty - 13, tw, 26, 6); c.stroke();
          c.fillStyle = "#f3dc9a"; c.fillText(info.title, tx, ty + 0.5);
          c.restore();
        }

        // Fade in / out
        const fi = info.chained ? 0 : 1 - seg(t, 0, T.in), fo = info.hold ? 0 : seg(t, T.end, T.out);
        if (fi > 0 || fo > 0) {
          c.fillStyle = `rgba(4,8,6,${Math.max(fi, fo)})`;
          c.fillRect(0, 0, W, H);
        }
        if (t >= T.out) { finish(); return; }
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);
      // Safety net: never hold the game even if backgrounded
      setTimeout(finish, (T.out + (crit ? (SL1 - SL0) * (1 / SLK - 1) : 0)) / spd + 1400);
    });
  };

  B.durationHint = 2350;
  B.close = function () {
    if (B.active || !el || el.hidden) return;
    el.classList.add("bt-out");
    hideT = setTimeout(() => { el.hidden = true; el.classList.remove("bt-out"); document.body.classList.remove("bt-on"); }, 140);
  };
})();
