/* OT² 6.5 (u61) — Tavern Time: Story Characters, d20 Branching Encounters, Loyalty & Tavern Morale.
 * Shared across Endless Tavern Run (run.tt in onyx-endless-v1) and Story Campaign Hub (hub.tt in onyx_hub_v1).
 * Emerald & antique gold palette only (0% red). */
(function (root) {
  "use strict";

  const RELIC_POOL = ["sunblade", "hawkeye", "aegis", "haste", "trollblood", "lantern"];
  const RELIC_NAMES = {
    sunblade: "Sunforged Blade",
    hawkeye: "Hawk-Eye Scope",
    aegis: "Aegis Charm",
    haste: "Haste Draught",
    trollblood: "Trollblood Vial",
    lantern: "Wayfarer Lantern"
  };

  const LOYALTY_LABELS = ["Stranger", "Regular", "Trusted", "Sworn Ally"];
  const BUY_ROUND_COST = 20;
  const BUY_ROUND_MORALE = 15;

  const CHARACTERS = [
    {
      id: "bram",
      name: "Bram the Barkeep",
      icon: "🍺",
      role: "Tavernkeeper & Chef",
      bio: "Runs O'Neill's hearth with an iron skillet, a warm pour, and a ledger of every road-weary soldier who crosses the porch.",
      perk2: "+10 starting gold every battle (house tab)",
      perk3: "+3 Max HP to your Hero every battle (Bram's secret stew)",
      quotes: [
        "Keep the coals bright and the bowls full — half a battle is won before anyone draws steel.",
        "If the room gets quiet, buy 'em a round. Nothing rallies a warband like a clinking mug.",
        "Secret to the stew? Browned shallots, bay leaf, and never letting Pip near the spice rack.",
        "You keep bringing these folks home in one piece, and your tab at O'Neill's stays open."
      ]
    },
    {
      id: "wren",
      name: "Wren the Ranger",
      icon: "➴",
      role: "Frontier Scout",
      bio: "Sharp-eyed elven tracker who reads mire mud like a map and spots bandit ambushes two ridges out.",
      perk2: "+1 Sight to your Hero every battle (scout report)",
      perk3: "Joins battle as a 0-supply allied Ranger (no duplicate if already deployed)",
      quotes: [
        "Three bootprints by the ford, toes pointed north. They're hurrying — and heavy-laden.",
        "Never trust a quiet treeline. Always send an arrow or a pair of eyes ahead first.",
        "O'Neill's porch is the only dry floor between here and the ridges. Worth defending.",
        "Say the word and I'll string my yew bow and walk your flank."
      ]
    },
    {
      id: "hilda",
      name: "Hilda the Anvil",
      icon: "⚒",
      role: "Dwarven Smith",
      bio: "Sparks fly whenever she laughs; reforges notched blades over the tavern coals and refuses to let dull iron leave O'Neill's.",
      perk2: "+1 Attack to your Hero every battle (honed edge)",
      perk3: "+1 Damage to all your starting melee troops",
      quotes: [
        "Ha! You call that a shield boss? Hand it over before a goblin dents it with a soup spoon.",
        "Good steel sings when you tap it. Bad steel mutters. I don't let muttering iron out my door.",
        "Bram complains about cinder-ash near the taproom, then begs me to rivet his skillet handle.",
        "Keep swinging true, captain — I'll keep your front line sharp enough to shave thunder."
      ]
    },
    {
      id: "pip",
      name: "Pip the Dice-Shark",
      icon: "🎲",
      role: "Goblin Quartermaster",
      bio: "Fast fingers, lucky bone dice, and a suspiciously well-stocked mule cart parked behind the stable.",
      perk2: "+15g bonus whenever you win a Tavern Time gamble or battle",
      perk3: "Starts your Hero with a random Relic if they hold none",
      quotes: [
        "Loaded dice? Never! Well... balanced with artistic enthusiasm, maybe.",
        "Don't ask where the mule cart came from, boss. Ask how cheap I'm letting you peek inside.",
        "Gold's only heavy when it's sitting still. Roll it, spend it, win twice as much back!",
        "Stick with Pip, captain — I've got a shiny trinket tucked away with your name on it."
      ]
    },
    {
      id: "sera",
      name: "Sera the Apothecary",
      icon: "⚗",
      role: "Hedge Alchemist",
      bio: "Brews emerald tonics in the cellar that taste like crushed pine needles and hit like bottled lightning.",
      perk2: "+1 Move on Turn 1 for your Hero (tonic flask)",
      perk3: "+1 Armor to your Hero every battle (emerald ward)",
      quotes: [
        "Hold your nose and swallow fast. If your eyebrows tingle, the dose is just right.",
        "Swamp moss, crushed quartz, and a drop of cider — cures march-blisters and mild curses.",
        "Bram thinks my cellar shelf is 'mildly alarming.' I prefer 'tactically vigorous.'",
        "Take this flask before you march. You'll outpace their scouts before the horn fades."
      ]
    }
  ];

  function charById(id) {
    return CHARACTERS.find(function (c) { return c.id === id; }) || null;
  }

  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function moraleTier(m) {
    const val = clamp(Math.round(+m || 0), 0, 100);
    if (val >= 80) {
      return {
        id: "roaring", label: "Roaring Hearth", val: val,
        gold: 15, heroAtk: 1, heroHp: 2,
        desc: "+1 Hero Attack, +2 Hero Max HP & +15 starting gold next battle!"
      };
    }
    if (val >= 50) {
      return {
        id: "warm", label: "Warm & Steady", val: val,
        gold: 5, heroAtk: 0, heroHp: 0,
        desc: "Solid tavern spirits: +5 starting gold next battle."
      };
    }
    if (val >= 25) {
      return {
        id: "grumbling", label: "Grumbling Crowd", val: val,
        gold: 0, heroAtk: 0, heroHp: 0,
        desc: "No morale bonus — buy a round or win an encounter to lift spirits."
      };
    }
    return {
      id: "cold", label: "Cold Coals", val: val,
      gold: -10, heroAtk: 0, heroHp: 0,
      desc: "Low spirits (-10 starting gold next battle). Buy a round at the bar to rally the room!"
    };
  }

  function emptyNextBattle() {
    return {
      gold: 0,
      heroHp: 0,
      heroAtk: 0,
      heroArmor: 0,
      heroSight: 0,
      heroT1Mv: 0,
      heroXp: 0,
      extraForager: 0,
      relic: null,
      notes: []
    };
  }

  function pickRandomRelic(rng) {
    const fn = typeof rng === "function" ? rng : Math.random;
    return RELIC_POOL[Math.floor(fn() * RELIC_POOL.length)];
  }

  // ---- 18+ Branching D&D / Death Road to Canada / Oregon Trail Tavern Encounters ----
  const ENCOUNTERS = [
    {
      id: "broken_wagon",
      title: "The Broken Supply Wagon",
      speaker: "hilda",
      tag: "Road Crisis",
      text: "Your provision cart limps up to O'Neill's porch with a snapped oak axle and mud up to the hubs. Rain is rolling in off the mire, and your warband needs those crates dry before dawn.",
      choices: [
        {
          id: "forge_fix",
          label: "Brace the axle with Hilda's iron straps",
          desc: "Work the bellows alongside Hilda to forge a field-ready iron splint.",
          check: { stat: "Forge", dc: 12, classes: ["artificer", "warrior"], charId: "hilda" },
          onCrit: { text: "Sparks dance across the porch! Hilda grins as the new iron-shod axle rolls smoother than the day it was built — and you find a spare coin-box wedged beneath the floorboards.", gold: 25, morale: 10, loyalty: { hilda: 2 }, nextBattle: { gold: 15, note: "Reinforced supply wagon (+15g)" } },
          onSuccess: { text: "Hammer blows ring through the rain. The axle holds tight, saving every sack of oats and earning a hearty clap on the shoulder from Hilda.", morale: 8, loyalty: { hilda: 1 }, nextBattle: { gold: 10, note: "Repaired wagon (+10g)" } },
          onFail: { text: "The iron strap buckles twice before finally holding. Your boots are soaked and the crew grumbles, though the cart makes it under the eaves.", morale: -6, nextBattle: { gold: -5, note: "Soggy rations (-5g)" } }
        },
        {
          id: "pip_salvage",
          label: "Let Pip strip the cart & barter the parts",
          desc: "Pip swears he knows a mule-driver who pays double for seasoned oak.",
          check: { stat: "Cunning", dc: 11, classes: ["rogue", "bard"], charId: "pip" },
          onCrit: { text: "Pip trades the splintered frame for two stout pack-mules and a fat leather purse before the ink dries!", gold: 30, morale: 8, loyalty: { pip: 2 } },
          onSuccess: { text: "Pip haggles like a man possessed and comes back jingling with silver and a dry tarp over your crates.", gold: 15, morale: 4, loyalty: { pip: 1 } },
          onFail: { text: "Pip's 'cousin' talks him down to coppers. You salvage the essentials, but the warband mocks his bargaining all night.", gold: 5, morale: -5 }
        },
        {
          id: "hire_carter",
          label: "Pay the local wheelwright (15g)",
          desc: "Spend coin for a guaranteed oak replacement and dry bunks for the crew.",
          costGold: 15,
          onPick: { text: "The wheelwright swaps the axle in an hour flat while your troops warm their boots by Bram's hearth.", morale: 10, loyalty: { bram: 1 }, nextBattle: { gold: 10, note: "Fresh wagon wheels (+10g)" } }
        }
      ]
    },
    {
      id: "arm_wrestle",
      title: "The Barstool Arm-Wrestling Champ",
      speaker: "bram",
      tag: "Tavern Brawl",
      text: "A grinning Orc regular slams a slab of scarred forearm onto the oak bar, challenging your Hero for a pot of coins while the whole taproom chants and bangs mugs.",
      choices: [
        {
          id: "grip_down",
          label: "Lock hands & test your strength",
          desc: "Step up to the bar and pin the champ in front of the cheering crowd.",
          check: { stat: "Brawn", dc: 13, classes: ["warrior", "paladin", "artificer"], charId: "bram" },
          onCrit: { text: "With a roar that shakes the rafters, you slam his knuckles flat onto the oak! The Orc laughs so hard he buys the whole room a round.", gold: 30, morale: 15, loyalty: { bram: 2 }, nextBattle: { heroAtk: 1, note: "Barstool Champ (+1 Hero Atk)" } },
          onSuccess: { text: "Sweat beads, the table groans, and you edge his wrist down to thunderous applause. Bram slides the pot across the bar.", gold: 20, morale: 10, loyalty: { bram: 1 } },
          onFail: { text: "The Orc pins your hand with a theatrical wink and collects the table stakes. Your shoulder aches, though everyone buys you a consolation cider.", gold: -10, morale: -4 }
        },
        {
          id: "feint_distract",
          label: "Swap to a drinking-song duel instead",
          desc: "Turn the brawl into a tavern ballad competition to win the room.",
          check: { stat: "Charm", dc: 11, classes: ["bard", "rogue", "healer"], charId: "bram" },
          onCrit: { text: "Even the Orc wipes a tear on the third chorus! Coins rain into your cap and the hearth roars until midnight.", gold: 20, morale: 15, loyalty: { bram: 1 } },
          onSuccess: { text: "Your verse gets the whole room stomping in time. Nobody remembers who was arm-wrestling, and spirits soar.", morale: 10, loyalty: { bram: 1 } },
          onFail: { text: "You forget the second stanza and the Orc boos playfully, though at least nobody broke a stool.", morale: -3 }
        }
      ]
    },
    {
      id: "bone_dice",
      title: "Pip's Loaded Bone Dice",
      speaker: "pip",
      tag: "Dice & Wagers",
      gamble: true,
      text: "Pip clacks two ivory dice in his palm at the corner booth. 'Twenty gold on the table, captain — high roll takes the house pot, or tell me straight if you think I'm palming a third die.'",
      choices: [
        {
          id: "roll_high",
          label: "Match the wager & roll the bones (15g)",
          desc: "Test your fortune on the felt for a fat purse and a lucky streak.",
          costGold: 15,
          check: { stat: "Luck", dc: 12, classes: ["rogue", "bard"], charId: "pip" },
          onCrit: { text: "Double sixes rattle off the mug-rim! Pip's jaw drops as he scoops a gleaming mound of gold and a shiny trinket toward your elbow.", gold: 45, morale: 12, loyalty: { pip: 2 }, nextBattle: { relic: "random", note: "Pip's jackpot Relic" } },
          onSuccess: { text: "A clean eleven beats Pip's nine! He tips his cap with genuine admiration and pays out in heavy coin.", gold: 35, morale: 8, loyalty: { pip: 1 } },
          onFail: { text: "Snake eyes stare up from the wood. Pip sweeps the pot with a sheepish grin, leaving you two coppers for soup.", morale: -6 }
        },
        {
          id: "spot_palming",
          label: "Watch his wrists & call out his sleight of hand",
          desc: "Catch the extra die before it hits the table.",
          check: { stat: "Perception", dc: 13, classes: ["ranger", "rogue", "mage"], charId: "wren" },
          onCrit: { text: "You tap his sleeve and a third die clatters out! Pip bursts out laughing, forks over a hush-purse, and pledges to play straight for your warband.", gold: 25, morale: 10, loyalty: { pip: 2, wren: 1 } },
          onSuccess: { text: "You catch the flick of his thumb just in time. Pip respects a sharp eye and splits his side-stash with you.", gold: 15, morale: 5, loyalty: { pip: 1 } },
          onFail: { text: "His fingers are too quick — he pockets a laugh and a few of your coppers while the booth chuckles.", gold: -5, morale: -4 }
        },
        {
          id: "pass_dice",
          label: "Keep your coin purse shut",
          desc: "Watch a hand, learn a trick, and save your gold for the road.",
          onPick: { text: "You nurse a mug and watch Pip fleece a merchant instead. No gold won, none lost — and a quiet evening.", morale: 2 }
        }
      ]
    },
    {
      id: "cellar_spores",
      title: "Cellar Spores in the Ale Kegs",
      speaker: "sera",
      tag: "Cellar Trouble",
      text: "Sera climbs up from the cellar steps holding a glowing emerald mushroom. 'Mire-spores got into two of Bram's stout kegs. Give me ten minutes and I can turn it into a battle tonic — or we roll it into the ditch.'",
      choices: [
        {
          id: "brew_tonic",
          label: "Help Sera distill the spores into battle tonics",
          desc: "Steady hands over the alembic could yield potent emerald flasks.",
          check: { stat: "Arcana", dc: 12, classes: ["mage", "healer", "artificer"], charId: "sera" },
          onCrit: { text: "The alembic hums with bright emerald light! Sera bottles a masterwork batch that toughens your Hero's skin and sharpens every stride.", morale: 12, loyalty: { sera: 2 }, nextBattle: { heroHp: 3, heroArmor: 1, note: "Sera's emerald brew (+3 HP, +1 Armor)" } },
          onSuccess: { text: "Pine-scented vapor curls from the spout. Sera corks three crisp tonics for tomorrow's march.", morale: 6, loyalty: { sera: 1 }, nextBattle: { heroHp: 2, heroT1Mv: 1, note: "Sera's tonic (+2 HP, +1 T1 Move)" } },
          onFail: { text: "The cork pops like a musket and coats both your tunics in glowing moss. Everyone coughs, laughs, and scrubs the floor.", morale: -6 }
        },
        {
          id: "torch_keg",
          label: "Roll the bad kegs out & scrub the cellar",
          desc: "Play it safe — save the rest of Bram's larder at a small morale dip.",
          onPick: { text: "You haul the glowing barrels into the rain and lime-wash the cellar stones. Bram thanks you with fresh bread and a tidy coin.", gold: 10, morale: 4, loyalty: { bram: 1 } }
        },
        {
          id: "swamp_reserve",
          label: "Label it 'Swamp Reserve' & sell to passing peddlers",
          desc: "Bold, questionable, and possibly very profitable.",
          check: { stat: "Charm", dc: 13, classes: ["bard", "rogue"], charId: "pip" },
          onCrit: { text: "A caravan master calls it 'an earthy vintage of rare vigor' and buys both barrels on the spot!", gold: 35, morale: 8, loyalty: { pip: 1 } },
          onSuccess: { text: "You offload the kegs for fair silver before anyone notices the faint green shimmer.", gold: 20, morale: 2 },
          onFail: { text: "The peddler takes one sip, turns olive-green, and demands a refund plus damages. Bram groans behind the bar.", gold: -10, morale: -8 }
        }
      ]
    },
    {
      id: "mystery_crate",
      title: "A Cloaked Stranger's Mystery Crate",
      speaker: "pip",
      tag: "Mystery Crate",
      gamble: true,
      text: "A rain-drenched courier drops a padlocked ironwood crate onto the hearthrug. 'Twenty-five gold, no peeking. Could be a knight's relic, could be turnips — my ferry leaves in five minutes.'",
      choices: [
        {
          id: "buy_blind",
          label: "Buy the crate sight-unseen (25g)",
          desc: "Roll the dice on what's rattling inside the ironwood box.",
          costGold: 25,
          check: { stat: "Luck", dc: 11, classes: ["rogue", "artificer"], charId: "pip" },
          onCrit: { text: "You pry the lid and golden light spills across the floorboards — a genuine Relic nestled in velvet, plus a pouch of imperial crowns!", gold: 20, morale: 14, loyalty: { pip: 1 }, nextBattle: { relic: "random", note: "Mystery Crate Relic" } },
          onSuccess: { text: "Inside sits a finely oiled Relic wrapped in waxed canvas! The taproom erupts in whistles.", morale: 10, nextBattle: { relic: "random", note: "Mystery Crate Relic" } },
          onFail: { text: "Out bolts a furious raccoon that steals three biscuits and dives out the window! At least you find 10g in loose coins under the straw.", gold: 10, morale: -5 }
        },
        {
          id: "shake_inspect",
          label: "Heft the crate & listen to the rattle first",
          desc: "Use keen senses to haggle the price down or spot a scam.",
          check: { stat: "Perception", dc: 13, classes: ["ranger", "artificer", "mage"], charId: "wren" },
          onCrit: { text: "You hear the unmistakable chime of enchanted metal — and bluff the courier into letting it go for free to avoid the town watch!", morale: 12, loyalty: { wren: 1 }, nextBattle: { relic: "random", note: "Inspected Crate Relic" } },
          onSuccess: { text: "You spot a false bottom full of silver coins and talk the courier into splitting the haul.", gold: 20, morale: 6, loyalty: { wren: 1 } },
          onFail: { text: "The courier snaps the crate back under his cloak and vanishes into the fog. No harm done.", morale: -2 }
        },
        {
          id: "decline_crate",
          label: "Wave the stranger back into the rain",
          desc: "No blind bargains tonight.",
          onPick: { text: "Bram nods approvingly as the door shuts. 'Last mystery box I bought had six angry ferrets in it.'", morale: 3, loyalty: { bram: 1 } }
        }
      ]
    },
    {
      id: "midnight_scout",
      title: "Wren's Midnight Scout Report",
      speaker: "wren",
      tag: "Road Crisis",
      text: "Wren slips through the side shutter with pine needles in her cloak. 'Enemy outriders are camping two hills east. Come scout the ridge with me before sunrise and we'll steal their march.'",
      choices: [
        {
          id: "scout_ridge",
          label: "Creep the ridge with Wren before dawn",
          desc: "Map their pickets for Hero XP and a blazing Turn-1 opening.",
          check: { stat: "Track", dc: 12, classes: ["ranger", "rogue", "summoner"], charId: "wren" },
          onCrit: { text: "You slip past every sentry, mark their supply dump, and lift their scout-captain's signal horn! Your warband marches with total clarity.", heroXp: 50, morale: 12, loyalty: { wren: 2 }, nextBattle: { heroT1Mv: 1, heroSight: 1, note: "Midnight Scout (+1 T1 Move, +1 Sight)" } },
          onSuccess: { text: "Cold air, quiet boots, and a clean sketch of their approach. Wren grins as you slip back before breakfast.", heroXp: 30, morale: 6, loyalty: { wren: 1 }, nextBattle: { heroT1Mv: 1, note: "Scout trail (+1 Hero T1 Move)" } },
          onFail: { text: "A loose scree stone sends you scrambling back through the brambles. You're scratched and sleepy, though nobody followed you home.", morale: -6 }
        },
        {
          id: "rest_hearth",
          label: "Tell Wren to warm up by the hearth instead",
          desc: "Skip the night march and let everyone get a full night's sleep.",
          onPick: { text: "Wren hesitates, then accepts a steaming mug from Bram. Rested eyes and warm boots lift the whole room.", morale: 10, loyalty: { wren: 1, bram: 1 } }
        }
      ]
    },
    {
      id: "traveling_bard",
      title: "The Traveling Bard's Tavern Song",
      speaker: "bram",
      tag: "Hearth Tale",
      text: "A velvet-cloaked minstrel hops onto a cider barrel and strums a lively jig, offering to compose a ballad about your warband — for a spot by the fire and a little crowd participation.",
      choices: [
        {
          id: "sing_along",
          label: "Lead the chorus with your warband",
          desc: "Belt out the refrain and turn O'Neill's into a roaring hall.",
          onPick: { text: "Mugs clink, boots stomp, and even Hilda hums the bass line. By last call, the whole tavern feels unstoppable.", morale: 15, loyalty: { bram: 1 } }
        },
        {
          id: "duel_wits",
          label: "Challenge the bard to a duel of verses",
          desc: "Match rhymes on a Charm check to win the hat collection.",
          check: { stat: "Charm", dc: 12, classes: ["bard", "mage", "healer"], charId: "bram" },
          onCrit: { text: "Your final stanza brings the house down! The minstrel bows low, splits the silver hat, and spreads word of your legend.", gold: 25, heroXp: 30, morale: 15, loyalty: { bram: 1 } },
          onSuccess: { text: "Quick rhymes and quick laughs — the patrons toss silver into the bowl and toast your Hero.", gold: 18, morale: 10 },
          onFail: { text: "The bard rhymes 'captain' with 'napping' and steals the biggest laugh, though the crowd still tips generously.", gold: 5, morale: 3 }
        }
      ]
    },
    {
      id: "sun_steel",
      title: "Hilda's Experimental Sun-Steel",
      speaker: "hilda",
      tag: "Forge Craft",
      text: "Hilda pulls a glowing gold-veined ingot from the tavern coals. 'Found a nugget of sun-ore in the quarry. Help me quench it right and your Hero's weapon will sing tomorrow.'",
      choices: [
        {
          id: "quench_blade",
          label: "Hold the tongs & quench the sun-steel",
          desc: "Risk singed eyebrows for a fierce next-battle weapon edge.",
          check: { stat: "Forge", dc: 13, classes: ["artificer", "warrior", "mage"], charId: "hilda" },
          onCrit: { text: "Steam hisses in a golden plume — the blade emerges gleaming like dawn! Hilda wipes a proud tear with a soot-stained thumb.", morale: 12, loyalty: { hilda: 2 }, nextBattle: { heroAtk: 2, note: "Masterwork Sun-Steel (+2 Hero Atk)" } },
          onSuccess: { text: "A clean quench! Gold veins shimmer along the edge, ready to bite through enemy plate.", morale: 6, loyalty: { hilda: 1 }, nextBattle: { heroAtk: 1, note: "Sun-Steel Edge (+1 Hero Atk)" } },
          onFail: { text: "The oil flares up and singes your eyebrows! Hilda douses it with ale and grumbles, though she still hammers out a decent polish.", morale: -5 }
        },
        {
          id: "sell_ingot",
          label: "Cast it into trade-medallions for warband coin",
          desc: "Turn the rare ore into guaranteed gold for the Hearth and Smithy.",
          onPick: { text: "Hilda stamps crisp emerald-and-gold tokens that fetch a handsome price from passing traders.", gold: 22, morale: 4, loyalty: { hilda: 1 } }
        }
      ]
    },
    {
      id: "tax_collector",
      title: "The Tax Collector's Visit",
      speaker: "bram",
      tag: "Tavern Brawl",
      text: "A puffed-up road bailiff taps the tavern ledger with a silver cane, demanding a 'hearth-and-banner levy' of twenty gold before your troops can march through the tollgate.",
      choices: [
        {
          id: "bluff_bailiff",
          label: "Bluff him with a 'Royal Charter' inspection",
          desc: "Talk circles around his paperwork until he retreats.",
          check: { stat: "Charm", dc: 13, classes: ["bard", "rogue", "mage"], charId: "pip" },
          onCrit: { text: "You cite three imaginary statutes so smoothly the bailiff apologizes and refunds your last toll in gleaming coin!", gold: 25, morale: 14, loyalty: { bram: 1, pip: 1 } },
          onSuccess: { text: "He squints at your wax seal, mutters about 'jurisdiction,' and hurries back down the road empty-handed.", morale: 10, loyalty: { bram: 1 } },
          onFail: { text: "He sees right through the scribble and slaps a fine on the bar anyway before marching out.", gold: -15, morale: -6 }
        },
        {
          id: "pay_levy",
          label: "Pay the toll cleanly (15g) for a road-pass",
          desc: "Avoid drama and secure official passage along the king's road.",
          costGold: 15,
          onPick: { text: "The bailiff stamps your pass with a flourish. No delays at the crossroads tomorrow — your Hero starts sharp and moving fast.", morale: 4, nextBattle: { heroT1Mv: 1, note: "Tollgate road-pass (+1 Hero T1 Move)" } }
        },
        {
          id: "bram_escort",
          label: "Let Bram & Hilda 'politely' show him the door",
          desc: "Brawn over bureaucracy.",
          check: { stat: "Brawn", dc: 12, classes: ["warrior", "artificer"], charId: "hilda" },
          onCrit: { text: "Hilda taps her hammer on the bar, Bram wipes his skillet, and the bailiff breaks a sprint record heading down the lane! The room erupts.", morale: 15, loyalty: { bram: 1, hilda: 1 } },
          onSuccess: { text: "One long look at Hilda's biceps convinces the bailiff to waive the levy 'out of civic generosity.'", morale: 10, loyalty: { hilda: 1 } },
          onFail: { text: "He retreats muttering threats and impounds a crate of turnips outside. Mildly annoying, very funny.", morale: -4, nextBattle: { gold: -5, note: "Impounded turnips (-5g)" } }
        }
      ]
    },
    {
      id: "dire_pup",
      title: "Stray Dire-Pup at the Back Door",
      speaker: "wren",
      tag: "Hearth Tale",
      text: "A shaggy grey wolf-pup with oversized paws scratches at O'Neill's kitchen door, shivering in the drizzle and eyeing Bram's roast rack with tragic amber eyes.",
      choices: [
        {
          id: "feed_pup",
          label: "Toss it a warm stew bone (10g)",
          desc: "Win a loyal tavern mascot and keen night-watch eyes.",
          costGold: 10,
          onPick: { text: "The pup wolfs down the marrow, curls up beside Wren's boots, and barks at every shadow outside. Spirits soar!", morale: 15, loyalty: { wren: 2, bram: 1 }, nextBattle: { heroSight: 1, note: "Dire-Pup lookout (+1 Hero Sight)" } }
        },
        {
          id: "train_pup",
          label: "Whistle it to heel & teach it trail signals",
          desc: "Use frontier instincts to turn the stray into a camp scout.",
          check: { stat: "Track", dc: 11, classes: ["ranger", "summoner", "healer"], charId: "wren" },
          onCrit: { text: "The pup takes to your whistle immediately, trotting out to flush a hidden cache of coins from the hedgerow!", gold: 20, morale: 14, loyalty: { wren: 2 }, nextBattle: { heroSight: 1, note: "Trained Dire-Pup (+1 Hero Sight)" } },
          onSuccess: { text: "Within an hour it sits, stays, and points toward the treeline. Wren smiles — best company on the road.", morale: 10, loyalty: { wren: 1 }, nextBattle: { heroSight: 1, note: "Dire-Pup scout (+1 Hero Sight)" } },
          onFail: { text: "It steals your left glove, sprints two laps around the tables, and vanishes into the bushes. Everyone laughs anyway.", morale: 3 }
        }
      ]
    },
    {
      id: "emerald_vial",
      title: "Sera's Unlabeled Emerald Vial",
      speaker: "sera",
      tag: "Cellar Trouble",
      text: "Sera holds a swirling green phial up to the lantern. 'My label peeled off in the damp. Either it's my finest Fortitude Elixir... or the hiccup-tonic I made for a bet. Care to volunteer?'",
      choices: [
        {
          id: "drink_vial",
          label: "Uncork it & down the whole phial",
          desc: "Fortitude check for permanent battle vigor — or comic emerald hiccups.",
          check: { stat: "Fortitude", dc: 12, classes: ["warrior", "healer", "summoner"], charId: "sera" },
          onCrit: { text: "Warmth surges from crown to boot! Sera whoops — it was her prized Master Elixir, fortifying your Hero with steel-like vigor.", heroXp: 35, morale: 12, loyalty: { sera: 2 }, nextBattle: { heroHp: 4, heroArmor: 1, note: "Master Fortitude Elixir (+4 HP, +1 Armor)" } },
          onSuccess: { text: "Tastes like pine bark and thunder, and leaves your Hero feeling ten feet tall!", morale: 8, loyalty: { sera: 1 }, nextBattle: { heroHp: 3, note: "Emerald Elixir (+3 Hero HP)" } },
          onFail: { text: "You hiccup bright green bubbles for an hour straight. Pip charges spectators two coppers a peek, which somehow lifts the mood.", morale: -4 }
        },
        {
          id: "test_drop",
          label: "Test a single drop on an iron nail first",
          desc: "Play it smart with Sera's notes and brew a safe travel dose.",
          check: { stat: "Arcana", dc: 11, classes: ["mage", "artificer", "healer"], charId: "sera" },
          onCrit: { text: "The nail gleams spotless! You identify it as pure Quicksilver Tonic and split it into travel flasks for the march.", morale: 10, loyalty: { sera: 2 }, nextBattle: { heroT1Mv: 1, heroArmor: 1, note: "Identified Tonic (+1 T1 Move, +1 Armor)" } },
          onSuccess: { text: "Careful testing confirms it's safe in half-doses. Sera jots the recipe down and hands you a flask.", morale: 6, loyalty: { sera: 1 }, nextBattle: { heroT1Mv: 1, note: "Half-dose tonic (+1 Hero T1 Move)" } },
          onFail: { text: "The drop fizzes into harmless mint smoke. Better safe than bubbling!", morale: 2 }
        }
      ]
    },
    {
      id: "map_feud",
      title: "Two Regulars Feuding Over a Map",
      speaker: "wren",
      tag: "Tavern Drama",
      text: "Wren and Pip are nose-to-nose over a tattered parchment pinned to the table. Wren insists the high ridge trail is safest; Pip swears the sunken road hides an unguarded toll-chest.",
      choices: [
        {
          id: "broker_truce",
          label: "Combine both routes into a flanking plan",
          desc: "Use leadership to win both regulars' respect at once.",
          check: { stat: "Charm", dc: 13, classes: ["bard", "healer", "warrior"], charId: "wren" },
          onCrit: { text: "Both pause, squint at your chalk line, and grin! Wren scouts the ridge while Pip grabs the road stash — everyone wins.", gold: 20, morale: 14, loyalty: { wren: 1, pip: 1 }, nextBattle: { heroSight: 1, note: "Joint scout route (+1 Hero Sight)" } },
          onSuccess: { text: "They grudgingly shake hands over a mug and mark both shortcuts on your battle map.", morale: 10, loyalty: { wren: 1, pip: 1 } },
          onFail: { text: "Both glare at your chalk smudge and grumble into their mugs, though at least nobody flipped the table.", morale: -4 }
        },
        {
          id: "side_wren",
          label: "Back Wren's high ridge trail",
          desc: "Favor scouting and clean positioning over risky loot.",
          onPick: { text: "Wren nods sharply and marks every ambush point along the ridge. Pip mutters, then shrugs.", morale: 6, loyalty: { wren: 2 }, nextBattle: { heroSight: 1, heroT1Mv: 1, note: "High Ridge route (+1 Sight, +1 T1 Move)" } }
        },
        {
          id: "side_pip",
          label: "Back Pip's sunken toll-road shortcut",
          desc: "Favor extra coin and bold opportunism.",
          onPick: { text: "Pip whoops and sketches the exact bush where the old toll-box sits. Extra coin for the war chest!", gold: 20, morale: 6, loyalty: { pip: 2 } }
        }
      ]
    },
    {
      id: "leaky_roof",
      title: "The Leaky Roof Storm",
      speaker: "hilda",
      tag: "Road Crisis",
      text: "Thunder cracks overhead and a cold waterfall starts dripping right onto the taproom hearth! If the fire dies out, the whole warband will shiver through the night.",
      choices: [
        {
          id: "rally_patch",
          label: "Rally the regulars onto the rafters to patch it",
          desc: "Classic trail crisis — climb up with canvas, nails, and grit.",
          check: { stat: "Brawn", dc: 12, classes: ["warrior", "ranger", "artificer"], charId: "hilda" },
          onCrit: { text: "In ten wild minutes of thunder and laughter, you nail down double tar-shingles! Bram pours hot cider for everyone and spirits hit the roof.", morale: 16, loyalty: { hilda: 1, bram: 1 }, nextBattle: { heroHp: 2, note: "Storm-tested grit (+2 Hero HP)" } },
          onSuccess: { text: "Drenched but triumphant, you seal the leak before the coals hiss out. Warm fire, proud crew.", morale: 10, loyalty: { hilda: 1 } },
          onFail: { text: "A shingle slides off and splashes into a rain barrel, soaking half the squad. The fire survives, barely.", morale: -8 }
        },
        {
          id: "buy_timber",
          label: "Send for cedar shingles from the mill (15g)",
          desc: "Spend coin for a quick, dry roof repair.",
          costGold: 15,
          onPick: { text: "Fresh cedar seals the rafters tight while the smell of pine fills the warm taproom.", morale: 12, loyalty: { bram: 1 } }
        }
      ]
    },
    {
      id: "peddler_relic",
      title: "A Peddler's Half-Price Relic",
      speaker: "pip",
      tag: "Mystery Crate",
      gamble: true,
      text: "A dusty peddler unwraps an engraved brass charm on the bar. 'Thirty gold — half what the guild asks! Genuine old-kingdom craft,' he promises, glancing nervously at the door.",
      choices: [
        {
          id: "inspect_buy",
          label: "Inspect the runes & haggle (20g)",
          desc: "Check for true enchantment before handing over your coin.",
          costGold: 20,
          check: { stat: "Arcana", dc: 12, classes: ["mage", "artificer", "healer"], charId: "sera" },
          onCrit: { text: "The runes flare genuine gold under your thumb! You snag a priceless Relic for a song and even spot a hidden gem in the clasp.", gold: 15, morale: 12, loyalty: { sera: 1 }, nextBattle: { relic: "random", note: "Verified Peddler Relic" } },
          onSuccess: { text: "Real old-kingdom silverwork! The peddler accepts twenty gold and you tuck a genuine Relic into your pack.", morale: 8, nextBattle: { relic: "random", note: "Peddler's Relic" } },
          onFail: { text: "Halfway through dinner the gold paint flakes off onto your thumb — it's painted tin! Pip nearly falls off his stool laughing.", morale: -6 }
        },
        {
          id: "pip_appraise",
          label: "Ask Pip to appraise it & counter-bluff",
          desc: "No gold upfront — see if Pip can expose a con or swing a swap.",
          check: { stat: "Cunning", dc: 12, classes: ["rogue", "bard"], charId: "pip" },
          onCrit: { text: "Pip spots the peddler's guild mark, bluffs him into a 'finder's fee,' and sends him packing with a laugh!", gold: 25, morale: 10, loyalty: { pip: 2 } },
          onSuccess: { text: "Pip calls out the tin clasp on sight and trades the peddler out of 12g worth of genuine road supplies.", gold: 12, morale: 6, loyalty: { pip: 1 } },
          onFail: { text: "The peddler packs his velvet cloth and slips out into the dusk. At least your purse stayed intact.", morale: 0 }
        }
      ]
    },
    {
      id: "chili_cookoff",
      title: "Bram's Chili Cook-Off",
      speaker: "bram",
      tag: "Hearth Tale",
      text: "Bram lifts the lid off a cast-iron cauldron bubbling with fiery emerald dragon-peppers and smoked brisket. 'Need a brave taster before I ladle this out to the warband. Who's got the stomach?'",
      choices: [
        {
          id: "taste_dragon",
          label: "Take a full ladle of the Dragon-Pepper pot",
          desc: "Fortitude check — survive the heat for roaring morale & Hero HP!",
          check: { stat: "Fortitude", dc: 12, classes: ["warrior", "healer", "artificer"], charId: "bram" },
          onCrit: { text: "You don't even blink — you ask for seconds! The taproom goes wild, and Bram ladles out the legendary batch to fortify your Hero.", morale: 18, loyalty: { bram: 2 }, nextBattle: { heroHp: 4, note: "Dragon-Pepper Chili (+4 Hero HP)" } },
          onSuccess: { text: "Your eyes water, your ears steam, and you give Bram a thumbs-up! Best chili in the realm.", morale: 12, loyalty: { bram: 1 }, nextBattle: { heroHp: 2, note: "Bram's Chili (+2 Hero HP)" } },
          onFail: { text: "You gasp for milk and fan your tongue with a trencher! The room laughs so hard nobody minds the mild batch instead.", morale: 2 }
        },
        {
          id: "help_season",
          label: "Add Sera's cooling herbs to balance the pot",
          desc: "Safe culinary teamwork for steady morale and loyalty.",
          onPick: { text: "A pinch of crushed fennel and cider mellows the heat into pure hearth-gold. Every bowl comes back scraped clean.", morale: 10, loyalty: { bram: 1, sera: 1 }, nextBattle: { heroHp: 2, note: "Balanced Hearth Chili (+2 Hero HP)" } }
        }
      ]
    },
    {
      id: "night_merc",
      title: "Late-Night Mercenary Looking for Work",
      speaker: "wren",
      tag: "Road Crisis",
      text: "A mud-spattered camp forager leans against the bar, sharpening a billhook. 'My last caravan folded at the ford. Feed me tonight and I'll haul timber and gold for your warband tomorrow.'",
      choices: [
        {
          id: "haggle_hire",
          label: "Haggle a fair contract over ale",
          desc: "Talk terms to bring an extra Forager into your next battle for free!",
          check: { stat: "Charm", dc: 12, classes: ["bard", "rogue", "warrior"], charId: "wren" },
          onCrit: { text: "Impressed by your reputation, the veteran signs on for a warm bowl and brings his own spare mule!", gold: 10, morale: 10, loyalty: { wren: 1 }, nextBattle: { extraForager: 1, note: "Hired Veteran Forager (+1 Forager)" } },
          onSuccess: { text: "Handshake sealed! You'll start your next battle with an extra Forager ready to work the mines.", morale: 6, nextBattle: { extraForager: 1, note: "Hired Forager (+1 Forager)" } },
          onFail: { text: "He holds out for double wages and wanders off to the next inn, though he leaves a tip about the road ahead.", morale: -2 }
        },
        {
          id: "pay_retainer",
          label: "Pay his 15g retainer upfront",
          desc: "Guaranteed extra Forager at the start of your next battle.",
          costGold: 15,
          onPick: { text: "He pockets the silver, polishes off a plate of stew, and reports for dawn duty with a grin.", morale: 6, nextBattle: { extraForager: 1, note: "Retained Forager (+1 Forager)" } }
        }
      ]
    },
    {
      id: "haunted_chandelier",
      title: "The Haunted Chandelier",
      speaker: "sera",
      tag: "Cellar Trouble",
      text: "Every iron lantern in the rafters flickers bright emerald-gold at once, and a faint ghostly chuckle echoes from the loft — an old tavern regular who never quite finished his last game of dice.",
      choices: [
        {
          id: "toast_fallen",
          label: "Raise a mug & toast the old regular",
          desc: "Honor the tavern's history for warm spirits and Hero XP.",
          onPick: { text: "The lanterns steady into a warm golden glow and a vintage coin drops gently onto the bar. The room feels blessed.", gold: 10, heroXp: 25, morale: 12, loyalty: { bram: 1, sera: 1 } }
        },
        {
          id: "banish_ward",
          label: "Channel an arcane ward with Sera to harness the spark",
          desc: "Arcana check to bottle the chandelier's ghostly ward.",
          check: { stat: "Arcana", dc: 13, classes: ["mage", "healer", "summoner"], charId: "sera" },
          onCrit: { text: "The spirit tips an invisible hat and pours pure golden vigor into your Hero's crest before drifting peacefully away!", heroXp: 45, morale: 12, loyalty: { sera: 2 }, nextBattle: { heroArmor: 1, heroAtk: 1, note: "Chandelier Blessing (+1 Atk, +1 Armor)" } },
          onSuccess: { text: "Sera snaps a glass ward shut just in time, trapping a neat shimmer of protective magic for your Hero.", heroXp: 25, morale: 6, loyalty: { sera: 1 }, nextBattle: { heroArmor: 1, note: "Lantern Ward (+1 Hero Armor)" } },
          onFail: { text: "The chandelier swings wildly and blows out half the candles. Nobody's hurt, just a little spooked in the dark.", morale: -7 }
        }
      ]
    },
    {
      id: "pie_contest",
      title: "The Double-or-Nothing Pie-Eating Contest",
      speaker: "bram",
      tag: "Dice & Wagers",
      gamble: true,
      text: "Bram lines up six towering honey-apple pies across the long table while Pip collects side-bets from every booth. 'Ten gold entry, winner takes the purse and bragging rights across the county!'",
      choices: [
        {
          id: "enter_contest",
          label: "Tuck in a napkin & enter the contest (10g)",
          desc: "Fortitude check for a fat purse and roaring tavern morale.",
          costGold: 10,
          check: { stat: "Fortitude", dc: 11, classes: ["warrior", "healer", "bard"], charId: "bram" },
          onCrit: { text: "You demolish three pies before the runner-up finishes his crust! The crowd hoists your chair while Pip pays out the whole table.", gold: 40, morale: 18, loyalty: { bram: 2, pip: 1 }, nextBattle: { heroHp: 2, note: "Pie Champ (+2 Hero HP)" } },
          onSuccess: { text: "A photo finish on the final crumb — you edge out Hilda by half a forkful and claim the glittering purse!", gold: 28, morale: 12, loyalty: { bram: 1 } },
          onFail: { text: "Hilda's dwarven appetite proves unstoppable. You're too stuffed to move, though the laughter keeps spirits warm.", morale: 2 }
        },
        {
          id: "back_hilda",
          label: "Put 10g on Hilda to sweep the table",
          desc: "Smart wager — never bet against a hungry dwarven smith.",
          costGold: 10,
          onPick: { text: "Hilda clears four pies without pausing for breath and splits her winner's mug with you! Easy gold.", gold: 22, morale: 10, loyalty: { hilda: 2 } }
        }
      ]
    }
  ];

  function encounterById(id) {
    return ENCOUNTERS.find(function (e) { return e.id === id; }) || null;
  }

  function defaultState() {
    return {
      morale: 60,
      loyalty: { bram: 0, wren: 0, hilda: 0, pip: 0, sera: 0 },
      seenIds: [],
      activeEventId: null,
      lastOutcome: null,
      eventResolved: false,
      nextBattle: emptyNextBattle(),
      chatIdx: { bram: 0, wren: 0, hilda: 0, pip: 0, sera: 0 },
      activeChat: null
    };
  }

  function drawEvent(tt, rng) {
    const fn = typeof rng === "function" ? rng : Math.random;
    if (!Array.isArray(tt.seenIds)) tt.seenIds = [];
    let pool = ENCOUNTERS.filter(function (e) { return tt.seenIds.indexOf(e.id) === -1; });
    if (!pool.length) {
      // All 18+ seen — reset cycle while avoiding the immediate last seen id
      const lastId = tt.seenIds[tt.seenIds.length - 1] || null;
      tt.seenIds = lastId ? [lastId] : [];
      pool = ENCOUNTERS.filter(function (e) { return e.id !== lastId; });
    }
    const picked = pool[Math.floor(fn() * pool.length)] || ENCOUNTERS[0];
    tt.activeEventId = picked.id;
    tt.eventResolved = false;
    tt.lastOutcome = null;
    if (tt.seenIds.indexOf(picked.id) === -1) tt.seenIds.push(picked.id);
    return picked;
  }

  function ensureState(raw, rng) {
    const tt = (raw && typeof raw === "object") ? raw : defaultState();
    if (typeof tt.morale !== "number" || isNaN(tt.morale)) tt.morale = 60;
    tt.morale = clamp(Math.round(tt.morale), 0, 100);
    if (!tt.loyalty || typeof tt.loyalty !== "object") tt.loyalty = {};
    CHARACTERS.forEach(function (c) {
      tt.loyalty[c.id] = clamp(Math.floor(+tt.loyalty[c.id] || 0), 0, 3);
    });
    if (!Array.isArray(tt.seenIds)) tt.seenIds = [];
    if (!tt.nextBattle || typeof tt.nextBattle !== "object") tt.nextBattle = emptyNextBattle();
    if (!Array.isArray(tt.nextBattle.notes)) tt.nextBattle.notes = [];
    if (!tt.chatIdx || typeof tt.chatIdx !== "object") tt.chatIdx = {};
    if (typeof tt.eventResolved !== "boolean") tt.eventResolved = false;
    if (!tt.activeEventId && !tt.eventResolved) {
      drawEvent(tt, rng);
    } else if (tt.activeEventId && !encounterById(tt.activeEventId)) {
      drawEvent(tt, rng);
    }
    return tt;
  }

  function checkBonus(tt, check, heroCls) {
    if (!check) return 0;
    let b = 0;
    if (heroCls && Array.isArray(check.classes) && check.classes.indexOf(heroCls) !== -1) b += 2;
    if (check.charId && tt && tt.loyalty && tt.loyalty[check.charId]) b += clamp(tt.loyalty[check.charId], 0, 3);
    return b;
  }

  function buyRound(tt, curGold) {
    ensureState(tt);
    if (curGold < BUY_ROUND_COST) return { ok: false, error: "gold" };
    if (tt.morale >= 100) return { ok: false, error: "max_morale" };
    const before = tt.morale;
    tt.morale = clamp(tt.morale + BUY_ROUND_MORALE, 0, 100);
    return { ok: true, goldDelta: -BUY_ROUND_COST, moraleDelta: tt.morale - before, morale: tt.morale };
  }

  function chatWith(tt, charId) {
    ensureState(tt);
    const ch = charById(charId);
    if (!ch) return null;
    const idx = (+tt.chatIdx[charId] || 0) % ch.quotes.length;
    tt.chatIdx[charId] = (idx + 1) % ch.quotes.length;
    tt.activeChat = { charId: ch.id, name: ch.name, icon: ch.icon, line: ch.quotes[idx] };
    return tt.activeChat;
  }

  function resolveChoice(tt, choiceId, opts) {
    ensureState(tt);
    const o = opts || {};
    const curGold = typeof o.gold === "number" ? o.gold : 0;
    const heroCls = o.heroCls || "warrior";
    const rng = typeof o.rng === "function" ? o.rng : Math.random;

    if (tt.eventResolved) return { ok: false, error: "already_resolved" };
    const ev = encounterById(tt.activeEventId);
    if (!ev) return { ok: false, error: "no_event" };
    const ch = ev.choices.find(function (c) { return c.id === choiceId; });
    if (!ch) return { ok: false, error: "unknown_choice" };
    const cost = ch.costGold || 0;
    if (cost > 0 && curGold < cost) return { ok: false, error: "gold" };

    let rollInfo = null;
    let res = null;
    let tier = "pick";

    if (ch.check) {
      const d20 = Math.floor(rng() * 20) + 1;
      const bonus = checkBonus(tt, ch.check, heroCls);
      const total = d20 + bonus;
      const dc = ch.check.dc;
      if (d20 === 20 || total >= dc + 5) {
        tier = "crit";
        res = ch.onCrit || ch.onSuccess;
      } else if (total >= dc) {
        tier = "success";
        res = ch.onSuccess;
      } else {
        tier = "setback";
        res = ch.onFail;
      }
      rollInfo = { d20: d20, bonus: bonus, total: total, dc: dc, stat: ch.check.stat, tier: tier };
    } else {
      res = ch.onPick;
    }

    let goldDelta = -cost + (res.gold || 0);
    // Pip Loyalty >= 2: +15g bonus when winning a Tavern Time gamble
    let pipBonus = 0;
    if (ev.gamble && (tier === "crit" || tier === "success") && (tt.loyalty.pip || 0) >= 2) {
      pipBonus = 15;
      goldDelta += pipBonus;
    }

    const moraleBefore = tt.morale;
    if (res.morale) tt.morale = clamp(tt.morale + res.morale, 0, 100);
    const moraleDelta = tt.morale - moraleBefore;

    const loyaltyGains = [];
    if (res.loyalty) {
      Object.keys(res.loyalty).forEach(function (cid) {
        const before = tt.loyalty[cid] || 0;
        const after = clamp(before + res.loyalty[cid], 0, 3);
        tt.loyalty[cid] = after;
        if (after !== before) {
          const C = charById(cid);
          loyaltyGains.push((C ? C.name.split(" ")[0] : cid) + " Loyalty " + after + "/3");
        }
      });
    }

    const chips = [];
    if (goldDelta !== 0) chips.push((goldDelta > 0 ? "+" : "") + goldDelta + "g" + (pipBonus ? " (incl. Pip +15g)" : ""));
    if (moraleDelta !== 0) chips.push((moraleDelta > 0 ? "+" : "") + moraleDelta + " Morale");
    if (res.heroXp) {
      tt.nextBattle.heroXp = (tt.nextBattle.heroXp || 0) + res.heroXp;
      chips.push("+" + res.heroXp + " Hero XP");
    }
    loyaltyGains.forEach(function (lg) { chips.push("★ " + lg); });

    if (res.nextBattle) {
      const nb = res.nextBattle;
      if (nb.gold) tt.nextBattle.gold = (tt.nextBattle.gold || 0) + nb.gold;
      if (nb.heroHp) tt.nextBattle.heroHp = (tt.nextBattle.heroHp || 0) + nb.heroHp;
      if (nb.heroAtk) tt.nextBattle.heroAtk = (tt.nextBattle.heroAtk || 0) + nb.heroAtk;
      if (nb.heroArmor) tt.nextBattle.heroArmor = (tt.nextBattle.heroArmor || 0) + nb.heroArmor;
      if (nb.heroSight) tt.nextBattle.heroSight = (tt.nextBattle.heroSight || 0) + nb.heroSight;
      if (nb.heroT1Mv) tt.nextBattle.heroT1Mv = (tt.nextBattle.heroT1Mv || 0) + nb.heroT1Mv;
      if (nb.extraForager) tt.nextBattle.extraForager = (tt.nextBattle.extraForager || 0) + nb.extraForager;
      if (nb.relic) {
        const rk = nb.relic === "random" ? pickRandomRelic(rng) : nb.relic;
        tt.nextBattle.relic = rk;
        chips.push("◆ " + (RELIC_NAMES[rk] || rk));
      }
      if (nb.note) {
        tt.nextBattle.notes.push(nb.note);
        chips.push(nb.note);
      }
    }

    const spk = charById(ev.speaker);
    tt.eventResolved = true;
    tt.lastOutcome = {
      eventId: ev.id,
      title: ev.title,
      speaker: ev.speaker,
      speakerName: spk ? spk.name : "Tavern Regular",
      speakerIcon: spk ? spk.icon : "🍺",
      choiceLabel: ch.label,
      roll: rollInfo,
      tier: tier,
      text: res.text,
      chips: chips
    };

    return {
      ok: true,
      goldDelta: goldDelta,
      moraleDelta: moraleDelta,
      heroXp: res.heroXp || 0,
      relic: tt.nextBattle.relic || null,
      outcome: tt.lastOutcome
    };
  }

  function onBattleComplete(tt, rng) {
    ensureState(tt, rng);
    drawEvent(tt, rng);
    return tt;
  }

  // Compute combined battle modifiers from Morale + Character Loyalty + one-shot nextBattle rewards.
  // If opts.consume === true, clears tt.nextBattle cleanly after reading.
  function battleMods(tt, opts) {
    ensureState(tt);
    const consume = !!(opts && opts.consume);
    const rng = opts && typeof opts.rng === "function" ? opts.rng : Math.random;
    const mt = moraleTier(tt.morale);
    const loy = tt.loyalty || {};
    const nb = tt.nextBattle || emptyNextBattle();

    const mods = {
      morale: mt.val,
      moraleLabel: mt.label,
      gold: mt.gold + (nb.gold || 0),
      heroHp: mt.heroHp + (nb.heroHp || 0),
      heroAtk: mt.heroAtk + (nb.heroAtk || 0),
      heroArmor: nb.heroArmor || 0,
      heroSight: nb.heroSight || 0,
      heroT1Mv: nb.heroT1Mv || 0,
      heroXp: nb.heroXp || 0,
      meleeDmg: 0,
      extraForager: nb.extraForager || 0,
      wrenAlly: false,
      relic: nb.relic || null,
      pipStarterRelic: false,
      pipWinGold: (loy.pip || 0) >= 2 ? 15 : 0,
      summary: []
    };

    if (mt.id === "roaring") mods.summary.push("Roaring Hearth (+1 Hero Atk, +2 HP, +15g)");
    else if (mt.id === "warm") mods.summary.push("Warm & Steady (+5g)");
    else if (mt.id === "cold") mods.summary.push("Cold Coals (-10g)");

    // Story Character Loyalty Perks
    if ((loy.bram || 0) >= 2) { mods.gold += 10; mods.summary.push("Bram's Tab (+10g)"); }
    if ((loy.bram || 0) >= 3) { mods.heroHp += 3; mods.summary.push("Bram's Stew (+3 Hero HP)"); }

    if ((loy.wren || 0) >= 2) { mods.heroSight += 1; mods.summary.push("Wren's Eyes (+1 Hero Sight)"); }
    if ((loy.wren || 0) >= 3) { mods.wrenAlly = true; mods.summary.push("Wren the Ranger joins"); }

    if ((loy.hilda || 0) >= 2) { mods.heroAtk += 1; mods.summary.push("Hilda's Edge (+1 Hero Atk)"); }
    if ((loy.hilda || 0) >= 3) { mods.meleeDmg += 1; mods.summary.push("Hilda's Anvil (+1 Melee Dmg)"); }

    if ((loy.pip || 0) >= 3) {
      mods.pipStarterRelic = true;
      if (!mods.relic) mods.relic = pickRandomRelic(rng);
      mods.summary.push("Pip's Stash (Starter Relic)");
    }

    if ((loy.sera || 0) >= 2) { mods.heroT1Mv += 1; mods.summary.push("Sera's Flask (+1 Hero T1 Move)"); }
    if ((loy.sera || 0) >= 3) { mods.heroArmor += 1; mods.summary.push("Sera's Ward (+1 Hero Armor)"); }

    if (Array.isArray(nb.notes) && nb.notes.length) {
      nb.notes.forEach(function (n) { mods.summary.push(n); });
    }

    if (consume) {
      tt.nextBattle = emptyNextBattle();
    }
    return mods;
  }

  function renderSpotlight(tt) {
    ensureState(tt);
    const mt = moraleTier(tt.morale);
    const ev = encounterById(tt.activeEventId);
    const spk = ev ? charById(ev.speaker) : null;
    if (!tt.eventResolved && ev) {
      return '<div class="tt-spot">' +
        '<div class="tt-spot-l"><span class="tt-spot-ic">' + (spk ? spk.icon : "🍺") + '</span><div>' +
        '<span class="tt-spot-kicker">Tavern Time · ' + esc(ev.tag) + ' · Morale ' + mt.val + '% (' + esc(mt.label) + ')</span>' +
        '<b>' + esc(ev.title) + '</b></div></div>' +
        '<button type="button" class="btn gold tt-spot-btn" data-tt="open">Open Tavern Time →</button>' +
        '</div>';
    }
    return '<div class="tt-spot done">' +
      '<div class="tt-spot-l"><span class="tt-spot-ic">🍺</span><div>' +
      '<span class="tt-spot-kicker">Tavern Morale · ' + mt.val + '/100 (' + esc(mt.label) + ')</span>' +
      '<b>' + esc(mt.desc) + '</b></div></div>' +
      '<button type="button" class="btn ghost tt-spot-btn" data-tt="open">Visit Regulars</button>' +
      '</div>';
  }

  function renderPanel(opts) {
    const o = opts || {};
    const tt = ensureState(o.tt);
    const gold = typeof o.gold === "number" ? o.gold : 0;
    const heroCls = o.heroCls || "warrior";
    const mt = moraleTier(tt.morale);
    const canBuyRound = gold >= BUY_ROUND_COST && tt.morale < 100;

    // 1. Morale Meter
    const moraleHtml =
      '<div class="tt-morale tier-' + mt.id + '">' +
        '<div class="tt-morale-top">' +
          '<div><span class="tt-kicker">O&#39;Neill&#39;s Tavern Morale</span><h4>' + esc(mt.label) + ' · ' + mt.val + '/100</h4></div>' +
          '<button type="button" class="btn gold tt-round-btn" data-tt="round"' + (canBuyRound ? "" : " disabled") + '>🍺 Buy a Round (◈ ' + BUY_ROUND_COST + 'g → +' + BUY_ROUND_MORALE + ')</button>' +
        '</div>' +
        '<div class="tt-bar" role="progressbar" aria-valuenow="' + mt.val + '" aria-valuemin="0" aria-valuemax="100"><div class="tt-bar-fill" style="width:' + mt.val + '%"></div></div>' +
        '<p class="tt-morale-desc">' + esc(mt.desc) + '</p>' +
      '</div>';

    // 2. Active Encounter OR Resolved Outcome
    let eventHtml = "";
    const ev = encounterById(tt.activeEventId);
    if (!tt.eventResolved && ev) {
      const spk = charById(ev.speaker);
      const choicesHtml = ev.choices.map(function (c) {
        const cost = c.costGold || 0;
        const afford = cost <= 0 || gold >= cost;
        let badge = "";
        if (c.check) {
          const bon = checkBonus(tt, c.check, heroCls);
          badge = '<span class="tt-dc">d20' + (bon > 0 ? " +" + bon : "") + ' vs DC ' + c.check.dc + ' · ' + esc(c.check.stat) + '</span>';
        } else if (cost > 0) {
          badge = '<span class="tt-dc cost">◈ ' + cost + 'g</span>';
        } else {
          badge = '<span class="tt-dc safe">Guaranteed</span>';
        }
        return '<button type="button" class="tt-choice" data-tt="choice:' + esc(c.id) + '"' + (afford ? "" : " disabled") + '>' +
          '<div class="tt-ch-top"><b>' + esc(c.label) + '</b>' + badge + '</div>' +
          '<small>' + esc(c.desc) + (!afford ? " (Need " + cost + "g)" : "") + '</small>' +
          '</button>';
      }).join("");

      const spkImg = spk ? '<img class="ot-portrait ot-portrait-md" src="img/portraits/' + esc(spk.id) + '.webp?v=u68" alt="' + esc(spk.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' : '<span class="tt-spk-ic">🍺</span>';
      eventHtml =
        '<div class="tt-card">' +
          '<div class="tt-card-head">' +
            spkImg +
            '<div><span class="tt-tag">' + esc(ev.tag) + (ev.gamble ? " · Wager" : "") + '</span><h3>' + esc(ev.title) + '</h3>' +
            '<small>' + esc(spk ? (spk.name + " · " + spk.role) : "Tavern Encounter") + '</small></div>' +
          '</div>' +
          '<p class="tt-prose">' + esc(ev.text) + '</p>' +
          '<div class="tt-choices">' + choicesHtml + '</div>' +
        '</div>';
    } else if (tt.lastOutcome) {
      const out = tt.lastOutcome;
      let rollHtml = "";
      if (out.roll) {
        const r = out.roll;
        const tierLbl = r.tier === "crit" ? "★ CRITICAL!" : (r.tier === "success" ? "✓ SUCCESS" : "◌ SETBACK");
        rollHtml = '<div class="tt-roll tier-' + r.tier + '">' +
          '<span>Rolled <b>d20 (' + r.d20 + ')</b>' + (r.bonus ? ' + ' + r.bonus : '') + ' = <b>' + r.total + '</b> vs DC ' + r.dc + ' (' + esc(r.stat) + ')</span>' +
          '<b class="tt-roll-res">' + tierLbl + '</b>' +
        '</div>';
      }
      const chipsHtml = (out.chips || []).map(function (ch) {
        return '<span class="tt-chip">' + esc(ch) + '</span>';
      }).join("");

      const outSpk = ev && ev.speaker ? charById(ev.speaker) : null;
      const outImg = outSpk ? '<img class="ot-portrait ot-portrait-md" src="img/portraits/' + esc(outSpk.id) + '.webp?v=u68" alt="' + esc(outSpk.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' : '<span class="tt-spk-ic">' + esc(out.speakerIcon) + '</span>';
      eventHtml =
        '<div class="tt-card resolved tier-' + out.tier + '">' +
          '<div class="tt-card-head">' +
            outImg +
            '<div><span class="tt-tag">Tavern Time Resolved</span><h3>' + esc(out.title) + '</h3>' +
            '<small>Chose: ' + esc(out.choiceLabel) + '</small></div>' +
          '</div>' +
          rollHtml +
          '<p class="tt-prose">' + esc(out.text) + '</p>' +
          (chipsHtml ? '<div class="tt-chips">' + chipsHtml + '</div>' : '') +
          '<p class="tt-next-note">Next Tavern Time encounter arrives after your next battle.</p>' +
        '</div>';
    }

    // 3. Queued Next-Battle Summary (if any)
    const previewMods = battleMods(tt, { consume: false });
    const summaryHtml = previewMods.summary.length
      ? '<div class="tt-active-buffs"><span class="tt-kicker">Active Tavern Time Effects for Next Battle</span><div class="tt-chips">' +
        previewMods.summary.map(function (s) { return '<span class="tt-chip buff">' + esc(s) + '</span>'; }).join("") +
        '</div></div>'
      : "";

    // 4. Story Characters Roster
    const chatBox = tt.activeChat
      ? '<div class="tt-chat-box"><img class="ot-portrait ot-portrait-sm" src="img/portraits/' + esc(tt.activeChat.id || "bram") + '.webp?v=u68" alt="' + esc(tt.activeChat.name) + '" loading="lazy" onerror="this.style.display=\'none\'"><div><b>' + esc(tt.activeChat.name) + '</b><p>“' + esc(tt.activeChat.line) + '”</p></div></div>'
      : "";

    const rosterHtml = CHARACTERS.map(function (c) {
      const lv = clamp(tt.loyalty[c.id] || 0, 0, 3);
      const pips = "★".repeat(lv) + "☆".repeat(3 - lv);
      return '<div class="tt-char' + (lv >= 2 ? " trusted" : "") + (lv >= 3 ? " sworn" : "") + '">' +
        '<div class="tt-char-top">' +
          '<img class="ot-portrait ot-portrait-md" src="img/portraits/' + esc(c.id) + '.webp?v=u68" alt="' + esc(c.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' +
          '<div class="tt-char-id"><b>' + esc(c.name) + '</b><small>' + esc(c.role) + '</small></div>' +
          '<span class="tt-loy"><span class="tt-pips">' + pips + '</span><small>' + esc(LOYALTY_LABELS[lv]) + '</small></span>' +
        '</div>' +
        '<div class="tt-perks">' +
          '<div class="tt-perk' + (lv >= 2 ? " on" : "") + '">' + (lv >= 2 ? "✓" : "◇") + ' <b>Lv.2:</b> ' + esc(c.perk2) + '</div>' +
          '<div class="tt-perk' + (lv >= 3 ? " on" : "") + '">' + (lv >= 3 ? "★" : "◇") + ' <b>Lv.3:</b> ' + esc(c.perk3) + '</div>' +
        '</div>' +
        '<button type="button" class="btn ghost tt-chat-btn" data-tt="chat:' + c.id + '">💬 Chat</button>' +
      '</div>';
    }).join("");

    return '<div class="tt-wrap">' +
      moraleHtml +
      eventHtml +
      summaryHtml +
      '<div class="tt-roster-head"><h4>O&#39;Neill&#39;s Tavern Regulars</h4><small>Build Loyalty through Tavern Time encounters to unlock permanent battle perks.</small></div>' +
      chatBox +
      '<div class="tt-roster">' + rosterHtml + '</div>' +
    '</div>';
  }

  root.OnyxTavernTime = {
    CHARACTERS: CHARACTERS,
    ENCOUNTERS: ENCOUNTERS,
    LOYALTY_LABELS: LOYALTY_LABELS,
    BUY_ROUND_COST: BUY_ROUND_COST,
    BUY_ROUND_MORALE: BUY_ROUND_MORALE,
    charById: charById,
    encounterById: encounterById,
    moraleTier: moraleTier,
    defaultState: defaultState,
    ensureState: ensureState,
    drawEvent: drawEvent,
    checkBonus: checkBonus,
    buyRound: buyRound,
    chatWith: chatWith,
    resolveChoice: resolveChoice,
    onBattleComplete: onBattleComplete,
    battleMods: battleMods,
    renderSpotlight: renderSpotlight,
    renderPanel: renderPanel
  };
})(typeof window !== "undefined" ? window : globalThis);
