// O'Neills Tavern Tactics 7.4 (u74): Tavern Hall of Fame, 18 Achievements & 8 Unlockable Hero Titles.
// Persistent career ledger (localStorage key: "onyx-hall-v1"), live golden in-match achievement toasts,
// and equippable Hero Titles displayed on your Hero's unit card and battle scene nameplate.
(function (root) {
  "use strict";

  const STORAGE_KEY = "onyx-hall-v1";

  const ACHIEVEMENTS = [
    { id: "first_win",   icon: "🏆", name: "First Round on the House", desc: "Win 1 match in any mode.",                     goal: 1,   stat: "wins",          titleId: "warden" },
    { id: "veteran_5",   icon: "🍺", name: "Tavern Regular",           desc: "Win 5 matches across any modes.",              goal: 5,   stat: "wins" },
    { id: "champion_15", icon: "👑", name: "Legend of O'Neill's",      desc: "Win 15 matches across any modes.",             goal: 15,  stat: "wins" },
    { id: "slayer_25",   icon: "⚔",  name: "Battle-Hardened",          desc: "Defeat 25 enemy units.",                       goal: 25,  stat: "kills" },
    { id: "slayer_100",  icon: "🛡",  name: "Scourge of the Realm",     desc: "Defeat 100 enemy units.",                      goal: 100, stat: "kills" },
    { id: "crit_5",      icon: "🎲", name: "Lucky Roll",               desc: "Land 5 critical hits (Nat-20s).",              goal: 5,   stat: "crits",         titleId: "virtuoso" },
    { id: "crit_25",     icon: "✦",  name: "Nat-20 Virtuoso",          desc: "Land 25 critical hits (Nat-20s).",             goal: 25,  stat: "crits" },
    { id: "relic_3",     icon: "◆",  name: "Relic Hunter",             desc: "Claim 3 Relics on the board.",                 goal: 3,   stat: "relics",        titleId: "sovereign" },
    { id: "relic_10",    icon: "💎", name: "Relic Sovereign",          desc: "Claim 10 Relics on the board.",                goal: 10,  stat: "relics" },
    { id: "peddler_3",   icon: "🎒", name: "Peddler's Favorite",       desc: "Complete 3 Neutral NPC trades or blessings.",  goal: 3,   stat: "trades" },
    { id: "endless_3",   icon: "♾",  name: "Into the Deep",            desc: "Reach Round 3 in Endless Tavern Run.",         goal: 3,   stat: "bestEndless",   titleId: "endless" },
    { id: "endless_6",   icon: "🌟", name: "Endless Champion",         desc: "Reach Round 6 in Endless Tavern Run.",         goal: 6,   stat: "bestEndless" },
    { id: "daily_1",     icon: "📅", name: "Daily Toast",              desc: "Complete a Daily Tavern Challenge.",           goal: 1,   stat: "dailyWins" },
    { id: "lastcall_1",  icon: "🌙", name: "Last Call Survivor",       desc: "Win a Last Call zombie survival match.",       goal: 1,   stat: "lastCallWins",  titleId: "lastcall" },
    { id: "arcade_1",    icon: "🗺",  name: "Arcade Architect",         desc: "Clear a Custom / Arcade Forge scenario.",      goal: 1,   stat: "arcadeWins",    titleId: "architect" },
    { id: "factions_4",  icon: "⚑",  name: "Banner Collector",         desc: "Win matches with 4 different factions.",       goal: 4,   stat: "factionsCount" },
    { id: "factions_8",  icon: "⚜",  name: "Master of Eight",          desc: "Win matches with all 8 factions.",             goal: 8,   stat: "factionsCount", titleId: "master8" },
    { id: "arc_1",       icon: "📜", name: "Friend of the Hearth",     desc: "Complete a Tavern Regular's 3-part Story Arc.", goal: 1,  stat: "arcsCompleted" }
  ];

  const TITLES = [
    { id: "regular",   name: "Regular of O'Neill's", req: null,         hint: "Starter title — unlocked for every patron." },
    { id: "warden",    name: "Warden of the Hearth", req: "first_win",  hint: "Unlock by earning First Round on the House." },
    { id: "virtuoso",  name: "Nat-20 Virtuoso",      req: "crit_5",     hint: "Unlock by earning Lucky Roll (5 crits)." },
    { id: "sovereign", name: "Relic Sovereign",      req: "relic_3",    hint: "Unlock by earning Relic Hunter (3 relics)." },
    { id: "lastcall",  name: "Last Call Legend",     req: "lastcall_1", hint: "Unlock by earning Last Call Survivor." },
    { id: "endless",   name: "Endless Champion",     req: "endless_3",  hint: "Unlock by earning Into the Deep (Endless R3)." },
    { id: "architect", name: "Arcade Architect",     req: "arcade_1",   hint: "Unlock by earning Arcade Architect." },
    { id: "master8",   name: "Master of Eight",      req: "factions_8", hint: "Unlock by winning with all 8 factions." }
  ];

  const FACTION_META = [
    { id: "humans",     name: "Humans" },
    { id: "elves",      name: "Elves" },
    { id: "orcs",       name: "Orcs" },
    { id: "undead",     name: "Undead" },
    { id: "dwarves",    name: "Dwarves" },
    { id: "lizardfolk", name: "Lizardfolk" },
    { id: "dragonborn", name: "Dragonborn" },
    { id: "goblins",    name: "Goblins" }
  ];

  let activeTab = "overview";
  let toastQueue = [];
  let toastTimer = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultState() {
    return {
      v: 1,
      backfilled: false,
      stats: {
        wins: 0,
        matches: 0,
        kills: 0,
        crits: 0,
        relics: 0,
        trades: 0,
        quests: 0,
        bestEndless: 0,
        dailyWins: 0,
        lastCallWins: 0,
        arcadeWins: 0,
        smithyUpgrades: 0,
        arcsCompleted: 0,
        factionsWon: [],
        modesWon: [],
        arcsDone: []
      },
      unlocked: {},
      title: ""
    };
  }

  function getStore(store) {
    if (store) return store;
    try { return root.localStorage; } catch (e) { return null; }
  }

  function sanitize(raw) {
    const d = defaultState();
    if (!raw || typeof raw !== "object") return d;
    d.backfilled = !!raw.backfilled;
    const s = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
    [
      "wins", "matches", "kills", "crits", "relics", "trades", "quests",
      "bestEndless", "dailyWins", "lastCallWins", "arcadeWins", "smithyUpgrades", "arcsCompleted"
    ].forEach(function (k) {
      d.stats[k] = Math.max(0, Math.floor(+s[k] || 0));
    });
    d.stats.factionsWon = Array.isArray(s.factionsWon) ? Array.from(new Set(s.factionsWon.filter(Boolean))) : [];
    d.stats.modesWon = Array.isArray(s.modesWon) ? Array.from(new Set(s.modesWon.filter(Boolean))) : [];
    d.stats.arcsDone = Array.isArray(s.arcsDone) ? Array.from(new Set(s.arcsDone.filter(Boolean))) : [];
    if (d.stats.arcsDone.length > d.stats.arcsCompleted) d.stats.arcsCompleted = d.stats.arcsDone.length;
    if (raw.unlocked && typeof raw.unlocked === "object") {
      Object.keys(raw.unlocked).forEach(function (k) {
        if (raw.unlocked[k]) d.unlocked[k] = +raw.unlocked[k] || Date.now();
      });
    }
    d.title = typeof raw.title === "string" ? raw.title : "";
    return d;
  }

  function backfillFromLegacy(st, store) {
    const ls = getStore(store);
    if (!ls || st.backfilled) return false;
    st.backfilled = true;
    try {
      // Story Hub (onyx-story-v1 / onyx-hub-v1)
      const storyRaw = ls.getItem("onyx-story-v1") || ls.getItem("onyx-hub-v1");
      if (storyRaw) {
        const story = JSON.parse(storyRaw);
        if (story && typeof story === "object") {
          let storyWins = 0;
          Object.keys(story).forEach(function (fac) {
            const h = story[fac];
            if (!h || typeof h !== "object") return;
            const cleared = Math.max(0, Math.floor(+h.cleared || (Array.isArray(h.done) ? h.done.length : 0) || 0));
            if (cleared > 0) {
              storyWins += cleared;
              if (FACTION_META.some(function (f) { return f.id === fac; }) && st.stats.factionsWon.indexOf(fac) === -1) {
                st.stats.factionsWon.push(fac);
              }
            }
            if (h.tt && h.tt.arcs) {
              Object.keys(h.tt.arcs).forEach(function (rid) {
                if ((+h.tt.arcs[rid] || 0) >= 3 && st.stats.arcsDone.indexOf(rid) === -1) {
                  st.stats.arcsDone.push(rid);
                }
              });
            }
          });
          if (storyWins > 0) {
            st.stats.wins = Math.max(st.stats.wins, storyWins);
            st.stats.matches = Math.max(st.stats.matches, storyWins);
            if (st.stats.modesWon.indexOf("story") === -1) st.stats.modesWon.push("story");
          }
        }
      }
    } catch (e) {}

    try {
      // Endless Tavern Run (onyx-endless-v1)
      const endRaw = ls.getItem("onyx-endless-v1");
      if (endRaw) {
        const end = JSON.parse(endRaw);
        if (end && typeof end === "object") {
          const bestR = Math.max(0, Math.floor((end.best && +end.best.round) || (end.run && +end.run.round) || 0));
          if (bestR > st.stats.bestEndless) st.stats.bestEndless = bestR;
          const endWins = Math.max(0, Math.floor((end.best && +end.best.wins) || (bestR > 1 ? bestR - 1 : 0)));
          if (endWins > 0) {
            st.stats.wins = Math.max(st.stats.wins, endWins);
            st.stats.matches = Math.max(st.stats.matches, endWins);
            if (st.stats.modesWon.indexOf("endless") === -1) st.stats.modesWon.push("endless");
          }
        }
      }
    } catch (e) {}

    try {
      // Daily Tavern Challenge (onyx-daily-v1)
      const dailyRaw = ls.getItem("onyx-daily-v1");
      if (dailyRaw) {
        const daily = JSON.parse(dailyRaw);
        if (daily && typeof daily === "object") {
          let dw = 0;
          if (daily.history && typeof daily.history === "object") {
            Object.keys(daily.history).forEach(function (dk) {
              if (daily.history[dk] && daily.history[dk].won) dw++;
            });
          }
          if (+daily.wins > dw) dw = Math.floor(+daily.wins);
          if (dw > st.stats.dailyWins) st.stats.dailyWins = dw;
          if (dw > 0) {
            st.stats.wins = Math.max(st.stats.wins, dw);
            if (st.stats.modesWon.indexOf("daily") === -1) st.stats.modesWon.push("daily");
          }
        }
      }
    } catch (e) {}

    if (st.stats.arcsDone.length > st.stats.arcsCompleted) {
      st.stats.arcsCompleted = st.stats.arcsDone.length;
    }
    return true;
  }

  function statValue(st, statKey) {
    if (statKey === "factionsCount") return (st.stats.factionsWon || []).length;
    return Math.max(0, Math.floor(+st.stats[statKey] || 0));
  }

  function evaluate(st, opts) {
    const silent = !!(opts && opts.silent);
    const newly = [];
    const now = Date.now();
    ACHIEVEMENTS.forEach(function (a) {
      if (st.unlocked[a.id]) return;
      if (statValue(st, a.stat) >= a.goal) {
        st.unlocked[a.id] = now;
        newly.push(a);
      }
    });
    if (!silent && newly.length) {
      newly.forEach(function (a) { queueToast(a); });
    }
    return newly;
  }

  function load(store) {
    const ls = getStore(store);
    let raw = null;
    if (ls) {
      try {
        const s = ls.getItem(STORAGE_KEY);
        if (s) raw = JSON.parse(s);
      } catch (e) {}
    }
    const st = sanitize(raw);
    if (!st.backfilled) {
      backfillFromLegacy(st, ls);
      evaluate(st, { silent: true });
      save(st, ls);
    }
    return st;
  }

  function save(st, store) {
    const ls = getStore(store);
    if (!ls) return;
    try { ls.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function isTitleUnlocked(titleId, st) {
    const t = TITLES.find(function (x) { return x.id === titleId; });
    if (!t) return false;
    if (!t.req) return true;
    const state = st || load();
    return !!(state.unlocked && state.unlocked[t.req]);
  }

  function equippedTitleObj(store) {
    const st = load(store);
    if (!st.title) return null;
    const t = TITLES.find(function (x) { return x.id === st.title; });
    if (!t || !isTitleUnlocked(t.id, st)) return null;
    return t;
  }

  function equippedTitle(store) {
    const t = equippedTitleObj(store);
    return t ? t.name : "";
  }

  function equipTitle(titleId, store) {
    const st = load(store);
    if (!titleId) {
      st.title = "";
      save(st, store);
      return { ok: true, title: "" };
    }
    const t = TITLES.find(function (x) { return x.id === titleId; });
    if (!t) return { ok: false, error: "unknown_title" };
    if (!isTitleUnlocked(t.id, st)) return { ok: false, error: "locked" };
    st.title = t.id;
    save(st, store);
    return { ok: true, title: t.name, id: t.id };
  }

  function showNextToast() {
    if (toastTimer || !toastQueue.length) return;
    const doc = root.document;
    if (!doc) { toastQueue = []; return; }
    const el = doc.getElementById("hall-toast");
    if (!el) { toastQueue = []; return; }
    const a = toastQueue.shift();
    const titleObj = a.titleId ? TITLES.find(function (x) { return x.id === a.titleId; }) : null;
    el.innerHTML =
      '<span class="ht-ic">' + esc(a.icon) + '</span>' +
      '<div class="ht-txt">' +
        '<small>Achievement Unlocked</small>' +
        '<b>' + esc(a.name) + '</b>' +
        (titleObj ? '<i>Title unlocked: ' + esc(titleObj.name) + '</i>' : '') +
      '</div>';
    el.hidden = false;
    el.classList.add("show");
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () {
        el.hidden = true;
        toastTimer = null;
        showNextToast();
      }, 260);
    }, 3600);
  }

  function queueToast(ach) {
    toastQueue.push(ach);
    showNextToast();
  }

  function record(event, payload, store) {
    const st = load(store);
    const p = payload && typeof payload === "object" ? payload : {};
    const n = Math.max(1, Math.floor(+p.count || 1));

    if (event === "match") {
      st.stats.matches += n;
    } else if (event === "kill") {
      st.stats.kills += n;
    } else if (event === "crit") {
      st.stats.crits += n;
    } else if (event === "relic") {
      st.stats.relics += n;
    } else if (event === "trade") {
      st.stats.trades += n;
    } else if (event === "quest") {
      st.stats.quests += n;
    } else if (event === "smithy") {
      st.stats.smithyUpgrades += n;
    } else if (event === "arc") {
      if (p.regular && st.stats.arcsDone.indexOf(p.regular) === -1) {
        st.stats.arcsDone.push(p.regular);
      }
      st.stats.arcsCompleted = Math.max(st.stats.arcsCompleted + 1, st.stats.arcsDone.length);
    } else if (event === "endless_round") {
      const r = Math.max(0, Math.floor(+p.round || 0));
      if (r > st.stats.bestEndless) st.stats.bestEndless = r;
    } else if (event === "win") {
      st.stats.wins += 1;
      if (p.faction && FACTION_META.some(function (f) { return f.id === p.faction; })) {
        if (st.stats.factionsWon.indexOf(p.faction) === -1) st.stats.factionsWon.push(p.faction);
      }
      if (p.mode && st.stats.modesWon.indexOf(p.mode) === -1) {
        st.stats.modesWon.push(p.mode);
      }
      if (p.endlessRound && +p.endlessRound > st.stats.bestEndless) {
        st.stats.bestEndless = Math.floor(+p.endlessRound);
      }
      if (p.daily) st.stats.dailyWins += 1;
      if (p.lastCall) st.stats.lastCallWins += 1;
      if (p.arcade) st.stats.arcadeWins += 1;
    }

    const newly = evaluate(st, { silent: !!p.silent });
    save(st, store);
    refreshBadge(st);
    return { state: st, unlocked: newly };
  }

  function unlockedCount(st) {
    const state = st || load();
    return ACHIEVEMENTS.filter(function (a) { return !!(state.unlocked && state.unlocked[a.id]); }).length;
  }

  function refreshBadge(st) {
    const doc = root.document;
    if (!doc) return;
    const b = doc.getElementById("hall-badge");
    if (!b) return;
    const state = st || load();
    const n = unlockedCount(state);
    const t = equippedTitle(null);
    b.textContent = n + "/" + ACHIEVEMENTS.length + " Medals" + (t ? " · " + t : "");
  }

  function renderOverview(st) {
    const s = st.stats;
    const n = unlockedCount(st);
    const eq = equippedTitleObj();
    const statCards = [
      { label: "Total Wins",       val: s.wins,           ic: "🏆" },
      { label: "Matches Played",   val: s.matches,        ic: "🎲" },
      { label: "Foes Defeated",    val: s.kills,          ic: "⚔" },
      { label: "Critical Hits",    val: s.crits,          ic: "✦" },
      { label: "Relics Claimed",   val: s.relics,         ic: "◆" },
      { label: "NPC Trades",       val: s.trades,         ic: "🎒" },
      { label: "Best Endless",     val: s.bestEndless ? "Rd " + s.bestEndless : "—", ic: "♾" },
      { label: "Daily / Arcade",   val: s.dailyWins + " / " + s.arcadeWins, ic: "🗺" },
      { label: "Last Call Wins",   val: s.lastCallWins,   ic: "🌙" },
      { label: "Smithy Forgings",  val: s.smithyUpgrades, ic: "⚒" },
      { label: "Story Arcs Done",  val: s.arcsCompleted + "/5", ic: "📜" },
      { label: "Medals Earned",    val: n + "/" + ACHIEVEMENTS.length, ic: "⚜" }
    ];

    const facChips = FACTION_META.map(function (f) {
      const won = s.factionsWon.indexOf(f.id) !== -1;
      return '<div class="hall-fac' + (won ? " won" : "") + '">' +
        '<img class="ot-portrait ot-portrait-sm" src="img/portraits/' + esc(f.id) + '.webp?v=u80" alt="' + esc(f.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' +
        '<span>' + esc(f.name) + '</span>' +
        '<i>' + (won ? "✓" : "◇") + '</i>' +
      '</div>';
    }).join("");

    return '<div class="hall-hero-card">' +
        '<img class="ot-portrait ot-portrait-md" src="img/portraits/bram.webp?v=u80" alt="Tavern Crest" loading="lazy" onerror="this.style.display=\'none\'">' +
        '<div class="hall-hero-info">' +
          '<small>Equipped Hero Title</small>' +
          '<b>' + esc(eq ? eq.name : "No Title Equipped") + '</b>' +
          '<span>' + (eq ? "Displayed on your Hero&#39;s unit card and battle nameplate." : "Equip a title in the Hero Titles tab to display it in battle.") + '</span>' +
        '</div>' +
        '<button type="button" class="btn ghost hall-go-titles" data-hall="tab:titles">Titles</button>' +
      '</div>' +
      '<div class="hall-stat-grid">' +
        statCards.map(function (c) {
          return '<div class="hall-stat"><span class="hs-ic">' + c.ic + '</span><b>' + esc(c.val) + '</b><small>' + esc(c.label) + '</small></div>';
        }).join("") +
      '</div>' +
      '<div class="hall-sec-head"><h4>Faction Banners (' + s.factionsWon.length + '/8)</h4><small>Win a match with each faction to claim Master of Eight.</small></div>' +
      '<div class="hall-fac-grid">' + facChips + '</div>';
  }

  function renderAchievements(st) {
    return '<div class="hall-ach-grid">' + ACHIEVEMENTS.map(function (a) {
      const done = !!(st.unlocked && st.unlocked[a.id]);
      const cur = Math.min(a.goal, statValue(st, a.stat));
      const pct = Math.min(100, Math.round((cur / a.goal) * 100));
      const titleObj = a.titleId ? TITLES.find(function (x) { return x.id === a.titleId; }) : null;
      return '<div class="hall-ach' + (done ? " done" : "") + '">' +
        '<div class="ha-ic">' + esc(a.icon) + '</div>' +
        '<div class="ha-body">' +
          '<div class="ha-top"><b>' + esc(a.name) + '</b><span class="ha-seal">' + (done ? "★ Earned" : cur + " / " + a.goal) + '</span></div>' +
          '<p>' + esc(a.desc) + '</p>' +
          (titleObj ? '<div class="ha-rew">Unlocks Title: <b>' + esc(titleObj.name) + '</b></div>' : '') +
          '<div class="ha-bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
      '</div>';
    }).join("") + '</div>';
  }

  function renderTitles(st) {
    const eqId = st.title || "";
    return '<div class="hall-title-note">Equip any unlocked title to showcase it in antique gold on your <b>Hero&#39;s unit card</b> and <b>battle nameplate</b>.</div>' +
      '<div class="hall-title-grid">' + TITLES.map(function (t) {
        const unlocked = isTitleUnlocked(t.id, st);
        const equipped = unlocked && eqId === t.id;
        return '<div class="hall-title-card' + (equipped ? " equipped" : unlocked ? " unlocked" : " locked") + '">' +
          '<div class="htc-info">' +
            '<b>' + esc(t.name) + '</b>' +
            '<small>' + esc(t.hint) + '</small>' +
          '</div>' +
          (equipped
            ? '<button type="button" class="btn ghost htc-btn" data-hall="equip:">Equipped ✓</button>'
            : unlocked
            ? '<button type="button" class="btn gold htc-btn" data-hall="equip:' + esc(t.id) + '">Equip</button>'
            : '<span class="htc-lock">Locked</span>') +
        '</div>';
      }).join("") + '</div>';
  }

  function render(rootEl, store) {
    const doc = root.document;
    const el = rootEl || (doc && doc.getElementById("hall-root"));
    if (!el) return;
    const st = load(store);
    const n = unlockedCount(st);
    const tabs = [
      { id: "overview",     label: "Overview & Stats" },
      { id: "achievements", label: "Achievements (" + n + "/" + ACHIEVEMENTS.length + ")" },
      { id: "titles",       label: "Hero Titles" }
    ];
    const body = activeTab === "achievements"
      ? renderAchievements(st)
      : activeTab === "titles"
      ? renderTitles(st)
      : renderOverview(st);

    el.innerHTML =
      '<div class="hall-head">' +
        '<div><h2>Tavern Hall of Fame</h2><p class="lead">Career glory, medals, and Hero Titles etched into the beams of O&#39;Neill&#39;s Tavern.</p></div>' +
      '</div>' +
      '<nav class="hall-tabs" role="tablist" aria-label="Hall of Fame sections">' +
        tabs.map(function (t) {
          return '<button type="button" class="hall-tab' + (activeTab === t.id ? " on" : "") + '" role="tab" aria-selected="' + (activeTab === t.id ? "true" : "false") + '" data-hall="tab:' + t.id + '">' + esc(t.label) + '</button>';
        }).join("") +
      '</nav>' +
      '<div class="hall-body">' + body + '</div>';

    el.onclick = function (ev) {
      const btn = ev.target.closest("[data-hall]");
      if (!btn) return;
      const act = btn.getAttribute("data-hall");
      if (act.startsWith("tab:")) {
        activeTab = act.slice(4);
        render(el, store);
        return;
      }
      if (act.startsWith("equip:")) {
        const tid = act.slice(6);
        equipTitle(tid, store);
        refreshBadge();
        render(el, store);
      }
    };
  }

  function open(tab) {
    if (tab) activeTab = tab;
    render();
  }

  root.OnyxHall = {
    STORAGE_KEY: STORAGE_KEY,
    ACHIEVEMENTS: ACHIEVEMENTS,
    TITLES: TITLES,
    load: load,
    save: save,
    record: record,
    equipTitle: equipTitle,
    equippedTitle: equippedTitle,
    equippedTitleObj: equippedTitleObj,
    isTitleUnlocked: isTitleUnlocked,
    unlockedCount: unlockedCount,
    refreshBadge: refreshBadge,
    render: render,
    open: open
  };
})(typeof window !== "undefined" ? window : globalThis);
