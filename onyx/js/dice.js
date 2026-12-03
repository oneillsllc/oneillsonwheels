/* O'Neills Onyx — a real 3D emerald d20, flat-shaded on canvas. */
(function () {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const V = [];
  [[0, 1, PHI], [1, PHI, 0], [PHI, 0, 1]].forEach(([a, b, c]) => {
    for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      if (a === 0) V.push([0, s1 * b, s2 * c]);
      else if (c === 0) V.push([s1 * a, s2 * b, 0]);
      else V.push([s1 * a, 0, s2 * c]);
    }
  });
  const len = (v) => Math.hypot(v[0], v[1], v[2]);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (v) => { const l = len(v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const F = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (Math.abs(len(sub(V[i], V[j])) - 2) < 1e-6 && Math.abs(len(sub(V[j], V[k])) - 2) < 1e-6 && Math.abs(len(sub(V[i], V[k])) - 2) < 1e-6) {
      let f = [i, j, k];
      const n = cross(sub(V[j], V[i]), sub(V[k], V[i]));
      const c = [(V[i][0] + V[j][0] + V[k][0]) / 3, (V[i][1] + V[j][1] + V[k][1]) / 3, (V[i][2] + V[j][2] + V[k][2]) / 3];
      if (dot(n, c) < 0) f = [i, k, j];
      F.push(f);
    }
  }
  // Number the faces so opposite faces sum to 21 (like a real die).
  const cent = F.map((f) => norm([0, 1, 2].reduce((a, q) => [a[0] + V[f[q]][0], a[1] + V[f[q]][1], a[2] + V[f[q]][2]], [0, 0, 0])));
  const num = new Array(20).fill(0);
  let n = 1;
  for (let i = 0; i < 20 && n <= 10; i++) {
    if (num[i]) continue;
    let opp = 0, best = 9;
    for (let j = 0; j < 20; j++) { const d = dot(cent[i], cent[j]); if (d < best) { best = d; opp = j; } }
    num[i] = n; num[opp] = 21 - n; n++;
  }
  const faceOf = {}; num.forEach((v, i) => (faceOf[v] = i));

  // 3x3 rotation helpers
  const mul = (A, B) => { const R = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return R; };
  const apply = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  function axisAngle(ax, t) {
    const [x, y, z] = norm(ax), c = Math.cos(t), s = Math.sin(t), C = 1 - c;
    return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
  }
  function orientFor(value) {
    const fi = faceOf[value], nrm = cent[fi];
    const z = [0, 0, 1];
    let ax = cross(nrm, z), ang = Math.acos(Math.max(-1, Math.min(1, dot(nrm, z))));
    let M = len(ax) < 1e-6 ? (ang < 1 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : axisAngle([1, 0, 0], Math.PI)) : axisAngle(ax, ang);
    // roll so a vertex of the face points straight up
    const v0 = apply(M, V[F[fi][0]]), c0 = apply(M, cent[fi]);
    const d = [v0[0] - c0[0] * 1.2584, v0[1] - c0[1] * 1.2584];
    const a = Math.atan2(d[1], d[0]);
    M = mul(axisAngle([0, 0, 1], -Math.PI / 2 - a), M);
    return M;
  }

  const LIGHT = norm([-0.45, -0.6, 0.85]);
  function draw(ctx, M, cx, cy, size, opts) {
    opts = opts || {};
    const pts = V.map((v) => apply(M, v));
    const P = pts.map((p) => [cx + p[0] * size, cy + p[1] * size]);
    const faces = F.map((f, i) => {
      const nn = apply(M, cent[i]);
      return { f, i, nn, z: (pts[f[0]][2] + pts[f[1]][2] + pts[f[2]][2]) / 3 };
    }).filter((o) => o.nn[2] > 0.0001).sort((a, b) => a.z - b.z);
    const tint = opts.tint || [24, 118, 74];
    for (const o of faces) {
      const [a, b, c] = o.f;
      const lam = Math.max(0, dot(o.nn, LIGHT));
      const h = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
      const spec = Math.pow(Math.max(0, dot(o.nn, h)), 28);
      const k = 0.28 + 0.8 * lam;
      const col = tint.map((t) => Math.min(255, Math.round(t * k + 235 * spec)));
      ctx.beginPath(); ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(P[b][0], P[b][1]); ctx.lineTo(P[c][0], P[c][1]); ctx.closePath();
      const gx = ctx.createLinearGradient(P[a][0], P[a][1], (P[b][0] + P[c][0]) / 2, (P[b][1] + P[c][1]) / 2);
      gx.addColorStop(0, `rgb(${col[0] + 14},${col[1] + 18},${col[2] + 12})`);
      gx.addColorStop(1, `rgb(${col[0] * 0.82 | 0},${col[1] * 0.85 | 0},${col[2] * 0.82 | 0})`);
      ctx.fillStyle = gx; ctx.fill();
      ctx.lineJoin = "round";
      ctx.strokeStyle = opts.edge || "rgba(240,212,142,0.55)"; ctx.lineWidth = Math.max(1, size * 0.035); ctx.stroke();
      // engraved gold numeral, mapped onto the face plane
      if (o.nn[2] > 0.25) {
        const cc = [(pts[a][0] + pts[b][0] + pts[c][0]) / 3, (pts[a][1] + pts[b][1] + pts[c][1]) / 3, 0];
        const up = norm(sub(pts[a], [(pts[a][0] + pts[b][0] + pts[c][0]) / 3, (pts[a][1] + pts[b][1] + pts[c][1]) / 3, (pts[a][2] + pts[b][2] + pts[c][2]) / 3]));
        const rt = norm(cross(o.nn, up));
        const s = size * 0.5;
        ctx.save();
        ctx.setTransform(opts.dpr * rt[0] * s / 40, opts.dpr * rt[1] * s / 40, -opts.dpr * up[0] * s / 40, -opts.dpr * up[1] * s / 40, opts.dpr * (cx + cc[0] * size), opts.dpr * (cy + cc[1] * size));
        const v = num[o.i];
        ctx.font = "600 30px Cinzel, Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(6,20,12,0.8)"; ctx.fillText(String(v), 1.2, 3.4);
        ctx.fillStyle = opts.numColor || (v === 20 ? "#fff4cf" : "#e6c477"); ctx.fillText(String(v), 0, 2);
        if (v === 6 || v === 9) { ctx.fillRect(-9, 18, 18, 2.5); }
        ctx.restore();
      }
    }
  }

  const D = (window.OnyxDice = { draw, orientFor, axisAngle, mul });
  let wrap, cvs, cap, ctx, dpr = 1;
  D.init = function (el) {
    wrap = el; cvs = el.querySelector("canvas"); cap = el.querySelector(".dice-cap");
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = 170 * dpr; cvs.height = 170 * dpr; ctx = cvs.getContext("2d");
  };
  D.quick = false;
  // show a roll: {value, title, line, verdict, kind:'hit'|'miss'|'crit'|'fumble'|'check', tint, quick}
  D.roll = function (o) {
    return new Promise((resolve) => {
      if (!wrap || window.__onyxNoAnim) { resolve(); return; }
      const quick = o.quick || D.quick;
      const T = quick ? 520 : 980, hold = quick ? 420 : 950;
      const Mf = orientFor(o.value);
      const ax = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
      const spins = (quick ? 2.2 : 3.4) * Math.PI * 2;
      wrap.className = "dice show";
      cap.innerHTML = `<b>${o.title}</b><span class="roll-line">rolling…</span>`;
      window.OnyxAudio && OnyxAudio.play("dice");
      const t0 = performance.now();
      let landed = false;
      function frame(now) {
        const t = Math.min(1, (now - t0) / T);
        const e = 1 - Math.pow(1 - t, 3);
        const M = mul(Mf, axisAngle(ax, spins * (1 - e)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, 170, 170);
        const bounce = Math.abs(Math.sin(e * Math.PI * 2.5)) * (1 - e) * 26;
        // shadow on the table
        ctx.save();
        const sg = ctx.createRadialGradient(88, 140, 4, 88, 140, 52);
        sg.addColorStop(0, "rgba(0,0,0,0.55)"); sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg; ctx.scale(1, 0.35); ctx.beginPath(); ctx.arc(88, 140 / 0.35, 52 - bounce * 0.6, 0, 7); ctx.fill();
        ctx.restore();
        if (landed && (o.kind === "crit" || o.value === 20)) {
          const gg = ctx.createRadialGradient(85, 80, 10, 85, 80, 80);
          gg.addColorStop(0, "rgba(240,212,142,0.45)"); gg.addColorStop(1, "rgba(240,212,142,0)");
          ctx.fillStyle = gg; ctx.fillRect(0, 0, 170, 170);
        }
        draw(ctx, M, 85, 80 - bounce, 44, { dpr, tint: o.tint });
        if (t >= 1 && !landed) {
          landed = true;
          window.OnyxAudio && OnyxAudio.play(o.kind === "crit" ? "crit" : "land");
          cap.innerHTML = `<b>${o.title}</b><span class="roll-line">${o.line || ""}</span><span class="verdict v-${o.kind || "check"}">${o.verdict || ""}</span>`;
          wrap.classList.add("landed");
          setTimeout(() => { wrap.className = "dice"; resolve(); }, hold);
        }
        if (!landed || (now - t0 < T + hold)) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  };
  // idle spinning die for the title screen
  D.idle = function (canvas) {
    const c = canvas.getContext("2d"), r = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.clientWidth || 120, H = canvas.clientHeight || 120;
    canvas.width = W * r; canvas.height = H * r;
    let a = 0, run = true;
    (function loop() {
      if (!run) return;
      if (canvas.offsetParent !== null) {
        a += 0.008;
        const M = mul(axisAngle([0.3, 1, 0.2], a * 2.1), axisAngle([1, 0, 0.4], a));
        c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H);
        draw(c, M, W / 2, H / 2, Math.min(W, H) * 0.3, { dpr: r });
      }
      requestAnimationFrame(loop);
    })();
    return () => (run = false);
  };
})();
