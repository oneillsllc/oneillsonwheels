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
    const txt = "Board animations: " + (mode === "full" ? "Full" : "Reduced");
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

  function hit(x, y, fx, fy, o) {
    if (!on()) return;
    o = o || {};
    const dir = Math.atan2(y - fy, x - fx);
    const n = o.crit ? 22 : o.kill ? 16 : 10;
    burst(n, () => spark(x, y, dir + rnd(-0.7, 0.7), rnd(2.2, o.crit ? 6.5 : 4.6), Math.random() < 0.45 ? PAL.ivory : Math.random() < 0.5 ? PAL.gold2 : PAL.amber, rnd(260, 480), rnd(1.4, 2.6)));
    add({ k: "slash", x, y, ang: dir, col: o.crit ? PAL.ivory : PAL.gold2, life: o.crit ? 300 : 210, size: o.crit ? 30 : 22, w: o.crit ? 4 : 2.6 });
    if (o.siege || o.kill || o.crit) add({ k: "ring", x, y, col: PAL.amber, life: 380, size: o.siege ? 44 : 30 });
  }
  function parry(x, y) { if (!on()) return; burst(14, () => spark(x, y, rnd(0, 6.28), rnd(2, 5.5), Math.random() < 0.5 ? PAL.ivory : PAL.lilac2, rnd(260, 420), rnd(1.2, 2.2))); }
  function heal(x, y) { if (!on()) return; burst(14, () => mote(x + rnd(-14, 14), y + rnd(-4, 10), rnd(-0.25, 0.25), rnd(-1.3, -0.5), Math.random() < 0.5 ? PAL.emerald2 : PAL.gold2, rnd(600, 950), rnd(1.6, 3), { wob: rnd(0, 6) })); add({ k: "ring", x, y, col: PAL.emerald2, life: 520, size: 28 }); }
  function buff(x, y) { if (!on()) return; burst(12, (i) => mote(x + Math.cos(i) * 12, y + Math.sin(i) * 5, rnd(-0.15, 0.15), rnd(-1.1, -0.4), i % 2 ? PAL.gold : PAL.emerald2, rnd(560, 900), rnd(1.5, 2.6), { wob: rnd(0, 6) })); }
  function gold(x, y) { if (!on()) return; burst(12, () => add({ k: "coin", x: x + rnd(-6, 6), y, vx: rnd(-1.5, 1.5), vy: rnd(-3.6, -1.8), g: 0.16, col: Math.random() < 0.7 ? PAL.gold : PAL.gold2, life: rnd(520, 820), size: rnd(2.2, 3.4), spin: rnd(0, 6) })); }
  function defeat(x, y, foe) {
    if (!on()) return;
    const A = foe ? [PAL.lilac, PAL.lilac2, PAL.ivory] : [PAL.gold2, PAL.emerald2, PAL.ivory];
    burst(28, () => mote(x + rnd(-14, 14), y + rnd(-18, 8), rnd(-0.7, 0.7), rnd(-1.9, -0.4), A[(Math.random() * A.length) | 0], rnd(520, 1000), rnd(1.8, 4.2), { wob: rnd(0, 6), fade: 1 }));
    burst(12, () => spark(x, y - 6, rnd(0, 6.28), rnd(1.5, 4.4), PAL.ivory, rnd(300, 560), rnd(1.4, 2.4)));
    add({ k: "ring", x, y, col: foe ? PAL.lilac2 : PAL.gold2, life: 560, size: 40 });
  }
  function dust(x, y) { if (!on()) return; burst(5, () => mote(x + rnd(-8, 8), y + 8, rnd(-0.5, 0.5), rnd(-0.5, -0.1), Math.random() < 0.25 ? PAL.gold2 : PAL.dust, rnd(260, 420), rnd(2, 3.8), { dust: 1, fade: 1 })); }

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
      } else if (p.k === "mote") {
        const s = p.age / 16, x = p.x + p.vx * s + (p.wob !== undefined ? Math.sin(p.wob + s * 0.15) * 4 : 0), y = p.y + p.vy * s + p.g * s * s * 0.5;
        ctx.globalAlpha = p.dust ? a * 0.6 : a; ctx.fillStyle = p.col;
        const r = p.size * (p.dust ? 0.7 + t * 1.1 : 1 - t * 0.4);
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.3, r), 0, 7); ctx.fill();
      } else if (p.k === "coin") {
        const s = p.age / 16, x = p.x + p.vx * s, y = p.y + p.vy * s + p.g * s * s * 0.5, sq = Math.abs(Math.cos(p.spin + s * 0.35));
        ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.strokeStyle = "rgba(60,40,6,0.85)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y, p.size * (0.35 + 0.65 * sq), p.size, 0, 0, 7); ctx.fill(); ctx.stroke();
      } else if (p.k === "ring") {
        ctx.globalAlpha = a * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 3 * a + 0.6;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 + t * p.size, (6 + t * p.size) * 0.62, 0, 0, 7); ctx.stroke();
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
    counts: () => ({ particles: P.length, floats: F.length }),
  };
})();
