/* O'Neills Onyx — a tabletop skirmish on a black onyx table. Rules, rendering, input, UI and the rival AI. */
(function () {
  "use strict";
  const Art = window.OnyxArt, Dice = window.OnyxDice, Snd = window.OnyxAudio;
  const SQ3 = Math.sqrt(3), R = 52, MG = 74; // 5.1: larger hexes
  // 2.5D tabletop: the board is seen at a tilt (KZ squashes depth) and every terrain block has a height (js/terrain3d.js)
  const T3 = window.OnyxT3, KZ = T3 ? T3.K : 1, TOPZ = T3 ? T3.TOP : 0, SLABZ = T3 ? T3.SLAB : 0;
  if (window.OnyxFigs && T3) window.OnyxFigs.tiltY = 0.62;
  let COLS = 11, ROWS = 17, WW = 0, WH = 0;
  function setDims(cols, rows) { COLS = cols || 11; ROWS = rows || 17; WW = MG * 2 + SQ3 * R * (COLS + 0.5); WH = MG * 2 + TOPZ + (R * 2 + 1.5 * R * (ROWS - 1)) * KZ + SLABZ; }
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
  // 6.3 (v23): Grand Realm (19 x 23) — 12 half-rows, row 11 is the middle; top half mirrors bottom.
  const GRANDH = [
    "xxx..f.......f..xxx",
    "x.p...g..h..g...p.x",
    "..g......T......p..",
    "....f...h.h...f....",
    ".h..p..r...r..g..h.",
    "f..g..f..c..f..p..f",
    "..w.f...h.h...f.w..",
    ".g...r...g...r...g.",
    "..f..c..f.f..c..f..",
    "h.p...h..r..h...p.h",
    ".g..w..f...f..w..g.",
    "..x..c...G...c..x..",
  ];
  // 7.6 (u76): Grand Realm 4-corner (19 x 23) — 10-char left half mirrored to 19 cols
  const GRANDH4 = [
    "xx...f....",
    "x....p..g.",
    "..T...g...",
    "....f...h.",
    ".h..p..r..",
    "f..g..f..c",
    "..w.f...h.",
    ".g...r...g",
    "..f..c..f.",
    "h.p...h..r",
    ".g..w..f..",
    "..x..c...G",
  ].map((l) => l + l.slice(0, 9).split("").reverse().join(""));
  // 7.6 (u76): Epic Realm (25 x 29 = 725 hexes) — 15 half-rows, row 14 is middle; top half mirrors bottom.
  const EPICH = [
    "xxxx..f...........f..xxxx",
    "xx.p...g....h....g...p.xx",
    "x..g........T........p..x",
    ".....f....h...h....f.....",
    "..h..p..r.......r..g..h..",
    ".f..g..f....c....f..p..f.",
    "...w.f....h...h....f.w...",
    "..g...r.....g.....r...g..",
    "...f..c..f.....f..c..f...",
    ".h.p...h....r....h...p.h.",
    "..g..w..f.......f..w..g..",
    ".f....h...g...g...h....f.",
    "..r..f..c.......c..f..r..",
    ".h..p....f..h..f....p..h.",
    "..x..g..c...G...c..g..x..",
  ];
  // 7.6 (u76): Epic Realm 4-corner (25 x 29 = 725 hexes) — 13-char left half mirrored 4 ways to 25 cols
  const EPICH4 = [
    "xx.....f.....",
    "x......p...g.",
    "...T....g....",
    "......f....h.",
    ".h..p...r....",
    "f..g..f....c.",
    "..w.f....h...",
    ".g...r.....g.",
    "..f..c..f....",
    "h.p...h....r.",
    ".g..w..f.....",
    "f....h...g...",
    ".r..f..c.....",
    "h..p....f..h.",
    ".x..g..c....G",
  ].map((l) => l + l.slice(0, 12).split("").reverse().join(""));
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
    larder: { hp: 18, ac: 12, mv: 0, sight: 2, bld: 1, cost: [35, 0], glyph: "barrel", names: { p: "Provision Cellar" }, desc: "+6 supply and +3 provisions each turn." },
    // rules v12: a forward Barracks raised by a Forager (train troops out on the table) and a reach-2 polearm troop
    barracks: { hp: 32, ac: 14, mv: 0, sight: 3, bld: 1, fig: 1, cost: [65, 10], glyph: "hall", names: { p: "Barracks" }, desc: "A forward muster hall raised by a Forager. Tap it to train any troop you have unlocked (not Foragers); they step out next to it. Up to 2 per side, never within 2 hexes of a foe's tavern." },
    polearm: { hp: 15, ac: 13, atk: 4, dmg: [1, 8, 1], mv: 3, rng: 2, reach: 1, vsCav: 3, sight: 3, sup: 1, cost: [45, 7], xp: 30, bounty: 9, glyph: "spear", names: { p: "Halberdier" }, desc: "Reach 2 melee. Strikes over the front rank from 2 hexes, so foot soldiers can't hit back, and +3 damage against cavalry. Parries melee." },
    tower: { hp: 24, ac: 14, atk: 4, dmg: [1, 6, 1], mv: 0, rng: 2, sight: 4, bld: 1, cost: [45, 0], glyph: "tower", names: { p: "Watchtower" }, desc: "Looses an arrow at a foe within 2 hexes at the end of your turn." },
    forager: { hp: 9, ac: 11, atk: 1, dmg: [1, 4, 0], mv: 4, rng: 1, sight: 3, sup: 1, cost: [25, 0], xp: 15, bounty: 6, glyph: "sack", names: { p: "Forager", e: "Gravedigger" }, desc: "Worker. Gathers gold and provisions next to mines and farms (carries 30) and hauls them home to the Tavern or a Larder. Builds walls, watchtowers, provision cellars, new farmsteads, its people's own defense tower and a forward Barracks." },
    cook: { hp: 12, ac: 12, atk: 1, dmg: [1, 4, 0], mv: 3, rng: 1, sight: 3, sup: 1, cost: [35, 8], xp: 20, bounty: 8, glyph: "ladle", names: { p: "Hearth Cook", e: "Ghoul Cook" }, desc: "Healer. At the start of your turn heals the most hurt adjacent ally 3 HP. Hearty Ladle: heal every adjacent ally 1d6+2 (every 3 turns). Weak in a fight." },
    wall: { hp: 22, ac: 15, mv: 0, sight: 1, bld: 1, cost: [15, 0], glyph: "wall", names: { p: "Stone Wall" }, desc: "Blocks movement for everyone. Foes have to break it to pass." },
    watch: { hp: 26, ac: 14, mv: 0, sight: 4, bld: 1, cost: [45, 5], glyph: "tower", names: { p: "Watchtower" }, desc: "Move a Longbow or Mage onto it to climb in: +2 range, +1 to hit and +2 Armor. Foes must knock the tower down to reach it." },
    // rules v11: one defense tower per faction, raised by a Forager. They act on their own at the end of their owner's turn.
    keep: { hp: 38, ac: 16, atk: 5, dmg: [1, 12, 2], mv: 0, rng: 3, sight: 3, bld: 1, tt: 1, cost: [55, 5], glyph: "tower", names: { p: "Ballista Keep" }, desc: "The Humans' defense tower. The sturdiest building there is (38 HP, Armor 16). At the end of your turn it looses one heavy bolt at a foe within 3 hexes: +5 to hit, d12+2 damage, the hardest hit of any tower." },
    thorn: { hp: 20, ac: 13, atk: 4, dmg: [1, 6, 1], mv: 0, rng: 4, sight: 3, bld: 1, tt: 1, cost: [50, 5], glyph: "tower", names: { p: "Thornspire" }, desc: "The Elves' defense tower. Can be built anywhere a building can, and shoots the farthest of any tower: at the end of your turn it fires a thorn at a foe within 4 hexes (+4 to hit, d6+1 damage) and, on a hit, roots it so it can't move on its next turn. It only mends itself (3 HP a turn) while it stands in forest." },
    drum: { hp: 26, ac: 14, atk: 4, dmg: [1, 8, 1], mv: 0, rng: 2, sight: 3, bld: 1, tt: 1, cost: [50, 5], glyph: "tower", names: { p: "War Drum Tower" }, desc: "The Orcs' defense tower. At the end of your turn it hurls a spear at a foe within 2 hexes (+4 to hit, d8+1 damage). Your orcs standing next to it hit +1 harder in melee." },
    spire: { hp: 14, ac: 11, mv: 0, rng: 2, sight: 3, bld: 1, tt: 1, cost: [40, 0], glyph: "tower", names: { p: "Bone Spire" }, desc: "The Undead's defense tower. Cheap but brittle (14 HP, Armor 11). At the end of your turn it drains 1 HP from every foe within 2 hexes, no roll needed, and heals itself by the total drained." },
    bastion: { hp: 28, ac: 15, atk: 4, dmg: [1, 8, 2], mv: 0, rng: 2, sight: 3, bld: 1, tt: 1, cost: [56, 5], glyph: "tower", names: { p: "Forge Bastion" }, desc: "The Dwarves' defense tower. Stone and bronze (34 HP with the dwarf bonus, Armor 15). At the end of your turn it fires a bolt at a foe within 2 hexes (+4 to hit, d8+2 damage). At the start of your turn it repairs your buildings and Tavern next to it by 3 HP." },
    venom: { hp: 20, ac: 13, atk: 4, dmg: [1, 6, 1], mv: 0, rng: 3, sight: 3, bld: 1, tt: 1, cost: [45, 5], glyph: "tower", names: { p: "Venom Totem" }, desc: "The Lizardfolk's defense tower. A carved totem dripping with swamp venom (20 HP, Armor 13). At the end of your turn it spits at a foe within 3 hexes (+4 to hit, d6+1 damage) and poisons it: 2 HP lost at the start of each of its next 2 turns." },
    obelisk: { hp: 26, ac: 15, atk: 5, dmg: [1, 10, 1], mv: 0, rng: 3, sight: 3, bld: 1, tt: 1, cost: [62, 6], glyph: "tower", names: { p: "Storm Obelisk" }, desc: "The Dragonborn's defense tower. A gilded storm-stone (26 HP, Armor 15) and the priciest tower. At the end of your turn it calls lightning on a foe within 3 hexes (+5 to hit, d10+1 damage) that also arcs 2 damage into every foe next to the target." },
    coil: { hp: 18, ac: 12, atk: 4, dmg: [1, 6, 1], mv: 0, rng: 2, sight: 3, bld: 1, tt: 1, cost: [40, 4], glyph: "tower", names: { p: "Spark Coil" }, desc: "The Goblins' defense tower. Cheap scrap and copper (18 HP, Armor 12). At the end of your turn it zaps a foe within 2 hexes (+4 to hit, d6+1 damage), and the spark chains 3 damage to up to 2 more foes within 2 hexes of the first." },
    smithy: { hp: 20, ac: 12, mv: 0, sight: 2, bld: 1, cost: [60, 10], glyph: "anvil", names: { p: "Smithy" }, desc: "All your troops get +1 to hit and +1 damage." },
    wight: { hp: 10, ac: 11, atk: 3, dmg: [1, 6, 0], rng: 1, sight: 1, xp: 30, bounty: 10, glyph: "wisp", names: { n: "Bog Wight" } },
    wolf: { hp: 14, ac: 12, atk: 4, dmg: [1, 6, 1], rng: 1, sight: 1, xp: 40, bounty: 15, glyph: "claw", names: { n: "Barrow Wolf" } },
    troll: { hp: 32, ac: 13, atk: 5, dmg: [1, 10, 3], rng: 1, sight: 1, xp: 90, bounty: 45, glyph: "troll", names: { n: "Moss Troll" } },
    // 6.3 (v23): 4 new non-building Neutral NPCs
    guardian: { hp: 28, ac: 15, atk: 5, dmg: [1, 10, 2], mv: 0, rng: 1, sight: 2, xp: 75, bounty: 30, glyph: "shield", names: { n: "Relic Guardian" }, desc: "An ancient sentinel guarding a held Relic. Slay it to drop its Relic onto the hex." },
    peddler: { hp: 99, ac: 30, atk: 0, mv: 0, rng: 0, sight: 2, glyph: "heart", names: { n: "Wandering Peddler" }, desc: "A peaceful road merchant selling held weapons and charms to any adjacent non-building unit." },
    alchemist: { hp: 99, ac: 30, atk: 0, mv: 0, rng: 0, sight: 2, glyph: "cook", names: { n: "Hedge Alchemist" }, desc: "A peaceful apothecary offering permanent tonics (Haste Draught, Trollblood Vial) and Healing Salves to any adjacent unit." },
    sage: { hp: 99, ac: 30, atk: 0, mv: 0, rng: 0, sight: 3, glyph: "mage", names: { n: "Wayfarer Sage" }, desc: "A peaceful mystic. Step adjacent and claim a free blessing once per side: +60 Hero XP, 6-hex fog reveal and +2 Armor for 2 turns." },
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
    bouncer: { hp: 26, ac: 15, atk: 4, dmg: [1, 8, 3], mv: 3, rng: 1, sight: 3, sup: 2, hire: [75, 6], xp: 45, bounty: 14, glyph: "fist", names: { p: "Tavern Bouncer" }, desc: "Hired at a captured Roadside Tavern. 26 HP, Armor 15, hits hard up close. Nobody gets past the door." },
    duelist: { hp: 16, ac: 15, atk: 6, dmg: [1, 8, 2], mv: 5, rng: 1, sight: 4, sup: 1, hire: [60, 0], xp: 40, bounty: 12, glyph: "sword", names: { p: "Tavern Duelist" }, desc: "Hired at a captured Roadside Tavern. Move 5 and +6 to hit: a fast blade for picking off the hurt." },
    marksman: { hp: 12, ac: 13, atk: 6, dmg: [1, 10, 1], mv: 4, rng: 3, sight: 5, sup: 1, hire: [65, 0], xp: 40, bounty: 12, glyph: "ranger", names: { p: "Tavern Marksman" }, desc: "Hired at a captured Roadside Tavern. Range 3, sight 5, +6 to hit. Fragile up close." },
    momba: { hp: 40, ac: 16, atk: 6, dmg: [2, 8, 3], mv: 4, rng: 1, sight: 3, sup: 0, xp: 120, bounty: 60, glyph: "fist", names: { n: "Warrior Black Momba", p: "Warrior Black Momba" }, desc: "A champion of the serpent road, always a little stronger than the strongest piece on the table. Slay him and he joins your army; if he falls, respawn him at your Tavern for 100 gold." },
    // rules v5: raised by the Undead "Raise the Fallen" perk
    // rules v5: the bigger rosters. Each faction trains its own version of these (see FAC mods).
    brute: { hp: 30, ac: 13, atk: 4, dmg: [1, 10, 3], mv: 3, rng: 1, sight: 3, sup: 3, cost: [80, 14], req: "smithy", xp: 55, bounty: 18, glyph: "fist", names: { p: "Champion" }, desc: "Heavy melee. 30 HP and a d10 swing, but slow. Needs a Smithy." },
    siege: { hp: 18, ac: 11, atk: 4, dmg: [2, 8, 2], mv: 2, rng: 3, sight: 3, sup: 3, cost: [70, 10], req: "smithy", siege: 3, xp: 45, bounty: 15, glyph: "catapult", names: { p: "Mangonel" }, desc: "Siege. Range 3 and double damage to buildings and hearts, but -3 to hit troops and move 2. Needs a Smithy." },
    flyer: { hp: 16, ac: 13, atk: 4, dmg: [1, 8, 1], mv: 5, rng: 1, sight: 5, sup: 2, cost: [60, 10], req: "hall", fly: 1, xp: 40, bounty: 14, glyph: "wing", names: { p: "Gryphon Rider" }, desc: "Flyer. Every hex costs 1 move and it flies over water, crags and walls (it can't land on them). No forest cover, and archers and mages get +2 to hit it. Needs the Great Hall." },
    // rules v15: the Summoner's spirits and the Artificer's turret. No supply, no bounty, no XP; they fade on a timer.
    swolf: { hp: 10, ac: 13, atk: 4, dmg: [1, 6, 2], mv: 6, rng: 1, sight: 4, sup: 0, xp: 0, bounty: 0, summon: 1, glyph: "claw", names: { p: "Spirit Wolf" }, desc: "A ghostly wolf called by a Summoner: move 6, a d6+2 bite. Fades after 3 turns, or when its Summoner falls." },
    sgolem: { hp: 30, ac: 15, atk: 4, dmg: [1, 10, 3], mv: 2, rng: 1, sight: 3, sup: 0, xp: 0, bounty: 0, summon: 1, glyph: "fist", names: { p: "Stone Golem" }, desc: "A rune-carved golem raised by a Summoner: 30 HP, Armor 15, a d10+3 fist, and it parries. Fades after 4 turns, or when its Summoner falls." },
    cturret: { hp: 14, ac: 13, atk: 4, dmg: [1, 6, 2], mv: 0, rng: 2, sight: 3, bld: 1, sup: 0, xp: 0, bounty: 0, summon: 1, glyph: "gear", names: { p: "Clockwork Turret" }, desc: "An Artificer's crossbow turret. At the end of your turn it shoots the weakest foe within 2. Lasts 4 turns." },
    skel: { hp: 8, ac: 11, atk: 3, dmg: [1, 6, 0], mv: 3, rng: 1, sight: 3, sup: 0, xp: 15, bounty: 4, glyph: "skull", names: { p: "Risen Skeleton" }, desc: "A fallen foe, back on its feet for the other side. Costs no supply. Up to 2 at a time." },
  };
  for (const k in UT) UT[k].key = k;
  const HALL = { cost: [90, 20], desc: "Upgrade the Tavern: +30 HP, +6 gold each turn, and Ironhoof Riders." };
  // ---- factions (rules v5). Each maps onto the same roles (shield line, bow, mage, hall-tier signature, cook, forager, hero),
  // so levels, moves, camps and the AI keep working. Mods replace the listed base stats for that faction only.
  const FACS = ["humans", "elves", "orcs", "undead", "dwarves", "lizardfolk", "dragonborn", "goblins"];
  const FAC = {
    humans: {
      name: "Humans", folk: "The Hearthguard", tag: "Shields, stone and a hot meal", perk: "Hold the Line",
      perkDesc: "A troop standing next to an ally gets +1 Armor. Buildings are sturdier (+25% HP, the heart +10) and priests heal 2 more.",
      strong: "Great defense, healing and sturdy buildings", weak: "Average damage. Nothing fancy.",
      hero: { p: "The Emerald Warden", e: "The Silver Marshal", q: "The Jade Sentinel", f: "The Iron Steward" },
      names: { shield: "Footman", bow: "Crossbowman", mage: "Hearth Mage", rider: "Hearthguard Knight", cook: "Hearth Priest", forager: "Forager", brute: "Greatsword Champion", siege: "Mangonel", flyer: "Gryphon Rider", heart: "The Silver Keep", polearm: "Halberdier" },
      mods: {
        hero: { hp: 30, ac: 16 },
        shield: { hp: 20, ac: 15, desc: "Sturdy line-holders. 20 HP and Armor 15, +1 more beside an ally." },
        bow: { hp: 12, atk: 5, desc: "Range 3. A steady crossbow: +5 to hit, 12 HP." },
        rider: { hp: 26, ac: 16, mv: 4, cost: [70, 12], desc: "Cavalry. A mailed knight: 26 HP, Armor 16, move 4, +3 damage on a charge of 3+ hexes. Needs the Great Hall." },
        cook: { desc: "Healer. Heals the most hurt adjacent ally 5 HP at the start of your turn. Hearty Ladle: heal every adjacent ally 1d6+4 (every 3 turns)." },
        brute: { hp: 30, ac: 15, dmg: [1, 10, 2], glyph: "sword", desc: "Heavy melee. A champion with a two-handed blade: 30 HP and Armor 15. Needs a Smithy." },
        flyer: { hp: 18, ac: 14, dmg: [1, 8, 2], cost: [70, 12], desc: "Flyer. A rider on a gryphon: 18 HP, Armor 14, move 5 over anything. Archers get +2 to hit it. Needs the Great Hall." },
        polearm: { hp: 16, ac: 14, desc: "Reach 2 melee. A halberdier in mail: 16 HP, Armor 14, a d8+1 halberd from 2 hexes and +3 damage against cavalry. Parries melee." },
      },
      want: { shield: 0.26, bow: 0.26, mage: 0.12, rider: 0.14, brute: 0.12, siege: 0.07, flyer: 0.08 },
    },
    elves: {
      name: "Elves", folk: "The Greenwood", tag: "Bows, woods and old magic", perk: "Woodland Veil",
      perkDesc: "Forest costs elves 1 move. In a forest they get +3 Armor instead of +2, and foes can't shoot them from more than 2 hexes away.",
      strong: "The best archers (range 4, +6 to hit) and forest ambushes", weak: "Light armor, weak in melee",
      hero: { p: "The Thornwood Ranger", e: "The Moonlit Archon", q: "The Willow Seer", f: "The Ashen Huntress" },
      names: { shield: "Glade Sentinel", bow: "Greenwood Archer", mage: "Moon Druid", rider: "Huntress", cook: "Dryad", forager: "Gatherer", brute: "Elder Treant", siege: "Glade Ballista", flyer: "Hippogryph", heart: "The Moonwell", polearm: "Glaive-Guard" },
      mods: {
        hero: { hp: 26, ac: 14, atk: 6, dmg: [1, 8, 2], glyph: "leaf" },
        shield: { hp: 16, ac: 15, atk: 4, dmg: [1, 6, 1], cost: [28, 4], glyph: "spear", desc: "A spear-carrying sentinel. Armor 15 and quick to strike, but only 16 HP." },
        bow: { hp: 10, ac: 12, atk: 6, dmg: [1, 8, 2], rng: 4, sight: 5, cost: [34, 5], desc: "Range 4, +6 to hit, sight 5. The finest bows on the table." },
        mage: { hp: 9, desc: "Range 2. Moonfire ignores forest cover." },
        rider: { hp: 20, ac: 14, atk: 5, dmg: [1, 8, 2], mv: 5, cost: [55, 10], glyph: "claw", desc: "Cavalry. A huntress on a great forest cat: move 5, a d8 glaive and +3 damage on a charge. Needs the Great Hall." },
        cook: { hp: 10, desc: "Healer. A dryad of the grove: heals the most hurt adjacent ally 3 HP at the start of your turn. Glade Tea: heal every adjacent ally 1d6+2 (every 3 turns)." },
        forager: { hp: 8 },
        brute: { hp: 32, ac: 13, atk: 4, dmg: [1, 10, 2], cost: [62, 10], glyph: "tree", regen: 3, desc: "Heavy melee. A walking oak: 32 HP and a d10 slam. Heals 3 HP a turn, 6 in a forest. Needs a Smithy." },
        siege: { atk: 6, rng: 4, dmg: [2, 6, 2], siege: 1, cost: [65, 10], desc: "Siege. A glade ballista: range 4, double damage to buildings and hearts, only -1 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 15, ac: 13, mv: 6, cost: [55, 8], desc: "Flyer. A hippogryph: move 6 over anything, a beak and talons. Archers get +2 to hit it. Needs the Great Hall." },
        polearm: { hp: 14, atk: 5, cost: [44, 6], glyph: "spear", desc: "Reach 2 melee. A quick glaive: +5 to hit from 2 hexes, but only 14 HP. +3 damage against cavalry. Parries melee." },
      },
      want: { shield: 0.12, bow: 0.38, mage: 0.1, rider: 0.14, brute: 0.16, siege: 0.07, flyer: 0.08 },
    },
    orcs: {
      name: "Orcs", folk: "The Ironjaw Horde", tag: "Big axes, bigger appetites", perk: "Ferocity",
      perkDesc: "A troop at half HP or less deals +1 melee damage and gets +2 to hit.",
      strong: "Hard hitters with high HP", weak: "Expensive troops, poor ranged, 2 less gold a turn",
      hero: { p: "Grukk Ironjaw", e: "Mother Gnasha", q: "Borra Tuskbreaker", f: "Old Skarn" },
      names: { shield: "Grunt", bow: "Axe Thrower", mage: "Storm Shaman", rider: "Warg Rider", cook: "Grub Boss", forager: "Grunt Hauler", brute: "Hill Ogre", siege: "Catapult", flyer: "Wyvern Rider", heart: "The Ironjaw Hold", polearm: "Bone-Pike" },
      mods: {
        hero: { hp: 32, ac: 14, dmg: [1, 10, 3], glyph: "tusk" },
        shield: { hp: 20, ac: 13, atk: 4, dmg: [1, 8, 2], cost: [40, 6], glyph: "axe", desc: "A grunt with a big axe. 20 HP and a d8 swing, but Armor 13." },
        bow: { hp: 13, atk: 3, dmg: [1, 8, 1], rng: 2, cost: [38, 6], desc: "Range 2 and +3 to hit. Throwing axes; orcs would rather be close." },
        mage: { hp: 12, atk: 4, cost: [50, 9], desc: "Range 2. Lightning ignores forest cover." },
        rider: { hp: 24, ac: 13, atk: 5, dmg: [1, 10, 3], cost: [85, 14], glyph: "tusk", desc: "Cavalry. A huge warg and its rider: 24 HP, move 5, a d10 bite and +3 damage on a charge. Needs the Great Hall." },
        cook: { hp: 16, cost: [40, 8] },
        forager: { hp: 12, cost: [30, 0] },
        brute: { hp: 34, ac: 13, atk: 5, dmg: [2, 6, 3], cost: [85, 14], desc: "Heavy melee. A hill ogre with a tree-trunk club: 34 HP and 2d6+3. Needs a Smithy." },
        siege: { dmg: [2, 8, 3], desc: "Siege. A catapult that throws burning boulders: range 3, double damage to buildings and hearts, -3 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 20, ac: 13, dmg: [1, 10, 2], cost: [70, 12], desc: "Flyer. A wyvern and its rider: 20 HP, move 5 over anything, a d10 sting. Archers get +2 to hit it. Needs the Great Hall." },
        polearm: { hp: 17, ac: 12, dmg: [1, 8, 2], cost: [48, 7], desc: "Reach 2 melee. A bone-tipped pike: 17 HP and d8+2 from 2 hexes, but Armor 12. +3 damage against cavalry. Parries melee." },
      },
      want: { shield: 0.32, bow: 0.1, mage: 0.12, rider: 0.2, brute: 0.16, siege: 0.07, flyer: 0.08 },
    },
    undead: {
      name: "Undead", folk: "The Hollow Court", tag: "Cheap bones, endless ranks", perk: "Raise the Fallen",
      perkDesc: "Troops cost no provisions and you get +3 supply. When you slay a foe's troop next to one of your pieces, it rises as a Risen Skeleton on your side (up to 2 at a time).",
      strong: "Cheap and quick to raise. Swarm the table.", weak: "Low HP and damage",
      hero: { p: "The Lich Sommelier", e: "The Pale Gourmand", q: "The Grave Warden", f: "The Hollow Baker" },
      names: { shield: "Ghoul", bow: "Skeleton Archer", mage: "Necromancer", rider: "Grave Hound", cook: "Ghoul Cook", forager: "Gravedigger", brute: "Stitched Horror", siege: "Corpse Cart", flyer: "Gargoyle", heart: "The Barrow Spire", polearm: "Tomb Halberdier" },
      mods: {
        hero: { hp: 24, ac: 14, dmg: [1, 8, 2], glyph: "crown" },
        shield: { hp: 13, ac: 13, atk: 3, dmg: [1, 6, 1], cost: [22, 0], desc: "Cheap and hungry. 13 HP and Armor 13. Costs no provisions." },
        bow: { hp: 9, dmg: [1, 6, 0], cost: [26, 0], desc: "Range 3. Cheap and brittle bones. Costs no provisions." },
        mage: { hp: 7, dmg: [1, 8, 1], cost: [34, 0], desc: "Range 2. Hexes ignore forest cover. Costs no provisions." },
        rider: { hp: 17, ac: 13, atk: 4, dmg: [1, 8, 1], mv: 6, cost: [42, 0], glyph: "claw", desc: "Cavalry. A pack hound off the leash: move 6 and +3 damage on a charge, but only 17 HP. Needs the Great Hall." },
        cook: { hp: 10, cost: [26, 0] },
        forager: { hp: 8, cost: [20, 0] },
        brute: { hp: 34, ac: 12, atk: 4, dmg: [1, 10, 2], cost: [55, 0], desc: "Heavy melee. A stitched-together horror: 34 HP and a meat-hook swing, but Armor 12. Needs a Smithy." },
        siege: { hp: 16, dmg: [2, 6, 2], cost: [50, 0], glyph: "cart", desc: "Siege. A corpse cart that lobs grisly loads: range 3, double damage to buildings and hearts, -3 to hit troops. Needs a Smithy." },
        flyer: { hp: 18, ac: 15, atk: 3, dmg: [1, 6, 1], cost: [45, 0], desc: "Flyer. A stone gargoyle: Armor 15, move 5 over anything, but a light hitter. Archers get +2 to hit it. Needs the Great Hall." },
        polearm: { hp: 13, ac: 12, cost: [38, 0], desc: "Reach 2 melee. A rusted halberd on old bones: 13 HP and Armor 12, but cheap and no provisions. +3 damage against cavalry. Parries melee." },
      },
      want: { shield: 0.32, bow: 0.26, mage: 0.1, rider: 0.1, brute: 0.12, siege: 0.07, flyer: 0.08 },
    },
    dwarves: {
      name: "Dwarves", folk: "The Ironhearth Clan", tag: "Stone walls, deep mines, heavy hammers", perk: "Stone and Gold",
      perkDesc: "Miners carry 40 and dig 3 more gold or provisions each time. Buildings cost 20% less gold and have 20% more HP, and Farmsteads rise in 1 turn.",
      strong: "The best builders and miners, heavy armor", weak: "Slow feet: Ironbreakers, Halberdiers and Hammerers move 2",
      hero: { p: "Thane Brokkr Ironhearth", e: "Queen Hilda Goldvein", q: "Durin Stonebrow", f: "Old Magda Anvilborn" },
      names: { shield: "Ironbreaker", bow: "Quarreller", mage: "Runesmith", rider: "Ram Rider", cook: "Brewmaster", forager: "Dwarf Miner", brute: "Hammerer", siege: "Dwarf Cannon", flyer: "Gyrocopter", heart: "The Ironhearth Hold", polearm: "Longbeard Halberdier" },
      mods: {
        hero: { hp: 30, ac: 16, dmg: [1, 8, 3], glyph: "anvil" },
        shield: { hp: 19, ac: 15, mv: 2, cost: [34, 6], desc: "A wall of bronze and steel. 19 HP and Armor 15, but move 2. Parries melee." },
        polearm: { hp: 17, ac: 14, mv: 2, cost: [48, 7], desc: "Reach 2 melee. An old longbeard with a halberd: 17 HP, Armor 14, move 2, d8+1 from 2 hexes and +3 damage against cavalry. Parries melee." },
        bow: { hp: 12, ac: 13, atk: 4, dmg: [1, 8, 1], cost: [38, 6], desc: "Range 3. A heavy crossbow: +4 to hit, d8+1, 12 HP and Armor 13." },
        mage: { hp: 12, ac: 12, atk: 5, dmg: [1, 8, 2], cost: [48, 8], desc: "Range 2. Rune-magic: d8+2 that ignores forest cover, and 12 HP." },
        rider: { hp: 24, ac: 16, atk: 4, dmg: [1, 8, 3], mv: 4, cost: [72, 12], desc: "Cavalry. A dwarf on a war ram: 24 HP, Armor 16, move 4 and +3 damage on a charge of 3+ hexes. Needs the Great Hall." },
        cook: { hp: 15, ac: 13, cost: [38, 8], desc: "Healer. Heals the most hurt adjacent ally 3 HP at the start of your turn. Stout Ale: heal every adjacent ally 1d6+2 (every 3 turns). Tough for a cook: 15 HP." },
        forager: { hp: 13, ac: 12, desc: "Worker. A dwarf miner: carries 40 and digs 3 more each time. Builds walls, watchtowers, provision cellars, farmsteads (1 turn), the Forge Bastion and a forward Barracks, all 20% cheaper." },
        brute: { hp: 34, ac: 14, atk: 4, dmg: [1, 10, 3], mv: 2, cost: [85, 14], desc: "Heavy melee. A Hammerer in gilded plate: 34 HP, Armor 14, a d10+3 great hammer, but move 2. Parries melee. Needs a Smithy." },
        siege: { hp: 20, ac: 12, atk: 5, dmg: [2, 8, 3], cost: [75, 12], desc: "Siege. A bronze cannon: range 3, 2d8+3, double damage to buildings and hearts, -3 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 18, ac: 14, atk: 5, dmg: [1, 8, 2], cost: [65, 10], desc: "Flyer. A rotor-driven gyrocopter: 18 HP, Armor 14, move 5 over anything. Archers get +2 to hit it. Needs the Great Hall." },
      },
      want: { shield: 0.28, bow: 0.26, mage: 0.1, rider: 0.12, brute: 0.14, siege: 0.08, flyer: 0.06 },
    },
    // rules v14: three more peoples. Lizardfolk own the water, Dragonborn are few but mighty, Goblins are many and greedy.
    lizardfolk: {
      name: "Lizardfolk", folk: "The Mireborn", tag: "Swamps, venom and cold patience", perk: "Children of the Mire",
      perkDesc: "Water, marsh and fords cost lizardfolk 1 move, and they wade straight through Still Water. Standing on or next to water, marsh or a ford they get +2 Armor and heal 2 HP at the start of your turn. Dart-Stalkers, Swamp Shamans and the Venom Totem poison what they hit: 2 HP at the start of its next 2 turns (poison never finishes a piece off).",
      strong: "Rivers and swamps are roads and fortresses; poison wears foes down", weak: "Cold-blooded on dry heights: -1 Armor on hills, and their perks need water nearby",
      hero: { p: "Chieftain Sslarr Mirefang", e: "Queen Ixa Blackwater", q: "Old Hssk the Patient", f: "Venomtongue Zeth" },
      names: { shield: "Scale-Guard", bow: "Dart-Stalker", mage: "Swamp Shaman", rider: "Giant Gator Rider", cook: "Herbalist", forager: "Mire Gatherer", brute: "Snapjaw Brute", siege: "Mire Spitter", flyer: "Swamp Drake Rider", heart: "The Sunken Hollow", polearm: "Bayou Halberdier" },
      mods: {
        hero: { hp: 28, ac: 15, dmg: [1, 8, 3], glyph: "scale" },
        shield: { hp: 18, ac: 14, cost: [30, 5], desc: "A scaled warrior with a turtle-shell shield. 18 HP and Armor 14, +2 more on or next to water. Parries melee." },
        polearm: { hp: 16, ac: 13, cost: [44, 7], desc: "Reach 2 melee. A bayou halberdier: 16 HP, Armor 13, a d8+1 bone halberd from 2 hexes and +3 damage against cavalry. Parries melee." },
        bow: { hp: 11, ac: 12, atk: 5, dmg: [1, 6, 1], cost: [36, 6], glyph: "bow", desc: "Range 3. A blowgun of venom darts: +5 to hit, d6+1 damage and poison (2 HP at the start of the target's next 2 turns)." },
        mage: { hp: 10, ac: 11, atk: 5, dmg: [1, 8, 2], cost: [46, 8], desc: "Range 2. Bog-magic: d8+2 that ignores forest cover, and poisons the target (2 HP at the start of its next 2 turns)." },
        rider: { hp: 24, ac: 15, atk: 4, dmg: [1, 10, 2], mv: 4, cost: [66, 12], glyph: "claw", desc: "Cavalry. A rider on a giant gator: 24 HP, Armor 15, move 4 (swims like a road), a d10+2 bite and +3 damage on a charge. Needs the Great Hall." },
        cook: { hp: 12, desc: "Healer. A swamp herbalist: heals the most hurt adjacent ally 3 HP at the start of your turn. Lily Tonic: heal every adjacent ally 1d6+2 (every 3 turns)." },
        forager: { hp: 9, desc: "Worker. Gathers gold and provisions and hauls them home, wading through swamps and rivers. Builds walls, watchtowers, provision cellars, farmsteads, the Venom Totem and a forward Barracks." },
        brute: { hp: 32, ac: 13, atk: 4, dmg: [2, 6, 2], cost: [80, 14], desc: "Heavy melee. A huge snapjaw: 32 HP, Armor 13 and a 2d6+2 bite. Parries melee. Needs a Smithy." },
        siege: { hp: 18, ac: 11, atk: 4, dmg: [2, 6, 2], cost: [66, 10], desc: "Siege. A spitting swamp beast: range 3, 2d6+2, double damage to buildings and hearts, -3 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 16, ac: 13, atk: 4, dmg: [1, 8, 1], cost: [58, 10], desc: "Flyer. A rider on a swamp drake: 16 HP, Armor 13, move 5 over anything. Archers get +2 to hit it. Needs the Great Hall." },
      },
      want: { shield: 0.26, bow: 0.26, mage: 0.14, rider: 0.12, brute: 0.12, siege: 0.06, flyer: 0.06 },
    },
    dragonborn: {
      name: "Dragonborn", folk: "The Drakeguard", tag: "Scales, storm-breath and hoarded gold", perk: "Draconic Might",
      perkDesc: "Every dragonborn is big: +4 HP, +1 Armor and heavier blows than anyone else's troops. Breath-Callers, Wyrm-Champions, Drake-Chargers and the hero breathe fire when they hit: 2 damage to every foe next to the target. The Storm Obelisk arcs the same way.",
      strong: "The toughest, hardest-hitting troops, and splash breath that punishes crowds", weak: "A small army: troops cost about 30% more gold, and line troops and archers take 1 more supply",
      hero: { p: "Drake Lord Vaelthar", e: "Empress Sarvexa", q: "Korrath Goldscale", f: "Old Ysmeer the Silver" },
      names: { shield: "Scale-Vanguard", bow: "Storm-Bow", mage: "Breath-Caller", rider: "Drake-Charger", cook: "Hearth-Tender", forager: "Hoard-Bearer", brute: "Wyrm-Champion", siege: "Tempest Ballista", flyer: "Sky-Wyvern", heart: "The Gilded Aerie", polearm: "Drake-Glaive" },
      mods: {
        hero: { hp: 32, ac: 16, dmg: [1, 10, 3], glyph: "drake" },
        shield: { hp: 20, ac: 15, dmg: [1, 6, 3], sup: 2, cost: [40, 6], desc: "A scaled vanguard in gilded plate. 20 HP, Armor 15, a d6+3 blade. Takes 2 supply. Parries melee." },
        polearm: { hp: 19, ac: 14, dmg: [1, 8, 2], sup: 2, cost: [60, 8], desc: "Reach 2 melee. A drake-glaive: 19 HP, Armor 14, a d8+2 glaive from 2 hexes and +3 damage against cavalry. Takes 2 supply. Parries melee." },
        bow: { hp: 14, ac: 13, atk: 4, dmg: [1, 8, 1], sup: 2, cost: [47, 7], desc: "Range 3. A storm-bow: +4 to hit, d8+1, 14 HP and Armor 13. Takes 2 supply." },
        mage: { hp: 13, ac: 12, atk: 5, dmg: [1, 8, 2], sup: 3, cost: [60, 10], desc: "Range 2. Dragon breath: d8+2 that ignores forest cover and scorches every foe next to the target for 2. 13 HP. Takes 3 supply." },
        rider: { hp: 24, ac: 16, atk: 4, dmg: [1, 8, 4], sup: 3, cost: [80, 14], desc: "Cavalry. A dragonborn on a war-drake: 24 HP, Armor 16, move 5, d8+4, +3 on a charge, and breath that scorches foes next to the target for 2. Takes 3 supply. Needs the Great Hall." },
        cook: { hp: 16, ac: 13, cost: [45, 9], desc: "Healer. Tends the hearth-fire: heals the most hurt adjacent ally 3 HP at the start of your turn. Hearth Draught: heal every adjacent ally 1d6+2 (every 3 turns). 16 HP." },
        forager: { hp: 13, ac: 12, cost: [32, 0], desc: "Worker. A hoard-bearer: gathers gold and provisions and hauls them home. Builds walls, watchtowers, provision cellars, farmsteads, the Storm Obelisk and a forward Barracks. 13 HP." },
        brute: { hp: 34, ac: 14, atk: 4, dmg: [1, 10, 4], sup: 4, cost: [106, 16], desc: "Heavy melee. A wyrm-champion: 34 HP, Armor 14, a d10+4 greatsword, and breath that scorches foes next to the target for 2. Takes 4 supply. Parries melee. Needs a Smithy." },
        siege: { hp: 22, ac: 12, atk: 4, dmg: [2, 8, 3], cost: [93, 12], desc: "Siege. A tempest ballista: range 3, 2d8+3, double damage to buildings and hearts, -3 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 20, ac: 14, atk: 4, dmg: [1, 8, 3], sup: 3, cost: [80, 12], desc: "Flyer. A sky-wyvern and rider: 20 HP, Armor 14, move 5 over anything. Archers get +2 to hit it. Takes 3 supply. Needs the Great Hall." },
      },
      want: { shield: 0.24, bow: 0.22, mage: 0.16, rider: 0.14, brute: 0.14, siege: 0.04, flyer: 0.08 },
    },
    goblins: {
      name: "Goblins", folk: "The Tinker Guild", tag: "Gears, greed and a lot of goblins", perk: "Plunder & Hustle",
      perkDesc: "Goblin troops move 1 hex farther and cost much less, and a goblin army packs in 4 more supply. Every time a goblin piece strikes and hits an enemy, it steals 3 gold from that player, and a goblin kill pays 8 bonus gold on top of the bounty.",
      strong: "Fast, cheap swarms that get richer with every hit", weak: "Fragile: lower HP and Armor everywhere, and Scrap-Shields can't parry",
      hero: { p: "Tinker Boss Grizzlewick", e: "Madame Sprocket", q: "Fizzbang the Bold", f: "Old Nibs Copperjaw" },
      names: { shield: "Scrap-Shield", bow: "Gear-Crossbow", mage: "Zap-Mancer", rider: "Wolf-Trike Rider", cook: "Grub-Mixer", forager: "Scrounger", brute: "Clank-Suit Bruiser", siege: "Boom-Lobber", flyer: "Patchwork Zeppelin", heart: "The Rusty Cog", polearm: "Long-Gaff" },
      mods: {
        hero: { hp: 25, ac: 14, mv: 5, dmg: [1, 8, 2], glyph: "gear" },
        shield: { hp: 14, ac: 13, mv: 4, cost: [22, 3], desc: "A goblin behind a dented scrap shield. Cheap and quick (move 4) but only 14 HP and Armor 13, and it can't parry." },
        polearm: { hp: 13, ac: 12, mv: 4, cost: [34, 5], desc: "Reach 2 melee. A long gaff-hook: 13 HP, Armor 12, move 4, d8+1 from 2 hexes and +3 damage against cavalry. Parries melee." },
        bow: { hp: 9, ac: 11, mv: 4, dmg: [1, 8, 0], cost: [26, 4], desc: "Range 3. A clockwork crossbow: d8, move 4, but only 9 HP." },
        mage: { hp: 8, ac: 10, mv: 4, cost: [36, 6], desc: "Range 2. Zap-magic: d8+2 that ignores forest cover. Move 4, 8 HP." },
        rider: { hp: 18, ac: 13, mv: 6, dmg: [1, 8, 2], cost: [48, 9], glyph: "claw", desc: "Cavalry. A goblin on a wolf-drawn trike: move 6, d8+2 and +3 damage on a charge. 18 HP. Needs the Great Hall." },
        cook: { hp: 10, ac: 11, mv: 4, cost: [28, 6], desc: "Healer. Mixes bubbling grub: heals the most hurt adjacent ally 3 HP at the start of your turn. Fizzy Tonic: heal every adjacent ally 1d6+2 (every 3 turns). Move 4." },
        forager: { hp: 8, ac: 10, mv: 5, cost: [20, 0], desc: "Worker. A scrounger: move 5, gathers gold and provisions and hauls them home. Builds walls, watchtowers, provision cellars, farmsteads, the Spark Coil and a forward Barracks." },
        brute: { hp: 28, ac: 13, dmg: [1, 10, 2], cost: [64, 10], glyph: "gear", desc: "Heavy melee. A goblin in a steam-driven clank suit: 28 HP, Armor 13, a d10+2 punch, move 3. Parries melee. Needs a Smithy." },
        siege: { hp: 15, ac: 10, dmg: [2, 8, 2], cost: [56, 8], desc: "Siege. A boom-lobber: range 3, 2d8+2 bombs, double damage to buildings and hearts, -3 to hit troops. Move 2. Needs a Smithy." },
        flyer: { hp: 14, ac: 12, mv: 6, dmg: [1, 6, 2], cost: [48, 8], desc: "Flyer. A patchwork zeppelin dropping bombs: 14 HP, Armor 12, move 6 over anything. Archers get +2 to hit it. Needs the Great Hall." },
      },
      want: { shield: 0.3, bow: 0.28, mage: 0.1, rider: 0.14, brute: 0.1, siege: 0.08, flyer: 0.06 },
    },
  };
  // the train menu, in order (rules v5): basics, then Great Hall, then Smithy
  const ROSTER = ["forager", "shield", "bow", "cook", "mage", "rider", "flyer", "brute", "siege"];
  // faction names for the hero's and troops' moves (humans use the old Emerald names, undead the old Court ones)
  const FABN = {
    elves: { smite: "Thorn Strike", stew: "Moonwell Draught", toast: "Song of the Glade", wall: "Pack Circle", bash: "Hamstring", pin: "Rooting Arrow", volley: "Arrowstorm", fire: "Starfall", trample: "Root Sweep", spur: "Quickening Sap", feast: "Grove Blessing", haul: "Light Feet", ladle: "Glade Tea", smash: "Root Slam", crush: "Oaken Crush", bombard: "Thornbolt", dive: "Talon Dive", soar: "Skyward" },
    lizardfolk: { smite: "Fang Strike", stew: "Swamp Broth", toast: "Song of the Sunken", wall: "Scale Wall", bash: "Tail Lash", pin: "Barbed Dart", volley: "Dart Storm", fire: "Bog Bolt", trample: "Gator Roll", spur: "Mud Rush", feast: "Feast of the Hollow", haul: "Mire Haul", ladle: "Lily Tonic", smash: "Snapjaw Bite", crush: "Death Roll", bombard: "Venom Glob", dive: "Drake Dive", soar: "Marsh Wind" },
    dragonborn: { smite: "Dragonfire Strike", stew: "Ember Broth", toast: "Oath of Scales", wall: "Wing Guard", bash: "Horn Bash", pin: "Storm Pin", volley: "Lightning Volley", fire: "Dragon Breath", trample: "Drake Charge", spur: "Thunder Rush", feast: "Feast of the Aerie", haul: "Hoard Haul", ladle: "Hearth Draught", smash: "Wyrm Cleave", crush: "Tail Crush", bombard: "Tempest Bolt", dive: "Wyvern Dive", soar: "Storm Wings" },
    goblins: { smite: "Sneaky Stab", stew: "Grub Stew", toast: "Loud Cheer", wall: "Scrap Wall", bash: "Pan Smack", pin: "Gaff Hook", volley: "Bolt Spray", fire: "Zap Blast", trample: "Trike Ram", spur: "Full Nitro", feast: "Big Grub-Up", haul: "Pocket It", ladle: "Fizzy Tonic", smash: "Clank Punch", crush: "Piston Crush", bombard: "Boom Barrel", dive: "Bomb Drop", soar: "Hot Air" },
    dwarves: { smite: "Rune Strike", stew: "Hearth Stout", toast: "Oath of the Hold", wall: "Shield Wall", bash: "Shield Bash", pin: "Pinning Bolt", volley: "Bolt Storm", fire: "Rune Blast", trample: "Ram Charge", spur: "Horned Rush", feast: "Feast of the Hold", haul: "Deep Haul", ladle: "Stout Ale", smash: "Hammer Blow", crush: "Anvil Crush", bombard: "Cannon Blast", dive: "Rotor Dive", soar: "Full Throttle" },
    orcs: { smite: "Skull Splitter", stew: "Grub Feast", toast: "War Drums", wall: "Iron Hide", bash: "Headbutt", pin: "Pinning Axe", volley: "Axe Storm", fire: "Chain Lightning", trample: "Warg Rampage", spur: "Howling Charge", feast: "Big Grub", haul: "Heave Ho", ladle: "Gristle Stew", smash: "Ogre Swing", crush: "Skull Smash", bombard: "Burning Boulder", dive: "Wyvern Dive", soar: "Storm Wings" },
  };
  const FKEY = "onyx-faction", FKEY_AI = "onyx-faction-ai";
  const myFac = () => { try { const v = localStorage.getItem(FKEY); return FAC[v] ? v : "humans"; } catch (e) { return "humans"; } };
  const aiFacPref = () => { try { const v = localStorage.getItem(FKEY_AI); return FAC[v] ? v : "random"; } catch (e) { return "random"; } };
  const randFac = () => FACS[Math.floor(Math.random() * FACS.length)];
  const aiFac = () => { const v = aiFacPref(); return v === "random" ? randFac() : v; };
  // ---- hero classes (rules v5). The class sets the hero's stats and moves; the faction only flavors the title.
  const HCLS = ["warrior", "ranger", "mage", "healer", "bard", "rogue", "summoner", "artificer"];
  const HCL = {
    warrior: {
      name: "Warrior", glyph: "sword", tag: "Tough front-liner who guards allies and taunts foes",
      stats: "+6 HP, +1 Armor, melee",
      title: { humans: "Knight-Captain", elves: "Bladedancer", orcs: "Blademaster", undead: "Death Knight", dwarves: "Thane", lizardfolk: "Mire Chieftain", dragonborn: "Drake Lord", goblins: "Tinker Boss" },
      mods: (b) => ({ hp: b.hp + 6, ac: b.ac + 1, rng: 1, magic: undefined }),
      moves: [
        { id: "smite", lv: 1, cd: 3, mode: "adj", name: "Crushing Strike", desc: "Strike an adjacent foe with advantage (roll two d20, keep the best). On a hit: +1d6 damage and the foe is stunned for a turn." },
        { id: "guard", lv: 2, cd: 4, mode: "self", name: "Challenge", desc: "Taunt: +3 Armor until your next turn, and every foe next to the hero must attack the hero if it attacks at all. Uses the action." },
        { id: "toast", lv: 3, cd: 5, mode: "free", free: 1, name: "Battle Cry", desc: "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move." },
        { id: "hcleave", fx: "trample", lv: 4, cd: 3, mode: "self", name: "Whirlwind", desc: "Strike every foe next to the hero (up to 3), each with its own roll and +2 damage." },
        { id: "nat20", lv: 5, cd: 6, mode: "free", free: 1, name: "Executioner", desc: "Free action. The hero's next attack this turn is an automatic critical hit." },
      ],
    },
    ranger: {
      name: "Ranger", glyph: "bow", tag: "Shoots from range 3 and crits on 18-20",
      stats: "Range 3, +1 to hit, crits on 18+, -4 HP",
      title: { humans: "Marksman", elves: "Ranger", orcs: "Beastmaster", undead: "Dark Ranger", dwarves: "Crossbow Master", lizardfolk: "Mire Ranger", dragonborn: "Sky-Hunter", goblins: "Sharpshot" },
      mods: (b) => ({ hp: b.hp - 4, atk: b.atk + 1, rng: 3, sight: b.sight + 1, crit: 18, magic: undefined }),
      moves: [
        { id: "hpin", fx: "pin", lv: 1, cd: 3, mode: "tgt", name: "Pinning Shot", desc: "Shoot a foe in range. On a hit it can't move on its next turn." },
        { id: "hvolley", fx: "volley", lv: 2, cd: 4, mode: "tgt", name: "Volley", desc: "Shoot a foe and up to 2 more foes within 2 hexes of it, each at -2 to hit." },
        { id: "hspur", fx: "spur", lv: 3, cd: 3, mode: "free", free: 1, name: "Fleetfoot", desc: "Free action. +2 move this turn if the hero hasn't moved yet." },
        { id: "nat20", lv: 4, cd: 5, mode: "free", free: 1, name: "Deadeye", desc: "Free action. The hero's next shot this turn is an automatic critical hit." },
        { id: "toast", lv: 5, cd: 5, mode: "free", free: 1, name: "Hunter's Call", desc: "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move." },
      ],
    },
    mage: {
      name: "Mage", glyph: "mage", tag: "Huge spell damage, but frail",
      stats: "2d6 magic at range 2, -6 HP, -1 Armor",
      title: { humans: "Archmage", elves: "Moon Sage", orcs: "Far Seer", undead: "Necromancer", dwarves: "Runelord", lizardfolk: "Mire Sage", dragonborn: "Storm Sorcerer", goblins: "Gizmo Wizard" },
      mods: (b) => ({ hp: b.hp - 6, ac: b.ac - 1, rng: 2, magic: true, dmg: [2, 6, b.dmg[2]] }),
      moves: [
        { id: "hfire", fx: "fire", lv: 1, cd: 3, mode: "tgt", name: "Fireburst", desc: "Blast a foe in range. Foes next to it are splashed for half damage with their own rolls." },
        { id: "hpin", fx: "pin", lv: 2, cd: 3, mode: "tgt", name: "Binding Hex", desc: "Hex a foe in range. On a hit it can't move on its next turn." },
        { id: "toast", lv: 3, cd: 5, mode: "free", free: 1, name: "Arcane Surge", desc: "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move." },
        { id: "hchain", fx: "chain", lv: 4, cd: 4, mode: "tgt", name: "Chain Lightning", desc: "Strike a foe and up to 3 more foes within 2 hexes of it, at full strength." },
        { id: "nat20", lv: 5, cd: 5, mode: "free", free: 1, name: "Overcharge", desc: "Free action. The hero's next spell this turn is an automatic critical hit." },
      ],
    },
    healer: {
      name: "Healer", glyph: "sun", tag: "A healing aura and blessings for the whole table",
      stats: "+6 HP, +1 Armor, aura: heals adjacent allies each turn",
      title: { humans: "Paladin", elves: "Druid", orcs: "Witch Doctor", undead: "Plague Priest", dwarves: "Forge Cleric", lizardfolk: "Lily-Priestess", dragonborn: "Dawn Cleric", goblins: "Patch-Doc" },
      mods: (b) => ({ hp: b.hp + 6, ac: b.ac + 1, rng: 1, aura: 3, magic: undefined }),
      moves: [
        { id: "stew", lv: 1, cd: 4, mode: "self", name: "Mending Light", desc: "Heal the hero and every ally within 2 hexes for 2d6 + level. Uses the action." },
        { id: "smite", lv: 2, cd: 3, mode: "adj", name: "Holy Strike", desc: "Strike an adjacent foe with advantage (roll two d20, keep the best). On a hit: +1d6 damage and the foe is stunned for a turn." },
        { id: "hward", fx: "wall", lv: 3, cd: 4, mode: "self", name: "Sanctuary", desc: "+3 Armor for the hero and +1 Armor for adjacent allies until your next turn. Uses the action." },
        { id: "toast", lv: 4, cd: 5, mode: "free", free: 1, name: "Blessing", desc: "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move." },
        { id: "renew", lv: 5, cd: 6, mode: "self", name: "Renewal", desc: "Heal every ally within 3 hexes for 3d6 + level and shake off stuns and pins. Uses the action." },
      ],
    },
    // rules v15: four more classes
    bard: {
      name: "Bard", glyph: "note", tag: "Songs that let allies act again and hit harder",
      stats: "Range 2 songs (magic), d6 damage, -3 HP, +1 sight",
      title: { humans: "Troubadour", elves: "Song-Warden", orcs: "War Skald", undead: "Wailing Minstrel", dwarves: "Skald", lizardfolk: "Reed-Piper", dragonborn: "Flame-Herald", goblins: "Kazoo Maestro" },
      mods: (b) => ({ hp: b.hp - 3, rng: 2, magic: true, dmg: [1, 6, b.dmg[2]], sight: b.sight + 1 }),
      moves: [
        { id: "inspire", lv: 1, cd: 4, mode: "ally", rng: 1, name: "Inspire", desc: "Uses the action. Pick an adjacent ally (not a hero or a building) that has already moved or acted: it can move and act again this turn." },
        { id: "ballad", lv: 2, cd: 4, mode: "free", free: 1, name: "Rallying Ballad", desc: "Free action. The bard and every ally within 2 hexes get +1 to hit and +1 damage until your next turn (counters too)." },
        { id: "march", lv: 3, cd: 4, mode: "free", free: 1, name: "Quickstep March", desc: "Free action. The bard and every piece of yours within 3 hexes that hasn't moved yet gets +1 move this turn." },
        { id: "chord", lv: 4, cd: 3, mode: "tgt", name: "Dissonant Chord", desc: "Strike a foe in range with a jarring chord. On a hit it is Weakened through its next turn: -2 to hit and -1 damage." },
        { id: "finale", lv: 5, cd: 6, mode: "self", name: "Grand Finale", desc: "Uses the action. Every ally within 3 hexes heals 2d6 + level, shakes off stuns and pins, and gets +1 to hit, +1 damage and +1 Armor until your next turn." },
      ],
    },
    rogue: {
      name: "Rogue", glyph: "dagger", tag: "Fast and slippery: backstabs, stealth and stolen gold",
      stats: "Move 5, +1 to hit, crits on 18+, d6 dagger, -5 HP, -1 Armor",
      title: { humans: "Shadow Blade", elves: "Moonshadow", orcs: "Cutthroat", undead: "Grave Stalker", dwarves: "Tunnel Skulker", lizardfolk: "Bog Stalker", dragonborn: "Wyrm Shade", goblins: "Saboteur" },
      mods: (b) => ({ hp: b.hp - 5, ac: b.ac - 1, atk: b.atk + 1, mv: b.mv + 1, crit: 18, rng: 1, magic: undefined, dmg: [1, 6, b.dmg[2] + 1] }),
      moves: [
        { id: "backstab", lv: 1, cd: 2, mode: "adj", name: "Backstab", desc: "Strike an adjacent foe. Against a wounded foe (half HP or less), an isolated one (none of its friends next to it), or from hiding: roll with advantage for +2d6. Otherwise +1d6." },
        { id: "vanish", lv: 2, cd: 4, mode: "free", free: 1, name: "Vanish", desc: "Free action, only with no foe next to the hero. Hidden until the end of your next turn: foes can only see or target the hero from right next to it. Attacking gives it away, but the first strike from hiding gets +2 to hit." },
        { id: "pilfer", lv: 3, cd: 3, mode: "adj", name: "Pilfer", desc: "Strike an adjacent foe. On a hit, steal 10 gold from that player (20 on a critical hit). Wild beasts drop 6." },
        { id: "smoke", lv: 4, cd: 5, mode: "self", name: "Smoke Bomb", desc: "Uses the action. Hidden until the end of your next turn even with foes next to it (nobody can target the hero), and your pieces within 1 hex get +3 Armor against shots and spells until your next turn." },
        { id: "assassinate", lv: 5, cd: 6, mode: "adj", name: "Assassinate", desc: "Strike an adjacent foe with advantage for +4d6. A troop at 40% HP or less dies outright on a hit (not heroes, buildings or trolls). From hiding it's an automatic critical hit." },
      ],
    },
    summoner: {
      name: "Summoner", glyph: "star", tag: "Calls Spirit Wolves and a Stone Golem to fight beside you",
      stats: "Range 2 magic, d8 damage, -6 HP, -1 Armor. Summons cost no supply",
      title: { humans: "Spirit Caller", elves: "Grove Caller", orcs: "Beast Shaman", undead: "Bone Caller", dwarves: "Rune Caller", lizardfolk: "Mire Druid", dragonborn: "Storm Caller", goblins: "Hex Doctor" },
      mods: (b) => ({ hp: b.hp - 6, ac: b.ac - 1, rng: 2, magic: true, dmg: [1, 8, b.dmg[2]] }),
      moves: [
        { id: "callwolf", lv: 1, cd: 3, mode: "hex", rng: 1, name: "Call Spirit Wolf", desc: "Uses the action. Summon a Spirit Wolf (10 HP, move 6, d6+2 bite, stronger with the hero's level) on an open hex next to the hero. It acts from your next turn and fades after 3 turns. Up to 2 wolves." },
        { id: "frailty", lv: 2, cd: 3, mode: "tgt", name: "Hex of Frailty", desc: "A hex for half damage. On a hit the foe is Frail through your next turn: -3 Armor." },
        { id: "soullink", lv: 3, cd: 4, mode: "ally", rng: 3, name: "Soul Link", desc: "Uses the action. Heal an ally within 3 hexes for 2d6 + level; the hero heals half as much. A summon also lasts 2 turns longer." },
        { id: "callgolem", lv: 4, cd: 6, mode: "hex", rng: 1, name: "Call Stone Golem", desc: "Uses the action. Raise a Stone Golem (30 HP, Armor 15, d10+3, parries) next to the hero. It fades after 4 turns. One at a time." },
        { id: "spiritstorm", lv: 5, cd: 5, mode: "tgt", name: "Spirit Storm", desc: "Spirits strike a foe in range and up to 3 more foes next to it (at -1). Your summons within 3 hexes get +1 to hit and +1 damage until your next turn." },
      ],
    },
    artificer: {
      name: "Artificer", glyph: "gear", tag: "Turrets, snare traps and bombs; mends buildings",
      stats: "Range 2 crossbow, d8 damage, -3 HP",
      title: { humans: "Tinkerer", elves: "Glade Wright", orcs: "Rig-Smith", undead: "Flesh-Wright", dwarves: "Runeforger", lizardfolk: "Venom Tinker", dragonborn: "Scale Wright", goblins: "Gadgeteer" },
      mods: (b) => ({ hp: b.hp - 3, rng: 2, magic: undefined, dmg: [1, 8, b.dmg[2] - 1] }),
      moves: [
        { id: "turret", lv: 1, cd: 4, mode: "hex", rng: 2, name: "Clockwork Turret", desc: "Uses the action. Set a Clockwork Turret (14 HP, Armor 13) on an open hex within 2 (not on a mine, farm or ruin). At the end of your turn it shoots the weakest foe within 2. Lasts 4 turns; a new one replaces the old." },
        { id: "repair", lv: 2, cd: 3, mode: "ally", rng: 2, name: "Field Repair", desc: "Uses the action. Mend one of your buildings, towers or turrets within 2 for 6 + level (a turret also lasts 1 turn longer), or patch up a troop for 3." },
        { id: "trap", lv: 3, cd: 4, mode: "hex", rng: 2, name: "Snare Trap", desc: "Uses the action. Hide a Snare Trap on an open hex within 2. Foes can't see it: the first foe to walk onto it stops there, takes 1d6+2 and can't move next turn. Flyers glide over. Up to 2 traps." },
        { id: "bomb", lv: 4, cd: 4, mode: "tgt", name: "Alchemist's Bomb", desc: "Lob a bomb at a foe in range: 2d6 + level that ignores 2 Armor, and every foe next to it is splashed for half." },
        { id: "overdrive", lv: 5, cd: 6, mode: "free", free: 1, name: "Overdrive", desc: "Free action. Every turret and defense tower of yours within 4 hexes fires a shot right now (+2 to hit, +2 damage), and your pieces within 2 hexes get +2 to hit until your next turn." },
      ],
    },
  };
  const CKEY = "onyx-class", CKEY_AI = "onyx-class-ai";
  const myCls = () => { try { const v = localStorage.getItem(CKEY); return HCL[v] ? v : "warrior"; } catch (e) { return "warrior"; } };
  const aiClsPref = () => { try { const v = localStorage.getItem(CKEY_AI); return HCL[v] ? v : "random"; } catch (e) { return "random"; } };
  const randCls = () => HCLS[Math.floor(Math.random() * HCLS.length)];
  const aiCls = () => { const v = aiClsPref(); return v === "random" ? randCls() : v; };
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
  const LVTYPES = ["bouncer", "duelist", "marksman", "shield", "bow", "mage", "rider", "cook", "forager", "sellsword", "axeman", "ranger", "slinger", "brute", "siege", "flyer"];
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
    brute: [
      { id: "smash", fx: "trample", lv: 2, cd: 3, mode: "self", names: { p: "Sweeping Blow", e: "Flail of Hooks" }, desc: "Swing at every foe next to it (up to 3), each with its own roll and +2 damage." },
      { id: "crush", fx: "bash", lv: 4, cd: 3, mode: "adj", names: { p: "Crushing Blow", e: "Gut Slam" }, desc: "Slam an adjacent foe with advantage (roll two d20, keep the best). On a hit the foe is stunned for a turn." },
    ],
    siege: [
      { id: "bombard", fx: "fire", lv: 2, cd: 3, mode: "tgt", names: { p: "Firepot", e: "Plague Load" }, desc: "Lob a load at a target in range. Foes next to it are splashed for half damage with their own rolls." },
    ],
    flyer: [
      { id: "dive", fx: "lunge", lv: 2, cd: 3, mode: "adj", names: { p: "Diving Strike", e: "Stone Drop" }, desc: "Dive on an adjacent foe with advantage (roll two d20, keep the best)." },
      { id: "soar", fx: "spur", lv: 4, cd: 3, mode: "free", names: { p: "Tailwind", e: "Night Wings" }, desc: "Free action. +2 move this turn if it hasn't moved yet." },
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
      "mf..mg....f..m.",
      "x..m...T.gm..mx",
      "xx.f.......f.xx",
    ] },
    { id: "maze", name: "The Thornwood Maze", tag: "Forest maze · 13 × 19", diff: "adventurer", par: 20, goal: "notavern", gold: 110,
      intro: "The Tavern is three days behind you. The Barrow Spire hides deep in the Thornwood, and there is nobody left to send.",
      obj: "Topple the Barrow Spire with the band you brought. Neither side can train or build—hire sellswords at the inn. If the Warden falls, it's over.",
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
    apprentice: { name: "Apprentice", inc: 0.8, wave: 6, waveTurn: 16, supMax: 10, supMax12: 12, forge: 9, hall: 12, start: 50 },
    adventurer: { name: "Adventurer", inc: 1.0, wave: 5, waveTurn: 13, supMax: 14, supMax12: 18, forge: 7, hall: 9, start: 60 },
    legend: { name: "Legend", inc: 1.3, wave: 4, waveTurn: 10, supMax: 20, supMax12: 26, forge: 5, hall: 7, start: 80 },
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
  // flatC: a hex centre at meadow level; center: the top of that hex's terrain block (raised hills, sunken water)
  // 5.0: the WebGL board (js/r3d.js) takes over drawing when Graphics is 3D; it only reads state and calls the same handlers
  const R3 = () => (window.OnyxR3D && window.OnyxR3D.active() ? window.OnyxR3D : null);
  function flatC(c, r) { return { x: MG + SQ3 * R * (c + 0.5 * (r & 1)) + (SQ3 * R) / 2, y: MG + TOPZ + (R + 1.5 * R * r) * KZ }; }
  function elevOf(c, r) { if (!T3 || !G || !G.map) return 0; const t = c >= 0 && r >= 0 && c < COLS && r < ROWS ? G.map[r * COLS + c] : null; return t ? T3.EL[t.t] || 0 : 0; }
  function center(c, r) { const p = flatC(c, r); p.y -= elevOf(c, r); return p; }
  function toCube(c, r) { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; }
  function hexDist(a, b) { const A = toCube(a.c, a.r), B = toCube(b.c, b.r); return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])); }
  const NB = [[[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]], [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]];
  function nbrs(c, r) { return NB[r & 1].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS); }
  function pick(wx, wy) {
    if (T3) return pick3(wx, wy);
    const px = wx - MG - (SQ3 * R) / 2, py = wy - MG - R;
    const q = ((SQ3 / 3) * px - (1 / 3) * py) / R, rr = ((2 / 3) * py) / R;
    let x = q, z = rr, y = -x - z, rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
    const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    const r = rz, c = rx + (r - (r & 1)) / 2;
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    return { c, r };
  }
  // picking on the tilted, stepped board: test block tops and their cliff faces front to back, the way they are painted
  function pickBlock(wx, wy) {
    for (let r = ROWS - 1; r >= 0; r--) for (let c = COLS - 1; c >= 0; c--) {
      const f = flatC(c, r), e = Math.max(0, elevOf(c, r));
      if (T3.inHex(wx, wy, f.x, f.y - e, R) || T3.inWall(wx, wy, f.x, f.y - e, R, SLABZ + e)) return { c, r };
    }
    return null;
  }
  function pick3(wx, wy) {
    const h = pickBlock(wx, wy);
    // a tap on a miniature standing up in front of another hex picks the miniature's hex, unless the tap is well inside that other hex
    if (G && G.units) {
      const p = h ? center(h.c, h.r) : null, o = h ? unitAt(h.c, h.r) : null;
      if (!h || (!(o && unitSeen(o)) && !T3.inHex(wx, wy, p.x, p.y, R * 0.62))) {
        let best = null;
        for (const u of G.units) {
          if (h && u.r <= h.r) continue;
          if (!unitSeen(u)) continue;
          const q = center(u.c, u.r), fr = figR(u), top = q.y - (u.tw ? 38 : 0) - fr * 2.1;
          if (Math.abs(wx - q.x) < fr * 0.8 && wy > top && wy < q.y + fr * 0.4 && (!best || u.r > best.r)) best = u;
        }
        if (best) return { c: best.c, r: best.r };
      }
    }
    return h;
  }
  function rowStr(r) {
    const H = G && G.epic ? (isTeams() ? EPICH4 : EPICH)
      : G && G.grand ? (isTeams() ? GRANDH4 : GRANDH)
      : G && G.sk ? (COLS === 15 ? SKH4 : SKH)
      : G && G.rv >= 2 ? (COLS === 17 ? HALF42 : HALF2)
      : (COLS === 15 ? HALF4 : HALF);
    const n = H.length * 2 - 1, mid = H.length - 1;
    return r >= mid ? H[n - 1 - r] : H[r].split("").reverse().join("").replace(/T/g, "S");
  }

  // ---------------- state ----------------
  let G = null, sel = null, mode = null, reachInfo = null, idSeq = 1;
  let spawnMode = null; // 7.3: { kind: "train"|"btrain"|"momba"|"merc"|"hire"|"hero", type, at, elem, k, inn, spots, label, hero }
  let heroBackPend = null; // 7.3: a Hero that just stepped back out of the Tavern and may be moved to another open hex within 2
  let pace = "normal", actor = null, netStop = null, netSeq = 0, recEvents = [];
  try { if (localStorage.getItem("onyx-pace") === "fast") pace = "fast"; } catch (e) {}
  const me = () => (G && G.localSide) || "p";
  const team = (s) => (G && G.ffa && (s === "p" || s === "q" || s === "e" || s === "f") ? s : G && G.teams && (s === "p" || s === "q" || s === "e" || s === "f") && (G.teams[s] === "p" || G.teams[s] === "e") ? G.teams[s] : G && G.m31 && G.solo && (s === "p" || s === "q" || s === "e" || s === "f") ? (s === G.solo ? "e" : "p") : s === "p" || s === "q" ? "p" : s === "e" || s === "f" ? "e" : s);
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
  const heroName = (s) => { if (G && G.lc && (s === "p" || s === "q")) return lcHeroName(s); const f = facOf(s); if (f) return FAC[f].hero[s] || FAC[f].hero[team(s)]; return UT.hero.names[s] || UT.hero.names[team(s)]; };
  const nameFor = (b, s) => {
    if (G && G.lc && b.key === "heart") return "O'Neill's Tavern";
    const f = s && s !== "n" ? facOf(s) : null;
    if (f && b.key && FAC[f].names[b.key] && !(b.key === "heart" && (G && G.ffa ? s === me() : team(s) === "p"))) return FAC[f].names[b.key];
    return b.names[s] || b.names[team(s)] || b.names.p || b.names.n;
  };
  const homeHeart = () => heart(me()) || G.units.find((u) => u.type === "heart" && isFriend(u)) || (G.P[me()] && G.P[me()].hero && G.units.includes(G.P[me()].hero) ? G.P[me()].hero : null) || G.units.find((u) => u.side === me()) || G.units[0];
  const isMine = (u) => !!(u && u.side === me());
  const isOnline = () => !!(G && (G.mode === "online" || (G.local4 && G.mode === "local4")));
  const isNetRoom = () => !!(G && G.mode === "online");
  const tileAt = (c, r) => (G && c >= 0 && r >= 0 && c < COLS && r < ROWS ? G.map[key(c, r)] : null);
  // the piece on a hex; an archer inside a watchtower sits on top of it
  const unitAt = (c, r) => { let f = null; for (const u of G.units) if (u.c === c && u.r === r) { if (u.tw) return u; if (!f) f = u; } return f; };
  const heart = (side) => G.units.find((u) => u.type === "heart" && u.side === side) || (G.lc && side === "q" ? G.units.find((u) => u.type === "heart" && u.side === "p") : undefined);
  // 7.2.2: in Last Call co-op both survivors share O'Neill's Tavern (it belongs to side "p"), so Player 2 can use it on their turn too
  const isSharedTavern = (u) => !!(G && G.lc && u && u.type === "heart" && u.side === "p" && (me() === "p" || me() === "q"));
  const canUseHeart = (u) => isMine(u) || isSharedTavern(u);
  // 7.2.2: a Workshop built by either co-op survivor unlocks Workshop recruits for both (each still pays from their own stash)
  const lcCoopForge = (side) => !!(G && G.lc && G.lc.mode && G.lc.mode !== "solo" && (side === "p" || side === "q") && G.units.some((x) => x.type === "smithy" && (x.side === "p" || x.side === "q")));
  const hasForge = (side) => !!(G.P[side] && G.P[side].forge) || lcCoopForge(side);
  const isBld = (u) => !!UT[u.type].bld;
  const rv2 = () => !!(G && G.rv >= 2);
  const rv3 = () => !!(G && G.rv >= 3);
  const rv4 = () => !!(G && G.rv >= 4);
  const rv5 = () => !!(G && G.rv >= 5);
  const rv6 = () => !!(G && G.rv >= 6);
  const rv7 = () => !!(G && G.rv >= 7 && G.wx && G.wxo && (G.wxo.dn || G.wxo.w));
  const rv8 = () => !!(G && G.rv >= 8);
  const rv9 = () => !!(G && G.rv >= 9);
  const rv10 = () => !!(G && G.rv >= 10);
  const rv11 = () => !!(G && G.rv >= 11);
  const rv12 = () => !!(G && G.rv >= 12);
  const rv14 = () => !!(G && G.rv >= 14); // rules v14: Lizardfolk, Dragonborn and Goblins, with the Venom Totem, Storm Obelisk and Spark Coil
  const rv15 = () => !!(G && G.rv >= 15); // rules v15: Bard, Rogue, Summoner and Artificer hero classes
  const rv13 = () => !!(G && G.rv >= 13); // rules v13: the Dwarves (Ironhearth Clan) and the Forge Bastion
  // ---------------- tavern upgrades (rules v8) ----------------
  const TUP = {
    kitchen: { cost: [45, 0], desc: "+2 provisions a turn, and troops beside your heart heal 2 more (6 a turn)." },
    brewery: { cost: [60, 6], desc: "+3 gold a turn." },
    stage: { cost: [55, 8], desc: "Your troops within 2 hexes of your heart get +1 to hit." },
    oven: { cost: [70, 10], req: "kitchen", desc: "Your heart gets +15 HP and mends 3 HP a turn. Needs the Kitchen." },
  };
  const TUPK = ["kitchen", "brewery", "stage", "oven"];
  const TUPN = {
    humans: { kitchen: "Kitchen", brewery: "Brewery", stage: "Bard's Stage", oven: "Hearth Oven" },
    elves: { kitchen: "Glade Kitchen", brewery: "Dewmead Still", stage: "Singing Circle", oven: "Ember Hearth" },
    orcs: { kitchen: "Grub Pit", brewery: "Grog Vats", stage: "War Drum Stage", oven: "Bone Oven" },
    undead: { kitchen: "Crypt Kitchen", brewery: "Grave Cellar", stage: "Dirge Stage", oven: "Pyre Oven" },
    dwarves: { kitchen: "Hall Kitchen", brewery: "Stout Brewery", stage: "Hall of Song", oven: "Forge Oven" },
    lizardfolk: { kitchen: "Hollow Kitchen", brewery: "Swamp Still", stage: "Croaking Circle", oven: "Peat Oven" },
    dragonborn: { kitchen: "Aerie Kitchen", brewery: "Ember Brewery", stage: "Hall of Thunder", oven: "Dragonfire Oven" },
    goblins: { kitchen: "Scrap Kitchen", brewery: "Fizz Works", stage: "Racket Stage", oven: "Junk Oven" },
  };
  const tupName = (side, k) => (TUPN[facOf(side)] || TUPN.humans)[k];
  const hasUp = (side, k) => !!(rv8() && G.P[side] && G.P[side].up && G.P[side].up[k]);
  function tupOk(side, k) { const P = G.P[side], T = TUP[k]; return rv8() && P && !(P.up && P.up[k]) && (!T.req || hasUp(side, T.req)) && canAfford(side, T.cost); }
  function tavernUp(side, k) {
    if (!tupOk(side, k)) return false;
    const P = G.P[side], T = TUP[k];
    P.gold -= T.cost[0]; P.prov -= T.cost[1]; gOut(side, T.cost[0]); P.up = Object.assign({}, P.up || {}, { [k]: 1 });
    const h = heart(side);
    if (k === "oven" && h) { h.mhp += 15; h.hp += 15; }
    rec({ type: "tup", side, k });
    if (h && unitSeen(h)) ring(h.c, h.r, "#f0d48e");
    if (isFriend({ side })) { Snd.play("build"); log(`<b>${tupName(side, k)}</b> opens in the tavern. ${T.desc}`, "good"); }
    return true;
  }
  const tavernName = (side) => G && G.lc ? "O'Neill's Tavern" : (!facOf(side) || facOf(side) === "humans" || !FAC[facOf(side)]) ? "O'Neills Tavern" : FAC[facOf(side)].names.heart;
  // ---------------- day/night + weather (rules v7) ----------------
  // Conditions change every 3 turns: two blocks of day, then one of night; weather per block is clear, rain or fog
  // (the first block is always a clear day). Seeded from G.wx, so every client and replay agrees.
  const WXK = "onyx-wx-opts";
  function wxOpts() { try { const o = JSON.parse(localStorage.getItem(WXK)) || {}; return { dn: o.dn !== false, w: o.w !== false }; } catch (e) { return { dn: true, w: true }; } }
  function wxSetOpts(o) { try { localStorage.setItem(WXK, JSON.stringify(Object.assign(wxOpts(), o))); } catch (e) {} }
  const wxSeed = () => ((Math.random() * 4294967296) >>> 0) | 1;
  const WXN = { clear: "Clear", rain: "Rain", fog: "Fog" };

  // ---------------- 7.5: Hero Level-Up Skill Choices (8 emerald-and-gold perks) ----------------
  const HERO_PERKS = {
    cleave:    { id: "cleave",    icon: "⚔", name: "Cleave Strike",    desc: "Melee hits splash 2 emerald damage to 1 adjacent enemy." },
    rally:     { id: "rally",     icon: "⚑", name: "Rallying Cry",     desc: "Adjacent friendly units deal +1 DMG while standing beside your Hero." },
    arcane:    { id: "arcane",    icon: "✦", name: "Arcane Surge",     desc: "Hero +2 ATK and +1 Spell/Ranged damage with an emerald rune glow." },
    stonewall: { id: "stonewall", icon: "⛨", name: "Stonewall Guard",  desc: "Hero +2 AC and +4 Max HP immediately (heals +4 HP)." },
    forager:   { id: "forager",   icon: "◈", name: "Forager's Favor",  desc: "Earn +8 bonus Gold each time your Hero defeats a foe or claims a relic." },
    swiftstep: { id: "swiftstep", icon: "»", name: "Swiftstep Stride", desc: "Hero +1 Movement and ignores rough terrain slow." },
    vanguard:  { id: "vanguard",  icon: "❖", name: "Vanguard Shield",  desc: "First hit your Hero takes each turn deals 2 less damage." },
    lucky:     { id: "lucky",     icon: "★", name: "Gilded Luck",      desc: "Hero crits on natural 19–20 and heals +2 HP on crit." },
  };
  const HERO_PERK_LIST = Object.keys(HERO_PERKS);
  const hasPerk = (u, id) => !!(u && Array.isArray(u.perks) && u.perks.includes(id));
  let perkQueue = [];
  function perkChoicesFor(h) {
    const owned = new Set(Array.isArray(h && h.perks) ? h.perks : []);
    const avail = HERO_PERK_LIST.filter((id) => !owned.has(id));
    for (let i = avail.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = avail[i]; avail[i] = avail[j]; avail[j] = tmp;
    }
    return avail.slice(0, 2);
  }
  function applyHeroPerk(h, id, silent) {
    if (!h || !HERO_PERKS[id]) return false;
    if (!Array.isArray(h.perks)) h.perks = [];
    if (h.perks.includes(id)) return false;
    h.perks.push(id);
    if (id === "stonewall") { h.mhp += 4; h.hp = Math.min(h.mhp, h.hp + 4); }
    const P = HERO_PERKS[id];
    if (!silent) {
      Snd.play("level");
      if (G && G.units && G.units.includes(h)) {
        ring(h.c, h.r, "#34d399");
        if (J && J.ring) { const Q = center(h.c, h.r); J.ring(Q.x, Q.y, "#f3cf68", 38, { double: true }); }
        floatText(h.c, h.r, P.name, "#f3cf68", true);
      }
      log(`<b>${heroName(h.side)}</b> chooses perk <b>${P.icon} ${P.name}</b> — ${P.desc}`, "good");
    }
    updateUI();
    renderPanel();
    return true;
  }
  function openNextPerkModal() {
    const m = $("#perk-modal"), grid = $("#perk-grid");
    if (!m || !grid) { perkQueue = []; return; }
    if (!m.hidden) return;
    while (perkQueue.length) {
      const item = perkQueue.shift();
      const h = item && item.h;
      if (!h || !G || !G.units.includes(h)) continue;
      const picks = perkChoicesFor(h);
      if (!picks.length) continue;
      const ttl = $("#perk-title"), sub = $("#perk-sub");
      if (ttl) ttl.textContent = `${heroName(h.side)} · Level ${h.lv}`;
      if (sub) sub.textContent = "Choose 1 of 2 tactical perks for your Hero:";
      grid.innerHTML = picks.map((id) => {
        const P = HERO_PERKS[id];
        return `<button type="button" class="perk-opt" data-perk="${id}"><span class="perk-ic" aria-hidden="true">${P.icon}</span><b>${P.name}</b><span>${P.desc}</span></button>`;
      }).join("");
      m._perkHero = h;
      m.hidden = false;
      return;
    }
  }
  function queueHeroPerk(side, h) {
    if (!h) return;
    const picks = perkChoicesFor(h);
    if (!picks.length) return;
    const local = side === me() && !isBot(side) && !autoplayP && !window.__onyxAutoPerk;
    if (local) {
      perkQueue.push({ side, h });
      openNextPerkModal();
    } else {
      applyHeroPerk(h, picks[0], true);
    }
  }
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("#perk-grid .perk-opt");
    if (!btn) return;
    const m = $("#perk-modal");
    const h = m && m._perkHero;
    const id = btn.dataset.perk;
    if (m) { m.hidden = true; m._perkHero = null; }
    if (h && id) applyHeroPerk(h, id, false);
    if (perkQueue.length) openNextPerkModal();
  });

  // ---------------- 7.5: Dynamic Battlefield Weather ----------------
  const BF_WEATHER = {
    clear:   { id: "clear",   icon: "☀", short: "Clear",   name: "Clear Skies",    rule: "Standard balanced battlefield conditions." },
    mist:    { id: "mist",    icon: "🌫", short: "Mist",    name: "Tavern Mist",    rule: "Ranged attacks beyond range 2 take -1 ATK; units in Forest or Ruins gain +1 AC." },
    storm:   { id: "storm",   icon: "⚡", short: "Storm",   name: "Emerald Storm",  rule: "Mages & Casters gain +1 ATK and +1 DMG; Cavalry & Flyers lose 1 Move on open ground (min 2)." },
    moonlit: { id: "moonlit", icon: "🌙", short: "Moonlit", name: "Moonlit Siege",  rule: "Melee flanking (2+ allies beside target) deals +2 DMG; Heroes regenerate +1 HP at turn start." },
  };
  const BF_WEATHER_KEYS = ["clear", "mist", "storm", "moonlit"];
  const BFWX_KEY = "onyx-bf-weather";
  function bfWeatherPref() {
    try {
      const v = localStorage.getItem(BFWX_KEY);
      return v === "dynamic" || BF_WEATHER[v] ? v : "dynamic";
    } catch (e) { return "dynamic"; }
  }
  function setBfWeatherPref(v) {
    const val = v === "dynamic" || BF_WEATHER[v] ? v : "dynamic";
    try { localStorage.setItem(BFWX_KEY, val); } catch (e) {}
    renderBfWeatherPicks();
  }
  function renderBfWeatherPicks() {
    const cur = bfWeatherPref();
    document.querySelectorAll(".bfwxpick .bfwx-btn").forEach((b) => {
      const id = (b.dataset.go || "").slice(5);
      const on = id === cur;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function bfWeather() {
    return G && G.weather && BF_WEATHER[G.weather] ? G.weather : "clear";
  }
  function initBfWeather(pref) {
    if (!G) return;
    const mode = pref === "dynamic" || BF_WEATHER[pref] ? pref : bfWeatherPref();
    G.weatherMode = mode;
    G.weather = mode === "dynamic" ? "clear" : mode;
  }
  function setBattlefieldWeather(w, announce) {
    if (!G || !BF_WEATHER[w]) return;
    G.weather = w;
    const W = BF_WEATHER[w];
    if (announce) {
      log(`<b>${W.icon} ${W.name}:</b> ${W.rule}`, "sys");
      banner(`${W.icon} ${W.name}`, W.rule, 1600);
    }
    bfWeatherHud();
  }
  function rotateBattlefieldWeather() {
    if (!G || G.weatherMode !== "dynamic") return;
    const cur = bfWeather();
    const idx = BF_WEATHER_KEYS.indexOf(cur);
    const next = BF_WEATHER_KEYS[(idx + 1 + (Math.floor((G.turn || 1) / 4) % 2)) % BF_WEATHER_KEYS.length];
    const picked = next === cur ? BF_WEATHER_KEYS[(idx + 1) % BF_WEATHER_KEYS.length] : next;
    setBattlefieldWeather(picked, true);
  }
  function bfWeatherHud() {
    const b = $("#hud-weather");
    if (!b || !G) return;
    const w = bfWeather(), W = BF_WEATHER[w];
    b.dataset.bfw = w;
    b.textContent = `${W.icon} ${W.short}`;
    b.title = `${W.name}: ${W.rule}${G.weatherMode === "dynamic" ? " (Dynamic: shifts every 4 turns)" : ""}`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest("#hud-weather");
    if (!b || !G) return;
    const W = BF_WEATHER[bfWeather()];
    const dyn = G.weatherMode === "dynamic" ? " · Shifts every 4 turns" : "";
    banner(`${W.icon} ${W.name}`, W.rule + dyn, 2000);
  });
  // Pre-allocated zero-shadowBlur weather particle pools
  const WX_MIST = Array.from({ length: 10 }, (_, i) => ({ x: (i * 0.13) % 1, y: 0.1 + ((i * 0.19) % 0.8), rx: 0.14 + (i % 3) * 0.05, ry: 0.05 + (i % 2) * 0.025, sp: 0.008 + (i % 4) * 0.003 }));
  const WX_RAIN = Array.from({ length: 38 }, (_, i) => ({ x: (i * 0.073) % 1, y: (i * 0.117) % 1, len: 12 + (i % 4) * 5, sp: 0.42 + (i % 5) * 0.09, gold: i % 5 === 0 }));
  const WX_MOON = Array.from({ length: 22 }, (_, i) => ({ x: (i * 0.091) % 1, y: (i * 0.137) % 1, r: 1.4 + (i % 3) * 0.9, sp: 0.018 + (i % 4) * 0.007, ph: i * 0.7, gold: i % 4 === 0 }));
  function drawWeather(ctx, W, H, t) {
    const w = bfWeather();
    if (w === "clear" || !W || !H) return;
    const sec = (t || 0) * 0.001;
    ctx.save();
    ctx.setTransform(view.dpr || 1, 0, 0, view.dpr || 1, 0, 0);
    if (w === "mist") {
      ctx.fillStyle = "rgba(16, 52, 40, 0.08)";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < WX_MIST.length; i++) {
        const p = WX_MIST[i];
        const px = ((p.x + sec * p.sp) % 1.25 - 0.125) * W;
        const py = p.y * H + Math.sin(sec * 0.5 + i) * 10;
        ctx.fillStyle = i % 2 ? "rgba(110, 231, 183, 0.075)" : "rgba(167, 243, 208, 0.06)";
        ctx.beginPath();
        ctx.ellipse(px, py, p.rx * W, p.ry * H, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (w === "storm") {
      ctx.lineWidth = 1.3;
      for (let i = 0; i < WX_RAIN.length; i++) {
        const p = WX_RAIN[i];
        const py = ((p.y + sec * p.sp) % 1) * (H + 30) - 15;
        const px = ((p.x - sec * p.sp * 0.28 + 10) % 1) * (W + 40) - 20;
        ctx.strokeStyle = p.gold ? "rgba(243, 207, 104, 0.28)" : "rgba(110, 231, 183, 0.34)";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - p.len * 0.32, py + p.len);
        ctx.stroke();
      }
      const cyc = sec % 7.5;
      if (cyc < 0.18) {
        const fa = Math.sin((cyc / 0.18) * Math.PI) * 0.11;
        ctx.fillStyle = `rgba(167, 243, 208, ${fa.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    } else if (w === "moonlit") {
      ctx.fillStyle = "rgba(8, 28, 26, 0.11)";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < WX_MOON.length; i++) {
        const p = WX_MOON[i];
        const py = ((p.y - sec * p.sp + 10) % 1) * H;
        const px = (p.x * W) + Math.sin(sec * 0.9 + p.ph) * 14;
        const a = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin(sec * 1.7 + p.ph));
        ctx.fillStyle = p.gold ? `rgba(243, 207, 104, ${a.toFixed(3)})` : `rgba(186, 245, 224, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function wxHash(a, b) { let h = (a ^ Math.imul(b + 0x9e37, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return (h ^ (h >>> 15)) >>> 0; }
  function wxAt(turn) {
    if (G && G.lc) return lcWx(turn);
    if (!rv7()) return { night: false, w: "clear" };
    const t = Math.max(1, turn | 0), blk = Math.floor((t - 1) / 3); let night = !!G.wxo.dn && blk % 3 === 2; if (G && G.custom && G.custom.lighting === "day") night = false; else if (G && G.custom && G.custom.lighting === "night") night = true;
    if (!G.wxo.w || blk === 0) return { night, w: "clear" };
    const x = wxHash(G.wx >>> 0, blk) % 100;
    return { night, w: x < 55 ? "clear" : x < 80 ? "rain" : "fog" };
  }
  const wxNow = () => wxAt(G ? G.turn : 1);
  const wxSame = (a, b) => a.night === b.night && a.w === b.w;
  function wxSight(u, s) {
    const W = wxNow(), f = facOf(u.side); let d = 0;
    if (W.night) d += f === "elves" ? 1 : G.lc && (lcSurv(u) ? G.lc.lights : true) ? 0 : -1;
    if (W.w === "fog") d -= 1;
    return d ? Math.max(2, s + d) : s;
  }
  function wxLabel(W) { if (G && G.lc) return lcWxLabel(W); return (W.night ? "Night" : "Day") + " · " + WXN[W.w]; }
  // what each faction gets in a condition (the same text drives the tooltip)
  function wxMods(W) {
    const m = { humans: [], elves: [], orcs: [], undead: [], dwarves: [], lizardfolk: [], dragonborn: [], goblins: [] };
    if (W.night) { m.elves.push("+1 sight"); m.humans.push("−1 sight"); m.orcs.push("−1 sight", "+1 to hit in melee"); m.undead.push("−1 sight", "+1 damage"); for (const f of ["dwarves", "lizardfolk", "dragonborn", "goblins"]) m[f].push("−1 sight"); }
    else if (W.w === "clear") { m.humans.push("+1 Armor against arrows and spells"); m.undead.push("−1 to hit"); }
    if (W.w === "rain") { m.elves.push("archers and casters +1 to hit"); for (const f of ["humans", "orcs", "undead", "dwarves", "dragonborn", "goblins"]) m[f].push("archers and casters −1 to hit"); m.lizardfolk.push("rain doesn't bother their archers and casters"); m.orcs.push("−1 move starting on open ground"); }
    if (W.w === "fog") { for (const f in m) m[f].push("−1 sight"); m.orcs.push("+2 to hit from out of sight (ambush)"); m.undead.push("only spotted within 2 hexes"); }
    return m;
  }
  function wxNext() { const W0 = wxNow(); for (let t = G.turn + 1; t <= G.turn + 9; t++) { const W = wxAt(t); if (!wxSame(W, W0)) return { t, W }; } return null; }
  // fog hides Undead pieces from anyone more than 2 hexes away
  function spotOk(u, tm) {
    if (u.hid && hidFrom(u, tm)) return false;
    if (!rv7() || facOf(u.side) !== "undead" || isBld(u) || wxNow().w !== "fog") return true;
    return G.units.some((o) => o.side !== "n" && !isCamp(o) && team(o.side) === tm && hexDist(o, u) <= 2);
  }
  // rules v15: a hidden rogue. Vanish (hid 1) is found by a foe standing right next to it; Smoke (hid 2) can't be seen at all.
  function hidFrom(d, tm) {
    if (!d || !d.hid || !rv15() || team(d.side) === tm) return false;
    if (d.hid >= 2) return true;
    return !G.units.some((o) => o.side !== "n" && !isCamp(o) && !isBld(o) && team(o.side) === tm && hexDist(o, d) === 1);
  }
  // an orc attacker that none of the defender's pieces can see
  function unseenBy(a, d) { const tm = team(d.side); return !G.units.some((o) => o.side !== "n" && !isCamp(o) && team(o.side) === tm && hexDist(o, a) <= st(o).sight); }
  const facOf = (s) => (G && G.rv >= 5 && G.fac && FAC[G.fac[s]] ? G.fac[s] : null);
  // rules v14: water, marsh and fords are home to the Lizardfolk
  const WET = { w: 1, m: 1, d: 1 };
  function wetNear(u) { const t = tileAt(u.c, u.r); if (t && WET[t.t]) return true; return nbrs(u.c, u.r).some(([c, r]) => { const n = tileAt(c, r); return !!(n && WET[n.t]); }); }
  const clsOf = (s) => (G && G.rv >= 5 && G.hcls && HCL[G.hcls[s]] ? G.hcls[s] : null);
  const UBC = {};
  // rules v6 (fog-fair AI) tuning on top of the faction mods. Older tables keep the v5 numbers.
  const FAC6 = {
    orcs: { rider: { cost: [80, 14] } },
    elves: { bow: { sight: 4, desc: "Range 4, +6 to hit, sight 4. The finest bows on the table." } },
    undead: { shield: { hp: 14, cost: [20, 0], desc: "Cheap and hungry. 14 HP and Armor 13. Costs no provisions." }, bow: { cost: [24, 0] }, rider: { sight: 5 }, hero: { hp: 26 } },
  };
  const FAC7 = { humans: { shield: { ac: 14, desc: "Sturdy line-holders. 20 HP and Armor 14, +1 more beside an ally." } } };
  // rules v8 balance (s5k/s5t round robins, weather on): Elf sentinel 17 HP, Undead skeleton warrior 15 HP; Warrior +2 HP, Ranger/Mage -1 HP
  const FAC8 = {
    elves: { shield: { hp: 17, desc: "A spear-carrying sentinel. Armor 15 and quick to strike, 17 HP." } },
    undead: { shield: { hp: 15, desc: "Cheap and hungry. 15 HP and Armor 13. Costs no provisions." } },
  };
  const CLS8 = { warrior: { hp: 2, stats: "+8 HP, +1 Armor, melee" }, ranger: { hp: -1, stats: "Range 3, +1 to hit, crits on 18+, -5 HP" }, mage: { hp: -1, stats: "2d6 magic at range 2, -7 HP, -1 Armor" } };
  const clsStats = (c, fac) => {
    const f = fac || myFac();
    if (c === "ranger" && (!G || G.rv >= 10) && f === "elves") return "Range 4, +1 to hit, crits on 18+, -5 HP";
    return G && G.rv >= 8 && CLS8[c] ? CLS8[c].stats : HCL[c].stats;
  };
  const clsTag = (c, fac) => {
    const f = fac || myFac();
    if (c === "ranger" && (!G || G.rv >= 10) && f === "elves") return "Shoots from range 4 and crits on 18-20";
    return HCL[c].tag;
  };
  const V6 = { orcGold: 1, humBld: 1.1, humHeart: 0 };
  const RTXT6 = {
    humans: { perkDesc: "A troop standing next to an ally gets +1 Armor. Buildings are sturdier (+10% HP) and priests heal 2 more." },
    orcs: { weak: "Expensive troops, poor ranged, 1 less gold a turn" },
  };
  const RTXT7 = {
    humans: { perkDesc: "A troop standing next to an ally gets +1 Armor, and priests heal 2 more." },
    orcs: { weak: "Expensive troops and poor ranged" },
  };
  const ftxt = (f, k) => ((!G || G.rv >= 9) && RTXT9[f] && RTXT9[f][k]) || ((!G || G.rv >= 7) && RTXT7[f] && RTXT7[f][k]) || ((!G || rv6()) && RTXT6[f] && RTXT6[f][k]) || FAC[f][k];
  const RTXT9 = { orcs: { weak: "Axe-throwers are short-ranged" } };
  // rules v9: Orcs were 31% with weather on (s5c). Sturdier, slightly cheaper closers (s8a 256: 60% with +1 gold; gold bump dropped).
  const FAC9 = {
    orcs: {
      shield: { hp: 22, ac: 14, cost: [36, 5], desc: "A grunt with a big axe. 22 HP and Armor 14, a d8 swing." },
      bow: { atk: 4, desc: "Range 2 and +4 to hit. Throwing axes; orcs would rather be close." },
      rider: { hp: 26, cost: [75, 12], desc: "Cavalry. A huge warg and its rider: 26 HP, move 5, a d10 bite and +3 damage on a charge. Needs the Great Hall." },
    },
  };
  // a side's version of a unit type: the base stats with its faction's mods on top, and the hero class on top of that
  function ub(side, type) {
    const b = UT[type], f = facOf(side), c = type === "hero" ? clsOf(side) : null, f6 = f && rv6() && FAC6[f] ? FAC6[f][type] : null, f7 = f && G && G.rv >= 7 && FAC7[f] ? FAC7[f][type] : null, f8 = f && G && G.rv >= 8 && FAC8[f] ? FAC8[f][type] : null, f9 = f && G && G.rv >= 9 && FAC9[f] ? FAC9[f][type] : null;
    const elfR = !!(c === "ranger" && rv10() && f === "elves");
    if (!b || (!c && !f6 && !f7 && !f8 && !f9 && !elfR && (!f || !FAC[f].mods[type]))) return b;
    const k = (f || "-") + ":" + (c || "-") + ":" + type + (f6 ? ":6" : "") + (f7 ? ":7" : "") + (f8 ? ":f8" : "") + (f9 ? ":9" : "") + (c && rv8() ? ":8" : "") + (elfR ? ":10" : "");
    if (UBC[k]) return UBC[k];
    const m = Object.assign({}, b, f ? FAC[f].mods[type] : null, f6, f7, f8, f9);
    if (c) { Object.assign(m, HCL[c].mods(m)); if (c === "healer" && rv8()) { m.hp += 2; m.aura = (m.aura || 0) + 1; } if (rv8() && CLS8[c]) m.hp += CLS8[c].hp; if (elfR) m.rng = 4; }
    return (UBC[k] = m);
  }
  const reqOk = (side, b) => !b.req || (b.req === "hall" ? !!G.P[side].hall : b.req === "smithy" ? hasForge(side) : b.req === "watch" ? G.units.some((x) => x.type === "watch" && team(x.side) === team(side)) : true);
  const ROSTER12 = ["forager", "shield", "polearm", "bow", "cook", "mage", "rider", "flyer", "brute", "siege"];
  const roster = (side) => (isLC() ? (G.rv >= 18 ? LCT18 : LC_ROSTER) : rv12() && facOf(side) ? ROSTER12 : rv5() && facOf(side) ? ROSTER : rv2() ? ["forager", "shield", "bow", "cook", "mage", "rider"] : ["shield", "bow", "mage", "rider"]);
  const heroTitle = (s) => { const c = clsOf(s); return c ? HCL[c].title[facOf(s) || "humans"] : ""; };
  // the hero's moves: the class list, or the classic four for older tables
  function heroMoves(u) {
    if (G && G.lc && u.type !== "hero" && LCK[u.type]) return LCK[u.type];
    const c = clsOf(u.side);
    if (c) return HCL[c].moves;
    return Object.entries(ABIL).map(([id, A]) => Object.assign({ id, mode: A.free ? "free" : id === "smite" ? "adj" : "self" }, A));
  }
  const abilDef = (u, id) => heroMoves(u).find((m) => m.id === id) || Object.assign({ id }, ABIL[id]);
  const costOf = (side, t) => ub(side, t).cost;
  // custom Clan / Army names (cosmetic, optional): G.clan[side]; saves and rooms without it fall back to the faction's folk name
  const CLKEY = "onyx-clan", CLKEY_AI = "onyx-clan-ai";
  const clanClean = (v) => String(v || "").replace(/[<>&"`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
  const clanPref = (ai) => { try { return clanClean(localStorage.getItem(ai ? CLKEY_AI : CLKEY)); } catch (e) { return ""; } };
  const clanOf = (side) => (G && G.clan && typeof G.clan[side] === "string" ? clanClean(G.clan[side]) : "");
  const folk = (side) => { const c = clanOf(side); if (c) return c; const f = facOf(side); return f ? FAC[f].folk : team(side) === "e" ? "The Hollow Court" : "O'Neills"; };
  const armyName = (side) => clanOf(side) || heroName(side);
  // Swap canned "the Court" / Pale Gourmand lines for the actual foe (campaign chapters remix the mission maps).
  function foeText(str, foe) {
    if (!str) return str;
    const fac = (foe && FAC[foe]) ? foe : facOf(foe || "e");
    if (!fac || fac === "undead") return String(str);
    const raw = FAC[fac].folk;
    const The = raw, the = raw.replace(/^The /, "the ");
    let out = String(str).replace(/\b(?:The Hollow Court|the Hollow Court|The Court|the Court)\b/g, (m) => m[0] === "T" ? The : the);
    if (fac && fac !== "undead") {
      out = out.replace(/\bthe Pale Gourmand wants it for his larder\b/g, the + " wants it for the larder");
      const hn = (foe && FAC[foe]) ? (FAC[foe].hero.e || FAC[foe].hero.p) : (heroName(foe || "e") || "");
      if (hn) out = out.replace(/\bthe Pale Gourmand\b/g, hn);
    }
    return out;
  }
  const charges = (a) => a.type === "rider" && a.movedDist >= 3 && !ub(a.side, a.type).noCharge;
  function abName(A, side, id) {
    if (A.name) return A.name;
    const f = facOf(side);
    if (f && FABN[f] && FABN[f][id]) return FABN[f][id];
    if (f === "undead") return A.names.e || A.names.p;
    if (f === "humans") return A.names.p;
    return A.names[side] || A.names[team(side)] || A.names.p;
  }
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
    if (G && G.ffa) {
      const alive = order().filter((sd) => !isOut(sd));
      const hp = (t) => G.units.filter((u) => u.type === "heart" && team(u.side) === t).reduce((x, u) => x + u.hp, 0);
      alive.sort((a, b) => skScore(b) - skScore(a) || hp(b) - hp(a));
      return alive[0] || "p";
    }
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
  async function skFinish() { G.skEnd = G && G.ffa ? Object.fromEntries(order().map((sd) => [sd, skScore(sd)])) : { p: skScore("p"), e: skScore("e") }; await endGame(skWinner()); }
  const isCamp = (u) => !!(u && UT[u.type] && UT[u.type].camp);
  const mdef = () => (G && G.mission ? MDEF[G.mission.id] : null);
  const lvOn = (u) => rv3() && u.side !== "n" && LVTYPES.includes(u.type);
  const ulv = (u) => u.lv || 1;
  const carryCap = (u) => (sk() ? 60 : 30) + (isDw(u.side) ? 10 : 0) + (lvOn(u) ? 5 * (ulv(u) - 1) : 0);
  const uabName = (A, side) => (rv5() ? abName(A, side, A.id) : A.names[team(side)] || A.names.p);
  const CARRY = 30, GATHER = { g: 15, G: 25, p: 10 }, PASSIVE = { g: 2, G: 5 }, RAISE = [30, 0], FB = ["wall", "watch", "larder"];
  const FACT = { humans: "keep", elves: "thorn", orcs: "drum", undead: "spire", dwarves: "bastion", lizardfolk: "venom", dragonborn: "obelisk", goblins: "coil" }; // the defense tower each faction can raise (rules v11)
  const fbList = (u) => { if (isLC()) return lcFB(u); const L = rv11() && FACT[facOf(u.side)] ? FB.concat(FACT[facOf(u.side)]) : FB; return rv12() ? L.concat("barracks") : L; };
  // rules v13 dwarf perk "Stone and Gold": miners +10 carry and +3 a dig, buildings 20% less gold and +20% HP, farmsteads in 1 turn
  function isDw(side) { return facOf(side) === "dwarves"; }
  const DWB = { wall: 1, watch: 1, larder: 1, barracks: 1, smithy: 1, bastion: 1, tower: 1 };
  const bCost = (side, type) => { if (G && G.lc) { const c0 = lcCost(side, type); if (c0) return c0; } const c = UT[type].cost; return c && DWB[type] && isDw(side) ? [Math.round(c[0] * 0.8), c[1]] : c; };
  const raiseCost = (side) => (isDw(side) ? [Math.round(RAISE[0] * 0.8), RAISE[1]] : RAISE);
  const raiseTurns = (side) => (sk() || isDw(side) ? 1 : 2);
  const supMax = () => (rv12() ? 50 : rv2() ? 22 : 18);
  const larderSup = () => (rv12() ? 6 : 4);
  // "Last orders": from turn 31 every piece hits a little harder each 10 turns, so long games come to a close
  const lastOrders = () => (rv2() && G.turn > 30 ? Math.min(3, Math.floor((G.turn - 21) / 10)) : 0);
  const byId = (id) => G.units.find((x) => x.id === id) || null;
  function uname(u) { return u.nac && G && G.rv >= 19 ? NACN : u.nm || (u.type === "hero" && rv5() ? heroName(u.side) : nameFor(UT[u.type], u.side)); }
  function glyphOf(u) { const f = u.side !== "n" ? facOf(u.side) : null, fm = f && FAC[f].mods[u.type]; if (fm && fm.glyph) return fm.glyph; if (u.type === "hero" && facOf(u.side) === "humans") return "hero"; const g = UT[u.type].glyph; return typeof g === "object" ? (g[u.side] || g[team(u.side)]) : g; }
  // ---- painted miniatures (js/figs.js): what a piece looks like. Purely visual.
  const FIGK = { swolf: 1, sgolem: 1, cturret: 1, polearm: 1, barracks: 1, bastion: 1, venom: 1, obelisk: 1, coil: 1, keep: 1, thorn: 1, drum: 1, spire: 1, hero: 1, shield: 1, bow: 1, mage: 1, rider: 1, flyer: 1, cook: 1, forager: 1, brute: 1, siege: 1, skel: 1, wight: 1, wolf: 1, troll: 1, trollking: 1, guardian: 1, peddler: 1, alchemist: 1, sage: 1, sellsword: 1, axeman: 1, ranger: 1, slinger: 1, cart: 1 };
  const MERC_ART = { bouncer: "axeman", duelist: "sellsword", marksman: "ranger" };
  const FIGN = { bouncer: 1, duelist: 1, marksman: 1, swolf: 1, sgolem: 1, cturret: 1, sellsword: 1, axeman: 1, ranger: 1, slinger: 1, cart: 1, wight: 1, wolf: 1, troll: 1, trollking: 1, guardian: 1, peddler: 1, alchemist: 1, sage: 1, momba: 1 };
  const FIGD = {};
  function figDesc(side, type, peace) {
    const f = side === "n" || side === "m" || peace || FIGN[type] ? null : (FIGF[facOf(side)] || facOf(side)) || (team(side) === "e" ? "undead" : "humans");
    const cls = type === "hero" ? clsOf(side) || "warrior" : null, sd = peace ? "m" : side;
    const k = sd + type + f + cls;
    return FIGD[k] || (FIGD[k] = { kind: FIGK[type] ? type : MERC_ART[type] || "sellsword", fac: f, cls, side: sd, hero: type === "hero" || type === "trollking" });
  }
  const figR = (u) => (u.type === "trollking" ? 28 : u.type === "hero" || u.type === "troll" || u.type === "momba" || u.type === "sgolem" || u.type === "guardian" ? 25 : u.tw ? 15 : 21);
  const ROLE = { guardian: "Relic sentinel", peddler: "Wandering merchant", alchemist: "Hedge apothecary", sage: "Wayfarer mystic", bouncer: "Tavern mercenary", duelist: "Tavern mercenary", marksman: "Tavern mercenary", momba: "Wandering champion", swolf: "Summoned spirit", sgolem: "Summoned golem", cturret: "Turret", polearm: "Reach infantry", barracks: "Forward muster hall", hero: "Hero", shield: "Line infantry", bow: "Ranged", mage: "Caster", rider: "Cavalry", flyer: "Flyer", cook: "Healer", forager: "Worker", brute: "Heavy melee", siege: "Siege engine", skel: "Risen", sellsword: "Mercenary", axeman: "Mercenary", ranger: "Mercenary · ranged", slinger: "Ranged", wight: "Wild beast", wolf: "Wild beast", troll: "Wild beast", trollking: "Boss", cart: "Escort", tower: "Defence", keep: "Defence tower", thorn: "Defence tower", drum: "Defence tower", spire: "Defence tower", bastion: "Defence tower", venom: "Defence tower", obelisk: "Defence tower", coil: "Defence tower", watch: "Defence", wall: "Defence", larder: "Building", smithy: "Building", heart: "Base" };
  function roleTxt(u) {
    if (u.nac && rv19()) return "Neutral · Venom-sworn wanderer";
    if (u.cl) return "Venom-claimed · fights for " + NACN;
    const f = facOf(u.side), who = u.side === "n" ? (u.peace ? "Neutral" : "Wild") : FIGN[u.type] && u.type !== "cart" && !SUMT[u.type] ? "Sellsword" : clanOf(u.side) && !u.peace ? clanOf(u.side) : f ? FAC[f].name : team(u.side) === "e" ? "The Hollow Court" : "O'Neills";
    const r = u.type === "hero" ? (clsOf(u.side) ? `Hero · ${HCL[clsOf(u.side)].name}` : "Hero") : ROLE[u.type] || "";
    return `${who}${r ? " · " + r : ""}`;
  }

  function makeUnit(side, type, c, r, extra) {
    const b = ub(side, type);
    let hp0 = b.hp;
    if (b.bld && !b.camp && facOf(side) === "humans") hp0 = type === "heart" ? hp0 + (rv6() ? V6.humHeart : 10) : Math.round(hp0 * (G.rv >= 7 ? 1 : rv6() ? V6.humBld : 1.25));
    if (b.bld && !b.camp && type !== "heart" && isDw(side)) hp0 = Math.round(hp0 * 1.2);
    if (rv12() && !b.bld && side !== "n" && G.P[side] && hasBoon(side, "hp")) hp0 += 4;
    if (G && G.story && G.story.hub && side === "p" && !b.bld && G.story.hub.quarters) hp0 += G.story.hub.quarters * 2;
    const u = Object.assign({ id: idSeq++, side, type, c, r, hp: hp0, mhp: hp0, moved: false, acted: false, movedDist: 0, stun: 0, cd: {}, buff: {}, items: [], xp: 0, lv: 1 }, extra || {});
    G.units.push(u);
    return u;
  }
  function st(u) {
    const b = ub(u.side, u.type), P = G.P[u.side];
    let atk = b.atk || 0, dmg = b.dmg ? b.dmg.slice() : null, ac = b.ac, mv = b.mv || 0, rng = b.rng || 0, sight = b.sight || 2;
    if (u.ov) { atk = u.ov.atk; ac = u.ov.ac; if (u.ov.dmg) dmg = u.ov.dmg.slice(); }
    if (u.type === "hero") { atk += u.lv - 1; dmg[2] += u.lv - 1; }
    if (lvOn(u)) { const L = ulv(u); atk += (L >= 2 ? 1 : 0) + (L >= 4 ? 1 : 0); if (dmg) dmg[2] += (L >= 3 ? 1 : 0) + (L >= 4 ? 1 : 0); }
    if (u.buff.wall) ac += 3;
    const liz = !b.bld && rv14() && facOf(u.side) === "lizardfolk";
    if (!b.bld && G.map.length) { const tt = tileAt(u.c, u.r); if (tt && tt.t === "m" && !liz) ac -= 1; if (liz && tt && tt.t === "h") ac -= 1; }
    if (liz && G.map.length && wetNear(u)) ac += 2;
    if (u.buff.guard) ac += 1;
    if (!b.bld && facOf(u.side) === "humans" && G.units.some((o) => o !== u && o.side === u.side && !UT[o.type].bld && Math.abs(o.r - u.r) <= 1 && hexDist(o, u) === 1)) ac += 1;
    if (P && P.forge && !b.bld && dmg) { atk++; dmg[2]++; }
    { const U = upOf(u); if (U && U.a && !b.bld) { atk += U.a; if (dmg) dmg[2] += U.a >= 3 ? 2 : 1; } }
    for (const it of u.items) { const I = ITEMS[it]; ac += I.ac || 0; atk += I.atk || 0; if (dmg) dmg[2] += I.dmg || 0; mv += I.mv || 0; }
    if (u.buff.toast) atk += 2;
    if (u.ng && rv19()) atk += 2;
    if (u.buff.rnd) { atk += 1; ac += 1; }
    // rules v15: summon scaling, Weakened, Frail, the Bard's songs, Overdrive
    if (u.sb) { atk += u.sb; if (dmg) dmg[2] += u.sb; }
    if (u.weak > 0) { atk -= 2; if (dmg) dmg[2] -= 1; }
    if (u.frail > 0) ac -= 3;
    if (u.buff.ballad) { atk += 1; if (dmg) dmg[2] += 1; }
    if (u.buff.fin) ac += 1;
    if (u.buff.ovd) atk += 2;
    if (u.buff.mv) mv += u.buff.mv;
    if (u.tw) { rng += 2; ac += 2; atk += 1; sight += 1; }
    const lo = lastOrders(); if (lo && dmg && !b.bld) { atk += lo; dmg[2] += lo; }
    if (rv12() && !b.bld && P && u.side !== "n") { if (hasBoon(u.side, "def")) ac += 1; if (hasBoon(u.side, "atk") && dmg) { atk += 1; dmg[2] += 1; } }
    if (rv7() && !b.bld && u.side !== "n") {
      const W = wxNow(), f = facOf(u.side);
      sight = wxSight(u, sight);
      if (W.w === "rain" && f === "orcs" && !b.fly && G.map.length) { const tt = tileAt(u.c, u.r); if (tt && tt.t === ".") mv = Math.max(1, mv - 1); }
    }
    if (G && G.story && G.story.hub && u.side === "p" && !b.bld) {
      const hb = G.story.hub;
      if (hb.steel) atk += hb.steel;
      // 6.2: chapter-3 Smithy blueprint (Story-only)
      if (hb.starsteel) {
        const tg = hb.bpTargets;
        if (Array.isArray(tg)) { if (tg.includes(u.type)) atk += 1; }
        else if (tg === "atk") atk += 1;
        else if (tg === "ac") ac += 1;
      }
      if (hb.shields) ac += hb.shields;
      if (u._hubPint) atk += 1;
      if (u.buff && u.buff.hubAtk) atk += u.buff.hubAtk;
    }
    if (G && G.endless && u.side === "p" && !b.bld) {
      const en = G.endless;
      if (en.dmgBonus && dmg) dmg[2] += en.dmgBonus;
      if (en.atkBonus) atk += en.atkBonus;
      if (en.acBonus) ac += en.acBonus;
    }
    if (G && G.ttMods && u.side === "p" && !b.bld) {
      const tm = G.ttMods;
      if (u.type === "hero") {
        if (tm.heroAtk) atk += tm.heroAtk;
        if (tm.heroArmor) ac += tm.heroArmor;
        if (tm.heroSight) sight += tm.heroSight;
        if (tm.heroMeleeDmg && (b.rng || 1) <= 1 && dmg) dmg[2] += tm.heroMeleeDmg;
        if (tm.pipFirstStrike && !u._pipUsed) atk += 1;
      } else if ((b.rng || 1) <= 1 && tm.meleeDmg && dmg) {
        dmg[2] += tm.meleeDmg;
      }
      if (tm.rangedT12Atk && G.turn <= 2 && (b.rng || 1) > 1) atk += tm.rangedT12Atk;
    }
    if (G && Array.isArray(G.muts) && G.muts.includes("iron_heroes") && u.type === "hero") ac += 1;
    if ((rv23() || (G.story && u.relic)) && u.relic && RELICS[u.relic]) {
      const RL = RELICS[u.relic];
      if (RL.atk) atk += RL.atk;
      if (RL.dmg && dmg) dmg[2] += RL.dmg;
      if (RL.ac) ac += RL.ac;
      if (RL.mv) mv += RL.mv;
      if (RL.sight) sight += RL.sight;
      if (u.relic === "hawkeye") { if (rng > 1) rng += 1; else atk += 1; }
      if (u.relic === "lantern" && !b.bld && G.map.length) { const tt = tileAt(u.c, u.r); if (tt && (tt.t === "f" || tt.t === "h")) ac += 1; }
    }
    if (u.sageAc > 0) ac += 2;
    // 7.5: Hero Perks
    if (u.type === "hero") {
      if (hasPerk(u, "arcane")) { atk += 2; if ((rng > 1 || b.magic) && dmg) dmg[2] += 1; }
      if (hasPerk(u, "stonewall")) ac += 2;
      if (hasPerk(u, "swiftstep")) mv += 1;
    } else if (!b.bld && u.side !== "n" && dmg && G && G.units) {
      if (G.units.some((fh) => fh.type === "hero" && fh.hp > 0 && team(fh.side) === team(u.side) && hasPerk(fh, "rally") && hexDist(u, fh) === 1)) dmg[2] += 1;
    }
    // 7.5: Dynamic Battlefield Weather
    if (!b.bld && G && G.weather && G.weather !== "clear") {
      const bfw = bfWeather();
      if (bfw === "mist" && G.map.length) {
        const tt = tileAt(u.c, u.r);
        if (tt && (tt.t === "f" || tt.t === "r")) ac += 1;
      } else if (bfw === "storm") {
        const isCaster = !!(b.magic || u.type === "mage" || (u.type === "hero" && ["mage", "healer", "summoner"].includes(clsOf(u.side) || "")));
        if (isCaster) { atk += 1; if (dmg) dmg[2] += 1; }
        if ((u.type === "rider" || b.fly) && G.map.length) {
          const tt = tileAt(u.c, u.r);
          if (tt && (tt.t === "." || tt.t === "p" || tt.t === "g")) mv = Math.max(2, mv - 1);
        }
      }
    }
    if (G.lc) return lcSt(u, { atk, dmg, ac, mv, rng, sight });
    return { atk, dmg, ac, mv, rng, sight };
  }
  const reachU = (u) => !!(UT[u.type] && UT[u.type].reach);
  function effRange(u) { const s = st(u); const t = tileAt(u.c, u.r); return s.rng + (s.rng > 1 && !reachU(u) && t.t === "h" ? 1 : 0); }
  function supplyUsed(side) { return G.units.filter((u) => u.side === side).reduce((a, u) => a + (u.nosup ? 0 : (ub(side, u.type).sup || 0)), 0); } // 6.2: Wren (nosup) costs 0 supply
  function supplyCap(side) { return supplyCap0(side) + (facOf(side) === "undead" ? 3 : facOf(side) === "goblins" && rv14() ? 4 : 0); }
  function supplyCap0(side) {
    const hubSup = (G && G.story && G.story.hub && side === "p") ? (G.story.hub.quarters || 0) : 0;
    if (G.mission && side === "p" && mdef().supCap) return Math.min(mdef().supCap, baseSup() + larderSup() * G.units.filter((u) => u.side === side && u.type === "larder").length) + hubSup;
    if ((side === "p" || isOnline()) && !isBot(side)) return Math.min(supMax(), baseSup() + larderSup() * G.units.filter((u) => u.side === side && u.type === "larder").length) + hubSup;
    const D = dcfg();
    const x = rv2() ? 3 : 0, SM = rv12() ? D.supMax12 || D.supMax : D.supMax;
    return sk() ? Math.min(SM + x, 9 + x + 2 * Math.floor(G.turn / 2)) : Math.min(SM + x, 6 + x + 2 * Math.floor(G.turn / 3));
  }
  function income(side) {
    if (G && G.lc) return lcIncome(side);
    let g = rv2() ? 8 : 10, p = rv2() ? 3 : 4;
    if (sk()) { g += 3; p += 1; }
    for (const t of G.map) if (t.owner === side) {
      if (rv2()) { if (t.t === "p") p += 1; else g += (PASSIVE[t.t] || 0) * (sk() ? 2 : 1); }
      else { g += TER[t.t].gold || 0; p += TER[t.t].prov || 0; }
    }
    if (G.P[side].hall) g += 6;
    if (rv19()) { if (G.P[side].gt) g += 8; for (const t of G.map) if (t.tav && t.owner === side) g += 5; }
    if (hasUp(side, "brewery")) g += 3;
    if (hasUp(side, "kitchen")) p += 2;
    if (facOf(side) === "orcs") g -= G.rv >= 7 ? 0 : rv6() ? V6.orcGold : 2;
    p += 3 * G.units.filter((u) => u.side === side && u.type === "larder").length;
    if (G && G.story && G.story.hub && side === "p" && G.story.hub.ledger) p += G.story.hub.ledger * 2;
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
    const lootTxt = (rv23() && t.loot && RELICS[t.loot]) ? ` <b>Dropped Relic: ${RELICS[t.loot].name}</b> (${RELICS[t.loot].desc}) — step onto this hex to equip it.` : "";
    const searched = (t.t === "r" && t.searched ? " Already searched." : "") + (t.tav && rv19() ? " <b>Roadside Tavern</b>: stand on it to take it: +5 gold a turn, three mercenaries for hire, and the first time, rumors that lift the fog around it." : "") + lootTxt;
    const lead = (opts && opts.standing) ? `Standing on <b>${tavName(t)}</b>. ` : (opts && opts.omitName ? "" : `<b>${tavName(t)}</b> `);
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
    const epic = !!(o && o.epic);
    const grand = !epic && !!(o && o.grand);
    idSeq = 1; setDims(epic ? 25 : grand ? 19 : skm ? 11 : 13, epic ? 29 : grand ? 23 : skm ? 15 : 21);
    G = { v: 1, rv: 25, wx: wxSeed(), wxo: wxOpts(), weather: "clear", weatherMode: "dynamic", cols: COLS, rows: ROWS, diff: diff || "adventurer", turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", map: [], units: [], P: {}, explored: [], log: [], quests: [], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() }, rumor: Math.floor(Math.random() * RUMORS.length) };
    initBfWeather(o && o.weather ? o.weather : bfWeatherPref());
    if (skm) { G.sk = 1; G.cap = SK.cap; }
    if (grand) G.grand = 1;
    if (epic) G.epic = 1;
    G.fac = { p: FAC[o && o.fac] ? o.fac : myFac(), e: FAC[o && o.foeFac] ? o.foeFac : (o && o.online ? "?" : aiFac()) };
    if (!(o && o.online)) { const cp = clanPref(false), ce = clanPref(true); if (cp || ce) { G.clan = {}; if (cp) G.clan.p = cp; if (ce) G.clan.e = ce; } }
    G.hcls = { p: HCL[o && o.cls] ? o.cls : myCls(), e: HCL[o && o.foeCls] ? o.foeCls : (o && o.online ? "?" : aiCls()) };
    undoReset();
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
    G.P.p.hero = makeUnit("p", "hero", T.c, T.r - 1); if (rv21() && clsOf("p") === "mage") G.P.p.hero.elem = myHeroElem();
    makeUnit("p", "shield", T.c - 1, T.r - 1); makeUnit("p", "shield", T.c + 1, T.r); makeUnit("p", "bow", T.c - 1, T.r);
    G.P.e.hero = makeUnit("e", "hero", S.c, S.r + 1); if (rv21() && clsOf("e") === "mage") G.P.e.hero.elem = aiPickElem("e");
    makeUnit("e", "shield", S.c + 1, S.r + 1); makeUnit("e", "shield", S.c - 1, S.r); makeUnit("e", "bow", S.c + 1, S.r);
    if (diff === "legend") makeUnit("e", "bow", S.c, S.r + 2);
    for (const sd of ["p", "e"]) { const sp = spawnSpot(sd); if (sp) makeUnit(sd, "forager", sp.c, sp.r); }
    if (skm) for (const sd of ["p", "e"]) skExtras(sd);
    placeCamps();
    if (G.m31) setup31();
    placeV4();
    if (rv23()) placeNPCs();
    if (o && Array.isArray(o.muts) && o.muts.length) {
      const validIds = window.OnyxDaily ? window.OnyxDaily.MUT_IDS : ["gold_rush", "relic_hunt", "fogless", "iron_heroes", "swift_march"];
      const muts = [...new Set(o.muts.filter((id) => validIds.includes(id)))];
      if (muts.length) {
        G.muts = muts;
        if (muts.includes("gold_rush")) { G.P.p.gold += 40; G.P.e.gold += 40; }
        if (muts.includes("relic_hunt")) {
          const mid = Math.floor((ROWS - 1) / 2);
          const pool = ["sunblade", "aegis", "hawkeye", "lantern"];
          for (const pc of [Math.max(2, Math.floor(COLS * 0.25)), Math.min(COLS - 3, Math.floor(COLS * 0.75))]) {
            const sp = npcSpot(pc, mid, 4);
            if (sp) {
              const g = makeUnit("n", "guardian", sp.c, sp.r);
              if (g) equipRelic(g, pool[Math.floor(Math.random() * pool.length)], { noHeal: true });
            }
          }
        }
        if (muts.includes("iron_heroes")) {
          for (const sd of ["p", "e"]) {
            const hh = G.P[sd] && G.P[sd].hero;
            if (hh) { hh.mhp += 8; hh.hp = hh.mhp; }
          }
        }
        if (muts.includes("swift_march")) {
          for (const u of G.units) {
            if (UT[u.type].bld) continue;
            u.buff.mv = (u.buff.mv || 0) + 1;
            u._mutT1mv = true;
          }
        }
      }
    }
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
    const back = (sd === "p" || sd === "q") ? 1 : -1;
    for (const t of ["shield", "bow", "forager"]) {
      const sp = freeNear(T, 2, (a, b) => Math.abs(a.r - (T.r + back)) - Math.abs(b.r - (T.r + back)));
      if (sp) makeUnit(sd, t, sp.c, sp.r);
    }
  }
  function newGame4(o) {
    const skm = !!(o && o.sk);
    const ffa = !!(o && o.ffa);
    const epic = !!(o && o.epic);
    const grand = !epic && !!(o && o.grand);
    idSeq = 1; setDims(epic ? 25 : grand ? 19 : skm ? 15 : 17, epic ? 29 : grand ? 23 : skm ? 15 : 21);
    const diff = (o && o.diff && DIFF[o.diff]) ? o.diff : ((typeof net4 !== "undefined" && net4 && net4.diff) || "adventurer");
    const seats = ffa ? ["p", "q", "e", "f"] : ["p", "e", "q", "f"];
    const bots = ffa ? ["q", "e", "f"] : botsFromNet(typeof net4 !== "undefined" ? net4 : null);
    G = { v: 1, diff, turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", rv: 25, wx: wxSeed(), wxo: wxOpts(), weather: "clear", weatherMode: "dynamic", cols: COLS, rows: ROWS, order: seats, out: [], bots, map: [], units: [], P: {}, explored: [], log: [], quests: [], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() }, rumor: Math.floor(Math.random() * RUMORS.length) };
    if (ffa) G.ffa = 1;
    if (grand) G.grand = 1;
    if (epic) G.epic = 1;
    initBfWeather(o && o.weather ? o.weather : bfWeatherPref());
    if (!ffa) {
      { const s31 = typeof netSes === "function" ? netSes() : null; if (s31 && s31.m31) { G.m31 = 1; const bl = typeof net4 !== "undefined" && net4 && net4.sides ? net4.sides.filter((sd, k) => net4.bots && net4.bots[k]) : []; const pb = ["e", "f"].filter((x) => bl.includes(x)); G.solo = pb.length === 1 ? pb[0] : "e"; } }
      { const s31b = typeof netSes === "function" ? netSes() : null; if (s31b && s31b.m31 && G.m31 && teams31 && validTeams31(teams31)) applyTeams31(teams31); }
    }
    if (skm) { G.sk = 1; G.cap = SK.cap; }
    if (ffa) {
      const pFac = FAC[o && o.fac] ? o.fac : myFac();
      const pool = Object.keys(FAC).filter((k) => k !== pFac).sort(() => Math.random() - 0.5);
      G.fac = { p: pFac, q: pool[0] || randFac(), e: pool[1] || randFac(), f: pool[2] || randFac() };
      G.hcls = { p: HCL[o && o.cls] ? o.cls : myCls(), q: randCls(), e: randCls(), f: randCls() };
      const cp = clanPref(false); if (cp) G.clan = { p: cp };
    } else {
      const ses0 = typeof netSes === "function" ? netSes() : null, host = (ses0 && ses0.side) || "p";
      G.fac = {}; G.hcls = {};
      for (const sd of G.order) { G.fac[sd] = isBot(sd) ? randFac() : sd === host ? myFac() : "?"; G.hcls[sd] = isBot(sd) ? randCls() : sd === host ? myCls() : "?"; }
    }
    undoReset();
    for (const sd of G.order) G.P[sd] = { gold: (isBot(sd) ? (DIFF[G.diff] || DIFF.adventurer).start + (skm ? SK.goldE : 0) : (skm ? SK.gold - 20 : 70)), prov: skm ? SK.prov : 20, forge: false, hall: false, heroDown: 0, hero: null };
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
      if (sd === "p" || sd === "q") {
        G.P[sd].hero = makeUnit(sd, "hero", T.c, T.r - 1); if (rv21() && clsOf(sd) === "mage") G.P[sd].hero.elem = isBot(sd) ? aiPickElem(sd) : myHeroElem();
        makeUnit(sd, "shield", T.c - 1, T.r - 1); makeUnit(sd, "shield", T.c + 1, T.r); makeUnit(sd, "bow", T.c - 1, T.r);
      } else {
        G.P[sd].hero = makeUnit(sd, "hero", T.c, T.r + 1); if (rv21() && clsOf(sd) === "mage") G.P[sd].hero.elem = isBot(sd) ? aiPickElem(sd) : myHeroElem();
        makeUnit(sd, "shield", T.c + 1, T.r + 1); makeUnit(sd, "shield", T.c - 1, T.r); makeUnit(sd, "bow", T.c + 1, T.r);
      }
    }
    for (const sd of G.order) { const sp = spawnSpot(sd); if (sp) makeUnit(sd, "forager", sp.c, sp.r); }
    if (skm) for (const sd of G.order) skExtras(sd);
    placeCamps();
    if (G.m31) setup31();
    placeV4();
    if (rv23() && (G.ffa || G.grand || G.epic)) placeNPCs();
    if (o && Array.isArray(o.muts) && o.muts.length) {
      const validIds = window.OnyxDaily ? window.OnyxDaily.MUT_IDS : ["gold_rush", "relic_hunt", "fogless", "iron_heroes", "swift_march"];
      const muts = [...new Set(o.muts.filter((id) => validIds.includes(id)))];
      if (muts.length) {
        G.muts = muts;
        if (muts.includes("gold_rush")) for (const sd of G.order) G.P[sd].gold += 40;
        if (muts.includes("relic_hunt")) {
          const mid = Math.floor((ROWS - 1) / 2), pool = ["sunblade", "aegis", "hawkeye", "lantern"];
          for (const pc of [Math.max(2, Math.floor(COLS * 0.25)), Math.min(COLS - 3, Math.floor(COLS * 0.75))]) {
            const sp = npcSpot(pc, mid, 4);
            if (sp) { const g = makeUnit("n", "guardian", sp.c, sp.r); if (g) equipRelic(g, pool[Math.floor(Math.random() * pool.length)], { noHeal: true }); }
          }
        }
        if (muts.includes("iron_heroes")) for (const sd of G.order) { const hh = G.P[sd] && G.P[sd].hero; if (hh) { hh.mhp += 8; hh.hp = hh.mhp; } }
        if (muts.includes("swift_march")) for (const u of G.units) { if (UT[u.type].bld) continue; u.buff.mv = (u.buff.mv || 0) + 1; u._mutT1mv = true; }
      }
    }
    if (ffa) {
      G.quests = [
        { id: "mines", name: "The Hungry Mine", desc: "Hold 3 gold mines at once.", reward: "+50 gold", done: false },
        { id: "creeps", name: "Wolves at the Larder", desc: "Defeat 3 wild beasts (wights, wolves or the troll).", reward: "+40 provisions, +50 hero XP", done: false },
        { id: "ruins", name: "The Lost Recipe", desc: "Search 2 old ruins.", reward: "The Gilded Ladle (+2 hero damage)", done: false },
        { id: "spire", name: "Last Tavern Standing", desc: "Outlast all 3 rival realms to claim the table.", reward: "Victory", done: false },
      ];
    }
  }

  // ---------------- missions ----------------
  const MKEY = "onyx-missions-v1";
  function mprog() { try { return JSON.parse(localStorage.getItem(MKEY)) || {}; } catch (e) { return {}; } }
  function mprogSet(id, stars) { try { const p = mprog(); p[id] = Math.max(p[id] || 0, stars); localStorage.setItem(MKEY, JSON.stringify(p)); } catch (e) {} }
  const mUnlocked = (i) => i === 0 || (mprog()[MISSIONS[i - 1].id] || 0) > 0;
  function applyTavernTimeMods(tm, anchor) {
    if (!tm || !G || !G.P || !G.P.p) return;
    G.ttMods = {
      heroAtk: tm.heroAtk || 0,
      heroArmor: tm.heroArmor || 0,
      heroSight: tm.heroSight || 0,
      meleeDmg: tm.meleeDmg || 0,
      rangedT12Atk: tm.rangedT12Atk || 0,
      heroMeleeDmg: tm.heroMeleeDmg || 0,
      pipFirstStrike: !!tm.pipFirstStrike,
      allUnitHp: tm.allUnitHp || 0,
      seraTurn2Heal: tm.seraTurn2Heal || 0,
      heirlooms: Array.isArray(tm.heirlooms) ? tm.heirlooms.slice() : [],
      moraleLabel: tm.moraleLabel || "Warm & Steady",
      summary: Array.isArray(tm.summary) ? tm.summary.slice() : []
    };
    if (tm.allUnitHp > 0) {
      for (const pu of G.units) {
        if (pu.side === "p" && !isBld(pu)) { pu.mhp += tm.allUnitHp; pu.hp += tm.allUnitHp; }
      }
    }
    if (tm.gold) G.P.p.gold = Math.max(0, G.P.p.gold + tm.gold);
    const h = G.P.p.hero;
    if (h && tm.heroHp) { h.mhp = Math.max(10, h.mhp + tm.heroHp); h.hp = h.mhp; }
    if (h && tm.heroXp > 0) {
      h.xp = Math.min(420, (h.xp || 0) + tm.heroXp);
      while (h.lv < 5 && h.xp >= LEVELS[h.lv]) { h.lv++; h.mhp += 6; h.hp = h.mhp; }
    }
    if (h && tm.heroT1Mv > 0) {
      h.buff.mv = (h.buff.mv || 0) + tm.heroT1Mv;
      h._hubT1mv = (typeof h._hubT1mv === "number" ? h._hubT1mv : (h._hubT1mv ? 1 : 0)) + tm.heroT1Mv;
    }
    if (h && !h.relic && tm.relic && RELICS[tm.relic]) {
      equipRelic(h, tm.relic, { noHeal: true });
    }
    for (let i = 0; i < (tm.extraForager || 0); i++) {
      const sp = anchor ? freeNear(anchor, 4) : spawnSpot("p");
      if (sp) makeUnit("p", "forager", sp.c, sp.r);
    }
    if (tm.wrenAlly && !G.units.some((u) => u.side === "p" && (u.wrenAlly || u.nm === "Wren the Ranger"))) {
      const T = heart("p");
      const sp = anchor ? freeNear(anchor, 4) : (T ? freeNear(T, 3) : spawnSpot("p"));
      if (sp) {
        const wr = makeUnit("p", "ranger", sp.c, sp.r);
        if (wr) { wr.nm = "Wren the Ranger"; wr.wrenAlly = true; wr.nosup = true; wr.mhp = wr.hp = 14; }
      }
    }
  }
  function newMission(id, so) {
    const D = MDEF[id], rows = so && so.flip ? D.map.map((x) => x.split("").reverse().join("")) : D.map;
    idSeq = 1; setDims(rows[0].length, rows.length);
    G = { v: 1, rv: 15, wx: wxSeed(), wxo: wxOpts(), fac: { p: so ? so.fac : myFac(), e: so ? so.foe : "undead" }, hcls: { p: (so && so.hub && HCL[so.hub.heroCls]) ? so.hub.heroCls : myCls(), e: randCls() }, cols: COLS, rows: ROWS, diff: so ? so.diff : D.diff, turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", map: [], units: [], P: {}, explored: [], log: [],
      quests: [{ id: "mission", name: D.name, desc: D.obj, reward: "Victory", done: false }], stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() },
      rumor: Math.floor(Math.random() * RUMORS.length), mission: { id, held: 0, fell: false } };
    if (so) { G.story = { f: so.fac, i: so.i, hub: so.hub || null }; G.quests[0].name = so.title; G.quests[0].desc = foeText(D.obj); }
    G.P.p = { gold: D.gold || 70, prov: 20, forge: false, hall: false, heroDown: 0, hero: null };
    G.P.e = { gold: DIFF[G.diff].start, prov: 20, forge: false, hall: false, heroDown: 0, hero: null };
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
    if (so && so.hub && so.hub.banner && so.i >= 1) {
      pForce.push("shield");
      if (so.hub.banner >= 2) pForce.push("bow");
    }
    G.P.p.hero = place("p", "hero", pA);
    for (const t of pForce) place("p", t, pA);
    // 6.2: Wren the Ranger joins your Elves in Story Chapters 2–4 after Chapter 1 is cleared (0 supply).
    if (so && so.hub && so.hub.wren && so.fac === "elves" && so.i >= 1 && !G.units.some((u) => u.wrenAlly)) {
      const wr = place("p", "ranger", pA);
      if (wr) { wr.nm = "Wren the Ranger"; wr.wrenAlly = true; wr.nosup = true; wr.mhp = wr.hp = 14; }
    }
    if (so && so.hub) {
      const hb = so.hub;
      if (hb.ledger) G.P.p.gold += hb.ledger * 4;
      if (hb.allyGold) G.P.p.gold += hb.allyGold; // 6.2: Ch. 1 tavern ally bonus (Humans / Orcs / Undead, Ch. 2–4)
      const h = G.P.p.hero;
      if (h && clsOf("p") === "mage" && hb.mageElem && MAGE_ELEMS.includes(hb.mageElem)) h.elem = hb.mageElem;
      let startXp = hb.startXp || 0;
      if (hb.meal === "cider") { startXp += 20; if (h) { h.buff.hubAtk = 1; h._hubT1atk = true; } }
      if (h && startXp > 0) {
        h.xp += startXp;
        while (h.lv < 5 && h.xp >= LEVELS[h.lv]) { h.lv++; h.mhp += 6; h.hp = h.mhp; }
      }
      if (hb.meal === "rations") { G.P.p.gold += 25; G.P.p.prov += 8; }
      if (hb.meal === "stew" || hb.meal === "ale" || hb.meal === "pint" || hb.meal === "sig") {
        for (const u of G.units) {
          if (u.side !== "p" || UT[u.type].bld) continue;
          if (hb.meal === "stew" || hb.meal === "sig") { u.mhp += 3; u.hp += 3; }
          if (hb.meal === "ale") { u.buff.mv = (u.buff.mv || 0) + 1; u._hubT1mv = true; }
          if (hb.meal === "sig") u._hubT1mv = true; // 6.2 signature dish: +1 Move on Turn 1 (re-applied after startTurn clears buffs)
          if (hb.meal === "pint") u._hubPint = true;
        }
      }
      if (hb.ttMods) applyTavernTimeMods(hb.ttMods, pA);
    }
    if (D.raid) {
      const sp = G.map.filter((t) => t.spawn)[0];
      G.P.e.hero = place("e", "hero", sp);
    } else {
      G.P.e.hero = place("e", "hero", eA);
      // 6.1.1: no-Tavern raid chapters (The Thornwood Maze) face a fixed enemy garrison: no Forager, so every foe you drop stays down.
      const eForce = D.goal === "notavern" ? ["shield", "shield", "bow", "bow", "mage"].concat(G.diff === "legend" ? ["shield"] : []) : ["shield", "shield", "bow", "forager"].concat(G.diff === "legend" ? ["bow"] : []);
      for (const t of eForce) place("e", t, eA);
    }
    if (D.goal === "escort") { const cart = G.units.find((u) => u.type === "cart"); if (cart) G.mission.cart = cart.id; }
  }
  async function startMission(id) { stopWatch(); newMission(id); show(null); await boot(false); }
  // ---- campaign story (rules v8). Four chapters per faction, remixing the mission maps.
  // Each chapter: base mission, the foe's faction, flip (mirror the map), difficulty, and subtitle-style scenes.
  const STORY = {
    humans: { name: "The Long Table", blurb: "The Hearthguard keeps the road open and the stew hot. Somebody has to.",
      ch: [
        { m: "ford", foe: "undead", diff: "apprentice", title: "Cheese on the Wrong Bank",
          pre: [["Narrator", "Every tavern has a story. Ours starts with a stuck cart."], ["Captain Brann", "The Millrace is up, the brewer's wagon is mired, and the Hollow Court smells cheese."], ["Captain Brann", "Shields forward. Nobody eats if that cart sinks."]],
          post: [["Captain Brann", "Cart's home. Cheese is safe. Someone fetch the bread."], ["Narrator", "But a cart that heavy leaves tracks. And tracks lead to the Pass."]] },
        { m: "pass", foe: "orcs", diff: "adventurer", title: "A Lantern on the Hill",
          pre: [["Scout Ilsa", "Ironjaw drums on Hearthhill. They want the beacon, and the caravan road with it."], ["Captain Brann", "Then we keep the lantern lit. Five nights. No foe on the crown."]],
          post: [["Scout Ilsa", "The beacon burned all night. The caravans are coming our way."], ["Narrator", "Caravans mean coin. Coin means trouble. Trouble rows across the lake."]] },
        { m: "isle", foe: "undead", diff: "adventurer", title: "Lantern Isle",
          pre: [["Narrator", "The island tavern is the last light on the water. The fog brings boats with no oars."], ["Captain Brann", "Twelve turns till the ferry. Hold the hall, hold the cellar, hold your nerve."]],
          post: [["Captain Brann", "Dawn. The boats melted into the mist."], ["Scout Ilsa", "They were fleeing something. Something under the hills."]] },
        { m: "troll", foe: "orcs", diff: "legend", title: "The Troll King's Hoard",
          pre: [["Scout Ilsa", "The Troll King sits on the Mother Lode. The Ironjaw want it. So does every hungry sword in the valley."], ["Captain Brann", "Then we end it. Slay the King before the Horde gets there."]],
          post: [["Captain Brann", "The hoard pays for a new roof, a new cellar and a very long table."], ["Narrator", "Adventurers eat here. Tonight, they eat well."]] },
      ] },
    elves: { name: "Moonwell Lament", blurb: "The Greenwood remembers every tree that falls. This season, too many have.",
      ch: [
        { m: "mire", foe: "undead", diff: "apprentice", title: "Lanterns in the Mire",
          pre: [["Narrator", "In the Mire of Lost Lanterns, a ranger called Wren went quiet three nights ago."], ["Elder Sael", "The dead keep cages now. Find her before the marsh does."]],
          post: [["Wren", "I heard them talk. The Court is digging toward the Moonwell."], ["Elder Sael", "Then the woods will have to close."]] },
        { m: "maze", foe: "orcs", diff: "adventurer", title: "The Thornwood Closes",
          pre: [["Elder Sael", "The Ironjaw cut a road into the Thornwood. We will not have a tavern there."], ["Wren", "No tavern of ours either. Bows only, and the trees for cover."]],
          post: [["Wren", "Their camp is ash. The thorns will grow back by spring."], ["Narrator", "But axes travel faster than thorns, and the Pass is open."]] },
        { m: "pass", foe: "humans", diff: "adventurer", flip: true, title: "The Beacon Argument",
          pre: [["Narrator", "The Hearthguard lit a beacon on elven hills. Lanterns are lovely. Borders are lovelier."], ["Elder Sael", "Hold the crown five nights. Then we talk, over supper."]],
          post: [["Captain Brann", "Fine. The hill is yours. Is that stew?"], ["Elder Sael", "It is. Sit. We have a troll to discuss."]] },
        { m: "troll", foe: "orcs", diff: "legend", flip: true, title: "Under the Old Hills",
          pre: [["Wren", "The Troll King's hoard is what draws them all. Gold is louder than any song."], ["Elder Sael", "Then we quiet it."]],
          post: [["Elder Sael", "The Moonwell is still. The woods breathe again."], ["Narrator", "And somewhere, a tavern saves the elves a table by the window."]] },
      ] },
    orcs: { name: "The Ironjaw Feast", blurb: "The Horde marches on its stomach. The stomach is very large.",
      ch: [
        { m: "pass", foe: "humans", diff: "apprentice", flip: true, title: "Drums on Hearthhill",
          pre: [["Narrator", "Grukk Ironjaw has heard of a beacon. He has also heard of the caravans it guards."], ["Grukk", "Take the hill. Keep the fire. Caravans come to fire. Caravans have ham."]],
          post: [["Grukk", "Hill is ours. Ham is coming."], ["Mother Gnasha", "Ham is coming across a river. With cheese."]] },
        { m: "ford", foe: "undead", diff: "adventurer", title: "The Cart Is Ours Now",
          pre: [["Mother Gnasha", "The bone people want the cheese cart too. Bones do not even have stomachs."], ["Grukk", "Push the cart over the ford. Hit anything that rattles."]],
          post: [["Grukk", "Cheese. Ham. Now we need a hall to eat in."], ["Narrator", "The elves, as it happens, would rather he did not build it in their forest."]] },
        { m: "maze", foe: "elves", diff: "adventurer", flip: true, title: "Through the Thornwood",
          pre: [["Mother Gnasha", "Elves in the trees. Thorns in the boots. No hall of our own to fall back on."], ["Grukk", "Then we smash their hall instead. Forward!"]],
          post: [["Grukk", "The thorns scratch. The elves scratch harder. We still won."], ["Narrator", "Victory feasts are loud. Loud enough to wake the lake."]] },
        { m: "isle", foe: "undead", diff: "legend", title: "Feast on Lantern Isle",
          pre: [["Mother Gnasha", "The island has a cellar. The cellar has barrels. The fog has dead men in boats."], ["Grukk", "Twelve turns. Nobody touches the barrels."]],
          post: [["Grukk", "Dawn. Barrels safe. Best feast the Horde ever had."], ["Narrator", "They say you can still hear the drums on Lantern Isle when the stew is ready."]] },
      ] },
    undead: { name: "The Hollow Court Hungers", blurb: "The dead do not need supper. They simply refuse to be left out of it.",
      ch: [
        { m: "isle", foe: "humans", diff: "apprentice", title: "Boats Without Oars",
          pre: [["Narrator", "The Lich Sommelier keeps a cellar of very old vintages. It wants a few more."], ["The Lich Sommelier", "Hold the isle until the fog lifts. The living will bring their best bottles to bargain."]],
          post: [["The Pale Gourmand", "Twelve turns, and not one cork broken. Exquisite."], ["Narrator", "But every good cellar needs a cartographer of cheese."]] },
        { m: "mire", foe: "elves", diff: "adventurer", title: "A Ranger in a Cage",
          pre: [["The Lich Sommelier", "An elf ranger, Wren, knows every larder from here to the Moonwell."], ["The Pale Gourmand", "Then we invite her to dinner. Persuasively."]],
          post: [["Wren", "Fine. I'll draw your map. You won't like what's on it."], ["Narrator", "On it: a forest maze, and an orc camp in the middle."]] },
        { m: "maze", foe: "orcs", diff: "adventurer", title: "Bones in the Thornwood",
          pre: [["The Pale Gourmand", "The Ironjaw have built a hall in the thorns. We have no hall at all."], ["The Lich Sommelier", "We are the Court. We do not need a hall. We need theirs to fall."]],
          post: [["The Pale Gourmand", "Their drums are quiet. Their pantry is ours."], ["Narrator", "One feast remains. It sleeps on a mountain of gold."]] },
        { m: "troll", foe: "humans", diff: "legend", title: "The Last Course",
          pre: [["The Lich Sommelier", "The Troll King's hoard. The Hearthguard want it. We want it more, and we are patient."], ["The Pale Gourmand", "Slay the King. Raise the rest."]],
          post: [["The Lich Sommelier", "The hoard is ours. The cellar is full. The Court is satisfied."], ["Narrator", "For now. The dead are always a little hungry."]] },
      ] },
    dwarves: { name: "The Deep Anvil", blurb: "Stone remembers every oath, and the Hold never leaves a debt unpaid.",
      ch: [
        { m: "pass", foe: "goblins", diff: "apprentice", title: "Toll on the High Road",
          pre: [["Narrator", "The stone road through Hearthhill was laid by dwarven hands. Tonight, goblin gears rattle on the ridge."], ["Thane Torin", "They rigged toll-gates on our own pass! Hold the beacon five nights and clear their scrap off the crown."]],
          post: [["Thane Torin", "Road's open and the toll-gates are kindling."], ["Narrator", "With the pass clear, the Hold's stout-keg wagon rolls down toward the Millrace."]] },
        { m: "ford", foe: "orcs", diff: "adventurer", title: "The Keg Wagon",
          pre: [["Anvil Quartermaster", "Three casks of Deepforge Stout are axle-deep at the ford, and the Ironjaw can smell hops from a league off."], ["Thane Torin", "Shields around the wheels. No orc drinks our stout without paying in iron."]],
          post: [["Anvil Quartermaster", "Every cask dry and accounted for! First round's on the Hold."], ["Narrator", "Word of the wagon reaches the lake — and wings darken the water over Lantern Isle."]] },
        { m: "isle", foe: "dragonborn", diff: "adventurer", title: "Forge on the Water",
          pre: [["Thane Torin", "Dragonborn storm-raiders want our island smithy and its lake-quenched steel."], ["Anvil Quartermaster", "Twelve turns till the stone barge arrives. Keep the hearth burning and hold the causeways."]],
          post: [["Thane Torin", "The storm broke against our shields. The island forge still stands."], ["Narrator", "Beneath the hills beyond the lake, an older debt awaits — the Mother Lode itself."]] },
        { m: "troll", foe: "orcs", diff: "legend", flip: true, title: "Reclaiming the Mother Lode",
          pre: [["Thane Torin", "The Moss Troll King sleeps atop our grandfather's silver vein, and the Ironjaw are marching for it."], ["Thane Torin", "Strike true, claim the hoard, and let the Deep Anvil ring again."]],
          post: [["Thane Torin", "The vein is ours, the kegs are tapped, and O'Neill's gets the first barrel."], ["Narrator", "The Hold drinks deep tonight — and pays its tab in gold."]] },
      ] },
    lizardfolk: { name: "Scales of the Bayou", blurb: "The water keeps its own counsel, and the Sunscales never forget a trespass.",
      ch: [
        { m: "mire", foe: "undead", diff: "apprentice", title: "Shackles in the Reeds",
          pre: [["Narrator", "Mist curls over the Mire of Lost Lanterns, where the Hollow Court has caged a scout who knows the secret channels."], ["Chieftain Vex", "No bone-lord keeps cages in our waters. Wade the reeds, break the lock, and bring her home."]],
          post: [["Chieftain Vex", "The reeds remember who walks gently. Our skiffmen are watching the river bends now."], ["Narrator", "Upstream, the Hearthguard have blockaded the sunken ford."]] },
        { m: "ford", foe: "humans", diff: "adventurer", flip: true, title: "Crossing the Sunken Ford",
          pre: [["Bayou Skiffman", "Our reed-herb barge has to cross the Millrace before sundown, and human shields hold the bridge."], ["Chieftain Vex", "Water slows their boots, not ours. Guide the cart through and leave them splashing."]],
          post: [["Bayou Skiffman", "Herbs are dry and the broth pot's steaming!"], ["Narrator", "Smoke from the kettle drifts across the lake — drawing goblin scavengers to Lantern Isle."]] },
        { m: "isle", foe: "goblins", diff: "adventurer", title: "Lanterns Over the Bayou",
          pre: [["Chieftain Vex", "Tinker barges are creeping through the lily-pads toward our island shrine."], ["Bayou Skiffman", "Twelve turns until the high tide washes them back. Hold the causeways and let the water work for us."]],
          post: [["Chieftain Vex", "The tide took their gears and left us quiet water."], ["Narrator", "Quiet, save for a roar in the limestone caves where the Troll King hoards marsh gold."]] },
        { m: "troll", foe: "dragonborn", diff: "legend", title: "Tribute of the Deep Marsh",
          pre: [["Chieftain Vex", "Dragonborn march on the Troll King's caves. Fire dries the marsh; we will not let them claim the hills."], ["Chieftain Vex", "Take the King's hoard first, and the bayou stays free."]],
          post: [["Chieftain Vex", "The water runs clear from hill to marsh. Even O'Neill's keeps a kettle of reed broth on the stove for us."], ["Narrator", "Beneath the lantern-light, the bayou rests."]] },
      ] },
    dragonborn: { name: "Embers of the Old Crown", blurb: "Highland flame never dies; it only waits for a worthy oath.",
      ch: [
        { m: "pass", foe: "orcs", diff: "apprentice", title: "Kindling the Crown",
          pre: [["Narrator", "The ancient signal brazier atop Hearthhill has stood cold for a decade. Now Ironjaw drums echo below."], ["Drake-Lord Kael", "Light the beacon and hold the ridge five nights. Let every clan see the Old Crown burn again."]],
          post: [["Drake-Lord Kael", "The flame answers! Our highland heralds ride with coin and tribute."], ["Narrator", "Yet elven bows watch from the Thornwood, uneasy at the smoke."]] },
        { m: "maze", foe: "elves", diff: "adventurer", title: "Smoke in the Thornwood",
          pre: [["Highland Herald", "Greenwood sentries sealed the forest road and cut off our supply column."], ["Drake-Lord Kael", "No tavern, no retreat — push through the thorn-paths with the guard we brought and shatter their outpost."]],
          post: [["Drake-Lord Kael", "The road is open, and our honor unbroken."], ["Narrator", "Across the lake, dwarven ironclads gather to test the Aerie's mettle."]] },
        { m: "isle", foe: "dwarves", diff: "adventurer", title: "Tempest on the Lake",
          pre: [["Drake-Lord Kael", "Dwarven shields march across the four causeways to claim Lantern Isle's storm-forges."], ["Highland Herald", "Twelve turns until the highland wing arrives. Stand fast in thunder and flame."]],
          post: [["Drake-Lord Kael", "Their hammers rang loud, yet our scales held."], ["Narrator", "One last oath remains: the ancient hoard buried beneath the Troll King's caves."]] },
        { m: "troll", foe: "undead", diff: "legend", flip: true, title: "The Hoard of Ash",
          pre: [["Drake-Lord Kael", "The Hollow Court covets the Troll King's gold to raise a cold crown in the hills."], ["Drake-Lord Kael", "Slay the King before the dead reach his throne, and let highland fire warm the realm."]],
          post: [["Drake-Lord Kael", "The Old Crown is reforged in gold and embers. Pour the spiced honey at O'Neill's!"], ["Narrator", "Highland banners fly proudly beside the tavern hearth."]] },
      ] },
    goblins: { name: "The Midnight Heist", blurb: "If it shines and isn't bolted down—or even if it is—the Tinker Guild wants a look.",
      ch: [
        { m: "ford", foe: "humans", diff: "apprentice", flip: true, title: "The Great Cheese Caper",
          pre: [["Narrator", "Somewhere near the Millrace, a prize wagon of aged tavern cheese just rolled off on its own. Mostly."], ["Tinker Boss Zik", "Hey, it wasn't chained down! Get our 'borrowed' cart across the ford before the Hearthguard catch up!"]],
          post: [["Tinker Boss Zik", "Clean getaway! The Guild Fence already moved three wheels and split the shinies."], ["Narrator", "Only one snag: Zik's best lookout got nabbed in the Mire while scouting the next job."]] },
        { m: "mire", foe: "lizardfolk", diff: "adventurer", title: "Sprung from the Bog",
          pre: [["Guild Fence", "Bad news, Boss — our scout's locked up in the Mire of Lost Lanterns, and the Sunscales are watching the reeds."], ["Tinker Boss Zik", "Nobody cages a Tinker! Bust the lock, grab our pal, and leg it back to the tavern!"]],
          post: [["Tinker Boss Zik", "Back in one piece and smelling like swamp-moss!"], ["Narrator", "With the crew reunited, Zik unfolds a scribbled map to a dwarven vault-post in the Thornwood."]] },
        { m: "maze", foe: "dwarves", diff: "adventurer", flip: true, title: "Shortcuts Through the Thorns",
          pre: [["Tinker Boss Zik", "The dwarves stashed a blueprint chest in the middle of the Thornwood Maze. No tavern out here — just us and our gadgets."], ["Guild Fence", "Smash their post, pocket the sprockets, and try not to trip on the roots."]],
          post: [["Tinker Boss Zik", "Jagged Tinkering blueprints! Every wrench in the Guild just got deadlier."], ["Narrator", "Now for the job every goblin dreams about: the Troll King's mountain of gold."]] },
        { m: "troll", foe: "humans", diff: "legend", title: "The Ultimate Score",
          pre: [["Tinker Boss Zik", "The Moss Troll King is snoozing on the biggest pile of gold in the world, and the Hearthguard think it's theirs!"], ["Tinker Boss Zik", "Topple the King first, scoop the hoard, and buy O'Neill's out of skewers!"]],
          post: [["Tinker Boss Zik", "WE DID IT! Greatest heist in history — and we're even tipping the barkeep!"], ["Narrator", "At O'Neill's, the Tinker Guild keeps a corner booth stocked with mystery skewers and shiny gears."]] },
      ] },
  };
  const SKEY = "onyx-story-v1";
  function sprog() { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } }
  function sprogSet(f, n) { try { const p = sprog(); p[f] = Math.max(p[f] || 0, n); localStorage.setItem(SKEY, JSON.stringify(p)); } catch (e) {} }
  let storyFac = null;
  function renderStory() {
    const p = sprog(); if (!STORY[storyFac]) storyFac = STORY[myFac()] ? myFac() : "humans";
    if (window.OnyxHub && window.OnyxHub.render) {
      window.OnyxHub.render({ slSaved: slAnySaved(), STORY, FAC, MDEF, DIFF, HCL, HCLS, MAGE_ELEMS, DTN, foeText, storyFac, prog: p, myCls, myHeroElem, playSfx: (s) => Snd.play(s) });
    }
  }
  function playScene(lines, title, meta) {
    if (window.OnyxScene && window.OnyxScene.play) return window.OnyxScene.play(lines, title, meta);
    return new Promise((res) => {
      const sc = $("#scene"); if (!sc || !lines || !lines.length) { res(); return; }
      let i = 0;
      const draw = () => { const [who, txt] = lines[i]; $("#sc-title").textContent = title || ""; $("#sc-who").textContent = who; $("#sc-txt").textContent = txt; $("#sc-next").textContent = i < lines.length - 1 ? "Next" : "Continue"; };
      const done = () => { sc.hidden = true; sc.onclick = null; document.removeEventListener("keydown", key, true); res(); };
      const next = () => { i++; if (i >= lines.length) done(); else draw(); };
      const key = (e) => { if (sc.hidden) return; if (e.key === "Escape") { e.preventDefault(); done(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); } };
      sc.onclick = (e) => { if (e.target.closest("#sc-skip")) { done(); return; } next(); };
      document.addEventListener("keydown", key, true);
      sc.hidden = false; draw();
    });
  }
  async function startStory(f, i) {
    const c = STORY[f] && STORY[f].ch[i]; if (!c) return;
    const p = sprog();
    const hub = window.OnyxHub ? window.OnyxHub.prepareLaunch(f, i, { done: p[f] || 0, defCls: myCls(), defElem: myHeroElem() }) : null;
    show(null); await playScene(c.pre, 'Chapter ' + (i + 1) + ' · ' + c.title, { fac: f, foe: c.foe, m: c.m, chIdx: i, chTitle: c.title, storyName: STORY[f].name, phase: "pre" });
    stopWatch(); newMission(c.m, { fac: f, foe: c.foe, diff: c.diff, flip: !!c.flip, i, title: c.title, hub }); show(null); await boot(false);
    if (hub && window.OnyxHub) {
      const buffs = window.OnyxHub.buffSummaryList(hub);
      if (buffs.length) log('<b>O\'Neill\'s Tavern buffs:</b> ' + buffs.join(' · ') + '.', 'good');
    }
    if (G && G.ttMods && G.ttMods.summary && G.ttMods.summary.length) {
      log('<b>Tavern Time (' + G.ttMods.moraleLabel + '):</b> ' + G.ttMods.summary.join(' · ') + '.', 'good');
    }
  }
  async function storyAfter() {
    if (!G || !G.story) return;
    const f = G.story.f, i = G.story.i, c = STORY[f].ch[i];
    if (G.winner === "p") {
      await playScene(c.post, i === STORY[f].ch.length - 1 ? (STORY[f].name + ' · The End') : ('Chapter ' + (i + 1) + ' · ' + c.title), { fac: f, foe: c.foe, m: i === STORY[f].ch.length - 1 ? "tavern" : c.m, chIdx: i, chTitle: c.title, storyName: STORY[f].name, phase: "post", finale: i === STORY[f].ch.length - 1 });
    }
    storyFac = f; renderStory(); show("story");
  }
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
      else if (theirs) log(foeText("The Court has a foot on Hearthhill. Push them off!"), "warn");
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
    if ((G && G.endless && G.endless.mod === "fogless") || (G && Array.isArray(G.muts) && G.muts.includes("fogless")) || (G && G.custom && G.custom.fog === false)) {
      vis.fill(1);
      if (G.explored) G.explored.fill(1);
      fogDirty = true;
      return;
    }
    for (const u of G.units) {
      if (!isFriend(u)) continue;
      const s = st(u).sight;
      for (const t of G.map) if (hexDist(u, t) <= s) { vis[key(t.c, t.r)] = 1; G.explored[key(t.c, t.r)] = 1; }
    }
    for (const c of G.units) if (isCamp(c) && c.ally && sideFriend(c.ally)) {
      const s = c.type === "lodge" ? 5 : 2;
      for (const t of G.map) if (hexDist(c, t) <= s) { vis[key(t.c, t.r)] = 1; G.explored[key(t.c, t.r)] = 1; }
    }
    if (rv19()) for (const v of G.map) if (v.tav && v.owner && sideFriend(v.owner)) {
      const s = v.rmr && v.rmr[v.owner] === G.turn ? 5 : 2; // Rumors: the round it is taken, the regulars tell of everything within 5
      for (const t of G.map) if (hexDist(v, t) <= s) { vis[key(t.c, t.r)] = 1; G.explored[key(t.c, t.r)] = 1; }
    }
    fogDirty = true;
  }
  const seen = (c, r) => !!vis[key(c, r)];
  const unitSeen = (u) => isFriend(u) || (seen(u.c, u.r) && spotOk(u, team(me()))) || (isCamp(u) && !!(G.explored && G.explored[key(u.c, u.r)]));

  // ---------------- movement ----------------
  function reach(u) {
    const S = st(u), best = new Map(), prev = new Map(), start = key(u.c, u.r), tw = new Set(), elf = facOf(u.side) === "elves", liz = rv14() && facOf(u.side) === "lizardfolk", fly = rv5() && !!ub(u.side, u.type).fly, air = new Set();
    best.set(start, 0);
    const lcw = G.lc && G.rv >= 18 && lcSurv(u) && !isBld(u) ? (svC(u) === "swampguide" ? 2 : clsOf(u.side) === "swampguide" ? 1 : 0) : 0;
    const zoc = G.lc && G.rv >= 18 && isZ(u) ? G.units.filter((x) => svC(x) === "riotcop" && lcSurv(x)) : null;
    const q = [[0, u.c, u.r]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, c, r] = q.shift();
      if (d > best.get(key(c, r))) continue;
      for (const [nc, nr] of nbrs(c, r)) {
        const t = tileAt(nc, nr); let cost = fly ? 1 : elf && t.t === "f" ? 1 : liz && WET[t.t] ? 1 : TER[t.t].cost;
        if (cost < 9 && u.type === "hero" && hasPerk(u, "swiftstep")) cost = 1;
        if (lcw && LC_WET[t.t] && (lcw === 2 || t.t !== "w")) cost = 1;
        if (cost > 9) continue;
        const o0 = unitAt(nc, nr), o = o0 && o0.tw ? byId(o0.tw) || o0 : o0;
        const nd = d + cost, k = key(nc, nr);
        if (fly && (TER[t.t].cost > 9 || (o && o.type === "wall"))) {
          if (nd <= S.mv && !(best.has(k) && best.get(k) <= nd)) { best.set(k, nd); prev.set(k, key(c, r)); air.add(k); q.push([nd, nc, nr]); }
          continue;
        }
        if (o && (team(o.side) !== team(u.side) || isBld(o))) {
          if (o.type === "watch" && o.side === u.side && !o.g && (u.type === "bow" || u.type === "mage" || (G.lc && G.rv >= 18 && /^sv_(soldier|sniper|hunter|preacher|demolition)$/.test(u.type))) && nd <= S.mv && !(best.has(k) && best.get(k) <= nd)) { best.set(k, nd); prev.set(k, key(c, r)); tw.add(k); }
          continue;
        }
        if (nd > S.mv) continue;
        if (best.has(k) && best.get(k) <= nd) continue;
        best.set(k, nd); prev.set(k, key(c, r)); if (!(zoc && zoc.length && zoc.some((x) => hexDist(x, { c: nc, r: nr }) === 1))) q.push([nd, nc, nr]);
      }
    }
    const res = new Map();
    for (const [k, d] of best) { if (k === start || air.has(k)) continue; const c = k % COLS, r = (k / COLS) | 0; if (!unitAt(c, r) || tw.has(k)) res.set(k, d); }
    return { res, prev, start };
  }
  function pathTo(info, k) { const p = []; let cur = k; while (cur !== undefined && cur !== info.start) { p.unshift(cur); cur = info.prev.get(cur); } return p.map((kk) => ({ c: kk % COLS, r: (kk / COLS) | 0 })); }
  function canTarget(a, d) {
    if (G.lc && !lcCanShoot(a, d)) return false;
    if (team(d.side) === team(a.side) || d.tw || d.peace || isCamp(d)) return false;
    if (d.hid && hidFrom(d, team(a.side))) return false;
    if (isFriend(a) && (!seen(d.c, d.r) || !spotOk(d, team(a.side)))) return false;
    if (facOf(d.side) === "elves" && !isBld(d) && hexDist(a, d) > 2 && tileAt(d.c, d.r).t === "f") return false;
    return hexDist(a, d) <= effRange(a);
  }
  function targetsFrom(a) {
    const L = G.units.filter((d) => canTarget(a, d));
    if (a.taunt) { const T = byId(a.taunt.id); if (T && L.includes(T)) return [T]; }
    return L;
  }

  // ---------------- animation & effects ----------------
  const FX = { float: [], shots: [], rings: [], chairs: [], slashes: [], ghosts: [] };
  const J = window.OnyxJuice || null; // js/juice.js: idle, hop, hit-stop, shake, floating numbers, particles (presentation only)
  function tween(ms, fn) {
    return new Promise((res) => {
      if (window.__onyxNoAnim || ms <= 0) { fn(1); res(); return; }
      const t0 = performance.now();
      (function step(now) { const t = Math.min(1, Math.max(0, (now - t0) / ms)); fn(t); if (t < 1) requestAnimationFrame(step); else res(); })(t0);
    });
  }
  function floatText(c, r, text, col, big, kind) {
    const p = center(c, r);
    if (/^\+\d+ gold/.test(text)) { text = text.replace(" gold", "g"); kind = kind || "gold"; }
    const r3 = R3(); if (r3) { r3.float(c, r, text, col, big, kind); return; }
    if (J) { J.float(p.x, p.y - 18, text, col, big, kind); return; }
    FX.float.push({ x: p.x, y: p.y - 18, text, col: col || "#f0d48e", t0: performance.now(), dur: big ? 1500 : 1100, big });
  }
  function ring(c, r, col) { const r3 = R3(); if (r3) r3.ring(c, r, col); const p = center(c, r); FX.rings.push({ x: p.x, y: p.y, col, t0: J ? J.clock() : performance.now(), dur: 700 }); }
  // presentation for a landed blow: sparks + slash, white flash, hit-stop on crits and kills, then a damped shake (a battle scene already did its own)
  // 7.0: Crisp antique-gold weapon slash arcs & impact sparks (0% red, zero shadowBlur)
  const SLASH_FX = [];
  const GLEAM_AT = {}; // 7.1: last shimmer spawn per Hero / relic-bearer
  function addSlashFx(x, y, ang, crit) {
    const sparks = [];
    const n = crit ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const sa = ang + (Math.random() - 0.5) * 1.9;
      sparks.push({ a: sa, v: 18 + Math.random() * (crit ? 28 : 18), sz: crit ? 2.4 : 1.8 });
    }
    SLASH_FX.push({ x, y, ang, crit: !!crit, t0: performance.now(), dur: crit ? 340 : 250, sparks });
  }
  async function juiceHit(a, d, crit, dead, scened) {
    const A = center(a.c, a.r), D = center(d.c, d.r);
    addSlashFx(D.x, D.y - 10, Math.atan2(D.y - A.y, D.x - A.x), crit || dead);
    if (!J || !J.on() || scened) return;
    const big = isBld(a) && (a.type === "keep" || a.type === "bastion") || a.type === "siege";
    J.hit(D.x, D.y - 12, A.x, A.y - 12, { crit, kill: dead, siege: big, foe: !isFriend(d) });
    // 7.1: spellcasters (mages, healers, sages) loose a spinning rune circle as they cast
    if (J.rune && (a.type === "mage" || a.type === "sage" || (a.type === "hero" && ["mage", "healer", "summoner"].includes(clsOf(a.side))))) J.rune(A.x, A.y + 4, isFriend(a) ? "#7fe3a2" : "#c4a0ec", 30);
    d.flash = performance.now() + (crit || dead ? 200 : 130);
    if (crit || dead) await J.hitStop(crit && dead ? 90 : crit ? 80 : 68);
    J.shake(big ? 6 : crit ? 5 : dead ? 4 : 1.6);
  }
  function paceWait(extra) {
    const ms = window.__onyxNoAnim ? 0 : (pace === "fast" ? 180 : 750) + (extra || 0);
    return sleep(ms);
  }
  function isOnScreen(x, y) {
    const s = toScreen(x, y), w = (board && board.clientWidth) || window.innerWidth || 390, h = (board && board.clientHeight) || window.innerHeight || 844;
    return s.x >= -48 && s.x <= w + 48 && s.y >= -48 && s.y <= h + 48;
  }
  function hitStagger(d, from) {
    if (!d || isBld(d) || window.__onyxNoAnim || (J && !J.on())) return;
    const D = center(d.c, d.r);
    let dx = 1, dy = 0;
    if (from) {
      const A = center(from.c, from.r);
      const vx = D.x - A.x, vy = D.y - A.y, len = Math.hypot(vx, vy) || 1;
      dx = vx / len; dy = vy / len;
    }
    d.stx = dx * 9.5; d.sty = dy * 6.5; d.stT0 = performance.now(); d.stDur = 210;
    d.flash = Math.max(d.flash || 0, performance.now() + 180);
  }
  function spawnDefeatGhost(d) {
    if (!d || isBld(d) || G.lc || window.__onyxNoAnim || (J && !J.on()) || !window.OnyxFigs) return;
    const Q = center(d.c, d.r);
    if (!isOnScreen(Q.x, Q.y)) return;
    const D = figDesc(d.cl || d.side, d.type, d.peace);
    const ichor = ["skel", "wight", "wolf", "troll", "trollking"].includes(d.type) || facOf(d.side) === "undead";
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + (Math.random() - 0.5) * 0.45;
      pts.push({ vx: Math.cos(a) * (10 + Math.random() * 18), vy: ichor ? (Math.sin(a) * 14 - 8) : (-16 - Math.random() * 26), sz: 1.6 + Math.random() * 2.2, ph: Math.random() * 0.25 });
    }
    FX.ghosts.push({ D, r: figR(d), x: Q.x, y: Q.y - 2, flip: faceFlip(d, D), turn: faceTurn(d, D), ichor, t0: J ? J.clock() : performance.now(), dur: 480, pts });
    if (FX.ghosts.length > 10) FX.ghosts.shift();
  }
  async function animMove(u, path, fast) {
    const show = path.some((p) => seen(p.c, p.r)) || isFriend(u) || G.replaying;
    if (!show || window.__onyxNoAnim || (J && !J.on())) return;
    // 7.9.3: skip off-screen AI walk animations so AI turns stay snappy on mobile
    if (!isMine(u) && !G.replaying) {
      const startP = center(u.c, u.r);
      const anyVis = isOnScreen(startP.x, startP.y) || path.some((p) => { const q = center(p.c, p.r); return isOnScreen(q.x, q.y); });
      if (!anyVis) return;
    }
    const fl = !!ub(u.side, u.type).fly;
    const basePlan = J ? J.walkPlan(path.length, fast || pace === "fast", fl) : { step: fast || pace === "fast" ? 90 : (isMine(u) && !G.replaying ? 115 : 150), hop: 8 };
    // Cap total AI march time at 280 ms so multi-hex AI moves never drag
    const stepMs = (!isMine(u) && !G.replaying) ? Math.max(45, Math.min(basePlan.step, Math.floor(280 / Math.max(1, path.length)))) : basePlan.step;
    const hop = fl ? 4 : Math.max(8, basePlan.hop || 8);
    const r3 = R3(); if (r3) { await r3.move(u, path, stepMs); return; }
    let prev = center(u.c, u.r);
    if (J) J.stats.walks++;
    for (const p of path) {
      const nx = center(p.c, p.r), from = prev;
      Snd.play("step");
      const mdir = Math.atan2(nx.y - from.y, nx.x - from.x);
      const lDir = nx.x >= from.x ? 1 : -1;
      if (J) J.dust(from.x, from.y, fl ? null : { dir: mdir });
      await tween(stepMs, (t) => {
        const e = t * t * (3 - 2 * t);
        u.ax = from.x + (nx.x - from.x) * e;
        u.ay = from.y + (nx.y - from.y) * e - Math.sin(t * Math.PI) * hop;
        u.wk = fl ? undefined : t;
        u.lean = fl ? lDir * 0.06 : lDir * Math.sin(t * Math.PI) * 0.11;
      });
      prev = nx;
    }
    if (J) J.dust(prev.x, prev.y, fl ? null : { land: 1 });
    u.wk = undefined;
    u.lean = undefined;
    u.ax = u.ay = undefined;
  }
  function rec(ev) { if (G && G.recording && ev) recEvents.push(ev); }
  // 4.2: board projectiles that match the weapon (gold/ivory tracers, arrows, green acid, a lobbed charge). Returns false for the default orb.
  function drawShot(s) {
    const k = s.kind, t = s.t, dx = s.x1 - s.x0, dy = s.y1 - s.y0;
    if (k === "gun") {
      const x = s.x0 + dx * t, y = s.y0 + dy * t, tx = s.x0 + dx * Math.max(0, t - 0.4), ty = s.y0 + dy * Math.max(0, t - 0.4);
      if (t < 0.35) { const a = 1 - t / 0.35, g = ctx.createRadialGradient(s.x0, s.y0, 0, s.x0, s.y0, 16); g.addColorStop(0, "rgba(255,248,220," + a + ")"); g.addColorStop(1, "rgba(255,226,150,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x0, s.y0, 16, 0, 7); ctx.fill(); }
      const g2 = ctx.createLinearGradient(tx, ty, x, y); g2.addColorStop(0, "rgba(240,212,142,0)"); g2.addColorStop(1, "rgba(255,248,224,1)");
      ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = g2; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
      return true;
    }
    const arc = k === "lob" ? 70 : k === "acid" ? 34 : k === "arrow" || k === "bolt" ? 20 : 30;
    const P = (q) => [s.x0 + dx * q, s.y0 + dy * q - Math.sin(q * Math.PI) * arc];
    const [x, y] = P(t), [x2, y2] = P(Math.min(1, t + 0.02)), ang = Math.atan2(y2 - y, x2 - x);
    if (k === "arrow" || k === "bolt") { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = "#e9dcc0"; ctx.lineWidth = k === "bolt" ? 2.6 : 1.8; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(7, 0); ctx.stroke(); ctx.fillStyle = "#f6f0e0"; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5, -3.5); ctx.lineTo(5, 3.5); ctx.fill(); ctx.fillStyle = "#d2ac5c"; ctx.fillRect(-13, -2.5, 4, 5); ctx.restore(); return true; }
    if (k === "acid") { const g = ctx.createRadialGradient(x, y, 0, x, y, 11); g.addColorStop(0, "rgba(200,255,170,1)"); g.addColorStop(0.5, "rgba(140,230,100,0.9)"); g.addColorStop(1, "rgba(120,210,90,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); for (let i = 1; i <= 3; i++) { const [qx, qy] = P(Math.max(0, t - i * 0.06)); ctx.fillStyle = "rgba(150,236,110," + (0.5 - i * 0.12) + ")"; ctx.beginPath(); ctx.arc(qx, qy, 4 - i, 0, 7); ctx.fill(); } return true; }
    if (k === "lob") { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 9); ctx.fillStyle = "#6b4a2c"; ctx.fillRect(-6, -3, 12, 6); ctx.restore(); const g = ctx.createRadialGradient(x + 6, y - 4, 0, x + 6, y - 4, 8); g.addColorStop(0, "rgba(255,244,200,1)"); g.addColorStop(1, "rgba(255,214,130,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 6, y - 4, 8, 0, 7); ctx.fill(); return true; }
    return false;
  }
  async function lunge(a, d) {
    if (window.__onyxNoAnim || (J && !J.on())) return;
    const A = center(a.c, a.r), D = center(d.c, d.r);
    if (!isMine(a) && !G.replaying && !isOnScreen(A.x, A.y) && !isOnScreen(D.x, D.y)) return;
    const r3 = R3(); if (r3) { const rngd = effRange(a) > 1 && hexDist(a, d) > 1 && !reachU(a); return r3.attack(a, d, rngd ? motionOf(a, d) : "melee"); }
    const isAi = !isMine(a) && !G.replaying;
    if (effRange(a) > 1 && hexDist(a, d) > 1 && !reachU(a)) {
      const kind = motionOf(a, d), shot = { x0: A.x, y0: A.y - 16, x1: D.x, y1: D.y - 14, t: 0, side: a.side, kind };
      FX.shots.push(shot);
      if (kind === "gun") Snd.play("gun"); else if (kind === "acid") Snd.play("acid"); else if (kind === "arrow" || kind === "bolt") Snd.play("arrow");
      const dur = isAi ? 165 : (kind === "gun" ? 140 : kind === "lob" ? 360 : kind === "acid" ? 260 : 220);
      await tween(dur, (t) => (shot.t = t));
      const si = FX.shots.indexOf(shot); if (si >= 0) FX.shots.splice(si, 1);
      const iCol = (rv21() && a.elem && ELEM_COL[a.elem]) ? ELEM_COL[a.elem] : kind === "acid" ? "#96ec6e" : "#f6e7b4";
      ring(d.c, d.r, iCol); ring(d.c, d.r, "#d2ac5c");
      hitStagger(d, a);
      if (J && J.shake) J.shake(kind === "lob" ? 6 : 3.5);
      if (kind === "lob") Snd.play("boom");
    } else {
      const lDir = D.x >= A.x ? 1 : -1;
      let impacted = false;
      const dur = isAi ? 155 : 210;
      await tween(dur, (t) => {
        let k, hop;
        if (t < 0.22) {
          const p = t / 0.22; k = -0.14 * Math.sin(p * Math.PI * 0.5); hop = 0; a.lean = -lDir * 0.10 * p;
        } else if (t < 0.55) {
          const p = (t - 0.22) / 0.33; k = -0.14 + 0.70 * (p * (2 - p)); hop = Math.sin(p * Math.PI) * 6.5; a.lean = lDir * 0.16 * p;
        } else {
          const p = (t - 0.55) / 0.45; k = 0.56 * (1 - p * p); hop = 0; a.lean = lDir * 0.16 * (1 - p);
        }
        a.ax = A.x + (D.x - A.x) * k;
        a.ay = A.y + (D.y - A.y) * k - hop;
        if (!impacted && t >= 0.50) {
          impacted = true;
          hitStagger(d, a);
          FX.slashes.push({ x: D.x, y: D.y - 12, ang: Math.atan2(D.y - A.y, D.x - A.x), dir: lDir, t0: J ? J.clock() : performance.now(), dur: 190, col: team(a.side) === "e" ? "#d8b4fe" : "#f6dc90" });
        }
      });
      ring(d.c, d.r, "#fff2c2"); ring(d.c, d.r, "#d2ac5c");
      if (J && J.shake) J.shake(4);
      a.lean = undefined;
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
    b.classList.toggle("bq", !!(G && multiSeat() && G.side === "q")); // 7.2.1: Player 2's turn banner in sapphire blue
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
    return sleep(ms || 1100);
  }

  // ---------------- battle scenes (js/battle.js) ----------------
  // Settings: "on" (every attack), "key" (heroes and critical hits only), "off". Speed 1 or 2. Saved on this device.
  let scenes = "on", sceneSpd = 1;
  try { const v = localStorage.getItem("onyx-scenes"); if (v === "off" || v === "key") scenes = v; if (localStorage.getItem("onyx-scene-speed") === "2") sceneSpd = 2; } catch (e) {}
  const SCN_LBL = { on: "Battle scenes: On", key: "Battle scenes: Heroes & crits", off: "Battle scenes: Off" };
  function setScenes(v, spd) {
    scenes = v === "off" || v === "key" ? v : "on"; if (spd) sceneSpd = spd === 2 ? 2 : 1;
    try { localStorage.setItem("onyx-scenes", scenes); localStorage.setItem("onyx-scene-speed", String(sceneSpd)); } catch (e) {}
    document.querySelectorAll(".scenes-label").forEach((x) => (x.textContent = SCN_LBL[scenes]));
    document.querySelectorAll(".sspeed-label").forEach((x) => (x.textContent = sceneSpd === 2 ? "Scene speed: ×2" : "Scene speed: Normal"));
  }
  function sceneWanted(a, d, crit) {
    if (window.__onyxNoAnim || !window.OnyxBattle || scenes === "off" || !G || G.over) return false;
    if (document.hidden) return false;
    if (scenes === "key") return !!crit || a.type === "hero" || d.type === "hero";
    return true;
  }
  function sceneMotion(a, d) {
    if (isBld(a)) return a.type === "keep" || a.type === "bastion" ? "ballista" : a.type === "drum" ? "throw" : a.type === "thorn" || a.type === "venom" ? "arrow" : a.type === "obelisk" || a.type === "coil" ? "spell" : "tower";
    const b = ub(a.side, a.type), f = facOf(a.side), far = hexDist(a, d) > 1;
    if (a.type === "siege") return f === "elves" || f === "dragonborn" ? "ballista" : f === "undead" ? "cart" : "siege";
    if (b.magic || (a.type === "hero" && (clsOf(a.side) === "mage" || clsOf(a.side) === "healer") && far)) return "spell";
    if (far && effRange(a) > 1 && !reachU(a)) return a.type === "bow" && f === "orcs" ? "throw" : a.type === "slinger" ? "sling" : a.type === "bow" && (f === "humans" || f === "dwarves" || f === "goblins") ? "bolt" : "arrow";
    if (b.fly) return "swoop";
    if (a.type === "rider") return "charge";
    return "melee";
  }
  const GLOW = { humans: "255,190,110", elves: "214,236,255", orcs: "169,226,255", undead: "195,155,255", dwarves: "246,206,120", lizardfolk: "182,240,160", dragonborn: "207,230,255", goblins: "160,240,230" };
  function sceneArt(u) {
    if (G && G.lc) { const S0 = lcScene(u); if (S0) return S0; }
    if (MINI_IMG[u.type] && Art.images[MINI_K[u.type]]) { const im = Art.images[MINI_K[u.type]], dh = u.type === "momba" ? 62 : 56, dw = (dh * im.width) / im.height, S = { img: im, ox: dw / 2, oy: dh * 0.97, dw, dh }; return () => S; }
    if (isBld(u) && (UT[u.type].tt && window.OnyxFigs && OnyxFigs.has(u.type, facOf(u.side)) || ((u.type === "barracks" || u.type === "cturret") && window.OnyxFigs))) {
      const D = { ...figDesc(u.side, u.type), noBase: true };
      return (v) => OnyxFigs.sprite(D, 21, Math.min(8, 3 * Math.min(2, window.devicePixelRatio || 1) * 1.2), v || null);
    }
    if (isBld(u)) {
      const mk = () => {
        let c;
        if (u.type === "heart") c = team(u.side) === "p" && Art.images.tavern ? tavernStill() : team(u.side) === "p" && Art.images.logo ? Art.images.logo : Art.spire(70, 2);
        else if (u.type === "wall") c = Art.wallSprite(u.side, 2); else if (u.type === "watch" || UT[u.type].tt) c = Art.towerSprite(u.side, 2); else c = Art.plaque(u.side, glyphOf(u), 27, 2);
        const w = c.w || (c.width / 2), h = c.h || (c.height / 2), k = Math.min(60 / w, 66 / h);
        return { img: c, dw: w * k, dh: h * k };
      };
      const A = mk(), S = { img: A.img, ox: A.dw / 2, oy: A.dh * 0.92, dw: A.dw, dh: A.dh };
      return () => S;
    }
    const D = { ...figDesc(u.cl || u.side, u.type, u.peace), noBase: true }, r = u.type === "trollking" ? 26 : 21; // scenes stand the figure on the painted ground
    return (v) => window.OnyxFigs ? OnyxFigs.sprite(D, r, Math.min(8, 3 * Math.min(2, window.devicePixelRatio || 1) * 1.2), v || null) : null;
  }
  // 4.2: what a strike looks like: guns fire tracers, bows arrows, spitters acid, thrown charges lob and blast
  let curMot = null;
  const ABMOT = { bomb: "lob", lcdyn: "lob", lcbig: "lob", lcflash: "lob" };
  function motionOf(a, d) {
    if (curMot && a === curMotU) return curMot;
    if (G && G.lc && typeof lcMotion === "function") { const m = lcMotion(a, d); if (m) return m; }
    if (a.type === "cturret") return "bolt";
    return sceneMotion(a, d);
  }
  let curMotU = null;
  async function battleScene(a, d, R) {
    const speed = (pace === "fast" ? 2 : 1) * sceneSpd * (R.o.pen || R.o.half || R.o.plus || R.o.quick ? 1.7 : 1) * (isBot(a.side) && !isFriend(a) ? 1.3 : 1);
    const unitInfo = (u, hp0, hp1) => { const eqT = u.type === "hero" && isMine(u) && window.OnyxHall && OnyxHall.equippedTitle ? OnyxHall.equippedTitle() : ""; return { name: uname(u), sub: eqT ? (eqT + " · " + roleTxt(u)) : roleTxt(u), goldSub: !!eqT, team: u.side === "n" || u.peace ? "n" : team(u.side), seat: u.side, mhp: u.mhp, hp0: Math.max(0, hp0), hp1: Math.max(0, hp1), art: sceneArt(u), face: natFace(u), big: u.type === "momba" || u.type === "troll" || u.type === "trollking" || u.type === "brute" }; };
    const after = d.hp - (R.hit ? R.dmg : 0);
    const info = {
      a: unitInfo(a, a.hp, a.hp), d: unitInfo(d, d.hp, after), kind: R.kind, dmg: R.dmg, crit: R.crit, killed: R.hit && after <= 0,
      motion: motionOf(a, d), terrain: { a: isBld(a) ? "t" : tileAt(a.c, a.r).t, d: isBld(d) ? "t" : tileAt(d.c, d.r).t }, wx: rv7() ? wxNow() : null, bfWx: bfWeather(), speed,
      glow: GLOW[facOf(a.side)] || "255,214,140", fallText: isBld(d) ? "Destroyed" : d.type === "hero" ? "Falls!" : "Defeated",
      sfx: (n) => Snd.play(n),
      roll: R.roll, need: Math.max(1, (R.ac || 0) - (R.bonus || 0)), bonus: R.bonus, ac: R.ac, auto: R.auto, adv: R.adv, r1: R.r1, r2: R.r2, tint: R.tint,
      parry: !!R.py, hold: !!(R.ct && !(R.hit && after <= 0)),
    };
    // 4.3: the scene paints the strike by damage type, and the dead and the monstrous fall as green ichor instead of gold dust
    try { info.dt = rv16() || G.lc ? dtOf(a, R.o) : null; } catch (e) { info.dt = null; }
    if (!info.dt) info.dt = info.motion === "acid" ? "acid" : info.motion === "spell" ? "light" : ["arrow", "bolt", "gun", "sling"].includes(info.motion) ? "pierce" : "slash";
    info.d.ichor = !!(G.lc && d.side === "e") || facOf(d.side) === "undead" || ["skel", "wight", "troll", "trollking", "wolf", "swolf"].includes(d.type);
    if (OnyxBattle.setLc) OnyxBattle.setLc(!!G.lc);
    if (window.__onyxForceDt) info.dt = window.__onyxForceDt; // test hook
    window.__onyxLastScene = { dt: info.dt, a: info.a.name, d: info.d.name, kind: info.kind, dmg: info.dmg, hp0: info.d.hp0, hp1: info.d.hp1, killed: info.killed, motion: info.motion, terrain: info.terrain, speed };
    try {
      // painted backdrops stream in the background; give the two we need a brief moment, else the drawn scenery stands in
      if (OnyxBattle.prime) { OnyxBattle.prime([info.terrain.a, info.terrain.d]); for (let i = 0; i < 8 && !(OnyxBattle.bgReady(info.terrain.a) && OnyxBattle.bgReady(info.terrain.d)); i++) await new Promise((r) => setTimeout(r, 50)); }
      await OnyxBattle.play(info);
      // rules v12: the defender answers in the same scene, mirrored so each piece keeps its side of the screen
      if (R.ct && !info.killed && OnyxBattle.active === false) {
        const K = R.ct, aAfter = a.hp - (K.hit ? K.dmg : 0);
        const info2 = {
          a: unitInfo(d, after, after), d: unitInfo(a, a.hp, aAfter), kind: K.kind, dmg: K.dmg, crit: K.crit, killed: K.hit && aAfter <= 0,
          motion: motionOf(d, a), terrain: { a: isBld(d) ? "t" : tileAt(d.c, d.r).t, d: isBld(a) ? "t" : tileAt(a.c, a.r).t }, wx: info.wx, bfWx: info.bfWx, speed: speed * 1.15,
          glow: GLOW[facOf(d.side)] || "255,214,140", fallText: a.type === "hero" ? "Falls!" : "Defeated", sfx: info.sfx,
          roll: K.roll, need: Math.max(1, (K.ac || 0) - (K.bonus || 0)), bonus: K.bonus, ac: K.ac, auto: K.auto, tint: K.tint,
          parry: !!K.py, mirror: true, chained: true, title: "Counterattack!",
        };
        window.__onyxLastScene.ctr = { a: info2.a.name, d: info2.d.name, kind: info2.kind, dmg: info2.dmg, parry: info2.parry, killed: info2.killed };
        await OnyxBattle.play(info2);
      }
    } catch (e) { if (window.__figErr) window.__figErr.push("scene " + e.message); }
    if (info.hold && OnyxBattle.close) OnyxBattle.close();
  }

  // ---------------- combat ----------------
  // ---- combat math (pure: also drives the Combat Preview)
  const NOCTR = { siege: 1, cook: 1, forager: 1, cart: 1 };
  const PARRYT = { shield: 1, sellsword: 1, axeman: 1, brute: 1, polearm: 1, sgolem: 1 };
  const boonOf = (u) => (u && u.side !== "n" && G.P[u.side] && G.P[u.side].boon) || null;
  function critOf(a, BA) { let c = rv5() && BA.crit ? BA.crit : 20; if (rv12() && !isBld(a) && hasBoon(a.side, "crit")) c -= 1; if (a && a.type === "hero" && a.side === "p" && G && G.ttMods && G.ttMods.pipFirstStrike && !a._pipUsed) c -= 1; if (a && a.type === "hero" && hasPerk(a, "lucky")) c = Math.min(c, 19); return c; }
  function canParryT(u) { if (u.type === "shield" && rv14() && facOf(u.side) === "goblins") return false; return !!(PARRYT[u.type] || (u.type === "hero" && ["warrior", "healer"].includes(clsOf(u.side) || "warrior"))); }
  function canParry(d, a, C) { return rv12() && !isBld(d) && !isBld(a) && !C.rngd && !C.BA.magic && canParryT(d); }
  function atkCalc(a, d, o) {
    o = o || {};
    const A = st(a), D = st(d), ta = tileAt(a.c, a.r), td = tileAt(d.c, d.r);
    const BA = ub(a.side, a.type), BD = ub(d.side, d.type), rngd = A.rng > 1 && !BA.reach;
    let bonus = A.atk; const notes = [];
    if (rngd && ta.t === "h" && !isBld(a)) { bonus += 1; notes.push("high ground"); }
    if (rngd && hexDist(a, d) === 1 && !isBld(a)) { bonus -= 2; notes.push("point-blank"); }
    if (o.pen) { bonus -= o.pen; notes.push("spread"); }
    if (o.counter) { bonus -= 2; notes.push("counter"); }
    if (o.ow) { bonus -= 2; notes.push("overwatch"); }
    if (facOf(a.side) === "orcs" && !isBld(a) && a.hp * 2 <= a.mhp) { bonus += 2; notes.push("fury"); }
    if (rv5() && BA.siege && !isBld(d)) { bonus -= BA.siege; notes.push("siege vs troops"); }
    if (rv5() && BD.fly && rngd && !isBld(a)) { bonus += 2; notes.push("flyer in the open"); }
    if (rv8() && !isBld(a) && hasUp(a.side, "stage")) { const hh = heart(a.side); if (hh && hexDist(a, hh) <= 2) { bonus += 1; notes.push("the stage"); } }
    if (rv7() && !isBld(a) && a.side !== "n") { const W = wxNow(), fa = facOf(a.side);
      if (!W.night && W.w === "clear" && fa === "undead") { bonus -= 1; notes.push("sunlight"); }
      if (!W.night && W.w === "clear" && rngd && facOf(d.side) === "humans" && !isBld(d)) { bonus -= 1; notes.push("shields up"); }
      if (W.night && fa === "orcs" && !rngd) { bonus += 1; notes.push("night raid"); }
      if (W.w === "rain" && rngd && !(fa === "lizardfolk" && rv14())) { bonus += fa === "elves" ? 1 : -1; notes.push("rain"); }
      if (W.w === "fog" && fa === "orcs" && unseenBy(a, d)) { bonus += 2; notes.push("ambush"); } }
    if (a.hid && rv15() && !o.counter) { bonus += 2; notes.push("from hiding"); }
    if (bfWeather() === "mist" && rngd && hexDist(a, d) > 2) { bonus -= 1; notes.push("tavern mist"); }
    if (o.acc) bonus += o.acc;
    let ac = D.ac;
    if (td.t === "f" && !isBld(d) && !BA.magic && !(rv5() && BD.fly)) { ac += facOf(d.side) === "elves" ? 3 : 2; notes.push("forest cover"); }
    if (rv12() && boonOf(a) && !isBld(a)) notes.push("troll's boon");
    if (o.ap) { ac -= o.ap; notes.push("armor-piercing"); }
    if (d.buff && d.buff.smoke && (rngd || BA.magic) && !isBld(d)) { ac += 3; notes.push("smoke"); }
    return { A, D, BA, BD, rngd, bonus, ac, notes, critAt: critOf(a, BA) };
  }
  // flat damage added after the dice (charge, fury, night, drum, polearm vs cavalry)
  function dmgMods(a, d, o, C, notes) {
    let x = 0;
    if (charges(a)) { x += 3; notes.push("charge"); }
    if (facOf(a.side) === "orcs" && !isBld(a) && a.type !== "hero" && hexDist(a, d) === 1 && a.hp * 2 <= a.mhp) x += 1;
    if (rv7() && !isBld(a) && facOf(a.side) === "undead" && wxNow().night) x += 1;
    if (o.plus) x += o.plus;
    if (rv11() && !isBld(a) && facOf(a.side) === "orcs" && hexDist(a, d) === 1 && G.units.some((u) => u.type === "drum" && team(u.side) === team(a.side) && hexDist(u, a) === 1)) { x += 1; notes.push("war drum"); }
    if (rv12() && C.BA.vsCav && d.type === "rider") { x += C.BA.vsCav; notes.push("vs cavalry"); }
    if (bfWeather() === "moonlit" && !C.rngd && hexDist(a, d) === 1 && !isBld(a)) {
      const flankers = G.units.filter((u) => u.hp > 0 && !isBld(u) && team(u.side) === team(a.side) && hexDist(u, d) === 1).length;
      if (flankers >= 2) { x += 2; notes.push("moonlit flank"); }
    }
    return x;
  }
  function finishDmg(v, a, d, o, C, notes) {
    if (rv5() && C.BA.siege && isBld(d)) { v *= 2; notes.push("siege"); }
    if (rv16()) { const X = dmgMult(a, d, o); if (X.m !== 1) { v = Math.round(v * X.m); notes.push((X.tag === "weak" ? "weak to " : "resists ") + DTN[X.dt].toLowerCase()); } const U = upOf(d); if (U && U.d && !isBld(d)) { v -= U.d; notes.push("smithy armor"); } }
    if (G.lc) v = lcDmg(v, a, d, o, notes);
    if (d && d.type === "hero" && hasPerk(d, "vanguard") && !d._vgUsed) { v -= 2; d._vgUsed = true; notes.push("vanguard shield"); }
    v = Math.max(1, v);
    if (o.half) v = Math.max(1, Math.ceil(v / 2));
    return v;
  }
  // one swing: roll (or replay) the d20 and the damage. A parry halves a melee hit on a d20 of 17+ (20%).
  function strike(a, d, o, C, R) {
    let r1, r2, roll, dmg, auto, py = false;
    if (R) {
      r1 = R.r1; r2 = R.r2 || 0; roll = R.roll; dmg = R.dmg; auto = R.auto; py = !!R.py;
      if (auto) a.buff.nat20 = false;
    } else {
      r1 = d20(); r2 = o.adv ? d20() : 0;
      roll = o.adv ? Math.max(r1, r2) : r1;
      auto = !!a.buff.nat20;
      if (auto) { roll = 20; a.buff.nat20 = false; }
    }
    const crit = roll >= C.critAt, fumble = roll === 1 && !crit;
    const hit = crit || (!fumble && roll + C.bonus >= C.ac);
    if (!R) {
      dmg = 0;
      if (hit) {
        const [n, sz, b] = o.dice || C.A.dmg, nn = crit ? n * 2 : n;
        for (let i = 0; i < nn; i++) dmg += rand(sz);
        dmg += b;
        if (o.extra) { dmg += rand(6); if (crit) dmg += rand(6); }
        if (o.xd) for (let i = 0; i < (crit ? 2 : 1) * o.xd; i++) dmg += rand(6);
        dmg += dmgMods(a, d, o, C, C.notes);
        dmg = finishDmg(dmg, a, d, o, C, C.notes);
        if (canParry(d, a, C) && rand(20) >= 17) { py = true; dmg = Math.max(1, Math.floor(dmg / 2)); }
      }
    }
    if (charges(a) && C.notes.indexOf("charge") < 0) C.notes.push("charge");
    if (py) C.notes.push("parried");
    return { r1, r2, roll, dmg: hit ? dmg : 0, auto, crit, fumble, hit, py, kind: crit ? "crit" : fumble ? "fumble" : hit ? "hit" : "miss" };
  }
  // rules v12: the defender strikes back once per enemy turn, at -2, if the attacker stands in its own reach
  function canCounter(d, a, o) {
    if (!rv12() || (o && (o.counter || o.pen || o.noCtr || o.ow))) return false;
    if (!G.units.includes(d) || isBld(a) || isBld(d) || isCamp(d) || d.peace || d.captive || d.tw || a.tw) return false;
    if (NOCTR[d.type] || d.stun > 0 || d.ctr) return false;
    if (team(d.side) === team(a.side)) return false;
    const B = ub(d.side, d.type); if (!B.atk || !B.dmg) return false;
    if (facOf(a.side) === "elves" && hexDist(d, a) > 2 && tileAt(a.c, a.r).t === "f") return false;
    return hexDist(d, a) <= effRange(d);
  }
  function hitPct(a, C) {
    if (a.buff && a.buff.nat20) return 100;
    let n = 0;
    for (let r = 1; r <= 20; r++) { const crit = r >= C.critAt, fum = r === 1 && !crit; if (crit || (!fum && r + C.bonus >= C.ac)) n++; }
    return n * 5;
  }
  function dmgSpan(a, d, o, C) {
    if (!C.A.dmg) return [0, 0];
    const [n, sz, b] = C.A.dmg, x = dmgMods(a, d, o, C, []);
    return [finishDmg(n + b + x, a, d, o, C, []), finishDmg(n * sz + b + x, a, d, o, C, [])];
  }
  // Advance Wars style preview: hit chance and damage both ways, before anything is rolled
  function combatPreview(a, d) {
    const C = atkCalc(a, d, {});
    const p = { hit: hitPct(a, C), dmg: dmgSpan(a, d, {}, C), parry: canParry(d, a, C), notes: C.notes.filter((n) => n !== "troll's boon"), ctr: null };
    if (rv16() && C.A.dmg) { const X = dmgMult(a, d, {}); p.notes.push(DTN[X.dt] + (X.tag === "weak" ? " · weak!" : X.tag === "resist" ? " · resisted" : "")); }
    if (canCounter(d, a, {})) { const K = atkCalc(d, a, { counter: true }); p.ctr = { hit: hitPct(d, K), dmg: dmgSpan(d, a, { counter: true }, K), parry: canParry(a, d, K) }; }
    return p;
  }
  async function attack0(a, d, o) {
    o = o || {};
    const C = atkCalc(a, d, o), S = strike(a, d, o, C, o.rec || null);
    if (a && a._hubPint) delete a._hubPint;
    { const A0 = center(a.c, a.r), D0 = center(d.c, d.r); faceTo(a, A0.x, D0.x); faceTo(d, D0.x, A0.x); }
    if (a.hid) a.hid = 0; // striking gives a hidden rogue away
    const notes = C.notes, { bonus, ac } = C, { r1, r2, roll, crit, fumble, hit, auto } = S;
    const dmg = S.dmg;
    // the counter is settled up front (and recorded with the swing) so replays and scenes see both blows
    let K = null, KC = null;
    const RK = o.rec ? o.rec.ct : null;
    if (o.rec ? !!RK : (!hit || d.hp - dmg > 0 || (rv19() && d.fs && !a.fs)) && !(o.stun && hit) && canCounter(d, a, o)) { KC = atkCalc(d, a, { counter: true }); K = strike(d, a, { counter: true }, KC, RK); }
    const show = unitSeen(a) || unitSeen(d);
    let scened = false;
    const kind = S.kind;
    const sgn = bonus >= 0 ? "+" : "−";
    const line = (o.adv ? `${r1} & ${r2}, keep ${roll}` : auto ? "Natural Twenty" : `${roll}`) + ` ${sgn} ${Math.abs(bonus)} = ${roll + bonus} vs AC ${ac}` + (notes.length ? ` <i>(${notes.join(", ")})</i>` : "");
    const verdict = crit ? `Critical! ${dmg} damage` : fumble ? "Fumble!" : hit ? (S.py ? `Parried · ${dmg} damage` : `Hit · ${dmg} damage`) : "Miss";
    rec({ type: "attack", aid: a.id, did: d.id, r1, r2, roll, dmg, auto, adv: !!o.adv, extra: !!o.extra, stun: !!o.stun, pen: o.pen || 0, pin: !!o.pin, ow: !!o.ow, x15: o.weak || o.frail || o.steal || o.exec || o.ap || o.acc ? { weak: o.weak ? 1 : 0, frail: o.frail ? 1 : 0, steal: o.steal || 0, exec: o.exec ? 1 : 0, ap: o.ap || 0, acc: o.acc || 0 } : undefined, py: S.py ? 1 : 0, ct: K ? { r1: K.r1, roll: K.roll, dmg: K.dmg, auto: K.auto, py: K.py ? 1 : 0 } : undefined });
    const tintOf = (u) => (u.side === "f" ? [208, 152, 42] : u.side === "e" ? [128, 72, 214] : u.side === "n" ? [84, 96, 90] : u.side === "q" ? [43, 114, 219] : null);
    if (show) {
      actor = a;
      focus(d.c, d.r);
      const enemyRoll = !isFriend(a) || G.replaying;
      const tint = tintOf(a);
      // a scene that is about to play carries the roll itself, so the result is not spoiled by the dice card
      if (sceneWanted(a, d, crit || (K && K.crit))) { scened = true; await battleScene(a, d, { kind, dmg, crit, hit, o, roll, bonus, ac, r1, r2, auto, adv: !!o.adv, tint, py: S.py, ct: K ? { ...K, bonus: KC.bonus, ac: KC.ac, tint: tintOf(d) } : null }); }
      else {
        await Dice.roll({ value: roll, title: `${uname(a)} <em>vs</em> ${uname(d)}`, line, verdict, kind, quick: pace === "fast" || (!enemyRoll && o.quick), tint });
        await lunge(a, d);
      }
    }
    // rules v19: First Strike (Na'Coby's Gift) lands the counter before the blow it answers
    const fsF = !!(K && rv19() && d.fs && !a.fs);
    const doCounter = async () => {
    // the counterattack lands after the first blow
    if (K && !G.over && G.units.includes(d) && G.units.includes(a)) {
      d.ctr = 1; if (d.hid) d.hid = 0;
      if (show && !scened) {
        const sg = KC.bonus >= 0 ? "+" : "−", kl = (K.auto ? "Natural Twenty" : `${K.roll}`) + ` ${sg} ${Math.abs(KC.bonus)} = ${K.roll + KC.bonus} vs AC ${KC.ac}` + (KC.notes.length ? ` <i>(${KC.notes.join(", ")})</i>` : "");
        const kv = K.crit ? `Critical! ${K.dmg} damage` : K.fumble ? "Fumble!" : K.hit ? (K.py ? `Parried · ${K.dmg} damage` : `Hit · ${K.dmg} damage`) : "Miss";
        await Dice.roll({ value: K.roll, title: `${uname(d)} <em>counters</em> ${uname(a)}`, line: kl, verdict: kv, kind: K.kind, quick: pace === "fast" || o.quick, tint: tintOf(d) });
        await lunge(d, a);
      }
      if (show) floatText(d.c, d.r, "Counter", "#e9d9a6");
      if (K.hit) {
        a.hp -= K.dmg;
        { const s16 = stOf(d.side); if (s16) s16.dmg += K.dmg; }
        if (rv16() && show) { const X = dmgMult(d, a, { counter: true }); if (X.tag) setTimeout(() => floatText(a.c, a.r, X.tag === "weak" ? "Weak!" : "Resisted", X.tag === "weak" ? "#f4cf5a" : "#d6c4ff", false, "tag"), 260); }
        if (lvOn(d) && !isBld(a) && G.units.includes(d)) gainXP(d, Math.max(1, Math.floor(K.dmg / 2)));
        if (K.crit && isFriend(d)) { G.stats.crits++; if (window.OnyxHall) OnyxHall.record("crit"); }
        if (show) { floatText(a.c, a.r, K.crit ? `CRIT -${K.dmg}!` : `-${K.dmg}`, K.crit ? "#f4cf5a" : isFriend(a) ? "#ffd27a" : "#fff4cf", K.crit, K.crit ? "crit" : "dmg"); if (!scened) Snd.play(K.crit ? "crit" : "hit"); else a.flash = performance.now() + 160; await juiceHit(d, a, K.crit, a.hp <= 0, scened); }
        if (K.py && show) { floatText(a.c, a.r, "BLOCKED", "#dfe9ee", true, "block"); if (!scened) Snd.play("parry"); sparkAt(a.c, a.r); if (J) { const Q = center(a.c, a.r); J.parry(Q.x, Q.y - 12); } }
        if (show && (isFriend(a) || isFriend(d))) log(`${uname(d)} strikes back at ${uname(a)} for ${K.dmg}${K.py ? " (parried)" : ""}.`, isFriend(d) ? "good" : "warn");
        if (a.hp <= 0) await kill(a, d);
      } else if (show) { floatText(a.c, a.r, K.fumble ? "FUMBLE" : "MISS", "#d6c4ff", false, "miss"); if (!scened) Snd.play("miss"); }
    }
    };
    if (fsF) { if (show) floatText(d.c, d.r, "First Strike!", "#e6dcff", true, "tag"); await doCounter(); }
    const fsCut = fsF && !G.units.includes(a);
    if (hit && !fsCut) {
      d.hp -= dmg;
      { const s16 = stOf(a.side); if (s16) s16.dmg += dmg; }
      if (rv16() && show) { const X = dmgMult(a, d, o); if (X.tag) setTimeout(() => floatText(d.c, d.r, X.tag === "weak" ? "Weak!" : "Resisted", X.tag === "weak" ? "#f4cf5a" : "#d6c4ff", false, "tag"), 260); }
      if (lvOn(a) && !isBld(d) && G.units.includes(a)) gainXP(a, Math.max(1, Math.floor(dmg / 2)));
      if (a.type === "hero" && a.side === "p" && G && G.ttMods && G.ttMods.pipFirstStrike && !a._pipUsed) a._pipUsed = true;
      if (crit && isFriend(a)) { G.stats.crits++; if (window.OnyxHall) OnyxHall.record("crit"); }
      if (show) { floatText(d.c, d.r, crit ? `CRIT -${dmg}!` : `-${dmg}`, crit ? "#f4cf5a" : isFriend(d) ? "#ffd27a" : "#fff4cf", crit, crit ? "crit" : "dmg"); if (!scened) Snd.play(crit ? "crit" : "hit"); else d.flash = performance.now() + 160; await juiceHit(a, d, crit, d.hp <= 0, scened); }
      if (S.py && show) { floatText(d.c, d.r, "BLOCKED", "#dfe9ee", true, "block"); if (!scened) Snd.play("parry"); sparkAt(d.c, d.r); if (J) { const Q = center(d.c, d.r); J.parry(Q.x, Q.y - 12); } }
      if (o.stun && d.hp > 0 && !isBld(d)) { d.stun = 1; if (show) floatText(d.c, d.r, "Stunned", "#f1e7cf"); }
      if (o.pin && d.hp > 0 && !isBld(d)) { d.pin = 1; if (show) floatText(d.c, d.r, rv11() && isBld(a) ? "Rooted" : "Pinned", "#f1e7cf"); }
      if (rv15()) hit15(a, d, o, S, show);
      if (crit && a.type === "hero" && hasPerk(a, "lucky") && a.hp > 0 && a.hp < a.mhp) heal(a, 2, show);
      if (d.hp <= 0) await kill(d, a);
      if (!C.rngd && hexDist(a, d) === 1 && a.type === "hero" && hasPerk(a, "cleave") && !G.over && G.units.includes(a)) {
        const adj = G.units.find((x) => x !== d && x.hp > 0 && !isBld(x) && foe(a, x) && hexDist(a, x) === 1);
        if (adj) {
          adj.hp -= 2;
          if (show) { floatText(adj.c, adj.r, "-2 Cleave", "#34d399"); ring(adj.c, adj.r, "#34d399"); }
          if (adj.hp <= 0) await kill(adj, a);
        }
      }
      if (rv14() && !G.over && G.units.includes(a)) await raceHit(a, d, show);
    } else if (show && !fsCut) { floatText(d.c, d.r, fumble ? "FUMBLE" : "MISS", "#d6c4ff", false, "miss"); if (!scened) Snd.play("miss"); }
    if (show && fumble && isFriend(a)) log(`${uname(a)} fumbles. The dice gods are not amused.`);
    if (!fsF) await doCounter();
    return { hit, dmg, crit, ctr: K ? { hit: K.hit, dmg: K.dmg } : null, py: S.py };
  }
  function sparkAt(c, r) { ring(c, r, "#dfe9ee"); }
  // rules v15: what a class move's hit does on top of its damage (Assassinate, Dissonant Chord, Hex of Frailty, Pilfer)
  function hit15(a, d, o, S, show) {
    if (o.exec && d.hp > 0 && G.units.includes(d)) { d.hp = 0; if (show) floatText(d.c, d.r, "Assassinated!", "#fff4cf", true); }
    if (d.hp > 0 && !isBld(d)) {
      if (o.weak) { d.weak = 2; if (show) floatText(d.c, d.r, "Weakened", "#e6dcf2"); }
      if (o.frail) { d.frail = 2; if (show) floatText(d.c, d.r, "Frail", "#cfe8f2"); }
    }
    if (o.steal && a.side !== "n" && G.P[a.side]) {
      const want = S.crit ? o.steal * 2 : o.steal, P2 = d.side !== "n" && G.P[d.side] ? G.P[d.side] : null;
      const got = P2 ? Math.min(want, Math.max(0, P2.gold)) : 6;
      if (P2) P2.gold -= got;
      G.P[a.side].gold += got; gIn(a.side, got);
      if (got && show) { floatText(a.c, a.r, `+${got} gold`, "#d2ac5c"); Snd.play("coin"); }
      if (got && (isFriend(a) || (P2 && sideFriend(d.side)))) log(isFriend(a) ? `${uname(a)} lifts ${got} gold from ${uname(d)}.` : `${uname(a)} picks your pocket: -${got} gold.`, isFriend(a) ? "good" : "warn");
    }
  }
  // rules v14: what a Lizardfolk, Dragonborn or Goblin hit does on top of its damage. No dice: replays land the same.
  const SPLASHT = { mage: 1, brute: 1, rider: 1, hero: 1, obelisk: 1 }, POIST = { bow: 1, mage: 1, venom: 1 };
  async function raceHit(a, d, show) {
    const f = a.side !== "n" ? facOf(a.side) : null; if (!f) return;
    const tm = team(a.side), alive = G.units.includes(d);
    const foeNear = (x, n) => x !== d && x.side !== "n" && team(x.side) !== tm && !isBld(x) && !x.tw && G.units.includes(x) && hexDist(x, d) <= n;
    if (f === "lizardfolk" && POIST[a.type] && alive && !isBld(d) && d.side !== "n") { d.poison = 2; if (show) floatText(d.c, d.r, "Poisoned", "#b6f0a0"); }
    if (f === "dragonborn" && SPLASHT[a.type]) {
      const near = G.units.filter((x) => foeNear(x, 1));
      if (near.length && show) { ring(d.c, d.r, a.type === "obelisk" ? "#cfe6ff" : "#ffd27a"); if (isFriend(a) || near.some(isFriend)) log(`${a.type === "obelisk" ? "Lightning arcs" : `${uname(a)}'s breath scorches`} ${near.length} more for 2.`, isFriend(a) ? "good" : "warn"); }
      for (const x of near) { if (!G.units.includes(x)) continue; x.hp -= 2; if (show) { floatText(x.c, x.r, "-2", "#ffd27a", false, "dmg"); x.flash = performance.now() + 160; } if (x.hp <= 0) await kill(x, a); if (G.over) return; }
    }
    if (f === "goblins" && a.type === "coil") {
      const near = G.units.filter((x) => foeNear(x, 2)).sort((p, q) => p.hp - q.hp || hexDist(p, d) - hexDist(q, d) || (p.id > q.id ? 1 : -1)).slice(0, 2);
      if (near.length && show && (isFriend(a) || near.some(isFriend))) log(`The Spark Coil's spark chains to ${near.length} more for 3.`, isFriend(a) ? "good" : "warn");
      for (const x of near) { if (!G.units.includes(x)) continue; x.hp -= 3; if (show) { floatText(x.c, x.r, "-3", "#a0f0e6", false, "dmg"); ring(x.c, x.r, "#a0f0e6"); } if (x.hp <= 0) await kill(x, a); if (G.over) return; }
    }
    if (f === "goblins" && !isBld(a) && d.side !== "n" && G.P[d.side] && G.P[a.side]) {
      const take = Math.min(3, G.P[d.side].gold), bonus = !alive && !isBld(d) ? 8 : 0;
      G.P[d.side].gold -= take; G.P[a.side].gold += 3 + bonus; gIn(a.side, 3 + bonus);
      if (show) floatText(a.c, a.r, `+${3 + bonus} gold`, "#f0d48e");
    }
  }
  const BOON = {
    def: { name: "Defense", tag: "+1 Armor", desc: "+1 Armor for all your troops, now and later." },
    hp: { name: "Health", tag: "+4 Max HP", desc: "+4 max HP for all your troops (healed 4 now), and every troop you train later." },
    atk: { name: "Attack", tag: "+1 hit & damage", desc: "+1 to hit and +1 damage for all your troops, now and later." },
    crit: { name: "Crit Chance", tag: "Crits 1 wider", desc: "Your troops crit one number sooner: 19-20 instead of 20 (Rangers 17-20)." },
  };
  const BOONK = ["def", "hp", "atk", "crit"];
  // the computer picks to cover its people's weak spot
  function aiBoon(side) { const f = facOf(side); return f === "elves" ? "crit" : f === "orcs" ? "def" : f === "undead" ? "hp" : f === "dwarves" ? "def" : f === "lizardfolk" ? "hp" : f === "goblins" ? "def" : "atk"; }
  function applyBoon(side, k) {
    const P = G.P[side]; if (!P || !BOON[k] || P.boon) return;
    P.boon = k; delete P.boonPend;
    if (k === "hp") for (const u of G.units) if (u.side === side && !isBld(u)) { u.mhp += 4; u.hp += 4; }
    rec({ type: "boon", side, k });
    const h = heart(side) || P.hero;
    if (h && G.units.includes(h) && (sideFriend(side) || seen(h.c, h.r))) ring(h.c, h.r, "#f0d48e");
    log(`${sideFriend(side) && side === me() ? "Your army takes" : heroName(side) + " takes"} the <b>Troll's Boon: ${BOON[k].name}</b> (${BOON[k].tag}).`, sideFriend(side) ? "good" : "warn");
    if (side === me()) Snd.play("level");
    if (window.__onyxBoonLog) window.__onyxBoonLog.push({ side, k });
  }
  function pickBoonModal() {
    return new Promise((resolve) => {
      const m = $("#boon"); if (!m) { resolve("atk"); return; }
      m.hidden = false; G.boonOpen = true;
      const done = (k) => { m.hidden = true; G.boonOpen = false; m.removeEventListener("click", onClick); resolve(k); };
      const onClick = (e) => { const b = e.target.closest("[data-boon]"); if (b) { Snd.play("click"); done(b.dataset.boon); } };
      m.addEventListener("click", onClick);
      const f = m.querySelector("[data-boon]"); if (f && f.focus) setTimeout(() => f.focus(), 30);
    });
  }
  async function resolveBoon(side) {
    const P = G.P[side]; if (!P || !P.boonPend || P.boon) return;
    const local = side === me() && !isBot(side) && !autoplayP && !window.__onyxBoonAuto;
    if (local) { if (isOnline() && G.side !== me()) return; const k = await pickBoonModal(); applyBoon(side, k); updateUI(); return; }
    if (side === me() && (autoplayP || window.__onyxBoonAuto)) { applyBoon(side, aiBoon(side)); return; }
    if (!isOnline() || isBot(side)) { applyBoon(side, aiBoon(side)); return; }
    // a remote player chooses at the start of their own turn
  }

  async function kill(d, a) {
    const i = G.units.indexOf(d); if (i < 0) return;
    if (isFriend(d) || seen(d.c, d.r)) spawnDefeatGhost(d);
    G.units.splice(i, 1);
    if (rv16() && d.type === "momba" && (await mombaFell(d, a))) return;
    if (G.lc) lcKilled(d, a);
    if (rv23() && d.relic && RELICS[d.relic]) dropRelicOnDeath(d);
    if (d.tw) { const T = byId(d.tw); if (T) T.g = null; }
    if (d.g) { const g = byId(d.g); if (g) { g.tw = null; if (isFriend(g) || seen(g.c, g.r)) log(`The Watchtower falls; ${uname(g)} drops to the ground.`, isFriend(g) ? "warn" : "good"); } }
    const seenIt = isFriend(d) || seen(d.c, d.r);
    if (seenIt) { ring(d.c, d.r, "#f1e7cf"); if (J) { const Q = center(d.c, d.r); J.defeat(Q.x, Q.y - 8, !isFriend(d), { ichor: ["skel", "wight", "wolf", "troll", "trollking"].includes(d.type) || facOf(d.side) === "undead" }); } }
    if (sel === d) sel = null;
    if (G.mission) {
      const D = mdef();
      if (d.type === "trollking") { const by = a ? team(a.side) : null; computeVis(); await missionEnd(by === "p", by === "p" ? "" : foeText("The Court landed the killing blow on the Troll King.")); if (by !== "p") return; return; }
      if (d.type === "cart") { await missionEnd(false, "The Supply Cart is smashed to kindling."); return; }
      if (d.captive) { await missionEnd(false, "Wren the Ranger has fallen."); return; }
      if (d.type === "hero" && d.side === "p") { G.mission.fell = true; if (D.goal === "notavern") { await missionEnd(false, "The Warden falls in the Thornwood, with no Tavern to patch them up."); return; } }
    }
    if (G.custom && !G.over) {
      const isBossOrEHero = !!(d.boss || d.type === "trollking" || (d.type === "hero" && d.side === "e" && !G.units.some((x) => x.boss)));
      if (isBossOrEHero) {
        await fireCustomTriggers("unit_die", { d, a, isBossOrEnemyHero: true });
        if (G.over) return;
        if (G.custom.winMode === "bosshunt") {
          G.custom.endReason = (uname(d) || "The Boss") + " has fallen! Victory is yours!";
          await endGame("p");
          return;
        }
      }
      if (G.custom.winMode === "survival" && d.side === "p" && !G.units.some((x) => x.side === "p" && (x.type === "hero" || x.type === "heart"))) {
        G.custom.endReason = "Your Hero and Tavern have fallen before dawn!";
        await endGame("e");
        return;
      }
      if (G.custom.winMode === "conquest" && d.type === "hero" && !G.units.some((x) => x.side === d.side && x.type === "heart")) {
        await endGame(team(d.side) === "e" ? "p" : "e");
        return;
      }
    }
    if (d.type === "heart") {
      if (G.ffa) {
        if (!G.out.includes(d.side)) G.out.push(d.side);
        for (const x of G.units.filter((x) => x.side === d.side)) { ring(x.c, x.r, "#f1e7cf"); }
        G.units = G.units.filter((x) => x.side !== d.side);
        for (const t of G.map) if (t.owner === d.side) t.owner = null;
        G.P[d.side].heroDown = 0;
        const alive = order().filter((sd) => !isOut(sd) && G.units.some((x) => x.type === "heart" && x.side === sd));
        const remTxt = alive.length === 1 ? "1 faction remains." : `${alive.length} factions remain.`;
        log(`<b>${folk(d.side)} has fallen!</b> ${remTxt}`, d.side === me() ? "warn" : "good");
        computeVis();
        if (d.side === me()) {
          const champ = (a && a.side !== "n" && a.side !== me() && !isOut(a.side)) ? a.side : (alive[0] || "e");
          await endGame(champ);
          return;
        }
        if (alive.length <= 1) {
          await endGame(alive[0] || me());
          return;
        }
        Snd.play("win");
        await banner(`${folk(d.side)} has fallen!`, remTxt, pace === "fast" ? 700 : 1200);
        return;
      }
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
      { const s16 = stOf(a.side); if (s16) { if (isBld(d)) s16.razed++; else if (!SUMT[d.type]) s16.kills++; } }
      const b = UT[d.type];
      const xp = b.xp || 0;
      if (xp) grantXP(a.side, a.type === "hero" ? xp : Math.round(xp * 0.5));
      if (xp && lvOn(a) && G.units.includes(a)) gainXP(a, xp);
      if (b.bounty) { G.P[a.side].gold += b.bounty; gIn(a.side, b.bounty); if (isFriend(a) && seenIt) { floatText(d.c, d.r, `+${b.bounty} ${G.lc ? "scrap" : "gold"}`, "#d2ac5c"); Snd.play("coin"); } }
      if (a.type === "hero" && hasPerk(a, "forager") && G.P[a.side]) { G.P[a.side].gold += 8; gIn(a.side, 8); if (isFriend(a) && seenIt) { floatText(d.c, d.r, "+8g Forager", "#f3cf68"); Snd.play("coin"); } }
      if (rv12() && d.type === "troll" && G.P[a.side] && !G.P[a.side].boon && !G.P[a.side].boonPend) {
        G.P[a.side].boonPend = 1;
        if (isFriend(a) || seenIt) log(`<b>The Moss Troll falls!</b> ${sideFriend(a.side) ? "You earn" : heroName(a.side) + " earns"} the Troll's Boon.`, isFriend(a) ? "good" : "warn");
        if (!(G.replaying && !G.recording)) await resolveBoon(a.side);
      }
      if (isFriend(a)) { G.stats.kills++; if (d.side === "n") G.stats.creeps++; if (window.OnyxHall) OnyxHall.record("kill"); }
    }
    if (isFriend(d) && !isBld(d) && !SUMT[d.type]) G.stats.lost++;
    if (d.side !== "n" && !isBld(d) && !SUMT[d.type]) { const s16 = stOf(d.side); if (s16) s16.lost++; }
    if (rv5() && !isBld(d) && !isCamp(d) && !["hero", "skel", "cart", "trollking", "swolf", "sgolem"].includes(d.type) && !d.peace && !d.captive && !unitAt(d.c, d.r)) {
      const raisers = order().filter((s) => facOf(s) === "undead" && a && a.side === s && team(s) !== team(d.side) && !isOut(s) && G.units.filter((x) => x.side === s && x.type === "skel").length < 2 && G.units.some((x) => x.side === s && !isBld(x) && hexDist(x, d) === 1));
      const s = a && raisers.includes(a.side) ? a.side : raisers[0];
      if (s) {
        makeUnit(s, "skel", d.c, d.r, { moved: true, acted: true });
        if (sideFriend(s) || seenIt) { ring(d.c, d.r, "#e9e1cb"); floatText(d.c, d.r, "Risen", "#eee6cf"); log(sideFriend(s) ? `The fallen ${uname(d)} rises as a <b>Risen Skeleton</b> for you.` : `The fallen ${uname(d)} rises again as a <b>Risen Skeleton</b>!`, sideFriend(s) ? "good" : "warn"); }
      }
    }
    if (d.type === "smithy" && G.P[d.side]) G.P[d.side].forge = false;
    if (d.type === "hero") {
      if (rv15()) for (const x of G.units.filter((x) => x.own === d.id && (x.type === "swolf" || x.type === "sgolem"))) unsummon(x, true);
      G.P[d.side].heroDown = sk() ? 1 : 2;
      if (isFriend(d)) log(`<b>${heroName(d.side)} falls!</b> The tavern patches them up. Back in 2 turns.`, "warn");
      else if (seenIt || (a && isFriend(a))) log(`<b>${heroName(d.side)} crumbles</b> into a pile of crumbs. Back in 2 turns.`, "good");
    } else if (seenIt) {
      if (isFriend(d)) log(`${isMine(d) || !isTeams() ? "Your" : "An allied"} ${uname(d)} has fallen.`, "warn");
      else if (a && isFriend(a)) log(`${uname(a)} defeats a ${uname(d)}.`, "good");
    }
    if (G.lc && !G.over) await lcLoseCheck();
    computeVis();
    checkQuests();
  }
  function grantXP(side, amt) {
    const h = G.P[side].hero; if (!h || !amt) return;
    h.xp += amt;
    let gained = 0;
    while (h.lv < 5 && h.xp >= LEVELS[h.lv]) {
      h.lv++; h.mhp += 6; h.hp = Math.min(h.mhp, h.hp + 10); gained++;
      const hm = heroMoves(h).find((v) => v.lv === h.lv), ab = hm ? [hm.id, hm] : null;
      if (sideFriend(side)) {
        log(`<b>Level ${h.lv}!</b> ${heroName(side)} grows stronger${ab ? `: <b>${abName(ab[1], side, ab[0])}</b> learned` : ""}.`, "good");
        Snd.play("level");
        if (G.units.includes(h)) { ring(h.c, h.r, "#f0d48e"); floatText(h.c, h.r, `Level ${h.lv}`, "#fff4cf", true); }
      }
    }
    for (let i = 0; i < gained; i++) queueHeroPerk(side, h);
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
    if (show && u.hp > before) { floatText(u.c, u.r, `+${u.hp - before}`, "#7fe3a2", false, "heal"); ring(u.c, u.r, "#6aa66f"); }
    if (by && u !== by && u.hp > before) gainXP(by, u.hp - before);
    return u.hp - before;
  }

  // ---------------- actions ----------------
  function capture(u) {
    const t = tileAt(u.c, u.r);
    if (!resT(t) || t.owner === u.side || u.side === "n" || SUMT[u.type]) return;
    const prev = t.owner; t.owner = u.side;
    if (isMine(u) || (!isTeams() && u.side === "p")) { log(`You claim the <b>${tavName(t)}</b>.`, "good"); Snd.play("coin"); floatText(u.c, u.r, "Claimed", "#f0d48e"); }
    else if (isTeams() && isFriend(u) && seen(u.c, u.r)) log(`${heroName(u.side)} claims the <b>${tavName(t)}</b>.`, "good");
    else if (prev && sideFriend(prev) && !isFriend(u)) log(`${isTeams() ? "The enemy" : folk(u.side)} seized your <b>${tavName(t)}</b>.`, "warn");
    if (rv19() && t.tav) tavCaptured(u, t, prev);
    checkQuests();
  }
  async function moveUnit(u, c, r, info) {
    info = info || reach(u);
    const k = key(c, r);
    if (!info.res.has(k)) return false;
    let path = pathTo(info, k), sprung = null, dist = info.res.get(k);
    // rules v15: a hidden Snare Trap stops the first foe that walks onto it
    if (rv15() && u.side !== "n" && !ub(u.side, u.type).fly) {
      const ti = path.findIndex((p) => { const tt = tileAt(p.c, p.r); return tt && tt.trap && team(tt.trap.side) !== team(u.side) && !unitAt(p.c, p.r); });
      if (ti >= 0) { path = path.slice(0, ti + 1); c = path[ti].c; r = path[ti].r; sprung = tileAt(c, r); if (info.res.has(key(c, r))) dist = info.res.get(key(c, r)); }
    }
    actor = u;
    if (!isMine(u) || G.replaying) { if (unitSeen(u)) focus(u.c, u.r); else if (seen(c, r)) focus(c, r); await paceWait(); }
    if (u.tw) { const T0 = byId(u.tw); if (T0) T0.g = null; u.tw = null; }
    // 5.2: XCOM 2-style Overwatch — interrupt step-by-step when moving into an Overwatching enemy's range + LOS
    if (rvOW() && !G.replaying && u.side !== "n" && path.length > 0 && G.units.some((w) => w.ow && team(w.side) !== team(u.side))) {
      let rem = path.slice(), walked = 0;
      while (rem.length > 0 && G.units.includes(u) && !G.over) {
        let hitIdx = -1, watchers = [];
        for (let i = 0; i < rem.length; i++) {
          const ws = G.units.filter((w) => owCanTrigger(w, u, rem[i]));
          if (ws.length) { hitIdx = i; watchers = ws; break; }
        }
        const segPath = hitIdx >= 0 ? rem.slice(0, hitIdx + 1) : rem;
        const dest = segPath[segPath.length - 1];
        const segDist = segPath.length;
        rec({ type: "move", id: u.id, path: segPath, c: dest.c, r: dest.r, dist: walked + segDist });
        { const P0 = center(u.c, u.r), P1 = center(dest.c, dest.r); faceTo(u, P0.x, P1.x); }
        await animMove(u, segPath, pace === "fast");
        walked += segDist;
        u.c = dest.c; u.r = dest.r; u.moved = true; u.movedDist = Math.min(dist, walked);
        computeVis();
        if (hitIdx >= 0) {
          for (const w of watchers) {
            if (!G.units.includes(u) || !G.units.includes(w) || !w.ow || G.over) continue;
            delete w.ow;
            if (unitSeen(w) || unitSeen(u)) {
              focus(w.c, w.r);
              ring(w.c, w.r, "#f0d48e");
              floatText(w.c, w.r, "OVERWATCH!", "#f0d48e", true);
              await paceWait(pace === "fast" ? 80 : 280);
            }
            log(`<b>Overwatch!</b> ${uname(w)} fires on ${uname(u)}!`, isFriend(w) ? "good" : "warn");
            await attack(w, u, { ow: true, noCtr: true });
            if (!G.units.includes(u) || G.over) return true;
          }
          rem = rem.slice(hitIdx + 1);
          c = u.c; r = u.r;
          if (rem.length) { c = rem[rem.length - 1].c; r = rem[rem.length - 1].r; }
        } else {
          rem = [];
        }
      }
      u.movedDist = dist;
    } else {
      rec({ type: "move", id: u.id, path, c, r, dist });
      { const P0 = center(u.c, u.r), P1 = center(c, r); faceTo(u, P0.x, P1.x); }
      await animMove(u, path, pace === "fast");
      u.movedDist = dist;
      u.c = c; u.r = r; u.moved = true;
    }
    capture(u);
    const _gotRelic = rv23() ? pickupLoot(u) : false;
    if (G.custom && !G.over && team(u.side) === "p") {
      if (_gotRelic) {
        G.custom.relicsClaimed = (G.custom.relicsClaimed || 0) + 1;
        await fireCustomTriggers("relic_claim", { u, c: u.c, r: u.r });
        if (!G.over && G.custom.winMode === "relicrush" && G.custom.relicsClaimed >= (G.custom.winTarget || 3)) {
          G.custom.endReason = "Claimed " + G.custom.relicsClaimed + " Relics on the battlefield!";
          await endGame("p");
          return true;
        }
      }
      if (!G.over) {
        await fireCustomTriggers("hex_enter", { u, c: u.c, r: u.r });
        if (G.over) return true;
      }
    }
    if (rv2()) {
      const T1 = G.units.find((x) => x.type === "watch" && x.c === c && x.r === r);
      if (T1 && T1.side === u.side && !T1.g) { T1.g = u.id; u.tw = T1.id; if (unitSeen(u)) { ring(c, r, "#f0d48e"); if (isFriend(u)) log(`${uname(u)} climbs the Watchtower: +2 range.`, "good"); } }
      const tt = tileAt(c, r);
      if (tt.raise && team(tt.raise.side) !== team(u.side) && u.side !== "n") { const ow = tt.raise.side; delete tt.raise; if (sideFriend(ow)) log(`The enemy trampled your half-built Farmstead.`, "warn"); else if (isFriend(u)) log(`${uname(u)} tramples a half-built enemy Farmstead.`, "good"); }
      forage(u, unitSeen(u));
    }
    computeVis();
    if (sprung && sprung.trap) { await springTrap(u, sprung); if (!G.units.includes(u)) return true; }
    if (G.mission) await missionAfterMove(u);
    await benCheck(u); if (!G.units.includes(u)) return true;
    await nacCheck(u); if (!G.units.includes(u)) return true;
    if (!isMine(u) || G.replaying) await paceWait(pace === "fast" ? 0 : 80);
    return true;
  }
  async function playerAttack(u, t, o) { u.acted = true; await attack(u, t, o); }
  async function searchRuins(u) {
    if (G.lc) return lcScavenge(u);
    const t = tileAt(u.c, u.r);
    if (t.t !== "r" || t.searched || u.acted || SUMT[u.type]) return;
    u.acted = true; t.searched = true;
    const bonus = u.type === "hero" ? 2 : 0;
    const roll = d20(), tot = roll + bonus;
    let verdict, kind = "check";
    if (roll === 20) { G.P[u.side].gold += 80; gIn(u.side, 80); G.P[u.side].prov += 20; verdict = "A dragon's pantry! +80 gold, +20 provisions"; kind = "crit"; }
    else if (tot >= 15) {
      const free = Object.keys(ITEMS).filter((k) => k !== "ladle" && !u.items.includes(k));
      if (u.type === "hero" && free.length) { const it = free[Math.floor(Math.random() * free.length)]; u.items.push(it); verdict = `Found: ${ITEMS[it].name} (${ITEMS[it].desc})`; }
      else { G.P[u.side].gold += 50; gIn(u.side, 50); verdict = "A buried strongbox: +50 gold"; }
      kind = "hit";
    } else if (tot >= 10) { G.P[u.side].gold += 35; gIn(u.side, 35); verdict = "Old coins in the rubble: +35 gold"; kind = "hit"; }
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
    const p0 = curDT, p1 = curDTu;
    curDT = rv16() ? (id === "smite" ? (clsOf(u.side) === "healer" ? "holy" : "blunt") : ABDT[id] || null) : null; curDTu = u;
    const m0 = curMot, mu0 = curMotU, A9 = abilDef(u, id), fx9 = (A9 && A9.fx) || id; curMot = ABMOT[fx9] || null; curMotU = u;
    if (target && target.c !== undefined && target !== u) { const A0 = center(u.c, u.r), T0 = center(target.c, target.r); faceTo(u, A0.x, T0.x); }
    try { return await useAbility0(u, id, target); } finally { curDT = p0; curDTu = p1; curMot = m0; curMotU = mu0; }
  }
  async function useAbility0(u, id, target) {
    const A = abilDef(u, id), fx = A.fx || id;
    u.cd[id] = A.cd + 1;
    if (LCFX[fx]) { await lcAbility(u, A, id, fx, target); return; }
    const nm = abName(A, u.side, id), show = unitSeen(u) || (target && target.id !== undefined && unitSeen(target));
    if (fx === "smite") { u.acted = true; if (isFriend(u) || unitSeen(target)) log(`${uname(u)} uses <b>${nm}</b>!`); await attack(u, target, { adv: true, extra: true, stun: true }); }
    else if (fx === "stew") {
      u.acted = true;
      const amt = rand(6) + rand(6) + u.lv;
      if (show) { log(`${uname(u)} ${clsOf(u.side) ? "casts" : "serves up"} <b>${nm}</b>: allies heal ${amt}.`, isFriend(u) ? "good" : ""); Snd.play("heal"); }
      for (const o of G.units) if (team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2) heal(o, amt, show);
      await sleep(400);
    }
    else if (fx === "renew") {
      u.acted = true;
      const amt = rand(6) + rand(6) + rand(6) + u.lv;
      if (show) { log(`${uname(u)} calls down <b>${nm}</b>: allies heal ${amt} and shake off stuns.`, isFriend(u) ? "good" : ""); Snd.play("heal"); ring(u.c, u.r, "#9fd59a"); }
      for (const o of G.units) if (team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 3) { heal(o, amt, show); if (o.side === u.side) { o.stun = 0; o.pin = 0; } }
      await sleep(400);
    }
    else if (fx === "toast") {
      for (const o of G.units) if (o.side === u.side && !isBld(o)) { o.buff.toast = true; if (!o.moved) o.buff.mv = 1; }
      if (u.side === me()) { log(`<b>${nm}!</b> +2 to hit for everyone this turn.`, "good"); Snd.play("level"); ring(u.c, u.r, "#f0d48e"); }
    }
    else if (fx === "nat20") { u.buff.nat20 = true; if (u.side === me()) { log(`<b>${nm}</b> readied: the next swing can't miss.`, "good"); Snd.play("crit"); ring(u.c, u.r, "#fff4cf"); } }
    else if (fx === "guard") {
      u.acted = true; u.buff.wall = true;
      const foes = G.units.filter((d) => team(d.side) !== team(u.side) && !isBld(d) && !d.peace && hexDist(d, u) === 1);
      for (const d of foes) d.taunt = { id: u.id, by: u.side };
      if (show) { log(`${uname(u)} roars a <b>${nm}</b>: ${foes.length ? `${foes.length} foe${foes.length > 1 ? "s" : ""} must face the hero` : "+3 Armor"}.`, isFriend(u) ? "good" : "warn"); Snd.play("build"); floatText(u.c, u.r, "Taunt", "#f0d48e"); ring(u.c, u.r, "#f0d48e"); }
      await sleep(300);
    }
    else if (rv15() && FX15[fx]) await heroFx15(u, A, fx, target, nm, show);
    else {
      if (!A.free) u.acted = true;
      if (show) { log(`${uname(u)} uses <b>${nm}</b>!`, isFriend(u) ? "good" : ""); ring(u.c, u.r, "#f0d48e"); }
      await fxRun(u, fx, target, show);
    }
    rec({ type: "ability", id: u.id, ab: id, target: target && target.id, hx: target && target.id === undefined ? target.c : undefined, hy: target && target.id === undefined ? target.r : undefined });
  }
  // a hero move's readiness and targets
  function habReady(u, A) {
    if (!A || hlvA(u, A) < A.lv || (u.cd && u.cd[A.id]) || G.over) return false;
    if (!A.free && u.acted) return false;
    const fx = A.fx || A.id;
    if (fx === "smite") return targetsFrom(u).some((t) => hexDist(t, u) === 1 && !isBld(t));
    if (fx === "trample") return adjFoes(u).length > 0;
    if (fx === "nat20") return !u.buff.nat20;
    if (fx === "spur") return !u.moved;
    if (fx === "wall" || fx === "guard") return !u.buff.wall;
    if (LCFX[fx]) return lc18() || G.lc ? lcAbReady18(u, A, fx) && lcAbReady(u, A, fx) : lcAbReady(u, A, fx);
    if (FX15[fx] && rv15()) { const r15 = hab15Ready(u, A, fx); if (r15 !== null) return r15; }
    if (A.mode === "tgt") return targetsFrom(u).length > 0;
    return true;
  }
  function habTargets(u, id) {
    const A = abilDef(u, id), fx = A.fx || id;
    if (G.lc && LCFX[fx]) { const L0 = lcAbTargets(u, A, fx); if (L0) return L0; }
    if (fx === "smite" || ADJ15[fx]) return targetsFrom(u).filter((t) => hexDist(t, u) === 1 && !isBld(t));
    if (A.mode === "hex") return [];
    if (fx === "inspire") return G.units.filter((o) => o.side === u.side && o !== u && !isBld(o) && o.type !== "hero" && hexDist(o, u) === 1 && (o.moved || o.acted) && !o.buff.insp && !(o.stun > 0));
    if (fx === "soullink") return G.units.filter((o) => team(o.side) === team(u.side) && o !== u && !isBld(o) && hexDist(o, u) <= (A.rng || 3) && (o.hp < o.mhp || (SUMT[o.type] && o.ttl)));
    if (fx === "repair") return G.units.filter((o) => o.side === u.side && o !== u && !isCamp(o) && hexDist(o, u) <= (A.rng || 2) && o.hp < o.mhp);
    return targetsFrom(u);
  }
  const habFoes = (u, id) => { const m = abilDef(u, id).mode; return m !== "hex" && m !== "ally"; };
  // ---- rules v15 class moves: Bard, Rogue, Summoner, Artificer
  const SUMT = { swolf: 1, sgolem: 1, cturret: 1 };
  const ADJ15 = { backstab: 1, pilfer: 1, assassinate: 1 };
  const FX15 = { inspire: 1, ballad: 1, march: 1, chord: 1, finale: 1, backstab: 1, vanish: 1, pilfer: 1, smoke: 1, assassinate: 1, callwolf: 1, frailty: 1, soullink: 1, callgolem: 1, spiritstorm: 1, turret: 1, repair: 1, trap: 1, bomb: 1, overdrive: 1 };
  const summonsOf = (u, type) => G.units.filter((x) => x.own === u.id && x.side === u.side && (type ? x.type === type : SUMT[x.type]));
  const openHex = (t, bld) => !!t && TER[t.t].cost < 9 && !unitAt(t.c, t.r) && !t.raise && !(bld && (TER[t.t].gold || TER[t.t].prov || t.t === "r" || t.obj || t.tav));
  function habSpots(u, A) {
    const fx = A.fx || A.id, R = A.rng || 1, bld = fx === "turret" || fx === "trap";
    if (G.lc && LCFX[fx]) { const L0 = lcAbSpots(u, A, fx); if (L0) return L0; }
    return G.map.filter((t) => { const d = hexDist(t, u); return d >= 1 && d <= R && openHex(t, bld) && !t.trap && (!isFriend(u) || seen(t.c, t.r)); });
  }
  function hab15Ready(u, A, fx) {
    if (ADJ15[fx] || fx === "inspire" || fx === "soullink" || fx === "repair") return habTargets(u, A.id).length > 0;
    if (fx === "vanish") return !u.hid && !G.units.some((d) => team(d.side) !== team(u.side) && d.side !== "n" && !isBld(d) && !d.peace && !isCamp(d) && hexDist(d, u) === 1);
    if (fx === "smoke") return u.hid !== 2;
    if (fx === "callwolf") return summonsOf(u, "swolf").length < 2 && habSpots(u, A).length > 0;
    if (fx === "callgolem") return !summonsOf(u, "sgolem").length && habSpots(u, A).length > 0;
    if (fx === "turret" || fx === "trap") return habSpots(u, A).length > 0;
    return null;
  }
  function summon(u, type, t, show) {
    const L = u.lv || 1, ttl = type === "cturret" && rv18() ? undefined : type === "swolf" ? 3 : 4, sb = type === "cturret" ? Math.floor(L / 2) : Math.floor(L / 3);
    const s = makeUnit(u.side, type, t.c, t.r, { moved: true, acted: true, own: u.id, ttl, sb });
    const add = 2 * (L - 1); s.mhp += add; s.hp += add;
    rec({ type: "summon", id: u.id, sid: s.id, typ: type, c: t.c, r: t.r, ttl, sb, hp: s.hp, mhp: s.mhp });
    if (show) { ring(t.c, t.r, type === "cturret" ? "#f0d48e" : "#7fe3a2"); floatText(t.c, t.r, nameFor(UT[type], u.side), "#cfeee0"); }
    return s;
  }
  function unsummon(x, show) {
    const i = G.units.indexOf(x); if (i < 0) return;
    G.units.splice(i, 1);
    if (x.tw) { const T = byId(x.tw); if (T) T.g = null; }
    if (sel === x) sel = null;
    if (show && (isFriend(x) || seen(x.c, x.r))) { ring(x.c, x.r, "#cfeee0"); floatText(x.c, x.r, "Fades", "#cfeee0"); }
  }
  function setTrap(u, t, show) {
    const old = G.map.filter((x) => x.trap && x.trap.id === u.id && x.trap.side === u.side).sort((a, b) => a.trap.n - b.trap.n);
    while (old.length >= 2) delete old.shift().trap;
    const n = G.turn * 10 + (old.length ? (old[old.length - 1].trap.n % 10) + 1 : 0);
    t.trap = { side: u.side, id: u.id, n };
    rec({ type: "trap", side: u.side, id: u.id, c: t.c, r: t.r, n });
    if (show && sideFriend(u.side)) { ring(t.c, t.r, "#d2ac5c"); floatText(t.c, t.r, "Snare set", "#f0d48e"); }
  }
  async function springTrap(u, t) {
    const T = t.trap; delete t.trap;
    const dm = rand(6) + 2 + (G.lc && G.rv >= 18 && clsOf(T.side) === "swampguide" ? 3 : 0) + (T.shock && clsOf(T.side) === "electrician" ? 2 : 0), show = unitSeen(u) || sideFriend(T.side);
    u.hp -= dm; u.pin = Math.max(u.pin || 0, 1); u.moved = true; if (T.shock) { u.stun = 1; if (show) Snd.play("zap"); }
    if (show) {
      ring(t.c, t.r, "#d2ac5c"); floatText(t.c, t.r, `Snared! ${dm}`, "#f0d48e", true); Snd.play("hit");
      log(sideFriend(T.side) ? `Your Snare Trap catches ${uname(u)} for ${dm}: it can't move next turn.` : `${uname(u)} steps in a hidden Snare Trap: ${dm} damage, and it can't move next turn.`, sideFriend(T.side) ? "good" : "warn");
      await sleep(pace === "fast" ? 120 : 300);
    }
    if (u.hp <= 0) { const by = byId(T.id); await kill(u, by && G.units.includes(by) ? by : null); }
  }
  async function heroFx15(u, A, fx, t, nm, show) {
    const fr = isFriend(u), say = (m) => { if (show || fr) log(m, fr ? "good" : "warn"); };
    if (!A.free) u.acted = true;
    if (fx === "inspire") {
      t.moved = false; t.acted = false; t.movedDist = 0; t.buff.insp = true;
      if (show) { ring(t.c, t.r, "#f0d48e"); floatText(t.c, t.r, "Inspired!", "#fff4cf", true); Snd.play("level"); }
      say(`${uname(u)} plays <b>${nm}</b>: ${uname(t)} can move and act again.`);
      await sleep(250);
    } else if (fx === "ballad" || fx === "finale") {
      const R = fx === "ballad" ? 2 : 3, amt = fx === "finale" ? rand(6) + rand(6) + u.lv : 0;
      const L = G.units.filter((o) => team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= R);
      for (const o of L) {
        o.buff.ballad = true;
        if (fx === "finale") { heal(o, amt, show); o.buff.fin = true; if (o.side === u.side) { o.stun = 0; o.pin = 0; } }
        if (show) ring(o.c, o.r, "#f0d48e");
      }
      if (show) Snd.play(fx === "finale" ? "heal" : "level");
      say(fx === "ballad" ? `${uname(u)} strikes up a <b>${nm}</b>: ${L.length} ${L.length === 1 ? "piece gets" : "pieces get"} +1 to hit and +1 damage.` : `${uname(u)} plays the <b>${nm}</b>: allies heal ${amt} and get +1 to hit, damage and Armor.`);
      await sleep(300);
    } else if (fx === "march") {
      const L = G.units.filter((o) => o.side === u.side && !isBld(o) && !o.moved && hexDist(o, u) <= 3);
      for (const o of L) { o.buff.mv = (o.buff.mv || 0) + 1; if (show) floatText(o.c, o.r, "+1 move", "#f0d48e"); }
      if (show) Snd.play("level");
      say(`${uname(u)} plays a <b>${nm}</b>: +1 move for ${L.length} ${L.length === 1 ? "piece" : "pieces"}.`);
    } else if (fx === "chord") { say(`${uname(u)} strikes a <b>${nm}</b>!`); await attack(u, t, { weak: 1 }); }
    else if (fx === "backstab") {
      const iso = !G.units.some((x) => x !== t && x.side !== "n" && team(x.side) === team(t.side) && !isBld(x) && hexDist(x, t) === 1);
      const big = !!(u.hid || t.hp * 2 <= t.mhp || iso);
      say(`${uname(u)} ${big ? "finds an opening: <b>" + nm + "</b>!" : "uses <b>" + nm + "</b>."}`);
      await attack(u, t, { adv: big, xd: big ? 2 : 1 });
    } else if (fx === "vanish" || fx === "smoke") {
      if (fx === "smoke") for (const o of G.units) if (o.side === u.side && !isBld(o) && hexDist(o, u) <= 1) o.buff.smoke = true;
      if (show || fr) { ring(u.c, u.r, fx === "smoke" ? "#a9c2a0" : "#8a9a92"); floatText(u.c, u.r, fx === "smoke" ? "Smoke!" : "Vanished", "#dfe9e4", true); Snd.play("miss"); }
      u.hid = fx === "smoke" ? 2 : 1; u.hidT = 2;
      say(fx === "smoke" ? `${uname(u)} throws a <b>${nm}</b> and disappears.` : `${uname(u)} <b>vanishes</b> into the shadows.`);
      await sleep(250);
    } else if (fx === "pilfer") { say(`${uname(u)} tries to <b>${nm}</b>.`); await attack(u, t, { steal: 10 }); }
    else if (fx === "assassinate") {
      const ex = t.type !== "hero" && !isBld(t) && t.type !== "trollking" && t.type !== "troll" && t.hp <= t.mhp * 0.4;
      if (u.hid) u.buff.nat20 = true;
      say(`${uname(u)} moves to <b>${nm}</b>!`);
      await attack(u, t, { adv: true, xd: 4, exec: ex });
    } else if (fx === "callwolf" || fx === "callgolem" || fx === "turret") {
      const ty = fx === "callwolf" ? "swolf" : fx === "callgolem" ? "sgolem" : "cturret";
      if (ty === "cturret") { const cur = summonsOf(u, "cturret").sort((a, b) => a.id - b.id); if (!rv18()) for (const x of cur) unsummon(x, show); else while (cur.length >= turretMax(u)) unsummon(cur.shift(), show); }
      summon(u, ty, t, show || fr);
      if (ty === "cturret" && rv18()) u.cd[A.id] = turretCd(u) + 1;
      if (show || fr) Snd.play(ty === "cturret" ? "build" : "spell");
      say(`${uname(u)} ${ty === "cturret" ? "sets up" : "calls"} a <b>${nameFor(UT[ty], u.side)}</b>.`);
      await sleep(300);
    } else if (fx === "frailty") { say(`${uname(u)} casts <b>${nm}</b>.`); await attack(u, t, { half: true, frail: 1 }); }
    else if (fx === "soullink") {
      const amt = rand(6) + rand(6) + u.lv;
      heal(t, amt, show); if (t !== u) heal(u, Math.ceil(amt / 2), show);
      if (SUMT[t.type] && t.ttl) t.ttl += 2;
      if (show) { Snd.play("heal"); ring(t.c, t.r, "#7fe3a2"); }
      say(`${uname(u)} binds a <b>${nm}</b> with ${uname(t)}: heals ${amt}.`);
      await sleep(250);
    } else if (fx === "spiritstorm") {
      for (const o of G.units) if (o.own === u.id && SUMT[o.type] && hexDist(o, u) <= 3) o.buff.ballad = true;
      const more = foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1 && !isCamp(x)).slice(0, 3);
      if (show) ring(t.c, t.r, "#7fe3d2");
      say(`${uname(u)} unleashes a <b>${nm}</b>!`);
      await attack(u, t, {});
      for (const x of more) { if (G.over || !G.units.includes(u)) break; if (G.units.includes(x)) await attack(u, x, { pen: 1, quick: true }); }
    } else if (fx === "repair") {
      const amt = isBld(t) ? 6 + u.lv : 3;
      heal(t, amt, show);
      if (t.type === "cturret" && t.ttl !== undefined) t.ttl = Math.min(6, (t.ttl || 0) + 1);
      if (show) { Snd.play("build"); ring(t.c, t.r, "#f0d48e"); }
      say(`${uname(u)} patches up ${uname(t)}.`);
      await sleep(250);
    } else if (fx === "trap") { setTrap(u, t, show || fr); if (fr) { Snd.play("build"); log(`${uname(u)} hides a <b>${nm}</b>. Foes can't see it.`, "good"); } }
    else if (fx === "bomb") {
      const sp = foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1 && !isCamp(x)), dice = [2, 6, u.lv];
      if (show) { ring(t.c, t.r, "#7fe3a2"); ring(t.c, t.r, "#f0d48e"); }
      say(`${uname(u)} lobs an <b>${nm}</b>!`);
      await attack(u, t, { dice, ap: 2 });
      for (const x of sp) { if (G.over || !G.units.includes(u)) break; if (G.units.includes(x)) await attack(u, x, { dice, ap: 2, half: true, noCtr: true, quick: true }); }
    } else if (fx === "overdrive") {
      for (const o of G.units) if (o.side === u.side && !isBld(o) && hexDist(o, u) <= 2) { o.buff.ovd = true; if (show) floatText(o.c, o.r, "+2 to hit", "#f0d48e"); }
      if (show) { Snd.play("level"); ring(u.c, u.r, "#7fe3a2"); }
      const T = G.units.filter((x) => x.side === u.side && isBld(x) && UT[x.type].atk && hexDist(x, u) <= 4 && (!UT[x.type].tt || rv11()));
      say(`${uname(u)} throws the <b>${nm}</b> lever: ${T.length} ${T.length === 1 ? "turret fires" : "turrets and towers fire"}.`);
      for (const x of T) {
        if (G.over) break; if (!G.units.includes(x)) continue;
        x.buff.ovd = true;
        const foes = G.units.filter((d) => team(d.side) !== team(u.side) && d.side !== "n" && !isBld(d) && !d.tw && !hidFrom(d, team(u.side)) && hexDist(x, d) <= UT[x.type].rng).sort((a, b) => a.hp - b.hp);
        if (foes.length) await attack(x, foes[0], { quick: true, plus: 2 });
      }
    }
  }
  // ---- troop moves (rules v3)
  function uabReady(u, A) {
    if (!lvOn(u) || ulv(u) < A.lv || (u.cd && u.cd[A.id]) || G.over) return false;
    if (A.mode !== "free" && u.acted) return false;
    const fx = A.fx || A.id;
    if (fx === "bash" || fx === "lunge") return targetsFrom(u).some((t) => hexDist(t, u) === 1 && !isBld(t));
    if (fx === "trample") return adjFoes(u).length > 0;
    if (A.id === "feast") return G.units.some((o) => team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2 && o.hp < o.mhp);
    if (fx === "spur" || fx === "haul") return !u.moved;
    if (fx === "wall") return !u.buff.wall;
    if (A.mode === "tgt") return targetsFrom(u).length > 0;
    return true;
  }
  const adjFoes = (u) => G.units.filter((d) => team(d.side) !== team(u.side) && !isBld(d) && !d.tw && !d.peace && hexDist(d, u) === 1 && (!isFriend(u) || seen(d.c, d.r)) && !hidFrom(d, team(u.side))).slice(0, 3);
  function uabTargets(u, id) {
    const A0 = UAB_ID[id]; id = A0 ? A0.fx || id : id;
    if (id === "bash" || id === "lunge") return targetsFrom(u).filter((t) => hexDist(t, u) === 1 && !isBld(t));
    return targetsFrom(u);
  }
  function foesNear(u, t, d) {
    return G.units.filter((x) => x !== t && team(x.side) !== team(u.side) && !isBld(x) && !x.tw && !x.peace && hexDist(x, t) <= d && (!isFriend(u) || seen(x.c, x.r)) && !hidFrom(x, team(u.side)));
  }
  async function useUAbility(u, id, target) {
    const A = UAB_ID[id]; if (!A || !lvOn(u)) return;
    if (target && target.c !== undefined && target !== u) { const A0 = center(u.c, u.r), T0 = center(target.c, target.r); faceTo(u, A0.x, T0.x); }
    const nm = uabName(A, u.side), show = unitSeen(u) || (target && unitSeen(target));
    u.cd[id] = A.cd + 1;
    if (A.mode !== "free") u.acted = true;
    G.stats.ab = G.stats.ab || {}; const kk = (isFriend(u) ? "me:" : "foe:") + id; G.stats.ab[kk] = (G.stats.ab[kk] || 0) + 1;
    rec({ type: "uab", id: u.id, ab: id, tid: target && target.id });
    if (show) { log(`${uname(u)} uses <b>${nm}</b>!`, isFriend(u) ? "good" : ""); ring(u.c, u.r, "#f0d48e"); }
    const fx = A.fx || id;
    if (fx === "feast") {
      const amt = rand(6) + 3 + ulv(u);
      rec({ type: "feast", id: u.id, amt });
      await feastHeal(u, amt, true);
    } else if (fx === "haul") {
      u.buff.mv = (u.buff.mv || 0) + 3; u.gat = false;
      if (show) { Snd.play("level"); floatText(u.c, u.r, "+3 move", "#f0d48e"); }
    } else await fxRun(u, fx, target, show);
  }
  // shared move effects (troop moves and the hero's class moves)
  async function fxRun(u, fx, target, show) {
    if (fx === "lunge") {
      await attack(u, target, { adv: true });
    } else if (fx === "wall") {
      u.buff.wall = true;
      for (const o of G.units) if (o !== u && team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) === 1) o.buff.guard = true;
      if (show) { Snd.play("build"); floatText(u.c, u.r, "Shield up", "#f0d48e"); }
      await sleep(300);
    } else if (fx === "bash") {
      await attack(u, target, { adv: true, stun: true });
    } else if (fx === "pin") {
      await attack(u, target, { pin: true });
    } else if (fx === "volley" || fx === "chain") {
      const more = foesNear(u, target, 2).filter((x) => hexDist(u, x) <= effRange(u) + (fx === "chain" ? 2 : 0)).sort((a, b) => hexDist(a, target) - hexDist(b, target)).slice(0, fx === "chain" ? 3 : 2);
      await attack(u, target, fx === "chain" ? {} : { pen: 2 });
      for (const x of more) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, fx === "chain" ? {} : { pen: 2 }); }
    } else if (fx === "fire") {
      const sp = foesNear(u, target, 1).filter((x) => hexDist(x, target) === 1);
      await attack(u, target);
      for (const x of sp) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, { half: true }); }
    } else if (fx === "trample") {
      for (const x of adjFoes(u)) { if (G.over || !G.units.includes(u) || !G.units.includes(x)) continue; await attack(u, x, { plus: 2 }); }
    } else if (fx === "spur") {
      u.buff.mv = (u.buff.mv || 0) + 2;
      if (show) { Snd.play("level"); floatText(u.c, u.r, "+2 move", "#f0d48e"); }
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
      if (opts.length) { opts.sort((a, b) => ((side === "p" || side === "q") ? a.r - b.r : b.r - a.r)); return opts[0]; }
    }
    return null;
  }
  // 7.3: every open hex 1 OR 2 hexes from the Tavern (or a Barracks) where a new troop may step out.
  // Same ground rules as spawnSpot / barracksSpot (no water or crags, nothing standing there), but both rings at once,
  // so a ring of Foragers unloading at the Tavern no longer blocks recruiting.
  function spawnSpots(side, at, type) {
    const a = at || heart(side); if (!a) return [];
    const out = [];
    for (let d = 1; d <= 2; d++) {
      const opts = G.map.filter((t) => hexDist(t, a) === d && TER[t.t] && TER[t.t].cost < 9 && !unitAt(t.c, t.r));
      if (at) opts.sort((x, y) => x.r - y.r || x.c - y.c);
      else opts.sort((x, y) => ((side === "p" || side === "q") ? x.r - y.r : y.r - x.r) || x.c - y.c);
      out.push(...opts);
    }
    return out;
  }
  const nearSpots = (a, maxd, minD) => G.map.filter((t) => hexDist(t, a) >= (minD || 0) && hexDist(t, a) <= maxd && TER[t.t] && TER[t.t].cost < 9 && !unitAt(t.c, t.r)).sort((x, y) => hexDist(x, a) - hexDist(y, a) || x.r - y.r || x.c - y.c);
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
  const hireWhy2 = (side, inn, type) => { const w = hireWhy(side, inn, type); return w === "No room by the inn" && nearSpots(inn, 2, 1).length ? "" : w; };
  function hire(side, inn, type, ev, pickSpot) {
    if (!ev && hireWhy(side, inn, type) && !(pickSpot && !hireWhy2(side, inn, type))) return null;
    const cost = hireCost(side, type), P = G.P[side];
    let spot = ev ? tileAt(ev.c, ev.r) : freeNear(inn, 2, (a, b) => Math.min(...G.units.filter((u) => u.side === side).map((u) => hexDist(u, a))) - Math.min(...G.units.filter((u) => u.side === side).map((u) => hexDist(u, b))));
    if (!ev && pickSpot) { const ps = nearSpots(inn, 2, 1).find((x) => x.c === pickSpot.c && x.r === pickSpot.r); if (ps) spot = ps; }
    if (!spot || unitAt(spot.c, spot.r)) return null;
    P.gold -= cost[0]; P.prov -= cost[1]; gOut(side, cost[0]); { const s16 = stOf(side); if (s16) s16.raised++; }
    inn.last = Object.assign({}, inn.last || {}, { [side]: G.turn });
    const u = makeUnit(side, type, spot.c, spot.r, { moved: true, acted: true });
    if (rv21() && type === "mage") u.elem = (elem && MAGE_ELEMS.includes(elem)) ? elem : (side === me() ? trainMageElem : aiPickElem(side));
    rec({ type: "hire", side, cid: inn.id, typ: type, c: spot.c, r: spot.r });
    if (sideFriend(side) || seen(spot.c, spot.r)) { ring(spot.c, spot.r, "#d2ac5c"); log(`${sideFriend(side) ? "You hire" : `${heroName(side)} hires`} a <b>${nameFor(UT[type], side)}</b> at the Sellsword Inn.`, sideFriend(side) ? "good" : "warn"); Snd.play("hire"); }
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
    if (sideFriend(side)) { log(`<b>The ${uname(c)} are your friends now</b>${how ? ` (${how})` : ""}: ${D.perk}.`, "good"); Snd.play("befriend"); }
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
    const t = CAMP[c.type].tribute; G.P[side].gold -= t[0]; G.P[side].prov -= t[1]; gOut(side, t[0]);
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
  function train(side, type, at, elem, pickSpot) {
    const b = ub(side, type), P = G.P[side];
    if (!canAfford(side, b.cost)) return null;
    if (!reqOk(side, b)) return null;
    if (supplyUsed(side) + b.sup > supplyCap(side)) return null;
    if (at && (at.type !== "barracks" || at.side !== side || !G.units.includes(at) || type === "forager")) return null;
    let spot = at ? barracksSpot(at) : spawnSpot(side);
    if (pickSpot) { const ps = spawnSpots(side, at, type).find((t) => t.c === pickSpot.c && t.r === pickSpot.r); if (ps) spot = ps; else if (!spot) return null; }
    if (!spot) return null;
    P.gold -= b.cost[0]; P.prov -= b.cost[1]; gOut(side, b.cost[0]);
    const u = makeUnit(side, type, spot.c, spot.r, { moved: true, acted: true });
    if (rv21() && type === "mage") u.elem = (elem && MAGE_ELEMS.includes(elem)) ? elem : (side === me() ? trainMageElem : aiPickElem(side));
    if (rv19() && P.gt) vetUp(u);
    if (G.lc && type === "sv_k9") lcDogFor(u);
    { const s16 = stOf(side); if (s16) s16.raised++; }
    rec({ type: "train", side, typ: type, c: spot.c, r: spot.r, id: u.id, at: at ? at.id : undefined, elem: u.elem || undefined });
    if (side === me()) { G.stats.trained++; Snd.play("train"); ring(spot.c, spot.r, "#d2ac5c"); log(`A <b>${uname(u)}</b> joins from the ${at ? "Barracks" : "tavern"}. Ready next turn.`); computeVis(); }
    return u;
  }
  function buildSpots(side) {
    side = side || me();
    const h = heart(side); if (!h) return [];
    return G.map.filter((t) => hexDist(t, h) <= 2 && hexDist(t, h) >= 1 && t.t === "." && !unitAt(t.c, t.r));
  }
  function build(type, t, side) {
    side = side || me();
    const bc = bCost(side, type);
    if (!canAfford(side, bc)) return;
    G.P[side].gold -= bc[0]; G.P[side].prov -= bc[1]; gOut(side, bc[0]);
    makeUnit(side, type, t.c, t.r);
    { const s16 = stOf(side); if (s16) s16.bld++; }
    if (type === "smithy") G.P[side].forge = true;
    rec({ type: "build", typ: type, c: t.c, r: t.r, side });
    Snd.play("build"); ring(t.c, t.r, "#d2ac5c");
    log(`The ${nameFor(UT[type], side)} is raised.`, "good");
    computeVis();
  }
  function upgradeHall(side) {
    const P = G.P[side];
    if (P.hall || !canAfford(side, hallCost())) return;
    P.gold -= hallCost()[0]; P.prov -= hallCost()[1]; P.hall = true; gOut(side, hallCost()[0]);
    const h = heart(side); if (h) { h.mhp += 30; h.hp += 30; }
    rec({ type: "hall", side });
    if (side === me()) { Snd.play("build"); if (h) ring(h.c, h.r, "#f0d48e"); log(`<b>${rv19() ? "The Alehouse" : "The Great Hall"}</b> opens: more gold and ${rv5() ? nameFor(UT.rider, side) + "s" : "Ironhoof Riders"}.`, "good"); }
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
      P.gold += u.cg; P.prov += u.cp; gIn(u.side, u.cg);
      if (lvOn(u)) gainXP(u, Math.floor((u.cg + u.cp) / 3));
      if (show) { floatText(u.c, u.r, `+${u.cg} gold${u.cp ? ` +${u.cp} prov` : ""}`, "#d2ac5c"); Snd.play("coin"); }
      if (isFriend(u)) log(`${uname(u)} hauls home ${u.cg ? `${u.cg} gold` : ""}${u.cg && u.cp ? " and " : ""}${u.cp ? `${u.cp} provisions` : ""}.`, "good");
      if (isMine(u)) G.stats.hauled = (G.stats.hauled || 0) + u.cg + u.cp;
      u.cg = 0; u.cp = 0;
    }
    if (u.gat) return;
    const room = carryCap(u) - u.cg - u.cp; if (room <= 0) return;
    const t = gatherSpot(u); if (!t) return;
    const grBonus = (G && ((G.endless && G.endless.mod === "gold_rush") || (Array.isArray(G.muts) && G.muts.includes("gold_rush"))) && (t.t === "g" || t.t === "G")) ? 2 : 0;
    const amt = Math.min(room, GATHER[t.t] * (sk() ? SKX[t.t] : 1) + (isDw(u.side) ? 3 : 0) + grBonus); u.gat = true;
    if (t.t === "p") u.cp += amt; else u.cg += amt;
    if (show) floatText(u.c, u.r, `+${amt} ${t.t === "p" ? "prov" : "gold"} carried`, "#f0d48e");
  }
  function fbSpots(u, type) {
    const L = nbrs(u.c, u.r).map(([c, r]) => tileAt(c, r)).filter((t) => TER[t.t].cost < 9 && !"gGprd".includes(t.t) && !t.raise && !t.obj && !unitAt(t.c, t.r));
    if (type !== "barracks") return L;
    if (barracksOf(u.side).length >= 2) return [];
    const foeH = G.units.filter((x) => x.type === "heart" && team(x.side) !== team(u.side));
    return L.filter((t) => foeH.every((h) => hexDist(t, h) > 2));
  }
  const barracksOf = (side) => G.units.filter((x) => x.side === side && x.type === "barracks");
  const barracksSpot = (b) => { const L = nbrs(b.c, b.r).map(([c, r]) => tileAt(c, r)).filter((t) => t && TER[t.t].cost < 9 && !unitAt(t.c, t.r)); return L[0] || null; };
  const barracksRoster = (side) => roster(side).filter((t) => t !== "forager");
  function fbuild(u, type, t, ev) {
    const b = UT[type], P = G.P[u.side], bc = bCost(u.side, type);
    if (!ev && (u.acted || !fbList(u).includes(type) || !canAfford(u.side, bc) || !fbSpots(u, type).some((x) => x === t))) return false;
    P.gold -= bc[0]; P.prov -= bc[1]; u.acted = true; gOut(u.side, bc[0]); { const s16 = stOf(u.side); if (s16) s16.bld++; }
    makeUnit(u.side, type, t.c, t.r);
    rec({ type: "fbuild", id: u.id, typ: type, c: t.c, r: t.r });
    if (unitSeen(u)) { Snd.play("build"); ring(t.c, t.r, "#d2ac5c"); }
    if (isFriend(u)) log(`${uname(u)} raises a <b>${nameFor(b, u.side)}</b>.`, "good");
    computeVis();
    return true;
  }
  function canRaise(u) {
    const t = tileAt(u.c, u.r);
    return rv2() && u.type === "forager" && !u.acted && t.t === "." && !t.raise && !t.owner && canAfford(u.side, raiseCost(u.side)) && !G.units.some((x) => x !== u && x.c === u.c && x.r === u.r);
  }
  function raiseFarm(u, ev) {
    const t = tileAt(u.c, u.r);
    if (!ev && !canRaise(u)) return false;
    G.P[u.side].gold -= raiseCost(u.side)[0]; gOut(u.side, raiseCost(u.side)[0]); u.acted = true; t.raise = { side: u.side, left: raiseTurns(u.side) };
    rec({ type: "raise", id: u.id, c: t.c, r: t.r });
    if (unitSeen(u)) { Snd.play("build"); ring(t.c, t.r, "#9fd59a"); }
    if (isFriend(u)) log(`${uname(u)} breaks ground for a <b>Farmstead</b>. Ready in ${raiseTurns(u.side) === 1 ? "1 turn" : "2 turns"}.`, "good");
    return true;
  }
  const ladleName = (u) => { const f = facOf(u.side); if (f && FABN[f]) return FABN[f].ladle; if (f) return f === "undead" ? "Bone Broth" : "Hearty Ladle"; return team(u.side) === "e" ? "Bone Broth" : "Hearty Ladle"; };
  async function ladleHeal(u, amt) {
    const show = unitSeen(u);
    u.acted = true; u.cd.ladle = 3;
    if (show) { log(`${uname(u)} serves the <b>${ladleName(u)}</b>: adjacent allies heal ${amt}.`, isFriend(u) ? "good" : ""); Snd.play("heal"); }
    for (const o of G.units) if (o !== u && team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) === 1) heal(o, amt, show, u);
    await sleep(350);
  }
  async function ladle(u) {
    if (u.type !== "cook" || u.acted || u.cd.ladle) return;
    const amt = rand(6) + 2 + (lvOn(u) ? ulv(u) - 1 : 0) + (facOf(u.side) === "humans" ? 2 : 0);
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
      if (hurt) heal(hurt, facOf(side) === "humans" ? 5 : 3, unitSeen(hurt), u);
    }
    for (const u of G.units.slice()) if (u.side === side && u.type === "forager") forage(u, unitSeen(u));
    for (const s of G.units) if (s.side === side && s.type === "bastion") for (const o of G.units) if (o !== s && o.side === side && isBld(o) && !isCamp(o) && hexDist(o, s) === 1 && o.hp < o.mhp) heal(o, 3, unitSeen(o));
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
    if (rv7() && side === order()[0] && G.turn > 1) { const W = wxNow(), W0 = wxAt(G.turn - 1); if (!wxSame(W, W0)) { log(`${W.night !== W0.night ? (W.night ? "Night falls over the table." : "Dawn breaks.") : ""} ${W.w !== W0.w ? (W.w === "clear" ? "The skies clear." : W.w === "rain" ? "Rain sweeps in." : "Fog rolls in.") : ""}`.trim() + " Tap the sky badge to see who it helps.", "sys"); fogDirty = true; } }
    if (side === order()[0] && G.weatherMode === "dynamic" && G.turn > 1 && (G.turn - 1) % 4 === 0) rotateBattlefieldWeather();
    const P = G.P[side];
    const h = heart(side);
    for (const x of G.units) if (x.taunt && x.taunt.by === side) delete x.taunt;
    if (rv15()) for (const x of G.units) if (x.hid && team(x.side) !== team(side) && --x.hidT <= 0) { x.hid = 0; x.hidT = 0; }
    if (rv12()) for (const x of G.units) if (x.side !== side && x.ctr) x.ctr = 0;
    for (const u of G.units) {
      if (u.side !== side) continue;
      u.moved = false; u.acted = false; u.movedDist = 0; u.buff = {}; u._vgUsed = false; if (u.gat) u.gat = false; if (u.ow) delete u.ow;
      if (u.type === "hero" && bfWeather() === "moonlit" && u.hp > 0 && u.hp < u.mhp) { heal(u, 1, unitSeen(u)); }
      if (u._hubT1mv && (G.story || G.endless) && G.turn === 1) u.buff.mv = (u.buff.mv || 0) + (typeof u._hubT1mv === "number" ? u._hubT1mv : 1); // 6.2 signature dish, 6.3 Spiced Road Ale & 6.5 Tavern Time
      if (u._mutT1mv && Array.isArray(G.muts) && G.muts.includes("swift_march") && G.turn === 1) u.buff.mv = (u.buff.mv || 0) + 1; // 6.7 Swift March mutator
      if (u._hubT1atk && G.story && G.turn === 1) u.buff.hubAtk = 1; // 6.3 Arcane Cider Turn-1 Attack fix
      if (u.sageAc > 0) u.sageAc--;
      if ((rv23() || (G.story && u.relic)) && u.relic === "trollblood" && !isBld(u) && u.hp < u.mhp) { const tb = Math.min(3, u.mhp - u.hp); heal(u, tb, unitSeen(u)); if (unitSeen(u)) ring(u.c, u.r, "#f0d48e"); }
      for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
      if (u.stun > 0) { u.stun--; u.moved = u.acted = true; }
      if (u.pin > 0) { u.pin--; u.moved = true; }
      if (u.weak > 0) u.weak--;
      if (u.frail > 0) u.frail--;
      if (u.ttl > 0) u.ttl--;
      if (!isBld(u) && h && hexDist(u, h) <= 1) u.hp = Math.min(u.mhp, u.hp + (hasUp(side, "kitchen") ? 6 : 4));
      if (u.type === "heart" && hasUp(side, "oven") && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + 3);
      if (u.type === "hero") u.hp = Math.min(u.mhp, u.hp + 1);
      if (u.poison > 0) { const pd = Math.min(2, u.hp - 1); if (pd > 0) { u.hp -= pd; if (unitSeen(u)) floatText(u.c, u.r, `${pd} poison`, "#b6f0a0"); } u.poison--; }
      if (rv14() && !isBld(u) && facOf(side) === "lizardfolk" && u.hp < u.mhp && wetNear(u)) heal(u, 2, unitSeen(u));
      if (rv5() && !isBld(u) && ub(side, u.type).regen && u.hp < u.mhp) { const t0 = tileAt(u.c, u.r); heal(u, ub(side, u.type).regen * (t0 && t0.t === "f" ? 2 : 1), unitSeen(u)); }
      if (isBld(u) && u.hp < u.mhp && u.type !== "heart") { if (rv11() && u.type === "thorn") { const t1 = tileAt(u.c, u.r); if (t1 && t1.t === "f") heal(u, 3, unitSeen(u)); } else u.hp = Math.min(u.mhp, u.hp + 1); }
    }
    if (rv15()) for (const x of G.units.filter((x) => x.side === side && SUMT[x.type] && x.ttl !== undefined && x.ttl <= 0)) { unsummon(x, true); if (sideFriend(side)) log(`Your ${uname(x)} fades away.`, "sys"); }
    const hh = P.hero;
    if (side === "p" && G.turn === 2 && G.ttMods && G.ttMods.seraTurn2Heal > 0 && !G._seraT2Healed && hh && G.units.includes(hh)) {
      G._seraT2Healed = true;
      const amt = Math.min(G.ttMods.seraTurn2Heal, hh.mhp - hh.hp);
      if (amt > 0) { heal(hh, amt, true); ring(hh.c, hh.r, "#88e6a8"); log("<b>Sera's Sun-Distilled Vial</b> restores +" + amt + " HP to " + uname(hh) + "!", "good"); }
    }
    if (rv5() && hh && G.units.includes(hh) && ub(side, "hero").aura) {
      const amt = ub(side, "hero").aura + Math.floor(hh.lv / 2);
      for (const o of G.units) if (o !== hh && team(o.side) === team(side) && !isBld(o) && hexDist(o, hh) === 1 && o.hp < o.mhp) heal(o, amt, unitSeen(o));
    }
    if (P.heroDown > 0) {
      P.heroDown--;
      if (P.heroDown === 0) {
        const s = spawnSpot(side);
        if (s) {
          const hr = P.hero; hr.hp = hr.mhp; hr.c = s.c; hr.r = s.r; hr.moved = hr.acted = false; hr.buff = {}; hr.cd = {}; hr.stun = 0;
          G.units.push(hr);
          if (side === me() && !isBot(side) && !G.replaying) heroBackPend = hr;
          if (sideFriend(side)) { log(`${heroName(side)} is back on their feet.`, "good"); ring(s.c, s.r, "#f0d48e"); }
        } else P.heroDown = 1;
      }
    }
    const inc = income(side);
    if (m31() && side === G.solo) { inc.g *= 2; inc.p *= 2; }
    P.gold += inc.g; P.prov += inc.p; gIn(side, inc.g);
    if (rv16() && side === order()[0] && G.turn > 1) benWander();
    if (rv16()) for (const x of G.units) if (x.type === "momba" && x.side === side) mombaScale(x);
    if (rv2()) rv2Start(side);
    if (rv4()) campStart(side);
    if (rv2() && side === order()[0] && lastOrders() > (G.lo || 0)) { G.lo = lastOrders(); log(`<b>Last orders!</b> The tavern is closing: every piece gets +${G.lo} to hit and damage.`, "warn"); }
    if (side === "e" && !isOnline() && !G.lc) {
      const D = dcfg();
      if (!P.forge && G.turn >= D.forge) { P.forge = true; log(rv5() ? `Rumor: ${folk("e")} lit a forge. Their troops hit harder.` : `Rumor: the Hollow Court lit a bone forge. Their troops hit harder.`, "warn"); }
      if (!P.hall && G.turn >= D.hall && P.gold >= 40) { P.hall = true; P.gold -= 40; if (h) { h.mhp += 30; h.hp += 30; } log(rv5() ? `Rumor: ${folk("e")} opened a great hall. ${nameFor(UT.rider, "e")}s are coming.` : `Rumor: grave hounds are howling around the Barrow Spire.`, "warn"); }
    }
    if (side === order()[0]) for (const u of G.units) if (u.side === "n" && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + 2);
    computeVis();
    return inc;
  }
  // the Bone Spire (rules v11): no roll. Drains 1 HP from every foe within 2 and heals itself by the total (up to its max).
  async function boneDrain(s) {
    if (!G.units.includes(s)) return;
    const foes = G.units.filter((d) => team(d.side) !== team(s.side) && d.side !== "n" && !isBld(d) && !d.tw && hexDist(s, d) <= UT.spire.rng);
    if (!foes.length) return;
    rec({ type: "drain", id: s.id });
    const show = unitSeen(s) || foes.some((d) => unitSeen(d));
    if (show) { focus(s.c, s.r); ring(s.c, s.r, "#b79cf0"); Snd.play("spell"); await sleep(pace === "fast" ? 160 : 320); }
    let got = 0;
    for (const d of foes) {
      if (!G.units.includes(d) || G.over) continue;
      d.hp -= 1; got++;
      if (show) { floatText(d.c, d.r, "-1", "#d6c4ff"); ring(d.c, d.r, "#b79cf0"); }
      if (d.hp <= 0) await kill(d, s);
    }
    if (!G.units.includes(s)) return;
    const gained = heal(s, got, show);
    if (isFriend(s) || show) log(`${uname(s)} drains ${got} HP from ${got === 1 ? "a foe" : got + " foes"}${gained < got ? ` (healed ${gained})` : ""}.`, isFriend(s) ? "good" : "");
    if (show) await sleep(pace === "fast" ? 120 : 260);
  }
  async function structuresFire(side) {
    if (G.lc && G.rv >= 18) { await lcFenceZap(side); if (G.over) return; }
    if (rv19()) { await tavernBrawl(side); if (G.over) return; }
    for (const s of G.units.slice()) {
      if (G.over) return;
      if (s.side !== side || !isBld(s) || !G.units.includes(s)) continue;
      if (s.type === "spire") { if (rv11()) await boneDrain(s); continue; }
      if (!UT[s.type].atk) continue;
      if (UT[s.type].tt && !rv11()) continue;
      const foes = G.units.filter((d) => team(d.side) !== team(side) && d.side !== "n" && !isBld(d) && !d.tw && hexDist(s, d) <= UT[s.type].rng && !hidFrom(d, team(side)));
      if (!foes.length) continue;
      foes.sort((a, b) => a.hp - b.hp);
      await attack(s, foes[0], s.type === "thorn" ? { quick: true, pin: true } : { quick: true });
    }
  }
  async function creepsAct() {
    for (const c of G.units.slice()) {
      if (G.over) return;
      if (c.side !== "n" || !G.units.includes(c) || c.peace || isCamp(c) || !UT[c.type].atk) continue;
      if (c.stun > 0) { c.stun--; continue; }
      const foes = G.units.filter((d) => d.side !== "n" && !isBld(d) && !d.tw && hexDist(c, d) === 1 && !hidFrom(d, "n"));
      if (!foes.length) { if (c.cl && rv19()) await nacClaimedAct(c); continue; }
      foes.sort((a, b) => a.hp - b.hp);
      await attack(c, foes[0], { quick: true });
    }
    if (rv16() && !rv22() && !G.over) await mombaRoam();
    if (rv19() && !rv22() && !G.over) await nacRoam();
  }
  async function enemyPhase() {
    if (G.ffa) {
      const rivals = order().filter((sd) => sd !== me() && !isOut(sd));
      for (const sd of rivals) {
        if (G.over || isOut(sd)) continue;
        startTurn(sd);
        updateUI();
        await banner(`${folk(sd)} stirs`, "Rival realm's move…", pace === "fast" ? 280 : 560);
        await aiPlay(sd);
        if (G.over) return;
        await structuresFire(sd);
        if (G.over) return;
      }
      await creepsAct();
      actor = null;
      return;
    }
    startTurn("e");
    if (G.mission) missionRaid();
    updateUI();
    await banner(`${folk("e")} stirs`, "Their move…", pace === "fast" ? 600 : 1100);
    await aiPlay("e");
    if (G.over) return;
    await structuresFire("e");
    if (G.over) return;
    await creepsAct();
    actor = null;
  }
  function applyFaction(side, f) {
    if (!FAC[f]) f = "humans";
    G.fac = Object.assign({}, G.fac, { [side]: f });
    const done = new Set();
    for (const u of [...G.units, G.P[side] && G.P[side].hero].filter(Boolean)) {
      if (u.side !== side || done.has(u)) continue;
      done.add(u);
      if (isBld(u)) { if (u.type === "heart" && f === "humans") { u.mhp += 10; u.hp += 10; } continue; }
      const b = ub(side, u.type), lost = u.mhp - u.hp, extra = u.mhp - UT[u.type].hp;
      u.mhp = b.hp + extra; u.hp = Math.max(1, u.mhp - lost);
    }
    if (sideFriend(side)) log(`You lead <b>${FAC[f].folk}</b> (${FAC[f].name}). ${FAC[f].perk}: ${ftxt(f, "perkDesc")}`, "quest");
  }
  function applyClass(side, c) {
    if (!HCL[c]) c = "warrior";
    const h = G.P[side] && G.P[side].hero, before = ub(side, "hero").hp;
    G.hcls = Object.assign({}, G.hcls, { [side]: c });
    const d = ub(side, "hero").hp - before;
    if (h) { h.mhp += d; h.hp = Math.max(1, Math.min(h.mhp, h.hp + d)); }
    if (sideFriend(side)) log(`Your hero is a <b>${HCL[c].name}</b>: ${heroName(side)}, ${heroTitle(side)}. ${clsStats(c, facOf(side))}.`, "quest");
  }
  async function beginPlayerTurn(first, resumed) {
    if (rv5() && G.fac && G.fac[me()] === "?") applyFaction(me(), myFac());
    if (rv5() && G.hcls && G.hcls[me()] === "?") applyClass(me(), myCls());
    { const c = clanPref(false); if (c && !G.over && clanOf(me()) !== c) G.clan = Object.assign({}, G.clan, { [me()]: c }); }
    undoReset();
    let inc = { g: 0, p: 0 };
    if (resumed) { G.side = me(); computeVis(); }
    else inc = startTurn(me());
    G.started = true;
    G.recording = isOnline();
    recEvents = [];
    if (!resumed) {
      G.rumor = (G.rumor + 1) % RUMORS.length;
      if (!first) log(`<span class="rumor">${RUMORS[G.rumor]}</span>`);
      log(G.lc ? lcIncLine(inc) : `Turn ${G.turn}: +${inc.g} gold, +${inc.p} provisions.`);
    }
    if (G.mission && !resumed) { await missionTurn(); if (G.over) return; }
    if (G.custom && !resumed && G.side === "p") { await customTurnCheck(); if (G.over) return; }
    if (G.lc && !resumed) { await lcAfterStart(me()); if (G.over) return; updateUI(); }
    if (G.sk && G.turn === 1 && !resumed) log(`<b>Skirmish.</b> A quick table: ${G.cap} turns, then the highest score wins (tavern HP + pieces + gold). Topple the other tavern to win at once.`, "quest");
    if (G.sk && G.cap && G.turn === G.cap && !resumed) log(`<b>Last round!</b> Turn ${G.cap} is the final turn. Spend your gold and strike while you can.`, "warn");
    Snd.play("horn");
    if (!isOnline()) save();
    if (isNetRoom() && !resumed) netSave();
    updateUI();
    const who = G.lc ? lcWho() : clanOf(me()) ? `Your move, ${clanOf(me())}` : team(me()) === "p" ? "Your move, adventurer" : "Your move, Gourmand";
    await banner(`Turn ${G.turn}`, who, 1000);
    if (rv12() && G.P[me()] && G.P[me()].boonPend) { await resolveBoon(me()); if (isNetRoom()) netSave(); }
    offerHeroSpot();
    if (autoplayP) setTimeout(() => autoTurn(), 30);
  }
  async function endTurn() {
    if (!G || G.busy || G.over || G.side !== me()) return;
    undoReset("Your turn is over.");
    sel = null; mode = null; spawnMode = null; heroBackPend = null; reachInfo = null; tileInfo = null;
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
      if (G.lc) { await lcEndTurn(); return; }
      if (G.mode === "local") {
        const nextLocal = G.localSide === "p" ? "e" : "p";
        if (nextLocal === "p") G.turn++;
        G.localSide = nextLocal;
        G.side = nextLocal;
        await beginPlayerTurn();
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
    if (!alreadyOver && window.OnyxHall) {
      const mMode = G.lc ? "lastcall" : G.custom ? "arcade" : G.daily ? "daily" : G.endless ? "endless" : G.story ? "story" : G.mission ? "mission" : G.sk ? "skirmish" : "versus";
      if (G.endless && G.endless.round) OnyxHall.record("endless_round", { round: iWon ? G.endless.round + 1 : G.endless.round });
      if (iWon) OnyxHall.record("win", {
        faction: facOf(me()),
        mode: mMode,
        endlessRound: G.endless ? (G.endless.round + 1) : 0,
        daily: !!G.daily,
        lastCall: !!G.lc,
        arcade: !!G.custom
      });
    }
    try { localStorage.removeItem(G && G.lc ? LC_SAVE : SAVE_KEY); } catch (e) {}
    if (winner === "p") { const q = G.quests.find((x) => x.id === "spire"); if (q) q.done = true; }
    let rkSes = null;
    if (isNetRoom()) {
      try { const ss = window.OnyxNet.session(); if (ss && ss.kind !== "4" && rkRooms()[ss.code]) rkSes = ss; } catch (e) {}
      if (!alreadyOver) { try { await netFinish(winner); } catch (e) {} }
      try { window.OnyxNet.session(null); } catch (e) {}
    }
    if (rkSes) setTimeout(() => rkSettle(rkSes.code, rkSes.token), 900);
    Snd.play(iWon ? "win" : "lose");
    await sleep(700);
    const mins = Math.max(1, Math.round((Date.now() - G.stats.t0) / 60000));
    const s = G.stats;
    const names = m31() ? { p: "The Three Clans", e: "The Lone Champion" } : isTeams() ? { p: "Team Emerald", e: "Team Pale" } : { p: armyName("p"), e: armyName("e") };
    try { v4Results(winner); } catch (e) { console.error(e); }
    if (G.lc) { lcResults(winner, iWon); show("result"); updateUI(); return; }
    const mbtn = $("#btn-missions"); if (mbtn) mbtn.hidden = !G.mission;
    { const sb = $("#btn-story"); if (sb) sb.hidden = true; const eb = $("#btn-endless"); if (eb) eb.hidden = true; const db = $("#btn-daily"); if (db) db.hidden = true; const fb = $("#btn-forge-res"); if (fb) fb.hidden = !G.custom; }
    if (G.mission) {
      const D = mdef(), stars = iWon ? 1 + (G.turn <= D.par ? 1 : 0) + (G.turn <= D.par && !G.mission.fell ? 1 : 0) : 0;
      if (iWon && !G.story) mprogSet(D.id, stars);
      let hubRew = null;
      if (G.story) {
        if (iWon) sprogSet(G.story.f, G.story.i + 1);
        if (window.OnyxHub && window.OnyxHub.recordResult) {
          const chList = STORY[G.story.f].ch;
          hubRew = window.OnyxHub.recordResult(G.story.f, G.story.i, {
            win: iWon, turns: G.turn, par: D.par, stars,
            chTitle: chList[G.story.i].title, totalCh: chList.length,
            nextTitle: chList[G.story.i + 1] ? chList[G.story.i + 1].title : null
          }, { done: sprog()[G.story.f] || 0, defCls: myCls(), defElem: myHeroElem() });
        }
      }
      { const sb = $("#btn-story"); if (sb) { sb.hidden = !G.story; sb.textContent = iWon ? "Continue to Tavern Hub" : "Return to O'Neill's Tavern"; } if (mbtn) mbtn.hidden = !!G.story; }
      $("#result-title").textContent = iWon ? "Mission Complete" : "Mission Failed";
      $("#result-sub").textContent = iWon ? (foeText(D.win) + " " + "★".repeat(stars) + "☆".repeat(3 - stars)) : (G.mission.why || foeText(D.lose));
      const hero = G.P[me()] && G.P[me()].hero;
      const rewLi = hubRew ? ("<li><b>+" + hubRew.gold + "g</b> Campaign Gold" + (hubRew.win ? (" · +" + hubRew.xp + " XP") : " (regroup)") + "</li>") : "";
      $("#result-stats").innerHTML = "<li><b>" + D.name + "</b></li><li><b>" + G.turn + "</b> turns (par " + D.par + ")</li><li><b>" + s.kills + "</b> foes defeated</li><li><b>" + (s.hired || 0) + "</b> hired</li><li>Hero level <b>" + (hero ? hero.lv : 1) + "</b></li><li>" + (iWon ? ("<b>" + stars + "</b> of 3 stars") : "Try again") + "</li>" + rewLi;
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.custom) {
      const hero = G.P[me()] && G.P[me()].hero;
      $("#result-title").textContent = iWon ? (G.custom.name + " · Victory!") : (G.custom.name + " · Defeat");
      $("#result-sub").textContent = G.custom.endReason || (iWon ? "You conquered the custom Arcade scenario!" : "The rival warband claimed the table.");
      $("#result-stats").innerHTML = "<li><b>" + G.turn + "</b> turns</li><li><b>" + mins + "</b> min</li><li><b>" + s.kills + "</b> foes defeated</li><li><b>" + (G.custom.relicsClaimed || 0) + "</b> relics claimed</li><li>Hero Lv. <b>" + (hero ? hero.lv : 1) + "</b></li>";
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.daily) {
      const hero = G.P[me()] && G.P[me()].hero;
      const db = $("#btn-daily");
      const dr = window.OnyxDaily ? window.OnyxDaily.recordResult(G.daily.dateKey, { won: iWon, turns: G.turn, kills: s.kills, grand: !!G.grand, diff: G.diff }) : null;
      if (db) { db.hidden = false; db.textContent = "Return to Daily Challenge"; }
      dailyRefreshBadge();
      if (iWon) {
        $("#result-title").textContent = "Daily Challenge Cleared!";
        $("#result-sub").textContent = dr ? ("Score: " + dr.score + (dr.newBestScore ? " · ★ New Best!" : "") + " · Daily Streak: " + dr.streak + " (Best " + dr.bestStreak + ").") : "Victory in Today's Tavern Challenge!";
      } else {
        $("#result-title").textContent = "Daily Challenge Failed";
        $("#result-sub").textContent = "Dust off the dice — you can retry Today's Tavern Challenge anytime!";
      }
      const mutTxt = (G.muts && G.muts.length && window.OnyxDaily) ? G.muts.map((id) => (window.OnyxDaily.MUT_MAP[id] && window.OnyxDaily.MUT_MAP[id].name) || id).join(", ") : "Classic";
      $("#result-stats").innerHTML = "<li><b>" + G.daily.dateKey + "</b> Daily</li><li><b>" + (dr && iWon ? dr.score : 0) + "</b> score</li><li><b>" + (dr ? dr.streak : 0) + "</b> streak</li><li><b>" + G.turn + "</b> turns</li><li><b>" + s.kills + "</b> foes defeated</li><li>Mutators: <b>" + mutTxt + "</b></li>";
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.endless) {
      const hero = G.P[me()] && G.P[me()].hero;
      const eb = $("#btn-endless");
      if (iWon) {
        const er = window.OnyxEndless ? window.OnyxEndless.recordVictory({ heroXp: hero ? hero.xp : 0, heroRelic: hero && hero.relic ? hero.relic : null, turns: G.turn, kills: s.kills }) : null;
        if (eb) { eb.hidden = false; eb.textContent = "Return to Endless Tavern"; }
        $("#result-title").textContent = "Round " + G.endless.round + " Cleared" + (G.endless.isBoss ? " · ★ Boss Slain!" : "!");
        $("#result-sub").textContent = er ? ("+" + er.goldEarned + " Run Gold" + (er.isBoss ? " (2× Boss Bounty!)" : "") + (er.newBest ? " · ★ New Best Streak!" : "") + " — Choose 1 of 3 Run Boons at the Tavern.") : "Victory in the Endless Tavern Run!";
        const relName = hero && hero.relic && RELICS[hero.relic] ? RELICS[hero.relic].name : "None";
        $("#result-stats").innerHTML = "<li><b>Round " + G.endless.round + "</b>" + (G.endless.isBoss ? " (Boss)" : "") + "</li><li><b>+" + (er ? er.goldEarned : 0) + "g</b> Run Gold</li><li><b>" + G.turn + "</b> turns</li><li><b>" + s.kills + "</b> foes defeated</li><li>Hero Lv. <b>" + (hero ? hero.lv : 1) + "</b> (" + (hero ? hero.xp : 0) + " XP)</li><li>Carried Relic: <b>" + relName + "</b></li>";
      } else {
        const ed = window.OnyxEndless ? window.OnyxEndless.recordDefeat({ turns: G.turn, kills: s.kills }) : null;
        if (eb) { eb.hidden = false; eb.textContent = "View Run Summary"; }
        $("#result-title").textContent = "Run Over · Round " + G.endless.round;
        $("#result-sub").textContent = ed ? ("Cleared " + ed.wonRounds + " " + (ed.wonRounds === 1 ? "round" : "rounds") + (ed.newBest ? " — ★ New All-Time Best Streak!" : "") + ".") : "Your Endless Tavern Run has ended.";
        $("#result-stats").innerHTML = "<li><b>Round " + G.endless.round + "</b> reached</li><li><b>" + (ed ? ed.wonRounds : 0) + "</b> rounds cleared</li><li><b>" + G.turn + "</b> turns</li><li><b>" + s.kills + "</b> foes defeated</li><li>Hero Lv. <b>" + (hero ? hero.lv : 1) + "</b></li>";
      }
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.skEnd) {
      const my = G.skEnd[team(me())] || 0;
      const th = G.ffa ? Math.max(...order().filter((sd) => sd !== me()).map((sd) => G.skEnd[sd] || 0)) : G.skEnd[team(me()) === "p" ? "e" : "p"];
      $("#result-title").textContent = iWon ? "Victory on Points" : "Beaten on Points";
      $("#result-sub").textContent = iWon ? `Last orders are called and ${clanOf(me()) || "your table"} holds the most. Supper is served.` : `Last orders are called and ${rv5() ? folk(G.ffa ? winner : (team(me()) === "p" ? "e" : "p")) : "the Hollow Court"} holds more. Dust off the dice and roll again.`;
      $("#result-stats").innerHTML = `<li><b>${my}</b> your score</li><li><b>${th}</b> top rival</li><li><b>${G.cap}</b> turns</li><li><b>${mins}</b> min</li><li><b>${s.kills}</b> foes defeated</li>`;
      $("#result").classList.toggle("win", iWon);
      show("result"); updateUI(); return;
    }
    if (G.ffa) {
      $("#result-title").textContent = iWon ? "Last Tavern Standing!" : "The Tavern Falls";
      $("#result-sub").textContent = iWon
        ? `All 3 rival realms have fallen. ${clanOf(me()) || folk(me())} claims the ${G.epic ? "Epic Realm" : "table"}. Supper is served!`
        : `${folk(winner)} outlasted your realm on the ${G.epic ? "Epic Realm" : "4-player table"}. Dust off the dice and roll again.`;
    } else if (isOnline()) {
      $("#result-title").textContent = iWon ? "Victory" : "Defeat";
      $("#result-sub").textContent = iWon
        ? `${names[winner]} holds the table. Supper is served.`
        : `${names[winner]} holds the table. The pantry is theirs tonight.`;
    } else {
      $("#result-title").textContent = iWon ? "Victory" : "The Tavern Falls";
      $("#result-sub").textContent = rv5() ? (iWon ? `${nameFor(UT.heart, "e")} falls. ${folk("e")} scatters into the night.${clanOf(me()) ? ` ${clanOf(me())} holds the table.` : ""} Supper is served.` : `${folk("e")} has raided the pantry. Dust off the dice and roll again.`) : iWon ? "The Barrow Spire cracks down the middle and rolls one last 1. Supper is served." : "The Hollow Court has raided the pantry. Dust off the dice and roll again.";
    }
    const hero = G.P[me()] && G.P[me()].hero;
    $("#result-stats").innerHTML = `<li><b>${G.turn}</b> turns</li><li><b>${mins}</b> min</li><li><b>${s.kills}</b> foes defeated</li><li><b>${s.crits}</b> critical hits</li><li><b>${s.trained}</b> troops trained</li><li>Hero level <b>${hero ? hero.lv : 1}</b></li>`;
    $("#result").classList.toggle("win", iWon);
    show("result");
    updateUI();
  }

  // ---------------- fair AI knowledge (rules v6) ----------------
  // The computer sees only what its own pieces (and befriended camps) see. It remembers where it last saw
  // enemy pieces for a few turns (longer on harder tables), remembers buildings until it sees them gone,
  // and keeps its own explored map. Harder tables keep their economy bonuses but never get extra vision.
  const MEMT = { apprentice: 1, adventurer: 3, legend: 5 };
  function aiK(side) {
    const n = COLS * ROWS, tm = team(side);
    G.aim = G.aim || {};
    let M = G.aim[side];
    if (!M || typeof M.ex !== "string" || M.ex.length !== n) M = G.aim[side] = { ex: "0".repeat(n), mem: {} };
    const ex = M.ex.split(""), mem = M.mem || (M.mem = {});
    let vis = new Uint8Array(n);
    const memT = MEMT[G.diff] || 3;
    const isFoe = (u) => u.side !== "n" && team(u.side) !== tm;
    function refresh() {
      vis = new Uint8Array(n);
      for (const u of G.units) {
        let s = 0;
        if (isCamp(u)) { if (u.ally && team(u.ally) === tm) s = u.type === "lodge" ? 5 : 2; else continue; }
        else if (u.side !== "n" && team(u.side) === tm) s = st(u).sight;
        else continue;
        for (const t of G.map) if (hexDist(u, t) <= s) { const k = key(t.c, t.r); vis[k] = 1; ex[k] = "1"; }
      }
      const here = new Set();
      for (const u of G.units) if ((isFoe(u) || (u.side === "n" && !isCamp(u))) && vis[key(u.c, u.r)] && spotOk(u, tm)) { mem[u.id] = [u.c, u.r, u.type, u.side, G.turn, isBld(u) ? 1 : 0]; here.add(u.id); }
      for (const id in mem) {
        const m = mem[id];
        if (here.has(+id) || here.has(id)) continue;
        if (vis[key(m[0], m[1])] || (!m[5] && G.turn - m[4] > memT)) delete mem[id];
      }
      M.ex = ex.join("");
    }
    const see = (u) => !u || (u.side !== "n" && team(u.side) === tm) || (!!vis[key(u.c, u.r)] && spotOk(u, tm));
    const exp = (t) => ex[key(t.c, t.r)] === "1";
    const ghost = (id) => { const m = mem[id]; return m ? { id: +id, c: m[0], r: m[1], type: m[2], side: m[3], ghost: true, hp: 1, mhp: 1 } : null; };
    // enemy pieces it knows about: seen now, or remembered (as ghosts at the last spot)
    function known(pred) {
      const out = [], got = new Set();
      for (const u of G.units) if (isFoe(u) && vis[key(u.c, u.r)] && spotOk(u, tm) && (!pred || pred(u))) { out.push(u); got.add(u.id); }
      for (const id in mem) if (!got.has(+id) && mem[id][3] !== "n") { const g = ghost(id); if (!pred || pred(g)) out.push(g); }
      return out;
    }
    const hearts = () => known((u) => u.type === "heart");
    // where to look for the enemy base when it has not been found yet
    function guess(from) {
      if (G && G.ffa) {
        const corners = [
          { c: COLS - 1 - from.c, r: from.r },
          { c: from.c, r: ROWS - 1 - from.r },
          { c: COLS - 1 - from.c, r: ROWS - 1 - from.r }
        ].sort((a, b) => hexDist(from, a) - hexDist(from, b));
        for (const m of corners) if (!exp(m)) return m;
      }
      const m = { c: COLS - 1 - from.c, r: ROWS - 1 - from.r };
      if (!exp(m)) return m;
      let best = null, bd = 1e9;
      for (const t of G.map) if (!exp(t)) { const d = hexDist(t, m); if (d < bd) { bd = d; best = t; } }
      return best ? { c: best.c, r: best.r } : m;
    }
    // nearest unexplored tile, leaning toward a direction
    function frontier(u, lean) {
      let best = null, bs = 1e9;
      for (const t of G.map) {
        if (exp(t) || TER[t.t].cost >= 99) continue;
        const sc = hexDist(t, u) + (lean ? hexDist(t, lean) * 0.6 : 0);
        if (sc < bs) { bs = sc; best = t; }
      }
      return best;
    }
    refresh();
    return { side, refresh, see, exp, known, hearts, guess, frontier, mem, get vis() { return vis; } };
  }

  // ---------------- the rival AI ----------------
  // 6.1.1: on no-Tavern raid chapters (goal "notavern", The Thornwood Maze) the enemy side gets no reinforcements:
  // no training, building, hall / tavern upgrades or tavern mercs, so its garrison is fixed.
  const raidFixed = (side) => !!(G && G.mission && mdef() && mdef().goal === "notavern" && team(side) === "e");
  async function aiPlay(side) {
    if (rv16()) aiV4(side);
    if (rv6()) return aiPlayK(side);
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
  async function aiPlayK(side) {
    const K = aiK(side);
    const myHeart = heart(side) || (G.P[side].hero && G.units.includes(G.P[side].hero) ? G.P[side].hero : null) || G.units.find((u) => u.side === side);
    if (!myHeart) return;
    const kh = K.hearts().sort((a, b) => hexDist(a, myHeart) - hexDist(b, myHeart));
    const foeSide = order().find((sd) => team(sd) !== team(side) && !isOut(sd)) || (team(side) === "p" ? "e" : "p");
    let foeHeart = kh[0] || null;
    if (!foeHeart) { const g = K.guess(myHeart); foeHeart = { c: g.c, r: g.r, side: foeSide, type: "heart", ghost: true, guess: true, hp: 1, mhp: 1 }; }
    return aiPlay2(side, myHeart, foeHeart, K);
  }
  async function aiPlay2(side, myHeart, foeHeart, K) {
    const foe = foeHeart ? foeHeart.side : (team(side) === "p" ? "e" : "p");
    if (!myHeart || !foeHeart) return;
    aiCamps(side);
    const order0 = G.units.filter((u) => u.side === side && !isBld(u));
    // one piece walks to a neutral camp to befriend it or hire there
    let campGoal = null, campUnit = null;
    if (rv4()) {
      const P = G.P[side];
      const cands = G.units.filter((c) => isCamp(c) && (!K || K.exp(c)) && (c.type === "inn" ? P.gold >= 70 && supplyUsed(side) + 1 <= supplyCap(side) && G.units.filter((m) => m.side === side && UT[m.type].hire).length < 3 : !c.ally) && hexDist(c, myHeart) <= 14)
        .sort((a, b) => hexDist(a, myHeart) - hexDist(b, myHeart));
      campGoal = cands[0] || null;
      if (campGoal) campUnit = order0.filter((u) => !["hero", "forager", "cook", "cart"].includes(u.type) && !u.tw).sort((a, b) => hexDist(a, campGoal) - hexDist(b, campGoal))[0] || null;
    }
    // save coin for the camp when the walker is close
    let reserve = 0;
    if (campGoal && campUnit && hexDist(campUnit, campGoal) <= 6) reserve = campGoal.type === "inn" ? 70 : CAMP[campGoal.type].tribute[0] + 20;
    const fixedGarrison = raidFixed(side);
    if (!fixedGarrison) { if (side === "p" || isBot(side)) autoBuild(side); else aiTavern(side); }
    if (!fixedGarrison) aiTav44(side);
    // rules v19: once the army is big enough, the computer saves up for the Grand Tavern
    if (rv19()) { const P = G.P[side], n = G.units.filter((u) => u.side === side && !isBld(u) && u.type !== "hero").length; if (P.hall && !P.gt && G.turn >= (sk() ? 6 : 10) && n >= 8 && P.gold >= 70) reserve = Math.max(reserve, GTAV.cost[0]); }
    if (!fixedGarrison) aiBuy(side, reserve);
    const D = dcfg();
    const army = G.units.filter((u) => u.side === side && !isBld(u) && u.type !== "hero" && u.type !== "forager" && u.type !== "cook");
    const wave = isBot(side) || side === "e";
    const attackMode = army.length >= (wave ? D.wave : 5) || G.turn >= (wave ? D.waveTurn : 13) || !!(G.mission && mdef().raid && side === "e");
    const threats = G.units.filter((u) => team(u.side) !== team(side) && u.side !== "n" && !isBld(u) && hexDist(u, myHeart) <= 5 && (!K || K.see(u)));
    const claims = new Set(), fclaims = new Set();
    const order = G.units.filter((u) => u.side === side && !isBld(u)).sort((a, b) => (st(a).rng > 1) - (st(b).rng > 1) || hexDist(a, foeHeart) - hexDist(b, foeHeart));
    // scouts: while the enemy base is unknown (or quiet early on), the quickest pieces explore
    const scouts = new Set();
    if (K && (foeHeart.guess || (!attackMode && G.turn % 4 === 1))) {
      const quick = order.filter((u) => !["forager", "cook", "cart", "siege"].includes(u.type) && !u.tw && u !== campUnit && !(u.type === "hero" && u.hp < u.mhp * 0.6)).sort((a, b) => st(b).mv - st(a).mv || (a.type === "hero") - (b.type === "hero"));
      quick.slice(0, foeHeart.guess ? (G.diff === "legend" ? 3 : 2) : 1).forEach((u) => scouts.add(u));
    }
    let i = 0;
    for (const u of order) {
      if (G.over) return;
      if (!G.units.includes(u) || (u.moved && u.acted)) continue;
      if (K) K.refresh();
      const cx = { side, foe, myHeart, foeHeart, attackMode, threats, claims, fclaims, idx: i++, campGoal: u === campUnit ? campGoal : null, K, scout: scouts.has(u) };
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
    const want0 = facOf(side) ? FAC[facOf(side)].want : { shield: 0.38, bow: 0.3, mage: 0.14, rider: 0.18 };
    const want = rv12() && facOf(side) ? Object.assign({}, want0, { polearm: { humans: 0.14, elves: 0.08, orcs: 0.14, undead: 0.12, dwarves: 0.14, lizardfolk: 0.12, dragonborn: 0.12, goblins: 0.12 }[facOf(side)] }) : want0;
    const bks = rv12() ? barracksOf(side).filter((b) => barracksSpot(b)) : [];
    const trainT = (t) => (bks.length && t !== "forager" && t !== "cook" ? train(side, t, bks[0]) || train(side, t) : train(side, t));
    if (rv2()) {
      const cnt = (t) => G.units.filter((u) => u.side === side && u.type === t).length;
      const fit = (t) => canAfford(side, costOf(side, t)) && supplyUsed(side) + ub(side, t).sup <= supplyCap(side);
      const wantF = Math.min(G.diff === "legend" ? 4 : G.diff === "apprentice" ? 2 : 3, 1 + Math.floor(G.turn / 2));
      for (let n = 0; n < 2 && cnt("forager") < wantF && fit("forager"); n++) train(side, "forager");
      const fighters = G.units.filter((u) => u.side === side && !isBld(u) && !["hero", "forager", "cook"].includes(u.type)).length;
      if (fighters >= 4 && cnt("cook") < (fighters >= 10 ? 2 : 1) && fit("cook")) train(side, "cook");
      if (rv5() && facOf(side) && fighters >= 7) { for (const t of ["flyer", "brute", "siege"]) if (cnt(t) < 1 && reqOk(side, ub(side, t)) && fit(t)) { trainT(t); break; } }
    }
    for (let n = 0; n < 4; n++) {
      const mine = G.units.filter((u) => u.side === side && UT[u.type].cost && !isBld(u));
      const tot = mine.length + 1;
      const opts = Object.keys(want).filter((t) => reqOk(side, ub(side, t)) && canAfford(side, costOf(side, t)) && supplyUsed(side) + ub(side, t).sup <= supplyCap(side));
      if (!opts.length) break;
      opts.sort((a, b) => (mine.filter((u) => u.type === a).length / tot - want[a]) - (mine.filter((u) => u.type === b).length / tot - want[b]));
      if (!trainT(opts[0])) break;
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
    aiTavern(side);
  }
  function aiTavern(side) {
    const P = G.P[side]; if (!rv8() || !P || G.turn < (sk() ? 3 : 5)) return;
    for (const k of ["brewery", "kitchen", "stage", "oven"]) { const T = TUP[k]; if (!hasUp(side, k) && (!T.req || hasUp(side, T.req)) && P.gold >= T.cost[0] + 60 && P.prov >= T.cost[1] + 8) { tavernUp(side, k); break; } }
  }
  function targetValue(u, d, attackMode) {
    const S = st(u);
    let v = 10 + (1 - d.hp / d.mhp) * 20;
    if (S.dmg && d.hp <= S.dmg[0] * S.dmg[1] * 0.6 + S.dmg[2]) v += 40;
    if (d.type === "hero") v += 25;
    if (d.cl && d.cl === u.side) v += 30;
    if (d.type === "cart") v += 30;
    if (d.type === "trollking") v += 20;
    if (d.type === "heart") v += attackMode ? 35 : 5;
    if (d.side === "n") v -= 25;
    if (isBld(d) && d.type !== "heart") v += 5;
    if (rv5() && ub(u.side, u.type).siege && isBld(d)) v += 30;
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
    if (u.type === "hero" && !clsOf(side) && u.lv >= 2 && !u.cd.stew && !u.acted && hpFrac < 0.6) await useAbility(u, "stew");
    if (u.type === "hero" && clsOf(side)) {
      const hm = (fx) => heroMoves(u).find((m) => (m.fx || m.id) === fx && habReady(u, m));
      const hurt = G.units.filter((o) => team(o.side) === team(side) && !isBld(o) && hexDist(o, u) <= 2).reduce((t, o) => t + o.mhp - o.hp, 0);
      const H = hm("renew") || hm("stew") || hm("finale");
      if (H && (hpFrac < 0.6 || hurt >= 16)) await useAbility(u, H.id);
      const sp = hm("spur"); if (sp && attackMode && !u.moved && !u.acted) { await useAbility(u, sp.id); S = st(u); }
      if (rv15() && !G.over && G.units.includes(u)) { await aiHero15Pre(u, ctx, hm); S = st(u); }
    }
    if ((u.type === "flyer") && attackMode && !u.moved && uReady("soar")) { await useUAbility(u, "soar"); S = st(u); }
    if (u.type === "hero" && hpFrac < 0.35) goal = myHeart;
    if (!goal && ctx.campGoal && !(threats.length >= 3)) goal = ctx.campGoal;
    if (!goal && G.mission && mdef().goal === "slay" && side === "e" && (u.type === "hero" || ctx.idx % 2 === 0)) { const k = G.units.find((x) => x.type === "trollking"); if (k) { goal = k; creepOk = true; } }
    if (!goal && G.mission && mdef().goal === "rescue" && side === "p" && (u.captive || ctx.idx % 3 === 0)) { const w = G.units.find((x) => x.captive); if (w && w.side === "n") goal = w; else if (w && u.captive) goal = myHeart; }
    if (!goal && G.mission && mdef().goal === "hold" && ctx.idx % 3 !== 2) { const o = G.map.filter((t) => t.obj).sort((a, b) => hexDist(a, u) - hexDist(b, u))[0]; if (o) goal = o; }
    const K = ctx.K;
    if (!goal && threats.length && hexDist(u, myHeart) <= 8 && (threats.length >= 2 || ctx.idx % 2 === 0)) goal = threats.slice().sort((a, b) => hexDist(a, u) - hexDist(b, u))[0];
    if (!goal && K && ctx.scout && !threats.length) { const f = K.frontier(u, foeHeart); if (f && hexDist(f, u) <= 14) goal = f; }
    if (!goal && u.type === "hero" && !attackMode && hpFrac > 0.55) {
      const cr = G.units.filter((c) => c.side === "n" && !c.peace && !isCamp(c) && !c.captive && c.type !== "trollking" && (c.type !== "troll" || u.lv >= 3) && (c.type !== "momba" || u.lv >= 4) && (!K || K.see(c) || K.mem[c.id])).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      if (cr.length && hexDist(cr[0], u) <= 9) { goal = cr[0]; creepOk = true; }
    }
    if (!goal && rv19() && u.type !== "hero") { const cl = G.units.filter((x) => x.cl === side && (!K || K.see(x) || K.mem[x.id])).sort((a, b) => hexDist(a, u) - hexDist(b, u))[0]; if (cl && hexDist(cl, u) <= 7) { goal = cl; creepOk = true; } }
    if (!goal && attackMode) {
      const late = rv2() && G.turn >= 28, later = rv2() && G.turn >= 36;
      const pool = K ? K.known() : G.units.filter((d) => team(d.side) === team(foe) && d.side !== "n");
      const near = pool.filter((d) => hexDist(d, u) <= (later ? 1 : late ? 2 : 4)).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      goal = near[0] || foeHeart;
      // the base is still unknown: head for the best guess, then sweep the fog
      if (K && goal === foeHeart && foeHeart.guess && hexDist(u, foeHeart) <= 1) goal = K.frontier(u, foeHeart) || foeHeart;
    }
    let goalTile = null;
    if (!goal) {
      const res = G.map.filter((t) => resT(t) && t.owner !== side && !claims.has(key(t.c, t.r)) && (!K || K.exp(t)) && !(unitAt(t.c, t.r) && unitAt(t.c, t.r).side === "n" && (!K || K.see(unitAt(t.c, t.r)))));
      res.sort((a, b) => hexDist(a, u) - (TER[a.t].gold ? 1 : 0) - (hexDist(b, u) - (TER[b.t].gold ? 1 : 0)));
      if (res.length && hexDist(res[0], u) <= 10) { goalTile = res[0]; claims.add(key(goalTile.c, goalTile.r)); goal = goalTile; }
    }
    if (!goal && K && !attackMode) { const f = K.frontier(u, foeHeart); if (f && hexDist(f, u) <= 6) goal = f; }
    if (!goal) goal = foeHeart;
    const tgtOk = (d) => !d.peace && !isCamp(d) && (!K || K.see(d)) && ((team(d.side) === team(foe) && d.side !== "n") || (d.side === "n" && (creepOk || hexDist(d, u) === 1)));
    const towerAt = (c, r) => rv2() && (u.type === "bow" || u.type === "mage") && G.units.some((x) => x.type === "watch" && x.side === side && x.c === c && x.r === r && (!x.g || x.g === u.id));
    const tgtsAt = (c, r) => {
      const fake = { c, r }, tt = tileAt(c, r), inT = towerAt(c, r);
      const rng = S.rng - (u.tw ? 2 : 0) + (inT ? 2 : 0) + (S.rng > 1 && !reachU(u) && tt.t === "h" ? 1 : 0);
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
        if (S.rng > 1 && !reachU(u) && t.t === "h") s += 6;
        if (towerAt(c, r)) s += attackMode ? 10 : 45;
        if (S.rng > 1) s -= 12 * G.units.filter((d) => team(d.side) === team(foe) && !isBld(d) && st(d).rng === 1 && hexDist({ c, r }, d) === 1 && (!K || K.see(d))).length;
        if (goalTile && c === goalTile.c && r === goalTile.r) s += 40;
        if (resT(t) && t.owner !== side) s += 12;
        if (rv19()) s += aiTav44Score(u, side, c, r);
        if (u.type === "hero" && hpFrac < 0.35) s -= 20 * G.units.filter((d) => team(d.side) === team(foe) && hexDist({ c, r }, d) <= 2 && (!K || K.see(d))).length;
        if (s > bestS) { bestS = s; best = k; }
      }
      if (best !== null && best !== key(u.c, u.r)) await moveUnit(u, best % COLS, (best / COLS) | 0, info);
      else u.moved = true;
      if (K && G.units.includes(u)) K.refresh();
    }
    if (G.over || !G.units.includes(u) || u.acted) return;
    const here = tileAt(u.c, u.r);
    let ts = tgtsAt(u.c, u.r);
    if (u.taunt) { const T = byId(u.taunt.id); if (T && ts.includes(T)) ts = [T]; }
    if (here.t === "r" && !here.searched && !SUMT[u.type] && (isBot(side) || (side === "e" && !isOnline())) && !ts.length) { here.searched = true; G.P[side].gold += 30; u.acted = true; return; }
    if (u.type === "shield" && uReady("wall") && !u.buff.wall) {
      const near = G.units.filter((d) => team(d.side) !== team(side) && d.side !== "n" && !isBld(d) && UT[d.type].atk && hexDist(d, u) <= 3 && (!K || K.see(d))).length;
      if (near && (hpFrac < 0.75 || near >= 2) && (!ts.length || hpFrac < 0.6)) { await useUAbility(u, "wall"); return; }
    }
    if (!ts.length) {
      if (rvOW() && canOverwatch(u)) {
        const rng = effRange(u), nearFoe = G.units.some((d) => team(d.side) !== team(side) && d.side !== "n" && !isBld(d) && hexDist(u, d) <= rng + 5);
        if (nearFoe && Math.random() < (rng > 1 ? 0.55 : 0.22)) { armOverwatch(u); await paceWait(pace === "fast" ? 0 : 120); return; }
      }
      u.acted = true; return;
    }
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
      if (u.type === "brute") {
        if (uReady("crush") && hexDist(u, t) === 1 && t.hp > 8) { await useUAbility(u, "crush", t); return; }
        const adj = adjFoes(u).filter((x) => x.side !== "n" || creepOk);
        if (uReady("smash") && (adj.length >= 2 || (adj.length === 1 && hexDist(u, t) === 1))) { await useUAbility(u, "smash"); return; }
      }
      if (u.type === "siege" && uReady("bombard") && (isBld(t) || foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1).length >= 1)) { await useUAbility(u, "bombard", t); return; }
      if (u.type === "flyer" && uReady("dive") && hexDist(u, t) === 1) { await useUAbility(u, "dive", t); return; }
    }
    if (u.type === "hero" && clsOf(side)) {
      const hm = (fx) => heroMoves(u).find((m) => (m.fx || m.id) === fx && habReady(u, m));
      let m;
      if ((m = hm("toast")) && attackMode) await useAbility(u, m.id);
      if ((m = hm("nat20")) && (t.type === "heart" || t.type === "hero")) await useAbility(u, m.id);
      const adj = adjFoes(u).filter((x) => x.side !== "n" || creepOk);
      if ((m = hm("guard")) && (adj.length >= 2 || (adj.length === 1 && hpFrac < 0.7))) { await useAbility(u, m.id); return; }
      if ((m = hm("wall")) && adj.length >= 1 && hpFrac < 0.6) { await useAbility(u, m.id); return; }
      if ((m = hm("trample")) && (adj.length >= 2 || (adj.length === 1 && hexDist(u, t) === 1))) { await useAbility(u, m.id); return; }
      if (rv15() && (await aiHero15Act(u, ctx, t, hm))) return;
      if (!isBld(t)) {
        if ((m = hm("smite")) && hexDist(u, t) === 1) { await useAbility(u, m.id, t); return; }
        if ((m = hm("fire")) && foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1).length >= 1) { await useAbility(u, m.id, t); return; }
        if ((m = hm("chain")) && foesNear(u, t, 2).length >= 1) { await useAbility(u, m.id, t); return; }
        if ((m = hm("volley")) && foesNear(u, t, 2).filter((x) => x.side !== "n" && hexDist(u, x) <= effRange(u)).length >= 1) { await useAbility(u, m.id, t); return; }
        if ((m = hm("pin")) && t.hp > 5 && t.side !== "n") { await useAbility(u, m.id, t); return; }
        if ((m = hm("fire"))) { await useAbility(u, m.id, t); return; }
      }
    } else if (u.type === "hero") {
      if (u.lv >= 3 && !u.cd.toast && attackMode) await useAbility(u, "toast");
      if (u.lv >= 4 && !u.cd.nat20 && (t.type === "heart" || t.type === "hero")) await useAbility(u, "nat20");
      if (!u.cd.smite && hexDist(u, t) === 1 && !isBld(t)) { await useAbility(u, "smite", t); return; }
    }
    u.acted = true;
    await attack(u, t);
  }

  // rules v15: the computer's Bard, Rogue, Summoner and Artificer. Before moving: songs, stealth, summons, turrets, traps.
  async function aiHero15Pre(u, ctx, hm) {
    const { side, attackMode, threats, K } = ctx, c = clsOf(side), hpFrac = u.hp / u.mhp;
    const foes = G.units.filter((d) => team(d.side) !== team(side) && d.side !== "n" && !d.peace && !isCamp(d) && (!K || K.see(d)));
    const near = (n) => foes.filter((d) => hexDist(d, u) <= n);
    const allies = (n) => G.units.filter((o) => o.side === side && !isBld(o) && hexDist(o, u) <= n);
    const spotToward = (A) => { const sp = habSpots(u, A); if (!sp.length) return null; const nf = near(10).sort((a, b) => hexDist(a, u) - hexDist(b, u))[0] || ctx.foeHeart; sp.sort((a, b) => hexDist(a, nf) - hexDist(b, nf)); return sp[0]; };
    let m;
    if (c === "bard") {
      if ((m = hm("march")) && attackMode && !u.moved && allies(3).filter((o) => !o.moved).length >= 2) await useAbility(u, m.id);
      if ((m = hm("ballad")) && (attackMode || threats.length) && allies(2).length >= 2 && near(6).length) await useAbility(u, m.id);
    } else if (c === "rogue") {
      if ((m = hm("smoke")) && hpFrac < 0.4 && near(2).length) { await useAbility(u, m.id); return; }
      if ((m = hm("vanish")) && near(7).length && (attackMode || hpFrac < 0.6 || threats.length)) await useAbility(u, m.id);
    } else if (c === "summoner") {
      if ((m = hm("callgolem")) && near(7).length) { const sp = spotToward(m); if (sp) await useAbility(u, m.id, sp); }
      if (!u.acted && (m = hm("callwolf")) && (near(9).length || attackMode)) { const sp = spotToward(m); if (sp) await useAbility(u, m.id, sp); }
      if (!u.acted && (m = hm("soullink")) && !near(3).length) { const L = habTargets(u, m.id).filter((o) => o.mhp - o.hp >= 8).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp); if (L.length) await useAbility(u, m.id, L[0]); }
    } else if (c === "artificer") {
      if ((m = hm("overdrive")) && G.units.some((x) => x.side === side && isBld(x) && UT[x.type].atk && hexDist(x, u) <= 4 && foes.some((d) => !isBld(d) && hexDist(d, x) <= UT[x.type].rng))) await useAbility(u, m.id);
      if (!u.acted && (m = hm("turret")) && near(6).length && !summonsOf(u, "cturret").length) { const sp = spotToward(m); if (sp) await useAbility(u, m.id, sp); }
      if (!u.acted && (m = hm("repair")) && !near(2).length) { const L = habTargets(u, m.id).filter((o) => isBld(o) && o.mhp - o.hp >= 8); if (L.length) await useAbility(u, m.id, L[0]); }
      if (!u.acted && (m = hm("trap")) && (threats.length || near(5).length) && !near(1).length) { const sp = spotToward(m); if (sp) await useAbility(u, m.id, sp); }
    }
  }
  // after moving, with a target in reach: the class's best strike (true when the action is spent)
  async function aiHero15Act(u, ctx, t, hm) {
    const c = clsOf(u.side); let m;
    if (!G.units.includes(t) || u.acted) return false;
    const adj = hexDist(u, t) === 1 && !isBld(t), splash = () => foesNear(u, t, 1).filter((x) => hexDist(x, t) === 1 && !isCamp(x)).length;
    if (c === "bard") {
      if ((m = hm("inspire"))) {
        const L = habTargets(u, m.id).filter((o) => UT[o.type].atk && !["forager", "cook", "cart"].includes(o.type)).sort((a, b) => (st(b).dmg ? st(b).dmg[1] : 0) - (st(a).dmg ? st(a).dmg[1] : 0));
        if (L.length) { const o = L[0]; await useAbility(u, m.id, o); if (G.units.includes(o) && !G.over) await aiUnit(o, { ...ctx, idx: ctx.idx + 1, campGoal: null, scout: false }); return true; }
      }
      if ((m = hm("chord")) && !isBld(t) && t.hp > 6) { await useAbility(u, m.id, t); return true; }
    } else if (c === "rogue") {
      if ((m = hm("assassinate")) && adj && (t.type === "hero" || t.hp <= t.mhp * 0.4 || t.hp >= 14)) { await useAbility(u, m.id, t); return true; }
      if ((m = hm("backstab")) && adj) { await useAbility(u, m.id, t); return true; }
      if ((m = hm("pilfer")) && adj && (t.side === "n" || (G.P[t.side] && G.P[t.side].gold >= 10))) { await useAbility(u, m.id, t); return true; }
    } else if (c === "summoner") {
      if ((m = hm("spiritstorm")) && !isBld(t) && splash() >= 1) { await useAbility(u, m.id, t); return true; }
      if ((m = hm("frailty")) && !isBld(t) && t.hp > 10) { await useAbility(u, m.id, t); return true; }
    } else if (c === "artificer") {
      if ((m = hm("bomb")) && !isBld(t) && (splash() >= 1 || t.hp > 12)) { await useAbility(u, m.id, t); return true; }
    }
    return false;
  }
  // workers: gather, haul home, and now and then raise a farm, a wall or a watchtower
  function aiForagerBuild(u, ctx) {
    const { side, myHeart, foeHeart, threats } = ctx, P = G.P[side];
    if (raidFixed(side)) return false; // 6.1.1: fixed garrison on no-Tavern raid chapters
    const spots = fbSpots(u).filter((t) => hexDist(t, myHeart) >= 2);
    const nOf = (ty) => G.units.filter((x) => x.side === side && x.type === ty).length;
    const dh = hexDist(u, myHeart);
    if (spots.length && G.turn >= 4 && dh <= 4 && nOf("watch") < (G.turn >= 20 ? 2 : 1) && P.gold >= bCost(side, "watch")[0] + 35 && P.prov >= UT.watch.cost[1] + 6) {
      spots.sort((a, b) => hexDist(a, foeHeart) - hexDist(b, foeHeart));
      return fbuild(u, "watch", spots[0]);
    }
    const tt = rv11() ? FACT[facOf(side)] : null;
    if (tt && spots.length && G.turn >= 6 && dh <= 5 && nOf(tt) < (G.turn >= 22 ? 2 : 1) && P.gold >= bCost(side, tt)[0] + 40 && P.prov >= UT[tt].cost[1] + 6) {
      spots.sort((a, b) => (tt === "thorn" ? (tileAt(b.c, b.r).t === "f" ? 1 : 0) - (tileAt(a.c, a.r).t === "f" ? 1 : 0) : 0) || hexDist(a, foeHeart) - hexDist(b, foeHeart));
      return fbuild(u, tt, spots[0]);
    }
    if (rv12() && G.turn >= 8 && nOf("barracks") < (G.turn >= 24 ? 2 : 1) && P.gold >= bCost(side, "barracks")[0] + 55 && P.prov >= UT.barracks.cost[1] + 8 && dh >= 4 && hexDist(u, foeHeart) >= 5 && !threats.some((x) => hexDist(x, u) <= 2)) {
      const bs = fbSpots(u, "barracks"); if (bs.length) { bs.sort((a, b) => hexDist(a, foeHeart) - hexDist(b, foeHeart)); return fbuild(u, "barracks", bs[0]); }
    }
    if (spots.length && threats.length && dh <= 4 && nOf("wall") < 2 && P.gold >= bCost(side, "wall")[0] + 25) {
      const th = threats.slice().sort((a, b) => hexDist(a, u) - hexDist(b, u))[0];
      spots.sort((a, b) => hexDist(a, th) - hexDist(b, th));
      if (hexDist(spots[0], th) <= 3) return fbuild(u, "wall", spots[0]);
    }
    if (P.prov < 30 && G.turn >= 3 && dh <= 6 && !G.map.some((t) => t.raise && t.raise.side === side) && P.gold >= RAISE[0] + 30 && canRaise(u)
      && !G.units.some((x) => team(x.side) !== team(side) && x.side !== "n" && hexDist(x, u) <= 3 && (!ctx.K || ctx.K.see(x)))) return raiseFarm(u);
    return false;
  }
  async function aiForager(u, ctx) {
    const { side, myHeart } = ctx, P = G.P[side];
    actor = u;
    if (unitSeen(u)) focus(u.c, u.r);
    await paceWait();
    const danger = (c, r, d) => G.units.filter((x) => team(x.side) !== team(side) && !isBld(x) && UT[x.type].atk && hexDist({ c, r }, x) <= d && (!ctx.K || ctx.K.see(x))).length;
    if (!u.acted && aiForagerBuild(u, ctx)) await paceWait();
    if (G.over || !G.units.includes(u)) return;
    if (!u.moved) {
      const carry = (u.cg || 0) + (u.cp || 0);
      const deps = G.units.filter((d) => isDepot(d, side)).sort((a, b) => hexDist(a, u) - hexDist(b, u));
      let goal = null;
      if (carry >= carryCap(u) * 0.5 || (carry > 0 && !gatherSpot(u))) goal = deps[0] || myHeart;
      if (!goal) {
        const wantProv = P.prov < 25;
        const res = G.map.filter((t) => GATHER[t.t] && (!ctx.K || ctx.K.exp(t)) && !(t.owner && team(t.owner) !== team(side)) && !ctx.fclaims.has(key(t.c, t.r))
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
    const danger = (c, r) => G.units.filter((x) => team(x.side) !== team(side) && !isBld(x) && UT[x.type].atk && hexDist({ c, r }, x) <= 1 && (!ctx.K || ctx.K.see(x))).length;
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

  // ---------------- undo (take back a move) ----------------
  // Each of your moves this turn pushes a snapshot of the table taken just before it. Undo pops the newest one.
  // A move that revealed fog, or anything that rolls dice, spends coin or befriends a camp, locks the moves before it.
  // Online, nothing reaches the other players until End Turn commits the turn, so a take-back is purely local.
  const UNDO0 = "Nothing to take back yet. Move a piece first.";
  let undoStack = [], undoWhy = UNDO0;
  function undoReset(why) { undoStack = []; undoWhy = why || UNDO0; }
  function lockUndo(why) { if (undoStack.length) { undoStack = []; undoWhy = why; } }
  const canUndo = () => !!(G && !G.over && !G.busy && !G.replaying && G.side === me() && undoStack.length);
  const exCount = () => { let n = 0; for (const x of G.explored || []) if (x) n++; return n; };
  const seenFoeIds = () => G.units.filter((x) => !isFriend(x) && unitSeen(x)).map((x) => x.id);
  const undoFP = () => JSON.stringify([order().map((sd) => (G.P[sd] ? [G.P[sd].gold, G.P[sd].prov] : 0)), G.units.map((u) => [u.id, u.side, u.c, u.r, u.hp, u.type])]);
  function undoPre(u) { return { snap: JSON.stringify(G), rec: recEvents.length, uid: u.id, ex: exCount(), foes: new Set(seenFoeIds()), ms: JSON.stringify(G.mission || null) }; }
  function undoPost(pre) {
    if (!G || G.over) { undoReset(); return; }
    if (exCount() > pre.ex || seenFoeIds().some((id) => !pre.foes.has(id))) { undoStack = []; undoWhy = "That move revealed new ground in the fog. What's been seen can't be unseen."; return; }
    if (JSON.stringify(G.mission || null) !== pre.ms) { undoStack = []; undoWhy = "That move moved the mission along, so it's locked in."; return; }
    undoStack.push({ snap: pre.snap, rec: pre.rec, uid: pre.uid, post: undoFP() });
    undoWhy = "";
  }
  function undoMove() {
    if (!canUndo()) return false;
    const top = undoStack[undoStack.length - 1];
    if (undoFP() !== top.post) { lockUndo("Something changed since that move, so it's locked in."); updateUI(); return false; }
    undoStack.pop();
    const keep = { mode: G.mode, localSide: G.localSide, recording: G.recording };
    G = Object.assign(JSON.parse(top.snap), keep, { busy: false, replaying: false });
    for (const sd of Object.keys(G.P)) { const h = G.P[sd].hero, live = h && G.units.find((x) => x.id === h.id); if (live) G.P[sd].hero = live; }
    if (recEvents.length > top.rec) recEvents.length = top.rec;
    const u = byId(top.uid);
    sel = u; mode = null; tileInfo = null; actor = null;
    reachInfo = u && !u.moved ? reach(u) : null;
    if (!undoStack.length) undoWhy = UNDO0;
    computeVis();
    if (u) { log(`${uname(u)} steps back.`); const p = center(u.c, u.r); camTween(p.x, p.y); }
    G.stats.undos = (G.stats.undos || 0) + 1;
    Snd.play("select");
    updateUI();
    if (isNetRoom()) netSave();
    return true;
  }
  function undoTip() { const b = $("#btn-undo"); if (b) showTip(b); }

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
      s.heroObjs = G.lc ? { p: G.P.p.hero, q: G.P.q ? G.P.q.hero : null } : (G.order && G.order.length === 4 ? Object.fromEntries(G.order.map((sd) => [sd, G.P[sd] ? G.P[sd].hero : null])) : { p: G.P.p.hero, e: G.P.e.hero });
      localStorage.setItem(G.lc ? LC_SAVE : SAVE_KEY, JSON.stringify(s));
    } catch (e) {}
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!s || s.v !== 1 || s.over) return false;
      G = s;
      setDims(G.cols || 11, G.rows || 17);
      for (const side of (G.order && G.order.length === 4 ? G.order : ["p", "e"])) { const ho = s.heroObjs[side]; if (!ho) continue; const live = G.units.find((u) => u.id === ho.id); G.P[side].hero = live || ho; }
      delete G.heroObjs;
      idSeq = Math.max(...G.units.map((u) => u.id), ...Object.values(G.P).map((q) => (q && q.hero && q.hero.id) || 0)) + 1;
      G.busy = false;
      undoReset();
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
    const sub = document.getElementById("subhud"); // 7.7.2: the phone Realm Map docks under the Ready / Save / Load row
    root.style.setProperty("--sub-h", ((sub && sub.offsetHeight) || 36) + "px");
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
  // 5.3.1: on phones the board canvas is capped at 1.5x pixel density (was 2x). Android phones report 2.6-3x, and the
  // 2x canvas made every frame fill ~1.8x more pixels than 1.5x, which starved the main thread and made audio choppy.
  function phoneDprCap() {
    try { const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches; return coarse && Math.min(window.innerWidth, window.innerHeight) <= 820 ? 1.5 : 2; } catch (e) { return 2; }
  }
  function resize() {
    syncViewport();
    const vv = window.visualViewport;
    view.dpr = Math.min(phoneDprCap(), window.devicePixelRatio || 1);
    view.w = vv ? vv.width : window.innerWidth; view.h = vv ? vv.height : window.innerHeight;
    // 7.0.2 (u66): only reallocate the canvas backing store when the pixel size actually changed. Assigning
    // cvs.width/height clears and reallocates the GPU buffer every time, even when the size is identical.
    const newW = Math.round(view.w * view.dpr), newH = Math.round(view.h * view.dpr);
    if (newW !== cvs.width || newH !== cvs.height) { cvs.width = newW; cvs.height = newH; }
    if (cvs.style.width !== view.w + "px") cvs.style.width = view.w + "px";
    if (cvs.style.height !== view.h + "px") cvs.style.height = view.h + "px";
    // keep the canvas aligned with the visual viewport when the browser chrome shifts it
    if (vv) {
      if (cvs.style.left !== vv.offsetLeft + "px") cvs.style.left = vv.offsetLeft + "px";
      if (cvs.style.top !== vv.offsetTop + "px") cvs.style.top = vv.offsetTop + "px";
    }
    refreshDock();
    clampCam();
  }
  function fitZ() { return Math.min(view.w / WW, view.h / WH); }
  // ---- big tabletop camera: the board is drawn large by default (about 2x the whole-board fit, 2.8x on a phone),
  // and zooms from the whole-board overview (zMin) to a close look at the miniatures (zMax). Pure view, no rules.
  let dockCache = { bot: 0, right: 0 }, dockStamp = -1;
  function refreshDock() {
    const dk = document.getElementById("dock"), land = dk && dk.offsetWidth < view.w * 0.8;
    dockCache = { bot: dk && !land ? dk.offsetHeight : 0, right: dk && land ? dk.offsetWidth : 0 };
    dockStamp = view.w * 10000 + view.h;
    return dockCache;
  }
  function dockSpace() {
    if (dockStamp !== view.w * 10000 + view.h) return refreshDock();
    return dockCache;
  }
  // the zoom that shows the whole board in the clear area between the HUD and the side panel
  function zFit() { const d = dockSpace(); return Math.max(0.12, Math.min((view.w - d.right - 16) / WW, (view.h - 56 - d.bot - 16) / WH, fitZ())); }
  const isPortrait = () => view.w < 700;
  // 4.3: pieces stand a size smaller on their hexes (PK) and the default view zooms in to match, so the board reads bigger and roomier
  const PK = 0.75; // 5.4: heroically scaled painted miniatures on the hand-painted world map
  const pieceK = (u) => (u.type === "heart" ? 0.78 : PK);
  function zDef() { return clamp(zFit() * (isPortrait() ? 2.8 : 2.1) / PK, 0.5, 2.8); } // 5.1: the cap rises so bigger hexes really show bigger
  function zMin() { return Math.min(zFit() * 0.92, fitZ() * 0.98); }
  function zMax() { return clamp(zDef() * 2.1, 1.9, 3.6); }
  function clampCam() {
    cam.z = clamp(cam.z, zMin(), zMax());
    const hw = view.w / 2 / cam.z, hh = view.h / 2 / cam.z;
    const { bot, right } = dockSpace();
    cam.x = WW < hw * 2 - right / cam.z ? WW / 2 + right / 2 / cam.z : clamp(cam.x, hw - 40, WW - hw + 40 + right / cam.z);
    cam.y = WH < hh * 2 - (bot + 56) / cam.z ? WH / 2 + (bot - 56) / 2 / cam.z : clamp(cam.y, hh - 70 - 56 / cam.z, WH - hh + 30 + bot / cam.z);
  }
  function viewCenter() {
    const { bot, right } = dockSpace();
    return { x: (view.w - right) / 2, y: (56 + view.h - bot) / 2 };
  }
  function lookAt(x, y) { const v = viewCenter(); return { x: x + (view.w / 2 - v.x) / cam.z, y: y + (view.h / 2 - v.y) / cam.z }; }
  function toScreen(x, y) { const r3 = R3(); if (r3) { const h = pick(x, y), q = h && r3.screenOf(h.c, h.r); if (q) return q; } return { x: (x - cam.x) * cam.z + view.w / 2, y: (y - cam.y) * cam.z + view.h / 2 }; }
  function toWorld(x, y) { return { x: (x - view.w / 2) / cam.z + cam.x, y: (y - view.h / 2) / cam.z + cam.y }; }
  let camAnim = null;
  function camTween(x0, y0) {
    const r3 = R3(); if (r3) { const h = pick(x0, y0); if (h) r3.focus(h.c, h.r); }
    const L = lookAt(x0, y0), x = L.x, y = L.y;
    const sx = cam.x, sy = cam.y, t0 = performance.now(), ms = window.__onyxNoAnim ? 0 : 380;
    camZT = null;
    camAnim = (now) => { const t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = 1 - Math.pow(1 - t, 3); cam.x = sx + (x - sx) * e; cam.y = sy + (y - sy) * e; clampCam(); if (t >= 1) camAnim = null; };
    if (!ms) camAnim(t0);
  }
  // smooth zoom that keeps the board point under screen point (sx, sy) still (wheel, pinch, buttons, keys, pad)
  function zoomAt(z1, sx, sy, ms) {
    z1 = clamp(z1, zMin(), zMax());
    const w = toWorld(sx, sy), z0 = cam.z, t0 = performance.now();
    ms = window.__onyxNoAnim ? 0 : ms == null ? 220 : ms;
    const at = (z) => { cam.z = z; cam.x = w.x - (sx - view.w / 2) / z; cam.y = w.y - (sy - view.h / 2) / z; clampCam(); };
    camAnim = null; camZT = z1;
    if (!ms || Math.abs(z1 - z0) < 1e-4) { at(z1); camZT = null; return; }
    camAnim = (now) => { const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = 1 - Math.pow(1 - t, 3); at(z0 * Math.pow(z1 / z0, e)); if (t >= 1) { camAnim = null; camZT = null; } };
  }
  let camZT = null; // where a running zoom is heading (so quick wheel notches stack up)
  function zoomBy(f) { const v = viewCenter(); zoomAt((camZT || cam.z) * f, v.x, v.y); }
  // fly to a board point at a zoom level (Fit, back to the table view, game start)
  function camTo(x0, y0, z1, ms) {
    z1 = clamp(z1, zMin(), zMax());
    const v = viewCenter(), tx = x0 + (view.w / 2 - v.x) / z1, ty = y0 + (view.h / 2 - v.y) / z1;
    const sx = cam.x, sy = cam.y, z0 = cam.z, t0 = performance.now();
    ms = window.__onyxNoAnim ? 0 : ms == null ? 420 : ms;
    camZT = null;
    camAnim = (now) => { const t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = 1 - Math.pow(1 - t, 3); cam.z = z0 * Math.pow(z1 / z0, e); cam.x = sx + (tx - sx) * e; cam.y = sy + (ty - sy) * e; clampCam(); if (t >= 1) camAnim = null; };
    if (!ms) camAnim(t0);
  }
  const atFit = () => cam.z <= zFit() * 1.06;
  function camFit() { camTo(WW / 2, WH / 2, zFit()); }
  function myFocus() { const mid = me(); const h = G.P[mid] && G.P[mid].hero && G.units.includes(G.P[mid].hero) ? G.P[mid].hero : homeHeart(); return center(h.c, h.r); }
  function camTable() { const p = myFocus(); camTo(p.x, p.y, Math.max(cam.z, zDef())); }
  function fitToggle() { if (!G) return; if (atFit()) camTable(); else camFit(); }
  function panBy(dx, dy) { camAnim = null; camZT = null; cam.x += dx / cam.z; cam.y += dy / cam.z; clampCam(); }
  function initialCam() {
    resize();
    const portrait = isPortrait();
    camAnim = null; camZT = null;
    cam.z = zDef();
    const h = homeHeart(), p = center(h.c, team(me()) === "e" ? Math.min(ROWS - 1, h.r + (portrait ? 2.5 : 2)) : Math.max(0, h.r - (portrait ? 2.5 : 2)));
    const L = lookAt(p.x, p.y); cam.x = L.x; cam.y = L.y; clampCam();
  }
  // worn footpaths from each Tavern to its nearby mines, farms, camps and the middle of the map (pure decoration, no rules)
  function trailLines() {
    const T = {}; for (const t of G.map) T[t.c + "," + t.r] = t.t;
    const COST = { ".": 1, p: 1, r: 2, f: 2.5, d: 2.5, g: 1.5, G: 1.5, h: 5, m: 4 };
    const route = (a, goal) => { // plain Dijkstra, fixed neighbour order -> identical lines on every device
      const dist = { [a.c + "," + a.r]: 0 }, prev = {}, done = {}, open = [[a.c, a.r]];
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) { const k = open[i][0] + "," + open[i][1], kb = open[bi][0] + "," + open[bi][1]; if (dist[k] < dist[kb]) bi = i; }
        const [c, r] = open.splice(bi, 1)[0], k = c + "," + r; if (done[k]) continue; done[k] = 1;
        if (goal(c, r) && k !== a.c + "," + a.r) { const out = []; let q = k; while (q) { const [x, y] = q.split(",").map(Number); out.unshift([x, y]); q = prev[q]; } return { d: dist[k], P: out }; }
        if (dist[k] > 14) continue;
        for (const [x, y] of nbrs(c, r)) { const kk = x + "," + y, w = COST[T[kk]]; if (w === undefined || done[kk]) continue; const nd = dist[k] + w; if (dist[kk] === undefined || nd < dist[kk]) { dist[kk] = nd; prev[kk] = k; open.push([x, y]); } }
      }
      return null;
    };
    const pt = (c, r) => { const f = flatC(c, r), e = Math.max(0, (T3.EL[T[c + "," + r]] || 0)); return [f.x, f.y - e]; };
    const out = [], camps = G.units.filter(isCamp), mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2);
    for (const h of G.units.filter((u) => u.type === "heart").sort((a, b) => a.r - b.r || a.c - b.c)) {
      const goals = [
        (c, r) => T[c + "," + r] === "g" || T[c + "," + r] === "G",
        (c, r) => T[c + "," + r] === "p",
        (c, r) => camps.some((u) => u.c === c && u.r === r),
        (c, r) => Math.abs(c - mc) <= 1 && Math.abs(r - mr) <= 1,
      ];
      const seen = {};
      for (const g of goals) {
        const p = route(h, (c, r) => g(c, r) && !seen[c + "," + r]); if (!p || p.d > 12) continue;
        seen[p.P[p.P.length - 1].join(",")] = 1; out.push(p.P.map(([c, r]) => pt(c, r)));
        if (g === goals[0]) { const p2 = route(h, (c, r) => g(c, r) && !seen[c + "," + r]); if (p2 && p2.d <= 9) { seen[p2.P[p2.P.length - 1].join(",")] = 1; out.push(p2.P.map(([c, r]) => pt(c, r))); } }
      }
    }
    return out;
  }
  let gameArtLoaded = false;
  function ensureGameArt() {
    if (gameArtLoaded) return;
    gameArtLoaded = true;
    Art.load({ tavern: "img/tavern-mini.webp?v=u93", flag: "img/oneills-flag-logo.webp?v=u93", smithy: "img/smithy-mini.webp?v=u93", cellar: "img/cellar-mini.webp?v=u93", momba: "img/momba-mini.webp?v=u93", ntav: "img/roadside-tavern-mini.webp?v=u93" });
  }
  function buildBoard() {
    // paint the board cache at the scale it is usually seen at (bigger table = more pixels), capped for phone memory
    // 5.4.1: cap offscreen board cache scale at 1.55 on phones (45% fewer pixels to build & blit, still 1:1 crisp on 390px)
    TS = clamp((view.dpr || 1) * Math.min(zMax(), zDef() * 1.45), 1, isPortrait() ? 1.55 : 2.6);
    ensureGameArt();
    boardKey = `${COLS}x${ROWS}:${G.fb || 0}:${G.wx || 0}`;
    if (T3 && T3.setTheme) T3.setTheme(G.lc ? "lc" : "");
    if (T3) {
      const hexes = G.map.map((t) => Object.assign({ t: t.t, c: t.c, r: t.r }, flatC(t.c, t.r)));
      boardImg = T3.board({ W: WW, H: WH, sc: TS, M: MG, R, hexes, nb: nbrs, trails: trailLines(), seed: (G && G.wx) || 1 });
      boardImg.width = boardImg.img.width; scene3d = null; setTable();
    } else {
      const hexes = G.map.map((t) => Object.assign({ t: t.t, c: t.c, r: t.r }, center(t.c, t.r)));
      boardImg = Art.board(WW, WH, TS, MG, hexes, R);
    }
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
      f.fillStyle = G.lc ? (G.explored[k] ? "rgba(16,40,36,0.40)" : "rgba(14,34,34,0.84)") : G.explored[k] ? "rgba(3,5,4,0.58)" : "rgba(3,5,4,0.93)";
      hexP(f, p.x, p.y, R * 1.03); f.fill();
    }
    fogDirty = false;
  }
  // the player's home Tavern: painted tavern miniature flying the O'Neills On Wheels logo flag, waving (art only)
  const TVP = { px: 211 / 379, py: 30 / 480 }; // flagpole on the tavern-mini.webp sheet (fraction of width / height)
  let flagCvs = null, flagT = -1;
  function wavingFlag(c2, fx, fy, fw, fh, t, sc) {
    const fl = Art.images.flag; if (!fl) return;
    const amp = fh * 0.09, W = Math.max(8, Math.ceil(fw * sc)), H = Math.max(8, Math.ceil((fh + amp * 2) * sc));
    if (!flagCvs) flagCvs = document.createElement("canvas");
    const resized = flagCvs.width !== W || flagCvs.height !== H;
    if (resized) { flagCvs.width = W; flagCvs.height = H; }
    // 5.4.1: update flag wave at ~30fps with 14-26 slices & 8 gradient stops (85% less per-frame CPU, identical smooth wave)
    if (resized || t - flagT >= 32) {
      flagT = t;
      const f = flagCvs.getContext("2d"), N = Math.max(14, Math.min(26, Math.round(W / 3))), sw = fl.width / N, dw = W / N, ph = t / 420;
      f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, W, H); f.globalCompositeOperation = "source-over"; f.imageSmoothingEnabled = true;
      const wv = (u) => Math.sin(ph - u * 12 * 0.42) * u;
      for (let i = 0; i < N; i++) f.drawImage(fl, i * sw, 0, sw, fl.height, i * dw, amp * sc * (1 + wv((i + 0.5) / N)), dw + 0.8, fh * sc);
      f.globalCompositeOperation = "source-atop";
      const gr = f.createLinearGradient(0, 0, W, 0);
      for (let j = 0; j <= 8; j++) { const u = j / 8, s2 = Math.cos(ph - u * 12 * 0.42) * u; gr.addColorStop(u, s2 > 0 ? `rgba(255,240,200,${(0.16 * s2).toFixed(3)})` : `rgba(0,12,6,${(-0.3 * s2).toFixed(3)})`); }
      f.fillStyle = gr; f.fillRect(0, 0, W, H);
      f.globalCompositeOperation = "source-over";
    }
    c2.drawImage(flagCvs, fx, fy - amp, fw, fh + amp * 2);
  }
  function tavernPiece(x, y, t) {
    const im = Art.images.tavern, h = R * 2.6, w = (h * im.width) / im.height, left = x - w / 2, top = y + R * 0.24 - h;
    ctx.drawImage(im, left, top, w, h);
    const fw = R * 1.35, fh = fw * (Art.images.flag ? Art.images.flag.height / Art.images.flag.width : 0.667);
    const sc = Math.min(5, (view.dpr || 1) * (cam.z || 1) * 1.15);
    wavingFlag(ctx, left + w * TVP.px - 1, top + h * TVP.py, fw, fh, t, sc);
  }
  // a small emerald-and-gold name plate under each Tavern: the team's Clan / Army name (or its faction's folk name)
  const PLQ = {}, PLQL = [];
  function namePlaque(x, y, text, tm) {
    const sc = Math.min(4, (view.dpr || 1) * (cam.z || 1)), k = text + "|" + tm + "|" + sc.toFixed(2);
    let c = PLQ[k];
    if (!c) {
      for (const q in PLQ) if (q.startsWith(text + "|" + tm + "|")) delete PLQ[q];
      c = PLQ[k] = document.createElement("canvas"); const g = c.getContext("2d"), fs = 11;
      g.font = `600 ${fs}px Cinzel, Georgia, serif`; const tw = Math.min(150, g.measureText(text).width), w = tw + 18, h = fs + 9;
      c.width = Math.ceil((w + 4) * sc); c.height = Math.ceil((h + 4) * sc); c.w = w + 4; c.h = h + 4;
      g.scale(sc, sc); g.translate(2, 2);
      const r = h / 2; g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, h); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); g.closePath();
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, tm === "e" ? "#2e2340" : "#174a2e"); gr.addColorStop(1, tm === "e" ? "#17121f" : "#0b2618");
      g.fillStyle = gr; g.fill(); g.lineWidth = 1.4; g.strokeStyle = tm === "e" ? "#a888cc" : "#e2c06e"; g.stroke();
      g.font = `600 ${fs}px Cinzel, Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = tm === "e" ? "#e6dcf4" : "#f6dc98";
      g.fillText(text, w / 2, h / 2 + 0.5, tw);
    }
    ctx.drawImage(c, x - c.w / 2, y - c.h / 2, c.w, c.h);
  }
  function tavernStill() { // battle scenes: the same piece, flag at rest
    if (tavernStill.c) return tavernStill.c;
    const im = Art.images.tavern, fl = Art.images.flag, c = document.createElement("canvas"), k = 2, h = 240, w = (h * im.width) / im.height, fw = 99, fh = fl ? (fw * fl.height) / fl.width : 66;
    const px = w * TVP.px, W = Math.ceil(Math.max(w, px + fw + 4)), top = 10;
    c.width = W * k; c.height = (h + top) * k; const g = c.getContext("2d"); g.scale(k, k);
    g.drawImage(im, 0, top, w, h); if (fl) wavingFlag(g, px - 1, top + h * TVP.py, fw, fh, 1300, k);
    c.w = W; c.h = h + top; return (tavernStill.c = c);
  }
  const HPC = (f) => { const a = [210, 172, 92], b = [106, 166, 111], k = clamp(f, 0, 1); return `rgb(${(a[0] + (b[0] - a[0]) * k) | 0},${(a[1] + (b[1] - a[1]) * k) | 0},${(a[2] + (b[2] - a[2]) * k) | 0})`; };
  // 7.2.1: multi-seat / team matches (2v2, 3v1, and Last Call 2-player co-op, whose order is p, q, e) show who owns each piece
  const multiSeat = () => !!(G && (isTeams() || (G.lc && G.lc.mode && G.lc.mode !== "solo")));
  const OWN_TAG = { p: "P1", q: "P2", e: "P3", f: "P4", m: "P3" };
  const OWN_HP = { p: "#34d399", q: "#4f9cf0", e: "#c084fc", f: "#f3cf68", m: "#d8b25e" };
  const OWN_PILL = {
    p: ["#062e1e", "#34d399", "#eafff0"], q: ["#0a2150", "#70bfff", "#eef8ff"], e: ["#2e1065", "#c084fc", "#f5ecff"],
    f: ["#3d2606", "#f3cf68", "#fff8de"], m: ["#3d2c10", "#e8c46a", "#fff4cf"],
  };
  function ownerSide(u) {
    if (!u || !multiSeat() || u.peace || !OWN_TAG[u.side]) return null;
    if (G.lc && (u.side === "e" || isZ(u) || u.type === "heart")) return null; // the horde and the shared Tavern have no owner
    return u.side;
  }
  function ownerBadge(u, x, y) {
    const sd = ownerSide(u); if (!sd) return;
    const C = OWN_PILL[sd], label = OWN_TAG[sd], w = 19, h = 12.5;
    const bx = x + Math.max(21, R * 0.5), by = y + R * (T3 ? 0.62 : 0.78) - 3.5; // right beside the HP bar
    ctx.save();
    ctx.fillStyle = C[0]; ctx.strokeStyle = C[1]; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C[2]; ctx.font = "bold 9.5px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx + w / 2, by + h / 2 + 0.5);
    ctx.restore();
  }
  function ownerPillHTML(u) {
    const sd = ownerSide(u); if (!sd) return "";
    return ` <span class="owner-pill ${sd}" title="Controlled by ${OWN_TAG[sd]}">${OWN_TAG[sd]}</span>`;
  }
  function hpBar(x, y, w, f, own) {
    // 5.2: sleek high-contrast antique-gold capsule HP bar with crisp quarter segments (0% red)
    const x0 = x - w / 2, h = 5.5, fillW = w * clamp(f, 0, 1);
    ctx.save();
    ctx.fillStyle = "rgba(4,8,6,0.88)"; ctx.beginPath(); ctx.roundRect(x0 - 2, y - 2, w + 4, h + 4, 3.5); ctx.fill();
    ctx.fillStyle = "rgba(4,10,6,0.78)"; ctx.beginPath(); ctx.roundRect(x0 - 1.8, y - 1.8, w + 3.6, h + 3.6, 3.2); ctx.fill();
    ctx.strokeStyle = "rgba(240,210,132,0.88)"; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.roundRect(x0 - 1, y - 1, w + 2, h + 2, 2.5); ctx.stroke();
    ctx.fillStyle = "#0e1510"; ctx.beginPath(); ctx.roundRect(x0, y, w, h, 2); ctx.fill();
    if (fillW > 0.5) {
      ctx.fillStyle = (own && OWN_HP[own]) || HPC(f); ctx.beginPath(); ctx.roundRect(x0, y, fillW, h, 2); ctx.fill();
      ctx.fillStyle = "rgba(255,252,236,0.42)"; ctx.fillRect(x0 + 1, y + 0.6, Math.max(0, fillW - 2), 1.7);
    }
    ctx.fillStyle = "rgba(4,8,6,0.52)"; for (let i = 1; i < 4; i++) ctx.fillRect(x0 + (w * i) / 4 - 0.5, y, 1, h);
    ctx.fillStyle = "#f0d48e"; ctx.fillRect(x0 - 1.4, y + 0.5, 1.4, h - 1); ctx.fillRect(x0 + w, y + 0.5, 1.4, h - 1);
    ctx.restore();
  }
  const hexP = (c2, x, y, r) => (T3 ? T3.hexPath(c2, x, y, r) : Art.hexPath(c2, x, y, r));
  function hexOutline(x, y, r, fill, stroke, lw) { hexP(ctx, x, y, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); } }
  function pennant(x, y, side, now) {
    const px = x + R * 0.42, py = y - R * 0.62;
    const wave = (!J || J.on()) ? Math.sin((now || 0) / 340 + x * 0.05 + y * 0.04) * 2.2 : 0;
    ctx.strokeStyle = "rgba(0,0,0,0.58)"; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(px + 1.2, py + 2); ctx.lineTo(px + 1.2, py + 22); ctx.stroke();
    const tm = team(side); // 7.7.1: keep team(side) defined so claimed mine/farm pennants never abort later rows
    ctx.strokeStyle = side === "q" ? "#9fd4ff" : side === "e" ? "#d8b4fe" : "#e6c674"; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 20); ctx.stroke();
    const g = ctx.createLinearGradient(px, py, px + 16, py + 10);
    if (side === "q") { g.addColorStop(0, "#70bfff"); g.addColorStop(1, "#1d4fa8"); }
    else if (side === "e") { g.addColorStop(0, "#c084fc"); g.addColorStop(1, "#4c1d95"); }
    else if (side === "f") { g.addColorStop(0, "#f3cf68"); g.addColorStop(1, "#8c5a10"); }
    else { g.addColorStop(0, "#4ade80"); g.addColorStop(1, "#0e5a38"); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 8, py + 1.5 + wave * 0.5, px + 16, py + 4 + wave); ctx.quadraticCurveTo(px + 8, py + 7.5 + wave * 0.4, px, py + 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = tm === "p" ? "rgba(246,220,152,0.88)" : "rgba(226,216,240,0.78)"; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.fillStyle = "#fff0be"; ctx.beginPath(); ctx.arc(px, py - 0.8, 1.8, 0, 7); ctx.fill();
  }
  // action pips: a boot (move left) and a sword, bow or staff (action left) at the token's lower corners; dim once used
  const PIPG = {
    boot(c) { c.beginPath(); c.moveTo(-3.4, -5.2); c.lineTo(1.2, -5.2); c.lineTo(1.2, 0.6); c.lineTo(4.6, 2); c.quadraticCurveTo(6.2, 4.8, 3.6, 5.2); c.lineTo(-3.4, 5.2); c.closePath(); c.fill(); },
    sword(c) { c.save(); c.rotate(0.785); c.fillRect(-0.95, -6.4, 1.9, 8.6); c.beginPath(); c.moveTo(-0.95, -6.4); c.lineTo(0, -7.8); c.lineTo(0.95, -6.4); c.fill(); c.fillRect(-3.6, 2, 7.2, 1.7); c.fillRect(-0.8, 3.6, 1.6, 2.8); c.restore(); },
    bow(c) { c.lineWidth = 1.7; c.lineCap = "round"; c.beginPath(); c.arc(-2.6, 0, 6.2, -1.1, 1.1); c.stroke(); c.lineWidth = 0.8; c.beginPath(); c.moveTo(0.2, -5.5); c.lineTo(0.2, 5.5); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(5, 0); c.stroke(); c.beginPath(); c.moveTo(6, 0); c.lineTo(3.6, -1.8); c.lineTo(3.6, 1.8); c.fill(); },
    staff(c) { c.lineWidth = 1.8; c.lineCap = "round"; c.beginPath(); c.moveTo(-4.4, 5.4); c.lineTo(2.2, -2.2); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? 1.2 : 3.4; c.lineTo(3 + Math.cos(a) * rr, -3 + Math.sin(a) * rr); } c.closePath(); c.fill(); },
    sack(c) { c.beginPath(); c.moveTo(-2, -4); c.quadraticCurveTo(-6, -1, -5.5, 3); c.quadraticCurveTo(-5, 5.6, 0, 5.6); c.quadraticCurveTo(5, 5.6, 5.5, 3); c.quadraticCurveTo(6, -1, 2, -4); c.closePath(); c.fill(); c.fillRect(-2.4, -6, 4.8, 2); },
  };
  const actKind = (u) => (u.type === "forager" || u.type === "cart" ? "sack" : ub(u.side, u.type).magic ? "staff" : st(u).rng > 1 ? "bow" : "sword");
  function pip(x, y, g, on, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.beginPath(); ctx.arc(0.8, 1.2, 7.8, 0, 7); ctx.fillStyle = "rgba(2,8,4,0.55)"; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 7.2, 0, 7); ctx.fillStyle = on ? "#0b2418" : "rgba(12,20,15,0.72)"; ctx.fill();
    ctx.lineWidth = on ? 1.55 : 1.0; ctx.strokeStyle = on ? "#e8c46a" : "rgba(148,142,120,0.48)"; ctx.stroke();
    if (on) { ctx.beginPath(); ctx.arc(0, -0.3, 5.7, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 0.7; ctx.strokeStyle = "rgba(255,248,216,0.42)"; ctx.stroke(); }
    ctx.fillStyle = ctx.strokeStyle = on ? "#fff4ce" : "rgba(176,168,140,0.42)";
    PIPG[g](ctx);
    ctx.restore();
  }
  function actionPips(u, x, y, r) {
    const k = Math.max(1, Math.min(1.5, 0.95 / Math.max(0.35, cam.z)));
    const dx = r * 0.86, dy = r * 0.62;
    pip(x - dx, y + dy, "boot", !u.moved && !(u.stun > 0), k);
    pip(x + dx, y + dy, actKind(u), !u.acted, k);
  }
  let frames = 0;
  function wxHud() {
    bfWeatherHud();
    const wb = $("#wx"); if (!wb) return;
    const on = rv7(); wb.hidden = !on; document.body.classList.toggle("wx-on", on); if (!on) { const pop = $("#wxpop"); if (pop) pop.hidden = true; return; }
    const W = wxNow(), nx = wxNext();
    wb.dataset.w = W.w; wb.classList.toggle("night", W.night);
    $("#wx-t").textContent = wxLabel(W);
    $("#wx-n").textContent = nx ? `→ ${nx.W.night !== W.night ? (nx.W.night ? "Night" : "Day") : WXN[nx.W.w]} T${nx.t}` : "";
    $("#wx-s").textContent = nx ? `→T${nx.t}` : "";
    wb.setAttribute("aria-label", `${wxLabel(W)}. ${nx ? `Next: ${wxLabel(nx.W)} on turn ${nx.t}.` : ""} Tap for details.`);
    const pop = $("#wxpop"); if (pop && !pop.hidden) wxPop();
  }
  function wxPop() {
    const pop = $("#wxpop"); if (!pop) return;
    if (G && G.lc) { pop.innerHTML = lcWxPop(); return; }
    const W = wxNow(), nx = wxNext(), M = wxMods(W), mine = facOf(me());
    const row = (f, L) => `<li class="${f === mine ? "me" : ""}"><b>${FAC[f].name}</b><span>${L.length ? L.join(" · ") : "no change"}</span></li>`;
    pop.innerHTML = `<p class="wp-h">${wxLabel(W)}</p><ul class="wp-l">${FACS.map((f) => row(f, M[f])).join("")}</ul>` +
      (nx ? `<p class="wp-n">Next: <b>${wxLabel(nx.W)}</b> from turn ${nx.t}.</p>` : "") +
      `<p class="wp-o">${G.wxo.dn ? "Day/night on" : "Day/night off"} · ${G.wxo.w ? "weather on" : "weather off"}. Conditions change every 3 turns.</p>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#wx"), pop = $("#wxpop"); if (!pop || !b) return;
    pop.hidden = !pop.hidden; if (!pop.hidden) wxPop();
  });
  window.addEventListener("pointerdown", (e) => { const pop = $("#wxpop"); if (pop && !pop.hidden && !(e.target.closest && e.target.closest("#wxpop, #wx"))) pop.hidden = true; }, true);
  // pre-match toggles (single player, skirmish, missions, online host)
  function wxPicks() { const o = wxOpts(); document.querySelectorAll("input[data-wx]").forEach((i) => (i.checked = !!o[i.dataset.wx])); }
  document.addEventListener("change", (e) => { const i = e.target.closest && e.target.closest("input[data-wx]"); if (!i) return; wxSetOpts({ [i.dataset.wx]: i.checked }); wxPicks(); });
  setTimeout(wxPicks, 0);
  // Last Call nights: a deeper dark with lantern pools cut out around O'Neill's Tavern, lit towers and the crew
  let lcDark = null;
  function lcNightDraw() {
    if (window.OnyxLCFX && OnyxLCFX.nightDraw) { OnyxLCFX.nightDraw({ ctx, WW, WH, R, SQ3, T3, G, center, lcSurv, isBld }); return; }
    const H = WH + (T3 ? 14 : 0), k = 0.5;
    if (!lcDark) lcDark = document.createElement("canvas");
    const sc = Math.min(1, 1400 / Math.max(WW, H));
    const w = Math.ceil(WW * sc), h = Math.ceil(H * sc);
    if (lcDark.width !== w || lcDark.height !== h) { lcDark.width = w; lcDark.height = h; }
    const x = lcDark.getContext("2d");
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h);
    x.fillStyle = "rgba(6,12,30," + (T3 ? 0.56 : 0.5) + ")"; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "destination-out";
    const lit = G.lc.lights;
    for (const u of G.units) {
      if (!lcSurv(u)) continue;
      let rad = 0;
      if (u.type === "heart") rad = lit ? 3.4 : 2.2;
      else if (u.type === "watch" || u.type === "radio") rad = lit ? 2.6 : 0;
      else if (!isBld(u)) rad = lit ? 1.5 : 1.0;
      if (!rad) continue;
      const p = center(u.c, u.r), cx = p.x * sc, cy = (p.y - (T3 ? 6 : 0)) * sc, rr = rad * R * SQ3 * sc;
      const g = x.createRadialGradient(cx, cy, rr * 0.15, cx, cy, rr);
      g.addColorStop(0, "rgba(0,0,0,0.9)"); g.addColorStop(0.55, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill();
    }
    x.globalCompositeOperation = "source-over";
    ctx.drawImage(lcDark, 0, 0, WW, H);
  }
  function wxDraw(now) {
    const W = wxNow();
    if (W.night && G && G.lc) lcNightDraw();
    else if (W.night) { ctx.fillStyle = T3 ? "rgba(8,18,40,0.34)" : "rgba(8,18,40,0.24)"; ctx.fillRect(0, 0, WW, WH + (T3 ? 14 : 0)); }
    if (W.w === "fog") { const g = ctx.createLinearGradient(0, 0, WW, WH); const k = 0.1 + 0.03 * Math.sin(now / 1800); g.addColorStop(0, `rgba(226,232,222,${k + 0.05})`); g.addColorStop(0.5, `rgba(226,232,222,${k - 0.03})`); g.addColorStop(1, `rgba(226,232,222,${k + 0.05})`); ctx.fillStyle = g; ctx.fillRect(0, 0, WW, WH); }
    if (W.w === "rain") {
      ctx.strokeStyle = "rgba(200,220,235,0.22)"; ctx.lineWidth = 1.2; ctx.beginPath();
      const t = now / 900;
      for (let i = 0; i < 140; i++) { const fx = (Math.sin(i * 12.9898) * 43758.5453) % 1, fy = (Math.sin(i * 78.233) * 12345.678) % 1; const x = (Math.abs(fx) * WW + t * 60) % WW, y = (Math.abs(fy) * WH + t * 420 + i * 7) % WH; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14); }
      ctx.stroke();
    }
  }
  // ---- 2.5D helpers ----
  let shadowSpr = null;
  const BKD = {};
  let tableSet = false;
  function setTable() {
    // warm dark-oak tavern table under the slab, painted once as the canvas backdrop (no per-frame cost)
    if (tableSet || !T3) return; tableSet = true;
    try { cvs.style.background = `radial-gradient(ellipse at 50% 45%, rgba(255,190,110,0.07), rgba(0,0,0,0.62) 85%), url(${T3.oak().toDataURL("image/jpeg", 0.85)}) center / 512px repeat, #2a1a0e`; } catch (e) { cvs.style.background = "#2a1a0e"; }
  }
  function contactShadow(u, x, y) {
    if (!T3) return;
    if (!shadowSpr) { shadowSpr = Art.mk(64, 64); const s = shadowSpr.getContext("2d"), g = s.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,0.62)"); g.addColorStop(0.55, "rgba(0,0,0,0.3)"); g.addColorStop(1, "rgba(0,0,0,0)"); s.fillStyle = g; s.fillRect(0, 0, 64, 64); }
    const big = u.type === "heart" ? 1.9 : isCamp(u) ? 1.5 : u.type === "barracks" ? 1.75 : UT[u.type] && UT[u.type].tt ? 1.45 : u.type === "wall" ? 1.6 : u.type === "watch" ? 1.2 : figR(u) / 21;
    const w = 46 * big, h = 20 * big;
    // 7.8: directional sun-cast shadow + deeper AO contact shadow anchoring miniatures & buildings to the meadow
    ctx.drawImage(shadowSpr, x - w * 0.56 + 7.5 * big, y - h * 0.48 + 3.8 * big, w * 1.18, h * 1.12);
    ctx.drawImage(shadowSpr, x - w * 0.4, y - h * 0.38, w * 0.8, h * 0.76);
  }
  // 4.3: a team-coloured rim round every piece's base (emerald, lilac, teal or ivory: never red) and a gold chevron
  // on the rim pointing the way the piece faces, so facing reads even zoomed right out
  const RIMC = { p: ["52,211,153", "240,212,142"], e: ["192,132,252", "226,204,255"], q: ["112,191,255", "186,228,255"], f: ["243,207,104", "255,240,180"], n: ["226,216,192", "244,214,136"] };
  function teamRim(u, x, y) {
    const tm = u.side === "n" || u.peace ? "n" : (RIMC[u.side] ? u.side : team(u.side)), C = RIMC[tm] || RIMC.n;
    const r = (G.lc ? R * 0.62 : (u.type === "hero" || u.type === "troll" ? 26 : 21) + 4), ry = r * (G.lc ? 0.5 : 0.6), cy = y + 1.5;
    ctx.save();
    if (tm === "n") {
      // 7.9: distinct carved limestone & antique-gold neutral ring (never confused with enemy lilac)
      ctx.lineWidth = 4.2; ctx.strokeStyle = "rgba(18,16,12,0.68)"; ctx.beginPath(); ctx.ellipse(x, cy, r, ry, 0, 0, 7); ctx.stroke();
      ctx.lineWidth = 2.2; ctx.strokeStyle = "rgba(232,222,198,0.92)"; ctx.beginPath(); ctx.ellipse(x, cy, r, ry, 0, 0, 7); ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(242,208,122,0.92)"; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(x, cy, r - 2.0, ry - 1.2, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      for (const sgn of [-1, 1]) {
        const dx = x + sgn * r, dy = cy;
        ctx.fillStyle = "rgba(18,16,12,0.75)"; ctx.beginPath(); ctx.moveTo(dx + sgn * 4.5, dy); ctx.lineTo(dx, dy - 3.6); ctx.lineTo(dx - sgn * 3.2, dy); ctx.lineTo(dx, dy + 3.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#f2d27a"; ctx.beginPath(); ctx.moveTo(dx + sgn * 3.2, dy); ctx.lineTo(dx, dy - 2.3); ctx.lineTo(dx - sgn * 2.1, dy); ctx.lineTo(dx, dy + 2.3); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      return;
    }
    ctx.lineWidth = 3.6; ctx.strokeStyle = "rgba(4,10,6,0.52)"; ctx.beginPath(); ctx.ellipse(x, cy, r, ry, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.9; ctx.strokeStyle = "rgba(" + C[0] + ",0.88)"; ctx.beginPath(); ctx.ellipse(x, cy, r, ry, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = 0.7; ctx.strokeStyle = "rgba(255,244,207,0.42)"; ctx.beginPath(); ctx.ellipse(x, cy, r - 1.3, ry - 0.8, 0, 0, 7); ctx.stroke();
    const f = FACEM[u.id] || (natFace(u) || 1);
    const fx = x + f * r, fy = cy;
    ctx.fillStyle = "rgba(4,10,6,0.65)"; ctx.beginPath(); ctx.moveTo(fx + f * 6.5, fy); ctx.lineTo(fx - f * 2.5, fy - 5); ctx.lineTo(fx - f * 2.5, fy + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(" + C[1] + ",0.95)"; ctx.beginPath(); ctx.moveTo(fx + f * 5, fy); ctx.lineTo(fx - f * 1.2, fy - 3.5); ctx.lineTo(fx - f * 1.2, fy + 3.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function groundRing(x, y, r, us, pulse, a0, a1) {
    // 5.4: engraved antique-gold & luminous emerald tabletop medallion ring (crisp, never clutters minis)
    const rx = r + 4.5, ry = (r + 4.5) * 0.58, cy = y + 1.5;
    if (us === "ready") {
      ctx.lineWidth = 3.6; ctx.strokeStyle = "rgba(6,14,9,0.58)"; ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, a0, a1); ctx.stroke();
      ctx.lineWidth = 2.0; ctx.strokeStyle = `rgba(232,196,112,${0.78 + 0.18 * pulse})`; ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, a0, a1); ctx.stroke();
      ctx.lineWidth = 0.7; ctx.strokeStyle = `rgba(255,246,214,${0.45 + 0.25 * pulse})`; ctx.beginPath(); ctx.ellipse(x, cy, rx - 1.4, ry - 0.85, 0, a0, a1); ctx.stroke();
    } else {
      ctx.lineWidth = 3.0; ctx.strokeStyle = "rgba(6,14,9,0.45)"; ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, a0, a1); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(159,218,168,0.82)"; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, a0, a1); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  function propAt(c, r, which, cx) {
    const k = key(c, r); if (!G.explored[k]) return;
    const t = G.map[k], P = T3.props(t.t, (c * 7 + r * 13) % 4, R, TS, T3.regionAt ? T3.regionAt(c, r) : "meadow"); if (!P || !P[which]) return;
    const s = P[which], p = center(c, r);
    cx.drawImage(s, p.x - s.ox, p.y - s.oy, s.w, s.h);
  }
  // the static diorama (blocks, props, mist) is cached and only redrawn when sight or the map changes
  let scene3d = null;
  function buildScene() {
    const B = boardImg, sc = TS;
    if (!scene3d || scene3d.width !== B.img.width || scene3d.height !== B.img.height) scene3d = Art.mk(B.img.width, B.img.height);
    const s = scene3d.getContext("2d");
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, scene3d.width, scene3d.height); s.drawImage(B.img, 0, 0);
    s.setTransform(sc, 0, 0, sc, B.pad * sc, B.pad * sc);
    fx43Grid(s); // 4.3: the soft hex grid sits on the mat, under raised blocks and props
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) { const b = B.bodies[c + "," + r]; if (b) { const f = flatC(c, r); s.drawImage(b, f.x - b.ox, f.y - elevOf(c, r) - b.oy, b.w, b.h); } }
      for (let c = 0; c < COLS; c++) { propAt(c, r, "back", s); propAt(c, r, "front", s); }
      for (let c = 0; c < COLS; c++) { const k = key(c, r); if (vis[k]) continue; const m = T3.mist(G.explored[k] ? 0 : 1, (c * 5 + r * 3) % 3, R, Math.min(TS, 1.8)), p = center(c, r); s.drawImage(m, p.x - m.ox, p.y - m.oy, m.w, m.h); }
    }
    fogDirty = false;
  }
  // 5.3.1: baked radial glows. Each distinct glow is painted once into a small sprite and stamped with drawImage,
  // instead of building a new CanvasGradient every frame for every unit / building. Same colours, same falloff.
  const GLOWC = new Map();
  function glowSprite(stops, inner) {
    inner = Math.max(0, Math.min(0.95, Math.round((inner || 0) * 32) / 32));
    const key = inner + "|" + stops.map((q) => q[0] + ":" + q[1]).join(";");
    let cv = GLOWC.get(key); if (cv) return cv;
    cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const x = cv.getContext("2d"), g = x.createRadialGradient(64, 64, 64 * inner, 64, 64, 64);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    GLOWC.set(key, cv); return cv;
  }
  // stamps a glow of radii rx/ry centred at cx,cy; alpha scales the whole glow (as a pulsing centre alpha does)
  function stampGlow(cx, cy, rx, ry, stops, inner, alpha) {
    if (!(rx > 0) || !(ry > 0)) return;
    const prev = ctx.globalAlpha;
    if (alpha != null) ctx.globalAlpha = prev * Math.max(0, Math.min(1, alpha));
    ctx.drawImage(glowSprite(stops, inner), cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.globalAlpha = prev;
  }
  function waterShimmer(now) {
    // slow specular glints and ripple rings on open water you can see (5.4.1: viewport-culled, no per-hex clip)
    const vw = view.w / cam.z, vh = view.h / cam.z, x0 = cam.x - vw / 2 - R * 2, y0 = cam.y - vh / 2 - R * 2, x1 = cam.x + vw / 2 + R * 2, y1 = cam.y + vh / 2 + R * 2;
    ctx.save(); ctx.lineCap = "round";
    for (const t of G.map) {
      if (t.t !== "w" && t.t !== "d") continue;
      const k = key(t.c, t.r); if (!vis[k]) continue;
      const p = center(t.c, t.r);
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      const rr = (R - 1.3) * 0.84, ph = now / 1400 + t.c * 1.3 + t.r * 0.7;
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const q = (ph * 0.35 + i / 3) % 1, yy = p.y - rr * KZ * 0.6 + q * rr * KZ * 1.2, xx = p.x + Math.sin(ph + i * 2.1) * rr * 0.35;
        ctx.strokeStyle = `rgba(220,245,235,${0.28 * Math.sin(q * Math.PI)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xx - rr * 0.28, yy); ctx.quadraticCurveTo(xx, yy - 2, xx + rr * 0.28, yy); ctx.stroke();
      }
      const q2 = (now / 2600 + t.c * 0.37 + t.r * 0.21) % 1, cx2 = p.x + Math.sin(t.c * 3.1 + t.r) * rr * 0.3, cy2 = p.y + Math.cos(t.r * 2.3 + t.c) * rr * KZ * 0.25;
      ctx.strokeStyle = `rgba(200,235,225,${0.35 * (1 - q2)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx2, cy2, 2 + q2 * rr * 0.35, (2 + q2 * rr * 0.35) * 0.45, 0, 0, 7); ctx.stroke();
      const sg = 0.5 + 0.5 * Math.sin(ph * 1.7); ctx.fillStyle = `rgba(255,250,230,${0.12 + 0.18 * sg})`; ctx.beginPath(); ctx.ellipse(p.x - rr * 0.3, p.y - rr * KZ * 0.2, rr * 0.22, rr * 0.05, -0.2, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  // 4.3: board atmosphere (js/fx43.js): soft grid, rippling water, motes and fireflies, table light. Pure presentation.
  const FX43T = [], FX43L = [];
  function fx43(now, d) {
    const F = window.OnyxFX43, full = !J || J.on(), night = (rv7() || G.lc) && wxNow().night;
    const vw = view.w / cam.z, vh = view.h / cam.z, x0 = cam.x - vw / 2, y0 = cam.y - vh / 2, x1 = x0 + vw, y1 = y0 + vh;
    FX43T.length = 0; FX43L.length = 0;
    for (const t of G.map) {
      const k = key(t.c, t.r); if (!vis[k]) continue;
      const p = center(t.c, t.r);
      if (p.x < x0 - R * 2 || p.x > x1 + R * 2 || p.y < y0 - R * 2 || p.y > y1 + R * 2) continue;
      FX43T.push({ x: p.x, y: p.y, t: t.t, v: (t.c * 7 + t.r * 13) % 4 });
      if (t.tav) FX43L.push({ x: p.x, y: p.y - 6, r: R * 2.15, a: 0.56, ph: t.c * 1.7 + t.r, col: "255,232,148" });
      else if (G.lc && t.t === "r" && ((t.c * 5 + t.r * 3) % 3 === 0)) FX43L.push({ x: p.x, y: p.y - 8, r: R * 1.55, a: 0.36, ph: t.c * 2.3 + t.r, col: "255,234,158" });
    }
    for (const u of G.units) {
      if (!vis[key(u.c, u.r)]) continue;
      if (u.type === "heart" || u.type === "keep" || u.type === "watch") {
        const p = center(u.c, u.r);
        if (p.x < x0 - R * 3 || p.x > x1 + R * 3 || p.y < y0 - R * 3 || p.y > y1 + R * 3) continue;
        const rad = u.type === "heart" ? R * 2.75 : u.type === "keep" ? R * 2.1 : R * 1.55;
        FX43L.push({ x: p.x, y: p.y - 10, r: rad, a: u.type === "heart" ? 0.68 : 0.48, ph: u.id * 1.3, col: "255,232,148" });
      }
    }
    const o = { ctx, now, lc: !!G.lc, night, full, tiles: FX43T, lamps: FX43L, view: { x0, y0, x1, y1 }, R };
    F.water(o);
    if (F.lights) F.lights(o);
    if (F.sunbeams) F.sunbeams(o);
    F.particles(o);
    F.light(!!G.lc, night, true);
  }
  function fx43Grid(s) {
    if (!window.OnyxFX43 || !T3) return;
    FX43T.length = 0;
    for (const t of G.map) { if (!G.explored[key(t.c, t.r)]) continue; const p = center(t.c, t.r); FX43T.push({ x: p.x, y: p.y }); }
    OnyxFX43.grid({ ctx: s, tiles: FX43T, lc: !!G.lc, R });
  }
  function hearthLight(now) {
    // warm flickering hearth and torch light around taverns, camps and mines; strongest after dark
    const night = rv7() && wxNow().night, base = night ? 1 : 0.4;
    if (!night) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const glow = (x, y, rad, a, col) => { stampGlow(x, y, rad, rad * 0.75, [[0, `rgba(${col},1)`], [0.5, `rgba(${col},0.35)`], [1, `rgba(${col},0)`]], 2 / rad, a); };
    const fl = (s) => 0.82 + 0.1 * Math.sin(now / 90 + s) + 0.08 * Math.sin(now / 47 + s * 2.3);
    for (const u of G.units) {
      if (!unitSeen(u)) continue;
      const p = center(u.c, u.r);
      if (u.type === "heart") glow(p.x, p.y - 10, R * 2.8, 0.42 * base * fl(u.id), team(u.side) === "p" ? "255,184,96" : "170,140,230");
      else if (isCamp(u)) glow(p.x, p.y - 6, R * 1.8, 0.34 * base * fl(u.id + 3), "255,176,90");
    }
    if (night) for (const t of G.map) { if ((t.t === "g" || t.t === "G") && vis[key(t.c, t.r)]) { const p = center(t.c, t.r); glow(p.x, p.y - 8, R * 1.3, 0.3 * fl(t.c + t.r), "255,190,110"); } }
    ctx.restore();
  }
  // 7.6 (u76): Compute visible hex bounds with 2-hex margin for viewport culling (zero allocations)
  function cullBounds() {
    if (!view.w || !view.h || !cam.z) return { cMin: 0, cMax: Math.max(0, COLS - 1), rMin: 0, rMax: Math.max(0, ROWS - 1) };
    const vw = view.w / cam.z, vh = view.h / cam.z;
    const padX = SQ3 * R * 2.2, padY = R * 2.8 * KZ + TOPZ + 96;
    const vx0 = cam.x - vw / 2 - padX, vx1 = cam.x + vw / 2 + padX;
    const vy0 = cam.y - vh / 2 - padY, vy1 = cam.y + vh / 2 + padY;
    const stepX = SQ3 * R, stepY = 1.5 * R * KZ;
    return {
      cMin: clamp(Math.floor((vx0 - MG) / stepX) - 1, 0, Math.max(0, COLS - 1)),
      cMax: clamp(Math.ceil((vx1 - MG) / stepX) + 1, 0, Math.max(0, COLS - 1)),
      rMin: clamp(Math.floor((vy0 - MG - TOPZ - R * KZ) / stepY) - 2, 0, Math.max(0, ROWS - 1)),
      rMax: clamp(Math.ceil((vy1 - MG - TOPZ - R * KZ) / stepY) + 2, 0, Math.max(0, ROWS - 1)),
    };
  }
  // 7.6 (u76): Compact emerald-and-gold tap-to-jump Mini-Map (auto-shown on Grand & Epic Realms, toggleable anytime)
  let mmOpen = false, mmUserSet = false, mmLast = 0, mmDrag = false;
  const MM_TER = { ".": "#244731", f: "#163523", h: "#4d5640", w: "#163b4c", x: "#272d29", g: "#c8a045", G: "#f3cf68", p: "#4e7a48", r: "#6e6958", m: "#223b2c", d: "#504a3d", s: "#3e4643" };
  const MM_SEAT = { p: "#34d399", q: "#70bfff", e: "#c084fc", f: "#f3cf68", n: "#d9d4c2" };
  function syncMinimapVis(autoInit) {
    const wrap = $("#minimap-wrap"), btn = $("#btn-minimap");
    if (!wrap) return;
    if (autoInit) { mmUserSet = false; mmOpen = !!(G && (G.epic || G.grand || COLS >= 19)); }
    const showIt = !!(G && !G.over && mmOpen);
    wrap.hidden = !showIt;
    if (btn) { btn.classList.toggle("on", showIt); btn.setAttribute("aria-pressed", showIt ? "true" : "false"); }
    if (showIt) drawMinimap(performance.now(), true);
  }
  function toggleMinimap(force) {
    mmUserSet = true;
    mmOpen = typeof force === "boolean" ? force : !mmOpen;
    syncMinimapVis(false);
  }
  function minimapJump(nx, ny) {
    if (!G || !WW || !WH) return;
    const fx = clamp(nx, 0, 1), fy = clamp(ny, 0, 1);
    camAnim = null; camZT = null;
    cam.x = fx * WW;
    cam.y = fy * WH;
    clampCam();
  }
  function drawMinimap(now, force) {
    if (!G || !mmOpen) return;
    if (!force && now - mmLast < 66) return;
    mmLast = now;
    const mc = $("#minimap"); if (!mc) return;
    const mctx = mc.getContext && mc.getContext("2d"); if (!mctx) return;
    const tw = 128, th = Math.max(84, Math.min(180, Math.round((tw * WH) / Math.max(1, WW))));
    if (mc.width !== tw || mc.height !== th) { mc.width = tw; mc.height = th; }
    mctx.fillStyle = "#06110c";
    mctx.fillRect(0, 0, tw, th);
    const sx = tw / Math.max(1, WW), sy = th / Math.max(1, WH);
    const cw = Math.max(2.6, (SQ3 * R) * sx * 0.92), ch = Math.max(2.6, (1.55 * R * KZ) * sy * 0.95);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const k = key(c, r), t = G.map[k]; if (!t) continue;
        const p = flatC(c, r), mx = p.x * sx, my = p.y * sy;
        if (!G.explored[k]) {
          mctx.fillStyle = "#0a1610";
          mctx.fillRect(mx - cw / 2, my - ch / 2, cw, ch);
          continue;
        }
        mctx.fillStyle = MM_TER[t.t] || "#244731";
        mctx.fillRect(mx - cw / 2, my - ch / 2, cw, ch);
        if (!vis[k]) {
          mctx.fillStyle = "rgba(4,10,7,0.46)";
          mctx.fillRect(mx - cw / 2, my - ch / 2, cw, ch);
        }
        if (t.loot && RELICS[t.loot]) {
          mctx.fillStyle = "#fff1b8";
          mctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
        }
      }
    }
    for (const u of G.units) {
      if (!unitSeen(u)) continue;
      const p = flatC(u.c, u.r), mx = p.x * sx, my = p.y * sy;
      const col = MM_SEAT[u.side] || "#e8e0cc";
      if (u.type === "heart") {
        mctx.fillStyle = "#040a07";
        mctx.fillRect(mx - 4, my - 4, 8, 8);
        mctx.fillStyle = col;
        mctx.fillRect(mx - 3, my - 3, 6, 6);
        mctx.strokeStyle = "#fff7d6";
        mctx.lineWidth = 0.9;
        mctx.strokeRect(mx - 3, my - 3, 6, 6);
      } else if (u.type === "hero") {
        mctx.fillStyle = col;
        mctx.beginPath(); mctx.arc(mx, my, 2.7, 0, Math.PI * 2); mctx.fill();
        mctx.strokeStyle = "#fff7d6"; mctx.lineWidth = 0.8; mctx.stroke();
      } else if (!isCamp(u)) {
        mctx.fillStyle = col;
        mctx.fillRect(mx - 1.6, my - 1.6, 3.2, 3.2);
      }
    }
    // Crisp white/gold camera viewport rectangle
    if (view.w && view.h && cam.z) {
      const vw = (view.w / cam.z) * sx, vh = (view.h / cam.z) * sy;
      const rx = clamp(cam.x * sx - vw / 2, 0.5, tw - 1.5);
      const ry = clamp(cam.y * sy - vh / 2, 0.5, th - 1.5);
      const rw = Math.min(tw - rx - 0.5, Math.max(6, vw));
      const rh = Math.min(th - ry - 0.5, Math.max(6, vh));
      mctx.strokeStyle = "rgba(4,10,7,0.75)";
      mctx.lineWidth = 2.4;
      mctx.strokeRect(rx, ry, rw, rh);
      mctx.strokeStyle = "#f6dc98";
      mctx.lineWidth = 1.2;
      mctx.strokeRect(rx, ry, rw, rh);
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (window.OnyxBattle && window.OnyxBattle.active) return; // 5.4.2: pause world-map draws during battle scenes
    if (!G || !boardImg || !document.body.classList.contains("in-game") && !document.querySelector("#menu.open")) return;
    frames++;
    if (R3()) { if (camAnim) camAnim(now); return; }
    if (boardKey !== `${COLS}x${ROWS}:${G.fb || 0}:${G.wx || 0}` || (T3 && T3.theme && T3.theme() !== (G.lc ? "lc" : ""))) buildBoard();
    if (camAnim) camAnim(now);
    keyPan(now);
    const d = view.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    const jn = J ? J.clock(now) : now, jsk = J ? J.shakeXY(now) : null;
    ctx.setTransform(d * cam.z, 0, 0, d * cam.z, d * (view.w / 2 - cam.x * cam.z + (jsk ? jsk.x : 0)), d * (view.h / 2 - cam.y * cam.z + (jsk ? jsk.y : 0)));
    if (T3) {
      if (fogDirty || !scene3d) buildScene();
      const pad = boardImg.pad, sw0 = WW + pad * 2, sh0 = WH + pad * 2;
      const vw = view.w / cam.z, vh = view.h / cam.z;
      const wx0 = Math.max(-pad, cam.x - vw / 2 - 4), wy0 = Math.max(-pad, cam.y - vh / 2 - 4);
      const wx1 = Math.min(WW + pad, cam.x + vw / 2 + 4), wy1 = Math.min(WH + pad, cam.y + vh / 2 + 4);
      if (wx1 > wx0 && wy1 > wy0) {
        const kx = scene3d.width / sw0, ky = scene3d.height / sh0;
        ctx.drawImage(scene3d, (wx0 + pad) * kx, (wy0 + pad) * ky, (wx1 - wx0) * kx, (wy1 - wy0) * ky, wx0, wy0, wx1 - wx0, wy1 - wy0);
      }
    } else ctx.drawImage(boardImg, 0, 0, WW, WH);
    const pulse = 0.5 + 0.5 * Math.sin(now / 320);
    PLQL.length = 0;
    // 7.6 (u76): Viewport culling — skip off-screen hexes, props & units on large boards (19x23, 25x29)
    const CB = cullBounds();
    const { cMin, cMax, rMin, rMax } = CB;
    const inView = (c, r) => c >= cMin && c <= cMax && r >= rMin && r <= rMax;
    const OV = [], LATE = []; for (let i = 0; i < ROWS; i++) { OV.push([]); LATE.push([]); }
    // tiles whose raised blocks and props must be laid again over what this frame draws (pieces, highlights)
    const dirty = new Uint8Array(COLS * ROWS);
    const mark = (c, r) => { for (let rr = Math.max(rMin, r); rr <= Math.min(rMax, r + 2); rr++) for (let cc = Math.max(cMin, c - 1); cc <= Math.min(cMax, c + 1); cc++) dirty[key(cc, rr)] = 1; };
    const ovAt = (c, r, f) => { if (!inView(c, r)) return; OV[r].push(f); mark(c, r); };
    const ownCol = (sd) => sd === "q" ? "rgba(112,191,255,0.95)" : sd === "e" ? "rgba(192,132,252,0.95)" : sd === "f" ? "rgba(243,207,104,0.95)" : "rgba(240,212,142,0.95)";
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const k = key(c, r), t = G.map[k];
        if (!t || !G.explored[k]) continue;
        if (t.owner) {
          ovAt(c, r, () => {
            const p = center(c, r);
            const tint = t.owner === "q" ? "rgba(64,148,238,0.11)" : t.owner === "e" ? "rgba(168,108,240,0.11)" : t.owner === "f" ? "rgba(236,192,84,0.11)" : "rgba(68,196,128,0.11)";
            hexOutline(p.x, p.y, R - 4, tint, "rgba(6,14,9,0.56)", 4.2);
            hexOutline(p.x, p.y, R - 4, null, ownCol(t.owner), 1.9);
            hexOutline(p.x, p.y, R - 6.8, null, "rgba(255,248,218,0.28)", 0.9);
          });
          LATE[r].push(() => { const p = center(c, r); pennant(p.x, p.y, t.owner, now); });
        }
        if (rv19() && t.tav) ovAt(c, r, () => drawNeutralTav(t, now));
        if (t.t === "r" && t.searched) ovAt(c, r, () => { const p = center(c, r); ctx.fillStyle = "rgba(0,0,0,0.35)"; hexP(ctx, p.x, p.y, R - 4); ctx.fill(); });
      }
    }
    for (const t of G.map) if (t.raise && inView(t.c, t.r) && G.explored[key(t.c, t.r)]) {
      ovAt(t.c, t.r, () => { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 6, "rgba(106,166,111,0.16)", "rgba(159,213,154,0.7)", 1.5); });
      LATE[t.r].push(() => {
        const p = center(t.c, t.r);
        ctx.fillStyle = "#cfe8c8"; ctx.font = "600 10px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(6,10,8,0.8)"; ctx.strokeText(`Farm · ${t.raise.left}`, p.x, p.y + R * KZ * 0.62); ctx.fillText(`Farm · ${t.raise.left}`, p.x, p.y + R * KZ * 0.62);
      });
    }
    for (const t of G.map) if (t.obj && G.explored[key(t.c, t.r)]) {
      ovAt(t.c, t.r, () => { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 5, `rgba(240,212,142,${0.1 + 0.1 * pulse})`, `rgba(255,236,170,${0.6 + 0.3 * pulse})`, 2.2); });
      LATE[t.r].push(() => {
        const p = center(t.c, t.r);
        ctx.fillStyle = "#fff4cf"; ctx.font = "600 10px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const L = mdef() && mdef().goal === "hold" ? "Beacon" : "Waystone"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(6,10,8,0.8)"; ctx.strokeText(L, p.x, p.y + R * KZ * 0.64); ctx.fillText(L, p.x, p.y + R * KZ * 0.64);
      });
    }
    if (mode && mode.kind === "fbuild" && sel && G.units.includes(sel)) for (const t of fbSpots(sel, mode.type)) ovAt(t.c, t.r, () => { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 4, `rgba(210,172,92,${0.16 + 0.14 * pulse})`, "rgba(0,0,0,0.55)", 4.5); hexOutline(p.x, p.y, R - 4, null, "rgba(240,212,142,0.95)", 2.2); });
    if (rv15()) for (const t of G.map) if (t.trap && sideFriend(t.trap.side) && G.explored[key(t.c, t.r)]) ovAt(t.c, t.r, () => { const p = center(t.c, t.r); if (window.OnyxFigs) OnyxFigs.prop(ctx, "snare", p.x, p.y + 6, 15, TS); else hexOutline(p.x, p.y, R - 10, null, "rgba(210,172,92,0.8)", 1.6); });
    if (rv23()) for (const t of G.map) if (t.loot && RELICS[t.loot] && G.explored[key(t.c, t.r)]) {
      ovAt(t.c, t.r, () => {
        const p = center(t.c, t.r), sc = 1 + 0.08 * pulse;
        hexOutline(p.x, p.y, R - 7, `rgba(240,212,142,${0.12 + 0.1 * pulse})`, `rgba(246,220,152,${0.65 + 0.3 * pulse})`, 2);
        if (!(window.OnyxFigs && OnyxFigs.drawRelic && OnyxFigs.drawRelic(ctx, t.loot, p.x, p.y - 5, R * 1.18 * sc))) {
          ctx.save(); ctx.translate(p.x, p.y - 2); ctx.scale(sc, sc);
          // antique-gold loot chest / relic diamond fallback (0% red, no shadowBlur)
          ctx.fillStyle = "#123226"; ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(10, 0); ctx.lineTo(0, 11); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff4cf";
          ctx.beginPath(); ctx.moveTo(0, -5.5); ctx.lineTo(5, 0); ctx.lineTo(0, 5.5); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      });
      LATE[t.r].push(() => {
        const p = center(t.c, t.r);
        ctx.fillStyle = "#f6dc98"; ctx.font = "600 9.5px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(6,10,8,0.85)";
        const lbl = RELICS[t.loot].name;
        ctx.strokeText(lbl, p.x, p.y + R * KZ * 0.62); ctx.fillText(lbl, p.x, p.y + R * KZ * 0.62);
      });
    }
    if (mode && mode.kind === "hab" && sel && isMine(sel) && G.units.includes(sel) && !habFoes(sel, mode.ab)) {
      const A15 = abilDef(sel, mode.ab);
      if (A15.mode === "hex") for (const t of habSpots(sel, A15)) ovAt(t.c, t.r, () => { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 4, `rgba(210,172,92,${0.16 + 0.14 * pulse})`, "rgba(0,0,0,0.55)", 4.5); hexOutline(p.x, p.y, R - 4, null, "rgba(240,212,142,0.95)", 2.2); });
      else for (const o of habTargets(sel, mode.ab)) ovAt(o.c, o.r, () => { const p = center(o.c, o.r); hexOutline(p.x, p.y, R - 4, `rgba(127,227,162,${0.16 + 0.14 * pulse})`, "rgba(0,0,0,0.55)", 4.5); hexOutline(p.x, p.y, R - 4, null, "rgba(159,240,190,0.95)", 2.2); });
    }
    if (mode && mode.kind === "build") for (const t of buildSpots()) ovAt(t.c, t.r, () => { const p = center(t.c, t.r); hexOutline(p.x, p.y, R - 4, `rgba(210,172,92,${0.16 + 0.14 * pulse})`, "rgba(0,0,0,0.55)", 4.5); hexOutline(p.x, p.y, R - 4, null, "rgba(240,212,142,0.95)", 2.2); });
    if (spawnMode && G.side === me()) {
      const sap = me() === "q" && !!(G.lc || G.teams); // Player 2 in Last Call co-op / team games: sapphire blue
      const fill = sap ? `rgba(47,111,214,${0.26 + 0.14 * pulse})` : `rgba(46,160,104,${0.24 + 0.14 * pulse})`;
      const rim = sap ? `rgba(150,196,255,${0.75 + 0.25 * pulse})` : `rgba(127,227,162,${0.75 + 0.25 * pulse})`;
      for (const t of spawnMode.spots) ovAt(t.c, t.r, () => {
        const p = center(t.c, t.r);
        hexOutline(p.x, p.y, R - 3, fill, "rgba(0,0,0,0.55)", 5);
        hexOutline(p.x, p.y, R - 3, null, "rgba(240,212,142,0.95)", 3.2);
        hexOutline(p.x, p.y, R - 7, null, rim, 2);
        // small deployment chevron (down arrow), no shadowBlur
        const cy = p.y + 1, w = Math.max(5, R * 0.22);
        ctx.beginPath(); ctx.moveTo(p.x - w, cy - w * 0.7); ctx.lineTo(p.x, cy + w * 0.5); ctx.lineTo(p.x + w, cy - w * 0.7);
        ctx.lineWidth = 4.5; ctx.strokeStyle = "rgba(6,10,8,0.8)"; ctx.lineJoin = "round"; ctx.stroke();
        ctx.lineWidth = 2.4; ctx.strokeStyle = "#fff4cf"; ctx.stroke();
      });
    }
    const myTurn = G.side === me() && !G.busy;
    if (sel && reachInfo && myTurn) for (const [k] of reachInfo.res) { const c = k % COLS, r = (k / COLS) | 0; ovAt(c, r, () => { const p = center(c, r); hexOutline(p.x, p.y, R - 4, `rgba(116,220,156,${0.18 + 0.08 * pulse})`, "rgba(6,16,10,0.52)", 4.2); hexOutline(p.x, p.y, R - 4, null, `rgba(246,222,148,${0.82 + 0.16 * pulse})`, 2.2); hexOutline(p.x, p.y, R - 7.5, null, "rgba(164,244,194,0.48)", 1.0); }); }
    const tgts = sel && isMine(sel) && !sel.acted && myTurn && UT[sel.type].atk && !isBld(sel) ? (mode && mode.kind === "hab" ? (habFoes(sel, mode.ab) ? habTargets(sel, mode.ab) : []) : mode && mode.kind === "uab" ? uabTargets(sel, mode.ab) : targetsFrom(sel)) : [];
    const list = G.units.filter((u) => unitSeen(u)).sort((a, b) => a.r - b.r || a.c - b.c || (a.tw ? 1 : 0) - (b.tw ? 1 : 0));
    // rules v15: a hidden rogue shows as a faint ghost to its own side
    const drawUH = (u) => { if (u.hid) { ctx.save(); ctx.globalAlpha = 0.5; drawU(u); ctx.restore(); } else drawU(u); };
    // 4.3: every piece is drawn a size smaller around its foot so neighbours never crowd each other (the camera zooms in to match)
    const drawU = (u) => {
      const base = center(u.c, u.r), x = u.ax !== undefined ? u.ax : base.x, y = (u.ay !== undefined ? u.ay : base.y) - (u.tw && u.ay === undefined ? 38 : 0), k = pieceK(u);
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
      try { drawU0(u); ownerBadge(u, x, y); } finally { ctx.restore(); }
    };
    const drawU0 = (u) => {
      const base = center(u.c, u.r);
      let stOx = 0, stOy = 0, stTilt = 0;
      if (u.stT0 && u.stDur) {
        const st = (now - u.stT0) / u.stDur;
        if (st >= 0 && st < 1) {
          const amp = Math.sin(st * Math.PI) * (1 - st * 0.45);
          stOx = (u.stx || 0) * amp; stOy = (u.sty || 0) * amp;
          stTilt = (u.stx >= 0 ? 1 : -1) * amp * 0.13;
        } else { u.stT0 = 0; }
      }
      const x = (u.ax !== undefined ? u.ax : base.x) + stOx;
      const anim = u.ax !== undefined || u.ay !== undefined || stOx !== 0;
      const bob = (!anim && !isBld(u) && !isCamp(u) && (!J || J.on())) ? Math.sin(now / 620 + u.id * 1.9) * 1.15 : 0;
      const y = (u.ay !== undefined ? u.ay : base.y) - (u.tw && u.ay === undefined ? 38 : 0) + bob + stOy;
      contactShadow(u, x, y - bob);
      if (u === sel) {
        // 7.8: punchy rotating antique-gold + emerald selection medallion (zero shadowBlur)
        stampGlow(x, y - bob, R * 1.18, R * 1.18 * KZ, [[0, "rgba(246,220,148,1)"], [0.55, "rgba(116,228,162,0.45)"], [1, "rgba(240,212,142,0)"]], 4 / R, 0.36 + 0.22 * pulse);
        ctx.save();
        const rot = (now / 1200) % 6.283, sr = R * 0.78;
        ctx.strokeStyle = `rgba(255,244,198,${0.75 + 0.22 * pulse})`; ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.ellipse(x, y - bob + 1.5, sr, sr * 0.6, 0, rot, rot + 6.283); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      }
      if (!isBld(u) && !isCamp(u)) {
        teamRim(u, x, y - bob);
        // 7.8: subtle shimmering antique-gold ground aura + orbiting motes for Heroes
        if (u.type === "hero" && (!J || J.on())) {
          stampGlow(x, y - bob, R * 0.92, R * 0.62, [[0, "rgba(246,218,136,0.9)"], [0.6, "rgba(108,224,158,0.35)"], [1, "rgba(246,218,136,0)"]], 4 / R, 0.22 + 0.12 * pulse);
          for (let mi = 0; mi < 2; mi++) {
            const ma = now / 900 + u.id + mi * Math.PI;
            const mx = x + Math.cos(ma) * R * 0.64, my = y - 14 + Math.sin(ma) * R * 0.22 - (mi ? 8 : 0);
            ctx.fillStyle = mi ? "rgba(156,246,192,0.82)" : "rgba(255,244,198,0.88)";
            ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, 7); ctx.fill();
          }
        }
      }
      if (u.cl) venomRim(x, y, now);
      if (u.nac) nacAura(x, y, now);
      if (G.lc && lcPiece(u, x, y)) return;
      if (u.type === "heart") {
        const pTav = !G.lc && T3 && T3.propImg && T3.propImg("tavern");
        const pKeep = !G.lc && T3 && T3.propImg && T3.propImg("keep");
        const hf = facOf(u.side);
        const flk = 0.88 + 0.12 * Math.sin(now / 180 + u.id);
        const auraCol = u.side === "q" ? "80,165,255" : u.side === "f" ? "240,200,90" : team(u.side) === "p" ? "60,185,116" : "166,110,226";
        // Grounded team aura + warm hearth lantern pool so every faction base reads clearly on any region
        stampGlow(x, y + R * 0.08, R * 1.75, R * 1.25, [[0, "rgba(255,222,128,1)"], [0.45, "rgba(232,188,88,0.42)"], [1, "rgba(232,188,88,0)"]], 4 / (R * 1.75), (team(u.side) === "p" ? 0.34 : 0.24) * flk);
        stampGlow(x, y - 4, R * 1.5, R * 1.5, [[0, `rgba(${auraCol},1)`], [1, `rgba(${auraCol},0)`]], 4 / (R * 1.5), 0.26 + 0.1 * pulse);
        // Visible Hearth Oven fortification ring when upgraded
        if (hasUp(u.side, "oven")) {
          ctx.save();
          ctx.strokeStyle = "rgba(246,216,132,0.88)"; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(x, y + R * 0.22, R * 0.96, R * 0.56, 0, 0, 7); ctx.stroke();
          ctx.strokeStyle = "rgba(24,36,28,0.75)"; ctx.lineWidth = 1.2;
          ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.ellipse(x, y + R * 0.22, R * 1.03, R * 0.61, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.restore();
        }
        // 7.9.4: Faction-styled painted Tavern for all 8 factions (both player & foe), with guaranteed fallbacks
        const drewFacTav = !G.lc && window.OnyxFigs && OnyxFigs.drawFactionTavern && OnyxFigs.drawFactionTavern(ctx, hf || "humans", x, y + R * 0.36, R * 2.24);
        if (!drewFacTav) {
          if (team(u.side) === "p") {
            if (pTav) {
              const sz = R * 2.25;
              ctx.fillStyle = "rgba(4,12,8,0.42)"; ctx.beginPath(); ctx.ellipse(x + 3, y + R * 0.26, sz * 0.42, sz * 0.18, 0, 0, Math.PI * 2); ctx.fill();
              ctx.drawImage(pTav, x - sz / 2, y - sz * 0.74, sz, sz);
            } else if (Art.images.tavern) tavernPiece(x, y, now);
            else { const im = Art.images.logo, h = R * 2.25, w = im ? (h * im.width) / im.height : h * 0.75; if (im) ctx.drawImage(im, x - w / 2, y - h * 0.62, w, h); }
          } else if (pKeep) {
            const sz = R * 2.2;
            ctx.fillStyle = "rgba(4,12,8,0.42)"; ctx.beginPath(); ctx.ellipse(x + 3, y + R * 0.26, sz * 0.42, sz * 0.18, 0, 0, Math.PI * 2); ctx.fill();
            ctx.drawImage(pKeep, x - sz / 2, y - sz * 0.74, sz, sz);
          } else {
            const sp = Art.spire(R * 2.1, TS);
            ctx.drawImage(sp, x - sp.ox, y - sp.oy - 6, sp.width / TS, sp.height / TS);
          }
        }
        // 7.9.4: Visible Tavern upgrades on the building (0% red, zero shadowBlur)
        if (hasUp(u.side, "brewery")) {
          // Gilded ale cask resting by the front entrance
          const bx = x + R * 0.56, by = y + R * 0.22;
          ctx.save();
          ctx.fillStyle = "#4d3518"; ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(bx, by, 6.2, 4.6, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#7fe3a2"; ctx.beginPath(); ctx.arc(bx, by - 2.6, 2.2, 0, 7); ctx.fill();
          ctx.restore();
        }
        if (hasUp(u.side, "kitchen") && (!J || J.on())) {
          // Warm rising hearth chimney wisps
          ctx.save();
          for (let wi = 0; wi < 3; wi++) {
            const ph = ((now / 1500 + wi * 0.33 + u.id * 0.11) % 1);
            const wx = x + R * 0.28 + Math.sin(ph * 5 + wi) * 4, wy = y - R * 1.48 - ph * 18;
            ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.58;
            ctx.fillStyle = "#f6ebd0";
            ctx.beginPath(); ctx.arc(wx, wy, 2.4 + ph * 3.2, 0, 7); ctx.fill();
          }
          ctx.restore();
        }
        if (hasUp(u.side, "stage")) {
          // Shimmering minstrel lantern banner at the roof eave
          const sx = x - R * 0.56, sy = y - R * 0.32;
          ctx.save();
          ctx.fillStyle = "#f6dc90"; ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, 7); ctx.fill();
          ctx.strokeStyle = "rgba(255,248,214,0.85)"; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(sx, sy, 5.4 + pulse * 1.4, 0, 7); ctx.stroke();
          ctx.restore();
        }
        hpBar(x, y + R * 0.74, 58, u.hp / u.mhp, ownerSide(u));
        if (rv19()) drawTierSign(u, x, y, now);
        if (clanOf(u.side) || hf) PLQL.push([x, y - R * (team(u.side) === "p" && Art.images.tavern ? 2.62 : 2.25), folk(u.side), team(u.side)]); // drawn over the terrain, after the pieces
        if (hf) { const fb = Art.facBanner(hf, TS), k = 0.42, tv = team(u.side) === "p" && Art.images.tavern; ctx.drawImage(fb, tv ? x - R * 0.98 - fb.w * k : x + R * 0.62, y - R * (tv ? 0.95 : 1.22), fb.w * k, fb.h * k); }
        return;
      }
      if (isCamp(u)) {
        const pc = T3 && T3.camp && T3.camp(u.type, R, TS), sp = pc || Art.campSprite(u.type, u.ally || "m", TS), k = pc ? 1 : 0.92;
        if (u.ally) { const col = team(u.ally) === "p" ? "60,170,105" : "130,90,170"; stampGlow(x, y, R * 1.1, R * 1.1, [[0, `rgba(${col},1)`], [1, `rgba(${col},0)`]], 4 / (R * 1.1), 0.22 + 0.12 * pulse); }
        if (pc) { ctx.drawImage(sp, x - sp.ox, y - sp.oy, sp.w, sp.h); if (u.ally) { const col = team(u.ally) === "p" ? "#2f9a5c" : "#8a5ab0"; ctx.fillStyle = col; ctx.strokeStyle = "#e9c66a"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + R * 0.5, y - R * 1.05); ctx.lineTo(x + R * 0.82, y - R * 1.0); ctx.lineTo(x + R * 0.5, y - R * 0.86); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + R * 0.5, y - R * 1.1); ctx.lineTo(x + R * 0.5, y - R * 0.6); ctx.stroke(); } }
        else ctx.drawImage(sp, x - sp.ox * k, y - sp.oy * k - 4, sp.w * k, sp.h * k);
        return;
      }
      if (u.type === "cturret" && window.OnyxFigs) {
        OnyxFigs.draw(ctx, figDesc(u.side, "cturret"), x, y - 2, 21, TS, null);
        hpBar(x, y + R * (T3 ? 0.62 : 0.78), 40, u.hp / u.mhp, ownerSide(u));
        return;
      }
      if (u.type === "barracks") {
        const bfac = facOf(u.side);
        if (bfac && bfac !== "humans" && window.OnyxFigs && OnyxFigs.has && OnyxFigs.has("barracks", bfac)) {
          const bd = BKD[u.side + bfac] || (BKD[u.side + bfac] = { ...figDesc(u.side, "barracks"), noBase: true });
          OnyxFigs.draw(ctx, bd, x, y + 4, 32, TS, null);
        } else if (!(window.OnyxFigs && OnyxFigs.drawBuilding && OnyxFigs.drawBuilding(ctx, "barracks", x, y + R * 0.34, R * 2.0))) {
          const bd = BKD[u.side + (bfac || "")] || (BKD[u.side + (bfac || "")] = { ...figDesc(u.side, "barracks"), noBase: true });
          OnyxFigs.draw(ctx, bd, x, y + 4, 31, TS, null);
        }
        if (bfac) { const fb = Art.facBanner(bfac, TS), k = 0.30; ctx.drawImage(fb, x + R * 0.44, y - R * 0.96, fb.w * k, fb.h * k); }
        hpBar(x, y + R * (T3 ? 0.62 : 0.78), 50, u.hp / u.mhp, ownerSide(u));
        return;
      }
      if (UT[u.type].tt) {
        const fac = facOf(u.side), art = window.OnyxFigs && fac && OnyxFigs.has(u.type, fac);
        if (art) { OnyxFigs.draw(ctx, figDesc(u.side, u.type), x, y - 2, figR(u), TS, null); }
        else { const sp = Art.towerSprite(u.side, TS), k = 0.8; ctx.drawImage(sp, x - sp.ox * k, y - sp.oy * k, sp.w * k, sp.h * k); }
        hpBar(x, y + R * (T3 ? 0.55 : 0.74), art ? 48 : 34, u.hp / u.mhp, ownerSide(u));
        return;
      }
      if (u.type === "wall" || u.type === "watch") {
        if (u.type === "watch" && window.OnyxFigs && OnyxFigs.drawBuilding && OnyxFigs.drawBuilding(ctx, "tower", x, y + R * 0.34, R * 2.08)) {
          const wfac = !G.lc && facOf(u.side);
          if (wfac) { const fb = Art.facBanner(wfac, TS), k = 0.26; ctx.drawImage(fb, x + R * 0.32, y - R * 1.12, fb.w * k, fb.h * k); }
        } else {
          const sp = u.type === "wall" ? Art.wallSprite(u.side, TS) : Art.towerSprite(u.side, TS), k = u.type === "watch" ? 0.8 : 0.9;
          ctx.drawImage(sp, x - sp.ox * k, y - sp.oy * k, sp.w * k, sp.h * k);
        }
        if (u.hp < u.mhp || u === sel) hpBar(x, y + R * 0.6, 34, u.hp / u.mhp, ownerSide(u));
        return;
      }
      if (u.type === "momba" && Art.images.momba) { mombaPiece(u, x, y, isMine(u) && G.side === me() && !G.over ? uState(u) : null); return; }
      if (u.type === "smithy" && !G.lc) stampGlow(x, y + R * 0.08, R * 1.25, R * 0.88, [[0, "rgba(255,220,118,1)"], [0.55, "rgba(238,184,78,0.35)"], [1, "rgba(238,184,78,0)"]], 4 / (R * 1.25), 0.26 + 0.08 * Math.sin(now / 160 + u.id));
      if (u.type === "smithy" && window.OnyxFigs && OnyxFigs.drawBuilding && OnyxFigs.drawBuilding(ctx, G.lc ? "workshop" : "smithy", x, y + R * 0.34, R * 2.0)) {
        const sfac = !G.lc && facOf(u.side);
        if (sfac) { const fb = Art.facBanner(sfac, TS), k = 0.28; ctx.drawImage(fb, x - R * 0.72, y - R * 0.88, fb.w * k, fb.h * k); }
        // Visible upgrade pips when forge/smithy upgrades are unlocked
        const Ps = G.P[u.side];
        const upCnt = Ps ? ((Ps.forge ? 1 : 0) + (Ps.upg ? Object.keys(Ps.upg).length : 0)) : 0;
        if (upCnt > 0) {
          const nP = Math.min(4, upCnt);
          for (let pi = 0; pi < nP; pi++) {
            const px = x - (nP - 1) * 4 + pi * 8, py = y - R * 1.12;
            ctx.fillStyle = "#101e16"; ctx.beginPath(); ctx.arc(px, py, 3.2, 0, 7); ctx.fill();
            ctx.fillStyle = "#f6dc90"; ctx.beginPath(); ctx.arc(px, py, 2.1, 0, 7); ctx.fill();
          }
        }
        if (u.hp < u.mhp || u === sel) hpBar(x, y + R * 0.6, 40, u.hp / u.mhp, ownerSide(u));
        return;
      }
      if ((u.type === "smithy" && Art.images.smithy) || (u.type === "larder" && Art.images.cellar)) { miniBld(u, x, y); return; }
      const big = u.type === "hero" || u.type === "troll";
      const r = big ? 26 : u.tw ? 15 : 21;
      const big2 = big || u.type === "trollking";
      const spr = isBld(u) ? Art.plaque(u.side, glyphOf(u), 27, TS) : null;
      const half = spr ? spr.width / TS / 2 : r;
      const us = isMine(u) && G.side === me() && !G.over ? uState(u) : null;
      if (us === "ready" && !G.busy) {
        stampGlow(x, y - 2, r * 2.0, r * 2.0 * KZ, [[0, "rgba(240,206,118,1)"], [1, "rgba(240,206,118,0)"]], 0.65 / 2.0, 0.24 + 0.14 * pulse);
      }
      if (!spr && us && !G.busy && (us === "ready" || us === "part")) groundRing(x, y, r, us, pulse, 0, 7);
      if (spr) ctx.drawImage(spr, x - half, y - half - 2, half * 2, half * 2);
      else if (window.OnyxFigs) {
        const ij = J ? J.idle(u, jn, us === "spent", !!ub(u.side, u.type).fly) : null; // a gentle breath; held still once the piece has acted
        const sq = u.wk !== undefined && J && J.landSquash ? J.landSquash(u.wk) : null; // 7.1: anticipation crouch, air stretch, landing squash
        const leanA = (u.lean || 0) + stTilt;
        if (ij || sq || leanA) { const fy = y - 2 + figR(u) * 0.55; ctx.save(); ctx.translate(x, fy + (ij ? ij.dy : 0)); if (leanA) ctx.rotate(leanA); ctx.scale(sq ? sq.sx : 1, (ij ? ij.sy : 1) * (sq ? sq.sy : 1)); ctx.translate(-x, -fy); }
        { const D = figDesc(u.cl || u.side, u.type, u.peace); OnyxFigs.draw(ctx, D, x, y - 2, figR(u), TS, us === "spent" ? "dim" : u.flash && now < u.flash ? "white" : u.cl ? "venom" : null, faceFlip(u, D), faceTurn(u, D)); }
        if (ij || sq || leanA) ctx.restore();
        // 7.1: subtle gleaming shimmer motes around Heroes and relic-bearers (throttled, low particle budget)
        if (J && J.gleam && u.ax === undefined && (u.type === "hero" || (u.relic && RELICS[u.relic]))) { const gk = "g" + u.id; if (!(jn - (GLEAM_AT[gk] || 0) < 420)) { GLEAM_AT[gk] = jn; J.gleam(x, y - 2, !!(u.relic && u.type !== "hero")); } }
      }
      if (us === "spent" && spr) { ctx.fillStyle = "rgba(5,8,6,0.42)"; ctx.beginPath(); ctx.arc(x, y - 2, r, 0, 7); ctx.fill(); }
      else if (spr && us === "ready" && !G.busy) {
        ctx.lineWidth = 5.5; ctx.strokeStyle = "rgba(8,16,10,0.55)"; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke();
        ctx.lineWidth = 3.5; ctx.strokeStyle = `rgba(255,232,160,${0.8 + 0.2 * pulse})`; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke();
      } else if (spr && us === "part" && !G.busy) {
        ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(8,16,10,0.4)"; ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, 7); ctx.stroke();
        ctx.lineWidth = 2.2; ctx.strokeStyle = "rgba(246,220,150,0.8)"; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      } else if (!spr && us && !G.busy && (us === "ready" || us === "part")) groundRing(x, y, r, us, pulse, 0, Math.PI); // the front of the ring passes in front of the base
      if (us && u.ax === undefined) actionPips(u, x, y - 2, r);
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
      // 7.5: Arcane Surge emerald rune ring (zero shadowBlur)
      if (u.type === "hero" && hasPerk(u, "arcane") && !isBld(u)) {
        ctx.save();
        ctx.strokeStyle = `rgba(52,211,153,${0.55 + 0.35 * pulse})`; ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.46, r * 1.46 * KZ, 0, 0, 7); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // 5.3: unmistakable Hero antique-gold halo ring + rising golden motes
      if (u.type === "hero" && !isBld(u)) {
        const ha = 0.56 + 0.32 * pulse;
        ctx.save();
        ctx.strokeStyle = `rgba(250,220,132,${ha})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.24, r * 1.24 * KZ, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = `rgba(255,248,214,${ha * 0.65})`; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.35, r * 1.35 * KZ, 0, 0, 7); ctx.stroke();
        if (!J || J.on()) {
          for (let mi = 0; mi < 4; mi++) {
            const ph = ((now / 1300 + mi * 0.25 + u.id * 0.17) % 1);
            const mx = x + Math.cos(ph * 4.2 + mi * 1.8) * r * 0.85, my = y + 2 - ph * (r * 1.85);
            ctx.fillStyle = `rgba(255,244,196,${Math.sin(ph * Math.PI) * 0.9})`;
            ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, 7); ctx.fill();
          }
        }
        ctx.restore();
      }
      // 5.3: specialized Mage elemental pip & subtle staff/base aura in chosen element's color (0% red)
      if (rv21() && u.elem && ELEM_COL[u.elem]) {
        const ec = ELEM_COL[u.elem];
        ctx.save();
        ctx.strokeStyle = ec; ctx.globalAlpha = 0.52 + 0.24 * pulse; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.12, r * 1.12 * KZ, 0, 0, 7); ctx.stroke();
        ctx.globalAlpha = 1;
        const ex = x - r * 0.8, ey = y - r * 0.8;
        ctx.fillStyle = "#0b1a12"; ctx.beginPath(); ctx.arc(ex, ey, 6.2, 0, 7); ctx.fill();
        ctx.strokeStyle = ec; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = ec; ctx.beginPath(); ctx.arc(ex, ey, 2.8, 0, 7); ctx.fill();
        ctx.restore();
      }
      // 6.3 (v23): peaceful NPC emerald-gold aura & unit-held Relic antique-gold diamond pip (0% red, no shadowBlur)
      if (rv23() && u.npc) {
        ctx.save();
        ctx.strokeStyle = `rgba(136,230,168,${0.5 + 0.3 * pulse})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.18, r * 1.18 * KZ, 0, 0, 7); ctx.stroke();
        ctx.restore();
      }
      if (rv23() && u.relic && RELICS[u.relic]) {
        const rx = x - r * 0.78, ry = (rv21() && u.elem && ELEM_COL[u.elem]) ? y - r * 0.15 : y - r * 0.78;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.fillStyle = "#0f291e"; ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, -7.2); ctx.lineTo(6.6, 0); ctx.lineTo(0, 7.2); ctx.lineTo(-6.6, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = RELICS[u.relic].col || "#f0d48e";
        ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.lineTo(3.2, 0); ctx.lineTo(0, 3.5); ctx.lineTo(-3.2, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // 5.2: XCOM 2-style Overwatch shimmering watch-ring & crisp antique-gold/emerald crosshair-eye badge
      if (u.ow) {
        ctx.save();
        const owRot = (now / 950) % 6.283;
        ctx.strokeStyle = `rgba(136,238,172,${0.62 + 0.32 * pulse})`; ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(x, y + 1, r * 1.28, r * 1.28 * KZ, 0, owRot, owRot + 6.283); ctx.stroke();
        ctx.setLineDash([]);
        const ox = x + r * 0.82, oy = y - r * 0.82;
        ctx.fillStyle = "#0d2217"; ctx.beginPath(); ctx.arc(ox, oy, 8.8, 0, 7); ctx.fill();
        ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 1.6; ctx.stroke();
        // crisp emerald-gold crosshair / eye icon (0% red)
        ctx.strokeStyle = "#88e6a8"; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(ox, oy, 4.2, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox - 6.2, oy); ctx.lineTo(ox - 2.4, oy); ctx.moveTo(ox + 2.4, oy); ctx.lineTo(ox + 6.2, oy);
        ctx.moveTo(ox, oy - 6.2); ctx.lineTo(ox, oy - 2.4); ctx.moveTo(ox, oy + 2.4); ctx.lineTo(ox, oy + 6.2); ctx.stroke();
        ctx.fillStyle = "#fff4cf"; ctx.beginPath(); ctx.arc(ox, oy, 1.4, 0, 7); ctx.fill();
        ctx.restore();
      }
      if (u.buff && u.buff.nat20) { ctx.strokeStyle = `rgba(255,244,207,${0.4 + 0.5 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 2, r + 4, 0, 7); ctx.stroke(); }
      if (u.hp < u.mhp || u === sel) hpBar(x, y + r * (T3 ? 0.66 : 1) + (T3 ? 3 : -1), big ? 40 : 32, u.hp / u.mhp, ownerSide(u));
        };
    if (T3) {
      if (!rv7() || wxNow().w !== "fog") waterShimmer(now);
      const UB = []; for (let i = 0; i < ROWS; i++) UB.push([]);
      for (const u of list) {
        const anim = u.ax !== undefined && u.ay !== undefined;
        if (!anim && !inView(u.c, u.r)) continue;
        let rr = u.r; mark(u.c, u.r);
        if (anim) { const h = pickBlock(u.ax, u.ay); if (h) { mark(h.c, h.r); rr = Math.max(rr, h.r); } }
        UB[clamp(rr, 0, ROWS - 1)].push(u);
      }
      // painter's order, row by row, over the cached scene: raised blocks, ground highlights, back props, pieces, front canopy, labels.
      // Only visible tiles near something drawn this frame are laid again; off-screen rows/cols are culled.
      const lay = (r, fn) => { for (let c = cMin; c <= cMax; c++) { const k = key(c, r); if (dirty[k] && vis[k]) fn(c, r); } };
      for (let r = rMin; r <= rMax; r++) {
        lay(r, (c) => { const b = boardImg.bodies[c + "," + r]; if (b) { const f = flatC(c, r); ctx.drawImage(b, f.x - b.ox, f.y - elevOf(c, r) - b.oy, b.w, b.h); } });
        for (const f of OV[r]) f();
        lay(r, (c) => propAt(c, r, "back", ctx));
        for (const u of UB[r]) drawUH(u);
        lay(r, (c) => propAt(c, r, "front", ctx));
        for (const f of LATE[r]) f();
      }
    } else {
      for (const f of OV.flat()) f();
      for (const u of list) drawUH(u);
      for (const f of LATE.flat()) f();
      if (fogDirty) drawFog();
      ctx.imageSmoothingEnabled = true; ctx.drawImage(fogCvs, 0, 0, WW, WH);
    }
    for (const q of PLQL) namePlaque(q[0], q[1], q[2], q[3]);
    // 6.0.2: Campaign Objective Beacons: pulsing antique-gold markers that show mission targets through the fog of war (0% red).
    if (G.mission && !G.over && mdef()) {
      const D = mdef(), B = [];
      if (D.goal === "rescue") {
        const w = G.units.find((u) => u.captive);
        if (w && w.side === "n") B.push([w.c, w.r, "WREN", true]);
        else if (w && w.side === "p") { const T = heart("p"); if (T) B.push([T.c, T.r, "RETURN", true]); }
      } else if (D.goal === "escort") { const o = G.map.find((t) => t.obj); if (o) B.push([o.c, o.r, "WAYSTONE", true]); }
      else if (D.goal === "hold") {
        const objs = G.map.filter((t) => t.obj);
        if (objs.length) { const o = objs.slice().sort((a, b) => hexDist(a, { c: (COLS - 1) / 2, r: (ROWS - 1) / 2 }) - hexDist(b, { c: (COLS - 1) / 2, r: (ROWS - 1) / 2 }))[0]; if (!vis[key(o.c, o.r)]) B.push([o.c, o.r, "BEACON", false]); }
      } else if (D.goal === "slay") { const k = G.units.find((u) => u.type === "trollking"); if (k) B.push([k.c, k.r, "TROLL KING", true]); }
      else if (D.goal === "notavern") { const s = heart("e"); if (s) B.push([s.c, s.r, "SPIRE", true]); } // 6.1.1
      if (B.length) {
        const ky = T3 ? 0.62 : 1;
        ctx.save();
        for (const [bc, br, lab, strong] of B) {
          const p = center(bc, br), base = strong ? R * 0.95 : R * 0.8;
          // expanding pulse ring + steady ring
          const ex = (now / 1400) % 1;
          ctx.lineWidth = 2.2; ctx.strokeStyle = `rgba(240,212,142,${(strong ? 0.75 : 0.5) * (1 - ex)})`;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, base + ex * R * 0.7, (base + ex * R * 0.7) * ky, 0, 0, 7); ctx.stroke();
          ctx.lineWidth = 5; ctx.strokeStyle = "rgba(6,20,14,0.7)";
          ctx.beginPath(); ctx.ellipse(p.x, p.y, base, base * ky, 0, 0, 7); ctx.stroke();
          ctx.lineWidth = strong ? 3 : 2.2; ctx.strokeStyle = `rgba(240,212,142,${(strong ? 0.75 : 0.55) + 0.25 * pulse})`;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, base, base * ky, 0, 0, 7); ctx.stroke();
          // small gold diamond (lantern) bobbing above the hex
          const dy = p.y - base * ky - 12 - 3 * pulse, ds = strong ? 8 : 6;
          ctx.fillStyle = "rgba(6,20,14,0.85)"; ctx.beginPath(); ctx.moveTo(p.x, dy - ds - 2); ctx.lineTo(p.x + ds * 0.75 + 2, dy); ctx.lineTo(p.x, dy + ds + 2); ctx.lineTo(p.x - ds * 0.75 - 2, dy); ctx.closePath(); ctx.fill();
          ctx.fillStyle = pulse > 0.5 ? "#f0d48e" : "#d9b566"; ctx.beginPath(); ctx.moveTo(p.x, dy - ds); ctx.lineTo(p.x + ds * 0.75, dy); ctx.lineTo(p.x, dy + ds); ctx.lineTo(p.x - ds * 0.75, dy); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fff4cf"; ctx.beginPath(); ctx.arc(p.x, dy, ds * 0.25, 0, 7); ctx.fill();
          // emerald-dark pill with gold border and gold text
          ctx.font = "700 11px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const tw = ctx.measureText(lab).width, pw = tw + 14, ph = 16, py = dy - ds - 6 - ph / 2, r2 = ph / 2;
          ctx.beginPath(); ctx.moveTo(p.x - pw / 2 + r2, py - r2); ctx.lineTo(p.x + pw / 2 - r2, py - r2); ctx.arc(p.x + pw / 2 - r2, py, r2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(p.x - pw / 2 + r2, py + r2); ctx.arc(p.x - pw / 2 + r2, py, r2, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
          ctx.fillStyle = "rgba(11,38,24,0.92)"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#d9b566"; ctx.stroke();
          ctx.fillStyle = "#f6dc98"; ctx.fillText(lab, p.x, py + 0.5);
        }
        ctx.restore();
      }
    }
    if (rv7()) wxDraw(now);
    if (G && G.lc && window.OnyxLCFX && OnyxLCFX.drawParticles) OnyxLCFX.drawParticles(ctx, now);
    drawMinimap(now);
    drawWeather(ctx, view.w, view.h, now);
    if (T3) hearthLight(now);
    if (window.OnyxFX43 && T3) fx43(now, d);
    // 7.0: Living board atmosphere — warm antique-gold lantern halos + drifting emerald-teal mire mist (0% red, zero shadowBlur)
    if (!G.lc && T3) {
      const vwA = view.w / cam.z, vhA = view.h / cam.z;
      const ax0 = cam.x - vwA / 2 - R * 2, ay0 = cam.y - vhA / 2 - R * 2, ax1 = cam.x + vwA / 2 + R * 2, ay1 = cam.y + vhA / 2 + R * 2;
      const lPulse = 0.5 + 0.5 * Math.sin(now * 0.0032);
      for (const u of list) {
        if (u.type !== "heart" && u.type !== "ntav") continue;
        const p = center(u.c, u.r);
        if (p.x < ax0 || p.x > ax1 || p.y < ay0 || p.y > ay1) continue;
        stampGlow(p.x, p.y - R * 0.18, R * (1.05 + 0.14 * lPulse), R * (0.72 + 0.1 * lPulse), [[0, "rgba(255,236,174,1)"], [0.55, "rgba(217,181,102,0.45)"], [1, "rgba(217,181,102,0)"]], 0.08, 0.20 + 0.10 * lPulse);
      }
      ctx.save();
      for (const t of G.map) {
        if (t.t !== "m" && t.t !== "d" && t.t !== "w" && t.t !== "r") continue;
        if (!vis[key(t.c, t.r)]) continue;
        const p = center(t.c, t.r);
        if (p.x < ax0 || p.x > ax1 || p.y < ay0 || p.y > ay1) continue;
        if (t.t === "r") {
          stampGlow(p.x, p.y - R * 0.14, R * 0.85, R * 0.58, [[0, "rgba(240,212,142,0.9)"], [1, "rgba(240,212,142,0)"]], 0.1, 0.14 + 0.08 * lPulse);
        } else {
          const ph = now * 0.00045 + t.c * 1.7 + t.r * 2.3;
          const mx = p.x + Math.sin(ph) * R * 0.34, my = p.y + Math.cos(ph * 0.7) * R * 0.12;
          ctx.fillStyle = "rgba(104,194,138,0.085)";
          ctx.beginPath(); ctx.ellipse(mx, my, R * 0.56, R * 0.20, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    for (const t of tgts) {
      const p = center(t.c, t.r), rr = t.type === "heart" ? R * 0.95 : 27, ky = T3 ? 0.62 : 1;
      ctx.strokeStyle = "rgba(6,10,8,0.6)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, rr + 3, (rr + 3) * ky, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(255,244,207,${0.6 + 0.4 * pulse})`; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -now / 40;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, rr + 3, (rr + 3) * ky, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (T3) { // a gold crosshair pip over the target's head so it reads even behind trees
        const hy = p.y - (t.type === "heart" ? R * 1.9 : figR(t) * 2.4) - 4 - 3 * pulse;
        ctx.fillStyle = "rgba(6,10,8,0.75)"; ctx.beginPath(); ctx.moveTo(p.x, hy + 9); ctx.lineTo(p.x - 8, hy - 3); ctx.lineTo(p.x + 8, hy - 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#f0d48e"; ctx.beginPath(); ctx.moveTo(p.x, hy + 6); ctx.lineTo(p.x - 5.5, hy - 1.5); ctx.lineTo(p.x + 5.5, hy - 1.5); ctx.closePath(); ctx.fill();
      }
    }
    if (sel && G.units.includes(sel) && sel.ow) {
      const rng = effRange(sel);
      for (const t of G.map) {
        const d = hexDist(sel, t);
        if (d < 1 || d > rng || !vis[key(t.c, t.r)]) continue;
        if (G.lc && typeof needsLOS === "function" && needsLOS(sel) && d > 1 && !lcLOS(sel, t)) continue;
        const p = center(t.c, t.r);
        hexOutline(p.x, p.y, R - 3, `rgba(128,224,162,${0.09 + 0.05 * pulse})`, `rgba(240,212,142,${0.32 + 0.14 * pulse})`, 1.4);
      }
    }
    if (sel && G.units.includes(sel)) { const p = center(sel.c, sel.r); hexOutline(p.x, p.y, R - 2.5, null, `rgba(240,212,142,${0.7 + 0.3 * pulse})`, 2.5); }
    if (padCur && window.OnyxPad && window.OnyxPad.active) { const p = center(padCur.c, padCur.r); hexOutline(p.x, p.y, R - 1, "rgba(255,244,207,0.10)", "rgba(0,0,0,0.7)", 6); hexOutline(p.x, p.y, R - 1, null, `rgba(255,244,207,${0.75 + 0.25 * pulse})`, 3.2); }
    for (const s of FX.shots) {
      if (s.kind && drawShot(s)) continue;
      const x = s.x0 + (s.x1 - s.x0) * s.t, y = s.y0 + (s.y1 - s.y0) * s.t - Math.sin(s.t * Math.PI) * 30;
      const c = team(s.side) === "e" ? "200,170,230" : s.side === "n" ? "220,215,200" : "240,212,142";
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    }
    if (FX.chairs.length) { FX.chairs = FX.chairs.filter((o) => jn - o.t0 < o.dur + o.dl); for (const o of FX.chairs) drawChair(o, jn); }
    // 7.9.3: Defeat fade ghosts with rising antique-gold embers or emerald-green ichor (0% red, zero shadowBlur)
    FX.ghosts = FX.ghosts.filter((g) => jn - g.t0 < g.dur);
    for (const g of FX.ghosts) {
      const t = Math.max(0, Math.min(1, (jn - g.t0) / g.dur));
      const a = (1 - t) * (1 - t);
      if (window.OnyxFigs && a > 0.02) {
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        const scG = 1 - t * 0.14;
        ctx.translate(g.x, g.y + t * 7);
        ctx.scale(scG, scG);
        OnyxFigs.draw(ctx, g.D, 0, 0, g.r, TS, t < 0.25 ? "white" : null, g.flip, g.turn);
        ctx.restore();
      }
      ctx.save();
      for (const p of g.pts) {
        const pt = Math.max(0, Math.min(1, (t - p.ph * 0.35) / (1 - p.ph * 0.35)));
        if (pt <= 0 || pt >= 1) continue;
        const px = g.x + p.vx * pt, py = g.y - 8 + p.vy * pt + (g.ichor ? pt * pt * 18 : 0);
        ctx.globalAlpha = (1 - pt) * 0.92;
        ctx.fillStyle = g.ichor ? (p.sz > 2.6 ? "#8ef0a8" : "#38b86a") : (p.sz > 2.6 ? "#fff4cc" : "#e8c05c");
        ctx.beginPath(); ctx.arc(px, py, p.sz * (1 - pt * 0.55), 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    // 7.9.3: Board melee crescent slash arcs (0% red, zero shadowBlur)
    FX.slashes = FX.slashes.filter((s) => jn - s.t0 < s.dur);
    for (const s of FX.slashes) {
      const t = Math.max(0, Math.min(1, (jn - s.t0) / s.dur));
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.ang);
      ctx.globalAlpha = (1 - t) * 0.95;
      ctx.strokeStyle = s.col || "#f6dc90";
      ctx.lineWidth = 4.2 * (1 - t * 0.65);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-4, 0, 18 + t * 10, -1.05 * s.dir, 1.05 * s.dir, s.dir < 0);
      ctx.stroke();
      ctx.strokeStyle = "#fff8dc";
      ctx.lineWidth = 1.6 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(-2, 0, 16 + t * 9, -0.82 * s.dir, 0.82 * s.dir, s.dir < 0);
      ctx.stroke();
      ctx.restore();
    }
    FX.rings = FX.rings.filter((o) => jn - o.t0 < o.dur);
    for (const o of FX.rings) { const t = Math.max(0, (jn - o.t0) / o.dur); ctx.strokeStyle = o.col; ctx.globalAlpha = 1 - t; ctx.lineWidth = 3 * (1 - t) + 0.5; ctx.beginPath(); ctx.arc(o.x, o.y, 10 + t * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (SLASH_FX.length) {
      const nowS = performance.now();
      for (let i = SLASH_FX.length - 1; i >= 0; i--) {
        const sf = SLASH_FX[i], t = (nowS - sf.t0) / sf.dur;
        if (t >= 1) { SLASH_FX.splice(i, 1); continue; }
        const a = 1 - t;
        ctx.save();
        ctx.translate(sf.x, sf.y);
        ctx.rotate(sf.ang);
        ctx.strokeStyle = "rgba(255,244,200," + a.toFixed(2) + ")";
        ctx.lineWidth = (sf.crit ? 4.2 : 2.8) * a + 0.6;
        ctx.lineCap = "round";
        const rad = (sf.crit ? 26 : 19) + t * 10;
        ctx.beginPath(); ctx.arc(0, 0, rad, -1.15 + t * 0.5, 1.15 - t * 0.25); ctx.stroke();
        ctx.strokeStyle = "rgba(217,181,102," + (a * 0.85).toFixed(2) + ")";
        ctx.lineWidth = (sf.crit ? 2.4 : 1.6) * a;
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.82, -0.95 + t * 0.4, 0.95 - t * 0.2); ctx.stroke();
        ctx.restore();
        for (const sp of sf.sparks) {
          const sx = sf.x + Math.cos(sp.a) * sp.v * t, sy = sf.y + Math.sin(sp.a) * sp.v * t - Math.sin(t * Math.PI) * 6;
          ctx.fillStyle = "rgba(255,240,190," + a.toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(sx, sy, sp.sz * a, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    if (J) J.draw(ctx, jn);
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
    // small drag threshold so a click or tap still selects, moves and attacks (a finger wobbles more than a mouse)
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, th: e.pointerType === "mouse" ? 7 : 10 };
    if (ptrs.size === 2) { camAnim = null; camZT = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z: cam.z, mid: toWorld((a.x + b.x) / 2, (a.y + b.y) / 2) }; if (drag) drag.moved = true; }
  });
  cvs.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      cam.z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, zMin(), zMax());
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.x = pinch.mid.x - (mx - view.w / 2) / cam.z; cam.y = pinch.mid.y - (my - view.h / 2) / cam.z; clampCam();
    } else if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > drag.th) drag.moved = true;
      if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; camAnim = null; camZT = null; clampCam(); }
    }
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2 && pinch) {
      pinch = null;
      // lifting one finger of a pinch: carry on panning from where the other finger is, without a jump
      const rest = [...ptrs.values()][0];
      if (rest && drag) Object.assign(drag, { x: rest.x, y: rest.y, cx: cam.x, cy: cam.y, moved: true });
    }
    if (ptrs.size === 0) { if (drag && !drag.moved) tap(e.clientX, e.clientY); drag = null; }
  };
  cvs.addEventListener("pointerup", up);
  cvs.addEventListener("pointercancel", (e) => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
  cvs.addEventListener("wheel", (e) => {
    e.preventDefault();
    // zoom toward the cursor; a mouse notch eases in, a trackpad (many tiny deltas, or ctrl+pinch) follows the fingers
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 4 : 1);
    const notch = Math.abs(dy) >= 50 && !e.ctrlKey;
    zoomAt((notch ? camZT || cam.z : cam.z) * Math.exp(-clamp(dy, -300, 300) * 0.0015), e.clientX, e.clientY, notch ? 140 : 0);
  }, { passive: false });
  // arrow keys / WASD pan the table while held
  const panKeys = new Set(); let panT = 0;
  const PANK = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
  function keyPan(now) {
    if (!panKeys.size) { panT = 0; return; }
    const dt = panT ? Math.min(50, now - panT) : 16; panT = now;
    let dx = 0, dy = 0; for (const k of panKeys) { const v = PANK[k]; if (v) { dx += v[0]; dy += v[1]; } }
    if (dx || dy) panBy(dx * dt * 0.9, dy * dt * 0.9);
  }
  window.addEventListener("keyup", (e) => { panKeys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  window.addEventListener("blur", () => panKeys.clear());

  function selectUnit(u) {
    if (cpv) hidePreview();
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
  let cpv = null;
  function hidePreview() { cpv = null; const el = $("#cpv"); if (el && !el.hidden) el.hidden = true; }
  const pct = (n) => `${Math.max(0, Math.min(100, n))}%`;
  const span = (d) => (d[0] === d[1] ? `${d[0]}` : `${d[0]}–${d[1]}`);
  function showPreview(a, d) {
    const el = $("#cpv"); if (!el) return;
    cpv = { a, d };
    const p = combatPreview(a, d);
    cpv.p = p;
    const ctr = !rv12() ? "" : p.ctr ? `<div class="cp-side cp-them"><span class="cp-lbl">Counter</span><b class="cp-hit">${pct(p.ctr.hit)}</b><span class="cp-dmg">${span(p.ctr.dmg)} dmg</span>${p.ctr.parry ? `<span class="cp-tag">you may parry</span>` : ""}</div>` : `<div class="cp-side cp-them cp-none"><span class="cp-lbl">Counter</span><b class="cp-hit">None</b><span class="cp-dmg">${G.units.includes(d) && !isBld(d) ? "out of its reach" : "can't strike back"}</span></div>`;
    el.innerHTML = `<div class="cp-head"><span class="cp-a">${uname(a)}</span><em>vs</em><span class="cp-d">${uname(d)}</span><span class="cp-hp">${Math.max(0, d.hp)}/${d.mhp} HP</span></div>
      <div class="cp-row"><div class="cp-side cp-you"><span class="cp-lbl">Hit</span><b class="cp-hit">${pct(p.hit)}</b><span class="cp-dmg">${span(p.dmg)} dmg</span>${p.parry ? `<span class="cp-tag">may be parried</span>` : ""}</div>${ctr}</div>
      <div class="cp-btns"><button type="button" class="btn" data-cp="cancel">Cancel</button><button type="button" class="btn gold" data-cp="go">Attack</button></div>`;
    const pt = center(d.c, d.r), sc = toScreen(pt.x, pt.y);
    el.classList.toggle("cp-low", sc.y < (window.innerHeight || 800) * 0.5);
    el.hidden = false;
    window.__onyxPreview = { hit: p.hit, dmg: p.dmg.slice(), ctr: p.ctr ? { hit: p.ctr.hit, dmg: p.ctr.dmg.slice() } : null, parry: p.parry, a: uname(a), d: uname(d) };
  }
  async function confirmAttack(u, o) {
    hidePreview();
    lockUndo("An attack was rolled since then, so the moves before it are locked in.");
    await run(() => playerAttack(u, o)); afterAct(u);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cp]"); if (!b || !cpv) return;
    e.preventDefault(); e.stopPropagation();
    const { a, d } = cpv;
    if (b.dataset.cp === "cancel") { hidePreview(); Snd.play("click"); return; }
    if (G && !G.busy && G.side === me() && G.units.includes(a) && G.units.includes(d) && !a.acted && targetsFrom(a).includes(d)) confirmAttack(a, d); else hidePreview();
  }, true);
  // ---------------- 7.3: tap-to-choose deployment hex ----------------
  const spawnAnchor = (sm) => sm.kind === "btrain" ? sm.at : sm.kind === "merc" ? G.map.find((x) => key(x.c, x.r) === sm.k) : sm.kind === "hire" ? sm.inn : heart(me());
  function spawnLabel(type, side) { const b = UT[type]; return b ? nameFor(ub(side, type) || b, side) : type; }
  function deploySpots(kind, type, at, k, inn) {
    if (kind === "merc") { const t = G.map.find((x) => key(x.c, x.r) === k); return t ? mercSpots(t) : []; }
    if (kind === "hire") return inn ? nearSpots(inn, 2, 1) : [];
    return spawnSpots(me(), kind === "btrain" ? at : null, type);
  }
  function finishDeploy(u, sm) {
    spawnMode = null;
    if (u && G.units.includes(u)) { sel = u; tileInfo = null; reachInfo = null; focus(u.c, u.r); }
    updateUI();
    if (isNetRoom()) netSave();
  }
  function placeSpawn(sm, spot) {
    const side = me();
    let u = null;
    if (sm.kind === "train") { lockUndo("You trained a troop since then, so earlier moves are locked in."); u = train(side, sm.type, null, sm.elem, spot); }
    else if (sm.kind === "btrain") { const b = byId(sm.atId); if (b) { lockUndo("You trained a troop since then, so earlier moves are locked in."); u = train(side, sm.type, b, sm.elem, spot); } }
    else if (sm.kind === "momba") { lockUndo("You called Black Momba back since then."); u = mombaRespawn(side, spot); }
    else if (sm.kind === "merc") { lockUndo("You hired a tavern mercenary since then."); u = hireMerc(side, sm.type, sm.k, null, spot); }
    else if (sm.kind === "hire") { const inn = byId(sm.innId); if (inn) { lockUndo("You hired a sellsword since then, so earlier moves are locked in."); u = hire(side, inn, sm.type, null, spot); } }
    else if (sm.kind === "hero") {
      const hr = sm.hero;
      if (hr && G.units.includes(hr) && spot && (spot.c === hr.c && spot.r === hr.r || !unitAt(spot.c, spot.r))) { hr.c = spot.c; hr.r = spot.r; ring(spot.c, spot.r, "#f0d48e"); computeVis(); }
      u = hr;
    }
    finishDeploy(u, sm);
    return u;
  }
  // Human pressed a recruit / respawn / hire button. Nothing is spent until a hex is chosen.
  function beginSpawn(kind, type, opt) {
    opt = opt || {};
    spawnMode = null; mode = null; heroBackPend = null;
    const side = me();
    const spots = deploySpots(kind, type, opt.at, opt.k, opt.inn);
    const label = kind === "momba" ? "Warrior Black Momba" : spawnLabel(type, side);
    const sm = { kind, type, at: opt.at || null, atId: opt.at ? opt.at.id : undefined, elem: opt.elem, k: opt.k, inn: opt.inn || null, innId: opt.inn ? opt.inn.id : undefined, spots, label };
    if (!spots.length) { log("No open hex within 2 of the " + (kind === "btrain" ? "Barracks" : kind === "hire" ? "inn" : "Tavern") + " to deploy <b>" + label + "</b>.", "warn"); updateUI(); return null; }
    if (spots.length === 1) return placeSpawn(sm, spots[0]);
    sel = null; reachInfo = null; tileInfo = null;
    spawnMode = sm;
    const a = spawnAnchor(sm); if (a) focus(a.c, a.r);
    Snd.play("select");
    updateUI();
    return null;
  }
  function offerHeroSpot() {
    const hr = heroBackPend; heroBackPend = null;
    if (!hr || !G || G.over || !G.units.includes(hr) || hr.side !== me() || isBot(me()) || autoplayP) return;
    const spots = spawnSpots(me()).filter((t) => !(t.c === hr.c && t.r === hr.r));
    const here = tileAt(hr.c, hr.r); if (here) spots.unshift(here);
    if (spots.length < 2) return;
    mode = null; sel = null; reachInfo = null; tileInfo = null;
    spawnMode = { kind: "hero", type: "hero", hero: hr, spots, label: heroName(me()) };
    focus(hr.c, hr.r);
    updateUI();
  }
  function spawnTap(h) {
    const sm = spawnMode;
    if (!sm || !G || G.side !== me()) { spawnMode = null; return; }
    const spot = h && sm.spots.find((t) => t.c === h.c && t.r === h.r && (sm.kind === "hero" && sm.hero && t.c === sm.hero.c && t.r === sm.hero.r || !unitAt(t.c, t.r)));
    if (spot) { placeSpawn(sm, spot); return; }
    spawnMode = null; Snd.play("click"); updateUI(); // tapped elsewhere: cancel, nothing spent
  }

  async function tap(sx, sy, hx) {
    const pv = cpv; if (cpv) hidePreview();
    if (!G || G.over || G.side !== me()) {
      spawnMode = null;
      if (G && !G.over && !G.busy) {
        const w = toWorld(sx, sy), h = hx || pick(w.x, w.y);
        if (!h) { selectUnit(null); return; }
        const o = unitAt(h.c, h.r);
        if (o && unitSeen(o)) selectUnit(o === sel ? null : o);
        else { sel = null; tileInfo = tileAt(h.c, h.r); reachInfo = null; updateUI(); }
      }
      return;
    }
    if (G.busy) return;
    const w = toWorld(sx, sy), h = hx || pick(w.x, w.y);
    if (spawnMode) { spawnTap(h); return; }
    if (!h) { selectUnit(null); return; }
    const t = tileAt(h.c, h.r);
    let o = unitAt(h.c, h.r);
    if (o && o.tw && !isFriend(o)) o = byId(o.tw) || o;
    const oSeen = o && unitSeen(o);
    if (sel && isMine(sel) && mode && mode.kind === "fbuild") {
      if (fbSpots(sel, mode.type).some((s) => s.c === h.c && s.r === h.r)) { const u = sel; lockUndo("You built since then, so earlier moves are locked in."); fbuild(u, mode.type, t); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (mode && mode.kind === "build") {
      if (buildSpots().some((s) => s.c === h.c && s.r === h.r)) { lockUndo("You built since then, so earlier moves are locked in."); build(mode.type, t); mode = null; panelTab = "build"; sel = heart(me()); updateUI(); if (isNetRoom()) netSave(); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && mode && mode.kind === "uab") {
      const u = sel, id = mode.ab;
      if (o && oSeen && !isFriend(o) && uabTargets(u, id).includes(o)) { mode = null; lockUndo("A move was used since then, so earlier moves are locked in."); await run(() => useUAbility(u, id, o)); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && mode && mode.kind === "hab" && !habFoes(sel, mode.ab)) {
      const id = mode.ab, A = abilDef(sel, id), u = sel;
      if (A.mode === "hex" && habSpots(u, A).some((s) => s.c === h.c && s.r === h.r)) { mode = null; lockUndo("A move was used since then, so earlier moves are locked in."); await run(() => useAbility(u, id, t)); afterAct(u); return; }
      if (A.mode === "ally" && o && habTargets(u, id).includes(o)) { mode = null; lockUndo("A move was used since then, so earlier moves are locked in."); await run(() => useAbility(u, id, o)); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && mode && mode.kind === "hab") {
      const id = mode.ab;
      if (o && oSeen && !isFriend(o) && habTargets(sel, id).includes(o)) { const u = sel; mode = null; lockUndo("An attack was rolled since then, so the moves before it are locked in."); await run(() => useAbility(u, id, o)); afterAct(u); return; }
      mode = null; updateUI(); return;
    }
    if (sel && isMine(sel) && !isBld(sel) && G.units.includes(sel)) {
      if (o && oSeen && !isFriend(o) && !sel.acted && targetsFrom(sel).includes(o)) {
        if (!(pv && pv.a === sel && pv.d === o)) { Snd.play("select"); showPreview(sel, o); return; }
        await confirmAttack(sel, o); return;
      }
      if ((!o || (o.type === "watch" && !o.g)) && reachInfo && reachInfo.res.has(key(h.c, h.r))) { const u = sel; const info = reachInfo; reachInfo = null; const pre = undoPre(u); await run(() => moveUnit(u, h.c, h.r, info)); undoPost(pre); afterAct(u); return; }
    }
    if (o && oSeen) { if (o === sel) { selectUnit(null); return; } selectUnit(o); return; }
    sel = null; reachInfo = null; mode = null; tileInfo = t; Snd.play("click"); updateUI();
  }
  // ---------------- game controller (js/pad.js) ----------------
  let padCur = null;
  function padHome() { const u = (sel && G.units.includes(sel) && sel) || (G.P[me()] && G.P[me()].hero && G.units.includes(G.P[me()].hero) && G.P[me()].hero) || heart(me()) || G.units.find((x) => x.side === me()); return u ? { c: u.c, r: u.r } : { c: COLS >> 1, r: ROWS >> 1 }; }
  function padTo(c, r) { padCur = { c: Math.max(0, Math.min(COLS - 1, c)), r: Math.max(0, Math.min(ROWS - 1, r)) }; focus(padCur.c, padCur.r); const t = tileAt(padCur.c, padCur.r), o = unitAt(padCur.c, padCur.r); padHint(t, o); }
  function padHint(t, o) { const tip = $("#tip"); if (!tip || !t) return; if (!G.explored[key(t.c, t.r)]) { tip.classList.remove("show"); return; } }
  const padMyUnits = () => G.units.filter((u) => u.side === me() && !isBld(u)).sort((a, b) => a.r - b.r || a.c - b.c);
  window.OnyxGame = {
    inGame: () => !!(G && document.body.classList.contains("in-game") && !document.querySelector(".screen.open")),
    cursorMove(dx, dy) {
      if (!padCur) padCur = padHome();
      let c = padCur.c + dx, r = padCur.r + dy;
      if (dy && !dx) { /* odd rows sit half a hex to the right: keep the cursor drifting straight down */ if (dy > 0 ? (padCur.r & 1) : !(padCur.r & 1)) c += 0; }
      padTo(c, r);
    },
    async cursorTap() { if (!padCur) { padCur = padHome(); padTo(padCur.c, padCur.r); return; } const p = center(padCur.c, padCur.r), sc = toScreen(p.x, p.y); await tap(sc.x, sc.y); if (sel && G.units.includes(sel)) padCur = { c: sel.c, r: sel.r }; },
    cancelOrUndo() { if (spawnMode) { spawnMode = null; updateUI(); return; } if (mode) { mode = null; updateUI(); return; } if (sel) { selectUnit(null); return; } if (!undoMove() && typeof undoTip === "function") undoTip(); },
    nextReady() { if (!G || G.busy) return; nextUnit(); if (sel) padCur = { c: sel.c, r: sel.r }; },
    endTurn() { if (G && !G.busy && G.side === me()) askEndTurn(); },
    cycle(d) { if (!G || G.busy) return; const L = padMyUnits(); if (!L.length) return; const i = sel ? L.indexOf(sel) : -1, u = L[((i + d) % L.length + L.length) % L.length]; selectUnit(u); padCur = { c: u.c, r: u.r }; const p = center(u.c, u.r); camTween(p.x, p.y); },
    menu() { const b = document.querySelector('#hud [data-go="menu"]'); if (b) b.click(); },
    padChanged(on) { if (on && G && !padCur) padCur = padHome(); },
    zoom(d) { if (G) zoomBy(d > 0 ? 1.25 : 0.8); },
    fit() { fitToggle(); },
    pan(dx, dy) { if (G) panBy(dx, dy); },
    get cursor() { return padCur; },
  };
  function afterAct(u) {
    if (!G || G.over) return;
    if (G.units.includes(u)) { sel = u; reachInfo = !u.moved ? reach(u) : null; } else { sel = null; reachInfo = null; }
    mode = null; updateUI();
    if (sel) keepVisible(sel);
    if (isNetRoom() && G.side === me()) netSave();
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
    if (G && G.lc) { const L0 = lcImgURL(side, type); if (L0) return '<img class="tok fig" src="' + L0 + '" alt="">'; }
    const k = side + type + (facOf(side) || "") + (type === "hero" ? clsOf(side) || "" : "") + (window.OnyxFigs ? "~" + OnyxFigs.rev : "");
    if (!tokenURL[k]) {
      if (MINI_IMG[type]) { tokenURL[k] = MINI_IMG[type]; tokenURL["f" + k] = 1; }
      else if (type === "heart" && team(side) === "e") { const c = Art.spire(54, 2); tokenURL[k] = c.toDataURL(); }
      else if ((type === "barracks" || type === "cturret") && window.OnyxFigs) { const c = OnyxFigs.sprite({ ...figDesc(side, type), noBase: true }, 21, 2); tokenURL[k] = c.toDataURL(); tokenURL["f" + k] = 1; }
      else if ((!UT[type].bld || (UT[type].tt && window.OnyxFigs && OnyxFigs.has(type, facOf(side)))) && window.OnyxFigs) { const c = OnyxFigs.sprite(figDesc(side, type, side === "m"), 21, 2); tokenURL[k] = c.toDataURL(); tokenURL["f" + k] = 1; }
      else { const gn = UT[type].glyph ? glyphOf({ side, type }) : "hall"; const c = UT[type].bld ? Art.plaque(side, gn, 27, 2) : Art.token(side, gn, 21, 2, { fac: UT[type].camp ? null : facOf(side) }); tokenURL[k] = c.toDataURL(); }
    }
    return `<img class="tok${tokenURL["f" + k] ? " fig" : ""}" src="${tokenURL[k]}" alt="">`;
  }
  function costTxt(c) { return `${icon("gold")}${c[0]}${c[1] ? ` ${icon("prov")}${c[1]}` : ""}`; }
  function updateUI() {
    if (!G) return;
    const P = G.P[me()];
    $("#r-gold").textContent = P.gold; $("#r-prov").textContent = P.prov; lcHud(P);
    $("#r-sup").textContent = `${supplyUsed(me())}/${supplyCap(me())}`;
    $("#r-turn").textContent = G.turn;
    wxHud();
    const bh = $("#boonhud");
    if (bh) { const bk = rv12() && P.boon; bh.hidden = !bk; if (bk) { bh.innerHTML = `<i class="bh-ic" aria-hidden="true"></i><span>Troll's Boon · ${BOON[bk].name}</span>`; bh.title = BOON[bk].desc; } }
    if (cpv && (!G.units.includes(cpv.a) || !G.units.includes(cpv.d) || sel !== cpv.a || G.busy)) hidePreview();
    const my = G.side === me() && !G.busy && !G.over;
    $("#btn-end").disabled = !my; $("#btn-next").disabled = !my;
    document.body.classList.toggle("their-turn", !my);
    const ready = my || (G.side === me() && !G.over) ? readyUnits().length : 0;
    $("#btn-end").classList.toggle("nudge", my && ready === 0);
    const ubn = $("#btn-undo");
    if (ubn) {
      const ok = canUndo(), top = ok ? byId(undoStack[undoStack.length - 1].uid) : null;
      ubn.classList.toggle("dis", !ok); ubn.setAttribute("aria-disabled", ok ? "false" : "true");
      ubn.title = ok ? `Take back ${top ? uname(top) + "'s" : "the last"} move (Ctrl+Z or U)` : G.over ? "The game is over." : G.side !== me() ? "Wait for your turn." : G.busy ? "Wait for the dice." : undoWhy || UNDO0;
      $("#undo-n").textContent = ok ? undoStack.length : "";
    }
    $("#ready-n").textContent = ready;
    const rb = $("#btn-ready");
    if (rb) {
      const mineTurn = G.side === me() && !G.over;
      $("#ready-hud").textContent = mineTurn ? ready : "–";
      rb.disabled = !my || !ready;
      rb.classList.toggle("has", mineTurn && ready > 0);
      rb.setAttribute("aria-label", mineTurn ? `${ready} unit${ready === 1 ? "" : "s"} with actions left. Tap to jump to the next one.` : "Not your turn");
    }
    const cp = $("#custom-pill");
    if (cp) {
      cp.hidden = !(G.custom && !G.over);
      if (G.custom) cp.textContent = customObjectivePill(G.custom);
    }
    const sb = $("#skscore");
    if (sb) {
      sb.hidden = !sk() || G.over;
      if (sk()) {
        const t = team(me()), o = t === "p" ? "e" : "p", cap = G.cap || SK.cap;
        $("#sk-turn").textContent = `Turn ${Math.min(G.turn, cap)}/${cap}`;
        const a = skScore(t);
        const b = G.ffa ? Math.max(...order().filter((sd) => sd !== me() && !isOut(sd)).map((sd) => skScore(sd)), 0) : skScore(o);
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
    const aliveN = G.ffa ? G.order.filter((sd) => !isOut(sd)).length : 0;
    const sCls = G.side === "q" ? " sq" : G.side === "e" ? " se" : G.side === "f" ? " sf" : "";
    el.innerHTML = G.order.map((sd, i) => {
      const ai = net4 && net4.sides ? net4.sides.indexOf(sd) : -1;
      const cls = ["pip", "s-" + sd, G.side === sd ? "on" : "", sd === me() ? "me" : "", isOut(sd) ? "out" : "", isBot(sd) ? "bot" : "", ai >= 0 && away[ai] ? "away" : ""].join(" ");
      return `<span class="${cls}" title="${folk(sd)} — ${heroName(sd)}${sd === me() ? " (you)" : isBot(sd) ? " (AI)" : ""}${isOut(sd) ? " (fallen)" : ""}${ai >= 0 && away[ai] ? " (away)" : ""}">${i + 1}</span>`;
    }).join("") + (G.ffa ? `<span class="ffa-left" title="Surviving realms in Free-For-All">${aliveN}/4 left</span>` : "") + `<span class="seat-now${sCls}">${G.side === me() ? "Your turn" : (G.ffa ? folk(G.side) : heroName(G.side)).replace(/^The /, "")}</span>`;
  }
  function maLine(u) {
    const mv = !u.moved && !(u.stun > 0), ac = !u.acted, k = actKind(u);
    const an = k === "sack" ? "Work" : "Action";
    return `<p class="ma" aria-label="Move ${mv ? "available" : "used"}, ${an} ${ac ? "available" : "used"}"><span class="${mv ? "on" : "off"}">${icon("boot")}Move ${mv ? "✓" : "used"}</span><span class="${ac ? "on" : "off"}">${icon("act-" + k)}${an} ${ac ? "✓" : "used"}</span></p>`;
  }
  function traitLine(u) {
    const t = [];
    if (isBld(u) || isCamp(u)) return "";
    if (reachU(u)) t.push("<b>Reach 2:</b> a melee strike from 2 hexes; foot soldiers can't hit back from there. +3 damage against cavalry.");
    if (canParryT(u)) t.push("<b>Parry:</b> 1 in 5 melee hits on it are halved.");
    const B = ub(u.side, u.type);
    if (B.atk && B.dmg && !NOCTR[u.type] && !u.peace) t.push(`<b>Counter:</b> strikes back once per enemy turn at -2 if the attacker is within ${effRange(u)}.`);
    const bk = boonOf(u); if (bk) t.push(`<b>Troll's Boon · ${BOON[bk].name}:</b> ${BOON[bk].desc}`);
    { const P16 = u.side !== "n" && G.P[u.side]; if (P16 && P16.bb && P16.bb.length) t.push('<b>Ben\'s Blessing:</b> ' + P16.bb.map((k) => BOON[k].name).join(", ") + '.'); }
    { const dl = dtLine(u); if (dl) t.push(dl); }
    return t.length ? `<p class="sub traits">${t.join(" ")}</p>` : "";
  }
  function statChips(u) {
    const s = st(u), chips = [`<span>${icon("heart")}${Math.max(0, u.hp)}/${u.mhp}</span>`, `<span title="Armor Class">AC ${s.ac}</span>`];
    if (s.dmg) chips.push(`<span title="Attack bonus">ATK +${s.atk}</span>`, `<span title="Damage">DMG ${fmtDmg(s.dmg)}</span>`, `<span title="Range">RNG ${effRange(u)}</span>`);
    else if (UT[u.type].tt && s.rng) chips.push(`<span title="Range">RNG ${s.rng}</span>`);
    if (s.mv) chips.push(`<span title="Move">MOVE ${s.mv}</span>`);
    return `<div class="chips">${chips.join("")}</div>`;
  }
  // when a figure art sheet arrives, refresh the panel tokens once (the board redraws on its own)
  let figsRefresh = 0;
  // 7.5.1 (u75): coalesce terrain-image arrivals. Tile, prop and atlas images can land in separate 80ms batches,
  // and each batch used to repaint the whole cached board (costly on a Grand Realm 19x23 Daily table on phones).
  let terrainRebuildT = 0;
  window.addEventListener("onyx-terrain", () => {
    if (terrainRebuildT) return;
    terrainRebuildT = setTimeout(() => { terrainRebuildT = 0; if (G && T3 && boardImg) { boardKey = ""; fogDirty = true; scene3d = null; } }, 220);
  });
  window.addEventListener("onyx-figs", () => { if (figsRefresh) return; figsRefresh = requestAnimationFrame(() => { figsRefresh = 0; try { if (G) renderPanel(); } catch (e) { /* panel not ready */ } }); });
  let bgPrimed = false;
  function renderPanel() {
    // 5.4.1: battle scene backdrops load on demand per fight instead of eagerly downloading all 9 (~710KB) on startup
    const el = $("#panel");
    if (G.over) { el.innerHTML = ""; return; }
    const u = sel && G.units.includes(sel) ? sel : null;
    let h = "";
    const waiting = G.side !== me() || (G.busy && !u);
    const awayNow = isTeams() && net4 && net4.sides && (net4.away || [])[net4.sides.indexOf(G.side)];
    const waitTitle = isTeams()
      ? (G.replaying || (G.busy && G.side !== me()) ? `${heroName(G.side)} moves` : (G.busy ? "Rolling…" : `Waiting for ${heroName(G.side)}…`))
      : G.replaying || (G.busy && G.side !== me())
      ? (isOnline() ? `${armyName(them())} moves` : `${folk("e")} moves`)
      : (G.busy ? "Rolling…" : (isOnline() ? "Waiting for your opponent…" : `${folk("e")} moves`));
    const waitSub = isBot(G.side) ? (G.busy || G.replaying ? "The computer is taking the table." : "Waiting for the computer…") : awayNow ? "They look away from the table. They can rejoin by reopening the link." : G.busy || G.replaying ? "Watch the table." : (isTeams() ? (sideFriend(G.side) ? "Your ally is planning. You're up after the rivals." : "You'll move in turn.") : "You'll move when they end their turn.");
    if (spawnMode && G.side === me()) {
      const sm = spawnMode, where = sm.kind === "btrain" ? "Barracks" : sm.kind === "hire" ? "inn" : "Tavern";
      h = sm.kind === "hero"
        ? `<div class="p-head"><div><h3>${sm.label} is back on their feet</h3><p class="sub spawn-prompt">Tap a highlighted hex within 2 of the Tavern to place <b>${sm.label}</b>, or keep where they stand.</p></div></div><div class="acts"><button data-act="spawn-cancel">Keep this spot</button></div>`
        : `<div class="p-head"><div><h3>Deploy ${sm.label}</h3><p class="sub spawn-prompt">Tap a highlighted hex to deploy <b>${sm.label}</b>. Open hexes up to 2 away from the ${where} glow. Nothing is spent until you pick.</p></div></div><div class="acts"><button data-act="spawn-cancel">Cancel</button></div>`;
    } else if (mode && mode.kind === "build") {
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
          : `<div class="p-head"><div><h3>Your move</h3><p class="sub">Tap a piece to command it. Tap your heart to train troops and build.</p>${facOf(me()) ? `<p class="sub fac-line"><b>${folk(me())}</b>${clanOf(me()) ? ` (${FAC[facOf(me())].name})` : ""} · ${FAC[facOf(me())].perk}: ${ftxt(facOf(me()), "perkDesc")}${clsOf(me()) ? ` Hero: <b>${HCL[clsOf(me())].name}</b> (${heroTitle(me())}).` : ""}</p>` : ""}</div></div>`;
      }
    } else if (u.type === "heart" && canUseHeart(u)) {
      h = tavernPanel(u);
    } else if (u.type === "barracks" && isMine(u) && rv12()) {
      h = barracksPanel(u);
    } else if (isCamp(u)) {
      h = campPanel(u);
    } else if (rv23() && u.npc) {
      h = npcPanel(u);
    } else {
      const mine = isMine(u);
      const lvl = u.type === "hero" ? `${clsOf(u.side) ? ` · ${heroTitle(u.side)}` : ""} · Level ${u.lv}${u.lv < 5 ? ` <span class="xp">${u.xp}/${LEVELS[u.lv]} XP</span>` : ""}` : lvOn(u) ? ` · Level ${ulv(u)}${ulv(u) < 4 ? ` <span class="xp">${u.xp || 0}/${ULV[ulv(u)]} XP</span>` : ` <span class="xp">Max</span>`}` : "";
      const who = mine ? "" : u.peace ? (u.captive ? "Caged · " : u.nac ? "Wanderer · " : "Neutral guard · ") : isTeams() ? (u.side === "n" ? "Wild beast · " : isFriend(u) ? "Ally · " : (team(u.side) === "e" ? "Team Pale · " : "Team Emerald · ")) : facOf(u.side) ? `${folk(u.side).replace(/^The /, "")} · ` : u.side === "e" ? (isOnline() ? "Pale Gourmand · " : "Hollow Court · ") : u.side === "p" ? "Emerald Warden · " : "Wild beast · ";
      let status = "";
      if (mine && !isBld(u)) status = u.stun > 0 ? "Stunned" : u.moved && u.acted ? "Done this turn" : u.moved ? "Moved · can still act" : u.acted ? "Acted · can still move" : "Ready";
      if (u.stun > 0 && !mine) status = "Stunned";
      else if (!mine && !isBld(u) && !u.peace && u.side !== "n") status = G.side === u.side ? (u.moved && u.acted ? "Done this turn" : u.moved || u.acted ? "Part-way through its turn" : "Can still act this turn") : "Acts on its own turn";
      const isWrenUnit = !!(u.captive || /wren/i.test(uname(u)));
      const pKey = !G.lc && isWrenUnit ? "wren" : (!G.lc && u.type === "hero" ? (facOf(u.side) || "humans") : "");
      const img = pKey
        ? '<img class="ot-portrait ot-portrait-md" src="img/portraits/' + pKey + '.webp?v=u93" alt="' + uname(u) + '" loading="lazy" onerror="this.style.display=\'none\'">'
        : (u.type === "heart" ? "" : tokenImg(u.side, u.type));
      const eqTitle = u.type === "hero" && mine && window.OnyxHall && OnyxHall.equippedTitle ? OnyxHall.equippedTitle() : "";
      h = `<div class="p-head">${img}<div><h3>${uname(u)}</h3>${eqTitle ? `<p class="sub hero-eq-title">⚜ ${eqTitle}</p>` : ""}<p class="sub role-line">${roleTxt(u)}${ownerPillHTML(u)}</p><p class="sub">${who}${status}${lvl}</p></div></div>${mine && !isBld(u) ? maLine(u) : ""}${statChips(u)}${tileLine(tileAt(u.c, u.r), { standing: true })}`;
      if (rv23() && u.relic && RELICS[u.relic]) { const RL = RELICS[u.relic]; h += `<p class="relic-line"><b>◆ ${RL.name}</b> (${RL.kind}) <i>${RL.desc}</i></p>`; }
      if (u.type === "hero" && Array.isArray(u.perks) && u.perks.length) { h += `<div class="hero-perks">${u.perks.map((id) => HERO_PERKS[id] ? `<span class="hp-pill" title="${HERO_PERKS[id].desc}">${HERO_PERKS[id].icon} ${HERO_PERKS[id].name}</span>` : "").join("")}</div>`; }
      if (u.sageAc > 0) h += `<p class="sub"><b>Sage's Blessing</b>: +2 Armor (${u.sageAc} turn${u.sageAc === 1 ? "" : "s"} left).</p>`;
      if (u.items.length) h += `<p class="items">${u.items.map((i) => `<span>${ITEMS[i].name} <i>${ITEMS[i].desc}</i></span>`).join("")}</p>`;
      if (u.nac && rv19()) h += '<p class="sub">' + NACDESC + "</p>";
      else if (ub(u.side, u.type).desc && (!mine || isBld(u))) h += `<p class="sub">${dsc(ub(u.side, u.type).desc)}</p>`;
      if (rv12()) h += traitLine(u);
      if (u.cl) h += '<p class="sub"><b>Venom-claimed</b>: it fights for ' + NACN + ". " + (sideFriend(u.cl) ? "Attack it to call it home: a d20 of 11-20 brings it back at half HP." : "Its old owner can call it home by attacking it (11-20 on a d20).") + "</p>";
      if (u.ng && rv19()) h += '<p class="sub"><b>Na\'Coby\'s Gift</b>: +2 Attack and First Strike (it always strikes first, even before a counter).</p>';
      if (u.buff && u.buff.rnd) h += '<p class="sub"><b>On the house</b>: +1 Attack and +1 Armor until its next turn.</p>';
      if (u.ttl && SUMT[u.type]) h += `<p class="sub">${isBld(u) ? "" : ub(u.side, u.type).desc + " "}<b>Fades in ${u.ttl} turn${u.ttl === 1 ? "" : "s"}.</b></p>`;
      if (u.hid && isFriend(u)) h += `<p class="sub"><b>Hidden</b>${u.hid >= 2 ? " in smoke: no foe can target it" : ": only a foe right next to it can see it"}. Attacking gives it away.</p>`;
      if (u.weak > 0 || u.frail > 0) h += `<p class="sub">${u.weak > 0 ? "<b>Weakened</b>: -2 to hit, -1 damage. " : ""}${u.frail > 0 ? "<b>Frail</b>: -3 Armor." : ""}</p>`;
      if (u.tw) { const T = byId(u.tw); if (T) h += `<p class="sub">Inside a <b>Watchtower</b> (${T.hp}/${T.mhp} HP): +2 range, +1 to hit, +2 Armor. Foes must knock the tower down first.</p>`; }
      if (u.type === "forager" && isFriend(u)) h += `<p class="sub">Carrying ${u.cg || 0} gold and ${u.cp || 0} provisions (holds ${carryCap(u)}). Picks up from a mine or farm it stands on or next to, once a turn; unloads next to your Tavern or a Larder.</p>`;
      if (u.type === "cook" && mine) h += `<p class="sub">Heals the most hurt adjacent ally 3 HP at the start of each of your turns.</p>`;
      if (u.type === "heart" && team(u.side) === "e") h += `<p class="sub">A cursed amethyst die that only ever rolls a 1. Bring it down to win.</p>`;
      if (mine && !isBld(u) && G.side === me() && !G.busy) {
        const acts = [];
        if (u.type === "hero" || (G.lc && LCK[u.type])) {
          for (const A of heroMoves(u)) {
            const id = A.id;
            if (hlvA(u, A) < A.lv) { acts.push(`<button class="ab locked" disabled title="${dsc(A.desc)}">${abName(A, u.side, id)}<small>Level ${A.lv}</small></button>`); continue; }
            const cd = u.cd[id] || 0;
            const can = !G.busy && habReady(u, A);
            acts.push(`<button class="ab ${mode && mode.kind === "hab" && mode.ab === id ? "on" : ""}" data-act="ab-${id}" ${can ? "" : "disabled"} title="${dsc(A.desc)}">${abName(A, u.side, id)}<small>${cd ? `Ready in ${cd}` : A.free ? "Free action" : "Action"}</small></button>`);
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
        if ((rv2() && u.type === "forager") || (lc18() && lcFB(u).length)) {
          const nsp0 = fbSpots(u).length;
          if (u.type === "forager") acts.push(`<button data-act="raise" ${canRaise(u) ? "" : "disabled"} title="Stand on open meadow you or nobody holds. Takes ${raiseTurns(u.side)} turn${raiseTurns(u.side) === 1 ? "" : "s"}; if a foe steps on it first, it is lost.">Raise Farmstead<small>${costTxt(raiseCost(u.side))} · ${raiseTurns(u.side) === 1 ? "1 turn" : "2 turns"}</small></button>`);
          for (const ty of fbList(u)) {
            const b = UT[ty], bc = bCost(u.side, ty), nsp = ty === "barracks" ? fbSpots(u, ty).length : nsp0, ok = !u.acted && nsp && canAfford(u.side, bc);
            acts.push(`<button class="${mode && mode.kind === "fbuild" && mode.type === ty ? "on" : ""}" data-act="fb-${ty}" ${ok ? "" : "disabled"} title="${b.desc}">Build ${nameFor(b, u.side)}<small>${costTxt(bc)}${ty === "barracks" && barracksOf(u.side).length >= 2 ? " · 2 built" : ty === "barracks" && nsp0 && !nsp ? " · too near a foe" : ""}</small></button>`);
          }
        }
        if (rv2() && u.type === "cook") {
          const cd = u.cd.ladle || 0;
          acts.push(`<button data-act="ladle" ${!u.acted && !cd ? "" : "disabled"} title="Heal every adjacent ally 1d6+2. Ready again 3 turns later.">${ladleName(u)}<small>${cd ? `Ready in ${cd}` : "Heal adjacent allies"}</small></button>`);
        }
        const t = tileAt(u.c, u.r);
        if (t.t === "r" && !t.searched && !SUMT[u.type]) acts.push(`<button data-act="search" ${u.acted ? "disabled" : ""}>Search the Ruins<small>d20 check</small></button>`);
        if (rv23() && !isBld(u) && !isCamp(u)) {
          const nearNpcs = G.units.filter((n) => n.npc && hexDist(n, u) === 1);
          for (const nn of nearNpcs) acts.push(`<button data-act="visit-${nn.id}">Visit ${uname(nn)}<small>Interact</small></button>`);
        }
        if (canOverwatch(u)) acts.push(`<button data-act="ow" class="ow-btn">Overwatch<small>Reaction shot (−2)</small></button>`);
        if (!(u.moved && u.acted)) acts.push(`<button data-act="rest">Hold<small>Done for this turn</small></button>`);
        h += `<div class="acts${acts.length > 3 ? " many" : ""}">${acts.join("")}</div>`;
        if (mode && mode.kind === "hab") { const A = abilDef(u, mode.ab); h += `<p class="hint">${A.mode === "hex" ? "Tap a glowing hex" : A.mode === "ally" ? "Tap a glowing ally" : (A.fx || A.id) === "smite" || A.mode === "adj" ? "Tap an adjacent foe" : "Tap a foe with a dashed ring"} to use ${abName(A, u.side, A.id)}.</p>`; }
        else if (mode && mode.kind === "uab") h += `<p class="hint">Tap a foe with a dashed ring to use ${uabName(UAB_ID[mode.ab], u.side)}.</p>`;
        else if (mode && mode.kind === "fbuild") h += `<p class="hint">Tap a glowing hex next to the ${uname(u)} to build there.</p>`;
        else if (u.type === "hero" && !u.acted && u.lv < 2) h += `<p class="hint">Press and hold an ability to read what it does.</p>`;
        else if (!u.acted && !u.moved) h += `<p class="hint">Gold hexes: where it can move. Dashed rings: foes in reach.</p>`;
      }
      // 7.4 (u74): Tap-Smithy-to-Upgrade directly on the hex board (Fantasy Smithy & Last Call 1P/2P Workshop)
      const isFriendlySmithy = u.type === "smithy" && (mine || (G.lc && G.lc.mode && G.lc.mode !== "solo" && (me() === "p" || me() === "q") && (u.side === "p" || u.side === "q")));
      if (isFriendlySmithy && rv16() && hasForge(me())) {
        h += `<div class="smithy-direct">${smithyHTML(me())}</div>`;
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
        const b = UT[t], why = myTurn ? hireWhy2(my, u, t) : "Wait for your turn";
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
  function trainCards(list, pre, at) {
    const P = G.P[me()], spot = at ? spawnSpots(me(), at).length > 0 : spawnSpots(me()).length > 0;
    let h = "";
    if (rv21() && list.includes("mage")) {
      h += `<div class="elem-pick in-panel" role="group" aria-label="Recruit mage element"><span class="elem-lbl">Mage Element (locked on hire):</span><div class="elem-pills">${MAGE_ELEMS.map((k) => `<button type="button" class="epill e-${k}${trainMageElem === k ? " on" : ""}" data-act="melem-${k}" aria-pressed="${trainMageElem === k}">${DTN[k]}</button>`).join("")}</div></div>`;
    }
    h += `<div class="cards${rv5() && facOf(me()) ? " tr5" : ""}">`; let grp = "";
    for (const t of list) {
      const b = ub(me(), t), locked = !reqOk(me(), b);
      if (rv5() && facOf(me())) { const g = b.req === "hall" ? "Great Hall" : b.req === "smithy" ? (isLC() ? "Workshop" : "Smithy") : b.req === "watch" ? "Watchtower" : "Basics"; if (g !== grp) { grp = g; h += `<p class="c-group">${g}${g === "Basics" ? "" : reqOk(me(), b) ? " · open" : " · locked"}</p>`; } }
      const full = supplyUsed(me()) + b.sup > supplyCap(me());
      const ok = !locked && !full && !!spot && canAfford(me(), b.cost) && !G.busy && G.side === me();
      h += `<button class="card${locked ? " locked" : ""}" data-act="${pre}${t}" ${ok ? "" : "disabled"} title="${nameFor(b, me())}: ${b.desc || ""}">${tokenImg(me(), t)}<span class="c-name">${nameFor(b, me())}</span><span class="c-cost">${costTxt(b.cost)} · ${icon("sup")}${b.sup}</span><span class="c-desc">${locked ? (b.req === "smithy" ? (isLC() ? "Needs the Workshop. " : "Needs a Smithy. ") : b.req === "watch" ? "Needs a Watchtower. " : "Needs the Great Hall. ") + (rv5() ? b.desc.replace(/ Needs (the Great Hall|a Smithy)\.$/, "") : "") : full ? "Not enough supply. Build a Larder." : !spot ? (at ? "No open hex within 2 of the Barracks." : "No open hex within 2 of the Tavern.") : b.desc}</span></button>`;
    }
    return h + `</div>`;
  }
  function barracksPanel(u) {
    let h = `<div class="p-head">${tokenImg(u.side, "barracks")}<div><h3>${uname(u)}</h3><p class="sub role-line">${roleTxt(u)}${ownerPillHTML(u)}</p><p class="sub">Supply ${supplyUsed(me())}/${supplyCap(me())} · troops step out next to it, ready next turn.</p></div></div>${statChips(u)}${tileLine(tileAt(u.c, u.r), { standing: true })}`;
    if (G.side !== me() || G.busy) return h + `<p class="sub">${UT.barracks.desc}</p>`;
    return h + `<p class="c-group">Train at the Barracks</p>` + trainCards(barracksRoster(me()), "btrain-", u);
  }
  function tavernPanel(u) {
    const P = G.P[me()];
    const myHeart = team(me()) === "p";
    const head = myHeart
      ? `<img class="tok logo-tok" src="../assets/img/logo-sm.webp" alt=""><div><h3>${rv8() ? tavernName(me()) : "O'Neills Tavern"}</h3>${clanOf(me()) ? `<p class="sub clan-line">Home of <b>${clanOf(me())}</b></p>` : ""}<p class="sub">${isTeams() ? "Your heart and kitchen. If it falls you are out; your team loses when both hearts fall." : "Your heart and kitchen. If it falls, the game is lost."}</p></div>`
      : `${tokenImg("e", "heart")}<div><h3>${nameFor(UT.heart, me())}</h3>${clanOf(me()) ? `<p class="sub clan-line">Home of <b>${clanOf(me())}</b></p>` : ""}<p class="sub">${isTeams() ? "Your cursed heart. If it falls you are out; your team loses when both hearts fall." : "Your cursed heart. If it falls, the game is lost."}</p></div>`;
    let h = `<div class="p-head">${head}</div>${statChips(u)}${tileLine(tileAt(u.c, u.r), { standing: true })}`;
    h += `<div class="tabs"><button data-tab="train" class="${panelTab === "train" ? "on" : ""}">Train</button><button data-tab="build" class="${panelTab === "build" ? "on" : ""}">Build</button>${isTeams() ? "" : `<button data-tab="quests" class="${panelTab === "quests" ? "on" : ""}">${G.mission ? "Mission" : "Quests"} <span class="qn">${G.quests.filter((q) => q.done).length}/${G.quests.length}</span></button>`}</div>`;
    if (panelTab === "train") {
      h += trainCards(roster(me()), "train-", null);
      h += tavern44HTML();
      if (rv16() && P.mb) { const ok = P.gold >= 100 && !G.busy && spawnSpots(me()).length > 0; h += '<p class="c-group">Champion</p><div class="cards"><button class="card" data-act="momba-respawn" ' + (ok ? "" : "disabled") + ">" + tokenImg(me(), "momba") + '<span class="c-name">Warrior Black Momba</span><span class="c-cost">' + costTxt([100, 0]) + '</span><span class="c-desc">Respawn your champion at the Tavern. Ready next turn.</span></button></div>'; }
    } else if (panelTab === "build") {
      h += `<div class="cards">`;
      const spots = buildSpots().length;
      for (const t of isLC() ? ["larder", "smithy", "radio", "watch", "wall"].concat(G.rv >= 18 ? ["lab", "plot", "efence"] : []) : rv2() ? ["larder", "smithy"] : ["larder", "tower", "smithy"]) {
        const b = UT[t];
        const lim = isLC() && t === "radio" && lcHasRadio() ? "Already built." : isLC() && t === "lab" && G.units.some((x) => x.type === "lab" && lcSurv(x)) ? "Already built." : isLC() && t === "lab" && !lcLabSpots().length ? "Needs an open street hex next to O'Neill's Tavern." : t === "smithy" && hasForge(me()) ? "Already built." : t === "larder" && supplyCap(me()) >= supMax() ? "Supply is maxed." : !spots ? "No room near your heart." : "";
        const ok = !lim && canAfford(me(), bCost(me(), t)) && !G.busy;
        h += `<button class="card" data-act="build-${t}" ${ok ? "" : "disabled"}>${tokenImg(me(), t)}<span class="c-name">${nameFor(b, me())}</span><span class="c-cost">${costTxt(bCost(me(), t))}</span><span class="c-desc">${lim || b.desc}</span></button>`;
      }
      const ok = !P.hall && canAfford(me(), hallCost()) && !G.busy;
      h += `<button class="card" data-act="hall" ${ok ? "" : "disabled"}><span class="tok hall-ic">${icon("hall")}</span><span class="c-name">${rv19() ? "Alehouse" : "Great Hall"}</span><span class="c-cost">${P.hall ? "Built" : costTxt(hallCost())}</span><span class="c-desc">${rv5() ? HALL.desc.replace("Ironhoof Riders", nameFor(UT.rider, me()) + "s" + (facOf(me()) ? ` and ${nameFor(UT.flyer, me())}s` : "")) : HALL.desc}</span></button>`;
      h += `</div>`;
      h += smithyHTML(me()) + lcSupplyHTML();
      if (rv8() && !isLC()) {
        h += `<p class="c-group">Tavern upgrades</p><div class="cards tup">`;
        for (const k of TUPK) { const T = TUP[k], have = hasUp(me(), k), ok = tupOk(me(), k) && !G.busy, lockd = T.req && !hasUp(me(), T.req);
          h += `<button class="card${lockd ? " locked" : ""}" data-act="tup-${k}" ${ok ? "" : "disabled"}><span class="tok hall-ic">${icon("hall")}</span><span class="c-name">${tupName(me(), k)}</span><span class="c-cost">${have ? "Built" : costTxt(T.cost)}</span><span class="c-desc">${T.desc.replace("the Kitchen", "the " + tupName(me(), "kitchen"))}</span></button>`; }
        h += `</div>`;
      }
      if (rv2()) h += `<p class="hint">Foragers build walls, watchtowers, provision cellars and farmsteads out on the table: select one.</p>`;
    } else {
      h += `<ul class="quests">${G.quests.map((q) => `<li class="${q.done ? "done" : ""}"><b>${q.name}</b> ${q.desc} <i>Reward: ${q.reward}</i></li>`).join("")}</ul>`;
    }
    return h;
  }
  $("#panel").addEventListener("click", async (e) => {
    const tb = e.target.closest("[data-tab]");
    if (tb) { panelTab = tb.dataset.tab; Snd.play("click"); renderPanel(); return; }
    const b = e.target.closest("[data-act]");
    if (b && b === tipBtn && Date.now() - tipAt < 2000) { tipBtn = null; return; } // a long-press to read isn't a tap
    if (!b || b.disabled || !G || G.busy || G.side !== me()) return;
    const a = b.dataset.act;
    Snd.play("click");
    if (a === "spawn-cancel") { spawnMode = null; updateUI(); return; }
    if (a === "cancel") { spawnMode = null; mode = null; sel = heart(me()); updateUI(); return; }
    if (a.startsWith("btrain-") && sel && sel.type === "barracks") { beginSpawn("btrain", a.slice(7), { at: sel, elem: trainMageElem }); return; }
    if (a.startsWith("train-")) { beginSpawn("train", a.slice(6), { elem: trainMageElem }); return; }
    if (a.startsWith("build-")) { spawnMode = null; mode = { kind: "build", type: a.slice(6) }; reachInfo = null; sel = null; updateUI(); return; }
    if (a === "hall") { lockUndo("You opened the Great Hall since then."); upgradeHall(me()); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("supsel-")) { supSel = a.slice(7); renderPanel(); return; }
    if (a.startsWith("supdt-")) { supDT = a.slice(6); renderPanel(); return; }
    if (a.startsWith("melem-")) { const ek = a.slice(6); if (MAGE_ELEMS.includes(ek)) trainMageElem = ek; renderPanel(); return; }
    if (a.startsWith("sup-")) { lockUndo("You bought a Smithy upgrade since then."); buySup(me(), supSel, a.slice(4), supDT); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("lcbuy-")) { lcBuy(me(), a.slice(6)); updateUI(); return; }
    if (a === "momba-respawn") { beginSpawn("momba", "momba"); return; }
    if (a === "gtav") { lockUndo("You raised the Grand Tavern since then."); upgradeGT(me()); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a === "round") { lockUndo("You bought a round since then."); buyRound(me()); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("merc-")) { const pp = a.split("-"); beginSpawn("merc", pp[1], { k: +pp[2] }); return; }
    if (a.startsWith("tup-")) { lockUndo("You upgraded the tavern since then."); tavernUp(me(), a.slice(4)); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("hire-") && sel && isCamp(sel)) { beginSpawn("hire", a.slice(5), { inn: sel }); return; }
    if (a === "tribute" && sel && isCamp(sel)) { lockUndo("You befriended a camp since then, so earlier moves are locked in."); tribute(me(), sel); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("visit-") && rv23()) { const nn = byId(+a.slice(6)); if (nn && nn.npc) { selectUnit(nn); } return; }
    if (a.startsWith("npc-pick-") && rv23() && sel && sel.npc) { npcPickUid = +a.slice(9); renderPanel(); return; }
    if (a.startsWith("npc-buy-") && rv23() && sel && sel.npc === "peddler") { const pp = a.split("-"); lockUndo("You bought a relic from the Peddler."); npcBuyRelic(me(), sel, +pp[2], +pp[3]); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("npc-alc-") && rv23() && sel && sel.npc === "alchemist") { const pp = a.split("-"); lockUndo("You bought a tonic from the Hedge Alchemist."); npcBuyAlchemist(me(), sel, pp[2], +pp[3]); updateUI(); if (isNetRoom()) netSave(); return; }
    if (a.startsWith("npc-sage-") && rv23() && sel && sel.npc === "sage") { lockUndo("You received the Wayfarer Sage's blessing."); npcSageBless(me(), sel, +a.slice(9)); updateUI(); if (isNetRoom()) netSave(); return; }
    const u = sel;
    if (!u) return;
    if (a === "ow") { if (!canOverwatch(u)) return; lockUndo("Overwatch was armed."); armOverwatch(u); reachInfo = null; nextOrStay(); return; }
    if (a === "rest") { u.moved = u.acted = true; reachInfo = null; nextOrStay(); return; }
    if (a === "search") { lockUndo("Dice were rolled at the ruins since then."); await run(() => searchRuins(u)); afterAct(u); return; }
    if (a === "raise") { lockUndo("You broke ground for a farm since then."); raiseFarm(u); afterAct(u); return; }
    if (a === "ladle") { lockUndo("A heal was rolled since then."); await run(() => ladle(u)); afterAct(u); return; }
    if (a.startsWith("fb-")) { const ty = a.slice(3); mode = mode && mode.kind === "fbuild" && mode.type === ty ? null : { kind: "fbuild", type: ty }; reachInfo = mode ? null : (!u.moved ? reach(u) : null); updateUI(); return; }
    if (a.startsWith("ua-")) {
      const id = a.slice(3), A = UAB_ID[id];
      if (!A || !uabReady(u, A)) return;
      if (A.mode === "adj" || A.mode === "tgt") { mode = mode && mode.kind === "uab" && mode.ab === id ? null : { kind: "uab", ab: id }; updateUI(); return; }
      mode = null; lockUndo("A move was used since then, so earlier moves are locked in."); await run(() => useUAbility(u, id)); afterAct(u); return;
    }
    if (a.startsWith("ab-")) {
      const id = a.slice(3);
      const A = abilDef(u, id);
      if (!habReady(u, A)) return;
      if (A.mode === "hex" || A.mode === "ally") { mode = mode && mode.kind === "hab" && mode.ab === id ? null : { kind: "hab", ab: id }; reachInfo = mode ? null : (!u.moved ? reach(u) : null); updateUI(); return; }
      if (A.mode === "adj" || A.mode === "tgt") { mode = mode && mode.kind === "hab" && mode.ab === id ? null : { kind: "hab", ab: id }; updateUI(); return; }
      lockUndo("An ability was used since then, so earlier moves are locked in."); await run(() => useAbility(u, id)); afterAct(u); return;
    }
  });
  // long-press / hover tooltip for ability buttons
  let tipT = null;
  $("#panel").addEventListener("pointerdown", (e) => { const b = e.target.closest("button[title]"); if (!b) return; clearTimeout(tipT); tipT = setTimeout(() => showTip(b), 450); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => $("#panel").addEventListener(ev, () => clearTimeout(tipT)));
  $("#panel").addEventListener("contextmenu", (e) => { if (e.target.closest("button[title]")) e.preventDefault(); });
  let tipBtn = null, tipAt = 0;
  function showTip(b) { tipBtn = b; tipAt = Date.now(); const t = $("#tip"); t.textContent = b.getAttribute("title"); t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3800); }
  function nextOrStay() { const ready = G.units.filter((x) => x.side === me() && !isBld(x) && !(x.moved && x.acted)); if (ready.length) nextUnit(); else { sel = null; updateUI(); } }

  // ---------------- screens ----------------
  const banURLs = {};
  const banURL = (f) => banURLs[f] || (banURLs[f] = Art.facBanner(f, 2).toDataURL());
  function renderFacPicks() {
    document.querySelectorAll(".facpick").forEach((el) => {
      const ai = el.dataset.for === "ai", cur = ai ? aiFacPref() : myFac();
      const opts = ai ? ["random", ...FACS] : FACS;
      el.innerHTML = `<div class="fac-row">${opts.map((f) => {
        const on = cur === f;
        if (f === "random") return `<button type="button" class="fac rnd${on ? " on" : ""}" data-go="fac-ai-random" aria-pressed="${on}"><span class="fac-ban">?</span><b>Random</b></button>`;
        return `<button type="button" class="fac${on ? " on" : ""}" data-go="fac-${ai ? "ai-" : ""}${f}" aria-pressed="${on}"><img class="fac-ban" src="${banURL(f)}" alt=""><b>${FAC[f].name}</b>${ai ? "" : `<span>${FAC[f].tag}</span>`}</button>`;
      }).join("")}</div>` + (ai ? "" : `<p class="fac-detail"><b>${FAC[cur].folk}.</b> <i>${FAC[cur].perk}:</i> ${ftxt(cur, "perkDesc")}<span class="fac-sw"><b>Strong:</b> ${ftxt(cur, "strong")}.</span><span class="fac-sw"><b>Weak:</b> ${ftxt(cur, "weak")}</span></p>`);
    });
    document.querySelectorAll(".fac-note").forEach((n) => { const f = myFac(), c = myCls(); n.innerHTML = `You lead <b>${FAC[f].folk}</b> (${FAC[f].name}) with a <b>${HCL[c].name}</b> hero, ${HCL[c].title[f]}. Everyone picks their own; yours is set when your first turn starts.`; });
    renderClsPicks();
  }
  const clsURLs = {};
  function clsURL(c) {
    if (clsURLs[c]) return clsURLs[c];
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d");
    Art.glyph(x, HCL[c].glyph, "p", 32, 32, 1.9);
    return (clsURLs[c] = cv.toDataURL());
  }
  function renderClsPicks() {
    document.querySelectorAll(".clspick").forEach((el) => {
      const ai = el.dataset.for === "ai", cur = ai ? aiClsPref() : myCls(), f = ai ? (aiFacPref() === "random" ? null : aiFacPref()) : myFac();
      const opts = ai ? ["random", ...HCLS] : HCLS;
      el.innerHTML = `<div class="fac-row">${opts.map((c) => {
        const on = cur === c;
        if (c === "random") return `<button type="button" class="fac cls rnd${on ? " on" : ""}" data-go="cls-ai-random" aria-pressed="${on}"><span class="fac-ban">?</span><b>Random</b></button>`;
        return `<button type="button" class="fac cls${on ? " on" : ""}" data-go="cls-${ai ? "ai-" : ""}${c}" aria-pressed="${on}"><img class="fac-ban cls-ic" src="${clsURL(c)}" alt=""><b>${HCL[c].name}</b>${ai ? "" : `<span>${f ? HCL[c].title[f] : ""}</span>`}</button>`;
      }).join("")}</div>` + (!ai && cur === "mage" ? `<div class="elem-pick" role="group" aria-label="Mage element"><span class="elem-lbl">Attuned Element (locked for match):</span><div class="elem-pills">${MAGE_ELEMS.map((k) => `<button type="button" class="epill e-${k}${myHeroElem() === k ? " on" : ""}" data-go="helem-${k}" aria-pressed="${myHeroElem() === k}">${DTN[k]}</button>`).join("")}</div></div>` : "") + (ai ? "" : `<p class="fac-detail"><b>${FAC[f].name} ${HCL[cur].name}: ${HCL[cur].title[f]}.</b> ${clsTag(cur, f)}. <i>${clsStats(cur, f)}.</i><span class="fac-sw"><b>Moves:</b> ${HCL[cur].moves.map((m) => `L${m.lv} ${m.name}`).join(" · ")}</span></p>`);
    });
  }
  function setCls(v, ai) { try { localStorage.setItem(ai ? CKEY_AI : CKEY, v); } catch (e) {} renderFacPicks(); }
  function setFac(v, ai) { try { localStorage.setItem(ai ? FKEY_AI : FKEY, v); } catch (e) {} renderFacPicks(); }
  const MSIZE_KEY = "onyx-mapsize";
  function mapSizePref() { try { const v = localStorage.getItem(MSIZE_KEY); return v === "epic" ? "epic" : v === "grand" ? "grand" : "classic"; } catch (e) { return "classic"; } }
  function setMapSize(v) { const val = v === "epic" ? "epic" : v === "grand" ? "grand" : "classic"; try { localStorage.setItem(MSIZE_KEY, val); } catch (e) {} renderMapSizePicks(); }
  function renderMapSizePicks() {
    const cur = mapSizePref();
    document.querySelectorAll(".mappick .mp-btn").forEach((b) => {
      const on = b.dataset.go === "map-" + cur;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  const MFMT_KEY = "onyx-matchfmt";
  function matchFmtPref() { try { return localStorage.getItem(MFMT_KEY) === "ffa" ? "ffa" : "1v1"; } catch (e) { return "1v1"; } }
  function setMatchFmt(v) { const val = v === "ffa" ? "ffa" : "1v1"; try { localStorage.setItem(MFMT_KEY, val); } catch (e) {} renderMatchFmtPicks(); }
  function renderMatchFmtPicks() {
    const cur = matchFmtPref();
    document.querySelectorAll(".fmtpick .fmt-btn").forEach((b) => {
      const on = b.dataset.go === "fmt-" + cur;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  const MUT_KEY = "onyx-mutators-v1";
  function mutsPref() {
    try {
      const arr = JSON.parse(localStorage.getItem(MUT_KEY));
      const valid = window.OnyxDaily ? window.OnyxDaily.MUT_IDS : ["gold_rush", "relic_hunt", "fogless", "iron_heroes", "swift_march"];
      return Array.isArray(arr) ? [...new Set(arr.filter((id) => valid.includes(id)))] : [];
    } catch (e) { return []; }
  }
  function toggleMut(id) {
    const valid = window.OnyxDaily ? window.OnyxDaily.MUT_IDS : ["gold_rush", "relic_hunt", "fogless", "iron_heroes", "swift_march"];
    if (!valid.includes(id)) return mutsPref();
    const cur = mutsPref();
    const idx = cur.indexOf(id);
    if (idx >= 0) cur.splice(idx, 1); else cur.push(id);
    try { localStorage.setItem(MUT_KEY, JSON.stringify(cur)); } catch (e) {}
    renderMutPicks();
    return cur;
  }
  function renderMutPicks() {
    const cur = mutsPref();
    document.querySelectorAll(".mutpick .mut-btn").forEach((b) => {
      const id = (b.dataset.go || "").slice(4);
      const on = cur.includes(id);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  const BATTLE_SCREENS = [null, "menu", "howto", "audio", "credits"];
  function musicFor(id) {
    if (id === "result") return null;
    if (G && !G.over && BATTLE_SCREENS.includes(id || null)) { const f = facOf(isOnline() || isTeams() ? me() : G.localSide || "p"); return f || "humans"; }
    return "tavern";
  }
  let curScreen = "title";
  // 6.4.1 (u60): remember which Title sub-menu (Play Solo / Multiplayer / Guide & Settings) a screen was opened from,
  // so its Back button returns there instead of jumping straight to the Title screen.
  const MENU_HOME = { setup: "menu-solo", skirmish: "menu-solo", missions: "menu-solo", endless: "menu-solo", daily: "menu-solo", story: "menu-solo", forge: "menu-solo", hall: "menu-solo", online: "menu-multi", online4: "menu-multi", howto: "menu-more", ladder: "menu-more" };
  const MENU_SCREENS = ["menu-solo", "menu-multi", "menu-more"];
  const menuFrom = {};
  function menuBackTarget(id) { const p = menuFrom[id]; return MENU_SCREENS.includes(p) ? p : "title"; }
  function show(id) {
    if (id && MENU_HOME[id]) menuFrom[id] = MENU_HOME[curScreen] && MENU_SCREENS.includes(menuFrom[curScreen]) ? menuFrom[curScreen] : curScreen;
    if (id === "audio" && curScreen !== "credits") menuFrom.audio = curScreen;
    if (window.OnyxT3 && OnyxT3.ensureAssets) { if (id === "lc") OnyxT3.ensureAssets(true); else if (id === "setup" || id === "skirmish" || id === "missions" || id === "story" || id === "endless" || id === "daily" || id === "forge") OnyxT3.ensureAssets(false); }
    if (id) { renderFacPicks(); renderMapSizePicks(); renderMatchFmtPicks(); renderMutPicks(); renderBfWeatherPicks(); dailyRefreshBadge(); if (window.OnyxHall && OnyxHall.refreshBadge) OnyxHall.refreshBadge(); }
    if (id === "audio") renderAudio();
    curScreen = id || null;
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("open", s.id === id));
    document.body.classList.toggle("in-game", !id && !!G);
    // 7.0.2 (u66): the painted Tavern interior lives on #tavern-bg, a fixed sibling OUTSIDE every scrolling .screen
    document.body.classList.toggle("has-tavern-bg", id === "story" || id === "endless" || id === "daily" || id === "forge" || id === "hall");
    if (window.OnyxScene && window.OnyxScene.presentResult) {
      try {
        if (id === "result" && G && !G.lc) {
          const mySide = me(), st0 = stOf(mySide) || {}, hh = G.P[mySide] && G.P[mySide].hero;
          window.OnyxScene.presentResult({
            win: $("#result").classList.contains("win"),
            faction: facOf(mySide) || "humans",
            army: armyName(mySide),
            turns: G.turn || 1,
            kills: st0.kills != null ? st0.kills : (G.stats ? G.stats.kills : 0),
            lost: st0.lost != null ? st0.lost : (G.stats ? G.stats.lost : 0),
            gold: st0.gin || 0,
            buildings: (st0.bld || 0) + (G.units ? G.units.filter((u) => u.side === mySide && isBld(u)).length : 0),
            dmg: st0.dmg || 0,
            heroLv: hh ? hh.lv : 1,
            heroName: hh ? uname(hh) : ""
          });
        } else if (window.OnyxScene.clearResult) {
          window.OnyxScene.clearResult();
        }
      } catch (e) { console.error(e); }
    }
    if (Snd.music) Snd.music(musicFor(id || null));
  }
  let audioFrom = "title";
  function renderAudio() {
    const st = Snd.settings ? Snd.settings() : { music: 0.45, sfx: 0.8, mute: !Snd.on };
    const m = $("#vol-music"), x = $("#vol-sfx"), mu = $("#vol-mute");
    if (m) { m.value = Math.round(st.music * 100); $("#vol-music-v").textContent = m.value + "%"; }
    if (x) { x.value = Math.round(st.sfx * 100); $("#vol-sfx-v").textContent = x.value + "%"; }
    if (mu) mu.checked = !!st.mute;
  }
  function setSound(v) {
    Snd.setOn(v);
    document.querySelectorAll(".snd-label").forEach((e) => (e.textContent = v ? "Sound & Music" : "Sound & Music: Muted"));
    const mu = $("#vol-mute"); if (mu) mu.checked = !v;
    $("#btn-snd").classList.toggle("off", !v); $("#btn-snd").setAttribute("aria-label", v ? "Sound on" : "Sound off");
  }
  let fromGame = false;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const go = b.dataset.go;
    Snd.play("click");
    if (go === "new") show("setup");
    if (go === "endless") { renderEndless(); show("endless"); return; }
    if (go === "daily") { renderDaily(); dailyPreloadArt(window.OnyxDaily ? window.OnyxDaily.challengeFor() : null); show("daily"); return; }
    if (go === "forge") { if (window.OnyxForge) window.OnyxForge.open(); show("forge"); return; }
    if (go === "hall") { if (window.OnyxHall) window.OnyxHall.open(); show("hall"); return; }
    if (go === "hall-back") { show(menuBackTarget("hall")); return; }
    if (go === "daily-play") { startDaily(undefined, b.matches && b.matches("#daily-root [data-go='daily-play']") ? b : null); return; }
    if (go.startsWith("mut-")) { toggleMut(go.slice(4)); return; }
    if (go.startsWith("bfwx-")) { setBfWeatherPref(go.slice(5)); return; }
    if (go === "lastcall" || go.startsWith("lc-")) { lcGo(go); return; }
    if (go.startsWith("fac-ai-")) setFac(go.slice(7), true);
    else if (go.startsWith("fac-")) setFac(go.slice(4), false);
    if (go.startsWith("cls-ai-")) setCls(go.slice(7), true);
    else if (go.startsWith("cls-")) setCls(go.slice(4), false);
    if (go.startsWith("helem-")) setHeroElem(go.slice(6));
    if (go === "online") { renderStyle(); show("online"); renderRanked(); { const o = rkGet(); if (o.on && o.name && !rkMe) rkProfile(null).then(() => renderRanked()); } }
    if (go === "host") hostMatch();
    if (go === "online4" || go === "online31") { mode31 = go === "online31"; renderStyle(); set31Text(); render31Setup(); show("online4"); }
    if (go === "stats") { openStats(); return; }
    if (go === "stats-close") { const m = $("#stats"); if (m) m.hidden = true; return; }
    if (go === "host4") hostMatch4();
    if (go.startsWith("t31-pre-")) { teams31 = preset31(go.slice(8), "p"); saveTeams31(); render31Setup(); if (net4) render31Lobby(net4); return; }
    if (go.startsWith("t31-set-")) { const pp = go.slice(8).split("-"); setTeam31(pp[0], pp[1]); render31Setup(); if (net4) render31Lobby(net4); return; }
    if (go.startsWith("l31-")) { startLocal31(go.slice(4)); return; }
    if (go === "copy4") copyRoomLink4();
    if (go === "start4") start4();
    if (go === "leave4") leave4();
    if (go.startsWith("team4-")) team4(go.slice(6));
    if (go.startsWith("bot4-")) bot4(go.slice(5), true);
    if (go.startsWith("unbot4-")) bot4(go.slice(7), false);
    if (go.startsWith("diff4-")) setDiff4(go.slice(6));
    if (go === "join-back") show(joinFrom === "4" ? "online4" : "online");
    if (go === "join" || go === "join4") { joinFrom = go === "join4" ? "4" : "1"; $("#join-err").textContent = ""; $("#join-code").value = ""; $("#join-lead").textContent = JOIN_LEAD; show("join"); setTimeout(() => $("#join-code").focus(), 200); }
    if (go === "do-join") doJoin($("#join-code").value);
    if (go === "copy") copyRoomLink();
    if (go === "cancel-room") cancelRoom();
    if (go === "howto") { fromGame = !!(G && !G.over && (document.body.classList.contains("in-game") || $("#menu").classList.contains("open"))); show("howto"); }
    if (go === "back") show(fromGame ? null : menuBackTarget("howto"));
    if (go === "title") { if (MENU_HOME[curScreen] && menuBackTarget(curScreen) !== "title") { show(menuBackTarget(curScreen)); return; } leaveToTitle(); }
    if (go === "sound") setSound(!Snd.on);
    if (go === "audio") { audioFrom = curScreen; show("audio"); }
    if (go.startsWith("menu-") && MENU_SCREENS.includes(go)) { refreshTitle(); show(go); return; }
    if (go === "audio-done") { const af = audioFrom === "audio" || audioFrom === "credits" ? "title" : audioFrom; show(af === "title" ? menuBackTarget("audio") : af); }
    if (go === "credits") { show("credits"); }
    if (go === "credits-back") show("audio");
    if (go === "audio-test") Snd.play("crit");
    if (go === "pace") setPace(pace === "normal" ? "fast" : "normal");
    if (go === "scenes") setScenes(scenes === "on" ? "key" : scenes === "key" ? "off" : "on");
    if (go === "anim") { if (J) J.toggle(); return; }
    if (go === "scene-speed") setScenes(scenes, sceneSpd === 2 ? 1 : 2);
    if (go === "quick") { Dice.quick = !Dice.quick; document.querySelectorAll(".quick-label").forEach((x) => (x.textContent = Dice.quick ? "Dice: Quick" : "Dice: Full roll")); }
    if (go === "menu") { if (G && !G.busy) { const rs = $("#btn-restart"); if (rs) rs.hidden = isOnline(); const sn = $("#save-note"); if (sn) sn.textContent = isOnline() ? "This match is saved in the cloud. Reopen the link if you drop off." : "Your game saves at the start of every turn."; show("menu"); } }
    if (go === "resume") show(null);
    if (go === "restart") { if (isOnline()) return; if (G && G.lc) { lcStart(lcOpts()); return; } if (G && G.custom && G.custom.scenario && window.OnyxForgeLaunch) { window.OnyxForgeLaunch(G.custom.scenario, { mode: G.mode }); return; } if (G && G.daily) { startDaily(G.daily.dateKey); return; } if (G && G.endless) { renderEndless(); show("endless"); return; } if (G && G.story) { startStory(G.story.f, G.story.i); return; } if (G && G.mission) { startMission(G.mission.id); return; } const d = G ? G.diff : "adventurer"; const fo = G && G.fac && FAC[G.fac.p] && FAC[G.fac.e] ? { fac: G.fac.p, foeFac: G.fac.e } : {}; if (G && G.hcls && HCL[G.hcls.p] && HCL[G.hcls.e]) Object.assign(fo, { cls: G.hcls.p, foeCls: G.hcls.e }); if (G && G.grand) fo.grand = 1; if (G && G.epic) fo.epic = 1; if (G && G.ffa) fo.ffa = 1; if (G && Array.isArray(G.muts) && G.muts.length) fo.muts = G.muts.slice(); start(d, Object.assign(fo, G && G.sk ? { sk: 1 } : {})); }
    if (go.startsWith("fmt-")) { setMatchFmt(go.slice(4)); return; }
    if (go.startsWith("map-")) { setMapSize(go.slice(4)); return; }
    if (go.startsWith("sk-")) start(go.slice(3), { sk: 1, grand: mapSizePref() === "grand" ? 1 : 0, epic: mapSizePref() === "epic" ? 1 : 0, ffa: matchFmtPref() === "ffa" ? 1 : 0, muts: mutsPref() });
    if (go === "skirmish") { renderMatchFmtPicks(); renderMapSizePicks(); show("skirmish"); }
    if (go.startsWith("style-")) setOnlineStyle(go.slice(6));
    if (go === "ew-keep") endWarnClose(false);
    if (go === "ew-end") endWarnClose(true);
    if (go === "warn") setWarn(!warnOn());
    if (go === "missions") { renderMissions(); show("missions"); }
    if (go === "ladder") { show("ladder"); renderLadder(); return; }
    if (go === "rk-save") { rkSave(); return; }
    if (go === "story") { renderStory(); show("story"); return; }
    if (go === "story-next") { storyAfter(); return; }
    if (go.startsWith("sf-")) { storyFac = go.slice(3); renderStory(); return; }
    if (go.startsWith("sc-")) { const i = +go.slice(3), p = sprog(); if (i <= (p[storyFac] || 0)) startStory(storyFac, i); return; }
    if (go.startsWith("m-")) { const i = MISSIONS.findIndex((m) => m.id === go.slice(2)); if (i >= 0 && mUnlocked(i)) startMission(MISSIONS[i].id); }
    if (go === "continue") { continueGame(); }
    if (go.startsWith("diff-")) start(go.slice(5), { grand: mapSizePref() === "grand" ? 1 : 0, epic: mapSizePref() === "epic" ? 1 : 0, ffa: matchFmtPref() === "ffa" ? 1 : 0, muts: mutsPref() });
  });
  $("#btn-end").addEventListener("click", () => { Snd.play("click"); askEndTurn(); });
  $("#btn-ready").addEventListener("click", () => { Snd.play("click"); if (G && !G.busy) nextUnit(); });
  $("#btn-next").addEventListener("click", () => { Snd.play("click"); if (G && !G.busy) nextUnit(); });
  $("#btn-undo").addEventListener("click", () => { Snd.play("click"); if (!undoMove()) undoTip(); });
  // find my hero: fly back to it, and back to the big table view if zoomed far out
  $("#btn-home").addEventListener("click", () => { if (!G) return; const p = myFocus(); if (cam.z < zDef() * 0.9) camTo(p.x, p.y, zDef()); else camTween(p.x, p.y); });
  $("#btn-zin").addEventListener("click", () => { if (G) zoomBy(1.25); });
  $("#btn-zout").addEventListener("click", () => { if (G) zoomBy(0.8); });
  $("#btn-fit").addEventListener("click", () => fitToggle());
  if ($("#btn-minimap")) $("#btn-minimap").addEventListener("click", () => { Snd.play("click"); toggleMinimap(); });
  if ($("#btn-mm-close")) $("#btn-mm-close").addEventListener("click", () => { Snd.play("click"); toggleMinimap(false); });
  if ($("#btn-mm-home")) $("#btn-mm-home").addEventListener("click", () => { if (!G) return; Snd.play("click"); const p = myFocus(); if (cam.z < zDef() * 0.9) camTo(p.x, p.y, zDef()); else camTween(p.x, p.y); });
  if ($("#minimap")) {
    const mmEl = $("#minimap");
    const mmAt = (ev) => {
      const r = mmEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      minimapJump((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
    };
    mmEl.addEventListener("pointerdown", (ev) => { ev.preventDefault(); mmDrag = true; try { mmEl.setPointerCapture(ev.pointerId); } catch (e) {} mmAt(ev); });
    mmEl.addEventListener("pointermove", (ev) => { if (!mmDrag) return; ev.preventDefault(); mmAt(ev); });
    const mmUp = () => { mmDrag = false; };
    mmEl.addEventListener("pointerup", mmUp);
    mmEl.addEventListener("pointercancel", mmUp);
  }
  // 7.0.2 (u66): coalesce rapid resize bursts (Android URL-bar show/hide) into one layout pass per frame
  let resizeRaf = 0;
  function scheduleResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; resize(); });
  }
  // 7.0.2 (u66): visualViewport "scroll" fires constantly while menus scroll on Android Chrome. Menus never react to it;
  // in-game it only re-syncs the CSS viewport variables (once per frame) and never resizes/reallocates the board canvas.
  let vvScrollRaf = 0;
  function onViewportScroll() {
    if (curScreen != null || !document.body.classList.contains("in-game")) return;
    if (vvScrollRaf) return;
    vvScrollRaf = requestAnimationFrame(() => {
      vvScrollRaf = 0;
      if (curScreen != null || !document.body.classList.contains("in-game")) return;
      syncViewport();
    });
  }
  window.addEventListener("resize", scheduleResize);
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", scheduleResize);
    visualViewport.addEventListener("scroll", onViewportScroll, { passive: true });
  }
  window.addEventListener("keydown", (e) => {
    if (!G || !document.body.classList.contains("in-game")) return;
    if (endWarnOpen()) {
      if (e.key === "Enter") { e.preventDefault(); endWarnClose(true); } else if (e.key === "Escape") { e.preventDefault(); endWarnClose(false); }
      return;
    }
    const typing = e.target && /^(input|textarea|select)$/i.test(e.target.tagName);
    if (!typing && (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); if (!undoMove()) undoTip(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "u" || e.key === "U") { e.preventDefault(); if (!undoMove()) undoTip(); return; }
    if (e.key === "Enter") { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); askEndTurn(); }
    if (e.key === "Tab" || e.key === "n" || e.key === "N") { e.preventDefault(); if (!G.busy) nextUnit(); }
    if (e.key === "Escape") { spawnMode = null; mode = null; selectUnit(null); }
    if (window.OnyxBattle && OnyxBattle.active) return;
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomBy(1.25); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomBy(0.8); }
    else if (e.key === "0") { e.preventDefault(); fitToggle(); }
    else if (e.key === "m" || e.key === "M") { e.preventDefault(); toggleMinimap(); }
    else { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (PANK[k]) { e.preventDefault(); panKeys.add(k); } }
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
  function renderEndless() {
    if (!window.OnyxEndless || !window.OnyxEndless.render) return;
    window.OnyxEndless.render({
      FAC, HCL, DIFF, FACS, HCLS, MAGE_ELEMS, myFac, myCls, myHeroElem,
      playSfx: (s) => Snd.play(s),
      onLaunch: () => startEndlessRound()
    });
  }
  function endlessRefreshBadge() {
    const b = document.getElementById("endless-badge");
    if (!b || !window.OnyxEndless) return;
    const st = window.OnyxEndless.load();
    if (st.run && !st.run.ended) { b.textContent = "Resume Rd " + st.run.round; b.hidden = false; }
    else if (st.best && st.best.round > 0) { b.textContent = "Best: " + st.best.round; b.hidden = false; }
    else { b.textContent = ""; b.hidden = true; }
  }
  async function startEndlessRound() {
    if (!window.OnyxEndless) return;
    const cfg = window.OnyxEndless.prepareLaunch();
    if (!cfg) return;
    stopWatch();
    newGame(cfg.diff, { fac: cfg.fac, foeFac: cfg.enemyFac, cls: cfg.cls, grand: cfg.grand ? 1 : 0 });
    G.mode = "ai";
    G.localSide = "p";
    const cntB = (id) => (cfg.boons || []).filter((x) => x === id).length;
    const dmgBonus = (cfg.smithy && cfg.smithy.blade) || 0;
    const atkBonus = cntB("sharpen");
    const acBonus = ((cfg.smithy && cfg.smithy.armor) || 0) + cntB("arcane_ward");
    G.endless = {
      round: cfg.round,
      fac: cfg.fac,
      enemyFac: cfg.enemyFac,
      mod: cfg.modifier,
      isBoss: !!cfg.isBoss,
      boons: (cfg.boons || []).slice(),
      smithy: Object.assign({ blade: 0, armor: 0, banner: 0 }, cfg.smithy || {}),
      meal: cfg.meal || null,
      allies: (cfg.allies || []).map((a) => Object.assign({}, a)),
      dmgBonus, atkBonus, acBonus
    };
    const T = heart("p"), S = heart("e");
    const h = G.P.p.hero;
    if (h && clsOf("p") === "mage" && cfg.elem && MAGE_ELEMS.includes(cfg.elem)) h.elem = cfg.elem;
    if (h && cfg.heroXp > 0) {
      h.xp = cfg.heroXp;
      while (h.lv < 5 && h.xp >= LEVELS[h.lv]) { h.lv++; h.mhp += 6; h.hp = h.mhp; }
    }
    if (h && cfg.heroRelic && RELICS[cfg.heroRelic]) equipRelic(h, cfg.heroRelic, { noHeal: true });
    // Starting gold & provisions from Boons, Smithy Banner, and Hearth Feast
    const startGold = cntB("war_chest") * 30 + ((cfg.smithy && cfg.smithy.banner) || 0) * 20 + (cfg.meal === "feast" ? 25 : 0);
    if (startGold) G.P.p.gold += startGold;
    if (cfg.meal === "feast") G.P.p.prov += 10;
    // Extra Foragers
    const ef = cntB("extra_forager");
    for (let i = 0; i < ef; i++) { const sp = spawnSpot("p"); if (sp) makeUnit("p", "forager", sp.c, sp.r); }
    // Recruited 0-supply Run Allies (Wren, Dwarf Axeman, Sellsword Captain)
    if (T && cfg.allies && cfg.allies.length) {
      for (const a of cfg.allies) {
        const sp = freeNear(T, 3);
        if (sp) {
          const u = makeUnit("p", a.type, sp.c, sp.r);
          if (u) { u.nm = a.nm; u.nosup = true; if (a.hp) { u.mhp = a.hp; u.hp = a.hp; } }
        }
      }
    }
    // Iron Banner HP, Hearth Stew HP, Quickmarch / Road Ale Turn-1 Move
    const hpBoost = cntB("iron_banner") * 3;
    const t1Mv = cntB("quickmarch") > 0 || cfg.meal === "ale";
    for (const u of G.units) {
      if (u.side !== "p" || UT[u.type].bld) continue;
      if (hpBoost) { u.mhp += hpBoost; u.hp += hpBoost; }
      if (t1Mv) { u.buff.mv = (u.buff.mv || 0) + 1; u._hubT1mv = true; }
    }
    if (h && cfg.meal === "stew") { h.mhp += 4; h.hp += 4; }
    // 6.5 Tavern Time battle carry-over (Morale + Story Character Loyalty + Encounter Rewards)
    if (cfg.ttMods) applyTavernTimeMods(cfg.ttMods, T);
    // Escalating enemy starting gold
    if (cfg.enemyGoldBonus) G.P.e.gold += cfg.enemyGoldBonus;
    // Round Modifiers
    if (cfg.modifier === "gold_rush") {
      G.P.p.gold += 40; G.P.e.gold += 40;
    }
    const spawnExtraGuard = (pc, pr) => {
      const sp = npcSpot(pc, pr, 4);
      if (!sp) return null;
      const g = makeUnit("n", "guardian", sp.c, sp.r);
      const pool = ["sunblade", "aegis", "hawkeye", "lantern"];
      equipRelic(g, pool[Math.floor(Math.random() * pool.length)], { noHeal: true });
      return g;
    };
    if (cfg.modifier === "relic_hunt") {
      const mid = Math.floor((ROWS - 1) / 2);
      spawnExtraGuard(Math.max(2, Math.floor(COLS * 0.25)), mid);
      spawnExtraGuard(Math.min(COLS - 3, Math.floor(COLS * 0.75)), mid);
    }
    if (cfg.isBoss) {
      const eh = G.P.e.hero;
      if (eh) {
        eh.mhp += 8; eh.hp = eh.mhp;
        const bossRelics = ["sunblade", "aegis", "hawkeye"];
        equipRelic(eh, bossRelics[(cfg.round / 3) % bossRelics.length | 0], { noHeal: true });
      }
      if (S) {
        const sp = freeNear(S, 3);
        if (sp) makeUnit("e", "brute", sp.c, sp.r);
      }
      spawnExtraGuard(Math.floor(COLS / 2), Math.floor(ROWS * 0.35));
    }
    show(null);
    await boot(false);
    const modMeta = window.OnyxEndless.MODIFIERS[cfg.modifier] || { badge: "Standard" };
    log("<b>Endless Tavern Run · Round " + cfg.round + " (" + modMeta.badge + "):</b> Face " + FAC[cfg.enemyFac].name + (cfg.grand ? " on Grand Realm (19×23)" : "") + "!", "good");
    if (G && G.ttMods && G.ttMods.summary && G.ttMods.summary.length) {
      log("<b>Tavern Time (" + G.ttMods.moraleLabel + "):</b> " + G.ttMods.summary.join(" · ") + ".", "good");
    }
  }
  function dailyRefreshBadge() {
    const b = document.getElementById("daily-badge");
    if (!b || !window.OnyxDaily) return;
    b.textContent = window.OnyxDaily.badgeText();
  }
  function renderDaily(dateKey) {
    if (!window.OnyxDaily) return;
    window.OnyxDaily.render({ FAC, HCL, DIFF, DTN, dateKey });
    dailyRefreshBadge();
  }
  // 7.5.1 (u75): Daily Challenge startup feedback. Starting a Daily match builds the board synchronously
  // (Grand Realm 19x23 on many days) and the painted terrain can rebuild it again as its images arrive, so on a
  // phone the Play button could sit unchanged for a noticeable moment and look frozen. Now the button and a
  // "Setting today's table..." card update immediately, the browser gets a chance to paint them, and only then
  // does the heavy setup run. A re-entry guard ignores extra taps while the match is starting.
  let dailyStarting = false;
  function dailyNextPaint() {
    return new Promise((resolve) => {
      let done = false;
      const fin = () => { if (!done) { done = true; resolve(); } };
      try { requestAnimationFrame(() => requestAnimationFrame(fin)); } catch (e) { /* no rAF */ }
      setTimeout(fin, 60); // fallback if rAF is throttled (background tab / battery saver)
    });
  }
  function dailyPreloadArt(ch) {
    try {
      if (window.OnyxT3 && OnyxT3.ensureAssets) OnyxT3.ensureAssets(false);
      const F = window.OnyxFigs;
      if (F && F.load) {
        const keys = ["buildings", "relics", "npcs", "neutral"];
        if (ch) for (const f of [ch.fac, ch.foeFac]) if (f) keys.push(f, "h_" + f);
        for (const k of keys) { try { F.load(k); } catch (e) { /* art is optional */ } }
      }
    } catch (e) { /* preload is best-effort */ }
  }
  function dailyLoadingUI(on, btn) {
    const ov = document.getElementById("daily-loading");
    if (ov) ov.hidden = !on;
    const b = btn || document.querySelector('#daily-root [data-go="daily-play"]');
    if (!b) return;
    if (on) {
      if (b.dataset.label == null) b.dataset.label = b.innerHTML;
      b.disabled = true;
      b.setAttribute("aria-busy", "true");
      b.classList.add("dly-starting");
      b.textContent = "Setting today's table\u2026";
    } else {
      b.disabled = false;
      b.removeAttribute("aria-busy");
      b.classList.remove("dly-starting");
      if (b.dataset.label != null) { b.innerHTML = b.dataset.label; delete b.dataset.label; }
    }
  }
  async function startDaily(dateKey, btn) {
    if (!window.OnyxDaily || dailyStarting) return;
    dailyStarting = true;
    const playBtn = btn || document.querySelector('#daily-root [data-go="daily-play"]');
    dailyLoadingUI(true, playBtn);
    try {
      await dailyNextPaint();
      const ch = window.OnyxDaily.challengeFor(dateKey);
      dailyPreloadArt(ch);
      stopWatch();
    newGame(ch.diff, { fac: ch.fac, foeFac: ch.foeFac, cls: ch.cls, grand: ch.grand ? 1 : 0, muts: ch.muts });
    G.mode = "ai"; G.localSide = "p";
    G.daily = { dateKey: ch.dateKey, title: window.OnyxDaily.formatTitle(ch, FAC) };
    if (ch.cls === "mage" && G.P.p && G.P.p.hero) G.P.p.hero.elem = ch.mageElem;
    show(null);
    await boot(false);
    const mutNames = (ch.muts || []).map((id) => (window.OnyxDaily.MUT_MAP[id] && window.OnyxDaily.MUT_MAP[id].name) || id);
    log("<b>Daily Tavern Challenge (" + ch.dateKey + "):</b> " + FAC[ch.fac].name + " vs " + FAC[ch.foeFac].name + (ch.grand ? " on Grand Realm (19×23)" : "") + " · Mutators: <b>" + mutNames.join(", ") + "</b>.", "good");
    } catch (e) {
      console.error(e);
      try { renderDaily(); show("daily"); } catch (e2) { /* stay where we are */ }
    } finally {
      dailyLoadingUI(false, playBtn);
      dailyStarting = false;
    }
  }

  // ---------------- OT² 7.2: O'Neill's Arcade Forge (Custom Map, Scenario & Trigger Engine) ----------------
  function customObjectiveDesc(cu) {
    if (!cu) return "Defeat the enemy force.";
    if (cu.winMode === "survival") return "Hold the Tavern for " + (cu.winTarget || 8) + " turns.";
    if (cu.winMode === "bosshunt") return "Slay the marked Enemy Boss to win.";
    if (cu.winMode === "relicrush") return "Claim " + (cu.winTarget || 3) + " Relics on the battlefield.";
    if (cu.winMode === "koth") return "Hold an Objective Beacon for " + (cu.winTarget || 4) + " turns.";
    return "Defeat the enemy Keep or Hero." + (cu.turnLimit ? " (Turn limit: " + cu.turnLimit + ")" : "");
  }
  function customObjectivePill(cu) {
    if (!cu) return "";
    if (cu.winMode === "survival") return "Hold Tavern: Turn " + Math.min(G.turn, cu.winTarget || 8) + "/" + (cu.winTarget || 8);
    if (cu.winMode === "bosshunt") return "Boss Hunt: Slay the Boss";
    if (cu.winMode === "relicrush") return "Relics: " + (cu.relicsClaimed || 0) + "/" + (cu.winTarget || 3);
    if (cu.winMode === "koth") return "Beacon: " + (cu.kothTurns || 0) + "/" + (cu.winTarget || 4) + " Turns";
    return cu.turnLimit ? ("Turn " + G.turn + "/" + cu.turnLimit) : ("Arcade · " + cu.name);
  }
  function customOpenHexNear(c, r) {
    let best = null, bestD = 1e9;
    for (const t of G.map) {
      if (!t || !TER[t.t] || TER[t.t].cost >= 9 || unitAt(t.c, t.r)) continue;
      const d = hexDist({ c, r }, t);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }
  async function fireCustomTriggers(evType, ctx) {
    if (!G || !G.custom || G.over || !Array.isArray(G.custom.triggers)) return;
    if (!G.custom.fired) G.custom.fired = {};
    for (const tr of G.custom.triggers) {
      if (G.over) return;
      if (!tr || tr.enabled === false) continue;
      if (tr.once !== false && G.custom.fired[tr.id]) continue;
      const w = tr.when || {};
      let match = false;
      if (evType === "turn" && w.type === "turn") {
        const tn = Math.max(1, w.turn | 0);
        match = tr.once !== false ? (G.turn === tn) : (G.turn >= tn && G.turn % tn === 0);
      } else if (evType === "hex_enter" && w.type === "hex_enter" && ctx) {
        match = ctx.c === (w.c | 0) && ctx.r === (w.r | 0);
      } else if (evType === "unit_die" && w.type === "unit_die" && ctx) {
        match = !!ctx.isBossOrEnemyHero;
      } else if (evType === "relic_claim" && w.type === "relic_claim") {
        match = true;
      }
      if (!match) continue;
      if (tr.once !== false) G.custom.fired[tr.id] = true;
      const th = tr.then || {};
      if (th.type === "spawn") {
        const count = Math.max(1, Math.min(4, th.count | 0));
        const sd = ["p", "e", "n"].includes(th.side) ? th.side : "e";
        const ut = UT[th.unitType] ? th.unitType : "shield";
        let spawned = 0;
        for (let k = 0; k < count; k++) {
          const sp = customOpenHexNear(th.c | 0, th.r | 0);
          if (!sp) break;
          const nu = makeUnit(sd, ut, sp.c, sp.r);
          if (nu) {
            if (ut === "trollking") nu.boss = true;
            if (ut === "peddler") nu.stock = peddlerStock();
            ring(sp.c, sp.r, sd === "p" ? "#88e6a8" : "#c79bf2");
            spawned++;
          }
        }
        if (spawned) {
          computeVis();
          log("<b>" + (tr.name || "Trigger") + ":</b> " + spawned + "× " + (UT[ut].names && (UT[ut].names[sd] || UT[ut].names.p || UT[ut].names.n) || ut) + " enters the table!", sd === "p" ? "good" : "warn");
        }
      } else if (th.type === "banner") {
        const msg = String(th.text || "A scenario event unfolds!");
        log("<b>" + (tr.name || "Event") + ":</b> " + msg, "quest");
        await banner(tr.name || "Scenario Event", msg, 1250);
      } else if (th.type === "gold") {
        const amt = Math.max(1, th.amount | 0);
        G.P.p.gold += amt;
        Snd.play("coin");
        log("<b>" + (tr.name || "Treasure") + ":</b> +" + amt + " gold granted!", "good");
      } else if (th.type === "relic") {
        const rk = RELICS[th.relic] ? th.relic : "sunblade";
        let t = tileAt(th.c | 0, th.r | 0);
        if (!t || !TER[t.t] || TER[t.t].cost >= 9) t = customOpenHexNear(th.c | 0, th.r | 0);
        if (t) {
          t.loot = rk;
          ring(t.c, t.r, "#f0d48e");
          floatText(t.c, t.r, RELICS[rk].name, "#f6dc98", true);
          log("<b>" + RELICS[rk].name + "</b> appears at (" + t.c + ", " + t.r + ")!", "good");
        }
      } else if (th.type === "weather") {
        const nw = BF_WEATHER[th.weather] ? th.weather : "storm";
        G.weatherMode = nw;
        setBattlefieldWeather(nw, true);
      } else if (th.type === "fog") {
        if (th.mode === "off") G.custom.fog = false;
        else if (th.mode === "on") G.custom.fog = true;
        else if (th.mode === "day") G.custom.lighting = "day";
        else if (th.mode === "night") G.custom.lighting = "night";
        computeVis();
        log("<b>" + (tr.name || "Atmosphere") + ":</b> Battlefield visibility shifts (" + th.mode + ").", "quest");
      } else if (th.type === "victory" || th.type === "defeat") {
        G.custom.endReason = String(th.text || (th.type === "victory" ? "Scenario victory triggered!" : "Scenario defeat triggered!"));
        await endGame(th.type === "victory" ? "p" : "e");
        return;
      }
    }
  }
  async function customTurnCheck() {
    if (!G || !G.custom || G.over) return;
    const cu = G.custom;
    if (cu.winMode === "survival" && G.turn > (cu.winTarget || 8)) {
      cu.endReason = "You held the Tavern through all " + (cu.winTarget || 8) + " turns!";
      await endGame("p");
      return;
    }
    if (cu.winMode === "koth") {
      const held = G.map.some((t) => t.obj && G.units.some((u) => u.side === "p" && u.c === t.c && u.r === t.r));
      if (held) {
        cu.kothTurns = (cu.kothTurns || 0) + 1;
        log("<b>King of the Hill:</b> Objective Beacon held (" + cu.kothTurns + "/" + (cu.winTarget || 4) + " turns).", "good");
        if (cu.kothTurns >= (cu.winTarget || 4)) {
          cu.endReason = "You held the Objective Beacon for " + cu.kothTurns + " turns!";
          await endGame("p");
          return;
        }
      }
    }
    if (cu.turnLimit > 0 && G.turn > cu.turnLimit) {
      cu.endReason = "Turn limit (" + cu.turnLimit + ") reached before the objective was completed.";
      await endGame("e");
      return;
    }
    await fireCustomTriggers("turn", { turn: G.turn });
  }
  function newCustomGame(rawSc, opts) {
    const sc = window.OnyxForge && window.OnyxForge.sanitizeScenario ? window.OnyxForge.sanitizeScenario(rawSc) : rawSc;
    const rr = sc.rules || {};
    idSeq = 1;
    setDims(sc.cols || 15, sc.rows || 17);
    const diff = DIFF[rr.diff] ? rr.diff : "adventurer";
    G = {
      v: 1, rv: 25, wx: wxSeed(), wxo: wxOpts(), weather: (rr.weather && BF_WEATHER[rr.weather]) ? rr.weather : "clear", weatherMode: rr.weather || "clear", cols: COLS, rows: ROWS, diff,
      turn: 1, side: "p", over: false, busy: false,
      mode: opts && opts.mode === "local" ? "local" : "ai", localSide: "p",
      map: [], units: [], P: {}, explored: [], log: [], quests: [],
      stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() },
      rumor: Math.floor(Math.random() * RUMORS.length)
    };
    if (COLS >= 19) G.grand = 1;
    G.fac = { p: FAC[rr.pFac] ? rr.pFac : myFac(), e: FAC[rr.eFac] ? rr.eFac : aiFac() };
    G.hcls = { p: myCls(), e: aiCls() };
    undoReset();
    const startG = rr.gold != null ? rr.gold : 80;
    const startP = rr.prov != null ? rr.prov : 25;
    G.P.p = { gold: startG, prov: startP, forge: false, hall: false, heroDown: 0, hero: null };
    G.P.e = { gold: startG, prov: startP, forge: false, hall: false, heroDown: 0, hero: null };
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = (sc.tiles && sc.tiles[r * COLS + c]) || ".";
        G.map.push({ c, r, t: TER[ch] ? ch : ".", owner: null, searched: false });
      }
    }
    for (const ov of (sc.overlays || [])) {
      const tile = tileAt(ov.c, ov.r);
      if (!tile) continue;
      if (ov.kind === "tav") tile.tav = true;
      else if (ov.kind === "beacon") tile.obj = true;
      else if (ov.kind === "shrine") { tile.t = "r"; tile.shrine = true; }
      else if (ov.kind === "road") tile.road = true;
    }
    G.explored = new Array(COLS * ROWS).fill(0);
    for (const u of (sc.units || [])) {
      if (!UT[u.type]) continue;
      const sd = ["p", "e", "n"].includes(u.side) ? u.side : "p";
      const nu = makeUnit(sd, u.type, u.c, u.r);
      if (!nu) continue;
      if (u.boss || u.type === "trollking") nu.boss = true;
      if (u.type === "hero" && G.P[sd] && !G.P[sd].hero) G.P[sd].hero = nu;
      if (u.type === "peddler") nu.stock = peddlerStock();
    }
    for (const rl of (sc.relics || [])) {
      const tile = tileAt(rl.c, rl.r);
      if (tile && RELICS[rl.relic]) tile.loot = rl.relic;
    }
    if (Array.isArray(rr.muts) && rr.muts.length) {
      G.muts = rr.muts.slice();
      if (G.muts.includes("gold_rush")) { G.P.p.gold += 40; G.P.e.gold += 40; }
      if (G.muts.includes("iron_heroes")) {
        for (const sd of ["p", "e"]) {
          const hh = G.P[sd] && G.P[sd].hero;
          if (hh) { hh.mhp += 8; hh.hp = hh.mhp; }
        }
      }
      if (G.muts.includes("swift_march")) {
        for (const u of G.units) {
          if (UT[u.type].bld) continue;
          u.buff.mv = (u.buff.mv || 0) + 1;
          u._mutT1mv = true;
        }
      }
      if (G.muts.includes("relic_hunt")) {
        const mid = Math.floor((ROWS - 1) / 2);
        const pool = ["sunblade", "aegis", "hawkeye", "lantern"];
        for (const pc of [Math.max(2, Math.floor(COLS * 0.25)), Math.min(COLS - 3, Math.floor(COLS * 0.75))]) {
          const sp = customOpenHexNear(pc, mid);
          if (sp) {
            const g = makeUnit("n", "guardian", sp.c, sp.r);
            if (g) equipRelic(g, pool[Math.floor(Math.random() * pool.length)], { noHeal: true });
          }
        }
      }
    }
    G.custom = {
      id: sc.id, name: sc.name, author: sc.author, desc: sc.desc,
      winMode: rr.winMode || "conquest", winTarget: rr.winTarget || 8,
      turnLimit: rr.turnLimit || 0, fog: rr.fog !== false, lighting: rr.lighting || "cycle",
      triggers: JSON.parse(JSON.stringify(sc.triggers || [])),
      fired: {}, relicsClaimed: 0, kothTurns: 0, endReason: "", scenario: sc
    };
    G.quests = [{ id: "custom", name: sc.name, desc: customObjectiveDesc(G.custom), reward: "Victory", done: false }];
  }
  window.OnyxForgeLaunch = async function (scenario, opts) {
    stopWatch();
    newCustomGame(scenario, opts || {});
    show(null);
    await boot(false);
  };

  async function start(diff, o) {
    stopWatch();
    if (o && o.ffa) newGame4(Object.assign({}, o, { diff }));
    else newGame(diff, o);
    G.mode = "ai"; G.localSide = "p"; show(null); await boot(false);
    if (G && G.ffa) log("<b>4-Player Free-For-All:</b> 4 rival realms clash — Last Tavern Standing wins!", "quest");
    if (G && Array.isArray(G.muts) && G.muts.length && window.OnyxDaily) {
      const names = G.muts.map((id) => (window.OnyxDaily.MUT_MAP[id] && window.OnyxDaily.MUT_MAP[id].name) || id);
      log("<b>Active Match Mutators:</b> " + names.join(" · ") + ".", "good");
    }
  }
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
    syncMinimapVis(true);
    lcSkin(isLC());
    sel = null; mode = null; reachInfo = null; tileInfo = null; panelTab = "train"; FX.float = []; FX.rings = []; FX.shots = []; FX.slashes = []; FX.ghosts = []; if (J) J.clear();
    $("#log").innerHTML = "";
    resize(); computeVis(); updateUI(); initialCam(); buildBoard();
    if (resumed) { log(`Welcome back. Turn ${G.turn}.`); await banner(`Turn ${G.turn}`, G.lc ? lcWho() : "Your move, adventurer", 900); return; }
    if (window.OnyxHall) OnyxHall.record("match");
    if (G.lc) { await lcBoot(); return; }
    if (G.custom) {
      await run(async () => {
        log("<b>" + G.custom.name + ".</b>" + (G.custom.desc ? ' <span class="rumor">' + G.custom.desc + "</span>" : ""));
        log("<b>Objective:</b> " + customObjectiveDesc(G.custom), "quest");
        await banner(G.custom.name, customObjectiveDesc(G.custom), 1400);
        await beginPlayerTurn(true);
      });
      return;
    }
    if (G.mission) {
      const D = mdef();
      await run(async () => {
        log(`<b>${D.name}.</b> <span class="rumor">${foeText(D.intro)}</span>`);
        log(`<b>Objective:</b> ${foeText(D.obj)}`, "quest");
        await banner(D.name, foeText(D.obj).split(". ")[0] + ".", 1700);
        await beginPlayerTurn(true);
      });
      return;
    }
    await run(async () => {
      await banner("Roll for initiative", DIFF[G.diff].name + " difficulty", 1000);
      let a, b;
      let initGuard = 0; // 7.5.1: bounded so a stuck RNG can never spin forever
      do { a = d20(); b = d20(); } while (a === b && ++initGuard < 64);
      if (a === b) b = a === 20 ? 19 : a + 1;
      await Dice.roll({ value: a, title: `Initiative · ${heroName("p")}`, line: `You rolled ${a}`, verdict: a > b ? "You act first" : "", kind: a > b ? "hit" : "check" });
      await Dice.roll({ value: b, title: `Initiative · ${heroName("e")}`, line: `They rolled ${b}`, verdict: b > a ? `${folk("e")} strikes first` : "You keep the first move", kind: "check", tint: [92, 60, 128], quick: true });
      log(`<span class="rumor">${RUMORS[G.rumor]}</span>`);
      if (b > a) { await enemyPhase(); if (G.over) return; }
      await beginPlayerTurn(true);
    });
  }


  // ================= OT² 4.0 (rules v16): match stats, damage types, Smithy upgrades, 3v1, Ben Hameen, Warrior Black Momba =================
  const rv16 = () => !!(G && G.rv >= 16);
  // rules v18 (4.2): turrets stay until destroyed (cooldown + a cap instead of a 4-turn timer); Last Call's 19 recruitable classes
  const rv18 = () => !!(G && G.rv >= 18);
  const turretMax = (u) => (G && G.lc && u.type !== "hero" ? 1 : 2);
  const turretCd = (u) => (G && G.lc && u.type !== "hero" ? 6 : 5);
  function dsc(t) {
    if (!t || !rv18()) return t;
    return String(t).replace("Lasts 4 turns; a new one replaces the old.", "Stays until destroyed. Up to " + (G.lc ? "2 (1 for a Mechanic troop)" : "2") + " at once; a new one past that replaces the oldest. 5-turn cooldown.").replace(" Lasts 4 turns.", " Stays until destroyed.").replace("then winds down.", "and stays until destroyed. Up to 2 at once, 5-turn cooldown.");
  }
  // ---- match stats: per seat, on the game state (old saves just start counting) ----
  function stOf(side) {
    if (!G || !side || side === "n" || !G.P || !G.P[side]) return null;
    G.st = G.st || {};
    return G.st[side] || (G.st[side] = { raised: 0, gin: 0, gout: 0, kills: 0, lost: 0, bld: 0, razed: 0, dmg: 0, enc: 0 });
  }
  const gIn = (side, n) => { const s = stOf(side); if (s && n > 0) s.gin += n; };
  const gOut = (side, n) => { const s = stOf(side); if (s && n > 0) s.gout += n; };
  function hasBoon(side, k) { const P = side && side !== "n" && G && G.P[side]; return !!P && (P.boon === k || (!!P.bb && P.bb.includes(k))); }
  // ---- damage types and resistances ----
  const DTN = { slash: "Slashing", pierce: "Piercing", blunt: "Blunt", fire: "Fire", frost: "Frost", light: "Lightning", holy: "Holy", shadow: "Shadow" };
  const DTK = ["slash", "pierce", "blunt", "fire", "frost", "light", "holy", "shadow"];
  const DTMAG = { fire: 1, frost: 1, light: 1, holy: 1, shadow: 1 };
  const dtName = (k) => (DTMAG[k] ? "Magic · " : "") + DTN[k];
  const DT_U = { shield: "slash", bow: "pierce", rider: "pierce", polearm: "pierce", forager: "blunt", cook: "blunt", brute: "blunt", siege: "blunt", flyer: "slash", sellsword: "slash", bouncer: "blunt", duelist: "slash", marksman: "pierce", axeman: "slash", ranger: "pierce", slinger: "blunt", skel: "slash", wolf: "pierce", troll: "blunt", trollking: "blunt", guardian: "blunt", wight: "frost", swolf: "pierce", sgolem: "blunt", cturret: "pierce", tower: "pierce", watch: "pierce", keep: "pierce", thorn: "pierce", bastion: "pierce", drum: "blunt", venom: "shadow", obelisk: "light", coil: "light", spire: "shadow", heart: "pierce", momba: "slash" };
  const DT_MAGE = { humans: "fire", elves: "frost", orcs: "light", undead: "shadow", dwarves: "fire", lizardfolk: "frost", dragonborn: "fire", goblins: "light" };
  const DT_HERO = { warrior: "slash", ranger: "pierce", healer: "holy", bard: "light", rogue: "pierce", summoner: "shadow", artificer: "fire" };
  const ABDT = { backstab: "pierce", assassinate: "pierce", pilfer: "pierce", chord: "light", spiritstorm: "shadow", bomb: "fire", frailty: "shadow" };
  let curDT = null, curDTu = null; // a hero ability that is resolving sets its own type
  function dtOf(a, o) {
    if (o && o.dt) return o.dt;
    if (curDT && a === curDTu) return curDT;
    { const x = lcDT(a); if (x) return x; }
    const c = a.type === "hero" ? clsOf(a.side) : null;
    if (a.type === "mage" || c === "mage") return ((rv21() || (G && G.story)) && a.elem && DTMAG[a.elem]) ? a.elem : (DT_MAGE[facOf(a.side)] || "fire");
    if (c) return DT_HERO[c] || "slash";
    if (a.type === "bow" && facOf(a.side) === "orcs") return "slash"; // thrown axes
    return DT_U[a.type] || (UT[a.type] && UT[a.type].magic ? "fire" : "slash");
  }
  // -1 resists (about -25%), +1 weak (about +25%)
  const RES_U = {
    shield: { slash: -1, blunt: 1 }, polearm: { pierce: -1, slash: 1 }, bow: { slash: 1 }, mage: { slash: 1, light: -1 }, rider: { slash: -1, pierce: 1 }, flyer: { pierce: 1, light: 1 },
    brute: { blunt: -1, pierce: 1 }, siege: { pierce: -1, slash: -1, blunt: 1, fire: 1 }, cook: { fire: -1 }, axeman: { blunt: 1 }, ranger: { slash: 1 }, slinger: { slash: 1 },
    troll: { blunt: -1, fire: 1 }, trollking: { blunt: -1, fire: 1 }, wolf: { fire: 1 }, swolf: { fire: 1, holy: 1 }, wight: { pierce: -1, slash: -1, holy: 1, fire: 1 },
    skel: { pierce: -1, blunt: 1, holy: 1 }, sgolem: { slash: -1, pierce: -1, light: 1 }, cturret: { pierce: -1, light: 1, blunt: 1 }, momba: { slash: -1, pierce: -1, frost: 1 },
  };
  const RES_BLD = { pierce: -1, slash: -1, blunt: 1, fire: 1 };
  const RES_F = { humans: { holy: -1, shadow: 1 }, elves: { frost: -1, shadow: 1 }, orcs: { blunt: -1, frost: 1 }, undead: { shadow: -1, holy: 1 }, dwarves: { fire: -1, light: 1 }, lizardfolk: { shadow: -1, frost: 1 }, dragonborn: { fire: -1, frost: 1 }, goblins: { light: -1, blunt: 1 } };
  const RES_C = { warrior: { slash: -1, blunt: 1 }, mage: { fire: -1, pierce: 1 }, healer: { holy: -1, shadow: 1 }, rogue: { pierce: -1, blunt: 1 }, summoner: { shadow: -1, holy: 1 }, artificer: { light: -1, blunt: 1 } };
  function resOf(u) {
    const o = {};
    const add = (m) => { if (m) for (const k in m) o[k] = (o[k] || 0) + m[k]; };
    if (isBld(u)) add(RES_BLD);
    else {
      add(RES_U[u.type]);
      if (u.type === "hero") add(RES_C[clsOf(u.side)]);
      if (u.side !== "n" && !SUMT[u.type] && u.type !== "momba") add(RES_F[facOf(u.side)]);
    }
    for (const k in o) o[k] = Math.max(-1, Math.min(1, o[k]));
    return o;
  }
  // Smithy upgrades: P.sup[type] = { a: attack tier, d: armor tier, r: damage type, rt: resistance tier }
  const SUPC = [[40, 0], [70, 10], [110, 20]], SUPR = ["I", "II", "III"];
  const upOf = (u) => (rv16() && u && u.side !== "n" && G.P[u.side] && G.P[u.side].sup && G.P[u.side].sup[u.type]) || null;
  function dmgMult(a, d, o) {
    const dt = dtOf(a, o), L = resOf(d)[dt] || 0;
    let m = L < 0 ? 0.75 : L > 0 ? 1.25 : 1;
    const U = upOf(d); if (U && U.rt && U.r === dt) m -= 0.1 * U.rt;
    m = Math.max(0.45, m);
    return { m, dt, tag: m < 1 ? "resist" : m > 1 ? "weak" : null };
  }
  function supLine(u) {
    const U = upOf(u); if (!U) return "";
    const t = [];
    if (U.a) t.push("Attack " + SUPR[U.a - 1]); if (U.d) t.push("Armor " + SUPR[U.d - 1]); if (U.rt) t.push(DTN[U.r] + " ward " + SUPR[U.rt - 1]);
    return t.join(", ");
  }
  function dtLine(u) {
    if (!rv16()) return "";
    const R0 = resOf(u), res = DTK.filter((k) => R0[k] < 0).map((k) => DTN[k]), wk = DTK.filter((k) => R0[k] > 0).map((k) => DTN[k]);
    const B = ub(u.side, u.type), s = supLine(u);
    return (B.atk && B.dmg ? "<b>Deals:</b> " + dtName(dtOf(u)) + ". " : "") + (res.length ? "<b>Resists:</b> " + res.join(", ") + " (-25%). " : "") + (wk.length ? "<b>Weak to:</b> " + wk.join(", ") + " (+25%). " : "") + (s ? "<b>Smithy:</b> " + s + "." : "");
  }
  function supTypes(side) { const L = roster(side).filter((t) => t !== "forager"); return ["hero"].concat(L.filter((t) => t !== "hero")); }
  function supCost(side, type, k) { const U = (G.P[side].sup || {})[type] || {}, n = (k === "a" ? U.a : k === "d" ? U.d : U.rt) || 0; return n >= 3 ? null : SUPC[n]; }
  function buySup(side, type, k, dt) {
    const P = G.P[side]; if (!rv16() || !hasForge(side)) return false;
    const c = supCost(side, type, k); if (!c || !canAfford(side, c)) return false;
    P.sup = P.sup || {}; const U = P.sup[type] || (P.sup[type] = {});
    if (k === "r") { if (U.r && dt && U.r !== dt) return false; U.r = U.r || dt || "slash"; U.rt = (U.rt || 0) + 1; } else U[k] = (U[k] || 0) + 1;
    P.gold -= c[0]; P.prov -= c[1]; gOut(side, c[0]);
    rec({ type: "sup", side, typ: type, k, dt: U.r });
    if (sideFriend(side)) { if (window.OnyxHall) OnyxHall.record("smithy", { type, k }); Snd.play("build"); const s = heart(side); if (s) ring(s.c, s.r, "#f0d48e"); log("The Smithy upgrades your <b>" + nameFor(UT[type], side) + "s</b>: " + (k === "a" ? "Attack " + SUPR[U.a - 1] : k === "d" ? "Armor " + SUPR[U.d - 1] : DTN[U.r] + " ward " + SUPR[U.rt - 1]) + ".", "good"); }
    return true;
  }
  let supSel = null, supDT = "slash";
  function smithyHTML(side) {
    if (!rv16()) return "";
    const P = G.P[side];
    let h = '<p class="c-group">Smithy upgrades</p>';
    if (!hasForge(side)) return h + '<p class="hint">Build a <b>Smithy</b> to buy Attack, Armor and Resistance upgrades for each troop type.</p>';
    const T = supTypes(side); if (!supSel || !T.includes(supSel)) supSel = T[0];
    h += '<div class="sup-types">' + T.map((t) => '<button class="sup-t' + (t === supSel ? " on" : "") + '" data-act="supsel-' + t + '">' + tokenImg(side, t) + "<span>" + (t === "hero" ? "Hero" : nameFor(UT[t], side)) + "</span></button>").join("") + "</div>";
    const U = (P.sup || {})[supSel] || {};
    if (U.r) supDT = U.r;
    const row = (k, name, desc) => { const c = supCost(side, supSel, k), n = (k === "a" ? U.a : k === "d" ? U.d : U.rt) || 0, ok = !!c && canAfford(side, c) && !G.busy && G.side === side;
      return '<button class="card sup-card" data-act="sup-' + k + '" ' + (ok ? "" : "disabled") + '><span class="tok hall-ic">' + icon("hall") + '</span><span class="c-name">' + name + " " + (n ? SUPR[n - 1] : "") + '</span><span class="c-cost">' + (c ? costTxt(c) : "Max") + '</span><span class="c-desc">' + desc + "</span></button>"; };
    h += '<div class="cards">' + row("a", "Attack", "+1 to hit per tier, +1 damage at tiers I and III.") + row("d", "Armor", "Each hit on them deals 1 less per tier (never below 1).") + row("r", "Ward", "Takes 10% less " + DTN[supDT] + " damage per tier.") + "</div>";
    if (!U.r) h += '<div class="sup-dts">' + DTK.map((k) => '<button class="sup-dt' + (k === supDT ? " on" : "") + '" data-act="supdt-' + k + '">' + DTN[k] + "</button>").join("") + "</div>";
    return h;
  }
  function aiV4(side) {
    if (!rv16()) return;
    const P = G.P[side];
    if (P.mb && P.gold >= 140) mombaRespawn(side);
    if (!P.forge || P.gold < 90) return;
    const cnt = {}; for (const u of G.units) if (u.side === side && !isBld(u) && u.type !== "forager") cnt[u.type] = (cnt[u.type] || 0) + 1;
    const best = Object.keys(cnt).filter((t) => t === "hero" || roster(side).includes(t)).sort((a, b) => cnt[b] - cnt[a])[0];
    if (!best) return;
    const U = (P.sup || {})[best] || {}, k = (U.a || 0) <= (U.d || 0) ? "a" : "d";
    const c = supCost(side, best, k); if (c && P.gold - c[0] >= 50) buySup(side, best, k);
    else if ((U.a || 0) >= 2 && (U.d || 0) >= 2 && P.gold >= 160) { const fe = order().find((s) => team(s) !== team(side) && !isOut(s)); buySup(side, best, "r", DT_MAGE[facOf(fe)] || "slash"); }
  }
  // ---- neutrals: placement around the middle of the table ----
  function freeAround(c0, r0, maxd, avoid) {
    for (let d = 0; d <= (maxd || 4); d++) {
      const opts = G.map.filter((t) => hexDist(t, { c: c0, r: r0 }) === d && TER[t.t].cost < 9 && !unitAt(t.c, t.r) && !(avoid && avoid(t)));
      if (opts.length) return opts[Math.floor(Math.random() * opts.length)];
    }
    return null;
  }
  // ---- 4.4 Tavern update (rules v19): The Na'Coby, tavern tiers, neutral taverns, Buy a Round, Tavern Brawl ----
  const rv19 = () => !!(G && G.rv >= 19 && !G.lc);
  // 5.2: XCOM 2-style Overwatch (OT² rules v20, Last Call rules v19; old saves remain untouched)
  const rvOW = () => !!(G && (G.lc ? G.rv >= 19 : G.rv >= 20));
  // 5.3: Up-Front Mage Element Specialization (OT² rules v21; Last Call stays v19; old saves untouched)
  const rv21 = () => !!(G && !G.lc && G.rv >= 21);
  // 5.5: Center Moss Troll returns, The Na'Coby removed (OT² rules v22; Last Call stays v19; old saves untouched)
  const rv22 = () => !!(G && !G.lc && G.rv >= 22);
  // 6.3 (rules v23): Grand Realm (19x23), Unit-Held Relics & Drop-on-Death Loot, 4 Neutral NPCs (non-building)
  const rv23 = () => !!(G && !G.lc && G.rv >= 23);
  const rv24 = () => !!(G && !G.lc && G.rv >= 24);
  // 7.9.6 (rules v25): Ben Hameen retired; Last Call stays v19; old saves untouched
  const rv25 = () => !!(G && !G.lc && G.rv >= 25);
  const RELICS = {
    sunblade:   { name: "Sunforged Blade",  kind: "Weapon", desc: "+2 Damage, +1 to Hit", atk: 1, dmg: 2, price: 55, col: "#f0d48e" },
    hawkeye:    { name: "Hawk-Eye Scope",   kind: "Item",   desc: "+1 Range (ranged) or +1 to Hit (melee), +1 Sight", sight: 1, price: 45, col: "#a8e6c0" },
    aegis:      { name: "Aegis Charm",      kind: "Item",   desc: "+2 Armor, +4 Max HP", ac: 2, hp: 4, price: 50, col: "#d9b566" },
    haste:      { name: "Haste Draught",    kind: "Tonic",  desc: "+1 Move permanently", mv: 1, price: 40, col: "#88e6a8" },
    trollblood: { name: "Trollblood Vial",  kind: "Tonic",  desc: "Regenerate 3 HP at start of your turn", regen: 3, price: 45, col: "#6ed494" },
    lantern:    { name: "Wayfarer Lantern", kind: "Item",   desc: "+2 Sight, +1 Armor in forest/hills", sight: 2, price: 40, col: "#f6dc98" },
  };
  let npcPickUid = null;
  function equipRelic(u, rKey, opts) {
    if (!u || !RELICS[rKey]) return null;
    const prev = u.relic && RELICS[u.relic] ? u.relic : null;
    if (prev && RELICS[prev].hp) {
      u.mhp = Math.max(1, u.mhp - RELICS[prev].hp);
      u.hp = Math.min(u.mhp, u.hp);
    }
    u.relic = rKey;
    if (RELICS[rKey].hp) {
      u.mhp += RELICS[rKey].hp;
      if (opts && opts.noHeal) u.hp = u.mhp;
      else u.hp = Math.min(u.mhp, u.hp + RELICS[rKey].hp);
    }
    return prev;
  }
  function dropRelicOnDeath(d) {
    const rKey = d.relic;
    if (!rKey || !RELICS[rKey]) return;
    if (RELICS[rKey].hp) { d.mhp = Math.max(1, d.mhp - RELICS[rKey].hp); d.hp = Math.min(d.mhp, d.hp); }
    delete d.relic;
    let t = tileAt(d.c, d.r);
    if (t && t.loot) {
      const alt = nbrs(d.c, d.r).map(([nc, nr]) => tileAt(nc, nr)).find((x) => x && TER[x.t].cost < 9 && !x.loot);
      if (alt) t = alt;
    }
    if (t) {
      t.loot = rKey;
      if (isFriend(d) || seen(t.c, t.r)) {
        ring(t.c, t.r, "#f0d48e");
        floatText(t.c, t.r, RELICS[rKey].name, "#f6dc98");
        log(`<b>${RELICS[rKey].name}</b> drops onto the hex!`, "good");
      }
    }
  }
  function pickupLoot(u) {
    if (!u || u.side === "n" || isBld(u) || isCamp(u) || !G.units.includes(u)) return false;
    const t = tileAt(u.c, u.r);
    if (!t || !t.loot || !RELICS[t.loot]) return false;
    const newKey = t.loot;
    const prev = equipRelic(u, newKey);
    if (prev) t.loot = prev; else delete t.loot;
    if (unitSeen(u) || isFriend(u)) {
      ring(u.c, u.r, "#f0d48e");
      if (J && J.ring) { const Q = center(u.c, u.r); J.ring(Q.x, Q.y, "#f0d48e", 36, { double: true }); } // 7.1
      floatText(u.c, u.r, RELICS[newKey].name, "#f6dc98", true);
      Snd.play("coin");
      if (isFriend(u) && window.OnyxHall) OnyxHall.record("relic", { key: newKey });
      if (u.type === "hero" && hasPerk(u, "forager") && G.P[u.side]) { G.P[u.side].gold += 8; gIn(u.side, 8); floatText(u.c, u.r, "+8g Forager", "#f3cf68"); }
      log(`<b>${uname(u)}</b> claims <b>${RELICS[newKey].name}</b> (${RELICS[newKey].desc})${prev ? `, leaving ${RELICS[prev].name} on the hex` : ""}.`, isFriend(u) ? "good" : "warn");
    }
    computeVis();
    return true;
  }
  function npcSpot(prefC, prefR, minBaseDist) {
    const hearts = G.units.filter((u) => u.type === "heart");
    let best = null, bestD = 1e9;
    for (const t of G.map) {
      if (TER[t.t].cost >= 9 || t.t === "g" || t.t === "G" || t.tav || unitAt(t.c, t.r)) continue;
      if (hearts.some((h) => hexDist(h, t) < (minBaseDist || 4))) continue;
      const d = hexDist({ c: prefC, r: prefR }, t) + (t.t === "." || t.t === "r" || t.t === "h" ? 0 : 0.4);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }
  function peddlerStock() {
    const pool = ["sunblade", "hawkeye", "aegis", "lantern"];
    const i1 = Math.floor(Math.random() * pool.length);
    const k1 = pool.splice(i1, 1)[0];
    const k2 = pool[Math.floor(Math.random() * pool.length)];
    return [{ key: k1, price: RELICS[k1].price }, { key: k2, price: RELICS[k2].price }];
  }
  function placeNPCs() {
    if (!rv23() || G.mission) return;
    const mid = Math.floor((ROWS - 1) / 2);
    const midC = Math.floor((COLS - 1) / 2);
    const gRelics = ["sunblade", "aegis", "hawkeye"];
    const spawnGuard = (pc, pr, forcedRelic) => {
      const sp = npcSpot(pc, pr, 4); if (!sp) return null;
      const u = makeUnit("n", "guardian", sp.c, sp.r);
      equipRelic(u, forcedRelic || gRelics[Math.floor(Math.random() * gRelics.length)], { noHeal: true });
      return u;
    };
    const spawnPeace = (type, pc, pr) => {
      const sp = npcSpot(pc, pr, 4); if (!sp) return null;
      const extra = { peace: -1, npc: type };
      if (type === "peddler") extra.stock = peddlerStock();
      if (type === "sage") extra.blessedBy = [];
      return makeUnit("n", type, sp.c, sp.r, extra);
    };
    // 7.9 (rules v24): mirrored, equidistant Relic Guardians with a split relic pool
    if (rv24()) {
      const pool = ["sunblade", "aegis", "hawkeye", "lantern"];
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      let pi = 0;
      const nextRelic = () => pool[pi++ % pool.length];
      const spawnMirroredGuards = (pc, pr) => {
        const g1 = spawnGuard(pc, pr, nextRelic());
        const mc = g1 ? (COLS - 1 - g1.c) : (COLS - 1 - pc);
        const mr = g1 ? (ROWS - 1 - g1.r) : (ROWS - 1 - pr);
        const hearts = G.units.filter((u) => u.type === "heart");
        let g2 = null;
        if (g1 && hearts.length === 2) {
          const d0 = hexDist(g1, hearts[0]), d1 = hexDist(g1, hearts[1]);
          let best = null, bestS = 1e9;
          for (const t of G.map) {
            if (TER[t.t].cost >= 9 || t.t === "g" || t.t === "G" || t.tav || unitAt(t.c, t.r)) continue;
            if (hearts.some((h) => hexDist(h, t) < 4)) continue;
            const s = Math.abs(hexDist(t, hearts[0]) - d1) * 10 + Math.abs(hexDist(t, hearts[1]) - d0) * 10 + hexDist({ c: mc, r: mr }, t);
            if (s < bestS) { bestS = s; best = t; }
          }
          if (best) {
            g2 = makeUnit("n", "guardian", best.c, best.r);
            equipRelic(g2, nextRelic(), { noHeal: true });
          }
        }
        if (!g2) g2 = spawnGuard(mc, mr, nextRelic());
        return [g1, g2];
      };
      const is4P = !!(G.ffa || (G.order && G.order.length >= 4));
      if (G.epic) {
        if (is4P) {
          spawnMirroredGuards(5, mid);
          spawnPeace("peddler", midC, mid - 4);
          spawnPeace("alchemist", midC, mid + 4);
          spawnPeace("sage", midC, mid);
          const relicSpots = [
            ["sunblade", 6, mid - 3],
            ["hawkeye", COLS - 7, mid - 3],
            ["aegis", 6, mid + 3],
            ["haste", COLS - 7, mid + 3],
          ];
          for (const [rk, rc, rr] of relicSpots) { const sp = npcSpot(rc, rr, 4); if (sp && !sp.loot) sp.loot = rk; }
        } else {
          spawnMirroredGuards(5, mid - 4);
          spawnPeace("peddler", COLS - 6, mid - 4);
          spawnPeace("alchemist", 5, mid + 4);
          spawnPeace("sage", midC, mid);
          const relicSpots = [
            ["sunblade", 6, mid - 2],
            ["hawkeye", COLS - 7, mid + 2],
            ["trollblood", midC, mid - 5],
            ["lantern", midC, mid + 5],
          ];
          for (const [rk, rc, rr] of relicSpots) { const sp = npcSpot(rc, rr, 4); if (sp && !sp.loot) sp.loot = rk; }
        }
      } else if (G.grand) {
        if (is4P) {
          spawnMirroredGuards(4, mid);
          spawnPeace("peddler", midC, mid - 3);
          spawnPeace("alchemist", midC, mid + 3);
          spawnPeace("sage", midC, mid);
        } else {
          spawnMirroredGuards(4, mid - 2);
          spawnPeace("peddler", COLS - 5, mid - 2);
          spawnPeace("alchemist", 4, mid + 2);
          spawnPeace("sage", midC, mid);
        }
      } else if (is4P) {
        spawnMirroredGuards(3, mid);
        const peaceful = ["peddler", "alchemist", "sage"];
        spawnPeace(peaceful[Math.floor(Math.random() * peaceful.length)], midC, mid);
      } else {
        spawnMirroredGuards(2, Math.max(2, mid - 2));
        const peaceful = ["peddler", "alchemist", "sage"];
        spawnPeace(peaceful[Math.floor(Math.random() * peaceful.length)], midC, mid);
      }
      return;
    }
    if (G.epic) {
      spawnGuard(5, mid - 4);
      spawnPeace("peddler", COLS - 6, mid + 4);
      spawnPeace("alchemist", 5, mid + 4);
      spawnPeace("sage", COLS - 6, mid - 4);
      const relicSpots = [
        ["sunblade", 6, mid - 2],
        ["hawkeye", COLS - 7, mid - 2],
        ["aegis", 6, mid + 2],
        ["haste", COLS - 7, mid + 2],
        ["trollblood", Math.floor(COLS / 2), mid - 5],
        ["lantern", Math.floor(COLS / 2), mid + 5],
      ];
      for (const [rk, rc, rr] of relicSpots) {
        const sp = npcSpot(rc, rr, 4);
        if (sp && !sp.loot) sp.loot = rk;
      }
    } else if (G.grand) {
      spawnGuard(4, mid - 2);
      spawnPeace("peddler", COLS - 5, mid + 2);
      spawnPeace("alchemist", 4, mid + 3);
      spawnPeace("sage", COLS - 5, mid - 3);
    } else {
      spawnGuard(2, Math.max(2, mid - 2));
      const peaceful = ["peddler", "alchemist", "sage"];
      spawnPeace(peaceful[Math.floor(Math.random() * peaceful.length)], COLS - 3, Math.min(ROWS - 3, mid + 2));
    }
  }
  function adjNPCUnits(npc, side) {
    const list = G.units.filter((u) => u.side === side && !isBld(u) && !isCamp(u) && hexDist(u, npc) === 1);
    list.sort((a, b) => (b.type === "hero" ? 1 : 0) - (a.type === "hero" ? 1 : 0));
    return list;
  }
  function npcPanel(u) {
    const my = me(), myTurn = G.side === my && !G.busy, P = G.P[my];
    const adj = adjNPCUnits(u, my);
    let target = adj.find((x) => x.id === npcPickUid) || adj[0] || null;
    if (target) npcPickUid = target.id;
    let h = `<div class="p-head">${tokenImg("m", u.type)}<div><h3>${uname(u)}</h3><p class="sub role-line">${roleTxt(u)}${ownerPillHTML(u)}</p><p class="sub">Peaceful Neutral NPC</p></div></div><p class="sub">${UT[u.type].desc}</p>`;
    if (!adj.length) {
      h += `<div class="npc-card"><p class="sub">Move any non-building unit adjacent to <b>${uname(u)}</b> to interact.</p></div>`;
      return h;
    }
    h += `<div class="npc-card"><p class="npc-who">For unit: <b>${uname(target)}</b> (${target.hp}/${target.mhp} HP${target.relic && RELICS[target.relic] ? ` · holds ${RELICS[target.relic].name}` : ""})</p>`;
    if (adj.length > 1) {
      h += `<div class="acts">${adj.map((x) => `<button data-act="npc-pick-${x.id}" ${x.id === target.id ? "disabled" : ""}>${uname(x)}<small>${x.id === target.id ? "Selected" : "Switch"}</small></button>`).join("")}</div>`;
    }
    const acts = [];
    if (u.npc === "peddler") {
      const stock = u.stock || [];
      if (!stock.length) h += `<p class="sub">Sold out — the Peddler's pack is empty.</p>`;
      stock.forEach((it, idx) => {
        const RL = RELICS[it.key]; if (!RL) return;
        const ok = myTurn && P && P.gold >= it.price;
        acts.push(`<button data-act="npc-buy-${idx}-${target.id}" ${ok ? "" : "disabled"} title="${RL.desc}">Buy ${RL.name}<small>${it.price}g · ${RL.desc}</small></button>`);
      });
    } else if (u.npc === "alchemist") {
      const offers = [
        { k: "haste", name: "Haste Draught", price: 40, desc: "+1 Move permanently" },
        { k: "trollblood", name: "Trollblood Vial", price: 45, desc: "Regen 3 HP / turn" },
        { k: "salve", name: "Healing Salve", price: 15, desc: "Restore +10 HP now", needHurt: true },
      ];
      for (const o of offers) {
        const hurtOk = !o.needHurt || target.hp < target.mhp;
        const ok = myTurn && P && P.gold >= o.price && hurtOk;
        acts.push(`<button data-act="npc-alc-${o.k}-${target.id}" ${ok ? "" : "disabled"} title="${o.desc}">${o.name}<small>${o.price}g · ${!hurtOk ? "Full HP" : o.desc}</small></button>`);
      }
    } else if (u.npc === "sage") {
      const used = Array.isArray(u.blessedBy) && u.blessedBy.includes(my);
      if (used) h += `<p class="sub">The Wayfarer Sage has already blessed your army.</p>`;
      else acts.push(`<button data-act="npc-sage-${target.id}" ${myTurn ? "" : "disabled"}>Receive Blessing<small>Free · +60 Hero XP, 6-hex reveal, +2 Armor (2t)</small></button>`);
    }
    if (acts.length) h += `<div class="acts${acts.length > 2 ? " many" : ""}">${acts.join("")}</div>`;
    h += `</div>`;
    return h;
  }
  function npcBuyRelic(side, npc, idx, uid) {
    if (!rv23() || !npc || npc.npc !== "peddler" || !npc.stock || !npc.stock[idx]) return false;
    const u = byId(uid), P = G.P[side];
    if (!u || u.side !== side || isBld(u) || isCamp(u) || hexDist(u, npc) !== 1 || !P) return false;
    const item = npc.stock[idx], RL = RELICS[item.key];
    if (!RL || P.gold < item.price) return false;
    P.gold -= item.price; gOut(side, item.price);
    const prev = equipRelic(u, item.key);
    if (prev) { const t = tileAt(u.c, u.r); if (t) t.loot = prev; }
    npc.stock.splice(idx, 1);
    ring(u.c, u.r, "#f0d48e"); if (J && J.trade) { const Q = center(u.c, u.r); J.trade(Q.x, Q.y, "peddler"); } floatText(u.c, u.r, RL.name, "#f6dc98", true); Snd.play("coin");
    if (sideFriend(side) && window.OnyxHall) OnyxHall.record("trade", { npc: "peddler" });
    log(`<b>${uname(u)}</b> buys <b>${RL.name}</b> from the Wandering Peddler for ${item.price} gold.`, "good");
    computeVis();
    return true;
  }
  function npcBuyAlchemist(side, npc, kind, uid) {
    if (!rv23() || !npc || npc.npc !== "alchemist") return false;
    const u = byId(uid), P = G.P[side];
    if (!u || u.side !== side || isBld(u) || isCamp(u) || hexDist(u, npc) !== 1 || !P) return false;
    if (kind === "salve") {
      if (P.gold < 15 || u.hp >= u.mhp) return false;
      P.gold -= 15; gOut(side, 15);
      const amt = Math.min(10, u.mhp - u.hp);
      heal(u, amt, true); ring(u.c, u.r, "#88e6a8"); if (J && J.trade) { const Q = center(u.c, u.r); J.trade(Q.x, Q.y, "alchemist"); } Snd.play("heal");
      if (sideFriend(side) && window.OnyxHall) OnyxHall.record("trade", { npc: "alchemist" });
      log(`<b>${uname(u)}</b> drinks a <b>Healing Salve</b> from the Hedge Alchemist (+${amt} HP).`, "good");
      return true;
    }
    const price = kind === "haste" ? 40 : kind === "trollblood" ? 45 : 0;
    const RL = RELICS[kind];
    if (!price || !RL || P.gold < price) return false;
    P.gold -= price; gOut(side, price);
    const prev = equipRelic(u, kind);
    if (prev) { const t = tileAt(u.c, u.r); if (t) t.loot = prev; }
    ring(u.c, u.r, "#88e6a8"); if (J && J.trade) { const Q = center(u.c, u.r); J.trade(Q.x, Q.y, "alchemist"); } floatText(u.c, u.r, RL.name, "#f6dc98", true); Snd.play("coin");
    if (sideFriend(side) && window.OnyxHall) OnyxHall.record("trade", { npc: "alchemist" });
    log(`<b>${uname(u)}</b> claims <b>${RL.name}</b> from the Hedge Alchemist for ${price} gold.`, "good");
    computeVis();
    return true;
  }
  function npcSageBless(side, npc, uid) {
    if (!rv23() || !npc || npc.npc !== "sage") return false;
    const u = byId(uid);
    if (!u || u.side !== side || isBld(u) || isCamp(u) || hexDist(u, npc) !== 1) return false;
    if (!Array.isArray(npc.blessedBy)) npc.blessedBy = [];
    if (npc.blessedBy.includes(side)) return false;
    npc.blessedBy.push(side);
    grantXP(side, 60);
    u.sageAc = 2;
    for (const t of G.map) if (hexDist(t, npc) <= 6) { const k = key(t.c, t.r); G.explored[k] = 1; vis[k] = 1; }
    fogDirty = true;
    ring(npc.c, npc.r, "#f0d48e"); ring(u.c, u.r, "#88e6a8");
    if (J && J.trade) { const Q = center(npc.c, npc.r); J.trade(Q.x, Q.y, "sage"); }
    floatText(u.c, u.r, "+60 XP · +2 AC", "#f6dc98", true); Snd.play("level");
    if (sideFriend(side) && window.OnyxHall) OnyxHall.record("trade", { npc: "sage" });
    log(`<b>Wayfarer Sage</b> blesses ${uname(u)}: <b>+60 Hero XP</b>, wide fog reveal, and <b>+2 Armor</b> for 2 turns!`, "good");
    return true;
  }
  const MAGE_ELEMS = ["fire", "frost", "light", "holy", "shadow"];
  const ELEM_COL = { fire: "#f4c868", frost: "#8ce6ff", light: "#d6c4ff", holy: "#fff4cf", shadow: "#b88cf0" };
  const ELEM_RGB = { fire: "255,214,120", frost: "136,236,255", light: "214,196,255", holy: "255,244,196", shadow: "184,140,240" };
  const EKEY = "onyx-hero-elem";
  let trainMageElem = "fire";
  function myHeroElem() { try { const v = localStorage.getItem(EKEY); if (MAGE_ELEMS.includes(v)) return v; } catch (e) {} return "fire"; }
  function setHeroElem(v) { if (!MAGE_ELEMS.includes(v)) return; try { localStorage.setItem(EKEY, v); } catch (e) {} renderFacPicks(); }
  function aiPickElem(side) {
    // smartly counter opponent faction weakness when possible, otherwise vary casters
    const foeSide = order().find((s) => team(s) !== team(side));
    const foeFac = foeSide ? facOf(foeSide) : null;
    const rf = foeFac && RES_F[foeFac] ? RES_F[foeFac] : null;
    const weak = rf ? MAGE_ELEMS.filter((k) => rf[k] > 0) : [];
    if (weak.length && Math.random() < 0.72) return weak[(Math.random() * weak.length) | 0];
    const ok = rf ? MAGE_ELEMS.filter((k) => !(rf[k] < 0)) : MAGE_ELEMS;
    const pool = ok.length ? ok : MAGE_ELEMS;
    return pool[(Math.random() * pool.length) | 0];
  }
  function canOverwatch(u) {
    if (!rvOW() || !u || u.acted || u.stun || u.ow || isBld(u) || isCamp(u) || u.side === "n" || u.peace) return false;
    const S = st(u); if (!S || !S.atk || S.atk <= 0) return false;
    if (G.lc && typeof lcUsesAmmo === "function" && lcUsesAmmo(u, { c: u.c, r: u.r, side: "e", type: "sellsword" }) && (G.P[u.side].ammo || 0) < 1) return false;
    return true;
  }
  function owCanSee(w, p) {
    if (!G || !w || !p) return false;
    if (G.lc && typeof needsLOS === "function" && needsLOS(w) && hexDist(w, p) > 1 && !lcLOS(w, p)) return false;
    const wt = team(w.side);
    for (const f of G.units) {
      if (team(f.side) !== wt || f.peace) continue;
      const sight = st(f).sight || 4;
      if (hexDist(f, p) <= sight) return true;
    }
    return false;
  }
  function owCanTrigger(w, mover, p) {
    if (!rvOW() || !w || !w.ow || w.stun || !G.units.includes(w) || !mover || !G.units.includes(mover)) return false;
    if (team(w.side) === team(mover.side) || mover.tw || mover.peace || isCamp(mover) || mover.side === "n") return false;
    if (mover.hid && hidFrom(mover, team(w.side))) return false;
    const t = tileAt(p.c, p.r);
    if (facOf(mover.side) === "elves" && !isBld(mover) && hexDist(w, p) > 2 && t && t.t === "f") return false;
    if (hexDist(w, p) > effRange(w)) return false;
    if (!owCanSee(w, p)) return false;
    if (G.lc && typeof lcUsesAmmo === "function" && lcUsesAmmo(w, mover) && (G.P[w.side].ammo || 0) < 1) return false;
    return true;
  }
  function armOverwatch(u, fromReplay) {
    if (!u || !G.units.includes(u)) return;
    u.moved = true; u.acted = true; u.ow = 1;
    if (!fromReplay) rec({ type: "ow", id: u.id });
    if (unitSeen(u)) {
      Snd.play("select");
      ring(u.c, u.r, "#f0d48e");
      floatText(u.c, u.r, "OVERWATCH", "#f0d48e");
    }
    if (isFriend(u) || unitSeen(u)) log(`${uname(u)} enters <b>Overwatch</b>.`, isFriend(u) ? "good" : "warn");
  }
  const NACN = "The Na'Coby";
  const NACDESC = "A venom-sworn wanderer of the serpent road. Nobody controls him and nothing can hurt him: every round he roams the table on his own, drifting toward pieces, and never steps into a Tavern or a keep. When he ends next to a piece, or a piece moves next to him, it rolls a d20 (once per piece): 1-10 <b>Venom Claim</b> (the piece turns hostile and fights for him until its owner calls it home: attack it and roll 11-20 to get it back at half HP; heroes are only venom-struck to half HP), 11-20 <b>Na'Coby's Gift</b> (+2 Attack and First Strike for good).";
  const nacU = () => (G ? G.units.find((u) => u.nac) : null);
  const tvTier = (side) => { const P = G && G.P[side]; return !P ? 1 : P.gt ? 3 : P.hall ? 2 : 1; };
  const TIERN = ["", "Roadside Inn", "Alehouse", "Grand Tavern"];
  const GTAV = { cost: [150, 25], desc: "+8 gold each turn, +30 Tavern HP, new recruits arrive as Veterans (level 2), and your hero's ultimate (the level 5 move) unlocks at once." };
  const ROUND = { cost: [25, 0], rad: 2, heal: 5 };
  const MERCS = ["bouncer", "duelist", "marksman"];
  const resT = (t) => !!(TER[t.t].gold || TER[t.t].prov || (t.tav && rv19()));
  const hlvA = (u, A) => (A && A.lv >= 5 && u.type === "hero" && rv19() && G.P[u.side] && G.P[u.side].gt ? Math.max(u.lv, A.lv) : u.lv);
  const tavName = (t) => (t && t.tav && rv19() ? "Roadside Tavern" : TER[t.t].name);
  // two neutral taverns, mirrored through the centre so every seat is as far from one as the other
  function placeTaverns() {
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2), M = { c: mc, r: mr };
    const hearts = G.units.filter((u) => u.type === "heart");
    const mir = (t) => tileAt(COLS - 1 - t.c, ROWS - 1 - t.r);
    const okT = (t) => !!t && !unitAt(t.c, t.r) && !t.obj && hearts.every((h) => hexDist(h, t) >= 4) && hexDist(t, M) >= 3;
    const want = Math.max(3, Math.min(5, Math.floor(COLS / 2) - 1));
    const sc = (t) => Math.abs(t.r - mr) * 2 + Math.abs(hexDist(t, M) - want) * 3 + (TER[t.t].cost >= 9 ? 2 : 0);
    const cands = G.map.filter((t) => t.c < mc && okT(t) && okT(mir(t)) && mir(t) !== t).sort((a, b) => sc(a) - sc(b) || a.r - b.r || a.c - b.c);
    const a = cands[0]; if (!a) return;
    for (const t of [a, mir(a)]) { if (TER[t.t].cost >= 9 || TER[t.t].gold || TER[t.t].prov || t.t === "r") t.t = "."; t.tav = 1; t.owner = null; }
  }
  // ---- The Na'Coby ----
  function nacDest(avoid) {
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2), N = nacU();
    const ok = (t) => TER[t.t].cost < 9 && !t.tav && !unitAt(t.c, t.r) && !G.units.some((u) => u !== N && u.side !== "n" && !isBld(u) && hexDist(u, t) <= 2) && !G.units.some((u) => u.type === "heart" && hexDist(u, t) <= 4);
    let L = G.map.filter((t) => ok(t) && hexDist(t, { c: mc, r: mr }) <= Math.max(5, Math.floor(ROWS / 3)) && (!avoid || hexDist(t, avoid) >= 3));
    if (!L.length) L = G.map.filter(ok);
    return L.length ? L[Math.floor(Math.random() * L.length)] : null;
  }
  // he roams every round on his own: a few hexes, random but drawn toward pieces; never into a Tavern, a keep or a Roadside Tavern
  async function nacRoam() {
    if (rv22()) return;
    const N = nacU(); if (!N || G.over || (G.replaying && !G.recording)) return;
    const pcs = G.units.filter((u) => u.side !== "n" && !isBld(u) && !isCamp(u) && !SUMT[u.type] && !u.captive);
    const keepNear = (t) => G.units.some((u) => isBld(u) && (u.type === "heart" || u.type === "keep") && hexDist(u, t) <= 1);
    const info = reach(N);
    let best = null, bs = -1e9;
    for (const [k] of info.res) {
      const c = k % COLS, r = (k / COLS) | 0, t = tileAt(c, r);
      if (!t || t.tav || unitAt(c, r) || keepNear(t) || TER[t.t].cost >= 9) continue;
      const fresh = pcs.filter((u) => !u.nacM), near = (fresh.length ? fresh : pcs).reduce((m, u) => Math.min(m, hexDist(u, t)), 99);
      const sc = -Math.min(near, 12) * 1.2 + Math.random() * 3.2;
      if (sc > bs) { bs = sc; best = k; }
    }
    if (best !== null && best !== key(N.c, N.r)) { N.moved = false; await moveUnit(N, best % COLS, (best / COLS) | 0, info); }
    if (!G.units.includes(N) || G.over) return;
    const adj = pcs.filter((u) => G.units.includes(u) && hexDist(u, N) === 1 && !u.nacM).sort((a, b) => a.id - b.id);
    const u = adj[0]; // one encounter a round when he is the one who walks up
    if (u && !G.over && G.units.includes(u) && u.side !== "n") await nacEncounter(u);
  }
  async function nacCheck(u) {
    if (!rv19() || rv22() || G.over || !u || u.side === "n" || isBld(u) || isCamp(u) || SUMT[u.type] || u.captive || !G.units.includes(u)) return;
    if (G.replaying && !G.recording) return; // a replay plays the recorded encounter instead
    const N = nacU(); if (!N || hexDist(u, N) > 1 || u.nacM) return;
    await nacEncounter(u);
  }
  function nacClaim(u) {
    if (u.tw) { const T0 = byId(u.tw); if (T0) T0.g = null; u.tw = null; }
    u.cl = u.side; u.side = "n"; u.buff = {}; u.moved = u.acted = true; u.hid = 0; u.hidT = 0; if (u.taunt) delete u.taunt;
    if (sel === u) { sel = null; mode = null; reachInfo = null; }
  }
  async function nacEncounter(u, R0) {
    const roll = R0 ? R0.roll : d20(), side = u.side, claim = roll <= 10, hero = u.type === "hero", nm = uname(u);
    const D = R0 && R0.nc !== undefined ? { c: R0.nc, r: R0.nr } : null;
    u.nacM = 1; // each piece meets him once
    if (!R0) rec({ type: "nac", id: u.id, roll });
    const s = stOf(side); if (s) s.enc++;
    const show = isFriend(u) || unitSeen(u) || G.replaying;
    if (show) {
      focus(u.c, u.r);
      await banner("An Encounter!", NACN + " uncoils beside " + nm, pace === "fast" ? 700 : 1300);
      await Dice.roll({ value: roll, title: NACN + " · Encounter", line: nm + " rolls " + roll + " (1-10 Venom Claim, 11-20 Na'Coby's Gift)", verdict: claim ? (hero ? nm + " is venom-struck: half HP!" : "Venom Claim! " + nm + " now fights for " + NACN) : "Na'Coby's Gift: +2 Attack and First Strike!", kind: claim ? "miss" : roll === 20 ? "crit" : "hit", tint: claim ? [70, 132, 96] : [118, 92, 168] });
    }
    if (claim && hero) {
      u.hp = Math.max(1, Math.ceil(u.hp / 2));
      if (show) { ring(u.c, u.r, "#a6e39a"); floatText(u.c, u.r, "Venom-struck", "#b6f0a0", true); }
      log("<b>" + NACN + "</b> strikes at " + nm + ": d20 = <b>" + roll + "</b>. Heroes resist the claim, but the venom halves its HP.", isFriend(u) ? "warn" : "good");
    } else if (claim) {
      if (show) { ring(u.c, u.r, "#a6e39a"); floatText(u.c, u.r, "Venom Claim!", "#b6f0a0", true); }
      nacClaim(u);
      log("<b>" + NACN + "</b> claims " + nm + ": d20 = <b>" + roll + "</b>. It fights for him now. " + (sideFriend(side) ? "Attack it to try to call it home (11-20)." : ""), sideFriend(side) ? "warn" : "good");
    } else {
      u.ng = 1; u.fs = 1;
      if (show) { ring(u.c, u.r, "#d9c6ff"); floatText(u.c, u.r, "Na'Coby's Gift!", "#e6dcff", true); if (side === me()) Snd.play("level"); }
      log("<b>" + NACN + "</b> blesses " + nm + ": d20 = <b>" + roll + "</b>. <b>Na'Coby's Gift</b>: +2 Attack and First Strike.", sideFriend(side) ? "good" : "warn");
    }
    const N = nacU();
    if (N && D && !unitAt(D.c, D.r)) { if (show) ring(N.c, N.r, "#cdb8f2"); N.c = D.c; N.r = D.r; }
    computeVis(); updateUI();
  }
  async function nacTakeBack(a, d, R0) {
    const roll = R0 ? R0.roll : d20(), ok = roll >= 11;
    if (!R0) rec({ type: "nacb", aid: a.id, did: d.id, roll });
    const show = isFriend(a) || unitSeen(a) || unitSeen(d) || G.replaying;
    if (show) {
      focus(d.c, d.r);
      await Dice.roll({ value: roll, title: uname(a) + " <em>calls home</em> " + uname(d), line: "d20 = " + roll + " (11-20: it shakes off the venom)", verdict: ok ? "It comes home at half HP!" : "Still claimed: the attack goes on", kind: ok ? "hit" : "miss", quick: pace === "fast", tint: [70, 132, 96] });
    }
    if (!ok) return false;
    d.side = d.cl; delete d.cl; d.hp = Math.max(1, Math.ceil(d.mhp / 2)); d.moved = d.acted = true; d.buff = {}; a.acted = true;
    if (show) { ring(d.c, d.r, "#f0d48e"); floatText(d.c, d.r, "Home again!", "#f6dc98", true); }
    log(uname(d) + " shakes off " + NACN + "'s venom and returns to " + (sideFriend(d.side) && d.side === me() ? "you" : heroName(d.side)) + " at half HP.", sideFriend(d.side) ? "good" : "warn");
    computeVis(); return true;
  }
  // a claimed piece walks at the nearest army and fights for The Na'Coby
  async function nacClaimedAct(c) {
    if (rv22()) return;
    const foes = G.units.filter((d) => d.side !== "n" && !isBld(d) && !d.tw && !hidFrom(d, "n") && hexDist(c, d) <= 7);
    if (!foes.length) return;
    foes.sort((p, q) => hexDist(p, c) - hexDist(q, c) || p.id - q.id);
    const T = foes[0], info = reach(c);
    let best = null, bs = hexDist(c, T);
    for (const [k] of info.res) { const x = k % COLS, y = (k / COLS) | 0, dd = hexDist({ c: x, r: y }, T); if (dd < bs && dd >= 1 && !unitAt(x, y)) { bs = dd; best = k; } }
    if (best !== null) await moveUnit(c, best % COLS, (best / COLS) | 0, info);
    if (!G.units.includes(c) || G.over) return;
    const rng = Math.max(1, effRange(c));
    const near = G.units.filter((d) => d.side !== "n" && !isBld(d) && !d.tw && !hidFrom(d, "n") && hexDist(c, d) <= rng).sort((p, q) => p.hp - q.hp);
    if (near.length) await attack(c, near[0], { quick: true });
  }
  // ---- tavern tiers ----
  function upgradeGT(side) {
    const P = G.P[side]; if (!rv19() || !P || !P.hall || P.gt || !canAfford(side, GTAV.cost)) return false;
    P.gold -= GTAV.cost[0]; P.prov -= GTAV.cost[1]; gOut(side, GTAV.cost[0]); P.gt = 1;
    const h = heart(side); if (h) { h.mhp += 30; h.hp += 30; }
    rec({ type: "gtav", side });
    if (h && (sideFriend(side) || seen(h.c, h.r))) { ring(h.c, h.r, "#f0d48e"); floatText(h.c, h.r, "Grand Tavern!", "#f6dc98", true); }
    if (side === me()) { Snd.play("level"); log("<b>The Grand Tavern</b> opens: +8 gold a turn, Veteran recruits, and your hero's ultimate is ready.", "good"); }
    else log(heroName(side) + " raises a <b>Grand Tavern</b>: Veteran recruits and a hero ultimate.", sideFriend(side) ? "good" : "warn");
    return true;
  }
  function vetUp(u) { if (!lvOn(u) || ulv(u) >= 2) return; u.xp = Math.max(u.xp || 0, ULV[1]); u.lv = 2; u.mhp += UHP[1]; u.hp += UHP[1]; }
  // ---- Buy a Round: once a match, everyone near your Tavern drinks on the house ----
  const roundOk = (side) => { const P = G.P[side]; return rv19() && !!P && !P.rnd && !!heart(side) && canAfford(side, ROUND.cost); };
  function buyRound(side, R0) {
    const P = G.P[side], h = heart(side); if (!P || !h || (!R0 && !roundOk(side))) return false;
    P.gold -= ROUND.cost[0]; gOut(side, ROUND.cost[0]); P.rnd = 1;
    if (!R0) rec({ type: "round", side });
    const near = G.units.filter((x) => x.side === side && !isBld(x) && hexDist(x, h) <= ROUND.rad);
    const show = sideFriend(side) || seen(h.c, h.r) || G.replaying;
    if (show) { focus(h.c, h.r); ring(h.c, h.r, "#f0d48e"); floatText(h.c, h.r, "A round on the house!", "#f6dc98", true); if (side === me()) Snd.play("coin"); }
    near.forEach((x, i) => {
      x.buff.rnd = 1; heal(x, ROUND.heal, false);
      if (show) { mugsFly(h, x, i); setTimeout(() => { floatText(x.c, x.r, "Cheers! +1/+1", "#f0d48e", false, "heal"); ring(x.c, x.r, "#e9c66a"); }, 420 + i * 90); }
    });
    log((side === me() ? "You buy" : heroName(side) + " buys") + " <b>a round</b>: " + near.length + " troop" + (near.length === 1 ? "" : "s") + " near the Tavern heal " + ROUND.heal + " and get +1 Attack and +1 Armor until " + (side === me() ? "your" : "their") + " next turn.", sideFriend(side) ? "good" : "warn");
    return true;
  }
  // ---- neutral taverns: gold, mercenaries and rumors ----
  function tavCaptured(u, t, prev) {
    const show = isFriend(u) || seen(t.c, t.r);
    if (show) { ring(t.c, t.r, "#f0d48e"); floatText(t.c, t.r, "Tavern taken!", "#f6dc98", true); }
    t.rmr = t.rmr || {};
    if (t.rmr[u.side] === undefined) {
      t.rmr[u.side] = G.turn;
      const foes = G.units.filter((x) => x.side !== "n" && team(x.side) !== team(u.side) && !isBld(x) && hexDist(x, t) <= 5).length;
      if (sideFriend(u.side)) log("<b>Rumors</b> at the " + tavName(t) + ": the regulars talk. The fog lifts around it for this round" + (foes ? " (" + foes + " foe" + (foes === 1 ? "" : "s") + " nearby)." : "."), "good");
    }
  }
  const mercSpot = (t) => G.map.filter((x) => hexDist(x, t) <= 1 && TER[x.t].cost < 9 && !unitAt(x.c, x.r)).sort((a, b) => hexDist(a, t) - hexDist(b, t) || a.r - b.r || a.c - b.c)[0] || null;
  function mercOk(side, type, t) {
    const b = UT[type];
    return rv19() && !!t && !!t.tav && t.owner === side && MERCS.includes(type) && t.hT !== G.turn && canAfford(side, b.hire) && supplyUsed(side) + (b.sup || 0) <= supplyCap(side) && !!mercSpot(t);
  }
  const mercSpots = (t) => nearSpots(t, 2);
  // 7.3: same checks as mercOk, but room within 2 hexes counts
  function mercOk2(side, type, t) {
    const b = UT[type];
    return rv19() && !!t && !!t.tav && t.owner === side && MERCS.includes(type) && t.hT !== G.turn && canAfford(side, b.hire) && supplyUsed(side) + (b.sup || 0) <= supplyCap(side) && !!mercSpots(t).length;
  }
  function hireMerc(side, type, k, R0, pickSpot) {
    const t = G.map.find((x) => key(x.c, x.r) === k);
    if (!t) return null;
    if (!R0 && !mercOk(side, type, t) && !(pickSpot && mercOk2(side, type, t))) return null;
    const b = UT[type];
    let sp = R0 ? { c: R0.c, r: R0.r } : mercSpot(t);
    if (!R0 && pickSpot) { const ps = mercSpots(t).find((x) => x.c === pickSpot.c && x.r === pickSpot.r); if (ps) sp = ps; }
    if (!sp || unitAt(sp.c, sp.r)) return null;
    const P = G.P[side]; P.gold -= b.hire[0]; P.prov -= b.hire[1]; gOut(side, b.hire[0]); t.hT = G.turn;
    const u = makeUnit(side, type, sp.c, sp.r, { moved: true, acted: true });
    rec({ type: "merc", side, typ: type, k, c: sp.c, r: sp.r, id: u.id });
    if (sideFriend(side) || seen(sp.c, sp.r)) { ring(sp.c, sp.r, "#d2ac5c"); floatText(sp.c, sp.r, "Hired!", "#f0d48e"); }
    if (side === me()) { Snd.play("coin"); log("A <b>" + uname(u) + "</b> takes your coin at the " + tavName(t) + ". Ready next turn."); computeVis(); }
    return u;
  }
  // ---- Tavern Brawl: the regulars throw chairs at a foe that ends its turn next to a tavern ----
  function brawlSrc(x) {
    if (!rv19() || x.side === "n" || isBld(x) || isCamp(x) || x.tw) return null;
    const tm = team(x.side);
    const h = G.units.find((v) => v.type === "heart" && team(v.side) !== tm && hexDist(v, x) === 1);
    if (h) return { c: h.c, r: h.r };
    const t = G.map.find((y) => y.tav && y.owner && team(y.owner) !== tm && hexDist(y, x) <= 1);
    return t ? { c: t.c, r: t.r } : null;
  }
  async function tavernBrawl(side) {
    for (const x of G.units.slice()) {
      if (x.side !== side || !G.units.includes(x)) continue;
      const S0 = brawlSrc(x); if (!S0) continue;
      const dmg = Math.min(2, x.hp - 1); if (dmg <= 0) continue;
      rec({ type: "brawl", id: x.id, c: S0.c, r: S0.r, dmg });
      await brawlHit(x, S0, dmg);
      if (G.over) return;
    }
  }
  async function brawlHit(x, S0, dmg) {
    x.hp = Math.max(1, x.hp - dmg);
    const show = isFriend(x) || unitSeen(x) || G.replaying;
    if (!show) return;
    chairsFly(S0, x);
    setTimeout(() => { floatText(x.c, x.r, "-" + dmg + " Chairs fly!", "#f0c890", false, "dmg"); x.flash = performance.now() + 160; ring(x.c, x.r, "#e8c890"); }, 430);
    if (sideFriend(x.side) || isFriend(x)) log("<b>Tavern Brawl!</b> The regulars throw chairs at " + uname(x) + ": -" + dmg + ".", "warn");
    else log("<b>Tavern Brawl!</b> The regulars pelt " + uname(x) + " with chairs and mugs: -" + dmg + ".", "good");
    await paceWait(pace === "fast" ? 260 : 560);
  }
  function chairsFly(S0, x) {
    const a = center(S0.c, S0.r), b = center(x.c, x.r), t0 = J ? J.clock() : performance.now();
    for (let i = 0; i < 4; i++) FX.chairs.push({ x0: a.x + (i - 1.5) * 6, y0: a.y - 22, x1: b.x + (i - 1.5) * 5, y1: b.y - 10, t0, dl: i * 70, dur: 520, h: 34 + i * 6, spin: (i % 2 ? -1 : 1) * (5 + i), mug: i % 2 === 1 });
    try { Snd.play("hit"); } catch (e) {}
  }
  function mugsFly(h, x, i) {
    const a = center(h.c, h.r), b = center(x.c, x.r), t0 = J ? J.clock() : performance.now();
    FX.chairs.push({ x0: a.x, y0: a.y - 26, x1: b.x, y1: b.y - 16, t0, dl: i * 90, dur: 460, h: 26, spin: 0.6, mug: true, soft: true });
  }
  function drawChair(o, now) {
    const t = (now - o.t0 - o.dl) / o.dur; if (t < 0 || t > 1) return;
    const x = o.x0 + (o.x1 - o.x0) * t, y = o.y0 + (o.y1 - o.y0) * t - Math.sin(t * Math.PI) * o.h;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * o.spin); ctx.globalAlpha = t > 0.85 ? Math.max(0, (1 - t) / 0.15) : 1;
    ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(20,12,6,0.85)";
    if (o.mug) {
      ctx.fillStyle = "#c98f2e"; ctx.fillRect(-4, -5, 8, 10); ctx.strokeRect(-4, -5, 8, 10);
      ctx.fillStyle = "#fff4dc"; ctx.beginPath(); ctx.ellipse(0, -5.5, 5, 2.4, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5, 0, 2.6, -1.4, 1.4); ctx.stroke();
    } else {
      ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-6, -1, 12, 3); ctx.strokeRect(-6, -1, 12, 3);
      ctx.fillRect(-6, -10, 3, 9); ctx.strokeRect(-6, -10, 3, 9);
      ctx.fillRect(-5, 2, 2, 6); ctx.fillRect(3, 2, 2, 6);
    }
    ctx.restore();
  }
  // a captured or open neutral tavern stands on its hex; a lantern glows while it is held
  function drawNeutralTav(t, now) {
    const p = center(t.c, t.r), im = Art.images.ntav, h = R * 1.5;
    if (t.owner) { const col = team(t.owner) === "p" ? "60,170,105" : "130,90,170"; stampGlow(p.x, p.y - 8, R * 1.1, R * 1.1, [[0, "rgba(" + col + ",0.28)"], [1, "rgba(" + col + ",0)"]], 3 / (R * 1.1)); }
    if (im && im.width) {
      const w = (h * im.width) / im.height;
      ctx.save();
      ctx.drawImage(im, p.x - w / 2, p.y - h * 0.86, w, h); ctx.restore();
    } else {
      ctx.fillStyle = "#6b4a2a"; ctx.fillRect(p.x - 14, p.y - 26, 28, 20); ctx.fillStyle = "#3f2a18"; ctx.beginPath(); ctx.moveTo(p.x - 18, p.y - 26); ctx.lineTo(p.x, p.y - 40); ctx.lineTo(p.x + 18, p.y - 26); ctx.fill();
    }
    const lx = p.x + R * 0.5, ly = p.y - h * 0.5, gl = 0.55 + 0.25 * Math.sin(now / 400 + t.c);
    const g2 = ctx.createRadialGradient(lx, ly, 1, lx, ly, 9); g2.addColorStop(0, "rgba(255,214,130," + gl + ")"); g2.addColorStop(1, "rgba(255,214,130,0)"); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7); ctx.fill();
  }
  // the tier sign hung beside a Tavern: one to three gold mugs
  function drawTierSign(u, x, y, now) {
    const n = tvTier(u.side), sx = x + R * 0.78, sy = y - R * 1.32;
    if (n >= 3) stampGlow(x, y - 10, R * 1.7, R * 1.7, [[0, "rgba(246,212,120,1)"], [1, "rgba(246,212,120,0)"]], 4 / (R * 1.7), 0.2 + 0.1 * Math.sin(now / 500));
    const w = 8 + n * 9, hh = 13;
    ctx.save();
    ctx.strokeStyle = "rgba(30,20,10,0.9)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx - w / 2 + 3, sy - 7); ctx.lineTo(sx - w / 2 + 3, sy - 1); ctx.moveTo(sx + w / 2 - 3, sy - 7); ctx.lineTo(sx + w / 2 - 3, sy - 1); ctx.stroke();
    ctx.fillStyle = n >= 3 ? "#5b3d1c" : "#4a3420"; ctx.strokeStyle = n >= 3 ? "#f0d48e" : "#b8955a"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx - w / 2, sy - 1, w, hh, 3) : ctx.rect(sx - w / 2, sy - 1, w, hh); ctx.fill(); ctx.stroke();
    for (let i = 0; i < n; i++) { const mx = sx - w / 2 + 6 + i * 9, my = sy + 2; ctx.fillStyle = "#e9b84a"; ctx.fillRect(mx, my + 1, 5, 6); ctx.fillStyle = "#fff4dc"; ctx.fillRect(mx - 0.5, my, 6, 2); ctx.strokeStyle = "#e9b84a"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mx + 6, my + 4, 1.8, -1.4, 1.4); ctx.stroke(); }
    ctx.restore();
  }
  // the AI: where a piece should (not) stand
  function aiTav44Score(u, side, c, r) {
    let s = 0; const p = { c, r }, N = nacU();
    if (N && hexDist(p, N) <= 1 && !u.ng && !SUMT[u.type]) { const b = ub(side, u.type), cost = (b.cost || b.hire || [40])[0]; s += u.type === "hero" ? -45 : cost <= 35 ? -6 : -16; }
    const tm = team(side);
    if (u.type !== "hero" && (G.units.some((v) => v.type === "heart" && team(v.side) !== tm && hexDist(v, p) === 1) || G.map.some((y) => y.tav && y.owner && team(y.owner) !== tm && hexDist(y, p) <= 1))) s -= 3;
    if (G.units.some((d) => d.cl === side && hexDist(p, d) <= Math.max(1, st(u).rng))) s += 22;
    return s;
  }
  // the AI's tavern turn: raise the Grand Tavern, hire from captured taverns, buy a round when the Tavern is under threat
  function aiTav44(side) {
    if (!rv19()) return;
    const P = G.P[side], h = heart(side); if (!P || !h) return;
    if (P.hall && !P.gt && G.turn >= (sk() ? 6 : 9) && canAfford(side, GTAV.cost)) upgradeGT(side);
    for (const t of G.map) if (t.tav && t.owner === side && P.gold >= 110) {
      const order2 = G.turn % 3 === 0 ? ["marksman", "bouncer", "duelist"] : G.turn % 3 === 1 ? ["bouncer", "duelist", "marksman"] : ["duelist", "marksman", "bouncer"];
      for (const ty of order2) if (mercOk(side, ty, t)) { hireMerc(side, ty, key(t.c, t.r)); break; }
    }
    if (roundOk(side)) {
      const tm = team(side);
      const threats = G.units.filter((x) => x.side !== "n" && team(x.side) !== tm && !isBld(x) && hexDist(x, h) <= 3).length;
      const mine = G.units.filter((x) => x.side === side && !isBld(x) && hexDist(x, h) <= ROUND.rad).length;
      if (threats >= 2 && mine >= 2) buyRound(side);
    }
  }
  function tavern44HTML() {
    if (!rv19()) return "";
    const P = G.P[me()], n = tvTier(me());
    let h = '<p class="c-group">The Tavern · ' + TIERN[n] + " (tier " + n + " of 3)</p><div class=\"cards tav44\">";
    if (n === 1) h += '<button class="card" data-act="hall" ' + (canAfford(me(), hallCost()) && !G.busy ? "" : "disabled") + '><span class="tok hall-ic">' + icon("hall") + '</span><span class="c-name">Alehouse</span><span class="c-cost">' + costTxt(hallCost()) + '</span><span class="c-desc">Tier 2: +6 gold each turn, +30 Tavern HP, and ' + nameFor(UT.rider, me()) + "s.</span></button>";
    else if (n === 2) h += '<button class="card" data-act="gtav" ' + (canAfford(me(), GTAV.cost) && !G.busy ? "" : "disabled") + '><span class="tok hall-ic">' + icon("hall") + '</span><span class="c-name">Grand Tavern</span><span class="c-cost">' + costTxt(GTAV.cost) + '</span><span class="c-desc">Tier 3: ' + GTAV.desc + "</span></button>";
    else h += '<button class="card" disabled><span class="tok hall-ic">' + icon("hall") + '</span><span class="c-name">Grand Tavern</span><span class="c-cost">Built</span><span class="c-desc">Veteran recruits and your hero\'s ultimate are unlocked.</span></button>';
    const hh = heart(me()), nr = hh ? G.units.filter((x) => x.side === me() && !isBld(x) && hexDist(x, hh) <= ROUND.rad).length : 0;
    h += '<button class="card" data-act="round" ' + (roundOk(me()) && !G.busy ? "" : "disabled") + '><span class="tok hall-ic">' + icon("hall") + '</span><span class="c-name">Buy a Round</span><span class="c-cost">' + (P.rnd ? "Used" : costTxt(ROUND.cost)) + '</span><span class="c-desc">Once a match. Troops within 2 hexes of the Tavern heal ' + ROUND.heal + " and get +1 Attack and +1 Armor until your next turn (" + nr + " in reach now).</span></button>";
    h += "</div>";
    for (const t of G.map) if (t.tav && t.owner === me()) {
      const k = key(t.c, t.r);
      h += '<p class="c-group">Roadside Tavern mercenaries' + (t.hT === G.turn ? " · one hire a turn: come back next turn" : "") + '</p><div class="cards">';
      for (const ty of MERCS) { const b = UT[ty], ok = mercOk2(me(), ty, t) && !G.busy; h += '<button class="card" data-act="merc-' + ty + "-" + k + '" ' + (ok ? "" : "disabled") + ">" + tokenImg(me(), ty) + '<span class="c-name">' + nameFor(b, me()) + '</span><span class="c-cost">' + costTxt(b.hire) + '</span><span class="c-desc">' + b.desc + "</span></button>"; }
      h += "</div>";
    }
    return h;
  }
  function venomRim(x, y, now) {
    const a = 0.45 + 0.2 * Math.sin(now / 300);
    ctx.save(); ctx.strokeStyle = "rgba(150,230,140," + a + ")"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 1, R * 0.66, R * 0.66 * KZ, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(196,170,240," + a * 0.8 + ")"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(x, y + 1, R * 0.78, R * 0.78 * KZ, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  function nacAura(x, y, now) {
    const a = 0.26 + 0.12 * Math.sin(now / 420);
    stampGlow(x, y - 10, R * 1.4, R * 1.4, [[0, "rgba(176,150,236,1)"], [0.6, "rgba(120,210,150,0.6)"], [1, "rgba(120,210,150,0)"]], 4 / (R * 1.4), a);
  }
  function placeV4() {
    if (!rv16()) return;
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2);
    if (rv22()) {
      // 5.5 (rules v22): The Na'Coby is removed; the Moss Troll stays right on the center Mother Lode.
      if (rv19()) placeTaverns();
      // Keep the same initial random draw so seeded maps (including Daily) place all other pieces as before.
      const bt = freeAround(mc + 2, mr, 3);
      if (rv25()) { delete G.ben; return; }
      G.ben = bt ? { c: bt.c, r: bt.r } : { c: mc, r: mr };
      return;
    }
    const tr = G.units.find((u) => u.type === "troll" && u.side === "n");
    if (tr) { tr.c = -9; tr.r = -9; const t = freeAround(mc - 2, mr, 3); if (t) { tr.c = t.c; tr.r = t.r; } else G.units.splice(G.units.indexOf(tr), 1); }
    const t2 = freeAround(mc + 2, mr, 3);
    if (t2) { const m = makeUnit("n", "momba", t2.c, t2.r, rv19() ? { peace: "nac", nac: 1 } : undefined); mombaScale(m); m.hp = m.mhp; }
    if (rv19()) placeTaverns();
    G.ben = { c: mc, r: mr };
  }
  // ---- Warrior Black Momba ----
  function stScore(x) { const s = st(x); return x.mhp / 3 + s.atk * 2 + (s.dmg ? (s.dmg[0] * (s.dmg[1] + 1)) / 2 + s.dmg[2] : 0) * 1.5 + s.ac; }
  function mombaScale(m) {
    const pool = G.units.filter((x) => x !== m && x.side !== "n" && !isBld(x) && !SUMT[x.type] && st(x).dmg && (m.side === "n" || x.side === m.side));
    const B = UT.momba;
    let ov = { atk: B.atk, ac: B.ac, dmg: B.dmg.slice() }, mhp = B.hp;
    if (pool.length) {
      const top = pool.slice().sort((a, b) => stScore(b) - stScore(a))[0], s = st(top);
      ov = { atk: Math.max(B.atk, s.atk + 1), ac: Math.max(B.ac, s.ac + 1), dmg: [Math.max(B.dmg[0], s.dmg[0]), Math.max(B.dmg[1], s.dmg[1]), Math.max(B.dmg[2], s.dmg[2] + 2)] };
      mhp = Math.max(B.hp, top.mhp + 8);
    }
    const f = m.mhp ? m.hp / m.mhp : 1;
    m.ov = ov; m.mhp = mhp; m.hp = Math.max(1, Math.round(mhp * f));
  }
  async function mombaFell(d, a) {
    if (d.side === "n") {
      if (!a || a.side === "n") return false;
      const u = makeUnit(a.side, "momba", d.c, d.r, { moved: true, acted: true, ov: d.ov });
      u.mhp = d.mhp; u.hp = d.mhp;
      const s = stOf(a.side); if (s) s.kills++;
      G.P[a.side].gold += UT.momba.bounty; gIn(a.side, UT.momba.bounty);
      if (isFriend(a)) { G.stats.kills++; G.stats.creeps++; if (window.OnyxHall) OnyxHall.record("kill"); }
      if (G.P[a.side].mb) G.P[a.side].mb = 0;
      const seenIt = isFriend(a) || seen(d.c, d.r);
      log("<b>Warrior Black Momba</b> kneels to " + armyName(a.side) + ". He fights for " + (sideFriend(a.side) ? "you" : "them") + " now!", sideFriend(a.side) ? "good" : "warn");
      if (seenIt && !(G.replaying && !G.recording)) {
        ring(d.c, d.r, "#f0d48e"); floatText(d.c, d.r, "Joins " + (sideFriend(a.side) ? "you!" : "them"), "#f6dc98", true);
        Snd.play("level");
        await mombaCard(a.side);
      }
      computeVis();
      return true;
    }
    if (G.P[d.side]) { G.P[d.side].mb = 1; if (sideFriend(d.side)) log("<b>Warrior Black Momba</b> falls. Respawn him at your Tavern for 100 gold.", "warn"); }
    return false;
  }
  function mombaCard(side) {
    const m = document.getElementById("mombacard"); if (!m) return banner("Warrior Black Momba joins!", armyName(side), 1500);
    m.querySelector(".mc-army").textContent = "joins " + armyName(side);
    m.hidden = false; m.classList.remove("go"); void m.offsetWidth; m.classList.add("go");
    return new Promise((res) => { const done = () => { m.hidden = true; m.removeEventListener("click", done); res(); }; m.addEventListener("click", done); setTimeout(done, window.__onyxNoAnim ? 0 : pace === "fast" ? 1500 : 2600); });
  }
  function mombaRespawn(side, pickSpot) {
    const P = G.P[side]; if (!rv16() || !P.mb || P.gold < 100) return null;
    let sp = spawnSpot(side);
    if (pickSpot) { const ps = spawnSpots(side).find((t) => t.c === pickSpot.c && t.r === pickSpot.r); if (ps) sp = ps; }
    if (!sp) return null;
    P.gold -= 100; P.mb = 0; gOut(side, 100);
    const u = makeUnit(side, "momba", sp.c, sp.r, { moved: true, acted: true });
    mombaScale(u); u.hp = u.mhp;
    rec({ type: "momba", side, c: sp.c, r: sp.r, id: u.id });
    if (sideFriend(side)) { ring(sp.c, sp.r, "#f0d48e"); Snd.play("level"); log("<b>Warrior Black Momba</b> strides out of the Tavern, ready next turn.", "good"); computeVis(); }
    return u;
  }
  async function mombaRoam() {
    const m = G.units.find((u) => u.type === "momba" && u.side === "n" && !u.nac); if (!m || m.stun > 0) return;
    mombaScale(m);
    if (G.units.some((d) => d.side !== "n" && !isBld(d) && hexDist(m, d) === 1)) return;
    m.moved = false;
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2), info = reach(m);
    const opts = [...info.res.keys()].map((k) => G.map[k]).filter((t) => t && hexDist(t, { c: mc, r: mr }) <= 3 && (t.c !== m.c || t.r !== m.r) && !unitAt(t.c, t.r));
    if (!opts.length) return;
    const t = opts[Math.floor(Math.random() * opts.length)];
    m.moved = false;
    await moveUnit(m, t.c, t.r, info);
    m.moved = false;
  }
  function mombaPiece(u, x, y, us) {
    const im = Art.images.momba, h = R * 2.05, w = (h * im.width) / im.height, tm = u.side === "n" ? "n" : team(u.side);
    const col = tm === "p" ? "47,154,92" : tm === "e" ? "138,90,176" : "176,150,96";
    ctx.save(); ctx.fillStyle = "rgba(" + col + ",0.85)"; ctx.strokeStyle = "#e2c06e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 1, R * 0.62, R * 0.62 * 0.5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    if (us && !G.busy && (us === "ready" || us === "part")) groundRing(x, y, 24, us, 0.5 + 0.5 * Math.sin(performance.now() / 300), 0, 7);
    const want = FACEM[u.id], flip = want === 1; // the painted figure stands turned to the viewer's left
    ctx.save();
    if (us === "spent") ctx.globalAlpha = 0.65;
    if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
    ctx.drawImage(im, x - w / 2, y + 4 - h, w, h); ctx.restore();
    hpBar(x, y + R * (T3 ? 0.62 : 0.78), 46, u.hp / u.mhp, ownerSide(u));
  }
  function miniBld(u, x, y) {
    const im = u.type === "smithy" ? Art.images.smithy : Art.images.cellar, h = R * 2.0, w = (h * im.width) / im.height;
    ctx.drawImage(im, x - w / 2, y + R * 0.3 - h, w, h);
    if (u.hp < u.mhp || u === sel) hpBar(x, y + R * 0.6, 40, u.hp / u.mhp, ownerSide(u));
  }
  // ---- Ben Hameen: invisible, wanders, a d20 at your elbow ----
  function benWander() {
    if (rv25()) return;
    const B = G.ben; if (!B) return;
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2);
    const near = (t) => G.units.some((u) => u.side !== "n" && !isBld(u) && hexDist(u, t) <= 1);
    let cur = { c: B.c, r: B.r };
    for (let i = 0, n = 1 + Math.floor(Math.random() * 2); i < n; i++) {
      const opts = nbrs(cur.c, cur.r).map(([c, r]) => tileAt(c, r)).filter((t) => t && TER[t.t].cost < 9 && hexDist(t, { c: mc, r: mr }) <= Math.max(4, Math.floor(ROWS / 4)) && !near(t));
      if (!opts.length) break;
      cur = opts[Math.floor(Math.random() * opts.length)];
    }
    B.c = cur.c; B.r = cur.r;
  }
  function benAway() {
    if (rv25()) return;
    const B = G.ben; if (!B) return;
    const mc = Math.floor(COLS / 2), mr = Math.floor(ROWS / 2);
    const ok = (t) => TER[t.t].cost < 9 && !G.units.some((u) => u.side !== "n" && !isBld(u) && hexDist(u, t) <= 3);
    let L = G.map.filter((t) => ok(t) && hexDist(t, { c: mc, r: mr }) <= Math.max(5, Math.floor(ROWS / 3)));
    if (!L.length) L = G.map.filter(ok);
    if (L.length) { const t = L[Math.floor(Math.random() * L.length)]; B.c = t.c; B.r = t.r; }
  }
  async function benCheck(u) {
    if (rv25() || !rv16() || !G.ben || G.over || !u || u.side === "n" || isBld(u) || !G.units.includes(u)) return;
    if (G.replaying && !G.recording) return; // a replay plays the recorded encounter instead
    if (hexDist(u, G.ben) > 1) return;
    await benEncounter(u);
  }
  async function benEncounter(u, R0) {
    if (rv25()) return;
    const roll = R0 ? R0.roll : d20(), side = u.side, die = roll <= 10;
    if (!R0) rec({ type: "ben", id: u.id, roll });
    const s = stOf(side); if (s) s.enc++;
    const show = isFriend(u) || unitSeen(u) || G.replaying;
    if (show) {
      focus(u.c, u.r);
      await banner("An Encounter!", "Ben Hameen steps out of thin air beside " + uname(u), pace === "fast" ? 700 : 1300);
      await Dice.roll({ value: roll, title: "Ben Hameen · Encounter", line: uname(u) + " rolls " + roll + " (1-10 falls, 11-20 a blessing)", verdict: die ? uname(u) + " vanishes into the shimmer!" : "Ben's blessing: choose a buff!", kind: die ? "miss" : roll === 20 ? "crit" : "hit", tint: [52, 128, 98] });
    }
    log("<b>Ben Hameen</b> appears beside " + uname(u) + ": d20 = <b>" + roll + "</b>. " + (die ? uname(u) + " is lost to the shimmer." : "A blessing!"), die ? (isFriend(u) ? "warn" : "good") : (isFriend(u) ? "good" : "warn"));
    if (!R0) benAway();
    if (die) { if (show) { ring(u.c, u.r, "#d6c4ff"); floatText(u.c, u.r, "Vanished", "#d6c4ff", true); } await kill(u, null); return; }
    if (show) { ring(u.c, u.r, "#f0d48e"); floatText(u.c, u.r, "Blessed!", "#f6dc98", true); }
    if (!R0) await benBoon(side);
  }
  async function benBoon(side) {
    if (rv25()) return;
    const P = G.P[side]; if (!P) return;
    const free = BOONK.filter((k) => !hasBoon(side, k));
    if (!free.length) { P.gold += 60; gIn(side, 60); log("Every blessing is already yours: Ben leaves a purse of 60 gold.", "good"); return; }
    let k = null;
    const local = side === me() && !isBot(side) && !autoplayP && !window.__onyxBoonAuto;
    if (local) {
      const m = $("#boon"), t = $("#boon-title"), sb = m ? m.querySelector(".boon-sub") : null, t0 = t ? t.textContent : "", s0 = sb ? sb.textContent : "";
      if (t) t.textContent = "Ben Hameen's Blessing"; if (sb) sb.textContent = "You rolled high. Ben grants one lasting blessing for your whole army, now and later. Pick one you don't have yet.";
      if (m) m.querySelectorAll("[data-boon]").forEach((b) => (b.hidden = !free.includes(b.dataset.boon)));
      k = await pickBoonModal();
      if (t) t.textContent = t0; if (sb) sb.textContent = s0; if (m) m.querySelectorAll("[data-boon]").forEach((b) => (b.hidden = false));
    } else { const a = aiBoon(side); k = free.includes(a) ? a : free[0]; }
    if (!free.includes(k)) k = free[0];
    P.bb = (P.bb || []).concat(k);
    if (k === "hp") for (const x of G.units) if (x.side === side && !isBld(x)) { x.mhp += 4; x.hp += 4; }
    rec({ type: "benk", side, k });
    log((sideFriend(side) && side === me() ? "Your army takes" : heroName(side) + " takes") + " <b>Ben's Blessing: " + BOON[k].name + "</b> (" + BOON[k].tag + ").", sideFriend(side) ? "good" : "warn");
    if (side === me()) Snd.play("level");
    updateUI();
  }
  // ---- piece facing (board): which way each piece last moved or struck; not saved ----
  const FACEM = {};
  function faceTo(u, x0, x1) { if (u && Math.abs(x1 - x0) > 2) FACEM[u.id] = x1 > x0 ? 1 : -1; }
  function faceFlip(u, D) { const w = FACEM[u.id]; if (!w || !window.OnyxFigs || !OnyxFigs.face) return false; const n = OnyxFigs.face(D.kind, D.fac, D.cls); return n !== 0 && n !== w; }
  // 4.2: a front-facing figure (natural face 0) turns toward the way it last faced instead of staring out
  function faceTurn(u, D) { const w = FACEM[u.id]; if (!w || !window.OnyxFigs || !OnyxFigs.face || isBld(u)) return 0; return OnyxFigs.face(D.kind, D.fac, D.cls) === 0 ? w : 0; }
  function natFace(u) { if (G && G.lc && typeof lcFace === "function") { const f = lcFace(u); if (f !== null) return f; } if (u.type === "momba") return -1; if (!window.OnyxFigs || !OnyxFigs.face || isBld(u)) return 0; const D = figDesc(u.side, u.type, u.peace); return OnyxFigs.face(D.kind, D.fac, D.cls); }

  // ---- OT2 6.2.1: 3v1 / custom seat team setup ----
  const SIDES31 = ["p", "q", "e", "f"];
  const T31_KEY = "onyx-3v1-teams";
  let teams31 = null; // side -> "p" (one of the Three) or "e" (the Lone Champion)
  function validTeams31(t) {
    if (!t || typeof t !== "object") return false;
    if (!SIDES31.every((sd) => t[sd] === "p" || t[sd] === "e")) return false;
    const n = SIDES31.filter((sd) => t[sd] === "e").length;
    return n === 1 || n === 3;
  }
  function normTeams31(t) {
    // the lone seat always plays "Team Pale" (the Lone Champion), so names, colours and bonuses line up
    const o = {}; for (const sd of SIDES31) o[sd] = t[sd] === "e" ? "e" : "p";
    if (SIDES31.filter((sd) => o[sd] === "e").length === 3) for (const sd of SIDES31) o[sd] = o[sd] === "e" ? "p" : "e";
    return o;
  }
  function soloOf31(t) { return SIDES31.find((sd) => t[sd] === "e") || "e"; }
  function preset31(kind, mine) {
    mine = SIDES31.includes(mine) ? mine : "p";
    const o = {}, i = SIDES31.indexOf(mine);
    if (kind === "1v3") { for (const sd of SIDES31) o[sd] = sd === mine ? "e" : "p"; return o; }
    const allies = [mine, SIDES31[(i + 1) % 4], SIDES31[(i + 2) % 4]];
    for (const sd of SIDES31) o[sd] = allies.includes(sd) ? "p" : "e";
    return o;
  }
  function loadTeams31() {
    if (teams31) return teams31;
    try { const t = JSON.parse(localStorage.getItem(T31_KEY) || "null"); if (validTeams31(t)) { teams31 = normTeams31(t); return teams31; } } catch (e) {}
    teams31 = preset31("3v1", "p");
    return teams31;
  }
  function saveTeams31() { try { localStorage.setItem(T31_KEY, JSON.stringify(teams31)); } catch (e) {} }
  function seatSides31(r) {
    if (r && Array.isArray(r.sides) && r.sides.length === 4 && SIDES31.every((sd) => r.sides.includes(sd))) return r.sides.slice();
    const teams = (r && r.teams) || [], pool = { E: ["p", "q"], P: ["e", "f"] }, used = { E: 0, P: 0 };
    return [0, 1, 2, 3].map((i) => { const k = teams[i] === "P" ? "P" : "E"; const sd = pool[k][Math.min(used[k], 1)]; used[k]++; return sd; });
  }
  function defaultTeams31Online(r) {
    const sides = seatSides31(r), bots = (r && r.bots) || [], teams = (r && r.teams) || [];
    const pale = sides.map((sd, i) => (teams[i] === "P" ? i : -1)).filter((i) => i >= 0), pb = pale.filter((i) => bots[i]);
    const champIdx = pb.length === 1 ? pb[0] : pale[0];
    const champ = champIdx === undefined ? "e" : sides[champIdx];
    const o = {}; for (const sd of SIDES31) o[sd] = sd === champ ? "e" : "p";
    return o;
  }
  function setTeam31(side, t) {
    if (!SIDES31.includes(side) || (t !== "p" && t !== "e")) return;
    const cur = Object.assign({}, loadTeams31());
    if (cur[side] === t) return;
    const oldLone = soloOf31(cur);
    if (t === "e") { for (const sd of SIDES31) cur[sd] = "p"; cur[side] = "e"; }
    else { cur[side] = "p"; if (side === oldLone) cur[SIDES31.find((sd) => sd !== side)] = "e"; }
    teams31 = normTeams31(cur); saveTeams31();
  }
  function applyTeams31(t) {
    if (!G || !validTeams31(t)) return;
    const o = normTeams31(t);
    G.m31 = 1; G.teams = o; G.solo = soloOf31(o);
  }
  const esc31 = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function seatLabel31(sd, r, local) {
    if (local) return sd === "p" ? "You" : "Computer " + ({ q: "2", e: "3", f: "4" })[sd];
    const sides = seatSides31(r), i = sides.indexOf(sd);
    if (i < 0 || !r) return "Seat";
    if ((r.teams || [])[i] == null) return "Open seat " + (i + 1);
    if ((r.bots || [])[i]) return "Computer (seat " + (i + 1) + ")";
    return (i + 1 === r.seat ? "You" : "Player " + (i + 1)) + (i === 0 ? " (host)" : "");
  }
  function teams31HTML(t, r, local, canEdit) {
    const solo = soloOf31(t);
    let order = local ? SIDES31.slice() : seatSides31(r).filter((sd) => SIDES31.includes(sd));
    if (order.length !== 4) order = SIDES31.slice();
    let h = "";
    if (canEdit) {
      h += '<div class="t31-presets" role="group" aria-label="3v1 presets">';
      h += '<button type="button" class="btn t31-pre" data-go="t31-pre-3v1"><b>3v1</b><span>You + 2 allies vs 1</span></button>';
      h += '<button type="button" class="btn t31-pre" data-go="t31-pre-1v3"><b>1v3</b><span>You solo vs 3</span></button>';
      h += "</div>";
    }
    h += '<div class="t31-seats">';
    for (const sd of order) {
      const tm = t[sd], champ = sd === solo, lab = seatLabel31(sd, r, local);
      h += '<div class="t31-seat tm-' + tm + (champ ? " champ" : "") + '"><div class="t31-who"><span class="t31-dot s-' + sd + '"></span><div><b>' + esc31(lab) + "</b><small>" + (champ ? "Lone Champion" : "One of the Three") + "</small></div></div>";
      if (canEdit) h += '<div class="t31-tog" role="group" aria-label="Team for ' + esc31(lab) + '"><button type="button" class="t31-b tm-p' + (tm === "p" ? " on" : "") + '" data-go="t31-set-' + sd + '-p" aria-pressed="' + (tm === "p") + '">Three</button><button type="button" class="t31-b tm-e' + (tm === "e" ? " on" : "") + '" data-go="t31-set-' + sd + '-e" aria-pressed="' + (tm === "e") + '">Lone</button></div>';
      else h += '<span class="t31-badge tm-' + tm + '">' + (champ ? "Lone Champion" : "Team of Three") + "</span>";
      h += "</div>";
    }
    h += "</div>";
    const three = SIDES31.filter((sd) => t[sd] === "p").map((sd) => seatLabel31(sd, r, local).replace(" (host)", ""));
    h += '<p class="t31-sum"><b>The Three:</b> ' + esc31(three.join(", ")) + " &nbsp;&middot;&nbsp; <b>Lone Champion:</b> " + esc31(seatLabel31(solo, r, local).replace(" (host)", "")) + "</p>";
    return h;
  }
  function render31Setup() {
    const box = document.getElementById("setup31"); if (!box) return;
    box.hidden = !mode31;
    if (!mode31) return;
    box.innerHTML = '<p class="t-note">Set up the teams: pick who is the <b>Lone Champion</b></p>' + teams31HTML(loadTeams31(), null, true, true) +
      '<div class="t31-start"><p class="t-note">Play 3v1 here against computers</p><div class="t31-diffs"><button type="button" class="diff" data-go="l31-apprentice">Apprentice</button><button type="button" class="diff rec" data-go="l31-adventurer">Adventurer</button><button type="button" class="diff" data-go="l31-legend">Legend</button></div></div>';
  }
  function render31Lobby(r) {
    const box = document.getElementById("lobby31"); if (!box) return false;
    const ses = netSes(), on = !!(ses && ses.m31);
    box.hidden = !on;
    const teamsEl = document.querySelector("#lobby4 .teams"); if (teamsEl) teamsEl.hidden = on;
    const h2 = document.querySelector("#lobby4 h2"); if (h2) h2.textContent = on ? "Your table · 3v1" : "Your table · 2v2";
    const lead = document.querySelector("#lobby4 .lead"); if (lead) lead.textContent = on ? "Share this code or link. Four seats: three against one Lone Champion. The host picks the teams." : "Share this code or link. Four seats, two to a team — players or computers.";
    if (!on) return false;
    if (!teams31) { let t = null; try { t = JSON.parse(localStorage.getItem(T31_KEY) || "null"); } catch (e) {} teams31 = validTeams31(t) ? normTeams31(t) : defaultTeams31Online(r); }
    const host = !!r.host;
    let h = '<p class="t-note">3v1 teams' + (host ? ": tap <b>Three</b> or <b>Lone</b> for each seat" : " (the host picks these)") + "</p>" + teams31HTML(teams31, r, false, host);
    if (host) {
      const bots = r.bots || [], tms = r.teams || [];
      h += '<div class="t31-bots">';
      if (tms.length < 4) { const k = tms.filter((x) => x === "E").length < 2 ? "E" : "P"; h += '<button class="btn tiny" data-go="bot4-' + k + '">Add computer</button>'; }
      if (bots.some(Boolean)) { const k = tms[bots.findIndex(Boolean)] === "P" ? "P" : "E"; h += '<button class="btn ghost tiny" data-go="unbot4-' + k + '">Remove computer</button>'; }
      h += "</div>";
    }
    box.innerHTML = h;
    return true;
  }
  async function startLocal31(diff) {
    stopWatch();
    try { if (netSes()) OnyxNet.session(null); } catch (e) {}
    net4 = null;
    const t = loadTeams31();
    newGame4(null);
    G.mode = "local4"; G.local4 = 1; G.localSide = "p"; G.bots = ["e", "q", "f"];
    if (DIFF[diff]) G.diff = diff;
    for (const sd of G.order) G.P[sd].gold = isBot(sd) ? (DIFF[G.diff] || DIFF.adventurer).start : 60;
    G.fac = {}; G.hcls = {}; for (const sd of G.order) { G.fac[sd] = sd === "p" ? myFac() : randFac(); G.hcls[sd] = sd === "p" ? myCls() : randCls(); }
    applyTeams31(t);
    setup31();
    show(null); document.body.classList.add("in-game");
    resize(); computeVis(); updateUI(); initialCam(); buildBoard();
    log("<b>3v1.</b> Three seats against one <b>Lone Champion</b>. The champion gets double income, +120 gold, extra guards and +40 keep HP.", "quest");
    if (G.side === me()) await beginPlayerTurn(true);
    else await maybeRunBots();
  }
  // ---- 3v1 ----
  const m31 = () => !!(G && G.m31);
  function setup31() {
    const s = G.solo; if (!s || !G.P[s]) return;
    G.P[s].gold += 120;
    const T = heart(s); if (T) { T.mhp += 40; T.hp += 40; for (const t of ["shield", "shield", "bow", "polearm"]) { const sp = spawnSpot(s); if (sp) makeUnit(s, UT[t] ? t : "shield", sp.c, sp.r); } }
  }
  // ---- stats screen + end screen ----
  function seatName(sd) { return (sd === me() ? "You · " : "") + armyName(sd); }
  function statRows() {
    if (G && G.lc) return lcStatRows();
    const rows = [["raised", "Units raised"], ["gin", "Gold earned"], ["gout", "Gold spent"], ["kills", "Foes slain"], ["lost", "Units lost"], ["bld", "Buildings raised"], ["razed", "Buildings razed"], ["dmg", "Damage dealt"], ["enc", "Ben encounters"]];
    return rv25() ? rows.filter(([k]) => k !== "enc") : rows;
  }
  function statsHTML() {
    const S = stSides().map((sd) => [sd, stOf(sd) || {}]);
    let h = '<table class="st-tab"><thead><tr><th></th>' + S.map(([sd]) => '<th class="tm-' + team(sd) + (sd === me() ? " me" : "") + '">' + seatName(sd) + "</th>").join("") + "</tr></thead><tbody>";
    for (const [k, n] of statRows()) h += "<tr><td>" + n + "</td>" + S.map(([, s]) => "<td>" + (s[k] || 0) + "</td>").join("") + "</tr>";
    h += "<tr><td>Army on the table</td>" + S.map(([sd]) => "<td>" + G.units.filter((u) => u.side === sd && !isBld(u)).length + "</td>").join("") + "</tr>";
    h += "<tr><td>Buildings standing</td>" + S.map(([sd]) => "<td>" + G.units.filter((u) => u.side === sd && isBld(u)).length + "</td>").join("") + "</tr>";
    h += "<tr><td>Hero level</td>" + S.map(([sd]) => { const hh = G.P[sd] && G.P[sd].hero; return "<td>" + (hh ? hh.lv : 1) + "</td>"; }).join("") + "</tr>";
    return h + "</tbody></table>";
  }
  function openStats() {
    if (!G) return;
    const m = $("#stats"); if (!m) return;
    $("#stats-body").innerHTML = statsHTML();
    $("#stats-turn").textContent = "Turn " + G.turn + (isTeams() ? (m31() ? " · 3v1 Last Stand" : " · 2v2") : "");
    if (G.lc) $("#stats-turn").textContent = "Turn " + G.turn + " · " + lcWxLabel(wxNow()) + " · " + G.lc.night + "/" + G.lc.nights + " nights survived";
    m.hidden = false;
  }
  function v4Results(winner) {
    const el = $("#result-v4"); if (!el) return;
    const S = stSides().map((sd) => [sd, stOf(sd) || {}]);
    const tmName = (t) => (G.lc ? (t === "p" ? "The Survivors" : "The Horde") : m31() ? (t === "p" ? "The Three Clans" : "The Lone Champion") : isTeams() ? (t === "p" ? "Team Emerald" : "Team Pale") : armyName(t));
    const aw = [];
    const best = (k, lo) => { let b = null; for (const [sd, s] of S) { const v = s[k] || 0; if (b === null || (lo ? v < b[1] : v > b[1])) b = [sd, v]; } return b; };
    const push = (k, title, unit, lo) => { const b = best(k, lo); if (b && (lo || b[1] > 0)) aw.push('<div class="aw"><b>' + title + "</b><span>" + armyName(b[0]) + "</span><small>" + b[1] + " " + unit + "</small></div>"); };
    push("kills", "Most Kills", "slain"); push("gin", "Richest Purse", "gold earned"); push("raised", "Drill Sergeant", "raised"); push("bld", "Master Mason", "built"); push("dmg", "Heaviest Hitter", "damage"); push("lost", "Ironhide", "lost", true); if (G.lc) { push("zslain", "Zombie Slayer", "slain"); push("scav", "Pack Rat", "scavenged"); push("meals", "Head Chef", "meals"); }
    let h = '<div class="r-banner tm-' + (winner || "p") + '"><small>Winner</small><b>' + tmName(winner === "e" ? "e" : "p") + "</b></div>";
    h += '<div class="r-cards">' + S.map(([sd, s]) => '<div class="r-card tm-' + team(sd) + (team(sd) === winner ? " won" : "") + (sd === me() ? " me" : "") + '"><h4>' + seatName(sd) + "</h4><ul>" + statRows().filter(([k]) => k !== "enc" || s.enc).map(([k, n]) => "<li><span>" + n + "</span><b>" + (s[k] || 0) + "</b></li>").join("") + "</ul></div>").join("") + "</div>";
    if (aw.length) h += '<p class="c-group">Tavern honours</p><div class="r-awards">' + aw.join("") + "</div>";
    el.innerHTML = h; el.hidden = false;
  }
  const MINI_IMG = { momba: "img/momba-mini.webp?v=u93", smithy: "img/smithy-mini.webp?v=u93", larder: "img/cellar-mini.webp?v=u93" }, MINI_K = { momba: "momba", smithy: "smithy", larder: "cellar" };


  // ================= OT²: Last Call (rules v17): zombie survival mode, its own setup screen and save slot =================
  const rv17 = () => !!(G && G.rv >= 17);
  const LC_SAVE = "onyx-lastcall-v1", LC_OPT = "onyx-lc-opts", LCV = "u93";
  const isLC = () => !!(G && G.lc);
  const LCC = ["soldier", "medic", "mechanic", "scavenger", "hunter", "firefighter", "preacher", "chef"];
  const LCZ = { walker: 1, runner: 1, zbrute: 1, spitter: 1, screamer: 1 };
  const isZ = (u) => !!(u && LCZ[u.type]);
  const lcSurv = (u) => !!(u && (u.side === "p" || u.side === "q"));
  const LC_ROSTER = ["forager", "shield", "polearm", "bow", "cook", "mage", "rider", "brute"];
  const FIGF = { survivors: "humans", horde: "undead" };
  Object.assign(UT, {
    walker: { hp: 12, ac: 9, atk: 3, dmg: [1, 6, 1], mv: 2, rng: 1, sight: 4, sup: 0, xp: 12, bounty: 3, bite: 35, glyph: "skull", names: { e: "Walker" }, desc: "Slow and endless. Its bite can turn a survivor." },
    runner: { hp: 7, ac: 11, atk: 4, dmg: [1, 4, 1], mv: 5, rng: 1, sight: 5, sup: 0, xp: 12, bounty: 3, bite: 30, glyph: "claw", names: { e: "Runner" }, desc: "Fast and fragile: move 5, 7 HP." },
    zbrute: { hp: 34, ac: 12, atk: 4, dmg: [1, 10, 3], mv: 2, rng: 1, sight: 4, sup: 0, xp: 40, bounty: 10, bite: 40, smash: 1, glyph: "fist", names: { e: "Brute" }, desc: "34 HP. Double damage to barricades and buildings." },
    spitter: { hp: 9, ac: 10, atk: 4, dmg: [1, 6, 1], mv: 2, rng: 3, sight: 5, sup: 0, xp: 20, bounty: 5, glyph: "wisp", names: { e: "Spitter" }, desc: "Spits green acid from 3 hexes away. Its acid doesn't bite." },
    screamer: { hp: 10, ac: 10, atk: 2, dmg: [1, 4, 0], mv: 3, rng: 1, sight: 5, sup: 0, xp: 25, bounty: 6, bite: 25, glyph: "skull", names: { e: "Screamer" }, desc: "Every turn it lives, its scream calls another Walker. Kill it first." },
    radio: { hp: 26, ac: 13, mv: 0, sight: 5, bld: 1, cost: [70, 0], glyph: "tower", names: { p: "Radio Tower" }, desc: "Burns 2 fuel at the start of each of your turns to broadcast a mayday. After 4 broadcasts the rescue chopper is on its way: it lands 2 turns later and you win." },
  });
  for (const k of ["walker", "runner", "zbrute", "spitter", "screamer", "radio"]) UT[k].key = k;
  Object.assign(DTN, { acid: "Acid" });
  { const Z = { blunt: 1, fire: 1, holy: 1, pierce: -1, slash: -1 }; Object.assign(RES_U, { walker: Z, runner: Z, spitter: Z, screamer: Z, zbrute: { fire: 1, holy: 1, pierce: -1, slash: -1 } }); }
  const LC_DT_H = { soldier: "pierce", medic: "blunt", mechanic: "blunt", scavenger: "slash", hunter: "pierce", firefighter: "slash", preacher: "holy", chef: "blunt" };
  const LC_DT_U = { forager: "blunt", shield: "blunt", bow: "pierce", mage: "fire", cook: "blunt", rider: "blunt", brute: "blunt", polearm: "pierce", spitter: "acid", walker: "slash", runner: "slash", zbrute: "blunt", screamer: "slash" };
  function lcDT(a) { if (!isLC() || !a) return null; if (a.type === "hero" && lcSurv(a)) return LC_DT_H[clsOf(a.side)] || null; return LC_DT_U[a.type] || null; }
  FAC.survivors = {
    name: "Survivors", folk: "The Last Call Crew", tag: "Scrap, grit and a hot meal", perk: "Last Call",
    perkDesc: "Ranged shots spend Ammo and everyone eats Food at dawn. Your hero's class gives every troop a perk.",
    strong: "Blunt and fire tear through the dead", weak: "Ammo and food run out",
    hero: { p: "Survivor One", q: "Survivor Two", e: "Survivor", f: "Survivor" },
    names: { shield: "Brawler", bow: "Shooter", mage: "Molotov Thrower", rider: "Biker", cook: "Field Medic", forager: "Scavenger", brute: "Bruiser", polearm: "Pitchfork", heart: "O'Neill's Tavern", smithy: "Workshop", larder: "Pantry", wall: "Barricade", watch: "Watchtower", radio: "Radio Tower", siege: "Mortar", flyer: "Drone" },
    mods: {
      forager: { desc: "Scavenger. End a move on a Scavenge Site and tap Search. Builds barricades, watchtowers, pantries and the Radio Tower." },
      shield: { hp: 18, desc: "Brawler with a bat: 18 HP and blunt damage, which the dead are weak to." },
      bow: { desc: "Shooter. Range 3. Every shot spends 1 Ammo. Piercing, which the dead shrug off a little." },
      mage: { magic: undefined, desc: "Molotov Thrower. Range 2 fire, which the dead are weak to. Every throw spends 1 Ammo." },
      rider: { desc: "Biker. Move 5 and +3 damage on a long charge. Needs the Great Hall upgrade at O'Neill's Tavern." },
      cook: { desc: "Field Medic. Patches up the most hurt neighbour each turn. With a Medic hero it also cleans bites next to it." },
      brute: { desc: "Bruiser with a sledgehammer: 30 HP and blunt damage. Needs the Workshop." },
      polearm: { desc: "Pitchfork. Reach 2: jabs over a barricade or a friend." },
      wall: { desc: "A barricade of planks, tires and sheet metal. Blocks everyone; the dead have to smash through it." },
      larder: { desc: "Pantry: +6 supply and +3 food each turn." },
      smithy: { desc: "Workshop: buy Armor, Attack and Resistance upgrades for each troop type, and Bruisers. +2 ammo a turn." },
    },
    want: { shield: 0.3, bow: 0.25, mage: 0.15, rider: 0.1, brute: 0.12, cook: 0.08 },
  };
  FAC.horde = { name: "The Horde", folk: "The Horde", tag: "", perk: "Hunger", perkDesc: "They never stop.", strong: "", weak: "", hero: { e: "The Horde", p: "The Horde" }, names: {}, mods: {}, want: {} };
  FABN.survivors = { smite: "Haymaker", stew: "Hot Soup", toast: "Rally", wall: "Hold the Line", bash: "Bat Swing", pin: "Kneecap Shot", volley: "Spray", fire: "Firebomb", trample: "Ram", spur: "Throttle", feast: "Hot Meal", haul: "Haul It", ladle: "Bandage Up", smash: "Sledge", crush: "Wrecking Swing", bombard: "Mortar", dive: "Drone Strike", soar: "Boost" };
  const LC_NAME = { soldier: "Sgt. Boudreaux", medic: "Doc Thibodeaux", mechanic: "Gator Guidry", scavenger: "Rat Landry", hunter: "Babineaux", firefighter: "Cap'n Fontenot", preacher: "Father LeBlanc", chef: "Chef O'Neill" };
  const LC_PERK = {
    soldier: "Ammo Discipline: ranged shots have a 1 in 2 chance to spend no Ammo, and your shooters get +1 to hit.",
    medic: "Triage: Field Medics (and your Medic) clean bites next to them at the start of your turn, and bites take 4 turns to turn instead of 3.",
    mechanic: "Jury-Rig: barricades cost half (8 scrap) and get +10 HP, and your Mechanic sets sentry turrets.",
    scavenger: "Light Fingers: +50% from every scavenge, sites refill in 3 turns instead of 5, and Scavengers get +1 move.",
    hunter: "Tracker: Shooters get +1 range and +1 damage.",
    firefighter: "Fireproof: Molotov Throwers deal +2 damage, and Spitter acid does 25% less to your crew.",
    preacher: "Last Rites: your crew gets +1 to hit at night, and bites take 4 turns to turn instead of 3.",
    chef: "Comfort Food: the crew eats half as much at dawn, Field Medics heal 2 more, and the Chef cooks meals that buff the whole squad.",
  };
  const lcM = (id, fx, lv, cd, mode, name, desc, x) => Object.assign({ id, fx, lv, cd, mode, name, desc }, mode === "free" ? { free: 1 } : null, x || null);
  const LCT = (t) => ({ survivors: t, humans: t, elves: t, orcs: t, undead: t, dwarves: t, lizardfolk: t, dragonborn: t, goblins: t });
  Object.assign(HCL, {
    soldier: { name: "Soldier", glyph: "bow", tag: "Rifle at range 3, steady under fire", stats: "Range 3 rifle, +1 to hit, +2 HP", title: LCT("Squad Leader"), mods: (b) => ({ hp: b.hp + 2, atk: b.atk + 1, rng: 3, sight: b.sight + 1, magic: undefined }),
      moves: [lcM("hpin", "pin", 1, 3, "tgt", "Suppressing Fire", "Shoot a foe in range. On a hit it can't move on its next turn."), lcM("hvolley", "volley", 2, 4, "tgt", "Full Auto", "Shoot a foe and up to 2 more foes within 2 hexes of it, each at -2 to hit."), lcM("toast", "toast", 3, 5, "free", "Rally the Squad", "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move."), lcM("bomb", "bomb", 4, 4, "tgt", "Frag Grenade", "Lob a grenade at a foe in range: 2d6 + level that ignores 2 Armor, and every foe next to it is splashed for half."), lcM("nat20", "nat20", 5, 6, "free", "Headshot", "Free action. The next shot this turn is an automatic critical hit.")] },
    medic: { name: "Medic", glyph: "ladle", tag: "Heals the crew and cures bites", stats: "Heals allies next to her each turn, cures bites", title: LCT("Field Surgeon"), mods: (b) => ({ hp: b.hp, rng: 1, magic: undefined, aura: (b.aura || 0) + 2 }),
      moves: [lcM("lccure", "lccure", 1, 3, "self", "Antidote", "Uses the action. Cures every bitten ally within 2 hexes and heals them 1d6 + level."), lcM("stew", "stew", 2, 4, "self", "Triage", "Heal the Medic and every ally within 2 hexes for 2d6 + level. Uses the action."), lcM("soullink", "soullink", 3, 4, "ally", "Transfusion", "Uses the action. Heal an ally within 3 hexes for 2d6 + level; the Medic heals half as much.", { rng: 3 }), lcM("hward", "wall", 4, 4, "self", "Stretcher Cover", "+3 Armor for the Medic and +1 Armor for adjacent allies until your next turn. Uses the action."), lcM("renew", "renew", 5, 6, "self", "Field Hospital", "Heal every ally within 3 hexes for 3d6 + level and shake off stuns and pins. Uses the action.")] },
    mechanic: { name: "Mechanic", glyph: "gear", tag: "Turrets, traps and cheap barricades", stats: "+2 HP, +1 Armor, wrench (blunt)", title: LCT("Grease Monkey"), mods: (b) => ({ hp: b.hp + 2, ac: b.ac + 1, rng: 1, magic: undefined }),
      moves: [lcM("turret", "turret", 1, 4, "hex", "Sentry Turret", "Uses the action. Set a sentry turret (14 HP, Armor 13) on an open hex within 2. It shoots the nearest foe within 2 at the end of your turn, then winds down.", { rng: 2 }), lcM("repair", "repair", 2, 3, "ally", "Patch Job", "Uses the action. Mend a barricade, building or turret of yours within 2 for 6 + level.", { rng: 2 }), lcM("trap", "trap", 3, 4, "hex", "Tripwire", "Uses the action. Hide a snare on an open hex within 2: the first foe to walk onto it stops and takes damage.", { rng: 2 }), lcM("bomb", "bomb", 4, 4, "tgt", "Pipe Bomb", "Throw a pipe bomb at a foe in range: 2d6 + level that ignores 2 Armor, and every foe next to it is splashed for half."), lcM("overdrive", "overdrive", 5, 6, "free", "Overclock", "Free action. Every turret and tower of yours within 4 hexes fires a shot right now.")] },
    scavenger: { name: "Scavenger", glyph: "sack", tag: "Quick, sneaky, finds the good stuff", stats: "+1 move, +1 sight, crits on 19+, -2 HP", title: LCT("Pack Rat"), mods: (b) => ({ hp: b.hp - 2, mv: b.mv + 1, sight: b.sight + 1, rng: 1, crit: 19, magic: undefined }),
      moves: [lcM("backstab", "backstab", 1, 2, "adj", "Crowbar Ambush", "Strike an adjacent foe. Against a wounded or isolated foe it hits much harder."), lcM("vanish", "vanish", 2, 4, "free", "Slip Away", "Free action, only with no foe next to her. Hidden until the end of your next turn."), lcM("hspur", "spur", 3, 3, "free", "Sprint", "Free action. +2 move this turn if she hasn't moved yet."), lcM("smoke", "smoke", 4, 5, "self", "Road Flare", "Uses the action. Hidden until the end of your next turn even with foes next to her."), lcM("assassinate", "assassinate", 5, 6, "adj", "Lights Out", "Strike an adjacent foe with advantage for +4d6.")] },
    hunter: { name: "Hunter", glyph: "bow", tag: "Bow at range 3, crits on 18-20", stats: "Range 3 bow, +1 to hit, +2 sight, crits on 18+, -4 HP", title: LCT("Swamp Tracker"), mods: (b) => ({ hp: b.hp - 4, atk: b.atk + 1, rng: 3, sight: b.sight + 2, crit: 18, magic: undefined }),
      moves: [lcM("hpin", "pin", 1, 3, "tgt", "Snare Shot", "Shoot a foe in range. On a hit it can't move on its next turn."), lcM("hvolley", "volley", 2, 4, "tgt", "Arrow Rain", "Shoot a foe and up to 2 more foes within 2 hexes of it, each at -2 to hit."), lcM("callwolf", "callwolf", 3, 3, "hex", "Call the Hounds", "Uses the action. Whistle up a hunting hound next to the Hunter (move 6, a d6+2 bite). It runs off after a few turns.", { rng: 1 }), lcM("nat20", "nat20", 4, 5, "free", "Deadeye", "Free action. The next shot this turn is an automatic critical hit."), lcM("toast", "toast", 5, 5, "free", "Hunter's Call", "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move.")] },
    firefighter: { name: "Firefighter", glyph: "axe", tag: "Tough, holds the door, swings an axe", stats: "+6 HP, +1 Armor, fire axe", title: LCT("Fire Captain"), mods: (b) => ({ hp: b.hp + 6, ac: b.ac + 1, rng: 1, magic: undefined }),
      moves: [lcM("smite", "smite", 1, 3, "adj", "Halligan Strike", "Strike an adjacent foe with advantage. On a hit: +1d6 damage and the foe is stunned for a turn."), lcM("guard", "guard", 2, 4, "self", "Hold the Door", "+3 Armor until your next turn, and every foe next to the Firefighter must attack him if it attacks at all. Uses the action."), lcM("hfire", "fire", 3, 3, "tgt", "Backdraft", "Blast a foe in range with fire. Foes next to it are splashed for half damage.", { dt: "fire" }), lcM("hcleave", "trample", 4, 3, "self", "Axe Sweep", "Strike every foe next to him (up to 3), each with its own roll and +2 damage."), lcM("toast", "toast", 5, 5, "free", "Second Wind", "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move.")] },
    preacher: { name: "Preacher", glyph: "mage", tag: "Holy light at range 2, steadies the crew", stats: "Range 2 holy light, -3 HP", title: LCT("Bayou Preacher"), mods: (b) => ({ hp: b.hp - 3, rng: 2, magic: true, dmg: [1, 8, b.dmg[2]] }),
      moves: [lcM("hfire", "fire", 1, 3, "tgt", "Holy Fire", "Holy light blasts a foe in range. Foes next to it are splashed for half."), lcM("ballad", "ballad", 2, 4, "free", "Hymn", "Free action. The Preacher and every ally within 2 get +1 to hit and +1 damage until your next turn."), lcM("frailty", "frailty", 3, 3, "tgt", "Judgement", "Half damage, but on a hit the foe is Frail through your next turn: -3 Armor."), lcM("renew", "renew", 4, 6, "self", "Revival", "Heal every ally within 3 hexes for 3d6 + level and shake off stuns and pins. Uses the action."), lcM("spiritstorm", "spiritstorm", 5, 5, "tgt", "Wrath of Heaven", "Strike a foe in range and up to 3 more foes next to it.")] },
    chef: { name: "Chef", glyph: "ladle", tag: "Cooks meals that buff the whole squad", stats: "+4 HP, cast-iron skillet (blunt, d8+1)", title: LCT("Head Chef"), mods: (b) => ({ hp: b.hp + 4, rng: 1, magic: undefined, dmg: [1, 8, b.dmg[2] + 1] }),
      moves: [lcM("lcgumbo", "lcgumbo", 1, 3, "self", "Bayou Gumbo", "Uses the action. A pot of dark-roux gumbo: the Chef and every ally within 2 heal 2d6 + level, and bitten friends get one more turn before they turn."), lcM("lcjamba", "lcjamba", 2, 4, "free", "Jambalaya", "Free action. A skillet of jambalaya for the whole crew: every one of your pieces deals +2 damage this turn."), lcM("lcbeignet", "lcbeignet", 3, 4, "free", "Café Noir & Beignets", "Free action. Chicory coffee and powdered sugar: allies within 3 get +2 to hit, and +1 move if they haven't moved."), lcM("lcboil", "lcboil", 4, 5, "self", "Crawfish Boil", "Uses the action. Spread the newspaper: +10 food, allies within 3 heal 6 and are Well Fed (+1 Armor) until your next turn."), lcM("nat20", "nat20", 5, 6, "free", "Chef's Kiss", "Free action. The Chef's next swing this turn is an automatic critical hit.")] },
  });
  const LCFX = { lccure: 1, lcgumbo: 1, lcjamba: 1, lcbeignet: 1, lcboil: 1 }, LCFX0 = Object.assign({}, LCFX);
  function lcAbReady(u, A, fx) {
    if (fx === "lccure") return G.units.some((o) => team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= 2 && (o.bit || o.hp < o.mhp));
    return true;
  }
  async function lcAbility(u, A, id, fx, target) {
    if (!LCFX0[fx]) { await lcAbility18(u, A, id, fx, target); return; }
    const nm = A.name, fr = isFriend(u);
    const allies = (R) => G.units.filter((o) => team(o.side) === team(u.side) && !isBld(o) && hexDist(o, u) <= R);
    if (fx === "lccure") {
      u.acted = true; let n = 0;
      for (const o of allies(2)) { if (o.bit) { o.bit = 0; o.bitK = 0; o.scr = 0; n++; G.lc.cured++; floatText(o.c, o.r, "Cured", "#9fe0b0"); } heal(o, rand(6) + u.lv, true); }
      if (fr) { log(uname(u) + " hands out <b>" + nm + "</b>: " + n + " bite" + (n === 1 ? "" : "s") + " cured.", "good"); Snd.play("heal"); ring(u.c, u.r, "#9fd59a"); }
    } else if (fx === "lcgumbo") {
      u.acted = true; const amt = rand(6) + rand(6) + u.lv;
      for (const o of allies(2)) { heal(o, amt, true); if (o.bit) { o.bit++; floatText(o.c, o.r, "+1 turn", "#9fe0b0"); } }
      if (fr) { log(uname(u) + " ladles out <b>" + nm + "</b>: the crew heals " + amt + ", and bitten friends hold on one more turn.", "good"); Snd.play("heal"); ring(u.c, u.r, "#f0d48e"); }
    } else if (fx === "lcjamba") {
      for (const o of G.units) if (o.side === u.side && !isBld(o)) { o.buff.jamba = 1; floatText(o.c, o.r, "+2 dmg", "#f0d48e"); }
      if (fr) { log("<b>" + nm + "!</b> A smoking skillet for everyone: +2 damage this turn.", "good"); Snd.play("level"); ring(u.c, u.r, "#f0d48e"); }
    } else if (fx === "lcbeignet") {
      for (const o of allies(3)) if (o.side === u.side) { o.buff.toast = true; if (!o.moved) o.buff.mv = 1; floatText(o.c, o.r, "+2 hit", "#f6e7b4"); }
      if (fr) { log("<b>" + nm + "</b>: chicory coffee and powdered sugar. Allies within 3 get +2 to hit and +1 move.", "good"); Snd.play("level"); ring(u.c, u.r, "#f6e7b4"); }
    } else if (fx === "lcboil") {
      u.acted = true; G.P[u.side].prov += 10;
      for (const o of allies(3)) { heal(o, 6, true); o.buff.fed = 1; floatText(o.c, o.r, "Well fed", "#f0d48e"); }
      if (fr) { log(uname(u) + " dumps a <b>" + nm + "</b> on the newspaper: +10 food, allies within 3 heal 6 and get +1 Armor until your next turn.", "good"); Snd.play("heal"); ring(u.c, u.r, "#f0d48e"); }
    }
    const s = stOf(u.side); if (s && (fx.indexOf("lc") === 0) && clsOf(u.side) === "chef") s.meals = (s.meals || 0) + 1;
    await sleep(pace === "fast" ? 150 : 380);
  }
  // ---- day and night: 3 day turns, then 2 night turns (Night N) ----
  function lcWx(turn) {
    const t = Math.max(1, turn | 0), pos = (t - 1) % 5, n = Math.floor((t - 1) / 5) + 1, night = pos >= 3;
    return { night, w: night && n >= 3 && pos === 4 ? "fog" : "clear", n, pos };
  }
  function lcWxLabel(W) { W = W && W.n ? W : lcWx(G.turn); return (W.night ? "Night " : "Day ") + W.n + (W.w === "fog" ? " · Fog" : ""); }
  function lcWxPop() {
    const W = lcWx(G.turn), L = G.lc;
    return '<p class="wp-h">' + lcWxLabel(W) + '</p><ul class="wp-l"><li class="me"><b>Day</b><span>3 turns. Scavenge, build and train. A few stragglers wander in.</span></li><li class="me"><b>Night</b><span>2 turns. The horde comes out of the edges of the map, bigger every night. The generator burns 1 fuel each night turn to keep the lights on; without it your crew sees 1 hex less.</span></li></ul><p class="wp-n">Nights survived: <b>' + L.night + "/" + L.nights + "</b> · Lights " + (L.lights ? "on" : "out") + " · Radio " + (L.chopper ? "chopper inbound" : L.radio + "/4") + "</p>";
  }
  // ---- resources: scrap (gold), food (provisions), fuel, ammo, cure kits ----
  function lcIncome(side) {
    let g = 5, p = 2;
    for (const t of G.map) if (t.owner === side) { if (t.t === "g") g += 3; else if (t.t === "p") p += 2; }
    p += 3 * G.units.filter((u) => u.side === side && u.type === "larder").length;
    if (G.rv >= 18) for (const pl of G.units.filter((u) => u.side === side && u.type === "plot")) p += 3 + (clsOf(side) === "farmer" ? 2 : 0) + (G.units.some((f) => svC(f) === "farmer" && team(f.side) === team(side) && hexDist(f, pl) === 1) ? 2 : 0);
    if (G.P[side].hall) g += 4;
    return { g, p };
  }
  function lcExtra(side) {
    return { f: 2 * G.map.filter((t) => t.owner === side && t.t === "G").length, a: 1 + 2 * G.units.filter((u) => u.side === side && u.type === "smithy").length };
  }
  function lcIncLine(inc) { const x = lcExtra(me()); return "Turn " + G.turn + ": +" + inc.g + " scrap, +" + inc.p + " food" + (x.f ? ", +" + x.f + " fuel" : "") + ", +" + x.a + " ammo."; }
  function lcCost(side, type) { if (type === "wall") return clsOf(side) === "mechanic" ? [8, 0] : G.rv >= 18 && clsOf(side) === "lumberjack" ? [10, 0] : [15, 0]; return null; }
  const lcHasRadio = () => G.units.some((x) => x.type === "radio" && lcSurv(x));
  function lcFB(u) {
    if (G.rv >= 18) {
      const c = svC(u);
      if (c === "scavenger" || c === "mechanic") return ["wall", "watch", "larder"].concat(lcHasRadio() ? [] : ["radio"]);
      if (c === "farmer") return ["plot", "wall"];
      if (c === "electrician") return ["efence", "wall"];
      return [];
    }
    return ["wall", "watch", "larder"].concat(lcHasRadio() ? [] : ["radio"]);
  }
  const LC_BUY = {
    cure: { cost: [25, 5], name: "Cure kit", desc: "Cures one bite. Used by itself when a bitten survivor starts its turn next to O'Neill's Tavern." },
    ammo: { cost: [20, 0], name: "Ammo crate", desc: "+6 ammo for shooters, molotovs and ranged heroes." },
    fuel: { cost: [30, 0], name: "Fuel can", desc: "+3 fuel for the generator and the Radio Tower." },
  };
  const lcIcon = (k) => '<svg class="ic" viewBox="0 0 24 24"><use href="#i-' + k + '"/></svg>';
  function lcBuy(side, k) {
    const B = LC_BUY[k], P = G.P[side]; if (!B) return false; const bc = lcBuyCost(side, k); if (!canAfford(side, bc)) return false;
    P.gold -= bc[0]; P.prov -= bc[1]; gOut(side, bc[0]);
    if (k === "cure") P.cure = (P.cure || 0) + 1; if (k === "ammo") P.ammo = (P.ammo || 0) + 6; if (k === "fuel") P.fuel = (P.fuel || 0) + 3;
    if (side === me()) { Snd.play("coin"); log("Bought: <b>" + B.name + "</b>.", "good"); }
    return true;
  }
  function lcSupplyHTML() {
    if (!isLC()) return "";
    let h = '<p class="c-group">Supplies</p><div class="cards">';
    for (const k in LC_BUY) { const B = LC_BUY[k], bc = lcBuyCost(me(), k), ok = canAfford(me(), bc) && !G.busy; h += '<button class="card" data-act="lcbuy-' + k + '" ' + (ok ? "" : "disabled") + '><span class="tok hall-ic lc-ic">' + lcIcon(k) + '</span><span class="c-name">' + B.name + '</span><span class="c-cost">' + costTxt(bc) + '</span><span class="c-desc">' + B.desc + "</span></button>"; }
    return h + "</div>";
  }
  function lcHud(P) {
    const el = $("#lc-res"); if (!el) return;
    el.hidden = !isLC(); if (!isLC()) return;
    $("#r-fuel").textContent = P.fuel || 0; $("#r-ammo").textContent = P.ammo || 0; $("#r-cure").textContent = P.cure || 0;
  }
  const lcRanged = (a, d) => lcSurv(a) && !isBld(a) && !reachU(a) && hexDist(a, d) > 1;
  function lcCanShoot(a, d) { if (needsLOS(a) && hexDist(a, d) > 1 && !lcLOS(a, d)) return false; if (!lcUsesAmmo(a, d)) return true; return (G.P[a.side].ammo || 0) > 0; }
  function lcSt(u, s) {
    const c = lcSurv(u) ? clsOf(u.side) : null;
    if (s.dmg) s.dmg = s.dmg.slice();
    if (c === "hunter" && u.type === "bow") { s.rng += 1; if (s.dmg) s.dmg[2] += 1; }
    if (c === "soldier" && u.type !== "hero" && s.rng > 1) s.atk += 1;
    if (c === "scavenger" && u.type === "forager") s.mv += 1;
    if (c === "firefighter" && u.type === "mage" && s.dmg) s.dmg[2] += 2;
    if (c === "preacher" && !isBld(u) && lcWx(G.turn).night) s.atk += 1;
    if (u.buff && u.buff.fed) s.ac += 1;
    if (G.rv >= 18) lcSt18(u, s);
    return s;
  }
  function lcDmg(v, a, d, o, notes) {
    if (a.buff && a.buff.jamba) { v += 2; notes.push("jambalaya"); }
    if (UT[a.type] && UT[a.type].smash && isBld(d)) { v *= 2; notes.push("smash"); }
    if (lcSurv(d) && clsOf(d.side) === "firefighter" && dtOf(a, o) === "acid") { v = Math.round(v * 0.75); notes.push("fireproof gear"); }
    if (G.rv >= 18 && svC(d) === "firefighter" && (dtOf(a, o) === "acid" || dtOf(a, o) === "fire")) { v = Math.ceil(v / 2); notes.push("turnout gear"); }
    return v;
  }
  async function attack(a, d, o) {
    if (rv19() && a && d && d.cl && a.side === d.cl && !(o && (o.counter || o.rec)) && !(G.replaying && !G.recording) && !isBld(a)) {
      if (await nacTakeBack(a, d)) return { hit: false, dmg: 0, crit: false, ctr: null, tb: true };
      if (!G.units.includes(a) || !G.units.includes(d) || G.over) return { hit: false, dmg: 0, crit: false, ctr: null };
    }
    if (!G || !G.lc) return attack0(a, d, o);
    if (lcUsesAmmo(a, d)) { const P = G.P[a.side]; if (!(clsOf(a.side) === "soldier" && Math.random() < 0.5)) P.ammo = Math.max(0, (P.ammo || 0) - 1); else if (isFriend(a)) floatText(a.c, a.r, "Ammo saved", "#f6e7b4"); }
    const hp0 = d.hp, ahp0 = a.hp;
    const dhp = d.hp, dc = { c: d.c, r: d.r };
    const res = await attack0(a, d, o);
    if (G.over) return res;
    if (G.rv >= 18) { await lcAfterHit(a, d, o, dhp, dc); if (G.over) return res; }
    if (isZ(a) && lcSurv(d) && !isBld(d) && G.units.includes(d) && d.hp < hp0 && !d.bit && UT[a.type].bite && rand(100) <= UT[a.type].bite) lcBite(d);
    if (isZ(d) && lcSurv(a) && !isBld(a) && G.units.includes(a) && a.hp < ahp0 && !a.bit && UT[d.type].bite && rand(100) <= UT[d.type].bite) lcBite(a);
    return res;
  }
  // ---- bites ----
  const lcBiteT = (side) => 3 + (clsOf(side) === "medic" || clsOf(side) === "preacher" || clsOf(side) === "surgeon" ? 1 : 0);
  function lcBite(d) {
    if (G.rv >= 18) { d.bit = lcBiteT(d.side); d.bitK = 0; d.scr = Math.max(d.scr || 0, 2); G.lc.bitten++; const s0 = stOf(d.side); if (s0) s0.bitten = (s0.bitten || 0) + 1; floatText(d.c, d.r, "Clawed?", "#e9e2b8"); log((isMine(d) ? "Your " : "An allied ") + uname(d) + " gets clawed. Was it a <b>bite</b>? Get a Medic, a Surgeon or a police dog to check.", "warn"); return; }
    d.bit = lcBiteT(d.side); G.lc.bitten++;
    const s = stOf(d.side); if (s) s.bitten = (s.bitten || 0) + 1;
    floatText(d.c, d.r, "Bitten!", "#a6f08a"); ring(d.c, d.r, "#7fbf6a");
    log((isMine(d) ? "Your " : "An allied ") + uname(d) + " is <b>bitten</b>! It turns in " + d.bit + " turns unless a Medic or a cure kit gets to it.", "warn");
  }
  async function lcTurnZ(u) {
    const c = u.c, r = u.r, nm = uname(u);
    G.lc.turned++; const s = stOf(u.side); if (s) s.turned = (s.turned || 0) + 1;
    log("<b>" + nm + " turns.</b> Grey skin, green eyes. It isn't one of yours any more.", "warn");
    floatText(c, r, "Turned", "#a6f08a"); ring(c, r, "#7fbf6a"); Snd.play("lose");
    await kill(u, null);
    if (G.over) return;
    if (!unitAt(c, r)) makeUnit("e", "walker", c, r, { moved: true, acted: true });
    computeVis();
  }
  function lcKilled(d, a) {
    if (d.cargo && d.cargo.length) lcSpill(d);
    if (window.OnyxLCFX && OnyxLCFX.ichorBurst) { const p = center(d.c, d.r); OnyxLCFX.ichorBurst(p.x, p.y, isZ(d) ? 12 : 8, !isZ(d)); }
    if (isZ(d) && a && lcSurv(a)) { G.lc.slain++; const s = stOf(a.side); if (s) s.zslain = (s.zslain || 0) + 1; }
    if (d.type === "heart" && lcSurv(d)) G.lc.why = "O'Neill's Tavern has fallen.";
  }
  async function lcLoseCheck() {
    if (!G.units.some((u) => lcSurv(u) && !isBld(u))) { G.lc.why = "Every survivor is gone."; await endGame("e"); }
  }
  // ---- the start of a survivor turn: dawn, the generator, the radio, food, bites ----
  async function lcAfterStart(side) {
    const P = G.P[side], L = G.lc, cls = clsOf(side), W = lcWx(G.turn), W0 = lcWx(G.turn - 1);
    const x = lcExtra(side); P.fuel = (P.fuel || 0) + x.f; P.ammo = (P.ammo || 0) + x.a;
    if (cls === "mechanic") for (const w of G.units) if (w.side === side && w.type === "wall" && !w.mk) { w.mk = 1; w.mhp += 10; w.hp += 10; }
    if (side === "p") {
      for (const t of G.map) if (t.t === "r" && t.searched && t.sT && G.turn >= t.sT) { t.searched = false; t.sT = 0; }
      if (G.turn > 1 && !W.night && W0.night) {
        L.night = W0.n; log("<b>Dawn.</b> Night " + W0.n + " survived. The dead slow down in the light.", "good"); Snd.play("level");
        await banner("Dawn", "Night " + W0.n + " of " + L.nights + " survived", 1300);
        if (L.night >= L.nights) { await endGame("p"); return; }
      }
      if (G.turn > 1 && W.night && !W0.night) { log("<b>Night " + W.n + " falls.</b> Light the lanterns. The horde is coming.", "warn"); await banner("Night " + W.n, "The horde is coming", 1300); }
      if (W.night) { if (P.fuel > 0) { P.fuel--; L.lights = 1; log("The generator hums: 1 fuel burned, the lights stay on."); } else { L.lights = 0; log("No fuel. The generator coughs out and the lights go dark (your crew sees 1 hex less).", "warn"); } } else L.lights = 1;
      if (L.chopper && G.turn >= L.chopper) { L.rescued = 1; log("<b>The rescue chopper lands on the roof of O'Neills!</b>", "good"); await banner("The chopper lands!", "Everybody on board", 1500); await endGame("p"); return; }
      if (!L.chopper && lcHasRadio()) {
        if (P.fuel >= 2) { P.fuel -= 2; L.radio++; log("<b>Mayday " + L.radio + "/4.</b> The Radio Tower burns 2 fuel and broadcasts over the parish.", "quest");
          if (L.radio >= 4) { L.chopper = G.turn + 2; log("<b>A voice answers!</b> A rescue chopper is on its way: hold out 2 more turns.", "good"); await banner("Mayday answered", "Hold out 2 more turns", 1400); }
        } else log("The Radio Tower needs 2 fuel to broadcast this turn.", "warn");
      }
    }
    if (G.turn > 1 && W.pos === 0) {
      const mouths = G.units.filter((u) => u.side === side && !isBld(u) && !SUMT[u.type]);
      const need = Math.max(0, (cls === "chef" ? Math.ceil(mouths.length / 2) : mouths.length) - (G.rv >= 18 && cls === "farmer" ? 2 : 0));
      if (P.prov >= need) { P.prov -= need; if (side === me() || side === "p") log("Breakfast at dawn: " + mouths.length + " mouths eat " + need + " food" + (cls === "chef" ? " (the Chef stretches it)" : "") + "."); }
      else { const short = need - P.prov; P.prov = 0; const hungry = mouths.slice().sort(() => Math.random() - 0.5).slice(0, short); for (const h of hungry) { h.hp = Math.max(1, h.hp - 3); floatText(h.c, h.r, "Hungry", "#e6c27a"); } log("Not enough food: " + hungry.length + " survivors go hungry (-3 HP).", "warn"); }
    }
    if (cls === "chef" || cls === "medic") for (const m of G.units.filter((m) => m.side === side && m.type === "cook")) for (const o of G.units) if (team(o.side) === team(side) && o !== m && !isBld(o) && hexDist(o, m) === 1 && o.hp < o.mhp) heal(o, cls === "chef" ? 2 : 1, unitSeen(o));
    const H = heart(side);
    if (G.rv >= 18) { await lcTraits(side); if (G.over) return; }
    for (const u of G.units.filter((u) => u.side === side && u.bit > 0)) {
      if (G.over) return;
      const med = G.rv >= 18 ? bitKnown(u) && clsOf(side) === "medic" && G.units.some((m) => team(m.side) === team(side) && m !== u && hexDist(m, u) <= 1 && svC(m) === "medic") : G.units.some((m) => team(m.side) === team(side) && m !== u && hexDist(m, u) <= 1 && (m.type === "cook" || m.type === "hero") && clsOf(m.side) === "medic");
      if (med) { u.bit = 0; u.bitK = 0; L.cured++; floatText(u.c, u.r, "Cured", "#9fe0b0"); log("A medic cleans " + uname(u) + "'s bite. Cured.", "good"); continue; }
      if (H && hexDist(u, H) <= 1 && P.cure > 0 && bitKnown(u)) { P.cure--; u.bit = 0; u.bitK = 0; L.cured++; floatText(u.c, u.r, "Cured", "#9fe0b0"); log(uname(u) + " uses a cure kit at O'Neill's Tavern. Cured.", "good"); continue; }
      u.bit--;
      if (u.bit <= 0) await lcTurnZ(u); else if (G.rv >= 18 && !u.bitK && u.bit === 1) lcReveal(u, "A fever sets in"); else if (bitKnown(u)) floatText(u.c, u.r, "Bitten · " + u.bit, "#a6f08a");
    }
    computeVis();
  }
  function lcWho() { const L = G.lc; return L.mode === "hot" ? (me() === "p" ? "Survivor One: " : "Survivor Two: ") + lcHeroName(me()) : "Your move, " + lcHeroName(me()); }
  function lcHeroName(s) { return LC_NAME[clsOf(s)] || "Survivor"; }
  // ---- the horde: spawns at the edges, walks a flow field to the nearest survivor piece, bites ----
  function lcSpawn() {
    const W = lcWx(G.turn), D = { apprentice: 0.7, adventurer: 1, legend: 1.4 }[G.diff] || 1;
    const live = G.units.filter(isZ).length, cap = 28;
    let n = 0;
    if (W.night) n = Math.ceil(((2 + 2 * W.n) * D) / 2) + (W.pos === 3 ? 1 : 0);
    else if (G.turn >= 3 && W.pos === 1) n = Math.max(1, Math.floor(W.n * D));
    n = Math.min(n, cap - live); if (n <= 0) return 0;
    const pool = ["walker", "walker", "walker"];
    if (W.night) pool.push("runner");
    if (W.n >= 2) pool.push("spitter", "runner");
    if (W.n >= 2 && W.night) pool.push("zbrute");
    if (W.n >= 3 && W.night) pool.push("screamer");
    if (W.n >= 4) pool.push("zbrute", "runner", "spitter");
    const surv = G.units.filter(lcSurv);
    const edge = (t) => t.c <= 1 || t.r <= 1 || t.c >= COLS - 2 || t.r >= ROWS - 2;
    const spots = G.map.filter((t) => edge(t) && TER[t.t].cost < 9 && !unitAt(t.c, t.r) && surv.every((u) => hexDist(u, t) >= 3)).sort(() => Math.random() - 0.5);
    let made = 0;
    for (let i = 0; i < n && i < spots.length; i++) { const z = makeUnit("e", pool[Math.floor(Math.random() * pool.length)], spots[i].c, spots[i].r); made++; if (G.rv >= 18 && (z.type === "runner" || z.type === "screamer") && (W.night || spots[i].t === "f") && Math.random() < 0.5) { z.hid = 1; z.hidT = 99; } }
    G.lc.spawned += made;
    if (made) log((W.night ? "<b>" + made + " dead</b> come out of the dark at the edge of town." : "<b>" + made + (made === 1 ? " straggler" : " stragglers") + "</b> shamble in out of the mist."), "warn");
    return made;
  }
  function lcFlow() {
    const D = new Array(COLS * ROWS).fill(1e9), q = [];
    for (const u of G.units) if (lcSurv(u)) for (const [c, r] of nbrs(u.c, u.r)) { const t = tileAt(c, r); if (!t || TER[t.t].cost > 9) continue; const k = key(c, r); if (D[k] > 0) { D[k] = 0; q.push([0, c, r]); } }
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, c, r] = q.shift(); if (d > D[key(c, r)]) continue;
      for (const [nc, nr] of nbrs(c, r)) {
        const t = tileAt(nc, nr); if (!t || TER[t.t].cost > 9) continue;
        const o = unitAt(nc, nr); if (o && lcSurv(o) && isBld(o)) continue;
        const nd = d + TER[t.t].cost, k = key(nc, nr); if (nd < D[k]) { D[k] = nd; q.push([nd, nc, nr]); }
      }
    }
    return D;
  }
  function lcPick(a, L) {
    if (!L.length) return null;
    if (UT[a.type] && UT[a.type].smash) { const b = L.filter(isBld); if (b.length) return b.sort((x, y) => x.hp - y.hp)[0]; }
    const u = L.filter((x) => !isBld(x)); if (u.length) return u.sort((x, y) => x.hp - y.hp)[0];
    return L.sort((x, y) => (y.type === "heart") - (x.type === "heart") || x.hp - y.hp)[0];
  }
  async function lcZombieAct(z) {
    if (z.acted && z.moved) return;
    if (z.type === "screamer" && !z.acted) {
      const sp = freeNear(z, 1);
      if (sp && G.units.filter(isZ).length < 30) {
        makeUnit("e", "walker", sp.c, sp.r, { moved: true, acted: true });
        if (seen(z.c, z.r)) { floatText(z.c, z.r, "SCREAM", "#9fe08a"); ring(sp.c, sp.r, "#7fbf6a"); log("A <b>Screamer</b> howls and another Walker shambles in.", "warn"); Snd.play("horn"); await sleep(220); }
      }
    }
    let T = lcPick(z, targetsFrom(z));
    if (T && !z.acted) { z.acted = true; await attack(z, T, {}); return; }
    if (z.moved) return;
    const F = lcFlow(), info = reach(z); let best = null, bs = F[key(z.c, z.r)];
    for (const [k] of info.res) { const v = F[k] + Math.random() * 0.4; if (v < bs) { bs = v; best = k; } }
    if (best !== null) { z.moved = true; await moveUnit(z, best % COLS, (best / COLS) | 0, info); }
    if (G.over || !G.units.includes(z)) return;
    T = lcPick(z, targetsFrom(z)); if (T && !z.acted) { z.acted = true; await attack(z, T, {}); }
  }
  async function lcHordePhase() {
    if (window.OnyxLCFX && OnyxLCFX.waveBanner && G && G.lc) { const W = lcWx(G.turn); const zc = G.units.filter(isZ).length; if (W.night) OnyxLCFX.waveBanner("NIGHT " + W.n + " · THE HORDE RISES", zc + " undead stalking the parish"); }
    G.side = "e";
    for (const u of G.units) if (u.side === "e") {
      u.moved = false; u.acted = false; u.buff = {};
      if (u.stun > 0) { u.stun--; u.moved = u.acted = true; }
      if (u.pin > 0) { u.pin--; u.moved = true; }
      if (u.weak > 0) u.weak--; if (u.frail > 0) u.frail--;
    }
    const n = lcSpawn(); computeVis(); updateUI();
    const W = lcWx(G.turn);
    await banner(W.night ? "Night " + W.n : "The dead stir", W.night ? (n ? n + " more out of the dark…" : "They're still out there…") : "Shapes shuffle in the mist…", pace === "fast" ? 500 : 900);
    const zs = G.units.filter((u) => u.side === "e" && !isBld(u)).sort((a, b) => (b.type === "runner") - (a.type === "runner"));
    for (const z of zs) { if (G.over) return; if (!G.units.includes(z)) continue; await lcZombieAct(z); }
    actor = null;
  }
  // ---- the AI ally (co-op): trains, holds near O'Neill's Tavern, shoots the nearest dead ----
  async function lcGuardAct(u) {
    const H = heart("p");
    let T = lcPick(u, targetsFrom(u));
    if (T && !u.acted) { u.acted = true; await attack(u, T, {}); }
    if (G.over || !G.units.includes(u) || u.moved || u.stun > 0) return;
    const zs = G.units.filter((z) => z.side === "e" && (!H || hexDist(z, H) <= 6));
    const want = Math.max(1, effRange(u));
    const score = (t) => (zs.length ? Math.min(...zs.map((z) => Math.abs(hexDist(t, z) - want))) : H ? Math.abs(hexDist(t, H) - 2) : 0) + (H && hexDist(t, H) > 4 ? 3 : 0);
    const info = reach(u); let best = null, bs = score(u);
    for (const [k] of info.res) { const t = { c: k % COLS, r: (k / COLS) | 0 }, v = score(t) + Math.random() * 0.3; if (v < bs) { bs = v; best = k; } }
    if (best !== null) { u.moved = true; await moveUnit(u, best % COLS, (best / COLS) | 0, info); }
    if (G.over || !G.units.includes(u)) return;
    T = lcPick(u, targetsFrom(u)); if (T && !u.acted) { u.acted = true; await attack(u, T, {}); }
  }
  async function lcAllyPhase() {
    const sd = "q";
    startTurn(sd); await lcAfterStart(sd); if (G.over) return; updateUI();
    await banner(lcHeroName(sd), "Your ally moves", pace === "fast" ? 450 : 800);
    const P = G.P[sd];
    if (G.rv >= 18) lcAllyRecruit(sd);
    else for (let i = 0; i < 3; i++) {
      const opts = ["shield", "bow", "shield", "mage", "cook", "brute", "polearm"].filter((t) => roster(sd).includes(t) && reqOk(sd, ub(sd, t)) && canAfford(sd, ub(sd, t).cost) && supplyUsed(sd) + ub(sd, t).sup <= supplyCap(sd));
      if (!opts.length || !train(sd, opts[Math.floor(Math.random() * opts.length)])) break;
    }
    if ((P.ammo || 0) < 4 && P.gold >= 40) lcBuy(sd, "ammo");
    for (const u of G.units.filter((x) => x.side === sd && !isBld(x))) { if (G.over) return; if (!G.units.includes(u)) continue; await lcGuardAct(u); }
    if (G.over) return;
    await structuresFire(sd); actor = null;
  }
  async function lcEndTurn() {
    const L = G.lc;
    if (me() === "p" && L.mode === "hot") { G.localSide = "q"; sel = null; await beginPlayerTurn(); return; }
    if (me() === "p" && L.mode === "ai") { await lcAllyPhase(); if (G.over) return; }
    G.localSide = "p";
    await lcHordePhase(); if (G.over) return;
    G.turn++;
    await beginPlayerTurn();
  }
  // ---- scavenge sites (the old ruins, re-skinned) ----
  async function lcScavenge(u) {
    const t = tileAt(u.c, u.r);
    if (t.t !== "r" || t.searched || u.acted || SUMT[u.type]) return;
    const cs = clsOf(u.side) === "scavenger", P = G.P[u.side];
    u.acted = true; t.searched = true; t.sT = G.turn + (cs ? 3 : 5);
    const roll = d20(), bonus = u.type === "hero" || u.type === "forager" ? 2 : 0, tot = roll + bonus, m = (v) => Math.round(v * (cs ? 1.5 : 1));
    let g = 0, f = 0, fu = 0, am = 0, cu = 0, verdict, kind = "check", amb = false;
    if (roll === 20) { g = m(40); f = m(10); fu = m(4); am = m(6); cu = 1; kind = "crit"; verdict = "Jackpot! An untouched gas-station storeroom"; }
    else if (roll <= 3) { amb = true; verdict = "Ambush! Something was waiting inside"; }
    else if (tot >= 17) { fu = m(3); am = m(6); cu = roll >= 18 ? 1 : 0; verdict = "A locked pickup: fuel cans and ammo"; }
    else if (tot >= 13) { am = m(4); fu = m(2); verdict = "A bait-and-tackle shop, half picked over"; }
    else if (tot >= 9) { f = m(10); g = m(5); verdict = "A pantry of red beans and rice"; }
    else { g = m(15); verdict = "Scrap metal and copper wire"; }
    P.gold += g; P.prov += f; P.fuel = (P.fuel || 0) + fu; P.ammo = (P.ammo || 0) + am; P.cure = (P.cure || 0) + cu; gIn(u.side, g);
    const sum = g + f + fu + am + cu; G.lc.scav += sum; { const s = stOf(u.side); if (s) s.scav = (s.scav || 0) + sum; }
    const parts = [g && "+" + g + " scrap", f && "+" + f + " food", fu && "+" + fu + " fuel", am && "+" + am + " ammo", cu && "+" + cu + " cure kit"].filter(Boolean).join(", ");
    if (isFriend(u) && !(G.replaying && !G.recording)) await Dice.roll({ value: roll, title: "Scavenge · " + uname(u), line: roll + (bonus ? " + " + bonus + " = " + tot : ""), verdict: verdict + (parts ? ": " + parts : "") , kind });
    if (isFriend(u)) log(uname(u) + " scavenges: " + verdict + (parts ? " (" + parts + ")" : "") + ".", amb ? "warn" : "good");
    if (parts) floatText(u.c, u.r, parts.split(", ")[0], "#d2ac5c");
    if (amb) { const sp = freeNear(u, 1); if (sp) { makeUnit("e", G.turn > 10 ? "runner" : "walker", sp.c, sp.r, { moved: true, acted: true }); ring(sp.c, sp.r, "#7fbf6a"); log("A Walker lurches out of the dark at " + uname(u) + ".", "warn"); } }
    computeVis();
  }
  // ---- re-skin the board's names while a Last Call table is up ----
  const LC_TER = { g: ["Scrap Yard", "+3 scrap each turn to whoever holds it. Stand a piece on it to claim it."], G: ["Gas Station", "+2 fuel each turn to whoever holds it. Stand a piece on it to claim it."], p: ["Garden Plot", "+2 food each turn to whoever holds it. Stand a piece on it to claim it."], r: ["Scavenge Site", "End a move here and Search it with a d20: scrap, food, fuel, ammo or a cure kit. Sometimes something is waiting inside. Refills after 5 turns."], f: ["Cypress Swamp", "Costs 2 move. Pieces standing here get +2 Armor."], h: ["Levee", "Costs 2 move. Shooters and molotovs here get +1 range and +1 to hit."], w: ["Bayou", "Impassable."], x: ["Wrecked Cars", "Impassable."], ".": ["Street", "Open ground."], m: ["Marsh", "Costs 2 move. Sucking mud: -1 Armor."], d: ["Old Bridge", "Costs 2 move."] };
  const LC_TER2 = { g: "Scrap Yard. +3 scrap each turn to whoever holds it.", G: "Gas Station. +2 fuel each turn to whoever holds it.", p: "Garden Plot. +2 food each turn to whoever holds it.", ".": "Street. Open ground: build barricades, watchtowers and pantries here." };
  const LC_SVG = {
    gold: '<circle cx="12" cy="12" r="8.6" fill="url(#gg)" stroke="#6f5522" stroke-width="1.2"/><path d="M12 5.2v2.4M12 16.4v2.4M5.2 12h2.4M16.4 12h2.4M7.2 7.2l1.7 1.7M15.1 15.1l1.7 1.7M7.2 16.8l1.7-1.7M15.1 8.9l1.7-1.7" stroke="#6f5522" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="#6f5522" stroke-width="1.4"/>',
    prov: '<rect x="6" y="5" width="12" height="15" rx="2" fill="url(#gg)" stroke="#6f5522" stroke-width="1.1"/><path d="M6 9h12M6 16h12" stroke="#6f5522" stroke-width="1"/><ellipse cx="12" cy="12.5" rx="3.2" ry="2" fill="#2f7a4f" stroke="#6f5522" stroke-width=".7"/>',
  };
  let terOrig = null;
  function lcSkin(on) {
    on = !!on;
    if (!terOrig) { terOrig = { t: {}, t2: {}, t2s: {} }; for (const k in TER) terOrig.t[k] = [TER[k].name, TER[k].info]; for (const k in TER2) terOrig.t2[k] = TER2[k]; }
    for (const k in LC_TER) if (TER[k]) { const v = on ? LC_TER[k] : terOrig.t[k]; TER[k].name = v[0]; TER[k].info = v[1]; }
    for (const k in LC_TER2) if (k in terOrig.t2) TER2[k] = on ? LC_TER2[k] : terOrig.t2[k];
    document.body.classList.toggle("lc", on);
    for (const k of ["gold", "prov"]) { const s = document.getElementById("i-" + k); if (!s) continue; if (!s.dataset.orig) s.dataset.orig = s.innerHTML; s.innerHTML = on ? LC_SVG[k] : s.dataset.orig; }
    const rg = $("#r-gold"), rp = $("#r-prov");
    if (rg && rg.parentNode) rg.parentNode.title = on ? "Scrap" : "Gold";
    if (rp && rp.parentNode) rp.parentNode.title = on ? "Food" : "Provisions";
    const cd = document.querySelector('#result [data-go="new"], #result [data-go="lastcall"]');
    if (cd) { cd.dataset.go = on ? "lastcall" : "new"; cd.textContent = on ? "Change setup" : "Change difficulty"; }
    const el = $("#lc-res"); if (el) el.hidden = !on;
    if (!on && window.OnyxLCFX && OnyxLCFX.hideResult) OnyxLCFX.hideResult();
  }

  // ================= OT²: Last Call 4.2 (rules v18): 19 classes, and every class is a recruitable troop =================
  // The class picked at setup is the HERO (an elite of that class with 5 moves and levels); O'Neill's Tavern trains any class as a troop.
  const LCC2 = ["soldier", "medic", "mechanic", "scavenger", "hunter", "firefighter", "preacher", "chef", "sniper", "demolition", "surgeon", "k9", "riotcop", "lumberjack", "swampguide", "scientist", "electrician", "trucker", "farmer"];
  const lc18 = () => !!(G && G.lc && G.rv >= 18);
  const LCT18 = LCC2.map((c) => "sv_" + c);
  const svC = (u) => (!u || !u.type ? null : u.type.startsWith("sv_") ? u.type.slice(3) : u.type === "hero" && lcSurv(u) ? clsOf(u.side) : null);
  const LC_WET = { w: 1, f: 1, m: 1, d: 1 };
  const SVU = {
    soldier: { hp: 14, ac: 13, atk: 4, dmg: [1, 8, 1], mv: 3, rng: 3, sight: 4, sup: 1, cost: [40, 6], glyph: "bow", desc: "Rifle at range 3. Every shot is a gunshot that spends 1 Ammo." },
    medic: { hp: 11, ac: 11, atk: 1, dmg: [1, 4, 0], mv: 3, rng: 1, sight: 3, sup: 1, cost: [45, 8], glyph: "ladle", desc: "Heals the most hurt neighbour 3 at the start of your turn and finds hidden bites next to her. Antidote cures bites within 2." },
    mechanic: { hp: 13, ac: 12, atk: 3, dmg: [1, 6, 1], mv: 3, rng: 1, sight: 3, sup: 1, cost: [45, 4], glyph: "gear", desc: "Builds barricades, watchtowers, pantries and the Radio Tower. Sets one sentry turret at a time; it stays until destroyed (6-turn cooldown)." },
    scavenger: { hp: 10, ac: 11, atk: 2, dmg: [1, 4, 1], mv: 4, rng: 1, sight: 4, sup: 1, cost: [25, 0], glyph: "sack", desc: "Move 4. Searches Scavenge Sites with +2 and builds barricades, watchtowers, pantries and the Radio Tower." },
    hunter: { hp: 11, ac: 12, atk: 4, dmg: [1, 8, 1], mv: 3, rng: 3, sight: 5, sup: 1, cost: [40, 6], crit: 19, glyph: "bow", desc: "Compound bow at range 3. Arrows are quiet and cost no Ammo. Crits on 19-20." },
    firefighter: { hp: 20, ac: 13, atk: 4, dmg: [1, 8, 1], mv: 3, rng: 1, sight: 3, sup: 2, cost: [50, 8], glyph: "axe", desc: "20 HP and a Halligan bar (blunt). Fireproof: acid and blasts do half to him." },
    preacher: { hp: 10, ac: 11, atk: 4, dmg: [1, 6, 1], mv: 3, rng: 2, sight: 4, sup: 1, cost: [45, 8], glyph: "mage", desc: "Holy light at range 2: no Ammo, and the dead are weak to it. Neighbours get +1 to hit." },
    chef: { hp: 14, ac: 12, atk: 3, dmg: [1, 6, 1], mv: 3, rng: 1, sight: 3, sup: 1, cost: [40, 4], glyph: "ladle", desc: "Cooks: +2 food every turn and heals every neighbour 2 at the start of your turn. Cast-iron skillet (blunt)." },
    sniper: { hp: 9, ac: 11, atk: 6, dmg: [1, 10, 3], mv: 2, rng: 5, sight: 6, sup: 2, cost: [60, 8], req: "watch", glyph: "bow", desc: "Scoped rifle at range 5, d10+3, 1 Ammo a shot. Needs a clear line of sight: cypress swamp, wrecked cars and buildings block it. Needs a Watchtower." },
    demolition: { hp: 12, ac: 11, atk: 4, dmg: [1, 8, 2], mv: 3, rng: 2, sight: 4, sup: 2, cost: [55, 6], req: "smithy", glyph: "fist", desc: "Throws charges at range 2 (1 Ammo). Every blast also hits everything next to the target for half, barricades and friends too, and clears wrecked cars. Needs the Workshop." },
    surgeon: { hp: 10, ac: 11, atk: 2, dmg: [1, 6, 0], mv: 3, rng: 1, sight: 3, sup: 1, cost: [55, 10], glyph: "ladle", desc: "Amputate: cut a found bite out of a neighbour for good. d20: 1-10 a leg (-2 move for life), 11-20 an arm (-1 or -2 attack for life). Heals neighbours 2 a turn and finds hidden bites next to him." },
    k9: { hp: 12, ac: 12, atk: 3, dmg: [1, 6, 1], mv: 3, rng: 1, sight: 4, sup: 2, cost: [55, 8], glyph: "claw", desc: "Comes with a police dog. The dog sniffs out hidden bites and lurking dead within 2 and pins what it bites." },
    riotcop: { hp: 22, ac: 17, atk: 3, dmg: [1, 6, 1], mv: 2, rng: 1, sight: 3, sup: 2, cost: [55, 6], glyph: "wall", desc: "Armor 17 behind a riot shield. Shield Wall: the dead must stop when they step next to him, so they can't slip past." },
    lumberjack: { hp: 18, ac: 12, atk: 4, dmg: [1, 10, 2], mv: 3, rng: 1, sight: 3, sup: 2, cost: [50, 6], glyph: "axe", desc: "Chainsaw, d10+2. Chainsaw Sweep cuts every foe next to him; Timber! fells a cypress next to him for +10 scrap." },
    swampguide: { hp: 12, ac: 12, atk: 3, dmg: [1, 6, 1], mv: 4, rng: 1, sight: 4, sup: 1, cost: [40, 4], glyph: "spear", desc: "Wades the bayou: bayou water, swamp, marsh and bridges cost him 1 move. Sets gator traps." },
    scientist: { hp: 9, ac: 10, atk: 1, dmg: [1, 4, 0], mv: 3, rng: 1, sight: 3, sup: 1, cost: [55, 10], glyph: "mage", desc: "Standing next to your Field Lab at the start of your turn: +1 vaccine research (2 fuel, 3 food). Finish the vaccine to win. While one lives, cure kits cost 15 scrap." },
    electrician: { hp: 12, ac: 12, atk: 4, dmg: [1, 6, 1], mv: 3, rng: 1, sight: 3, sup: 1, cost: [50, 6], glyph: "gear", desc: "Cattle prod: 1 hit in 3 stuns. Builds electric fences and sets shock traps." },
    trucker: { hp: 26, ac: 14, atk: 4, dmg: [1, 8, 3], mv: 6, rng: 1, sight: 4, sup: 3, cost: [70, 6], req: "smithy", glyph: "rider", desc: "A pickup truck: move 6, carries 2 survivors (Load Up, Drop Off), +3 damage ramming after a 3-hex drive, and Floor It ploughs straight through the dead. Needs the Workshop." },
    farmer: { hp: 16, ac: 12, atk: 4, dmg: [1, 8, 1], mv: 3, rng: 2, reach: 1, sight: 3, sup: 1, cost: [35, 0], glyph: "spear", desc: "Pitchfork with reach 2. Plants farm plots (+3 food a turn, +2 more with a Farmer next to it) and builds barricades." },
  };
  for (const c of LCC2) if (!LVTYPES.includes("sv_" + c)) LVTYPES.push("sv_" + c);
  const LC_CN = { soldier: "Soldier", medic: "Medic", mechanic: "Mechanic", scavenger: "Scavenger", hunter: "Hunter", firefighter: "Firefighter", preacher: "Preacher", chef: "Chef", sniper: "Sniper", demolition: "Demolition", surgeon: "Surgeon", k9: "K9 Handler", riotcop: "Riot Cop", lumberjack: "Lumberjack", swampguide: "Swamp Guide", scientist: "Scientist", electrician: "Electrician", trucker: "Pickup Truck", farmer: "Farmer" };
  for (const c of LCC2) { UT["sv_" + c] = Object.assign({ xp: 30, bounty: 0, names: { p: LC_CN[c], q: LC_CN[c] }, key: "sv_" + c }, SVU[c]); }
  Object.assign(UT, {
    k9dog: { hp: 10, ac: 13, atk: 4, dmg: [1, 6, 1], mv: 5, rng: 1, sight: 5, sup: 0, xp: 10, bounty: 0, glyph: "claw", key: "k9dog", names: { p: "Police Dog", q: "Police Dog" }, desc: "Move 5. Sniffs out hidden bites and lurking dead within 2 at the start of your turn, and a bite pins a zombie in place for a turn." },
    lab: { hp: 20, ac: 12, mv: 0, sight: 2, bld: 1, cost: [60, 10], glyph: "mage", key: "lab", names: { p: "Field Lab", q: "Field Lab" }, desc: "Built within 2 hexes of O'Neill's Tavern (one only). A Scientist next to it researches the vaccine: finish 10 research to win." },
    efence: { hp: 16, ac: 13, mv: 0, sight: 1, bld: 1, cost: [25, 0], glyph: "wall", key: "efence", names: { p: "Electric Fence", q: "Electric Fence" }, desc: "Blocks the way. At the end of your turn it shocks every zombie next to it for 1d6 + 1. The fences burn 1 fuel between them each night turn; with no fuel they go dead." },
    plot: { hp: 10, ac: 10, mv: 0, sight: 1, bld: 1, cost: [20, 0], glyph: "barrel", key: "plot", names: { p: "Farm Plot", q: "Farm Plot" }, desc: "+3 food each turn, and +2 more when a Farmer stands next to it." },
  });
  Object.assign(FAC.survivors.names, { cturret: "Sentry Turret", k9dog: "Police Dog", lab: "Field Lab", efence: "Electric Fence", plot: "Farm Plot" });
  for (const c of LCC2) FAC.survivors.names["sv_" + c] = LC_CN[c];
  Object.assign(LC_DT_U, { sv_soldier: "pierce", sv_medic: "blunt", sv_mechanic: "blunt", sv_scavenger: "slash", sv_hunter: "pierce", sv_firefighter: "blunt", sv_preacher: "holy", sv_chef: "blunt", sv_sniper: "pierce", sv_demolition: "fire", sv_surgeon: "slash", sv_k9: "blunt", k9dog: "slash", sv_riotcop: "blunt", sv_lumberjack: "slash", sv_swampguide: "pierce", sv_scientist: "blunt", sv_electrician: "fire", sv_trucker: "blunt", sv_farmer: "pierce", cturret: "pierce" });
  Object.assign(LC_DT_H, { sniper: "pierce", demolition: "fire", surgeon: "slash", k9: "blunt", riotcop: "blunt", lumberjack: "slash", swampguide: "pierce", scientist: "fire", electrician: "fire", trucker: "blunt", farmer: "pierce" });
  Object.assign(LC_NAME, { sniper: "Ghost Arceneaux", demolition: "Boom-Boom Broussard", surgeon: "Dr. Hebert", k9: "Officer Guidry & Roux", riotcop: "Sgt. Melancon", lumberjack: "Big Theriot", swampguide: "Pierre Delcambre", scientist: "Dr. Naquin", electrician: "Sparky Mouton", trucker: "Hollis \"Diesel\" Romero", farmer: "Ma Fontenot" });
  Object.assign(LC_PERK, {
    sniper: "Spotter: every gun in your crew gets +1 to hit, and Snipers +1 range.",
    demolition: "Blasting Caps: every blast your crew sets off does +2 damage.",
    surgeon: "Steady Hands: Surgeons and Medics heal 2 more, and bites take 4 turns to turn instead of 3.",
    k9: "Good Boy: police dogs get +4 HP and sniff from 3 hexes away.",
    riotcop: "Riot Line: your crew gets +1 Armor standing next to a Riot Cop or a barricade.",
    lumberjack: "Sawmill: barricades cost 10 scrap and Timber! gives +15 scrap.",
    swampguide: "Bayou Born: your whole crew pays 1 move for swamp and marsh, and gator traps hit 3 harder.",
    scientist: "Lab Rat: every Scientist researches 1 more each turn, and cure kits cost 12 scrap.",
    electrician: "Live Wire: electric fences need no fuel, and shock traps jolt for 2 more.",
    trucker: "Convoy: Pickups and Scavengers get +1 move.",
    farmer: "Green Thumb: farm plots grow 2 more food, and dawn breakfast costs 2 less.",
  });
  // ---- the 11 new hero classes (the elite version: 5 moves, levels) ----
  Object.assign(HCL, {
    sniper: { name: "Sniper", glyph: "bow", tag: "One shot, one kill at range 5", stats: "Range 5 rifle, +2 to hit, -6 HP, -1 move, needs line of sight", title: LCT("Overwatch"), mods: (b) => ({ hp: b.hp - 6, atk: b.atk + 2, rng: 5, sight: b.sight + 2, mv: b.mv - 1, crit: 19, magic: undefined }),
      moves: [lcM("lchead", "lchead", 1, 3, "tgt", "Headshot", "Take a careful shot at a foe in clear line of sight: advantage and +1d6 damage."), lcM("hpin", "pin", 2, 3, "tgt", "Kneecap", "Shoot a foe in range. On a hit it can't move on its next turn."), lcM("vanish", "vanish", 3, 4, "free", "Ghillie Suit", "Free action, only with no foe next to her. Hidden until the end of your next turn."), lcM("nat20", "nat20", 4, 5, "free", "Steady Breath", "Free action. The next shot this turn is an automatic critical hit."), lcM("hvolley", "volley", 5, 5, "tgt", "Double Tap", "Shoot a foe and up to 2 more foes within 2 hexes of it, each at -2 to hit.")] },
    demolition: { name: "Demolition", glyph: "fist", tag: "Explosives that clear a street", stats: "Range 2 charges that splash everything next to the target, -2 HP", title: LCT("Blast Master"), mods: (b) => ({ hp: b.hp - 2, rng: 2, magic: undefined, dmg: [1, 8, b.dmg[2]] }),
      moves: [lcM("lcdyn", "lcdyn", 1, 3, "tgt", "Dynamite", "Light a bundle and throw it at a foe within 3: 2d6 + level, and everything next to it takes half: friends, barricades and wrecked cars too (wrecks are cleared).", { rng: 3 }), lcM("trap", "trap", 2, 4, "hex", "Tripwire Mine", "Uses the action. Hide a mine on an open hex within 2. The first zombie to step on it is hurt and held for a turn.", { rng: 2 }), lcM("smoke", "smoke", 3, 5, "self", "Smoke Charge", "Uses the action. Hidden until the end of your next turn, and neighbours get smoke cover."), lcM("bomb", "bomb", 4, 4, "tgt", "Pipe Bomb", "Throw a pipe bomb at a foe in range: 2d6 + level that ignores 2 Armor, and every foe next to it is splashed for half."), lcM("lcbig", "lcbig", 5, 6, "tgt", "The Big One", "A satchel charge at a foe within 3: 3d6 + level, and everything within 2 of it takes half.", { rng: 3 })] },
    surgeon: { name: "Surgeon", glyph: "ladle", tag: "Cuts the bite out for good", stats: "Heals, finds hidden bites and amputates them", title: LCT("Trauma Surgeon"), mods: (b) => ({ hp: b.hp, rng: 1, magic: undefined, aura: (b.aura || 0) + 1 }),
      moves: [lcM("lcamp", "lcamp", 1, 2, "ally", "Amputate", "Uses the action. Cut a found bite out of a neighbour for good. Roll a d20: 1-10 a leg comes off (-2 move for life), 11-20 an arm (-1 or -2 attack and to-hit for life)."), lcM("stew", "stew", 2, 4, "self", "Triage", "Heal the Surgeon and every ally within 2 hexes for 2d6 + level. Uses the action."), lcM("soullink", "soullink", 3, 4, "ally", "Transfusion", "Uses the action. Heal an ally within 3 hexes for 2d6 + level; the Surgeon heals half as much.", { rng: 3 }), lcM("lccure", "lccure", 4, 4, "self", "Antiviral", "Uses the action. Cures every bitten ally within 2 hexes and heals them 1d6 + level."), lcM("renew", "renew", 5, 6, "self", "Miracle Surgery", "Heal every ally within 3 hexes for 3d6 + level and shake off stuns. Uses the action.")] },
    k9: { name: "K9 Handler", glyph: "claw", tag: "A police dog that sniffs out bites", stats: "+2 sight, comes with a police dog", title: LCT("Dog Handler"), mods: (b) => ({ hp: b.hp, sight: b.sight + 2, rng: 1, magic: undefined }),
      moves: [lcM("lcsniff", "lcsniff", 1, 2, "free", "Sniff Out", "Free action. The dog works the street: every hidden bite and lurking zombie within 4 of the handler or the dog is found."), lcM("lcsic", "lcsic", 2, 3, "free", "Sic 'Em", "Free action. Your police dog bounds at the nearest zombie it can reach within 5 and bites with advantage; a hit pins it."), lcM("callwolf", "callwolf", 3, 3, "hex", "Call the Pack", "Uses the action. Whistle up a stray hound next to the handler (move 6, a d6+2 bite). It runs off after 3 turns.", { rng: 1 }), lcM("smite", "smite", 4, 3, "adj", "Baton Takedown", "Strike an adjacent foe with advantage. On a hit: +1d6 damage and the foe is stunned for a turn."), lcM("toast", "toast", 5, 5, "free", "Pack Leader", "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move.")] },
    riotcop: { name: "Riot Cop", glyph: "wall", tag: "Shield wall: the dead can't slip past", stats: "+6 HP, +3 Armor, -1 move", title: LCT("Shield Sergeant"), mods: (b) => ({ hp: b.hp + 6, ac: b.ac + 3, mv: b.mv - 1, rng: 1, magic: undefined }),
      moves: [lcM("guard", "guard", 1, 4, "self", "Shield Wall", "+3 Armor until your next turn, and every foe next to the Riot Cop must attack him if it attacks at all. Uses the action."), lcM("smite", "smite", 2, 3, "adj", "Baton Strike", "Strike an adjacent foe with advantage. On a hit: +1d6 damage and the foe is stunned for a turn."), lcM("wall", "wall", 3, 3, "self", "Hold the Line", "Raise the shield: +3 Armor for him and +1 Armor for every neighbour until your next turn. Uses the action."), lcM("bash", "bash", 4, 3, "adj", "Shield Bash", "Slam an adjacent foe with advantage. On a hit it is stunned for a turn."), lcM("toast", "toast", 5, 5, "free", "Riot Line", "Free action. Every one of your pieces gets +2 to hit this turn, and pieces that haven't moved get +1 move.")] },
    lumberjack: { name: "Lumberjack", glyph: "axe", tag: "A chainsaw that cleaves through crowds", stats: "+4 HP, chainsaw d10", title: LCT("Bull of the Woods"), mods: (b) => ({ hp: b.hp + 4, rng: 1, magic: undefined, dmg: [1, 10, b.dmg[2]] }),
      moves: [lcM("hcleave", "trample", 1, 2, "self", "Chainsaw Sweep", "Cut every foe next to him (up to 3), each with its own roll and +2 damage."), lcM("lcchop", "lcchop", 2, 2, "hex", "Timber!", "Uses the action. Fell a cypress next to him: the swamp becomes street and you get +10 scrap.", { rng: 1 }), lcM("smite", "smite", 3, 3, "adj", "Overhead Cut", "Strike an adjacent foe with advantage. On a hit: +1d6 damage and the foe is stunned for a turn."), lcM("assassinate", "assassinate", 4, 5, "adj", "Rip Cord", "Strike an adjacent foe with advantage and +1d6 damage; a badly hurt zombie is cut down outright."), lcM("nat20", "nat20", 5, 6, "free", "Full Throttle", "Free action. The next swing this turn is an automatic critical hit.")] },
    swampguide: { name: "Swamp Guide", glyph: "spear", tag: "Wades the bayou and sets gator traps", stats: "+1 move; bayou, swamp and marsh cost 1", title: LCT("Bayou Pilot"), mods: (b) => ({ hp: b.hp, mv: b.mv + 1, rng: 1, magic: undefined }),
      moves: [lcM("trap", "trap", 1, 3, "hex", "Gator Trap", "Uses the action. Hide a gator trap on an open hex within 2. The first zombie to step in it is hurt and held for a turn.", { rng: 2 }), lcM("hspur", "spur", 2, 3, "free", "Pole Vault", "Free action. +2 move this turn if he hasn't moved yet."), lcM("vanish", "vanish", 3, 4, "free", "Into the Reeds", "Free action, only with no foe next to him. Hidden until the end of your next turn."), lcM("hpin", "pin", 4, 3, "tgt", "Gator Hook", "Hook a foe in reach. On a hit it can't move on its next turn."), lcM("callwolf", "callwolf", 5, 5, "hex", "Old Gator", "Uses the action. Call up a hungry hound of the bayou next to him (move 6, a d6+2 bite) for 3 turns.", { rng: 1 })] },
    scientist: { name: "Scientist", glyph: "mage", tag: "Researches a vaccine: a third way to win", stats: "Research +2 a turn at the Field Lab, range 2 flasks, -4 HP", title: LCT("Head of Research"), mods: (b) => ({ hp: b.hp - 4, rng: 2, magic: undefined, dmg: [1, 6, b.dmg[2] - 1] }),
      moves: [lcM("lcresearch", "lcresearch", 1, 3, "free", "Breakthrough", "Free action, next to your Field Lab: +1 vaccine research right now (2 fuel, 3 food)."), lcM("lccure", "lccure", 2, 4, "self", "Antiviral", "Uses the action. Cures every bitten ally within 2 hexes and heals them 1d6 + level."), lcM("frailty", "frailty", 3, 3, "tgt", "Corrosive Flask", "Half damage, but on a hit the foe is Frail through your next turn: -3 Armor."), lcM("smoke", "smoke", 4, 5, "self", "Smoke Flask", "Uses the action. Hidden until the end of your next turn, and neighbours get smoke cover."), lcM("lcsynth", "lcsynth", 5, 8, "free", "Eureka!", "Free action, next to your Field Lab: +3 vaccine research right now (4 fuel, 6 food).")] },
    electrician: { name: "Electrician", glyph: "gear", tag: "Shock traps and live fences", stats: "+1 Armor, a cattle prod that stuns", title: LCT("Lineman"), mods: (b) => ({ hp: b.hp, ac: b.ac + 1, rng: 1, magic: undefined }),
      moves: [lcM("lcshock", "lcshock", 1, 3, "hex", "Shock Trap", "Uses the action. Hide a shock trap on an open hex within 2. The first zombie on it is jolted for 1d6+2 and stunned for a turn.", { rng: 2 }), lcM("lcwire", "lcwire", 2, 3, "hex", "String Wire", "Uses the action. Put up an Electric Fence on an open hex next to her for 10 scrap.", { rng: 1 }), lcM("chain", "chain", 3, 4, "tgt", "Arc Flash", "Zap a foe within reach and arc to up to 3 more foes within 2 of it."), lcM("repair", "repair", 4, 3, "ally", "Rewire", "Uses the action. Mend a barricade, fence, building or turret of yours within 2 for 6 + level.", { rng: 2 }), lcM("overdrive", "overdrive", 5, 6, "free", "Power Surge", "Free action. Every turret and tower of yours within 4 fires a shot right now (+2 to hit, +2 damage).")] },
    trucker: { name: "Trucker", glyph: "rider", tag: "Drives a pickup: hauls the crew, rams the dead", stats: "Drives a pickup: move 6, +8 HP, carries 2", title: LCT("Road Captain"), mods: (b) => ({ hp: b.hp + 8, mv: 6, rng: 1, magic: undefined }),
      moves: [lcM("lcload", "lcload", 1, 1, "ally", "Load Up", "Uses the action. An ally next to the pickup climbs in the bed (2 at most). They ride along safe until you drop them off."), lcM("lcdrop", "lcdrop", 1, 0, "hex", "Drop Off", "Free action. One rider hops out onto an open hex next to the pickup.", { rng: 1, free: 1 }), lcM("lcfloor", "lcfloor", 2, 3, "hex", "Floor It", "Uses the move and the action. Drive up to 4 hexes in a straight line: every zombie in the way takes 2d6 + 2 + level and is shoved aside.", { rng: 4 }), lcM("hcleave", "trample", 3, 3, "self", "Donuts", "Spin the pickup: strike every foe next to it (up to 3), each with its own roll and +2 damage."), lcM("hspur", "spur", 4, 3, "free", "Nitro", "Free action. +2 move this turn if the pickup hasn't moved yet.")] },
    farmer: { name: "Farmer", glyph: "spear", tag: "Grows food, pitchfork with reach 2", stats: "+4 HP, reach-2 pitchfork, plants farm plots", title: LCT("Old Homesteader"), mods: (b) => ({ hp: b.hp + 4, rng: 2, magic: undefined }),
      moves: [lcM("lcplant", "lcplant", 1, 2, "hex", "Plant a Plot", "Uses the action. Turn an open street hex next to him into a Farm Plot (+3 food a turn) for 10 scrap.", { rng: 1 }), lcM("smite", "smite", 2, 3, "adj", "Pitchfork Jab", "Strike an adjacent foe with advantage. On a hit: +1d6 damage and the foe is stunned for a turn."), lcM("stew", "stew", 3, 4, "self", "Supper Bell", "Heal the Farmer and every ally within 2 hexes for 2d6 + level. Uses the action."), lcM("guard", "guard", 4, 4, "self", "Stubborn as a Mule", "+3 Armor until your next turn, and every foe next to him must attack him if it attacks at all. Uses the action."), lcM("lcharvest", "lcharvest", 5, 6, "free", "Bumper Crop", "Free action. +4 food for every Farm Plot you hold.")] },
  });
  // troop kits: a simplified version of the class (1-3 moves, all from level 1)
  const lcTm = (id, fx, cd, mode, name, desc, x) => lcM(id, fx, 1, cd, mode, name, desc, x);
  const LCK = {
    sv_soldier: [lcTm("t_pin", "pin", 3, "tgt", "Suppressing Fire", "Shoot a foe in range (1 Ammo). On a hit it can't move on its next turn.")],
    sv_medic: [lcTm("t_cure", "lccure", 4, "self", "Antidote", "Uses the action. Cures every bitten ally within 2 (found or not) and heals them 1d6 + 1.")],
    sv_mechanic: [lcTm("t_turret", "turret", 6, "hex", "Sentry Turret", "Uses the action. Set a sentry turret (14 HP, Armor 13) on an open hex within 2. It shoots the nearest foe within 2 at the end of your turn and stays until destroyed. One at a time per Mechanic; 6-turn cooldown.", { rng: 2 }), lcTm("t_repair", "repair", 3, "ally", "Patch Job", "Uses the action. Mend a barricade, building or turret of yours within 2 for 7.", { rng: 2 })],
    sv_scavenger: [lcTm("t_spur", "spur", 3, "free", "Sprint", "Free action. +2 move this turn if she hasn't moved yet.")],
    sv_hunter: [lcTm("t_snare", "pin", 3, "tgt", "Snare Shot", "Shoot a foe in range. On a hit it can't move on its next turn.")],
    sv_firefighter: [lcTm("t_guard", "guard", 4, "self", "Hold the Door", "+3 Armor until your next turn, and every foe next to him must attack him if it attacks at all. Uses the action.")],
    sv_preacher: [lcTm("t_hymn", "ballad", 4, "free", "Hymn", "Free action. He and every ally within 2 get +1 to hit and +1 damage until your next turn.")],
    sv_chef: [lcTm("t_gumbo", "lcgumbo", 4, "self", "Pot of Gumbo", "Uses the action. The Chef and every ally within 2 heal 2d6 + 1, and bitten friends get one more turn.")],
    sv_sniper: [lcTm("t_head", "lchead", 3, "tgt", "Headshot", "A careful shot at a foe in clear line of sight: advantage and +1d6 damage (1 Ammo).")],
    sv_demolition: [lcTm("t_dyn", "lcdyn", 3, "tgt", "Dynamite", "Throw a bundle at a foe within 3: 2d6 + 1, and everything next to it takes half (friends, barricades and wrecks too).", { rng: 3 })],
    sv_surgeon: [lcTm("t_amp", "lcamp", 2, "ally", "Amputate", "Uses the action. Cut a found bite out of a neighbour for good. d20: 1-10 a leg (-2 move for life), 11-20 an arm (-1 or -2 attack for life).")],
    sv_k9: [lcTm("t_sniff", "lcsniff", 2, "free", "Sniff Out", "Free action. The dog finds every hidden bite and lurking zombie within 4 of the handler or the dog.")],
    sv_riotcop: [lcTm("t_wall", "wall", 3, "self", "Shield Wall", "Raise the shield: +3 Armor for him and +1 Armor for every neighbour until your next turn. Uses the action.")],
    sv_lumberjack: [lcTm("t_sweep", "trample", 2, "self", "Chainsaw Sweep", "Cut every foe next to him (up to 3), each with its own roll and +2 damage."), lcTm("t_chop", "lcchop", 2, "hex", "Timber!", "Uses the action. Fell a cypress next to him: the swamp becomes street and you get +10 scrap.", { rng: 1 })],
    sv_swampguide: [lcTm("t_gator", "trap", 3, "hex", "Gator Trap", "Uses the action. Hide a gator trap on an open hex within 2: the first zombie in it is hurt and held for a turn.", { rng: 2 })],
    sv_scientist: [lcTm("t_research", "lcresearch", 3, "free", "Run the Numbers", "Free action, next to your Field Lab: +1 vaccine research right now (2 fuel, 3 food).")],
    sv_electrician: [lcTm("t_shock", "lcshock", 3, "hex", "Shock Trap", "Uses the action. Hide a shock trap on an open hex within 2: the first zombie on it is jolted for 1d6+2 and stunned.", { rng: 2 }), lcTm("t_wire", "lcwire", 3, "hex", "String Wire", "Uses the action. Put up an Electric Fence next to him for 10 scrap.", { rng: 1 })],
    sv_trucker: [lcTm("t_load", "lcload", 1, "ally", "Load Up", "Uses the action. An ally next to the pickup climbs in the bed (2 at most)."), lcTm("t_drop", "lcdrop", 0, "hex", "Drop Off", "Free action. One rider hops out onto an open hex next to the pickup.", { rng: 1, free: 1 }), lcTm("t_floor", "lcfloor", 3, "hex", "Floor It", "Uses the move and the action. Drive up to 4 hexes in a straight line: every zombie in the way takes 2d6 + 2 and is shoved aside.", { rng: 4 })],
    sv_farmer: [lcTm("t_plant", "lcplant", 2, "hex", "Plant a Plot", "Uses the action. Turn an open street hex next to him into a Farm Plot (+3 food a turn) for 10 scrap.", { rng: 1 })],
  };
  for (const k of ["lcamp", "lchead", "lcdyn", "lcbig", "lcsniff", "lcsic", "lcchop", "lcplant", "lcharvest", "lcresearch", "lcsynth", "lcshock", "lcwire", "lcfloor", "lcload", "lcdrop"]) LCFX[k] = 1;
  Object.assign(ABDT, { lchead: "pierce", lcdyn: "fire", lcbig: "fire" });
  const LCMOT = { sv_soldier: "gun", sv_sniper: "gun", bow: "gun", heart: "gun", cturret: "gun", sv_hunter: "arrow", spitter: "acid", sv_demolition: "lob", mage: "lob", sv_preacher: "spell" };
  const LCMOTH = { soldier: "gun", sniper: "gun", hunter: "arrow", demolition: "lob", preacher: "spell", scientist: "lob" };
  function lcMotion(a, d) {
    if (!a) return null;
    const c = a.type === "hero" && lcSurv(a) ? clsOf(a.side) : null;
    const m = c ? LCMOTH[c] : LCMOT[a.type];
    if (a.type === "spitter" || a.type === "heart" || a.type === "cturret") return m;
    if (!d || hexDist(a, d) <= 1) return null;
    if (c && !m) return "melee";
    if (UT[a.type] && UT[a.type].reach) return null;
    return m || null;
  }
  // ammo: in 4.2 only guns and thrown charges spend it (bows, holy light and pitchforks don't)
  const lcUsesAmmo = (a, d) => { if (!lc18()) return lcRanged(a, d); const m = lcMotion(a, d); return lcSurv(a) && !isBld(a) && (m === "gun" || m === "lob"); };
  // line of sight for Snipers: cypress swamp, wrecked cars and buildings in between block the shot
  function cubeRound(x, y, z) { let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z); const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z); if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry; return [rx, ry, rz]; }
  const fromCube = (x, z) => ({ c: x + (z - (z & 1)) / 2, r: z });
  function hexLine(a, b) {
    const A = toCube(a.c, a.r), B = toCube(b.c, b.r), n = hexDist(a, b), out = [];
    for (let i = 1; i < n; i++) { const t = i / n, q = cubeRound(A[0] + (B[0] - A[0]) * t + 1e-6, A[1] + (B[1] - A[1]) * t + 1e-6, A[2] + (B[2] - A[2]) * t - 2e-6); out.push(fromCube(q[0], q[2])); }
    return out;
  }
  function lcLOS(a, d) {
    for (const p of hexLine(a, d)) { const t = tileAt(p.c, p.r); if (!t) return false; if (t.t === "f" || t.t === "x") return false; const o = unitAt(p.c, p.r); if (o && isBld(o)) return false; }
    return true;
  }
  const needsLOS = (a) => lc18() && svC(a) === "sniper";
  // ---- hidden bites, scratches and lurking dead (the K9's job) ----
  const bitKnown = (u) => !lc18() || !!u.bitK;
  function lcReveal(u, why) {
    if (u.bit && !u.bitK) { u.bitK = 1; floatText(u.c, u.r, "Bitten · " + u.bit, "#a6f08a"); log(why + ": " + uname(u) + " has a <b>bite</b>. It turns in " + u.bit + " turn" + (u.bit === 1 ? "" : "s") + ".", "warn"); }
    else if (u.scr && !u.bit) { u.scr = 0; floatText(u.c, u.r, "Clean", "#cfeee0"); }
  }
  function lcSniff(srcs, R) {
    let nb = 0, nz = 0;
    for (const s of srcs) {
      for (const u of G.units) {
        if (lcSurv(u) && !isBld(u) && hexDist(u, s) <= R && (u.scr || (u.bit && !u.bitK))) { const b = u.bit && !u.bitK; lcReveal(u, "The dog sniffs"); if (b) nb++; }
        if (isZ(u) && u.hid && hexDist(u, s) <= R) { u.hid = 0; nz++; floatText(u.c, u.r, "Found!", "#f6e7b4"); ring(u.c, u.r, "#f6e7b4"); }
      }
    }
    if (nz) log("The dog growls at the dark: " + nz + " lurking zombie" + (nz === 1 ? "" : "s") + " found.", "warn");
    computeVis();
    return nb + nz;
  }
  const lcDogR = (side) => (clsOf(side) === "k9" ? 3 : 2);
  // ---- amputation (Surgeon): d20 with the dice tray, leg or arm, the bite is gone for good ----
  async function lcAmputate(s, t) {
    const roll = d20(), leg = roll <= 10, n = leg ? 2 : 1 + (roll >= 16 ? 1 : 0);
    if (isFriend(s) && !(G.replaying && !G.recording)) await Dice.roll({ value: roll, title: "Amputation · " + uname(t), line: "d20: " + roll + (leg ? " (1-10: the leg)" : " (11-20: the arm)"), verdict: leg ? "The leg comes off: bite gone, -2 move for life" : "The arm comes off: bite gone, -" + n + " attack and to-hit for life", kind: "check" });
    t.amp = t.amp || {};
    if (leg) t.amp.leg = (t.amp.leg || 0) + 1; else t.amp.arm = Math.min(3, (t.amp.arm || 0) + n);
    t.bit = 0; t.bitK = 0; t.scr = 0;
    G.lc.amps = (G.lc.amps || 0) + 1; G.lc.cured++;
    const ss = stOf(s.side); if (ss) ss.amps = (ss.amps || 0) + 1;
    floatText(t.c, t.r, leg ? "Leg amputated" : "Arm amputated", "#f6e7b4", true); ring(t.c, t.r, "#f0d48e"); Snd.play("hit");
    log(uname(s) + " <b>amputates</b> " + uname(t) + "'s " + (leg ? "leg" : "arm") + ": the bite is gone for good" + (leg ? " (-2 move)." : " (-" + n + " attack)."), "good");
    await sleep(pace === "fast" ? 150 : 400);
  }
  // ---- the pickup: carry 2 riders, Floor It down a straight line ----
  const CUBE_DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
  function floorPaths(u, R) {
    const A = toCube(u.c, u.r), out = [];
    for (const d of CUBE_DIRS) {
      const path = [];
      for (let i = 1; i <= R; i++) {
        const p = fromCube(A[0] + d[0] * i, A[2] + d[2] * i), t = tileAt(p.c, p.r);
        if (!t || p.c < 0 || p.r < 0 || p.c >= COLS || p.r >= ROWS || TER[t.t].cost > 9) break;
        const o = unitAt(p.c, p.r);
        if (o && (lcSurv(o) || isBld(o))) break;
        path.push(t);
        if (!o) out.push({ end: t, path: path.slice() });
      }
    }
    return out;
  }
  async function lcFloorIt(u, t) {
    const P = floorPaths(u, 4).find((p) => p.end === t); if (!P) return;
    u.moved = true; u.acted = true;
    const lv = u.type === "hero" ? u.lv : 0;
    if (isFriend(u)) { log(uname(u) + " <b>floors it</b>!", "good"); Snd.play("horn"); }
    for (const tile of P.path) {
      const z = unitAt(tile.c, tile.r);
      u.c = tile.c; u.r = tile.r === undefined ? u.r : tile.r;
      if (z && z !== u && G.units.includes(z)) {
        const dm = rand(6) + rand(6) + 2 + lv;
        z.hp -= dm; floatText(z.c, z.r, "Rammed " + dm, "#f0d48e", true); ring(z.c, z.r, "#f6e7b4"); Snd.play("hit"); if (J && J.shake) J.shake(4);
        if (z.hp <= 0) { await kill(z, u); }
        else { const sp = G.map.filter((q) => hexDist(q, z) === 1 && TER[q.t].cost < 9 && !unitAt(q.c, q.r) && !P.path.includes(q)).sort(() => Math.random() - 0.5)[0]; if (sp) { z.c = sp.c; z.r = sp.r; } else { z.hp -= 2; if (z.hp <= 0) await kill(z, u); } }
        if (G.over) return;
      }
      await sleep(window.__onyxNoAnim ? 0 : 90);
    }
    u.c = t.c; u.r = t.r; computeVis();
  }
  // ---- shared helpers for 4.2 abilities ----
  async function lcHurt(x, amt, by, label) {
    if (!G.units.includes(x)) return;
    if (svC(x) === "firefighter") amt = Math.ceil(amt / 2);
    x.hp -= amt; floatText(x.c, x.r, (label || "") + amt, lcSurv(x) ? "#e6c27a" : "#f6e7b4");
    if (x.hp <= 0) await kill(x, by && G.units.includes(by) ? by : null);
  }
  async function lcBlast(u, c0, R, amt, skip) {
    const ctr = { c: c0.c, r: c0.r };
    let cleared = 0;
    for (const t of G.map) if (t.t === "x" && hexDist(t, ctr) <= R) { t.t = "."; cleared++; }
    if (cleared) { G.fb = (G.fb || 0) + 1; log("The blast clears " + cleared + " wrecked car" + (cleared === 1 ? "" : "s") + ".", "good"); }
    ring(ctr.c, ctr.r, "#f6e7b4"); ring(ctr.c, ctr.r, "#d2ac5c"); if (J && J.shake) J.shake(6);
    const hits = G.units.filter((x) => x !== u && x !== skip && x.type !== "heart" && !isCamp(x) && hexDist(x, ctr) >= 1 && hexDist(x, ctr) <= R);
    for (const x of hits) { if (G.over) return; await lcHurt(x, amt, u, "Blast "); }
  }
  const blastBonus = (side) => (clsOf(side) === "demolition" ? 2 : 0);
  const lcVaxN = () => (G.lc.vaxN || 10);
  async function lcResearch(u, n, fuel, food) {
    const P = G.P[u.side];
    if ((P.fuel || 0) < fuel || P.prov < food) { if (isFriend(u)) log("The lab needs " + fuel + " fuel and " + food + " food to run.", "warn"); return false; }
    P.fuel -= fuel; P.prov -= food; G.lc.vax = (G.lc.vax || 0) + n;
    floatText(u.c, u.r, "+" + n + " vaccine", "#9fe0b0"); ring(u.c, u.r, "#9fe0b0");
    log(uname(u) + " works the lab: vaccine research <b>" + Math.min(G.lc.vax, lcVaxN()) + "/" + lcVaxN() + "</b>.", "quest");
    if (G.lc.vax >= lcVaxN() && !G.over) { G.lc.vaccine = 1; log("<b>The vaccine works!</b> The bitten stop turning. Word goes out over every radio in the parish.", "good"); await banner("The vaccine works!", "A cure for the whole parish", 1600); await endGame("p"); }
    return true;
  }
  const labNear = (u) => G.units.some((x) => x.type === "lab" && team(x.side) === team(u.side) && hexDist(x, u) <= 1);
  const lcDog = (h) => G.units.find((x) => x.type === "k9dog" && x.own === h.id && G.units.includes(x));
  function lcAbReady18(u, A, fx) {
    if (fx === "lcamp") return lcAbTargets(u, A, fx).length > 0;
    if (fx === "lcload") return (u.cargo || []).length < 2 && lcAbTargets(u, A, fx).length > 0;
    if (fx === "lcdrop") return (u.cargo || []).length > 0 && lcAbSpots(u, A, fx).length > 0;
    if (fx === "lcfloor") return !u.moved && lcAbSpots(u, A, fx).length > 0;
    if (fx === "lcchop" || fx === "lcplant" || fx === "lcshock" || fx === "lcwire") return lcAbSpots(u, A, fx).length > 0 && (fx !== "lcplant" && fx !== "lcwire" || G.P[u.side].gold >= 10);
    if (fx === "lcresearch" || fx === "lcsynth") return labNear(u);
    if (fx === "lcsic") { const d = lcDog(u); return !!d && G.units.some((z) => isZ(z) && hexDist(z, d) <= 5 && !z.hid); }
    if (fx === "lcharvest") return G.units.some((x) => x.type === "plot" && x.side === u.side);
    if (fx === "lchead" || fx === "lcdyn" || fx === "lcbig") return lcAbTargets(u, A, fx).length > 0;
    return true;
  }
  function lcAbTargets(u, A, fx) {
    if (fx === "lcamp") return G.units.filter((o) => team(o.side) === team(u.side) && o !== u && !isBld(o) && hexDist(o, u) === 1 && o.bit && bitKnown(o));
    if (fx === "lcload") return G.units.filter((o) => team(o.side) === team(u.side) && o !== u && !isBld(o) && hexDist(o, u) === 1 && svC(o) !== "trucker" && o.type !== "k9dog" && !SUMT[o.type]);
    if (fx === "lchead") return targetsFrom(u).filter((d) => lcLOS(u, d));
    if (fx === "lcdyn" || fx === "lcbig") return G.units.filter((d) => team(d.side) !== team(u.side) && !d.tw && !d.peace && !isCamp(d) && (!isFriend(u) || seen(d.c, d.r)) && !hidFrom(d, team(u.side)) && hexDist(u, d) <= (A.rng || 3));
    return null;
  }
  function lcAbSpots(u, A, fx) {
    const adj = () => nbrs(u.c, u.r).map(([c, r]) => tileAt(c, r)).filter((t) => t && !unitAt(t.c, t.r));
    if (fx === "lcchop") return adj().filter((t) => t.t === "f");
    if (fx === "lcplant" || fx === "lcwire") return adj().filter((t) => t.t === "." && !t.trap);
    if (fx === "lcdrop") return adj().filter((t) => TER[t.t].cost < 9);
    if (fx === "lcshock") return G.map.filter((t) => { const d = hexDist(t, u); return d >= 1 && d <= (A.rng || 2) && TER[t.t].cost < 9 && !unitAt(t.c, t.r) && !t.trap; });
    if (fx === "lcfloor") return floorPaths(u, A.rng || 4).map((p) => p.end);
    return null;
  }
  async function lcAbility18(u, A, id, fx, target) {
    const nm = A.name, fr = isFriend(u), P = G.P[u.side], lv = u.type === "hero" ? u.lv : 1;
    if (fx === "lcamp") { u.acted = true; await lcAmputate(u, target); }
    else if (fx === "lchead") { u.acted = true; if (fr) log(uname(u) + " lines up a <b>" + nm + "</b>.", "good"); await attack(u, target, { adv: true, xd: 1 }); }
    else if (fx === "lcdyn" || fx === "lcbig") {
      u.acted = true; const big = fx === "lcbig", dice = [big ? 3 : 2, 6, lv + blastBonus(u.side)];
      if (fr) log(uname(u) + " throws <b>" + nm + "</b>!", "good");
      const P0 = { c: target.c, r: target.r };
      await attack(u, target, { dice, noCtr: true });
      if (G.over) return;
      let roll = 0; for (let i = 0; i < dice[0]; i++) roll += rand(6); roll += dice[2];
      await lcBlast(u, P0, big ? 2 : 1, Math.max(1, Math.ceil(roll / 2)), target);
    }
    else if (fx === "lcsniff") { const d = lcDog(u), n = lcSniff([u].concat(d ? [d] : []), 4); if (fr) { log("<b>" + nm + "</b>: " + (n ? n + " found." : "the street smells clean."), "good"); Snd.play("select"); ring(u.c, u.r, "#f6e7b4"); } }
    else if (fx === "lcsic") {
      const d = lcDog(u); if (!d) return;
      const zs = G.units.filter((z) => isZ(z) && !z.hid && hexDist(z, d) <= 5).sort((a, b) => hexDist(a, d) - hexDist(b, d));
      for (const z of zs) {
        let spot = hexDist(z, d) === 1 ? { c: d.c, r: d.r } : G.map.filter((t) => hexDist(t, z) === 1 && TER[t.t].cost < 9 && !unitAt(t.c, t.r)).sort((a, b) => hexDist(a, d) - hexDist(b, d))[0];
        if (!spot) continue;
        d.c = spot.c; d.r = spot.r; if (fr) log("<b>" + nm + "!</b> The dog bounds at a " + uname(z) + ".", "good");
        await attack(d, z, { adv: true, pin: true }); break;
      }
    }
    else if (fx === "lcchop") { u.acted = true; target.t = "."; G.fb = (G.fb || 0) + 1; const g = clsOf(u.side) === "lumberjack" ? 15 : 10; P.gold += g; gIn(u.side, g); floatText(target.c, target.r, "Timber! +" + g + " scrap", "#d2ac5c"); Snd.play("build"); if (fr) log(uname(u) + " fells a cypress: <b>+" + g + " scrap</b>.", "good"); }
    else if (fx === "lcplant") { u.acted = true; P.gold -= 10; gOut(u.side, 10); makeUnit(u.side, "plot", target.c, target.r); { const s16 = stOf(u.side); if (s16) s16.bld++; } Snd.play("build"); ring(target.c, target.r, "#9fd59a"); if (fr) log(uname(u) + " plants a <b>Farm Plot</b>.", "good"); }
    else if (fx === "lcwire") { u.acted = true; P.gold -= 10; gOut(u.side, 10); makeUnit(u.side, "efence", target.c, target.r); { const s16 = stOf(u.side); if (s16) s16.bld++; } Snd.play("zap"); ring(target.c, target.r, "#cfe8ff"); if (fr) log(uname(u) + " strings up an <b>Electric Fence</b>.", "good"); }
    else if (fx === "lcshock") { u.acted = true; setTrap(u, target, fr); target.trap.shock = 1; if (fr) { Snd.play("zap"); floatText(target.c, target.r, "Shock trap", "#cfe8ff"); } }
    else if (fx === "lcresearch") await lcResearch(u, 1, 2, 3);
    else if (fx === "lcsynth") await lcResearch(u, 3, 4, 6);
    else if (fx === "lcharvest") { const n = G.units.filter((x) => x.type === "plot" && x.side === u.side).length * 4; P.prov += n; floatText(u.c, u.r, "+" + n + " food", "#d2ac5c"); if (fr) { log("<b>" + nm + "</b>: +" + n + " food.", "good"); Snd.play("coin"); } }
    else if (fx === "lcload") {
      u.acted = true; const i = G.units.indexOf(target); if (i < 0) return;
      G.units.splice(i, 1); if (sel === target) sel = null; u.cargo = (u.cargo || []).concat([target]);
      if (fr) { log(uname(target) + " climbs into the bed of the " + uname(u) + ".", "good"); Snd.play("step"); }
      computeVis();
    }
    else if (fx === "lcdrop") {
      const r0 = (u.cargo || []).shift(); if (!r0) return;
      r0.c = target.c; r0.r = target.r; G.units.push(r0);
      if (fr) { log(uname(r0) + " hops out.", "good"); Snd.play("step"); ring(target.c, target.r, "#f0d48e"); }
      computeVis();
    }
    else if (fx === "lcfloor") await lcFloorIt(u, target);
    await sleep(pace === "fast" ? 120 : 300);
  }
  // ---- passive traits at the start of a survivor turn (4.2) ----
  async function lcTraits(side) {
    const P = G.P[side], L = G.lc, cls = clsOf(side), mine = G.units.filter((u) => u.side === side);
    const nb = (u) => G.units.filter((o) => team(o.side) === team(side) && o !== u && !isBld(o) && hexDist(o, u) === 1);
    const hb = cls === "surgeon" || cls === "chef" ? 2 : 0;
    for (const u of mine) {
      const c = svC(u);
      if (u.type === "sv_medic") { const h = nb(u).filter((o) => o.hp < o.mhp).sort((a, b) => (b.mhp - b.hp) - (a.mhp - a.hp))[0]; if (h) heal(h, 3 + hb, unitSeen(h), u); }
      if (u.type === "sv_chef") { P.prov += 2; for (const o of nb(u)) if (o.hp < o.mhp) heal(o, 2 + (cls === "chef" ? 1 : 0), unitSeen(o), u); }
      if (u.type === "sv_surgeon") for (const o of nb(u)) if (o.hp < o.mhp) heal(o, 2 + hb, unitSeen(o), u);
      if (c === "medic" || c === "surgeon") for (const o of nb(u)) if (o.scr || (o.bit && !o.bitK)) lcReveal(o, uname(u) + " checks the wounds");
      if (u.type === "k9dog") lcSniff([u], lcDogR(side));
      if (c === "scientist" && labNear(u)) await lcResearch(u, (u.type === "hero" ? 2 : 1) + (cls === "scientist" ? 1 : 0), 2, 3);
      if (G.over) return;
    }
    for (const u of mine) if (u.scr > 0) u.scr--;
    // electric fences: 1 fuel between them each night turn
    const fences = mine.filter((x) => x.type === "efence");
    if (fences.length && side === "p") { if (lcWx(G.turn).night && cls !== "electrician") { if ((P.fuel || 0) > 0) { P.fuel--; L.fpow = 1; } else { L.fpow = 0; log("No fuel for the electric fences: they go dead tonight.", "warn"); } } else L.fpow = 1; }
  }
  async function lcFenceZap(side) {
    if (!lc18() || G.lc.fpow === 0) return;
    for (const f of G.units.filter((x) => x.side === side && x.type === "efence")) {
      for (const z of G.units.filter((z) => isZ(z) && hexDist(z, f) === 1)) { if (G.over) return; ring(f.c, f.r, "#cfe8ff"); Snd.play("zap"); await lcHurt(z, rand(6) + 1, f, "Zap "); }
    }
  }
  // pickups carry riders: if the truck is destroyed they tumble out (or are lost)
  function lcSpill(d) {
    for (const r0 of d.cargo || []) { const sp = freeNear(d, 2); if (sp) { r0.c = sp.c; r0.r = sp.r; G.units.push(r0); log(uname(r0) + " scrambles out of the wreck.", "warn"); } else log(uname(r0) + " is lost with the pickup.", "warn"); }
    d.cargo = [];
  }
  // ---- the AI ally recruits a sensible mix ----
  function lcAllyRecruit(sd) {
    const have = (t) => G.units.filter((x) => x.side === sd && x.type === t).length;
    const wants = [["sv_riotcop", 2], ["sv_soldier", 3], ["sv_medic", 1], ["sv_hunter", 2], ["sv_firefighter", 1], ["sv_lumberjack", 1], ["sv_chef", 1], ["sv_sniper", 1], ["sv_preacher", 1], ["sv_scavenger", 1]];
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const opts = wants.filter(([t, cap]) => have(t) < cap && reqOk(sd, ub(sd, t)) && canAfford(sd, ub(sd, t).cost) && supplyUsed(sd) + ub(sd, t).sup <= supplyCap(sd));
      if (!opts.length) break;
      opts.sort((a, b) => have(a[0]) / a[1] - have(b[0]) / b[1]);
      if (!train(sd, opts[0][0])) break; n++;
    }
    return n;
  }
  // after recruiting a K9 Handler (troop or hero) the dog steps out with them
  function lcDogFor(h) {
    if (lcDog(h)) return null;
    const sp = freeNear(h, 2); if (!sp) return null;
    const d = makeUnit(h.side, "k9dog", sp.c, sp.r, { moved: true, acted: true, own: h.id });
    if (clsOf(h.side) === "k9") { d.mhp += 4; d.hp += 4; }
    return d;
  }
  const LC_FACE = { soldier: -1, medic: -1, mechanic: -1, scavenger: -1, hunter: -1, firefighter: -1, preacher: 0, chef: 0, sniper: -1, demolition: -1, surgeon: -1, k9: -1, riotcop: -1, lumberjack: -1, swampguide: -1, scientist: 0, electrician: -1, trucker: -1, farmer: 0, dog: -1, pickup: -1, walker: -1, runner: -1, zbrute: -1, spitter: -1, screamer: -1 };
  function lcFace(u) { if (isBld(u)) return 0; const k = lcKey(u.side, u.type); if (!k) return null; return k in LC_FACE ? LC_FACE[k] : 0; }
  // the class picker (19 cards) and the detail box for the picked class
  function lcClassDetail(c) {
    const H = HCL[c]; if (!H) return "";
    const mv = H.moves.map((m) => "<li><b>" + m.name + "</b> <i>(level " + m.lv + ")</i>: " + m.desc + "</li>").join("");
    const T = UT["sv_" + c];
    return '<div class="lc-detail"><img src="img/lc/' + (c === "trucker" ? "pickup" : c) + ".webp?v=" + LCV + '" alt=""><div><h4>' + H.name + " · " + LC_NAME[c] + '</h4><p class="lc-d-tag">' + H.tag + ". " + H.stats + '.</p><p><b>Crew perk:</b> ' + (LC_PERK[c] || "") + '</p><p><b>As a troop:</b> ' + (T ? T.desc : "") + " " + (T ? costTxt(T.cost) : "") + '</p><details><summary>Hero moves</summary><ul>' + mv + "</ul></details></div></div>";
  }


  // ---- 4.2 stat tweaks, after-hit effects, buying, the lab ----
  function lcSt18(u, s) {
    const c = svC(u), cls = lcSurv(u) ? clsOf(u.side) : null;
    if (u.amp) { if (u.amp.leg) s.mv = Math.max(1, s.mv - 2 * u.amp.leg); if (u.amp.arm) { s.atk -= u.amp.arm; if (s.dmg) s.dmg[2] -= u.amp.arm; } }
    if (!lcSurv(u) || isBld(u)) return;
    if (cls === "sniper" && (u.type === "sv_soldier" || u.type === "sv_sniper" || u.type === "cturret" || (u.type === "hero" && LCMOTH[clsOf(u.side)] === "gun"))) s.atk += 1;
    if (cls === "sniper" && u.type === "sv_sniper") s.rng += 1;
    if (cls === "hunter" && u.type === "sv_hunter") { s.rng += 1; if (s.dmg) s.dmg[2] += 1; }
    if (cls === "scavenger" && u.type === "sv_scavenger") s.mv += 1;
    if (cls === "trucker" && (c === "trucker" || u.type === "sv_scavenger")) s.mv += 1;
    if (cls === "riotcop" && G.units.some((o) => o !== u && hexDist(o, u) === 1 && team(o.side) === team(u.side) && (svC(o) === "riotcop" || o.type === "wall"))) s.ac += 1;
    if (c !== "preacher" && G.units.some((o) => o.type === "sv_preacher" && o !== u && team(o.side) === team(u.side) && hexDist(o, u) === 1)) s.atk += 1;
    if (c === "trucker" && (u.movedDist || 0) >= 3 && s.dmg) s.dmg[2] += 3;
    if (u.type === "k9dog" && cls === "k9") s.atk += 1;
  }
  async function lcAfterHit(a, d, o, dhp, dc) {
    const hit = d.hp < dhp || !G.units.includes(d), dealt = Math.max(0, dhp - Math.max(0, d.hp));
    const alive = G.units.includes(d);
    // zombie hits leave scratches: you can't tell a scratch from a bite without a Medic, a Surgeon or a dog
    if (isZ(a) && lcSurv(d) && !isBld(d) && alive && hit && !d.bit) d.scr = Math.max(d.scr || 0, 2);
    if (!hit || !lcSurv(a)) return;
    if (a.type === "k9dog" && alive && !isBld(d)) { d.pin = Math.max(d.pin || 0, 1); floatText(d.c, d.r, "Pinned", "#f1e7cf"); }
    if (svC(a) === "electrician" && alive && !isBld(d) && Math.random() < 1 / 3) { d.stun = 1; floatText(d.c, d.r, "Shocked", "#cfe8ff"); Snd.play("zap"); }
    if (svC(a) === "demolition" && lcMotion(a, d) === "lob" && !(o && o.dice) && !curMot) await lcBlast(a, dc, 1, Math.max(1, Math.ceil(dealt / 2) + blastBonus(a.side)), alive ? d : null);
  }
  function lcBuyCost(side, k) {
    const B = LC_BUY[k]; if (!B) return [0, 0];
    if (k === "cure" && G.rv >= 18 && G.units.some((x) => svC(x) === "scientist" && team(x.side) === team(side))) return clsOf(side) === "scientist" ? [12, 3] : [15, 3];
    return B.cost;
  }
  const lcLabSpots = () => buildSpots();
  // 4.2 new games: the hero, a squad of three troops, and the vaccine quest
  function lcNew18(o) {
    const coop = o.mode === "ai" || o.mode === "hot", T = heart("p");
    const near = (sd, type) => { const sp = freeNear(T, 3, (a, b) => hexDist(a, T) - hexDist(b, T)); return sp ? makeUnit(sd, type, sp.c, sp.r) : null; };
    const squad = (sd, cls, base) => {
      const h = near(sd, "hero"); G.P[sd].hero = h;
      if (cls === "k9" && h) lcDogFor(h);
      const L = base.slice(); const own = "sv_" + cls;
      if (!L.includes(own) && cls !== "trucker") L.push(own); else if (cls === "trucker") L.push("sv_hunter"); else L.push("sv_hunter");
      for (const t of L) { const u = near(sd, t); if (u && t === "sv_k9") lcDogFor(u); }
    };
    squad("p", G.hcls.p, ["sv_soldier", "sv_scavenger"]);
    if (coop) squad("q", G.hcls.q, ["sv_riotcop"]);
    G.lc.vax = 0; G.lc.vaxN = 10; G.lc.amps = 0;
    G.quests.splice(2, 0, { id: "lcvax", name: "The Cure", desc: "Build a Field Lab next to O'Neill's Tavern and keep a Scientist working beside it. 10 research finishes the vaccine.", reward: "Victory", done: false });
  }

  // ---- painted minis for the mode ----
  const LC_IMG = { heart: "safehouse", smithy: "workshop", larder: "pantry", wall: "barricade", watch: "watchtower", radio: "radio", walker: "walker", runner: "runner", zbrute: "zbrute", spitter: "spitter", screamer: "screamer" };
  const LC_ALL = LCC.concat(LC_ROSTER.map((t) => "t_" + t), Object.values(LC_IMG), LCC2.filter((c) => !LCC.includes(c) && c !== "trucker"), ["pickup", "dog", "lab", "efence", "farmplot"]);
  function lcKey(side, type) {
    if (type === "hero" && (side === "p" || side === "q")) { const c = clsOf(side) || "soldier"; return c === "trucker" ? "pickup" : c; }
    if (type && type.startsWith("sv_")) { const c = type.slice(3); return c === "trucker" ? "pickup" : c; }
    if (type === "k9dog") return "dog";
    if (type === "lab") return "lab";
    if (type === "efence") return "efence";
    if (type === "plot") return "farmplot";
    if (LC_IMG[type]) return LC_IMG[type];
    if ((side === "p" || side === "q") && LC_ROSTER.includes(type)) return "t_" + type;
    return null;
  }
  const lcImg = (k) => (k ? Art.images["lc_" + k] : null);
  function lcArt() { const m = {}; for (const k of LC_ALL) if (!Art.images["lc_" + k]) m["lc_" + k] = "img/lc/" + k + ".webp?v=" + LCV; return Object.keys(m).length ? Art.load(m) : Promise.resolve(); }
  function lcImgURL(side, type) { const k = lcKey(side, type); return k ? "img/lc/" + k + ".webp?v=" + LCV : null; }
  function lcScene(u) {
    const im = lcImg(lcKey(u.side, u.type)); if (!im) return null;
    const dh = isBld(u) ? 60 : u.type === "hero" || u.type === "zbrute" ? 62 : 56, dw = (dh * im.width) / im.height, S = { img: im, ox: dw / 2, oy: dh * 0.97, dw, dh };
    return () => S;
  }
  function lcAmpBadge(u, bx, by) {
    ctx.save(); ctx.fillStyle = "#e9dcb4"; ctx.strokeStyle = "#5a4326"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#6b4a22"; ctx.lineCap = "round";
    if (u.amp.leg) { ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(bx - 1.5, by - 4.5); ctx.lineTo(bx - 1.5, by + 1); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx - 1.5, by + 1); ctx.lineTo(bx + 1.5, by + 5); ctx.stroke(); }
    if (u.amp.arm) { ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(bx + (u.amp.leg ? 2 : 0), by - 1, 4, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx - 4 + (u.amp.leg ? 2 : 0), by - 0.5); ctx.lineTo(bx - 1 + (u.amp.leg ? 2 : 0), by - 5); ctx.stroke(); }
    ctx.restore();
  }
  function lcPiece(u, x, y) {
    const im = lcImg(lcKey(u.side, u.type)); if (!im) return false;
    const night = wxNow().night;
    if (window.OnyxLCFX && OnyxLCFX.drawPiece) {
      const us = !isBld(u) && isMine(u) && G.side === me() && !G.over ? uState(u) : null;
      return OnyxLCFX.drawPiece({ ctx, u, x, y, R, T3, im, night, G, sel, us, isBld, isZ, lcSurv, lcFace, FACEM, ownerSide, hpBar, groundRing, lcAmpBadge, lc18, bitKnown, stampGlow });
    }
    if (isBld(u)) {
      const h = R * (u.type === "heart" ? 2.5 : u.type === "wall" ? 1.55 : u.type === "radio" || u.type === "watch" ? 2.45 : u.type === "plot" ? 1.35 : u.type === "efence" ? 1.5 : u.type === "lab" ? 2.1 : 2.0), w = (h * im.width) / im.height;
      if (u.type === "heart" || (night && G.lc.lights && (u.type === "watch" || u.type === "radio"))) {
        const rr8 = R * (u.type === "heart" ? 1.9 : 1.2);
        stampGlow(x, y - 8, rr8, rr8, [[0, night ? (G.lc.lights ? "rgba(255,214,130,0.42)" : "rgba(120,170,130,0.18)") : "rgba(60,170,105,0.25)"], [1, "rgba(255,214,130,0)"]], 4 / rr8);
      }
      ctx.drawImage(im, x - w / 2, y + R * 0.3 - h, w, h);
      if (u.hp < u.mhp || u === sel || u.type === "heart") hpBar(x, y + R * 0.6, u.type === "heart" ? 46 : 38, u.hp / u.mhp, ownerSide(u));
      return true;
    }
    const us = isMine(u) && G.side === me() && !G.over ? uState(u) : null;
    const col = isZ(u) ? "74,92,70" : u.side === "q" ? "43,114,219" : "47,154,92"; // 7.2.1: Player 2 survivors stand on sapphire blue
    ctx.save(); ctx.fillStyle = "rgba(" + col + ",0.88)"; ctx.strokeStyle = isZ(u) ? "#8fbf72" : u.side === "q" ? "#b9dcff" : "#e2c06e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 1, R * 0.6, R * 0.3, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    if (us && !G.busy && (us === "ready" || us === "part")) groundRing(x, y, 22, us, 0.5 + 0.5 * Math.sin(performance.now() / 300), 0, 7);
    const h = R * (u.type === "hero" ? 2.0 : u.type === "zbrute" ? 2.05 : u.type === "rider" ? 1.75 : 1.8), w = (h * im.width) / im.height;
    const nf = lcFace(u), fw = FACEM[u.id], flip = nf === 0 ? false : fw ? fw !== nf : false, turn = nf === 0 && fw ? fw : 0;
    if (u.type === "hero" && lcSurv(u)) { ctx.save(); stampGlow(x, y - h * 0.45, h * 0.62, h * 0.62, [[0, "rgba(255,220,140,0.30)"], [1, "rgba(255,220,140,0)"]], 4 / (h * 0.62)); ctx.strokeStyle = "rgba(240,212,142,0.9)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x, y + 1, R * 0.72, R * 0.36, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    ctx.save();
    if (us === "spent") ctx.globalAlpha = 0.65;
    else if (u.flash && performance.now() < u.flash) ctx.filter = "brightness(1.8)";
    if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
    if (turn && window.OnyxFigs && OnyxFigs.turnDraw) OnyxFigs.turnDraw(ctx, im, 0, 0, im.width, im.height, x - w / 2, y + 4 - h, w, h, turn, 1);
    else ctx.drawImage(im, x - w / 2, y + 4 - h, w, h);
    ctx.restore();
    if (isZ(u) && night) { ctx.fillStyle = "rgba(160,255,128,0.92)"; ctx.beginPath(); ctx.arc(x - 2.2, y + 4 - h * 0.86, 1.5, 0, 7); ctx.arc(x + 2.2, y + 4 - h * 0.86, 1.5, 0, 7); ctx.fill(); }
    hpBar(x, y + R * (T3 ? 0.62 : 0.78), 40, u.hp / u.mhp, ownerSide(u));
    if (u.amp && (u.amp.leg || u.amp.arm)) lcAmpBadge(u, x - R * 0.58, y - h * 0.7);
    if (lc18() && lcSurv(u) && !bitKnown(u) && (u.scr > 0)) { ctx.save(); ctx.fillStyle = "#5d6b4a"; ctx.strokeStyle = "#e9e2b8"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + R * 0.55, y - h * 0.7, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff8dc"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", x + R * 0.55, y - h * 0.7 + 0.5); ctx.restore(); }
    if (u.cargo && u.cargo.length) { ctx.save(); ctx.fillStyle = "#2f6b4a"; ctx.strokeStyle = "#f0d48e"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y - h * 0.98, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff4cf"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("+" + u.cargo.length, x, y - h * 0.98 + 0.5); ctx.restore(); }
    if (u.bit && bitKnown(u)) { ctx.save(); ctx.fillStyle = "#3f8f3a"; ctx.strokeStyle = "#c8f0a0"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + R * 0.55, y - h * 0.7, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#f4ffe8"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(u.bit), x + R * 0.55, y - h * 0.7 + 0.5); ctx.restore(); }
    return true;
  }
  // ---- maps: Bayou Crossroads (handmade) and a random town ----
  const LC_MAP = [
    "wwm.f..r..fmw",
    "wm..x...f..mw",
    ".r..h.g...r..",
    "f..m..d..m..f",
    "..p.wwdww.p..",
    ".f...r...r.f.",
    "x..........hx",
    "..g.f...f.G..",
    ".r....T....r.",
    "..p.f...f.p..",
    "x.h........x.",
    ".f...r...r.f.",
    "..m.wwdww.m..",
    "f..r..h..r..f",
    ".g..x...x..g.",
    "wm..f.r.f..mw",
    "wwm..f.f..mww",
  ];
  function lcRandomMap() {
    const C = 13, Rr = 17, mc = 6, mr = 8;
    for (let tries = 0; tries < 30; tries++) {
      const g = []; for (let r = 0; r < Rr; r++) { g.push([]); for (let c = 0; c < C; c++) g[r].push("."); }
      const dc = (c, r) => hexDist({ c, r }, { c: mc, r: mr });
      for (let r = 0; r < Rr; r++) for (let c = 0; c < C; c++) { if (dc(c, r) <= 2) continue; const x = Math.random(); g[r][c] = x < 0.15 ? "f" : x < 0.2 ? "m" : x < 0.24 ? "x" : x < 0.27 ? "h" : "."; }
      for (let i = 0; i < 2; i++) { const c = 1 + Math.floor(Math.random() * (C - 2)), r = 1 + Math.floor(Math.random() * (Rr - 2)); if (dc(c, r) < 4) continue; g[r][c] = "w"; for (const [nc, nr] of nbrs(c, r)) if (nc >= 0 && nr >= 0 && nc < C && nr < Rr && Math.random() < 0.5 && dc(nc, nr) >= 4) g[nr][nc] = "w"; }
      const free = []; for (let r = 0; r < Rr; r++) for (let c = 0; c < C; c++) if (g[r][c] !== "w" && g[r][c] !== "x" && dc(c, r) >= 3) free.push([c, r]);
      free.sort(() => Math.random() - 0.5);
      const put = (ch, n) => { for (let i = 0; i < n && free.length; i++) { const [c, r] = free.pop(); g[r][c] = ch; } };
      put("r", 9); put("g", 3); put("p", 3); put("G", 1);
      g[mr][mc] = "T";
      const ok = (c, r) => c >= 0 && r >= 0 && c < C && r < Rr && g[r][c] !== "w" && g[r][c] !== "x";
      const seenM = new Set([mr * C + mc]), q = [[mc, mr]];
      while (q.length) { const [c, r] = q.pop(); for (const [nc, nr] of nbrs(c, r)) if (ok(nc, nr) && !seenM.has(nr * C + nc)) { seenM.add(nr * C + nc); q.push([nc, nr]); } }
      let all = true; for (let r = 0; r < Rr; r++) for (let c = 0; c < C; c++) if (ok(c, r) && !seenM.has(r * C + c)) all = false;
      if (all) return g.map((row) => row.join(""));
    }
    return LC_MAP;
  }
  function lcNew(o) {
    setDims(13, 17);
    const rows = o.map === "random" ? lcRandomMap() : LC_MAP;
    idSeq = 1; setDims(rows[0].length, rows.length);
    const coop = o.mode === "ai" || o.mode === "hot", cls = HCL[o.cls] && LCC2.includes(o.cls) ? o.cls : "chef", cls2 = HCL[o.cls2] && LCC2.includes(o.cls2) ? o.cls2 : "soldier";
    G = { v: 1, rv: 19, wx: wxSeed(), wxo: { dn: true, w: false }, cols: COLS, rows: ROWS, diff: DIFF[o.diff] ? o.diff : "adventurer", turn: 1, side: "p", over: false, busy: false, mode: "ai", localSide: "p", map: [], units: [], P: {}, explored: [], log: [], quests: [],
      stats: { trained: 0, kills: 0, crits: 0, creeps: 0, ruins: 0, lost: 0, t0: Date.now() }, rumor: Math.floor(Math.random() * RUMORS.length),
      order: coop ? ["p", "q", "e"] : ["p", "e"], out: [], bots: o.mode === "ai" ? ["q", "e"] : ["e"],
      fac: { p: "survivors", q: "survivors", e: "horde" }, hcls: { p: cls, q: cls2, e: "warrior" },
      lc: { nights: [5, 7, 10].includes(+o.nights) ? +o.nights : 5, mode: coop ? o.mode : "solo", map: o.map === "random" ? "random" : "bayou", night: 0, radio: 0, chopper: 0, lights: 1, slain: 0, bitten: 0, turned: 0, cured: 0, scav: 0, spawned: 0, opts: Object.assign({}, o) } };
    undoReset();
    const sides = coop ? ["p", "q"] : ["p"];
    for (const sd of sides) G.P[sd] = { gold: 60, prov: 20, fuel: 4, ammo: 10, cure: 1, forge: false, hall: false, heroDown: 0, hero: null };
    G.P.e = { gold: 0, prov: 0, forge: false, hall: false, heroDown: 0, hero: null };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const ch = rows[r][c]; G.map.push({ c, r, t: ch === "T" ? "." : ch, owner: null, searched: false }); if (ch === "T") makeUnit("p", "heart", c, r); }
    G.explored = new Array(COLS * ROWS).fill(0);
    const T = heart("p");
    const near = (sd, type) => { const sp = freeNear(T, 3, (a, b) => hexDist(a, T) - hexDist(b, T)); return sp ? makeUnit(sd, type, sp.c, sp.r) : null; };
    if (G.rv < 18) { G.P.p.hero = near("p", "hero"); near("p", "shield"); near("p", "bow"); near("p", "forager");
    if (coop) { G.P.q.hero = near("q", "hero"); near("q", "shield"); near("q", "bow"); } }
    G.quests = [
      { id: "lcsurvive", name: "Last Call", desc: "Survive " + G.lc.nights + " nights.", reward: "Victory", done: false },
      { id: "lcradio", name: "Mayday", desc: "Build a Radio Tower and keep 2 fuel a turn in it for 4 turns. The chopper lands 2 turns later.", reward: "Victory", done: false },
      { id: "lcsafe", name: "Hold O'Neill's Tavern", desc: "If O'Neill's Tavern falls, or every survivor is gone, the night wins.", reward: "", done: false },
    ];
    if (G.rv >= 18) lcNew18(o);
    const ss = G.map.filter((t) => (t.c <= 1 || t.r <= 1 || t.c >= COLS - 2 || t.r >= ROWS - 2) && TER[t.t].cost < 9 && !unitAt(t.c, t.r)).sort(() => Math.random() - 0.5);
    for (let i = 0; i < 2 && i < ss.length; i++) makeUnit("e", "walker", ss[i].c, ss[i].r);
  }
  async function lcBoot() {
    await run(async () => {
      log('<b>OT²: Last Call.</b> <span class="rumor">The power is out across the parish and the dead are walking. O\'Neills is boarded up, the lanterns are lit, and the gumbo is on.</span>');
      log("<b>Survive " + G.lc.nights + " nights</b>, or build a Radio Tower and call the rescue chopper" + (G.rv >= 18 ? ", or have a Scientist finish the vaccine at a Field Lab" : "") + ". Lose O'Neill's Tavern, or every survivor, and it's over.", "quest");
      for (const sd of G.lc.mode === "solo" ? ["p"] : ["p", "q"]) log(lcHeroName(sd) + " the <b>" + HCL[clsOf(sd)].name + "</b>. " + LC_PERK[clsOf(sd)], "quest");
      if (G.lc.mode === "solo") log("<b>Solo game</b>: just you and your crew. For a second survivor crew, pick <b>2 players: AI ally</b> (or <b>same phone</b>) on the Last Call screen.", "quest");
      else log("<b>Co-op</b>: " + lcHeroName("q") + " leads the second crew" + (G.lc.mode === "ai" ? " (computer-controlled)" : "") + ". You share O'Neill's Tavern and win or lose together.", "quest");
      await banner("Last Call", "Survive " + G.lc.nights + " nights", 1600);
      await beginPlayerTurn(true);
    });
  }
  function lcLoad() {
    try {
      const s = JSON.parse(localStorage.getItem(LC_SAVE)); if (!s || s.v !== 1 || s.over || !s.lc) return false;
      G = s; setDims(G.cols || 13, G.rows || 17);
      for (const sd of ["p", "q"]) { if (!G.P[sd]) continue; const ho = s.heroObjs && s.heroObjs[sd]; if (!ho) continue; const live = G.units.find((u) => u.id === ho.id); G.P[sd].hero = live || ho; }
      delete G.heroObjs;
      idSeq = Math.max(1, ...G.units.map((u) => u.id), ...["p", "q"].map((sd) => (G.P[sd] && G.P[sd].hero ? G.P[sd].hero.id : 0))) + 1;
      G.busy = false; undoReset(); return true;
    } catch (e) { return false; }
  }
  const lcHasSave = () => { try { const s = JSON.parse(localStorage.getItem(LC_SAVE)); return !!(s && s.v === 1 && !s.over && s.lc); } catch (e) { return false; } };
  // ---- results and stats ----
  const stSides = () => order().filter((sd) => !(G && G.lc && sd === "e"));
  function lcStatRows() { return [["zslain", "Zombies slain"], ["raised", "Survivors recruited"], ["gin", "Scrap earned"], ["gout", "Scrap spent"], ["scav", "Resources scavenged"], ["lost", "Survivors lost"], ["bitten", "Bitten"], ["turned", "Turned"], ["bld", "Buildings raised"], ["dmg", "Damage dealt"], ["meals", "Meals cooked"]].concat(G && G.rv >= 18 ? [["amps", "Amputations"]] : []); }
  function lcResults(winner, iWon) {
    const L = G.lc, mins = Math.max(1, Math.round((Date.now() - G.stats.t0) / 60000));
    { const mb = $("#btn-missions"); if (mb) mb.hidden = true; const sb = $("#btn-story"); if (sb) sb.hidden = true; }
    if (iWon && !L.rescued && !L.vaccine) L.night = Math.max(L.night, L.nights);
    $("#result-title").textContent = iWon ? (L.vaccine ? "The Cure!" : L.rescued ? "Rescued!" : "Dawn Breaks") : "Overrun";
    $("#result-sub").textContent = iWon && L.vaccine ? "The last vial clears. The bitten stop turning, and the radio carries the formula to every parish on the Gulf." : iWon ? (L.rescued ? "Rotor wash flattens the cypress moss. The chopper lifts the whole crew off the roof of O'Neills." : "The sun comes up after night " + L.nights + ". The dead go quiet, and the coffee is still hot.") : (L.why || "The horde takes the parish.") + " Last call is over.";
    $("#result-stats").innerHTML = "<li><b>" + L.night + "</b> nights survived (of " + L.nights + ")</li><li><b>" + L.slain + "</b> zombies slain</li><li><b>" + L.bitten + "</b> bitten · <b>" + L.turned + "</b> turned · <b>" + L.cured + "</b> cured" + (L.amps ? " · <b>" + L.amps + "</b> amputated" : "") + "</li>" + (L.vaxN ? "<li><b>" + Math.min(L.vax || 0, L.vaxN) + "/" + L.vaxN + "</b> vaccine research</li>" : "") + "<li><b>" + L.scav + "</b> resources scavenged</li><li><b>" + G.turn + "</b> turns · <b>" + mins + "</b> min</li>";
    $("#result").classList.toggle("win", iWon);
    const el = $("#result-v4"); if (el) { const b = el.querySelector(".r-banner b"); if (b) b.textContent = winner === "e" ? "The Horde" : "The Survivors"; }
    if (window.OnyxLCFX && OnyxLCFX.showResult) OnyxLCFX.showResult(iWon, L, LCV);
    try { localStorage.removeItem(LC_SAVE); } catch (e) {}
  }
  // ---- the setup screen ----
  const LC_DEF = { cls: "chef", cls2: "soldier", nights: 5, map: "bayou", mode: "solo", diff: "adventurer" };
  function lcOpts() { try { return Object.assign({}, LC_DEF, JSON.parse(localStorage.getItem(LC_OPT)) || {}); } catch (e) { return Object.assign({}, LC_DEF); } }
  function lcSetOpt(k, v) { const o = lcOpts(); o[k] = v; try { localStorage.setItem(LC_OPT, JSON.stringify(o)); } catch (e) {} lcRender(); }
  function lcRender() {
    const o = lcOpts();
    const card = (c, pre, on) => '<button class="lc-cls' + (on ? " on" : "") + '" data-go="' + pre + c + '" aria-pressed="' + on + '"><img src="img/lc/' + c + ".webp?v=" + LCV + '" alt="" loading="lazy"><b>' + HCL[c].name + "</b><span>" + HCL[c].tag + "</span><small>" + LC_PERK[c] + "</small></button>";
    const a = $("#lc-classes"), b = $("#lc-classes2");
    const card2 = (c, pre, on) => '<button class="lc-cls c19' + (on ? " on" : "") + '" data-go="' + pre + c + '" aria-pressed="' + on + '"><img src="img/lc/' + (c === "trucker" ? "pickup" : c) + ".webp?v=" + LCV + '" alt="" loading="lazy"><b>' + HCL[c].name + "</b><span>" + HCL[c].tag + "</span></button>";
    const cl = LCC2.includes(o.cls) ? o.cls : "chef", cl2 = LCC2.includes(o.cls2) ? o.cls2 : "soldier";
    if (a) { a.classList.add("g19"); a.innerHTML = LCC2.map((c) => card2(c, "lc-c-", c === cl)).join(""); let d = $("#lc-cdet"); if (!d) { d = document.createElement("div"); d.id = "lc-cdet"; a.after(d); } d.innerHTML = lcClassDetail(cl); }
    if (b) { b.classList.add("g19"); b.innerHTML = LCC2.map((c) => card2(c, "lc-d-", c === cl2)).join(""); let d = $("#lc-cdet2"); if (!d) { d = document.createElement("div"); d.id = "lc-cdet2"; b.after(d); } d.innerHTML = lcClassDetail(cl2); }
    const al = $("#lc-ally"); if (al) al.hidden = o.mode === "solo";
    const ah = $("#lc-ally-h"); if (ah) ah.textContent = o.mode === "hot" ? "Survivor Two's class (the second player)" : "Your AI ally's class";
    for (const [p, v] of [["lc-n-", String(o.nights)], ["lc-m-", o.map], ["lc-o-", o.mode], ["lc-f-", o.diff]]) document.querySelectorAll('[data-go^="' + p + '"]').forEach((x) => { const on = x.dataset.go === p + v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    const cb = $("#lc-continue"); if (cb) { cb.hidden = !lcHasSave(); if (!cb.hidden) { let sm = ""; try { const sv = JSON.parse(localStorage.getItem(LC_SAVE)); sm = sv && sv.lc ? (sv.lc.mode === "ai" ? "with an AI ally" : sv.lc.mode === "hot" ? "2 players, same phone" : "solo") + ", night " + Math.max(1, sv.lc.night || 1) : ""; } catch (e) {} cb.textContent = "Continue your saved game" + (sm ? " (" + sm + ")" : ""); } }
    const sb = document.querySelector('#lastcall [data-go="lc-start"]'); if (sb) sb.textContent = "Open the doors · " + (o.mode === "ai" ? "2 players: you + AI ally" : o.mode === "hot" ? "2 players, same phone" : "Solo");
  }
  async function lcStart(o) { stopWatch(); await lcArt(); lcNew(o); show(null); await boot(false); }
  async function lcGo(go) {
    if (go === "lastcall") { lcRender(); show("lastcall"); return; }
    if (go.startsWith("lc-c-")) return lcSetOpt("cls", go.slice(5));
    if (go.startsWith("lc-d-")) return lcSetOpt("cls2", go.slice(5));
    if (go.startsWith("lc-n-")) return lcSetOpt("nights", +go.slice(5));
    if (go.startsWith("lc-m-")) return lcSetOpt("map", go.slice(5));
    if (go.startsWith("lc-o-")) return lcSetOpt("mode", go.slice(5));
    if (go.startsWith("lc-f-")) return lcSetOpt("diff", go.slice(5));
    if (go === "lc-start") return lcStart(lcOpts());
    if (go === "lc-continue") { if (lcLoad()) { show(null); await lcArt(); await boot(true); } }
  }

  // ---------------- online play ----------------
  function packState() {
    const snap = { v: G.v, st: G.st || undefined, ben: G.ben || undefined, m31: G.m31 || undefined, solo: G.solo || undefined, teams: G.teams || undefined, local4: G.local4 || undefined, fac: G.fac || undefined, hcls: G.hcls || undefined, clan: G.clan || undefined, diff: G.diff, turn: G.turn, side: G.side, over: G.over, winner: G.winner || null, map: G.map, units: G.units, P: Object.fromEntries(order().map((sd) => [sd, objP(sd)])), cols: G.cols || undefined, rows: G.rows || undefined, rv: G.rv || undefined, sk: G.sk || undefined, grand: G.grand || undefined, cap: G.cap || undefined, skEnd: G.skEnd || undefined, fb: G.fb || undefined, lo: G.lo || undefined, order: G.order || undefined, out: G.out || undefined, bots: G.bots || undefined, started: G.started || undefined, aim: G.aim || undefined, wx: G.wx || undefined, wxo: G.wxo || undefined, log: G.log.slice(-20), quests: G.quests, stats: G.stats, rumor: G.rumor, idSeq };
    return JSON.parse(JSON.stringify(snap));
  }
  function objP(side) {
    const P = G.P[side], h = P.hero;
    return { gold: P.gold, prov: P.prov, forge: P.forge, hall: P.hall, heroDown: P.heroDown, hero: h, up: P.up || undefined, boon: P.boon || undefined, boonPend: P.boonPend || undefined, bb: P.bb || undefined, sup: P.sup || undefined, mb: P.mb || undefined, gt: P.gt || undefined, rnd: P.rnd || undefined };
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
    undoReset();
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
  async function netMaybeFinish() { if (isNetRoom() && G.winner) await netFinish(G.winner); else if (isNetRoom() && G.over) await netFinish(G.units.some((x) => x.type === "heart" && team(x.side) === "p") ? "p" : "e"); }
  let net4 = null;
  const TEAM4 = { E: { name: "Team Emerald", sides: ["p", "q"] }, P: { name: "Team Pale", sides: ["e", "f"] } };
  let mode31 = false;
  function set31Text() {
    const h = $("#online4 h2"), l = $("#online4 .lead"), b = $('#online4 [data-go="host4"]');
    if (h) h.textContent = mode31 ? "3v1 · Last Stand" : "2v2 · Team Battle";
    if (l) l.innerHTML = mode31 ? "Three against one: <b>Team Emerald</b> plus one Team Pale seat gang up on the <b>Lone Champion</b>. The champion gets double income, +120 gold, extra guards and a sturdier keep. Fill seats with computers if you are short." : "Four players, two teams of two: <b>Team Emerald</b> against <b>Team Pale</b>. Fill empty seats with computers if you are short. Every seat picks its own race and hero.";
    if (b) b.textContent = mode31 ? "Create 3v1 table" : "Create 2v2 table";
  }
  async function hostMatch4() {
    $("#online4-err").textContent = "";
    const r = await OnyxNet.create4();
    if (!r || !r.ok) { $("#online4-err").textContent = OnyxNet.errText(r); return; }
    OnyxNet.session({ code: r.code, token: r.token, kind: "4", seat: 1, side: null, seq: 0, m31: mode31 ? 1 : 0 });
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
    const is31lobby = render31Lobby(r);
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
    if (is31lobby) $("#room-link4").value += ($("#room-link4").value.includes("?") ? "&" : "?") + "m31=1";
    { const ses = netSes(), n31 = $("#l4-31"); if (n31) { const on = !!(ses && ses.m31); n31.hidden = !on; if (on) { const pIdx = teams.map((t, i) => (t === "P" ? i : -1)).filter((i) => i >= 0), pb = pIdx.filter((i) => bots[i]); const champ = pb.length === 1 ? pb[0] : pIdx[0]; n31.innerHTML = '<b>3v1 Last Stand.</b> ' + (champ === undefined ? 'The first Team Pale seat' : bots[champ] ? 'The Team Pale computer' : champ + 1 === r.seat ? 'You' : 'Player ' + (champ + 1)) + ' will be the <b>Lone Champion</b> (double income, +120 gold, extra guards, +40 keep HP); the other Team Pale seat fights for Emerald.'; } } }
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
    if (!G.local4 && !amController()) return;
    await run(async () => { await runBotTurn(!!G.started); });
    // 4.0 fix: when the bots hand the table back to this seat (the host runs the bots), start our own turn here.
    // The room ping for the bot's commit carries our own seq, so netRefresh never called beginPlayerTurn and the
    // host's next turn was skipped (no income, pieces still spent from last round).
    if (G && !G.over && G.side === me() && !G.started && !isBot(me()) && !isOut(me())) { await beginPlayerTurn(); return; }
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
      try { if (isNetRoom()) await netSave(); } catch (e) {}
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
    if (isNetRoom()) { await netCommit(); if (!netStop) watchRoom(); }
    updateUI();
  }
  // ---------------- ranked 1v1 + ladder ----------------
  const RK = "onyx-ranked", RKS = "onyx-rank-secret", RKR = "onyx-rank-rooms";
  const rkGet = () => { try { return JSON.parse(localStorage.getItem(RK)) || {}; } catch (e) { return {}; } };
  const rkSet = (o) => { try { localStorage.setItem(RK, JSON.stringify(Object.assign(rkGet(), o))); } catch (e) {} };
  function rkSecret() { try { let x = localStorage.getItem(RKS); if (!x || !/^[A-Za-z0-9._-]{16,80}$/.test(x)) { const a = new Uint8Array(18); crypto.getRandomValues(a); x = "r" + Array.from(a, (b) => b.toString(36).padStart(2, "0")).join(""); localStorage.setItem(RKS, x); } return x; } catch (e) { return null; } }
  const rkRooms = () => { try { return JSON.parse(localStorage.getItem(RKR)) || {}; } catch (e) { return {}; } };
  const rkRoomSet = (code, v) => { try { const o = rkRooms(); if (v) o[code] = v; else delete o[code]; const ks = Object.keys(o); if (ks.length > 30) delete o[ks[0]]; localStorage.setItem(RKR, JSON.stringify(o)); } catch (e) {} };
  const BADGE = { newcomer: "Newcomer", copper: "Copper Mug", brass: "Brass Tankard", silver: "Silver Tap", gold: "Golden Keg" };
  const badgeName = (b) => BADGE[b] || b || "";
  const escH = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let rkMe = null;
  async function rkProfile(name) {
    const sec = rkSecret(); if (!sec || !window.OnyxNet) return null;
    try { const r = await OnyxNet.rpc("onyx_player", { p_secret: sec, p_name: name || null }); if (r && r.ok) { rkMe = r; rkSet({ name: r.name }); } return r; } catch (e) { return null; }
  }
  function renderRanked(msg) {
    const box = $("#rankbox"); if (!box) return;
    const o = rkGet();
    $("#rk-on").checked = !!o.on; $("#rk-name").value = o.name || "";
    const st = $("#rk-status");
    st.textContent = msg || (rkMe ? `${rkMe.name}: ${rkMe.rating} · ${badgeName(rkMe.badge)} · ${rkMe.games} ranked games this season (${rkMe.season})` : o.on ? "Pick a tavern name to play ranked." : "Ranked is off. Friendly matches don't change your rating.");
  }
  async function rkSave() {
    const name = ($("#rk-name").value || "").trim(), on = $("#rk-on").checked;
    rkSet({ on });
    if (!on) { renderRanked(); return; }
    if (name.length < 2) { renderRanked("Pick a tavern name of 2 to 20 letters first."); return; }
    const r = await rkProfile(name);
    if (!r || !r.ok) { renderRanked(r && r.error === "bad_name" ? "That name won't do. Try letters, numbers and spaces (2 to 20)." : r && r.error === "rate_name" ? "You changed your name a moment ago. Try again in a few minutes." : "Couldn't reach the ladder. Try again."); return; }
    renderRanked();
  }
  async function rkEnter(code, token) {
    const o = rkGet(); if (!o.on || !o.name) return;
    try {
      if (!rkMe) { const p = await rkProfile(o.name); if (!p || !p.ok) return; }
      const r = await OnyxNet.rpc("onyx_rank_enter", { p_code: code, p_token: token, p_secret: rkSecret() });
      if (r && r.ok) { rkRoomSet(code, 1); const n = $("#lobby .rank-note"); if (n) { n.hidden = false; n.textContent = "Ranked: on for you. It counts if your opponent has Ranked on too."; } }
    } catch (e) {}
  }
  async function rkSettle(code, token) {
    if (!rkRooms()[code]) return null;
    try {
      let r = null;
      for (let i = 0; i < 4; i++) { r = await OnyxNet.rpc("onyx_rank_settle", { p_code: code, p_token: token }); if (!r || r.ok || r.error !== "not_over") break; await sleep(1500); }
      if (!r || !r.ok) return null;
      rkRoomSet(code, 0);
      const before = rkMe ? rkMe.rating : null, me2 = await rkProfile(null);
      const li = document.createElement("li");
      if (!r.counted) li.innerHTML = `Ranked: <b>not counted</b> (${r.reason === "one_sided" ? "your opponent wasn't playing ranked" : r.reason === "too_short" ? "the game was too short" : r.reason === "pair_cap" ? "you've played this opponent 3 times today" : "already settled"})`;
      else if (me2 && me2.ok) { const d = before != null ? me2.rating - before : null; li.innerHTML = `Ranked: <b>${me2.rating}</b>${d != null && d ? ` (${d > 0 ? "+" : "−"}${Math.abs(d)})` : ""} · ${badgeName(me2.badge)}`; }
      const ul = $("#result-stats"); if (ul && li.innerHTML) ul.appendChild(li);
      return r;
    } catch (e) { return null; }
  }
  async function renderLadder() {
    const el = $("#ladder-list"); if (!el) return;
    el.innerHTML = `<li class="lad-wait">Reading the ladder…</li>`;
    let r = null; try { r = await OnyxNet.rpc("onyx_leaderboard", {}); } catch (e) {}
    if (!r || !r.ok) { el.innerHTML = `<li class="lad-wait">Couldn't reach the ladder. Try again in a moment.</li>`; return; }
    $("#ladder-season").textContent = `Season ${r.season}`;
    const top = r.top || [];
    el.innerHTML = top.length ? top.map((t) => `<li class="${rkMe && t.pid === rkMe.pid ? "me" : ""}"><span class="l-rk">${t.rank}</span><span class="l-nm">${escH(t.name)}<small>${badgeName(t.badge)}</small></span><span class="l-rt">${t.rating}<small>${t.wins}/${t.games} won</small></span></li>`).join("") : `<li class="lad-wait">No ranked games yet this season. Be the first name on the board.</li>`;
    const o = rkGet(); if (o.on && o.name && !rkMe) { await rkProfile(null); }
    $("#ladder-me").textContent = rkMe ? `You: ${rkMe.name} · ${rkMe.rating} · ${badgeName(rkMe.badge)}${rkMe.past && rkMe.past.length ? ` · Past seasons: ${rkMe.past.map((x) => `${x.season} ${badgeName(x.badge)}`).join(", ")}` : ""}` : "Turn on Ranked in 2 Players to join the ladder.";
  }
  async function hostMatch() {
    $("#online-err").textContent = "";
    const r = await OnyxNet.create();
    if (!r || !r.ok) { $("#online-err").textContent = OnyxNet.errText(r); return; }
    OnyxNet.session({ code: r.code, token: r.token, side: "p", seq: r.seq || 0 });
    window._onyxSide = "p"; rkEnter(r.code, r.token);
    netSeq = r.seq || 0;
    showLobby(r.code);
    watchRoom();
  }
  // The same screen serves both seats. A guest must never see "Your table / Share this code" (it reads like a hosting screen).
  let lobbyAt = 0;
  function lobbyRole(guest, code) {
    const L = $("#lobby"); if (!L) return;
    L.classList.toggle("guest", !!guest);
    $("#lobby-title").textContent = guest ? "You're seated" : "Your table";
    $("#lobby-lead").textContent = guest ? `You joined table ${code} as the Pale Gourmand. The host's game starts on its own, so keep this screen open.` : "Share this code or link. You're the Emerald Warden.";
    $("#btn-cancel-room").textContent = guest ? "Leave table" : "Cancel table";
    if (guest && !lobbyAt) lobbyAt = Date.now();
    if (!guest) lobbyAt = 0;
  }
  function showLobby(code) {
    renderStyle();
    lobbyRole(false, code);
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
    lobbyAt = 0; window._onyxSide = null;
    stopWatch(); show("title"); refreshTitle();
  }
  // accepts "kxys3", " KXY S3 ", or a whole pasted invite link
  function parseCode(raw) {
    raw = String(raw || "");
    const m = /[?&#]room=([A-Za-z0-9]{5})/i.exec(raw);
    return (m ? m[1] : raw).replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  }
  let joinFrom = "1";
  const JOIN_LEAD = "Type the five-character code your host sent you, or paste their invite link. Pick your own race and hero below, then tap Join table. In a 1v1 you sit across the table as the Pale Gourmand; in a 2v2 you choose your team in the lobby.";
  let joining = false;
  async function doJoin(code) {
    if (joining) return;
    $("#join-err").textContent = "";
    code = parseCode(code);
    const jc = $("#join-code"); if (jc) jc.value = code;
    if (code.length !== 5) { $("#join-err").textContent = code.length ? "A table code is five letters or numbers. Check it with your host." : "Type the five-character code your host sent you."; return; }
    joining = true;
    const jb = document.querySelector("#join [data-go=do-join]"); if (jb) { jb.disabled = true; jb.textContent = "Joining…"; }
    try { await doJoin0(code); }
    catch (e) { $("#join-err").textContent = OnyxNet.errText({ error: "http" }); }
    finally { joining = false; if (jb) { jb.disabled = false; jb.textContent = "Join table"; } }
  }
  async function doJoin0(code) {
    let r, four = false;
    if (code[0] === "4") {
      r = await OnyxNet.join4(code); four = !!(r && r.ok);
      if (!four && r && r.error === "not_found") { const r1 = await OnyxNet.join(code); if (r1 && r1.ok) r = r1; }
    } else {
      r = await OnyxNet.join(code);
      if ((!r || !r.ok) && r && r.error === "not_found") { const r4 = await OnyxNet.join4(code); if (r4 && r4.ok) { r = r4; four = true; } }
    }
    if (!r || !r.ok) { $("#join-err").textContent = OnyxNet.errText(r); return; }
    lobbyAt = 0;
    if (four) {
      OnyxNet.session({ code: r.code, token: r.token, kind: "4", seat: r.seat, side: null, seq: r.seq || 0, m31: /[?&#]m31=1/.test(location.search || "") ? 1 : 0 });
      window._onyxSide = null; netSeq = r.seq || 0; net4 = null;
      showLobby4(r.code, "Sat down. Pick a team while you wait.");
      watchRoom(); netRefresh();
      return;
    }
    OnyxNet.session({ code: r.code, token: r.token, side: "e", seq: r.seq || 0 });
    window._onyxSide = "e"; rkEnter(r.code, r.token);
    netSeq = r.seq || 0;
    lobbyRole(true, r.code);
    $("#lobby-status").textContent = "You're in. Waiting for the host's game to start…";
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
      if (r && (r.error === "not_found" || r.error === "auth")) { OnyxNet.session(null); stopWatch(); lobbyAt = 0; if (!G || G.mode !== "online") { show("title"); refreshTitle(); } }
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
        else if ($("#lobby").classList.contains("open")) {
          const w = Date.now() - (lobbyAt || Date.now());
          $("#lobby-status").textContent = w > 20000
            ? `The host hasn't started table ${r.code} yet. Their game has to be open on their screen. If this is an old table, tap Leave table and join with a fresh code.`
            : "You're in. Waiting for the host's game to start…";
        }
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
    newGame("adventurer", onlineStyle() === "sk" ? { sk: 1, pvp: 1, online: 1 } : { online: 1 });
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
    lobbyRole(ses.side === "e", ses.code);
    show("lobby");
    $("#room-code").textContent = ses.code;
    $("#room-link").value = location.origin + location.pathname.replace(/index\.html$/, "") + "?room=" + ses.code;
    $("#lobby-status").textContent = "Rejoining your earlier table…";
    watchRoom();
    await netRefresh();
  }
  async function replayTurn(before, events, after) {
    G.replaying = true; G.recording = false; G.busy = true; actor = null; updateUI();
    await banner(isTeams() ? `${armyName(G.side)} moves` : `${armyName(them())} moves`, "Watch the table", pace === "fast" ? 600 : 1000);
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
      await attack(a, d, { adv: ev.adv, extra: ev.extra, stun: ev.stun, pen: ev.pen, pin: ev.pin, ow: !!ev.ow, noCtr: !!ev.ow, ...(ev.x15 || {}), rec: ev });
    } else if (ev.type === "ow") { const u = byId(ev.id); if (u) { focus(u.c, u.r); armOverwatch(u, true); await paceWait(); } } else if (ev.type === "train") { train(ev.side, ev.typ, ev.at ? byId(ev.at) : null, ev.elem, ev.c !== undefined ? { c: ev.c, r: ev.r } : null); await paceWait(); }
    else if (ev.type === "boon") { applyBoon(ev.side, ev.k); await paceWait(); }
    else if (ev.type === "sup") { buySup(ev.side, ev.typ, ev.k, ev.dt); await paceWait(); }
    else if (ev.type === "momba") { if (!unitAt(ev.c, ev.r)) { const u = makeUnit(ev.side, "momba", ev.c, ev.r, { moved: true, acted: true }); mombaScale(u); u.hp = u.mhp; if (G.P[ev.side]) G.P[ev.side].mb = 0; focus(ev.c, ev.r); ring(ev.c, ev.r, "#f0d48e"); } await paceWait(); }
    else if (ev.type === "ben") { const u = byId(ev.id); if (u) await benEncounter(u, ev); }
    else if (ev.type === "nac") { const u = byId(ev.id); if (u) await nacEncounter(u, ev); }
    else if (ev.type === "nacb") { const a = byId(ev.aid), d = byId(ev.did); if (a && d && d.cl) await nacTakeBack(a, d, ev); }
    else if (ev.type === "gtav") { upgradeGT(ev.side); await paceWait(); }
    else if (ev.type === "round") { buyRound(ev.side, ev); await paceWait(600); }
    else if (ev.type === "merc") { hireMerc(ev.side, ev.typ, ev.k, ev); await paceWait(); }
    else if (ev.type === "brawl") { const x = byId(ev.id); if (x) await brawlHit(x, { c: ev.c, r: ev.r }, ev.dmg); }
    else if (ev.type === "benk") { if (rv25()) return; log(heroName(ev.side) + " takes <b>Ben's Blessing: " + (BOON[ev.k] ? BOON[ev.k].name : "") + "</b>.", sideFriend(ev.side) ? "good" : "warn"); await paceWait(); }
    else if (ev.type === "build") { build(ev.typ, tileAt(ev.c, ev.r), ev.side); await paceWait(); }
    else if (ev.type === "hall") { upgradeHall(ev.side); await paceWait(); }
    else if (ev.type === "tup") { tavernUp(ev.side, ev.k); await paceWait(); }
    else if (ev.type === "fbuild") { const u = byId(ev.id), t = tileAt(ev.c, ev.r); if (u && t && !unitAt(t.c, t.r)) { focus(t.c, t.r); fbuild(u, ev.typ, t, ev); await paceWait(); } }
    else if (ev.type === "raise") { const u = byId(ev.id); if (u) { focus(u.c, u.r); raiseFarm(u, ev); await paceWait(); } }
    else if (ev.type === "uab") { const u = byId(ev.id), A = UAB_ID[ev.ab]; if (u && A) { focus(u.c, u.r); log(`${uname(u)} uses <b>${uabName(A, u.side)}</b>!`, isFriend(u) ? "good" : ""); ring(u.c, u.r, "#f0d48e"); if (A.mode === "self" || A.mode === "free") { if (ev.ab === "wall") floatText(u.c, u.r, "Shield up", "#f0d48e"); await sleep(300); } } }
    else if (ev.type === "hire") { const c = byId(ev.cid); if (c) { focus(ev.c, ev.r); hire(ev.side, c, ev.typ, ev); await paceWait(); } }
    else if (ev.type === "tribute") { const c = byId(ev.cid); if (c && !c.ally) { focus(c.c, c.r); tribute(ev.side, c, ev); await paceWait(); } }
    else if (ev.type === "feast") { const u = byId(ev.id); if (u) { focus(u.c, u.r); await feastHeal(u, ev.amt, true); } }
    else if (ev.type === "drain") { const u = byId(ev.id); if (u && u.type === "spire") { await boneDrain(u); } }
    else if (ev.type === "summon") { const u = byId(ev.id); if (u && !byId(ev.sid) && !unitAt(ev.c, ev.r) && UT[ev.typ]) { if (ev.typ === "cturret") { const cur = G.units.filter((x) => x.own === u.id && x.type === "cturret").sort((a, b) => a.id - b.id); if (!rv18()) for (const x of cur) unsummon(x, true); else while (cur.length >= turretMax(u)) unsummon(cur.shift(), true); } const s = makeUnit(u.side, ev.typ, ev.c, ev.r, { moved: true, acted: true, own: u.id, ttl: ev.ttl, sb: ev.sb }); s.id = ev.sid; s.hp = ev.hp; s.mhp = ev.mhp; if (unitSeen(s)) { focus(ev.c, ev.r); ring(ev.c, ev.r, "#7fe3a2"); floatText(ev.c, ev.r, nameFor(UT[ev.typ], u.side), "#cfeee0"); } await paceWait(); } }
    else if (ev.type === "trap") { const t = tileAt(ev.c, ev.r); if (t) { for (const x of G.map) if (x.trap && x.trap.id === ev.id && x.trap.side === ev.side && G.map.filter((y) => y.trap && y.trap.id === ev.id).length >= 2 && x.trap.n < ev.n) { delete x.trap; break; } t.trap = { side: ev.side, id: ev.id, n: ev.n }; } }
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
    // Don't seat the guest straight away: they land on the Join screen with the code filled in, so they can pick their own race, hero and clan name first.
    joinFrom = code[0] === "4" ? "4" : "1"; $("#join-err").textContent = ""; show("join"); $("#join-code").value = code;
    $("#join-lead").textContent = `Table ${code} is waiting for you. Pick your own race and hero below, then tap Join table.${code[0] === "4" ? " This is a 2v2 table: you will choose your team in the lobby." : " You'll sit across the table as the Pale Gourmand."}`;
    return true;
  }

  // ---------------- boot ----------------
  async function init() {
    setPace(pace); setScenes(scenes);
    Dice.init($("#dice"));
    setSound(Snd.on);
    const vm = $("#vol-music"), vx = $("#vol-sfx"), vmu = $("#vol-mute");
    if (vm) vm.addEventListener("input", () => { Snd.setMusic(vm.value / 100); $("#vol-music-v").textContent = vm.value + "%"; });
    if (vx) { vx.addEventListener("input", () => { Snd.setSfx(vx.value / 100); $("#vol-sfx-v").textContent = vx.value + "%"; }); vx.addEventListener("change", () => Snd.play("hit")); }
    if (vmu) vmu.addEventListener("change", () => setSound(!vmu.checked));
    { // Clan / Army name fields: every "me" field mirrors the others; saved per device
      const sync = (ai, v, src) => document.querySelectorAll(`.clan-in[data-for="${ai ? "ai" : "me"}"]`).forEach((el) => { if (el !== src) el.value = v; });
      document.querySelectorAll(".clan-in").forEach((el) => {
        const ai = el.dataset.for === "ai"; el.value = clanPref(ai);
        el.addEventListener("input", () => { const v = el.value.replace(/[<>&"`\\]/g, "").slice(0, 24); if (v !== el.value) el.value = v; try { localStorage.setItem(ai ? CLKEY_AI : CLKEY, clanClean(v)); } catch (e) {} sync(ai, v, el); });
        el.addEventListener("change", () => { el.value = clanClean(el.value); sync(ai, el.value, el); });
        el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") el.blur(); });
      });
    }
    // 5.4.1: show title screen immediately without blocking on in-game sprites or font awaits
    Art.load({ logo: "../assets/img/logo-sm.webp", knot: "../assets/img/knot.png" });
    if (document.fonts && document.fonts.load) { try { document.fonts.load("600 20px Cinzel"); document.fonts.load('700 20px "Cinzel Decorative"'); } catch (e) {} }
    resize();
    Dice.idle($("#title-die"));
    refreshTitle();
    show("title");
    requestAnimationFrame(frame);
    document.body.classList.add("ready");
    const jc = $("#join-code");
    if (jc) {
      jc.addEventListener("keydown", (e) => { if (e.key === "Enter") doJoin(jc.value); });
      jc.addEventListener("input", () => { const c = parseCode(jc.value); if (c !== jc.value) jc.value = c.slice(0, 8); });
      jc.addEventListener("paste", (e) => { const t = (e.clipboardData && e.clipboardData.getData("text")) || ""; if (/room=/i.test(t)) { e.preventDefault(); jc.value = parseCode(t); } });
    }
    if (!(await autoJoinFromUrl()) && netSes()) await rejoinMatch();
  }
  // 5.0: read-only window onto the table for the WebGL board (js/r3d.js). It draws from this and taps go back through tap(), so rules, saves and online play are untouched.
  function hl3() {
    const o = { reach: [], tgt: [], gold: [], green: [], sel: sel && G && G.units.includes(sel) ? sel : null };
    if (!G) return o;
    const myTurn = G.side === me() && !G.busy;
    try {
      if (sel && reachInfo && myTurn) for (const [k] of reachInfo.res) o.reach.push(k);
      if (sel && isMine(sel) && !sel.acted && myTurn && UT[sel.type].atk && !isBld(sel)) o.tgt = mode && mode.kind === "hab" ? (habFoes(sel, mode.ab) ? habTargets(sel, mode.ab) : []) : mode && mode.kind === "uab" ? uabTargets(sel, mode.ab) : targetsFrom(sel);
      if (mode && mode.kind === "fbuild" && sel && G.units.includes(sel)) for (const t of fbSpots(sel, mode.type)) o.gold.push(key(t.c, t.r));
      if (mode && mode.kind === "build") for (const t of buildSpots()) o.gold.push(key(t.c, t.r));
      if (spawnMode && G.side === me()) for (const t of spawnMode.spots) o.green.push(key(t.c, t.r));
      if (mode && mode.kind === "hab" && sel && isMine(sel) && G.units.includes(sel) && !habFoes(sel, mode.ab)) {
        const A15 = abilDef(sel, mode.ab);
        if (A15.mode === "hex") for (const t of habSpots(sel, A15)) o.gold.push(key(t.c, t.r));
        else for (const u of habTargets(sel, mode.ab)) o.green.push(key(u.c, u.r));
      }
    } catch (e) { /* a half-built mode: draw nothing extra */ }
    return o;
  }
  window.OnyxGame3D = {
    get G() { return G; }, get COLS() { return COLS; }, get ROWS() { return ROWS; }, get vis() { return vis; }, get sel() { return sel; },
    key, hexDist, unitSeen, isFriend, isMine, team, me, isBld, isCamp, UT, ub, facOf, hl: hl3, wxNow, tvTier, rv19, Snd,
    tapHex: (c, r) => tap(0, 0, { c, r }), select: (u) => selectUnit(u), uname: (u) => uname(u),
    hero: () => G && G.units.find((u) => u.type === "hero" && u.side === me()),
    redraw2d: () => { fogDirty = true; boardKey = ""; },
  };
  init();

  // Test hooks only when ?test=1 is on the URL (not in normal play).
  if (/[?&]test=1(?:&|$)/.test(location.search) || (function () { try { return sessionStorage.getItem("onyx-test") === "1"; } catch (e) { return false; } })()) {
    window.__onyx75 = { HERO_PERKS, HERO_PERK_LIST, hasPerk, applyHeroPerk, perkChoicesFor, queueHeroPerk, openNextPerkModal, BF_WEATHER, BF_WEATHER_KEYS, bfWeather, bfWeatherPref, setBfWeatherPref, setBattlefieldWeather, rotateBattlefieldWeather, bfWeatherHud, drawWeather, critOf, dmgMods, finishDmg, atkCalc };
    window.__onyxOW73 = { get spawnMode() { return spawnMode; }, spawnSpots, beginSpawn, tap, train, barracksSpot, spawnSpot, mombaRespawn, mercSpots, nearSpots };
    window.__onyxOW = { rvOW, rv21, rv22, rv23, rv24, rv25, RELICS, equipRelic, pickupLoot, placeNPCs, npcBuyRelic, npcBuyAlchemist, npcSageBless, mapSizePref, setMapSize, canOverwatch, armOverwatch, owCanTrigger, setHeroElem, myHeroElem, dtOf, train, setTrainElem: (e) => { if (MAGE_ELEMS.includes(e)) trainMageElem = e; } };
  window.__onyx = {
      get G() { return G; }, endTurn, start, nextUnit, heart, kill, endGame, center, toScreen, reach, unitAt, cam,
      lc: { select: (u) => selectUnit(u), setTab: (t) => { panelTab = t; updateUI(); }, LCC2, LCK, SVU, lcAmputate, lcResearch, lcLOS, lcMotion, motionOf: (a, d) => motionOf(a, d), lcSniff, lcFloorIt, floorPaths, lcTraits, lcFenceZap, lcAllyRecruit, lcDogFor, lcFace, habReady: (u, A) => habReady(u, A), habTargets: (u, id) => habTargets(u, id), habSpots: (u, A) => habSpots(u, A), heroMoves: (u) => heroMoves(u), train: (s, t) => train(s, t), reach: (u) => reach(u), st: (u) => st(u), canTarget: (a, d) => canTarget(a, d), lcRender, lcClassDetail, fbList: (u) => fbList(u), lcNew,lcStart, lcOpts, lcLoad, lcHasSave, lcSpawn, lcHordePhase, lcAfterStart, lcBite, lcTurnZ, lcScavenge, lcWx, lcFlow, lcArt, lcBuy, lcResults, lcRandomMap, get G() { return G; }, endTurn: () => endTurn(), endGame: (w) => endGame(w), useAbility: (u, id, t) => useAbility(u, id, t), attack: (a, d, o) => attack(a, d, o), kill: (d, a) => kill(d, a), renderPanel: () => renderPanel(), save: () => save(), heart, makeUnit, openStats },
      t44: { nacRoam, rv19, nacU, nacEncounter, nacTakeBack, nacClaim, nacClaimedAct, upgradeGT, buyRound, roundOk, hireMerc, mercOk, tavernBrawl, brawlHit, tvTier, placeTaverns, aiTav44, tavern44HTML, income, st, chairsFly, GTAV, ROUND, MERCS, creepsAct, upgradeHall, train, capture: (u) => capture(u) },
      v4: { benEncounter, benCheck, mombaFell, mombaScale, mombaRespawn, openStats, v4Results, dmgMult, resOf, dtOf, buySup, stOf, hasBoon, attack, moveUnit, natFace, faceFlip, FACEM, makeUnit, smithyHTML, renderPanel: () => renderPanel(), sceneArt, battleScene: (a, d, R) => battleScene(a, d, R) },
      get frames() { return frames; }, get vis() { return vis; }, get net4() { return net4; }, isTeams, team, isFriend, isBot, amController, newGame4, maybeRunBots, get pace() { return pace; }, setPace, get scenes() { return scenes; }, get sceneSpd() { return sceneSpd; }, setScenes, sceneWanted, sceneMotion, figDesc, roleTxt,
      packState, unpackState, me, isOnline, syncViewport,
      get recEvents() { return recEvents; }, rkGet, rkSet, rkSecret, rkProfile, rkEnter, rkSettle, rkRooms, renderLadder, renderRanked, get rkMe() { return rkMe; }, STORY, sprog, sprogSet, startStory, renderStory, playScene, storyAfter, MISSIONS, MDEF, CAMP, HIRES, newMission, startMission, renderMissions, mprog, mprogSet, missionEnd, missionTurn, missionStatus, hire, hireWhy, hireCost, tribute, tributeWhy, campStart, befriend, aiPlay, aiCamps, isCamp, freeNear, income, unlockAll() { for (const m of MISSIONS) mprogSet(m.id, 1); }, UABIL, UAB_ID, ULV, useUAbility, uabReady, uabTargets, adjFoes, gainXP, lvOn, ulv, carryCap, startTurn,
      get padCur() { return padCur; }, get sel() { return sel; }, rv10, rv9, FAC9, rv14, wetNear, raceHit, canParryT, foeText, rv8, FAC8, CLS8, TUP, TUPK, tupName, hasUp, tavernUp, tavernName, rv7, wxAt, wxNow, wxLabel, wxMods, wxNext, wxOpts, wxSetOpts, spotOk, unseenBy, FAC, FACS, facOf, ub, glyphOf, aiK, rv6, hexDist, FAC6, V6, RTXT6, ftxt, applyFaction, aiBuy, HCL, HCLS, clsOf, applyClass, rv15, hidFrom, habSpots, summonsOf, summon, unsummon, setTrap, springTrap, SUMT, FX15, heroFx15, aiHero15Pre, aiHero15Act, setCls, myCls, aiClsPref, heroMoves, habReady, habTargets, useAbility, targetsFrom, grantXP, reqOk, roster, heroTitle, ROSTER, reach, attack, train, undoMove, canUndo, get undoStack() { return undoStack; }, get undoWhy() { return undoWhy; }, lockUndo, setFac, myFac, aiFacPref, renderFacPicks, abName, nameFor, heroName, folk, maLine,
      sk, skScore, skWinner, uState, readyUnits, idleUnits, askEndTurn, endWarnClose, setWarn, warnOn, onlineStyle, setOnlineStyle, SK, newGame, dcfg, mutsPref, toggleMut, renderMutPicks, renderDaily, startDaily, dailyRefreshBadge, slModeOf, slLabel,
      structuresFire, combatPreview, canCounter, atkCalc, applyBoon, resolveBoon, aiBoon, BOON, barracksOf, barracksSpot, fbList, showPreview, hidePreview, get cpv() { return cpv; }, rv12, rv13, bCost, raiseCost, raiseTurns, canRaise, rv2Start, build, supMax, larderSup, uname, makeUnit, moveUnit, fbuild, raiseFarm, ladle, forage, fbSpots, tileAt, st, effRange, canTarget, attack, selectUnit, updateUI, computeVis, save, load, hasSave, income, playerAttack, gatherSpot, supplyCap, train,
      get dims() { return { COLS, ROWS, WW, WH }; }, get sel() { return sel; }, get mode() { return mode; }, tapScreen: (x, y) => tap(x, y), boot,
      setAuto(v) { autoplayP = !!v; if (v && G && G.side === me() && !G.busy) autoTurn(); },
      tapHex(c, r) { if (R3()) return tap(0, 0, { c, r }); const p = center(c, r), s = toScreen(p.x, p.y); return tap(s.x, s.y); },
      benchDraw(t) {
      const prevRaf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 0;
      try { frame(t || performance.now()); } finally { window.requestAnimationFrame = prevRaf; }
    },
    hitStagger, spawnDefeatGhost, FX,
    revealAll() { for (let i = 0; i < vis.length; i++) { vis[i] = 1; G.explored[i] = 1; } fogDirty = true; },
      pick: (x, y) => pick(x, y), toWorld, flatC, elevOf, heal, floatText,
      screenOf(c, r) { const p = center(c, r); return toScreen(p.x, p.y); },
      focusHex(c, r) { const p = center(c, r); camTween(p.x, p.y); },
      camInfo() { return { z: cam.z, x: cam.x, y: cam.y, fit: zFit(), def: zDef(), min: zMin(), max: zMax(), TS, dpr: view.dpr, hexPx: R * SQ3 * cam.z }; },
      zoomAt, zoomBy, camFit, camTable, fitToggle, panBy, initialCam,
      cullBounds, minimapJump, toggleMinimap, syncMinimapVis, drawMinimap, newGame4, mapSizePref, setMapSize, matchFmtPref, setMatchFmt, team, enemyPhase, kill, endGame,
    };
  }

  // ================= OT² 6.1 (u54): Manual Save & Load slots (localStorage "onyx-saves-v1") =================
  const SL = window.OnyxSlots || null;
  const slEsc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const facName = (k) => (k && FAC[k] && FAC[k].name) || (k === "survivors" ? "Survivors" : k ? String(k) : "");
  function slModeOf(g) {
    if (!g) return "skirmish";
    if (g.lc) return "bayou";
    if (g.custom) return "custom";
    if (g.daily) return "daily";
    if (g.endless) return "endless";
    if (g.story) return "story";
    if (g.mission) return "mission";
    if (g.pass || g.mode === "hot" || g.mode === "pass") return "pass";
    return "skirmish";
  }
  const SL_MODE_NAME = { bayou: "Last Call", custom: "Arcade", daily: "Daily", endless: "Endless Run", story: "Story", mission: "Mission", pass: "Pass & Play", skirmish: "Skirmish" };
  function slLabel(g) {
    const m = slModeOf(g);
    if (m === "bayou") { const lm = g.lc && g.lc.mode; return "Last Call · " + (lm === "hot" ? "Pass & Play" : lm === "ai" ? "You + AI ally" : "Solo") + (g.lc && g.lc.night ? " · Night " + g.lc.night : ""); }
    if (m === "custom") return "Arcade · " + ((g.custom && g.custom.name) || "Custom Map");
    if (m === "daily") {
      const a = g.fac && facName(g.fac.p), b = g.fac && facName(g.fac.e);
      return "Daily · " + ((g.daily && g.daily.dateKey) || "Today") + (a && b ? " · " + a + " vs " + b : "");
    }
    if (m === "endless") {
      const a = g.fac && facName(g.fac.p), b = g.fac && facName(g.fac.e);
      return "Endless · Round " + ((g.endless && g.endless.round) || 1) + (a && b ? " · " + a + " vs " + b : "");
    }
    if (m === "story") {
      const f = g.story.f, i = +g.story.i || 0, c = STORY[f] && STORY[f].ch[i];
      return "Story · " + (facName(f) || f) + " Ch. " + (i + 1) + (c ? " · " + c.title : "");
    }
    if (m === "mission") { const D = MDEF[g.mission.id]; return "Mission · " + ((D && D.name) || g.mission.id); }
    const a = g.fac && facName(g.fac.p), b = g.fac && facName(g.fac.e);
    const kind = g.ffa ? ((g.epic ? "Epic " : "") + "4P FFA") : g.local4 ? "3v1 vs Computers" : (g.epic ? "Epic " : "") + (g.sk ? "Skirmish" : "Versus Computer");
    if (m === "pass") return "Pass & Play" + (a && b ? " · " + a + " vs " + b : "");
    return kind + (a && b ? " · " + a + " vs " + b : "");
  }
  // Same serialization pipeline as save(): shallow copy of G with busy cleared, plus heroObjs so hero
  // references can be re-linked to the live unit objects on load. JSON round-trip drops anything non-serializable.
  function slSnapshot(g) {
    const s = Object.assign({}, g, { busy: false });
    s.heroObjs = g.lc ? { p: g.P.p && g.P.p.hero, q: g.P.q ? g.P.q.hero : null } : g.order && g.order.length === 4 ? Object.fromEntries(g.order.map((sd) => [sd, g.P[sd] ? g.P[sd].hero : null])) : { p: g.P.p && g.P.p.hero, e: g.P.e ? g.P.e.hero : null };
    return JSON.parse(JSON.stringify(s));
  }
  function slApply(s0) {
    const s = JSON.parse(JSON.stringify(s0));
    if (!s || s.v !== 1 || !Array.isArray(s.units) || !s.map || !s.P || !s.P.p) throw new Error("bad save");
    G = s;
    setDims(G.cols || (G.lc ? 13 : 11), G.rows || 17);
    const sides = G.lc ? ["p", "q"] : G.order && G.order.length === 4 ? G.order : ["p", "e"];
    const ids = G.units.map((u) => u.id);
    for (const sd of sides) {
      if (!G.P[sd]) continue;
      const ho = s.heroObjs && s.heroObjs[sd];
      if (ho) { const live = G.units.find((u) => u.id === ho.id); G.P[sd].hero = live || ho; }
      if (G.P[sd].hero && G.P[sd].hero.id != null) ids.push(G.P[sd].hero.id);
    }
    delete G.heroObjs;
    idSeq = Math.max(1, ...ids.filter((x) => typeof x === "number")) + 1;
    G.busy = false;
    undoReset();
    return true;
  }
  function slAutoRead(key, lc) {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (!s || s.v !== 1 || s.over || (lc ? !s.lc : !!s.lc)) return null;
      return s;
    } catch (e) { return null; }
  }
  function slAutos() {
    const out = [];
    const a = slAutoRead(SAVE_KEY, false); if (a) out.push({ key: "auto", lc: false, data: a });
    const b = slAutoRead(LC_SAVE, true); if (b) out.push({ key: "auto-lc", lc: true, data: b });
    return out;
  }
  const slAnySaved = () => slAutos().length > 0 || !!(SL && SL.count() > 0);
  function slWhen(ts) {
    if (!ts) return "";
    try { return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; }
  }
  let slToastT = null;
  function slToast(msg) {
    let t = document.getElementById("sl-toast");
    if (!t) { t = document.createElement("div"); t.id = "sl-toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(slToastT); slToastT = setTimeout(() => t.classList.remove("show"), 2400);
  }
  let slView = "load", slFrom = null, slConfirm = null;
  function slModal() {
    let m = document.getElementById("saveload");
    if (m) return m;
    m = document.createElement("div");
    m.id = "saveload"; m.className = "modal"; m.hidden = true;
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "sl-title");
    m.innerHTML = '<div class="modal-card sl-card"><div class="sl-head"><h3 id="sl-title">Save / Load Game</h3><div class="sl-tabs" role="tablist"><button type="button" class="sl-tab" data-sl="tab-save" role="tab">Save</button><button type="button" class="sl-tab" data-sl="tab-load" role="tab">Load</button></div></div><p class="sl-note" id="sl-note"></p><div id="sl-list"></div><p class="sl-msg" id="sl-msg" hidden></p><button type="button" class="btn gold sl-close" data-sl="close">Close</button></div>';
    document.body.appendChild(m);
    m.addEventListener("click", (e) => { if (e.target === m) { slClose(); return; } const b = e.target.closest("[data-sl]"); if (b) slAct(b.getAttribute("data-sl")); });
    return m;
  }
  function slMsg(txt) { const el = document.getElementById("sl-msg"); if (!el) return; el.textContent = txt || ""; el.hidden = !txt; }
  function slInGame() { return !!(G && document.body.classList.contains("in-game")); }
  function slCanSave() {
    if (!slInGame()) return { ok: false, why: "Start or continue a game, then tap Save during play." };
    if (isNetRoom()) return { ok: false, why: "Online rooms save themselves to the live room, so manual slots are for local games. You can still load a local saved game below." };
    if (G.over) return { ok: false, why: "This game is over. Load an earlier save, or start a new game." };
    return { ok: true };
  }
  function slRender() {
    const m = slModal();
    const canSave = slCanSave();
    if (slView === "save" && !canSave.ok && !slInGame()) slView = "load";
    m.querySelectorAll(".sl-tab").forEach((t) => { const on = t.getAttribute("data-sl") === "tab-" + slView; t.classList.toggle("on", on); t.setAttribute("aria-selected", on ? "true" : "false"); });
    document.getElementById("sl-title").textContent = slView === "save" ? "Save Game" : "Load Game";
    const note = document.getElementById("sl-note");
    const rows = [];
    const slots = SL ? SL.list() : [1, 2, 3, 4].map((n) => ({ slot: n, empty: true }));
    if (slView === "save") {
      note.textContent = canSave.ok ? "Pick a slot. Your game also keeps auto-saving at the start of every turn." : canSave.why;
      if (canSave.ok) rows.push('<div class="sl-cur"><span class="sl-badge">' + slEsc(SL_MODE_NAME[slModeOf(G)]) + '</span><b>' + slEsc(slLabel(G)) + '</b><small>Turn ' + slEsc(G.turn) + ' · current game</small></div>');
      for (const s of slots) {
        const conf = slConfirm === "save-" + s.slot;
        let info = s.empty ? '<b class="sl-empty">Empty slot</b>' : s.bad ? '<b class="sl-empty">Unreadable save</b>' : '<span class="sl-badge">' + slEsc(SL_MODE_NAME[s.mode] || "Saved") + '</span><b>' + slEsc(s.label) + '</b><small>Turn ' + slEsc(s.turn) + ' · ' + slEsc(slWhen(s.savedAt)) + '</small>';
        let btn = "";
        if (canSave.ok) {
          if (conf) btn = '<button type="button" class="btn gold sl-b" data-sl="save-' + s.slot + '-yes">Overwrite</button><button type="button" class="btn sl-b" data-sl="cancel">Keep</button>';
          else btn = '<button type="button" class="btn gold sl-b" data-sl="save-' + s.slot + '">' + (s.empty ? "Save Here" : "Overwrite") + '</button>';
        }
        rows.push('<div class="sl-row' + (s.empty ? " empty" : "") + '"><span class="sl-n">Slot ' + s.slot + '</span><div class="sl-info">' + info + '</div><div class="sl-acts">' + btn + '</div></div>');
      }
    } else {
      note.textContent = slInGame() && isNetRoom() ? "You're in an online room. Loading a local game leaves the room (rejoin it later from the title screen)." : "Pick a saved game to continue. The Autosave is your latest automatic save.";
      for (const a of slAutos()) {
        const d = a.data;
        rows.push('<div class="sl-row auto"><span class="sl-n">Autosave</span><div class="sl-info"><span class="sl-badge">' + slEsc(SL_MODE_NAME[slModeOf(d)]) + '</span><b>' + slEsc(slLabel(d)) + '</b><small>Turn ' + slEsc(d.turn) + '</small></div><div class="sl-acts"><button type="button" class="btn gold sl-b" data-sl="load-' + a.key + '">Load</button></div></div>');
      }
      for (const s of slots) {
        const conf = slConfirm === "clear-" + s.slot;
        let info = s.empty ? '<b class="sl-empty">Empty slot</b>' : s.bad ? '<b class="sl-empty">This save can\'t be read</b>' : '<span class="sl-badge">' + slEsc(SL_MODE_NAME[s.mode] || "Saved") + '</span><b>' + slEsc(s.label) + '</b><small>Turn ' + slEsc(s.turn) + ' · ' + slEsc(slWhen(s.savedAt)) + '</small>';
        let btn = "";
        if (!s.empty) {
          if (conf) btn = '<button type="button" class="btn sl-b sl-clear" data-sl="clear-' + s.slot + '-yes">Clear it</button><button type="button" class="btn sl-b" data-sl="cancel">Keep</button>';
          else btn = (s.bad ? "" : '<button type="button" class="btn gold sl-b" data-sl="load-' + s.slot + '">Load</button>') + '<button type="button" class="btn sl-b sl-clear" data-sl="clear-' + s.slot + '">Clear</button>';
        }
        rows.push('<div class="sl-row' + (s.empty ? " empty" : "") + '"><span class="sl-n">Slot ' + s.slot + '</span><div class="sl-info">' + info + '</div><div class="sl-acts">' + btn + '</div></div>');
      }
      if (!slAutos().length && slots.every((s) => s.empty)) rows.push('<p class="sl-none">No saved games yet. During a game, tap <b>Save</b> to keep one here.</p>');
    }
    document.getElementById("sl-list").innerHTML = rows.join("");
  }
  function slOpen(view) {
    slFrom = curScreen; slConfirm = null; slView = view === "save" ? "save" : "load";
    const m = slModal(); slMsg(""); slRender(); m.hidden = false;
  }
  function slClose() { const m = document.getElementById("saveload"); if (m) m.hidden = true; slConfirm = null; }
  function slSaveTo(n) {
    const can = slCanSave();
    if (!can.ok) { slMsg(can.why); return; }
    if (G.busy) { slMsg("Hold on a moment: the table is still resolving an action. Tap Save again in a second."); return; }
    let data;
    try { data = slSnapshot(G); } catch (e) { slMsg("Sorry, this game couldn't be saved right now."); return; }
    const r = SL.put(n, { mode: slModeOf(G), label: slLabel(G), turn: G.turn, rv: G.rv }, data);
    if (!r.ok) {
      slMsg(r.error === "quota" ? "Your device's game storage is full. Clear an older slot, then save again." : "Sorry, this game couldn't be saved on this device.");
      return;
    }
    slConfirm = null; slRender(); slMsg("");
    slToast((r.overwrote ? "Saved to Slot " : "Saved to Slot ") + n);
    slRefreshButtons();
  }
  async function slLoadFrom(which) {
    let data = null, lc = false;
    if (which === "auto" || which === "auto-lc") {
      lc = which === "auto-lc";
      data = slAutoRead(lc ? LC_SAVE : SAVE_KEY, lc);
      if (!data) { slRender(); slMsg("That autosave is no longer available."); return; }
    } else {
      const r = SL.get(which);
      if (!r.ok) { slRender(); slMsg(r.error === "corrupt" ? "Sorry, that saved game is damaged and can't be loaded. You can Clear it and save again." : "That slot is empty."); return; }
      data = r.data; lc = !!data.lc;
    }
    try {
      stopWatch();
      slApply(data);
    } catch (e) { slMsg("Sorry, that saved game is damaged and can't be loaded."); return; }
    slClose();
    try { if (window.OnyxBattle && OnyxBattle.active && OnyxBattle.close) OnyxBattle.close(); } catch (e) {}
    for (const id of ["stats", "boon", "endwarn", "cpv"]) { const el = document.getElementById(id); if (el) el.hidden = true; }
    try {
      if (G.lc) await lcArt();
      show(null);
      boardKey = "";
      await boot(true);
      if (!G.lc) save(); else save();
      slToast("Loaded · " + slLabel(G));
    } catch (e) { console.error(e); }
    slRefreshButtons();
  }
  function slAct(a) {
    try { Snd.play("click"); } catch (e) {}
    if (a === "close") { slClose(); return; }
    if (a === "cancel") { slConfirm = null; slMsg(""); slRender(); return; }
    if (a === "tab-save" || a === "tab-load") { slView = a.slice(4); slConfirm = null; slMsg(""); slRender(); return; }
    let mm;
    if ((mm = /^save-([1-4])$/.exec(a))) {
      const n = +mm[1], s = SL.list()[n - 1];
      if (s && !s.empty && slConfirm !== "save-" + n) { slConfirm = "save-" + n; slMsg("Slot " + n + " already has a saved game. Overwrite it?"); slRender(); return; }
      slSaveTo(n); return;
    }
    if ((mm = /^save-([1-4])-yes$/.exec(a))) { slSaveTo(+mm[1]); return; }
    if ((mm = /^clear-([1-4])$/.exec(a))) { slConfirm = "clear-" + mm[1]; slMsg("Clear Slot " + mm[1] + "? This removes that saved game."); slRender(); return; }
    if ((mm = /^clear-([1-4])-yes$/.exec(a))) { SL.clear(+mm[1]); slConfirm = null; slRender(); slMsg(""); slToast("Cleared Slot " + mm[1]); slRefreshButtons(); return; }
    if ((mm = /^load-(auto|auto-lc|[1-4])$/.exec(a))) { slLoadFrom(mm[1]); return; }
  }
  function slRefreshButtons() {
    const n = (SL ? SL.count() : 0) + slAutos().length;
    document.querySelectorAll(".sl-open-load").forEach((b) => {
      const badge = b.querySelector(".sl-count");
      if (badge) { badge.textContent = n ? String(n) : ""; badge.hidden = !n; }
    });
    const tl = document.getElementById("btn-loadgame"), ll = document.getElementById("lc-loadgame");
    if (tl) tl.hidden = false;
    if (ll) ll.hidden = false;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-slopen]");
    if (!b) return;
    try { Snd.play("click"); } catch (err) {}
    slOpen(b.getAttribute("data-slopen"));
  });
  document.addEventListener("keydown", (e) => { const m = document.getElementById("saveload"); if (m && !m.hidden && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); slClose(); } }, true);
  slRefreshButtons();
  endlessRefreshBadge();
  const _slRefreshTitle = refreshTitle;
  refreshTitle = function () { _slRefreshTitle(); slRefreshButtons(); endlessRefreshBadge(); };
})();
