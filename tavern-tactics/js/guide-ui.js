/* Patch Notes + Tutorial modals. Content lives in js/guide.js (window.TT_GUIDE); this file only draws it.
 * Purely UI: no game rules, saves or online rooms are touched. Opened by [data-go="patchnotes"] / [data-go="tutorial"]. */
(function () {
  "use strict";
  const D = window.TT_GUIDE || { PATCH_NOTES: [], TUTORIAL_LESSONS: [], NEW_WINDOW: 2 };
  const NOTES = D.PATCH_NOTES, LESSONS = D.TUTORIAL_LESSONS;
  const SEEN = "tt-guide-seen", DONE = "tt-tut-done", POS = "tt-tut-pos";
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const recent = NOTES.slice(0, D.NEW_WINDOW || 2).map((n) => n.version);
  const isNew = (v) => !!v && recent.includes(v);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmtDate = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? `${MON[+m[2] - 1]} ${+m[3]}, ${m[1]}` : esc(d); };
  const icon = (id) => `<svg class="g-ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${esc(id || "hall")}"/></svg>`;
  const stepsOf = (L) => (L.steps || []).filter((s) => !s.requires || document.querySelector(s.requires));
  const lessonNew = (L) => isNew(L.added) || (L.steps || []).some((s) => isNew(s.added));
  const $ = (s, r) => (r || document).querySelector(s);

  // ---------- DOM ----------
  // two extra gold icons for the guide, added to the page's sprite
  function addIcons() {
    const sp = document.querySelector("body > svg"); if (!sp || document.getElementById("i-moon")) return;
    const NS = "http://www.w3.org/2000/svg", mk = (id, html) => { const s = document.createElementNS(NS, "symbol"); s.setAttribute("id", id); s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = html; sp.appendChild(s); };
    mk("i-moon", '<path d="M15.5 3.2A8.6 8.6 0 1 0 20.8 15 7 7 0 0 1 15.5 3.2z" fill="url(#gg)" stroke="#6f5522" stroke-width="1.1"/><circle cx="18.5" cy="5" r="1" fill="#f0d48e"/><circle cx="21" cy="9" r=".7" fill="#f0d48e"/>');
    mk("i-flag", '<path d="M5 2.5v19" stroke="url(#gg)" stroke-width="2" stroke-linecap="round"/><path d="M6 4h12l-2.6 4L18 12H6z" fill="url(#gg)" stroke="#6f5522" stroke-width="1"/><path d="M8.5 6.5h5" stroke="#6f5522" stroke-width="1"/>');
  }
  function build() {
    addIcons();
    const pn = document.createElement("div");
    pn.id = "patchnotes"; pn.className = "modal guide"; pn.hidden = true;
    pn.setAttribute("role", "dialog"); pn.setAttribute("aria-modal", "true"); pn.setAttribute("aria-labelledby", "pn-title");
    pn.innerHTML = `<div class="modal-card g-card pn-card">
      <div class="g-head"><h3 id="pn-title">Patch Notes</h3><p class="g-sub">What's new at the tavern, newest first.</p>
        <button type="button" class="g-x" data-go="guide-close" aria-label="Close">Close</button></div>
      <div class="g-body pn-list" tabindex="-1"></div>
      <div class="g-foot"><button type="button" class="btn" data-go="tutorial">Open the Tutorial</button><button type="button" class="btn gold" data-go="guide-close">Back</button></div>
    </div>`;
    const tu = document.createElement("div");
    tu.id = "tutorial"; tu.className = "modal guide"; tu.hidden = true;
    tu.setAttribute("role", "dialog"); tu.setAttribute("aria-modal", "true"); tu.setAttribute("aria-labelledby", "tu-title");
    tu.innerHTML = `<div class="modal-card g-card tu-card">
      <div class="g-head"><h3 id="tu-title">Tutorial</h3><p class="g-sub">Learn the table one card at a time.</p>
        <button type="button" class="g-x" data-go="guide-close" aria-label="Close">Close</button></div>
      <div class="tu-wrap">
        <nav class="tu-nav" aria-label="Chapters"></nav>
        <div class="tu-main">
          <div class="tu-prog"><span class="tu-where"></span><div class="tu-bar"><i></i></div></div>
          <article class="tu-step" aria-live="polite"></article>
          <div class="tu-dots" aria-hidden="true"></div>
        </div>
      </div>
      <div class="g-foot tu-foot">
        <button type="button" class="btn" data-go="guide-prev">Previous</button>
        <button type="button" class="btn gold" data-go="guide-next">Next</button>
        <button type="button" class="btn tu-practice" data-go="guide-practice">Jump into Practice Match</button>
        <button type="button" class="btn ghost tu-pn" data-go="patchnotes">Patch Notes</button>
      </div>
    </div>`;
    document.body.append(pn, tu);
  }

  // ---------- Patch Notes ----------
  function renderNotes() {
    const el = $("#patchnotes .pn-list");
    el.innerHTML = NOTES.map((n, i) => {
      const L = n.lesson && LESSONS.find((l) => l.id === n.lesson);
      return `<article class="pn-entry${i === 0 ? " latest" : ""}">
        <div class="pn-meta"><span class="pn-ver">${esc(n.version)}</span>${n.tag ? `<span class="pn-tag">${esc(n.tag)}</span>` : ""}${i === 0 ? `<span class="g-new">NEW</span>` : ""}<time datetime="${esc(n.date)}">${fmtDate(n.date)}</time></div>
        <h4>${esc(n.title)}</h4>
        <ul>${(n.bullets || []).map((b) => `<li>${b}</li>`).join("")}</ul>
        ${L ? `<button type="button" class="pn-learn" data-go="guide-learn" data-lesson="${esc(L.id)}" data-step="${+n.step || 0}">Learn how <span aria-hidden="true">→</span><small>${esc(L.title)}</small></button>` : ""}
      </article>`;
    }).join("");
  }

  // ---------- Tutorial ----------
  let cur = { l: 0, s: 0 };
  function renderNav() {
    const done = ls.get(DONE, []);
    $("#tutorial .tu-nav").innerHTML = LESSONS.map((L, i) => `<button type="button" class="tu-ch${i === cur.l ? " on" : ""}${done.includes(L.id) ? " done" : ""}" data-go="guide-ch" data-i="${i}" aria-current="${i === cur.l ? "step" : "false"}">
      <span class="tu-num">${i + 1}</span>${icon(L.icon)}<span class="tu-ct"><b>${esc(L.title)}</b><small>${esc(L.blurb || "")}</small></span>${lessonNew(L) ? `<span class="g-new">NEW</span>` : ""}${done.includes(L.id) ? `<span class="tu-ok" aria-label="done">✓</span>` : ""}</button>`).join("");
    const on = $("#tutorial .tu-ch.on");
    if (on) { const nav = on.parentNode, r = on.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.left < nr.left || r.right > nr.right) nav.scrollLeft += r.left - nr.left - 12; if (r.top < nr.top || r.bottom > nr.bottom) nav.scrollTop += r.top - nr.top - 12; }
  }
  function renderStep() {
    const L = LESSONS[cur.l]; if (!L) return;
    const S = stepsOf(L); cur.s = Math.max(0, Math.min(cur.s, S.length - 1));
    const st = S[cur.s] || { title: "", body: "" };
    const total = LESSONS.reduce((a, x) => a + stepsOf(x).length, 0), before = LESSONS.slice(0, cur.l).reduce((a, x) => a + stepsOf(x).length, 0) + cur.s + 1;
    $("#tutorial .tu-where").textContent = `Chapter ${cur.l + 1} of ${LESSONS.length} · Step ${cur.s + 1} of ${S.length}`;
    $("#tutorial .tu-bar i").style.width = (100 * before / total).toFixed(1) + "%";
    $("#tutorial .tu-step").innerHTML = `<div class="tu-sh">${icon(L.icon)}<div><p class="tu-ltitle">${esc(L.title)}</p><h4>${esc(st.title)}${isNew(st.added) || (cur.s === 0 && isNew(L.added) && !S.some((x) => x.added)) ? ` <span class="g-new">NEW</span>` : ""}</h4></div></div>
      <p class="tu-body">${st.body}</p>${st.tip ? `<p class="tu-tip"><b>Tip</b> ${st.tip}</p>` : ""}`;
    $("#tutorial .tu-dots").innerHTML = S.map((_, i) => `<i class="${i === cur.s ? "on" : i < cur.s ? "past" : ""}"></i>`).join("");
    const last = cur.l === LESSONS.length - 1 && cur.s === S.length - 1;
    const prev = $('#tutorial [data-go="guide-prev"]'), next = $('#tutorial [data-go="guide-next"]');
    prev.disabled = cur.l === 0 && cur.s === 0;
    next.textContent = last ? "Finish" : cur.s === S.length - 1 ? "Next chapter" : "Next";
    if (cur.s === S.length - 1) { const d = ls.get(DONE, []); if (!d.includes(L.id)) { d.push(L.id); ls.set(DONE, d); } }
    ls.set(POS, { id: L.id, s: cur.s });
    renderNav();
    const card = $("#tutorial .tu-main"); if (card) card.scrollTop = 0;
  }
  function go(l, s) { cur = { l: Math.max(0, Math.min(l, LESSONS.length - 1)), s: s | 0 }; renderStep(); }
  function step(d) {
    const S = stepsOf(LESSONS[cur.l]);
    if (d > 0) { if (cur.s < S.length - 1) go(cur.l, cur.s + 1); else if (cur.l < LESSONS.length - 1) go(cur.l + 1, 0); else close(); }
    else { if (cur.s > 0) go(cur.l, cur.s - 1); else if (cur.l > 0) go(cur.l - 1, stepsOf(LESSONS[cur.l - 1]).length - 1); }
  }

  // ---------- open / close ----------
  let openId = null, inGame = false;
  function gameActive() { const m = $("#menu"); return !!(m && m.classList.contains("open")) || document.body.classList.contains("in-game"); }
  function open(id, opt) {
    if (!$("#patchnotes")) build();
    if (openId && openId !== id) { const o = document.getElementById(openId); if (o) o.hidden = true; } else if (!openId) inGame = gameActive();
    openId = id;
    const m = document.getElementById(id);
    if (id === "patchnotes") { renderNotes(); ls.set(SEEN, NOTES[0] && NOTES[0].version); markTitle(); }
    else {
      const p = opt && opt.lesson ? null : ls.get(POS, null);
      let li = opt && opt.lesson ? LESSONS.findIndex((l) => l.id === opt.lesson) : p ? LESSONS.findIndex((l) => l.id === p.id) : 0;
      if (li < 0) li = 0;
      const pr = $("#tutorial .tu-practice"); if (pr) pr.hidden = inGame;
      m.hidden = false; go(li, opt && opt.lesson ? +opt.step || 0 : p ? p.s : 0);
    }
    m.hidden = false;
    document.body.classList.add("guide-open");
    const b = m.querySelector(id === "patchnotes" ? ".pn-list" : '[data-go="guide-next"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
    if (id === "patchnotes") m.querySelector(".pn-list").scrollTop = 0;
  }
  function close() {
    if (!openId) return;
    const m = document.getElementById(openId); if (m) m.hidden = true;
    openId = null; document.body.classList.remove("guide-open");
  }
  function markTitle() {
    const v = NOTES[0] && NOTES[0].version, seen = ls.get(SEEN, null);
    document.querySelectorAll('[data-go="patchnotes"].t-pn, [data-go="menu-more"].t-pn').forEach((b) => b.classList.toggle("has-new", !!v && seen !== v));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    const g = b.dataset.go;
    if (g === "patchnotes") open("patchnotes");
    else if (g === "tutorial") open("tutorial");
    else if (g === "guide-close") close();
    else if (g === "guide-next") step(1);
    else if (g === "guide-prev") step(-1);
    else if (g === "guide-ch") go(+b.dataset.i, 0);
    else if (g === "guide-learn") { open("tutorial", { lesson: b.dataset.lesson, step: +b.dataset.step || 0 }); }
    else if (g === "guide-practice") {
      if (inGame) return;
      close();
      const sk = document.querySelector('#skirmish [data-go="sk-apprentice"]');
      if (sk) sk.click();
    }
  });
  // clicking the dim backdrop closes
  document.addEventListener("pointerdown", (e) => { if (openId && e.target && e.target.id === openId) close(); });
  window.addEventListener("keydown", (e) => {
    if (!openId) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (openId === "tutorial" && !/^(input|textarea|select)$/i.test(e.target.tagName || "")) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    }
  }, true);

  build(); markTitle();
  window.TTGuide = { open, close, isOpen: () => openId, lessons: LESSONS, notes: NOTES };
})();
