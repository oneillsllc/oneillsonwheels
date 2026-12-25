/* O'Neills Tavern Tactics - board juice & combat feel (u34).
   Purely presentational: idle breathing, hex-to-hex hop + dust, hit-stop, screen shake, floating numbers and particle bursts.
   Nothing here touches rules, saves, replays or online rooms. 0% red: gold / ivory / amber / emerald / lilac only.
   Modes: "full" or "reduced" (localStorage "onyx-anim"; default full unless the OS asks for reduced motion).
   window.__onyxNoAnim (automated tests) and Reduced both skip idle, walk, hit-stop, shake and particles; floating numbers still show (still, brief).
   game.js calls: OnyxJuice.on(), clock(), idle(), float(), hit(), heal(), gold(), buff(), defeat(), dust(), hitStop(), shake(), shakeXY(), draw(), clear(). */
(function () {
  "use strict";
  const KEY = "onyx-anim";
  const PAL = {
    gold: "#d4af37", gold2: "#f0d48e", ivory: "#fff4cf", amber: "#ffd27a", amber2: "#e8a640",
    emerald: "#2f9a5c", emerald2: "#7fe3a2", mint: "#9fd59a", lilac: "#c4a0ec", lilac2: "#d6c4ff", dust: "#d8c9a0", ash: "#e9e1cb",
  };
  let mode = "full";
  const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  if (saved === "full" || saved === "reduced") mode = saved; else if (mq && mq.matches) mode = "reduced";
  if (mq && mq.addEventListener) mq.addEventListener("change", () => { let s = null; try { s = localStorage.getItem(KEY); } catch (e) {} if (s !== "full" && s !== "reduced") { mode = mq.matches ? "reduced" : "full"; labels(); } });

  const stats = { floats: 0, particles: 0, walks: 0, stops: 0, shakes: 0, bursts: 0 };
  const P = []; // particles
  const F = []; // floating numbers
  let frozenTotal = 0, freezeAt = 0;
  let shk = null;
  const MAXP = 320;

  const on = () => mode === "full" && !window.__onyxNoAnim;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function clock(t) { t = t == null ? performance.now() : t; return (freezeAt ? freezeAt : t) - frozenTotal; }

  function labels() {
    const txt = "Graphics: " + (mode === "full" ? "Full" : "Reduced");
    document.querySelectorAll(".anim-label").forEach((x) => (x.textContent = txt));
    document.querySelectorAll("[data-go=anim]").forEach((b) => b.setAttribute("aria-pressed", mode === "full" ? "true" : "false"));
  }
  function setMode(m) {
    mode = m === "reduced" ? "reduced" : "full";
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    if (mode === "reduced") { P.length = 0; shk = null; }
    labels();
  }

  // ---- idle breathing: tiny bob + squash, phase-offset per unit; livelier for fliers and Heroes; null when it should hold still
  const PH = new WeakMap();
  function hash(id) { let h = 2166136261; const s = String(id); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 6283) / 1000; }
  function idle(u, now, spent, flier) {
    if (!on() || spent || (u.ax !== undefined) || u.stun > 0 || u.pin > 0) return null;
    let ph = PH.get(u); if (ph === undefined) { ph = hash(u.id !== undefined ? u.id : u.c * 31 + u.r); PH.set(u, ph); }
    const hero = u.type === "hero";
    const sp = flier ? 520 : hero ? 640 : 760;
    const amp = flier ? 2 : hero ? 1.5 : 1;
    const s = Math.sin(now / sp + ph);
    return { dy: -Math.abs(s) * amp * (flier ? 1.2 : 0.9) + (flier ? Math.sin(now / 1100 + ph) * 0.8 : 0), sy: 1 + 0.014 * (hero ? 1.3 : 1) * Math.cos(now / sp + ph) };
  }

  // ---- hit-stop (freezes the juice clock so floats and particles hold, then release)
  function hitStop(ms) {
    return new Promise((res) => {
      if (!on() || !(ms > 0)) { res(); return; }
      stats.stops++;
      if (!freezeAt) { freezeAt = performance.now(); setTimeout(() => { frozenTotal += performance.now() - freezeAt; freezeAt = 0; }, ms); }
      setTimeout(res, ms);
    });
  }
  // ---- screen shake: damped, no rotation, no zoom
  function shake(power) { if (!on()) return; stats.shakes++; const amp = Math.min(9, power || 2); if (!shk || amp >= shk.amp * (1 - Math.min(1, (performance.now() - shk.t0) / shk.dur))) shk = { t0: performance.now(), dur: 120 + amp * 28, amp, ph: Math.random() * 6 }; }
  function shakeXY(now) {
    if (!shk) return null;
    const t = (performance.now() - shk.t0) / shk.dur;
    if (t >= 1 || !on()) { shk = null; return null; }
    const k = (1 - t) * (1 - t) * shk.amp;
    return { x: Math.sin(t * 38 + shk.ph) * k, y: Math.cos(t * 31 + shk.ph) * k * 0.7 };
  }

  // ---- particles
  function add(p) { if (P.length >= MAXP) P.shift(); p.t0 = clock(); p.age = 0; P.push(p); stats.particles++; }
  function spark(x, y, ang, v, col, life, size, o) { add(Object.assign({ k: "spark", x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: 0.09, col, life, size }, o || {})); }
  function mote(x, y, vx, vy, col, life, size, o) { add(Object.assign({ k: "mote", x, y, vx, vy, g: -0.02, col, life, size }, o || {})); }
  function burst(n, f) { if (!on()) return; stats.bursts++; for (let i = 0; i < n; i++) f(i); }

  // 7.1: directional crescent slash sweeps (a wide gold band + a bright ivory core), faster tapered spark streaks,
  // and on crits a double shockwave ring plus a gold starburst
  function hit(x, y, fx, fy, o) {
    if (!on()) return;
    o = o || {};
    const dir = Math.atan2(y - fy, x - fx);
    const n = o.crit ? 26 : o.kill ? 18 : 12;
    burst(n, () => spark(x, y, dir + rnd(-0.75, 0.75), rnd(3.0, o.crit ? 8.2 : 5.8), Math.random() < 0.45 ? PAL.ivory : Math.random() < 0.5 ? PAL.gold2 : PAL.amber, rnd(240, 460), rnd(1.4, 2.6), { taper: 1 }));
    const sweep = o.foe ? PAL.lilac2 : PAL.gold2;
    add({ k: "crescent", x, y, ang: dir, col: sweep, life: o.crit ? 320 : 230, size: o.crit ? 34 : 25, w: o.crit ? 7 : 4.6, flip: Math.random() < 0.5 ? -1 : 1 });
    add({ k: "slash", x, y, ang: dir, col: o.crit ? PAL.ivory : PAL.gold2, life: o.crit ? 300 : 210, size: o.crit ? 30 : 22, w: o.crit ? 4 : 2.6 });
    if (o.crit) add({ k: "crescent", x, y, ang: dir + 0.5, col: PAL.ivory, life: 260, size: 24, w: 3.4, flip: -1, delay: 40 });
    if (o.siege || o.kill || o.crit) add({ k: "ring", x, y, col: o.foe ? PAL.lilac : PAL.amber, life: 380, size: o.siege ? 44 : 30 });
    if (o.crit) { add({ k: "ring", x, y, col: PAL.gold2, life: 520, size: 52, delay: 60 }); add({ k: "star", x, y, col: PAL.gold2, life: 360, size: 40, rays: 8 }); }
    else if (o.kill) add({ k: "star", x, y, col: PAL.gold2, life: 300, size: 28, rays: 6 });
  }
  // 7.1: expanding shockwave ring (gold / emerald / lilac), optional second delayed ring
  function ring(x, y, col, size, o) {
    if (!on()) return;
    o = o || {};
    add({ k: "ring", x, y, col: col || PAL.gold2, life: o.life || 460, size: size || 34 });
    if (o.double) add({ k: "ring", x, y, col: o.col2 || PAL.ivory, life: (o.life || 460) + 80, size: (size || 34) * 1.45, delay: 70 });
  }
  // 7.1: spinning geometric arcane rune circle (under casters / blessings)
  function rune(x, y, col, size) {
    if (!on()) return;
    add({ k: "rune", x, y, col: col || PAL.emerald2, life: 760, size: size || 30, spin: rnd(0, 6) });
    burst(6, () => mote(x + rnd(-16, 16), y + rnd(-4, 6), rnd(-0.15, 0.15), rnd(-0.9, -0.3), Math.random() < 0.5 ? (col || PAL.emerald2) : PAL.gold2, rnd(480, 760), rnd(1.2, 2.2), { wob: rnd(0, 6) }));
  }
  // 7.1: Neutral NPC trade / blessing flourish: ring + rising motes (+ a rune for the Sage)
  function trade(x, y, kind) {
    if (!on()) return;
    const col = kind === "alchemist" ? PAL.emerald2 : kind === "sage" ? PAL.gold2 : PAL.amber;
    ring(x, y, col, 36, { double: true, col2: kind === "alchemist" ? PAL.mint : PAL.ivory });
    if (kind === "sage") rune(x, y, PAL.gold2, 32);
    burst(8, () => mote(x + rnd(-12, 12), y + rnd(-2, 8), rnd(-0.3, 0.3), rnd(-1.4, -0.6), Math.random() < 0.5 ? col : PAL.gold2, rnd(560, 900), rnd(1.5, 2.8), { wob: rnd(0, 6) }));
    if (kind !== "sage") gold(x, y - 4);
  }
  // 7.1: subtle gleaming shimmer mote around Heroes and relic-bearers (caller throttles; hard cap keeps mobile at 60fps)
  let gleamN = 0;
  function gleam(x, y, relic) {
    if (!on() || P.length > 140) return;
    gleamN++;
    const col = relic && gleamN % 3 === 0 ? PAL.emerald2 : gleamN % 2 ? PAL.gold2 : PAL.ivory;
    add({ k: "gleam", x: x + rnd(-13, 13), y: y + rnd(-22, 4), vx: rnd(-0.08, 0.08), vy: rnd(-0.35, -0.12), g: 0, col, life: rnd(620, 980), size: rnd(1.6, 3.0), spin: rnd(0, 6) });
  }
  // 7.1: landing squash timing for hex-to-hex marches (presentation only)
  function landSquash(t) { // t = 0..1 progress through one hop; returns {sx, sy}
    if (!on()) return null;
    if (t < 0.16) { const k = 1 - t / 0.16; return { sx: 1 + 0.08 * k, sy: 1 - 0.09 * k }; } // push-off crouch
    if (t > 0.84) { const k = (t - 0.84) / 0.16; return { sx: 1 + 0.1 * k, sy: 1 - 0.11 * k }; } // landing squash
    const k = Math.sin((t - 0.16) / 0.68 * Math.PI); return { sx: 1 - 0.05 * k, sy: 1 + 0.07 * k }; // stretch in the air
  }
  function parry(x, y) { if (!on()) return; burst(14, () => spark(x, y, rnd(0, 6.28), rnd(2, 5.5), Math.random() < 0.5 ? PAL.ivory : PAL.lilac2, rnd(260, 420), rnd(1.2, 2.2))); }
  function heal(x, y) { if (!on()) return; burst(14, () => mote(x + rnd(-14, 14), y + rnd(-4, 10), rnd(-0.25, 0.25), rnd(-1.3, -0.5), Math.random() < 0.5 ? PAL.emerald2 : PAL.gold2, rnd(600, 950), rnd(1.6, 3), { wob: rnd(0, 6) })); add({ k: "ring", x, y, col: PAL.emerald2, life: 520, size: 28 }); }
  function buff(x, y) { if (!on()) return; burst(12, (i) => mote(x + Math.cos(i) * 12, y + Math.sin(i) * 5, rnd(-0.15, 0.15), rnd(-1.1, -0.4), i % 2 ? PAL.gold : PAL.emerald2, rnd(560, 900), rnd(1.5, 2.6), { wob: rnd(0, 6) })); }
  function gold(x, y) { if (!on()) return; burst(12, () => add({ k: "coin", x: x + rnd(-6, 6), y, vx: rnd(-1.5, 1.5), vy: rnd(-3.6, -1.8), g: 0.16, col: Math.random() < 0.7 ? PAL.gold : PAL.gold2, life: rnd(520, 820), size: rnd(2.2, 3.4), spin: rnd(0, 6) })); }
  function defeat(x, y, foe, o) {
    if (!on()) return;
    o = o || {};
    // 7.1: rising spirit embers (gold for the living, emerald ichor droplets for the undead and monsters) + soft fading ground ring
    const ichor = !!o.ichor;
    const E = ichor ? [PAL.emerald, PAL.emerald2, PAL.mint] : foe ? [PAL.lilac2, PAL.gold2, PAL.ivory] : [PAL.gold, PAL.gold2, PAL.ivory];
    burst(ichor ? 12 : 14, () => add({ k: ichor ? "drop" : "ember", x: x + rnd(-13, 13), y: y + rnd(-10, 6), vx: rnd(-0.35, 0.35), vy: rnd(-1.5, -0.5), g: ichor ? 0.05 : -0.012, col: E[(Math.random() * E.length) | 0], life: rnd(700, 1200), size: rnd(1.6, 3.2), wob: rnd(0, 6) }));
    add({ k: "ground", x, y: y + 10, col: ichor ? PAL.emerald2 : foe ? PAL.lilac2 : PAL.gold2, life: 720, size: 34 });
    const A = foe ? [PAL.lilac, PAL.lilac2, PAL.ivory] : [PAL.gold2, PAL.emerald2, PAL.ivory];
    burst(28, () => mote(x + rnd(-14, 14), y + rnd(-18, 8), rnd(-0.7, 0.7), rnd(-1.9, -0.4), A[(Math.random() * A.length) | 0], rnd(520, 1000), rnd(1.8, 4.2), { wob: rnd(0, 6), fade: 1 }));
    burst(12, () => spark(x, y - 6, rnd(0, 6.28), rnd(1.5, 4.4), PAL.ivory, rnd(300, 560), rnd(1.4, 2.4)));
    add({ k: "ring", x, y, col: foe ? PAL.lilac2 : PAL.gold2, life: 560, size: 40 });
  }
  // 7.1: trailing dust puffs; o.dir kicks the puff backwards behind the march, o.land adds a small ground puff ring
  function dust(x, y, o) {
    if (!on()) return;
    o = o || {};
    const back = o.dir ? -Math.cos(o.dir) : 0;
    burst(o.land ? 7 : 5, () => mote(x + rnd(-8, 8) + back * 4, y + 8, rnd(-0.5, 0.5) + back * 0.45, rnd(-0.55, -0.1), Math.random() < 0.25 ? PAL.gold2 : PAL.dust, rnd(280, 460), rnd(2, 3.8), { dust: 1, fade: 1 }));
    if (o.land) add({ k: "ground", x, y: y + 8, col: PAL.dust, life: 340, size: 18 });
  }

  // ---- floating numbers
  function kindOf(text, kind) {
    if (kind) return kind;
    if (/^CRIT/.test(text)) return "crit";
    if (/^-\d+/.test(text)) return "dmg";
    if (/^\+\d+(g| gold)/.test(text)) return "gold";
    if (/^\+\d+$/.test(text)) return "heal";
    if (/^(miss|fumble)/i.test(text)) return "miss";
    if (/^blocked|^parry/i.test(text)) return "block";
    if (/^(\+\d+ (move|to hit)|shield up|inspired|renew|rallied|blessed)/i.test(text)) return "buff";
    return "note";
  }
  function float(x, y, text, col, big, kind) {
    const k = kindOf(text, kind);
    stats.floats++;
    // stagger numbers that land on the same hex so they never overprint
    const now = clock();
    let stack = 0;
    for (const f of F) if (Math.abs(f.x - x) < 26 && Math.abs(f.y0 - y) < 30 && now - f.t0 < 520) stack++;
    const f = { x, y0: y - stack * 17, text, col: col || PAL.gold2, big: !!big || k === "crit", kind: k, t0: now, dur: k === "crit" ? 1500 : big ? 1400 : 1050, still: !on(), dx: stack ? (stack % 2 ? 9 : -9) : 0 };
    F.push(f);
    if (F.length > 40) F.shift();
    if (on()) { if (k === "heal") heal(x, y + 14); else if (k === "gold") gold(x, y + 14); else if (k === "buff") buff(x, y + 14); }
    return f;
  }
  function drawFloats(ctx, now) {
    for (let i = F.length - 1; i >= 0; i--) if (now - F[i].t0 >= F[i].dur) F.splice(i, 1);
    for (const o of F) {
      const t = Math.max(0, (now - o.t0) / o.dur);
      const rise = o.still ? 8 : Math.min(1, t * 1.6) * 30 + t * 8;
      const pop = o.still ? 1 : 1 + 0.45 * Math.max(0, 1 - (now - o.t0) / 150);
      ctx.save();
      ctx.globalAlpha = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28;
      const fs = (o.big ? (o.kind === "crit" ? 26 : 22) : 17) * pop;
      ctx.font = `700 ${fs}px Cinzel, Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const x = o.x + o.dx, y = o.y0 - rise;
      ctx.lineJoin = "round"; ctx.lineWidth = o.big ? 5 : 4; ctx.strokeStyle = "rgba(6,10,8,0.92)"; ctx.strokeText(o.text, x, y);
      if (o.kind === "crit" && !o.still) { ctx.shadowColor = PAL.gold; ctx.shadowBlur = 14; }
      ctx.fillStyle = o.col; ctx.fillText(o.text, x, y);
      ctx.restore();
    }
  }
  function drawParticles(ctx, now) {
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.age = now - p.t0; if (p.age >= p.life) P.splice(i, 1); }
    for (const p of P) {
      const t = p.age / p.life, a = Math.max(0, 1 - t);
      ctx.save();
      if (p.k === "spark") {
        const s = p.age / 16, x = p.x + p.vx * s * 0.9, y = p.y + p.vy * s * 0.9 + p.g * s * s * 0.5;
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = p.size; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 1.8, y - p.vy * 1.8 - p.g * s); ctx.stroke();
        if (p.taper) { // 7.1: crisp tapered tail behind the streak
          ctx.globalAlpha = a * 0.45; ctx.lineWidth = p.size * 0.5;
          ctx.beginPath(); ctx.moveTo(x - p.vx * 1.8, y - p.vy * 1.8 - p.g * s); ctx.lineTo(x - p.vx * 3.4, y - p.vy * 3.4 - p.g * s * 1.6); ctx.stroke();
        }
      } else if (p.k === "mote") {
        const s = p.age / 16, x = p.x + p.vx * s + (p.wob !== undefined ? Math.sin(p.wob + s * 0.15) * 4 : 0), y = p.y + p.vy * s + p.g * s * s * 0.5;
        ctx.globalAlpha = p.dust ? a * 0.6 : a; ctx.fillStyle = p.col;
        const r = p.size * (p.dust ? 0.7 + t * 1.1 : 1 - t * 0.4);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.3, r), 0, 7); ctx.fill();
      } else if (p.k === "coin") {
        const s = p.age / 16, x = p.x + p.vx * s, y = p.y + p.vy * s + p.g * s * s * 0.5, sq = Math.abs(Math.cos(p.spin + s * 0.35));
        ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.strokeStyle = "rgba(60,40,6,0.85)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y, p.size * (0.35 + 0.65 * sq), p.size, 0, 0, 7); ctx.fill(); ctx.stroke();
      } else if (p.k === "ring" && p.delay && p.age < p.delay) {
        ctx.globalAlpha = 0;
      } else if (p.k === "ring") {
        ctx.globalAlpha = a * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 3 * a + 0.6;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 + t * p.size, (6 + t * p.size) * 0.62, 0, 0, 7); ctx.stroke();
      } else if (p.k === "crescent") {
        const age = p.age - (p.delay || 0);
        if (age >= 0) {
          const tt = age / p.life, e = Math.min(1, tt * 2.4), fl = p.flip || 1;
          const a0 = p.ang + Math.PI - 1.25 * fl, a1 = a0 + 2.3 * fl * e;
          ctx.lineCap = "round";
          ctx.globalAlpha = (1 - tt) * 0.55; ctx.strokeStyle = p.col; ctx.lineWidth = p.w * (1 - tt * 0.7);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
          ctx.globalAlpha = (1 - tt) * 0.95; ctx.strokeStyle = PAL.ivory; ctx.lineWidth = p.w * 0.38 * (1 - tt * 0.7);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
        } else ctx.globalAlpha = 0;
      } else if (p.k === "star") {
        const e = 1 - (1 - t) * (1 - t), R0 = p.size * (0.25 + 0.75 * e), n = p.rays || 8;
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const an = (i / n) * Math.PI * 2 + t * 0.4, L = R0 * (i % 2 ? 0.62 : 1);
          ctx.lineWidth = (i % 2 ? 1.6 : 2.6) * a + 0.4;
          ctx.beginPath(); ctx.moveTo(p.x + Math.cos(an) * L * 0.35, p.y + Math.sin(an) * L * 0.35); ctx.lineTo(p.x + Math.cos(an) * L, p.y + Math.sin(an) * L); ctx.stroke();
        }
        ctx.fillStyle = PAL.ivory; ctx.globalAlpha = a * 0.9; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, 4 * (1 - t)), 0, 7); ctx.fill();
      } else if (p.k === "rune") {
        const grow = Math.min(1, t * 4), rr = p.size * (0.6 + 0.4 * grow), rot = p.spin + t * 2.4, fade = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        ctx.globalAlpha = fade * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rr, rr * 0.5, 0, 0, 7); ctx.stroke();
        ctx.globalAlpha = fade * 0.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, rr * 0.72, rr * 0.36, 0, 0, 7); ctx.stroke();
        ctx.globalAlpha = fade * 0.85; ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const an = rot + (i / 6) * Math.PI * 2, px = p.x + Math.cos(an) * rr * 0.86, py = p.y + Math.sin(an) * rr * 0.43; if (i % 2) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.closePath(); ctx.stroke();
        for (let i = 0; i < 6; i++) { const an = -rot * 0.7 + (i / 6) * Math.PI * 2; const px = p.x + Math.cos(an) * rr, py = p.y + Math.sin(an) * rr * 0.5; ctx.fillStyle = i % 2 ? PAL.gold2 : p.col; ctx.fillRect(px - 1.3, py - 1.3, 2.6, 2.6); }
      } else if (p.k === "ground") {
        const e = 1 - (1 - t) * (1 - t);
        ctx.globalAlpha = a * 0.7; ctx.strokeStyle = p.col; ctx.lineWidth = 2.4 * a + 0.4;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 5 + e * p.size, (5 + e * p.size) * 0.42, 0, 0, 7); ctx.stroke();
      } else if (p.k === "ember" || p.k === "drop") {
        const s = p.age / 16, x = p.x + p.vx * s + Math.sin(p.wob + s * 0.12) * 3, y = p.y + p.vy * s + p.g * s * s * 0.5;
        const flick = 0.7 + 0.3 * Math.sin(p.wob * 3 + s * 0.6);
        ctx.globalAlpha = a * flick; ctx.fillStyle = p.col;
        ctx.beginPath();
        if (p.k === "drop") ctx.ellipse(x, y, p.size * 0.7, p.size * 1.15, 0, 0, 7);
        else ctx.arc(x, y, Math.max(0.3, p.size * (1 - t * 0.5)), 0, 7);
        ctx.fill();
      } else if (p.k === "gleam") {
        const s = p.age / 16, x = p.x + p.vx * s, y = p.y + p.vy * s, tw = Math.sin(t * Math.PI), L = p.size * (0.8 + tw * 1.4);
        ctx.globalAlpha = tw * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 1.1; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke();
      } else if (p.k === "slash") {
        const e = Math.min(1, t * 2.2);
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = p.w * (1 - t * 0.6); ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, p.ang + Math.PI - 0.9, p.ang + Math.PI - 0.9 + 1.8 * e); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function draw(ctx, now) { if (P.length) drawParticles(ctx, now); if (F.length) drawFloats(ctx, now); }
  function clear() { P.length = 0; F.length = 0; shk = null; }

  // fall back to fixed offsets in the walk tween: how long a whole move takes (180-260 ms) and its hop height
  function walkPlan(len, fast, flier) { const total = Math.min(260, Math.max(180, len * 80)) * (fast ? 0.8 : 1); return { step: total / Math.max(1, len), hop: flier ? 3 : 9 }; }

  document.addEventListener("DOMContentLoaded", labels);
  labels();
  window.OnyxJuice = {
    PAL, stats, on, mode: () => mode, setMode, toggle() { setMode(mode === "full" ? "reduced" : "full"); return mode; },
    clock, idle, hitStop, shake, shakeXY, hit, parry, heal, buff, gold, defeat, dust, float, draw, clear, walkPlan, labels,
    ring, rune, trade, gleam, landSquash,
    counts: () => ({ particles: P.length, floats: F.length }),
  };
})();
