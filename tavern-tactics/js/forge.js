/* OT² 7.2 (u69) — O'Neill's Arcade Forge: StarCraft II-Style Custom Map, Scenario & Trigger Builder.
 * Palette: strictly emerald green, antique gold, ivory, slate/charcoal, teal/mint, lilac for foes (0% red).
 * Zero shadowBlur. Touch-first 390x844 mobile-safe canvas painter + When->Then trigger studio + Share Codes. */
(function (root) {
  "use strict";

  const SAVE_KEY = "onyx-custom-maps-v1";
  const CODE_PREFIX = "OT2F1:";
  const SQ3 = Math.sqrt(3);

  const VALID_TER = new Set([".", "f", "h", "x", "d", "m", "r", "g", "G", "p", "w"]);
  const VALID_OV = new Set(["tav", "beacon", "shrine", "road"]);
  const VALID_FACS = ["pick", "humans", "elves", "orcs", "undead", "dwarves", "lizardfolk", "dragonborn", "goblins"];
  const FAC_LABELS = {
    pick: "Player Picks", humans: "Humans", elves: "Elves", orcs: "Orcs", undead: "Undead",
    dwarves: "Dwarves", lizardfolk: "Lizardfolk", dragonborn: "Dragonborn", goblins: "Goblins"
  };
  const VALID_DIFFS = ["apprentice", "adventurer", "legend"];
  const VALID_WINS = ["conquest", "survival", "bosshunt", "relicrush", "koth"];
  const VALID_WEATHERS = ["dynamic", "clear", "mist", "storm", "moonlit"];
  const WEATHER_LABELS = { dynamic: "Dynamic (shifts every 4 turns)", clear: "Clear Skies", mist: "Tavern Mist", storm: "Emerald Storm", moonlit: "Moonlit Siege" };
  const WIN_META = {
    conquest:  { name: "Standard Conquest", desc: "Defeat the enemy Keep or Hero.", hasTarget: false },
    survival:  { name: "Hold the Tavern",   desc: "Survive N turns against scripted waves.", hasTarget: true, targetLabel: "Turns to Survive", min: 3, max: 30, def: 8 },
    bosshunt:  { name: "Boss Hunt",         desc: "Slay the marked Boss / Troll King to win immediately.", hasTarget: false },
    relicrush: { name: "Relic Rush",        desc: "Claim N Relics on the battlefield to win.", hasTarget: true, targetLabel: "Relics to Claim", min: 1, max: 10, def: 3 },
    koth:      { name: "King of the Hill",  desc: "Hold an Objective Beacon for N turns to win.", hasTarget: true, targetLabel: "Turns to Hold Beacon", min: 1, max: 15, def: 4 }
  };
  const VALID_MUTS = ["gold_rush", "relic_hunt", "fogless", "iron_heroes", "swift_march"];
  const MUT_LABELS = {
    gold_rush: "Gold Rush (+40g)", relic_hunt: "Relic Hunt (+2 Guardians)",
    fogless: "Fogless Blitz", iron_heroes: "Ironclad Heroes (+8 HP)", swift_march: "Swift March (+1 Move T1)"
  };
  const VALID_RELICS = ["sunblade", "hawkeye", "aegis", "haste", "trollblood", "lantern"];
  const RELIC_LABELS = {
    sunblade: "Sunforged Blade", hawkeye: "Hawk-Eye Scope", aegis: "Aegis Charm",
    haste: "Haste Draught", trollblood: "Trollblood Vial", lantern: "Wayfarer Lantern"
  };
  const VALID_UNITS = [
    "hero", "heart", "shield", "bow", "polearm", "rider", "mage", "cook", "forager",
    "brute", "flyer", "siege", "tower", "wall", "troll", "trollking", "wight", "wolf", "skel",
    "peddler", "guardian", "alchemist", "sage"
  ];
  const UNIT_LABELS = {
    hero: "Hero", heart: "Tavern / Keep", shield: "Shieldhand", bow: "Archer", polearm: "Polearm",
    rider: "Rider", mage: "Mage", cook: "Healer", forager: "Forager", brute: "Brute", flyer: "Flyer",
    siege: "Siege", tower: "Watchtower", wall: "Wall", troll: "Moss Troll", trollking: "Troll King (Boss)",
    wight: "Wight", wolf: "Dire Wolf", skel: "Skeleton",
    peddler: "Wandering Peddler", guardian: "Relic Guardian", alchemist: "Hedge Alchemist", sage: "Wayfarer Sage"
  };
  const NPC_ONLY = new Set(["peddler", "guardian", "alchemist", "sage"]);

  const TER_BRUSHES = [
    { id: "t:.",       label: "Plains",   col: "#1e4d38", ch: "." },
    { id: "t:f",       label: "Forest",   col: "#123828", ch: "f" },
    { id: "t:h",       label: "Hills",    col: "#3d5e45", ch: "h" },
    { id: "t:x",       label: "Crag",     col: "#364440", ch: "x" },
    { id: "t:d",       label: "Ford",     col: "#2d6d6c", ch: "d" },
    { id: "t:m",       label: "Mire",     col: "#244740", ch: "m" },
    { id: "ov:road",   label: "Road",     col: "#7b6c4a", ch: "R" },
    { id: "ov:tav",    label: "Tavern",   col: "#c89f4e", ch: "T" },
    { id: "t:g",       label: "Mine",     col: "#b68e3e", ch: "g" },
    { id: "u:heart",   label: "Keep",     col: "#d9b566", ch: "K" },
    { id: "ov:shrine", label: "Shrine",   col: "#57b59a", ch: "S" },
    { id: "ov:beacon", label: "Beacon",   col: "#f0d48e", ch: "B" },
    { id: "t:w",       label: "Water",    col: "#143d4c", ch: "w" }
  ];

  const UNIT_BRUSHES = [
    "hero", "heart", "shield", "bow", "polearm", "rider", "mage", "brute", "flyer", "siege",
    "troll", "trollking", "wight", "wolf", "skel", "peddler", "guardian", "alchemist", "sage"
  ];

  const TER_COLORS = {
    ".": "#1e4c37", f: "#123425", h: "#3c5d44", x: "#33413d", d: "#2e6d6c",
    m: "#22463f", r: "#4d594c", g: "#8e7232", G: "#b9923e", p: "#47693f", w: "#133a49"
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v | 0)); }
  function uid(pfx) { return (pfx || "id") + "-" + Math.random().toString(36).slice(2, 8); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function makeBlankTiles(cols, rows, fill) {
    return (fill || ".").repeat(cols * rows);
  }

  function makeBlankScenario(cols, rows) {
    cols = cols === 19 ? 19 : 15;
    rows = cols === 19 ? 23 : 17;
    const midC = Math.floor(cols / 2);
    return sanitizeScenario({
      v: 1,
      id: uid("map"),
      name: "Untitled Tavern Map",
      author: "Builder",
      desc: "A custom battlefield forged in O'Neill's Arcade Forge.",
      cols, rows,
      tiles: makeBlankTiles(cols, rows, "."),
      overlays: [{ c: midC, r: Math.floor(rows / 2), kind: "tav" }],
      units: [
        { c: midC, r: rows - 2, side: "p", type: "heart" },
        { c: midC, r: rows - 3, side: "p", type: "hero" },
        { c: midC - 1, r: rows - 3, side: "p", type: "shield" },
        { c: midC + 1, r: rows - 3, side: "p", type: "bow" },
        { c: midC, r: 1, side: "e", type: "heart" },
        { c: midC, r: 2, side: "e", type: "hero" },
        { c: midC - 1, r: 2, side: "e", type: "shield" },
        { c: midC + 1, r: 2, side: "e", type: "bow" }
      ],
      relics: [],
      rules: {
        pFac: "pick", eFac: "orcs", diff: "adventurer", winMode: "conquest", winTarget: 8,
        gold: 80, prov: 25, turnLimit: 0, fog: true, lighting: "cycle", muts: []
      },
      triggers: []
    });
  }

  function sanitizeTrigger(tr, cols, rows, idx) {
    const t = tr && typeof tr === "object" ? tr : {};
    const w = t.when && typeof t.when === "object" ? t.when : {};
    const th = t.then && typeof t.then === "object" ? t.then : {};
    const wType = ["turn", "hex_enter", "unit_die", "relic_claim"].includes(w.type) ? w.type : "turn";
    const when = { type: wType };
    if (wType === "turn") when.turn = clamp(w.turn || 3, 1, 50);
    if (wType === "hex_enter") { when.c = clamp(w.c || 0, 0, cols - 1); when.r = clamp(w.r || 0, 0, rows - 1); }

    const thType = ["spawn", "banner", "gold", "relic", "fog", "weather", "victory", "defeat"].includes(th.type) ? th.type : "banner";
    const then = { type: thType };
    if (thType === "spawn") {
      then.side = ["p", "e", "n"].includes(th.side) ? th.side : "e";
      then.unitType = VALID_UNITS.includes(th.unitType) ? th.unitType : "shield";
      then.count = clamp(th.count || 2, 1, 4);
      then.c = clamp(th.c != null ? th.c : Math.floor(cols / 2), 0, cols - 1);
      then.r = clamp(th.r != null ? th.r : Math.floor(rows / 2), 0, rows - 1);
    } else if (thType === "banner" || thType === "victory" || thType === "defeat") {
      then.text = String(th.text || (thType === "victory" ? "Scenario objective achieved!" : thType === "defeat" ? "The tavern has fallen!" : "A new threat stirs on the board!")).slice(0, 140);
    } else if (thType === "gold") {
      then.amount = clamp(th.amount || 40, 5, 500);
    } else if (thType === "relic") {
      then.relic = VALID_RELICS.includes(th.relic) ? th.relic : "sunblade";
      then.c = clamp(th.c != null ? th.c : Math.floor(cols / 2), 0, cols - 1);
      then.r = clamp(th.r != null ? th.r : Math.floor(rows / 2), 0, rows - 1);
    } else if (thType === "fog") {
      then.mode = ["off", "on", "day", "night"].includes(th.mode) ? th.mode : "off";
    } else if (thType === "weather") {
      then.weather = ["clear", "mist", "storm", "moonlit"].includes(th.weather) ? th.weather : "storm";
    }

    return {
      id: String(t.id || ("tr-" + (idx + 1))).slice(0, 24),
      name: String(t.name || ("Trigger " + (idx + 1))).slice(0, 48),
      enabled: t.enabled !== false,
      once: t.once !== false,
      when,
      then
    };
  }

  function sanitizeScenario(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const cols = s.cols === 19 ? 19 : 15;
    const rows = cols === 19 ? 23 : 17;
    const n = cols * rows;
    let tiles = typeof s.tiles === "string" ? s.tiles : "";
    let clean = "";
    for (let i = 0; i < n; i++) {
      const ch = tiles[i];
      clean += VALID_TER.has(ch) ? ch : ".";
    }
    const ovMap = new Map();
    if (Array.isArray(s.overlays)) {
      for (const o of s.overlays) {
        if (!o || !VALID_OV.has(o.kind)) continue;
        const c = clamp(o.c, 0, cols - 1), r = clamp(o.r, 0, rows - 1);
        ovMap.set(c + "," + r, { c, r, kind: o.kind });
      }
    }
    const uMap = new Map();
    if (Array.isArray(s.units)) {
      for (const u of s.units) {
        if (!u || !VALID_UNITS.includes(u.type)) continue;
        const c = clamp(u.c, 0, cols - 1), r = clamp(u.r, 0, rows - 1);
        const side = NPC_ONLY.has(u.type) ? "n" : (["p", "e", "n"].includes(u.side) ? u.side : "p");
        const entry = { c, r, side, type: u.type };
        if (u.boss || u.type === "trollking") entry.boss = true;
        uMap.set(c + "," + r, entry);
      }
    }
    const rMap = new Map();
    if (Array.isArray(s.relics)) {
      for (const rl of s.relics) {
        if (!rl || !VALID_RELICS.includes(rl.relic)) continue;
        const c = clamp(rl.c, 0, cols - 1), r = clamp(rl.r, 0, rows - 1);
        rMap.set(c + "," + r, { c, r, relic: rl.relic });
      }
    }
    const rr = s.rules && typeof s.rules === "object" ? s.rules : {};
    const winMode = VALID_WINS.includes(rr.winMode) ? rr.winMode : "conquest";
    const wm = WIN_META[winMode];
    const rules = {
      pFac: VALID_FACS.includes(rr.pFac) ? rr.pFac : "pick",
      eFac: VALID_FACS.includes(rr.eFac) ? rr.eFac : "orcs",
      diff: VALID_DIFFS.includes(rr.diff) ? rr.diff : "adventurer",
      winMode,
      winTarget: wm.hasTarget ? clamp(rr.winTarget != null ? rr.winTarget : wm.def, wm.min, wm.max) : (rr.winTarget || 8),
      gold: clamp(rr.gold != null ? rr.gold : 80, 0, 500),
      prov: clamp(rr.prov != null ? rr.prov : 25, 0, 500),
      turnLimit: rr.turnLimit ? clamp(rr.turnLimit, 5, 50) : 0,
      fog: rr.fog !== false,
      lighting: ["cycle", "day", "night"].includes(rr.lighting) ? rr.lighting : "cycle",
      weather: VALID_WEATHERS.includes(rr.weather) ? rr.weather : "clear",
      muts: Array.isArray(rr.muts) ? [...new Set(rr.muts.filter((m) => VALID_MUTS.includes(m)))] : []
    };
    const triggers = Array.isArray(s.triggers) ? s.triggers.slice(0, 24).map((tr, i) => sanitizeTrigger(tr, cols, rows, i)) : [];
    return {
      v: 1,
      id: String(s.id || uid("map")).slice(0, 40),
      name: String(s.name || "Untitled Scenario").trim().slice(0, 48) || "Untitled Scenario",
      author: String(s.author || "Tavern Architect").trim().slice(0, 32) || "Tavern Architect",
      desc: String(s.desc || "").trim().slice(0, 180),
      cols, rows,
      tiles: clean,
      overlays: Array.from(ovMap.values()),
      units: Array.from(uMap.values()),
      relics: Array.from(rMap.values()),
      rules,
      triggers
    };
  }

  // ---- Share Code (base64url UTF-8 JSON with OT2F1: prefix) ----
  function utf8ToB64Url(str) {
    if (typeof TextEncoder !== "undefined") {
      const bytes = new TextEncoder().encode(str);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64UrlToUtf8(b64) {
    const pad = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
    const bin = atob(pad);
    if (typeof TextDecoder !== "undefined") {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }

  function encodeCode(scenario) {
    const sc = sanitizeScenario(scenario);
    return CODE_PREFIX + utf8ToB64Url(JSON.stringify(sc));
  }

  function decodeCode(code) {
    if (typeof code !== "string") return { ok: false, error: "Code must be text." };
    const trimmed = code.trim();
    if (!trimmed.startsWith(CODE_PREFIX)) return { ok: false, error: "Share code must start with OT2F1:" };
    try {
      const json = b64UrlToUtf8(trimmed.slice(CODE_PREFIX.length));
      const parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== "object" || parsed.v !== 1 || typeof parsed.tiles !== "string") {
        return { ok: false, error: "Invalid scenario payload." };
      }
      return { ok: true, scenario: sanitizeScenario(parsed) };
    } catch (e) {
      return { ok: false, error: "Could not decode share code. Check that the whole code was copied." };
    }
  }

  // ---- Local Save Store ----
  function listSaved() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map(sanitizeScenario) : [];
    } catch (e) { return []; }
  }
  function writeSaved(arr) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
  }
  function saveScenario(sc) {
    const clean = sanitizeScenario(sc);
    const arr = listSaved();
    const i = arr.findIndex((x) => x.id === clean.id);
    if (i >= 0) arr[i] = clean; else arr.unshift(clean);
    writeSaved(arr.slice(0, 20));
    return clean;
  }
  function deleteScenario(id) {
    writeSaved(listSaved().filter((x) => x.id !== id));
  }

  // ---- Helper to build grid strings cleanly ----
  function buildGrid(cols, rows, fn) {
    let out = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) out += fn(c, r) || ".";
    }
    return out;
  }

  // ---- 3 Built-In SC2-Arcade Showcase Scenarios ----
  const PRESETS = [
    // 1. Siege of O'Neill's Crossing (Hold the Tavern — 8-Turn Wave Defense)
    sanitizeScenario({
      v: 1,
      id: "preset-siege-crossing",
      name: "Siege of O'Neill's Crossing",
      author: "O'Neill's Arcade",
      desc: "Hold the central Tavern & river Ford for 8 turns against escalating Orc & Troll ambush waves. Survive to Turn 5 for Dwarven allies!",
      cols: 15, rows: 17,
      tiles: buildGrid(15, 17, (c, r) => {
        if (r === 6 && (c < 5 || c > 9) && c !== 2 && c !== 12) return "w";
        if (r === 6 && (c === 5 || c === 6 || c === 7 || c === 8 || c === 9 || c === 2 || c === 12)) return "d";
        if ((c === 0 || c === 14) && (r < 4 || r > 12)) return "x";
        if ((c === 3 || c === 11) && r === 9) return "g";
        if ((c === 4 || c === 10) && r === 12) return "p";
        if ((c === 5 || c === 9) && r === 8) return "h";
        if ((c === 2 || c === 12) && (r === 4 || r === 10)) return "f";
        if (r === 2 && (c === 3 || c === 11)) return "h";
        return ".";
      }),
      overlays: [
        { c: 7, r: 8, kind: "tav" },
        { c: 7, r: 6, kind: "road" },
        { c: 7, r: 7, kind: "road" },
        { c: 7, r: 9, kind: "road" },
        { c: 7, r: 10, kind: "road" }
      ],
      units: [
        { c: 7, r: 11, side: "p", type: "heart" },
        { c: 7, r: 9,  side: "p", type: "hero" },
        { c: 6, r: 7,  side: "p", type: "shield" },
        { c: 8, r: 7,  side: "p", type: "shield" },
        { c: 5, r: 8,  side: "p", type: "bow" },
        { c: 9, r: 8,  side: "p", type: "bow" },
        { c: 7, r: 10, side: "p", type: "cook" },
        { c: 7, r: 1,  side: "e", type: "heart" },
        { c: 7, r: 2,  side: "e", type: "hero" },
        { c: 5, r: 3,  side: "e", type: "shield" },
        { c: 9, r: 3,  side: "e", type: "shield" },
        { c: 7, r: 3,  side: "e", type: "bow" },
        { c: 3, r: 12, side: "n", type: "alchemist" }
      ],
      relics: [
        { c: 7, r: 8, relic: "aegis" }
      ],
      rules: {
        pFac: "humans", eFac: "orcs", diff: "adventurer",
        winMode: "survival", winTarget: 8,
        gold: 110, prov: 35, turnLimit: 0, fog: false, lighting: "cycle", muts: []
      },
      triggers: [
        {
          id: "sc-t2", name: "Turn 2 Orc Vanguard", enabled: true, once: true,
          when: { type: "turn", turn: 2 },
          then: { type: "spawn", side: "e", unitType: "shield", count: 2, c: 7, r: 4 }
        },
        {
          id: "sc-t2b", name: "Vanguard Warning", enabled: true, once: true,
          when: { type: "turn", turn: 2 },
          then: { type: "banner", text: "Orc raiders charge the river Ford! Hold the Crossing!" }
        },
        {
          id: "sc-t4", name: "Turn 4 Troll Flank", enabled: true, once: true,
          when: { type: "turn", turn: 4 },
          then: { type: "spawn", side: "e", unitType: "troll", count: 1, c: 2, r: 5 }
        },
        {
          id: "sc-t5", name: "Turn 5 Dwarven Relief", enabled: true, once: true,
          when: { type: "turn", turn: 5 },
          then: { type: "spawn", side: "p", unitType: "shield", count: 2, c: 7, r: 13 }
        },
        {
          id: "sc-t5b", name: "Dwarven Relief Banner", enabled: true, once: true,
          when: { type: "turn", turn: 5 },
          then: { type: "banner", text: "Dwarven shieldbearers arrive from the south road to reinforce the Tavern!" }
        },
        {
          id: "sc-t6", name: "Turn 6 Final Siege Wave", enabled: true, once: true,
          when: { type: "turn", turn: 6 },
          then: { type: "spawn", side: "e", unitType: "brute", count: 2, c: 12, r: 5 }
        }
      ]
    }),

    // 2. The Peddler's Gauntlet (Relic Rush — Claim 3 Relics)
    sanitizeScenario({
      v: 1,
      id: "preset-peddlers-gauntlet",
      name: "The Peddler's Gauntlet",
      author: "O'Neill's Arcade",
      desc: "Race through misty mires and guarded bridges to claim 3 Relics. Watch for bridge ambushes and trade with the Peddler & Alchemist!",
      cols: 15, rows: 17,
      tiles: buildGrid(15, 17, (c, r) => {
        if (r === 8 && c !== 4 && c !== 10) return "w";
        if (r === 8 && (c === 4 || c === 10)) return "d";
        if ((r === 6 || r === 7 || r === 9 || r === 10) && (c === 2 || c === 6 || c === 8 || c === 12)) return "m";
        if ((c === 1 || c === 7 || c === 13) && (r === 4 || r === 11)) return "f";
        if ((c === 3 || c === 11) && r === 5) return "h";
        if (c === 7 && r === 3) return "g";
        if (c === 7 && r === 13) return "p";
        return ".";
      }),
      overlays: [
        { c: 4, r: 8, kind: "road" },
        { c: 4, r: 9, kind: "road" },
        { c: 4, r: 10, kind: "road" },
        { c: 10, r: 8, kind: "road" },
        { c: 10, r: 9, kind: "road" },
        { c: 10, r: 10, kind: "road" },
        { c: 7, r: 11, kind: "tav" },
        { c: 2, r: 4, kind: "shrine" },
        { c: 12, r: 4, kind: "shrine" }
      ],
      units: [
        { c: 7, r: 15, side: "p", type: "heart" },
        { c: 7, r: 14, side: "p", type: "hero" },
        { c: 6, r: 14, side: "p", type: "rider" },
        { c: 8, r: 14, side: "p", type: "bow" },
        { c: 7, r: 13, side: "p", type: "shield" },
        { c: 7, r: 1,  side: "e", type: "heart" },
        { c: 7, r: 2,  side: "e", type: "hero" },
        { c: 5, r: 3,  side: "e", type: "bow" },
        { c: 9, r: 3,  side: "e", type: "shield" },
        { c: 6, r: 11, side: "n", type: "peddler" },
        { c: 8, r: 11, side: "n", type: "alchemist" },
        { c: 2, r: 5,  side: "n", type: "guardian" },
        { c: 12, r: 5, side: "n", type: "guardian" }
      ],
      relics: [
        { c: 2, r: 4, relic: "sunblade" },
        { c: 12, r: 4, relic: "aegis" },
        { c: 7, r: 5, relic: "haste" },
        { c: 11, r: 10, relic: "lantern" }
      ],
      rules: {
        pFac: "pick", eFac: "goblins", diff: "adventurer",
        winMode: "relicrush", winTarget: 3,
        gold: 95, prov: 30, turnLimit: 18, fog: true, lighting: "cycle", muts: ["swift_march"]
      },
      triggers: [
        {
          id: "pg-wbridge", name: "West Bridge Ambush", enabled: true, once: true,
          when: { type: "hex_enter", c: 4, r: 8 },
          then: { type: "spawn", side: "e", unitType: "wolf", count: 2, c: 3, r: 7 }
        },
        {
          id: "pg-ebridge", name: "East Bridge Smuggler Cache", enabled: true, once: true,
          when: { type: "hex_enter", c: 10, r: 8 },
          then: { type: "gold", amount: 50 }
        },
        {
          id: "pg-relic", name: "Relic Guardians Stir", enabled: true, once: true,
          when: { type: "relic_claim" },
          then: { type: "banner", text: "You claimed a Relic! Goblin scouts rush to intercept you!" }
        },
        {
          id: "pg-relic-sp", name: "Goblin Interceptors", enabled: true, once: true,
          when: { type: "relic_claim" },
          then: { type: "spawn", side: "e", unitType: "bow", count: 2, c: 7, r: 4 }
        }
      ]
    }),

    // 3. Crown of the Troll King (Boss Hunt)
    sanitizeScenario({
      v: 1,
      id: "preset-crown-troll-king",
      name: "Crown of the Troll King",
      author: "O'Neill's Arcade",
      desc: "Storm the mountain crags to slay the Troll King. Uncover the hidden west shrine for a legendary blade, and brace for the inner gate ambush!",
      cols: 15, rows: 17,
      tiles: buildGrid(15, 17, (c, r) => {
        if (r <= 4 && (c <= 2 || c >= 12)) return "x";
        if (r === 5 && (c === 4 || c === 5 || c === 9 || c === 10)) return "x";
        if (r <= 6 && (c === 3 || c === 11)) return "h";
        if (r === 3 && (c === 6 || c === 8)) return "h";
        if ((c === 2 || c === 12) && r === 8) return "r";
        if ((c === 4 || c === 10) && r === 11) return "f";
        if ((c === 5 || c === 9) && r === 9) return "g";
        if (c === 7 && r === 13) return "p";
        return ".";
      }),
      overlays: [
        { c: 2, r: 8, kind: "shrine" },
        { c: 7, r: 5, kind: "road" },
        { c: 7, r: 6, kind: "road" },
        { c: 7, r: 7, kind: "road" },
        { c: 7, r: 10, kind: "tav" }
      ],
      units: [
        { c: 7, r: 15, side: "p", type: "heart" },
        { c: 7, r: 14, side: "p", type: "hero" },
        { c: 6, r: 14, side: "p", type: "shield" },
        { c: 8, r: 14, side: "p", type: "polearm" },
        { c: 5, r: 14, side: "p", type: "bow" },
        { c: 9, r: 14, side: "p", type: "mage" },
        { c: 7, r: 2,  side: "e", type: "trollking", boss: true },
        { c: 6, r: 3,  side: "e", type: "shield" },
        { c: 8, r: 3,  side: "e", type: "shield" },
        { c: 5, r: 3,  side: "e", type: "bow" },
        { c: 9, r: 3,  side: "e", type: "bow" },
        { c: 7, r: 4,  side: "e", type: "brute" },
        { c: 12, r: 8, side: "n", type: "sage" }
      ],
      relics: [
        { c: 7, r: 10, relic: "trollblood" }
      ],
      rules: {
        pFac: "pick", eFac: "orcs", diff: "adventurer",
        winMode: "bosshunt", winTarget: 1,
        gold: 120, prov: 40, turnLimit: 20, fog: true, lighting: "night", muts: ["iron_heroes"]
      },
      triggers: [
        {
          id: "tk-t3", name: "Turn 3 Mountain Rumble", enabled: true, once: true,
          when: { type: "turn", turn: 3 },
          then: { type: "banner", text: "The crags tremble — the Troll King bellows from the north throne!" }
        },
        {
          id: "tk-shrine", name: "Secret Shrine Blade", enabled: true, once: true,
          when: { type: "hex_enter", c: 2, r: 8 },
          then: { type: "relic", relic: "sunblade", c: 2, r: 8 }
        },
        {
          id: "tk-shrine-b", name: "Secret Shrine Banner", enabled: true, once: true,
          when: { type: "hex_enter", c: 2, r: 8 },
          then: { type: "banner", text: "The ancient shrine parts — a Sunforged Blade gleams on the stone!" }
        },
        {
          id: "tk-gate", name: "Inner Gate Ambush", enabled: true, once: true,
          when: { type: "hex_enter", c: 7, r: 5 },
          then: { type: "spawn", side: "e", unitType: "shield", count: 2, c: 7, r: 4 }
        },
        {
          id: "tk-die", name: "Boss Slain Celebration", enabled: true, once: true,
          when: { type: "unit_die" },
          then: { type: "gold", amount: 60 }
        }
      ]
    })
  ];

  // ---- Trigger Templates (1-tap SC2 scripts) ----
  const TRIGGER_TEMPLATES = [
    {
      label: "Turn 3 Ambush Wave",
      make: (sc) => ({
        id: uid("tr"), name: "Turn 3 Ambush Wave", enabled: true, once: true,
        when: { type: "turn", turn: 3 },
        then: { type: "spawn", side: "e", unitType: "shield", count: 2, c: Math.floor(sc.cols / 2), r: 3 }
      })
    },
    {
      label: "Hex Trap / Secret Treasure",
      make: (sc) => ({
        id: uid("tr"), name: "Secret Hex Treasure", enabled: true, once: true,
        when: { type: "hex_enter", c: Math.floor(sc.cols / 2), r: Math.floor(sc.rows / 2) },
        then: { type: "relic", relic: "sunblade", c: Math.floor(sc.cols / 2), r: Math.floor(sc.rows / 2) }
      })
    },
    {
      label: "Boss Reinforcements",
      make: (sc) => ({
        id: uid("tr"), name: "Boss Reinforcements", enabled: true, once: true,
        when: { type: "unit_die" },
        then: { type: "banner", text: "The Boss falls! The enemy warband wavers!" }
      })
    }
  ];

  // ---- Studio State ----
  const S = {
    tab: "arcade",        // arcade | map | rules | triggers
    sc: clone(PRESETS[0]),
    undo: [],
    brushCat: "ter",      // ter | unit | relic | erase
    brushId: "t:f",
    team: "p",            // p | e | n
    mirror: "off",        // off | horiz | rot
    hoverHex: null,       // { c, r }
    pickTarget: null,     // { trId, field: "when" | "then" }
    painting: false,
    lastPaintedKey: "",
    status: ""
  };

  function pushUndo() {
    S.undo.push(clone(S.sc));
    if (S.undo.length > 30) S.undo.shift();
  }

  function setStatus(msg) {
    S.status = msg || "";
    const el = document.getElementById("fg-status");
    if (el) { el.textContent = S.status; el.hidden = !S.status; }
  }

  // ---- Hex Geometry & Painting ----
  function getHexMetrics(canvas, cols, rows) {
    const pad = 12;
    const availW = canvas.width - pad * 2;
    const availH = canvas.height - pad * 2;
    const rx = availW / (SQ3 * (cols + 0.5));
    const ry = availH / (1.5 * rows + 0.5);
    const R = Math.max(8, Math.min(rx, ry));
    const totalW = SQ3 * R * (cols + 0.5);
    const totalH = R * (1.5 * rows + 0.5);
    const ox = (canvas.width - totalW) / 2 + SQ3 * R * 0.5;
    const oy = (canvas.height - totalH) / 2 + R;
    return { R, ox, oy };
  }

  function hexCenter(m, c, r) {
    return {
      x: m.ox + SQ3 * m.R * (c + (r & 1 ? 0.5 : 0)),
      y: m.oy + 1.5 * m.R * r
    };
  }

  function pixelToHex(canvas, px, py) {
    const sc = S.sc;
    const m = getHexMetrics(canvas, sc.cols, sc.rows);
    let best = null, bestD = m.R * m.R * 1.15;
    for (let r = 0; r < sc.rows; r++) {
      for (let c = 0; c < sc.cols; c++) {
        const pt = hexCenter(m, c, r);
        const dx = px - pt.x, dy = py - pt.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD) { bestD = d2; best = { c, r }; }
      }
    }
    return best;
  }

  function mirrorCoords(c, r, cols, rows, mode) {
    const pts = [{ c, r, flip: false }];
    if (mode === "horiz") {
      const mc = cols - 1 - c;
      if (mc !== c) pts.push({ c: mc, r, flip: false });
    } else if (mode === "rot") {
      const mc = cols - 1 - c, mr = rows - 1 - r;
      if (mc !== c || mr !== r) pts.push({ c: mc, r: mr, flip: true });
    }
    return pts;
  }

  function setTileChar(sc, c, r, ch) {
    const i = r * sc.cols + c;
    sc.tiles = sc.tiles.slice(0, i) + ch + sc.tiles.slice(i + 1);
  }

  function applyBrushAt(c, r) {
    const sc = S.sc;
    if (S.pickTarget) {
      const tr = sc.triggers.find((t) => t.id === S.pickTarget.trId);
      if (tr) {
        if (S.pickTarget.field === "when") { tr.when.c = c; tr.when.r = r; }
        else { tr.then.c = c; tr.then.r = r; }
      }
      S.pickTarget = null;
      S.tab = "triggers";
      setStatus("Picked hex (" + c + ", " + r + ") for trigger.");
      renderForge();
      return;
    }

    const pts = mirrorCoords(c, r, sc.cols, sc.rows, S.mirror);
    for (const pt of pts) {
      const tc = pt.c, tr = pt.r;
      const flipSide = (sd) => (!pt.flip ? sd : sd === "p" ? "e" : sd === "e" ? "p" : "n");
      if (S.brushCat === "erase") {
        sc.units = sc.units.filter((u) => !(u.c === tc && u.r === tr));
        sc.relics = sc.relics.filter((rl) => !(rl.c === tc && rl.r === tr));
        sc.overlays = sc.overlays.filter((o) => !(o.c === tc && o.r === tr));
        setTileChar(sc, tc, tr, ".");
      } else if (S.brushCat === "ter") {
        if (S.brushId.startsWith("t:")) {
          const ch = S.brushId.slice(2);
          setTileChar(sc, tc, tr, ch);
          if (ch === "w" || ch === "x") {
            sc.units = sc.units.filter((u) => !(u.c === tc && u.r === tr));
            sc.overlays = sc.overlays.filter((o) => !(o.c === tc && o.r === tr));
          }
        } else if (S.brushId.startsWith("ov:")) {
          const kind = S.brushId.slice(3);
          sc.overlays = sc.overlays.filter((o) => !(o.c === tc && o.r === tr));
          sc.overlays.push({ c: tc, r: tr, kind });
          const curCh = sc.tiles[tr * sc.cols + tc];
          if (curCh === "w" || curCh === "x") setTileChar(sc, tc, tr, ".");
        } else if (S.brushId === "u:heart") {
          const side = flipSide(S.team === "n" ? "p" : S.team);
          sc.units = sc.units.filter((u) => !(u.c === tc && u.r === tr));
          sc.units.push({ c: tc, r: tr, side, type: "heart" });
          setTileChar(sc, tc, tr, ".");
        }
      } else if (S.brushCat === "unit") {
        const type = S.brushId;
        const side = NPC_ONLY.has(type) ? "n" : flipSide(S.team);
        sc.units = sc.units.filter((u) => !(u.c === tc && u.r === tr));
        const entry = { c: tc, r: tr, side, type };
        if (type === "trollking") entry.boss = true;
        sc.units.push(entry);
        const curCh = sc.tiles[tr * sc.cols + tc];
        if (curCh === "w" || curCh === "x") setTileChar(sc, tc, tr, ".");
      } else if (S.brushCat === "relic") {
        sc.relics = sc.relics.filter((rl) => !(rl.c === tc && rl.r === tr));
        sc.relics.push({ c: tc, r: tr, relic: S.brushId });
        const curCh = sc.tiles[tr * sc.cols + tc];
        if (curCh === "w" || curCh === "x") setTileChar(sc, tc, tr, ".");
      }
    }
    drawCanvas();
    updateCoordReadout();
  }

  function updateCoordReadout() {
    const el = document.getElementById("fg-coord");
    if (!el) return;
    if (S.hoverHex) {
      el.textContent = "Hex (" + S.hoverHex.c + ", " + S.hoverHex.r + ")";
    } else {
      el.textContent = S.sc.cols + "×" + S.sc.rows + " · Tap or drag to paint";
    }
  }

  function drawCanvas() {
    const canvas = document.getElementById("forge-canvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sc = S.sc;
    const m = getHexMetrics(canvas, sc.cols, sc.rows);

    ctx.fillStyle = "#081711";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const ovMap = new Map();
    for (const o of sc.overlays) ovMap.set(o.c + "," + o.r, o.kind);
    const uMap = new Map();
    for (const u of sc.units) uMap.set(u.c + "," + u.r, u);
    const rMap = new Map();
    for (const rl of sc.relics) rMap.set(rl.c + "," + rl.r, rl.relic);

    // Draw hexes
    for (let r = 0; r < sc.rows; r++) {
      for (let c = 0; c < sc.cols; c++) {
        const pt = hexCenter(m, c, r);
        const ch = sc.tiles[r * sc.cols + c] || ".";
        const ov = ovMap.get(c + "," + r);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = Math.PI / 6 + k * (Math.PI / 3);
          const hx = pt.x + (m.R - 0.8) * Math.cos(ang);
          const hy = pt.y + (m.R - 0.8) * Math.sin(ang);
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = TER_COLORS[ch] || TER_COLORS["."];
        ctx.fill();
        ctx.strokeStyle = "rgba(217, 181, 102, 0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Overlay markers
        if (ov === "road") {
          ctx.fillStyle = "rgba(186, 162, 108, 0.45)";
          ctx.beginPath(); ctx.arc(pt.x, pt.y, m.R * 0.44, 0, Math.PI * 2); ctx.fill();
        } else if (ov === "tav") {
          ctx.fillStyle = "#d9b566";
          ctx.fillRect(pt.x - m.R * 0.4, pt.y - m.R * 0.34, m.R * 0.8, m.R * 0.68);
          ctx.strokeStyle = "#081711"; ctx.lineWidth = 1.2;
          ctx.strokeRect(pt.x - m.R * 0.4, pt.y - m.R * 0.34, m.R * 0.8, m.R * 0.68);
        } else if (ov === "beacon") {
          ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, m.R * 0.56, 0, Math.PI * 2); ctx.stroke();
        } else if (ov === "shrine") {
          ctx.fillStyle = "#62d4ad";
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - m.R * 0.5);
          ctx.lineTo(pt.x + m.R * 0.42, pt.y);
          ctx.lineTo(pt.x, pt.y + m.R * 0.5);
          ctx.lineTo(pt.x - m.R * 0.42, pt.y);
          ctx.closePath(); ctx.fill();
        }

        // Relic star
        if (rMap.has(c + "," + r)) {
          ctx.fillStyle = "#f6dc98";
          ctx.beginPath(); ctx.arc(pt.x + m.R * 0.36, pt.y - m.R * 0.36, Math.max(3, m.R * 0.24), 0, Math.PI * 2); ctx.fill();
        }

        // Unit token (Emerald = Player, Lilac = Enemy, Gold = Neutral; 0% red)
        const u = uMap.get(c + "," + r);
        if (u) {
          const fill = u.side === "p" ? "#2fb377" : u.side === "e" ? "#9c74d6" : "#d9b566";
          ctx.fillStyle = fill;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, m.R * 0.56, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = u.boss || u.type === "hero" || u.type === "heart" ? "#fff4cf" : "#081711";
          ctx.lineWidth = u.boss || u.type === "hero" ? 2.2 : 1.3;
          ctx.stroke();
          ctx.fillStyle = "#081711";
          ctx.font = "700 " + Math.max(8, Math.round(m.R * 0.62)) + "px sans-serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const code = u.type === "hero" ? "H" : u.type === "heart" ? "K" : u.type === "trollking" ? "★" : u.type.slice(0, 1).toUpperCase();
          ctx.fillText(code, pt.x, pt.y + 0.5);
        }

        // Hover highlight
        if (S.hoverHex && S.hoverHex.c === c && S.hoverHex.r === r) {
          ctx.strokeStyle = "#fff4cf";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, m.R * 0.78, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
  }

  function bindCanvasEvents() {
    const canvas = document.getElementById("forge-canvas");
    if (!canvas || canvas._fgBound) return;
    canvas._fgBound = true;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / Math.max(1, rect.width);
      const sy = canvas.height / Math.max(1, rect.height);
      return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
    };

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
      const p = getPos(e);
      const h = pixelToHex(canvas, p.x, p.y);
      if (!h) return;
      S.hoverHex = h;
      S.painting = true;
      S.lastPaintedKey = h.c + "," + h.r;
      if (!S.pickTarget) pushUndo();
      applyBrushAt(h.c, h.r);
    });

    canvas.addEventListener("pointermove", (e) => {
      const p = getPos(e);
      const h = pixelToHex(canvas, p.x, p.y);
      if (!h) return;
      const changed = !S.hoverHex || S.hoverHex.c !== h.c || S.hoverHex.r !== h.r;
      S.hoverHex = h;
      if (S.painting && !S.pickTarget) {
        const k = h.c + "," + h.r;
        if (k !== S.lastPaintedKey) {
          S.lastPaintedKey = k;
          applyBrushAt(h.c, h.r);
          return;
        }
      }
      if (changed) { drawCanvas(); updateCoordReadout(); }
    });

    const endPaint = () => { S.painting = false; S.lastPaintedKey = ""; };
    canvas.addEventListener("pointerup", endPaint);
    canvas.addEventListener("pointercancel", endPaint);
  }

  // ---- UI Rendering ----
  function renderArcadeTab() {
    const saved = listSaved();
    const presetCards = PRESETS.map((p) => {
      const wm = WIN_META[p.rules.winMode] || WIN_META.conquest;
      return '<article class="fg-card">' +
        '<div class="fg-card-top"><div><b>' + esc(p.name) + '</b><span class="fg-pill">' + esc(wm.name) + '</span></div>' +
        '<small>' + p.cols + '×' + p.rows + ' · ' + p.triggers.length + ' triggers</small></div>' +
        '<p class="fg-desc">' + esc(p.desc) + '</p>' +
        '<div class="fg-card-acts">' +
          '<button type="button" class="btn gold" data-fg="play-preset:' + esc(p.id) + '">Play vs AI</button>' +
          '<button type="button" class="btn" data-fg="play-preset-local:' + esc(p.id) + '">Pass &amp; Play</button>' +
          '<button type="button" class="btn ghost" data-fg="remix-preset:' + esc(p.id) + '">Remix in Editor</button>' +
        '</div></article>';
    }).join("");

    const savedCards = saved.length ? saved.map((m) => {
      const wm = WIN_META[m.rules.winMode] || WIN_META.conquest;
      return '<article class="fg-card">' +
        '<div class="fg-card-top"><div><b>' + esc(m.name) + '</b><span class="fg-pill">' + esc(wm.name) + '</span></div>' +
        '<small>' + m.cols + '×' + m.rows + ' · ' + m.triggers.length + ' triggers</small></div>' +
        '<div class="fg-card-acts">' +
          '<button type="button" class="btn gold" data-fg="play-saved:' + esc(m.id) + '">Play</button>' +
          '<button type="button" class="btn" data-fg="edit-saved:' + esc(m.id) + '">Edit</button>' +
          '<button type="button" class="btn ghost" data-fg="copy-saved:' + esc(m.id) + '">Copy Code</button>' +
          '<button type="button" class="btn ghost" data-fg="del-saved:' + esc(m.id) + '">Delete</button>' +
        '</div></article>';
    }).join("") : '<p class="fg-empty">No custom maps saved yet. Remix an Arcade preset or tap <b>+ New Blank Map</b> to start forging!</p>';

    return '<div class="fg-sec"><h3>SC2-Style Arcade Showcase</h3><div class="fg-grid">' + presetCards + '</div></div>' +
      '<div class="fg-sec"><div class="fg-sec-head"><h3>Your Saved Maps (' + saved.length + ')</h3>' +
      '<button type="button" class="btn gold" data-fg="new-blank">+ New Blank Map</button></div>' +
      '<div class="fg-grid">' + savedCards + '</div></div>' +
      '<div class="fg-sec"><h3>Share &amp; Import Map Code</h3>' +
      '<p class="fg-note">Export your active map as a compact <code>OT2F1:...</code> code or paste a friend\'s code to play or remix it.</p>' +
      '<textarea id="fg-code-box" class="fg-textarea" rows="3" placeholder="Paste OT2F1:... share code here"></textarea>' +
      '<div class="fg-card-acts">' +
        '<button type="button" class="btn" data-fg="export-code">Generate Code for Current Map</button>' +
        '<button type="button" class="btn gold" data-fg="import-code">Import Code into Editor</button>' +
      '</div></div>';
  }

  function renderMapTab() {
    const sc = S.sc;
    const pickBanner = S.pickTarget
      ? '<div class="fg-pick-bar"><span>Tap any hex on the map to assign its coordinates to your trigger!</span><button type="button" class="btn ghost" data-fg="cancel-pick">Cancel</button></div>'
      : '';

    const terBtns = TER_BRUSHES.map((b) =>
      '<button type="button" class="fg-brush' + (S.brushCat === "ter" && S.brushId === b.id ? " on" : "") + '" data-fg="b-ter:' + esc(b.id) + '">' +
      '<i style="background:' + b.col + '"></i><span>' + esc(b.label) + '</span></button>'
    ).join("");

    const unitBtns = UNIT_BRUSHES.map((u) =>
      '<button type="button" class="fg-brush' + (S.brushCat === "unit" && S.brushId === u ? " on" : "") + '" data-fg="b-unit:' + esc(u) + '">' +
      '<span>' + esc(UNIT_LABELS[u] || u) + '</span></button>'
    ).join("");

    const relicBtns = VALID_RELICS.map((r) =>
      '<button type="button" class="fg-brush' + (S.brushCat === "relic" && S.brushId === r ? " on" : "") + '" data-fg="b-relic:' + esc(r) + '">' +
      '<span>★ ' + esc(RELIC_LABELS[r]) + '</span></button>'
    ).join("");

    const paletteBody = S.brushCat === "ter" ? '<div class="fg-brushes">' + terBtns + '</div>'
      : S.brushCat === "unit" ? (
        '<div class="fg-team-row"><span>Team:</span>' +
        '<button type="button" class="fg-chip' + (S.team === "p" ? " on" : "") + '" data-fg="team:p">Player</button>' +
        '<button type="button" class="fg-chip' + (S.team === "e" ? " on" : "") + '" data-fg="team:e">Enemy</button>' +
        '<button type="button" class="fg-chip' + (S.team === "n" ? " on" : "") + '" data-fg="team:n">Neutral</button></div>' +
        '<div class="fg-brushes">' + unitBtns + '</div>'
      )
      : S.brushCat === "relic" ? '<div class="fg-brushes">' + relicBtns + '</div>'
      : '<p class="fg-note">Tap or drag hexes to erase units, relics, overlays, and reset ground to Plains.</p>';

    return pickBanner +
      '<div class="fg-toolbar">' +
        '<div class="fg-tool-grp">' +
          '<button type="button" class="fg-chip' + (sc.cols === 15 ? " on" : "") + '" data-fg="size:15">15×17 Classic</button>' +
          '<button type="button" class="fg-chip' + (sc.cols === 19 ? " on" : "") + '" data-fg="size:19">19×23 Grand</button>' +
        '</div>' +
        '<div class="fg-tool-grp">' +
          '<button type="button" class="fg-chip' + (S.mirror === "off" ? " on" : "") + '" data-fg="mirror:off">Mirror: Off</button>' +
          '<button type="button" class="fg-chip' + (S.mirror === "horiz" ? " on" : "") + '" data-fg="mirror:horiz">Horiz</button>' +
          '<button type="button" class="fg-chip' + (S.mirror === "rot" ? " on" : "") + '" data-fg="mirror:rot">Rotational</button>' +
        '</div>' +
        '<div class="fg-tool-grp">' +
          '<button type="button" class="fg-chip" data-fg="undo"' + (S.undo.length ? "" : " disabled") + '>Undo (' + S.undo.length + ')</button>' +
          '<button type="button" class="fg-chip" data-fg="clear">Clear</button>' +
        '</div>' +
      '</div>' +
      '<div class="fg-coord-bar"><span id="fg-coord">' + sc.cols + '×' + sc.rows + ' · Tap or drag to paint</span>' +
        '<span>Units: ' + sc.units.length + ' · Relics: ' + sc.relics.length + '</span></div>' +
      '<div class="fg-canvas-wrap"><canvas id="forge-canvas" width="660" height="' + (sc.cols === 19 ? 620 : 540) + '"></canvas></div>' +
      '<div class="fg-cat-row">' +
        '<button type="button" class="fg-chip' + (S.brushCat === "ter" ? " on" : "") + '" data-fg="cat:ter">Terrain</button>' +
        '<button type="button" class="fg-chip' + (S.brushCat === "unit" ? " on" : "") + '" data-fg="cat:unit">Units &amp; NPCs</button>' +
        '<button type="button" class="fg-chip' + (S.brushCat === "relic" ? " on" : "") + '" data-fg="cat:relic">Relics</button>' +
        '<button type="button" class="fg-chip' + (S.brushCat === "erase" ? " on" : "") + '" data-fg="cat:erase">Erase</button>' +
      '</div>' +
      paletteBody;
  }

  function renderRulesTab() {
    const sc = S.sc, r = sc.rules;
    const wm = WIN_META[r.winMode] || WIN_META.conquest;
    const facOpts = (cur) => VALID_FACS.map((f) => '<option value="' + f + '"' + (cur === f ? " selected" : "") + '>' + esc(FAC_LABELS[f]) + '</option>').join("");
    const winOpts = VALID_WINS.map((w) => '<option value="' + w + '"' + (r.winMode === w ? " selected" : "") + '>' + esc(WIN_META[w].name) + '</option>').join("");
    const mutChips = VALID_MUTS.map((m) =>
      '<button type="button" class="fg-chip' + (r.muts.includes(m) ? " on" : "") + '" data-fg="mut:' + m + '">' + esc(MUT_LABELS[m]) + '</button>'
    ).join("");

    return '<div class="fg-form">' +
      '<label class="fg-field"><span>Scenario Name</span><input type="text" data-fg-in="name" maxlength="48" value="' + esc(sc.name) + '"></label>' +
      '<label class="fg-field"><span>Author</span><input type="text" data-fg-in="author" maxlength="32" value="' + esc(sc.author) + '"></label>' +
      '<label class="fg-field fg-full"><span>Description</span><input type="text" data-fg-in="desc" maxlength="180" value="' + esc(sc.desc) + '"></label>' +
      '<label class="fg-field"><span>Player Faction</span><select data-fg-in="rules.pFac">' + facOpts(r.pFac) + '</select></label>' +
      '<label class="fg-field"><span>Enemy Faction</span><select data-fg-in="rules.eFac">' + facOpts(r.eFac) + '</select></label>' +
      '<label class="fg-field"><span>AI Difficulty</span><select data-fg-in="rules.diff">' +
        VALID_DIFFS.map((d) => '<option value="' + d + '"' + (r.diff === d ? " selected" : "") + '>' + d[0].toUpperCase() + d.slice(1) + '</option>').join("") +
      '</select></label>' +
      '<label class="fg-field"><span>Win Condition / Mode</span><select data-fg-in="rules.winMode">' + winOpts + '</select><small>' + esc(wm.desc) + '</small></label>' +
      (wm.hasTarget ? '<label class="fg-field"><span>' + esc(wm.targetLabel) + ' (' + wm.min + '–' + wm.max + ')</span><input type="number" min="' + wm.min + '" max="' + wm.max + '" data-fg-in="rules.winTarget" value="' + r.winTarget + '"></label>' : '') +
      '<label class="fg-field"><span>Starting Gold (0–500)</span><input type="number" min="0" max="500" step="5" data-fg-in="rules.gold" value="' + r.gold + '"></label>' +
      '<label class="fg-field"><span>Starting Grain (0–500)</span><input type="number" min="0" max="500" step="5" data-fg-in="rules.prov" value="' + r.prov + '"></label>' +
      '<label class="fg-field"><span>Turn Limit (0 = Unlimited)</span><input type="number" min="0" max="50" data-fg-in="rules.turnLimit" value="' + r.turnLimit + '"></label>' +
      '<label class="fg-field"><span>Fog of War</span><select data-fg-in="rules.fog">' +
        '<option value="on"' + (r.fog ? " selected" : "") + '>On (Classic Fog)</option>' +
        '<option value="off"' + (!r.fog ? " selected" : "") + '>Off (Full Visibility)</option>' +
      '</select></label>' +
      '<label class="fg-field"><span>Battlefield Weather</span><select data-fg-in="rules.weather">' + VALID_WEATHERS.map((w) => '<option value="' + w + '"' + ((r.weather || "clear") === w ? " selected" : "") + '>' + esc(WEATHER_LABELS[w]) + '</option>').join("") + '</select></label>' +
      '<label class="fg-field"><span>Lighting</span><select data-fg-in="rules.lighting">' +
        '<option value="cycle"' + (r.lighting === "cycle" ? " selected" : "") + '>Day / Night Cycle</option>' +
        '<option value="day"' + (r.lighting === "day" ? " selected" : "") + '>Always Day</option>' +
        '<option value="night"' + (r.lighting === "night" ? " selected" : "") + '>Always Night</option>' +
      '</select></label>' +
      '<div class="fg-field fg-full"><span>Skirmish Mutators</span><div class="fg-tool-grp">' + mutChips + '</div></div>' +
    '</div>';
  }

  function renderTriggersTab() {
    const sc = S.sc;
    const tplBtns = TRIGGER_TEMPLATES.map((t, i) =>
      '<button type="button" class="fg-chip" data-fg="tpl:' + i + '">+ ' + esc(t.label) + '</button>'
    ).join("");

    const cards = sc.triggers.length ? sc.triggers.map((tr) => {
      const w = tr.when, th = tr.then;
      const wInputs = w.type === "turn"
        ? '<label class="fg-mini"><span>' + (tr.once ? "On Turn" : "Every N Turns") + '</span><input type="number" min="1" max="50" data-tr-id="' + esc(tr.id) + '" data-tr-k="when.turn" value="' + (w.turn || 3) + '"></label>'
        : w.type === "hex_enter"
          ? '<label class="fg-mini"><span>Col</span><input type="number" min="0" max="' + (sc.cols - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="when.c" value="' + (w.c || 0) + '"></label>' +
            '<label class="fg-mini"><span>Row</span><input type="number" min="0" max="' + (sc.rows - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="when.r" value="' + (w.r || 0) + '"></label>' +
            '<button type="button" class="fg-chip" data-fg="pick:' + esc(tr.id) + ':when">Pick Hex</button>'
          : '';

      let thInputs = '';
      if (th.type === "spawn") {
        thInputs =
          '<label class="fg-mini"><span>Side</span><select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.side">' +
            '<option value="e"' + (th.side === "e" ? " selected" : "") + '>Enemy</option>' +
            '<option value="p"' + (th.side === "p" ? " selected" : "") + '>Player</option>' +
            '<option value="n"' + (th.side === "n" ? " selected" : "") + '>Neutral</option>' +
          '</select></label>' +
          '<label class="fg-mini"><span>Unit</span><select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.unitType">' +
            UNIT_BRUSHES.map((u) => '<option value="' + u + '"' + (th.unitType === u ? " selected" : "") + '>' + esc(UNIT_LABELS[u] || u) + '</option>').join("") +
          '</select></label>' +
          '<label class="fg-mini"><span>Qty</span><input type="number" min="1" max="4" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.count" value="' + (th.count || 2) + '"></label>' +
          '<label class="fg-mini"><span>Col</span><input type="number" min="0" max="' + (sc.cols - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.c" value="' + (th.c || 0) + '"></label>' +
          '<label class="fg-mini"><span>Row</span><input type="number" min="0" max="' + (sc.rows - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.r" value="' + (th.r || 0) + '"></label>' +
          '<button type="button" class="fg-chip" data-fg="pick:' + esc(tr.id) + ':then">Pick Hex</button>';
      } else if (th.type === "banner" || th.type === "victory" || th.type === "defeat") {
        thInputs = '<label class="fg-mini fg-grow"><span>Message</span><input type="text" maxlength="140" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.text" value="' + esc(th.text || "") + '"></label>';
      } else if (th.type === "gold") {
        thInputs = '<label class="fg-mini"><span>Gold</span><input type="number" min="5" max="500" step="5" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.amount" value="' + (th.amount || 40) + '"></label>';
      } else if (th.type === "relic") {
        thInputs =
          '<label class="fg-mini"><span>Relic</span><select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.relic">' +
            VALID_RELICS.map((rl) => '<option value="' + rl + '"' + (th.relic === rl ? " selected" : "") + '>' + esc(RELIC_LABELS[rl]) + '</option>').join("") +
          '</select></label>' +
          '<label class="fg-mini"><span>Col</span><input type="number" min="0" max="' + (sc.cols - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.c" value="' + (th.c || 0) + '"></label>' +
          '<label class="fg-mini"><span>Row</span><input type="number" min="0" max="' + (sc.rows - 1) + '" data-tr-id="' + esc(tr.id) + '" data-tr-k="then.r" value="' + (th.r || 0) + '"></label>' +
          '<button type="button" class="fg-chip" data-fg="pick:' + esc(tr.id) + ':then">Pick Hex</button>';
      } else if (th.type === "weather") {
        thInputs = '<label class="fg-mini"><span>Weather</span><select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.weather">' + ["clear", "mist", "storm", "moonlit"].map((w) => '<option value="' + w + '"' + ((th.weather || "storm") === w ? " selected" : "") + '>' + esc(WEATHER_LABELS[w]) + '</option>').join("") + '</select></label>';
      } else if (th.type === "fog") {
        thInputs =
          '<label class="fg-mini"><span>Change</span><select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.mode">' +
            '<option value="off"' + (th.mode === "off" ? " selected" : "") + '>Fog Off</option>' +
            '<option value="on"' + (th.mode === "on" ? " selected" : "") + '>Fog On</option>' +
            '<option value="day"' + (th.mode === "day" ? " selected" : "") + '>Set Day</option>' +
            '<option value="night"' + (th.mode === "night" ? " selected" : "") + '>Set Night</option>' +
          '</select></label>';
      }

      return '<article class="fg-tr-card' + (tr.enabled ? "" : " off") + '">' +
        '<div class="fg-tr-head">' +
          '<input type="text" class="fg-tr-name" maxlength="48" data-tr-id="' + esc(tr.id) + '" data-tr-k="name" value="' + esc(tr.name) + '">' +
          '<button type="button" class="fg-chip' + (tr.enabled ? " on" : "") + '" data-fg="tr-en:' + esc(tr.id) + '">' + (tr.enabled ? "On" : "Off") + '</button>' +
          '<button type="button" class="fg-chip" data-fg="tr-once:' + esc(tr.id) + '">' + (tr.once ? "Once" : "Repeat") + '</button>' +
          '<button type="button" class="fg-chip" data-fg="tr-del:' + esc(tr.id) + '" aria-label="Delete trigger">✕</button>' +
        '</div>' +
        '<div class="fg-tr-row"><span class="fg-tag">WHEN</span>' +
          '<select data-tr-id="' + esc(tr.id) + '" data-tr-k="when.type">' +
            '<option value="turn"' + (w.type === "turn" ? " selected" : "") + '>Turn Reached</option>' +
            '<option value="hex_enter"' + (w.type === "hex_enter" ? " selected" : "") + '>Player Enters Hex</option>' +
            '<option value="unit_die"' + (w.type === "unit_die" ? " selected" : "") + '>Enemy Boss / Hero Falls</option>' +
            '<option value="relic_claim"' + (w.type === "relic_claim" ? " selected" : "") + '>Relic Claimed</option>' +
          '</select>' + wInputs +
        '</div>' +
        '<div class="fg-tr-row"><span class="fg-tag">THEN</span>' +
          '<select data-tr-id="' + esc(tr.id) + '" data-tr-k="then.type">' +
            '<option value="spawn"' + (th.type === "spawn" ? " selected" : "") + '>Spawn Units</option>' +
            '<option value="banner"' + (th.type === "banner" ? " selected" : "") + '>Show Story Banner</option>' +
            '<option value="gold"' + (th.type === "gold" ? " selected" : "") + '>Grant Gold</option>' +
            '<option value="relic"' + (th.type === "relic" ? " selected" : "") + '>Drop Relic</option>' +
            '<option value="fog"' + (th.type === "fog" ? " selected" : "") + '>Toggle Fog / Night</option>' +
            '<option value="weather"' + (th.type === "weather" ? " selected" : "") + '>Shift Battlefield Weather</option>' +
            '<option value="victory"' + (th.type === "victory" ? " selected" : "") + '>Trigger Victory</option>' +
            '<option value="defeat"' + (th.type === "defeat" ? " selected" : "") + '>Trigger Defeat</option>' +
          '</select>' + thInputs +
        '</div>' +
      '</article>';
    }).join("") : '<p class="fg-empty">No triggers yet. Tap <b>+ Add Trigger</b> or a 1-tap template above to script ambushes, story banners, and secret treasures!</p>';

    return '<div class="fg-sec-head"><h3>When → Then Triggers (' + sc.triggers.length + ')</h3>' +
      '<button type="button" class="btn gold" data-fg="tr-add">+ Add Trigger</button></div>' +
      '<div class="fg-tpl-row"><span>Quick Templates:</span>' + tplBtns + '</div>' +
      '<div class="fg-tr-list">' + cards + '</div>';
  }

  function renderForge() {
    const mount = document.getElementById("forge-root");
    if (!mount) return;
    const sc = S.sc;
    const body = S.tab === "arcade" ? renderArcadeTab()
      : S.tab === "map" ? renderMapTab()
      : S.tab === "rules" ? renderRulesTab()
      : renderTriggersTab();

    mount.innerHTML =
      '<div class="fg-wrap">' +
        '<header class="fg-head">' +
          '<div class="fg-title-blk"><span class="thub-eyebrow">O\'Neill\'s Arcade Forge · SC2-Style Builder</span>' +
            '<h2>' + esc(sc.name) + '</h2></div>' +
          '<div class="fg-head-acts">' +
            '<button type="button" class="btn gold" data-fg="play-ai">Play vs AI</button>' +
            '<button type="button" class="btn" data-fg="play-local">Pass &amp; Play</button>' +
            '<button type="button" class="btn" data-fg="save">Save</button>' +
            '<button type="button" class="btn ghost" data-go="back">← Back</button>' +
          '</div>' +
        '</header>' +
        '<div id="fg-status" class="fg-status"' + (S.status ? "" : " hidden") + '>' + esc(S.status) + '</div>' +
        '<nav class="fg-tabs" role="tablist">' +
          '<button type="button" class="fg-tab' + (S.tab === "arcade" ? " on" : "") + '" data-fg="tab:arcade">Arcade &amp; Saves</button>' +
          '<button type="button" class="fg-tab' + (S.tab === "map" ? " on" : "") + '" data-fg="tab:map">Map &amp; Units</button>' +
          '<button type="button" class="fg-tab' + (S.tab === "rules" ? " on" : "") + '" data-fg="tab:rules">Rules &amp; Mode</button>' +
          '<button type="button" class="fg-tab' + (S.tab === "triggers" ? " on" : "") + '" data-fg="tab:triggers">Triggers (' + sc.triggers.length + ')</button>' +
        '</nav>' +
        '<div class="fg-body">' + body + '</div>' +
      '</div>';

    if (S.tab === "map") {
      bindCanvasEvents();
      drawCanvas();
    }
  }

  function launchCurrent(mode, customSc) {
    const sc = sanitizeScenario(customSc || S.sc);
    if (typeof root.OnyxForgeLaunch === "function") {
      root.OnyxForgeLaunch(sc, { mode: mode === "local" ? "local" : "ai" });
    } else {
      setStatus("Game engine not ready yet.");
    }
  }

  // ---- Delegated Events ----
  function bindRootEvents() {
    const mount = document.getElementById("forge-root");
    if (!mount || mount._fgInit) return;
    mount._fgInit = true;

    mount.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fg]");
      if (!btn) return;
      const act = btn.getAttribute("data-fg");
      const [cmd, arg, arg2] = act.split(":");

      if (cmd === "tab") { S.tab = arg; S.pickTarget = null; renderForge(); return; }
      if (cmd === "play-ai") { launchCurrent("ai"); return; }
      if (cmd === "play-local") { launchCurrent("local"); return; }
      if (cmd === "save") { S.sc = saveScenario(S.sc); setStatus("Saved \"" + S.sc.name + "\" to your Arcade library."); renderForge(); return; }
      if (cmd === "new-blank") { S.sc = makeBlankScenario(15, 17); S.undo = []; S.tab = "map"; setStatus("Created a fresh 15×17 map."); renderForge(); return; }
      if (cmd === "play-preset" || cmd === "play-preset-local") {
        const p = PRESETS.find((x) => x.id === arg);
        if (p) launchCurrent(cmd === "play-preset-local" ? "local" : "ai", p);
        return;
      }
      if (cmd === "remix-preset") {
        const p = PRESETS.find((x) => x.id === arg);
        if (p) { S.sc = clone(p); S.sc.id = uid("map"); S.sc.name = p.name + " (Remix)"; S.undo = []; S.tab = "map"; setStatus("Loaded remix of \"" + p.name + "\"."); renderForge(); }
        return;
      }
      if (cmd === "play-saved") {
        const m = listSaved().find((x) => x.id === arg);
        if (m) launchCurrent("ai", m);
        return;
      }
      if (cmd === "edit-saved") {
        const m = listSaved().find((x) => x.id === arg);
        if (m) { S.sc = clone(m); S.undo = []; S.tab = "map"; setStatus("Editing \"" + m.name + "\"."); renderForge(); }
        return;
      }
      if (cmd === "del-saved") {
        deleteScenario(arg); setStatus("Deleted saved map."); renderForge(); return;
      }
      if (cmd === "copy-saved" || cmd === "export-code") {
        const target = cmd === "copy-saved" ? listSaved().find((x) => x.id === arg) : S.sc;
        if (!target) return;
        const code = encodeCode(target);
        const box = document.getElementById("fg-code-box");
        if (box) box.value = code;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        setStatus("Share code generated (" + code.length + " chars) & copied!");
        return;
      }
      if (cmd === "import-code") {
        const box = document.getElementById("fg-code-box");
        const res = decodeCode(box ? box.value : "");
        if (!res.ok) { setStatus(res.error); return; }
        S.sc = res.scenario; S.sc.id = uid("map"); S.undo = []; S.tab = "map";
        setStatus("Imported \"" + S.sc.name + "\"! Ready to edit or play.");
        renderForge();
        return;
      }
      if (cmd === "size") {
        const newCols = +arg === 19 ? 19 : 15;
        if (newCols !== S.sc.cols) {
          pushUndo();
          const blank = makeBlankScenario(newCols, newCols === 19 ? 23 : 17);
          blank.name = S.sc.name; blank.author = S.sc.author; blank.desc = S.sc.desc;
          blank.rules = clone(S.sc.rules);
          S.sc = blank;
          setStatus("Resized map to " + blank.cols + "×" + blank.rows + ".");
          renderForge();
        }
        return;
      }
      if (cmd === "mirror") { S.mirror = arg; renderForge(); return; }
      if (cmd === "undo") { if (S.undo.length) { S.sc = S.undo.pop(); renderForge(); } return; }
      if (cmd === "clear") {
        pushUndo();
        S.sc.tiles = makeBlankTiles(S.sc.cols, S.sc.rows, ".");
        S.sc.overlays = []; S.sc.units = []; S.sc.relics = [];
        setStatus("Cleared battlefield.");
        renderForge(); return;
      }
      if (cmd === "cat") {
        S.brushCat = arg;
        if (arg === "ter" && !S.brushId.startsWith("t:") && !S.brushId.startsWith("ov:") && S.brushId !== "u:heart") S.brushId = "t:f";
        if (arg === "unit" && !UNIT_BRUSHES.includes(S.brushId)) S.brushId = "shield";
        if (arg === "relic" && !VALID_RELICS.includes(S.brushId)) S.brushId = "sunblade";
        renderForge(); return;
      }
      if (cmd === "b-ter") { S.brushCat = "ter"; S.brushId = act.slice(6); renderForge(); return; }
      if (cmd === "b-unit") { S.brushCat = "unit"; S.brushId = arg; renderForge(); return; }
      if (cmd === "b-relic") { S.brushCat = "relic"; S.brushId = arg; renderForge(); return; }
      if (cmd === "team") { S.team = arg; renderForge(); return; }
      if (cmd === "mut") {
        const i = S.sc.rules.muts.indexOf(arg);
        if (i >= 0) S.sc.rules.muts.splice(i, 1); else S.sc.rules.muts.push(arg);
        renderForge(); return;
      }
      if (cmd === "tr-add") {
        S.sc.triggers.push(sanitizeTrigger({ id: uid("tr"), name: "New Trigger", when: { type: "turn", turn: 3 }, then: { type: "banner", text: "Reinforcements approach!" } }, S.sc.cols, S.sc.rows, S.sc.triggers.length));
        renderForge(); return;
      }
      if (cmd === "tpl") {
        const tpl = TRIGGER_TEMPLATES[+arg];
        if (tpl) { S.sc.triggers.push(sanitizeTrigger(tpl.make(S.sc), S.sc.cols, S.sc.rows, S.sc.triggers.length)); renderForge(); }
        return;
      }
      if (cmd === "tr-en") {
        const tr = S.sc.triggers.find((x) => x.id === arg);
        if (tr) { tr.enabled = !tr.enabled; renderForge(); }
        return;
      }
      if (cmd === "tr-once") {
        const tr = S.sc.triggers.find((x) => x.id === arg);
        if (tr) { tr.once = !tr.once; renderForge(); }
        return;
      }
      if (cmd === "tr-del") {
        S.sc.triggers = S.sc.triggers.filter((x) => x.id !== arg);
        renderForge(); return;
      }
      if (cmd === "pick") {
        S.pickTarget = { trId: arg, field: arg2 };
        S.tab = "map";
        renderForge(); return;
      }
      if (cmd === "cancel-pick") {
        S.pickTarget = null; S.tab = "triggers"; renderForge(); return;
      }
    });

    const onInput = (e) => {
      const el = e.target;
      if (el.hasAttribute("data-fg-in")) {
        const k = el.getAttribute("data-fg-in");
        const v = el.value;
        if (k === "name") S.sc.name = v.slice(0, 48);
        else if (k === "author") S.sc.author = v.slice(0, 32);
        else if (k === "desc") S.sc.desc = v.slice(0, 180);
        else if (k === "rules.pFac") S.sc.rules.pFac = v;
        else if (k === "rules.eFac") S.sc.rules.eFac = v;
        else if (k === "rules.diff") S.sc.rules.diff = v;
        else if (k === "rules.winMode") { S.sc.rules.winMode = v; S.sc.rules.winTarget = WIN_META[v].def || 8; renderForge(); }
        else if (k === "rules.winTarget") S.sc.rules.winTarget = +v || 1;
        else if (k === "rules.gold") S.sc.rules.gold = clamp(+v || 0, 0, 500);
        else if (k === "rules.prov") S.sc.rules.prov = clamp(+v || 0, 0, 500);
        else if (k === "rules.turnLimit") S.sc.rules.turnLimit = +v ? clamp(+v, 5, 50) : 0;
        else if (k === "rules.fog") S.sc.rules.fog = v !== "off";
        else if (k === "rules.lighting") S.sc.rules.lighting = v;
        else if (k === "rules.weather") S.sc.rules.weather = VALID_WEATHERS.includes(v) ? v : "clear";
        return;
      }
      if (el.hasAttribute("data-tr-id")) {
        const id = el.getAttribute("data-tr-id");
        const k = el.getAttribute("data-tr-k");
        const tr = S.sc.triggers.find((x) => x.id === id);
        if (!tr) return;
        const v = el.value;
        if (k === "name") tr.name = v.slice(0, 48);
        else if (k === "when.type") { tr.when = { type: v, turn: 3, c: Math.floor(S.sc.cols / 2), r: Math.floor(S.sc.rows / 2) }; renderForge(); }
        else if (k === "when.turn") tr.when.turn = clamp(+v || 1, 1, 50);
        else if (k === "when.c") tr.when.c = clamp(+v || 0, 0, S.sc.cols - 1);
        else if (k === "when.r") tr.when.r = clamp(+v || 0, 0, S.sc.rows - 1);
        else if (k === "then.type") {
          tr.then = { type: v, side: "e", unitType: "shield", count: 2, c: Math.floor(S.sc.cols / 2), r: Math.floor(S.sc.rows / 2), text: "A scenario event unfolds!", amount: 40, relic: "sunblade", mode: "off", weather: "storm" };
          renderForge();
        }
        else if (k === "then.side") tr.then.side = v;
        else if (k === "then.unitType") tr.then.unitType = v;
        else if (k === "then.count") tr.then.count = clamp(+v || 1, 1, 4);
        else if (k === "then.c") tr.then.c = clamp(+v || 0, 0, S.sc.cols - 1);
        else if (k === "then.r") tr.then.r = clamp(+v || 0, 0, S.sc.rows - 1);
        else if (k === "then.text") tr.then.text = v.slice(0, 140);
        else if (k === "then.amount") tr.then.amount = clamp(+v || 5, 5, 500);
        else if (k === "then.relic") tr.then.relic = v;
        else if (k === "then.mode") tr.then.mode = v;
        else if (k === "then.weather") tr.then.weather = ["clear", "mist", "storm", "moonlit"].includes(v) ? v : "storm";
      }
    };
    mount.addEventListener("change", onInput);
    mount.addEventListener("input", onInput);
  }

  function open(tab) {
    if (tab) S.tab = tab;
    S.status = "";
    bindRootEvents();
    renderForge();
  }

  root.OnyxForge = {
    SAVE_KEY, CODE_PREFIX, PRESETS, WIN_META, TRIGGER_TEMPLATES,
    makeBlankScenario, sanitizeScenario, encodeCode, decodeCode,
    listSaved, saveScenario, deleteScenario, open, renderForge,
    _state: S
  };
})(typeof window !== "undefined" ? window : globalThis);
