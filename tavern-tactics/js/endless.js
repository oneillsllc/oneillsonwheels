/* OT² 6.4 (u59) — Endless Tavern Run (roguelike escalating streak mode).
 * State lives strictly in localStorage "onyx-endless-v1", isolated from Story Campaign ("onyx_hub_v1"),
 * Skirmish, Missions, Last Call, and online rooms. Emerald & antique gold only (0% red). */
(function (root) {
  "use strict";

  const KEY = "onyx-endless-v1";
  const LEVELS = [0, 60, 150, 270, 420];
  const MAX_XP = 420;
  const MAX_ALLIES = 3;

  const FACS_DEFAULT = ["humans", "elves", "orcs", "undead", "dwarves", "lizardfolk", "dragonborn", "goblins"];
  const HCLS_DEFAULT = ["warrior", "ranger", "mage", "healer", "bard", "rogue", "summoner", "artificer"];
  const ELEM_LABELS = { fire: "Fire", frost: "Frost", light: "Lightning", holy: "Holy", shadow: "Shadow" };
  const RELIC_POOL = ["sunblade", "hawkeye", "aegis", "haste", "trollblood", "lantern"];
  const RELIC_META = {
    sunblade:   { name: "Sunforged Blade",  desc: "+2 Damage, +1 to Hit" },
    hawkeye:    { name: "Hawk-Eye Scope",   desc: "+1 Range (ranged) or +1 Hit (melee), +1 Sight" },
    aegis:      { name: "Aegis Charm",      desc: "+2 Armor, +4 Max HP" },
    haste:      { name: "Haste Draught",    desc: "+1 Move permanently" },
    trollblood: { name: "Trollblood Vial",  desc: "Regenerate 3 HP each turn" },
    lantern:    { name: "Wayfarer Lantern", desc: "+2 Sight, +1 Armor in forest/hills" }
  };

  const ALLIES_DEF = {
    wren:      { id: "wren",      type: "ranger",    nm: "Wren the Ranger",   hp: 14, icon: "➴", desc: "0-supply Ranger (14 HP, Range 3, Sight 5)" },
    axeman:    { id: "axeman",    type: "axeman",    nm: "Dwarf Axeman",      hp: 24, icon: "⚒", desc: "0-supply Axeman (24 HP, AC 15, d10 axe)" },
    sellsword: { id: "sellsword", type: "sellsword", nm: "Sellsword Captain", hp: 18, icon: "⚔", desc: "0-supply Sellsword (18 HP, Move 4, d8 sword)" }
  };

  const BOONS = [
    { id: "war_chest",         icon: "◈", name: "War Chest",                desc: "+30 Starting Gold at the start of every round.", stack: true },
    { id: "iron_banner",       icon: "⛨", name: "Iron Banner",              desc: "+3 Max HP to your Hero and all starting troops.", stack: true },
    { id: "quickmarch",        icon: "➤", name: "Quickmarch",               desc: "+1 Move on Turn 1 for your Hero and all troops.", max: 1 },
    { id: "sharpen",           icon: "⚔", name: "Sharpened Steel",          desc: "+1 to Hit for your Hero and all troops.", stack: true },
    { id: "veteran_xp",        icon: "★", name: "Veteran's Drill",          desc: "+100 Hero XP immediately (carries into future rounds).", instant: true },
    { id: "free_relic",        icon: "◆", name: "Relic Cache",              desc: "Immediately equips a fresh Relic on your Hero.", instant: true },
    { id: "recruit_wren",      icon: "➴", name: "Recruit Wren the Ranger",  desc: "Wren joins your warband (0-supply Ranger, 14 HP) every round.", ally: "wren", max: 1 },
    { id: "recruit_axeman",    icon: "⚒", name: "Recruit Dwarf Axeman",     desc: "A Dwarf Axeman joins your warband (0-supply, 24 HP) every round.", ally: "axeman", max: 1 },
    { id: "recruit_sellsword", icon: "⚔", name: "Recruit Sellsword Captain",desc: "A Sellsword Captain joins your warband (0-supply, 18 HP) every round.", ally: "sellsword", max: 1 },
    { id: "extra_forager",     icon: "❖", name: "Extra Forager",            desc: "Start every round with an extra Forager beside your Tavern.", max: 2 },
    { id: "arcane_ward",       icon: "✦", name: "Arcane Ward",              desc: "+1 Armor to your Hero and all troops.", stack: true }
  ];

  const MEALS = [
    { id: "stew",  icon: "♨", name: "Tavern Stew",     cost: 25, desc: "+4 Max HP to your Hero for the next round." },
    { id: "ale",   icon: "🍺", name: "Spiced Road Ale", cost: 30, desc: "+1 Move on Turn 1 for your Hero and all troops." },
    { id: "feast", icon: "🍖", name: "War Feast",       cost: 35, desc: "+25 Starting Gold & +10 Provisions for the next round." }
  ];

  const SMITHY = [
    { id: "blade",  icon: "⚔", name: "Honed Blades",  costs: [45, 75, 110], desc: "+1 Damage per rank to your Hero & all troops." },
    { id: "armor",  icon: "⛨", name: "Tempered Mail", costs: [45, 75, 110], desc: "+1 Armor per rank to your Hero & all troops." },
    { id: "banner", icon: "⚑", name: "Tavern Banner", costs: [40, 65, 95],  desc: "+20 Starting Gold per rank at the start of every round." }
  ];

  const MODIFIERS = {
    standard:   { id: "standard",   badge: "Standard",       desc: "Clean tactical skirmish with your carried warband." },
    gold_rush:  { id: "gold_rush",  badge: "Gold Rush",      desc: "Both sides start with +40 Gold, and Gold Mines yield +2 extra per haul." },
    relic_hunt: { id: "relic_hunt", badge: "Relic Hunt",     desc: "2 extra Relic Guardians patrol the frontier with guaranteed loot drops." },
    fogless:    { id: "fogless",    badge: "Fogless Blitz",  desc: "The entire table is revealed from Turn 1 — no fog of war!" },
    boss:       { id: "boss",       badge: "★ BOSS ROUND",   desc: "Grand Realm 19×23 · Boss Enemy Hero (+8 HP + Relic), extra Champion escort, extra Relic Guardian, and Double Run Gold!" }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ls(store) {
    return store || (typeof localStorage !== "undefined" ? localStorage : null);
  }

  function emptyState() {
    return {
      v: 1,
      best: { round: 0, faction: null, heroCls: null, totalWins: 0, byFac: {} },
      run: null
    };
  }

  function load(store) {
    const s = ls(store);
    if (!s) return emptyState();
    try {
      const raw = s.getItem(KEY);
      if (!raw) return emptyState();
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object" || o.v !== 1) return emptyState();
      if (!o.best || typeof o.best !== "object") o.best = { round: 0, faction: null, heroCls: null, totalWins: 0, byFac: {} };
      if (!o.best.byFac || typeof o.best.byFac !== "object") o.best.byFac = {};
      if (o.run && root.OnyxTavernTime) {
        const hadTt = !!(o.run.tt && o.run.tt.activeEventId);
        o.run.tt = root.OnyxTavernTime.ensureState(o.run.tt);
        if (!hadTt) save(o, store);
      }
      return o;
    } catch (e) {
      return emptyState();
    }
  }

  function save(st, store) {
    const s = ls(store);
    if (!s) return false;
    try { s.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }

  function heroLevel(xp) {
    const x = Math.max(0, Math.min(MAX_XP, +xp || 0));
    let lv = 1;
    while (lv < 5 && x >= LEVELS[lv]) lv++;
    const prev = LEVELS[lv - 1] || 0;
    const nextCap = lv >= 5 ? MAX_XP : LEVELS[lv];
    const pct = lv >= 5 ? 100 : Math.max(0, Math.min(100, Math.round(((x - prev) / Math.max(1, nextCap - prev)) * 100)));
    return { lv: lv, xp: x, nextCap: nextCap, pct: pct };
  }

  function boonById(id) { return BOONS.find(function (b) { return b.id === id; }) || null; }
  function mealById(id) { return MEALS.find(function (m) { return m.id === id; }) || null; }
  function smithyById(id) { return SMITHY.find(function (u) { return u.id === id; }) || null; }

  function boonCount(run, id) {
    if (!run || !Array.isArray(run.boons)) return 0;
    return run.boons.filter(function (x) { return x === id; }).length;
  }

  function previewForRound(round, playerFac) {
    const r = Math.max(1, +round || 1);
    const others = FACS_DEFAULT.filter(function (f) { return f !== playerFac; });
    const seed = (playerFac || "humans").split("").reduce(function (a, ch) { return a + ch.charCodeAt(0); }, 0);
    const enemyFac = others[(seed + r * 3 - 1) % others.length] || "undead";
    const isBoss = (r % 3 === 0);
    let modifier = "standard";
    if (isBoss) {
      modifier = "boss";
    } else if (r === 1) {
      modifier = "standard";
    } else {
      const nonBossCycle = ["gold_rush", "relic_hunt", "fogless", "standard"];
      modifier = nonBossCycle[(r + seed) % nonBossCycle.length];
    }
    const grand = isBoss || (r >= 4 && r % 2 === 0);
    const diff = r === 1 ? "apprentice" : (r <= 4 ? "adventurer" : "legend");
    return { enemyFac: enemyFac, diff: diff, grand: grand, modifier: modifier, isBoss: isBoss };
  }

  function rollBoons(run, rng) {
    const randFn = typeof rng === "function" ? rng : Math.random;
    const ownedAllies = (run.allies || []).map(function (a) { return a.id || a.type; });
    const eligible = BOONS.filter(function (b) {
      if (b.max && boonCount(run, b.id) >= b.max) return false;
      if (b.ally) {
        if ((run.allies || []).length >= MAX_ALLIES) return false;
        if (ownedAllies.includes(b.ally)) return false;
      }
      if (b.id === "veteran_xp" && (+run.heroXp || 0) >= MAX_XP) return false;
      return true;
    });
    const pool = eligible.slice();
    const out = [];
    while (out.length < 3 && pool.length) {
      const idx = Math.floor(randFn() * pool.length);
      out.push(pool.splice(idx, 1)[0].id);
    }
    return out;
  }

  function pickRandomRelic(exclude, rng) {
    const randFn = typeof rng === "function" ? rng : Math.random;
    const pool = RELIC_POOL.filter(function (k) { return k !== exclude; });
    const src = pool.length ? pool : RELIC_POOL;
    return src[Math.floor(randFn() * src.length)];
  }

  function startNewRun(fac, cls, elem, store) {
    const st = load(store);
    const f = FACS_DEFAULT.includes(fac) ? fac : "humans";
    const c = HCLS_DEFAULT.includes(cls) ? cls : "warrior";
    const e = ELEM_LABELS[elem] ? elem : "fire";
    st.run = {
      fac: f,
      cls: c,
      elem: e,
      round: 1,
      gold: 0,
      heroXp: 0,
      heroRelic: null,
      allies: [],
      boons: [],
      smithy: { blade: 0, armor: 0, banner: 0 },
      meal: null,
      pendingChoices: null,
      nextPreview: previewForRound(1, f),
      tt: root.OnyxTavernTime ? root.OnyxTavernTime.ensureState(null) : null,
      ended: null
    };
    save(st, store);
    return st.run;
  }

  function abandonRun(store) {
    const st = load(store);
    st.run = null;
    save(st, store);
    return st;
  }

  function pickBoon(boonId, store, rng) {
    const st = load(store);
    const run = st.run;
    if (!run || run.ended || !Array.isArray(run.pendingChoices) || !run.pendingChoices.includes(boonId)) {
      return { ok: false, error: "invalid_boon" };
    }
    const B = boonById(boonId);
    if (!B) return { ok: false, error: "unknown_boon" };
    run.boons.push(boonId);
    let note = B.name;
    if (boonId === "veteran_xp") {
      run.heroXp = Math.min(MAX_XP, (+run.heroXp || 0) + 100);
      note = "+100 Hero XP (now " + run.heroXp + " XP)";
    } else if (boonId === "free_relic") {
      const rk = pickRandomRelic(run.heroRelic, rng);
      run.heroRelic = rk;
      note = "Equipped " + ((RELIC_META[rk] && RELIC_META[rk].name) || rk);
    } else if (B.ally && ALLIES_DEF[B.ally]) {
      const A = ALLIES_DEF[B.ally];
      if (!run.allies.some(function (x) { return x.id === A.id; }) && run.allies.length < MAX_ALLIES) {
        run.allies.push({ id: A.id, type: A.type, nm: A.nm, hp: A.hp });
      }
      note = A.nm + " joined your warband";
    }
    run.pendingChoices = null;
    save(st, store);
    return { ok: true, boon: B, note: note, run: run };
  }

  function buySmithy(id, store) {
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false, error: "no_run" };
    const U = smithyById(id);
    if (!U) return { ok: false, error: "unknown" };
    const cur = (run.smithy && run.smithy[id]) || 0;
    if (cur >= U.costs.length) return { ok: false, error: "maxed" };
    const cost = U.costs[cur];
    if (run.gold < cost) return { ok: false, error: "gold" };
    run.gold -= cost;
    run.smithy[id] = cur + 1;
    save(st, store);
    return { ok: true, rank: cur + 1, cost: cost, run: run };
  }

  function orderMeal(id, store) {
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false, error: "no_run" };
    const M = mealById(id);
    if (!M) return { ok: false, error: "unknown" };
    if (run.meal === id) {
      run.gold += M.cost;
      run.meal = null;
      save(st, store);
      return { ok: true, refunded: true, run: run };
    }
    const prev = run.meal ? mealById(run.meal) : null;
    const prevCost = prev ? prev.cost : 0;
    if (run.gold + prevCost < M.cost) return { ok: false, error: "gold" };
    run.gold = run.gold + prevCost - M.cost;
    run.meal = id;
    save(st, store);
    return { ok: true, ordered: M, run: run };
  }


  function resolveTavernChoice(choiceId, store, rng) {
    if (!root.OnyxTavernTime) return { ok: false, error: "unavailable" };
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false, error: "no_run" };
    run.tt = root.OnyxTavernTime.ensureState(run.tt, rng);
    const res = root.OnyxTavernTime.resolveChoice(run.tt, choiceId, { gold: run.gold, heroCls: run.cls, rng: rng });
    if (!res.ok) return res;
    run.gold = Math.max(0, run.gold + res.goldDelta);
    if (res.heroXp > 0) {
      run.heroXp = Math.min(MAX_XP, (+run.heroXp || 0) + res.heroXp);
      if (run.tt.nextBattle) run.tt.nextBattle.heroXp = 0;
    }
    if (res.relic && !run.heroRelic) {
      run.heroRelic = res.relic;
      if (run.tt.nextBattle) run.tt.nextBattle.relic = null;
    }
    save(st, store);
    return Object.assign({ run: run }, res);
  }

  function buyTavernRound(store) {
    if (!root.OnyxTavernTime) return { ok: false, error: "unavailable" };
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false, error: "no_run" };
    run.tt = root.OnyxTavernTime.ensureState(run.tt);
    const res = root.OnyxTavernTime.buyRound(run.tt, run.gold);
    if (!res.ok) return res;
    run.gold = Math.max(0, run.gold + res.goldDelta);
    save(st, store);
    return Object.assign({ run: run }, res);
  }

  function chatTavernRegular(charId, store) {
    if (!root.OnyxTavernTime) return null;
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return null;
    run.tt = root.OnyxTavernTime.ensureState(run.tt);
    const chat = root.OnyxTavernTime.chatWith(run.tt, charId);
    save(st, store);
    return chat;
  }


  function openTavernArc(regId, store) {
    if (!root.OnyxTavernTime) return { ok: false };
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false };
    run.tt = root.OnyxTavernTime.ensureState(run.tt);
    const res = root.OnyxTavernTime.openArc(run.tt, regId);
    save(st, store);
    return res;
  }

  function closeTavernArc(store) {
    if (!root.OnyxTavernTime) return { ok: false };
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false };
    run.tt = root.OnyxTavernTime.ensureState(run.tt);
    root.OnyxTavernTime.closeArc(run.tt);
    save(st, store);
    return { ok: true };
  }

  function resolveTavernArc(regId, choiceId, store, rng) {
    if (!root.OnyxTavernTime) return { ok: false };
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return { ok: false };
    run.tt = root.OnyxTavernTime.ensureState(run.tt, rng);
    const res = root.OnyxTavernTime.resolveArcChoice(run.tt, regId, choiceId, { heroCls: run.cls, rng: rng });
    if (!res.ok) return res;
    run.gold = Math.max(0, run.gold + (res.goldDelta || 0));
    if (res.heroXp > 0) {
      run.heroXp = Math.min(MAX_XP, (+run.heroXp || 0) + res.heroXp);
      if (run.tt.nextBattle) run.tt.nextBattle.heroXp = 0;
    }
    save(st, store);
    return Object.assign({ run: run }, res);
  }

  function prepareLaunch(store, rng) {
    const st = load(store);
    const run = st.run;
    if (!run || run.ended) return null;
    if (!run.nextPreview) run.nextPreview = previewForRound(run.round, run.fac);
    const p = run.nextPreview;
    const launchMeal = run.meal || null;
    // Consume the ordered meal and Tavern Time one-shot nextBattle buffs on launch
    const ttMods = (root.OnyxTavernTime && run.tt) ? root.OnyxTavernTime.battleMods(run.tt, { consume: true, rng: rng }) : null;
    run.meal = null;
    save(st, store);
    return {
      round: run.round,
      fac: run.fac,
      cls: run.cls,
      elem: run.elem,
      enemyFac: p.enemyFac,
      diff: p.diff,
      grand: !!p.grand,
      modifier: p.modifier,
      isBoss: !!p.isBoss,
      heroXp: Math.max(0, Math.min(MAX_XP, +run.heroXp || 0)),
      heroRelic: run.heroRelic || null,
      allies: (run.allies || []).map(function (a) { return Object.assign({}, a); }),
      boons: (run.boons || []).slice(),
      smithy: Object.assign({ blade: 0, armor: 0, banner: 0 }, run.smithy || {}),
      meal: launchMeal,
      ttMods: ttMods,
      enemyGoldBonus: Math.max(0, (run.round - 1) * 15)
    };
  }

  function recordVictory(res, store, rng) {
    const st = load(store);
    const run = st.run;
    if (!run) return null;
    const prev = run.nextPreview || previewForRound(run.round, run.fac);
    const roundCleared = run.round;
    const baseGold = 60 + roundCleared * 15;
    const pipBonus = (run.tt && run.tt.loyalty && run.tt.loyalty.pip >= 2) ? 15 : 0;
    const goldEarned = (prev.isBoss ? baseGold * 2 : baseGold) + pipBonus;
    run.gold += goldEarned;
    if (res && typeof res.heroXp === "number") {
      run.heroXp = Math.max(+run.heroXp || 0, Math.min(MAX_XP, Math.floor(res.heroXp)));
    }
    if (res && res.heroRelic !== undefined) {
      run.heroRelic = res.heroRelic || null;
    }
    run.round = roundCleared + 1;
    run.nextPreview = previewForRound(run.round, run.fac);
    run.pendingChoices = rollBoons(run, rng);
    if (root.OnyxTavernTime) {
      run.tt = root.OnyxTavernTime.ensureState(run.tt, rng);
      root.OnyxTavernTime.onBattleComplete(run.tt, rng);
    }

    const prevBest = +st.best.round || 0;
    const newBest = roundCleared > prevBest;
    st.best.totalWins = (+st.best.totalWins || 0) + 1;
    if (newBest) {
      st.best.round = roundCleared;
      st.best.faction = run.fac;
      st.best.heroCls = run.cls;
    }
    const prevFacBest = +st.best.byFac[run.fac] || 0;
    if (roundCleared > prevFacBest) st.best.byFac[run.fac] = roundCleared;

    save(st, store);
    return {
      roundCleared: roundCleared,
      nextRound: run.round,
      goldEarned: goldEarned,
      isBoss: !!prev.isBoss,
      newBest: newBest,
      heroXp: run.heroXp,
      heroRelic: run.heroRelic,
      pendingChoices: run.pendingChoices.slice()
    };
  }

  function recordDefeat(res, store) {
    const st = load(store);
    const run = st.run;
    if (!run) return null;
    const prev = run.nextPreview || previewForRound(run.round, run.fac);
    const wonRounds = Math.max(0, run.round - 1);
    const prevBest = +st.best.round || 0;
    const newBest = wonRounds > prevBest;
    if (newBest) {
      st.best.round = wonRounds;
      st.best.faction = run.fac;
      st.best.heroCls = run.cls;
    }
    if (wonRounds > (+st.best.byFac[run.fac] || 0)) st.best.byFac[run.fac] = wonRounds;
    run.ended = {
      roundReached: run.round,
      wonRounds: wonRounds,
      newBest: newBest,
      enemyFac: prev.enemyFac,
      boonsCount: (run.boons || []).length,
      alliesCount: (run.allies || []).length,
      turns: res && res.turns ? res.turns : 0,
      kills: res && res.kills ? res.kills : 0
    };
    save(st, store);
    return run.ended;
  }

  // ---- UI state for the #endless screen ----
  let setupFac = "humans";
  let setupCls = "warrior";
  let setupElem = "fire";
  let activeTab = "tavern";
  let confirmAbandon = false;
  let lastCtx = null;

  function render(ctx) {
    if (ctx) lastCtx = ctx;
    const c = lastCtx;
    if (!c || typeof document === "undefined") return;
    const el = document.getElementById("endless-root");
    if (!el) return;

    const FAC = c.FAC || {};
    const HCL = c.HCL || {};
    const DIFF = c.DIFF || {};
    const FACS = c.FACS || FACS_DEFAULT;
    const HCLS = c.HCLS || HCLS_DEFAULT;
    const MAGE_ELEMS = c.MAGE_ELEMS || Object.keys(ELEM_LABELS);
    const st = load();
    const run = st.run;

    if (!FACS.includes(setupFac)) setupFac = (c.myFac && c.myFac()) || "humans";
    if (!HCLS.includes(setupCls)) setupCls = (c.myCls && c.myCls()) || "warrior";
    if (!ELEM_LABELS[setupElem]) setupElem = (c.myHeroElem && c.myHeroElem()) || "fire";

    const facName = function (k) { return (FAC[k] && FAC[k].name) || k; };
    const clsName = function (k) { return (HCL[k] && HCL[k].name) || k; };
    const diffName = function (k) { return (DIFF[k] && DIFF[k].name) || k; };
    const bestTxt = st.best.round > 0
      ? ("Best: " + st.best.round + (st.best.round === 1 ? " Win" : " Wins") + (st.best.faction ? " (" + facName(st.best.faction) + ")" : ""))
      : "No streak yet";

    let html = "";

    // --- 1. RUN OVER SUMMARY ---
    if (run && run.ended) {
      const e = run.ended;
      const hlv = heroLevel(run.heroXp);
      const relicObj = run.heroRelic && RELIC_META[run.heroRelic] ? RELIC_META[run.heroRelic] : null;
      html =
        '<div class="end-wrap">' +
        '<div class="end-head"><div><span class="end-kicker">O&#39;Neill&#39;s Tavern · Endless Run</span><h2>Run Over · Round ' + e.roundReached + '</h2></div>' +
        '<button type="button" class="btn ghost end-sm" data-go="title">Title</button></div>' +
        '<div class="end-over">' +
        (e.newBest ? '<div class="end-best-tag">★ New All-Time Best Streak!</div>' : '') +
        '<p class="end-over-lead">Your <b>' + esc(facName(run.fac)) + '</b> warband fell to <b>' + esc(facName(e.enemyFac)) + '</b> on Round <b>' + e.roundReached + '</b> after clearing <b>' + e.wonRounds + '</b> ' + (e.wonRounds === 1 ? "round" : "rounds") + '.</p>' +
        '<div class="end-stat-grid">' +
          '<div class="end-stat"><small>Rounds Cleared</small><b>' + e.wonRounds + '</b></div>' +
          '<div class="end-stat"><small>All-Time Best</small><b>' + st.best.round + ' Wins</b></div>' +
          '<div class="end-stat"><small>Hero Level</small><b>Lv. ' + hlv.lv + '</b></div>' +
          '<div class="end-stat"><small>Boons &amp; Allies</small><b>' + e.boonsCount + ' · ' + e.alliesCount + '</b></div>' +
        '</div>' +
        (relicObj ? '<p class="end-over-relic">Carried Relic: <b>◆ ' + esc(relicObj.name) + '</b> (' + esc(relicObj.desc) + ')</p>' : '') +
        '<div class="end-over-acts">' +
          '<button type="button" class="btn gold" data-end="newsetup">▶ Start New Run</button>' +
          '<button type="button" class="btn ghost" data-go="title">Back to Title</button>' +
        '</div></div></div>';
    }
    // --- 2. NEW RUN SETUP ---
    else if (!run) {
      const facBtns = FACS.map(function (f) {
        const fb = +st.best.byFac[f] || 0;
        return '<button type="button" class="end-pick' + (f === setupFac ? " on" : "") + '" data-end="fac:' + f + '"><b>' + esc(facName(f)) + '</b>' + (fb ? '<small>Best: ' + fb + '</small>' : '<small>' + esc((FAC[f] && FAC[f].tag) || "") + '</small>') + '</button>';
      }).join("");

      const clsBtns = HCLS.map(function (k) {
        return '<button type="button" class="end-pick' + (k === setupCls ? " on" : "") + '" data-end="cls:' + k + '"><b>' + esc(clsName(k)) + '</b><small>' + esc((HCL[k] && HCL[k].tag) || "") + '</small></button>';
      }).join("");

      let elemHtml = "";
      if (setupCls === "mage") {
        elemHtml = '<p class="end-lbl">Mage Element</p><div class="end-elem-row">' +
          MAGE_ELEMS.map(function (em) {
            return '<button type="button" class="end-chip' + (em === setupElem ? " on" : "") + '" data-end="elem:' + em + '">' + esc(ELEM_LABELS[em] || em) + '</button>';
          }).join("") + '</div>';
      }

      html =
        '<div class="end-wrap">' +
        '<div class="end-head"><div class="ot-head-flex"><img class="ot-portrait ot-portrait-lg" src="img/portraits/' + esc(setupFac) + '.webp?v=u82" alt="' + esc(facName(setupFac)) + ' Hero" loading="lazy" onerror="this.style.display=\'none\'"><div><span class="end-kicker">O&#39;Neill&#39;s Tavern · Roguelike Streak</span><h2>Endless Tavern Run</h2></div></div>' +
        '<div class="end-head-acts"><button type="button" class="btn ghost end-sm" data-go="story">Campaign</button><button type="button" class="btn ghost end-sm" data-go="title">Title</button></div></div>' +
        '<p class="end-lead">Push an escalating streak of tavern skirmishes. Keep your Hero XP, held Relic, recruited allies, Boons, and Smithy forged steel between rounds — face a <b>★ Boss Round</b> on Grand Realm every 3rd round!</p>' +
        '<div class="end-best-bar"><span>⚜ <b>' + esc(bestTxt) + '</b></span><span>Total Endless Wins: <b>' + (+st.best.totalWins || 0) + '</b></span></div>' +
        '<p class="end-lbl">1. Choose Your Faction (All 8 Factions)</p>' +
        '<div class="end-pick-grid">' + facBtns + '</div>' +
        '<p class="end-lbl">2. Choose Your Hero Class</p>' +
        '<div class="end-pick-grid">' + clsBtns + '</div>' +
        elemHtml +
        '<div class="end-cta-bar"><button type="button" class="btn gold end-cta" data-end="begin">▶ Begin Endless Run (Round 1)</button></div>' +
        '</div>';
    }
    // --- 3. ACTIVE RUN INTERMISSION ---
    else {
      const prev = run.nextPreview || previewForRound(run.round, run.fac);
      const mod = MODIFIERS[prev.modifier] || MODIFIERS.standard;
      const hlv = heroLevel(run.heroXp);
      const activeMeal = run.meal ? mealById(run.meal) : null;
      const relicObj = run.heroRelic && RELIC_META[run.heroRelic] ? RELIC_META[run.heroRelic] : null;
      const needBoon = Array.isArray(run.pendingChoices) && run.pendingChoices.length > 0;

      // Pending Boon Picker
      let boonHtml = "";
      if (needBoon) {
        const cards = run.pendingChoices.map(function (bid) {
          const B = boonById(bid);
          if (!B) return "";
          return '<button type="button" class="end-boon" data-end="boon:' + B.id + '">' +
            '<span class="end-boon-ic">' + B.icon + '</span>' +
            '<b>' + esc(B.name) + '</b>' +
            '<small>' + esc(B.desc) + '</small>' +
            '<span class="end-boon-pick">Choose Boon</span></button>';
        }).join("");
        boonHtml = '<div class="end-boon-box"><div class="end-boon-head"><h3>★ Victory Spoils — Pick 1 of 3 Run Boons</h3><p>Claim a permanent boon before marching into Round ' + run.round + '.</p></div><div class="end-boons">' + cards + '</div></div>';
      }

      // Tabs: Tavern Time, Hearth, Smithy, Warband
      const tt = root.OnyxTavernTime ? root.OnyxTavernTime.ensureState(run.tt) : null;
      const ttMt = (root.OnyxTavernTime && tt) ? root.OnyxTavernTime.moraleTier(tt.morale) : null;
      const ttHasEvent = !!(tt && !tt.eventResolved);
      let tabBody = "";
      if (activeTab === "tavern" && root.OnyxTavernTime && tt) {
        tabBody = root.OnyxTavernTime.renderPanel({ tt: tt, gold: run.gold, heroCls: run.cls });
      } else if (activeTab === "hearth") {
        tabBody = '<div class="end-card-grid">' + MEALS.map(function (m) {
          const on = run.meal === m.id;
          const prevCost = activeMeal ? activeMeal.cost : 0;
          const afford = on || (run.gold + prevCost >= m.cost);
          return '<div class="end-card' + (on ? " on" : "") + '">' +
            '<div class="end-card-top"><span>' + m.icon + ' <b>' + esc(m.name) + '</b></span><span class="end-price">◈ ' + m.cost + 'g</span></div>' +
            '<p>' + esc(m.desc) + '</p>' +
            '<button type="button" class="btn ' + (on ? "ghost" : "gold") + ' end-sm" data-end="meal:' + m.id + '"' + (afford ? "" : " disabled") + '>' + (on ? "✓ Ordered (Refund)" : (activeMeal ? "Swap Meal" : "Order Meal")) + '</button>' +
            '</div>';
        }).join("") + '</div>';
      } else if (activeTab === "smithy") {
        tabBody = '<div class="end-card-grid">' + SMITHY.map(function (u) {
          const rk = (run.smithy && run.smithy[u.id]) || 0;
          const maxed = rk >= u.costs.length;
          const cost = maxed ? 0 : u.costs[rk];
          const afford = !maxed && run.gold >= cost;
          return '<div class="end-card' + (rk > 0 ? " on" : "") + '">' +
            '<div class="end-card-top"><span>' + u.icon + ' <b>' + esc(u.name) + '</b></span><span class="end-rank">Rank ' + rk + '/' + u.costs.length + '</span></div>' +
            '<p>' + esc(u.desc) + '</p>' +
            (maxed
              ? '<span class="end-maxed">✓ Max Forged</span>'
              : '<button type="button" class="btn gold end-sm" data-end="smithy:' + u.id + '"' + (afford ? "" : " disabled") + '>Forge · ◈ ' + cost + 'g</button>') +
            '</div>';
        }).join("") + '</div>';
      } else {
        // Warband
        const allyHtml = run.allies.length
          ? run.allies.map(function (a) { return '<span class="end-tag ally">★ ' + esc(a.nm) + ' (0 sup)</span>'; }).join("")
          : '<span class="end-muted">No recruited allies yet — look for Wren, Dwarf Axeman, or Sellsword Captain in Run Boons!</span>';
        const boonCounts = {};
        (run.boons || []).forEach(function (id) { boonCounts[id] = (boonCounts[id] || 0) + 1; });
        const boonList = Object.keys(boonCounts).length
          ? Object.keys(boonCounts).map(function (id) {
              const B = boonById(id);
              return '<span class="end-tag">' + (B ? B.icon + " " + esc(B.name) : esc(id)) + (boonCounts[id] > 1 ? " ×" + boonCounts[id] : "") + '</span>';
            }).join("")
          : '<span class="end-muted">Win Round 1 to draft your first Run Boon.</span>';
        tabBody =
          '<div class="end-warband">' +
          '<div class="end-wb-row"><b>Hero:</b> ' + esc(clsName(run.cls)) + (run.cls === "mage" ? " (" + esc(ELEM_LABELS[run.elem] || run.elem) + ")" : "") + ' · Lv. ' + hlv.lv + ' (' + hlv.xp + '/' + hlv.nextCap + ' XP)</div>' +
          '<div class="end-wb-row"><b>Carried Relic:</b> ' + (relicObj ? ('◆ <b>' + esc(relicObj.name) + '</b> — ' + esc(relicObj.desc)) : '<span class="end-muted">None held (loot a Relic Guardian or visit a Peddler in battle to carry one forward!)</span>') + '</div>' +
          '<div class="end-wb-row"><b>Recruited Allies (' + run.allies.length + '/' + MAX_ALLIES + '):</b><div class="end-tags">' + allyHtml + '</div></div>' +
          '<div class="end-wb-row"><b>Run Boons (' + (run.boons || []).length + '):</b><div class="end-tags">' + boonList + '</div></div>' +
          '</div>';
      }

      const abandonHtml = confirmAbandon
        ? '<button type="button" class="btn gold end-sm" data-end="abandon-yes">Confirm Abandon</button><button type="button" class="btn ghost end-sm" data-end="abandon-no">Cancel</button>'
        : '<button type="button" class="btn ghost end-sm" data-end="abandon">Abandon Run</button>';

      html =
        '<div class="end-wrap">' +
        '<div class="end-head"><div class="ot-head-flex"><img class="ot-portrait ot-portrait-lg" src="img/portraits/' + esc(run.fac) + '.webp?v=u82" alt="' + esc(facName(run.fac)) + ' Hero" loading="lazy" onerror="this.style.display=\'none\'"><div><span class="end-kicker">Endless Tavern Run · ' + esc(facName(run.fac)) + '</span><h2>Round ' + run.round + (prev.isBoss ? " · ★ Boss Round" : "") + '</h2></div></div>' +
        '<div class="end-head-acts">' + abandonHtml + '<button type="button" class="btn ghost end-sm" data-go="title">Title</button></div></div>' +
        '<div class="end-pills">' +
          '<div class="end-pill gold"><span>◈</span><b>' + run.gold + 'g</b><small>Run Gold</small></div>' +
          '<div class="end-pill"><span>♛</span><b>Lv. ' + hlv.lv + '</b><small>' + hlv.xp + ' XP</small></div>' +
          '<div class="end-pill"><span>◆</span><b>' + (relicObj ? esc(relicObj.name) : "No Relic") + '</b><small>Carried</small></div>' +
          '<div class="end-pill"><span>⚜</span><b>' + st.best.round + ' Wins</b><small>Best Streak</small></div>' +
        '</div>' +
        '<div class="end-contract' + (prev.isBoss ? " boss" : "") + '">' +
          '<div class="end-con-top"><span class="end-mod-badge' + (prev.isBoss ? " boss" : "") + '">' + esc(mod.badge) + '</span><span class="end-map-badge">' + (prev.grand ? "Grand Realm 19×23" : "Classic Board") + ' · ' + esc(diffName(prev.diff)) + '</span></div>' +
          '<h3>Round ' + run.round + ': vs ' + esc(facName(prev.enemyFac)) + '</h3>' +
          '<p>' + esc(mod.desc) + '</p>' +
        '</div>' +
        boonHtml +
        '<div class="end-tabs" role="tablist">' +
          '<button type="button" class="end-tab' + (activeTab === "tavern" ? " on" : "") + (ttHasEvent ? " tt-alert" : "") + '" data-end="tab:tavern">🍺 Tavern Time' + (ttHasEvent ? " (Event!)" : (ttMt ? " (" + ttMt.val + "%)" : "")) + '</button>' +
          '<button type="button" class="end-tab' + (activeTab === "hearth" ? " on" : "") + '" data-end="tab:hearth">♨ Hearth' + (activeMeal ? " (Ready)" : "") + '</button>' +
          '<button type="button" class="end-tab' + (activeTab === "smithy" ? " on" : "") + '" data-end="tab:smithy">⚒ Smithy (' + ((run.smithy.blade || 0) + (run.smithy.armor || 0) + (run.smithy.banner || 0)) + '/9)</button>' +
          '<button type="button" class="end-tab' + (activeTab === "warband" ? " on" : "") + '" data-end="tab:warband">♛ Warband (' + (run.boons || []).length + ')</button>' +
        '</div>' +
        '<div class="end-tab-body">' + tabBody + '</div>' +
        '<div class="end-cta-bar">' +
          '<button type="button" class="btn gold end-cta" data-end="launch"' + (needBoon ? " disabled" : "") + '>' +
            (needBoon ? "Choose 1 of 3 Run Boons above first" : ("▶ Start Round " + run.round + (prev.isBoss ? " (★ Boss)" : ""))) +
          '</button>' +
        '</div>' +
        '</div>';
    }

    el.innerHTML = html;
    el.onclick = function (ev) {
      const ttBtn = ev.target.closest("[data-tt]");
      if (ttBtn) {
        const tact = ttBtn.getAttribute("data-tt");
        if (tact === "open") { activeTab = "tavern"; render(); return; }
        if (tact === "round") {
          const r = buyTavernRound();
          if (r.ok && c.playSfx) c.playSfx("coin");
          render();
          return;
        }
        if (tact.startsWith("chat:")) {
          chatTavernRegular(tact.slice(5));
          if (c.playSfx) c.playSfx("click");
          render();
          return;
        }
        if (tact.startsWith("choice:")) {
          const r = resolveTavernChoice(tact.slice(7));
          if (r.ok && c.playSfx) c.playSfx(r.outcome && r.outcome.tier === "setback" ? "click" : "level");
          render();
          return;
        }
        if (tact.startsWith("arc-open:")) {
          openTavernArc(tact.slice(9));
          if (c.playSfx) c.playSfx("click");
          render();
          return;
        }
        if (tact === "arc-close") {
          closeTavernArc();
          render();
          return;
        }
        if (tact.startsWith("arc-choice:")) {
          const pts = tact.slice(11).split(":");
          const r = resolveTavernArc(pts[0], pts[1]);
          if (r.ok && c.playSfx) c.playSfx(r.heirloom ? "win" : "level");
          render();
          return;
        }
      }
      const btn = ev.target.closest("[data-end]");
      if (!btn) return;
      const act = btn.getAttribute("data-end");
      if (c.playSfx) c.playSfx("click");
      if (act.startsWith("fac:")) { setupFac = act.slice(4); render(); return; }
      if (act.startsWith("cls:")) { setupCls = act.slice(4); render(); return; }
      if (act.startsWith("elem:")) { setupElem = act.slice(5); render(); return; }
      if (act === "begin") {
        confirmAbandon = false;
        startNewRun(setupFac, setupCls, setupElem);
        if (c.onLaunch) c.onLaunch();
        return;
      }
      if (act === "launch") {
        confirmAbandon = false;
        if (c.onLaunch) c.onLaunch();
        return;
      }
      if (act === "newsetup") {
        abandonRun();
        confirmAbandon = false;
        render();
        return;
      }
      if (act === "abandon") { confirmAbandon = true; render(); return; }
      if (act === "abandon-no") { confirmAbandon = false; render(); return; }
      if (act === "abandon-yes") { abandonRun(); confirmAbandon = false; render(); return; }
      if (act.startsWith("tab:")) { activeTab = act.slice(4); render(); return; }
      if (act.startsWith("boon:")) {
        const r = pickBoon(act.slice(5));
        if (r.ok && c.playSfx) c.playSfx("level");
        render();
        return;
      }
      if (act.startsWith("meal:")) {
        const r = orderMeal(act.slice(5));
        if (r.ok && c.playSfx) c.playSfx("coin");
        render();
        return;
      }
      if (act.startsWith("smithy:")) {
        const r = buySmithy(act.slice(7));
        if (r.ok && c.playSfx) c.playSfx("build");
        render();
        return;
      }
    };
  }

  root.OnyxEndless = {
    KEY: KEY, BOONS: BOONS, MEALS: MEALS, SMITHY: SMITHY, MODIFIERS: MODIFIERS, ALLIES_DEF: ALLIES_DEF, RELIC_POOL: RELIC_POOL,
    load: load, save: save, heroLevel: heroLevel, previewForRound: previewForRound,
    startNewRun: startNewRun, abandonRun: abandonRun, pickBoon: pickBoon,
    buySmithy: buySmithy, orderMeal: orderMeal, resolveTavernChoice: resolveTavernChoice, buyTavernRound: buyTavernRound, chatTavernRegular: chatTavernRegular, prepareLaunch: prepareLaunch,
    recordVictory: recordVictory, recordDefeat: recordDefeat, render: render
  };
})(typeof window !== "undefined" ? window : globalThis);
