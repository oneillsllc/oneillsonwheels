/* O'Neills Onyx — a tabletop skirmish on a black onyx table. Rules, rendering, input, UI and the rival AI. */
(function () {
  "use strict";
  const Art = window.OnyxArt, Dice = window.OnyxDice, Snd = window.OnyxAudio;
  const SQ3 = Math.sqrt(3), R = 40, MG = 74;
  let COLS = 11, ROWS = 17, WW = 0, WH = 0;
  function setDims(cols, rows) { COLS = cols || 11; ROWS = rows || 17; WW = MG * 2 + SQ3 * R * (COLS + 0.5); WH = MG * 2 + R * 2 + 1.5 * R * (ROWS - 1); }
  setDims(11);
  const HALF = ["xx.f...f.xx", "x.p..T..g.x", "..f.....f..", ".g..h.h..p.", "f..r...c.ff", "..w.f..g...", ".c.....w.r.", "hgf.p..f..h", "..x.cGc.x.."];
  // four-base table for 2v2: 15 wide, built from the left half of each (mirrored) row
  const HALF4 = ["xxx.f...", "x.pT..g.", "..f.....", ".g..h.p.", "f..r...c", "..w.f.g.", ".c...r.w", "hgf.p..f", "x..x.c.G"].map((l) => l + l.slice(0, 7).split("").reverse().join(""));
  // rules v2 (bigger tables): 13 x 21 for solo and 1v1, 17 x 21 for 2v2. Row 10 is the middle; the top half is the bottom half turned around.
  const HALF2 = ["xx..f...f..xx", "x.p...h...g.x", "..g...T...p..", "...f.....f...", ".h...p.g...h.", "f..r..c...ff.", "..w.f...g....", ".g...h...w.r.", "..c..f.p..c..", "hgf...r...fgh", "..x.c.G.c.x.."];
  const HALF42 = ["xxx..f...", "x.g...h..", "..p.T....", "...f..g..", ".h...p...", "f..r...cf", "..w.f.g..", ".c...h..w", "hgf.p....", ".r..c..h.", "x..x..c.G"].map((l) => l + l.slice(0, 8).split("").reverse().join(""));
  // skirmish tables (rules v4): 11 x 15 for solo and 1v1, 15 x 15 for 2v2. Row 7 is the middle.
  const SKH = ["xx..f.f..xx", "x.p..h..g.x", "..g..T...p.", ".f..h.h..f.", "h..r...c..h", "..w.f.g..w.", ".g.c..f.w.r", ".gx.cGc.xg."];
  const SKH4 = ["xxx.f...", "x.g...h.", "..p.T...", "...f..g.", ".h...p..", "f..r...c", "..w.f.g.", "..x.c.xG"].map((l) => l + l.slice(0, 7).split("").reverse().join(""));
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (n) => 1 + Math.floor(Math.random() * n);
  const d20 = () => rand(20);
  const sleep = (ms) => new Promise((r) => setTimeout(r, window.__onyxNoAnim ? 0 : ms));
  const key = (c, r) => r * COLS + c;

  // ---------------- data ----------------
  const TER = {
    ".": { name: "Meadow", cost: 1, info: "Open ground." },
    f: { name: "Old Forest", cost: 2, info: "Costs 2 move. Pieces standing here get +2 Armor (magic ignores it)." },
    h: { name: "Hills", cost: 2, info: "Costs 2 move. Archers and mages here get +1 range and +1 to hit." },
    w: { name: "Still Water", cost: 99, info: "Impassable." },
    x: { name: "Crag", cost: 99, info: "Impassable rock." },
    g: { name: "Gold Mine", cost: 1, gold: 8, info: "+8 gold each turn to whoever holds it. Stand a piece on it to claim it." },
    G: { name: "The Mother Lode", cost: 1, gold: 15, info: "+15 gold each turn. A Moss Troll sleeps on it." },
    p: { name: "Farmstead", cost: 1, prov: 5, info: "+5 provisions each turn. Stand a piece on it to claim it." },
    r: { name: "Old Ruins", cost: 1, info: "End a move here and search it with a d20 check. Fortune or a rusty trap." },
    m: { name: "Marsh", cost: 2, info: "Costs 2 move. Sucking mud: pieces standing here get -1 Armor." },
    d: { name: "Ford", cost: 2, info: "A shallow crossing over the river. Costs 2 move." },
  };
  const TER2 = {
    g: "Gold Mine. A Forager standing on or next to it gathers 15 gold a turn to haul home. Holding it also pays +2 gold a turn.",
    G: "The Mother Lode. A Forager next to it gathers 25 gold a turn; holding it pays +5. A Moss Troll sleeps on it.",
    p: "Farmstead. A Forager on or next to it gathers 10 provisions a turn to haul home. Holding it also pays +1 provision a turn.",
    ".": "Open ground. Foragers can raise a new Farmstead here.",
  };
  const TER2SK = {
    g: "Gold Mine. A Forager standing on or next to it gathers 30 gold a turn to haul home. Holding it also pays +4 gold a turn.",
    G: "The Mother Lode. A Forager next to it gathers 50 gold a turn; holding it pays +10. A Moss Troll sleeps on it.",
    p: "Farmstead. A Forager on or next to it gathers 20 provisions a turn to haul home. Holding it also pays +2 provisions a turn.",
  };
  const UT = {
    hero: { hp: 28, ac: 15, atk: 5, dmg: [1, 8, 3], mv: 4, rng: 1, sight: 4, sup: 0, xp: 80, bounty: 40, glyph: { p: "hero", e: "crown" }, names: { p: "The Emerald Warden", e: "The Pale Gourmand", q: "The Jade Sentinel", f: "The Hollow Baker" } },
    shield: { hp: 16, ac: 14, atk: 3, dmg: [1, 6, 2], mv: 3, rng: 1, sight: 3, sup: 1, cost: [30, 5], xp: 30, bounty: 8, glyph: "shield", names: { p: "Shieldhand", e: "Bone Thrall" }, desc: "Sturdy line-holders. Cheap and hard to shift." },
    bow: { hp: 10, ac: 12, atk: 4, dmg: [1, 6, 1], mv: 3, rng: 3, sight: 4, sup: 1, cost: [35, 6], xp: 30, bounty: 8, glyph: "bow", names: { p: "Longbow", e: "Gloom Archer" }, desc: "Range 3. On a hill: +1 range, +1 to hit." },
    mage: { hp: 9, ac: 11, atk: 5, dmg: [1, 8, 2], mv: 3, rng: 2, sight: 4, sup: 2, cost: [45, 8], magic: true, xp: 40, bounty: 12, glyph: "mage", names: { p: "Hearth Mage", e: "Hex Weaver" }, desc: "Range 2. Hearth-fire ignores forest cover." },
    rider: { hp: 20, ac: 15, atk: 4, dmg: [1, 8, 3], mv: 5, rng: 1, sight: 4, sup: 2, cost: [60, 12], req: "hall", xp: 45, bounty: 15, glyph: "rider", names: { p: "Ironhoof Rider", e: "Grave Hound" }, desc: "Move 5. +3 damage on a charge of 3+ hexes. Needs the Great Hall." },
    heart: { hp: 70, ac: 12, atk: 3, dmg: [1, 6, 1], mv: 0, rng: 2, sight: 4, bld: 1, names: { p: "O'Neills Tavern", e: "The Barrow Spire" } },
    larder: { hp: 18, ac: 12, mv: 0, sight: 2, bld: 1, cost: [35, 0], glyph: "barrel", names: { p: "Larder" }, desc: "+4 supply and +3 provisions each turn." },
    tower: { hp: 24, ac: 14, atk: 4, dmg: [1, 6, 1], mv: 0, rng: 2, sight: 4, bld: 1, cost: [45, 0], glyph: "tower", names: { p: "Watchtower" }, desc: "Looses an arrow at a foe within 2 hexes at the end of your turn." },
    forager: { hp: 9, ac: 11, atk: 1, dmg: [1, 4, 0], mv: 4, rng: 1, sight: 3, sup: 1, cost: [25, 0], xp: 15, bounty: 6, glyph: "sack", names: { p: "Forager", e: "Gravedigger" }, desc: "Worker. Gathers gold and provisions next to mines and farms (carries 30) and hauls them home to the Tavern or a Larder. Builds walls, watchtowers, larders and new farmsteads." },
    cook: { hp: 12, ac: 12, atk: 1, dmg: [1, 4, 0], mv: 3, rng: 1, sight: 3, sup: 1, cost: [35, 8], xp: 20, bounty: 8, glyph: "ladle", names: { p: "Hearth Cook", e: "Ghoul Cook" }, desc: "Healer. At the start of your turn heals the most hurt adjacent ally 3 HP. Hearty Ladle: heal every adjacent ally 1d6+2 (every 3 turns). Weak in a fight." },
    wall: { hp: 22, ac: 15, mv: 0, sight: 1, bld: 1, cost: [15, 0], glyph: "wall", names: { p: "Stone Wall" }, desc: "Blocks movement for everyone. Foes have to break it to pass." },
    watch: { hp: 26, ac: 14, mv: 0, sight: 4, bld: 1, cost: [45, 5], glyph: "tower", names: { p: "Watchtower" }, desc: "Move a Longbow or Mage onto it to climb in: +2 range, +1 to hit and +2 Armor. Foes must knock the tower down to reach it." },
    smithy: { hp: 20, ac: 12, mv: 0, sight: 2, bld: 1, cost: [60, 10], glyph: "anvil", names: { p: "Smithy" }, desc: "All your troops get +1 to hit and +1 damage." },
    wight: { hp: 10, ac: 11, atk: 3, dmg: [1, 6, 0], rng: 1, sight: 1, xp: 30, bounty: 10, glyph: "wisp", names: { n: "Bog Wight" } },
    wolf: { hp: 14, ac: 12, atk: 4, dmg: [1, 6, 1], rng: 1, sight: 1, xp: 40, bounty: 15, glyph: "claw", names: { n: "Barrow Wolf" } },
    troll: { hp: 32, ac: 13, atk: 5, dmg: [1, 10, 3], rng: 1, sight: 1, xp: 90, bounty: 45, glyph: "troll", names: { n: "Moss Troll" } },
    // rules v4: sellswords for hire, camp guards, neutral camps and mission pieces
    sellsword: { hp: 18, ac: 14, atk: 4, dmg: [1, 8, 2], mv: 4, rng: 1, sight: 3, sup: 1, hire: [50, 0], xp: 35, bounty: 10, glyph: "sword", names: { p: "Sellsword" }, desc: "A blade for hire from the Sellsword Inn. Move 4 and a d8 sword." },
    axeman: { hp: 24, ac: 15, atk: 4, dmg: [1, 10, 2], mv: 3, rng: 1, sight: 3, sup: 2, hire: [70, 6], xp: 45, bounty: 14, glyph: "axe", names: { p: "Dwarf Axeman" }, desc: "Hired from the Sellsword Inn. 24 HP, Armor 15 and a d10 axe." },
    ranger: { hp: 12, ac: 13, atk: 5, dmg: [1, 8, 1], mv: 4, rng: 3, sight: 5, sup: 1, hire: [55, 0], xp: 35, bounty: 10, glyph: "ranger", names: { p: "Ranger" }, desc: "Range 3, sight 5, move 4. Sees far and shoots straight." },
    slinger: { hp: 9, ac: 13, atk: 4, dmg: [1, 4, 1], mv: 4, rng: 2, sight: 4, sup: 0, xp: 20, bounty: 6, glyph: "sling", names: { p: "Halfling Slinger" }, desc: "A Halfling Hamlet guard. Range 2 and quick on its feet. Costs no supply." },
    inn: { hp: 99, ac: 30, mv: 0, sight: 2, bld: 1, camp: 1, glyph: "mug", names: { n: "Sellsword Inn" }, desc: "Mercenaries drink here and fight for whoever pays. With one of your pieces next to it, hire a Sellsword, Dwarf Axeman or Ranger. One hire per turn." },
    hamlet: { hp: 99, ac: 30, mv: 0, sight: 2, bld: 1, camp: 1, glyph: "hut", names: { n: "Halfling Hamlet" }, desc: "A friendly little village. Keep a piece next to it for 2 turns, or pay a tribute, and its slingers join you. Friends get +4 gold and +3 provisions a turn." },
    lodge: { hp: 99, ac: 30, mv: 0, sight: 2, bld: 1, camp: 1, glyph: "lodge", names: { n: "Ranger Lodge" }, desc: "Rangers who hate wolves. Clear the beasts within 3 hexes and stand a piece next to it, or pay a tribute. Friends get its Ranger, sight 5 around the lodge and 20% off hires." },
    cart: { hp: 24, ac: 12, mv: 2, rng: 0, sight: 2, sup: 0, glyph: "cart", names: { p: "Supply Cart" }, desc: "Slow and precious. Escort it to the Waystone." },
    trollking: { hp: 60, ac: 14, atk: 6, dmg: [2, 8, 3], rng: 1, sight: 1, xp: 150, bounty: 80, glyph: "troll", names: { n: "The Moss Troll King" } },
  };
  const HALL = { cost: [90, 20], desc: "Upgrade the Tavern: +30 HP, +6 gold each turn, and Ironhoof Riders." };
  const ABIL = {
    smite: { lv: 1, cd: 3, names: { p: "Cast-Iron Smite", e: "Grave Bite" }, desc: "Strike an adjacent foe with advantage (roll two d20, keep the best). On a hit: +1d6 damage and the foe is stunned for a turn." },
    stew: { lv: 2, cd: 4, names: { p: "Hearty Stew", e: "Rot Feast" }, desc: "Heal the hero and every ally within 2 hexes for 2d6 + level." },
    toast: { lv: 3, cd: 5, free: 1, names: { p: "Rallying Toast", e: "Barrow Dirge" }, desc: "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move." },
    nat20: { lv: 4, cd: 6, free: 1, names: { p: "Natural Twenty", e: "Natural Twenty" }, desc: "Free action. The hero's next attack this turn is an automatic critical hit." },
  };
  const ITEMS = {
    skillet: { name: "Ring of the Iron Skillet", ac: 1, desc: "+1 Armor" },
    whisk: { name: "The Gilded Whisk", atk: 1, desc: "+1 to hit" },
    boots: { name: "Boots of the Long Supper Road", mv: 1, desc: "+1 move" },
    ladle: { name: "The Gilded Ladle", dmg: 2, desc: "+2 damage" },
  };
  const LEVELS = [0, 60, 150, 270, 420];
  // troop levels (rules v3): XP needed for level 2, 3, 4. Level 4 is the cap.
  const ULV = [0, 35, 90, 170];
  const UHP = [0, 3, 3, 4]; // max HP gained on reaching level 2, 3, 4
  const LVTYPES = ["shield", "bow", "mage", "rider", "cook", "forager", "sellsword", "axeman", "ranger", "slinger"];
  // unit moves: each unlocks at a level and shares the hero's cooldown rule (cd+1, ticks down at the owner's turn start)
  const UABIL = {
    shield: [
      { id: "wall", lv: 2, cd: 3, mode: "self", names: { p: "Shield Wall", e: "Bone Bulwark" }, desc: "Raise the shield: +3 Armor for this unit and +1 Armor for adjacent allies until your next turn. Uses the action." },
      { id: "bash", lv: 4, cd: 3, mode: "adj", names: { p: "Shield Bash", e: "Skull Crack" }, desc: "Slam an adjacent foe with advantage (roll two d20, keep the best). On a hit the foe is stunned for a turn." },
    ],
    bow: [
      { id: "pin", lv: 2, cd: 3, mode: "tgt", names: { p: "Pinning Shot", e: "Gloom Snare" }, desc: "Shoot a foe in range. On a hit it can't move on its next turn." },
      { id: "volley", lv: 4, cd: 4, mode: "tgt", names: { p: "Volley", e: "Rain of Gristle" }, desc: "Shoot a foe and up to 2 more foes within 2 hexes of it, each at -2 to hit." },
    ],
    mage: [
      { id: "fire", lv: 2, cd: 3, mode: "tgt", names: { p: "Hearthfire Burst", e: "Cauldron Boil" }, desc: "Blast a foe in range. Foes next to it are splashed for half damage with their own rolls." },
    ],
    rider: [
      { id: "trample", lv: 2, cd: 3, mode: "self", names: { p: "Trample", e: "Grave Stampede" }, desc: "Strike every foe next to the rider (up to 3), each with its own roll and +2 damage." },
      { id: "spur", lv: 4, cd: 3, mode: "free", names: { p: "Spur On", e: "Hellhound Howl" }, desc: "Free action. +2 move this turn if the rider hasn't moved yet." },
    ],
    cook: [
      { id: "feast", lv: 2, cd: 4, mode: "self", names: { p: "Hearty Feast", e: "Grim Banquet" }, desc: "Heal every ally within 2 hexes 1d6 + 3 + level. Uses the action." },
    ],
    sellsword: [
      { id: "lunge", lv: 2, cd: 3, mode: "adj", names: { p: "Lunge" }, desc: "Strike an adjacent foe with advantage (roll two d20, keep the best)." },
    ],
    axeman: [
      { id: "cleave", fx: "trample", lv: 2, cd: 3, mode: "self", names: { p: "Cleave" }, desc: "Swing at every foe next to the axeman (up to 3), each with its own roll and +2 damage." },
    ],
    ranger: [
      { id: "snare", fx: "pin", lv: 2, cd: 3, mode: "tgt", names: { p: "Snare Shot" }, desc: "Shoot a foe in range. On a hit it can't move on its next turn." },
    ],
    forager: [
      { id: "haul", lv: 2, cd: 3, mode: "free", names: { p: "Quick Haul", e: "Gravedigger's Haste" }, desc: "Free action. +3 move this turn and you can gather again after unloading." },
    ],
  };
  const UAB_ID = {}; for (const t in UABIL) for (const A of UABIL[t]) UAB_ID[A.id] = Object.assign({ type: t }, A);
  // neutral camps (rules v4)
  const CAMP = {
    hamlet: { tribute: [40, 15], guard: "slinger", n: 2, ask: "Keep one of your pieces next to the hamlet for 2 turns in a row", perk: "+4 gold and +3 provisions every turn, and 2 Halfling Slingers join you" },
    lodge: { tribute: [60, 0], guard: "ranger", n: 1, ask: "Clear the beasts within 3 hexes, then stand a piece next to the lodge", perk: "a Ranger joins you, sight 5 around the lodge, and 20% off hires at any Sellsword Inn" },
  };
  const HIRES = ["sellsword", "axeman", "ranger"];
  // missions: handcrafted tables for solo play. Map legend: T our Tavern, S the Spire, P/E start points without a heart,
  // c wolf, b wight, t troll, K the Troll King, I/H/L camps, O/Y objective hexes, A cart, C captive, s raider landing.
  const MISSIONS = [
    { id: "ford", name: "The Ford Road", tag: "River crossing · 13 × 15", diff: "apprentice", par: 14, goal: "escort", gold: 70,
      intro: "The brewer's cart is stuck on the wrong side of the Millrace, and the Hollow Court has heard there's cheese aboard.",
      obj: "Escort the Supply Cart over a ford to the Waystone. Don't lose the cart or the Tavern.",
      win: "The cart rolls up to the Waystone. Cheese for everyone.", lose: "The cart is lost in the river mud.",
      map: [
      "xx..f....h.xx",
      "x.O..f..S..gx",
      "..f..c....p..",
      ".g..f..h..f..",
      "f...r..f...ff",
      "..h...g....f.",
      "..w...ww...w.",
      "wwdwwwdwwwdww",
      ".w...ww...w..",
      "..f..b....f.I",
      ".p...f.h..g..",
      "f..h.....f..f",
      "..g..A.f..p..",
      "x...f.T..r..x",
      "xx.f.....f.xx",
    ] },
    { id: "pass", name: "Hearthhill Pass", tag: "Mountain pass · 11 × 19", diff: "apprentice", par: 16, goal: "hold", turns: 5, supCap: 10, gold: 80,
      intro: "Hearthhill's beacon watches the only road through the crags. Whoever keeps a lantern lit on its crown owns the pass.",
      obj: "Start 5 of your turns with a piece on the beacon hill and no foe on it. Supply is capped at 10.",
      win: "The beacon burns all night. The caravans come our way.", lose: "The Court holds the pass tonight.",
      map: [
      "xxx..S..xxx",
      "xx.......xx",
      "x..f.g.f..x",
      "x.h.....h.x",
      "xx..f.f..xx",
      "xxx..p..xxx",
      "xxxx.r.xxxx",
      "xxx.h.h.xxx",
      "xx..hYh..xx",
      "xI..YYY..Hx",
      "xx..hYh..xx",
      "xxx.h.h.xxx",
      "xxxx.r.xxxx",
      "xxx..p..xxx",
      "xx..f.f..xx",
      "x.h.....h.x",
      "x..f.g.f..x",
      "xx.......xx",
      "xxx..T..xxx",
    ] },
    { id: "mire", name: "Mire of Lost Lanterns", tag: "Swampy marsh · 15 × 17", diff: "adventurer", par: 18, goal: "rescue", gold: 70,
      intro: "Wren the Ranger went into the Mire after a lost lantern and never came back. The bog wights have her caged.",
      obj: "Reach Wren's cage, then bring her back next to the Tavern. Marsh costs 2 move and lowers Armor.",
      win: "Wren is home, muddy and grinning. She owes the bar three rounds.", lose: "Wren is lost to the Mire.",
      map: [
      "xmm..f..mm...xx",
      "..m.w..m..m.S.x",
      ".mf.wm..b.m....",
      "m..mm.b.C.bm.g.",
      ".g..w..b..mw..m",
      "m.c.mm.f.m..f..",
      ".L.c..m..wm.r..",
      "..m..ww.m..m.p.",
      "f.mm.m..f.mm...",
      ".w..p.m..m..wm.",
      "..f..mm.h..m...",
      "m..r..w.m.f..H.",
      ".g.mm..m..mm...",
      "..m..f..p..m.g.",
      "mf..m.....f..m.",
      "x..m...T..m..mx",
      "xx.f.......f.xx",
    ] },
    { id: "maze", name: "The Thornwood Maze", tag: "Forest maze · 13 × 19", diff: "adventurer", par: 20, goal: "notavern", gold: 110,
      intro: "The Tavern is three days behind you. The Barrow Spire hides deep in the Thornwood, and there is nobody left to send.",
      obj: "Topple the Barrow Spire with the band you brought. You have no Tavern: hire sellswords at the inn. If the Warden falls, it's over.",
      win: "The Spire splinters among the thorns. The band walks home singing.", lose: "The Warden falls in the Thornwood.",
      map: [
      "xxfff.S.fffxx",
      "xf...g.....fx",
      "ff.fffff.f.ff",
      "f..f...f.f..f",
      "f.ff.r.f.ff.f",
      "f....f.....pf",
      "fff.fff.ffxff",
      "f.g.f.....f.f",
      "f.fff.fxf.f.f",
      "f...f.I.f...f",
      "fxf.f.f.fff.f",
      "f.f...f...f.f",
      "f.ffff.fff..f",
      "f..r.f.f.g.ff",
      "ff.f.f...f..f",
      "f..f.fff.ff.f",
      "f.ff...f....f",
      "f....f...f.xf",
      "xxff..P..ffxx",
    ] },
    { id: "isle", name: "Lantern Isle", tag: "Island lake · 15 × 15", diff: "adventurer", par: 13, goal: "survive", turns: 12, gold: 90, raid: true,
      intro: "Our sister tavern sits on a lake with four causeways. Tonight the Hollow Court comes across all of them.",
      obj: "Keep the Tavern standing for 12 turns. Raiders land from the corners every other turn.",
      win: "Dawn. The ferry brings help and the raiders melt into the mist.", lose: "The island tavern goes dark.",
      map: [
      "s....f...f....s",
      ".f..h...h...f..",
      "..wwwwwdwwwww..",
      ".wwwwwwdwwwwww.",
      "fww..f...f..wwf",
      ".ww.g..h..p.ww.",
      "Hww.f.....f.wwI",
      ".dd..p.T.g..dd.",
      ".ww.f.....f.ww.",
      ".ww.p..h..g.ww.",
      "fww..f...f..wwf",
      ".wwwwwwdwwwwww.",
      "..wwwwwdwwwww..",
      ".f..h...h...f..",
      "s....f...f....s",
    ] },
    { id: "troll", name: "The Troll King's Hoard", tag: "Hill caves · 15 × 19", diff: "legend", par: 20, goal: "slay", gold: 80,
      intro: "The Moss Troll King sleeps on the richest hoard in the hills, and the Pale Gourmand wants it for his larder.",
      obj: "Land the killing blow on the Moss Troll King (60 HP) before the Court does.",
      win: "The Troll King topples onto his own gold. The hoard is ours.", lose: "The Court claims the Troll King's hoard.",
      map: [
      "xx..f..S...f.xx",
      "x..g...f..p...x",
      "..f..h...h..f..",
      ".p..xx...xx..g.",
      "f..xx..c..xx..f",
      "..xx.f...f.xx..",
      "L.x..t...t..x.H",
      "..x.x.hhh.x.x..",
      ".fx.x.h.h.x.xf.",
      "..x...hKh...x..",
      ".fx.x.h.h.x.xf.",
      "..x.x.hhh.x.x..",
      "I.x..t...t..x..",
      "..xx.f...f.xx..",
      "f..xx..c..xx..f",
      ".g..xx...xx..p.",
      "..f..h...h..f..",
      "x..p...f..g...x",
      "xx..f..T...f.xx",
    ] },
  ];
  const MDEF = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
  const DIFF = {
    apprentice: { name: "Apprentice", inc: 0.8, wave: 6, waveTurn: 16, supMax: 10, forge: 9, hall: 12, start: 50 },
    adventurer: { name: "Adventurer", inc: 1.0, wave: 5, waveTurn: 13, supMax: 14, forge: 7, hall: 9, start: 60 },
    legend: { name: "Legend", inc: 1.3, wave: 4, waveTurn: 10, supMax: 20, forge: 5, hall: 7, start: 80 },
  };
  const RUMORS = [
    "A travelling bard swears the gumbo here once raised a man from the dead. He was only napping.",
    "The Hollow Court has been seen sniffing round the bread ovens again.",
    "Talk at the bar: the Moss Troll will trade the Mother Lode for a good biscuit. It will not.",
    "The cook says the stew is “mostly” beef. Nobody asks about the rest.",
    "Somebody carved “nat 20” into the bar top. The owner left it there.",
    "Word is the Pale Gourmand wants our recipe book. He'll have to roll for it.",
    "A Barrow Wolf was seen dragging off a whole wheel of cheese. Respect.",
    "A regular's tip: forests are good cover, hills are good sightlines.",
    "The bones out north rattle louder at night. Keep the lanterns lit.",
    "New menu every week. Adventurers eat here.",
    "The dishwasher claims he once out-rolled a dragon. He rolled a 3.",
    "Gold buys troops, provisions feed them. Hold the farmsteads.",
  ];

  // ---------------- hex helpers ----------------
  function center(c, r) { return { x: MG + SQ3 * R * (c + 0.5 * (r & 1)) + (SQ3 * R) / 2, y: MG + R + 1.5 * R * r }; }
  function toCube(c, r) { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; }
  function hexDist(a, b) { const A = toCube(a.c, a.r), B = toCube(b.c, b.r); return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])); }
  const NB = [[[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]], [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]];
  function nbrs(c, r) { return NB[r & 1].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS); }
  function pick(wx, wy) {
    const px = wx - MG - (SQ3 * R) / 2, py = wy - MG - R;
    const q = ((SQ3 / 3) * px - (1 / 3) * py) / R, rr = ((2 / 3) * py) / R;
    let x = q, z = rr, y = -x - z, rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
    const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    const r = rz, c = rx + (r - (r & 1)) / 2;
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    return { c, r };
  }
  function rowStr(r) {
    const H = G && G.sk ? (COLS === 15 ? SKH4 : SKH) : G && G.rv >= 2 ? (COLS === 17 ? HALF42 : HALF2) : (COLS === 15 ? HALF4 : HALF);
    const n = H.length * 2 - 1, mid = H.length - 1;
    return r >= mid ? H[n - 1 - r] : H[r].split("").reverse().join("").replace(/T/g, "S");
  }

  // ---------------- state ----------------
  let G = null, sel = null, mode = null, reachInfo = null, idSeq = 1;
  let pace = "normal", actor = null, netStop = null, netSeq = 0, recEvents = [];
  try { if (localStorage.getItem("onyx-pace") === "fast") pace = "fast"; } catch (e) {}
  const me = () => (G && G.localSide) || "p";
  const team = (s) => (s === "p" || s === "q" ? "p" : s === "e" || s === "f" ? "e" : s);
  const sideFriend = (s) => team(s) === team(me());
  const isFriend = (u) => !!(u && u.side !== "n" && sideFriend(u.side));
  const isTeams = () => !!(G && G.order && G.order.length === 4);
  const order = () => (G && G.order) || ["p", "e"];
  const isOut = (s) => !!(G && G.out && G.out.includes(s));
  function isBot(side) {
    if (G && G.bots && G.bots.includes(side)) return true;
    if (typeof net4 !== "undefined" && net4 && net4.bots && net4.sides) {
      const i = net4.sides.indexOf(side);
      return i >= 0 && !!net4.bots[i];
    }
    return false;
  }
  function botsFromNet(r) {
    if (!r || !r.sides) return (G && G.bots) || [];
    return r.sides.filter((sd, i) => r.bots && r.bots[i]);
  }
  function amController() {
    const ses = typeof netSes === "function" ? netSes() : null;
    if (!ses) return false;
    const bots = (typeof net4 !== "undefined" && net4 && net4.bots) || [];
    const away = (typeof net4 !== "undefined" && net4 && net4.away) || [];
    const n = Math.max(4, bots.length, away.length, (net4 && net4.teams && net4.teams.length) || 0);
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (bots[i]) continue;
      if (!away[i]) { best = i + 1; break; }
    }
    if (!best) {
      for (let i = 0; i < n; i++) if (!bots[i]) { best = i + 1; break; }
    }
    return ses.seat === best || (ses.seat == null && best === 1);
  }
  function nextSide(from) {
    const o = order(); let i = o.indexOf(from);
    for (let k = 0; k < o.length; k++) { i = (i + 1) % o.length; if (!isOut(o[i])) return o[i]; }
    return from;
  }
  const them = () => nextSide(me());
  const heroName = (s) => UT.hero.names[s] || UT.hero.names[team(s)];
  const nameFor = (b, s) => b.names[s] || b.names[team(s)] || b.names.p || b.names.n;
  const homeHeart = () => heart(me()) || G.units.find((u) => u.type === "heart" && isFriend(u)) || (G.P[me()] && G.P[me()].hero && G.units.includes(G.P[me()].hero) ? G.P[me()].hero : null) || G.units.find((u) => u.side === me()) || G.units[0];
  const isMine = (u) => !!(u && u.side === me());
  const isOnline = () => !!(G && G.mode === "online");
  const tileAt = (c, r) => (G && c >= 0 && r >= 0 && c < COLS && r < ROWS ? G.map[key(c, r)] : null);
  // the piece on a hex; an archer inside a watchtower sits on top of it
  const unitAt = (c, r) => { let f = null; for (const u of G.units) if (u.c === c && u.r === r) { if (u.tw) return u; if (!f) f = u; } return f; };
  const heart = (side) => G.units.find((u) => u.type === "heart" && u.side === side);
  const isBld = (u) => !!UT[u.type].bld;
  const rv2 = () => !!(G && G.rv >= 2);
  const rv3 = () => !!(G && G.rv >= 3);
  const rv4 = () => !!(G && G.rv >= 4);
  // skirmish: a quick table. Small map, fat purses, double mines, quick builds, and a turn cap decided on score.
  const sk = () => !!(G && G.sk);
  const SK = { cap: 18, gold: 140, goldE: 70, prov: 30, extras: 1 };
  const SKX = { g: 2, G: 2, p: 2 };
  const hallCost = () => (sk() ? [60, 10] : HALL.cost);
  const baseSup = () => (sk() ? 11 : rv2() ? 8 : 6);
  function dcfg() {
    const D = DIFF[G.diff] || DIFF.adventurer;
    return sk() ? Object.assign({}, D, { wave: Math.max(3, D.wave - 2), waveTurn: Math.ceil(D.waveTurn / 2), forge: Math.ceil(D.forge / 2), hall: Math.ceil(D.hall / 2) }) : D;
  }
  const unitPts = (u) => { const b = UT[u.type]; if (u.type === "heart") return 2 * Math.max(0, u.hp); if (u.type === "hero") return 20; const c = (b.cost || b.hire || [20])[0]; return Math.round(c / 2); };
  function skScore(t) {
    let n = 0;
    for (const sd of order()) if (team(sd) === t) {
      n += Math.floor(Math.max(0, G.P[sd].gold) / 2);
      for (const u of G.units) if (u.side === sd) n += unitPts(u);
    }
    return n;
  }
  function skWinner() {
    const a = skScore("p"), b = skScore("e");
    if (a !== b) return a > b ? "p" : "e";
    const hp = (t) => G.units.filter((u) => u.type === "heart" && team(u.side) === t).reduce((x, u) => x + u.hp, 0);
    return hp("p") >= hp("e") ? "p" : "e";
  }
  const skCapReached = () => !!(G && G.sk && G.cap && G.turn > G.cap && !G.over);
  // action tracker: "ready" = unmoved and unacted, "part" = one of the two used, "spent" = both used.
  // Foragers count as spent once they have moved, the cart once it has moved (neither has a second action).
  function uState(u) {
    if (!u || isBld(u) || u.peace) return null;
    if (u.type === "cart" || u.type === "forager") return u.moved ? "spent" : u.acted ? "part" : "ready";
    if (u.moved && u.acted) return "spent";
    return u.moved || u.acted ? "part" : "ready";
  }
  const readyUnits = (side) => G.units.filter((u) => u.side === (side || me()) && (uState(u) === "ready" || uState(u) === "part"));
  const idleUnits = (side) => G.units.filter((u) => u.side === (side || me()) && uState(u) === "ready" && u.type !== "forager" && u.type !== "cart");
  const NOWARN = "onyx-no-endwarn";
  const warnOn = () => { try { return localStorage.getItem(NOWARN) !== "1"; } catch (e) { return true; } };
  function setWarn(v) {
    try { if (v) localStorage.removeItem(NOWARN); else localStorage.setItem(NOWARN, "1"); } catch (e) {}
    document.querySelectorAll(".warn-label").forEach((x) => (x.textContent = v ? "End-turn warning: On" : "End-turn warning: Off"));
  }
  function endWarnOpen() { const m = $("#endwarn"); return !!(m && !m.hidden); }
  function askEndTurn() {
    if (!G || G.busy || G.over || G.side !== me() || endWarnOpen()) return;
    const n = idleUnits().length;
    if (n && warnOn() && !autoplayP) {
      $("#ew-title").textContent = `${n} unit${n > 1 ? "s" : ""} still ready`;
      $("#ew-text").textContent = `${n > 1 ? "They haven't" : "It hasn't"} moved or acted yet. End your turn anyway?`;
      $("#ew-skip").checked = false;
      $("#endwarn").hidden = false;
      return;
    }
    endTurn();
  }
  function endWarnClose(go) {
    const m = $("#endwarn"); if (!m || m.hidden) return;
    if ($("#ew-skip").checked && go) setWarn(false);
    m.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (go) endTurn();
  }
  async function skFinish() { G.skEnd = { p: skScore("p"), e: skScore("e") }; await endGame(skWinner()); }
  const isCamp = (u) => !!(u && UT[u.type] && UT[u.type].camp);
  const mdef = () => (G && G.mission ? MDEF[G.mission.id] : null);
  const lvOn = (u) => rv3() && u.side !== "n" && LVTYPES.includes(u.type);
  const ulv = (u) => u.lv || 1;
  const carryCap = (u) => (sk() ? 60 : 30) + (lvOn(u) ? 5 * (ulv(u) - 1) : 0);
  const uabName = (A, side) => A.names[team(side)] || A.names.p;
  const CARRY = 30, GATHER = { g: 15, G: 25, p: 10 }, PASSIVE = { g: 2, G: 5 }, RAISE = [30, 0], FB = ["wall", "watch", "larder"];
  const supMax = () => (rv2() ? 22 : 18);
  // "Last orders": from turn 31 every piece hits a little harder each 10 turns, so long games come to a close
  const lastOrders = () => (rv2() && G.turn > 30 ? Math.min(3, Math.floor((G.turn - 21) / 10)) : 0);
  const byId = (id) => G.units.find((x) => x.id === id) || null;
  function uname(u) { return u.nm || nameFor(UT[u.type], u.side); }
  function glyphOf(u) { const g = UT[u.type].glyph; return typeof g === "object" ? (g[u.side] || g[team(u.side)]) : g; }

  function makeUnit(side, type, c, r, extra) {
    const b = UT[type];
    const u = Object.assign({ id: idSeq++, side, type, c, r, hp: b.hp, mhp: b.hp, moved: false, acted: false, movedDist: 0, stun: 0, cd: {}, buff: {}, items: [], xp: 0, lv: 1 }, extra || {});
    G.units.push(u);
    return u;
  }
  function st(u) {
    const b = UT[u.type], P = G.P[u.side];
    let atk = b.atk || 0, dmg = b.dmg ? b.dmg.slice() : null, ac = b.ac, mv = b.mv || 0, rng = b.rng || 0, sight = b.sight || 2;
    if (u.type === "hero") { atk += u.lv - 1; dmg[2] += u.lv - 1; }
    if (lvOn(u)) { const L = ulv(u); atk += (L >= 2 ? 1 : 0) + (L >= 4 ? 1 : 0); if (dmg) dmg[2] += (L >= 3 ? 1 : 0) + (L >= 4 ? 1 : 0); }
    if (u.buff.wall) ac += 3;
    if (!b.bld && G.map.length) { const tt = tileAt(u.c, u.r); if (tt && tt.t === "m") ac -= 1; }
    if (u.buff.guard) ac += 1;
    if (P && P.forge && !b.bld && dmg) { atk++; dmg[2]++; }
    for (const it of u.items) { const I = ITEMS[it]; ac += I.ac || 0; atk += I.atk || 0; if (dmg) dmg[2] += I.dmg || 0; mv += I.mv || 0; }
    if (u.buff.toast) atk += 2;
    if (u.buff.mv) mv += u.buff.mv;
    if (u.tw) { rng += 2; ac += 2; atk += 1; sight += 1; }
    const lo = lastOrders(); if (lo && dmg && !b.bld) { atk += lo; dmg[2] += lo; }
    return { atk, dmg, ac, mv, rng, sight };
  }
  function effRange(u) { const s = st(u); const t = tileAt(u.c, u.r); return s.rng + (s.rng > 1 && t.t === "h" ? 1 : 0); }
  function supplyUsed(side) { return G.units.filter((u) => u.side === side).reduce((a, u) => a + (UT[u.type].sup || 0), 0); }
  function supplyCap(side) {
    if (G.mission && side === "p" && mdef().supCap) return Math.min(mdef().supCap, baseSup() + 4 * G.units.filter((u) => u.side === side && u.type === "larder").length);
    if ((side === "p" || isOnline()) && !isBot(side)) return Math.min(supMax(), baseSup() + 4 * G.units.filter((u) => u.side === side && u.type === "larder").length);
    const D = dcfg();
    const x = rv2() ? 3 : 0;
    return sk() ? Math.min(D.supMax + x, 9 + x + 2 * Math.floor(G.turn / 2)) : Math.min(D.supMax + x, 6 + x + 2 * Math.floor(G.turn / 3));
  }
  function income(side) {
    let g = rv2() ? 8 : 10, p = rv2() ? 3 : 4;
    if (sk()) { g += 3; p += 1; }
    for (const t of G.map) if (t.owner === side) {
      if (rv2()) { if (t.t === "p") p += 1; else g += (PASSIVE[t.t] || 0) * (sk() ? 2 : 1); }
      else { g += TER[t.t].gold || 0; p += TER[t.t].prov || 0; }
    }
    if (G.P[side].hall) g += 6;
    p += 3 * G.units.filter((u) => u.side === side && u.type === "larder").length;
    if (rv4()) for (const c of G.units) if (c.type === "hamlet" && c.ally === side) { g += 4; p += 3; }
    if ((side === "e" && !isOnline()) || isBot(side)) { const k = dcfg().inc; g = Math.round(g * k); p = Math.round(p * k); }
    return { g, p };
  }
  function tileExplored(t) {
    return !!(t && G && G.explored && G.explored[key(t.c, t.r)]);
  }
  function tileLine(t, opts) {
    if (!t || !TER[t.t]) return "";
    if (!tileExplored(t)) return `<p class="tile-line">The fog hides this tile.</p>`;
    const T = TER[t.t];
    let own = "";
    if (seen(t.c, t.r)) {
      if (t.owner === me()) own = " Held by you.";
      else if (isTeams() && sideFriend(t.owner)) own = ` Held by ${heroName(t.owner)}, your ally.`;
      else if (t.owner === "p" || t.owner === "q" || t.owner === "e" || t.owner === "f") own = ` Held by ${heroName(t.owner)}.`;
    }
    const searched = t.t === "r" && t.searched ? " Already searched." : "";
    const lead = (opts && opts.standing) ? `Standing on <b>${T.name}</b>. ` : (opts && opts.omitName ? "" : `<b>${T.name}</b> `);
    return `<p class="tile-line">${lead}${tinfo(t, opts && opts.standing)}${own}${searched}</p>`;
  }
  function tinfo(t, standing) {
    let s = (rv2() && TER2[t.t]) || TER[t.t].info;
    if (sk() && TER2SK[t.t]) s = TER2SK[t.t];
    if (t.raise) s += ` A new Farmstead is going up here: ready in ${t.raise.left} turn${t.raise.left > 1 ? "s" : ""}.`;
    if (!standing) {
      const b = G.units.find((u) => u.c === t.c && u.r === t.r && isBld(u) && u.type !== "heart");
      if (b && unitSeen(b)) { s += ` <b>${uname(b)}</b> (${b.hp}/${b.mhp} HP): ${UT[b.type].desc}`; const g = b.g && byId(b.g); if (g) s += ` ${uname(g)} is inside.`; }
    }
    return s;
  }

  function newGame(diff, o) {
    const skm = !!(o && o.sk);
    idSeq = 1; setDims(skm ? 11 : 13, skm ? 15 : 21);
    G = { v: 1, rv: 4, cols: COLS, rows: ROWS, diff: diff || "adventurer", turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", map: [], units: [], P: {}, explored: [], log: [], quests: [], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() }, rumor: Math.floor(Math.random() * RUMORS.length) };
    if (skm) { G.sk = 1; G.cap = SK.cap; }
    G.P.p = { gold: skm ? SK.gold : 70, prov: skm ? SK.prov : 20, forge: false, hall: false, heroDown: 0, hero: null };
    G.P.e = { gold: skm && o.pvp ? SK.gold : DIFF[diff].start + (skm ? SK.goldE : 0), prov: skm ? SK.prov : 20, forge: false, hall: false, heroDown: 0, hero: null };
    for (let r = 0; r < ROWS; r++) {
      const row = rowStr(r);
      for (let c = 0; c < COLS; c++) {
        let ch = row[c], t = ch;
        if ("TSc".includes(ch)) t = ".";
        G.map.push({ c, r, t, owner: null, searched: false });
        if (ch === "T") makeUnit("p", "heart", c, r);
        if (ch === "S") makeUnit("e", "heart", c, r);
        if (ch === "c") makeUnit("n", r === (ROWS - 1) / 2 ? "wight" : "wolf", c, r);
        if (ch === "G") makeUnit("n", "troll", c, r);
      }
    }
    G.explored = new Array(COLS * ROWS).fill(0);
    const T = heart("p"), S = heart("e");
    G.P.p.hero = makeUnit("p", "hero", T.c, T.r - 1);
    makeUnit("p", "shield", T.c - 1, T.r - 1); makeUnit("p", "shield", T.c + 1, T.r); makeUnit("p", "bow", T.c - 1, T.r);
    G.P.e.hero = makeUnit("e", "hero", S.c, S.r + 1);
    makeUnit("e", "shield", S.c + 1, S.r + 1); makeUnit("e", "shield", S.c - 1, S.r); makeUnit("e", "bow", S.c + 1, S.r);
    if (diff === "legend") makeUnit("e", "bow", S.c, S.r + 2);
    for (const sd of ["p", "e"]) { const sp = spawnSpot(sd); if (sp) makeUnit(sd, "forager", sp.c, sp.r); }
    if (skm) for (const sd of ["p", "e"]) skExtras(sd);
    placeCamps();
    G.quests = [
      { id: "mines", name: "The Hungry Mine", desc: "Hold 3 gold mines at once.", reward: "+50 gold", done: false },
      { id: "creeps", name: "Wolves at the Larder", desc: "Defeat 3 wild beasts (wights, wolves or the troll).", reward: "+40 provisions, +50 hero XP", done: false },
      { id: "ruins", name: "The Lost Recipe", desc: "Search 2 old ruins.", reward: "The Gilded Ladle (+2 hero damage)", done: false },
      { id: "spire", name: "Supper for the Court", desc: "Topple the Barrow Spire at the far end of the table.", reward: "Victory", done: false },
    ];
  }

  // skirmish extras: one more shield, one more bow and a second forager, set down beside the tavern
  function skExtras(sd) {
    const T = heart(sd); if (!T) return;
    const back = team(sd) === "p" ? 1 : -1;
    for (const t of ["shield", "bow", "forager"]) {
      const sp = freeNear(T, 2, (a, b) => Math.abs(a.r - (T.r + back)) - Math.abs(b.r - (T.r + back)));
      if (sp) makeUnit(sd, t, sp.c, sp.r);
    }
  }
  function newGame4(o) {
    const skm = !!(o && o.sk);
    idSeq = 1; setDims(skm ? 15 : 17, skm ? 15 : 21);
    const diff = (typeof net4 !== "undefined" && net4 && net4.diff) || "adventurer";
    G = { v: 1, diff, turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", rv: 4, cols: COLS, rows: ROWS, order: ["p", "e", "q", "f"], out: [], bots: botsFromNet(typeof net4 !== "undefined" ? net4 : null), map: [], units: [], P: {}, explored: [], log: [], quests: [], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() }, rumor: Math.floor(Math.random() * RUMORS.length) };
    if (skm) { G.sk = 1; G.cap = SK.cap; }
    for (const sd of G.order) G.P[sd] = { gold: (isBot(sd) ? (DIFF[G.diff] || DIFF.adventurer).start + (skm ? SK.goldE : 0) : (skm ? SK.gold - 20 : 60)), prov: skm ? SK.prov : 20, forge: false, hall: false, heroDown: 0, hero: null };
    for (let r = 0; r < ROWS; r++) {
      const row = rowStr(r);
      for (let c = 0; c < COLS; c++) {
        const ch = row[c];
        G.map.push({ c, r, t: "TSc".includes(ch) ? "." : ch, owner: null, searched: false });
        if (ch === "T") makeUnit(c < COLS / 2 ? "p" : "q", "heart", c, r);
        if (ch === "S") makeUnit(c < COLS / 2 ? "f" : "e", "heart", c, r);
        if (ch === "c") makeUnit("n", r === (ROWS - 1) / 2 ? "wight" : "wolf", c, r);
        if (ch === "G") makeUnit("n", "troll", c, r);
      }
    }
    G.explored = new Array(COLS * ROWS).fill(0);
    for (const sd of G.order) {
      const T = heart(sd);
      if (team(sd) === "p") {
        G.P[sd].hero = makeUnit(sd, "hero", T.c, T.r - 1);
        makeUnit(sd, "shield", T.c - 1, T.r - 1); makeUnit(sd, "shield", T.c + 1, T.r); makeUnit(sd, "bow", T.c - 1, T.r);
      } else {
        G.P[sd].hero = makeUnit(sd, "hero", T.c, T.r + 1);
        makeUnit(sd, "shield", T.c + 1, T.r + 1); makeUnit(sd, "shield", T.c - 1, T.r); makeUnit(sd, "bow", T.c + 1, T.r);
      }
    }
    for (const sd of G.order) { const sp = spawnSpot(sd); if (sp) makeUnit(sd, "forager", sp.c, sp.r); }
    if (skm) for (const sd of G.order) skExtras(sd);
    placeCamps();
  }

  // ---------------- missions ----------------
  const MKEY = "onyx-missions-v1";
  function mprog() { try { return JSON.parse(localStorage.getItem(MKEY)) || {}; } catch (e) { return {}; } }
  function mprogSet(id, stars) { try { const p = mprog(); p[id] = Math.max(p[id] || 0, stars); localStorage.setItem(MKEY, JSON.stringify(p)); } catch (e) {} }
  const mUnlocked = (i) => i === 0 || (mprog()[MISSIONS[i - 1].id] || 0) > 0;
  function newMission(id) {
    const D = MDEF[id], rows = D.map;
    idSeq = 1; setDims(rows[0].length, rows.length);
    G = { v: 1, rv: 4, cols: COLS, rows: ROWS, diff: D.diff, turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", map: [], units: [], P: {}, explored: [], log: [],
      quests: [{ id: "mission", name: D.name, desc: D.obj, reward: "Victory", done: false }], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() },
      rumor: Math.floor(Math.random() * RUMORS.length), mission: { id, held: 0, fell: false } };
    G.P.p = { gold: D.gold || 70, prov: 20, forge: false, hall: false, heroDown: 0, hero: null };
    G.P.e = { gold: DIFF[D.diff].start, prov: 20, forge: false, hall: false, heroDown: 0, hero: null };
    const anchors = {}, camps = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const ch = rows[r][c];
      let t = ch;
      if ("TSPEcbtIHLOACsK".includes(ch)) t = ch === "K" ? "G" : ".";
      if (ch === "Y") t = "h";
      const tile = { c, r, t, owner: null, searched: false };
      if (ch === "O" || ch === "Y") tile.obj = true;
      if (ch === "s") tile.spawn = true;
      G.map.push(tile);
      if (ch === "T") makeUnit("p", "heart", c, r);
      if (ch === "S") makeUnit("e", "heart", c, r);
      if ("TSPE".includes(ch)) anchors[ch] = { c, r };
      if (ch === "c") makeUnit("n", "wolf", c, r);
      if (ch === "b") makeUnit("n", "wight", c, r);
      if (ch === "t") makeUnit("n", "troll", c, r);
      if (ch === "K") makeUnit("n", "trollking", c, r);
      if (ch === "A") makeUnit("p", "cart", c, r);
      if (ch === "C") { const w = makeUnit("n", "ranger", c, r, { peace: -1, captive: true, nm: "Wren the Ranger" }); w.mhp = w.hp = 22; }
      if ("IHL".includes(ch)) camps.push([{ I: "inn", H: "hamlet", L: "lodge" }[ch], c, r]);
    }
    for (const [ty, c, r] of camps) addCamp(ty, c, r);
    G.explored = new Array(COLS * ROWS).fill(0);
    const front = (side) => (a, b) => (team(side) === "p" ? a.r - b.r : b.r - a.r);
    const place = (side, type, anchor) => { const sp = freeNear(anchor, 4, front(side)); return sp ? makeUnit(side, type, sp.c, sp.r) : null; };
    const pA = anchors.T || anchors.P, eA = anchors.S || anchors.E || (G.map.find((t) => t.spawn) || { c: 0, r: 0 });
    const pForce = D.goal === "notavern" ? ["shield", "shield", "shield", "bow", "bow", "mage", "cook"] : ["shield", "shield", "bow", "forager"].concat(D.goal === "survive" ? ["shield", "bow"] : []);
    G.P.p.hero = place("p", "hero", pA);
    for (const t of pForce) place("p", t, pA);
    if (D.raid) {
      const sp = G.map.filter((t) => t.spawn)[0];
      G.P.e.hero = place("e", "hero", sp);
    } else {
      G.P.e.hero = place("e", "hero", eA);
      for (const t of ["shield", "shield", "bow", "forager"].concat(D.diff === "legend" ? ["bow"] : [])) place("e", t, eA);
    }
    if (D.goal === "escort") { const cart = G.units.find((u) => u.type === "cart"); if (cart) G.mission.cart = cart.id; }
  }
  async function startMission(id) { stopWatch(); newMission(id); show(null); await boot(false); }
  async function missionEnd(win, why) {
    if (!G || G.over || !G.mission) return;
    G.mission.why = why || "";
    await endGame(win ? "p" : "e");
  }
  function missionStatus() {
    const D = mdef(), M = G.mission; if (!D) return "";
    if (D.goal === "hold") return `Beacon held ${M.held}/${D.turns} turns.`;
    if (D.goal === "survive") return `Turn ${Math.min(G.turn, D.turns)} of ${D.turns}.`;
    if (D.goal === "escort") { const c = G.units.find((u) => u.type === "cart"), o = G.map.find((t) => t.obj); return c && o ? `The cart is ${hexDist(c, o)} hexes from the Waystone.` : ""; }
    if (D.goal === "rescue") { const w = G.units.find((u) => u.captive); return !w ? "" : w.side === "n" ? "Wren is still caged in the Mire." : "Wren is free. Bring her next to the Tavern."; }
    if (D.goal === "slay") { const k = G.units.find((u) => u.type === "trollking"); return k ? `The Troll King has ${k.hp}/${k.mhp} HP.` : ""; }
    if (D.goal === "notavern") { const s = heart("e"); return s ? `The Spire has ${s.hp}/${s.mhp} HP.` : ""; }
    return "";
  }
  async function missionAfterMove(u) {
    const D = mdef(); if (!D || G.over) return;
    if (D.goal === "escort" && u.type === "cart" && tileAt(u.c, u.r).obj) { await missionEnd(true); return; }
    if (D.goal === "rescue") {
      const w = G.units.find((x) => x.captive); if (!w) return;
      if (w.side === "n" && u.side === "p" && hexDist(u, w) === 1) {
        w.side = "p"; delete w.peace; w.moved = w.acted = true; w.buff = {};
        log(`<b>Wren is free!</b> She grabs her bow. Bring her home to the Tavern.`, "good"); Snd.play("level"); ring(w.c, w.r, "#f0d48e"); computeVis();
      }
      const T = heart("p");
      if (w.side === "p" && T && hexDist(w, T) <= 1) await missionEnd(true);
    }
  }
  async function missionTurn() {
    const D = mdef(), M = G.mission; if (!D || G.over) return;
    if (D.goal === "hold") {
      const objs = G.map.filter((t) => t.obj);
      const mine = objs.some((t) => { const o = unitAt(t.c, t.r); return o && o.side === "p" && !isBld(o); });
      const theirs = objs.some((t) => { const o = unitAt(t.c, t.r); return o && team(o.side) === "e"; });
      if (mine && !theirs) { M.held++; log(`The beacon burns on Hearthhill: held <b>${M.held}/${D.turns}</b> turns.`, "good"); }
      else if (theirs) log(`The Court has a foot on Hearthhill. Push them off!`, "warn");
      if (M.held >= D.turns) await missionEnd(true);
    }
    if (D.goal === "survive" && G.turn > D.turns) await missionEnd(true);
  }
  function missionRaid() {
    const D = mdef(); if (!D || !D.raid || G.turn % 2 !== 1) return;
    const n = Math.min(5, 2 + Math.floor(G.turn / 4));
    const pool = ["shield", "bow", "shield"].concat(G.turn >= 5 ? ["mage"] : []).concat(G.turn >= 7 ? ["rider"] : []);
    const spawns = G.map.filter((t) => t.spawn);
    let made = 0;
    for (let i = 0; i < n; i++) {
      const s = spawns[(G.turn + i) % spawns.length], sp = unitAt(s.c, s.r) ? freeNear(s, 2) : s;
      if (!sp) continue;
      makeUnit("e", pool[(G.turn + i) % pool.length], sp.c, sp.r, { moved: false, acted: false }); made++;
    }
    if (made) log(`Lanterns on the water: <b>${made} raiders</b> wade ashore.`, "warn");
    computeVis();
  }

  // ---------------- visibility ----------------
  let vis = new Uint8Array(COLS * ROWS), fogDirty = true;
  function computeVis() {
    vis = new Uint8Array(COLS * ROWS);
    for (const u of G.units) {
      if (!isFriend(u)) continue;
      const s = st(u).sight;
      for (const t of G.map) if (hexDist(u, t) <= s) { vis[key(t.c, t.r)] = 1; G.explored[key(t.c, t.r)] = 1; }
    }
    for (const c of G.units) if (isCamp(c) && c.ally && sideFriend(c.ally)) {
      const s = c.type === "lodge" ? 5 : 2;
      for (const t of G.map) if (hexDist(c, t) <= s) { vis[key(t.c, t.r)] = 1; G.explored[key(t.c, t.r)] = 1; }
    }
    fogDirty = true;
  }
  const seen = (c, r) => !!vis[key(c, r)];
  const unitSeen = (u) => isFriend(u) || seen(u.c, u.r) || (isCamp(u) && !!(G.explored && G.explored[key(u.c, u.r)]));

  // ---------------- movement ----------------
  function reach(u) {
    const S = st(u), best = new Map(), prev = new Map(), start = key(u.c, u.r), tw = new Set();
    best.set(start, 0);
    const q = [[0, u.c, u.r]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, c, r] = q.shift();
      if (d > best.get(key(c, r))) continue;
      for (const [nc, nr] of nbrs(c, r)) {
        const t = tileAt(nc, nr), cost = TER[t.t].cost;
        if (cost > 9) continue;
        const o0 = unitAt(nc, nr), o = o0 && o0.tw ? byId(o0.tw) || o0 : o0;
        const nd = d + cost, k = key(nc, nr);
        if (o && (team(o.side) !== team(u.side) || isBld(o))) {
          if (o.type === "watch" && o.side === u.side && !o.g && (u.type === "bow" || u.type === "mage") && nd <= S.mv && !(best.has(k) && best.get(k) <= nd)) { best.set(k, nd); prev.set(k, key(c, r)); tw.add(k); }
          continue;
        }
        if (nd > S.mv) continue;
        if (best.has(k) && best.get(k) <= nd) continue;
        best.set(k, nd); prev.set(k, key(c, r)); q.push([nd, nc, nr]);
      }
    }
    const res = new Map();
    for (const [k, d] of best) { if (k === start) continue; const c = k % COLS, r = (k / COLS) | 0; if (!unitAt(c, r) || tw.has(k)) res.set(k, d); }
    return { res, prev, start };
  }
  function pathTo(info, k) { const p = []; let cur = k; while (cur !== undefined && cur !== info.start) { p.unshift(cur); cur = info.prev.get(cur); } return p.map((kk) => ({ c: kk % COLS, r: (kk / COLS) | 0 })); }
  function canTarget(a, d) {
    if (team(d.side) === team(a.side) || d.tw || d.peace || isCamp(d)) return false;
    if (isFriend(a) && !seen(d.c, d.r)) return false;
    return hexDist(a, d) <= effRange(a);
  }
  function targetsFrom(a) { return G.units.filter((d) => canTarget(a, d)); }

  // ---------------- animation & effects ----------------
  const FX = { float: [], shots: [], rings: [] };
  function tween(ms, fn) {
    return new Promise((res) => {
      if (window.__onyxNoAnim || ms <= 0) { fn(1); res(); return; }
      const t0 = performance.now();
      (function step(now) { const t = Math.min(1, Math.max(0, (now - t0) / ms)); fn(t); if (t < 1) requestAnimationFrame(step); else res(); })(t0);
    });
  }
  function floatText(c, r, text, col, big) { const p = center(c, r); FX.float.push({ x: p.x, y: p.y - 18, text, col: col || "#f0d48e", t0: performance.now(), dur: big ? 1500 : 1100, big }); }
  function ring(c, r, col) { const p = center(c, r); FX.rings.push({ x: p.x, y: p.y, col, t0: performance.now(), dur: 700 }); }
  function paceWait(extra) {
    const ms = window.__onyxNoAnim ? 0 : (pace === "fast" ? 180 : 750) + (extra || 0);
    return sleep(ms);
  }
  async function animMove(u, path, fast) {
    const show = path.some((p) => seen(p.c, p.r)) || isFriend(u) || G.replaying;
    if (!show || window.__onyxNoAnim) return;
    const step = fast || pace === "fast" ? 90 : (isMine(u) && !G.replaying ? 115 : 200);
    let prev = center(u.c, u.r);
    for (const p of path) {
      const nx = center(p.c, p.r), from = prev;
      Snd.play("step");
      await tween(step, (t) => { const e = t * t * (3 - 2 * t); u.ax = from.x + (nx.x - from.x) * e; u.ay = from.y + (nx.y - from.y) * e - Math.sin(t * Math.PI) * 6; });
      prev = nx;
    }
    u.ax = u.ay = undefined;
  }
  function rec(ev) { if (G && G.recording && ev) recEvents.push(ev); }
  async function lunge(a, d) {
    if (window.__onyxNoAnim) return;
    const A = center(a.c, a.r), D = center(d.c, d.r);
    if (effRange(a) > 1 && hexDist(a, d) > 1) {
      const shot = { x0: A.x, y0: A.y, x1: D.x, y1: D.y, t: 0, side: a.side };
      FX.shots.push(shot);
      await tween(260, (t) => (shot.t = t));
      FX.shots.splice(FX.shots.indexOf(shot), 1);
    } else {
      await tween(200, (t) => { const k = Math.sin(t * Math.PI) * 0.38; a.ax = A.x + (D.x - A.x) * k; a.ay = A.y + (D.y - A.y) * k; });
      a.ax = a.ay = undefined;
    }
  }
  function focus(c, r) {
    const p = center(c, r), s = toScreen(p.x, p.y), m = 80;
    const v = viewCenter();
    if (s.x < m || s.y < m + 40 || s.x > v.x * 2 - m || s.y > v.y * 2 - 56 - m) camTween(p.x, p.y);
  }

  // ---------------- log & banner ----------------
  function log(msg, cls) {
    G.log.push({ msg, cls: cls || "" });
    if (G.log.length > 60) G.log.shift();
    const el = $("#log"); if (!el) return;
    const d = document.createElement("div"); d.className = "line " + (cls || ""); d.innerHTML = msg;
    el.appendChild(d);
    while (el.children.length > 4) el.removeChild(el.firstChild);
    setTimeout(() => d.classList.add("old"), 5000);
  }
  function banner(big, small, ms) {
    const b = $("#banner");
    b.innerHTML = `<div class="b-big">${big}</div>${small ? `<div class="b-small">${small}</div>` : ""}`;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
    return sleep(ms || 1100);
  }

  // ---------------- combat ----------------
  async function attack(a, d, o) {
    o = o || {};
    const A = st(a), D = st(d), ta = tileAt(a.c, a.r), td = tileAt(d.c, d.r);
    let bonus = A.atk; const notes = [];
    if (A.rng > 1 && ta.t === "h" && !isBld(a)) { bonus += 1; notes.push("high ground"); }
    if (A.rng > 1 && hexDist(a, d) === 1 && !isBld(a)) { bonus -= 2; notes.push("point-blank"); }
    if (o.pen) { bonus -= o.pen; notes.push("spread"); }
    let ac = D.ac;
    if (td.t === "f" && !isBld(d) && !UT[a.type].magic) { ac += 2; notes.push("forest cover"); }
    let r1, r2, roll, dmg, auto;
    if (o.rec) {
      r1 = o.rec.r1; r2 = o.rec.r2; roll = o.rec.roll; dmg = o.rec.dmg; auto = o.rec.auto;
      if (auto) a.buff.nat20 = false;
    } else {
      r1 = d20(); r2 = o.adv ? d20() : 0;
      roll = o.adv ? Math.max(r1, r2) : r1;
      auto = !!a.buff.nat20;
      if (auto) { roll = 20; a.buff.nat20 = false; }
    }
    const crit = roll === 20, fumble = roll === 1;
    const hit = crit || (!fumble && roll + bonus >= ac);
    if (!o.rec) {
      dmg = 0;
      if (hit) {
        const [n, s, b] = A.dmg, nn = crit ? n * 2 : n;
        for (let i = 0; i < nn; i++) dmg += rand(s);
        dmg += b;
        if (o.extra) { dmg += rand(6); if (crit) dmg += rand(6); }
        if (a.type === "rider" && a.movedDist >= 3) { dmg += 3; notes.push("charge"); }
        if (o.plus) dmg += o.plus;
        dmg = Math.max(1, dmg);
        if (o.half) dmg = Math.max(1, Math.ceil(dmg / 2));
      }
    }
    if (a.type === "rider" && a.movedDist >= 3 && notes.indexOf("charge") < 0) notes.push("charge");
    const show = unitSeen(a) || unitSeen(d);
    const kind = crit ? "crit" : fumble ? "fumble" : hit ? "hit" : "miss";
    const sgn = bonus >= 0 ? "+" : "−";
    const line = (o.adv ? `${r1} & ${r2}, keep ${roll}` : auto ? "Natural Twenty" : `${roll}`) + ` ${sgn} ${Math.abs(bonus)} = ${roll + bonus} vs AC ${ac}` + (notes.length ? ` <i>(${notes.join(", ")})</i>` : "");
    const verdict = crit ? `Critical! ${dmg} damage` : fumble ? "Fumble!" : hit ? `Hit · ${dmg} damage` : "Miss";
    rec({ type: "attack", aid: a.id, did: d.id, r1, r2, roll, dmg, auto, adv: !!o.adv, extra: !!o.extra, stun: !!o.stun, pen: o.pen || 0, pin: !!o.pin });
    if (show) {
      actor = a;
      focus(d.c, d.r);
      const enemyRoll = !isFriend(a) || G.replaying;
      await Dice.roll({ value: roll, title: `${uname(a)} <em>vs</em> ${uname(d)}`, line, verdict, kind, quick: pace === "fast" || (!enemyRoll && o.quick), tint: team(a.side) === "e" ? (a.side === "f" ? [122, 84, 168] : [92, 60, 128]) : a.side === "n" ? [84, 96, 90] : a.side === "q" ? [52, 128, 98] : null });
      await lunge(a, d);
    }
    if (hit) {
      d.hp -= dmg;
      if (lvOn(a) && !isBld(d) && G.units.includes(a)) gainXP(a, Math.max(1, Math.floor(dmg / 2)));
      if (crit && isFriend(a)) G.stats.crits++;
      if (show) { floatText(d.c, d.r, crit ? `${dmg}!` : `${dmg}`, crit ? "#fff4cf" : "#f0d48e", crit); Snd.play(crit ? "crit" : "hit"); }
      if (o.stun && d.hp > 0 && !isBld(d)) { d.stun = 1; if (show) floatText(d.c, d.r, "Stunned", "#f1e7cf"); }
      if (o.pin && d.hp > 0 && !isBld(d)) { d.pin = 1; if (show) floatText(d.c, d.r, "Pinned", "#f1e7cf"); }
      if (d.hp <= 0) await kill(d, a);
    } else if (show) { floatText(d.c, d.r, fumble ? "Fumble" : "Miss", "#f1e7cf"); Snd.play("miss"); }
    if (show && fumble && isFriend(a)) log(`${uname(a)} fumbles. The dice gods are not amused.`);
    return { hit, dmg, crit };
  }
  async function kill(d, a) {
    const i = G.units.indexOf(d); if (i < 0) return;
    G.units.splice(i, 1);
    if (d.tw) { const T = byId(d.tw); if (T) T.g = null; }
    if (d.g) { const g = byId(d.g); if (g) { g.tw = null; if (isFriend(g) || seen(g.c, g.r)) log(`The Watchtower falls; ${uname(g)} drops to the ground.`, isFriend(g) ? "warn" : "good"); } }
    const seenIt = isFriend(d) || seen(d.c, d.r);
    if (seenIt) ring(d.c, d.r, "#f1e7cf");
    if (sel === d) sel = null;
    if (G.mission) {
      const D = mdef();
      if (d.type === "trollking") { const by = a ? team(a.side) : null; computeVis(); await missionEnd(by === "p", by === "p" ? "" : "The Court landed the killing blow on the Troll King."); if (by !== "p") return; return; }
      if (d.type === "cart") { await missionEnd(false, "The Supply Cart is smashed to kindling."); return; }
      if (d.captive) { await missionEnd(false, "Wren the Ranger has fallen."); return; }
      if (d.type === "hero" && d.side === "p") { G.mission.fell = true; if (D.goal === "notavern") { await missionEnd(false, "The Warden falls in the Thornwood, with no Tavern to patch them up."); return; } }
    }
    if (d.type === "heart") {
      if (isTeams()) {
        const allyLeft = G.units.some((x) => x.type === "heart" && team(x.side) === team(d.side));
        if (allyLeft) {
          if (!G.out.includes(d.side)) G.out.push(d.side);
          for (const x of G.units.filter((x) => x.side === d.side)) { ring(x.c, x.r, "#f1e7cf"); }
          G.units = G.units.filter((x) => x.side !== d.side);
          G.P[d.side].heroDown = 0;
          log(`<b>${heroName(d.side)}'s base has fallen!</b> ${isFriend(d) ? "Your" : "Their"} ally still holds the table.`, isFriend(d) ? "warn" : "good");
          Snd.play(isFriend(d) ? "lose" : "win");
          if (isMine(d)) banner("Your base has fallen", "Help your ally hold the table", 1400);
          computeVis();
          return;
        }
        await endGame(team(d.side) === "e" ? "p" : "e"); return;
      }
      await endGame(team(d.side) === "e" ? "p" : "e"); return;
    }
    if (a && a.side !== "n") {
      const b = UT[d.type];
      const xp = b.xp || 0;
      if (xp) grantXP(a.side, a.type === "hero" ? xp : Math.round(xp * 0.5));
      if (xp && lvOn(a) && G.units.includes(a)) gainXP(a, xp);
      if (b.bounty) { G.P[a.side].gold += b.bounty; if (isFriend(a) && seenIt) { floatText(d.c, d.r, `+${b.bounty} gold`, "#d2ac5c"); Snd.play("coin"); } }
      if (isFriend(a)) { G.stats.kills++; if (d.side === "n") G.stats.creeps++; }
    }
    if (isFriend(d) && !isBld(d)) G.stats.lost++;
    if (d.type === "smithy" && G.P[d.side]) G.P[d.side].forge = false;
    if (d.type === "hero") {
      G.P[d.side].heroDown = sk() ? 1 : 2;
      if (isFriend(d)) log(`<b>${heroName(d.side)} falls!</b> The tavern patches them up. Back in 2 turns.`, "warn");
      else if (seenIt || (a && isFriend(a))) log(`<b>${heroName(d.side)} crumbles</b> into a pile of crumbs. Back in 2 turns.`, "good");
    } else if (seenIt) {
      if (isFriend(d)) log(`${isMine(d) || !isTeams() ? "Your" : "An allied"} ${uname(d)} has fallen.`, "warn");
      else if (a && isFriend(a)) log(`${uname(a)} defeats a ${uname(d)}.`, "good");
    }
    computeVis();
    checkQuests();
  }
  function grantXP(side, amt) {
    const h = G.P[side].hero; if (!h || !amt) return;
    h.xp += amt;
    while (h.lv < 5 && h.xp >= LEVELS[h.lv]) {
      h.lv++; h.mhp += 6; h.hp = Math.min(h.mhp, h.hp + 10);
      const ab = Object.entries(ABIL).find(([, v]) => v.lv === h.lv);
      if (sideFriend(side)) {
        log(`<b>Level ${h.lv}!</b> ${heroName(side)} grows stronger${ab ? `: <b>${ab[1].names[team(side)] || ab[1].names.p}</b> learned` : ""}.`, "good");
        Snd.play("level");
        if (G.units.includes(h)) { ring(h.c, h.r, "#f0d48e"); floatText(h.c, h.r, `Level ${h.lv}`, "#fff4cf", true); }
      }
    }
  }
  // troop XP: kills (the victim's XP value) and damage dealt (half the damage). Cooks earn from healing, foragers from hauling.
  function gainXP(u, amt) {
    if (!lvOn(u) || !amt) return;
    if (sk()) amt = Math.round(amt * 1.5);
    u.xp = (u.xp || 0) + amt;
    let up = false;
    while (ulv(u) < 4 && u.xp >= ULV[ulv(u)]) {
      const L = ulv(u) + 1; u.lv = L; up = true;
      const g = UHP[L - 1]; u.mhp += g; u.hp = Math.min(u.mhp, u.hp + g + 3);
      const A = (UABIL[u.type] || []).find((x) => x.lv === L);
      if (isFriend(u)) log(`<b>${uname(u)} reached Level ${L}!</b>${A ? ` Learned <b>${uabName(A, u.side)}</b>.` : ""}`, "good");
      if (unitSeen(u)) { Snd.play("level"); ring(u.c, u.r, "#f0d48e"); floatText(u.c, u.r, `Level ${L}`, "#fff4cf", true); }
    }
    return up;
  }
  function heal(u, amt, show, by) {
    const before = u.hp; u.hp = Math.min(u.mhp, u.hp + amt);
    if (show && u.hp > before) { floatText(u.c, u.r, `+${u.hp - before}`, "#9fd59a"); ring(u.c, u.r, "#6aa66f"); }
    if (by && u !== by && u.hp > before) gainXP(by, u.hp - before);
    return u.hp - before;
  }

  // ---------------- actions ----------------
  function capture(u) {
    const t = tileAt(u.c, u.r);
    if (!(TER[t.t].gold || TER[t.t].prov) || t.owner === u.side || u.side === "n") return;
    const prev = t.owner; t.owner = u.side;
    if (isMine(u) || (!isTeams() && u.side === "p")) { log(`You claim the <b>${TER[t.t].name}</b>.`, "good"); Snd.play("coin"); floatText(u.c, u.r, "Claimed", "#f0d48e"); }
    else if (isTeams() && isFriend(u) && seen(u.c, u.r)) log(`${heroName(u.side)} claims the <b>${TER[t.t].name}</b>.`, "good");
    else if (prev && sideFriend(prev) && !isFriend(u)) log(`${isTeams() ? "The enemy" : "The Hollow Court"} seized your <b>${TER[t.t].name}</b>.`, "warn");
    checkQuests();
  }
  async function moveUnit(u, c, r, info) {
    info = info || reach(u);
    const k = key(c, r);
    if (!info.res.has(k)) return false;
    const path = pathTo(info, k);
    rec({ type: "move", id: u.id, path, c, r, dist: info.res.get(k) });
    actor = u;
    if (!isMine(u) || G.replaying) { focus(u.c, u.r); await paceWait(); }
    if (u.tw) { const T0 = byId(u.tw); if (T0) T0.g = null; u.tw = null; }
    await animMove(u, path, pace === "fast");
    u.movedDist = info.res.get(k);
    u.c = c; u.r = r; u.moved = true;
    capture(u);
    if (rv2()) {
      const T1 = G.units.find((x) => x.type === "watch" && x.c === c && x.r === r);
      if (T1 && T1.side === u.side && !T1.g) { T1.g = u.id; u.tw = T1.id; if (unitSeen(u)) { ring(c, r, "#f0d48e"); if (isFriend(u)) log(`${uname(u)} climbs the Watchtower: +2 range.`, "good"); } }
      const tt = tileAt(c, r);
      if (tt.raise && team(tt.raise.side) !== team(u.side) && u.side !== "n") { const ow = tt.raise.side; delete tt.raise; if (sideFriend(ow)) log(`The enemy trampled your half-built Farmstead.`, "warn"); else if (isFriend(u)) log(`${uname(u)} tramples a half-built enemy Farmstead.`, "good"); }
      forage(u, unitSeen(u));
    }
    computeVis();
    if (G.mission) await missionAfterMove(u);
    if (!isMine(u) || G.replaying) await paceWait(pace === "fast" ? 0 : 80);
    return true;
  }
  async function playerAttack(u, t, o) { u.acted = true; await attack(u, t, o); }
  async function searchRuins(u) {
    const t = tileAt(u.c, u.r);
    if (t.t !== "r" || t.searched || u.acted) return;
    u.acted = true; t.searched = true;
    const bonus = u.type === "hero" ? 2 : 0;
    const roll = d20(), tot = roll + bonus;
    let verdict, kind = "check";
    if (roll === 20) { G.P[u.side].gold += 80; G.P[u.side].prov += 20; verdict = "A dragon's pantry! +80 gold, +20 provisions"; kind = "crit"; }
    else if (tot >= 15) {
      const free = Object.keys(ITEMS).filter((k) => k !== "ladle" && !u.items.includes(k));
      if (u.type === "hero" && free.length) { const it = free[Math.floor(Math.random() * free.length)]; u.items.push(it); verdict = `Found: ${ITEMS[it].name} (${ITEMS[it].desc})`; }
      else { G.P[u.side].gold += 50; verdict = "A buried strongbox: +50 gold"; }
      kind = "hit";
    } else if (tot >= 10) { G.P[u.side].gold += 35; verdict = "Old coins in the rubble: +35 gold"; kind = "hit"; }
    else if (tot >= 5) { G.P[u.side].prov += 15; verdict = "A sealed root cellar: +15 provisions"; kind = "hit"; }
    else { const dm = rand(6) + 2; u.hp -= dm; verdict = `A rusted trap snaps shut: ${dm} damage`; kind = "miss"; }
    rec({ type: "search", id: u.id, roll, tot, verdict, kind });
    await Dice.roll({ value: roll, title: `${uname(u)} searches the ruins`, line: `${roll}${bonus ? ` + ${bonus}` : ""} = ${tot}`, verdict, kind, quick: pace === "fast" });
    log(verdict + ".", kind === "miss" ? "warn" : "good");
    G.stats.ruins++;
    if (u.hp <= 0) await kill(u, null);
    else if (kind !== "miss") Snd.play("coin");
    checkQuests();
  }
  async function useAbility(u, id, target) {
    const A = ABIL[id];
    u.cd[id] = A.cd + 1;
    const nm = A.names[u.side] || A.names[team(u.side)] || A.names.p;
    if (id === "smite") { u.acted = true; if (isFriend(u) || unitSeen(target)) log(`${uname(u)} uses <b>${nm}</b>!`); await attack(u, target, { adv: true, extra: true, stun: true }); }
    if (id === "stew") {
      u.acted = true;
      const amt = rand(6) + rand(6) + u.lv;
      const show = unitSeen(u);
      if (show) { log(`${uname(u)} serves up <b>${nm}</b>: allies heal ${amt}.`, isFriend(u) ? "good" : ""); Snd.play("heal"); }
      for (const o of G.units) if (team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2) heal(o, amt, show);
      await sleep(400);
    }
    if (id === "toast") {
      for (const o of G.units) if (o.side === u.side && !isBld(o)) { o.buff.toast = true; if (!o.moved) o.buff.mv = 1; }
      if (u.side === me()) { log(`<b>${nm}!</b> Raise a tankard: +2 to hit for everyone this turn.`, "good"); Snd.play("level"); ring(u.c, u.r, "#f0d48e"); }
    }
    if (id === "nat20") { u.buff.nat20 = true; if (u.side === me()) { log(`<b>Natural Twenty</b> readied: the next swing can't miss.`, "good"); Snd.play("crit"); ring(u.c, u.r, "#fff4cf"); } }
    rec({ type: "ability", id: u.id, ab: id, target: target && target.id });
  }
  // ---- troop moves (rules v3)
  function uabReady(u, A) {
    if (!lvOn(u) || ulv(u) < A.lv || (u.cd && u.cd[A.id]) || G.over) return false;
    if (A.mode !== "free" && u.acted) return false;
    const fx = A.fx || A.id;
    if (fx === "bash" || fx === "lunge") return targetsFrom(u).some((t) => hexDist(t, u) === 1 && !isBld(t));
    if (fx === "trample") return adjFoes(u).length > 0;
    if (A.id === "feast") return G.units.some((o) => team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2 && o.hp < o.mhp);
    if (A.id === "spur" || A.id === "haul") return !u.moved;
    if (A.id === "wall") return !u.buff.wall;
    if (A.mode === "tgt") return targetsFrom(u).length > 0;
    return true;
  }
  const adjFoes = (u) => G.units.filter((d) => team(d.side) !== team(u.side) && !isBld(d) && !d.tw && !d.peace && hexDist(d, u) === 1 && (!isFriend(u) || seen(d.c, d.r))).slice(0, 3);
  function uabTargets(u, id) {
    if (id === "bash" || id === "lunge") return targetsFrom(u).filter((t) => hexDist(t, u) === 1 && !isBld(t));
    return targetsFrom(u);
  }
  function foesNear(u, t, d) {
    return G.units.filter((x) => x !== t && team(x.side) !== team(u.side) && !isBld(x) && !x.tw && !x.peace && hexDist(x, t) <= d && (!isFriend(u) || seen(x.c, x.r)));
  }
  async function useUAbility(u, id, target) {
    const A = UAB_ID[id]; if (!A || !lvOn(u)) return;
    const nm = uabName(A, u.side), show = unitSeen(u) || (target && unitSeen(target));
    u.cd[id] = A.cd + 1;
    if (A.mode !== "free") u.acted = true;
    G.stats.ab = G.stats.ab || {}; const kk = (isFriend(u) ? "me:" : "foe:") + id; G.stats.ab[kk] = (G.stats.ab[kk] || 0) + 1;
    rec({ type: "uab", id: u.id, ab: id, tid: target && target.id });
    if (show) { log(`${uname(u)} uses <b>${nm}</b>!`, isFriend(u) ? "good" : ""); ring(u.c, u.r, "#f0d48e"); }
    const fx = A.fx || id;
    if (id === "lunge") {
      await attack(u, target, { adv: true });
    } else if (id === "wall") {
      u.buff.wall = true;
      for (const o of G.units) if (o !== u && team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) === 1) o.buff.guard = true;
      if (show) { Snd.play("build"); floatText(u.c, u.r, "Shield up", "#f0d48e"); }
      await sleep(300);
    } else if (id === "bash") {
      await attack(u, target, { adv: true, stun: true });
    } else if (fx === "pin") {
      await attack(u, target, { pin: true });
    } else if (id === "volley") {
      const more = foesNear(u, target, 2).filter((x) => hexDist(u, x) <= effRange(u)).sort((a, b) => hexDist(a, target) - hexDist(b, target)).slice(0, 2);
      await attack(u, target, { pen: 2 });
      for (const x of more) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, { pen: 2 }); }
    } else if (id === "fire") {
      const sp = foesNear(u, target, 1).filter((x) => hexDist(x, target) === 1);
      await attack(u, target);
      for (const x of sp) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, { half: true }); }
    } else if (fx === "trample") {
      for (const x of adjFoes(u)) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, { plus: 2 }); }
    } else if (id === "feast") {
      const amt = rand(6) + 3 + ulv(u);
      rec({ type: "feast", id: u.id, amt });
      await feastHeal(u, amt, true);
    } else if (id === "spur") {
      u.buff.mv = (u.buff.mv || 0) + 2;
      if (show) { Snd.play("level"); floatText(u.c, u.r, "+2 move", "#f0d48e"); }
    } else if (id === "haul") {
      u.buff.mv = (u.buff.mv || 0) + 3; u.gat = false;
      if (show) { Snd.play("level"); floatText(u.c, u.r, "+3 move", "#f0d48e"); }
    }
  }
  async function feastHeal(u, amt, quiet) {
    const show = unitSeen(u);
    u.acted = true;
    if (show) { if (!quiet) log(`${uname(u)} lays out the feast: allies heal ${amt}.`, isFriend(u) ? "good" : ""); Snd.play("heal"); }
    for (const o of G.units) if (o !== u && team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2) heal(o, amt, show, u);
    heal(u, amt, show);
    await sleep(400);
  }
  function spawnSpot(side) {
    const h = heart(side); if (!h) return null;
    for (let d = 1; d <= 2; d++) {
      const opts = G.map.filter((t) => hexDist(t, h) === d && TER[t.t].cost < 9 && !unitAt(t.c, t.r));
      if (opts.length) { opts.sort((a, b) => (team(side) === "p" ? a.r - b.r : b.r - a.r)); return opts[0]; }
    }
    return null;
  }
  // ---- neutral camps (rules v4): hire at the Sellsword Inn, befriend the Hamlet and the Lodge
  function freeNear(a, maxd, pref) {
    for (let d = 1; d <= (maxd || 3); d++) {
      const opts = G.map.filter((t) => hexDist(t, a) === d && TER[t.t].cost < 9 && !unitAt(t.c, t.r));
      if (opts.length) { if (pref) opts.sort(pref); return opts[0]; }
    }
    return null;
  }
  const nearCamp = (side, c) => G.units.some((u) => u.side === side && !isBld(u) && u.type !== "cart" && hexDist(u, c) === 1);
  function hireCost(side, type) {
    const c = UT[type].hire;
    const off = G.units.some((x) => x.type === "lodge" && x.ally === side);
    return off ? [Math.round((c[0] * 0.8) / 5) * 5, c[1]] : c.slice();
  }
  function hireWhy(side, inn, type) {
    if (!rv4() || !inn || inn.type !== "inn") return "No inn";
    if (!nearCamp(side, inn)) return "Move a piece next to the inn";
    if ((inn.last || {})[side] === G.turn) return "Already hired this turn";
    if (!canAfford(side, hireCost(side, type))) return "Not enough coin";
    if (supplyUsed(side) + UT[type].sup > supplyCap(side)) return "Not enough supply";
    if (!freeNear(inn, 2)) return "No room by the inn";
    return "";
  }
  function hire(side, inn, type, ev) {
    if (!ev && hireWhy(side, inn, type)) return null;
    const cost = hireCost(side, type), P = G.P[side];
    const spot = ev ? tileAt(ev.c, ev.r) : freeNear(inn, 2, (a, b) => Math.min(...G.units.filter((u) => u.side === side).map((u) => hexDist(u, a))) - Math.min(...G.units.filter((u) => u.side === side).map((u) => hexDist(u, b))));
    if (!spot || unitAt(spot.c, spot.r)) return null;
    P.gold -= cost[0]; P.prov -= cost[1];
    inn.last = Object.assign({}, inn.last || {}, { [side]: G.turn });
    const u = makeUnit(side, type, spot.c, spot.r, { moved: true, acted: true });
    rec({ type: "hire", side, cid: inn.id, typ: type, c: spot.c, r: spot.r });
    if (sideFriend(side) || seen(spot.c, spot.r)) { ring(spot.c, spot.r, "#d2ac5c"); log(`${sideFriend(side) ? "You hire" : `${heroName(side)} hires`} a <b>${nameFor(UT[type], side)}</b> at the Sellsword Inn.`, sideFriend(side) ? "good" : "warn"); Snd.play("coin"); }
    if (side === me()) G.stats.hired = (G.stats.hired || 0) + 1;
    computeVis();
    return u;
  }
  function befriend(c, side, how) {
    if (c.ally) return;
    c.ally = side; c.prog = {};
    const guards = G.units.filter((g) => g.peace === c.id);
    for (const g of guards) { g.side = side; delete g.peace; g.moved = g.acted = true; g.buff = {}; }
    const D = CAMP[c.type];
    if (sideFriend(side)) { log(`<b>The ${uname(c)} are your friends now</b>${how ? ` (${how})` : ""}: ${D.perk}.`, "good"); Snd.play("level"); }
    else if (unitSeen(c)) log(`The ${uname(c)} sides with ${heroName(side)}.`, "warn");
    ring(c.c, c.r, "#f0d48e");
    computeVis();
  }
  function tributeWhy(side, c) {
    if (!rv4() || !c || !CAMP[c.type]) return "No camp";
    if (c.ally) return "Already allied";
    if (!nearCamp(side, c)) return "Move a piece next to it";
    if (!canAfford(side, CAMP[c.type].tribute)) return "Not enough coin";
    return "";
  }
  function tribute(side, c, ev) {
    if (!ev && tributeWhy(side, c)) return false;
    const t = CAMP[c.type].tribute; G.P[side].gold -= t[0]; G.P[side].prov -= t[1];
    rec({ type: "tribute", side, cid: c.id });
    befriend(c, side, "tribute paid");
    return true;
  }
  const wildNear = (c, d) => G.units.filter((x) => x.side === "n" && !x.peace && !isCamp(x) && !x.captive && hexDist(x, c) <= d).length;
  function campStart(side) {
    for (const c of G.units) {
      if (!isCamp(c) || c.ally || !CAMP[c.type]) continue;
      c.prog = c.prog || {};
      const near = nearCamp(side, c), foes = G.units.some((x) => x.side !== "n" && team(x.side) !== team(side) && !isBld(x) && hexDist(x, c) === 1);
      if (c.type === "hamlet") {
        c.prog = Object.assign({}, c.prog, { [side]: near && !foes ? (c.prog[side] || 0) + 1 : 0 });
        if (near && !foes && sideFriend(side) && c.prog[side] < 2) log(`The ${uname(c)} watch your piece warily: ${c.prog[side]}/2 turns.`);
        if (c.prog[side] >= 2) befriend(c, side, "they trust you");
      } else if (c.type === "lodge" && near && !wildNear(c, 3)) befriend(c, side, "the wolves are gone");
    }
  }
  function addCamp(type, c, r) {
    const camp = makeUnit("n", type, c, r, { ally: null, prog: {} });
    const D = CAMP[type];
    if (D) for (let i = 0; i < D.n; i++) { const sp = freeNear(camp, 1); if (sp) makeUnit("n", D.guard, sp.c, sp.r, { peace: camp.id }); }
    return camp;
  }
  function placeCamps() {
    if (!rv4()) return;
    const mid = (ROWS - 1) / 2;
    const L = COLS >= 15 ? 1 : 0, Rt = COLS - 1 - L;
    if (!unitAt(L, mid) && TER[tileAt(L, mid).t].cost < 9) addCamp("inn", L, mid);
    if (!unitAt(Rt, mid) && TER[tileAt(Rt, mid).t].cost < 9) addCamp("hamlet", Rt, mid);
  }
  function canAfford(side, cost) { const P = G.P[side]; return P.gold >= cost[0] && P.prov >= cost[1]; }
  function train(side, type) {
    const b = UT[type], P = G.P[side];
    if (!canAfford(side, b.cost)) return null;
    if (b.req === "hall" && !P.hall) return null;
    if (supplyUsed(side) + b.sup > supplyCap(side)) return null;
    const spot = spawnSpot(side); if (!spot) return null;
    P.gold -= b.cost[0]; P.prov -= b.cost[1];
    const u = makeUnit(side, type, spot.c, spot.r, { moved: true, acted: true });
    rec({ type: "train", side, typ: type, c: spot.c, r: spot.r, id: u.id });
    if (side === me()) { G.stats.trained++; Snd.play("build"); ring(spot.c, spot.r, "#d2ac5c"); log(`A <b>${uname(u)}</b> joins from the tavern. Ready next turn.`); computeVis(); }
    return u;
  }
  function buildSpots(side) {
    side = side || me();
    const h = heart(side); if (!h) return [];
    return G.map.filter((t) => hexDist(t, h) <= 2 && hexDist(t, h) >= 1 && t.t === "." && !unitAt(t.c, t.r));
  }
  function build(type, t, side) {
    side = side || me();
    const b = UT[type];
    if (!canAfford(side, b.cost)) return;
    G.P[side].gold -= b.cost[0]; G.P[side].prov -= b.cost[1];
    makeUnit(side, type, t.c, t.r);
    if (type === "smithy") G.P[side].forge = true;
    rec({ type: "build", typ: type, c: t.c, r: t.r, side });
    Snd.play("build"); ring(t.c, t.r, "#d2ac5c");
    log(`The ${nameFor(UT[type], side)} is raised.`, "good");
    computeVis();
  }
  function upgradeHall(side) {
    const P = G.P[side];
    if (P.hall || !canAfford(side, hallCost())) return;
    P.gold -= hallCost()[0]; P.prov -= hallCost()[1]; P.hall = true;
    const h = heart(side); if (h) { h.mhp += 30; h.hp += 30; }
    rec({ type: "hall", side });
    if (side === me()) { Snd.play("build"); if (h) ring(h.c, h.r, "#f0d48e"); log(`<b>The Great Hall</b> opens: more gold and Ironhoof Riders.`, "good"); }
  }

  // ---------------- workers, cooks and building (rules v2) ----------------
  function gatherSpot(u) {
    let best = null;
    for (const [c, r] of [[u.c, u.r], ...nbrs(u.c, u.r)]) {
      const t = tileAt(c, r);
      if (!GATHER[t.t] || (t.owner && team(t.owner) !== team(u.side))) continue;
      const o = unitAt(c, r); if (o && team(o.side) !== team(u.side)) continue;
      if (!best || GATHER[t.t] > GATHER[best.t]) best = t;
    }
    return best;
  }
  const isDepot = (d, side) => d.side === side && (d.type === "heart" || d.type === "larder");
  function forage(u, show) {
    if (!rv2() || u.type !== "forager" || !G.units.includes(u)) return;
    const P = G.P[u.side]; u.cg = u.cg || 0; u.cp = u.cp || 0;
    if ((u.cg || u.cp) && G.units.some((d) => isDepot(d, u.side) && hexDist(d, u) <= 1)) {
      P.gold += u.cg; P.prov += u.cp;
      if (lvOn(u)) gainXP(u, Math.floor((u.cg + u.cp) / 3));
      if (show) { floatText(u.c, u.r, `+${u.cg} gold${u.cp ? ` +${u.cp} prov` : ""}`, "#d2ac5c"); Snd.play("coin"); }
      if (isFriend(u)) log(`${uname(u)} hauls home ${u.cg ? `${u.cg} gold` : ""}${u.cg && u.cp ? " and " : ""}${u.cp ? `${u.cp} provisions` : ""}.`, "good");
      if (isMine(u)) G.stats.hauled = (G.stats.hauled || 0) + u.cg + u.cp;
      u.cg = 0; u.cp = 0;
    }
    if (u.gat) return;
    const room = carryCap(u) - u.cg - u.cp; if (room <= 0) return;
    const t = gatherSpot(u); if (!t) return;
    const amt = Math.min(room, GATHER[t.t] * (sk() ? SKX[t.t] : 1)); u.gat = true;
    if (t.t === "p") u.cp += amt; else u.cg += amt;
    if (show) floatText(u.c, u.r, `+${amt} ${t.t === "p" ? "prov" : "gold"} carried`, "#f0d48e");
  }
  function fbSpots(u) {
    return nbrs(u.c, u.r).map(([c, r]) => tileAt(c, r)).filter((t) => TER[t.t].cost < 9 && !"gGprd".includes(t.t) && !t.raise && !t.obj && !unitAt(t.c, t.r));
  }
  function fbuild(u, type, t, ev) {
    const b = UT[type], P = G.P[u.side];
    if (!ev && (u.acted || !canAfford(u.side, b.cost) || !fbSpots(u).some((x) => x === t))) return false;
    P.gold -= b.cost[0]; P.prov -= b.cost[1]; u.acted = true;
    makeUnit(u.side, type, t.c, t.r);
    rec({ type: "fbuild", id: u.id, typ: type, c: t.c, r: t.r });
    if (unitSeen(u)) { Snd.play("build"); ring(t.c, t.r, "#d2ac5c"); }
    if (isFriend(u)) log(`${uname(u)} raises a <b>${nameFor(b, u.side)}</b>.`, "good");
    computeVis();
    return true;
  }
  function canRaise(u) {
    const t = tileAt(u.c, u.r);
    return rv2() && u.type === "forager" && !u.acted && t.t === "." && !t.raise && !t.owner && canAfford(u.side, RAISE) && !G.units.some((x) => x !== u && x.c === u.c && x.r === u.r);
  }
  function raiseFarm(u, ev) {
    const t = tileAt(u.c, u.r);
    if (!ev && !canRaise(u)) return false;
    G.P[u.side].gold -= RAISE[0]; u.acted = true; t.raise = { side: u.side, left: sk() ? 1 : 2 };
    rec({ type: "raise", id: u.id, c: t.c, r: t.r });
    if (unitSeen(u)) { Snd.play("build"); ring(t.c, t.r, "#9fd59a"); }
    if (isFriend(u)) log(`${uname(u)} breaks ground for a <b>Farmstead</b>. Ready in ${sk() ? "1 turn" : "2 turns"}.`, "good");
    return true;
  }
  const ladleName = (u) => (team(u.side) === "e" ? "Bone Broth" : "Hearty Ladle");
  async function ladleHeal(u, amt) {
    const show = unitSeen(u);
    u.acted = true; u.cd.ladle = 3;
    if (show) { log(`${uname(u)} serves the <b>${ladleName(u)}</b>: adjacent allies heal ${amt}.`, isFriend(u) ? "good" : ""); Snd.play("heal"); }
    for (const o of G.units) if (o !== u && team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) === 1) heal(o, amt, show, u);
    await sleep(350);
  }
  async function ladle(u) {
    if (u.type !== "cook" || u.acted || u.cd.ladle) return;
    const amt = rand(6) + 2 + (lvOn(u) ? ulv(u) - 1 : 0);
    rec({ type: "ladle", id: u.id, amt });
    await ladleHeal(u, amt);
  }
  function rv2Start(side) {
    const show = sideFriend(side);
    for (const t of G.map) if (t.raise && t.raise.side === side && --t.raise.left <= 0) {
      delete t.raise; t.t = "p"; t.owner = side; G.fb = (G.fb || 0) + 1;
      if (show) { log(`A new <b>Farmstead</b> is ready.`, "good"); ring(t.c, t.r, "#9fd59a"); }
    }
    for (const u of G.units) if (u.side === side && u.type === "cook") {
      const hurt = G.units.filter((o) => o !== u && team(o.side) === team(side) && !isBld(o) && hexDist(o, u) === 1 && o.hp < o.mhp).sort((a, b) => (b.mhp - b.hp) - (a.mhp - a.hp))[0];
      if (hurt) heal(hurt, 3, unitSeen(hurt), u);
    }
    for (const u of G.units.slice()) if (u.side === side && u.type === "forager") forage(u, unitSeen(u));
  }

  // ---------------- quests ----------------
  function checkQuests() {
    if (isTeams()) return;
    if (!G || G.over) return;
    for (const q of G.quests) {
      if (q.done) continue;
      let ok = false;
      if (q.id === "mines") ok = G.map.filter((t) => t.owner === "p" && TER[t.t].gold).length >= 3;
      if (q.id === "creeps") ok = G.stats.creeps >= 3;
      if (q.id === "ruins") ok = G.stats.ruins >= 2;
      if (!ok) continue;
      q.done = true;
      if (q.id === "mines") G.P.p.gold += 50;
      if (q.id === "creeps") { G.P.p.prov += 40; grantXP("p", 50); }
      if (q.id === "ruins") { const h = G.P.p.hero; if (!h.items.includes("ladle")) h.items.push("ladle"); }
      log(`<b>Quest complete: ${q.name}.</b> ${q.reward}.`, "quest");
      Snd.play("level");
    }
  }

  // ---------------- turn flow ----------------
  function startTurn(side) {
    G.side = side;
    const P = G.P[side];
    const h = heart(side);
    for (const u of G.units) {
      if (u.side !== side) continue;
      u.moved = false; u.acted = false; u.movedDist = 0; u.buff = {}; if (u.gat) u.gat = false;
      for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
      if (u.stun > 0) { u.stun--; u.moved = u.acted = true; }
      if (u.pin > 0) { u.pin--; u.moved = true; }
      if (!isBld(u) && h && hexDist(u, h) <= 1) u.hp = Math.min(u.mhp, u.hp + 4);
      if (u.type === "hero") u.hp = Math.min(u.mhp, u.hp + 1);
      if (isBld(u) && u.hp < u.mhp && u.type !== "heart") u.hp = Math.min(u.mhp, u.hp + 1);
    }
    if (P.heroDown > 0) {
      P.heroDown--;
      if (P.heroDown === 0) {
        const s = spawnSpot(side);
        if (s) {
          const hr = P.hero; hr.hp = hr.mhp; hr.c = s.c; hr.r = s.r; hr.moved = hr.acted = false; hr.buff = {}; hr.cd = {}; hr.stun = 0;
          G.units.push(hr);
          if (sideFriend(side)) { log(`${heroName(side)} is back on their feet.`, "good"); ring(s.c, s.r, "#f0d48e"); }
        } else P.heroDown = 1;
      }
    }
    const inc = income(side);
    P.gold += inc.g; P.prov += inc.p;
    if (rv2()) rv2Start(side);
    if (rv4()) campStart(side);
    if (rv2() && side === order()[0] && lastOrders() > (G.lo || 0)) { G.lo = lastOrders(); log(`<b>Last orders!</b> The tavern is closing: every piece gets +${G.lo} to hit and damage.`, "warn"); }
    if (side === "e" && !isOnline()) {
      const D = dcfg();
      if (!P.forge && G.turn >= D.forge) { P.forge = true; log(`Rumor: the Hollow Court lit a bone forge. Their troops hit harder.`, "warn"); }
      if (!P.hall && G.turn >= D.hall && P.gold >= 40) { P.hall = true; P.gold -= 40; if (h) { h.mhp += 30; h.hp += 30; } log(`Rumor: grave hounds are howling around the Barrow Spire.`, "warn"); }
    }
    if (side === order()[0]) for (const u of G.units) if (u.side === "n" && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + 2);
    computeVis();
    return inc;
  }
  async function structuresFire(side) {
    for (const s of G.units.slice()) {
      if (G.over) return;
      if (s.side !== side || !isBld(s) || !UT[s.type].atk || !G.units.includes(s)) continue;
      const foes = G.units.filter((d) => team(d.side) !== team(side) && d.side !== "n" && !isBld(d) && !d.tw && hexDist(s, d) <= UT[s.type].rng);
      if (!foes.length) continue;
      foes.sort((a, b) => a.hp - b.hp);
      await attack(s, foes[0], { quick: true });
    }
  }
  async function creepsAct() {
    for (const c of G.units.slice()) {
      if (G.over) return;
      if (c.side !== "n" || !G.units.includes(c) || c.peace || isCamp(c) || !UT[c.type].atk) continue;
      if (c.stun > 0) { c.stun--; continue; }
      const foes = G.units.filter((d) => d.side !== "n" && !isBld(d) && !d.tw && hexDist(c, d) === 1);
      if (!foes.length) continue;
      foes.sort((a, b) => a.hp - b.hp);
      await attack(c, foes[0], { quick: true });
    }
  }
  async function enemyPhase() {
    startTurn("e");
    if (G.mission) missionRaid();
    updateUI();
    await banner("The Hollow Court stirs", "Their move…", pace === "fast" ? 600 : 1100);
    await aiPlay("e");
    if (G.over) return;
    await structuresFire("e");
    if (G.over) return;
    await creepsAct();
    actor = null;
  }
  async function beginPlayerTurn(first, resumed) {
    let inc = { g: 0, p: 0 };
    if (resumed) { G.side = me(); computeVis(); }
    else inc = startTurn(me());
    G.started = true;
    G.recording = isOnline();
    recEvents = [];
    if (!resumed) {
      G.rumor = (G.rumor + 1) % RUMORS.length;
      if (!first) log(`<span class="rumor">${RUMORS[G.rumor]}</span>`);
      log(`Turn ${G.turn}: +${inc.g} gold, +${inc.p} provisions.`);
    }
    if (G.mission && !resumed) { await missionTurn(); if (G.over) return; }
    if (G.sk && G.turn === 1 && !resumed) log(`<b>Skirmish.</b> A quick table: ${G.cap} turns, then the highest score wins (tavern HP + pieces + gold). Topple the other tavern to win at once.`, "quest");
    if (G.sk && G.cap && G.turn === G.cap && !resumed) log(`<b>Last round!</b> Turn ${G.cap} is the final turn. Spend your gold and strike while you can.`, "warn");
    Snd.play("horn");
    if (!isOnline()) save();
    if (isOnline() && !resumed) netSave();
    updateUI();
    const who = team(me()) === "p" ? "Your move, adventurer" : "Your move, Gourmand";
    await banner(`Turn ${G.turn}`, who, 1000);
    if (autoplayP) setTimeout(() => autoTurn(), 30);
  }
  async function endTurn() {
    if (!G || G.busy || G.over || G.side !== me()) return;
    sel = null; mode = null; reachInfo = null; tileInfo = null;
    await run(async () => {
      await structuresFire(me());
      if (G.over) { await netMaybeFinish(); return; }
      if (isOnline()) {
        if (!isTeams() || team(me()) === "e") await creepsAct();
        if (G.over) { await netMaybeFinish(); return; }
        actor = null;
        const nx = nextSide(me());
        if (nx === order()[0]) G.turn++;
        if (skCapReached()) { await skFinish(); return; }
        G.side = nx;
        G.started = false;
        G.recording = false;
        await netCommit();
        if (!netStop) watchRoom();
        updateUI();
        return;
      }
      await enemyPhase();
      if (G.over) return;
      G.turn++;
      if (skCapReached()) { await skFinish(); return; }
      await beginPlayerTurn();
    });
    if (G && isOnline() && !G.over) await maybeRunBots();
  }
  async function run(fn) {
    G.busy = true; updateUI();
    try { await fn(); } catch (e) { console.error(e); }
    if (G) { G.busy = false; updateUI(); }
  }
  async function endGame(win) {
    if ($("#result").classList.contains("open")) return;
    const winner = typeof win === "string" ? win : (win ? "p" : "e");
    const iWon = winner === team(me());
    const alreadyOver = !!(G && G.over);
    G.over = true;
    G.winner = winner;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    if (winner === "p") { const q = G.quests.find((x) => x.id === "spire"); if (q) q.done = true; }
    if (isOnline()) {
      if (!alreadyOver) { try { await netFinish(winner); } catch (e) {} }
      try { window.OnyxNet.session(null); } catch (e) {}
    }
    Snd.play(iWon ? "win" : "lose");
    await sleep(700);
    const mins = Math.max(1, Math.round((Date.now() - G.stats.t0) / 60000));
    const s = G.stats;
    const names = isTeams() ? { p: "Team Emerald", e: "Team Pale" } : { p: "The Emerald Warden", e: "The Pale Gourmand" };
    const mbtn = $("#btn-missions"); if (mbtn) mbtn.hidden = !G.mission;
    if (G.mission) {
      const D = mdef(), stars = iWon ? 1 + (G.turn <= D.par ? 1 : 0) + (G.turn <= D.par && !G.mission.fell ? 1 : 0) : 0;
      if (iWon) mprogSet(D.id, stars);
      $("#result-title").textContent = iWon ? "Mission Complete" : "Mission Failed";
      $("#result-sub").textContent = iWon ? `${D.win} ${"★".repeat(stars)}${"☆".repeat(3 - stars)}` : (G.mission.why || D.lose);
      const hero = G.P[me()] && G.P[me()].hero;
      $("#result-stats").innerHTML = `<li><b>${D.name}</b></li><li><b>${G.turn}</b> turns (par ${D.par})</li><li><b>${s.kills}</b> foes defeated</li><li><b>${s.hired || 0}</b> hired</li><li>Hero level <b>${hero ? hero.lv : 1}</b></li><li>${iWon ? `<b>${stars}</b> of 3 stars` : "Try again"}</li>`;
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.skEnd) {
      const my = G.skEnd[team(me())], th = G.skEnd[team(me()) === "p" ? "e" : "p"];
      $("#result-title").textContent = iWon ? "Victory on Points" : "Beaten on Points";
      $("#result-sub").textContent = iWon ? "Last orders are called and your table holds the most. Supper is served." : "Last orders are called and the Hollow Court holds more. Dust off the dice and roll again.";
      $("#result-stats").innerHTML = `<li><b>${my}</b> your score</li><li><b>${th}</b> their score</li><li><b>${G.cap}</b> turns</li><li><b>${mins}</b> min</li><li><b>${s.kills}</b> foes defeated</li>`;
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (isOnline()) {
      $("#result-title").textContent = iWon ? "Victory" : "Defeat";
      $("#result-sub").textContent = iWon
        ? `${names[winner]} holds the table. Supper is served.`
        : `${names[winner]} holds the table. The pantry is theirs tonight.`;
    } else {
      $("#result-title").textContent = iWon ? "Victory" : "The Tavern Falls";
      $("#result-sub").textContent = iWon ? "The Barrow Spire cracks down the middle and rolls one last 1. Supper is served." : "The Hollow Court has raided the pantry. Dust off the dice and roll again.";
    }
    const hero = G.P[me()] && G.P[me()].hero;
    $("#result-stats").innerHTML = `<li><b>${G.turn}</b> turns</li><li><b>${mins}</b> min</li><li><b>${s.kills}</b> foes defeated</li><li><b>${s.crits}</b> critical hits</li><li><b>${s.trained}</b> troops trained</li><li>Hero level <b>${hero ? hero.lv : 1}</b></li>`;
    $("#result").classList.toggle("win", iWon);
    show("result");
    updateUI();
  }

  // ---------------- the rival AI ----------------
  async function aiPlay(side) {
    const myHeart = heart(side);
    const foeHearts = G.units.filter((u) => u.type === "heart" && team(u.side) !== team(side));
    const foeHeart = myHeart && foeHearts.length
      ? foeHearts.slice().sort((a, b) => hexDist(a, myHeart) - hexDist(b, myHeart))[0]
      : foeHearts[0];
    let foeHeart2 = foeHeart, myHeart2 = myHeart;
    if (!foeHeart2) foeHeart2 = G.units.find((u) => team(u.side) !== team(side) && u.side !== "n" && u.type === "hero") || G.units.find((u) => team(u.side) !== team(side) && u.side !== "n" && !isBld(u));
    if (!myHeart2) myHeart2 = (G.P[side].hero && G.units.includes(G.P[side].hero) ? G.P[side].hero : null) || G.units.find((u) => u.side === side) || foeHeart2;
    return aiPlay2(side, myHeart2, foeHeart2);
  }
  async function aiPlay2(side, myHeart, foeHeart) {
    const foe = foeHeart ? foeHeart.side : (team(side) === "p" ? "e" : "p");
    if (!myHeart || !foeHeart) return;
    aiCamps(side);
    const order0 = G.units.filter((u) => u.side === side && !isBld(u));
    // one piece walks to a neutral camp to befriend it or hire there
    let campGoal = null, campUnit = null;
    if (rv4()) {
      const P = G.P[side];
      const cands = G.units.filter((c) => isCamp(c) && (c.type === "inn" ? P.gold >= 70 && supplyUsed(side) + 1 <= supplyCap(side) && G.units.filter((m) => m.side === side && UT[m.type].hire).length < 3 : !c.ally) && hexDist(c, myHeart) <= 14)
        .sort((a, b) => hexDist(a, myHeart) - hexDist(b, myHeart));
      campGoal = cands[0] || null;
      if (campGoal) campUnit = order0.filter((u) => !["hero", "forager", "cook", "cart"].includes(u.type) && !u.tw).sort((a, b) => hexDist(a, campGoal) - hexDist(b, campGoal))[0] || null;
    }
    // save coin for the camp when the walker is close
    let reserve = 0;
    if (campGoal && campUnit && hexDist(campUnit, campGoal) <= 6) reserve = campGoal.type === "inn" ? 70 : CAMP[campGoal.type].tribute[0] + 20;
    if (side === "p" || isBot(side)) autoBuild(side);
    aiBuy(side, reserve);
    const D = dcfg();
    const army = G.units.filter((u) => u.side === side && !isBld(u) && u.type !== "hero" && u.type !== "forager" && u.type !== "cook");
    const wave = isBot(side) || side === "e";
    const attackMode = army.length >= (wave ? D.wave : 5) || G.turn >= (wave ? D.waveTurn : 13) || !!(G.mission && mdef().raid && side === "e");
    const threats = G.units.filter((u) => team(u.side) !== team(side) && u.side !== "n" && !isBld(u) && hexDist(u, myHeart) <= 5);
    const claims = new Set(), fclaims = new Set();
    const order = G.units.filter((u) => u.side === side && !isBld(u)).sort((a, b) => (st(a).rng > 1) - (st(b).rng > 1) || hexDist(a, foeHeart) - hexDist(b, foeHeart));
    let i = 0;
    for (const u of order) {
      if (G.over) return;
      if (!G.units.includes(u) || (u.moved && u.acted)) continue;
      const cx = { side, foe, myHeart, foeHeart, attackMode, threats, claims, fclaims, idx: i++, campGoal: u === campUnit ? campGoal : null };
      if (rv2() && u.type === "forager") await aiForager(u, cx);
      else if (rv2() && u.type === "cook") await aiCook(u, cx);
      else await aiUnit(u, cx);
    }
    if (!G.over) aiCamps(side);
  }
  function aiCamps(side) {
    if (!rv4()) return;
    const P = G.P[side];
    for (const c of G.units.filter(isCamp)) {
      if (c.type === "inn") {
        const opts = HIRES.filter((t) => !hireWhy(side, c, t)).sort((a, b) => hireCost(side, b)[0] - hireCost(side, a)[0]);
        if (opts.length && P.gold - hireCost(side, opts[0])[0] >= 15) hire(side, c, opts[0]);
      } else if (!c.ally && !tributeWhy(side, c) && P.gold >= CAMP[c.type].tribute[0] + 20) tribute(side, c);
    }
  }
  function aiBuy(side, reserve) {
    const P = G.P[side];
    if (reserve) { const g = P.gold; P.gold = Math.max(0, g - reserve); try { aiBuy(side, 0); } finally { P.gold += Math.min(g, reserve); } return; }
    const want = { shield: 0.38, bow: 0.3, mage: 0.14, rider: 0.18 };
    if (rv2()) {
      const cnt = (t) => G.units.filter((u) => u.side === side && u.type === t).length;
      const fit = (t) => canAfford(side, UT[t].cost) && supplyUsed(side) + UT[t].sup <= supplyCap(side);
      const wantF = Math.min(G.diff === "legend" ? 4 : G.diff === "apprentice" ? 2 : 3, 1 + Math.floor(G.turn / 2));
      for (let n = 0; n < 2 && cnt("forager") < wantF && fit("forager"); n++) train(side, "forager");
      const fighters = G.units.filter((u) => u.side === side && !isBld(u) && !["hero", "forager", "cook"].includes(u.type)).length;
      if (fighters >= 4 && cnt("cook") < (fighters >= 10 ? 2 : 1) && fit("cook")) train(side, "cook");
    }
    for (let n = 0; n < 4; n++) {
      const mine = G.units.filter((u) => u.side === side && UT[u.type].cost && !isBld(u));
      const tot = mine.length + 1;
      const opts = Object.keys(want).filter((t) => (UT[t].req !== "hall" || P.hall) && canAfford(side, UT[t].cost) && supplyUsed(side) + UT[t].sup <= supplyCap(side));
      if (!opts.length) break;
      opts.sort((a, b) => (mine.filter((u) => u.type === a).length / tot - want[a]) - (mine.filter((u) => u.type === b).length / tot - want[b]));
      if (!train(side, opts[0])) break;
    }
  }
  function autoBuild(side) {
    side = side || "p";
    const P = G.P[side]; if (!P) return;
    if (!P.hall && G.turn >= (sk() ? 3 : 6) && canAfford(side, hallCost())) upgradeHall(side);
    let spots = buildSpots(side);
    if (spots.length && supplyUsed(side) >= supplyCap(side) - 1 && supplyCap(side) < supMax() && P.gold >= 70) build("larder", spots[0], side);
    spots = buildSpots(side);
    if (spots.length && !P.forge && G.turn >= (sk() ? 4 : 8) && P.gold >= (sk() ? 80 : 100)) build("smithy", spots[0], side);
  }
  function targetValue(u, d, attackMode) {
    const S = st(u);
    let v = 10 + (1 - d.hp / d.mhp) * 20;
    if (S.dmg && d.hp <= S.dmg[0] * S.dmg[1] * 0.6 + S.dmg[2]) v += 40;
    if (d.type === "hero") v += 25;
    if (d.type === "cart") v += 30;
    if (d.type === "trollking") v += 20;
    if (d.type === "heart") v += attackMode ? 35 : 5;
    if (d.side === "n") v -= 25;
    if (isBld(d) && d.type !== "heart") v += 5;
    return v;
  }
  async function aiUnit(u, ctx) {
    const { side, foe, myHeart, foeHeart, attackMode, threats, claims } = ctx;
    actor = u;
    if (unitSeen(u)) { focus(u.c, u.r); }
    await paceWait();
    let S = st(u);
    const hpFrac = u.hp / u.mhp;
    let goal = null, creepOk = false;
    if (u.type === "cart") { const o = G.map.find((t) => t.obj); if (o) goal = o; }
    const uReady = (id) => lvOn(u) && UAB_ID[id] && UAB_ID[id].type === u.type && ulv(u) >= UAB_ID[id].lv && !(u.cd[id] > 0);
    if (u.type === "rider" && attackMode && !u.moved && uReady("spur")) { await useUAbility(u, "spur"); S = st(u); }
    if (u.type === "hero" && u.lv >= 2 && !u.cd.stew && !u.acted && hpFrac < 0.6) await useAbility(u, "stew");
    if (u.type === "hero" && hpFrac < 0.35) goal = myHeart;
    if (!goal && ctx.campGoal && !(threats.length >= 3)) goal = ctx.campGoal;
    if (!goal && G.mission && mdef().goal === "slay" && side === "e" && (u.type === "hero" || ctx.idx % 2 === 0)) { const k = G.units.find((x) => x.type === "trollking"); if (k) { goal = k; creepOk = true; } }
    if (!goal && G.mission && mdef().goal === "rescue" && side === "p" && (u.captive || ctx.idx % 3 === 0)) { const w = G.units.find((x) => x.captive); if (w && w.side === "n") goal = w; else if (w && u.captive) goal = myHeart; }
    if (!goal && G.mission && mdef().goal === "hold" && ctx.idx % 3 !== 2) { const o = G.map.filter((t) => t.obj).sort((a, b) => hexDist(a, u) - hexDist(b, u))[0]; if (o) goal = o; }
    if (!goal && threats.length && hexDist(u, myHeart) <= 8 && (threats.length >= 2 || ctx.idx % 2 === 0)) goal = threats.slice().sort((a, b) => hexDist(a, u) - hexDist(b, u))[0];
    if (!goal && u.type === "hero" && !attackMode && hpFrac > 0.55) {
      const cr = G.units.filter((c) => c.side === "n" && !c.peace && !isCamp(c) && !c.captive && c.type !== "trollking" && (c.type !== "troll" || u.lv >= 3)).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      if (cr.length && hexDist(cr[0], u) <= 9) { goal = cr[0]; creepOk = true; }
    }
    if (!goal && attackMode) {
      const late = rv2() && G.turn >= 28, later = rv2() && G.turn >= 36;
      const near = G.units.filter((d) => team(d.side) === team(foe) && d.side !== "n" && hexDist(d, u) <= (later ? 1 : late ? 2 : 4)).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      goal = near[0] || foeHeart;
    }
    let goalTile = null;
    if (!goal) {
      const res = G.map.filter((t) => (TER[t.t].gold || TER[t.t].prov) && t.owner !== side && !claims.has(key(t.c, t.r)) && !(unitAt(t.c, t.r) && unitAt(t.c, t.r).side === "n"));
      res.sort((a, b) => hexDist(a, u) - (TER[a.t].gold ? 1 : 0) - (hexDist(b, u) - (TER[b.t].gold ? 1 : 0)));
      if (res.length && hexDist(res[0], u) <= 10) { goalTile = res[0]; claims.add(key(goalTile.c, goalTile.r)); goal = goalTile; }
    }
    if (!goal) goal = foeHeart;
    const tgtOk = (d) => !d.peace && !isCamp(d) && ((team(d.side) === team(foe) && d.side !== "n") || (d.side === "n" && (creepOk || hexDist(d, u) === 1)));
    const towerAt = (c, r) => rv2() && (u.type === "bow" || u.type === "mage") && G.units.some((x) => x.type === "watch" && x.side === side && x.c === c && x.r === r && (!x.g || x.g === u.id));
    const tgtsAt = (c, r) => {
      const fake = { c, r }, tt = tileAt(c, r), inT = towerAt(c, r);
      const rng = S.rng - (u.tw ? 2 : 0) + (inT ? 2 : 0) + (S.rng > 1 && tt.t === "h" ? 1 : 0);
      return G.units.filter((d) => tgtOk(d) && !d.tw && hexDist(fake, d) <= rng);
    };
    if (!u.moved) {
      const info = reach(u);
      let best = null, bestS = -1e9;
      const cands = [[key(u.c, u.r), 0], ...info.res];
      for (const [k] of cands) {
        const c = k % COLS, r = (k / COLS) | 0, t = tileAt(c, r);
        let s = -hexDist({ c, r }, goal) * 10;
        if (!u.acted) { const ts = tgtsAt(c, r); if (ts.length) s += 55 + Math.max(...ts.map((d) => targetValue(u, d, attackMode))); }
        if (t.t === "f") s += 4;
        if (S.rng > 1 && t.t === "h") s += 6;
        if (towerAt(c, r)) s += attackMode ? 10 : 45;
        if (S.rng > 1) s -= 12 * G.units.filter((d) => team(d.side) === team(foe) && !isBld(d) && st(d).rng === 1 && hexDist({ c, r }, d) === 1).length;
        if (goalTile && c === goalTile.c && r === goalTile.r) s += 40;
        if ((TER[t.t].gold || TER[t.t].prov) && t.owner !== side) s += 12;
        if (u.type === "hero" && hpFrac < 0.35) s -= 20 * G.units.filter((d) => team(d.side) === team(foe) && hexDist({ c, r }, d) <= 2).length;
        if (s > bestS) { bestS = s; best = k; }
      }
      if (best !== null && best !== key(u.c, u.r)) await moveUnit(u, best % COLS, (best / COLS) | 0, info);
      else u.moved = true;
    }
    if (G.over || !G.units.includes(u) || u.acted) return;
    const here = tileAt(u.c, u.r);
    const ts = tgtsAt(u.c, u.r);
    if (here.t === "r" && !here.searched && (isBot(side) || (side === "e" && !isOnline())) && !ts.length) { here.searched = true; G.P[side].gold += 30; u.acted = true; return; }
    if (u.type === "shield" && uReady("wall") && !u.buff.wall) {
      const near = G.units.filter((d) => team(d.side) !== team(side) && d.side !== "n" && !isBld(d) && UT[d.type].atk && hexDist(d, u) <= 3).length;
      if (near && (hpFrac < 0.75 || near >= 2) && (!ts.length || hpFrac < 0.6)) { await useUAbility(u, "wall"); return; }
    }
    if (!ts.length) { u.acted = true; return; }
    ts.sort((a, b) => targetValue(u, b, attackMode) - targetValue(u, a, attackMode));
    const t = ts[0];
    if (lvOn(u) && !isBld(t)) {
      if (u.type === "shield" && uReady("bash") && hexDist(u, t) === 1 && t.hp > 6) { await useUAbility(u, "bash", t); return; }
      if (u.type === "bow") {
        const extra = foesNear(u, t, 2).filter((x) => x.side !== "n" && hexDist(u, x) <= effRange(u));
        if (uReady("volley") && extra.length >= 1) { await useUAbility(u, "volley", t); return; }
        if (uReady("pin") && t.hp > 5 && t.side !== "n") { await useUAbility(u, "pin", t); return; }
      }
      if (u.type === "mage" && uReady("fire") && foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1).length >= 1) { await useUAbility(u, "fire", t); return; }
      if (u.type === "sellsword" && uReady("lunge") && hexDist(u, t) === 1) { await useUAbility(u, "lunge", t); return; }
      if (u.type === "axeman" && uReady("cleave") && adjFoes(u).length >= 1 && hexDist(u, t) === 1) { await useUAbility(u, "cleave"); return; }
      if (u.type === "ranger" && uReady("snare") && t.hp > 5 && t.side !== "n") { await useUAbility(u, "snare", t); return; }
      if (u.type === "rider" && uReady("trample")) {
        const adj = adjFoes(u).filter((x) => x.side !== "n" || creepOk);
        if (adj.length >= 2 || (adj.length === 1 && hexDist(u, t) === 1)) { await useUAbility(u, "trample"); return; }
      }
    }
    if (u.type === "hero") {
      if (u.lv >= 3 && !u.cd.toast && attackMode) await useAbility(u, "toast");
      if (u.lv >= 4 && !u.cd.nat20 && (t.type === "heart" || t.type === "hero")) await useAbility(u, "nat20");
      if (!u.cd.smite && hexDist(u, t) === 1 && !isBld(t)) { await useAbility(u, "smite", t); return; }
    }
    u.acted = true;
    await attack(u, t);
  }

  // workers: gather, haul home, and now and then raise a farm, a wall or a watchtower
  function aiForagerBuild(u, ctx) {
    const { side, myHeart, foeHeart, threats } = ctx, P = G.P[side];
    const spots = fbSpots(u).filter((t) => hexDist(t, myHeart) >= 2);
    const nOf = (ty) => G.units.filter((x) => x.side === side && x.type === ty).length;
    const dh = hexDist(u, myHeart);
    if (spots.length && G.turn >= 4 && dh <= 4 && nOf("watch") < (G.turn >= 20 ? 2 : 1) && P.gold >= UT.watch.cost[0] + 35 && P.prov >= UT.watch.cost[1] + 6) {
      spots.sort((a, b) => hexDist(a, foeHeart) - hexDist(b, foeHeart));
      return fbuild(u, "watch", spots[0]);
    }
    if (spots.length && threats.length && dh <= 4 && nOf("wall") < 2 && P.gold >= UT.wall.cost[0] + 25) {
      const th = threats.slice().sort((a, b) => hexDist(a, u) - hexDist(b, u))[0];
      spots.sort((a, b) => hexDist(a, th) - hexDist(b, th));
      if (hexDist(spots[0], th) <= 3) return fbuild(u, "wall", spots[0]);
    }
    if (P.prov < 30 && G.turn >= 3 && dh <= 6 && !G.map.some((t) => t.raise && t.raise.side === side) && P.gold >= RAISE[0] + 30 && canRaise(u)
      && !G.units.some((x) => team(x.side) !== team(side) && x.side !== "n" && hexDist(x, u) <= 3)) return raiseFarm(u);
    return false;
  }
  async function aiForager(u, ctx) {
    const { side, myHeart } = ctx, P = G.P[side];
    actor = u;
    if (unitSeen(u)) focus(u.c, u.r);
    await paceWait();
    const danger = (c, r, d) => G.units.filter((x) => team(x.side) !== team(side) && !isBld(x) && UT[x.type].atk && hexDist({ c, r }, x) <= d).length;
    if (!u.acted && aiForagerBuild(u, ctx)) await paceWait();
    if (G.over || !G.units.includes(u)) return;
    if (!u.moved) {
      const carry = (u.cg || 0) + (u.cp || 0);
      const deps = G.units.filter((d) => isDepot(d, side)).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      let goal = null;
      if (carry >= carryCap(u) * 0.5 || (carry > 0 && !gatherSpot(u))) goal = deps[0] || myHeart;
      if (!goal) {
        const wantProv = P.prov < 25;
        const res = G.map.filter((t) => GATHER[t.t] && !(t.owner && team(t.owner) !== team(side)) && !ctx.fclaims.has(key(t.c, t.r))
          && !(unitAt(t.c, t.r) && team(unitAt(t.c, t.r).side) !== team(side)) && danger(t.c, t.r, 2) === 0);
        const dd = (t) => Math.min(...deps.map((d) => hexDist(d, t)));
        res.sort((a, b) => (hexDist(a, u) + dd(a) * 0.6 - GATHER[a.t] / 6 - (wantProv && a.t === "p" ? 4 : 0)) - (hexDist(b, u) + dd(b) * 0.6 - GATHER[b.t] / 6 - (wantProv && b.t === "p" ? 4 : 0)));
        if (res.length) { goal = res[0]; ctx.fclaims.add(key(goal.c, goal.r)); }
        else goal = deps[0] || myHeart;
      }
      if (lvOn(u) && ulv(u) >= 2 && !(u.cd.haul > 0) && hexDist(u, goal) > st(u).mv) await useUAbility(u, "haul");
      const info = reach(u);
      let best = key(u.c, u.r), bestS = -1e9;
      for (const [k] of [[key(u.c, u.r), 0], ...info.res]) {
        const c = k % COLS, r = (k / COLS) | 0, t = tileAt(c, r);
        const dg = hexDist({ c, r }, goal);
        let s = -10 * Math.max(0, dg - 1) - dg * 0.5 - 30 * danger(c, r, 1) - 8 * danger(c, r, 3);
        if (GATHER[t.t] && t.owner !== side && !(t.owner && team(t.owner) === team(side))) s += 4;
        if (s > bestS) { bestS = s; best = k; }
      }
      if (best !== key(u.c, u.r)) await moveUnit(u, best % COLS, (best / COLS) | 0, info);
      else { u.moved = true; forage(u, unitSeen(u)); }
    }
    if (G.over || !G.units.includes(u)) return;
    if (!u.acted) aiForagerBuild(u, ctx);
    u.acted = true;
  }
  // cooks: follow the wounded and ladle them back up
  async function aiCook(u, ctx) {
    const { side, foeHeart } = ctx;
    actor = u;
    if (unitSeen(u)) focus(u.c, u.r);
    await paceWait();
    const allies = G.units.filter((o) => o !== u && team(o.side) === team(side) && !isBld(o) && o.type !== "forager" && o.type !== "cook");
    const danger = (c, r) => G.units.filter((x) => team(x.side) !== team(side) && !isBld(x) && UT[x.type].atk && hexDist({ c, r }, x) <= 1).length;
    if (!u.moved && allies.length) {
      const hurt = allies.filter((o) => o.mhp - o.hp >= 3 && hexDist(o, u) <= 8).sort((a, b) => (b.mhp - b.hp) - (a.mhp - a.hp));
      const goal = hurt[0] || allies.slice().sort((a, b) => hexDist(a, u) + hexDist(a, foeHeart) * 0.5 - hexDist(b, u) - hexDist(b, foeHeart) * 0.5)[0];
      const info = reach(u);
      let best = key(u.c, u.r), bestS = -1e9;
      for (const [k] of [[key(u.c, u.r), 0], ...info.res]) {
        const c = k % COLS, r = (k / COLS) | 0, f = { c, r };
        let s = -6 * Math.max(0, hexDist(f, goal) - 1) - 35 * danger(c, r);
        for (const o of allies) if (hexDist(o, f) === 1) s += 2 + Math.min(10, o.mhp - o.hp);
        if (s > bestS) { bestS = s; best = k; }
      }
      if (best !== key(u.c, u.r)) await moveUnit(u, best % COLS, (best / COLS) | 0, info);
      else u.moved = true;
    }
    if (G.over || !G.units.includes(u) || u.acted) return;
    const missing = allies.filter((o) => hexDist(o, u) === 1).reduce((a, o) => a + (o.mhp - o.hp), 0);
    if (lvOn(u) && ulv(u) >= 2 && !(u.cd.feast > 0)) {
      const miss2 = allies.filter((o) => hexDist(o, u) <= 2).reduce((a, o) => a + (o.mhp - o.hp), 0);
      if (miss2 >= 9) { await useUAbility(u, "feast"); return; }
    }
    if (!u.cd.ladle && missing >= 5) { await ladle(u); return; }
    u.acted = true;
  }

  // autoplay of the player side (used by the test harness only)
  let autoplayP = false;
  async function autoTurn() {
    if (!autoplayP || !G || G.over || G.side !== "p" || G.busy) return;
    await run(async () => { await aiPlay("p"); });
    if (G && !G.over) await endTurn();
  }

  // ---------------- save ----------------
  const SAVE_KEY = "onyx-save-v1";
  function save() {
    try {
      const s = Object.assign({}, G, { busy: false });
      s.heroObjs = { p: G.P.p.hero, e: G.P.e.hero };
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) {}
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!s || s.v !== 1 || s.over) return false;
      G = s;
      setDims(G.cols || 11, G.rows || 17);
      for (const side of ["p", "e"]) { const ho = s.heroObjs[side]; const live = G.units.find((u) => u.id === ho.id); G.P[side].hero = live || ho; }
      delete G.heroObjs;
      idSeq = Math.max(...G.units.map((u) => u.id), G.P.p.hero.id, G.P.e.hero.id) + 1;
      G.busy = false;
      return true;
    } catch (e) { return false; }
  }
  const hasSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return !!(s && s.v === 1 && !s.over); } catch (e) { return false; } };

  // ---------------- rendering ----------------
  const cvs = document.getElementById("board"), ctx = cvs.getContext("2d");
  const view = { w: 0, h: 0, dpr: 1 };
  const cam = { x: WW / 2, y: WH / 2, z: 1 };
  let boardImg = null, fogCvs = null, TS = 2, boardKey = "";
  const FOGK = 0.22;
  function syncViewport() {
    const root = document.documentElement, vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    const bottom = Math.max(0, window.innerHeight - h - top);
    root.style.setProperty("--vv-h", h + "px");
    root.style.setProperty("--vv-top", top + "px");
    root.style.setProperty("--vv-bottom", bottom + "px");
    const hud = document.getElementById("hud"), seat = document.getElementById("seatbar"), dock = document.getElementById("dock");
    const panel = document.getElementById("panel"), end = document.getElementById("endbar");
    root.style.setProperty("--hud-h", ((hud && hud.offsetHeight) || 52) + "px");
    root.style.setProperty("--seat-h", (seat && !seat.hidden && seat.offsetHeight ? seat.offsetHeight + 6 : 0) + "px");
    if (dock && panel && end && document.body.classList.contains("in-game")) {
      const padB = parseFloat(getComputedStyle(dock).paddingBottom) || 0;
      const endH = end.offsetHeight + padB;
      const cssMax = parseFloat(getComputedStyle(dock).maxHeight);
      let budget;
      if (isFinite(cssMax) && cssMax > 0) budget = cssMax;
      else budget = dock.clientHeight || h;
      panel.style.maxHeight = Math.max(80, budget - endH) + "px";
      panel.classList.toggle("can-scroll", panel.scrollHeight > panel.clientHeight + 4);
    } else if (panel) { panel.style.maxHeight = ""; panel.classList.remove("can-scroll"); }
    if (dock) root.style.setProperty("--dock-h", dock.offsetHeight + "px");
  }
  function resize() {
    syncViewport();
    const vv = window.visualViewport;
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = vv ? vv.width : window.innerWidth; view.h = vv ? vv.height : window.innerHeight;
    cvs.width = Math.round(view.w * view.dpr); cvs.height = Math.round(view.h * view.dpr);
    cvs.style.width = view.w + "px"; cvs.style.height = view.h + "px";
    // keep the canvas aligned with the visual viewport when the browser chrome shifts it
    if (vv) { cvs.style.left = vv.offsetLeft + "px"; cvs.style.top = vv.offsetTop + "px"; }
    clampCam();
  }
  function fitZ() { return Math.min(view.w / WW, view.h / WH); }
  function clampCam() {
    cam.z = clamp(cam.z, Math.min(0.9, fitZ() * 0.9), 1.9);
    const hw = view.w / 2 / cam.z, hh = view.h / 2 / cam.z;
    const dk = document.getElementById("dock"), land = dk && dk.offsetWidth < view.w * 0.8;
    const bot = dk && !land ? dk.offsetHeight : 0, right = dk && land ? dk.offsetWidth : 0;
    cam.x = WW < hw * 2 - right / cam.z ? WW / 2 + right / 2 / cam.z : clamp(cam.x, hw - 40, WW - hw + 40 + right / cam.z);
    cam.y = WH < hh * 2 - (bot + 56) / cam.z ? WH / 2 + (bot - 56) / 2 / cam.z : clamp(cam.y, hh - 70 - 56 / cam.z, WH - hh + 30 + bot / cam.z);
  }
  function viewCenter() {
    const dk = document.getElementById("dock"), land = dk && dk.offsetWidth < view.w * 0.8;
    const bot = dk && !land ? dk.offsetHeight : 0, right = dk && land ? dk.offsetWidth : 0;
    return { x: (view.w - right) / 2, y: (56 + view.h - bot) / 2 };
  }
  function lookAt(x, y) { const v = viewCenter(); return { x: x + (view.w / 2 - v.x) / cam.z, y: y + (view.h / 2 - v.y) / cam.z }; }
  function toScreen(x, y) { return { x: (x - cam.x) * cam.z + view.w / 2, y: (y - cam.y) * cam.z + view.h / 2 }; }
  function toWorld(x, y) { return { x: (x - view.w / 2) / cam.z + cam.x, y: (y - view.h / 2) / cam.z + cam.y }; }
  let camAnim = null;
  function camTween(x0, y0) {
    const L = lookAt(x0, y0), x = L.x, y = L.y;
    const sx = cam.x, sy = cam.y, t0 = performance.now(), ms = window.__onyxNoAnim ? 0 : 380;
    camAnim = (now) => { const t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = 1 - Math.pow(1 - t, 3); cam.x = sx + (x - sx) * e; cam.y = sy + (y - sy) * e; clampCam(); if (t >= 1) camAnim = null; };
    if (!ms) camAnim(t0);
  }
  function initialCam() {
    resize();
    const portrait = view.w < 700;
    cam.z = portrait ? clamp(view.w / 560, 0.6, 1.05) : clamp((view.h - 40) / (12 * 60), 0.62, 1.0);
    const h = homeHeart(), p = center(h.c, team(me()) === "e" ? Math.min(ROWS - 1, h.r + (portrait ? 2.5 : 4)) : Math.max(0, h.r - (portrait ? 2.5 : 4)));
    const L = lookAt(p.x, p.y); cam.x = L.x; cam.y = L.y; clampCam();
  }
  function buildBoard() {
    TS = Math.min(2, view.dpr || 1) * (view.w < 700 ? 0.9 : 1) * (COLS * ROWS > 200 ? 0.85 : 1);
    boardKey = `${COLS}x${ROWS}:${G.fb || 0}`;
    const hexes = G.map.map((t) => Object.assign({ t: t.t, c: t.c, r: t.r }, center(t.c, t.r)));
    boardImg = Art.board(WW, WH, TS, MG, hexes, R);
    fogCvs = Art.mk(WW * FOGK, WH * FOGK);
    fogDirty = true;
  }
  function drawFog() {
    const f = fogCvs.getContext("2d");
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fogCvs.width, fogCvs.height);
    f.setTransform(FOGK, 0, 0, FOGK, 0, 0);
    for (const t of G.map) {
      const k = key(t.c, t.r); if (vis[k]) continue;
      const p = center(t.c, t.r);
      f.fillStyle = G.explored[k] ? "rgba(3,5,4,0.58)" : "rgba(3,5,4,0.93)";
      Art.hexPath(f, p.x, p.y, R * 1.03); f.fill();
    }
    fogDirty = false;
  }
  const HPC = (f) => { const a = [210, 172, 92], b = [106, 166, 111], k = clamp(f, 0, 1); return `rgb(${(a[0] + (b[0] - a[0]) * k) | 0},${(a[1] + (b[1] - a[1]) * k) | 0},${(a[2] + (b[2] - a[2]) * k) | 0})`; };
  function hpBar(x, y, w, f) {
    ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7);
    ctx.fillStyle = "#1b1a12"; ctx.fillRect(x - w / 2, y, w, 4);
    ctx.fillStyle = HPC(f); ctx.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4);
    ctx.fillStyle = "rgba(255,255,240,0.25)"; ctx.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 1.2);
  }
  function hexOutline(x, y, r, fill, stroke, lw) { Art.hexPath(ctx, x, y, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); } }
  function pennant(x, y, side) {
    const px = x + R * 0.42, py = y - R * 0.62;
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 1, py + 2); ctx.lineTo(px + 1, py + 22); ctx.stroke();
    const tm = team(side);
    ctx.strokeStyle = tm === "p" ? "#d2ac5c" : "#b8b0c2"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 20); ctx.stroke();
    const g = ctx.createLinearGradient(px, py, px + 14, py + 10);
    if (tm === "p") { g.addColorStop(0, side === "q" ? "#6fc28e" : "#3c8a5a"); g.addColorStop(1, side === "q" ? "#2a6a47" : "#1f3a29"); } else { g.addColorStop(0, side === "f" ? "#9a78c4" : "#7d5aa0"); g.addColorStop(1, side === "f" ? "#3a2457" : "#2e1d42"); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 15, py + 4); ctx.lineTo(px, py + 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = tm === "p" ? "rgba(240,212,142,0.8)" : "rgba(220,212,230,0.7)"; ctx.lineWidth = 0.8; ctx.stroke();
  }
  let frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!G || !boardImg || !document.body.classList.contains("in-game") && !document.querySelector("#menu.open")) return;
    frames++;
    if (boardKey !== `${COLS}x${ROWS}:${G.fb || 0}`) buildBoard();
    if (camAnim) camAnim(now);
    const d = view.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(d * cam.z, 0, 0, d * cam.z, d * (view.w / 2 - cam.x * cam.z), d * (view.h / 2 - cam.y * cam.z));
    ctx.drawImage(boardImg, 0, 0, WW, WH);
    const pulse = 0.5 + 0.5 * Math.sin(now / 320);
    for (const t of G.map) {
      if (!t.owner || !G.explored[key(t.c, t.r)]) continue;
      const p = center(t.c, t.r);
      hexOutline(p.x, p.y, R - 4, null, "rgba(0,0,0,0.6)", 4.5);
      hexOutline(p.x, p.y, R - 4, null, team(t.owner) === "p" ? "rgba(240,212,142,0.95)" : "rgba(196,160,236,0.95)", 2.4);
      pennant(p.x, p.y, t.owner);
    }
    for (const t of G.map) if (t.t === "r" && t.searched && G.explored[key(t.c, t.r)]) { const p = center(t.c, t.r); ctx.fillStyle = "rgba(0,0,0,0.35)"; Art.hexPath(ctx, p.x, p.y, R - 4); ctx.fill(); }
    for (const t of G.map) if (t.raise && G.explored[key(t.c, t.r)]) {
      const p = center(t.c, t.r);
      hexOutline(p.x, p.y, R - 6, "rgba(106,166,111,0.16)", "rgba(159,213,154,0.7)", 1.5);
      ctx.fillStyle = "#cfe8c8"; ctx.font = "600 10px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`Farm · ${t.raise.left}`, p.x, p.y + R * 0.55);
    }
    for (const t of G.map) if (t.obj && G.explored[key(t.c, t.r)]) {
      const p = center(t.c, t.r);
      hexOutline(p.x, p.y, R - 5, `rgba(240,212,142,${0.1 + 0.1 * pulse})`, `rgba(255,236,170,${0.6 + 0.3 * pulse})`, 2.2);
      ctx.fillStyle = "#fff4cf"; ctx.font = "600 10px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(mdef() && mdef().goal === "hold" ? "Beacon" : "Waystone", p.x, p.y + R * 0.58);
    }
    if (mode && mode.kind === "fbuild" && sel && G.units.includes(sel)) for (const t of fbSpots(sel)) { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 4, `rgba(210,172,92,${0.12 + 0.12 * pulse})`, "rgba(240,212,142,0.9)", 2); }
    if (mode && mode.kind === "build") for (const t of buildSpots()) { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 4, `rgba(210,172,92,${0.12 + 0.12 * pulse})`, "rgba(240,212,142,0.9)", 2); }
    const myTurn = G.side === me() && !G.busy;
    if (sel && reachInfo && myTurn) for (const [k] of reachInfo.res) { const c = k % COLS, r = (k / COLS) | 0, p = center(c, r); hexOutline(p.x, p.y, R - 4, "rgba(240,212,142,0.3)", "rgba(255,236,170,0.95)", 2.4); }
    const tgts = sel && isMine(sel) && !sel.acted && myTurn && UT[sel.type].atk && !isBld(sel) ? (mode && mode.kind === "smite" ? targetsFrom(sel).filter((t) => hexDist(t, sel) === 1 && !isBld(t)) : mode && mode.kind === "uab" ? uabTargets(sel, mode.ab) : targetsFrom(sel)) : [];
    const list = G.units.filter((u) => unitSeen(u)).sort((a, b) => a.r - b.r || a.c - b.c || (a.tw ? 1 : 0) - (b.tw ? 1 : 0));
    for (const u of list) {
      const base = center(u.c, u.r), x = u.ax !== undefined ? u.ax : base.x, y = (u.ay !== undefined ? u.ay : base.y) - (u.tw && u.ay === undefined ? 38 : 0);
      if (u === sel) { const g = ctx.createRadialGradient(x, y, 4, x, y, R); g.addColorStop(0, `rgba(240,212,142,${0.25 + 0.2 * pulse})`); g.addColorStop(1, "rgba(240,212,142,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); }
      if (u.type === "heart") {
        if (team(u.side) === "p") {
          const im = Art.images.logo, h = R * 2.25, w = im ? (h * im.width) / im.height : h * 0.75;
          const g = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, R * 1.5); g.addColorStop(0, `rgba(60,170,105,${0.26 + 0.14 * pulse})`); g.addColorStop(1, "rgba(60,170,105,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 6, R * 1.5, 0, 7); ctx.fill();
          if (im) { ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 12; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 7; ctx.drawImage(im, x - w / 2, y - h * 0.62, w, h); ctx.restore(); }
        } else {
          const sp = Art.spire(R * 2.1, TS), g = ctx.createRadialGradient(x, y, 4, x, y, R * 1.4);
          g.addColorStop(0, `rgba(130,90,170,${0.22 + 0.1 * pulse})`); g.addColorStop(1, "rgba(130,90,170,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.4, 0, 7); ctx.fill();
          ctx.drawImage(sp, x - sp.ox, y - sp.oy - 6, sp.width / TS, sp.height / TS);
        }
        hpBar(x, y + R * 0.74, 58, u.hp / u.mhp);
        continue;
      }
      if (isCamp(u)) {
        const sp = Art.campSprite(u.type, u.ally || "m", TS), k = 0.92;
        if (u.ally) { const g = ctx.createRadialGradient(x, y, 4, x, y, R * 1.1); const col = team(u.ally) === "p" ? "60,170,105" : "130,90,170"; g.addColorStop(0, `rgba(${col},${0.22 + 0.12 * pulse})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.1, 0, 7); ctx.fill(); }
        ctx.drawImage(sp, x - sp.ox * k, y - sp.oy * k - 4, sp.w * k, sp.h * k);
        continue;
      }
      if (u.type === "wall" || u.type === "watch") {
        const sp = u.type === "wall" ? Art.wallSprite(u.side, TS) : Art.towerSprite(u.side, TS), k = u.type === "watch" ? 0.8 : 0.9;
        ctx.drawImage(sp, x - sp.ox * k, y - sp.oy * k, sp.w * k, sp.h * k);
        if (u.hp < u.mhp || u === sel) hpBar(x, y + R * 0.6, 34, u.hp / u.mhp);
        continue;
      }
      const big = u.type === "hero" || u.type === "troll";
      const r = big ? 26 : u.tw ? 15 : 21;
      const big2 = big || u.type === "trollking";
      const spr = isBld(u) ? Art.plaque(u.side, glyphOf(u), 27, TS) : Art.token(u.peace ? "m" : u.side, glyphOf(u), u.type === "trollking" ? 30 : r, TS, { studs: big2 });
      const half = spr.width / TS / 2;
      const us = isMine(u) && G.side === me() && !G.over ? uState(u) : null;
      if (us === "ready" && !G.busy) {
        const gl = ctx.createRadialGradient(x, y - 2, r * 0.7, x, y - 2, r * 2.4);
        gl.addColorStop(0, `rgba(255,226,140,${0.5 + 0.35 * pulse})`); gl.addColorStop(1, "rgba(255,226,140,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y - 2, r * 2.4, 0, 7); ctx.fill();
      }
      ctx.drawImage(spr, x - half, y - half - 2, half * 2, half * 2);
      if (us === "spent") { ctx.fillStyle = "rgba(5,8,6,0.42)"; ctx.beginPath(); ctx.arc(x, y - 2, r, 0, 7); ctx.fill(); }
      else if (us === "ready" && !G.busy) {
        ctx.lineWidth = 5.5; ctx.strokeStyle = "rgba(8,16,10,0.55)"; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke();
        ctx.lineWidth = 3.5; ctx.strokeStyle = `rgba(255,232,160,${0.8 + 0.2 * pulse})`; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke();
      } else if (us === "part" && !G.busy) {
        ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(8,16,10,0.4)"; ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, 7); ctx.stroke();
        ctx.lineWidth = 2.2; ctx.strokeStyle = "rgba(246,220,150,0.8)"; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "rgba(240,212,142,0.9)"; ctx.beginPath(); ctx.arc(x, y + r + 6, 2.6, 0, 7); ctx.fill();
      }
      if (actor === u) {
        ctx.strokeStyle = `rgba(240,212,142,${0.55 + 0.4 * pulse})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y - 2, (big ? 26 : 21) + 6, 0, 7); ctx.stroke();
      }
      if (u.type === "hero") {
        ctx.fillStyle = "#0f1c14"; ctx.beginPath(); ctx.arc(x + r * 0.78, y - r * 0.78, 8, 0, 7); ctx.fill();
        ctx.strokeStyle = team(u.side) === "p" ? "#d2ac5c" : "#b8b0c2"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = team(u.side) === "p" ? "#f0d48e" : "#e6e0ea"; ctx.font = "600 10px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(u.lv, x + r * 0.78, y - r * 0.78 + 0.5);
      }
      if (lvOn(u) && ulv(u) > 1) {
        const bx = x + r * 0.8, by = y - r * 0.8, gold = team(u.side) === "p";
        ctx.fillStyle = "#0f1c14"; ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 7); ctx.fill();
        ctx.strokeStyle = gold ? "#d2ac5c" : "#b8b0c2"; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = gold ? "#f0d48e" : "#e6e0ea"; ctx.font = "600 9px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ulv(u), bx, by + 0.5);
        for (let i = 2; i <= ulv(u); i++) { ctx.beginPath(); ctx.arc(x - r * 0.55 + (i - 2) * 6, y + r * 0.9, 2, 0, 7); ctx.fill(); }
      }
      if (u.buff && u.buff.wall) { ctx.strokeStyle = `rgba(240,212,142,${0.55 + 0.4 * pulse})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, 7); ctx.stroke(); }
      if (u.pin > 0) { ctx.strokeStyle = "#f1e7cf"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y + r - 2); ctx.lineTo(x + 8, y + r - 2); ctx.stroke(); }
      if (u.type === "forager" && (u.cg || u.cp) && isFriend(u)) {
        const px = x - r * 0.78, py = y - r * 0.78;
        ctx.fillStyle = "#0f1c14"; ctx.beginPath(); ctx.arc(px, py, 8.5, 0, 7); ctx.fill();
        ctx.strokeStyle = u.cp && !u.cg ? "#9fd59a" : "#d2ac5c"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "#f0d48e"; ctx.font = "600 9px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(u.cg + u.cp, px, py + 0.5);
      }
      if (u.stun > 0) for (let i = 0; i < 3; i++) { const a = now / 300 + (i * Math.PI * 2) / 3; ctx.fillStyle = "#f0d48e"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 13, y - r - 4 + Math.sin(a) * 4, 2.2, 0, 7); ctx.fill(); }
      if (u.buff && u.buff.nat20) { ctx.strokeStyle = `rgba(255,244,207,${0.4 + 0.5 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke(); }
      if (u.hp < u.mhp || u === sel) hpBar(x, y + r - 1, big ? 40 : 32, u.hp / u.mhp);
    }
    if (fogDirty) drawFog();
    ctx.imageSmoothingEnabled = true; ctx.drawImage(fogCvs, 0, 0, WW, WH);
    for (const t of tgts) {
      const p = center(t.c, t.r), rr = t.type === "heart" ? R * 0.95 : 27;
      ctx.strokeStyle = `rgba(255,244,207,${0.55 + 0.4 * pulse})`; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -now / 40;
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, rr + 3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
    if (sel && G.units.includes(sel)) { const p = center(sel.c, sel.r); hexOutline(p.x, p.y, R - 2.5, null, `rgba(240,212,142,${0.7 + 0.3 * pulse})`, 2.5); }
    for (const s of FX.shots) {
      const x = s.x0 + (s.x1 - s.x0) * s.t, y = s.y0 + (s.y1 - s.y0) * s.t - Math.sin(s.t * Math.PI) * 30;
      const c = team(s.side) === "e" ? "200,170,230" : s.side === "n" ? "220,215,200" : "240,212,142";
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    }
    FX.rings = FX.rings.filter((o) => now - o.t0 < o.dur);
    for (const o of FX.rings) { const t = Math.max(0, (now - o.t0) / o.dur); ctx.strokeStyle = o.col; ctx.globalAlpha = 1 - t; ctx.lineWidth = 3 * (1 - t) + 0.5; ctx.beginPath(); ctx.arc(o.x, o.y, 10 + t * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    FX.float = FX.float.filter((o) => now - o.t0 < o.dur);
    for (const o of FX.float) {
      const t = Math.max(0, (now - o.t0) / o.dur);
      ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      ctx.font = `600 ${o.big ? 22 : 16}px Cinzel, Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(6,10,8,0.9)"; ctx.strokeText(o.text, o.x, o.y - t * 30);
      ctx.fillStyle = o.col; ctx.fillText(o.text, o.x, o.y - t * 30);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------- input ----------------
  const ptrs = new Map();
  let drag = null, pinch = null;
  cvs.addEventListener("pointerdown", (e) => {
    try { cvs.setPointerCapture(e.pointerId); } catch (er) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z: cam.z, mid: toWorld((a.x + b.x) / 2, (a.y + b.y) / 2) }; if (drag) drag.moved = true; }
  });
  cvs.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      cam.z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, 0.3, 1.9);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.x = pinch.mid.x - (mx - view.w / 2) / cam.z; cam.y = pinch.mid.y - (my - view.h / 2) / cam.z; clampCam();
    } else if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 9) drag.moved = true;
      if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; camAnim = null; clampCam(); }
    }
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0) { if (drag && !drag.moved) tap(e.clientX, e.clientY); drag = null; }
  };
  cvs.addEventListener("pointerup", up);
  cvs.addEventListener("pointercancel", (e) => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
  cvs.addEventListener("wheel", (e) => {
    e.preventDefault();
    const w = toWorld(e.clientX, e.clientY);
    cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.3, 1.9);
    cam.x = w.x - (e.clientX - view.w / 2) / cam.z; cam.y = w.y - (e.clientY - view.h / 2) / cam.z; clampCam();
  }, { passive: false });

  function selectUnit(u) {
    sel = u; mode = null; tileInfo = null;
    reachInfo = u && isMine(u) && !u.moved && !isBld(u) && G.side === me() && !G.busy ? reach(u) : null;
    if (u) Snd.play("select");
    updateUI();
    if (u) keepVisible(u);
  }
  function keepVisible(u) {
    const p = center(u.c, u.r), s = toScreen(p.x, p.y), v = viewCenter();
    if (s.y > v.y * 2 - 56 - 40 || s.y < 90 || s.x < 30 || s.x > v.x * 2 - 30) camTween(p.x, p.y);
  }
  async function tap(sx, sy) {
    if (!G || G.over || G.side !== me()) {
      if (G && !G.over && !G.busy) {
        const w = toWorld(sx, sy), h = pick(w.x, w.y);
        if (!h) { selectUnit(null); return; }
        const o = unitAt(h.c, h.r);
        if (o && unitSeen(o)) selectUnit(o === sel ? null : o);
        else { sel = null; tileInfo = tileAt(h.c, h.r); reachInfo = null; updateUI(); }
      }
      return;
    }
    if (G.busy) return;
    const w = toWorld(sx, sy), h = pick(w.x, w.y);
    if (!h) { selectUnit(null); return; }
    const t = tileAt(h.c, h.r);
    let o = unitAt(h.c, h.r);
    if (o && o.tw && !isFriend(o)) o = byId(o.tw) || o;
    const oSeen = o && unitSeen(o);
    if (sel && isMine(sel) && mode && mode.kind === "fbuild") {
      if (fbSpots(sel).some((s) => s.c === h.c && s.r === h.r)) { const u = sel; fbuild(u, mode.type, t); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (mode && mode.kind === "build") {
      if (buildSpots().some((s) => s.c === h.c && s.r === h.r)) { build(mode.type, t); mode = null; panelTab = "build"; sel = heart(me()); updateUI(); if (isOnline()) netSave(); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && mode && mode.kind === "uab") {
      const u = sel, id = mode.ab;
      if (o && oSeen && !isFriend(o) && uabTargets(u, id).includes(o)) { mode = null; await run(() => useUAbility(u, id, o)); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && mode && mode.kind === "smite") {
      if (o && oSeen && !isFriend(o) && hexDist(o, sel) === 1 && !isBld(o)) { const u = sel; await run(() => useAbility(u, "smite", o)); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && !isBld(sel) && G.units.includes(sel)) {
      if (o && oSeen && !isFriend(o) && !sel.acted && canTarget(sel, o)) { const u = sel; await run(() => playerAttack(u, o)); afterAct(u); return; }
      if ((!o || (o.type === "watch" && !o.g)) && reachInfo && reachInfo.res.has(key(h.c, h.r))) { const u = sel; const info = reachInfo; reachInfo = null; await run(() => moveUnit(u, h.c, h.r, info)); afterAct(u); return; }
    }
    if (o && oSeen) { if (o === sel) { selectUnit(null); return; } selectUnit(o); return; }
    sel = null; reachInfo = null; mode = null; tileInfo = t; Snd.play("click"); updateUI();
  }
  function afterAct(u) {
    if (!G || G.over) return;
    if (G.units.includes(u)) { sel = u; reachInfo = !u.moved ? reach(u) : null; } else { sel = null; reachInfo = null; }
    mode = null; updateUI();
    if (sel) keepVisible(sel);
    if (isOnline() && G.side === me()) netSave();
  }
  function nextUnit() {
    if (G.side !== me()) return;
    const ready = readyUnits();
    if (!ready.length) { banner("Every piece has acted", "Tap End Turn", 900); return; }
    const i = sel ? ready.indexOf(sel) : -1, u = ready[(i + 1) % ready.length];
    selectUnit(u);
    const p = center(u.c, u.r); camTween(p.x, p.y);
  }

  // ---------------- UI ----------------
  let panelTab = "train", tileInfo = null;
  const fmtDmg = (d) => `${d[0]}d${d[1]}${d[2] ? `+${d[2]}` : ""}`;
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const tokenURL = {};
  function tokenImg(side, type) {
    const k = side + type;
    if (!tokenURL[k]) {
      if (type === "heart" && team(side) === "e") { const c = Art.spire(54, 2); tokenURL[k] = c.toDataURL(); }
      else { const g = UT[type].glyph; const gn = typeof g === "object" ? (g[side] || g[team(side)]) : (g || "hall"); const c = UT[type].bld ? Art.plaque(side, gn, 27, 2) : Art.token(side, gn, 21, 2); tokenURL[k] = c.toDataURL(); }
    }
    return `<img class="tok" src="${tokenURL[k]}" alt="">`;
  }
  function costTxt(c) { return `${icon("gold")}${c[0]}${c[1] ? ` ${icon("prov")}${c[1]}` : ""}`; }
  function updateUI() {
    if (!G) return;
    const P = G.P[me()];
    $("#r-gold").textContent = P.gold; $("#r-prov").textContent = P.prov;
    $("#r-sup").textContent = `${supplyUsed(me())}/${supplyCap(me())}`;
    $("#r-turn").textContent = G.turn;
    const my = G.side === me() && !G.busy && !G.over;
    $("#btn-end").disabled = !my; $("#btn-next").disabled = !my;
    document.body.classList.toggle("their-turn", !my);
    const ready = my || (G.side === me() && !G.over) ? readyUnits().length : 0;
    $("#btn-end").classList.toggle("nudge", my && ready === 0);
    $("#ready-n").textContent = ready;
    const rb = $("#btn-ready");
    if (rb) {
      const mineTurn = G.side === me() && !G.over;
      $("#ready-hud").textContent = mineTurn ? ready : "–";
      rb.disabled = !my || !ready;
      rb.classList.toggle("has", mineTurn && ready > 0);
      rb.setAttribute("aria-label", mineTurn ? `${ready} unit${ready === 1 ? "" : "s"} with actions left. Tap to jump to the next one.` : "Not your turn");
    }
    const sb = $("#skscore");
    if (sb) {
      sb.hidden = !sk() || G.over;
      if (sk()) {
        const t = team(me()), o = t === "p" ? "e" : "p", cap = G.cap || SK.cap;
        $("#sk-turn").textContent = `Turn ${Math.min(G.turn, cap)}/${cap}`;
        const a = skScore(t), b = skScore(o);
        $("#sk-me").textContent = a; $("#sk-them").textContent = b;
        sb.classList.toggle("lead", a > b); sb.classList.toggle("trail", a < b);
        sb.title = "Score: tavern HP + your pieces + half your gold. At the turn cap the highest score wins.";
      }
    }
    renderSeatBar();
    renderPanel();
    syncViewport();
    requestAnimationFrame(syncViewport);
  }
  function renderSeatBar() {
    const el = $("#seatbar"); if (!el) return;
    if (!isTeams() || G.over) { el.hidden = true; return; }
    el.hidden = false;
    const away = (net4 && net4.sides && net4.away) || [];
    el.innerHTML = G.order.map((sd, i) => {
      const ai = net4 && net4.sides ? net4.sides.indexOf(sd) : -1;
      const cls = ["pip", "s-" + sd, G.side === sd ? "on" : "", sd === me() ? "me" : "", isOut(sd) ? "out" : "", isBot(sd) ? "bot" : "", ai >= 0 && away[ai] ? "away" : ""].join(" ");
      return `<span class="${cls}" title="${heroName(sd)}${sd === me() ? " (you)" : isBot(sd) ? " (computer)" : ""}${ai >= 0 && away[ai] ? " (away)" : ""}">${i + 1}</span>`;
    }).join("") + `<span class="seat-now">${G.side === me() ? "Your turn" : heroName(G.side).replace(/^The /, "")}</span>`;
  }
  function statChips(u) {
    const s = st(u), chips = [`<span>${icon("heart")}${Math.max(0, u.hp)}/${u.mhp}</span>`, `<span title="Armor Class">AC ${s.ac}</span>`];
    if (s.dmg) chips.push(`<span title="Attack bonus">ATK +${s.atk}</span>`, `<span title="Damage">DMG ${fmtDmg(s.dmg)}</span>`, `<span title="Range">RNG ${effRange(u)}</span>`);
    if (s.mv) chips.push(`<span title="Move">MOVE ${s.mv}</span>`);
    return `<div class="chips">${chips.join("")}</div>`;
  }
  function renderPanel() {
    const el = $("#panel");
    if (G.over) { el.innerHTML = ""; return; }
    const u = sel && G.units.includes(sel) ? sel : null;
    let h = "";
    const waiting = G.side !== me() || (G.busy && !u);
    const awayNow = isTeams() && net4 && net4.sides && (net4.away || [])[net4.sides.indexOf(G.side)];
    const waitTitle = isTeams()
      ? (G.replaying || (G.busy && G.side !== me()) ? `${heroName(G.side)} moves` : (G.busy ? "Rolling…" : `Waiting for ${heroName(G.side)}…`))
      : G.replaying || (G.busy && G.side !== me())
      ? (isOnline() ? (them() === "e" ? "The Pale Gourmand moves" : "The Emerald Warden moves") : "The Hollow Court moves")
      : (G.busy ? "Rolling…" : (isOnline() ? "Waiting for your opponent…" : "The Hollow Court moves"));
    const waitSub = isBot(G.side) ? (G.busy || G.replaying ? "The computer is taking the table." : "Waiting for the computer…") : awayNow ? "They look away from the table. They can rejoin by reopening the link." : G.busy || G.replaying ? "Watch the table." : (isTeams() ? (sideFriend(G.side) ? "Your ally is planning. You're up after the rivals." : "You'll move in turn.") : "You'll move when they end their turn.");
    if (mode && mode.kind === "build") {
      h = `<div class="p-head"><div><h3>Place the ${nameFor(UT[mode.type], me())}</h3><p class="sub">Tap a glowing hex near your heart.</p></div></div><div class="acts"><button data-act="cancel">Cancel</button></div>`;
    } else if (!u) {
      if (tileInfo) {
        if (!tileExplored(tileInfo)) {
          h = `<div class="p-head"><div><h3>Unseen land</h3><p class="sub">The fog hides this tile.</p></div></div>`;
        } else {
          const T = TER[tileInfo.t];
          h = `<div class="p-head"><div><h3>${T.name}</h3>${tileLine(tileInfo, { omitName: true })}</div></div>`;
        }
      } else if (waiting) {
        h = `<div class="p-head"><div><h3>${waitTitle}</h3><p class="sub wait-note">${waitSub}</p></div></div>`;
      } else {
        h = G.mission
          ? `<div class="p-head"><div><h3>${mdef().name}</h3><p class="sub"><b>Objective:</b> ${mdef().obj}</p><p class="sub">${missionStatus()}</p></div></div>`
          : `<div class="p-head"><div><h3>Your move</h3><p class="sub">Tap a piece to command it. Tap your heart to train troops and build.</p></div></div>`;
      }
    } else if (u.type === "heart" && isMine(u)) {
      h = tavernPanel(u);
    } else if (isCamp(u)) {
      h = campPanel(u);
    } else {
      const mine = isMine(u);
      const lvl = u.type === "hero" ? ` · Level ${u.lv}${u.lv < 5 ? ` <span class="xp">${u.xp}/${LEVELS[u.lv]} XP</span>` : ""}` : lvOn(u) ? ` · Level ${ulv(u)}${ulv(u) < 4 ? ` <span class="xp">${u.xp || 0}/${ULV[ulv(u)]} XP</span>` : ` <span class="xp">Max</span>`}` : "";
      const who = mine ? "" : u.peace ? (u.captive ? "Caged · " : "Neutral guard · ") : isTeams() ? (u.side === "n" ? "Wild beast · " : isFriend(u) ? "Ally · " : (team(u.side) === "e" ? "Team Pale · " : "Team Emerald · ")) : u.side === "e" ? (isOnline() ? "Pale Gourmand · " : "Hollow Court · ") : u.side === "p" ? "Emerald Warden · " : "Wild beast · ";
      let status = "";
      if (mine && !isBld(u)) status = u.stun > 0 ? "Stunned" : u.moved && u.acted ? "Done this turn" : u.moved ? "Moved · can still act" : u.acted ? "Acted · can still move" : "Ready";
      if (u.stun > 0 && !mine) status = "Stunned";
      const img = u.type === "heart" ? "" : tokenImg(u.side, u.type);
      h = `<div class="p-head">${img}<div><h3>${uname(u)}</h3><p class="sub">${who}${status}${lvl}</p></div></div>${statChips(u)}${tileLine(tileAt(u.c, u.r), { standing: true })}`;
      if (u.items.length) h += `<p class="items">${u.items.map((i) => `<span>${ITEMS[i].name} <i>${ITEMS[i].desc}</i></span>`).join("")}</p>`;
      if (UT[u.type].desc && (!mine || isBld(u))) h += `<p class="sub">${UT[u.type].desc}</p>`;
      if (u.tw) { const T = byId(u.tw); if (T) h += `<p class="sub">Inside a <b>Watchtower</b> (${T.hp}/${T.mhp} HP): +2 range, +1 to hit, +2 Armor. Foes must knock the tower down first.</p>`; }
      if (u.type === "forager" && isFriend(u)) h += `<p class="sub">Carrying ${u.cg || 0} gold and ${u.cp || 0} provisions (holds ${carryCap(u)}). Picks up from a mine or farm it stands on or next to, once a turn; unloads next to your Tavern or a Larder.</p>`;
      if (u.type === "cook" && mine) h += `<p class="sub">Heals the most hurt adjacent ally 3 HP at the start of each of your turns.</p>`;
      if (u.type === "heart" && team(u.side) === "e") h += `<p class="sub">A cursed amethyst die that only ever rolls a 1. Bring it down to win.</p>`;
      if (mine && !isBld(u) && G.side === me() && !G.busy) {
        const acts = [];
        if (u.type === "hero") {
          for (const [id, A] of Object.entries(ABIL)) {
            if (u.lv < A.lv) { acts.push(`<button class="ab locked" disabled title="${A.desc}">${A.names[u.side] || A.names[team(u.side)] || A.names.p}<small>Level ${A.lv}</small></button>`); continue; }
            const cd = u.cd[id] || 0;
            let can = !cd && !G.busy;
            if (!A.free && u.acted) can = false;
            if (id === "smite" && !targetsFrom(u).some((t) => hexDist(t, u) === 1 && !isBld(t))) can = false;
            if (id === "nat20" && u.buff.nat20) can = false;
            acts.push(`<button class="ab ${mode && mode.kind === id ? "on" : ""}" data-act="ab-${id}" ${can ? "" : "disabled"} title="${A.desc}">${A.names[u.side] || A.names[team(u.side)] || A.names.p}<small>${cd ? `Ready in ${cd}` : A.free ? "Free action" : "Action"}</small></button>`);
          }
        }
        if (lvOn(u)) {
          for (const A of UABIL[u.type] || []) {
            const nm = uabName(A, u.side);
            if (ulv(u) < A.lv) { acts.push(`<button class="ab locked" disabled title="${A.desc}">${nm}<small>Level ${A.lv}</small></button>`); continue; }
            const cd = u.cd[A.id] || 0, ok = uabReady(u, A);
            acts.push(`<button class="ab ${mode && mode.kind === "uab" && mode.ab === A.id ? "on" : ""}" data-act="ua-${A.id}" ${ok ? "" : "disabled"} title="${A.desc}">${nm}<small>${cd ? `Ready in ${cd}` : A.mode === "free" ? "Free action" : `Cooldown ${A.cd}`}</small></button>`);
          }
        }
        if (rv2() && u.type === "forager") {
          const nsp = fbSpots(u).length;
          acts.push(`<button data-act="raise" ${canRaise(u) ? "" : "disabled"} title="Stand on open meadow you or nobody holds. Takes ${sk() ? 1 : 2} turn${sk() ? "" : "s"}; if a foe steps on it first, it is lost.">Raise Farmstead<small>${costTxt(RAISE)} · 2 turns</small></button>`);
          for (const ty of FB) {
            const b = UT[ty], ok = !u.acted && nsp && canAfford(u.side, b.cost);
            acts.push(`<button class="${mode && mode.kind === "fbuild" && mode.type === ty ? "on" : ""}" data-act="fb-${ty}" ${ok ? "" : "disabled"} title="${b.desc}">Build ${nameFor(b, u.side)}<small>${costTxt(b.cost)}</small></button>`);
          }
        }
        if (rv2() && u.type === "cook") {
          const cd = u.cd.ladle || 0;
          acts.push(`<button data-act="ladle" ${!u.acted && !cd ? "" : "disabled"} title="Heal every adjacent ally 1d6+2. Ready again 3 turns later.">${ladleName(u)}<small>${cd ? `Ready in ${cd}` : "Heal adjacent allies"}</small></button>`);
        }
        const t = tileAt(u.c, u.r);
        if (t.t === "r" && !t.searched) acts.push(`<button data-act="search" ${u.acted ? "disabled" : ""}>Search the Ruins<small>d20 check</small></button>`);
        if (!(u.moved && u.acted)) acts.push(`<button data-act="rest">Hold<small>Done for this turn</small></button>`);
        h += `<div class="acts${acts.length > 3 ? " many" : ""}">${acts.join("")}</div>`;
        if (mode && mode.kind === "smite") h += `<p class="hint">Tap an adjacent foe to smite it.</p>`;
        else if (mode && mode.kind === "uab") h += `<p class="hint">Tap a foe with a dashed ring to use ${uabName(UAB_ID[mode.ab], u.side)}.</p>`;
        else if (mode && mode.kind === "fbuild") h += `<p class="hint">Tap a glowing hex next to the ${uname(u)} to build there.</p>`;
        else if (u.type === "hero" && !u.acted && u.lv < 2) h += `<p class="hint">Press and hold an ability to read what it does.</p>`;
        else if (!u.acted && !u.moved) h += `<p class="hint">Gold hexes: where it can move. Dashed rings: foes in reach.</p>`;
      }
    }
    el.innerHTML = h;
  }
  function campPanel(u) {
    const D = CAMP[u.type], my = me(), myTurn = G.side === my && !G.busy;
    const allyTxt = u.ally ? (sideFriend(u.ally) ? (u.ally === my ? "Your friends" : `Friends of ${heroName(u.ally)}, your ally`) : `Sided with ${heroName(u.ally)}`) : "Neutral";
    let h = `<div class="p-head">${tokenImg("m", u.type)}<div><h3>${uname(u)}</h3><p class="sub">${allyTxt}</p></div></div><p class="sub">${UT[u.type].desc}</p>`;
    if (u.type === "inn") {
      const near = nearCamp(my, u);
      h += `<p class="sub">${near ? "Your piece is at the door. Pick a sellsword:" : "Move one of your pieces next to the inn to hire."}${G.units.some((x) => x.type === "lodge" && x.ally === my) ? " Ranger Lodge friends pay 20% less." : ""}</p><div class="cards">`;
      for (const t of HIRES) {
        const b = UT[t], why = myTurn ? hireWhy(my, u, t) : "Wait for your turn";
        h += `<button class="card" data-act="hire-${t}" ${why ? "disabled" : ""}>${tokenImg(my, t)}<span class="c-name">${nameFor(b, my)}</span><span class="c-cost">${costTxt(hireCost(my, t))} · ${icon("sup")}${b.sup}</span><span class="c-desc">${why && why !== "Move a piece next to the inn" ? `${why}. ` : ""}${b.desc}</span></button>`;
      }
      h += `</div>`;
    } else if (D) {
      if (u.ally) h += `<p class="sub"><b>Perk:</b> ${D.perk}.</p>`;
      else {
        const pr = (u.prog || {})[my] || 0;
        h += `<p class="sub"><b>Their request:</b> ${D.ask}.${u.type === "hamlet" && pr ? ` So far: ${pr}/2 turns.` : ""}${u.type === "lodge" ? ` Beasts nearby: ${wildNear(u, 3)}.` : ""}</p><p class="sub"><b>Friends get:</b> ${D.perk}.</p>`;
        const why = myTurn ? tributeWhy(my, u) : "Wait for your turn";
        h += `<div class="acts"><button data-act="tribute" ${why ? "disabled" : ""} title="Pay the tribute and they join you right away.">Pay tribute<small>${costTxt(D.tribute)}${why ? ` · ${why}` : ""}</small></button></div>`;
      }
    }
    return h;
  }
  function tavernPanel(u) {
    const P = G.P[me()];
    const myHeart = team(me()) === "p";
    const head = myHeart
      ? `<img class="tok logo-tok" src="../assets/img/logo-sm.webp" alt=""><div><h3>O'Neills Tavern</h3><p class="sub">${isTeams() ? "Your heart and kitchen. If it falls you are out; your team loses when both hearts fall." : "Your heart and kitchen. If it falls, the game is lost."}</p></div>`
      : `${tokenImg("e", "heart")}<div><h3>The Barrow Spire</h3><p class="sub">${isTeams() ? "Your cursed heart. If it falls you are out; your team loses when both hearts fall." : "Your cursed heart. If it falls, the game is lost."}</p></div>`;
    let h = `<div class="p-head">${head}</div>${statChips(u)}${tileLine(tileAt(u.c, u.r), { standing: true })}`;
    h += `<div class="tabs"><button data-tab="train" class="${panelTab === "train" ? "on" : ""}">Train</button><button data-tab="build" class="${panelTab === "build" ? "on" : ""}">Build</button>${isTeams() ? "" : `<button data-tab="quests" class="${panelTab === "quests" ? "on" : ""}">${G.mission ? "Mission" : "Quests"} <span class="qn">${G.quests.filter((q) => q.done).length}/${G.quests.length}</span></button>`}</div>`;
    if (panelTab === "train") {
      h += `<div class="cards">`;
      for (const t of rv2() ? ["forager", "shield", "bow", "cook", "mage", "rider"] : ["shield", "bow", "mage", "rider"]) {
        const b = UT[t], locked = b.req === "hall" && !P.hall;
        const full = supplyUsed(me()) + b.sup > supplyCap(me());
        const ok = !locked && !full && canAfford(me(), b.cost) && !G.busy;
        h += `<button class="card" data-act="train-${t}" ${ok ? "" : "disabled"}>${tokenImg(me(), t)}<span class="c-name">${nameFor(b, me())}</span><span class="c-cost">${costTxt(b.cost)} · ${icon("sup")}${b.sup}</span><span class="c-desc">${locked ? "Needs the Great Hall." : full ? "Not enough supply. Build a Larder." : b.desc}</span></button>`;
      }
      h += `</div>`;
    } else if (panelTab === "build") {
      h += `<div class="cards">`;
      const spots = buildSpots().length;
      for (const t of rv2() ? ["larder", "smithy"] : ["larder", "tower", "smithy"]) {
        const b = UT[t];
        const lim = t === "smithy" && P.forge ? "Already built." : t === "larder" && supplyCap(me()) >= supMax() ? "Supply is maxed." : !spots ? "No room near your heart." : "";
        const ok = !lim && canAfford(me(), b.cost) && !G.busy;
        h += `<button class="card" data-act="build-${t}" ${ok ? "" : "disabled"}>${tokenImg(me(), t)}<span class="c-name">${nameFor(b, me())}</span><span class="c-cost">${costTxt(b.cost)}</span><span class="c-desc">${lim || b.desc}</span></button>`;
      }
      const ok = !P.hall && canAfford(me(), hallCost()) && !G.busy;
      h += `<button class="card" data-act="hall" ${ok ? "" : "disabled"}><span class="tok hall-ic">${icon("hall")}</span><span class="c-name">Great Hall</span><span class="c-cost">${P.hall ? "Built" : costTxt(hallCost())}</span><span class="c-desc">${HALL.desc}</span></button>`;
      h += `</div>`;
      if (rv2()) h += `<p class="hint">Foragers build walls, watchtowers, larders and farmsteads out on the table: select one.</p>`;
    } else {
      h += `<ul class="quests">${G.quests.map((q) => `<li class="${q.done ? "done" : ""}"><b>${q.name}</b> ${q.desc} <i>Reward: ${q.reward}</i></li>`).join("")}</ul>`;
    }
    return h;
  }
  $("#panel").addEventListener("click", async (e) => {
    const tb = e.target.closest("[data-tab]");
    if (tb) { panelTab = tb.dataset.tab; Snd.play("click"); renderPanel(); return; }
    const b = e.target.closest("[data-act]");
    if (!b || b.disabled || !G || G.busy || G.side !== me()) return;
    const a = b.dataset.act;
    Snd.play("click");
    if (a === "cancel") { mode = null; sel = heart(me()); updateUI(); return; }
    if (a.startsWith("train-")) { train(me(), a.slice(6)); updateUI(); if (isOnline()) netSave(); return; }
    if (a.startsWith("build-")) { mode = { kind: "build", type: a.slice(6) }; reachInfo = null; sel = null; updateUI(); return; }
    if (a === "hall") { upgradeHall(me()); updateUI(); if (isOnline()) netSave(); return; }
    if (a.startsWith("hire-") && sel && isCamp(sel)) { hire(me(), sel, a.slice(5)); updateUI(); if (isOnline()) netSave(); return; }
    if (a === "tribute" && sel && isCamp(sel)) { tribute(me(), sel); updateUI(); if (isOnline()) netSave(); return; }
    const u = sel;
    if (!u) return;
    if (a === "rest") { u.moved = u.acted = true; reachInfo = null; nextOrStay(); return; }
    if (a === "search") { await run(() => searchRuins(u)); afterAct(u); return; }
    if (a === "raise") { raiseFarm(u); afterAct(u); return; }
    if (a === "ladle") { await run(() => ladle(u)); afterAct(u); return; }
    if (a.startsWith("fb-")) { const ty = a.slice(3); mode = mode && mode.kind === "fbuild" && mode.type === ty ? null : { kind: "fbuild", type: ty }; reachInfo = mode ? null : (!u.moved ? reach(u) : null); updateUI(); return; }
    if (a.startsWith("ua-")) {
      const id = a.slice(3), A = UAB_ID[id];
      if (!A || !uabReady(u, A)) return;
      if (A.mode === "adj" || A.mode === "tgt") { mode = mode && mode.kind === "uab" && mode.ab === id ? null : { kind: "uab", ab: id }; updateUI(); return; }
      mode = null; await run(() => useUAbility(u, id)); afterAct(u); return;
    }
    if (a.startsWith("ab-")) {
      const id = a.slice(3);
      if (id === "smite") { mode = mode && mode.kind === "smite" ? null : { kind: "smite" }; updateUI(); return; }
      await run(() => useAbility(u, id)); afterAct(u); return;
    }
  });
  // long-press / hover tooltip for ability buttons
  let tipT = null;
  $("#panel").addEventListener("pointerdown", (e) => { const b = e.target.closest("button[title]"); if (!b) return; clearTimeout(tipT); tipT = setTimeout(() => showTip(b), 450); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => $("#panel").addEventListener(ev, () => clearTimeout(tipT)));
  $("#panel").addEventListener("contextmenu", (e) => { if (e.target.closest("button[title]")) e.preventDefault(); });
  function showTip(b) { const t = $("#tip"); t.textContent = b.getAttribute("title"); t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3800); }
  function nextOrStay() { const ready = G.units.filter((x) => x.side === me() && !isBld(x) && !(x.moved && x.acted)); if (ready.length) nextUnit(); else { sel = null; updateUI(); } }

  // ---------------- screens ----------------
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("open", s.id === id));
    document.body.classList.toggle("in-game", !id && !!G);
  }
  function setSound(v) {
    Snd.setOn(v);
    document.querySelectorAll(".snd-label").forEach((e) => (e.textContent = v ? "Sound: On" : "Sound: Off"));
    $("#btn-snd").classList.toggle("off", !v); $("#btn-snd").setAttribute("aria-label", v ? "Sound on" : "Sound off");
  }
  let fromGame = false;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const go = b.dataset.go;
    Snd.play("click");
    if (go === "new") show("setup");
    if (go === "online") { renderStyle(); show("online"); }
    if (go === "host") hostMatch();
    if (go === "host4") hostMatch4();
    if (go === "copy4") copyRoomLink4();
    if (go === "start4") start4();
    if (go === "leave4") leave4();
    if (go.startsWith("team4-")) team4(go.slice(6));
    if (go.startsWith("bot4-")) bot4(go.slice(5), true);
    if (go.startsWith("unbot4-")) bot4(go.slice(7), false);
    if (go.startsWith("diff4-")) setDiff4(go.slice(6));
    if (go === "join") { $("#join-err").textContent = ""; $("#join-code").value = ""; show("join"); setTimeout(() => $("#join-code").focus(), 200); }
    if (go === "do-join") doJoin(($("#join-code").value || "").trim());
    if (go === "copy") copyRoomLink();
    if (go === "cancel-room") cancelRoom();
    if (go === "howto") { fromGame = !!(G && !G.over && (document.body.classList.contains("in-game") || $("#menu").classList.contains("open"))); show("howto"); }
    if (go === "back") show(fromGame ? null : "title");
    if (go === "title") { leaveToTitle(); }
    if (go === "sound") setSound(!Snd.on);
    if (go === "pace") setPace(pace === "normal" ? "fast" : "normal");
    if (go === "quick") { Dice.quick = !Dice.quick; document.querySelectorAll(".quick-label").forEach((x) => (x.textContent = Dice.quick ? "Dice: Quick" : "Dice: Full roll")); }
    if (go === "menu") { if (G && !G.busy) { const rs = $("#btn-restart"); if (rs) rs.hidden = isOnline(); const sn = $("#save-note"); if (sn) sn.textContent = isOnline() ? "This match is saved in the cloud. Reopen the link if you drop off." : "Your game saves at the start of every turn."; show("menu"); } }
    if (go === "resume") show(null);
    if (go === "restart") { if (isOnline()) return; if (G && G.mission) { startMission(G.mission.id); return; } const d = G ? G.diff : "adventurer"; start(d, G && G.sk ? { sk: 1 } : null); }
    if (go.startsWith("sk-")) start(go.slice(3), { sk: 1 });
    if (go === "skirmish") show("skirmish");
    if (go.startsWith("style-")) setOnlineStyle(go.slice(6));
    if (go === "ew-keep") endWarnClose(false);
    if (go === "ew-end") endWarnClose(true);
    if (go === "warn") setWarn(!warnOn());
    if (go === "missions") { renderMissions(); show("missions"); }
    if (go.startsWith("m-")) { const i = MISSIONS.findIndex((m) => m.id === go.slice(2)); if (i >= 0 && mUnlocked(i)) startMission(MISSIONS[i].id); }
    if (go === "continue") { continueGame(); }
    if (go.startsWith("diff-")) start(go.slice(5));
  });
  $("#btn-end").addEventListener("click", () => { Snd.play("click"); askEndTurn(); });
  $("#btn-ready").addEventListener("click", () => { Snd.play("click"); if (G && !G.busy) nextUnit(); });
  $("#btn-next").addEventListener("click", () => { Snd.play("click"); if (G && !G.busy) nextUnit(); });
  $("#btn-home").addEventListener("click", () => { if (!G) return; const mid = me(); const h = G.P[mid].hero && G.units.includes(G.P[mid].hero) ? G.P[mid].hero : homeHeart(); const p = center(h.c, h.r); camTween(p.x, p.y); });
  $("#btn-zin").addEventListener("click", () => { cam.z = clamp(cam.z * 1.2, 0.3, 1.9); clampCam(); });
  $("#btn-zout").addEventListener("click", () => { cam.z = clamp(cam.z / 1.2, 0.3, 1.9); clampCam(); });
  window.addEventListener("resize", () => resize());
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", () => resize());
    visualViewport.addEventListener("scroll", () => resize());
  }
  window.addEventListener("keydown", (e) => {
    if (!G || !document.body.classList.contains("in-game")) return;
    if (endWarnOpen()) {
      if (e.key === "Enter") { e.preventDefault(); endWarnClose(true); } else if (e.key === "Escape") { e.preventDefault(); endWarnClose(false); }
      return;
    }
    const typing = e.target && /^(input|textarea|select)$/i.test(e.target.tagName);
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); askEndTurn(); }
    if (e.key === "Tab" || e.key === "n" || e.key === "N") { e.preventDefault(); if (!G.busy) nextUnit(); }
    if (e.key === "Escape") { mode = null; selectUnit(null); }
  });

  function renderMissions() {
    const p = mprog(), el = $("#mcards"); if (!el) return;
    el.innerHTML = MISSIONS.map((m, i) => {
      const st = p[m.id] || 0, open = mUnlocked(i);
      const stars = `<span class="m-stars" aria-label="${st} of 3 stars">${"★".repeat(st)}${"☆".repeat(3 - st)}</span>`;
      return `<button class="mcard${open ? "" : " locked"}${st ? " done" : ""}" data-go="m-${m.id}" ${open ? "" : "disabled"}>
        <span class="m-top"><span class="m-num">${i + 1}</span><b class="m-name">${m.name}</b>${stars}</span>
        <span class="m-tag">${m.tag} · ${DIFF[m.diff].name}</span>
        <span class="m-obj">${open ? m.obj : `Locked: finish ${MISSIONS[i - 1].name} first.`}</span>
        ${open ? `<span class="m-intro">${m.intro}</span>` : ""}
      </button>`;
    }).join("");
  }
  function setPace(v) {
    pace = v === "fast" ? "fast" : "normal";
    try { localStorage.setItem("onyx-pace", pace); } catch (e) {}
    document.querySelectorAll(".pace-label").forEach((x) => (x.textContent = pace === "fast" ? "Speed: Fast" : "Speed: Normal"));
    const b = $("#btn-pace");
    if (b) { b.querySelector(".pace-dot").textContent = pace === "fast" ? "F" : "N"; b.setAttribute("aria-label", pace === "fast" ? "Speed: Fast" : "Speed: Normal"); }
  }
  function refreshTitle() {
    const online = !!(window.OnyxNet && OnyxNet.session());
    const btn = $("#btn-continue");
    btn.hidden = !(hasSave() || online);
    btn.textContent = online ? "Rejoin your match" : "Continue your game";
  }
  function continueGame() {
    if (window.OnyxNet && OnyxNet.session()) { rejoinMatch(); return; }
    if (load()) { show(null); boot(true); }
  }
  async function start(diff, o) { stopWatch(); newGame(diff, o); G.mode = "ai"; G.localSide = "p"; show(null); await boot(false); }
  const OSTYLE = "onyx-online-style";
  const onlineStyle = () => { try { return localStorage.getItem(OSTYLE) === "sk" ? "sk" : "std"; } catch (e) { return "std"; } };
  function setOnlineStyle(v) { try { localStorage.setItem(OSTYLE, v); } catch (e) {} renderStyle(); }
  function renderStyle() {
    const v = onlineStyle();
    document.querySelectorAll("[data-go^=style-]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-go") === "style-" + v));
    const ses = netSes(), host = !ses || (ses.kind === "4" ? ses.seat === 1 : ses.side === "p");
    document.querySelectorAll(".style-note").forEach((n) => { n.textContent = v === "sk" && host ? "Skirmish table: small map, fat purses, 18 turns, then the highest score wins." : ""; n.hidden = !(v === "sk" && host); });
  }
  async function boot(resumed) {
    sel = null; mode = null; reachInfo = null; tileInfo = null; panelTab = "train"; FX.float = []; FX.rings = []; FX.shots = [];
    $("#log").innerHTML = "";
    resize(); computeVis(); updateUI(); initialCam(); buildBoard();
    if (resumed) { log(`Welcome back. Turn ${G.turn}.`); await banner(`Turn ${G.turn}`, "Your move, adventurer", 900); return; }
    if (G.mission) {
      const D = mdef();
      await run(async () => {
        log(`<b>${D.name}.</b> <span class="rumor">${D.intro}</span>`);
        log(`<b>Objective:</b> ${D.obj}`, "quest");
        await banner(D.name, D.obj.split(". ")[0] + ".", 1700);
        await beginPlayerTurn(true);
      });
      return;
    }
    await run(async () => {
      await banner("Roll for initiative", DIFF[G.diff].name + " difficulty", 1000);
      let a, b;
      do { a = d20(); b = d20(); } while (a === b);
      await Dice.roll({ value: a, title: "Initiative · The Emerald Warden", line: `You rolled ${a}`, verdict: a > b ? "You act first" : "", kind: a > b ? "hit" : "check" });
      await Dice.roll({ value: b, title: "Initiative · The Pale Gourmand", line: `They rolled ${b}`, verdict: b > a ? "The Hollow Court strikes first" : "You keep the first move", kind: "check", tint: [92, 60, 128], quick: true });
      log(`<span class="rumor">${RUMORS[G.rumor]}</span>`);
      if (b > a) { await enemyPhase(); if (G.over) return; }
      await beginPlayerTurn(true);
    });
  }

  // ---------------- online play ----------------
  function packState() {
    const snap = { v: G.v, diff: G.diff, turn: G.turn, side: G.side, over: G.over, winner: G.winner || null, map: G.map, units: G.units, P: Object.fromEntries(order().map((sd) => [sd, objP(sd)])), cols: G.cols || undefined, rows: G.rows || undefined, rv: G.rv || undefined, sk: G.sk || undefined, cap: G.cap || undefined, skEnd: G.skEnd || undefined, fb: G.fb || undefined, lo: G.lo || undefined, order: G.order || undefined, out: G.out || undefined, bots: G.bots || undefined, started: G.started || undefined, log: G.log.slice(-20), quests: G.quests, stats: G.stats, rumor: G.rumor, idSeq };
    return JSON.parse(JSON.stringify(snap));
  }
  function objP(side) {
    const P = G.P[side], h = P.hero;
    return { gold: P.gold, prov: P.prov, forge: P.forge, hall: P.hall, heroDown: P.heroDown, hero: h };
  }
  function unpackState(s) {
    const wantCols = s.cols || 11, wantRows = s.rows || 17;
    const keepExplored = (G && G.explored && COLS === wantCols && ROWS === wantRows && G.explored.length === wantCols * wantRows) ? G.explored : null;
    setDims(wantCols, wantRows);
    G = JSON.parse(JSON.stringify(s));
    G.busy = false; G.mode = "online";
    G.localSide = (window._onyxSide || (OnyxNet.session() && OnyxNet.session().side) || "p");
    idSeq = Math.max(idSeq, ...(G.units || []).map((u) => u.id), ...order().map((sd) => (G.P[sd].hero && G.P[sd].hero.id) || 0)) + 1;
    for (const side of order()) {
      const ho = G.P[side].hero;
      const live = G.units.find((u) => ho && u.id === ho.id);
      G.P[side].hero = live || ho;
    }
    G.explored = keepExplored || new Array(COLS * ROWS).fill(0);
    G.recording = false; G.replaying = false;
  }
  function netSes() { return window.OnyxNet && OnyxNet.session(); }
  async function netSave() {
    const ses = netSes(); if (!ses || !G || G.over) return;
    try { await OnyxNet.save(ses.code, ses.token, netSeq, packState()); } catch (e) {}
  }
  async function netCommit() {
    const ses = netSes(); if (!ses || !G) return;
    const ev = recEvents.slice(); recEvents = []; G.recording = false;
    const r = await OnyxNet.commit(ses.code, ses.token, netSeq, packState(), ev, G.side);
    if (r && r.ok) { netSeq = r.seq; ses.seq = netSeq; OnyxNet.session(ses); }
    else if (r && r.error === "stale") { await netRefresh(); }
    else if (r && !r.ok) log(OnyxNet.errText(r), "warn");
  }
  async function netFinish(winner) {
    const ses = netSes(); if (!ses) return;
    try { const r = await OnyxNet.finish(ses.code, ses.token, netSeq, packState(), recEvents.slice(), winner); if (r && r.ok) netSeq = r.seq; } catch (e) {}
  }
  async function netMaybeFinish() { if (isOnline() && G.winner) await netFinish(G.winner); else if (isOnline() && G.over) await netFinish(G.units.some((x) => x.type === "heart" && team(x.side) === "p") ? "p" : "e"); }
  let net4 = null;
  const TEAM4 = { E: { name: "Team Emerald", sides: ["p", "q"] }, P: { name: "Team Pale", sides: ["e", "f"] } };
  async function hostMatch4() {
    $("#online-err").textContent = "";
    const r = await OnyxNet.create4();
    if (!r || !r.ok) { $("#online-err").textContent = OnyxNet.errText(r); return; }
    OnyxNet.session({ code: r.code, token: r.token, kind: "4", seat: 1, side: null, seq: 0 });
    window._onyxSide = null; netSeq = 0; net4 = null;
    showLobby4(r.code, "Waiting for three more players…");
    watchRoom();
    netRefresh();
  }
  function showLobby4(code, status) {
    $("#room-code4").textContent = code;
    $("#room-link4").value = location.origin + location.pathname.replace(/index\.html$/, "") + "?room=" + code;
    $("#l4-status").textContent = status || "";
    $("#l4-err").textContent = "";
    show("lobby4");
  }
  function renderLobby4(r) {
    net4 = r;
    if (!$("#lobby4").classList.contains("open")) showLobby4(r.code);
    $("#room-code4").textContent = r.code;
    const teams = r.teams || [], away = r.away || [], bots = r.bots || [];
    const cnt = { E: teams.filter((t) => t === "E").length, P: teams.filter((t) => t === "P").length };
    const mine = teams[r.seat - 1];
    const nBot = bots.filter(Boolean).length;
    for (const k of ["E", "P"]) {
      const T = TEAM4[k];
      const members = teams.map((t, i) => (t === k ? i : -1)).filter((i) => i >= 0);
      let html = "";
      for (let j = 0; j < 2; j++) {
        const i = members[j], sd = T.sides[j];
        if (i === undefined) { html += `<div class="seat open s-${sd}"><span class="dot"></span><div><b>Open seat</b><small>${heroName(sd)}</small></div></div>`; continue; }
        const bot = !!bots[i];
        const tags = bot ? "Computer" : [i + 1 === r.seat ? "You" : "Player " + (i + 1), i === 0 ? "host" : "", away[i] ? "away" : ""].filter(Boolean).join(" · ");
        html += `<div class="seat s-${sd} ${!bot && i + 1 === r.seat ? "me" : ""} ${bot ? "bot" : ""}"><span class="dot"></span><div><b>${heroName(sd)}</b><small>${tags}</small></div></div>`;
      }
      if (r.host) {
        if (cnt[k] < 2) html += `<button class="btn tiny" data-go="bot4-${k}">Add computer</button>`;
        if (members.some((i) => bots[i])) html += `<button class="btn ghost tiny" data-go="unbot4-${k}">Remove computer</button>`;
      }
      const can = !bots[r.seat - 1] && mine !== k && cnt[k] < 2;
      html += mine === k ? `<p class="t-note">Your team</p>` : `<button class="btn" data-go="team4-${k}" ${can ? "" : "disabled"}>${can ? "Join " + T.name : "Team full"}</button>`;
      $("#team4-" + k).innerHTML = `<h3>${T.name}</h3>` + html;
    }
    const balanced = cnt.E === 2 && cnt.P === 2;
    const st = $("#btn-start4");
    st.hidden = !r.host; st.disabled = !(r.host && r.count === 4 && balanced);
    const d = r.diff || "adventurer";
    document.querySelectorAll("#diff4 .diff").forEach((b) => {
      const id = (b.getAttribute("data-go") || "").slice(6);
      b.classList.toggle("on", id === d);
      b.disabled = !r.host;
    });
    $("#l4-status").textContent = r.count < 4
      ? `${r.count} of 4 seated. Share the code or link${r.host ? ", or sit a computer in an empty seat" : ""}.`
      : !balanced ? "Teams must be two and two. Tap a team to move." : r.host ? "Everyone is seated. Start when you're ready." : "Everyone is seated. Waiting for the host to start…";
    $("#btn-leave4").textContent = r.host ? "Cancel table" : "Leave table";
  }
  async function bot4(team, add) {
    const ses = netSes(); if (!ses) return;
    const r = await OnyxNet.bot4(ses.code, ses.token, team, add);
    if (!r || !r.ok) $("#l4-err").textContent = OnyxNet.errText(r);
    else { $("#l4-err").textContent = ""; netRefresh(); }
  }
  async function setDiff4(d) {
    const ses = netSes(); if (!ses) return;
    const r = await OnyxNet.diff4(ses.code, ses.token, d);
    if (!r || !r.ok) $("#l4-err").textContent = OnyxNet.errText(r);
    else { $("#l4-err").textContent = ""; netRefresh(); }
  }
  async function team4(k) {
    const ses = netSes(); if (!ses) return;
    const r = await OnyxNet.team4(ses.code, ses.token, k);
    if (!r || !r.ok) $("#l4-err").textContent = OnyxNet.errText(r);
    else { $("#l4-err").textContent = ""; netRefresh(); }
  }
  async function start4() {
    const ses = netSes(); if (!ses) return;
    $("#btn-start4").disabled = true;
    const r = await OnyxNet.start4(ses.code, ses.token);
    if (!r || !r.ok) { $("#l4-err").textContent = OnyxNet.errText(r); netRefresh(); return; }
    $("#l4-status").textContent = "Setting the table…";
    netRefresh();
  }
  async function leave4() {
    const ses = netSes();
    if (ses) {
      try { if ((net4 && net4.host) || ses.seat === 1) await OnyxNet.cancel(ses.code, ses.token); else await OnyxNet.leave4(ses.code, ses.token); } catch (e) {}
      OnyxNet.session(null);
    }
    net4 = null; stopWatch(); show("title"); refreshTitle();
  }
  function copyRoomLink4() {
    const v = $("#room-link4").value;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).catch(() => {});
    $("#l4-status").textContent = "Link copied. Send it to your three players.";
  }
  async function beginOnlineMatch4() {
    newGame4(onlineStyle() === "sk" ? { sk: 1 } : null);
    const ses = netSes();
    G.mode = "online"; G.localSide = (ses && ses.side) || "p";
    show(null); document.body.classList.add("in-game");
    resize(); computeVis(); updateUI(); initialCam(); buildBoard();
    await OnyxNet.save(ses.code, ses.token, netSeq, packState());
    if (G.side === me()) await beginPlayerTurn(true);
    else await maybeRunBots();
  }
  async function maybeRunBots() {
    if (!G || !isOnline() || !isTeams() || G.over || G.busy || G.replaying) return;
    if (!isBot(G.side) || isOut(G.side)) return;
    if (!amController()) return;
    await run(async () => { await runBotTurn(!!G.started); });
    if (G && !G.over) await maybeRunBots();
  }
  async function runBotTurn(resumed) {
    const side = G.side;
    if (!isBot(side) || isOut(side) || G.over) return;
    G.replaying = true;
    if (resumed) computeVis();
    else {
      const inc = startTurn(side);
      G.rumor = (G.rumor + 1) % RUMORS.length;
      log(`Turn ${G.turn}: ${heroName(side)} — +${inc.g} gold, +${inc.p} provisions.`);
    }
    G.started = true;
    G.recording = true;
    if (!resumed) recEvents = [];
    updateUI();
    if (!resumed) {
      try { await netSave(); } catch (e) {}
      await banner(`${heroName(side)} moves`, "The computer takes the table", pace === "fast" ? 600 : 1000);
    }
    await aiPlay(side);
    if (G.over) { G.replaying = false; await netMaybeFinish(); return; }
    await structuresFire(side);
    if (G.over) { G.replaying = false; await netMaybeFinish(); return; }
    if (team(side) === "e") await creepsAct();
    if (G.over) { G.replaying = false; await netMaybeFinish(); return; }
    actor = null;
    const nx = nextSide(side);
    if (nx === order()[0]) G.turn++;
    if (skCapReached()) { G.replaying = false; await skFinish(); return; }
    G.side = nx;
    G.started = false;
    G.recording = false;
    G.replaying = false;
    await netCommit();
    if (!netStop) watchRoom();
    updateUI();
  }
  async function hostMatch() {
    $("#online-err").textContent = "";
    const r = await OnyxNet.create();
    if (!r || !r.ok) { $("#online-err").textContent = OnyxNet.errText(r); return; }
    OnyxNet.session({ code: r.code, token: r.token, side: "p", seq: r.seq || 0 });
    window._onyxSide = "p";
    netSeq = r.seq || 0;
    showLobby(r.code);
    watchRoom();
  }
  function showLobby(code) {
    renderStyle();
    $("#room-code").textContent = code;
    const link = location.origin + location.pathname.replace(/index\.html$/, "") + "?room=" + code;
    $("#room-link").value = link;
    $("#lobby-status").textContent = "Waiting for your opponent to join…";
    $("#lobby-err").textContent = "";
    show("lobby");
  }
  function copyRoomLink() {
    const v = $("#room-link").value;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).catch(() => {});
    $("#lobby-status").textContent = "Link copied. Send it to your opponent.";
  }
  async function cancelRoom() {
    const ses = netSes();
    if (ses) { try { await OnyxNet.cancel(ses.code, ses.token); } catch (e) {} OnyxNet.session(null); }
    stopWatch(); show("title"); refreshTitle();
  }
  async function doJoin(code) {
    $("#join-err").textContent = "";
    code = (code || "").trim().toUpperCase();
    let r, four = false;
    if (code[0] === "4") {
      r = await OnyxNet.join4(code); four = !!(r && r.ok);
      if (!four && r && r.error === "not_found") { const r1 = await OnyxNet.join(code); if (r1 && r1.ok) r = r1; }
    } else {
      r = await OnyxNet.join(code);
      if ((!r || !r.ok) && r && r.error === "not_found") { const r4 = await OnyxNet.join4(code); if (r4 && r4.ok) { r = r4; four = true; } }
    }
    if (!r || !r.ok) { $("#join-err").textContent = OnyxNet.errText(r); return; }
    if (four) {
      OnyxNet.session({ code: r.code, token: r.token, kind: "4", seat: r.seat, side: null, seq: r.seq || 0 });
      window._onyxSide = null; netSeq = r.seq || 0; net4 = null;
      showLobby4(r.code, "Sat down. Pick a team while you wait.");
      watchRoom(); netRefresh();
      return;
    }
    OnyxNet.session({ code: r.code, token: r.token, side: "e", seq: r.seq || 0 });
    window._onyxSide = "e";
    netSeq = r.seq || 0;
    $("#lobby-status").textContent = "Sat down. Waiting for the table to be set…";
    show("lobby");
    $("#room-code").textContent = r.code;
    $("#room-link").value = location.origin + location.pathname.replace(/index\.html$/, "") + "?room=" + r.code;
    watchRoom();
  }
  function stopWatch() { if (netStop) { netStop(); netStop = null; } }
  function watchRoom() {
    stopWatch();
    const ses = netSes(); if (!ses) return;
    let handling = false;
    netStop = OnyxNet.listen(ses.code, async () => {
      if (handling) return;
      handling = true;
      try { await netRefresh(); } finally { handling = false; }
    });
  }
  async function netRefresh() {
    const ses = netSes(); if (!ses) return;
    const r = await OnyxNet.get(ses.code, ses.token);
    if (!r || !r.ok) {
      if (r && r.error === "not_found") { OnyxNet.session(null); stopWatch(); show("title"); refreshTitle(); }
      return;
    }
    ses.side = r.side; ses.seq = r.seq; if (r.seat) ses.seat = r.seat; OnyxNet.session(ses); window._onyxSide = r.side;
    if (ses.kind === "4") {
      const sig = JSON.stringify([r.away, r.sides, r.bots, r.diff, r.status === "playing" && r.turn]);
      const changed = !net4 || net4.sig !== sig;
      net4 = Object.assign({}, r, { state: null, events: null, sig });
      if (changed && G && G.mode === "online" && !G.busy && !G.over) updateUI();
    }
    if (r.status === "waiting") { if (ses.kind === "4") renderLobby4(r); else showLobby(r.code); return; }
    if (r.status === "over") {
      if (r.state) {
        const keep = (G && me()) || r.side || "p";
        unpackState(r.state);
        G.localSide = keep;
      }
      await endGame(r.winner || (G && G.winner) || (heart("e") ? "p" : "e"));
      return;
    }
    // playing
    if (!G || G.mode !== "online") {
      if (!r.state) {
        if (ses.kind === "4") {
          if (r.host || ses.seat === 1) await beginOnlineMatch4();
          else { $("#l4-status").textContent = "Setting the table…"; if (!$("#lobby4").classList.contains("open")) showLobby4(r.code, "Setting the table…"); }
        } else if (r.side === "p") await beginOnlineMatch();
        return;
      }
      unpackState(r.state);
      netSeq = r.seq;
      show(null); document.body.classList.add("in-game");
      resize(); computeVis(); updateUI(); initialCam(); buildBoard();
      if (G.side === me() && !G.over) await beginPlayerTurn(true, !!G.started);
      else { G.busy = false; updateUI(); if (!G.over) await maybeRunBots(); }
      return;
    }
    if (r.seq <= netSeq && r.status === "playing") { if (!G.busy && !G.replaying) await maybeRunBots(); return; }
    const pendingReplay = r.events && r.events_seq && r.events_seq > netSeq && r.events.length && (!isTeams() || r.events_seq === netSeq + 1);
    const prev = packState();
    netSeq = r.seq;
    if (pendingReplay && !window.__onyxNoAnim) {
      await replayTurn(prev, r.events, r.state);
    } else if (r.state) {
      const keepSide = me();
      unpackState(r.state);
      G.localSide = keepSide;
      computeVis(); updateUI();
    }
    if (G.over || r.status === "over") { await endGame(r.winner || G.winner); return; }
    if (G.side === me()) await beginPlayerTurn();
    else { updateUI(); await maybeRunBots(); }
  }
  async function beginOnlineMatch() {
    newGame("adventurer", onlineStyle() === "sk" ? { sk: 1, pvp: 1 } : null);
    G.mode = "online"; G.localSide = "p";
    show(null); document.body.classList.add("in-game");
    resize(); computeVis(); updateUI(); initialCam(); buildBoard();
    const ses = netSes();
    const r = await OnyxNet.save(ses.code, ses.token, netSeq, packState());
    if (r && r.ok) { /* host starts first */ }
    await beginPlayerTurn(true);
  }
  async function rejoinMatch() {
    const ses = netSes(); if (!ses) return;
    window._onyxSide = ses.side;
    netSeq = ses.seq || 0;
    if (ses.kind === "4") { showLobby4(ses.code, "Rejoining the table…"); watchRoom(); await netRefresh(); return; }
    show("lobby");
    $("#room-code").textContent = ses.code;
    $("#room-link").value = location.origin + location.pathname.replace(/index\.html$/, "") + "?room=" + ses.code;
    $("#lobby-status").textContent = "Rejoining the table…";
    watchRoom();
    await netRefresh();
  }
  async function replayTurn(before, events, after) {
    G.replaying = true; G.recording = false; G.busy = true; actor = null; updateUI();
    await banner(isTeams() ? `${heroName(G.side)} moves` : (them() === "e" ? "The Pale Gourmand moves" : "The Emerald Warden moves"), "Watch the table", pace === "fast" ? 600 : 1000);
    // events play on current G, which should be the pre-turn state this client had
    for (const ev of events || []) {
      if (G.over) break;
      await playEvent(ev);
    }
    const keep = me();
    unpackState(after);
    G.localSide = keep;
    G.replaying = false; actor = null;
    computeVis(); updateUI();
  }
  async function playEvent(ev) {
    if (!ev) return;
    if (ev.type === "move") {
      const u = G.units.find((x) => x.id === ev.id); if (!u) return;
      const info = reach(u);
      await moveUnit(u, ev.c, ev.r, ev.path ? wrapPath(u, ev) : info);
    } else if (ev.type === "attack") {
      const a = G.units.find((x) => x.id === ev.aid), d = G.units.find((x) => x.id === ev.did);
      if (!a || !d) return;
      a.acted = true;
      await attack(a, d, { adv: ev.adv, extra: ev.extra, stun: ev.stun, pen: ev.pen, pin: ev.pin, rec: ev });
    } else if (ev.type === "train") { train(ev.side, ev.typ); await paceWait(); }
    else if (ev.type === "build") { build(ev.typ, tileAt(ev.c, ev.r), ev.side); await paceWait(); }
    else if (ev.type === "hall") { upgradeHall(ev.side); await paceWait(); }
    else if (ev.type === "fbuild") { const u = byId(ev.id), t = tileAt(ev.c, ev.r); if (u && t && !unitAt(t.c, t.r)) { focus(t.c, t.r); fbuild(u, ev.typ, t, ev); await paceWait(); } }
    else if (ev.type === "raise") { const u = byId(ev.id); if (u) { focus(u.c, u.r); raiseFarm(u, ev); await paceWait(); } }
    else if (ev.type === "uab") { const u = byId(ev.id), A = UAB_ID[ev.ab]; if (u && A) { focus(u.c, u.r); log(`${uname(u)} uses <b>${uabName(A, u.side)}</b>!`, isFriend(u) ? "good" : ""); ring(u.c, u.r, "#f0d48e"); if (A.mode === "self" || A.mode === "free") { if (ev.ab === "wall") floatText(u.c, u.r, "Shield up", "#f0d48e"); await sleep(300); } } }
    else if (ev.type === "hire") { const c = byId(ev.cid); if (c) { focus(ev.c, ev.r); hire(ev.side, c, ev.typ, ev); await paceWait(); } }
    else if (ev.type === "tribute") { const c = byId(ev.cid); if (c && !c.ally) { focus(c.c, c.r); tribute(ev.side, c, ev); await paceWait(); } }
    else if (ev.type === "feast") { const u = byId(ev.id); if (u) { focus(u.c, u.r); await feastHeal(u, ev.amt, true); } }
    else if (ev.type === "ladle") { const u = byId(ev.id); if (u) { focus(u.c, u.r); await ladleHeal(u, ev.amt); } }
  }
  function wrapPath(u, ev) {
    const start = key(u.c, u.r), dest = key(ev.c, ev.r), prev = new Map(), res = new Map();
    const path = ev.path || [];
    let last = start;
    for (const p of path) { const k = key(p.c, p.r); prev.set(k, last); last = k; }
    res.set(dest, ev.dist || path.length || 1);
    return { res, prev, start };
  }
  function leaveToTitle() {
    stopWatch();
    show("title");
    refreshTitle();
  }
  async function autoJoinFromUrl() {
    const m = /(?:\?|&)room=([A-Za-z0-9]{5})/i.exec(location.search || "");
    if (!m) return false;
    const code = m[1].toUpperCase();
    const ses = netSes();
    if (ses && ses.code && ses.code.toUpperCase() === code) { rejoinMatch(); return true; }
    show("join"); $("#join-code").value = code;
    await doJoin(code);
    return true;
  }

  // ---------------- boot ----------------
  async function init() {
    setPace(pace);
    Dice.init($("#dice"));
    let snd = false; try { snd = localStorage.getItem("onyx-sound") === "1"; } catch (e) {}
    setSound(snd);
    await Art.load({ logo: "../assets/img/logo-sm.webp", knot: "../assets/img/knot.png" });
    if (document.fonts && document.fonts.load) { try { await Promise.all([document.fonts.load("600 20px Cinzel"), document.fonts.load('700 20px "Cinzel Decorative"'), document.fonts.load('500 20px "Cormorant Garamond"')]); } catch (e) {} }
    resize();
    Dice.idle($("#title-die"));
    refreshTitle();
    show("title");
    requestAnimationFrame(frame);
    document.body.classList.add("ready");
    const jc = $("#join-code");
    if (jc) jc.addEventListener("keydown", (e) => { if (e.key === "Enter") doJoin((jc.value || "").trim()); });
    if (!(await autoJoinFromUrl()) && netSes()) await rejoinMatch();
  }
  init();

  // Test hooks only when ?test=1 is on the URL (not in normal play).
  if (/[?&]test=1(?:&|$)/.test(location.search) || (function () { try { return sessionStorage.getItem("onyx-test") === "1"; } catch (e) { return false; } })()) {
    window.__onyx = {
      get G() { return G; }, endTurn, start, nextUnit, heart, kill, endGame, center, toScreen, reach, unitAt, cam,
      get frames() { return frames; }, get vis() { return vis; }, get net4() { return net4; }, isTeams, team, isFriend, isBot, amController, newGame4, maybeRunBots, get pace() { return pace; }, setPace,
      packState, unpackState, me, isOnline, syncViewport,
      get recEvents() { return recEvents; }, MISSIONS, MDEF, CAMP, HIRES, newMission, startMission, renderMissions, mprog, mprogSet, missionEnd, missionTurn, missionStatus, hire, hireWhy, hireCost, tribute, tributeWhy, campStart, befriend, aiPlay, aiCamps, isCamp, freeNear, income, unlockAll() { for (const m of MISSIONS) mprogSet(m.id, 1); }, UABIL, UAB_ID, ULV, useUAbility, uabReady, uabTargets, adjFoes, gainXP, lvOn, ulv, carryCap, startTurn,
      sk, skScore, skWinner, uState, readyUnits, idleUnits, askEndTurn, endWarnClose, setWarn, warnOn, onlineStyle, setOnlineStyle, SK, newGame, dcfg,
      makeUnit, moveUnit, fbuild, raiseFarm, ladle, forage, fbSpots, tileAt, st, effRange, canTarget, attack, selectUnit, updateUI, computeVis, save, load, hasSave, income, playerAttack, gatherSpot, supplyCap, train,
      get dims() { return { COLS, ROWS, WW, WH }; }, get sel() { return sel; }, get mode() { return mode; }, tapScreen: (x, y) => tap(x, y), boot,
      setAuto(v) { autoplayP = !!v; if (v && G && G.side === me() && !G.busy) autoTurn(); },
      tapHex(c, r) { const p = center(c, r), s = toScreen(p.x, p.y); return tap(s.x, s.y); },
      screenOf(c, r) { const p = center(c, r); return toScreen(p.x, p.y); },
      focusHex(c, r) { const p = center(c, r); camTween(p.x, p.y); },
    };
  }
})();
