/* O'Neills Tavern Tactics — Last Call 7.8 Visual Glow-Up (window.OnyxLCFX).
   Purely presentational: baked moonlit/lantern parish macro-lighting, brighter moonlit night with
   warm gold lantern pools, living 2.5D miniatures (idle life, 2-layer AO contact shadows, beveled
   bases, hero rim-glow), dark-emerald/black ichor bursts, horde wave banner, and painted
   victory/defeat end-screen art.
   Rules: 0% red, zero canvas shadowBlur, capped particles, respects prefers-reduced-motion. */
(function () {
  "use strict";
  const LC = (window.OnyxLCFX = {});

  const reducedMotion = () => {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    } catch (e) {}
    const J = window.OnyxJuice;
    return !!(J && typeof J.on === "function" && !J.on());
  };

  // Offscreen radial sprite cache (zero shadowBlur)
  const SPR = {};
  function glowSpr(rgb, alpha, size) {
    const k = rgb + "|" + alpha + "|" + size;
    if (SPR[k]) return SPR[k];
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d"), h = size / 2;
    const g = x.createRadialGradient(h, h, size * 0.04, h, h, h);
    g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
    g.addColorStop(0.5, "rgba(" + rgb + "," + (alpha * 0.42).toFixed(3) + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return (SPR[k] = c);
  }

  let aoSpr = null;
  function getAO() {
    if (aoSpr) return aoSpr;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(4,12,8,0.62)");
    g.addColorStop(0.55, "rgba(4,12,8,0.28)");
    g.addColorStop(1, "rgba(4,12,8,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (aoSpr = c);
  }

  // 1. Baked macro lighting for Last Call board (0 ms per frame!)
  LC.macroBoard = function (ctx, hexes, R, K, W) {
    if (!ctx || !hexes || !hexes.length) return;
    let s = (hexes.length * 41 + Math.round(W)) % 2147483646 + 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    ctx.save();
    const count = Math.max(10, Math.round(hexes.length / 16));
    for (let i = 0; i < count; i++) {
      const h0 = hexes[(rnd() * hexes.length) | 0];
      if (!h0 || h0.t === "w" || h0.t === "d") continue;
      const rad = R * (2.5 + rnd() * 2.6);
      const warm = rnd() < 0.58;
      const g = ctx.createRadialGradient(h0.x, h0.y, rad * 0.08, h0.x, h0.y, rad);
      if (warm) {
        // Soft sunlit/lantern-lit moss clearing for bright readability
        g.addColorStop(0, "rgba(240,226,146,0.13)");
        g.addColorStop(0.55, "rgba(170,206,116,0.06)");
        g.addColorStop(1, "rgba(156,196,108,0)");
      } else {
        // Cool moonlit emerald bayou hollow
        g.addColorStop(0, "rgba(214,226,150,0.06)");
        g.addColorStop(0.55, "rgba(150,190,110,0.03)");
        g.addColorStop(1, "rgba(18,60,42,0)");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(h0.x, h0.y, rad, rad * K, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };

  // 2. Brighter, crisper Moonlit Night with warm gold lantern pools
  let darkCvs = null;
  LC.nightDraw = function (o) {
    const { ctx, WW, WH, R, SQ3, T3, G, center, lcSurv, isBld } = o;
    const H = WH + (T3 ? 14 : 0);
    if (!darkCvs) darkCvs = document.createElement("canvas");
    const sc = Math.min(1, 1280 / Math.max(WW, H));
    const w = Math.ceil(WW * sc), h = Math.ceil(H * sc);
    if (darkCvs.width !== w || darkCvs.height !== h) { darkCvs.width = w; darkCvs.height = h; }
    const x = darkCvs.getContext("2d");
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, w, h);
    // Crisp moonlit emerald-slate wash (lighter than old 0.56 so tiles & units stay bright & readable!)
    x.fillStyle = "rgba(10,26,34," + (T3 ? 0.11 : 0.10) + ")";
    x.fillRect(0, 0, w, h);

    // Cut out generous lantern pools
    x.globalCompositeOperation = "destination-out";
    const lit = !!(G.lc && G.lc.lights);
    const lanternSpots = [];
    for (const u of G.units) {
      if (!lcSurv(u)) continue;
      let rad = 0, warm = false;
      if (u.type === "heart") { rad = lit ? 4.3 : 2.7; warm = true; }
      else if (u.type === "watch" || u.type === "radio") { rad = lit ? 3.2 : 0; warm = true; }
      else if (u.type === "lab" || u.type === "smithy") { rad = lit ? 2.4 : 0; warm = true; }
      else if (!isBld(u)) { rad = lit ? 1.95 : 1.35; warm = u.type === "hero"; }
      if (!rad) continue;
      const p = center(u.c, u.r);
      const cx = p.x * sc, cy = (p.y - (T3 ? 6 : 0)) * sc, rr = rad * R * SQ3 * sc;
      const g = x.createRadialGradient(cx, cy, rr * 0.14, cx, cy, rr);
      g.addColorStop(0, "rgba(0,0,0,0.85)");
      g.addColorStop(0.58, "rgba(0,0,0,0.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, rr, 0, 7);
      x.fill();
      if (warm && lit) lanternSpots.push({ x: p.x, y: p.y - (T3 ? 6 : 0), r: rad * R * 1.15, big: u.type === "heart" });
    }
    x.globalCompositeOperation = "source-over";
    ctx.drawImage(darkCvs, 0, 0, WW, H);

    // Subtle warm antique-gold lantern warmth on lit structures & heroes (no hazy white blobs)
    const now = performance.now();
    const flk = reducedMotion() ? 1 : 0.94 + 0.06 * Math.sin(now * 0.006);
    const goldSpr = glowSpr("255,214,124", 0.24, 96);
    for (const s of lanternSpots) {
      const rr = s.r * (s.big ? 1.05 : 0.85) * flk;
      ctx.drawImage(goldSpr, s.x - rr, s.y - rr * 0.82, rr * 2, rr * 1.64);
    }
  };

  // 3. Living 2.5D Miniatures for Last Call (replaces flat lcPiece rendering)
  LC.drawPiece = function (o) {
    const {
      ctx, u, x, y, R, T3, im, night, G, sel, us, isBld, isZ, lcSurv,
      lcFace, FACEM, ownerSide, hpBar, groundRing, lcAmpBadge, lc18, bitKnown, stampGlow
    } = o;
    const now = performance.now();
    const anim = !reducedMotion();
    const ao = getAO();

    if (isBld(u)) {
      const h = R * (
        u.type === "heart" ? 2.68 :
        u.type === "wall" ? 1.58 :
        u.type === "radio" || u.type === "watch" ? 2.48 :
        u.type === "plot" ? 1.38 :
        u.type === "efence" ? 1.54 :
        u.type === "lab" ? 2.15 : 2.05
      );
      const w = (h * im.width) / im.height;
      // Grounded 2-layer directional + AO contact shadow
      const sw = w * 0.98, sh = R * 0.62;
      ctx.drawImage(ao, x - sw * 0.44 + 6, y - sh * 0.35 + 4, sw * 1.08, sh * 1.05);
      ctx.drawImage(ao, x - sw * 0.46, y - sh * 0.42, sw * 0.92, sh * 0.88);

      // Warm flickering gold lantern aura for O'Neill's Tavern & lit towers
      if (u.type === "heart" || (night && G.lc && G.lc.lights && (u.type === "watch" || u.type === "radio" || u.type === "lab"))) {
        const flk = anim ? (0.93 + 0.07 * Math.sin(now * 0.007 + u.id)) : 1;
        const rr = R * (u.type === "heart" ? 1.95 : 1.25) * flk;
        const a0 = night ? (G.lc && G.lc.lights ? 0.25 : 0.14) : 0.16;
        const sp = glowSpr(night && (!G.lc || !G.lc.lights) ? "130,210,160" : "255,216,126", a0, 96);
        ctx.drawImage(sp, x - rr, y - rr * 0.85 - 6, rr * 2, rr * 1.7);
      }

      // Subtle golden selection halo
      if (u === sel) {
        ctx.save();
        ctx.strokeStyle = "rgba(244,216,136,0.92)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, R * 0.86, R * 0.44, 0, 0, 7);
        ctx.stroke();
        ctx.restore();
      }

      ctx.drawImage(im, x - w / 2, y + R * 0.32 - h, w, h);

      // Subtle lantern pinpoint glints on O'Neill's Tavern porch
      if (u.type === "heart" && (!G.lc || G.lc.lights)) {
        const pA = anim ? 0.72 + 0.25 * Math.sin(now * 0.009 + 1.1) : 0.85;
        const gl = glowSpr("255,236,164", pA * 0.65, 32);
        ctx.drawImage(gl, x - w * 0.22 - 10, y - h * 0.36 - 10, 20, 20);
        ctx.drawImage(gl, x + w * 0.16 - 10, y - h * 0.36 - 10, 20, 20);
      }

      if (u.hp < u.mhp || u === sel || u.type === "heart") {
        hpBar(x, y + R * 0.62, u.type === "heart" ? 50 : 40, u.hp / u.mhp, ownerSide(u));
      }
      return true;
    }

    // ---- Units (Survivors & Zombies) ----
    const zombie = isZ(u);
    const hero = u.type === "hero" && lcSurv(u);
    const hBase = R * (u.type === "hero" ? 2.06 : u.type === "zbrute" ? 2.12 : u.type === "rider" ? 1.8 : 1.84);
    const wBase = (hBase * im.width) / im.height;

    // 2-layer directional + AO contact shadow
    const sw = R * (u.type === "zbrute" ? 1.48 : 1.24), sh = sw * 0.48;
    ctx.drawImage(ao, x - sw * 0.46 + 5, y - sh * 0.38 + 3.5, sw * 1.1, sh * 1.04);
    ctx.drawImage(ao, x - sw * 0.44, y - sh * 0.44, sw * 0.88, sh * 0.86);

    // Polished beveled tabletop miniature base
    const baseCol = zombie ? "#b9c98a" : u.side === "q" ? "#2f78e0" : "#2fae66";
    const rimCol = zombie ? "#10180c" : u.side === "q" ? "#d8eeff" : "#f6dc8a";
    ctx.save();
    ctx.strokeStyle = "rgba(3,10,6,0.55)";
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.8, R * 0.66, R * 0.34, 0, 0, 7);
    ctx.stroke();
    ctx.fillStyle = baseCol;
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = hero ? 2.8 : zombie ? 2.6 : 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5, R * 0.63, R * 0.32, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    // Subtle top-left metallic catchlight crescent on base rim
    ctx.strokeStyle = zombie ? "rgba(196,246,166,0.45)" : "rgba(255,248,214,0.55)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.0, R * 0.54, R * 0.25, 0, Math.PI * 1.08, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();

    if (us && !G.busy && (us === "ready" || us === "part")) {
      groundRing(x, y, 22, us, 0.5 + 0.5 * Math.sin(now / 300), 0, 7);
    }

    // Hero warm golden rim halo & double filigree base ring
    if (hero) {
      const hSpr = glowSpr("255,222,138", night ? 0.34 : 0.24, 64);
      const hr = hBase * 0.64;
      ctx.drawImage(hSpr, x - hr, y - hBase * 0.48 - hr, hr * 2, hr * 2);
      ctx.save();
      ctx.strokeStyle = "rgba(244,218,142,0.92)";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(x, y + 1.5, R * 0.74, R * 0.37, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
    } else if (zombie) {
      // Eerie pale ichor-green catchlight behind zombies so they pop clearly from the crew, day or night
      const zSpr = glowSpr("150,236,140", night ? 0.26 : 0.2, 48);
      const zr = hBase * 0.48;
      ctx.drawImage(zSpr, x - zr, y - hBase * 0.48 - zr, zr * 2, zr * 2);
    }

    // Alive idle life: subtle breathing for survivors, eerie shambling sway for zombies
    const ph = u.id * 1.73 + (u.c * 0.7 + u.r * 1.1);
    let sy = 1, sx = 1, rot = 0, bob = 0;
    if (anim && us !== "spent") {
      if (zombie) {
        const s1 = Math.sin(now * 0.0028 + ph);
        const s2 = Math.sin(now * 0.0056 + ph * 1.3);
        rot = s1 * 0.028;
        bob = Math.abs(s2) * -1.1;
        sy = 1 + s2 * 0.014;
      } else {
        const b = Math.sin(now * 0.0034 + ph);
        sy = 1 + b * 0.013;
        sx = 1 - b * 0.006;
        bob = b * -0.7;
      }
    }

    const nf = lcFace(u), fw = FACEM[u.id];
    const flip = nf === 0 ? false : fw ? fw !== nf : false;
    const turn = nf === 0 && fw ? fw : 0;

    ctx.save();
    if (us === "spent") ctx.globalAlpha = 0.68;
    else if (u.flash && now < u.flash) ctx.filter = "brightness(1.75)";
    ctx.translate(x, y + 4 + bob);
    if (rot) ctx.rotate(rot);
    ctx.scale((flip ? -1 : 1) * sx, sy);
    if (turn && window.OnyxFigs && OnyxFigs.turnDraw) {
      OnyxFigs.turnDraw(ctx, im, 0, 0, im.width, im.height, -wBase / 2, -hBase, wBase, hBase, turn, 1);
    } else {
      ctx.drawImage(im, -wBase / 2, -hBase, wBase, hBase);
    }
    ctx.restore();

    // Crisp glowing emerald zombie eyes
    if (zombie) {
      const ey = y + 4 + bob - hBase * 0.825;
      ctx.fillStyle = "rgba(164,255,132,0.96)";
      ctx.beginPath();
      ctx.arc(x - 1.9, ey, 1.5, 0, 7);
      ctx.arc(x + 1.9, ey, 1.5, 0, 7);
      ctx.fill();
    }

    hpBar(x, y + R * (T3 ? 0.64 : 0.78), 42, u.hp / u.mhp, ownerSide(u));

    if (u.amp && (u.amp.leg || u.amp.arm)) lcAmpBadge(u, x - R * 0.58, y - hBase * 0.7);
    if (lc18() && lcSurv(u) && !bitKnown(u) && (u.scr > 0)) {
      ctx.save();
      ctx.fillStyle = "#4d6140"; ctx.strokeStyle = "#efe6bc"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x + R * 0.55, y - hBase * 0.7, 7.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff9e0"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("?", x + R * 0.55, y - hBase * 0.7 + 0.5);
      ctx.restore();
    }
    if (u.cargo && u.cargo.length) {
      ctx.save();
      ctx.fillStyle = "#296946"; ctx.strokeStyle = "#f2d68e"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y - hBase * 0.98, 7.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff6d4"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("+" + u.cargo.length, x, y - hBase * 0.98 + 0.5);
      ctx.restore();
    }
    if (u.bit && bitKnown(u)) {
      ctx.save();
      ctx.fillStyle = "#368a38"; ctx.strokeStyle = "#cef5a8"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x + R * 0.55, y - hBase * 0.7, 7.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f5ffea"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(u.bit), x + R * 0.55, y - hBase * 0.7 + 0.5);
      ctx.restore();
    }
    return true;
  };

  // 4. Dark-emerald / black ichor & spark bursts (strictly 0% red, capped at 36 particles)
  const PARTS = [];
  const MAX_PARTS = 36;
  const ICHOR_COLS = ["#0f2416", "#1d4d2c", "#3f8f4e", "#8ee084", "#09120d"];
  const SPARK_COLS = ["#f4d57c", "#fff3c2", "#c8a44e"];

  LC.ichorBurst = function (x, y, count, gold) {
    if (reducedMotion()) return;
    const n = Math.min(count || 10, 14);
    const cols = gold ? SPARK_COLS : ICHOR_COLS;
    for (let i = 0; i < n; i++) {
      if (PARTS.length >= MAX_PARTS) PARTS.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 52;
      PARTS.push({
        x, y: y - 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 - 26 - Math.random() * 24,
        r: gold ? 1.8 + Math.random() * 1.8 : 2.1 + Math.random() * 2.6,
        c: cols[(Math.random() * cols.length) | 0],
        t0: performance.now(),
        life: gold ? 380 + Math.random() * 220 : 520 + Math.random() * 340
      });
    }
  };

  LC.drawParticles = function (ctx, now) {
    if (!PARTS.length) return;
    ctx.save();
    for (let i = PARTS.length - 1; i >= 0; i--) {
      const p = PARTS[i];
      const dt = (now - p.t0) / 1000;
      if (dt * 1000 >= p.life) { PARTS.splice(i, 1); continue; }
      const k = 1 - (dt * 1000) / p.life;
      const px = p.x + p.vx * dt;
      const py = p.y + p.vy * dt + 130 * dt * dt;
      ctx.globalAlpha = Math.min(1, k * 1.25);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(px, py, p.r * (0.55 + 0.45 * k), 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };

  // 5. Crisp Moonlit Wave Banner (non-blocking emerald & gold toast at top of board)
  let waveTimer = 0;
  LC.waveBanner = function (title, sub) {
    let el = document.getElementById("lc-wave-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "lc-wave-banner";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.innerHTML = '<div class="lcwb-in"><span class="lcwb-k">' + title + '</span><span class="lcwb-s">' + sub + '</span></div>';
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(waveTimer);
    waveTimer = setTimeout(() => { el.classList.remove("show"); }, 2300);
  };

  // 6. Painted Last Call Victory / Defeat End-Screen Artwork
  LC.showResult = function (iWon, L, tag) {
    const res = document.getElementById("result");
    if (!res) return;
    const sheet = res.querySelector(".sheet") || res;
    let wrap = document.getElementById("lc-res-art");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "lc-res-art";
      const h2 = document.getElementById("result-title");
      if (h2 && h2.parentNode) h2.parentNode.insertBefore(wrap, h2);
      else sheet.prepend(wrap);
    }
    const v = tag || "u90";
    const img = iWon ? "img/lc/victory.webp?v=" + v : "img/lc/defeat.webp?v=" + v;
    const badge = iWon
      ? (L && L.vaccine ? "THE CURE FOUND" : L && L.rescued ? "CHOPPER EXTRACTION" : "DAWN OVER O'NEILL'S")
      : "PARISH OVERRUN";
    wrap.hidden = false;
    wrap.className = "lc-res-art " + (iWon ? "win" : "loss");
    wrap.innerHTML =
      '<img src="' + img + '" alt="' + (iWon ? "Dawn over fortified O'Neills Tavern" : "Moonlit fog over O'Neills Tavern") + '" decoding="async">' +
      '<span class="lc-res-badge">' + badge + '</span>';
  };

  LC.hideResult = function () {
    const wrap = document.getElementById("lc-res-art");
    if (wrap) wrap.hidden = true;
  };
})();
