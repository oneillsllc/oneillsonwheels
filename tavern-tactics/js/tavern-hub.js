/* OT² 6.0 — O'Neill's Tavern Hub (Story Campaign) */
(function () {
  "use strict";

  const HUB_KEY = "onyx_hub_v1";
  const HERO_LEVELS = [0, 60, 150, 270, 420];
  const CH_XP_CAP = [60, 150, 270, 420];

  const UPGRADES = [
    {
      id: "steel", name: "Tempered Steel", icon: "⚔", max: 2, costs: [55, 95],
      short: "+1 Attack / rank",
      desc: "Sharpened blades and balanced staves: +1 Attack per rank for all your units in Story chapters."
    },
    {
      id: "shields", name: "Reinforced Shields", icon: "⛨", max: 2, costs: [55, 95],
      short: "+1 Armor / rank",
      desc: "Iron-rimmed oak shields and layered mail: +1 Armor per rank for all your units in Story chapters."
    },
    {
      id: "quarters", name: "Veteran Quarters", icon: "⌂", max: 2, costs: [50, 85],
      short: "+2 Max HP & +1 Supply / rank",
      desc: "Warm bunks above the taproom: +2 Max HP to all your troops & hero and +1 Supply cap per rank."
    },
    {
      id: "ledger", name: "Quartermaster's Ledger", icon: "▤", max: 2, costs: [45, 80],
      short: "+4 Start Gold & +2 Prov/turn",
      desc: "Tighter tavern bookkeeping: +4 starting Gold and +2 Provisions each turn per rank."
    },
    {
      id: "banner", name: "Tavern Banner", icon: "⚑", max: 2, costs: [65, 110],
      short: "+20% Gold & +1 Ch.2+ Troop",
      desc: "Fly O'Neill's emerald standard: +20% Campaign Gold per rank and +1 starting troop in Chapters 2+."
    }
  ];

  const MEALS = [
    {
      id: "stew", name: "Hearty Tavern Stew", icon: "♨", cost: 25,
      short: "+3 Max HP (all starting units)",
      desc: "Chef O'Neill's slow-simmered pot: +3 Max HP to your Hero and every starting troop."
    },
    {
      id: "ale", name: "Spiced Road Ale", icon: "⚱", cost: 25,
      short: "+1 Move on Turn 1",
      desc: "A brisk draft for the road: +1 Movement on Turn 1 for every unit in your warband."
    },
    {
      id: "rations", name: "Iron Rations", icon: "❖", cost: 20,
      short: "+25 Start Gold & +8 Prov",
      desc: "Packed saddlebags from the cellar: +25 starting Gold and +8 starting Provisions."
    },
    {
      id: "pint", name: "Lucky Pint", icon: "☘", cost: 30,
      short: "+1 to Hit (first attack)",
      desc: "Raise a glass before the dice fly: +1 to hit on every unit's first attack of the chapter."
    },
    {
      id: "cider", name: "Arcane Cider", icon: "✦", cost: 30,
      short: "Hero +20 XP & +1 Atk Turn 1",
      desc: "Golden orchard draught infused with herbs: Hero starts with +20 XP and +1 Attack on Turn 1."
    }
  ];

  const RENOWN_RANKS = [
    { min: 0, title: "Hearth Regular" },
    { min: 50, title: "Table Captain" },
    { min: 110, title: "Road Warden" },
    { min: 180, title: "Local Legend" },
    { min: 260, title: "Tavern Champion" },
    { min: 350, title: "Realm Champion" }
  ];

  const MAGE_ELEM_LABELS = {
    fire: "Fire", frost: "Frost", light: "Lightning", holy: "Holy", shadow: "Shadow"
  };

  const REGULARS = {
    humans: [
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The brewer's cart is axle-deep at the Millrace. Grab a bowl of Hearty Stew or Spiced Road Ale before you march — shields up on the ford!" },
      { who: "Old Barnaby", role: "Hearth Regular", line: "Heard the Ironjaw drums from Hearthhill already. Reinforced Shields at the Smithy Bench will keep your line standing through five nights." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Lantern Isle is a twelve-turn siege in the fog. Pack Iron Rations or upgrade the Quartermaster's Ledger so your cooks never run dry." },
      { who: "Captain Brann", role: "Hearthguard", line: "The Troll King sits on the Mother Lode. Bring Tempered Steel, a leveled Hero, and Lucky Pint for that opening volley." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The Long Table is full and the cellar's stocked! Replay any chapter for 3-star medals or test a new Hero class from the table." }
    ],
    elves: [
      { who: "Scout Ilsa", role: "Road Ranger", line: "Wren's lantern went dark in the Mire. Spiced Road Ale gets your scouts across the marsh a full hex faster on Turn 1." },
      { who: "Old Barnaby", role: "Hearth Regular", line: "The Thornwood paths twist tight against Orcs. Veteran Quarters gives your slender bows enough HP to trade blows." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Holding Hearthhill's beacon against the Hearthguard takes grit — Reinforced Shields and an attuned Mage make quick work of their line." },
      { who: "Elder Sael", role: "Moonwell Sage", line: "Under the Old Hills waits the Troll King. Spend your Campaign Gold at the Smithy and brew Arcane Cider so your Hero opens strong." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The Greenwood sings again, and there's always an emerald booth waiting for you here at O'Neill's!" }
    ],
    orcs: [
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "Ironjaw warbands eat twice as fast as they march! Tempered Steel turns every axe swing on Hearthhill into a crater." },
      { who: "Old Barnaby", role: "Hearth Regular", line: "That cheese cart at the Millrace is heavy and the dead are creeping up. Spiced Road Ale lets your bruisers seize the bridge first." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Elves hide deep in the Thornwood. Veteran Quarters and Lucky Pint help your frontline smash straight through their ambushes." },
      { who: "Grom the Kettle-Boss", role: "Camp Cook", line: "Lantern Isle is the grand feast! Upgrade the Tavern Banner for extra troops and grab Iron Rations before the mist rolls in." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "Never seen a warband clear the pantry that fast — try a 3-star replay if you're still hungry!" }
    ],
    undead: [
      { who: "Old Barnaby", role: "Hearth Regular", line: "Boats without oars off Lantern Isle... eerie business. Reinforced Shields and Hearty Stew keep your vanguard intact at the landing." },
      { who: "Scout Ilsa", role: "Road Ranger", line: "The Greenwood's archers guard the Mire tight. Spiced Road Ale closes the gap before their arrows can pin you down." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Orcs in the Thornwood hit hard in close quarters. Tempered Steel and Arcane Cider give your Hero the edge to break their center." },
      { who: "The Lich Sommelier", role: "Hollow Court", line: "The Last Course awaits on the Mother Lode. Max out your Smithy upgrades — the Hearthguard will not yield the hoard lightly." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "Even the Hollow Court knows a good hearth when they see one. Pull up a chair and chase those 3-star seals!" }
    ],
    dwarves: [
      { who: "Thane Torin", role: "Hold Commander", line: "Goblin toll-gates on Hearthhill! Reinforced Shields at the Smithy Bench will let our shieldwall laugh off their bolts." },
      { who: "Old Barnaby", role: "Hearth Regular", line: "The Hold's stout-keg wagon is stuck at the Millrace with Orcs sniffing around. Spiced Road Ale gets your escorts across first." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Dragonborn on Lantern Isle hit hard and hot. Pack Iron Rations or your Deepforge Ale & Pie before you hold those causeways." },
      { who: "Thane Torin", role: "Hold Commander", line: "The Mother Lode waits beneath the Troll King. Bring Runed Iron, Tempered Steel, and a leveled Hero for the final strike." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The Deep Anvil rings loud and the stout is flowing! Replay any chapter for 3-star medals whenever you want a rematch." }
    ],
    lizardfolk: [
      { who: "Old Barnaby", role: "Hearth Regular", line: "Hollow Court cages in the Mire... nasty work. Sunscales move fast through reeds, and Spiced Road Ale makes you even quicker." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Hearthguard shields hold the Sunken Ford tight. Tempered Steel and Lucky Pint help your spears punch straight through plate." },
      { who: "Bayou Skiffman", role: "Marsh Guide", line: "Goblin barges are crowding Lantern Isle. Sip Bayou Reed Broth at the Hearth so your defenders outlast twelve turns of scrap." },
      { who: "Chieftain Vex", role: "Sunscale Leader", line: "Dragonborn want the Troll King's hoard. Forge Sunscale Edge at the Smithy and bring a leveled Hero into the caves." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The bayou is calm and the broth pot's always hot! Replay any chapter for 3-star honors." }
    ],
    dragonborn: [
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "Ironjaw drums on Hearthhill! Hearty Stew and Reinforced Shields will keep your flame-bearers standing five full nights." },
      { who: "Old Barnaby", role: "Hearth Regular", line: "No tavern inside the Thornwood Maze — only the troops you bring. Veteran Quarters and Arcane Cider make every warrior count." },
      { who: "Mira the Cellar-Keep", role: "Quartermaster", line: "Dwarven shields march on Lantern Isle. Goldflame Roast at the Hearth gives your line the grit to hold all four causeways." },
      { who: "Drake-Lord Kael", role: "Aerie Commander", line: "The Hollow Court marches on the Troll King's hoard. Equip Drakescale Plate and strike before the dead claim the hills." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "The Old Crown shines over O'Neill's! Try a 3-star replay or test a new Hero class at the table." }
    ],
    goblins: [
      { who: "Tinker Boss Zik", role: "Guild Boss", line: "That cheese wagon at the Millrace practically begged to be borrowed! Spiced Road Ale helps our crew zip right past the Hearthguard." },
      { who: "Old Barnaby", role: "Hearth Regular", line: "Sunscales guard the Mire tight. Grab Hearty Stew or Lucky Pint before you spring your scout from those reeds." },
      { who: "Guild Fence", role: "Tinker Broker", line: "No tavern in the Thornwood Maze, just dwarven shields and shiny blueprints. Pack Scavenger's Mystery Skewer for the heist!" },
      { who: "Tinker Boss Zik", role: "Guild Boss", line: "The Troll King's gold pile! Bolt on Jagged Tinkering at the Smithy and snag the biggest score in the realm." },
      { who: "Chef O'Neill", role: "Tavern Keeper", line: "Can't believe you actually tipped after the heist! Replay any chapter for 3-star trophies whenever the itch strikes." }
    ]
  };

  // ---- OT² 6.2: Living Tavern Hub — Chapter Trophies, Rescued Allies & Chapter Unlocks (Story-only) ----
  const TROPHIES = {
    elves: [
      { icon: "🏮", name: "Wren's Mire Lantern", perk: "Wren joins the Tavern & deploys with you in Ch. 2–4 (0 supply)" },
      { icon: "🌳", name: "Thornwood Heartwood", perk: "Unlocks the Moonberry Venison Hearth dish" },
      { icon: "📯", name: "Hearthhill Signal Horn", perk: "Unlocks the Elven Starsteel Smithy blueprint" },
      { icon: "♛", name: "Crown of the Moss King", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    humans: [
      { icon: "🧀", name: "The Brewer's Cheese Wheel", perk: "Brewer's Cart Guild joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🏮", name: "Hearthhill Beacon Lantern", perk: "Unlocks the Beacon-Fire Hearth Roast Hearth dish" },
      { icon: "🛶", name: "Lantern Isle Oar", perk: "Unlocks the Isle-Tempered Plate Smithy blueprint" },
      { icon: "♛", name: "Troll King's Hoard Key", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    orcs: [
      { icon: "🍖", name: "Hearthhill Ham Skewer", perk: "Camp Cook joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🛢", name: "Captured Cheese Cask", perk: "Unlocks the Cask-Aged Cheese Fondue Hearth dish" },
      { icon: "🪓", name: "Thornwood Trophy Axe", perk: "Unlocks the Thornwood Whetstone Smithy blueprint" },
      { icon: "♛", name: "Lantern Isle Anchor", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    undead: [
      { icon: "⚱", name: "Hollow Court Chalice", perk: "Bone Sommelier joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "💀", name: "Mire Lantern Skull", perk: "Unlocks the Grave-Lantern Bone Broth Hearth dish" },
      { icon: "🌱", name: "Thornwood Root Staff", perk: "Unlocks the Grave-Root Lacquer Smithy blueprint" },
      { icon: "♛", name: "Sovereign's Bone Crown", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    dwarves: [
      { icon: "⚒", name: "High Road Milestone", perk: "Anvil Guild Quartermaster joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🍺", name: "Runed Stout Keg", perk: "Unlocks the Deepforge Ale & Pie Hearth dish" },
      { icon: "⛨", name: "Lake-Quenched Anvil", perk: "Unlocks the Runed Iron Smithy blueprint" },
      { icon: "♛", name: "Deephold Crown", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    lizardfolk: [
      { icon: "🌿", name: "Mire-Reed Charm", perk: "Bayou Skiffman joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🍲", name: "Sunken Ford Ladle", perk: "Unlocks the Bayou Reed Broth Hearth dish" },
      { icon: "✦", name: "Sunscale Flint", perk: "Unlocks the Sunscale Edge Smithy blueprint" },
      { icon: "♛", name: "Crown of the Bayou", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    dragonborn: [
      { icon: "🔥", name: "Hearthhill Ember-Brazier", perk: "Highland Herald joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🍖", name: "Thornwood Flame-Spit", perk: "Unlocks the Goldflame Roast Hearth dish" },
      { icon: "⛨", name: "Tempest Scale-Mail", perk: "Unlocks the Drakescale Plate Smithy blueprint" },
      { icon: "♛", name: "Ember Crown", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ],
    goblins: [
      { icon: "⚙", name: "Borrowed Cheese Wheel", perk: "Guild Fence joins the bar · +15 starting gold in Ch. 2–4" },
      { icon: "🍢", name: "Bog-Spiced Skewer", perk: "Unlocks the Scavenger's Mystery Skewer Hearth dish" },
      { icon: "🔧", name: "Thornwood Sprocket", perk: "Unlocks the Jagged Tinkering Smithy blueprint" },
      { icon: "♛", name: "Crown of the Grand Heist", perk: "Campaign Champion crest & +50g Victory Purse on replays" }
    ]
  };
  const GUESTS = {
    elves: { who: "Wren the Ranger", role: "Mire Scout · Joined after Ch. 1", icon: "🏹",
      line: "Told you I owed the bar three rounds. Keep my lantern lit—I'll watch the tree line for you.",
      claim: "Claim Wren's Three Rounds (+35g & Free Meal)", badge: "★ Wren the Ranger deploys with you (0 supply)" },
    humans: { who: "Brewer's Cart Guild", role: "Brewers · Joined after Ch. 1", icon: "🍺",
      line: "You pulled our cheese cart out of the Millrace — the Guild drinks here now, and we'll bankroll your next march.",
      claim: "Claim Round (+35g)", badge: "★ Brewer's Cart Guild: +15 starting gold in Ch. 2–4" },
    orcs: { who: "Camp Cook", role: "Horde Cook · Joined after Ch. 1", icon: "🍖",
      line: "Ham skewer for the champion! The Camp Cook keeps the fire going — and a fat purse for the next feast.",
      claim: "Claim Round (+35g)", badge: "★ Camp Cook: +15 starting gold in Ch. 2–4" },
    undead: { who: "Bone Sommelier", role: "Hollow Court · Joined after Ch. 1", icon: "🍷",
      line: "A fine vintage, aged in the crypt. The Bone Sommelier pours for the Court — and tips generously.",
      claim: "Claim Round (+35g)", badge: "★ Bone Sommelier: +15 starting gold in Ch. 2–4" },
    dwarves: { who: "Anvil Guild Quartermaster", role: "Hold Brewers · Joined after Ch. 1", icon: "⚒",
      line: "You held the High Road tollgate against those gear-snatchers — the Hold's kegs are open, and our purse backs your next march.",
      claim: "Claim Round (+35g)", badge: "★ Anvil Guild Quartermaster: +15 starting gold in Ch. 2–4" },
    lizardfolk: { who: "Bayou Skiffman", role: "Marsh Guide · Joined after Ch. 1", icon: "🛶",
      line: "You pulled our scout out of the dead reeds — my skiff runs dry coin from the river bends to your warband.",
      claim: "Claim Round (+35g)", badge: "★ Bayou Skiffman: +15 starting gold in Ch. 2–4" },
    dragonborn: { who: "Highland Herald", role: "Aerie Envoy · Joined after Ch. 1", icon: "🔥",
      line: "The beacon blazes with drake-fire again! The Aerie sends tribute gold to keep your banners soaring.",
      claim: "Claim Round (+35g)", badge: "★ Highland Herald: +15 starting gold in Ch. 2–4" },
    goblins: { who: "Guild Fence", role: "Tinker Broker · Joined after Ch. 1", icon: "⚙",
      line: "Best cheese heist since last Tuesday! I fenced the spare wheels — take your cut before the next job.",
      claim: "Claim Round (+35g)", badge: "★ Guild Fence: +15 starting gold in Ch. 2–4" }
  };
  const SIG_MEALS = {
    elves: { name: "Moonberry Venison", icon: "🍖", desc: "Wren's own Thornwood recipe: moonberries and smoked venison." },
    humans: { name: "Beacon-Fire Hearth Roast", icon: "🔥", desc: "Slow-roasted over the Hearthhill beacon coals." },
    orcs: { name: "Cask-Aged Cheese Fondue", icon: "🧀", desc: "Melted from the captured cheese cask." },
    undead: { name: "Grave-Lantern Bone Broth", icon: "🍲", desc: "Simmered by mire-lantern light." },
    dwarves: { name: "Deepforge Ale & Pie", icon: "🥧", desc: "Hearty holdfast mutton pie chased with dark runed stout." },
    lizardfolk: { name: "Bayou Reed Broth", icon: "🍲", desc: "Steaming river-herb broth simmered with sweet reeds and spice." },
    dragonborn: { name: "Goldflame Roast", icon: "🍖", desc: "Char-seared highland haunch glazed with spiced honey and ember-pepper." },
    goblins: { name: "Scavenger's Mystery Skewer", icon: "🍢", desc: "Sizzling mystery meat on a sharpened gear-spoke. Surprisingly delicious!" }
  };
  const BLUEPRINTS = {
    elves: { name: "Elven Starsteel", icon: "✦", cost: 70, short: "+1 Attack for all bows & Hero",
      desc: "Starsteel arrowheads folded under the Hearthhill horn's call: +1 Attack for all your bows and your Hero in Story chapters.", targets: ["bow", "hero"] },
    humans: { name: "Isle-Tempered Plate", icon: "⛨", cost: 70, short: "+1 Armor for all your units",
      desc: "Plate quenched in Lantern Isle's lake water: +1 Armor for all your units in Story chapters.", targets: "ac" },
    orcs: { name: "Thornwood Whetstone", icon: "🪓", cost: 70, short: "+1 Attack for all your units",
      desc: "Honed on the Thornwood Trophy Axe's stone: +1 Attack for all your units in Story chapters.", targets: "atk" },
    undead: { name: "Grave-Root Lacquer", icon: "✦", cost: 70, short: "+1 Armor for all your units",
      desc: "Lacquer drawn from Thornwood roots: +1 Armor for all your units in Story chapters.", targets: "ac" },
    dwarves: { name: "Runed Iron", icon: "⚒", cost: 70, short: "+1 Armor for all your units",
      desc: "Iron quenched in Lantern Isle's cold waters and stamped with Hold runes: +1 Armor for all your units in Story chapters.", targets: "ac" },
    lizardfolk: { name: "Sunscale Edge", icon: "✦", cost: 70, short: "+1 Attack for all your units",
      desc: "Sun-baked obsidian flakes lashed to every spear and dart: +1 Attack for all your units in Story chapters.", targets: "atk" },
    dragonborn: { name: "Drakescale Plate", icon: "⛨", cost: 70, short: "+1 Armor for all your units",
      desc: "Overlapping gilded scales tempered in lake-storm lightning: +1 Armor for all your units in Story chapters.", targets: "ac" },
    goblins: { name: "Jagged Tinkering", icon: "🔧", cost: 70, short: "+1 Attack for all your units",
      desc: "Clockwork springs and jagged scrap bolted onto every blade and bolt: +1 Attack for all your units in Story chapters.", targets: "atk" }
  };
  const SIG_COST = 35;
  function trophiesFor(fac) { return TROPHIES[fac] || TROPHIES.humans; }
  function sigMeal(fac) { const m = SIG_MEALS[fac] || SIG_MEALS.humans; return { id: "sig", name: m.name, icon: m.icon, cost: SIG_COST, short: "+3 Max HP & +1 Move on Turn 1", desc: m.desc + " +3 Max HP to your Hero and every starting troop, and +1 Movement on Turn 1.", sig: true }; }
  function blueprint(fac) { return BLUEPRINTS[fac] || BLUEPRINTS.humans; }

  let activeStation = "board";
  let _ctx = null;

  function readAll() {
    try {
      const raw = localStorage.getItem(HUB_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) { return {}; }
  }

  function writeAll(all) {
    try { localStorage.setItem(HUB_KEY, JSON.stringify(all)); } catch (e) {}
  }

  function defaultFacState(fac, doneCount, defCls, defElem) {
    const n = Math.max(0, doneCount || 0);
    const chStats = {};
    for (let i = 0; i < n; i++) chStats[i] = { wins: 1, stars: 1, bestTurns: null };
    return {
      claimedRounds: {},
      gold: 40 + n * 45,
      renown: n * 35,
      heroCls: defCls || "warrior",
      mageElem: defElem || "fire",
      heroXp: Math.min(420, n * 55),
      upgrades: { steel: 0, shields: 0, quarters: 0, ledger: 0, banner: 0 },
      meal: null,
      chStats: chStats,
      tt: window.OnyxTavernTime ? window.OnyxTavernTime.ensureState(null) : null,
      lastSummary: null
    };
  }

  function getState(fac, opts) {
    const all = readAll();
    const done = opts && typeof opts.done === "number" ? opts.done : 0;
    const defCls = (opts && opts.defCls) || "warrior";
    const defElem = (opts && opts.defElem) || "fire";
    if (!all[fac]) {
      all[fac] = defaultFacState(fac, done, defCls, defElem);
      writeAll(all);
    } else {
      const s = all[fac];
      if (!s.upgrades) s.upgrades = { steel: 0, shields: 0, quarters: 0, ledger: 0, banner: 0 };
      if (!s.claimedRounds || typeof s.claimedRounds !== "object") s.claimedRounds = {}; // 6.2 backfill
      if (!s.chStats) s.chStats = {};
      if (typeof s.gold !== "number") s.gold = 40;
      if (typeof s.renown !== "number") s.renown = 0;
      if (typeof s.heroXp !== "number") s.heroXp = 0;
      if (!s.heroCls) s.heroCls = defCls;
      if (!s.mageElem) s.mageElem = defElem;
      let changed = false;
      for (let i = 0; i < done; i++) {
        if (!s.chStats[i]) {
          s.chStats[i] = { wins: 1, stars: 1, bestTurns: null };
          s.gold += 45;
          s.renown += 35;
          changed = true;
        }
      }
      if (changed) writeAll(all);
    }
    if (window.OnyxTavernTime) {
      const hadTt = !!(all[fac].tt && all[fac].tt.activeEventId);
      all[fac].tt = window.OnyxTavernTime.ensureState(all[fac].tt);
      if (!hadTt) writeAll(all);
    }
    return all[fac];
  }

  function updateState(fac, mutator, opts) {
    const all = readAll();
    if (!all[fac]) all[fac] = getState(fac, opts);
    mutator(all[fac]);
    writeAll(all);
    return all[fac];
  }

  function renownRank(renown) {
    let title = RENOWN_RANKS[0].title;
    for (const r of RENOWN_RANKS) {
      if ((renown || 0) >= r.min) title = r.title;
    }
    return title;
  }

  function heroLevel(xp) {
    const x = Math.max(0, Math.min(420, xp || 0));
    let lv = 1;
    while (lv < 5 && x >= HERO_LEVELS[lv]) lv++;
    const curFloor = HERO_LEVELS[lv - 1];
    const nextCap = lv < 5 ? HERO_LEVELS[lv] : HERO_LEVELS[4];
    const pct = lv >= 5 ? 100 : Math.round(((x - curFloor) / (nextCap - curFloor)) * 100);
    return { lv: lv, xp: x, curFloor: curFloor, nextCap: nextCap, pct: pct };
  }

  function mealById(id, fac) { if (id === "sig") return sigMeal(fac || (_ctx && _ctx.storyFac) || "humans"); return MEALS.find(function (m) { return m.id === id; }) || null; }
  function upgradeById(id) { return UPGRADES.find(function (u) { return u.id === id; }) || null; }

  function prepareLaunch(fac, chIdx, opts) {
    let snap = null;
    const doneN = opts && typeof opts.done === "number" ? opts.done : 0;
    updateState(fac, function (s) {
      const cap = CH_XP_CAP[Math.min(CH_XP_CAP.length - 1, Math.max(0, chIdx))] || 420;
      const ttMods = (window.OnyxTavernTime && s.tt) ? window.OnyxTavernTime.battleMods(s.tt, { consume: true }) : null;
      snap = {
        fac: fac,
        chIdx: chIdx,
        heroCls: s.heroCls || "warrior",
        mageElem: s.mageElem || "fire",
        startXp: Math.min(s.heroXp || 0, cap),
        steel: (s.upgrades && s.upgrades.steel) || 0,
        shields: (s.upgrades && s.upgrades.shields) || 0,
        quarters: (s.upgrades && s.upgrades.quarters) || 0,
        ledger: (s.upgrades && s.upgrades.ledger) || 0,
        banner: (s.upgrades && s.upgrades.banner) || 0,
        meal: s.meal || null,
        // 6.2: chapter unlocks, read from saved progress (opts.done) so players who already cleared chapters get them.
        done: doneN,
        wren: fac === "elves" && chIdx >= 1 && doneN >= 1,
        allyGold: fac !== "elves" && chIdx >= 1 && doneN >= 1 ? 15 : 0,
        starsteel: !!(s.blueprints && s.blueprints.bp),
        bpTargets: blueprint(fac).targets,
        champ: doneN >= 4,
        ttMods: ttMods
      };
      s.meal = null;
      s.lastSummary = null;
    }, opts);
    return snap;
  }

  function recordResult(fac, chIdx, info, opts) {
    let reward = null;
    updateState(fac, function (s) {
      const bannerRank = (s.upgrades && s.upgrades.banner) || 0;
      if (info.win) {
        const prev = s.chStats[chIdx];
        const firstClear = !prev || !prev.wins;
        const stars = Math.max(1, Math.min(3, info.stars || 1));
        const rawGold = (50 + chIdx * 20) + (firstClear ? 25 : 0) + (stars * 10);
        const purse = chIdx === 3 && !firstClear ? 50 : 0; // 6.2 Champion Victory Purse on Chapter 4 replays
        const pipBonus = (s.tt && s.tt.loyalty && s.tt.loyalty.pip >= 2) ? 15 : 0;
        const gold = Math.round(rawGold * (1 + 0.2 * bannerRank)) + pipBonus;
        const xpGain = 45 + chIdx * 20;
        const renownGain = 30 + chIdx * 15 + stars * 10;

        s.gold += gold + purse;
        s.renown += renownGain;
        s.heroXp = Math.min(420, (s.heroXp || 0) + xpGain);

        const bestTurns = prev && prev.bestTurns ? Math.min(prev.bestTurns, info.turns) : info.turns;
        const bestStars = prev && prev.stars ? Math.max(prev.stars, stars) : stars;
        s.chStats[chIdx] = { wins: ((prev && prev.wins) || 0) + 1, stars: bestStars, bestTurns: bestTurns };

        const unlockedNext = firstClear && chIdx + 1 < (info.totalCh || 4);
        const nextTitle = unlockedNext && info.nextTitle ? info.nextTitle : null;
        s.lastSummary = {
          win: true, chIdx: chIdx, chTitle: info.chTitle || ('Chapter ' + (chIdx + 1)),
          gold: gold, xp: xpGain, renown: renownGain, stars: stars, turns: info.turns,
          firstClear: firstClear, unlockedNext: unlockedNext, nextTitle: nextTitle,
          bannerBonus: bannerRank > 0 ? Math.round(bannerRank * 20) : 0,
          purse: purse
        };
        reward = s.lastSummary;
      } else {
        const gold = 20;
        s.gold += gold;
        s.lastSummary = {
          win: false, chIdx: chIdx, chTitle: info.chTitle || ('Chapter ' + (chIdx + 1)),
          gold: gold, xp: 0, renown: 0, stars: 0, turns: info.turns || 1
        };
        reward = s.lastSummary;
      }
      if (window.OnyxTavernTime) {
        s.tt = window.OnyxTavernTime.ensureState(s.tt);
        window.OnyxTavernTime.onBattleComplete(s.tt);
      }
    }, opts);
    return reward;
  }

  function buffSummaryList(hub) {
    if (!hub) return [];
    const list = [];
    if (hub.steel) list.push("Tempered Steel (+" + hub.steel + " Atk)");
    if (hub.shields) list.push("Reinforced Shields (+" + hub.shields + " Armor)");
    if (hub.quarters) list.push("Veteran Quarters (+" + (hub.quarters * 2) + " HP, +" + hub.quarters + " Sup)");
    if (hub.ledger) list.push("Quartermaster's Ledger (+" + (hub.ledger * 4) + "g, +" + (hub.ledger * 2) + " Prov/t)");
    if (hub.banner && hub.chIdx >= 1) list.push("Tavern Banner (+" + hub.banner + " troop" + (hub.banner > 1 ? "s" : "") + ")");
    const m = hub.meal ? mealById(hub.meal, hub.fac) : null;
    if (m) list.push(m.name + " (" + m.short + ")");
    if (hub.wren) list.push("Wren the Ranger deploys with you (0 supply)");
    if (hub.allyGold) list.push((GUESTS[hub.fac] || GUESTS.humans).who + " (+" + hub.allyGold + " Start Gold)");
    if (hub.starsteel) list.push(blueprint(hub.fac).name + " (" + blueprint(hub.fac).short + ")");
    if (hub.champ) list.push("Campaign Champion crest");
    return list;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function playSfx(name) { try { if (_ctx && _ctx.playSfx) _ctx.playSfx(name); } catch (e) {} }

  function resolveTavernChoice(fac, choiceId, opts) {
    if (!window.OnyxTavernTime) return { ok: false, error: "unavailable" };
    let res = { ok: false };
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt, opts && opts.rng);
      res = window.OnyxTavernTime.resolveChoice(s.tt, choiceId, { gold: s.gold, heroCls: s.heroCls || "warrior", rng: opts && opts.rng });
      if (!res.ok) return;
      s.gold = Math.max(0, s.gold + res.goldDelta);
      if (res.heroXp > 0) {
        s.heroXp = Math.min(420, (s.heroXp || 0) + res.heroXp);
        if (s.tt.nextBattle) s.tt.nextBattle.heroXp = 0;
      }
    }, opts);
    if (res.ok && _ctx && _ctx.playSfx) _ctx.playSfx(res.outcome && res.outcome.tier === "setback" ? "click" : "level");
    if (_ctx) render(_ctx);
    return res;
  }

  function buyTavernRound(fac, opts) {
    if (!window.OnyxTavernTime) return { ok: false, error: "unavailable" };
    let res = { ok: false };
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt);
      res = window.OnyxTavernTime.buyRound(s.tt, s.gold);
      if (!res.ok) return;
      s.gold = Math.max(0, s.gold + res.goldDelta);
    }, opts);
    if (res.ok && _ctx && _ctx.playSfx) _ctx.playSfx("coin");
    if (_ctx) render(_ctx);
    return res;
  }

  function chatTavernRegular(fac, charId, opts) {
    if (!window.OnyxTavernTime) return null;
    let chat = null;
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt);
      chat = window.OnyxTavernTime.chatWith(s.tt, charId);
    }, opts);
    if (_ctx && _ctx.playSfx) _ctx.playSfx("click");
    if (_ctx) render(_ctx);
    return chat;
  }


  function openTavernArc(fac, regId, opts) {
    if (!window.OnyxTavernTime) return { ok: false };
    let res = { ok: false };
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt);
      res = window.OnyxTavernTime.openArc(s.tt, regId);
    }, opts);
    if (res.ok && _ctx && _ctx.playSfx) _ctx.playSfx("click");
    if (_ctx) render(_ctx);
    return res;
  }

  function closeTavernArc(fac, opts) {
    if (!window.OnyxTavernTime) return { ok: false };
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt);
      window.OnyxTavernTime.closeArc(s.tt);
    }, opts);
    if (_ctx) render(_ctx);
    return { ok: true };
  }

  function resolveTavernArc(fac, regId, choiceId, opts) {
    if (!window.OnyxTavernTime) return { ok: false };
    let res = { ok: false };
    updateState(fac, function (s) {
      s.tt = window.OnyxTavernTime.ensureState(s.tt, opts && opts.rng);
      res = window.OnyxTavernTime.resolveArcChoice(s.tt, regId, choiceId, { heroCls: s.heroCls || "warrior", rng: opts && opts.rng });
      if (!res.ok) return;
      s.gold = Math.max(0, s.gold + (res.goldDelta || 0));
      if (res.heroXp > 0) {
        s.heroXp = Math.min(420, (s.heroXp || 0) + res.heroXp);
        if (s.tt.nextBattle) s.tt.nextBattle.heroXp = 0;
      }
    }, opts);
    if (res.ok && _ctx && _ctx.playSfx) _ctx.playSfx(res.heirloom ? "win" : "level");
    if (_ctx) render(_ctx);
    return res;
  }

  function setStation(st) {
    if (["board", "tavern", "hearth", "smithy", "table"].includes(st)) {
      activeStation = st; playSfx("click"); if (_ctx) render(_ctx);
    }
  }

  function orderMeal(fac, mealId) {
    const m = mealById(mealId, fac); if (!m || !_ctx) return;
    if (m.sig && (_ctx.done || 0) < 2) return;
    let ok = false;
    updateState(fac, function (s) {
      if (s.meal === mealId) { s.gold += (s.freeMeal === mealId ? 0 : m.cost); s.freeMeal = null; s.meal = null; ok = true; return; }
      const prev = s.meal ? mealById(s.meal, fac) : null;
      const refund = prev ? (s.freeMeal === prev.id ? 0 : prev.cost) : 0;
      s.freeMeal = null;
      if (s.gold + refund < m.cost) return;
      s.gold = s.gold + refund - m.cost;
      s.meal = mealId;
      ok = true;
    }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx(ok ? "coin" : "err"); render(_ctx);
  }

  function buyUpgrade(fac, upId) {
    const u = upgradeById(upId); if (!u || !_ctx) return;
    let ok = false;
    updateState(fac, function (s) {
      const cur = (s.upgrades && s.upgrades[upId]) || 0;
      if (cur >= u.max) return;
      const cost = u.costs[cur];
      if (s.gold < cost) return;
      s.gold -= cost; s.upgrades[upId] = cur + 1; ok = true;
    }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx(ok ? "level" : "err"); render(_ctx);
  }

  function buyBlueprint(fac) {
    if (!_ctx || (_ctx.done || 0) < 3) return;
    const bp = blueprint(fac);
    let ok = false;
    updateState(fac, function (s) {
      if (!s.blueprints) s.blueprints = {};
      if (s.blueprints.bp || s.gold < bp.cost) return;
      s.gold -= bp.cost; s.blueprints.bp = 1; ok = true;
    }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx(ok ? "level" : "err"); render(_ctx);
  }

  // 6.2: one-time celebratory round for clearing Chapter 1 (retroactive for players who already cleared it).
  function claimRound(fac) {
    if (!_ctx || (_ctx.done || 0) < 1) return;
    let ok = false;
    const key = fac + "_0";
    updateState(fac, function (s) {
      if (!s.claimedRounds || typeof s.claimedRounds !== "object") s.claimedRounds = {};
      if (s.claimedRounds[key]) return;
      s.claimedRounds[key] = true;
      s.gold += 35;
      if (fac === "elves") {
        // Free Meal: pack Hearty Tavern Stew if nothing is ordered; otherwise its 25g value in gold.
        if (!s.meal) { s.meal = "stew"; s.freeMeal = "stew"; } else s.gold += 25;
      }
      ok = true;
    }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx(ok ? "coin" : "err"); render(_ctx);
  }

  function livingHtml(fac, done, st) {
    const tr = trophiesFor(fac);
    const slots = tr.map(function (t, i) {
      const got = i < done;
      return '<div class="thub-trophy' + (got ? " got" : "") + '" title="' + esc(got ? t.name + " — " + t.perk : "Clear Chapter " + (i + 1) + " to mount this trophy") + '">' +
        '<span class="thub-trophy-ic" aria-hidden="true">' + (got ? t.icon : "◇") + '</span>' +
        '<b>' + (got ? esc(t.name) : "Ch. " + (i + 1) + " Trophy") + '</b>' +
        '<small>' + (got ? esc(t.perk) : "Clear Chapter " + (i + 1)) + '</small></div>';
    }).join("");
    const champ = done >= 4 ? '<span class="thub-champ">♛ Campaign Champion</span>' : "";
    let guest = "";
    if (done >= 1 && GUESTS[fac]) {
      const g = GUESTS[fac];
      const claimed = !!(st.claimedRounds && st.claimedRounds[fac + "_0"]);
      const btn = claimed
        ? '<span class="thub-ordered-tag">✓ Celebratory round claimed</span>'
        : '<button type="button" class="btn gold thub-sm thub-claim" data-hub="claim">' + esc(g.claim) + "</button>";
      const guestPort = fac === "elves" ? "wren" : fac;
      guest = '<div class="thub-guest"><div class="thub-guest-top"><img class="ot-portrait ot-portrait-md" src="img/portraits/' + esc(guestPort) + '.webp?v=u92" alt="' + esc(g.who) + '" loading="lazy" onerror="this.style.display=\'none\'"><div><b>' + esc(g.who) + '</b><small>' + esc(g.role) + '</small></div></div>' +
        '<blockquote>“' + esc(g.line) + '”</blockquote>' +
        '<div class="thub-ally-badge">' + esc(g.badge) + '</div>' +
        '<div class="thub-card-act">' + btn + '</div></div>';
    }
    return '<section class="thub-living" aria-label="Trophy Shelf and Tavern guests">' +
      '<div class="thub-living-head"><b>🏆 Trophy Shelf</b><span>' + Math.min(4, done) + "/4 mounted</span>" + champ + '</div>' +
      '<div class="thub-trophy-row">' + slots + '</div>' + guest + '</section>';
  }

  function pickHeroClass(fac, cls) {
    if (!_ctx || !_ctx.HCL || !_ctx.HCL[cls]) return;
    updateState(fac, function (s) { s.heroCls = cls; }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx("click"); render(_ctx);
  }

  function pickMageElem(fac, elem) {
    if (!_ctx || !MAGE_ELEM_LABELS[elem]) return;
    updateState(fac, function (s) { s.mageElem = elem; }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    playSfx("click"); render(_ctx);
  }

  function dismissSummary(fac) {
    if (!_ctx) return;
    updateState(fac, function (s) { s.lastSummary = null; }, { done: _ctx.done, defCls: _ctx.myCls(), defElem: _ctx.myHeroElem() });
    render(_ctx);
  }

  function render(ctx) {
    _ctx = ctx;
    const root = document.getElementById("thub-root");
    if (!root) return;
    const STORY = ctx.STORY, FAC = ctx.FAC, MDEF = ctx.MDEF, DIFF = ctx.DIFF;
    const HCL = ctx.HCL, HCLS = ctx.HCLS, MAGE_ELEMS = ctx.MAGE_ELEMS, DTN = ctx.DTN;
    const foeText = ctx.foeText, storyFac = ctx.storyFac, prog = ctx.prog;
    const done = prog[storyFac] || 0;
    ctx.done = done;
    const st = getState(storyFac, { done: done, defCls: ctx.myCls(), defElem: ctx.myHeroElem() });
    const S = STORY[storyFac];
    const hlv = heroLevel(st.heroXp);
    const activeMeal = st.meal ? mealById(st.meal) : null;
    const hClsObj = HCL[st.heroCls] || HCL.warrior;
    const hTitle = (hClsObj.title && hClsObj.title[storyFac]) || hClsObj.name;
    const rankTitle = renownRank(st.renown);
    const bannerRank = (st.upgrades && st.upgrades.banner) || 0;
    const totalUpRanks = UPGRADES.reduce(function (a, u) { return a + ((st.upgrades && st.upgrades[u.id]) || 0); }, 0);
    const bgUrl = "img/bg/tavern-interior.webp?v=u92";

    const facTabsHtml = Object.keys(STORY).map(function (f) {
      const fDone = prog[f] || 0;
      return '<button type="button" class="stab' + (f === storyFac ? " on" : "") + '" data-go="sf-' + f + '"><b>' + esc(FAC[f].name) + "</b><small>" + fDone + "/" + STORY[f].ch.length + "</small></button>";
    }).join("");

    let debriefHtml = "";
    if (st.lastSummary) {
      const sum = st.lastSummary;
      if (sum.win) {
        const starStr = "★".repeat(sum.stars) + "☆".repeat(3 - sum.stars);
        const nextBit = sum.unlockedNext
          ? " · <b>Chapter " + (sum.chIdx + 2) + " Unlocked</b>" + (sum.nextTitle ? " (" + esc(sum.nextTitle) + ")" : "")
          : " · <b>New rumor at the bar!</b>";
        debriefHtml = '<div class="thub-debrief win" role="status"><div class="thub-deb-main"><span class="thub-deb-tag">Victory · ' + starStr + "</span><p><b>" + esc(sum.chTitle) + "</b> cleared in " + sum.turns + " turns! <b>+" + sum.gold + " Campaign Gold</b>" + (sum.bannerBonus ? " (+" + sum.bannerBonus + "% Banner)" : "") + " · +" + sum.xp + " Hero XP · +" + sum.renown + " Renown" + nextBit + '</p></div><button type="button" class="thub-deb-x" data-hub="dismiss" aria-label="Dismiss debrief">✕</button></div>';
      } else {
        debriefHtml = '<div class="thub-debrief regroup" role="status"><div class="thub-deb-main"><span class="thub-deb-tag">Regroup at O\'Neill\'s</span><p><b>+' + sum.gold + " Campaign Gold</b> regroup stipend from the taproom — grab a Tavern Meal at the Hearth or a Smithy upgrade and strike back at <b>" + esc(sum.chTitle) + '</b>!</p></div><button type="button" class="thub-deb-x" data-hub="dismiss" aria-label="Dismiss debrief">✕</button></div>';
      }
    }

    const ttMt = (window.OnyxTavernTime && st.tt) ? window.OnyxTavernTime.moraleTier(st.tt.morale) : null;
    const ttHasEvent = !!(st.tt && !st.tt.eventResolved);
    const stations = [
      { id: "board", icon: "▤", label: "Notice Board", badge: done + "/" + S.ch.length },
      { id: "tavern", icon: "🍺", label: "Tavern Time", badge: ttHasEvent ? "Event!" : (ttMt ? ttMt.val + "%" : "60%") },
      { id: "hearth", icon: "♨", label: "Hearth & Bar", badge: activeMeal ? "Ready" : "Meal" },
      { id: "smithy", icon: "⚒", label: "Smithy Bench", badge: totalUpRanks + "/10" },
      { id: "table", icon: "♛", label: "Hero's Table", badge: "Lv." + hlv.lv }
    ];
    const stationTabsHtml = stations.map(function (t) {
      const on = activeStation === t.id;
      return '<button type="button" class="thub-tab' + (on ? " on" : "") + '" data-hub="tab:' + t.id + '" aria-pressed="' + on + '"><span class="thub-tab-ic">' + t.icon + '</span><span class="thub-tab-lbl">' + t.label + '</span><span class="thub-tab-bg">' + t.badge + "</span></button>";
    }).join("");

    let bodyHtml = "";
    if (activeStation === "board") {
      const cards = S.ch.map(function (c, i) {
        const open = i <= done, cleared = i < done, M = MDEF[c.m];
        const cs = (st.chStats && st.chStats[i]) || null;
        const stars = cs && cs.stars ? cs.stars : (cleared ? 1 : 0);
        const estGold = Math.round(((50 + i * 20) + (cleared ? 10 : 35)) * (1 + 0.2 * bannerRank));
        const starHtml = cleared
          ? '<span class="thub-stars" aria-label="' + stars + ' of 3 stars">' + "★".repeat(stars) + "☆".repeat(3 - stars) + "</span>"
          : (open ? '<span class="thub-next-pill">Next Chapter</span>' : '<span class="thub-lock-pill">Locked</span>');
        const metaExtra = cs && cs.bestTurns ? (" · Best " + cs.bestTurns + "t (par " + M.par + ")") : (" · Par " + M.par + " turns");
        const btnHtml = open
          ? '<button type="button" class="btn gold thub-march" data-go="sc-' + i + '">' + (cleared ? "Replay Chapter" : "Start Chapter") + "</button>"
          : '<button type="button" class="btn ghost thub-march" disabled>Locked</button>';
        return '<div class="thub-ch' + (open ? "" : " locked") + (cleared ? " done" : "") + '">' +
          '<div class="thub-ch-head"><span class="thub-ch-num">Ch. ' + (i + 1) + '</span><b class="thub-ch-title">' + esc(c.title) + "</b>" + starHtml + "</div>" +
          '<div class="thub-ch-meta">' + esc(M.name) + " · " + esc(DIFF[c.diff].name) + " · vs " + esc(FAC[c.foe].name) + metaExtra + "</div>" +
          '<p class="thub-ch-obj">' + (open ? esc(foeText(M.obj, c.foe)) : ("Clear Chapter " + i + " to unlock this contract on the Notice Board.")) + "</p>" +
          '<div class="thub-ch-foot"><span class="thub-ch-rew">◈ ~' + estGold + "g" + (cleared ? " replay" : " + first-clear") + "</span>" + btnHtml + "</div></div>";
      }).join("");
      const mealPill = activeMeal
        ? '<div class="thub-meal-ready">' + activeMeal.icon + " <b>" + esc(activeMeal.name) + "</b> packed for battle</div>"
        : '<button type="button" class="thub-nudge" data-hub="tab:hearth">♨ Grab a Meal before you start →</button>';
      const ttSpot = (window.OnyxTavernTime && st.tt) ? window.OnyxTavernTime.renderSpotlight(st.tt) : "";
      bodyHtml = '<div class="thub-sec-head"><div><h3>' + esc(S.name) + "</h3><p>" + esc(S.blurb) + "</p></div>" + mealPill + '</div>' + ttSpot + livingHtml(storyFac, done, st) + '<div class="thub-ch-grid">' + cards + "</div>";
    } else if (activeStation === "tavern" && window.OnyxTavernTime) {
      bodyHtml = window.OnyxTavernTime.renderPanel({ tt: st.tt, gold: st.gold, heroCls: st.heroCls || "warrior" });
    } else if (activeStation === "hearth") {
      let mealCards = MEALS.map(function (m) {
        const ordered = st.meal === m.id;
        const prevCost = activeMeal ? activeMeal.cost : 0;
        const canAfford = ordered || (st.gold + prevCost >= m.cost);
        const actHtml = ordered
          ? '<span class="thub-ordered-tag">✓ Ordered for next battle</span><button type="button" class="btn ghost thub-sm" data-hub="meal:' + m.id + '">Refund</button>'
          : '<button type="button" class="btn gold thub-sm" data-hub="meal:' + m.id + '"' + (canAfford ? "" : " disabled") + ">" + (activeMeal ? "Swap Meal" : "Order Round") + "</button>";
        return '<div class="thub-card' + (ordered ? " ordered" : "") + '">' +
          '<div class="thub-card-top"><span class="thub-card-ic">' + m.icon + '</span><div class="thub-card-ttl"><b>' + esc(m.name) + '</b><span class="thub-card-sub">' + esc(m.short) + '</span></div><span class="thub-cost">◈ ' + m.cost + "g</span></div>" +
          '<p class="thub-card-desc">' + esc(m.desc) + '</p><div class="thub-card-act">' + actHtml + "</div></div>";
      }).join("");
      if (done >= 2) {
        const m = sigMeal(storyFac);
        const ordered = st.meal === m.id;
        const prevCost = activeMeal ? activeMeal.cost : 0;
        const canAfford = ordered || (st.gold + prevCost >= m.cost);
        const actHtml = ordered
          ? '<span class="thub-ordered-tag">✓ Ordered for next battle</span><button type="button" class="btn ghost thub-sm" data-hub="meal:sig">Refund</button>'
          : '<button type="button" class="btn gold thub-sm" data-hub="meal:sig"' + (canAfford ? "" : " disabled") + ">" + (activeMeal ? "Swap Meal" : "Order Round") + "</button>";
        mealCards += '<div class="thub-card thub-sig' + (ordered ? " ordered" : "") + '">' +
          '<div class="thub-card-top"><span class="thub-card-ic">' + m.icon + '</span><div class="thub-card-ttl"><b>' + esc(m.name) + '</b><span class="thub-card-sub">' + esc(m.short) + ' · Signature</span></div><span class="thub-cost">◈ ' + m.cost + "g</span></div>" +
          '<p class="thub-card-desc">' + esc(m.desc) + ' <i>Unlocked by the ' + esc(trophiesFor(storyFac)[1].name) + ' (Ch. 2).</i></p><div class="thub-card-act">' + actHtml + "</div></div>";
      } else {
        mealCards += '<div class="thub-card thub-sig locked"><div class="thub-card-top"><span class="thub-card-ic">◇</span><div class="thub-card-ttl"><b>Signature Dish</b><span class="thub-card-sub">Locked · Clear Chapter 2</span></div></div><p class="thub-card-desc">Clear Chapter 2 to mount the <b>' + esc(trophiesFor(storyFac)[1].name) + '</b> and unlock <b>' + esc(sigMeal(storyFac).name) + '</b> (+3 Max HP &amp; +1 Move on Turn 1).</p></div>';
      }
      bodyHtml = '<div class="thub-sec-head"><div><h3>Chef O\'Neill\'s Hearth &amp; Bar</h3><p>Order <b>1 pre-mission meal or round</b> before you start the chapter. Consumed when the chapter begins — swap or refund anytime before launch.</p></div></div><div class="thub-grid">' + mealCards + "</div>";
    } else if (activeStation === "smithy") {
      let upCards = UPGRADES.map(function (u) {
        const rk = (st.upgrades && st.upgrades[u.id]) || 0;
        const maxed = rk >= u.max;
        const cost = maxed ? 0 : u.costs[rk];
        const canAfford = !maxed && st.gold >= cost;
        let pips = "";
        for (let idx = 0; idx < u.max; idx++) pips += '<span class="thub-pip' + (idx < rk ? " on" : "") + '"></span>';
        const actHtml = maxed
          ? '<span class="thub-ordered-tag">★ Max Rank Mastered</span>'
          : '<span class="thub-cost">◈ ' + cost + 'g</span><button type="button" class="btn gold thub-sm" data-hub="up:' + u.id + '"' + (canAfford ? "" : " disabled") + ">Upgrade to Rank " + (rk + 1) + "</button>";
        return '<div class="thub-card' + (maxed ? " maxed" : "") + '">' +
          '<div class="thub-card-top"><span class="thub-card-ic">' + u.icon + '</span><div class="thub-card-ttl"><b>' + esc(u.name) + '</b><span class="thub-card-sub">' + esc(u.short) + '</span></div><div class="thub-pips" aria-label="Rank ' + rk + " of " + u.max + '">' + pips + "<small>" + rk + "/" + u.max + "</small></div></div>" +
          '<p class="thub-card-desc">' + esc(u.desc) + '</p><div class="thub-card-act">' + actHtml + "</div></div>";
      }).join("");
      {
        const bp = blueprint(storyFac);
        const owned = !!(st.blueprints && st.blueprints.bp);
        if (done >= 3) {
          const actHtml = owned ? '<span class="thub-ordered-tag">★ Forged · Active in Story chapters</span>'
            : '<span class="thub-cost">◈ ' + bp.cost + 'g</span><button type="button" class="btn gold thub-sm" data-hub="bp"' + (st.gold >= bp.cost ? "" : " disabled") + ">Forge Blueprint</button>";
          upCards += '<div class="thub-card thub-sig' + (owned ? " maxed" : "") + '"><div class="thub-card-top"><span class="thub-card-ic">' + bp.icon + '</span><div class="thub-card-ttl"><b>' + esc(bp.name) + '</b><span class="thub-card-sub">' + esc(bp.short) + ' · Blueprint</span></div></div><p class="thub-card-desc">' + esc(bp.desc) + '</p><div class="thub-card-act">' + actHtml + '</div></div>';
        } else {
          upCards += '<div class="thub-card thub-sig locked"><div class="thub-card-top"><span class="thub-card-ic">◇</span><div class="thub-card-ttl"><b>Smithy Blueprint</b><span class="thub-card-sub">Locked · Clear Chapter 3</span></div></div><p class="thub-card-desc">Clear Chapter 3 to mount the <b>' + esc(trophiesFor(storyFac)[2].name) + '</b> and unlock <b>' + esc(bp.name) + '</b> (' + esc(bp.short) + ').</p></div>';
        }
      }
      bodyHtml = '<div class="thub-sec-head"><div><h3>The Smithy Bench</h3><p>Permanent warband upgrades for your <b>' + esc(FAC[storyFac].name) + '</b> Story Campaign. Never affects Skirmish, Online, or Last Call.</p></div></div><div class="thub-grid">' + upCards + "</div>";
    } else if (activeStation === "table") {
      const clsBtns = HCLS.map(function (k) {
        const C = HCL[k], on = st.heroCls === k;
        return '<button type="button" class="thub-cls' + (on ? " on" : "") + '" data-hub="cls:' + k + '" aria-pressed="' + on + '"><b>' + esc(C.name) + "</b><small>" + esc((C.title && C.title[storyFac]) || C.name) + "</small></button>";
      }).join("");
      const elemHtml = st.heroCls === "mage"
        ? '<div class="thub-elem-row"><span class="thub-elem-lbl">Attuned Mage Element:</span><div class="elem-pills">' + MAGE_ELEMS.map(function (e) {
            const on = st.mageElem === e;
            return '<button type="button" class="epill e-' + e + (on ? " on" : "") + '" data-hub="elem:' + e + '" aria-pressed="' + on + '">' + esc(DTN[e] || MAGE_ELEM_LABELS[e]) + "</button>";
          }).join("") + "</div></div>"
        : "";
      const regs = REGULARS[storyFac] || REGULARS.humans;
      const reg = regs[Math.min(regs.length - 1, done)];
      const movesStr = hClsObj.moves ? hClsObj.moves.map(function (m) { return "L" + m.lv + " " + m.name; }).join(" · ") : "";
      const activeBuffs = buffSummaryList({
        steel: (st.upgrades && st.upgrades.steel) || 0,
        shields: (st.upgrades && st.upgrades.shields) || 0,
        quarters: (st.upgrades && st.upgrades.quarters) || 0,
        ledger: (st.upgrades && st.upgrades.ledger) || 0,
        banner: (st.upgrades && st.upgrades.banner) || 0,
        chIdx: Math.min(3, done),
        meal: st.meal
      });
      const buffHtml = activeBuffs.length
        ? '<div class="thub-buff-tags">' + activeBuffs.map(function (b) { return "<span>" + esc(b) + "</span>"; }).join("") + "</div>"
        : '<span class="thub-muted">None yet — visit the Hearth or Smithy Bench!</span>';
      bodyHtml = livingHtml(storyFac, done, st) + '<div class="thub-table-wrap"><div class="thub-hero-panel"><div class="thub-hero-top"><div><span class="thub-hero-kicker">' + esc(FAC[storyFac].name) + " Campaign Hero</span><h3>" + esc(hTitle) + " <small>(" + esc(hClsObj.name) + ')</small></h3></div><div class="thub-lv-badge">Lv. ' + hlv.lv + '</div></div><div class="thub-xp-bar" title="' + hlv.xp + " / " + hlv.nextCap + ' Campaign XP"><div class="thub-xp-fill" style="width:' + hlv.pct + '%"></div><span>' + (hlv.lv >= 5 ? "Max Level (420 XP)" : (hlv.xp + " / " + hlv.nextCap + " Campaign XP")) + '</span></div><p class="thub-hero-moves"><b>Class Moves:</b> ' + esc(movesStr) + '</p><p class="thub-hero-cap">Starting Hero XP carries across chapters (scaled by chapter cap so early missions stay crisp and finales feel heroic).</p><div class="thub-cls-grid">' + clsBtns + "</div>" + elemHtml + '<div class="thub-buff-box"><b>Active Tavern Bonuses for Next Battle:</b>' + buffHtml + '</div></div><div class="thub-reg-panel"><span class="thub-reg-kicker">Tavern Regulars · Chapter ' + Math.min(S.ch.length, done + 1) + ' Chatter</span><div class="thub-reg-card"><div class="thub-reg-who"><b>' + esc(reg.who) + "</b> <span>" + esc(reg.role) + "</span></div><blockquote>“" + esc(reg.line) + '”</blockquote></div><div class="thub-reg-stats"><div><small>Renown Rank</small><b>' + esc(rankTitle) + "</b></div><div><small>Renown Points</small><b>" + st.renown + "</b></div><div><small>Chapters Cleared</small><b>" + done + " / " + S.ch.length + "</b></div></div></div></div>";
    }

    // OT² 6.0.1: top quick-start — next unlocked chapter, or replay the last chapter when all are cleared.
    const allCleared = done >= S.ch.length;
    const qsIdx = allCleared ? S.ch.length - 1 : Math.max(0, Math.min(done, S.ch.length - 1));
    const qsLabel = (allCleared ? "Replay Chapter " : "Start Chapter ") + (qsIdx + 1);
    const qsTitle = S.ch[qsIdx] ? S.ch[qsIdx].title : "";
    const quickHtml = '<button type="button" class="btn gold thub-quick" data-go="sc-' + qsIdx + '" aria-label="' + esc(qsLabel + (qsTitle ? ": " + qsTitle : "")) + '">' +
      '<span class="thub-quick-main"><span class="thub-quick-ic" aria-hidden="true">▶</span>' + esc(qsLabel) + '</span>' +
      (qsTitle ? '<span class="thub-quick-sub">' + esc(qsTitle) + "</span>" : "") + "</button>";

    const heroSub = st.heroCls === "mage" ? esc(MAGE_ELEM_LABELS[st.mageElem] || "Fire") : esc(FAC[storyFac].name);
    root.innerHTML =
      '<div class="thub-banner" style="background-image: linear-gradient(180deg, rgba(6,16,11,.22) 0%, rgba(6,16,11,.76) 66%, rgba(7,19,13,.98) 100%), url(\'' + bgUrl + '\')">' +
      '<div class="thub-banner-top"><div class="ot-head-flex"><img class="ot-portrait ot-portrait-lg" src="img/portraits/' + esc(storyFac) + '.webp?v=u92" alt="' + esc(FAC[storyFac].name) + ' Hero" loading="lazy" onerror="this.style.display=\'none\'"><div><span class="thub-eyebrow">O\'Neill\'s Tavern · Campaign Hub</span><h2>' + esc(S.name) + '</h2></div></div><div class="thub-banner-acts">' + '<button type="button" class="btn gold thub-endless" data-go="endless" aria-label="Open Endless Tavern Run">Endless Run</button>' + (ctx.slSaved ? '<button type="button" class="btn thub-load sl-open-load" data-slopen="load" aria-label="Load a saved game">Load</button>' : '') + '<button type="button" class="btn ghost thub-back" data-go="title">Title</button></div></div>' +
      quickHtml +
      '<div class="thub-res-bar">' +
      '<div class="thub-pill gold"><span>◈</span><b>' + st.gold + "g</b><small>Gold</small></div>" +
      '<div class="thub-pill"><span>⚜</span><b>' + esc(rankTitle) + "</b><small>" + st.renown + " Renown</small></div>" +
      '<div class="thub-pill"><span>♛</span><b>' + esc(hClsObj.name) + " Lv." + hlv.lv + "</b><small>" + heroSub + "</small></div>" +
      '<div class="thub-pill' + (activeMeal ? " meal-on" : "") + '"><span>' + (activeMeal ? activeMeal.icon : "♨") + "</span><b>" + (activeMeal ? esc(activeMeal.name) : "No Meal") + "</b><small>" + (activeMeal ? "Next Battle" : "Visit Hearth") + "</small></div>" +
      "</div>" +
      '<div id="stabs" class="stabs thub-ftabs">' + facTabsHtml + "</div></div>" +
      debriefHtml +
      '<nav class="thub-nav" role="tablist" aria-label="Tavern Hub Stations">' + stationTabsHtml + "</nav>" +
      '<div class="thub-body">' + bodyHtml + "</div>";

    root.onclick = function (e) {
      const ttBtn = e.target.closest("[data-tt]");
      if (ttBtn) {
        const tact = ttBtn.getAttribute("data-tt");
        if (tact === "open") { setStation("tavern"); return; }
        if (tact === "round") { buyTavernRound(storyFac); return; }
        if (tact.startsWith("chat:")) { chatTavernRegular(storyFac, tact.slice(5)); return; }
        if (tact.startsWith("choice:")) { resolveTavernChoice(storyFac, tact.slice(7)); return; }
        if (tact.startsWith("arc-open:")) { openTavernArc(storyFac, tact.slice(9)); return; }
        if (tact === "arc-close") { closeTavernArc(storyFac); return; }
        if (tact.startsWith("arc-choice:")) { const pts = tact.slice(11).split(":"); resolveTavernArc(storyFac, pts[0], pts[1]); return; }
      }
      const btn = e.target.closest("[data-hub]");
      if (!btn) return;
      const act = btn.getAttribute("data-hub");
      if (act === "dismiss") { dismissSummary(storyFac); return; }
      if (act.startsWith("tab:")) { setStation(act.slice(4)); return; }
      if (act.startsWith("meal:")) { orderMeal(storyFac, act.slice(5)); return; }
      if (act.startsWith("up:")) { buyUpgrade(storyFac, act.slice(3)); return; }
      if (act === "claim") { claimRound(storyFac); return; }
      if (act === "bp") { buyBlueprint(storyFac); return; }
      if (act.startsWith("cls:")) { pickHeroClass(storyFac, act.slice(4)); return; }
      if (act.startsWith("elem:")) { pickMageElem(storyFac, act.slice(5)); return; }
    };
  }

  window.OnyxHub = {
    UPGRADES: UPGRADES, MEALS: MEALS, RENOWN_RANKS: RENOWN_RANKS,
    TROPHIES: TROPHIES, GUESTS: GUESTS, SIG_MEALS: SIG_MEALS, BLUEPRINTS: BLUEPRINTS,
    claimRound: claimRound, buyBlueprint: buyBlueprint,
    getState: getState, renownRank: renownRank, heroLevel: heroLevel,
    prepareLaunch: prepareLaunch, recordResult: recordResult,
    buffSummaryList: buffSummaryList, setStation: setStation,
    orderMeal: orderMeal, buyUpgrade: buyUpgrade, resolveTavernChoice: resolveTavernChoice, buyTavernRound: buyTavernRound, chatTavernRegular: chatTavernRegular, openTavernArc: openTavernArc, closeTavernArc: closeTavernArc, resolveTavernArc: resolveTavernArc,
    pickHeroClass: pickHeroClass, pickMageElem: pickMageElem,
    render: render
  };
})();
