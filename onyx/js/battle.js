/* O'Neills Onyx: Fire Emblem style battle scenes. Purely presentational: the attack is already resolved when a scene
   starts, and the scene only shows that result (who, hit/miss/crit, damage, HP before and after, a fall).
   It never touches game state or Math.random, so dice, online sync, replays, ranked, Undo and sims are unchanged.
   Any tap, click, key or controller button skips it. */
(function () {
  const B = (window.OnyxBattle = { active: false });
  let W = 800; const H = 450; // logical scene size; portrait phones use a narrower stage so pieces stay big
  let el = null, cv = null, cx = null, skipFn = null, kScale = 1;
  // a small deterministic generator for scenery (never Math.random)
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
    const dpr = Math.min(2, window.devicePixelRatio || 1);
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
  function scenery(info) {
    const c = document.createElement("canvas"); c.width = Math.round(W * kScale); c.height = Math.round(H * kScale); const x = c.getContext("2d"); x.scale(kScale, kScale);
    const s = sky(x, info.wx);
    groundHalf(x, info.terrain.a, 0, W / 2 + 40, s.night, 11); groundHalf(x, info.terrain.d, W / 2 - 40, W, s.night, 23);
    const mg = x.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0); mg.addColorStop(0, "rgba(0,0,0,0)"); mg.addColorStop(0.5, "rgba(0,0,0,0.18)"); mg.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = mg; x.fillRect(W / 2 - 60, 245, 120, H);
    if (s.fog) { const fg = x.createLinearGradient(0, 150, 0, H); fg.addColorStop(0, "rgba(220,226,222,0.15)"); fg.addColorStop(0.6, "rgba(220,226,222,0.5)"); fg.addColorStop(1, "rgba(220,226,222,0.2)"); x.fillStyle = fg; x.fillRect(0, 0, W, H); }
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)"); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    return { img: c, rain: s.rain, night: s.night };
  }
  // ---------------- HUD plates ----------------
  const TEAMC = { p: ["#f0d48e", "#2f6c47", "#d2ac5c"], e: ["#e6e0ea", "#4a3566", "#b8b0c2"], n: ["#e8e0cc", "#4a4a40", "#b0a68e"] };
  function plate(c, x, w, U, hp, flip) {
    const T = TEAMC[U.team] || TEAMC.n, y = 372, h = 68;
    c.save();
    c.fillStyle = "rgba(8,12,10,0.82)"; c.strokeStyle = T[2]; c.lineWidth = 2; rr(c, x, y, w, h, 8); c.fill(); c.stroke();
    c.strokeStyle = "rgba(240,212,142,0.25)"; c.lineWidth = 1; rr(c, x + 4, y + 4, w - 8, h - 8, 6); c.stroke();
    c.textAlign = flip ? "right" : "left"; c.textBaseline = "alphabetic";
    const tx = flip ? x + w - 14 : x + 14;
    const pf = W < 700 ? 1.18 : 1;
    c.fillStyle = T[0]; c.font = `600 ${Math.round(19 * pf)}px Cinzel, Georgia, serif`; fitText(c, U.name, tx, y + 25, w - 28);
    c.fillStyle = "rgba(236,228,206,0.8)"; c.font = `italic ${Math.round(14 * pf)}px 'Cormorant Garamond', Georgia, serif`; fitText(c, U.sub || "", tx, y + 43, w - 28);
    // HP bar: gold-green fill, a pale trail where it drains
    const bx = x + 14, bw = w - 80, by = y + 50, bh = 9, f = clamp(hp.now / U.mhp, 0, 1), tr = clamp(hp.trail / U.mhp, 0, 1);
    c.fillStyle = "rgba(0,0,0,0.6)"; rr(c, bx, by, bw, bh, 4); c.fill();
    c.fillStyle = "rgba(255,244,207,0.55)"; rr(c, bx + 1, by + 1, Math.max(0, (bw - 2) * tr), bh - 2, 3); c.fill();
    const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, f < 0.34 ? "#d2a24c" : "#3f9a5e"); g.addColorStop(1, f < 0.34 ? "#f0d48e" : "#8fd08a");
    c.fillStyle = g; rr(c, bx + 1, by + 1, Math.max(0, (bw - 2) * f), bh - 2, 3); c.fill();
    c.textAlign = "right"; c.fillStyle = "#f3ecd8"; c.font = "600 15px Cinzel, Georgia, serif"; c.fillText(`${Math.max(0, Math.round(hp.now))}/${U.mhp}`, x + w - 12, by + 9);
    c.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fitText(c, s, x, y, w) { let fs = parseFloat(c.font.match(/(\d+(\.\d+)?)px/)[1]); const base = c.font; while (c.measureText(s).width > w && fs > 10) { fs -= 1; c.font = base.replace(/\d+(\.\d+)?px/, fs + "px"); } c.fillText(s, x, y); c.font = base; }
  // ---------------- figures ----------------
  function drawUnit(c, U, x, y, o) {
    const s = U.art(o.white ? "white" : null); if (!s) return;
    const k = U.big ? 2.9 : 2.6; // design px -> scene px
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.flip) c.scale(-1, 1);
    c.drawImage(s.img || s, -s.ox * k, -s.oy * k, s.dw * k, s.dh * k);
    c.restore();
  }
  function projectile(c, kind, x, y, ang, side) {
    c.save(); c.translate(x, y); c.rotate(ang);
    if (kind === "arrow") { c.strokeStyle = "#5a4028"; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, 0); c.lineTo(10, 0); c.stroke(); c.fillStyle = "#d9dde0"; c.beginPath(); c.moveTo(14, 0); c.lineTo(8, -3.5); c.lineTo(8, 3.5); c.fill(); c.fillStyle = "#e8e0cc"; c.fillRect(-20, -3, 6, 2); c.fillRect(-20, 1, 6, 2); }
    else if (kind === "bolt") { c.strokeStyle = "#6a4a2a"; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-26, 0); c.lineTo(14, 0); c.stroke(); c.fillStyle = "#cfd4d6"; c.beginPath(); c.moveTo(20, 0); c.lineTo(12, -5); c.lineTo(12, 5); c.fill(); }
    else if (kind === "axe") { c.rotate(performance.now() / 50); c.strokeStyle = "#5a3c22"; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.stroke(); c.fillStyle = "#9a948a"; c.beginPath(); c.moveTo(6, -2); c.quadraticCurveTo(14, -9, 15, 1); c.quadraticCurveTo(12, 6, 6, 3); c.fill(); }
    else if (kind === "stone") { c.fillStyle = "#8a8680"; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); }
    else if (kind === "boulder") { const g = c.createRadialGradient(-5, -5, 2, 0, 0, 14); g.addColorStop(0, "#b0aaa0"); g.addColorStop(1, "#55524c"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); }
    else if (kind === "skull") { c.fillStyle = "#ddd5bf"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); glowC(c, 0, 0, 22, "195,155,255", 0.6); }
    c.restore();
  }
  function glowC(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.5})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // ---------------- the scene ----------------
  // info: { a, d, kind, dmg, crit, killed, motion, terrain:{a,d}, wx, speed, sfx(name) }
  // a/d: { name, sub, team, mhp, hp0, hp1, art(variant) -> sprite, big }
  B.play = function (info) {
    setup();
    return new Promise((resolve) => {
      const spd = Math.max(0.5, info.speed || 1);
      size();
      const scene = scenery(info);
      const hit = info.kind === "hit" || info.kind === "crit", crit = info.kind === "crit";
      const M = info.motion || "melee";
      const ranged = ["arrow", "bolt", "throw", "sling", "spell", "siege", "tower", "ballista", "cart"].includes(M);
      const T = { in: 220, wind: 480, imp: ranged ? (M === "siege" || M === "cart" ? 1250 : 1080) : (M === "charge" ? 980 : M === "swoop" ? 1000 : 900) };
      T.drain = T.imp + 80; T.drainEnd = T.imp + 560; T.fall = T.drainEnd + 60; T.end = (info.killed ? T.fall + 520 : T.drainEnd + 330); T.out = T.end + 200;
      const AX = W * 0.275, DX = W * 0.725, GY = 306;
      const hpA = { now: info.a.hp0, trail: info.a.hp0 }, hpD = { now: info.d.hp0, trail: info.d.hp0 };
      const fired = {};
      const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };
      let t0 = performance.now(), done = false, raf = 0;
      el.hidden = false; B.active = true; document.body.classList.add("bt-on");
      const finish = () => {
        if (done) return; done = true; cancelAnimationFrame(raf); B.active = false; skipFn = null;
        el.classList.add("bt-out"); setTimeout(() => { el.hidden = true; el.classList.remove("bt-out"); document.body.classList.remove("bt-on"); }, 140);
        resolve();
      };
      skipFn = finish;
      const rain = scene.rain ? Array.from({ length: 70 }, (_, i) => { const R = rng(i + 5); return [R() * W, R() * H, 6 + R() * 6]; }) : null;
      function frame(now) {
        if (done) return;
        const t = (now - t0) * spd;
        const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
        // camera: crit zoom and impact shake
        let zoom = 1, shx = 0, shy = 0;
        if (crit) { const z = seg(t, T.imp - 260, T.imp) - seg(t, T.imp + 200, T.imp + 600); zoom = 1 + 0.12 * ease(clamp(z, 0, 1)); }
        if (hit && t > T.imp && t < T.imp + 260) { const k = (1 - (t - T.imp) / 260) * (crit ? 9 : 5); shx = Math.sin(t / 17) * k; shy = Math.cos(t / 23) * k * 0.6; }
        if ((M === "siege" || M === "cart") && t > T.imp && t < T.imp + 300) { shy += Math.sin(t / 15) * 6 * (1 - (t - T.imp) / 300); }
        const fx = (DX + AX) / 2;
        c.setTransform(kScale * zoom, 0, 0, kScale * zoom, kScale * (fx - fx * zoom + shx), kScale * (GY - GY * zoom + shy));
        c.drawImage(scene.img, 0, 0, W, H);
        // attacker motion
        let ax = AX, ay = GY, arot = 0;
        const bobA = Math.sin(now / 420) * 2.5, bobD = Math.sin(now / 470 + 1.3) * 2.5;
        const w = seg(t, T.wind - 200, T.wind), go = seg(t, T.wind, T.imp), back = seg(t, T.imp + 120, T.imp + 480);
        if (M === "melee") { ax = AX - 14 * ease(w) * (1 - go) + (DX - AX - 120) * ease(go) * (1 - ease(back)); }
        else if (M === "charge") { ax = AX - 24 * ease(w) * (1 - go) + (DX - AX - 100) * (go * go) * (1 - ease(back)); ay = GY - Math.abs(Math.sin(go * Math.PI * 4)) * 6 * (1 - back); }
        else if (M === "swoop") { const k = ease(go) * (1 - ease(back)); ax = AX + (DX - AX - 110) * k; ay = GY - Math.sin(clamp(go, 0, 1) * Math.PI) * 100 * (1 - back) - 20 * w * (1 - go); }
        else { ax = AX - 8 * ease(w) * (1 - seg(t, T.wind + 60, T.wind + 200)); }
        if (info.kind === "fumble" && t > T.imp - 80) arot = -0.25 * Math.sin(seg(t, T.imp - 80, T.imp + 400) * Math.PI);
        // defender reaction
        let dx = DX, dy = GY, drot = 0, dal = 1, white = false;
        if (hit && t >= T.imp && t < T.imp + 140) white = true;
        if (hit) dx += 18 * Math.sin(seg(t, T.imp, T.imp + 300) * Math.PI);
        if (!hit) dx += 40 * Math.sin(seg(t, T.imp - 120, T.imp + 320) * Math.PI);
        if (info.killed && t > T.fall) { const k = seg(t, T.fall, T.fall + 480); drot = 0.5 * ease(k); dy += 18 * ease(k); dal = 1 - ease(k); }
        // sound cues
        if (t >= T.wind) once("launch", () => info.sfx && info.sfx(M === "spell" ? "spell" : ["arrow", "bolt", "tower", "ballista", "sling", "throw"].includes(M) ? "arrow" : M === "siege" || M === "cart" ? "swing" : "swing"));
        if (t >= T.imp) once("impact", () => info.sfx && info.sfx(hit ? (M === "siege" || M === "cart" ? "boom" : crit ? "crit" : "hit") : "miss"));
        if (info.killed && t >= T.fall) once("fall", () => info.sfx && info.sfx("land"));
        // shadows + figures (the side further back draws first)
        drawUnit(c, info.d, dx, dy + bobD * (dal), { white, rot: drot, alpha: dal });
        drawUnit(c, info.a, ax, ay + bobA, { flip: true, rot: arot });
        // projectiles and spell light
        if (ranged && t >= T.wind && t < T.imp) {
          const k = seg(t, T.wind, T.imp), sx = AX + 36, sy = GY - 90, ex = DX - 18, ey = GY - 72;
          const arcH = M === "siege" || M === "cart" ? 220 : M === "spell" || M === "bolt" || M === "ballista" ? 20 : 90;
          const px = sx + (ex - sx) * k, py = sy + (ey - sy) * k - Math.sin(k * Math.PI) * arcH;
          const vx = ex - sx, vy = (ey - sy) - Math.cos(k * Math.PI) * Math.PI * arcH;
          if (M === "spell") { const col = info.glow || "255,214,140"; glowC(c, px, py, 34, col, 0.85); glowC(c, px, py, 12, "255,250,235", 0.95); }
          else projectile(c, M === "siege" ? "boulder" : M === "cart" ? "skull" : M === "throw" ? "axe" : M === "sling" ? "stone" : M === "bolt" || M === "ballista" ? "bolt" : "arrow", px, py, Math.atan2(vy, vx));
        }
        if (M === "spell" && t > T.wind - 260 && t < T.wind + 80) glowC(c, AX + 28, GY - 112, 30 * seg(t, T.wind - 260, T.wind), info.glow || "255,214,140", 0.8);
        // impact effects
        if (t >= T.imp && t < T.imp + 260 && hit) {
          const k = (t - T.imp) / 260;
          if (M === "melee" || M === "charge" || M === "swoop") { c.save(); c.strokeStyle = `rgba(255,248,230,${1 - k})`; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(DX - 26, GY - 70, 44 + k * 18, -1.9, 0.5); c.stroke(); c.restore(); }
          glowC(c, DX - 10, GY - 70, 40 + 60 * k, M === "spell" ? (info.glow || "255,214,140") : "255,244,210", 0.7 * (1 - k));
          if (M === "siege" || M === "cart") { c.fillStyle = `rgba(120,110,95,${0.6 * (1 - k)})`; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI - Math.PI; c.beginPath(); c.arc(DX + Math.cos(a) * 60 * k, GY - 10 + Math.sin(a) * 30 * k, 10, 0, 7); c.fill(); } }
        }
        if (crit && t >= T.imp && t < T.imp + 180) { c.fillStyle = `rgba(255,250,235,${0.55 * (1 - (t - T.imp) / 180)})`; c.fillRect(0, 0, W, H); }
        if (M === "charge" && go > 0 && go < 1) { c.fillStyle = "rgba(160,140,100,0.35)"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(ax + 30 + i * 14, GY + 4, 6 + i * 2, 0, 7); c.fill(); } }
        if (rain) { c.strokeStyle = "rgba(210,220,230,0.45)"; c.lineWidth = 1; for (const r of rain) { const yy = (r[1] + now * 0.5) % H, xx = (r[0] - now * 0.12) % W; c.beginPath(); c.moveTo((xx + W) % W, yy); c.lineTo((xx + W) % W - 3, yy + r[2]); c.stroke(); } }
        // HP drain
        if (hit) { const k = seg(t, T.drain, T.drainEnd); hpD.now = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(clamp(k * 1.6, 0, 1)); hpD.trail = info.d.hp0 + (info.d.hp1 - info.d.hp0) * ease(k); }
        // damage number / verdict
        if (t >= T.imp) {
          const k = seg(t, T.imp, T.imp + 900), y = GY - 170 - 30 * ease(k);
          const txt = hit ? String(info.dmg) : info.kind === "fumble" ? "Fumble" : "Miss";
          c.save(); c.globalAlpha = 1 - seg(t, T.imp + 700, T.imp + 900) * 0.6; c.textAlign = "center"; c.textBaseline = "middle";
          const fs = hit ? (crit ? 58 : 46) * (1 + 0.25 * (1 - seg(t, T.imp, T.imp + 160))) : 34;
          c.font = `700 ${fs}px Cinzel, Georgia, serif`; c.lineWidth = 7; c.strokeStyle = "rgba(6,10,8,0.9)"; c.strokeText(txt, DX, y); c.fillStyle = crit ? "#fff4cf" : hit ? "#f0d48e" : "#f1e7cf"; c.fillText(txt, DX, y);
          c.restore();
        }
        if (crit && t >= T.imp - 120) { const k = seg(t, T.imp - 120, T.imp + 80); c.save(); c.globalAlpha = Math.min(1, k * 1.5); c.textAlign = "center"; c.font = "700 34px Cinzel, Georgia, serif"; c.lineWidth = 6; c.strokeStyle = "rgba(6,10,8,0.85)"; c.strokeText("Critical!", W / 2, 70); c.fillStyle = "#f0d48e"; c.fillText("Critical!", W / 2, 70); c.restore(); }
        if (info.killed && t >= T.fall + 200) { c.save(); c.globalAlpha = seg(t, T.fall + 200, T.fall + 400); c.textAlign = "center"; c.font = "600 26px Cinzel, Georgia, serif"; c.lineWidth = 5; c.strokeStyle = "rgba(6,10,8,0.85)"; c.strokeText(info.fallText || "Defeated", DX, GY - 215); c.fillStyle = "#f1e7cf"; c.fillText(info.fallText || "Defeated", DX, GY - 215); c.restore(); }
        // plates (screen space, no shake)
        c.setTransform(kScale, 0, 0, kScale, 0, 0);
        const pw = W / 2 - 22; plate(c, 14, pw, info.a, hpA, false); plate(c, W - 14 - pw, pw, info.d, hpD, true);
        if (info.title) { c.save(); c.textAlign = "center"; c.font = "600 18px Cinzel, Georgia, serif"; c.fillStyle = "rgba(8,12,10,0.7)"; const tw = c.measureText(info.title).width + 30; rr(c, W / 2 - tw / 2, 14, tw, 30, 6); c.fill(); c.fillStyle = "#f0d48e"; c.fillText(info.title, W / 2, 35); c.restore(); }
        // fade in / out
        const fi = 1 - seg(t, 0, T.in), fo = seg(t, T.end, T.out);
        if (fi > 0 || fo > 0) { c.fillStyle = `rgba(4,6,5,${Math.max(fi, fo)})`; c.fillRect(0, 0, W, H); }
        if (t >= T.out) { finish(); return; }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      // safety net: never hold the game for long, even if frames stall (background tab)
      setTimeout(finish, (T.out / spd) + 1500);
    });
  };
  B.durationHint = 2000;
})();
