/* O'Neills Tavern Tactics — Cinematic Story Cutscene Engine & Title Hearth Embers (7.8)
 * Pure emerald-and-gold palette (zero red), zero canvas shadowBlur, Android-smooth,
 * respects prefers-reduced-motion.
 */
(() => {
  "use strict";

  const VER = "u87";
  const q = (s, r = document) => r.querySelector(s);
  const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LOCATIONS = {
    ford:   { img: "img/story/bg-ford.webp?v=" + VER,   label: "The Millrace Ford",         fx: "fireflies" },
    pass:   { img: "img/story/bg-pass.webp?v=" + VER,   label: "Hearthhill Beacon Pass",    fx: "embers" },
    isle:   { img: "img/story/bg-isle.webp?v=" + VER,   label: "Lantern Isle",              fx: "mist" },
    troll:  { img: "img/story/bg-troll.webp?v=" + VER,  label: "The Troll King's Cavern",   fx: "dust" },
    mire:   { img: "img/story/bg-mire.webp?v=" + VER,   label: "The Mire of Lost Lanterns", fx: "fireflies" },
    maze:   { img: "img/story/bg-maze.webp?v=" + VER,   label: "The Thornwood Maze",        fx: "pollen" },
    tavern: { img: "img/bg/tavern-interior.webp?v=" + VER, label: "O'Neill's Tavern Hearth", fx: "embers" },
    victory: { img: "img/story/bg-victory.webp?v=" + VER, label: "O'Neill's Great Hall · Victory", fx: "victory" },
    defeat:  { img: "img/story/bg-defeat.webp?v=" + VER,  label: "O'Neill's Great Hall · Dusk",    fx: "defeat" },
  };

  // Complete cast across all 8 faction story campaigns (17 speakers)
  const CAST = {
    "Narrator":             { side: "narrator", role: "Tavern Chronicle",        fac: null },
    "Captain Brann":        { side: "left",  role: "Hearthguard Captain",        fac: "humans",     img: "img/story/char-humans.webp?v=" + VER },
    "Scout Ilsa":           { side: "right", role: "Hearthguard Outrider",       fac: "humans",     img: "img/story/comp-humans.webp?v=" + VER },
    "Elder Sael":           { side: "left",  role: "Greenwood Commander",        fac: "elves",      img: "img/story/char-elves.webp?v=" + VER },
    "Wren":                 { side: "right", role: "Moonwell Ranger",            fac: "elves",      img: "img/story/comp-elves.webp?v=" + VER },
    "Grukk":                { side: "left",  role: "Ironjaw Warchief",           fac: "orcs",       img: "img/story/char-orcs.webp?v=" + VER },
    "Mother Gnasha":        { side: "right", role: "Ironjaw Matriarch",          fac: "orcs",       img: "img/story/comp-orcs.webp?v=" + VER },
    "The Lich Sommelier":   { side: "left",  role: "Hollow Court Lord",          fac: "undead",     img: "img/story/char-undead.webp?v=" + VER },
    "The Pale Gourmand":    { side: "right", role: "Hollow Court Steward",       fac: "undead",     img: "img/story/comp-undead.webp?v=" + VER },
    "Thane Torin":          { side: "left",  role: "Stonehearth Thane",          fac: "dwarves",    img: "img/story/char-dwarves.webp?v=" + VER },
    "Anvil Quartermaster":  { side: "right", role: "Stonehearth Quartermaster",  fac: "dwarves",    img: "img/story/comp-dwarves.webp?v=" + VER },
    "Chieftain Vex":        { side: "left",  role: "Sunscale Chieftain",         fac: "lizardfolk", img: "img/story/char-lizardfolk.webp?v=" + VER },
    "Bayou Skiffman":       { side: "right", role: "Sunscale River Guide",       fac: "lizardfolk", img: "img/story/comp-lizardfolk.webp?v=" + VER },
    "Drake-Lord Kael":      { side: "left",  role: "Highland Drake-Lord",        fac: "dragonborn", img: "img/story/char-dragonborn.webp?v=" + VER },
    "Highland Herald":      { side: "right", role: "Highland Standard-Bearer",   fac: "dragonborn", img: "img/story/comp-dragonborn.webp?v=" + VER },
    "Tinker Boss Zik":      { side: "left",  role: "Tinker Guild Boss",          fac: "goblins",    img: "img/story/char-goblins.webp?v=" + VER },
    "Guild Fence":          { side: "right", role: "Tinker Quartermaster",       fac: "goblins",    img: "img/story/comp-goblins.webp?v=" + VER },
  };

  // All 8 faction heroes for painted Victory / Defeat end-screen cinematics
  const FAC_HEROES = {
    humans: {
      leader: "Captain Brann", role: "Hearthguard Captain", clan: "Hearthguard",
      img: "img/story/char-humans.webp?v=" + VER,
      winQuote: "Raise the lanterns — the Hearthguard holds O'Neill's tonight!",
      loseQuote: "Tend the wounded and bank the coals. The Hearthguard will rally at dawn."
    },
    elves: {
      leader: "Elder Sael", role: "Greenwood Commander", clan: "Greenwood",
      img: "img/story/char-elves.webp?v=" + VER,
      winQuote: "By bough and starlight, the Greenwood stands unbroken.",
      loseQuote: "Even ancient boughs bend in the gale — we return with the next tide."
    },
    dwarves: {
      leader: "Thane Torin", role: "Stonehearth Thane", clan: "Stonehearth",
      img: "img/story/char-dwarves.webp?v=" + VER,
      winQuote: "Hammer, hearth, and granite — pour the stout, the hall is ours!",
      loseQuote: "Our shields are dented, never broken. Back to the forge, kin."
    },
    orcs: {
      leader: "Grukk", role: "Ironjaw Warchief", clan: "Ironjaw",
      img: "img/story/char-orcs.webp?v=" + VER,
      winQuote: "Ironjaw takes the table! Bring out the roast and the biggest mugs!",
      loseQuote: "Hmph. Good scrap. Next round, Ironjaw hits twice as hard."
    },
    goblins: {
      leader: "Tinker Boss Zik", role: "Tinker Guild Boss", clan: "Tinker Guild",
      img: "img/story/char-goblins.webp?v=" + VER,
      winQuote: "All gears turning, all pockets jingling — chalk up a Guild triumph!",
      loseQuote: "Loose bolt! Bad spring! Give me five minutes and a wrench for a rematch."
    },
    undead: {
      leader: "The Lich Sommelier", role: "Hollow Court Lord", clan: "Hollow Court",
      img: "img/story/char-undead.webp?v=" + VER,
      winQuote: "A vintage victory, aged to perfection. The Hollow Court claims the cellar.",
      loseQuote: "A temporary corking. The Hollow Court has all eternity for a rematch."
    },
    dragonborn: {
      leader: "Drake-Lord Kael", role: "Highland Drake-Lord", clan: "Highland Drakes",
      img: "img/story/char-dragonborn.webp?v=" + VER,
      winQuote: "Golden scales and emerald banners — the Highlands rule O'Neill's!",
      loseQuote: "Our wings are scorched, not clipped. The Highlands will soar again."
    },
    lizardfolk: {
      leader: "Chieftain Vex", role: "Sunscale Chieftain", clan: "Sunscale",
      img: "img/story/char-lizardfolk.webp?v=" + VER,
      winQuote: "Patient as the bayou, swift as the strike — Sunscale claims the feast!",
      loseQuote: "Slip back into the reeds. The Sunscale waits for the turn of the tide."
    }
  };

  function inferLocation(meta, title, lines) {
    if (meta && meta.finale) return "tavern";
    if (meta && meta.m && LOCATIONS[meta.m]) return meta.m;
    const blob = ((title || "") + " " + (lines || []).map((l) => l[1] || "").join(" ")).toLowerCase();
    if (blob.includes("the end") || blob.includes("hearth") && blob.includes("pour")) return "tavern";
    if (blob.includes("mire") || blob.includes("bog") || blob.includes("marsh")) return "mire";
    if (blob.includes("thornwood") || blob.includes("maze")) return "maze";
    if (blob.includes("isle") || blob.includes("lake") || blob.includes("ferry")) return "isle";
    if (blob.includes("troll") || blob.includes("hoard") || blob.includes("cavern")) return "troll";
    if (blob.includes("pass") || blob.includes("beacon") || blob.includes("hill")) return "pass";
    return "ford";
  }

  function resolveSpeaker(who, fallbackFac) {
    if (CAST[who]) return CAST[who];
    if (!who || /narrator/i.test(who)) return CAST["Narrator"];
    const fac = fallbackFac || "humans";
    return { side: "left", role: "Campaign Hero", fac, img: "img/story/char-" + fac + ".webp?v=" + VER };
  }

  // ---- Lightweight Canvas Particle System (NO shadowBlur, GPU-friendly) ----
  function startParticles(canvas, mode) {
    if (!canvas || reducedMotion()) return () => {};
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};

    let raf = 0;
    let alive = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = W < 700;
    const count = isMobile ? 14 : 24;
    const pts = [];
    for (let i = 0; i < count; i++) {
      pts.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: mode === "mist" ? 2.2 + Math.random() * 2.8 : mode === "defeat" ? 1.2 + Math.random() * 1.8 : 1.3 + Math.random() * 2.0,
        vx: mode === "defeat" ? -8 - Math.random() * 10 : (Math.random() - 0.5) * (mode === "mist" ? 14 : 10),
        vy: (mode === "embers" || mode === "victory") ? -(14 + Math.random() * 22) : mode === "defeat" ? (8 + Math.random() * 14) : mode === "pollen" ? 4 + Math.random() * 10 : (Math.random() - 0.5) * 9,
        ph: Math.random() * Math.PI * 2,
        sp: mode === "defeat" ? 0.6 + Math.random() * 1.0 : 0.9 + Math.random() * 1.6,
        emerald: mode === "victory" ? (Math.random() < 0.14) : mode === "defeat" ? (Math.random() < 0.68) : (Math.random() < (mode === "mist" || mode === "pollen" ? 0.55 : 0.25)),
      });
    }

    let last = performance.now();
    const tick = (now) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.ph += dt * p.sp;
        p.x += (p.vx + Math.sin(p.ph) * 8) * dt;
        p.y += (p.vy + Math.cos(p.ph * 0.8) * 4) * dt;
        if (p.y < -12) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.y > H + 12) { p.y = -10; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 10;
        if (p.x > W + 12) p.x = -10;

        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(p.ph * 1.6));
        if (mode === "defeat") {
          // Crisp drifting ash flake (zero shadowBlur, no hazy blob)
          ctx.fillStyle = p.emerald
            ? "rgba(176, 226, 198, " + (pulse * 0.55).toFixed(3) + ")"
            : "rgba(218, 226, 204, " + (pulse * 0.45).toFixed(3) + ")";
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.65, p.ph * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const haloScale = mode === "victory" ? 1.85 : 2.6;
          const haloAlpha = mode === "victory" ? 0.18 : 0.22;
          // Crisp outer glint (plain translucent fill, zero shadowBlur)
          ctx.fillStyle = p.emerald
            ? "rgba(116, 224, 158, " + (pulse * haloAlpha).toFixed(3) + ")"
            : "rgba(235, 196, 102, " + (pulse * haloAlpha).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * haloScale, 0, Math.PI * 2);
          ctx.fill();

          // Crisp bright core
          ctx.fillStyle = p.emerald
            ? "rgba(196, 250, 214, " + (pulse * 0.88).toFixed(3) + ")"
            : "rgba(255, 242, 194, " + (pulse * 0.94).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      ctx.clearRect(0, 0, W, H);
    };
  }

  // ---- Main Cinematic Cutscene Player ----
  function play(lines, title, meta) {
    return new Promise((resolve) => {
      const sc = q("#scene");
      if (!sc || !lines || !lines.length) { resolve(); return; }

      const locKey = inferLocation(meta, title, lines);
      const loc = LOCATIONS[locKey] || LOCATIONS.ford;
      const fallbackFac = (meta && meta.fac) || null;

      // Scan scene lines to discover left & right staged actors
      let leftActor = null;
      let rightActor = null;
      for (const [who] of lines) {
        const info = resolveSpeaker(who, fallbackFac);
        if (info.side === "left" && !leftActor) leftActor = { who, ...info };
        else if (info.side === "right" && !rightActor) rightActor = { who, ...info };
      }

      // Populate backdrop & header
      const bgEl = q("#sc-bg", sc);
      const locEl = q("#sc-loc", sc);
      const titleEl = q("#sc-title", sc);
      const pipsEl = q("#sc-pips", sc);
      const boxEl = q(".sc-box", sc);
      const whoEl = q("#sc-who", sc);
      const roleEl = q("#sc-role", sc);
      const txtEl = q("#sc-txt", sc);
      const nextEl = q("#sc-next", sc);
      const leftSlot = q("#sc-actor-l", sc);
      const rightSlot = q("#sc-actor-r", sc);
      const fxCanvas = q("#sc-fx", sc);

      if (bgEl) {
        bgEl.style.backgroundImage = 'url("' + loc.img + '")';
        bgEl.classList.remove("sc-pan");
        // Force reflow so Ken Burns restarts cleanly on every scene
        void bgEl.offsetWidth;
        bgEl.classList.add("sc-pan");
      }
      if (titleEl) titleEl.textContent = title || "";
      if (locEl) {
        const sub = meta && meta.storyName ? meta.storyName + " · " + loc.label : loc.label;
        locEl.textContent = sub;
      }

      // Setup actors on stage
      const setupActor = (slot, actor) => {
        if (!slot) return;
        if (!actor) {
          slot.hidden = true;
          slot.classList.remove("active", "dim");
          return;
        }
        slot.hidden = false;
        const img = q("img", slot);
        const tag = q(".sc-actor-tag", slot);
        if (img) {
          img.src = actor.img;
          img.alt = actor.who;
        }
        if (tag) tag.textContent = actor.who;
        slot.classList.remove("active", "dim");
      };
      setupActor(leftSlot, leftActor);
      setupActor(rightSlot, rightActor);
      sc.classList.toggle("sc-solo", !!(leftActor && !rightActor) || !!(!leftActor && rightActor));

      // Progress pips
      if (pipsEl) {
        pipsEl.innerHTML = lines
          .map((_, idx) => '<span class="sc-pip' + (idx === 0 ? " on" : "") + '"></span>')
          .join("");
      }

      let i = 0;
      let typing = false;
      let typeTimer = 0;
      let fullText = "";
      let closing = false;
      let stopFx = () => {};

      const finishType = () => {
        if (!typing) return;
        clearTimeout(typeTimer);
        typing = false;
        if (txtEl) txtEl.textContent = fullText;
        if (boxEl) boxEl.classList.add("sc-ready");
      };

      const renderLine = () => {
        const [who, txt] = lines[i];
        const info = resolveSpeaker(who, fallbackFac);
        fullText = txt || "";

        // Update actor slot if a new speaker of that side appears mid-scene
        if (info.side === "left" && leftSlot) {
          const img = q("img", leftSlot);
          const tag = q(".sc-actor-tag", leftSlot);
          if (img && info.img && img.getAttribute("src") !== info.img) img.src = info.img;
          if (tag) tag.textContent = who;
          leftSlot.hidden = false;
        } else if (info.side === "right" && rightSlot) {
          const img = q("img", rightSlot);
          const tag = q(".sc-actor-tag", rightSlot);
          if (img && info.img && img.getAttribute("src") !== info.img) img.src = info.img;
          if (tag) tag.textContent = who;
          rightSlot.hidden = false;
        }

        // Speaker highlighting & dimming
        if (leftSlot && !leftSlot.hidden) {
          leftSlot.classList.toggle("active", info.side === "left");
          leftSlot.classList.toggle("dim", info.side !== "left");
        }
        if (rightSlot && !rightSlot.hidden) {
          rightSlot.classList.toggle("active", info.side === "right");
          rightSlot.classList.toggle("dim", info.side !== "right");
        }

        // Nameplate alignment & narrator mode
        if (boxEl) {
          boxEl.classList.toggle("is-narrator", info.side === "narrator");
          boxEl.classList.toggle("align-right", info.side === "right");
          boxEl.classList.remove("sc-ready");
          boxEl.classList.remove("sc-beat");
          void boxEl.offsetWidth;
          boxEl.classList.add("sc-beat");
        }
        if (whoEl) whoEl.textContent = who;
        if (roleEl) roleEl.textContent = info.role || "";

        // Update pips
        if (pipsEl) {
          const pips = pipsEl.querySelectorAll(".sc-pip");
          pips.forEach((p, idx) => {
            p.classList.toggle("on", idx === i);
            p.classList.toggle("done", idx < i);
          });
        }

        const isLast = i >= lines.length - 1;
        if (nextEl) {
          nextEl.textContent = isLast
            ? (meta && meta.phase === "pre" ? "To Battle ›" : "Continue ›")
            : "Next ›";
        }

        // Typewriter reveal
        clearTimeout(typeTimer);
        if (reducedMotion() || fullText.length <= 2) {
          typing = false;
          if (txtEl) txtEl.textContent = fullText;
          if (boxEl) boxEl.classList.add("sc-ready");
          return;
        }
        typing = true;
        let pos = 0;
        if (txtEl) txtEl.textContent = "";
        const step = () => {
          if (!typing) return;
          pos += 1;
          if (txtEl) txtEl.textContent = fullText.slice(0, pos);
          if (pos >= fullText.length) {
            typing = false;
            if (boxEl) boxEl.classList.add("sc-ready");
            return;
          }
          const ch = fullText[pos - 1];
          const delay = ch === "." || ch === "!" || ch === "?" ? 95 : ch === "," || ch === "—" || ch === ";" ? 55 : 18;
          typeTimer = setTimeout(step, delay);
        };
        step();
      };

      const done = () => {
        if (closing) return;
        closing = true;
        clearTimeout(typeTimer);
        typing = false;
        sc.onclick = null;
        document.removeEventListener("keydown", key, true);
        sc.classList.remove("sc-enter");
        sc.classList.add("sc-leave");
        const finish = () => {
          stopFx();
          sc.hidden = true;
          sc.classList.remove("sc-leave", "sc-solo");
          resolve();
        };
        if (reducedMotion()) finish();
        else setTimeout(finish, 260);
      };

      const advance = () => {
        if (closing) return;
        if (typing) { finishType(); return; }
        i += 1;
        if (i >= lines.length) done();
        else renderLine();
      };

      const key = (e) => {
        if (sc.hidden || closing) return;
        if (e.key === "Escape") { e.preventDefault(); done(); }
        else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); advance(); }
      };

      sc.onclick = (e) => {
        if (e.target.closest("#sc-skip")) { done(); return; }
        advance();
      };
      document.addEventListener("keydown", key, true);

      // Reveal stage smoothly
      sc.classList.remove("sc-leave");
      sc.hidden = false;
      requestAnimationFrame(() => {
        sc.classList.add("sc-enter");
        stopFx = startParticles(fxCanvas, loc.fx);
      });
      renderLine();
    });
  }

  // ---- Lightweight Title Screen Hearth Embers (pauses when #title is closed) ----
  function initTitleEmbers() {
    const titleEl = q("#title");
    const canvas = q("#title-embers");
    if (!titleEl || !canvas || reducedMotion()) return;

    let stop = null;
    const sync = () => {
      const open = titleEl.classList.contains("open") && !document.hidden;
      if (open && !stop) stop = startParticles(canvas, "embers");
      else if (!open && stop) { stop(); stop = null; }
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(titleEl, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTitleEmbers, { once: true });
  } else {
    initTitleEmbers();
  }

  // ---- Painted Victory & Defeat End-Screen Cinematics (7.9) ----
  let stopEndFx = null;

  function clearResult() {
    if (stopEndFx) { stopEndFx(); stopEndFx = null; }
    const res = q("#result");
    if (!res) return;
    res.classList.remove("ec-on", "ec-enter", "ec-win", "ec-lose");
    const heroCol = q("#ec-hero-col", res); if (heroCol) heroCol.hidden = true;
    const badge = q("#ec-badge", res); if (badge) badge.hidden = true;
    const sum = q("#ec-summary", res); if (sum) sum.hidden = true;
    const bg = q("#ec-bg", res); if (bg) bg.classList.remove("sc-pan");
    const ledger = q("#ec-ledger", res); if (ledger) ledger.open = true;
  }

  function presentResult(info) {
    const res = q("#result");
    if (!res) return;
    if (stopEndFx) { stopEndFx(); stopEndFx = null; }

    const win = !!(info && info.win);
    const facKey = (info && info.faction && FAC_HEROES[info.faction]) ? info.faction : "humans";
    const hero = FAC_HEROES[facKey];
    const loc = win ? LOCATIONS.victory : LOCATIONS.defeat;

    const bg = q("#ec-bg", res);
    if (bg) {
      bg.style.backgroundImage = 'url("' + loc.img + '")';
      bg.classList.remove("sc-pan");
      if (!reducedMotion()) {
        void bg.offsetWidth;
        bg.classList.add("sc-pan");
      }
    }

    const heroCol = q("#ec-hero-col", res);
    const crest = q("#ec-crest", res);
    const portrait = q("#ec-portrait", res);
    const leader = q("#ec-leader", res);
    const role = q("#ec-role", res);
    const quote = q("#ec-quote", res);
    const badge = q("#ec-badge", res);
    const sum = q("#ec-summary", res);
    const ledger = q("#ec-ledger", res);

    if (crest) crest.textContent = (win ? "★ VICTORIOUS · " : "FALLEN BANNER · ") + hero.clan.toUpperCase();
    if (portrait) {
      portrait.src = hero.img;
      portrait.alt = hero.leader + " — " + hero.clan;
    }
    if (leader) leader.textContent = hero.leader;
    if (role) role.textContent = hero.role + (info && info.heroLv ? " · Lv. " + info.heroLv : "");
    if (quote) quote.textContent = "\u201C" + (win ? hero.winQuote : hero.loseQuote) + "\u201D";
    if (heroCol) heroCol.hidden = false;

    if (badge) {
      badge.textContent = win ? ("O'Neill's Tavern · " + hero.clan + " Triumphs") : ("O'Neill's Tavern · " + hero.clan + " Regroups");
      badge.hidden = false;
    }

    // Build crisp highlight strip for extra tracked match stats (Lost, Gold, Buildings, Top Honour/MVP)
    if (sum && info) {
      const pills = [];
      if (typeof info.lost === "number") pills.push("<span><b>" + info.lost + "</b> lost</span>");
      if (typeof info.gold === "number") pills.push("<span><b>" + info.gold + "g</b> earned</span>");
      if (typeof info.buildings === "number") pills.push("<span><b>" + info.buildings + "</b> buildings</span>");
      // Pull top Tavern Honour / MVP from #result-v4 if present
      const firstAw = q("#result-v4 .aw", res);
      if (firstAw) {
        const awB = q("b", firstAw);
        const awSm = q("small", firstAw);
        if (awB) pills.push('<span class="ec-mvp"><b>★ ' + awB.textContent + "</b>" + (awSm ? " · " + awSm.textContent : "") + "</span>");
      } else if (typeof info.dmg === "number" && info.dmg > 0) {
        pills.push('<span class="ec-mvp"><b>' + info.dmg + "</b> dmg dealt</span>");
      }
      sum.innerHTML = pills.join("");
      sum.hidden = pills.length === 0;
    }

    if (ledger) ledger.open = false;

    res.classList.remove("ec-enter", "ec-win", "ec-lose");
    res.classList.add("ec-on", win ? "ec-win" : "ec-lose");

    const fxCanvas = q("#ec-fx", res);
    requestAnimationFrame(() => {
      res.classList.add("ec-enter");
      if (fxCanvas && !reducedMotion()) {
        stopEndFx = startParticles(fxCanvas, loc.fx);
      }
    });
  }

  // Quietly preload Victory & Defeat backdrops after load so end screens open instantaneously
  function preloadEndBackdrops() {
    const go = () => {
      for (const k of ["victory", "defeat"]) {
        const im = new Image();
        im.decoding = "async";
        im.src = LOCATIONS[k].img;
      }
    };
    if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 4000 });
    else setTimeout(go, 2500);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", preloadEndBackdrops, { once: true });
  } else {
    preloadEndBackdrops();
  }

  // Stop end-screen particles automatically when #result closes or tab hides
  function watchResultVisibility() {
    const res = q("#result");
    if (!res) return;
    const obs = new MutationObserver(() => {
      if (!res.classList.contains("open") && stopEndFx) {
        stopEndFx(); stopEndFx = null;
      }
    });
    obs.observe(res, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && stopEndFx) { stopEndFx(); stopEndFx = null; }
      else if (!document.hidden && res.classList.contains("open") && res.classList.contains("ec-on") && !stopEndFx && !reducedMotion()) {
        const fxCanvas = q("#ec-fx", res);
        if (fxCanvas) stopEndFx = startParticles(fxCanvas, res.classList.contains("ec-win") ? "victory" : "defeat");
      }
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchResultVisibility, { once: true });
  } else {
    watchResultVisibility();
  }

  window.OnyxScene = { play, presentResult, clearResult, LOCATIONS, CAST, FAC_HEROES };
})();