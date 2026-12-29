/* OT² 6.7 — Daily Tavern Challenge & Skirmish Mutators (window.OnyxDaily).
 * Deterministic daily seed (YYYY-MM-DD), isolated storage in localStorage "onyx-daily-v1",
 * and shared Skirmish Mutator definitions. Emerald & antique gold palette only — zero red. */
(function (root) {
  "use strict";

  const DAILY_KEY = "onyx-daily-v1";
  const MUT_KEY = "onyx-mutators-v1";

  const MUTATORS = [
    { id: "gold_rush", name: "Gold Rush", icon: "◈", short: "+40g & +2g mines",
      desc: "Both sides start with +40 extra gold and gold mines yield +2 extra per haul." },
    { id: "relic_hunt", name: "Relic Hunt", icon: "✦", short: "+2 Relic Guardians",
      desc: "Spawns 2 extra Relic Guardians on the map for bonus dropped-relic loot." },
    { id: "fogless", name: "Fogless Blitz", icon: "☀", short: "Full map visible",
      desc: "Full map revealed from Turn 1 — pure open-board tactics." },
    { id: "iron_heroes", name: "Ironclad Heroes", icon: "⛨", short: "Heroes +8 HP, +1 AC",
      desc: "Both Heroes start with +8 Max HP and +1 Armor." },
    { id: "swift_march", name: "Swift March", icon: "»", short: "+1 Move Turn 1",
      desc: "All non-building units gain +1 Move on Turn 1." }
  ];
  const MUT_MAP = Object.fromEntries(MUTATORS.map(function (m) { return [m.id, m]; }));
  const MUT_IDS = MUTATORS.map(function (m) { return m.id; });

  const FACS_LIST = ["humans", "elves", "orcs", "undead", "dwarves", "lizardfolk", "dragonborn", "goblins"];
  const CLS_LIST = ["warrior", "ranger", "mage", "cleric", "bard", "rogue", "shaman"];
  const ELEM_LIST = ["fire", "frost", "light", "holy", "shadow"];
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const TRIAL_FLAVORS = [
    "Hearth Trial", "Taproom Gauntlet", "Lantern Skirmish",
    "Highroad Challenge", "Cellar Clash", "Crown Brawl", "Midnight Table"
  ];

  function localDateKey(d) {
    const dt = d instanceof Date ? d : new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function prevDateKey(dateKey) {
    const parts = String(dateKey || "").split("-").map(Number);
    if (parts.length !== 3) return "";
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() - 1);
    return localDateKey(dt);
  }

  function weekdayOf(dateKey) {
    const parts = String(dateKey || "").split("-").map(Number);
    if (parts.length !== 3) return "Today";
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return WEEKDAYS[dt.getDay()] || "Today";
  }

  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 7.5.1 (u75): normalize any date key to a real YYYY-MM-DD calendar day (falls back to today),
  // so a malformed key can never feed NaN/odd seeds or labels into the Daily Challenge.
  function safeDateKey(dateKey) {
    if (typeof dateKey !== "string") return localDateKey();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    if (!m) return localDateKey();
    const y = +m[1], mo = +m[2], d = +m[3];
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return localDateKey();
    return dateKey;
  }

  function challengeFor(dateKey) {
    const dk = safeDateKey(dateKey);
    const rng = mulberry32(hashStr("OT2-DAILY-" + dk));
    const facIdx = Math.floor(rng() * FACS_LIST.length);
    const fac = FACS_LIST[facIdx];
    const foes = FACS_LIST.filter(function (f) { return f !== fac; });
    const foeFac = foes[Math.floor(rng() * foes.length)];
    const cls = CLS_LIST[Math.floor(rng() * CLS_LIST.length)];
    const mageElem = ELEM_LIST[Math.floor(rng() * ELEM_LIST.length)];
    const grand = rng() < 0.45;
    const diff = rng() < 0.65 ? "adventurer" : "legend";
    const mutCount = rng() < 0.55 ? 2 : 1;
    const pool = MUT_IDS.slice();
    const muts = [];
    for (let i = 0; i < mutCount && pool.length; i++) {
      const idx = Math.floor(rng() * pool.length);
      muts.push(pool.splice(idx, 1)[0]);
    }
    const weekday = weekdayOf(dk);
    const flavor = TRIAL_FLAVORS[Math.floor(rng() * TRIAL_FLAVORS.length)];
    return {
      dateKey: dk,
      weekday: weekday,
      flavor: flavor,
      fac: fac,
      foeFac: foeFac,
      cls: cls,
      mageElem: mageElem,
      grand: grand,
      diff: diff,
      muts: muts
    };
  }

  function formatTitle(ch, FAC) {
    const fn = (FAC && FAC[ch.fac] && FAC[ch.fac].name) || ch.fac;
    const en = (FAC && FAC[ch.foeFac] && FAC[ch.foeFac].name) || ch.foeFac;
    const m0 = MUT_MAP[ch.muts[0]] ? MUT_MAP[ch.muts[0]].name : "Classic";
    return ch.weekday + "'s " + ch.flavor + ": " + fn + " vs " + en + " — " + m0;
  }

  function defaultState() {
    return { v: 1, streak: 0, bestStreak: 0, totalWins: 0, lastWinDate: null, completed: {} };
  }

  function load(store) {
    const s = store || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!s) return defaultState();
    try {
      const raw = s.getItem(DAILY_KEY);
      if (!raw) return defaultState();
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object") return defaultState();
      return {
        v: 1,
        streak: Math.max(0, +o.streak || 0),
        bestStreak: Math.max(0, +o.bestStreak || 0),
        totalWins: Math.max(0, +o.totalWins || 0),
        lastWinDate: typeof o.lastWinDate === "string" ? o.lastWinDate : null,
        completed: (o.completed && typeof o.completed === "object") ? o.completed : {}
      };
    } catch (e) { return defaultState(); }
  }

  function save(st, store) {
    const s = store || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!s) return false;
    try { s.setItem(DAILY_KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }

  function calcScore(info) {
    const turns = Math.max(1, +(info && info.turns) || 1);
    const kills = Math.max(0, +(info && info.kills) || 0);
    const grandBonus = info && info.grand ? 150 : 0;
    const diffBonus = info && info.diff === "legend" ? 100 : 0;
    return Math.max(100, 1000 - turns * 15 + kills * 25 + grandBonus + diffBonus);
  }

  function recordResult(dateKey, info, store) {
    const dk = safeDateKey(dateKey);
    const st = load(store);
    const won = !!(info && info.won);
    const turns = Math.max(1, +(info && info.turns) || 1);
    const kills = Math.max(0, +(info && info.kills) || 0);
    const score = won ? calcScore(info) : 0;
    const prev = st.completed[dk] || null;
    const alreadyCleared = !!(prev && prev.won);
    let newBestScore = false;

    if (won) {
      if (!alreadyCleared) {
        st.totalWins += 1;
        const prevDay = prevDateKey(dk);
        st.streak = (st.lastWinDate === prevDay) ? (st.streak + 1) : 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.lastWinDate = dk;
        st.completed[dk] = { won: true, turns: turns, kills: kills, score: score };
        newBestScore = true;
      } else {
        const best = Math.max(prev.score || 0, score);
        newBestScore = score > (prev.score || 0);
        st.completed[dk] = {
          won: true,
          turns: Math.min(prev.turns || turns, turns),
          kills: Math.max(prev.kills || 0, kills),
          score: best
        };
      }
    } else if (!alreadyCleared) {
      st.completed[dk] = { won: false, turns: turns, kills: kills, score: 0 };
    }

    save(st, store);
    return {
      dateKey: dk,
      won: won,
      score: score,
      bestScore: st.completed[dk] ? st.completed[dk].score : 0,
      newBestScore: newBestScore,
      streak: st.streak,
      bestStreak: st.bestStreak,
      totalWins: st.totalWins,
      alreadyCleared: alreadyCleared
    };
  }

  function badgeText(dateKey, store) {
    const dk = safeDateKey(dateKey);
    const st = load(store);
    const entry = st.completed[dk];
    if (entry && entry.won) {
      return "✓ Cleared · Streak " + Math.max(1, st.streak);
    }
    return "Today's Ready";
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function render(ctx) {
    const el = document.getElementById("daily-root");
    if (!el) return;
    const FAC = (ctx && ctx.FAC) || {};
    const HCL = (ctx && ctx.HCL) || {};
    const DIFF = (ctx && ctx.DIFF) || {};
    const DTN = (ctx && ctx.DTN) || { fire: "Fire", frost: "Frost", light: "Lightning", holy: "Holy", shadow: "Shadow" };
    const dk = safeDateKey(ctx && ctx.dateKey);
    const ch = challengeFor(dk);
    const st = load();
    const today = st.completed[dk] || null;
    const cleared = !!(today && today.won);

    const facName = (FAC[ch.fac] && FAC[ch.fac].name) || ch.fac;
    const foeName = (FAC[ch.foeFac] && FAC[ch.foeFac].name) || ch.foeFac;
    const clsObj = HCL[ch.cls] || { name: ch.cls };
    const clsTitle = (clsObj.title && clsObj.title[ch.fac]) || clsObj.name;
    const clsStr = ch.cls === "mage" ? (clsTitle + " (" + (DTN[ch.mageElem] || ch.mageElem) + " Mage)") : (clsTitle + " (" + clsObj.name + ")");
    const diffName = (DIFF[ch.diff] && DIFF[ch.diff].name) || ch.diff;
    const mapName = ch.grand ? "Grand Realm (19×23)" : "Classic Table";
    const fullTitle = formatTitle(ch, FAC);

    const mutChips = ch.muts.map(function (id) {
      const m = MUT_MAP[id];
      if (!m) return "";
      return '<div class="dly-mut"><b>' + m.icon + " " + esc(m.name) + '</b><span>' + esc(m.desc) + '</span></div>';
    }).join("");

    el.innerHTML =
      '<div class="dly-head">' +
        '<div class="ot-head-flex"><img class="ot-portrait ot-portrait-lg" src="img/portraits/' + esc(ch.fac) + '.webp?v=u77" alt="' + esc(facName) + ' Hero" loading="lazy" onerror="this.style.display=\'none\'">' +
        '<div><span class="dly-kicker">Daily Tavern Challenge · ' + esc(dk) + '</span>' +
        '<h2>' + esc(fullTitle) + '</h2></div></div>' +
        '<span class="dly-status' + (cleared ? ' cleared' : '') + '">' + (cleared ? '✓ Cleared Today' : 'Ready to Play') + '</span>' +
      '</div>' +
      '<div class="dly-stats">' +
        '<div class="dly-stat"><small>Daily Streak</small><b>' + st.streak + '</b></div>' +
        '<div class="dly-stat"><small>Best Streak</small><b>' + st.bestStreak + '</b></div>' +
        '<div class="dly-stat"><small>Total Wins</small><b>' + st.totalWins + '</b></div>' +
        '<div class="dly-stat"><small>Today\'s Best</small><b>' + (cleared ? today.score : "—") + '</b></div>' +
      '</div>' +
      '<div class="dly-card">' +
        '<div class="dly-grid">' +
          '<div><small>Your Faction</small><b>' + esc(facName) + '</b></div>' +
          '<div><small>Your Hero</small><b>' + esc(clsStr) + '</b></div>' +
          '<div><small>Opponent</small><b>' + esc(foeName) + '</b></div>' +
          '<div><small>Table &amp; Difficulty</small><b>' + esc(mapName) + ' · ' + esc(diffName) + '</b></div>' +
        '</div>' +
        '<div class="dly-muts-wrap"><p class="dly-sub">Active Match Mutators</p><div class="dly-muts">' + mutChips + '</div></div>' +
      '</div>' +
      '<p class="dly-note">Same seeded challenge for every player today. Win to build your Daily Streak — replay anytime to beat your high score!</p>' +
      '<div class="dly-actions">' +
        '<button type="button" class="btn gold" data-go="daily-play">▶ ' + (cleared ? "Replay Today's Challenge" : "Play Today's Challenge") + '</button>' +
        '<button type="button" class="btn ghost" data-go="back">← Back</button>' +
      '</div>';
  }

  root.OnyxDaily = {
    KEY: DAILY_KEY,
    MUT_KEY: MUT_KEY,
    MUTATORS: MUTATORS,
    MUT_MAP: MUT_MAP,
    MUT_IDS: MUT_IDS,
    localDateKey: localDateKey,
    prevDateKey: prevDateKey,
    challengeFor: challengeFor,
    formatTitle: formatTitle,
    load: load,
    save: save,
    calcScore: calcScore,
    recordResult: recordResult,
    badgeText: badgeText,
    safeDateKey: safeDateKey,
    render: render
  };
})(typeof window !== "undefined" ? window : globalThis);
