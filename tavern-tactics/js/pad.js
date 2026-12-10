/* O'Neills Onyx: game controller support (Gamepad API, "standard" mapping).
   Map: d-pad / left stick move the hex cursor, A select/confirm, B back/undo, X next ready unit,
   Y end turn, LB/RB cycle your pieces, LT/RT zoom out/in, right stick pans the table, R3 whole board / back, Start menu, Back/Select (View) jumps into the side panel.
   On menus and in the panel the d-pad moves between buttons and A presses them. */
(function () {
  const P = (window.OnyxPad = { active: false, kind: "xbox", focusPanel: false });
  const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SEL: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  const prev = {}, rep = {};
  let lastPad = null, focusEl = null;
  const DZ = 0.45, REP0 = 320, REP = 120;
  const visible = (el) => { if (!el || el.disabled || el.hidden) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
  const G = () => window.OnyxGame;
  function scope() {
    const modal = [...document.querySelectorAll(".modal")].find((m) => !m.hidden && visible(m.querySelector(".modal-card") || m));
    if (modal) return modal;
    const scr = document.querySelector(".screen.open");
    if (scr) return scr;
    if (P.focusPanel) return document.querySelector("#dock");
    return null;
  }
  const focusables = (root) => [...root.querySelectorAll("button, [data-go], input, a[href], select, [tabindex]:not([tabindex='-1'])")].filter((e) => visible(e) && !e.closest("[hidden]"));
  function setFocus(el) {
    if (focusEl) focusEl.classList.remove("pad-focus");
    focusEl = el || null;
    if (focusEl) { focusEl.classList.add("pad-focus"); try { focusEl.focus({ preventScroll: true }); } catch (e) {} focusEl.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  }
  function moveFocus(dx, dy) {
    const root = scope(); if (!root) return;
    const list = focusables(root); if (!list.length) return;
    if (!focusEl || !list.includes(focusEl)) { setFocus(list[0]); return; }
    if (focusEl.type === "range" && dx) { focusEl.value = +focusEl.value + dx * (+focusEl.step || 1); focusEl.dispatchEvent(new Event("input", { bubbles: true })); focusEl.dispatchEvent(new Event("change", { bubbles: true })); return; }
    const a = focusEl.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = 1e9;
    for (const el of list) {
      if (el === focusEl) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, vx = bx - ax, vy = by - ay;
      const along = vx * dx + vy * dy; if (along <= 4) continue;
      const across = Math.abs(vx * dy - vy * dx), sc = along + across * 2.2;
      if (sc < bs) { bs = sc; best = el; }
    }
    if (!best) { const i = list.indexOf(focusEl), n = list.length; best = list[(i + (dx + dy > 0 ? 1 : n - 1)) % n]; }
    setFocus(best);
  }
  function press(el) { if (!el) return; if (el.type === "checkbox") { el.click(); return; } el.click(); }
  function back() {
    const root = scope();
    if (root && root.id === "dock") { P.focusPanel = false; setFocus(null); document.body.classList.remove("pad-panel"); return true; }
    if (root) {
      const b = root.querySelector('[data-go="back"], [data-go="resume"], [data-go="audio-done"], [data-go="credits-back"], [data-go="guide-close"], [data-go="ew-keep"], [data-go="title"]');
      if (b && visible(b)) { b.click(); setFocus(null); return true; }
    }
    return false;
  }
  function onButton(b) {
    if (window.OnyxBattle && window.OnyxBattle.active) { window.OnyxBattle.skip(); return; } // any button skips a battle scene
    const g = G(), root = scope();
    if (root) {
      if (b === BTN.A) press(focusEl && root.contains(focusEl) ? focusEl : (setFocus(focusables(root)[0]), focusEl));
      else if (b === BTN.B) back();
      else if (b === BTN.UP) moveFocus(0, -1); else if (b === BTN.DOWN) moveFocus(0, 1);
      else if (b === BTN.LEFT) moveFocus(-1, 0); else if (b === BTN.RIGHT) moveFocus(1, 0);
      else if (b === BTN.START && g && g.inGame()) { if (root.id === "menu") back(); else if (root.id === "dock") { back(); g.menu(); } }
      else if (b === BTN.SEL && root.id === "dock") back();
      return;
    }
    if (!g || !g.inGame()) return;
    if (b === BTN.A) g.cursorTap();
    else if (b === BTN.B) g.cancelOrUndo();
    else if (b === BTN.X) g.nextReady();
    else if (b === BTN.Y) g.endTurn();
    else if (b === BTN.LB) g.cycle(-1); else if (b === BTN.RB) g.cycle(1);
    else if (b === BTN.LT) { if (g.zoom) g.zoom(-1); } else if (b === BTN.RT) { if (g.zoom) g.zoom(1); }
    else if (b === BTN.R3) { if (g.fit) g.fit(); }
    else if (b === BTN.START) g.menu();
    else if (b === BTN.SEL) { P.focusPanel = true; document.body.classList.add("pad-panel"); const d = document.querySelector("#dock"); setFocus(d && focusables(d).find((e) => !e.closest("#endbar")) || (d && focusables(d)[0])); }
    else if (b === BTN.UP) g.cursorMove(0, -1); else if (b === BTN.DOWN) g.cursorMove(0, 1);
    else if (b === BTN.LEFT) g.cursorMove(-1, 0); else if (b === BTN.RIGHT) g.cursorMove(1, 0);
  }
  function kindOf(id) { id = (id || "").toLowerCase(); return /054c|dualsense|dualshock|playstation|sony|ps5|ps4/.test(id) ? "ps" : "xbox"; }
  function setActive(pad) {
    const was = P.active;
    P.active = !!pad;
    if (pad) P.kind = kindOf(pad.id);
    document.body.classList.toggle("pad", P.active);
    document.body.classList.toggle("pad-ps", P.active && P.kind === "ps");
    const k0 = P._k; P._k = P.active ? P.kind : null;
    if (P.active !== was || P._k !== k0) { renderHints(); const g = G(); if (g && g.padChanged) g.padChanged(P.active); }
  }
  const LBL = { ps: { A: "✕", B: "○", X: "□", Y: "△", LB: "L1", RB: "R1", LT: "L2", RT: "R2", RS: "R", START: "Options", SEL: "Create" }, xbox: { A: "A", B: "B", X: "X", Y: "Y", LB: "LB", RB: "RB", LT: "LT", RT: "RT", RS: "RS", START: "Menu", SEL: "View" } };
  P.label = (k) => LBL[P.kind][k];
  function renderHints() {
    let h = document.getElementById("padhints");
    if (!h) { h = document.createElement("div"); h.id = "padhints"; h.className = "game-ui"; h.setAttribute("aria-hidden", "true"); document.body.appendChild(h); }
    const L = LBL[P.kind], k = (b, t) => `<span class="ph"><i class="pb pb-${b.toLowerCase()}">${L[b]}</i>${t}</span>`;
    h.innerHTML = k("A", "Select") + k("B", "Back / Undo") + k("X", "Next unit") + k("Y", "End turn") + `<span class="ph"><i class="pb">${L.LB}</i><i class="pb">${L.RB}</i>Cycle</span>` + `<span class="ph"><i class="pb">${L.LT}</i><i class="pb">${L.RT}</i>Zoom</span>` + `<span class="ph"><i class="pb">${L.RS}</i>Pan</span>` + k("SEL", "Panel") + k("START", "Menu");
    h.hidden = !P.active;
  }
  function axisDir(pad) {
    const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
    if (Math.abs(x) < DZ && Math.abs(y) < DZ) return null;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? BTN.RIGHT : BTN.LEFT) : (y > 0 ? BTN.DOWN : BTN.UP);
  }
  function poll(ts) {
    requestAnimationFrame(poll);
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const pad = pads.find((p) => p.connected && (p.mapping === "standard" || p.buttons.length >= 12)) || null;
    if (!pad) { if (P.active && !lastPad && !P.sim) setActive(null); lastPad = null; return; }
    lastPad = pad;
    const pressed = {}; pad.buttons.forEach((b, i) => (pressed[i] = b.pressed || b.value > 0.5));
    const ad = axisDir(pad); if (ad != null) pressed[ad] = true;
    // right stick pans the table smoothly (board play only, not menus or the panel)
    const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0, g = G();
    if ((Math.abs(rx) > 0.22 || Math.abs(ry) > 0.22) && g && g.pan && g.inGame() && !scope()) { const dt = P._rs ? Math.min(50, ts - P._rs) : 16, k = (v) => (Math.abs(v) > 0.22 ? Math.sign(v) * Math.pow(Math.abs(v), 1.6) : 0); g.pan(k(rx) * dt * 1.1, k(ry) * dt * 1.1); P._rs = ts; } else P._rs = 0;
    const any = Object.values(pressed).some(Boolean);
    if (any && !P.active) setActive(pad);
    for (const i in pressed) {
      const on = pressed[i], was = prev[i];
      const dir = +i >= 12 && +i <= 15;
      if (on && !was) { rep[i] = ts + REP0; onButton(+i); if (window.OnyxAudio && !dir) window.OnyxAudio.unlock && window.OnyxAudio.unlock(); }
      else if (on && dir && ts >= (rep[i] || 0)) { rep[i] = ts + REP; onButton(+i); }
      prev[i] = on;
    }
  }
  window.addEventListener("gamepadconnected", (e) => { setActive(e.gamepad); });
  window.addEventListener("gamepaddisconnected", () => { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if (!pads.length) setActive(null); });
  // a touch or mouse click hands control back to the screen and hides the hints
  // (a mouse click is ignored, since some console browsers drive a cursor with the same pad)
  window.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && P.active) { setActive(null); setFocus(null); P.focusPanel = false; document.body.classList.remove("pad-panel"); } }, true);
  P.setFocus = setFocus; P._button = onButton; P._activate = (id) => { P.sim = true; setActive(id === false ? null : { id: id || "Xbox Wireless Controller" }); };
  P.clearFocus = () => setFocus(null);
  requestAnimationFrame(poll);
})();
