/* O'Neills Onyx: painted tabletop miniatures. Each piece is a little figure on a round base, cached once per size.
   v2: the figure itself comes from photographed-style painted miniature art (img/figs/<faction>.webp atlases, loaded
   lazily the first time a faction is drawn). Until an atlas arrives, or if it fails, the procedural sculpts below draw. The base rim carries the team metal, an inner band the faction metal.
   Purely visual: the board and battle scenes draw these instead of the old glyph tokens. */
(function () {
  const Art = window.OnyxArt;
  const F = (window.OnyxFigs = {});
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // ---- faction palettes: cloth, cloth2 (trim/second colour), cloak, metal, leather, skin, hair, glow
  const PAL = {
    humans: { cloth: "#2f6c47", cloth2: "#d9c99c", cloak: "#1f4a31", metal: "#b9c1c6", leather: "#6a4a2c", skin: "#d8a47e", hair: "#5a3a22", glow: "#ffd27a", wood: "#7a5631" },
    elves: { cloth: "#4a8a5c", cloth2: "#b9d3a8", cloak: "#2b5139", metal: "#ddd6ae", leather: "#7b6040", skin: "#eed8bf", hair: "#e6d193", glow: "#d6ecff", wood: "#8c6a3e" },
    orcs: { cloth: "#6e4c2b", cloth2: "#9a7a44", cloak: "#4a3420", metal: "#7d756a", leather: "#5a3c22", skin: "#6f8c4b", hair: "#262620", glow: "#a9e2ff", wood: "#6a4a2a" },
    undead: { cloth: "#4c3e60", cloth2: "#7a6b84", cloak: "#2d2340", metal: "#8e8874", leather: "#4a3f3a", skin: "#ddd4bd", hair: "#d8d0bb", glow: "#c39bff", wood: "#5a4a40", bone: 1 },
    dwarves: { cloth: "#2f6a4e", cloth2: "#d8b45a", cloak: "#24503c", metal: "#b08a4e", leather: "#5e4128", skin: "#d6a27c", hair: "#a8743a", glow: "#f6ce78", wood: "#6e5030" },
    // rules v14: the Mireborn, the Drakeguard and the Tinker Guild
    lizardfolk: { cloth: "#4d7a4a", cloth2: "#c8d6a0", cloak: "#2d5a4a", metal: "#b8a36a", leather: "#6b5434", skin: "#6f9a5a", hair: "#3d5a3a", glow: "#b6f0a0", wood: "#7a5f3a" },
    dragonborn: { cloth: "#2f4f86", cloth2: "#e2c46e", cloak: "#243a66", metal: "#d6b45e", leather: "#5e4128", skin: "#b08a52", hair: "#6a5a3a", glow: "#cfe6ff", wood: "#6e5030" },
    goblins: { cloth: "#6a6a32", cloth2: "#d0b06a", cloak: "#4a4a2a", metal: "#9a8a6a", leather: "#6b4a2e", skin: "#7fae5a", hair: "#3a3a2a", glow: "#a0f0e6", wood: "#7a5a34" },
    neutral: { cloth: "#6b5b3e", cloth2: "#b8a27a", cloak: "#4a3e2a", metal: "#a8a49a", leather: "#5e4630", skin: "#d4a07a", hair: "#4a3424", glow: "#ffe2a0", wood: "#6e5232" },
  };
  F.PAL = PAL;
  // ---- colour helpers
  function hx(c) { if (c[0] === "r") return c.slice(c.indexOf("(") + 1, -1).split(",").map(Number); c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mix(c, t, k) { const a = hx(c), b = hx(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`; }
  const lt = (c, k) => mix(c, "#fff8e8", k), dk = (c, k) => mix(c, "#050605", k);
  // ---- drawing primitives (design units: base radius 21, ground at y≈4, head top ≈ -36)
  let X = null; // current context
  function grad(x0, y0, x1, y1, col) { const g = X.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, lt(col, 0.28)); g.addColorStop(0.5, col); g.addColorStop(1, dk(col, 0.35)); return g; }
  function poly(pts, col, gx) { X.beginPath(); pts.forEach(([a, b], i) => (i ? X.lineTo(a, b) : X.moveTo(a, b))); X.closePath(); fillB(pts, col, gx); }
  function bbox(pts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
  function fillB(pts, col, gx) { const [a, b, c, d] = bbox(pts); X.fillStyle = gx === false ? col : grad(a, b, c, d, col); X.fill(); }
  function ell(x, y, rx, ry, col, rot) { X.beginPath(); X.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, 7); X.fillStyle = grad(x - rx, y - ry, x + rx, y + ry, col); X.fill(); }
  function circ(x, y, r, col) { X.beginPath(); X.arc(x, y, r, 0, 7); const g = X.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.05); g.addColorStop(0, lt(col, 0.35)); g.addColorStop(0.6, col); g.addColorStop(1, dk(col, 0.4)); X.fillStyle = g; X.fill(); }
  function line(x0, y0, x1, y1, w, col, cap) { X.lineCap = cap || "round"; X.lineWidth = w; const g = X.createLinearGradient(x0 - w, y0 - w, x1 + w, y1 + w); g.addColorStop(0, lt(col, 0.25)); g.addColorStop(1, dk(col, 0.3)); X.strokeStyle = g; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); }
  function curve(pts, w, col) { X.lineCap = "round"; X.lineJoin = "round"; X.lineWidth = w; X.strokeStyle = col; X.beginPath(); pts.forEach(([a, b], i) => (i ? X.lineTo(a, b) : X.moveTo(a, b))); X.stroke(); }
  function glow(x, y, r, col, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); const c = hx(col); g.addColorStop(0, `rgba(${c},${a || 0.95})`); g.addColorStop(0.35, `rgba(${c},${(a || 0.95) * 0.55})`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); }
  // ---- body parts
  function legs(P, o) {
    const sp = o.wide ? 4.6 : 3.4, top = o.hip || -10, w = o.legW || 4.2;
    line(-sp, top, -sp - 0.6, 2.5, w, o.legCol || P.leather); line(sp, top, sp + 0.6, 2.5, w, o.legCol || P.leather);
    ell(-sp - 1, 3.4, w * 0.75, 1.9, dk(P.leather, 0.35)); ell(sp + 1, 3.4, w * 0.75, 1.9, dk(P.leather, 0.35));
  }
  function torso(P, o) {
    const s = o.sh || 7.5, w = o.waist || 6, top = o.top || -22, hem = o.hem != null ? o.hem : -3, hw = o.hemW || s + 0.5, col = o.col || P.cloth;
    poly([[-s, top], [s, top], [w, top + 12], [hw, hem], [-hw, hem], [-w, top + 12]], col);
    if (o.belt !== false) { X.fillStyle = dk(P.leather, 0.2); X.fillRect(-w - 0.3, top + 11, w * 2 + 0.6, 2); X.fillStyle = "#d2ac5c"; X.fillRect(-1.2, top + 11.1, 2.4, 1.8); }
    if (o.mail) { X.save(); X.globalAlpha = 0.5; X.fillStyle = P.metal; X.beginPath(); X.moveTo(-s, top); X.lineTo(s, top); X.lineTo(w, top + 6); X.lineTo(-w, top + 6); X.closePath(); X.fill(); X.restore(); }
    if (o.trim) { X.strokeStyle = o.trim; X.lineWidth = 1; X.beginPath(); X.moveTo(0, top + 1); X.lineTo(0, hem - 0.5); X.stroke(); }
  }
  function robe(P, o) {
    const top = o.top || -22, col = o.col || P.cloth;
    poly([[-7, top], [7, top], [10, 3], [-10, 3]], col);
    X.fillStyle = dk(col, 0.25); X.beginPath(); X.moveTo(-1, top + 8); X.lineTo(1, top + 8); X.lineTo(2.5, 3); X.lineTo(-2.5, 3); X.closePath(); X.fill();
    if (o.trim) { X.strokeStyle = o.trim; X.lineWidth = 1.1; X.beginPath(); X.moveTo(-10, 2.4); X.lineTo(10, 2.4); X.stroke(); X.beginPath(); X.moveTo(-4, top); X.lineTo(0, top + 6); X.lineTo(4, top); X.stroke(); }
  }
  function cape(P, col, wide) { const w = wide || 11; poly([[-7, -22], [7, -22], [w, 3], [0, 4.5], [-w, 3]], col || P.cloak); }
  function arm(P, sx, sy, hx2, hy, col, w) { line(sx, sy, (sx + hx2) / 2 + (sx < 0 ? -1 : 1), (sy + hy) / 2, w || 3.6, col || P.cloth); line((sx + hx2) / 2 + (sx < 0 ? -1 : 1), (sy + hy) / 2, hx2, hy, (w || 3.6) * 0.9, col || P.cloth); circ(hx2, hy, 1.7, P.bone ? P.skin : P.skin); }
  function head(P, o) {
    const y = o.y || -27, r = o.r || 5, x = o.x || 0;
    line(x, y + 3, x, y + 6.5, 3, P.skin);
    if (o.hairBack) poly([[x - r - 0.8, y - 1], [x + r + 0.8, y - 1], [x + r + 1.2, y + 9], [x - r - 1.2, y + 9]], P.hair);
    if (o.ears) { poly([[x - r + 0.5, y], [x - r - 3.8, y - 3], [x - r + 0.6, y + 2]], P.skin); poly([[x + r - 0.5, y], [x + r + 3.8, y - 3], [x + r - 0.6, y + 2]], P.skin); }
    circ(x, y, r, P.skin);
    if (P.bone || o.skull) { X.fillStyle = "#1a1418"; X.beginPath(); X.arc(x - 1.9, y - 0.3, 1.35, 0, 7); X.arc(x + 1.9, y - 0.3, 1.35, 0, 7); X.fill(); X.fillRect(x - 1.6, y + 2.4, 3.2, 0.8); if (o.eyes !== false) { glowDot(x - 1.9, y - 0.3, P.glow); glowDot(x + 1.9, y - 0.3, P.glow); } }
    else { X.fillStyle = "rgba(25,15,10,0.85)"; X.fillRect(x - 2.4, y - 0.6, 1.3, 1.1); X.fillRect(x + 1.1, y - 0.6, 1.3, 1.1); }
    if (o.tusks) { X.fillStyle = "#f2ead2"; poly([[x - 2.2, y + 2.2], [x - 1.4, y + 2.2], [x - 2.1, y - 0.2]], "#f2ead2", false); poly([[x + 2.2, y + 2.2], [x + 1.4, y + 2.2], [x + 2.1, y - 0.2]], "#f2ead2", false); }
    if (o.beard) poly([[x - r + 0.5, y + 1], [x + r - 0.5, y + 1], [x + 2, y + r + 6], [x - 2, y + r + 6]], o.beard);
    if (o.hair) { X.save(); X.beginPath(); X.arc(x, y, r + 0.3, Math.PI * 1.02, Math.PI * 1.98); X.lineTo(x + r, y - 1); X.lineTo(x - r, y - 1); X.closePath(); X.fillStyle = grad(x - r, y - r, x + r, y, P.hair); X.fill(); X.restore(); }
  }
  function glowDot(x, y, col) { glow(x, y, 2.2, col, 0.9); }
  function helm(P, y, o) {
    o = o || {}; const r = 5.4;
    X.beginPath(); X.arc(0, y, r, Math.PI, 0); X.lineTo(r, y + 1.4); X.lineTo(-r, y + 1.4); X.closePath(); X.fillStyle = grad(-r, y - r, r, y + 1, o.col || P.metal); X.fill();
    if (o.nasal !== false) { X.fillStyle = dk(o.col || P.metal, 0.15); X.fillRect(-0.7, y, 1.4, 4); }
    if (o.crest) { X.fillStyle = o.crest; X.beginPath(); X.moveTo(-1, y - r); X.quadraticCurveTo(4, y - r - 6, 8, y - r + 1); X.quadraticCurveTo(4, y - r - 2, 1, y - r + 1); X.closePath(); X.fill(); }
    if (o.horns) { poly([[-r + 0.5, y - 1], [-r - 4, y - 7], [-r - 1.2, y - 2.5]], "#e8dcc0"); poly([[r - 0.5, y - 1], [r + 4, y - 7], [r + 1.2, y - 2.5]], "#e8dcc0"); }
  }
  function hood(P, y, col) { col = col || P.cloak; poly([[-6.3, y + 4], [-6.6, y - 2], [-3, y - 6.8], [2.5, y - 7.4], [6.6, y - 2], [6.3, y + 4], [4.4, y + 1], [4.2, y - 3], [-4.2, y - 3], [-4.4, y + 1]], col); }
  function wizHat(P, y, col) { poly([[-8, y - 2.5], [8, y - 2.5], [5, y - 4.5], [1.5, y - 15], [-4.5, y - 4.5]], col || P.cloak); X.fillStyle = "#d2ac5c"; X.fillRect(-4.6, y - 4.6, 9.4, 1.2); }
  function kettle(P, y) { ell(0, y - 2, 8, 2.2, P.metal); X.beginPath(); X.arc(0, y - 2.5, 4.6, Math.PI, 0); X.fillStyle = grad(-5, y - 7, 5, y, P.metal); X.fill(); }
  function circlet(y, col) { X.strokeStyle = col || "#e4c46e"; X.lineWidth = 1.3; X.beginPath(); X.ellipse(0, y - 1.8, 5.2, 1.5, 0, 0, 7); X.stroke(); X.fillStyle = "#f6e6a6"; X.beginPath(); X.arc(0, y - 3.2, 1, 0, 7); X.fill(); }
  function crown(y, col) { const c = col || "#e0bc5e"; poly([[-5, y - 2], [-5, y - 7], [-2.5, y - 4.5], [0, y - 8.5], [2.5, y - 4.5], [5, y - 7], [5, y - 2]], c); X.fillStyle = "#3f8f5f"; X.beginPath(); X.arc(0, y - 3.4, 0.9, 0, 7); X.fill(); }
  function antlers(y) { curve([[-3, y - 4], [-6, y - 9], [-9, y - 12]], 1.2, "#cdbb8e"); curve([[-6, y - 9], [-8, y - 8]], 1, "#cdbb8e"); curve([[3, y - 4], [6, y - 9], [9, y - 12]], 1.2, "#cdbb8e"); curve([[6, y - 9], [8, y - 8]], 1, "#cdbb8e"); }
  // ---- weapons
  function sword(x, y, len, ang, P, big) { X.save(); X.translate(x, y); X.rotate(ang || 0); const w = big ? 2.8 : 2.1;
    poly([[-w / 2, -2], [w / 2, -2], [w / 2, -len + 2], [0, -len], [-w / 2, -len + 2]], "#d9dde0"); X.fillStyle = "rgba(255,255,255,0.5)"; X.fillRect(-0.25, -len + 2, 0.5, len - 4);
    X.fillStyle = "#c9a24f"; X.fillRect(-3.4, -2.6, 6.8, 1.6); X.fillStyle = P.leather; X.fillRect(-0.9, -1, 1.8, 3.4); X.fillStyle = "#c9a24f"; X.beginPath(); X.arc(0, 3, 1.1, 0, 7); X.fill(); X.restore(); }
  function spear(x, y0, y1, P, tip) { line(x, y0, x - 0.8, y1, 1.6, P.wood); X.save(); X.translate(x - 0.8, y1); poly([[0, -6.5], [2, -1.5], [0, 0.5], [-2, -1.5]], tip || "#dfe3e5"); X.restore(); }
  function axe(x, y0, y1, P, big) { line(x, y0, x, y1, big ? 2 : 1.6, P.wood); X.save(); X.translate(x, y1 + 2.5); const k = big ? 1.5 : 1;
    X.beginPath(); X.moveTo(0, -2 * k); X.quadraticCurveTo(-7 * k, -6 * k, -7.5 * k, 1 * k); X.quadraticCurveTo(-6 * k, 4 * k, 0, 2.5 * k); X.closePath(); X.fillStyle = grad(-7 * k, -6 * k, 0, 4 * k, P.metal); X.fill();
    if (big) { X.beginPath(); X.moveTo(0, -2 * k); X.quadraticCurveTo(6 * k, -5 * k, 6.5 * k, 1 * k); X.quadraticCurveTo(5 * k, 3.5 * k, 0, 2.5 * k); X.closePath(); X.fill(); } X.restore(); }
  function bow(x, y0, y1, P, long) { X.save(); X.lineCap = "round"; X.strokeStyle = grad(x, y0, x + 4, y1, P.wood); X.lineWidth = long ? 1.8 : 1.6; const m = (y0 + y1) / 2, h = (y1 - y0) / 2;
    X.beginPath(); X.moveTo(x - 1, y0); X.quadraticCurveTo(x + h * 0.55, m, x - 1, y1); X.stroke(); X.strokeStyle = "rgba(240,232,210,0.85)"; X.lineWidth = 0.5; X.beginPath(); X.moveTo(x - 1, y0); X.lineTo(x - 1, y1); X.stroke(); X.restore(); }
  function crossbow(x, y, P) { line(x - 8, y, x + 8, y, 2, P.wood); curve([[x + 6, y - 6], [x + 8, y], [x + 6, y + 6]], 1.6, P.metal); X.strokeStyle = "rgba(230,225,210,0.8)"; X.lineWidth = 0.5; X.beginPath(); X.moveTo(x + 6, y - 6); X.lineTo(x + 2, y); X.lineTo(x + 6, y + 6); X.stroke(); }
  function staff(x, y0, y1, P, orb) { line(x, y0, x - 0.6, y1, 1.7, P.wood); if (orb) { glow(x - 0.6, y1 - 1.5, 7.5, orb, 0.75); circ(x - 0.6, y1 - 1.5, 2, lt(orb, 0.4)); } }
  function ladle(x, y, P) { line(x, y + 2, x - 2, y - 13, 1.3, P.metal); ell(x - 2.2, y - 14.5, 2.4, 1.7, P.metal); }
  function shield(x, y, P, o) { o = o || {}; const w = o.w || 6.5, h = o.h || 9;
    if (o.round) { circ(x, y, w + 0.8, o.rim || P.metal); circ(x, y, w - 0.6, o.field || P.cloth); circ(x, y, 1.6, o.rim || P.metal); return; }
    const pts = [[x - w, y - h], [x + w, y - h], [x + w, y - 1], [x, y + h + 2], [x - w, y - 1]];
    poly(pts, o.rim || P.metal); const k = 0.78, p2 = pts.map(([a, b]) => [x + (a - x) * k, y + (b - y) * k]); poly(p2, o.field || P.cloth);
    X.fillStyle = o.emb || "#d9b35e"; X.beginPath(); X.arc(x, y - 1.5, 1.8, 0, 7); X.fill(); }
  function sack(P, x, y) { ell(x, y, 5.5, 6.5, "#b49a6a"); X.strokeStyle = dk("#b49a6a", 0.4); X.lineWidth = 0.9; X.beginPath(); X.moveTo(x - 2, y - 6); X.lineTo(x + 2, y - 6); X.stroke(); }
  // ---- whole figures
  function humanoid(P, o) {
    o = o || {}; const fy = o.lift || 0; X.save(); X.translate(0, fy); if (o.scale) X.scale(o.scale, o.scale);
    if (o.back) o.back();
    if (o.cape) cape(P, o.capeCol, o.capeW);
    if (o.robe) robe(P, { col: o.robeCol, trim: o.trim }); else { legs(P, o); torso(P, { col: o.col, mail: o.mail, trim: o.trim, sh: o.sh, waist: o.waist, hemW: o.hemW }); }
    const hy = o.hy || -27;
    if (o.offBehind) o.offBehind();
    arm(P, 7, -20.5, o.oh ? o.oh[0] : 9.5, o.oh ? o.oh[1] : -12, o.armCol || o.col || (o.robe ? o.robeCol || P.cloth : P.cloth), o.armW);
    head(P, { y: hy, r: o.hr, hair: o.hair, hairBack: o.hairBack, ears: o.ears, tusks: o.tusks, beard: o.beard, skull: o.skull });
    if (o.hat) o.hat(hy);
    if (o.off) o.off();
    arm(P, -7, -20.5, o.wh ? o.wh[0] : -10, o.wh ? o.wh[1] : -12, o.armCol || o.col || (o.robe ? o.robeCol || P.cloth : P.cloth), o.armW);
    if (o.weapon) o.weapon();
    X.restore();
  }
  function skeleton(P, o) {
    o = o || {}; const B = "#ddd5bf";
    line(-3, -10, -3.6, 2.5, 1.7, B); line(3, -10, 3.6, 2.5, 1.7, B); ell(-3.8, 3.2, 2, 1.1, B); ell(3.8, 3.2, 2, 1.1, B);
    ell(0, -10, 4.6, 1.8, B); line(0, -10, 0, -21, 1.6, B);
    for (let i = 0; i < 4; i++) curve([[-5 + i * 0.3, -19 + i * 2.2], [0, -18 + i * 2.2], [5 - i * 0.3, -19 + i * 2.2]], 1.1, B);
    if (o.rag) { X.save(); X.globalAlpha = 0.85; poly([[-6, -22], [6, -22], [7, -8], [3, -10], [0, -6], [-3, -10], [-7, -8]], o.rag); X.restore(); }
    if (o.offBehind) o.offBehind();
    line(6, -21, 9, -14, 1.5, B); line(9, -14, o.oh ? o.oh[0] : 10, o.oh ? o.oh[1] : -9, 1.4, B);
    head(P, { y: -26.5, r: 4.8, skull: true });
    if (o.hat) o.hat(-26.5);
    if (o.off) o.off();
    line(-6, -21, -9, -14, 1.5, B); line(-9, -14, o.wh ? o.wh[0] : -10, o.wh ? o.wh[1] : -9, 1.4, B);
    if (o.weapon) o.weapon();
  }
  function quad(o) { // a four-legged beast facing viewer-left: body, legs, neck, head, tail
    const c = o.col, s = o.s || 1; X.save(); X.translate(o.x || 0, o.y || 0); X.scale(s, s);
    const by = -8;
    line(13, by - 1, 19, by - 7 + (o.tailUp ? -4 : 3), 2, dk(c, 0.15));
    line(-10, by + 2, -11, 3, 3, dk(c, 0.2)); line(9, by + 2, 10, 3, 3, dk(c, 0.2));
    ell(1, by, 14, 6.2, c);
    line(-7, by + 3, -8, 3.5, 3.2, c); line(7, by + 3, 7.5, 3.5, 3.2, c);
    if (o.barding) { X.save(); X.globalAlpha = 0.95; poly([[-10, by - 4], [12, by - 4], [13, by + 4], [-11, by + 4]], o.barding); X.fillStyle = "#d2ac5c"; X.fillRect(-11, by + 3.2, 24, 1.1); X.restore(); }
    if (o.stripes) { X.strokeStyle = dk(c, 0.45); X.lineWidth = 1; for (let i = -6; i <= 10; i += 4) { X.beginPath(); X.moveTo(i, by - 5.5); X.lineTo(i - 1, by - 1); X.stroke(); } }
    line(-10, by - 2, -15, by - 9, 5, c);
    if (o.headKind === "horse") { ell(-18, by - 10.5, 5.5, 3, c, 0.5); X.fillStyle = dk(c, 0.5); X.beginPath(); X.arc(-17, by - 12, 0.8, 0, 7); X.fill(); poly([[-14.5, by - 13], [-13.5, by - 17], [-12.5, by - 13]], c); curve([[-12, by - 13], [-9, by - 6], [-7, by - 4]], 1.8, o.mane || dk(c, 0.5)); }
    else { circ(-16, by - 10, 4.4, c); ell(-19.5, by - 8.8, 2.8, 2, lt(c, 0.1)); poly([[-17.5, by - 13.5], [-16, by - 18], [-14, by - 13.5]], c); poly([[-14.5, by - 13], [-12.5, by - 17], [-12, by - 12]], c);
      X.fillStyle = o.eye || "#f2d27a"; X.beginPath(); X.arc(-17.5, by - 10.8, 0.9, 0, 7); X.fill(); if (o.eye) glow(-17.5, by - 10.8, 2.5, o.eye, 0.8); }
    if (o.ribs) { X.strokeStyle = "rgba(230,222,200,0.75)"; X.lineWidth = 0.9; for (let i = -6; i <= 8; i += 3) { X.beginPath(); X.moveTo(i, by - 5); X.quadraticCurveTo(i + 1, by, i, by + 4.5); X.stroke(); } }
    X.restore();
  }
  function wings(col, up, feather) {
    for (const sgn of [-1, 1]) {
      X.save(); X.scale(sgn, 1);
      const pts = [[2, -16], [10, -30 - up], [22, -36 - up], [19, -28 - up], [24, -26 - up], [17, -21 - up * 0.5], [21, -17], [11, -14]];
      poly(pts, col);
      X.strokeStyle = feather || dk(col, 0.35); X.lineWidth = 0.7; for (let i = 0; i < 4; i++) { X.beginPath(); X.moveTo(4 + i * 1.5, -16); X.lineTo(12 + i * 3, -31 - up + i * 3); X.stroke(); }
      X.restore();
    }
  }
  function rider(P, o) { // a small seated rider: torso, head, arms; placed above a mount
    X.save(); X.translate(o.x || 2, o.y || -12); X.scale(0.82, 0.82);
    poly([[-6.5, -20], [6.5, -20], [6, -6], [-6, -6]], o.col || P.cloth);
    if (o.cape) poly([[5, -20], [11, -2], [4, -4]], o.cape);
    line(-5, -4, -9, 3, 3.6, P.leather);
    arm(P, 6, -18.5, 8, -10, o.col || P.cloth);
    head(P, { y: -25, hair: o.hair, ears: o.ears, tusks: o.tusks });
    if (o.hat) o.hat(-25);
    arm(P, -6, -18.5, -9, -11, o.col || P.cloth);
    if (o.weapon) o.weapon();
    X.restore();
  }
  // ---- the roster: what each piece looks like
  const DRAW = {};
  DRAW.shield = (P, f) => {
    if (f === "elves") return humanoid(P, { col: P.cloth, hair: true, hairBack: true, ears: true, hat: (y) => circlet(y), oh: [10, -13], off: () => shield(10.5, -12, P, { w: 4.8, h: 10, field: P.cloak, rim: P.metal }), weapon: () => spear(-10, 3, -38, P) });
    if (f === "orcs") return humanoid(P, { col: P.cloth, wide: 1, sh: 8.5, waist: 7, hemW: 9, tusks: true, mail: true, hat: (y) => helm(P, y, { horns: 1, nasal: false }), wh: [-9, -14], oh: [6, -13], weapon: () => { axe(-9, -2, -33, P, true); } });
    if (f === "undead") return humanoid(GH(P), { col: "#5b6650", armCol: "#7f8a70", hr: 4.8, oh: [10, -13], off: () => shield(10.5, -12, P, { round: 1, w: 6, field: "#3d3248", rim: "#8e8874" }), weapon: () => sword(-10, -12, 15, -0.35, P)  });
    return humanoid(P, { col: P.cloth, mail: true, trim: "#d2ac5c", hat: (y) => helm(P, y), oh: [10, -13], off: () => shield(10.5, -12, P, { field: P.cloth, rim: "#c9a24f" }), weapon: () => sword(-10, -12, 17, -0.25, P) });
  };
  // rules v12: reach-2 polearm troops and the forward Barracks (procedural stand-ins until the painted sheet is in)
  DRAW.polearm = (P, f) => {
    const blade = f === "undead" ? "#8e8874" : f === "orcs" ? "#e6dcc0" : "#d7dcde";
    const pole = () => { line(-10, 6, -11.5, -47, 1.7, P.wood); X.save(); X.translate(-11.5, -47); poly([[0, -7], [1.9, -1.2], [0, 0.6], [-1.9, -1.2]], blade); X.restore(); if (f !== "orcs") poly([[-11.2, -43], [-18, -45.5], [-17.5, -37], [-11, -39]], blade); else { line(-12.5, -40, -10, -40, 1.2, P.leather); } };
    if (f === "elves") return humanoid(P, { col: P.cloth, cape: 1, capeCol: P.cloak, hair: true, hairBack: true, ears: true, hat: (y) => circlet(y), wh: [-10, -14], oh: [-9, -26], weapon: pole });
    if (f === "orcs") return humanoid(P, { col: P.cloth, wide: 1, sh: 8.5, waist: 7, hemW: 9, tusks: true, mail: true, hat: (y) => helm(P, y, { horns: 1, nasal: false }), wh: [-10, -14], oh: [-9, -26], weapon: pole });
    if (f === "undead") return humanoid(GH(P), { col: "#5b6650", armCol: "#7f8a70", hr: 4.8, wh: [-10, -14], oh: [-9, -26], weapon: pole });
    return humanoid(P, { col: P.cloth, mail: true, trim: "#d2ac5c", hat: (y) => kettle(P, y), wh: [-10, -14], oh: [-9, -26], weapon: pole });
  };
  DRAW.barracks = (P) => {
    const st = "#7b7d78", st2 = "#5b5d58", oak = "#5a3c22", roof = "#6b4a2c";
    X.fillStyle = "rgba(60,44,28,0.9)"; X.beginPath(); X.ellipse(0, 3, 30, 6, 0, 0, 7); X.fill();
    X.fillStyle = st; X.fillRect(-24, -20, 48, 23); X.fillStyle = st2; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) X.fillRect(-24 + c * 8 + (r & 1 ? 4 : 0), -20 + r * 6, 7, 0.8);
    X.fillStyle = "#8a6a44"; X.fillRect(-24, -34, 48, 14); X.fillStyle = oak; for (const xx of [-24, -12, 0, 12, 22]) X.fillRect(xx, -34, 2, 14); X.fillRect(-24, -21, 48, 2); X.fillRect(-24, -35, 48, 2);
    poly([[-29, -33], [0, -56], [29, -33]], roof); X.fillStyle = "#4a321c"; for (let i = 1; i < 5; i++) X.fillRect(-27 + i * 1.2, -33 - i * 4.6, 54 - i * 2.4, 1);
    X.fillStyle = st2; X.fillRect(12, -58, 7, 14);
    X.fillStyle = "#3b2715"; X.beginPath(); X.moveTo(-6, 3); X.lineTo(-6, -10); X.arc(0, -10, 6, Math.PI, 0); X.lineTo(6, 3); X.closePath(); X.fill();
    X.fillStyle = P.cloth || "#2f6c47"; X.fillRect(-4, -32, 8, 11); X.fillStyle = "#d2ac5c"; X.fillRect(-1, -30, 2, 6);
  };
  const GH = (P) => ({ ...P, skin: "#9aa58a", hair: "#2a2a26", bone: 0 }); // ghouls: grey-green flesh, not bare bone
  DRAW.bow = (P, f) => {
    if (f === "elves") return humanoid(P, { col: P.cloth, cape: 1, capeCol: P.cloak, ears: true, hat: (y) => hood(P, y), wh: [-9, -16], oh: [11, -16], off: () => bow(12, -36, 2, P, true), back: () => { line(-5, -24, -8, -8, 2.4, P.leather); for (let i = 0; i < 3; i++) line(-5 + i * 0.6, -25, -6 + i * 0.6, -29, 0.6, "#efe6cc"); } });
    if (f === "orcs") return humanoid(P, { col: P.cloth, wide: 1, sh: 8, tusks: true, hair: true, wh: [-12, -26], oh: [9, -10], weapon: () => { X.save(); X.translate(-12, -27); X.rotate(-0.6); axe(0, 4, -6, P); X.restore(); }, off: () => { axe(10, -6, -16, P); } });
    if (f === "undead") return skeleton(P, { rag: P.cloth, hat: (y) => hood(P, y, P.cloak), oh: [11, -16], off: () => bow(12, -36, 2, P, true) });
    return humanoid(P, { col: P.cloth, mail: true, hat: (y) => kettle(P, y), wh: [-7, -15], oh: [7, -15], weapon: () => crossbow(0, -15, P) });
  };
  DRAW.mage = (P, f) => {
    const orb = f === "humans" ? "#ffb347" : P.glow;
    if (f === "elves") return humanoid(P, { robe: 1, robeCol: P.cloth, trim: "#e4d79a", hair: true, hairBack: true, ears: true, hat: (y) => antlers(y), weapon: () => staff(-10, 3, -38, P, orb) });
    if (f === "orcs") return humanoid(P, { robe: 1, robeCol: P.cloth, trim: "#9fd0e6", tusks: true, hair: true, hat: (y) => { X.fillStyle = "#e9dfc6"; X.beginPath(); X.arc(0, y - 5.5, 2.4, 0, 7); X.fill(); }, weapon: () => { staff(-10, 3, -38, P, orb); curve([[-10, -40], [-7, -44], [-11, -47]], 0.9, "#cfeeff"); } });
    if (f === "undead") return humanoid(P, { robe: 1, robeCol: "#2b2236", trim: "#9d7fd0", hat: (y) => hood(P, y, "#1e1728"), weapon: () => staff(-10, 3, -38, P, orb), skull: true });
    return humanoid(P, { robe: 1, robeCol: "#3b5f86", trim: "#e2c27a", beard: "#d9d4c8", hat: (y) => wizHat(P, y, "#2e4d70"), weapon: () => staff(-10, 3, -38, P, orb) });
  };
  DRAW.rider = (P, f) => {
    if (f === "elves") { quad({ col: "#a68a5e", stripes: 1, eye: "#e8f2a0", headKind: "cat", tailUp: 1 }); return rider(P, { col: P.cloth, hair: true, ears: true, cape: P.cloak, weapon: () => spear(-9, -2, -30, P) }); }
    if (f === "orcs") { quad({ col: "#4c4740", eye: "#ffcf5a", headKind: "wolf" }); return rider(P, { col: P.cloth, tusks: true, hat: (y) => helm(P, y, { horns: 1, nasal: false }), weapon: () => axe(-9, -4, -28, P) }); }
    if (f === "undead") { X.save(); X.translate(2, 0); X.scale(1.12, 1.12); quad({ col: "#5d566a", eye: "#c39bff", ribs: 1, headKind: "wolf" }); X.restore(); return; }
    quad({ col: "#7b5a3c", headKind: "horse", barding: P.cloth, mane: "#2a1c12" });
    rider(P, { col: P.metal, cape: P.cloth, hat: (y) => helm(P, y, { crest: "#d2ac5c" }), weapon: () => { line(-8, -8, -26, -30, 1.6, P.wood); X.fillStyle = "#e4e6e8"; poly([[-26, -30], [-29, -35], [-24.5, -32]], "#e4e6e8"); X.fillStyle = "#2f6c47"; poly([[-22, -25], [-17, -27], [-20, -22]], P.cloth, false); } });
  };
  DRAW.flyer = (P, f) => {
    const w = f === "elves" ? "#e8e2d2" : f === "orcs" ? "#5b6a3c" : f === "undead" ? "#6f6c72" : "#b08a52";
    wings(w, 0, f === "orcs" || f === "undead" ? dk(w, 0.5) : null);
    if (f === "undead") { // gargoyle: a stone demon, no rider
      X.save(); X.translate(0, 0); legs(P, { legCol: "#6f6c72", wide: 1 }); torso(P, { col: "#77737a", belt: false, sh: 8, waist: 6.5 }); arm(P, 7, -20, 10, -11, "#77737a"); arm(P, -7, -20, -10, -11, "#77737a");
      head({ ...P, skin: "#7d7980", bone: 0 }, { y: -27, r: 5, tusks: true }); poly([[-4, -31], [-6.5, -37], [-2, -32]], "#8a858e"); poly([[4, -31], [6.5, -37], [2, -32]], "#8a858e"); glowDot(-1.8, -27.3, P.glow); glowDot(1.8, -27.3, P.glow); X.restore(); return;
    }
    quad({ col: w, headKind: f === "orcs" ? "wolf" : "cat", eye: "#f2d27a", s: 0.95 });
    if (f !== "orcs") { X.fillStyle = "#e8b84a"; poly([[-21, -17.5], [-26, -16], [-21, -15]], "#e8b84a"); }
    rider(P, { col: f === "humans" ? P.metal : P.cloth, cape: P.cloak, hair: f === "elves", ears: f === "elves", tusks: f === "orcs", hat: f === "humans" ? (y) => helm(P, y) : null, weapon: () => spear(-9, -4, -30, P) });
  };
  DRAW.cook = (P, f) => {
    if (f === "elves") return humanoid({ ...P, skin: "#9fbf86", hair: "#4f8a3a" }, { robe: 1, robeCol: "#5e9a4e", trim: "#cfe3a0", hair: true, hairBack: true, ears: true, hat: (y) => { for (let i = -2; i <= 2; i++) ell(i * 2.4, y - 5 - Math.abs(i) * -0.6, 2, 1.2, "#6fae52", i * 0.4); }, weapon: () => staff(-10, 3, -30, P, "#d8f5b0") });
    if (f === "orcs") return humanoid(P, { col: P.cloth, wide: 1, sh: 9, waist: 9, hemW: 10, tusks: true, trim: null, back: null, weapon: () => ladle(-10, -11, P), off: () => { X.fillStyle = "rgba(235,228,210,0.95)"; X.fillRect(-6, -14, 12, 12); } });
    if (f === "undead") return humanoid(GH(P), { col: "#5b6650", armCol: "#7f8a70", tusks: true, weapon: () => ladle(-10, -11, P), off: () => { X.fillStyle = "rgba(200,190,170,0.9)"; X.fillRect(-5.5, -14, 11, 11); } });
    return humanoid(P, { robe: 1, robeCol: "#e2d6b6", trim: P.cloth, hair: true, weapon: () => ladle(-10, -11, P), off: () => { X.fillStyle = P.cloth; X.fillRect(-1.6, -21.5, 3.2, 20); } });
  };
  DRAW.forager = (P, f) => {
    const tool = () => { if (f === "undead") { line(-10, 3, -11, -26, 1.5, P.wood); poly([[-13.5, -26], [-8.5, -26], [-9, -32], [-13, -32]], P.metal); } else { line(-10, 0, -11, -24, 1.5, P.wood); X.save(); X.translate(-11, -24); X.rotate(0.15); curve([[-6, 2], [0, -1], [6, 2]], 1.8, P.metal); X.restore(); } };
    if (f === "undead") return skeleton(P, { rag: "#5a4a3a", weapon: tool, hat: (y) => kettle({ ...P, metal: "#6a5a48" }, y) });
    return humanoid(P, { col: f === "orcs" ? P.cloth : "#8a6a3a", tusks: f === "orcs", ears: f === "elves", hair: true, back: () => sack(P, 6, -18), weapon: tool });
  };
  DRAW.brute = (P, f) => {
    if (f === "elves") { // elder treant
      line(-4, -6, -6, 3, 4, "#6b4e30"); line(4, -6, 6, 3, 4, "#6b4e30");
      poly([[-7, -26], [7, -26], [6, -4], [-6, -4]], "#7a5a38"); X.strokeStyle = "#4c3720"; X.lineWidth = 0.8; for (let i = -4; i <= 4; i += 2.5) { X.beginPath(); X.moveTo(i, -25); X.lineTo(i + 0.6, -5); X.stroke(); }
      curve([[-6, -22], [-13, -20], [-16, -28]], 2.6, "#6b4e30"); curve([[6, -22], [13, -20], [16, -28]], 2.6, "#6b4e30");
      for (const [x, y, r] of [[0, -34, 9], [-9, -31, 6], [9, -31, 6], [-15, -31, 4], [15, -31, 4], [0, -41, 6]]) circ(x, y, r, "#4f8a4a");
      glowDot(-2.2, -20, "#e8f2a0"); glowDot(2.2, -20, "#e8f2a0"); return;
    }
    if (f === "orcs") return humanoid({ ...P, skin: "#a08a6a" }, { scale: 1.12, col: "#5a4028", wide: 1, sh: 10, waist: 9, hemW: 10, legW: 5.5, armW: 4.6, hr: 5.4, wh: [-11, -10], weapon: () => { line(-11, -6, -15, -32, 3.6, "#6a4a2a"); circ(-15.3, -33, 3.2, "#5a3c22"); } });
    if (f === "undead") return humanoid({ ...P, skin: "#a59bb0", bone: 0 }, { scale: 1.12, col: "#4d4458", wide: 1, sh: 10, waist: 9, hemW: 10, legW: 5.5, armW: 4.6, weapon: () => { X.save(); X.translate(-11, -12); X.rotate(-0.3); poly([[-1, 0], [1, 0], [1, -6], [5, -16], [-3, -16], [-1, -6]], "#9a9a92"); X.restore(); }, off: () => { X.strokeStyle = "#2a1f33"; X.lineWidth = 0.7; for (let i = 0; i < 3; i++) { X.beginPath(); X.moveTo(-4 + i * 4, -20); X.lineTo(-4 + i * 4, -10); X.stroke(); for (let j = 0; j < 4; j++) { X.beginPath(); X.moveTo(-5 + i * 4, -19 + j * 2.6); X.lineTo(-3 + i * 4, -19 + j * 2.6); X.stroke(); } } } });
    return humanoid(P, { scale: 1.08, col: P.metal, mail: false, trim: "#d2ac5c", cape: 1, capeCol: P.cloth, hat: (y) => helm(P, y, { crest: "#2f6c47" }), wh: [-2, -14], oh: [2, -14], weapon: () => sword(0, -15, 26, -0.05, P, true) });
  };
  DRAW.siege = (P, f) => {
    const wood = f === "undead" ? "#5e5248" : "#8a6a3e";
    // frame and wheels
    poly([[-16, -4], [14, -4], [14, -1], [-16, -1]], wood);
    for (const x of [-11, 9]) { circ(x, 0, 4.3, dk(wood, 0.25)); X.strokeStyle = dk(wood, 0.6); X.lineWidth = 0.8; X.beginPath(); X.arc(x, 0, 4.3, 0, 7); X.stroke(); circ(x, 0, 1.1, P.metal); }
    if (f === "undead") { // corpse cart: a wagon heaped with bones, a skull lantern
      poly([[-15, -12], [13, -12], [14, -4], [-16, -4]], wood); for (let i = 0; i < 6; i++) circ(-11 + i * 4.4, -13.5 - (i % 2) * 1.8, 2.3, "#ddd5bf"); circ(-2, -17.5, 2.8, "#ddd5bf"); glowDot(-3, -18, P.glow); glowDot(-1, -18, P.glow);
      line(12, -12, 12, -26, 1.2, wood); glow(12, -27, 5, P.glow, 0.8); return;
    }
    if (f === "elves") { // ballista
      line(-2, -4, -2, -14, 2.2, wood); line(-15, -16, 12, -16, 2, wood); curve([[8, -26], [12, -16], [8, -6]], 1.8, "#c9b98a"); X.strokeStyle = "rgba(240,232,210,0.9)"; X.lineWidth = 0.6; X.beginPath(); X.moveTo(8, -26); X.lineTo(-6, -16); X.lineTo(8, -6); X.stroke();
      line(-20, -16, 4, -16, 1, "#e9e1c8"); poly([[-23, -16], [-19, -18], [-19, -14]], P.metal); return;
    }
    // mangonel / catapult
    line(-6, -4, -1, -17, 2.4, wood); line(6, -4, 1, -17, 2.4, wood); line(-4, -11, 4, -11, 1.4, wood);
    line(0, -16, 15, -30, 2.1, wood); ell(16.5, -31.5, 3.6, 2.2, dk(wood, 0.2), -0.7); circ(16.5, -33, 2.3, "#8a8680");
    line(0, -16, -9, -9, 2, wood); poly([[-12, -11], [-6, -11], [-6, -6], [-12, -6]], P.metal);
    if (f === "orcs") { for (const x of [-15, 13]) { poly([[x, -4], [x + 1.2, -9], [x + 2.4, -4]], "#d9d0b0"); } }
    else { X.fillStyle = P.cloth; X.fillRect(-15, -3.8, 29, 1.4); }
  };
  DRAW.hero = (P, f, cls) => {
    const cl = cls || "warrior", hat = f === "humans" ? (y) => crown(y) : f === "elves" ? (y) => circlet(y, "#f2e2a0") : f === "orcs" ? (y) => helm(P, y, { horns: 1, nasal: false, col: "#8a7a5a" }) : (y) => crown(y, "#cfc6d8");
    const base = { cape: 1, capeCol: f === "undead" ? "#3a2a4e" : f === "orcs" ? "#4a3a22" : P.cloak, capeW: 12, hair: f !== "undead" && f !== "orcs", hairBack: f === "elves", ears: f === "elves", tusks: f === "orcs", skull: f === "undead", sh: 8.5, hy: -28, hat };
    if (cl === "ranger") return humanoid(P, { ...base, col: P.cloth, hat: (y) => { hood(P, y, f === "undead" ? "#2a2236" : P.cloak); }, wh: [-9, -16], oh: [11, -16], off: () => bow(12, -38, 3, P, true) });
    if (cl === "mage") return humanoid(P, { ...base, robe: 1, robeCol: f === "humans" ? "#2e5a7a" : f === "undead" ? "#2b2236" : P.cloth, trim: "#e4c46e", weapon: () => staff(-10, 3, -40, P, f === "humans" ? "#ffb347" : P.glow) });
    if (cl === "healer") return humanoid(P, { ...base, robe: 1, robeCol: f === "undead" ? "#6a5a72" : "#e8ddc0", trim: "#d2ac5c", weapon: () => staff(-10, 3, -40, P, f === "undead" ? P.glow : "#fff2b0") });
    return humanoid(P, { ...base, col: f === "humans" ? P.metal : P.cloth, mail: f !== "humans", trim: "#d2ac5c", oh: [10, -13], off: () => shield(10.5, -12, P, { field: f === "undead" ? "#3d3248" : P.cloth, rim: "#d2ac5c", emb: "#f0d48e" }), weapon: () => sword(-10, -12, f === "orcs" ? 20 : 18, -0.25, P, f === "orcs") });
  };
  DRAW.skel = (P) => skeleton(P, { rag: "#4a3f3a", weapon: () => sword(-10, -9, 14, -0.3, { ...P, leather: "#4a3a2a" }) });
  DRAW.wight = () => { X.save(); X.globalAlpha = 0.88; const c = "#9fc4b8"; poly([[-7, -22], [7, -22], [9, -6], [6, 2], [3, -2], [0, 3], [-3, -2], [-6, 2], [-9, -6]], c); glow(0, -18, 16, "#bfe8da", 0.35); circ(0, -26, 5, "#cfe6dc"); X.fillStyle = "#0e1a16"; X.beginPath(); X.arc(-1.9, -26, 1.3, 0, 7); X.arc(1.9, -26, 1.3, 0, 7); X.fill(); glowDot(-1.9, -26, "#e8fff4"); glowDot(1.9, -26, "#e8fff4"); X.restore(); };
  DRAW.wolf = () => quad({ col: "#6e6a62", headKind: "wolf", eye: "#f2c84a", s: 1.05 });
  const trollFig = (king) => { const P = { ...PAL.neutral, skin: "#6e8a5a", cloth: "#4a3e2a", leather: "#3e3020" }; humanoid(P, { scale: king ? 1.18 : 1.1, col: "#5e7a4a", armCol: "#6e8a5a", wide: 1, sh: 10, waist: 9.5, hemW: 10, legW: 5.6, armW: 4.8, hr: 5.4, tusks: true, wh: [-11, -9], weapon: () => { line(-11, -5, -16, -30, 3.8, "#5a4028"); circ(-16.3, -31, 3.6, "#4c3a26"); }, hat: king ? (y) => crown(y) : null, off: () => { for (let i = 0; i < 4; i++) ell(-5 + i * 3.4, -20 + (i % 2) * 2, 2, 1.2, "#4f7a3a"); } }); };
  DRAW.troll = () => trollFig(false);
  DRAW.trollking = () => trollFig(true);
  DRAW.sellsword = () => { const P = PAL.neutral; humanoid(P, { col: "#6e5236", mail: true, hair: true, beard: "#5a3a22", wh: [-10, -12], weapon: () => sword(-10, -12, 18, -0.3, P) }); };
  DRAW.axeman = () => { const P = { ...PAL.neutral, cloth: "#5a4a6a" }; humanoid(P, { scale: 0.92, lift: 2, col: "#5a5a66", wide: 1, sh: 9, waist: 8.5, hemW: 9.5, legW: 5, mail: true, beard: "#b8742e", hat: (y) => helm(P, y, { nasal: true }), wh: [-10, -14], weapon: () => axe(-10, -2, -30, P, true) }); };
  DRAW.ranger = () => { const P = { ...PAL.neutral, cloth: "#3e5a3a", cloak: "#2e4a2e" }; humanoid(P, { col: P.cloth, cape: 1, hat: (y) => hood(P, y), wh: [-9, -16], oh: [11, -16], off: () => bow(12, -36, 2, P, true) }); };
  DRAW.slinger = () => { const P = { ...PAL.neutral, cloth: "#7a8a3e", hair: "#6a4424" }; humanoid(P, { scale: 0.8, lift: 1, col: P.cloth, hair: true, wh: [-11, -24], weapon: () => { curve([[-11, -24], [-13, -30], [-9, -34]], 0.7, "#c9b48a"); circ(-9, -34, 1.6, "#8a8680"); } }); };
  DRAW.cart = () => { const w = "#8a6a3e"; poly([[-15, -13], [13, -13], [14, -4], [-16, -4]], w); X.strokeStyle = dk(w, 0.5); X.lineWidth = 0.7; for (let x = -12; x < 13; x += 5) { X.beginPath(); X.moveTo(x, -13); X.lineTo(x, -4); X.stroke(); } for (const x of [-11, 9]) circ(x, -1, 4.3, dk(w, 0.25)); ell(-6, -16, 4, 3.4, "#7a5a32"); ell(3, -17, 4, 3.6, "#b49a6a"); ell(9, -15.5, 3, 2.5, "#9a7a48"); };
  // 6.3 (v23): 4 new neutral NPC silhouettes (emerald & antique gold only, 0% red)
  DRAW.guardian = () => { const P = { ...PAL.neutral, cloth: "#1c4a38", metal: "#c8a95a", trim: "#f0d48e" }; humanoid(P, { scale: 1.08, col: "#25493a", wide: 1, sh: 9.5, waist: 8.8, hemW: 9.8, mail: true, trim: "#d9b566", cape: 1, capeCol: "#153629", hat: (y) => { helm(P, y, { nasal: true, col: "#c8a95a" }); circlet(y + 1, "#f6dc98"); }, wh: [-11, -14], oh: [10.5, -13], weapon: () => sword(-11, -14, 21, -0.22, P), off: () => { shield(11, -12, P, { field: "#184737", rim: "#d9b566", emb: "#f6dc98" }); glow(0, -16, 7, "#88e6a8", 0.35); } }); };
  DRAW.peddler = () => { const P = { ...PAL.neutral, cloth: "#285842", cloak: "#1d4232", leather: "#7a5c34" }; humanoid(P, { col: P.cloth, cape: 1, capeCol: P.cloak, trim: "#d9b566", hat: (y) => { ell(0, y - 2.2, 8.2, 2.2, "#4a3c24"); ell(0, y - 4.4, 4.6, 2.8, "#5c4a2c"); line(-4.5, y - 3, 4.5, y - 3, 1.1, "#d9b566"); }, wh: [-10, -12], oh: [9, -15], weapon: () => { line(-10, 3, -12, -33, 1.9, "#6e5230"); circ(-12.2, -34, 2.2, "#f0d48e"); }, off: () => { poly([[5, -22], [13.5, -20], [14, -9], [5.5, -8]], "#6d502c"); line(6, -15, 13.5, -14.5, 1.4, "#d9b566"); circ(9.8, -14.7, 1.6, "#f6dc98"); } }); };
  DRAW.alchemist = () => { const P = { ...PAL.neutral, cloth: "#1f5440", cloak: "#163e2e", glow: "#88e6a8" }; humanoid(P, { robe: 1, robeCol: P.cloth, trim: "#d9b566", hat: (y) => hood(P, y, P.cloak), wh: [-10, -14], oh: [10, -16], weapon: () => { line(-9.5, -13, -10.5, -22, 1.4, "#d9b566"); circ(-10.5, -25, 3.8, "#2a7a54"); glow(-10.5, -25, 9, "#88e6a8", 0.45); circ(-10.5, -25, 1.8, "#d4ffe2"); }, off: () => { circ(8.5, -12, 2.1, "#88e6a8"); circ(11.5, -10.5, 1.8, "#f0d48e"); } }); };
  DRAW.sage = () => { const P = { ...PAL.neutral, cloth: "#1b4d44", cloak: "#133932", glow: "#f6dc98" }; humanoid(P, { scale: 1.03, robe: 1, robeCol: P.cloth, trim: "#f0d48e", beard: "#e6dec8", hat: (y) => { circlet(y, "#f6dc98"); glow(0, y - 5, 11, "#f0d48e", 0.3); }, wh: [-10, -12], weapon: () => staff(-10, 3, -39, P, "#f6dc98") }); };
  // ---- base: team metal rim, faction band, team enamel top
  const TEAMM = { p: "p", e: "e", q: "q", f: "f", n: "n", m: "m" };
  function base(side, fac, r, hero) {
    const s = TEAMM[side] || "n", M = Art.metalGrad;
    const ty = F.tiltY || 1; // 5.2: grounded directional cast shadow + metallic antique-gold beveled team medallion
    if (ty < 1) { X.save(); X.scale(1, ty / 0.92); }
    // soft directional cast shadow thrown down-right away from the top-left warm light
    const dsh = X.createRadialGradient(4.2, 5.2, r * 0.15, 4.2, 5.2, r * 1.28);
    dsh.addColorStop(0, "rgba(2,6,4,0.68)"); dsh.addColorStop(0.55, "rgba(2,6,4,0.36)"); dsh.addColorStop(1, "rgba(2,6,4,0)");
    X.fillStyle = dsh; X.beginPath(); X.ellipse(4.2, 5.2, r * 1.26, r * 1.06, 0.12, 0, 7); X.fill();
    // tight dark ambient-occlusion contact ring right under the pedestal
    X.save(); X.shadowColor = "rgba(0,0,0,0.88)"; X.shadowBlur = 4; X.shadowOffsetX = 1.4; X.shadowOffsetY = 2.6; X.fillStyle = "#080b08"; X.beginPath(); X.ellipse(0, 1.2, r * 1.03, r * 0.95, 0, 0, 7); X.fill(); X.restore();
    // 3D beveled metallic plinth side wall
    if (ty < 1) {
      const th = 3.8 * 0.92 / ty;
      const wg = X.createLinearGradient(-r, 0, r, 0);
      wg.addColorStop(0, "#5e4a22"); wg.addColorStop(0.32, "#c8a352"); wg.addColorStop(0.68, "#4a3818"); wg.addColorStop(1, "#1a140a");
      X.fillStyle = wg; X.beginPath(); X.ellipse(0, 1 + th, r * 1.02, r * 0.94, 0, 0, Math.PI); X.lineTo(-r * 1.02, 1); X.ellipse(0, 1, r * 1.02, r * 0.94, 0, Math.PI, 0, true); X.closePath(); X.fill();
    }
    // outer metallic antique-gold beveled rim
    const mg = X.createLinearGradient(-r, -r, r, r);
    // 7.2.1: Player 2 (q) gets a cool sapphire-silver rim so its base reads apart from Player 1's antique gold at phone zoom
    if (s === "q") { mg.addColorStop(0, "#f2f9ff"); mg.addColorStop(0.28, "#b9dcff"); mg.addColorStop(0.65, "#5f86b8"); mg.addColorStop(1, "#14284a"); }
    else if (s === "f") { mg.addColorStop(0, "#fff7d6"); mg.addColorStop(0.28, "#f3cf68"); mg.addColorStop(0.65, "#c88a1e"); mg.addColorStop(1, "#3d2606"); }
    else { mg.addColorStop(0, "#fff2c2"); mg.addColorStop(0.28, "#e2bf6b"); mg.addColorStop(0.65, "#9c7932"); mg.addColorStop(1, "#3f2e10"); }
    X.fillStyle = mg; X.beginPath(); X.ellipse(0, 1, r * 1.02, r * 0.94, 0, 0, 7); X.fill();
    // crisp top-left specular gleam on rim
    X.strokeStyle = s === "q" ? "rgba(170,220,255,0.9)" : "rgba(255,248,218,0.82)"; X.lineWidth = 1.1; X.beginPath(); X.ellipse(0, 0.7, r * 0.97, r * 0.89, 0, Math.PI * 1.05, Math.PI * 1.78); X.stroke();
    // recessed inner groove
    X.strokeStyle = "rgba(12,10,6,0.72)"; X.lineWidth = 1.2; X.beginPath(); X.ellipse(0, 0.5, r * 0.86, r * 0.79, 0, 0, 7); X.stroke();
    // crisp team-color inner enamel medallion (0% red: emerald you, lilac foe, sapphire-blue Player 2, ivory neutral)
    const EN = { p: ["#58b878", "#226b42", "#0b2617"], e: ["#c084fc", "#7c3aed", "#2e1065"], n: ["#8e968c", "#48504b", "#181d1b"], q: ["#70bfff", "#2364cc", "#0a2150"], f: ["#f3cf68", "#c88a1e", "#3d2606"], m: ["#c29c56", "#6c4e24", "#261909"] }[s];
    const ri = r * 0.81, g = X.createRadialGradient(-ri * 0.35, -ri * 0.4, ri * 0.08, 0, 0, ri * 1.12); g.addColorStop(0, EN[0]); g.addColorStop(0.55, EN[1]); g.addColorStop(1, EN[2]);
    X.fillStyle = g; X.beginPath(); X.ellipse(0, 0.2, ri, ri * 0.9, 0, 0, 7); X.fill();
    X.save(); X.beginPath(); X.ellipse(0, 0.2, ri, ri * 0.9, 0, 0, 7); X.clip(); X.globalAlpha = 0.22; X.globalCompositeOperation = "overlay"; X.drawImage(Art.noise(), 0, 0, 50, 50, -ri, -ri, ri * 2, ri * 2); X.restore();
    // 7.0: upgraded beveled antique-gold & emerald tabletop medallion bezel (0% red, zero shadowBlur)
    X.strokeStyle = "rgba(8,26,18,0.85)"; X.lineWidth = 1.6; X.beginPath(); X.ellipse(0, 0.6, ri * 0.96, ri * 0.86, 0, 0, 7); X.stroke();
    X.strokeStyle = hero ? "rgba(255,242,190,0.96)" : "rgba(240,212,142,0.78)"; X.lineWidth = hero ? 1.55 : 1.0; X.beginPath(); X.ellipse(0, 0.2, ri * 0.88, ri * 0.79, 0, 0, 7); X.stroke();
    // crisp upper-left antique-gold rim specular arc
    X.strokeStyle = hero ? "rgba(255,250,224,0.88)" : "rgba(255,244,205,0.52)"; X.lineWidth = hero ? 1.1 : 0.75; X.beginPath(); X.ellipse(0, 0.0, ri * 0.84, ri * 0.75, 0, Math.PI * 1.08, Math.PI * 1.78); X.stroke();
    if (hero) {
      // ornate antique-gold crest studs for Heroes
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        X.fillStyle = i % 2 === 0 ? "rgba(255,248,214,0.95)" : "rgba(222,184,96,0.9)";
        X.beginPath(); X.arc(Math.cos(a) * r * 0.94, 0.9 + Math.sin(a) * r * 0.87, i % 2 === 0 ? 1.05 : 0.75, 0, 7); X.fill();
      }
    }
    // grounded contact shadow right under the figure's boots
    const cs = X.createRadialGradient(1, 2.2, 1, 1, 2.2, 13); cs.addColorStop(0, "rgba(0,0,0,0.72)"); cs.addColorStop(0.65, "rgba(0,0,0,0.32)"); cs.addColorStop(1, "rgba(0,0,0,0)");
    X.fillStyle = cs; X.beginPath(); X.ellipse(1, 2.2, 13.5, 5.8, 0, 0, 7); X.fill();
    if (ty < 1) X.restore();
  }
  // ---- v2 art atlases: per faction, lazy. index: key -> [x, y, w, h] (feet at bottom centre)
  const ATLAS = {"humans":{"bow":[0,0,149,300],"brute":[151,0,113,300],"cook":[266,0,147,300],"forager":[415,0,160,300],"hero_healer":[577,0,185,300],"hero_mage":[764,0,170,300],"hero_ranger":[0,302,181,300],"hero_warrior":[183,302,166,300],"keep":[351,302,202,300],"mage":[555,302,168,300],"shield":[725,302,166,300],"polearm":[0,604,137,300],"barracks":[139,604,270,290],"flyer":[411,604,234,255],"rider":[647,604,192,255],"siege":[0,906,320,255]},"elves":{"bow":[0,0,152,300],"brute":[154,0,178,300],"cook":[334,0,153,300],"forager":[489,0,174,300],"hero_healer":[665,0,177,300],"hero_mage":[0,302,199,300],"hero_ranger":[201,302,223,300],"hero_warrior":[426,302,200,300],"mage":[628,302,195,300],"shield":[825,302,149,300],"thorn":[0,604,105,300],"polearm":[107,604,176,300],"barracks":[285,604,270,290],"flyer":[557,604,238,255],"rider":[0,906,238,255],"siege":[240,906,375,254]},"orcs":{"bow":[0,0,208,300],"brute":[210,0,243,300],"cook":[455,0,267,300],"drum":[724,0,204,300],"forager":[0,302,253,300],"hero_healer":[255,302,180,300],"hero_mage":[437,302,206,300],"hero_ranger":[645,302,243,300],"hero_warrior":[0,604,256,300],"mage":[258,604,252,300],"shield":[512,604,226,300],"polearm":[740,604,167,300],"barracks":[0,906,270,290],"flyer":[272,906,288,255],"rider":[562,906,254,255],"siege":[0,1198,358,255]},"undead":{"bow":[0,0,157,300],"brute":[159,0,209,300],"cook":[370,0,169,300],"forager":[541,0,184,300],"hero_healer":[727,0,218,300],"hero_mage":[0,302,190,300],"hero_ranger":[192,302,181,300],"hero_warrior":[375,302,180,300],"mage":[557,302,172,300],"shield":[731,302,173,300],"spire":[0,604,119,300],"polearm":[121,604,153,300],"barracks":[276,604,270,290],"flyer":[548,604,260,255],"rider":[0,906,352,255],"siege":[354,906,215,255]},"neutral":{"axeman":[0,0,241,300],"ranger":[243,0,214,300],"sellsword":[459,0,162,300],"skel":[623,0,147,300],"slinger":[772,0,169,300],"troll":[0,302,204,300],"trollking":[206,302,199,300],"wight":[407,302,181,300],"wolf":[590,302,338,255],"cart":[0,604,375,242]},"dwarves":{"bastion":[0,0,194,300],"bow":[196,0,213,300],"brute":[411,0,202,300],"cook":[615,0,190,300],"forager":[807,0,200,300],"hero_healer":[0,302,210,300],"hero_mage":[212,302,190,300],"hero_ranger":[404,302,201,300],"hero_warrior":[607,302,179,300],"mage":[788,302,191,300],"polearm":[0,604,171,300],"shield":[173,604,199,300],"barracks":[374,604,270,290],"rider":[646,604,272,255],"flyer":[0,906,375,221],"siege":[377,906,375,192]},"lizardfolk":{"bow":[0,0,217,300],"brute":[219,0,255,300],"cook":[476,0,221,300],"forager":[699,0,197,300],"hero_healer":[0,302,210,300],"hero_mage":[212,302,215,300],"hero_ranger":[429,302,190,300],"hero_warrior":[621,302,243,300],"mage":[0,604,220,300],"polearm":[222,604,238,300],"shield":[462,604,253,300],"venom":[717,604,131,300],"barracks":[0,906,270,290],"flyer":[272,906,374,255],"rider":[648,906,305,255],"siege":[0,1198,341,255]},"dragonborn":{"bow":[0,0,220,300],"brute":[222,0,254,300],"cook":[478,0,188,300],"forager":[668,0,231,300],"hero_healer":[0,302,222,300],"hero_mage":[224,302,221,300],"hero_ranger":[447,302,218,300],"hero_warrior":[667,302,208,300],"mage":[0,604,238,300],"obelisk":[240,604,126,300],"polearm":[368,604,243,300],"shield":[613,604,236,300],"barracks":[0,906,270,290],"flyer":[272,906,284,255],"rider":[558,906,257,255],"siege":[0,1198,320,255]},"goblins":{"bow":[0,0,210,300],"brute":[212,0,243,300],"coil":[457,0,130,300],"cook":[589,0,204,300],"forager":[0,302,265,300],"hero_healer":[267,302,219,300],"hero_mage":[488,302,217,300],"hero_ranger":[707,302,226,300],"hero_warrior":[0,604,231,300],"mage":[233,604,243,300],"polearm":[478,604,250,300],"shield":[730,604,245,300],"barracks":[0,906,270,290],"flyer":[272,906,270,255],"rider":[544,906,342,255],"siege":[0,1198,295,255]},"h_humans":{"hero_bard":[0,0,179,300],"hero_rogue":[181,0,202,300],"hero_summoner":[385,0,194,300],"hero_artificer":[581,0,210,300]},"h_elves":{"hero_bard":[0,0,209,300],"hero_rogue":[211,0,242,300],"hero_summoner":[455,0,197,300],"hero_artificer":[654,0,207,300]},"h_orcs":{"hero_bard":[0,0,248,300],"hero_rogue":[250,0,257,300],"hero_summoner":[509,0,255,300],"hero_artificer":[766,0,193,300]},"h_undead":{"hero_bard":[0,0,185,300],"hero_rogue":[187,0,235,300],"hero_summoner":[424,0,185,300],"hero_artificer":[611,0,178,300]},"h_dwarves":{"hero_bard":[0,0,207,300],"hero_rogue":[209,0,269,300],"hero_summoner":[480,0,195,300],"hero_artificer":[677,0,238,300]},"h_lizardfolk":{"hero_bard":[0,0,210,300],"hero_rogue":[212,0,250,300],"hero_summoner":[464,0,231,300],"hero_artificer":[697,0,242,300]},"h_dragonborn":{"hero_bard":[0,0,204,300],"hero_rogue":[206,0,236,300],"hero_summoner":[444,0,204,300],"hero_artificer":[650,0,199,300]},"h_goblins":{"hero_bard":[0,0,177,300],"hero_rogue":[179,0,205,300],"hero_summoner":[386,0,217,300],"hero_artificer":[605,0,187,300]},"buildings":{"tavern":[0,0,163,180],"barracks":[165,0,171,180],"smithy":[338,0,154,180],"tower":[494,0,95,180],"workshop":[591,0,170,180]},"relics":{"sunblade":[0,0,117,128],"hawkeye":[119,0,116,128],"aegis":[237,0,83,128],"haste":[322,0,59,128],"trollblood":[383,0,43,128],"lantern":[428,0,61,128]},"npcs":{"peddler":[0,0,201,300],"guardian":[203,0,231,300],"alchemist":[436,0,172,300],"sage":[610,0,164,300]},"summons":{"swolf":[479,0,243,250],"sgolem":[0,0,254,300],"cturret":[256,0,221,300],"snare":[724,0,198,190]}};
  // rules v15 hero classes (fallback sculpts until the class sheet is in)
  const lute = (x, y, P) => { line(x + 2, y - 4, x + 9, y - 16, 1.8, P.wood); ell(x, y, 5.2, 4, P.wood, -0.6); circ(x, y, 1.5, dk(P.wood, 0.6)); };
  const dagger = (x, y, ang, P) => { X.save(); X.translate(x, y); X.rotate(ang); poly([[-1, 0], [1, 0], [0.6, -9], [0, -11], [-0.6, -9]], P.metal); line(-3, 0.5, 3, 0.5, 1.2, "#d2ac5c"); line(0, 1, 0, 4, 1.6, P.leather); X.restore(); };
  const prevHero = DRAW.hero;
  DRAW.hero = (P, f, cls) => {
    if (cls !== "bard" && cls !== "rogue" && cls !== "summoner" && cls !== "artificer") return prevHero(P, f, cls);
    const base = { cape: 1, capeCol: P.cloak, capeW: 12, hair: f !== "undead" && f !== "orcs", ears: f === "elves" || f === "goblins", tusks: f === "orcs", skull: f === "undead", sh: 8.5, hy: -28 };
    if (cls === "bard") return humanoid(P, { ...base, col: P.cloth, trim: "#e4c46e", hat: (y) => wizHat(P, y, P.cloth2), oh: [8, -14], off: () => lute(8, -14, P) });
    if (cls === "rogue") return humanoid(P, { ...base, col: dk(P.cloak, 0.25), hat: (y) => hood(P, y, dk(P.cloak, 0.3)), wh: [-10, -12], oh: [10, -12], weapon: () => dagger(-10, -12, -0.5, P), off: () => dagger(10, -12, 0.5, P) });
    if (cls === "summoner") return humanoid(P, { ...base, robe: 1, robeCol: f === "undead" ? "#3a2f4a" : dk(P.cloth, 0.15), trim: "#7fe3a2", weapon: () => staff(-10, 3, -40, P, "#7fe3d2"), off: () => glow(11, -16, 6, "#9ff0d8", 0.6) });
    return humanoid(P, { ...base, col: P.leather, trim: "#d2ac5c", hat: (y) => kettle(P, y), oh: [9, -13], off: () => crossbow(9, -13, P), weapon: () => { line(-10, -12, -14, -24, 1.8, P.metal); circ(-14, -25, 2.2, P.metal); } });
  };
  // rules v15 summons, turret and trap
  DRAW.swolf = () => { X.save(); X.globalAlpha = 0.9; glow(0, -12, 18, "#9ff0d8", 0.35); quad({ col: "#8fc8bc", headKind: "wolf", eye: "#e9fff4", s: 1.0 }); X.restore(); };
  DRAW.sgolem = () => { const P = { ...PAL.neutral, skin: "#8c877a", cloth: "#6a665c", leather: "#55514a" }; humanoid(P, { scale: 1.12, col: "#7d796e", armCol: "#8c877a", wide: 1, sh: 10.5, waist: 10, hemW: 10, legW: 6, armW: 5.4, hr: 5, wh: [-12, -8], off: () => { glowDot(-2, -30, "#7fe3a2"); glowDot(2, -30, "#7fe3a2"); } }); };
  DRAW.cturret = () => { const w = "#7a5a34", m = "#a8a49a"; line(-9, 2, -2, -10, 2.2, w); line(9, 2, 2, -10, 2.2, w); line(0, 3, 0, -10, 2.2, w); poly([[-8, -18], [8, -18], [9, -9], [-9, -9]], "#6b5b3e"); circ(0, -14, 3.2, m); crossbow(0, -22, { wood: w, metal: m }); glowDot(0, -14, "#7fe3a2"); };
  DRAW.snare = () => { const m = "#a8a49a"; ell(0, 0, 11, 5, "#5a4630"); for (let i = -8; i <= 8; i += 4) { poly([[i - 1.6, -1], [i + 1.6, -1], [i, -6]], m); } ell(0, 0, 3, 1.6, "#d2ac5c"); };
  const AT = {}; // fac -> { img, ok, fail }
  F.rev = 0; F.base = "img/figs/";
  F.load = function (fac) {
    if (!ATLAS[fac] || AT[fac] || window.__onyxNoArt) return AT[fac];
    const a = (AT[fac] = { ok: false, fail: false, img: new Image() });
    a.img.decoding = "async";
    a.img.onload = () => { a.ok = true; for (const k in cache) delete cache[k]; F.rev++; try { window.dispatchEvent(new Event("onyx-figs")); } catch (e) { /* old browsers */ } };
    a.img.onerror = () => { a.fail = true; };
    a.img.src = F.base + (fac === "summons" ? "hero-summons" : fac.startsWith("h_") ? "heroes-" + fac.slice(2) : fac) + ".webp?v=u77";
    return a;
  };
  F.ready = (fac) => !!(AT[fac] && AT[fac].ok);
  // true once this faction's sheet is in and holds a frame for the kind (starts the load if needed)
  // 7.1: the 4 Neutral NPCs (Wandering Peddler, Relic Guardian, Hedge Alchemist, Wayfarer Sage) live on their own painted sheet
  const NPC_SHEET = "npcs";
  F.sheetFor = function (kind, fac) {
    if (ATLAS[NPC_SHEET][kind]) return NPC_SHEET;
    for (const f of [fac, fac && "h_" + fac, "summons", "neutral"]) if (f && ATLAS[f] && ATLAS[f][kind]) return f;
    return null;
  };
  F.has = (kind, fac) => { const f = ATLAS[NPC_SHEET][kind] ? NPC_SHEET : fac; if (!ATLAS[f] || !ATLAS[f][kind]) return false; F.load(f); return !!(AT[f] && AT[f].ok); };
  // 4.0: which way each painted figure faces on its sheet (-1 viewer-left, 1 viewer-right, 0 facing out); sculpt beasts and mounts face left
  const FACE = { 'humans:flyer': -1, 'humans:rider': -1, 'elves:flyer': -1, 'elves:rider': 1, 'elves:siege': -1, 'orcs:flyer': -1, 'orcs:rider': -1, 'undead:rider': -1, 'neutral:cart': -1, 'neutral:wolf': -1, 'dwarves:rider': -1, 'dwarves:flyer': -1, 'dwarves:siege': -1, 'lizardfolk:flyer': -1, 'lizardfolk:rider': -1, 'dragonborn:flyer': -1, 'dragonborn:rider': 1, 'dragonborn:siege': -1, 'goblins:flyer': 1, 'goblins:rider': -1, 'summons:swolf': -1 };
  F.face = function (kind, fac, cls) {
    for (const f of [fac, fac && 'h_' + fac, 'summons', 'neutral']) { if (f && ATLAS[f] && ATLAS[f][kind === 'hero' ? 'hero_' + (cls || 'warrior') : kind]) return FACE[f + ':' + kind] || 0; }
    return kind === 'wolf' || kind === 'rider' || kind === 'swolf' ? -1 : 0;
  };
  F.failed = (fac) => !!(AT[fac] && AT[fac].fail);
  const TOWK = { keep: 1, thorn: 1, drum: 1, spire: 1, bastion: 1, venom: 1, obelisk: 1, coil: 1 }; // rules v11 defense towers: art only; the game draws its own tower sprite until the sheet is in
  const WIDEK = { rider: 1, flyer: 1, siege: 1, cart: 1, wolf: 1 }, BIGK = { brute: 1, troll: 1, trollking: 1 };
  const SUMSZ = { swolf: [50, 60], sgolem: [62, 64], cturret: [56, 60], snare: [30, 44] }; // rules v15 summons, turret and trap
  // find the art frame for a piece: its faction sheet first, then the neutral sheet (skeletons, mercs, wildlife)
  function artFor(kind, fac, cls) {
    const key = kind === "hero" ? "hero_" + (cls || "warrior") : kind;
    for (const f of [ATLAS[NPC_SHEET][key] ? NPC_SHEET : null, fac, fac && "h_" + fac, "summons", "neutral"]) {
      if (!f || !ATLAS[f] || !ATLAS[f][key]) continue;
      const a = F.load(f);
      if (a && a.ok) return { img: a.img, r: ATLAS[f][key], kind };
      return null; // loading (or failed): draw the sculpt for now
    }
    return null;
  }
  // draw an art frame into the figure layer, in design units (base centre at 0,0; feet at y≈3.5)
  function drawArt(A) {
    const [sx, sy, w, h] = A.r, k = A.kind;
    const Hd = k === "barracks" ? 56 : k === "polearm" ? 60 : TOWK[k] ? 62 : k === "hero" ? 59 : BIGK[k] ? 60 : k === "wolf" ? 38 : WIDEK[k] ? (k === "flyer" ? 56 : 50) : 56, Wd = k === "barracks" ? 66 : k === "wolf" ? 54 : WIDEK[k] ? 66 : 60;
    const z = SUMSZ[k], s = z ? Math.min(z[0] / h, z[1] / w) : Math.min(Hd / h, Wd / w), dw = w * s, dh = h * s;
    X.imageSmoothingEnabled = true; X.imageSmoothingQuality = "high";
    X.drawImage(A.img, sx, sy, w, h, -dw / 2, 4 - dh, dw, dh);
  }
  // ---- sprite builder. key: kind|fac|cls|side|r|scale|variant
  const BOX = { l: -34, t: -60, w: 68, h: 88 };
  const cache = {};
  function figureLayer(kind, fac, cls, sc) {
    const k = kind + "|" + fac + "|" + cls + "|" + sc;
    if (cache["L" + k]) return cache["L" + k];
    const c = mk(BOX.w * sc, BOX.h * sc); X = c.getContext("2d"); X.scale(sc, sc); X.translate(-BOX.l, -BOX.t);
    const P = PAL[fac] || PAL.neutral, A = artFor(kind, fac, cls);
    if (A) { try { drawArt(A); } catch (e) { if (window.__figErr) window.__figErr.push("art " + kind + ":" + fac + ": " + e.message); } X.setTransform(1, 0, 0, 1, 0, 0); c.art = 1; return (cache["L" + k] = c); }
    // dwarves without their sheet: the sculpts drawn shorter and broader (rules v13)
    if (fac === "dwarves" && !TOWK[kind] && kind !== "barracks") { X.translate(0, 4); X.scale(1.1, 0.86); }
    // rules v14 fallbacks: goblins small and wiry, dragonborn tall and broad (lizardfolk use the scaled palette as drawn)
    if (fac === "goblins" && !TOWK[kind] && kind !== "barracks") { X.translate(0, 5); X.scale(0.9, 0.82); }
    if (fac === "dragonborn" && !TOWK[kind] && kind !== "barracks") { X.translate(0, -2); X.scale(1.08, 1.06); }
    try { (DRAW[kind] || DRAW.sellsword)(P, fac || "neutral", cls); } catch (e) { /* never let art break the board */ if (window.__figErr) window.__figErr.push(kind + ":" + fac + ": " + e.message); }
    // unify the lighting: warm key light from the upper left, shade to the lower right
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = "source-atop";
    const g = X.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, "rgba(255,246,222,0.22)"); g.addColorStop(0.45, "rgba(255,246,222,0)"); g.addColorStop(1, "rgba(0,0,0,0.34)");
    X.fillStyle = g; X.fillRect(0, 0, c.width, c.height); X.globalCompositeOperation = "source-over";
    return (cache["L" + k] = c);
  }
  // outline: a dark rim around the silhouette so pieces read at small sizes
  function outlined(layer, sc) {
    const c = mk(layer.width, layer.height), x = c.getContext("2d"), d = layer.art ? Math.max(1.05, sc * 0.56) : Math.max(1.05, sc * 0.78);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    const t = mk(layer.width, layer.height), tx = t.getContext("2d"); tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = "high";
    tx.drawImage(layer, 0, 0); tx.globalCompositeOperation = "source-in"; tx.fillStyle = layer.art ? "rgba(4,8,6,0.96)" : "rgba(6,10,8,0.94)"; tx.fillRect(0, 0, t.width, t.height);
    for (const [ox, oy] of [[-d, 0], [d, 0], [0, -d], [0, d], [-d * 0.72, -d * 0.72], [d * 0.72, d * 0.72], [d * 0.72, -d * 0.72], [-d * 0.72, d * 0.72]]) x.drawImage(t, ox, oy);
    // 5.2: crisp warm antique-gold upper-left rim light so units pop vibrantly off painted hexes
    // 5.3: bold antique-gold upper-left rim-light + crisp contrast pop so units jump off the terrain on a 390px phone
    const h = mk(layer.width, layer.height), hx2 = h.getContext("2d"); hx2.drawImage(layer, 0, 0); hx2.globalCompositeOperation = "source-in"; hx2.fillStyle = layer.art ? "rgba(255,246,204,0.98)" : "rgba(255,244,198,0.68)"; hx2.fillRect(0, 0, h.width, h.height);
    x.drawImage(h, -d * 1.15, -d * 1.15);
    x.drawImage(layer, 0, 0);
    if (layer.art) {
      x.save(); x.globalCompositeOperation = "source-atop";
      const lg = x.createLinearGradient(0, 0, c.width, c.height);
      lg.addColorStop(0, "rgba(255,248,218,0.28)"); lg.addColorStop(0.42, "rgba(255,248,218,0)"); lg.addColorStop(1, "rgba(2,8,14,0.30)");
      x.fillStyle = lg; x.fillRect(0, 0, c.width, c.height);
      x.restore();
    }
    return c;
  }
  // F.sprite(desc, r, scale, variant) -> canvas with c.ox/c.oy (base centre) and c.dw/c.dh (draw size in board px)
  // desc: { kind, fac, cls, side, hero, noBase }
  // 7.0: Lazy painted Faction Hero portraits for gleaming antique-gold Hero medallions on the board
  const HERO_PORTS = {}, HERO_PORT_BUSY = {};
  const HERO_FACS = { humans: 1, elves: 1, orcs: 1, undead: 1, dwarves: 1, lizardfolk: 1, dragonborn: 1, goblins: 1 };
  function heroPort(fac) {
    if (!fac || !HERO_FACS[fac] || typeof Image === "undefined") return null;
    if (HERO_PORTS[fac]) return HERO_PORTS[fac];
    if (!HERO_PORT_BUSY[fac]) {
      HERO_PORT_BUSY[fac] = true;
      const im = new Image(); im.decoding = "async";
      im.onload = () => {
        HERO_PORTS[fac] = im; F.rev++;
        for (const k in cache) delete cache[k];
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("onyx-figs", { detail: { fac: "port_" + fac } }));
      };
      im.onerror = () => { HERO_PORT_BUSY[fac] = false; };
      im.src = "img/portraits/" + fac + ".webp?v=u77";
    }
    return null;
  }
  function drawHeroMedallion(x, sc, im, side) {
    x.save();
    x.scale(sc, sc);
    x.translate(-BOX.l, -BOX.t);
    const cx = 0, cy = -21, rad = 17.5;
    x.fillStyle = "#184737";
    x.beginPath(); x.moveTo(-6.5, -5); x.lineTo(6.5, -5); x.lineTo(4.2, 1.5); x.lineTo(-4.2, 1.5); x.closePath(); x.fill();
    x.strokeStyle = "#d9b566"; x.lineWidth = 1.0; x.stroke();
    x.fillStyle = "#081b13";
    x.beginPath(); x.arc(cx, cy, rad + 2.4, 0, Math.PI * 2); x.fill();
    const g = x.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
    g.addColorStop(0, "#fff0c7"); g.addColorStop(0.45, "#d9b566"); g.addColorStop(1, "#8e6b2a");
    x.fillStyle = g;
    x.beginPath(); x.arc(cx, cy, rad + 1.5, 0, Math.PI * 2); x.fill();
    x.save();
    x.beginPath(); x.arc(cx, cy, rad - 1.1, 0, Math.PI * 2); x.clip();
    x.drawImage(im, cx - rad, cy - rad, rad * 2, rad * 2);
    x.restore();
    x.strokeStyle = side === "e" || side === "f" ? "rgba(182,158,214,0.85)" : "rgba(104,194,138,0.88)";
    x.lineWidth = 1.3;
    x.beginPath(); x.arc(cx, cy, rad - 1.0, 0, Math.PI * 2); x.stroke();
    const py = cy - rad - 1.2;
    x.fillStyle = "#f0d48e"; x.strokeStyle = "#10281d"; x.lineWidth = 0.9;
    x.beginPath(); x.moveTo(cx - 5.5, py + 1); x.lineTo(cx - 4.2, py - 4.2); x.lineTo(cx - 1.6, py - 1.2); x.lineTo(cx, py - 5.5); x.lineTo(cx + 1.6, py - 1.2); x.lineTo(cx + 4.2, py - 4.2); x.lineTo(cx + 5.5, py + 1); x.closePath();
    x.fill(); x.stroke();
    x.restore();
  }
  F.sprite = function (D, r, scale, variant) {
    const k = [D.kind, D.fac, D.cls, D.side, D.hero ? 1 : 0, D.noBase ? 1 : 0, r, scale, variant || "", F.rev].join("|");
    if (cache[k]) return cache[k];
    const u = r / 21, sc = scale * u;
    const c = mk(BOX.w * sc, BOX.h * sc), x = c.getContext("2d");
    if (!D.noBase) { X = x; X.save(); X.scale(sc, sc); X.translate(-BOX.l, -BOX.t); base(D.side, D.fac, 21, D.hero); X.restore(); }
    const hPort = D.kind === "hero" && !D.noBase ? heroPort(D.fac) : null;
    if (hPort) {
      drawHeroMedallion(x, sc, hPort, D.side);
      if (variant === "white") { x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(255,232,170,0.28)"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "source-over"; }
      if (variant === "dim") { x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(5,8,6,0.45)"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "source-over"; }
      c.ox = -BOX.l * u; c.oy = -BOX.t * u; c.dw = BOX.w * u; c.dh = BOX.h * u; c.art = true;
      return (cache[k] = c);
    }
    const fig = outlined(figureLayer(D.kind, D.fac, D.cls, sc), sc);
    if (variant === "white") { const fx = fig.getContext("2d"); fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(255,232,170,0.2)"; fx.fillRect(0, 0, fig.width, fig.height); fx.globalCompositeOperation = "lighter"; fx.globalAlpha = 0.12; fx.drawImage(fig, 0, 0); fx.globalAlpha = 1; fx.globalCompositeOperation = "source-over"; }
    if (variant === "venom") { const fx = fig.getContext("2d"); fx.globalCompositeOperation = "source-atop"; fx.fillStyle = "rgba(112,214,128,0.34)"; fx.fillRect(0, 0, fig.width, fig.height); fx.fillStyle = "rgba(170,140,230,0.12)"; fx.fillRect(0, 0, fig.width, fig.height); fx.globalCompositeOperation = "source-over"; }
    x.drawImage(fig, 0, 0);
    if (variant === "dim") { x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(5,8,6,0.45)"; x.fillRect(0, 0, c.width, c.height); }
    c.ox = -BOX.l * u; c.oy = -BOX.t * u; c.dw = BOX.w * u; c.dh = BOX.h * u; c.art = !!fig.art || !!figureLayer(D.kind, D.fac, D.cls, sc).art;
    return (cache[k] = c);
  };
  // draw a piece with its base centre at (x, y), in board pixels
  // 4.2: draw an image as a standing card turned about its upright axis toward dir (-1 viewer-left, 1 viewer-right).
  // The side toward the target recedes (shorter), the near side comes forward, the whole card narrows and leans in:
  // a front-facing painted figure reads as turned to face its foe. (ox, base) is where the feet stand.
  F.turnDraw = function (ctx, img, sx, sy, sw, sh, dx, dy, dw, dh, dir, k) {
    if (!dir) { ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh); return; }
    k = k == null ? 1 : k;
    const N = 16, shrink = 0.2 * k, nw = dw * (1 - 0.16 * k), cx = dx + dw / 2, x0 = cx - nw / 2 + dir * dw * 0.04 * k, base = dy + dh;
    ctx.save(); ctx.translate(cx, base); ctx.rotate(dir * 0.06 * k); ctx.translate(-cx, -base);
    for (let i = 0; i < N; i++) {
      const u0 = i / N, um = (i + 0.5) / N, far = dir > 0 ? um : 1 - um, hk = 1 - shrink * far;
      const h = dh * hk, w = nw / N;
      ctx.drawImage(img, sx + sw * u0, sy, sw / N + 0.6, sh, x0 + nw * u0 - 0.3, base - h, w + 0.6, h);
    }
    ctx.restore();
  };
  F.draw = function (ctx, D, x, y, r, scale, variant, flip, turn) {
    const s = F.sprite(D, r, scale, variant);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    if (flip) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(s, -s.ox, y - s.oy, s.dw, s.dh); ctx.restore(); return; }
    if (turn) { F.turnDraw(ctx, s, 0, 0, s.width, s.height, x - s.ox, y - s.oy, s.dw, s.dh, turn, 1); return s; }
    ctx.drawImage(s, x - s.ox, y - s.oy, s.dw, s.dh);
    return s;
  };
  F.prop = function (ctx, kind, x, y, r, scale) { return F.draw(ctx, { kind, fac: null, side: "n", noBase: true }, x, y, r, scale, null); };
  F.ATLAS = ATLAS;
  // 7.5: Painted Buildings & Relics (Art Pass 2) — lazy atlas loaders with graceful vector fallback
  F.drawBuilding = function (ctx, kind, x, y, h) {
    const r = ATLAS.buildings && ATLAS.buildings[kind];
    if (!r) return false;
    const a = F.load("buildings");
    if (!a || !a.ok) return false;
    const [sx, sy, sw, sh] = r;
    const dh = h || 68, dw = (dh * sw) / sh;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(a.img, sx, sy, sw, sh, x - dw / 2, y - dh, dw, dh);
    ctx.restore();
    return true;
  };
  F.drawRelic = function (ctx, key, x, y, h) {
    const r = ATLAS.relics && ATLAS.relics[key];
    if (!r) return false;
    const a = F.load("relics");
    if (!a || !a.ok) return false;
    const [sx, sy, sw, sh] = r;
    const dh = h || 36, dw = (dh * sw) / sh;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(a.img, sx, sy, sw, sh, x - dw / 2, y - dh / 2, dw, dh);
    ctx.restore();
    return true;
  };
  F.kinds = Object.keys(DRAW);
})();
