/* O'Neills Tavern Tactics - Patch Notes + Tutorial content (window.TT_GUIDE).
 *
 * HOW TO ADD AN UPDATE (every shipped feature gets both):
 *   1. PREPEND one object to PATCH_NOTES (newest first):
 *        { id: "u33", version: "u33", date: "2026-12-10", title: "Short headline",
 *          tag: "Feature" | "Faction" | "Board" | "Art" | "Online" | "Fix" | "Rules" | "Guide" | "Polish",
 *          bullets: ["One crisp line per change", "..."],
 *          lesson: "board", step: 2 }            // optional: "Learn how ->" opens that lesson (step is 0-based, optional)
 *   2. ADD or UPDATE the matching lesson in TUTORIAL_LESSONS (array order = chapter order):
 *        { id: "board", icon: "fit", title: "Larger Board, Zoom & Controls", blurb: "One line for the chapter list",
 *          added: "u29",                          // version that last changed this lesson; recent ones show a NEW badge
 *          steps: [ { title: "Step title", body: "HTML allowed: <b>, <i>, <br>", tip: "optional gold tip line",
 *                     added: "u31",               // optional: marks just this step NEW
 *                     requires: ".css-selector" } ] }  // optional: step only shows when that element exists in the page
 *      icon = an id from the page's SVG sprite without "i-": gold, prov, sup, heart, hall, boot, act-sword,
 *      act-bow, act-staff, act-sack, fit, home, plus, undo, menu, snd, plus the guide's own moon and flag (js/guide-ui.js).
 *   3. Bump every ?v= cache tag in index.html.
 * NEW badges: a lesson (or step) is NEW when its `added` matches one of the newest NEW_WINDOW patch versions.
 * Keep the palette emerald and antique gold - no red anywhere.
 */
(function () {
  "use strict";

  const PATCH_NOTES = [
    {
      id: "u93", version: "7.9.7", date: "2026-12-31", title: "OT² 7.9.7: Last Call Bright & Clear", tag: "Art",
      summary: "Last Call is much brighter and easier to read on phone and desktop, day or night: lighter painted parish tiles, no dark vignette, a clearer hex grid, and zombies that stand out from your crew.",
      bullets: [
        "<b>Brighter parish board:</b> the Last Call street, lot, bayou, swamp and levee tiles are repainted lighter and richer, so bayou water reads as teal, the swamp as green, and the streets as warm stone instead of grey gravel.",
        "<b>No more murk:</b> the dark vignette over the Last Call board is gone, the night wash is a faint moonlight tint, and the drifting mist is thinner. Night, and nights when the generator runs out of fuel, stay as readable as day, with warm lantern light kept around the Tavern and your crew.",
        "<b>Clearer hexes and fog:</b> Last Call hex lines are drawn as a fine antique-gold line with a dark edge, and unexplored land is a dark teal mist instead of near-black.",
        "<b>Zombies stand out:</b> zombies now stand on pale bone-green bases with a dark rim, while your crew keeps emerald bases with gold rims (sapphire for Player 2). Every piece gets a dark contrast ring so it lifts off the ground, and zombie eyes glow by day and night.",
        "<b>Battle scenes and the defeat screen:</b> Last Call battle arenas are brighter with a lighter edge vignette, and the painted defeat scene is lifted so the moonlit shack and the horde are easy to see.",
        "<b>Visual only:</b> Last Call rules stay v19 and OT² rules stay v25. Older saves and online rooms load unchanged."
      ],
      lesson: "lastcall", step: 0,
    },
    {
      id: "u92", version: "7.9.6", date: "2026-12-31", title: "OT² 7.9.6: Ben Hameen retired from new games", tag: "Rules",
      summary: "Ben Hameen retired from new games (too random for a fair match); older saves and rooms unchanged.",
      bullets: [
        "<b>Ben Hameen retired (OT² rules v25):</b> New games in every mode no longer have the invisible wanderer, his d20 encounter, or his random army-wide blessing. The Moss Troll remains the center boss, and The Troll's Boon is unchanged.",
        "<b>Match Stats:</b> The Ben encounters row is removed from new games.",
        "<b>Older saves and rooms unchanged:</b> Saved games and online rooms on rules v24 or earlier keep their original rules, including any blessings already earned. Last Call stays on rules v19."
      ],
      lesson: "wanderers",
    },
    {
      id: "u91", version: "7.9.5", date: "2026-12-30", title: "OT² 7.9.5: Faction Taverns & Visible Building Upgrades", tag: "Art",
      summary: "Every faction's base is now a bespoke hand-painted Tavern miniature — from the Elven Tree-Tavern and Dwarven Stone Hall to the Orc War-Lodge and Goblin Tinkers' Inn — with visible upgrades on the board.",
      changes: [
        "8 Faction-Styled Painted Taverns: Humans Timber Inn, Elves Sylvan Tree-Tavern, Dwarves Ironhearth Stone Hall, Orcs Ironjaw War-Lodge, Undead Gloombarrow Crypt-Inn, Lizardfolk Sunscale Ziggurat, Dragonborn Stormspire Guildhall, and Goblins Scrapspark Tinkers' Inn (0% red).",
        "Visible Tavern & Smithy Upgrades: Brewery ale casks, Hot Kitchen chimney wisps, Minstrel Stage lanterns, Hearth Oven gilded battlements, and Smithy forge pips appear right on the building as you upgrade.",
        "Faction-Styled Barracks & Crests: each faction's Barracks uses its own painted miniature, and Smithies and Watchtowers fly your faction's crest banner."
      ]
    },
    {
      id: "u90", version: "7.9.4", date: "2026-12-30", title: "OT² 7.9.4: Last Call Painted Parish Glow-Up", tag: "Art",
      summary: "Brings Last Call's zombie siege board, fortified O'Neill's Tavern, living miniatures, moonlit night lighting, horde effects, and victory/defeat scenes up to the 7.8–7.9 painted tabletop standard — brighter, sharper, and easier to read on both desktop and phone.",
      bullets: [
        "<b>512px Seamless Painted Parish Tiles:</b> All five Last Call terrain tiles (courtyard, overgrown lot, moonlit bayou, cypress swamp, and earthen levee) are upgraded from 256px to 512px seamless hand-painted tiles with organic feathered bayou shores, baked macro clearing light, and delicate antique-gold hex hairlines.",
        "<b>2x Fortified O'Neill's Tavern &amp; Living Miniatures:</b> O'Neill's Tavern is rebuilt as a crisp 2x painted bayou tavern with glowing gold porch lanterns and sandbags. Survivors and zombies gain subtle alive breathing/shambling idle motion, 2-layer AO contact shadows, beveled metallic bases, and warm hero rim-glow.",
        "<b>Brighter Moonlit Night &amp; Horde Effects:</b> Nightfall uses a cleaner moonlit emerald wash with larger warm-gold lantern pools so units and terrain stay bright and readable. Night waves announce with an emerald-and-gold Horde Banner, and zombie kills spray dark-emerald/black ichor (0% red).",
        "<b>Painted Victory &amp; Defeat Scenes:</b> Winning or losing a Last Call run now displays a painted widescreen scene (golden dawn &amp; rescue chopper over O'Neill's Tavern, or moonlit emerald fog swallowing the parish) above your match stats.",
        "Visual only. Last Call rules stay v19 (OT² v24), Title screen keeps its 5 buttons, and all saves remain 100% compatible."
      ],
      lesson: "lastcall", step: 0
    },
    {
      id: "u89", version: "7.9.3", date: "2026-12-30", title: "OT² 7.9.3: Living Board Miniatures", tag: "Art",
      summary: "Units on the hex board now march with a lively step bob and stride lean, lunge with crescent slashes on attack, stagger when hit, and fade out in golden embers or green ichor on defeat.",
      changes: [
        "Lively Hex-to-Hex Marching: ground units step hex by hex with a crisp hop, forward stride lean, and footfall dust.",
        "Dynamic Attack Lunges & Hit Stagger: melee attackers wind up, lunge with an antique-gold crescent slash, and knock targets back in a brief stagger and flash.",
        "Defeat Fade & Embers: fallen pieces fade out smoothly in rising golden embers (or luminous green ichor for undead and wild beasts, 0% red).",
        "Phone-Fast & Accessible: respects Reduced Graphics and OS Reduced Motion, skips off-screen AI tweens, caps AI march time, and uses zero shadowBlur."
      ]
    },
    {
      id: "u88", version: "7.9.2", date: "2026-12-30", title: "OT² 7.9.2: Painted Realm Regions", tag: "Art",
      summary: "Every battlefield now flows across four hand-painted regions — Emerald Heartlands, Golden Wheatlands, Autumn Amberwood, and Misty Highland Stone — blended seamlessly with zero hard hex seams.",
      changes: [
        "Three new 512px seamless painted ground textures (Golden Wheatlands, Autumn Amberwood, and Misty Highland Stone) blended organically with the Emerald Heartlands.",
        "Regional landmark accents: Autumn Amberwood forests wear burnished antique-gold foliage, and Misty Highland hills and crags show frosted silver-sage crests.",
        "Deterministic per map seed so both players in online matches see the exact same painted realm, baked once for zero per-frame performance cost (0% red)."
      ]
    },
    {
      id: "u87", version: "7.9.1", date: "2026-12-30", title: "OT² 7.9.1: Painted Victory & Defeat Cinematics", tag: "Art",
      summary: "Every match now closes on a painted theatrical end screen tailored to your faction, with distinct golden Victory and emerald-dusk Defeat tavern halls, your faction hero portrait, match stats, and quick Rematch / Continue / Title controls.",
      bullets: [
        "<b>Painted Victory &amp; Defeat Halls:</b> Winning opens O'Neill's Great Hall bathed in warm golden lantern light, sunlit beams, and rising gold embers. Falling in battle shifts the hall to quiet emerald dusk with a fallen clan banner and drifting silver-jade ash.",
        "<b>All 8 Faction Heroes:</b> Captain Brann, Elder Sael, Thane Torin, Grukk, Tinker Boss Zik, The Lich Sommelier, Drake-Lord Kael, and Chieftain Vex each appear in a beveled crest frame with faction-flavored victory and defeat quotes.",
        "<b>Crisp Match Stats &amp; Instant Actions:</b> Turns, time, foes defeated, critical hits, troops trained, hero level, units lost, gold earned, buildings, and your top Tavern Honour appear beside Rematch, Continue, and Title buttons right above the fold on phones and desktop, with the Full Match Ledger one tap below.",
        "<b>Smooth on Phones &amp; Zero Red:</b> Reuses the <code>OnyxScene</code> stage with low particle counts, zero canvas <code>shadowBlur</code>, and full <code>prefers-reduced-motion</code> support. Visual only — rules stay unchanged and all saves remain compatible."
      ],
      lesson: "end-cinematics",
    },
    {
      id: "u86", version: "7.9", date: "2026-12-30", title: "OT² 7.9: Fair Relic Guardians & Neutral Stone Pedestals", tag: "Balance",
      summary: "Mirrored Relic Guardian spawns so every seat gets an equal shot at relics, plus unmistakable carved stone-and-gold pedestals for neutral units.",
      changes: [
        "Mirrored Relic Guardians (rules v24): Classic, Grand, and Epic maps now spawn symmetric, equidistant Relic Guardians for every side instead of a single off-center sentinel.",
        "Split Relic Pool: each Guardian draws a distinct relic from the pool, and Epic floor relics are balanced symmetrically across the map.",
        "Stone & Antique-Gold Neutral Pedestals: Relic Guardians, wild beasts, and peaceful NPCs now stand on carved limestone pedestals with dashed antique-gold rings and diamond pips so they never read as enemy pieces.",
        "Full Backward Compatibility: older v23 saves and online rooms keep their original rules untouched."
      ]
    },
    {
      id: "u85", version: "7.8.4", date: "2026-12-30", title: "OT² 7.8.4: Painted Arenas Every Fight", tag: "Art",
      summary: "Audited every battle arena, effect and figure. All 16 painted arenas, the battle effects and the painted figures hold the painterly standard, but a backdrop that was still loading could leave a fight on the old flat drawn scenery. That stand-in is now retired.",
      bullets: [
        "<b>No More Flat Drawn Scenery:</b> If a battle arena backdrop is still downloading, or fails to load, the scene now borrows another painted arena (one close in mood, such as the Meadow, Forest or Tavern) instead of the plain drawn hills, triangle pines and block ruins. If no painted arena has loaded at all, a small built-in copy of the painted Meadow stands in.",
        "<b>Arenas Load Ahead:</b> Every painted arena, including the Last Call bayou, swamp, street, levee and junkyard, now streams in quietly in the background shortly after the game opens, and a battle scene waits a little longer for its own backdrop before it starts.",
        "<b>Arena Audit:</b> Checked all 16 battle backdrops side by side with the Meadow, Mine, Tavern and the story backdrops, plus every battle effect and painted figure. None needed repainting.",
        "Visual only. Rules stay OT² v23 / Last Call v19, and all saves remain compatible."
      ],
      lesson: "battle-cutscenes",
    },
    {
      id: "u84", version: "7.8.3", date: "2026-12-30", title: "OT² 7.8.3: Brighter, Clearer Battle Cutscenes", tag: "Art",
      summary: "Battle fight cutscenes are tuned after player feedback: brighter painted arenas, crisp gold-and-emerald hit and crit effects that keep the fighters visible, and big punchy Critical! lettering and damage numbers.",
      bullets: [
        "<b>Brighter Arenas:</b> Lightened the weather grading, ground shading, haze, and vignette so every painted battleground reads bright and clear, while keeping the richer painted backdrops, parallax depth, and weather moods. Letterbox bars are thinner on wide screens and removed on phone portrait so the arena gets more room.",
        "<b>Crisp Hit &amp; Crit Effects:</b> Replaced the blown-out white crit burst with a crisp four-point antique-gold star with an emerald glint, gave crescent slashes a clean gold arc with an ivory core, trimmed sparks, and toned down the crit screen flash and spell glows so the fighters stay visible through every impact. Hit flashes are shorter so the defender's painted figure stays readable.",
        "<b>Bigger Text:</b> <b>Critical!</b> and <b>Parry!</b> are large gold lettering again, and damage and heal numbers are back to their big pre-7.8.2 size, all kept fully inside the frame on phones and desktop. HP numbers on the name plates are larger too.",
        "<b>Painted Fighters Every Time:</b> If a fighter's painted miniature sheet is still loading when a battle scene starts, the scene now waits briefly for it, so enemies always appear as their painted figures instead of the plain fallback sculpt.",
        "Visual only. Rules stay OT² v23 / Last Call v19, and all saves remain compatible."
      ],
      lesson: "battle-cutscenes",
    },
    {
      id: "u83", version: "7.8.2", date: "2026-12-30", title: "OT² 7.8.2: Cinematic Battle Cutscenes Overhaul", tag: "Art",
      summary: "Combat cutscenes are twice as dramatic and ~15% snappier: newly painted meadow, crystal mine, and lantern-lit tavern backdrops, 3-layer parallax, weather lighting, rim-lit fighters, tapered crescent slashes, class-specific spells and heals, and cleaner emerald-and-gold name plates.",
      bullets: [
        "<b>New Painted Arenas &amp; 3-Layer Parallax:</b> Repainted the golden-hour <b>Meadow</b> and added two brand-new painted battlegrounds — the glowing <b>Emerald Crystal Mine</b> (for Gold Mines and the Mother Lode) and the lantern-lit <b>O'Neill's Tavern Courtyard</b> (when fighting at Taverns or buildings) — layered with volumetric sunbeams, drifting mist, and foreground foliage.",
        "<b>Dynamic Weather Lighting in Combat:</b> Active Battlefield Weather now transforms every combat scene — <b>Tavern Mist</b> rolls jade fog across the arena, <b>Emerald Storm</b> brings diagonal rain and impact sky-flashes, and <b>Moonlit Siege</b> bathes the field in silver-emerald moonlight.",
        "<b>Rim-Lit Fighters &amp; Grounded Shadows:</b> Units are pre-lit with warm key highlights, team-colored silhouette rim lighting (Emerald P1, Sapphire P2, Royal Lilac foes, Burnished Gold Seat 4), and multi-layer grounded shadows with idle breathing, anticipation crouches, and dodge afterimages on Miss.",
        "<b>Sharper Slashes, Spells, Heals &amp; Crits:</b> Replaced boxy swings with tapered golden crescent blade arcs, clean 8-point diamond crit starbursts with hit-stop and slow-mo, glowing projectile trails, rotating runic casting circles, emerald-and-gold sanctuary heal pillars, and green-ichor / gold-ember defeats (zero red anywhere).",
        "<b>Upgraded Name Plates &amp; Snappier Pace:</b> Beveled emerald-and-gold plates with crest diamonds and smooth damage-drain HP bars, safe-framed <code>CRITICAL!</code> and damage numbers that never clip at the top on phones, and ~15% faster timing while keeping tap-to-skip and scene speed settings intact. Rules stay OT² v23 / Last Call v19."
      ],
      lesson: "battle-cutscenes",
    },
    {
      id: "u82", version: "7.8.1", date: "2026-12-30", title: "OT² 7.8.1: Cinematic Story Cutscenes & Title Polish", tag: "Art",
      summary: "Story Campaign cutscenes now play on a full-screen painted theatrical stage with location backdrops, expressive character portraits, atmospheric particles, typewriter dialogue, and polished Title hearth embers.",
      bullets: [
        "<b>6 Painted Story Backdrops:</b> Every campaign location — <b>The Millrace Ford</b>, <b>Hearthhill Beacon Pass</b>, <b>Lantern Isle</b>, <b>The Troll King's Cavern</b>, <b>The Mire of Lost Lanterns</b>, and <b>The Thornwood Maze</b> (plus <b>O'Neill's Tavern Hearth</b> for campaign finales) — now opens with a hand-painted emerald-and-gold backdrop with slow cinematic pan, drifting mist, and letterbox framing.",
        "<b>16 Expressive Character Portraits:</b> All 8 faction leaders and their 8 companions now stand staged on the left and right of the scene, stepping forward with an antique-gold lantern highlight when speaking and dimming gently when listening.",
        "<b>Chronicle Narrator &amp; Typewriter Dialogue:</b> Deluxe emerald-and-gold dialogue boxes feature raised speaker nameplates, chapter progress pips, smooth typewriter text (tap or press Space/Enter once to finish a line, again to advance), and a centered Chronicle mode for Narrator lines.",
        "<b>Smooth on Phones &amp; Title Polish:</b> Lightweight fireflies, embers, and woodland pollen particles (zero shadowBlur, capped for phones, and honoring <b>prefers-reduced-motion</b>), plus gentle hearth embers and gilded button sheen on the 5-button Title screen.",
        "Rules stay OT² v23 / Last Call v19. All existing saves remain 100% compatible.",
      ],
      lesson: "story-cutscenes",
    },
    {
      id: "u81", version: "7.8", date: "2026-12-30", title: "OT² 7.8: Grand Painted Board & Living Miniatures", tag: "Art",
      summary: "A full graphics leap for the hex board and every building and unit on it: 2× sharper painted ground and buildings, cobblestone roads, warm tavern lantern light, softer mist, and units with idle life and crisp highlights.",
      bullets: [
        "<b>2× sharper painted terrain &amp; macro lighting:</b> Meadow grass, forest floors, rocky hills, and emerald-teal water now use high-detail 512×512 seamless painted tiles with baked sunlit clearings and shaded hollows so repeating patterns disappear.",
        "<b>Grand painted buildings &amp; warm lantern glow:</b> O'Neill's Tavern, Barracks, Smithy, and Watchtower are repainted at twice the detail with glowing antique-gold windows, emerald-slate roofs, and warm amber lantern light spilling onto the grass.",
        "<b>Lusher forests, cobblestone roads &amp; shimmering water:</b> Forests have fuller layered canopies with soft ground shadows underneath, roads are packed earth with worn flagstones, water sparkles with golden glints, and Fog of War fades into softer enchanted emerald mist.",
        "<b>Living miniatures &amp; punchier highlights:</b> Standing troops gently breathe on the board, Heroes shimmer with a subtle gold aura, unit pedestals have deeper cast shadows and rim highlights so they pop off the grass, claimed mine/farm flags flutter in the breeze, and selection rings, move hexes, HP bars, and action pips are crisper on phones.",
        "<b>Still fast on phones:</b> Static ground lighting and shadows are baked once into the cached board with zero <code>shadowBlur</code> in the draw loop. Rules stay OT² v23 / Last Call v19, saves and online rooms stay compatible, and the Title screen keeps its 5 buttons."
      ],
      lesson: "perks-weather", step: 3
    },
    {
      id: "u80", version: "7.7.3", date: "2026-12-29", title: "OT² 7.7.3: Heroes Stand on the Map", tag: "Art",
      summary: "Heroes on the map are full standing figures now, instead of a round portrait coin.",
      bullets: [
        "<b>Standing Heroes on the map:</b> your Hero, and every rival Hero, now shows as the full figure with weapon and gear, matching their class, just like in combat. This covers all 8 factions and all 8 Hero classes.",
        "<b>Still easy to spot:</b> Heroes stand taller than regular troops and keep their double gold ring and level badge.",
        "Rules stay OT² v23 / Last Call v19. Saves and online rooms are fully compatible."
      ],
      lesson: "visual-overhaul"
    },
    {
      id: "u79", version: "7.7.2", date: "2026-12-29", title: "OT² 7.7.2: Realm Map Clears the Buttons", tag: "Fix",
      summary: "On a phone, the Realm Map now sits below the Ready, Save and Load buttons instead of on top of them.",
      bullets: [
        "<b>Realm Map on phones:</b> 7.7.1 moved the Realm Map to the left, where it could cover the Ready, Save and Load buttons. It now opens just below that row.",
        "Rules stay OT² v23 / Last Call v19. Saves and online rooms are fully compatible."
      ],
      lesson: "epic-ffa"
    },
    {
      id: "u78", version: "7.7.1", date: "2026-12-29", title: "OT² 7.7.1: Enemy Tavern Visible Again", tag: "Fix",
      summary: "The enemy base building is drawn again, hills fade into the meadow instead of ending in a hard cut, and on a phone the Realm Map sits on the left so it no longer covers the enemy base.",
      bullets: [
        "<b>Enemy Tavern / Keep is visible again:</b> since 7.6, drawing the little flag on a claimed mine or farm threw an error and stopped the rest of that frame. Anything drawn later, including the enemy base (and often your own Tavern, Barracks, Smithy and Watchtower), vanished. The missing piece is restored, so bases and buildings show for every faction and seat, on Classic, Grand and Epic maps, in a new game and in a loaded save.",
        "<b>Hills fade into the meadow:</b> grassy Hills no longer end in a hard, chopped-off lower or right edge. Their edges feather into the grass, and the contact shadow that was being cut off by the hexes in front is no longer drawn on OT² hills.",
        "<b>Realm Map on phones:</b> on a phone-width screen the Realm Map now opens in the top-left corner, so it no longer covers the enemy base when the camera jumps to it. It still opens automatically on Grand and Epic Realms, and tap, drag and Home work the same.",
        "Rules stay OT² v23 / Last Call v19. Saves and online rooms are fully compatible. The Title screen keeps its 5 buttons."
      ],
      lesson: "epic-ffa"
    },
    {
      id: "u77", version: "7.7", date: "2026-12-28", title: "OT² 7.7: One Cohesive Painted Board", tag: "Art",
      summary: "The whole OT² board is repainted as one cohesive painted tabletop: every terrain and landmark shares the same meadow grass, miniature bases and water shores feather into the ground, and the hex seams fade to a whisper.",
      bullets: [
        "<b>Landmarks sit on the meadow:</b> Gold Mines, the Mother Lode and Old Ruins used to stand on raised grey stone blocks, and Farmsteads sat on their own yellow-brown field tiles. All of them now lie flush on the same hand-painted meadow grass as the open ground, so the board reads as one continuous painted table.",
        "<b>One matching set of miniatures:</b> Gold Mines, the Mother Lode, Old Ruins and Forests now use the same painted tabletop miniature set as the Farmsteads, Hills and camps, with the same brushwork, top-left light and soft contact shadows. The rocky ring bases and teal crystals that made Forests, Mines and Ruins look pasted on are gone.",
        "<b>Forests, Hills and Crags blend in:</b> Forest groves and grassy Hills share the meadow ground, and impassable Crags now rise as painted grey peaks straight out of the grass instead of standing on cobblestone blocks with dark sides.",
        "<b>Miniature bases melt into the grass:</b> the painted bases under Mines, Farmsteads, Ruins, trees, Crags and camps now feather softly into the meadow with a mossy fringe, and the Hills are repainted in the same emerald meadow green, so nothing looks like a sticker laid on top.",
        "<b>Soft shorelines and seams:</b> Water pools no longer sit in hard hexagonal frames. Each pool now has a gently irregular painted shore that fades into the grass through a damp mossy bank. The hex grid lines are now a whisper, and the dirt roads fade into the meadow with a soft mossy edge. All of this is painted once into the cached board, so play stays smooth on phones.",
        "<b>Still easy to read:</b> every landmark keeps its own shape (mine mouth, farmhouse, standing stones, trees, hill, peak), units standing on them stay clearly visible, and nothing about movement, income or combat changed. Last Call keeps its own bayou board.",
        "Rules stay OT² v23 / Last Call v19. Saves and online rooms are fully compatible. The Title screen keeps its 5 buttons."
      ],
      lesson: "board"
    },
    {
      id: "u76", version: "7.6", date: "2026-12-28", title: "OT² 7.6: Epic Realm (25×29), Mini-Map & 4-Player Free-For-All", tag: "Feature",
      summary: "Battle across a 2× larger 25×29 Epic Realm with 4 rival realms in Free-For-All, smooth viewport culling, and a tap-to-jump Mini-Map.",
      bullets: [
        "<b>4-Player Free-For-All:</b> Pick <b>4-Player FFA</b> in Versus or Skirmish setup to clash against 3 independent AI realms in the 4 corners — Emerald (P1), Sapphire (P2), Royal Lilac (P3), and Burnished Antique Gold (P4). Every realm fights for itself until Last Tavern Standing!",
        "<b>Epic Realm (25×29):</b> Choose <b>Epic Realm</b> in Map Size for a vast 725-hex frontier with 4 symmetric corners, rich gold rings, all 4 Neutral NPCs, and all 6 board Relics.",
        "<b>Tap-to-Jump Mini-Map &amp; Viewport Culling:</b> Opens automatically on Grand &amp; Epic Realms (toggle anytime with the map icon or M). Tap or drag on the Mini-Map to pan anywhere, or tap ⌂ Home to snap right back to your Tavern/Hero. Off-screen hexes and units are culled for silky 60fps mobile play."
      ],
      lesson: "epic-ffa"
    },
    {
      id: "u75", version: "7.5.1", date: "2026-12-28", title: "OT² 7.5.1: Daily Tavern Challenge Starts Without the Freeze", tag: "Fix",
      summary: "Fixed the Daily Tavern Challenge feeling frozen on phones: the Play button now answers instantly with a 'Setting today's table…' message while the match loads, and the Daily board is prepared with less repeated work.",
      bullets: [
        "<b>Instant feedback on Play Today's Challenge:</b> Tapping <b>Play Today's Challenge</b> now immediately changes the button to <b>Setting today's table…</b> and shows a small emerald-and-gold loading card, so your phone never looks frozen while the Daily match is being set up.",
        "<b>Lighter Daily startup:</b> Many Daily Challenges are played on the big Grand Realm (19×23) table. The painted terrain used to repaint that whole board again each time another terrain picture finished loading; those repaints are now combined into one, and the Daily screen starts loading the board, building, relic, and faction art as soon as you open it.",
        "<b>Extra safety:</b> Extra taps while the Daily match is starting are ignored, a failed start returns you to the Daily Challenge screen instead of leaving a stuck screen, odd saved dates fall back to today, and the opening initiative roll is safely bounded.",
        "Daily streaks, scores, mutators, and the Title screen's 5 buttons are unchanged."
      ],
      lesson: "daily-mutators"
    },
    {
      id: "u74", version: "7.5", date: "2026-12-27", title: "OT² 7.5: Storm & Steel — Hero Perks, Battlefield Weather & Painted Buildings", tag: "Feature",
      summary: "Customize your Hero on every level-up with a 2-choice tactical perk picker, fight through shifting Battlefield Weather (Clear Skies, Tavern Mist, Emerald Storm, Moonlit Siege), and admire newly painted emerald-and-gold tabletop miniatures for Buildings and Relics.",
      bullets: [
        "Hero Level-Up Skill Choices: whenever your Hero levels up, pick 1 of 2 emerald-and-gold tactical perks from an 8-perk pool (Cleave Strike, Rallying Cry, Arcane Surge, Stonewall Guard, Forager's Favor, Swiftstep Stride, Vanguard Shield, Gilded Luck) — shown right on your Hero's unit card.",
        "Dynamic Battlefield Weather: 4 tactical weather states (Clear Skies, Tavern Mist, Emerald Storm, Moonlit Siege) with lightweight canvas particles, a clickable HUD weather badge, Dynamic 4-turn rotation, and weather pickers in Skirmish setup and Arcade Forge (including a weather trigger action).",
        "Painted Buildings & Relics (Art Pass 2): O'Neill's Tavern, Barracks, Smithy, Watchtower, Last Call Workshop, and all 6 board Relics upgraded into crisp painted emerald-and-gold tabletop miniatures."
      ],
      lesson: "perks-weather"
    },
    {
      id: "u73", version: "7.4", date: "2026-12-27", title: "OT² 7.4: Legends of O'Neill's Tavern — Hall of Fame, Story Arcs & Tap-Smithy", tag: "Feature",
      summary: "Track your career in the new Tavern Hall of Fame with 18 Achievements and 8 equippable Hero Titles, play 3-chapter personal Story Arcs for all 5 Tavern Regulars to earn permanent Heirlooms, and tap any friendly Smithy right on the hex board to buy upgrades.",
      bullets: [
        "<b>Tavern Hall of Fame (inside Play Solo):</b> New 3-tab career hub tracking total wins, kills, crits, relics, NPC trades, Endless best round, Daily &amp; Arcade clears, faction win banners, and Smithy forgings — with automatic backfill from your existing saves.",
        "<b>18 Achievements &amp; Live Golden Toasts:</b> Earn emerald-and-gold medals across every mode with progress bars and live non-blocking golden pop-up toasts mid-match.",
        "<b>8 Unlockable Hero Titles:</b> Equip titles like <i>Regular of O'Neill's</i>, <i>Warden of the Hearth</i>, <i>Nat-20 Virtuoso</i>, or <i>Master of Eight</i> to showcase them in antique gold on your Hero's unit card and battle scene nameplate.",
        "<b>5 Tavern Regular Story Arcs &amp; Heirlooms:</b> Play 3-chapter branching d20 questlines for <b>Bram</b>, <b>Wren</b>, <b>Hilda</b>, <b>Pip</b>, and <b>Sera</b> in Story Campaign &amp; Endless Tavern Run as their Loyalty climbs, unlocking 5 permanent Signature Heirlooms (<i>Bram's Oak Tankard</i>, <i>Wren's Moon-Fletched Quiver</i>, <i>Hilda's Runed Hammer</i>, <i>Pip's Emerald Die</i>, and <i>Sera's Sun-Distilled Vial</i>).",
        "<b>Tap-Smithy-to-Upgrade:</b> Tap any friendly built <b>Smithy</b> (or Last Call <b>Workshop</b>, including both players in Last Call 2P co-op using their own separate stash) right on the hex board to buy Attack, Armor, and Ward upgrades immediately.",
        "Rules stay OT² v23 / Last Call v19. Title screen stays at 5 clean choices and all existing saves remain 100% compatible.",
      ],
      lesson: "hall-of-fame",
    },
    {
      id: "u72", version: "7.3", date: "2026-12-26", title: "OT² 7.3: Choose Where Your Recruits Step Out", tag: "Feature",
      summary: "Recruiting at O'Neill's Tavern or a Barracks now lets you tap the exact open hex where the new troop deploys, up to 2 hexes away, even when Foragers crowd the ring right next to it.",
      bullets: [
        "<b>Tap to deploy:</b> Tap a recruit card at your <b>Tavern</b> or a <b>Barracks</b> and every open hex you can deploy on glows emerald and antique gold with a small chevron (sapphire blue for Player 2 in Last Call co-op). Tap one to deploy there.",
        "<b>2 hexes deep:</b> Deployment spots include <b>both</b> the ring next to the Tavern or Barracks <b>and</b> the ring 2 hexes out, so you can still recruit when Foragers or Scavengers crowd the hexes right beside it.",
        "<b>Nothing spent until you pick:</b> <b>Cancel</b>, Escape, or tapping any other hex backs out without spending gold or provisions. If only one open hex is left, the troop deploys there right away.",
        "<b>Respawns &amp; hires too:</b> Respawning <b>Warrior Black Momba</b>, hiring mercenaries at a Roadside Tavern and sellswords at the Sellsword Inn also let you pick the hex, and a <b>Hero</b> returning to the Tavern can be moved to another open hex within 2.",
        "<b>Every mode:</b> Works in Solo, Story, Endless, Daily, Arcade Forge, Pass &amp; Play, Last Call Solo and <b>Last Call 2-player co-op</b>, where Player 2 picks a hex at the shared Tavern and pays from Player 2's own stash. The computer still recruits on its own.",
        "Rules stay OT² v23 / Last Call v19. Saves, replays, online rooms and the Title screen (5 choices) are unchanged.",
      ],
      lesson: "basics", step: 3,
    },
    {
      id: "u71", version: "7.2.2", date: "2026-12-26", title: "OT² 7.2.2: Player 2 Can Use O'Neill's Tavern in Last Call Co-op", tag: "Fix",
      summary: "In Last Call 2-player co-op, Player 2 can now tap the shared O'Neill's Tavern on their turn to recruit survivors and build or upgrade, paying from their own stash.",
      bullets: [
        "<b>Player 2's Tavern panel:</b> On Player 2's turn, tapping <b>O'Neill's Tavern</b> now opens the full Train and Build tabs instead of an empty info card.",
        "<b>Recruits join Player 2:</b> Survivors Player 2 recruits from the Tavern step out next to it on vivid <b>sapphire blue</b> bases with the <b>P2</b> badge.",
        "<b>Separate stashes:</b> Player 2 pays for recruits, buildings and supplies from Player 2's own scrap, food and supply. Player 1's stash is never touched.",
        "<b>Shared Workshop unlocks:</b> A Workshop built by either survivor unlocks Workshop recruits (Demolition, Trucker) and Smithy upgrades for both players, and each player pays for their own.",
        "Rules stay OT² v23 / Last Call v19. Saves, online rooms and the Title screen (5 choices) are unchanged.",
      ],
      lesson: "lastcall", step: 1,
    },
    {
      id: "u70", version: "7.2.1", date: "2026-12-26", title: "OT² 7.2.1: Tell Player 1 & Player 2 Apart in Last Call Co-op", tag: "Fix",
      summary: "In Last Call 2-player co-op and every team game, Player 2 is now vivid sapphire blue instead of teal-green, and each piece carries a P1 / P2 owner badge.",
      bullets: [
        "<b>Player 2 is sapphire blue:</b> Player 2's survivors, bases, base rings and health bars are now vivid <b>sapphire / cobalt blue</b> instead of the old teal that looked almost the same as Player 1's emerald green. Player 1 stays emerald green, the horde stays murky and lilac, and neutrals stay slate and ivory.",
        "<b>P1 / P2 owner badges:</b> In Last Call co-op (AI ally or hot-seat), 2v2 and 3v1, every piece shows a small <b>P1</b>, <b>P2</b>, <b>P3</b> or <b>P4</b> badge right beside its health bar, so you can see who controls each survivor at a glance.",
        "<b>Owner pill in the unit panel:</b> Tap a piece and its faction line shows the same coloured <b>P1</b> / <b>P2</b> pill (for example <i>Survivors · P2</i>).",
        "<b>Sapphire accents everywhere:</b> Player 2's miniature bases get a cool sapphire-silver rim, and Player 2's seat pip, turn banner and battle-scene plates use the same sapphire blue.",
        "Rules stay OT² v23 / Last Call v19. Saves, online rooms and the Title screen (5 choices) are unchanged.",
      ],
      lesson: "lastcall",
    },
    {
      id: "u69", version: "7.2", date: "2026-12-24", title: "OT² 7.2: O'Neill's Arcade Forge (SC2-Style Map & Trigger Builder)", tag: "New",
      summary: "Build, script, play, and share StarCraft II-style custom maps, win conditions, and When → Then triggers right from your phone inside Play Solo → Map Forge & Arcade.",
      bullets: [
        "<b>Map Forge &amp; Arcade (Play Solo):</b> Open the new 4-tab studio from <b>Play Solo</b> (keeping the Title screen cleanly at 5 choices) to paint hex maps, set custom rules, script triggers, and play Arcade scenarios vs AI or in Pass &amp; Play.",
        "<b>Tap-and-Drag Hex Painter:</b> Paint <b>15×17 Classic</b> or <b>19×23 Grand Realm</b> battlefields with 13 terrain &amp; landmark brushes (Plains, Forest, Hills, Crag, Ford, Mire, Road, Tavern, Mine, Keep, Shrine, Beacon, Water), place exact squads for Player / Enemy / Neutral, drop all 4 Neutral NPCs &amp; 6 Relics, and flip <b>Horizontal</b> or <b>Rotational Symmetry</b> to build balanced maps in seconds.",
        "<b>5 Custom Win Conditions &amp; Rules:</b> Choose <b>Standard Conquest</b>, <b>Hold the Tavern</b> (wave survival), <b>Boss Hunt</b>, <b>Relic Rush</b>, or <b>King of the Hill</b>, plus custom starting gold &amp; grain, turn limits, Fog of War, Day/Night lock, and all 5 Skirmish Mutators.",
        "<b>When → Then Triggers:</b> Script StarCraft II-style events (<i>On Turn N</i>, <i>Player Enters Hex</i>, <i>Boss / Hero Falls</i>, <i>Relic Claimed</i>) that spawn reinforcement waves, pop custom story banners, grant gold, drop Relics, toggle Fog/Night, or trigger Victory/Defeat — with 1-tap Trigger Templates and a Pick Hex helper.",
        "<b>3 Playable Arcade Presets &amp; Share Codes:</b> Play or remix <b>Siege of O'Neill's Crossing</b> (8-turn wave defense), <b>The Peddler's Gauntlet</b> (3-Relic rush), and <b>Crown of the Troll King</b> (Boss Hunt), save custom maps locally, and share them via compact <code>OT2F1:...</code> codes."
      ],
      lesson: "custom-maps",
    },
    {
      id: "u68", version: "7.1", date: "2026-12-24", title: "OT² 7.1: Painted Neutral NPCs & Battle Animation Overhaul", tag: "Art",
      bullets: [
        "<b>Painted Neutral NPCs:</b> The <b>Wandering Peddler</b>, <b>Relic Guardian</b>, <b>Hedge Alchemist</b>, and <b>Wayfarer Sage</b> are now hand-painted emerald-and-gold tabletop miniatures on the hex board and in every scene, replacing the old version 1.0 vector figures.",
        "<b>Punchier board combat:</b> Strikes sweep glowing directional crescent slash arcs with faster tapered spark streaks; critical hits add a double antique-gold shockwave ring and a gold starburst.",
        "<b>Livelier movement:</b> Hex-to-hex marches get an anticipation crouch, an air stretch and a landing squash, with trailing dust puffs. Heroes and relic-bearers shimmer with subtle golden motes.",
        "<b>Spell runes & trade flourishes:</b> Mages, healers and sages cast over a spinning arcane rune circle; relic pickups and Peddler, Alchemist and Sage trades burst into expanding gold and emerald rings.",
        "<b>Spirit-ember defeats:</b> Fallen pieces dissolve into rising golden spirit embers (emerald ichor for the undead and monsters) over a soft fading ground ring.",
        "<b>Battle scenes:</b> Melee attackers crouch in anticipation, stretch elastically through the lunge, and the defender recoils from a crisp knockback. Blade smear trails sweep across the target, crits flash a multi-ray starburst, arrows and bolts trail feathered luminous contrails, and casters conjure a rotating magic circle before layered spell burst rings.",
        "<b>Mobile-safe:</b> Every new effect uses flat fills, strokes and pre-baked glows (no shadow blur), and respects the Reduced graphics setting. The Title screen stays at 5 clean buttons.",
      ],
      lesson: "visual-overhaul", step: 2,
    },
    {
      id: "u67", version: "7.0.3", date: "2026-12-24", title: "OT² 7.0.3: Heroes Stand Tall in Combat Scenes", tag: "Fix",
      bullets: [
        "<b>Full standing Hero in combat:</b> Your Hero no longer appears as a floating circular portrait medallion (the “floating quarter”) in battle scenes. Combat now shows the full standing Hero miniature — warrior, ranger, mage, or healer — with weapon, cloak, and crown or hood, standing on the painted battleground.",
        "<b>Portrait medallions stay on the hex board:</b> On the hex board, Heroes keep their gleaming antique-gold painted portrait medallions on their plinths, exactly as before.",
        "<b>Title screen unchanged:</b> The Title screen stays at 5 clean buttons.",
      ],
    },
    {
      id: "u66", version: "7.0.2", date: "2026-12-24", title: "OT² 7.0.2: Smooth Scrolling on Every Menu & the Campaign Screen", tag: "Fix",
      bullets: [
        "<b>Root cause fixed on Android Chrome:</b> While you scrolled a menu, the phone browser kept resizing the game board behind it and shifting every menu's height and position on each frame. Menus now ignore those scroll events completely, and the board only resizes when its size actually changes.",
        "<b>Steady menu layout:</b> Every menu screen now fills the window with a fixed, solid layout instead of tracking the moving browser viewport, and menus allow natural vertical touch scrolling while the board keeps its pan and pinch controls in-game.",
        "<b>Tavern backdrop moved behind the menus:</b> The painted O'Neill's Tavern interior behind the Story Campaign, Endless Tavern Run, and Daily Tavern Challenge now sits on its own layer outside the scrolling menu, and the Title screen's painted backdrop no longer rides inside the scroll area.",
        "<b>Campaign picker scrolls freely:</b> The Story Campaign sheet no longer traps scrolling inside itself, and dragging your thumb across the 8-faction campaign picker scrolls the page smoothly. The Title screen stays at 5 clean buttons.",
      ],
    },
    {
      id: "u65", version: "7.0.1", date: "2026-12-24", title: "OT² 7.0.1: Smoother Menu Scrolling on Phones", tag: "Fix",
      bullets: [
        "<b>Glitchy menu scrolling fixed:</b> Menus that are taller than the screen no longer clip their top edge or jump around on Android Chrome — every screen now scrolls smoothly from the very top.",
        "<b>Steady Tavern backdrop:</b> The painted O'Neill's Tavern interior behind the Story Campaign Hub, Endless Tavern Run, and Daily Tavern Challenge now sits on its own fixed layer, so it no longer repaints or stretches while you scroll.",
        "<b>Lighter menu effects on phones:</b> Resource pills in the Tavern Hub use a crisp dark-emerald fill instead of a live blur, and the Title screen skips its heavy background blur on phones, keeping scrolling smooth. The Title screen stays at 5 clean buttons.",
      ],
    },
    {
      id: "u64", version: "7.0", date: "2026-12-24", title: "OT² 7.0: The Grand Visual Overhaul", tag: "Feature",
      summary: "Hand-painted emerald-and-gold portraits for all 8 Heroes & 5 Tavern Regulars, O'Neill's Tavern interior backdrop, tabletop board props, miniature Hero medallions, and living board atmosphere!",
      items: [
        "<b>13 Illustrated Portraits:</b> Painted emerald-and-antique-gold portraits for all <b>8 Faction Heroes</b> and all <b>5 Tavern Regulars</b> (Bram, Wren, Hilda, Pip, and Sera) across Tavern Time, Story Campaign Hub, Endless Tavern Run, Daily Challenge, and the in-match Unit Inspector.",
        "<b>Painted O'Neill's Tavern Interior:</b> A warm, lantern-lit painted interior of O'Neill's Tavern now frames the Story Campaign Hub, Endless Tavern Run, and Daily Tavern Challenge.",
        "<b>Tabletop Board Props &amp; Landmarks:</b> Painted transparent-alpha WebP miniatures for <b>Taverns</b>, <b>Gold Mines</b>, <b>Keeps</b>, <b>Relic Shrines</b>, and <b>Forest canopies</b> sit right on top of the hex terrain tiles with graceful fallback while loading.",
        "<b>Upgraded Miniature Hero Medallions &amp; Living Atmosphere:</b> Beveled antique-gold &amp; emerald token bases, painted Hero portrait medallions on the board, pulsing warm lantern halos on Taverns &amp; Shrines, drifting emerald-teal mire mist, and crisp antique-gold weapon slash arcs with impact sparks — all mobile-optimized and 0% red.",
      ],
    },
    {
      id: "u63", version: "6.7", date: "2026-12-24", title: "OT² 6.7: Daily Tavern Challenge & Skirmish Mutators", tag: "Feature",
      bullets: [
        "New Daily Tavern Challenge tucked inside Play Solo (keeping the Title screen strictly at 5 clean buttons!): every day generates the same seeded challenge for all players with a set Faction, Hero Class, Opponent, Table Size, Difficulty, and 1–2 active Mutators.",
        "Track your Daily Streak, Best Streak, Total Daily Wins, and Today's High Score — plus live Play Solo badge ('Today's Ready' / '✓ Cleared · Streak N') and full Manual Save/Load slot support.",
        "5 Selectable Match Mutators now live right beside the Map Size selector in both Versus Computer and Skirmish: Gold Rush (+40g & +2g mine hauls), Relic Hunt (+2 extra Relic Guardians), Fogless Blitz (full map revealed Turn 1), Ironclad Heroes (both Heroes +8 Max HP & +1 Armor), and Swift March (+1 Move on Turn 1).",
        "Active Mutators persist across Manual Save/Load & Autosave, log cleanly on Turn 1, and stay strictly isolated from Story Campaign and Endless Tavern Run."
      ],
      lesson: "daily-mutators"
    },
    {
      id: "u62", version: "6.6", date: "2026-12-24", title: "OT² 6.6: Story Campaigns for All 8 Factions", tag: "Feature",
      bullets: [
        "Four brand-new 4-chapter Story Campaigns join O'Neill's Tavern Hub — all 8 factions now have their own full campaign (32 chapters total)!",
        "Dwarves — The Deep Anvil: Hold the High Road, escort the Keg Wagon, defend Lantern Isle's smithy, and reclaim the Mother Lode (unlocks Deepforge Ale & Pie and Runed Iron).",
        "Lizardfolk — Scales of the Bayou: Break shackles in the Mire, cross the Sunken Ford, hold Lantern Isle against goblin barges, and claim Tribute of the Deep Marsh (unlocks Bayou Reed Broth and Sunscale Edge).",
        "Dragonborn — Embers of the Old Crown: Kindle Hearthhill's beacon, push through the Thornwood Maze, weather the lake tempest, and seize the Hoard of Ash (unlocks Goldflame Roast and Drakescale Plate).",
        "Goblins — The Midnight Heist: Pull off the Great Cheese Caper, spring your scout from the bog, raid the Thornwood vault-post, and claim the Ultimate Score (unlocks Scavenger's Mystery Skewer and Jagged Tinkering).",
        "All 8 factions share the Tavern Hub's 4×2 selector, Living Trophy Shelf, Tavern Time encounters, and Manual Save/Load slots."
      ],
      lesson: "tavern-hub"
    },
    {
      id: "u61", version: "6.5", date: "2026-12-23", title: "OT² 6.5: Tavern Time — Story Characters, d20 Encounters & Morale", tag: "Feature",
      bullets: [
        "Tavern Time arrives in both Endless Tavern Run and the Story Campaign Tavern Hub — inspired by tabletop D&D, Death Road to Canada, and Oregon Trail!",
        "Meet 5 named O'Neill's Tavern Regulars — Bram the Barkeep, Wren the Ranger, Hilda the Anvil, Pip the Dice-Shark, and Sera the Apothecary — each with Loyalty ranks (0–3) and real battle perks at Trusted (Lv. 2) and Sworn Ally (Lv. 3).",
        "18+ branching Tavern Time encounters between battles with live d20 skill checks (d20 + Hero class & Loyalty bonuses vs DC), Crit / Success / Setback outcomes, and non-repeating encounter cycling.",
        "New Tavern Morale meter (0–100): keep the hearth roaring for +1 Hero Attack, +2 Hero HP, and +15 starting gold, or Buy the Tavern a Round (20g → +15 Morale) whenever spirits dip.",
        "All Morale tiers, Loyalty perks, and encounter rewards carry directly into your next Endless Round or Story Chapter (without duplicating Wren if she is already deployed)."
      ],
      lesson: "tavern-time"
    },
    {
      id: "u60", version: "6.4.1", date: "2026-12-23", title: "OT² 6.4.1: A Cleaner Title Screen", tag: "Polish",
      summary: "The Title screen is trimmed from a wall of buttons to 5 clear choices, with every mode sorted into its own tidy menu. Nothing was removed.",
      items: [
        "<b>5 Top-Level Choices:</b> The Title screen now shows just <b>Play Solo</b>, <b>Multiplayer</b>, <b>Last Call</b>, <b>Load Game</b> and <b>Guide &amp; Settings</b>, so it fits comfortably on a phone without scrolling.",
        "<b>Play Solo:</b> Continue Your Game (when a saved game or online match is waiting), Story Campaign (Tavern Hub), Endless Tavern Run (with its <b>Resume Rd N</b> / <b>Best</b> badge), Versus Computer, Skirmish, Missions and Load Game.",
        "<b>Multiplayer:</b> 1v1 Online, 2v2 Teams and 3v1 Siege.",
        "<b>Last Call:</b> Opens the zombie survival screen directly, as before.",
        "<b>Load Game:</b> Stays right on the Title screen and still shows the gold count of your autosaves and manual save slots.",
        "<b>Guide &amp; Settings:</b> How to Play, Tutorial, Patch Notes (still marked <b>NEW</b> when there is an unread update), Leaderboard and Sound &amp; Music.",
        "<b>Easy Back:</b> Back from a setup, lobby or guide screen returns to the menu you came from, and each new menu has a <b>← Back</b> button to the Title screen.",
      ],
      lesson: "basics", step: 5,
    },
    {
      id: "u59", version: "6.4", date: "2026-12-23", title: "OT² 6.4: Endless Tavern Run (Roguelike Streak Mode)", tag: "New",
      summary: "Push an escalating roguelike streak with any of the 8 factions — carry your Hero XP, held Relics and recruited allies between rounds, draft 1 of 3 Run Boons, upgrade at the Hearth & Smithy, and battle Boss Rounds every 3rd fight!",
      items: [
        "<b>Endless Tavern Run:</b> Launch from the Title screen (showing your active round or Best Streak) or quick-switch straight from the Campaign Tavern Hub header. Pick any of the <b>8 Factions</b> and any Hero Class.",
        "<b>Carry-Over Hero XP, Relics &amp; Allies:</b> Every victory carries your Hero's earned XP and whatever <b>Relic</b> your Hero is holding straight into the next round, alongside recruited 0-supply allies like <b>Wren the Ranger</b>, <b>Dwarf Axeman</b> and <b>Sellsword Captain</b>.",
        "<b>Pick 1 of 3 Run Boons:</b> After every win, draft 1 of 3 Boons (War Chest, Iron Banner, Quickmarch, Sharpened Steel, Arcane Ward, Veteran's Drill, Relic Cache, Extra Forager, or Ally Recruitment).",
        "<b>Hearth &amp; Smithy Between Rounds:</b> Spend Run Gold earned from wins (doubled on Boss Rounds) on next-round Hearth meals (Tavern Stew, Spiced Road Ale, War Feast) and permanent run-long Smithy ranks (Honed Blades, Tempered Mail, Tavern Banner).",
        "<b>Escalating Modifiers &amp; Boss Rounds:</b> Preview your next opponent, board size and modifier — <b>Gold Rush</b>, <b>Relic Hunt</b>, <b>Fogless Blitz</b>, or a <b>★ Boss Round</b> on Grand Realm (19×23) every 3rd round featuring a relic-bearing Boss Hero and Champion escort.",
        "<b>Manual Save &amp; Load Slots:</b> Mid-round Endless Tavern Run matches save and load cleanly in the 4 Manual Save Slots alongside Skirmish, Story Campaign, Missions and Last Call.",
      ],
      lesson: "endless-run", step: 0,
    },
    {
      id: "u58", version: "6.3", date: "2026-12-23", title: "OT² 6.3: Grand Realm, Wandering NPCs & Unit-Held Relics", tag: "New",
      summary: "Play on the new 19×23 Grand Realm frontier, hunt or visit 4 new Neutral NPCs, equip unit-held Relics that drop on death, and march faster with the fixed Spiced Road Ale.",
      items: [
        "<b>Grand Realm Map Size (19×23):</b> Choose <b>Classic</b> or <b>Grand Realm</b> on the Skirmish and Versus Computer setup screens. Grand Realm opens a sprawling 19×23 frontier packed with extra gold mines, ruins and all 4 Neutral NPCs.",
        "<b>Unit-Held Relics &amp; Drop-on-Death Loot:</b> Units can now hold 1 of 6 Relics (<b>Sunforged Blade</b>, <b>Hawk-Eye Scope</b>, <b>Aegis Charm</b>, <b>Haste Draught</b>, <b>Trollblood Vial</b>, <b>Wayfarer Lantern</b>) shown as an antique-gold diamond badge on the piece. When a relic-bearer falls, its relic drops onto the hex as glowing loot for the first unit to step onto it!",
        "<b>4 New Neutral NPCs (non-building):</b> Slay the <b>Relic Guardian</b> to claim the weapon or charm it guards; step next to the peaceful <b>Wandering Peddler</b> to buy held relics, the <b>Hedge Alchemist</b> for permanent tonics or a Healing Salve, or the <b>Wayfarer Sage</b> for a free one-time blessing (+60 Hero XP, 6-hex fog reveal and +2 Armor for 2 turns).",
        "<b>Spiced Road Ale Fix:</b> Ordering Spiced Road Ale in the Tavern Hub now properly preserves its +1 Move bonus through Turn 1 of every Story Chapter (and Arcane Cider preserves its Turn 1 +1 Attack).",
        "<b>Rules v23:</b> All new Relic, Loot and Neutral NPC mechanics are gated to OT² rules v23 so existing v22 saves, Story chapters, Last Call (v19) and live online rooms stay 100% compatible.",
      ],
    },
    {
      id: "u57", version: "6.2.1", date: "2026-12-23", title: "OT² 6.2.1: 3v1 Team Setup Fixed", tag: "Fix",
      bullets: [
        "<b>Pick your 3v1 teams:</b> the <b>3v1 Siege</b> screen now shows all four seats (<b>You</b>, <b>Computer 2</b>, <b>Computer 3</b>, <b>Computer 4</b>), each with <b>Three</b> and <b>Lone</b> buttons, so you choose exactly who fights on the team of three and who is the <b>Lone Champion</b>.",
        "<b>Presets:</b> tap <b>3v1</b> (you + 2 allies vs 1 Lone Champion) or <b>1v3</b> (you solo as the Lone Champion vs 3). Tapping <b>Lone</b> on any seat makes that seat the champion and moves the old champion back to the Three, so the teams always stay three against one.",
        "<b>Play 3v1 here against computers:</b> new Apprentice, Adventurer and Legend buttons on the 3v1 Siege screen start a 3v1 on this device with no online table needed. Save and Load slots work in these games.",
        "<b>Online 3v1 lobby:</b> the host sees the same four-seat team picker in the 3v1 lobby instead of the locked two-and-two 2v2 columns, and the chosen teams are saved into the match for every player.",
        "2v2, 1v1, older 3v1 matches, saved games and online rooms are unchanged (OT² v22 / Last Call v19).",
      ],
      lesson: "teams31", step: 1,
    },
    {
      id: "u56", version: "6.2", date: "2026-12-19", title: "OT² 6.2: A Living Tavern — Wren, Trophy Shelf & Chapter Unlocks", tag: "Campaign",
      bullets: [
        "<b>Wren joins the Tavern:</b> after clearing Elves Chapter 1 (<b>Lanterns in the Mire</b>), <b>Wren the Ranger</b> now sits at the bar in the Tavern Hub with a thank-you round: claim <b>Wren's Three Rounds (+35g &amp; Free Meal)</b> once. Already beat Chapter 1? She is waiting for you now.",
        "<b>Fight alongside Wren:</b> in Elves Chapters 2–4, Wren deploys with your starting band as a named Ranger (14 HP, Range 3, Sight 5) and costs <b>0 supply</b>.",
        "<b>Trophy Shelf:</b> every faction's Tavern Hub (Notice Board &amp; Hero's Table) now shows a Trophy Shelf that fills as you clear Chapters 1–4, plus a one-time <b>Claim Round (+35g)</b> for clearing Chapter 1.",
        "<b>Chapter unlocks:</b> Chapter 1 brings a tavern ally (Humans, Orcs &amp; Undead get <b>+15 starting gold</b> in Chapters 2–4); Chapter 2 unlocks a signature Hearth dish (<b>Moonberry Venison</b> for Elves: +3 Max HP &amp; +1 Move on Turn 1, 35g); Chapter 3 unlocks a Smithy blueprint (<b>Elven Starsteel</b>: +1 Attack for all bows &amp; Hero, 70g); Chapter 4 earns the <b>Campaign Champion</b> crest and a <b>+50g Victory Purse</b> on Chapter 4 replays.",
        "Story Campaign only. Older Tavern Hub saves, saved games, online rooms and rules are untouched (OT² v22 / Last Call v19).",
      ],
      lesson: "tavern-hub", step: 6,
    },
    {
      id: "u55", version: "6.1.1", date: "2026-12-19", title: "OT² 6.1.1: A Fair Fight in the Thornwood Maze", tag: "Campaign",
      bullets: [
        "<b>Fixed enemy garrison on The Thornwood Maze:</b> in no-Tavern raid chapters (<b>The Thornwood Closes</b> and the other Thornwood Maze chapters), the enemy no longer trains troops, builds towers or upgrades its hall. They start with a set garrison of 6 (7 on Legend) beside the Barrow Spire, so every foe you drop stays down.",
        "<b>SPIRE Objective Beacon:</b> the Barrow Spire now shows the pulsing antique-gold <b>SPIRE</b> beacon, visible through the fog of war.",
        "Updated objective text: neither side can train or build, so hire sellswords at the inn.",
        "Older saves, online rooms and rules are untouched (OT² v22 / Last Call v19).",
      ],
      lesson: "tavern-hub", step: 3,
    },
    {
      id: "u54", version: "6.1", date: "2026-12-19", title: "OT² 6.1: Save & Load Buttons for Every Game", tag: "Feature",
      bullets: [
        "<b>Save &amp; Load in every game:</b> gold <b>Save</b> and <b>Load</b> buttons now sit just under the top bar during play in Skirmish, Versus Computer, Story Campaign, Missions and Last Call (also in the pause menu).",
        "<b>4 save slots + Autosave:</b> <b>Save</b> lets you pick Slot 1–4 (it asks before overwriting). <b>Load</b> lists your <b>Autosave</b> plus all 4 slots, each showing the mode, chapter or match, turn and time saved, with <b>Load</b> and <b>Clear</b>.",
        "<b>Load from anywhere:</b> a <b>Load Game</b> button on the title screen and the Last Call screen (with a count of saved games), and a <b>Load</b> button in the Tavern Hub header when a save exists. Loading switches cleanly between Fantasy and Last Call.",
        "Online rooms keep saving to the live room. Older saves, online rooms and rules are untouched (OT² v22 / Last Call v19).",
      ],
      lesson: "save-load", step: 0,
    },
    {
      id: "u53", version: "6.0.2", date: "2026-12-19", title: "OT² 6.0.2: Mire Gold Mines & Campaign Objective Beacons", tag: "Campaign",
      bullets: [
        "<b>Gold near the Moonwell:</b> Mire of Lost Lanterns (Elves Chapter 1, <b>Lanterns in the Mire</b>) now has <b>2 gold mines right beside your home base</b>, 2–3 hexes from the Moonwell on dry ground, so your Forager can start gathering gold on turn 1 instead of trekking through the marsh.",
        "<b>Campaign Objective Beacons:</b> mission targets now shine through the fog of war with a pulsing antique-gold ring, a small gold diamond lantern and a gold-lettered tag: <b>WREN</b> on her cage, then <b>RETURN</b> on your Tavern / Moonwell once she is free; <b>WAYSTONE</b> for the Supply Cart; <b>BEACON</b> on the center hill in hold missions; and <b>TROLL KING</b> on the Moss Troll King.",
        "Saved games, online rooms and rules are untouched (OT² v22 / Last Call v19).",
      ],
      lesson: "tavern-hub", step: 4,
    },
    {
      id: "u52", version: "6.0.1", date: "2026-12-18", title: "OT² 6.0.1: Start Chapter — Tavern Hub Quick-Start", tag: "Polish",
      bullets: [
        "<b>Start Chapter:</b> The Notice Board's <b>March Out</b> button is now clearly labeled <b>Start Chapter</b> (cleared chapters still say <b>Replay Chapter</b>).",
        "<b>Top quick-start button:</b> A big antique-gold <b>Start Chapter N</b> button now sits right at the top of the Tavern Hub, under the campaign title, showing the chapter name — visible without scrolling on your phone from any of the 4 stations (Notice Board, Hearth &amp; Bar, Smithy Bench, Hero's Table). Once every chapter of a faction is cleared it reads <b>Replay Chapter N</b>.",
      ],
      lesson: "tavern-hub", step: 1,
    },
    {
      id: "u51", version: "6.0", date: "2026-12-18", title: "OT² 6.0: Story Campaign — O'Neill's Tavern Hub", tag: "Campaign",
      bullets: [
        "<b>O'Neill's Tavern Hub:</b> Rebuilt the Story Campaign around an interactive, hand-painted Tavern Hub between missions for every faction, complete with Campaign Gold, Tavern Renown ranks, star medals, and a post-battle Tavern Return Debrief.",
        "<b>Notice Board:</b> Track all 4 faction chapters with par turns, 1–3 star medals (Victory, Quick Clear, Low Casualties), gold previews, and instant chapter replays.",
        "<b>Chef O'Neill's Hearth &amp; Bar:</b> Order 1 pre-mission meal or round before starting the chapter — Hearty Tavern Stew (+3 Max HP), Spiced Road Ale (+1 Move Turn 1), Iron Rations (+25 Gold &amp; +8 Provisions), Lucky Pint (+1 to hit on first attack), or Arcane Cider (+20 Hero XP &amp; +1 Attack Turn 1).",
        "<b>Smithy Bench (Permanent Campaign Upgrades):</b> Spend Campaign Gold on 5 multi-rank upgrades — Tempered Steel, Reinforced Shields, Veteran Quarters, Quartermaster's Ledger, and Tavern Banner — strictly isolated to Story Campaign chapters.",
        "<b>Hero's Table &amp; Tavern Regulars:</b> Pick your Campaign Hero's class (and Mage Element), carry Hero XP across chapters, and hear chapter-reactive tips from O'Neill's regulars. Existing Story progress migrates automatically with retroactive starter gold!",
      ],
      lesson: "tavern-hub",
    },
    {
      id: "u50", version: "5.5", date: "2026-12-18", title: "OT² 5.5: The Moss Troll Returns to the Center", tag: "Rules",
      bullets: [
        "<b>The Na'Coby removed (OT² rules v22):</b> The Na'Coby no longer spawns or roams on new OT² tables — no more venom claims, unkillable wanderers, or surprise conversions.",
        "<b>Center Moss Troll restored:</b> the classic <b>Moss Troll</b> (32 HP, AC 13, weak to Fire) is back where he belongs right on <b>The Mother Lode</b> (+15 gold/turn) in the exact center of the map. Bring him down for <b>45 gold</b>, <b>90 hero XP</b>, and <b>The Troll's Boon</b> lasting army blessing.",
        "<b>Modern OT² features intact:</b> Roadside Taverns, Tavern tiers, Buy a Round, Tavern Brawl, Overwatch, Mage Element Specialization, 5.4 hand-painted terrain, 5.4.1 fast loads, and 5.4.2 smooth battles stay untouched. Last Call stays on rules v19, and older saved games/rooms keep their original rules. Ben Hameen was retired from new games in 7.9.6.",
      ],
      lesson: "wanderers",
    },
    {
      id: "u49", version: "5.4.2", date: "2026-12-18", title: "OT² 5.4.2: Silky-Smooth Battle Sequences on Phones", tag: "Fix",
      bullets: [
        "<b>Paused background board during battles:</b> the world-map renderer now pauses cleanly while a battle action sequence is on screen and resumes the instant it closes, freeing full mobile CPU/GPU power for the fight.",
        "<b>Pre-baked sprites, HUD plates, glows &amp; backdrops:</b> unit stances (including turned figures and dash afterimages), ground shadows, HUD nameplates, vignettes, and soft particle glows are now pre-baked into cached sprites instead of rebuilt with gradients and blurs every frame.",
        "<b>Snappier hit-stop &amp; mobile compositor polish:</b> tuned impact hit-stop beats to stay punchy without feeling like a freeze, clamped frame jumps on battle open, and promoted the battle canvas cleanly on Android Chrome.",
        "All 5.3 battle intensity (slashes, shockwaves, muzzle flashes, green ichor, crit letterbox &amp; zoom), 5.4 hand-painted terrain, 5.4.1 fast loads, and 5.3.1 smooth audio stay 100% intact. Rules stay OT² v21 / Last Call v19.",
      ],
      lesson: "board",
    },
    {
      id: "u48", version: "5.4.1", date: "2026-12-18", title: "OT² 5.4.1: Faster Load Times & Smoother Mobile Play", tag: "Fix",
      bullets: [
        "<b>Dramatically faster startup &amp; board launch:</b> eliminated a heavy software blur pass while building the onyx table slab, cached the static slab, and stopped blocking the title screen on in-game sprites and external online scripts (Supabase realtime now loads only when you join an online room).",
        "<b>Lighter mobile downloads:</b> terrain textures, prop atlases, and battle backdrops now lazy-load for your active mode (OT² or Last Call) instead of downloading everything up front, phones load the right Retina hero image once, and terrain tiles are freshly optimized for quick mobile decoding.",
        "<b>Silky-smooth panning &amp; tapping on phones:</b> cropped board redraws to the visible camera viewport, removed expensive per-frame software drop-shadow blurs on units and buildings, lightened the waving Tavern flag pass, viewport-culled water shimmer, and cached HUD dock measurements during drag.",
        "All 5.4 hand-painted terrain, units and HUD art plus 5.3.1 smooth phone audio stay 100% intact. Rules stay OT² v21 / Last Call v19.",
      ],
      lesson: "board",
    },
    {
      id: "u47", version: "5.4", date: "2026-12-17", title: "OT² 5.4: Hand-Painted World Map & Deluxe Tabletop Overhaul", tag: "Art",
      bullets: [
        "<b>Hand-painted seamless world-map terrain:</b> replaced flat procedural canvas noise with 12 custom-painted WebP battle-mat textures (sunlit emerald meadow, mossy woodland, crystalline water, misty marsh, highland hills, carved flagstones, golden wheat fields, plus Louisiana blacktop, bayou water, cypress swamp, levee & overgrown lots in Last Call) blended seamlessly across adjacent hexes.",
        "<b>Carved shoreline & cliff bevels + refined antique-gold grid:</b> elevated hills, mines and levees now read as carved tabletop blocks with delicate etched antique-gold hex hairlines so the painted world map breathes.",
        "<b>Clean Tavern lantern lighting:</b> eliminated the blown-out white glare on Last Call's O'Neill's Tavern porch — warm antique-gold lantern light keeps painted buildings razor-sharp.",
        "<b>Heroic miniatures & engraved medallion rings:</b> units stand slightly larger and crisper on phones with refined antique-gold & emerald medallion rings instead of thick bright halos.",
        "<b>Deluxe tactical RPG HUD & sleek glass toasts:</b> layered brushed-emerald and antique-gold framing, compact semi-translucent log toasts, and tighter mobile dock padding so more of the painted map shines on phones.",
      ],
      lesson: "board",
    },
    {
      id: "u46", version: "5.3.1", date: "2026-12-17", title: "OT² 5.3.1: Smooth Sound & Smoother Play on Phones", tag: "Fix",
      bullets: [
        "<b>Fixed choppy, stuttering sound on Android phones:</b> the audio engine now asks the phone for a safe playback buffer instead of the smallest possible one, so music and sound effects stop crackling when the screen is busy.",
        "<b>Music keeps its beat under load:</b> notes are now prepared further ahead (0.75 s instead of 0.4 s) and checked more often, and if the phone stalls for a long moment the music carries on in time instead of bunching notes together.",
        "<b>Lighter reverb and cleaner sound on phones:</b> a shorter hall reverb on mobile, finished sounds are cleaned up right away, huge bursts of battle sounds are capped, and a soft limiter keeps loud crits and drum hits from clipping.",
        "<b>Smoother board on phones:</b> sunbeams and the glowing halos around ready units, Taverns and Heroes are now painted once and reused every frame, and phone screens draw the board at a lighter pixel density, so frames finish faster and the sound stays steady. The 5.3 look, Overwatch and Mage elements are unchanged.",
        "Tip: if a phone still struggles, <b>Settings → Graphics: Reduced</b> turns off moving particles and light effects for the lightest load.",
      ],
      lesson: "board",
    },
    {
      id: "u45", version: "5.3", date: "2026-12-17", title: "OT² 5.3: High-Intensity Battle Sequences, Bold Board Visuals & Mage Elements", tag: "Feature",
      bullets: [
        "<b>High-intensity battle choreography:</b> wind-up charge auras, melee dash afterimages, true hit-stop freeze-frames on impact, sweeping crescent slash smears, double shockwave rings, ejecting brass shell casings & vivid green ichor bursts in Last Call, heavy screen shake, kinetic slam damage numbers, cinematic letterbox zoom on Crits/Kills, and 50+ mote death dissolves (0% red).",
        "<b>Bold board visuals & action juice:</b> punchier rim-lit unit contrast, unmistakable shimmering Hero halos with rising golden motes, rotating Overwatch target reticles, luminous Tavern & Keep firelight pools, and on-board impact shockwaves & micro-shake.",
        "<b>Mage Element Specialization (OT² rules v21):</b> choose your element (<b>Fire, Frost, Lightning, Holy, or Shadow</b>) up front when creating a Mage Hero in setup or recruiting a Mage at the Tavern/Barracks. Your chosen element locks onto that mage for the match, driving Weaknesses (+25%), Resistances (−25%), odds preview, and elemental VFX.",
        "Rules bump to v21 in OT² (Last Call stays v19). Old v18/v19/v20 saves and rooms remain 100% compatible.",
      ],
      lesson: "mage-elements",
    },
    {
      id: "u44", version: "5.2", date: "2026-12-17", title: "OT² 5.2: Deep Classic-2D Visual Overhaul & XCOM 2-Style Overwatch", tag: "Feature",
      bullets: [
        "<b>Overwatch (OT² rules v20 / Last Call v19):</b> spend a unit's Action to arm <b>Overwatch</b> until your next turn. When an enemy moves into attack range and line of sight, your unit immediately fires a reaction attack at <b>−2</b> (and can stop them mid-move!). Last Call ranged units need 1 Ammo to arm and spend it only if Overwatch fires.",
        "<b>Painted diorama depth:</b> every hex now has beveled 3D-painted tabletop edges, richer multi-layered grass & wildflowers, gleaming gold-mine veins, weathered Last Call cracked asphalt with rain puddles, and dark bayou water with mossy stepping stones and lily pads.",
        "<b>Real-time lighting & atmosphere:</b> warm flickering amber firelight pools spill from Taverns, Keeps, Watchtowers and Last Call streetlamps, with golden daytime sunbeams and drifting bayou/night mist (automatically toned down in <b>Graphics: Reduced</b>).",
        "<b>Sharper, livelier units & battle scenes:</b> high-DPI rim-lit figures, grounded directional cast shadows, metallic antique-gold beveled team medallions, shimmering Hero auras, sleek gold-rimmed HP bars, and cinematic battle frames with impact shockwaves.",
        "Old v18/v19 saves and rooms remain 100% compatible (Overwatch activates in new v20 OT² and v19 Last Call matches).",
      ],
      lesson: "overwatch",
    },
    {
      id: "u43", version: "5.1", date: "2026-12-17", title: "OT² 5.1: A bigger, roomier table in the classic painted style", tag: "Board",
      bullets: [
        "<b>A more spread-out board:</b> every hex is drawn larger and less squashed, and pieces sit a little smaller inside their hex, so there's open painted ground around each one and neighbours no longer crowd each other. The map, the rules and the length of a game are exactly the same.",
        "<b>Classic painted look, sharper:</b> crisp antique-gold hex borders with a dark seam, shoreline foam breathing along the water, and a richer battle-scene frame with a punchier hit.",
        "<b>Phone panel:</b> the bottom panel on portrait phones is capped lower, so more of the table stays in view. It scrolls as before.",
        "Rules stay v19 (Last Call v18). Saves and online rooms carry over unchanged.",
      ],
      lesson: "board",
    },
    {
      id: "u42", version: "5.0.1", date: "2026-12-17", title: "OT² 5.0.1: Back to the classic look", tag: "Art",
      bullets: [
        "Back to the classic look: the 3D board is shelved while we rethink the visual style.",
        "The table looks exactly as it did in 4.4, and <b>Graphics: Full / Reduced</b> has its old name back. Rules, saves and online play are unchanged.",
      ],
    },
    {
      id: "u41", version: "5.0", date: "2026-12-17", title: "OT² 5.0: The Third Dimension (3D beta)", tag: "Art",
      bullets: [
        "<b>A real 3D table.</b> The board, every Tavern and building, and every piece are now 3D models with lighting, soft shadows, moving water and drifting fog-of-war mist. Both OT² and <b>Last Call</b> (ruined town, bayou, moonlit nights with lantern pools) are in 3D.",
        "<b>Pieces come alive:</b> they idle, walk hex to hex along their path, swing, shoot (arrows, gun tracers with muzzle flash, spells), flinch when hit and fall in gold dust (zombies in green ichor). Team rings: emerald for you, lilac for foes, teal for allies, ivory for neutrals.",
        "<b>Camera:</b> drag to pan, pinch or wheel to zoom, twist two fingers (or right-drag, the ⟲ ⟳ buttons, or Q/E) to rotate, two-finger drag up/down to tilt. <b>Whole board</b> and <b>Find my hero</b> work as before.",
        "<b>Graphics: 3D / Classic 2D</b> and <b>3D quality: High / Medium / Low</b> are in the pause menu and Sound &amp; Music. If 3D runs slowly the game lowers quality by itself and then offers Classic 2D. Classic 2D is the board you know, unchanged.",
        "The old <b>Graphics: Full / Reduced</b> switch is now called <b>Effects</b>. Rules, saves and online rooms are exactly the same: this update only changes how the table looks.",
        "This is a <b>beta</b>: wolves are simple low-poly beasts for now, and more models and polish are on the way.",
      ],
    },
    {
      id: "u40", version: "4.4", date: "2026-12-17", title: "OT² 4.4: the Tavern update, and The Na'Coby", tag: "Rules",
      bullets: [
        "<b>The Na'Coby</b> takes Warrior Black Momba's place on new tables. Nobody controls him and nothing can hurt him: every round he <b>roams</b> the table on his own, drifting toward pieces (never into a Tavern), and when he ends next to a piece, or a piece moves next to him, it rolls a d20 (once per piece). <b>1-10 Venom Claim</b>: the piece turns hostile (with a green venom sheen) and fights for him, until you call it home by attacking it and rolling 11-20 (it comes back at half HP). <b>11-20 Na'Coby's Gift</b>: +2 Attack and <b>First Strike</b> for good. Heroes resist the claim but lose half their HP.",
        "<b>Tavern tiers:</b> your Tavern grows from a <b>Roadside Inn</b> to an <b>Alehouse</b> (90 gold, 20 provisions: +6 gold a turn, +30 HP, riders and gryphons) to a <b>Grand Tavern</b> (150 gold, 25 provisions: +8 more gold a turn, +30 HP, recruits arrive as <b>Veterans</b> and your hero's <b>ultimate</b> unlocks). A sign of gold mugs beside each Tavern shows its tier.",
        "<b>Roadside Taverns:</b> two neutral taverns stand mirrored across the middle of every new table, random maps included. Stand on one to take it: +5 gold a turn, three mercenaries to hire (Bouncer, Duelist, Marksman; one hire a turn), and the first time, <b>Rumors</b> lift the fog around it for the round.",
        "<b>Buy a Round:</b> once a match, for 25 gold, everyone within 2 hexes of your Tavern heals 5 and gets +1 Attack and +1 Armor until your next turn. It's in the Tavern's Train tab.",
        "<b>Tavern Brawl:</b> a foe that ends its turn next to your Tavern or a Roadside Tavern you hold takes 2 blunt damage as the regulars throw chairs and mugs. It never finishes a piece off.",
        "<b>Last Call:</b> the Safehouse is now <b>O'Neill's Tavern</b>.",
        "The computer knows all of it: it keeps its hero and best pieces away from The Na'Coby, hunts down its claimed pieces, takes Roadside Taverns, hires there, raises a Grand Tavern when it can spare the gold, and buys a round when its Tavern is under attack.",
        "These are rules v19, so they apply to new games and new online rooms. Saved games and rooms from before keep Warrior Black Momba and the old rules.",
      ],
      lesson: "tavern",
    },
    {
      id: "u39", version: "4.3", date: "2026-12-16", title: "OT² 4.3: a roomier, richer-looking board, and battle scenes with a strike for every damage type", tag: "Graphics",
      bullets: [
        "<b>A roomier board:</b> pieces and buildings now stand a size smaller inside their hex, the table tilts a little more top-down, and the camera opens closer, so neighbours no longer crowd or cover each other. Pinch, drag, <b>+</b> / <b>−</b> and the <b>whole board</b> and <b>find my hero</b> buttons work as before. The map itself is unchanged.",
        "<b>Last Call has its own terrain:</b> cracked asphalt streets with faded lane lines, weedy lots, black bayou water with duckweed, cypress and live-oak swamp hung with Spanish moss, wrecked cars, levees, a scrap yard, a gas station, garden plots and collapsed houses. The roads between them are broken blacktop.",
        "<b>A living board:</b> water ripples and glints, dust motes and amber embers drift by day, fireflies come out at night, and mist rolls across Last Call. A soft hex grid and warm tavern-table light (moonlight in Last Call) frame the table.",
        "<b>Easier-to-read pieces:</b> every piece stands on a team-coloured rim (emerald for you, lilac for foes, teal for allies) with a <b>gold chevron showing which way it faces</b>, even zoomed right out. Health bars are thicker and gold-edged, with quarter ticks.",
        "<b>Battle scenes:</b> the camera pushes in on the attacker as it winds up, and every damage type has its own strike: a gold slash, a piercing star, a <b>blunt</b> shockwave, amber <b>fire</b>, <b>frost</b> shards, a lilac <b>lightning</b> bolt, a <b>holy</b> pillar of light, <b>shadow</b> smoke and green <b>acid</b>. The fallen dissolve into gold dust, or into green ichor for zombies and the undead.",
        "<b>Last Call battles</b> play out in front of their own painted backdrops: the bayou, the old main street, the cypress swamp, the scrap yard and the levee.",
        "<b>New look for menus and panels:</b> consistent emerald-and-antique-gold framing, a faint woven texture and clearer buttons.",
        "<b>Graphics: Full / Reduced</b> (this used to be called Board animations) is in the pause menu and Sound &amp; Music. Reduced turns off the drifting particles, rippling water, bobbing, shake and sparks for older phones, and keeps the grid, the lighting and the rims. Rules are unchanged, so your saves and online tables carry on as before.",
      ],
      lesson: "board",
    },
    {
      id: "u38", version: "4.3 Music", date: "2026-12-16", title: "A fuller soundtrack: new themes, battle music and victory & defeat stingers", tag: "Audio",
      bullets: [
        "<b>Richer arrangements in the same epic fantasy style:</b> the title theme <b>The Hearth and the Tankard</b> and every faction theme keep their melodies, now with fuller strings, deeper cellos and soft choir pads.",
        "<b>Main game:</b> a calm board loop, <b>Roads Between the Keeps</b> (harp, flute, strings and choir), plays through the early turns. From turn 12 your faction's own battle theme takes over, and a battle scene brings in <b>Charge of the Clans</b>, with horns, drums, strings and choir.",
        "<b>Victory and defeat stingers:</b> winning ends on <b>The Table Is Ours</b> and losing on <b>The Lantern Goes Out</b>.",
        "<b>Last Call:</b> an eerie setup theme, <b>Last Call at the Crossroads</b>; a sparse, tense bayou day, <b>Bayou Daylight</b>, with crickets and low drones; and <b>The Horde After Dark</b> at night, which adds drums, choir and horns as the nights go on. Rescue or the cure ends on <b>Rotors Over the Bayou</b>, and being overrun ends on <b>Overrun</b>.",
        "<b>Smooth crossfades</b> between every theme, so the music never cuts off sharply.",
        "<b>Punchier sound effects:</b> gunshots, arrows, sword hits, d20 rolls, coins and building placed.",
        "The <b>Music</b> and <b>Effects</b> sliders and <b>Mute everything</b> work as before and are still saved on this device. Music still starts after your first tap. All music is original and uses the same CC0 instrument samples.",
      ],
      lesson: "board",
    },
    {
      id: "u37", version: "4.2", date: "2026-12-16", title: "OT² 4.2: 19 Last Call classes, troops of every class, the vaccine, and pieces that face each other", tag: "Feature",
      bullets: [
        "<b>New title screen:</b> a symmetrical menu. Versus Computer | Skirmish, Missions | Campaign, then 1v1 Online | 2v2 Teams | 3v1 Siege, then Last Call: Zombie Mode, Continue Your Game, How to Play | Tutorial, Patch Notes | Leaderboard and Sound &amp; Music. Play modes are gold, everything else is emerald.",
        "<b>Attacker and defender always face each other</b>, on the board and in battle scenes, in the regular game and in Last Call. Side-facing figures are mirrored, and front-facing figures now turn toward their target instead of staring out.",
        "<b>Shots match the weapon:</b> guns fire with a muzzle flash, a fast gold tracer and a gunshot. Bows loose arrows, Spitters spit green acid, and thrown explosives (molotovs, pipe bombs, dynamite) arc through the air and blow up.",
        "<b>Turrets stay until destroyed.</b> The Artificer's Clockwork Turret and Last Call sentry turrets no longer expire. Instead they have a cooldown (5 turns for a hero, 6 for a Mechanic troop) and a limit (2 for a hero, 1 per Mechanic troop; a new one replaces the oldest). New games and rooms only.",
        "<b>Last Call: 19 classes.</b> New: <b>Sniper</b>, <b>Demolition</b>, <b>Surgeon</b>, <b>K9 Handler</b>, <b>Riot Cop</b>, <b>Lumberjack</b>, <b>Swamp Guide</b>, <b>Scientist</b>, <b>Electrician</b>, <b>Trucker</b> and <b>Farmer</b>, each with painted art.",
        "<b>Every class is a troop.</b> The class you pick at setup is your <b>hero</b>, the elite version with 5 moves and levels. O'Neill's Tavern can recruit <b>any</b> of the 19 classes as a troop with a simpler kit (1 to 3 moves), for scrap and food. Snipers need a Watchtower; Demolition and the Pickup need the Workshop.",
        "<b>Hidden bites:</b> when a zombie wounds someone you see a <b>?</b>, not a bite count. A Medic or Surgeon next to them, a police dog's nose, or the fever on the last turn shows whether it was a bite. Cure kits and amputation only work on a bite you've found.",
        "<b>Amputation:</b> a Surgeon can cut a found bite out for good. A d20 roll decides: 1-10 a leg (-2 move for life, a peg-leg badge), 11-20 an arm (-1 or -2 attack for life, a sling badge).",
        "<b>The vaccine, a third way to win:</b> build a Field Lab near O'Neill's Tavern and keep a Scientist next to it. Each turn of research costs 2 fuel and 3 food; 10 research and the cure is yours. While a Scientist lives, cure kits are cheaper.",
        "<b>New tools:</b> the Riot Cop's Shield Wall stops the dead from slipping past him, the Swamp Guide wades bayou water, the K9's dog sniffs out bites and lurking zombies, the Pickup carries 2 survivors and runs the dead down, Demolition blasts clear wrecked cars (and hurt friends too), the Electrician strings electric fences that burn fuel at night, and the Farmer plants Farm Plots for food.",
        "The AI ally now recruits a sensible mix of classes. Old 4.1 Last Call saves keep their old rules and troops; everything new applies to new games (rules v18). Regular saves, missions and online rooms that started before 4.2 play exactly as before.",
      ],
      lesson: "lastcall",
    },
    {
      id: "u36", version: "4.1", date: "2026-12-16", title: "OT²: Last Call, a zombie survival mode", tag: "Feature",
      bullets: [
        "<b>Last Call: Zombie Mode</b> has its own button on the title screen. The power is out across the parish, the dead are walking and O'Neills is O'Neill's Tavern. Hold out until dawn.",
        "<b>8 survivor classes</b> instead of races: Soldier, Medic, Mechanic, Scavenger, Hunter, Firefighter, Preacher and <b>Chef</b>. Each one is a hero with 5 moves, and each gives every troop a perk (ammo discipline, bite triage, cheap barricades, bonus loot, longer bows, fireproof gear, night prayers, comfort food).",
        "<b>The Chef cooks:</b> Bayou Gumbo heals the crew and holds back bites, Jambalaya gives everyone +2 damage, Café Noir &amp; Beignets give +2 to hit and +1 move, a Crawfish Boil gives +10 food and Well Fed armor, and Chef's Kiss lands a guaranteed critical.",
        "<b>New resources:</b> Scrap and Food replace gold and provisions, plus <b>Fuel</b> (the generator at night and the Radio Tower) and <b>Ammo</b> (every ranged shot). Cure kits stop a bite. Scavenge sites around town give all of them on a d20, and sometimes something is waiting inside.",
        "<b>Day and night:</b> 3 day turns, then 2 night turns. The top bar shows the sun or moon and the night number. At night the horde comes in from the edges of the map and grows every night, the board goes dark, and the lanterns come on if you have fuel.",
        "<b>The horde:</b> Walkers, Runners, Brutes (they smash barricades), green-acid Spitters and Screamers (they call more of the dead). They take extra damage from Blunt, Fire and Holy, and resist Piercing and Slashing. A bitten survivor turns in 3 turns unless a Medic or a cure kit reaches it first.",
        "<b>Survivor buildings:</b> O'Neill's Tavern (lose it and you lose), the Workshop (Armor, Attack and Resistance upgrades), the Pantry, Barricades, the Watchtower and the <b>Radio Tower</b>. Fuel it for 4 turns and the rescue chopper lands 2 turns later.",
        "<b>Win</b> by surviving 5, 7 or 10 nights, or by getting rescued. <b>Lose</b> if O'Neill's Tavern falls or every survivor is gone. The stats and end screens track zombies slain, nights survived, bitten and turned, resources scavenged and meals cooked.",
        "<b>Solo or co-op:</b> play alone, with an AI ally, or hot-seat with a friend on the same screen. The map is the handmade <b>Bayou Crossroads</b> or a random town.",
        "Last Call keeps its own save slot, so your regular game's save is never touched. It is a new mode (rules v17); regular tables, saves and online rooms play exactly as before.",
      ],
      lesson: "lastcall",
    },
    {
      id: "u35", version: "4.0", date: "2026-12-16", title: "OT² 4.0: wanderers, damage types, Smithy upgrades, 3v1 & match stats", tag: "Rules",
      bullets: [
        "<b>2v2 fix:</b> the host's turn could be skipped when a computer seat played just before them (no income, pieces still spent). The host now starts their turn properly every round.",
        "<b>Pieces face each other:</b> in battle scenes and on the board, attacker and defender turn to face each other, and pieces turn toward where they walk.",
        "<b>New art:</b> the Smithy and the Larder are now painted tavern miniatures, and the Larder has a new name: the <b>Provision Cellar</b> (same +6 supply and +3 provisions).",
        "<b>Match Stats:</b> tap the new bars button in the top bar (or <b>Match Stats</b> in the pause menu) for units raised, gold earned and spent, foes slain, units lost, buildings raised and razed, damage dealt and more, for every seat.",
        "<b>A proper end screen:</b> a winner banner, a stat card for every army, and Tavern honours: Most Kills, Richest Purse, Drill Sergeant, Master Mason, Heaviest Hitter and Ironhide.",
        "<b>3v1 Siege:</b> a new title button. Three seats gang up on one <b>Lone Champion</b>, who gets <b>double income, +120 gold, extra guards and +40 keep HP</b> to make it a fair fight. Works with computers in empty seats.",
        "<b>Ben Hameen:</b> an invisible wanderer near the middle of the table. Step next to him and roll a d20: <b>1-10</b> your piece vanishes, <b>11-20</b> you pick a blessing for your whole army (Defense, Health, Attack or Crit). Then he slips away. Retired from new games in 7.9.6; older saves and rooms keep this encounter.",
        "<b>Warrior Black Momba:</b> a champion who roams the middle, always a little stronger than the strongest piece on the table. Slay him and he <b>joins your army</b>; if he falls, respawn him at your Tavern for <b>100 gold</b>. The Moss Troll and Momba now start on either side of the center.",
        "<b>Damage types:</b> every attack is Slashing, Piercing, Blunt or Magic (Fire, Frost, Lightning, Holy, Shadow). Units resist some (<b>-25%</b>, shown as <b>Resisted</b>) and are weak to others (<b>+25%</b>, <b>Weak!</b>). Plate resists slashing but dents to blunt, the undead fear holy light, trolls hate fire.",
        "<b>Smithy upgrades:</b> with a Smithy built, the Tavern's Build tab sells per-troop upgrades in three tiers: <b>Attack</b>, <b>Armor</b> (each hit deals less) and a <b>Ward</b> against the damage type you choose. The computer buys them too.",
        "Rules v16: new tables and new online rooms only. Old saves and rooms play exactly as before.",
      ],
      lesson: "wanderers",
    },
    {
      id: "u34", version: "u34", date: "2026-12-10", title: "Board juice & combat feel", tag: "Polish",
      bullets: [
        "<b>The board is alive:</b> every piece breathes with a tiny, out-of-step bob (flyers and Heroes a little livelier). A piece that has <b>acted</b> holds perfectly still, so you can see at a glance who can still move.",
        "<b>Smooth walking:</b> units hop hex to hex with little gold dust puffs, for your moves, the computer's and online players'.",
        "<b>Weighty hits:</b> a brief hit-stop on crits and kills, a small damped screen shake that grows with the blow, sparks and a slash arc, and a shimmer when a piece falls. Battle scenes freeze for a beat on big hits too.",
        "<b>Floating numbers:</b> <b>-8</b>, <b>CRIT -14!</b>, <b>+6</b> heals, <b>+25g</b> plunder, <b>MISS</b> and <b>BLOCKED</b> rise over the hex in gold, ivory, emerald and lilac, with coins on plunder and a shimmer on heals and buffs.",
        "<b>New setting:</b> <b>Board animations: Full / Reduced</b> in the pause menu and Sound &amp; Music. Reduced turns off bobbing, hopping, hit-stop, shake and sparks (numbers stay, held still). It starts on Reduced if your device asks for reduced motion.",
        "Looks only: no rules, saves or online tables change.",
      ],
      lesson: "board", step: 4,
    },
    {
      id: "u33", version: "u33", date: "2026-12-09", title: "1v1 and 2v2 get their own doors; everyone picks race & hero", tag: "Fix",
      bullets: [
        "<b>Fix:</b> opening a host's invite link used to seat you at once as a default Humans Warrior with no way to choose. It now opens the <b>Join a match</b> screen with the code filled in, so you pick your <b>race</b>, <b>hero</b> (all eight classes) and <b>clan / army name</b> first, then tap <b>Join table</b>.",
        "New title buttons: <b>1v1 Online</b> and <b>2v2 Teams</b>. 2v2 now has its own <b>Team Battle</b> screen (create a table, join with a code, pick your race, hero and clan name) instead of hiding inside the 1v1 screen.",
        "Inside a 2v2 lobby every seat can change its race, hero and clan name while the table fills. Yours locks in when your first turn starts.",
        "Works for all eight races and all eight heroes, in 1v1 and 2v2. Saved games and open tables are unchanged.",
      ],
      lesson: "teams",
    },
    {
      id: "u32", version: "u32", date: "2026-12-09", title: "Patch Notes & a step-by-step Tutorial", tag: "Guide",
      bullets: [
        "New <b>Patch Notes</b> book on the title screen and in the pause menu, newest first.",
        "New <b>Tutorial</b>: eight chapters with step-by-step cards, Previous/Next, progress and NEW badges for fresh features.",
        "Each patch note can jump straight to its lesson with <b>Learn how</b>.",
        "<b>Jump into Practice Match</b> starts a gentle Apprentice skirmish right from the Tutorial.",
      ],
      lesson: "basics",
    },
    {
      id: "u31", version: "u31", date: "2026-12-09", title: "Four new hero classes for every race", tag: "Heroes",
      bullets: [
        "<b>Bard</b>: range 2 songs. Inspire lets an ally act again; Rallying Ballad, Quickstep March, Dissonant Chord and a healing Grand Finale.",
        "<b>Rogue</b>: move 5, crits on 18+. Backstab, Vanish into stealth, Pilfer gold, Smoke Bomb and Assassinate.",
        "<b>Summoner</b>: calls Spirit Wolves and a Stone Golem (no supply), Hex of Frailty, Soul Link and Spirit Storm.",
        "<b>Artificer</b>: Clockwork Turret, Field Repair, hidden Snare Traps, Alchemist's Bomb and Overdrive.",
        "32 painted hero miniatures, an 8-class picker, and the computer plays every class (rules v15; old saves unchanged).",
      ],
      lesson: "heroes", step: 3,
    },
    {
      id: "u30", version: "u30", date: "2026-12-09", title: "Epic tavern, your O'Neills flag & Clan / Army names", tag: "Feature",
      bullets: [
        "A framed painting of the two-story O'Neills tavern, banner over the balcony, now greets you on the title screen.",
        "Your Tavern on the board is a painted tavern miniature flying a waving <b>O'Neills On Wheels</b> flag, in battle scenes too.",
        "New optional <b>Clan / Army name</b> fields on setup, Skirmish, Missions, 1v1, 2v2 and Join.",
        "Your name shows on a plate over your Tavern, in the side panel, turn banners, battle cards and results. Blank uses the faction's name.",
      ],
      lesson: "online",
    },
    {
      id: "u29", version: "u29", date: "2026-12-09", title: "Bigger tabletop board, smooth zoom & pan", tag: "Board",
      bullets: [
        "The table opens up close around your Tavern: about 2.1x the whole-board view on desktop and 2.8x on phones.",
        "Zoom all the way from the whole board to close-up miniatures, with a sharper board so pieces stay crisp.",
        "Mouse wheel and pinch zoom on your cursor or fingers; drag to pan; new <b>whole board / back to the table</b> button.",
        "Keyboard <b>+</b> <b>−</b> <b>0</b> and arrows/WASD; controller LT/RT zoom, right stick pans, R3 whole board.",
        "The camera no longer jumps to enemy moves hidden in the fog.",
      ],
      lesson: "board",
    },
    {
      id: "u28", version: "u28", date: "2026-12-09", title: "Lizardfolk, Dragonborn & Goblins join the table", tag: "Faction",
      bullets: [
        "<b>Lizardfolk (The Mireborn)</b>: wade through water, +2 Armor and healing near water, poison darts. Tower: Venom Totem.",
        "<b>Dragonborn (The Drakeguard)</b>: +4 HP, +1 Armor, splash breath on hits, but pricier troops. Tower: Storm Obelisk.",
        "<b>Goblins (The Tinker Guild)</b>: +1 move, cheap swarms (+4 supply), every hit steals gold. Tower: Spark Coil.",
        "Painted miniatures and three new battle themes; the faction picker is now a 4x2 grid (rules v14).",
      ],
      lesson: "factions", step: 2,
    },
    {
      id: "u27", version: "u27", date: "2026-12-09", title: "The Dwarves: Ironhearth Clan", tag: "Faction",
      bullets: [
        "Fifth faction. Dwarf Miners carry 40 and dig +3; buildings cost 20% less with 20% more HP.",
        "Farmsteads rise in a single turn.",
        "<b>Forge Bastion</b> tower: fires a bolt and repairs your buildings next to it.",
        "Painted dwarf miniatures and the <i>Anvils of the Deep</i> theme (rules v13).",
      ],
      lesson: "factions", step: 1,
    },
    {
      id: "u26", version: "u26", date: "2026-12-09", title: "Sculpted painted hills", tag: "Art",
      bullets: [
        "Hills are now painted mounds right on the battle mat, no cliff pedestal.",
        "Pieces stand on the crest so high ground is easy to read.",
      ],
      lesson: "combat", step: 3,
    },
    {
      id: "u25", version: "u25", date: "2026-12-09", title: "1v1 join fixes", tag: "Fix",
      bullets: [
        "A guest's lobby no longer looks like a hosting screen; new <b>Leave table</b> button.",
        "Paste a full invite link or a messy code and it still joins; clearer join errors and a busy state.",
      ],
      lesson: "online",
    },
    {
      id: "u24", version: "u24", date: "2026-12-09", title: "Tactics update: Barracks, Combat Preview, counters & Polearms", tag: "Rules",
      bullets: [
        "Supply cap 50 on new tables, and each Larder (now the Provision Cellar) adds +6.",
        "<b>Barracks</b>: a forward muster hall a Forager can raise (up to 2).",
        "<b>Combat Preview</b> shows hit chance and damage before you swing.",
        "<b>Counterattacks</b> at −2 to hit, and a 1-in-5 <b>Parry</b> for shield and heavy troops.",
        "<b>Polearms</b> strike 2 hexes away and hit Riders for +3.",
        "Slay the Moss Troll to pick one of four lasting <b>Boons</b> (rules v12).",
      ],
      lesson: "combat", step: 1,
    },
    {
      id: "u23", version: "u23", date: "2026-12-09", title: "Painted terrain landmarks", tag: "Art",
      bullets: [
        "Painted miniature landmarks, a blended flocked battle mat, resin water and worn footpaths between Tavern, mines and farms.",
      ],
    },
    {
      id: "u22", version: "u22", date: "2026-12-09", title: "3D tabletop diorama board", tag: "Board",
      bullets: [
        "The map is now a tilted tabletop diorama with raised blocks, props and mist.",
        "Miniatures stand on tilted bases that match the board.",
      ],
      lesson: "board",
    },
    {
      id: "u21", version: "u21", date: "2026-12-09", title: "Faction defense towers", tag: "Rules",
      bullets: [
        "Foragers can raise their people's own tower that fires on its own at the end of your turn.",
        "Ballista Keep (Humans), Thornspire (Elves), War Drum Tower (Orcs), Bone Spire (Undead) (rules v11).",
      ],
      lesson: "buildings", step: 2,
    },
    {
      id: "rename", version: "Rename", date: "2026-12-05", title: "Welcome to O'Neills Tavern Tactics", tag: "Feature",
      bullets: [
        "The game is now <b>O'Neills Tavern Tactics</b> with its own home at /tavern-tactics/ (old links redirect).",
        "A shareable trailer with the new title.",
      ],
    },
    {
      id: "u20", version: "u20", date: "2026-12-05", title: "Elf Ranger hero reaches range 4", tag: "Rules",
      bullets: ["Elf heroes with the Ranger class shoot at range 4 on new games (rules v10)."],
      lesson: "heroes",
    },
    {
      id: "u17-19", version: "u17–u19", date: "2026-12-05", title: "Painted miniatures & battle scenes", tag: "Art",
      bullets: [
        "Painted miniature figures and a unit info card.",
        "Short painted battle scenes play when two pieces fight, and the d20 tumbles inside the scene before the swing.",
        "Scene settings: on, key fights only, or off, plus scene speed.",
      ],
      lesson: "combat",
    },
    {
      id: "u16", version: "u16", date: "2026-12-05", title: "New orchestral music", tag: "Feature",
      bullets: ["Original tavern and faction themes with real instrument samples, a choir and hall reverb."],
    },
    {
      id: "ranked", version: "Stage 7", date: "2026-12-05", title: "Ranked 1v1 & the Tavern Ladder", tag: "Online",
      bullets: [
        "Opt-in Ranked 1v1 with a rating and a three-month season ladder.",
        "Badges: Copper Mug, Brass Tankard (1150), Silver Tap (1275), Golden Keg (1400).",
      ],
      lesson: "online", step: 2,
    },
    {
      id: "campaign", version: "Stage 6", date: "2026-12-05", title: "Campaign: four faction chapters", tag: "Feature",
      bullets: ["A story campaign told between battles, four chapters for each faction, saved on your device (rules v8)."],
    },
    {
      id: "upgrades", version: "Stage 5", date: "2026-12-05", title: "Tavern upgrades per faction", tag: "Rules",
      bullets: ["Each faction can upgrade its Tavern with its own kitchen, brewery, stage and oven bonuses."],
      lesson: "buildings",
    },
    {
      id: "weather", version: "Stage 4", date: "2026-12-05", title: "Day, night & weather", tag: "Rules",
      bullets: [
        "Conditions change every 3 turns: two blocks of day, then one of night; weather can be clear, rain or fog.",
        "Each faction gets its own bonuses and penalties, with a forecast in the top bar (rules v7).",
        "Turn day/night and weather on or off for each table.",
      ],
      lesson: "daynight",
    },
    {
      id: "pad", version: "Controller", date: "2026-12-05", title: "Game controller support", tag: "Feature",
      bullets: ["Play with a gamepad: hex cursor, A/B/X/Y, bumpers, Start, and on-screen button hints."],
      lesson: "board", step: 3,
    },
    {
      id: "fairai", version: "Rules v6", date: "2026-12-05", title: "A fair computer opponent", tag: "Rules",
      bullets: ["The computer only sees what its pieces see, remembers what it saw and sends scouts; factions rebalanced."],
    },
    {
      id: "u7", version: "u7", date: "2026-12-05", title: "Sound & music", tag: "Feature",
      bullets: ["Tavern theme and faction battle themes, new sound effects, volume sliders, mute and credits."],
    },
    {
      id: "factions", version: "Rules v5", date: "2026-12-05", title: "Factions, hero classes & bigger rosters", tag: "Rules",
      bullets: [
        "Pick Humans, Elves, Orcs or Undead, each with its own perk and names.",
        "Pick a hero class: Warrior, Ranger, Mage or Healer.",
        "Nine-piece rosters with Great Hall and Smithy tiers, Undo, and move/action pips.",
      ],
      lesson: "factions",
    },
    {
      id: "skirmish", version: "Skirmish", date: "2026-12-05", title: "Skirmish quick mode", tag: "Feature",
      bullets: ["A small 11x15 table with an 18-turn cap and a score finish, plus the Ready-unit tracker."],
      lesson: "basics", step: 3,
    },
    {
      id: "missions", version: "Rules v3–v4", date: "2026-12-04", title: "Missions, neutral camps & troop levels", tag: "Feature",
      bullets: ["Six solo missions with stars, neutral camps on the map, and troops that level up and learn moves."],
      lesson: "heroes",
    },
    {
      id: "v2", version: "Rules v2", date: "2026-12-04", title: "Foragers, cooks, walls & watchtowers", tag: "Rules",
      bullets: ["Foragers gather and build, Hearth Cooks heal, Stone Walls and climb-in Watchtowers, bigger tables."],
      lesson: "buildings",
    },
    {
      id: "2v2", version: "Online", date: "2026-12-03", title: "Online 1v1 & 2v2", tag: "Online",
      bullets: ["Play on two phones, or two against two on four, with shared team vision and computer seats."],
      lesson: "online", step: 1,
    },
    {
      id: "launch", version: "Launch", date: "2026-12-03", title: "The doors open", tag: "Feature",
      bullets: ["The first tabletop skirmish on the black onyx table. Adventurers eat here."],
      lesson: "basics",
    },
  ];

  const TUTORIAL_LESSONS = [
    {
      id: "mage-elements", icon: "act-staff", title: "Mage Elements & High-Impact Combat", blurb: "Specialize mages up front to exploit enemy weaknesses", added: "u45",
      steps: [
        { title: "Choose your Mage's element up front (5.3)", added: "u45", body: "In OT² (rules v21), whenever you pick a <b>Mage Hero</b> in match setup or recruit a <b>Mage</b> at your Tavern or Barracks, choose one of five elements up front: <b>Fire, Frost, Lightning, Holy, or Shadow</b>.", tip: "That mage is locked into your chosen element for the entire match — counter your foe's faction weaknesses for +25% damage!" },
        { title: "High-intensity battles & board pop", added: "u45", body: "Every clash now features wind-up energy charges, dash afterimages, heavy hit-stop impacts, sweeping slash & elemental bursts, and cinematic letterbox zooms on Crits and Killing Blows — plus luminous Tavern firelight and Hero halos on the board.", tip: "You can still switch to Graphics: Reduced in the pause menu at any time for maximum battery life on older phones." },
      ],
    },
    {
      id: "overwatch", icon: "act-bow", title: "Overwatch & 5.2 Visuals", blurb: "Set ambushes with reaction shots and see what's new on the table", added: "u44",
      steps: [
        { title: "Arming Overwatch (5.2)", added: "u44", body: "After moving — or even before moving — any unit that still has its <b>Action</b> can tap <b>Overwatch</b> in its action bar. This spends its Action and arms a reaction watch until the start of your next turn.", tip: "Ranged units watch their full attack range; melee units guard adjacent hexes. Tap an Overwatching unit to highlight every hex it watches." },
        { title: "Reaction shots & Last Call ammo", added: "u44", body: "When an enemy moves into a watched hex within your unit's range and line of sight, <b>OVERWATCH!</b> triggers immediately: your unit interrupts their move with a reaction attack at <b>−2</b> on the d20 roll. A kill stops them right in their tracks!", tip: "Overwatch triggers once, then clears. In Last Call, ranged units need at least 1 Ammo to arm Overwatch and spend 1 Ammo only if it actually fires." },
        { title: "Deep Classic-2D table & units (5.2)", added: "u44", body: "Every hex now features beveled painted edges, warm flickering Tavern & Keep firelight, golden daytime sunbeams, dark bayou water with mossy stepping stones, and rim-lit units on antique-gold medallions with shimmering Hero auras.", tip: "Older phones can switch to Graphics: Reduced in the pause menu to keep crisp terrain and units while turning off moving lights and particles." },
      ],
    },
    {
      id: "basics", icon: "hall", title: "Basics & Your First Turn", blurb: "Move, gather, feed your army, win.", added: "Launch",
      steps: [
        { title: "The goal", body: "Guard <b>your Tavern</b> (your heart) and topple the enemy's. If your heart falls, the kitchen closes and you lose. Every piece can <b>move once</b> and <b>act once</b> each turn, in either order. When you're done, tap <b>End Turn</b>.", tip: "The Ready counter and <b>Next unit</b> button find pieces that still have a move or action." },
        { title: "Moving", body: "Tap one of your pieces. <b>Gold hexes</b> show where it can go and <b>dashed rings</b> mark foes in reach. Forest and hills cost 2 move; water and crags block the way. Changed your mind? <b>Undo</b> (or <b>U</b> / <b>Ctrl+Z</b>) takes back a move.", tip: "Tap any empty hex to read the ground it stands on." },
        { title: "Gold & provisions", body: "Park a piece on a <b>gold mine</b> or <b>farmstead</b> to claim it; it pays a little every turn. The real money comes from <b>Foragers</b>: next to a mine they pick up gold each turn, then walk it home to your Tavern or a <b>Larder</b> to unload into your purse." },
        { title: "Choose where recruits deploy (7.3)", added: "u72", body: "Tap your <b>Tavern</b> (or a <b>Barracks</b>) and pick a troop to recruit. If more than one hex is open, the open hexes <b>up to 2 hexes away</b> glow and the panel says <b>Tap a highlighted hex to deploy</b>. Tap the hex you want, closer to where that troop is needed. This works even when Foragers bringing materials home crowd the hexes right next to the Tavern, because the ring 2 hexes out counts too. Nothing is spent until you tap a hex; <b>Cancel</b> or tapping elsewhere backs out. Respawning Black Momba, hiring mercenaries and sellswords, and a returning Hero work the same way.", tip: "If only one open hex is left, the troop deploys there right away." },
        { title: "Supply & Provision Cellars", body: "Gold and provisions buy troops, but <b>supply</b> (the tankard) caps how many you can field. On new tables the cap is <b>50</b>, and every <b>Provision Cellar</b> your Forager builds adds <b>+6</b>.", tip: "Skirmish is a quick 18-turn table: highest score wins if no heart falls." },
        { title: "Winning", body: "Topple the enemy heart to win on the spot. Wild camps, ruins and the <b>Moss Troll</b> pay gold and hero XP along the way. From turn 31 it's <b>last orders</b>: every piece hits a little harder so long games end." },
        { title: "The title menu", body: "The Title screen has <b>5 choices</b>. <b>Play Solo</b> holds <b>Continue Your Game</b> (when a game is waiting), <b>Story Campaign</b> (Tavern Hub), <b>Endless Tavern Run</b>, <b>Versus Computer</b>, <b>Skirmish</b>, <b>Missions</b> and <b>Load Game</b>. <b>Multiplayer</b> holds <b>1v1 Online</b>, <b>2v2 Teams</b> and <b>3v1 Siege</b>. <b>Last Call</b> opens the zombie survival mode. <b>Load Game</b> opens your autosaves and manual save slots, with a gold count of saved games. <b>Guide &amp; Settings</b> holds <b>How to Play</b>, the <b>Tutorial</b>, <b>Patch Notes</b>, the <b>Leaderboard</b> and <b>Sound &amp; Music</b>. Tap <b>← Back</b> in any menu to return to the Title screen.", added: "u60" },
      ],
    },
    {
      id: "combat", icon: "act-sword", title: "Combat, d20 Rolls & Terrain", blurb: "Armor, counters, parry, polearms and high ground.", added: "u24",
      steps: [
        { title: "Face to face", body: "When a piece strikes, the <b>attacker and defender turn to face each other</b>, on the board and in the battle scene. Pieces also turn toward the way they walk, so you can read the fight at a glance.", added: "4.0" },
        { title: "Every swing is a d20", body: "Roll + the attacker's bonus. Meet or beat the target's <b>Armor (AC)</b> to hit. A <b>natural 20</b> is a critical hit and doubles the damage dice; a <b>natural 1</b> always fumbles." },
        { title: "Combat Preview", body: "Tap a foe in reach and a bar shows the odds before anything rolls: your <b>chance to hit</b>, your <b>damage range</b>, and what comes back at you. Tap <b>Attack</b> (or the same foe again) to swing, or anywhere else to think again." },
        { title: "Counterattacks & Parry", body: "A troop that survives a blow strikes back once at <b>−2 to hit</b> if the attacker is within its reach. Buildings, siege, cooks and Foragers never counter. Shield and heavy troops have about a <b>1 in 5</b> chance to <b>parry</b> a melee hit for half damage. Arrows and spells can't be parried." },
        { title: "Polearms & high ground", body: "<b>Polearms</b> strike from <b>2 hexes</b> away, so swords can't swing back, and deal <b>+3 to Riders</b>. <b>Hills</b> cost 2 move but give archers and mages <b>+1 range and +1 to hit</b>." },
        { title: "Forest cover", body: "<b>Forest</b> costs 2 move and gives <b>+2 Armor</b>. Elves move through it for 1 and get +3 there. Remember: you only see what your pieces can see." },
        { title: "Facing and shots", body: "Every attack turns the attacker and the defender to face each other, on the board and in the battle scene. Each weapon shows its own shot: arrows and bolts from bows, a muzzle flash and a gold tracer from guns, green acid from Spitters, and a lobbed charge that bursts on impact from bombs and molotovs.", added: "4.2" },
      ],
    },
    {
      id: "heroes", icon: "heart", title: "Heroes & Leveling Up", blurb: "Eight classes, XP, five moves and cooldowns.", added: "u31",
      steps: [
        { title: "Choose a hero class", body: "Before every match you pick one of <b>eight classes</b>; your faction only flavors the title. <b>Warrior</b> (+6 HP, +1 Armor, melee), <b>Ranger</b> (range 3, crits on 18–20), <b>Mage</b> (2d6 magic at range 2, but frail), <b>Healer</b> (aura that mends adjacent allies), plus <b>Bard</b>, <b>Rogue</b>, <b>Summoner</b> and <b>Artificer</b>.", tip: "An Undead Mage is a Necromancer, a Goblin Bard a Kazoo Maestro, a Dwarf Artificer a Runeforger." },
        { title: "XP & levels", body: "Your hero earns <b>XP</b> from victories and levels up to <b>level 5</b>, learning one new move per level. If the hero falls, the Tavern patches them up in two turns." },
        { title: "Five moves per class", body: "Warrior: Crushing Strike, Challenge, Battle Cry, Whirlwind, Executioner. Ranger: Pinning Shot, Volley, Fleetfoot, Deadeye, Hunter's Call. Mage: Fireburst, Binding Hex, Arcane Surge, Chain Lightning, Overcharge. Healer: Mending Light, Holy Strike, Sanctuary, Blessing, Renewal." },
        { title: "Bard & Rogue", body: "<b>Bard</b> (range 2 songs, d6, −3 HP): <b>Inspire</b> an adjacent ally that already moved or acted to go again, <b>Rallying Ballad</b> (+1 to hit and damage nearby), <b>Quickstep March</b>, <b>Dissonant Chord</b> (Weakens a foe) and the <b>Grand Finale</b> heal. <b>Rogue</b> (move 5, crits on 18+, −5 HP): <b>Backstab</b> wounded or lonely foes, <b>Vanish</b> into hiding, <b>Pilfer</b> 10 gold, <b>Smoke Bomb</b> and <b>Assassinate</b>.", added: "u31" },
        { title: "Summoner & Artificer", body: "<b>Summoner</b> (range 2 magic, −6 HP): calls up to 2 <b>Spirit Wolves</b> and a <b>Stone Golem</b> that fight for a few turns (no supply), <b>Hex of Frailty</b> (−3 Armor), <b>Soul Link</b> and <b>Spirit Storm</b>. <b>Artificer</b> (range 2 crossbow, −3 HP): sets a <b>Clockwork Turret</b>, <b>Field Repair</b>s buildings, hides <b>Snare Traps</b>, lobs <b>Alchemist's Bombs</b> and pulls <b>Overdrive</b> so nearby turrets and towers fire at once.", tip: "For a summon, turret or trap: tap the move, then a glowing hex. Inspire, Soul Link and Field Repair glow green on allies they can reach.", added: "u31" },
        { title: "Cooldowns & free actions", body: "Each move has a <b>cooldown</b> of 3–6 turns after use. Moves marked <b>Free action</b> don't spend the hero's action. Press and hold a move to read it; locked ones show the level they need." },
        { title: "Troops level too", body: "Line troops, archers, mages, riders, cooks and Foragers level up to <b>4</b> from kills, damage, healing and hauling, learning a move at level 2 (and some a second at 4)." },
        { title: "Turrets that stay", body: "In games started on 4.2 or later, the Artificer's <b>Clockwork Turret</b> stays on the board until it is destroyed. You can have 2 at once (a third replaces the oldest), and the move needs 5 turns to recharge.", added: "4.2" },
      ],
    },
    {
      id: "buildings", icon: "act-sack", title: "Buildings & Defense Towers", blurb: "Farmsteads, Barracks, Smithy, walls and towers.", added: "u28",
      steps: [
        { title: "Farmsteads & Provision Cellars", body: "A Forager standing on open meadow can <b>raise a Farmstead</b>: ready two turns later (Dwarves: one) unless a foe tramples it. A <b>Larder</b> is a field drop-off that adds +6 supply." },
        { title: "Tavern, Smithy & Barracks", body: "Tap your Tavern to train, build a <b>Smithy</b> (opens brutes and siege) and open the <b>Great Hall</b> (cavalry and flyers). A Forager can raise a <b>Barracks</b> (65 gold, 10 provisions): train any unlocked combat troop at the front. Up to 2." },
        { title: "Faction defense towers", body: "A Forager can raise its people's own tower, which fires <b>on its own</b> at the end of your turn: Ballista Keep, Thornspire, War Drum Tower, Bone Spire, Forge Bastion, Venom Totem, Storm Obelisk and Spark Coil.", added: "u28" },
        { title: "Watchtowers & Walls", body: "Move a Longbow or Mage into your <b>Watchtower</b>: +2 range, +1 to hit, +2 Armor, and foes must bring the tower down first. A <b>Stone Wall</b> blocks everyone until it's knocked down." },
      ],
    },
    {
      id: "tavern", icon: "hall", title: "The Tavern Update: Tiers, Taverns, Rounds & Brawls", blurb: "Grow your Tavern, take Roadside Taverns, buy a round.", added: "4.4",
      steps: [
        { title: "Three tiers", body: "Your Tavern starts as a <b>Roadside Inn</b>. Build the <b>Alehouse</b> (90 gold, 20 provisions) for +6 gold a turn, +30 HP and riders. Then the <b>Grand Tavern</b> (150 gold, 25 provisions): +8 more gold a turn, +30 HP, every recruit arrives as a <b>Veteran</b> (level 2) and your hero's <b>ultimate</b> (the level 5 move) unlocks at once.", tip: "That's five or six troops' worth of gold. Raise it when your line can hold without them.", added: "4.4" },
        { title: "Reading the tier", body: "A small wooden sign of <b>gold mugs</b> hangs beside every Tavern: one mug for an Inn, two for an Alehouse, three (with a warm glow) for a Grand Tavern. Tap the Tavern to see your tier and upgrade from the <b>Train</b> tab.", added: "4.4" },
        { title: "Roadside Taverns", body: "Two neutral <b>Roadside Taverns</b> stand mirrored across the middle of the table, so every seat is the same distance from one. Move a piece onto one to take it, just like a mine: it pays <b>+5 gold a turn</b> and lights a lantern in your colour.", added: "4.4" },
        { title: "Mercenaries & Rumors", body: "Each Roadside Tavern you hold hires one mercenary a turn: the <b>Tavern Bouncer</b> (tough), the <b>Tavern Duelist</b> (fast, accurate) or the <b>Tavern Marksman</b> (range 3). Hire them from your Tavern's Train tab. The first time you take a tavern, the regulars share <b>Rumors</b>: the fog lifts 5 hexes around it for the round.", added: "4.4" },
        { title: "Buy a Round", body: "Once a match, for 25 gold, press <b>Buy a Round</b> in your Tavern's Train tab. Every troop within <b>2 hexes</b> of the Tavern heals 5 and gets <b>+1 Attack and +1 Armor</b> until your next turn.", tip: "Save it for the turn the enemy reaches your door.", added: "4.4" },
        { title: "Tavern Brawl", body: "A foe that ends its turn <b>next to your Tavern</b>, or next to a Roadside Tavern you hold, gets pelted with chairs and mugs for <b>2 blunt damage</b>. The regulars never finish a piece off.", added: "4.4" },
        { title: "Last Call: O'Neill's Tavern", body: "In Last Call the Safehouse is now called <b>O'Neill's Tavern</b>. Only the name changed.", added: "4.4" },
      ],
    },
    {
      id: "factions", icon: "act-staff", title: "Factions & Perks", blurb: "Eight peoples, eight perks.", added: "u28",
      steps: [
        { title: "Humans, Elves, Orcs & Undead", body: "<b>Humans</b> · Hold the Line: +1 Armor beside an ally, sturdier buildings. <b>Elves</b> · Woodland Veil: forest costs 1, +3 Armor there. <b>Orcs</b> · Ferocity: wounded troops +1 melee damage and +2 to hit. <b>Undead</b> · Raise the Fallen: no provisions, +3 supply, foes rise as skeletons." },
        { title: "Dwarves", body: "<b>The Ironhearth Clan</b> · Stone and Gold: Miners carry 40 and dig +3, buildings 20% cheaper with 20% more HP, Farmsteads in 1 turn. Tower: <b>Forge Bastion</b> (bolt + repairs).", added: "u27" },
        { title: "Lizardfolk, Dragonborn & Goblins", body: "<b>Lizardfolk</b> · Children of the Mire: water costs 1, +2 Armor and healing near water, poison. <b>Dragonborn</b> · Draconic Might: +4 HP, +1 Armor, splash breath, pricier. <b>Goblins</b> · Plunder &amp; Hustle: +1 move, cheap, +4 supply, each hit steals 3 gold.", added: "u28" },
        { title: "Picking your side", body: "Pick your faction and hero on the setup screen, and the computer's faction too (or Random). Online, each player picks their own." },
      ],
    },
    {
      id: "daynight", icon: "moon", title: "Day, Night & Weather", blurb: "Sight at night, faction bonuses, the forecast.", added: "Stage 4",
      steps: [
        { title: "The cycle", body: "Conditions change every <b>3 turns</b>: two blocks of day, then one of night. Weather is clear, rain or fog. The top bar shows the current conditions and the next change; tap it for the full forecast." },
        { title: "Night", body: "Most pieces get <b>−1 sight</b> at night; <b>Elves get +1</b>. Orcs get +1 to hit in melee and Undead +1 damage after dark." },
        { title: "Rain, fog & sun", body: "<b>Rain</b>: archers and casters −1 to hit (Elves +1, Lizardfolk unbothered). <b>Fog</b>: −1 sight for all, Orcs ambush at +2, Undead only spotted within 2 hexes. <b>Clear day</b>: Humans +1 Armor vs arrows and spells, Undead −1 to hit." },
        { title: "Turn it off", body: "Use the <b>Day &amp; night</b> and <b>Weather</b> checkboxes on any setup screen for a plain table." },
      ],
    },
    {
      id: "board", icon: "fit", title: "Larger Board, Zoom & Controls", blurb: "Wheel, pinch, drag, keys, controller and fast hand-painted board.", added: "u49",
      steps: [
        { title: "One cohesive painted board (7.7)", added: "u77", body: "Every landmark now sits on the same painted meadow grass as the open ground, drawn as one matching set of painted miniatures. <b>Gold Mine</b>: a rocky mine mouth with a timber frame and an ore cart, worth +8 gold each turn to whoever holds it. <b>The Mother Lode</b>: the bigger mine in the centre, +15 gold each turn, where the Moss Troll sleeps. <b>Farmstead</b>: a little thatched farmhouse with hay bales, +5 provisions each turn. <b>Old Ruins</b>: a broken stone arch and standing stones; end a move there to search them with a d20. <b>Old Forest</b>: clusters of pines and oaks that give +2 Armor. <b>Hills</b>: grassy mounds that give archers and mages +1 range and +1 to hit. <b>Crag</b>: grey mountain peaks that nobody can cross. <b>Water</b>: deep teal pools with soft painted shores that fade into the meadow. In 7.7 the bases of the miniatures, the pool shores and the dirt roads all feather into the same grass, and the hex lines are very faint, so the whole board reads as one painted table.", tip: "Only the look changed in 7.7. Terrain rules, saves and online rooms are exactly the same." },
      { title: "A roomier table (5.1)", added: "u43", body: "In 5.1 the hexes are drawn <b>larger and less squashed</b>, and pieces sit a little smaller on them, so the table feels spread out and easy to read. Nothing about movement, range or game length changed.", tip: "Pinch or use the + and − buttons to zoom; the Whole board button shows everything at once. On phones the bottom panel is shorter and scrolls." },
        { title: "A bigger tabletop", body: "The board opens <b>up close around your Tavern</b>. You don't need to see it all at once: zoom out to the whole board, then back in to the miniatures.", added: "u29" },
        { title: "Desktop", body: "<b>Mouse wheel</b> zooms toward your cursor; <b>click and drag</b> to pan. Keys: <b>+</b> / <b>−</b> zoom, <b>0</b> whole board, <b>arrows</b> or <b>WASD</b> pan, <b>N</b> next piece, <b>Enter</b> end turn.", added: "u29" },
        { title: "Phone", body: "<b>Pinch</b> to zoom and <b>drag one finger</b> to pan. The buttons on the right: <b>+</b>, <b>−</b>, <b>whole board / back to the table</b>, and <b>find my hero</b>.", added: "u29" },
        { title: "Controller", body: "Plug in a gamepad: the left stick or D-pad moves the hex cursor, <b>A</b> select, <b>B</b> back / undo, <b>X</b> next unit, <b>Y</b> end turn, bumpers cycle pieces, <b>LT/RT</b> zoom, <b>right stick</b> pans, <b>R3</b> whole board, <b>View</b> the side panel and <b>Menu</b> pauses.", added: "u29" },
        { title: "A living board", body: "Pieces <b>breathe</b> with a tiny bob, each out of step. A piece that has <b>already acted holds still</b>, so a gentle bob means it can still move or strike. Walks <b>hop</b> from hex to hex with a puff of dust.", tip: "Gold ring + bob = ready. Still and dimmed = done for the turn.", added: "u34" },
        { title: "Hits you can feel", body: "<b>Crits and kills</b> freeze the frame for a beat and give the table a small shake. Numbers float over the hex: <b>-8</b> damage, <b>CRIT -14!</b>, <b>+6</b> heal, <b>+25g</b> plunder, <b>MISS</b>, <b>BLOCKED</b>. Gold coins fly on plunder, a green shimmer marks heals and buffs.", added: "u34" },
        { title: "4.3: a roomier, richer board", body: "Pieces now stand a size smaller inside their hex, so nothing overlaps; the board opens closer and you can pinch or use <b>−</b> to see more. Every piece has a <b>team-coloured rim</b> (emerald for you, lilac for foes, teal for allies) and a <b>gold chevron</b> on it pointing the way it faces. Water ripples, fireflies come out at night, and in battle scenes each damage type has its own strike (slash, pierce, blunt shockwave, fire, frost, lightning, holy, shadow, acid).", tip: "Last Call has its own ruined-parish terrain: streets, bayou, cypress swamp, levees and wrecked cars.", added: "u39" },
        { title: "Graphics: Full / Reduced", body: "Open the <b>pause menu</b> (or <b>Sound &amp; Music</b>) and tap <b>Graphics</b> (it used to be called Board animations) to switch <b>Full</b> or <b>Reduced</b>. Reduced also drops the 4.3 drifting particles and rippling water. It stops the bobbing, hopping, hit-stop, shake and sparks; floating numbers still appear, held still. It is saved on this device and starts Reduced if your device asks for reduced motion.", tip: "Prone to motion sickness or on an older phone? Choose Reduced.", added: "u34" },
        { title: "Silky-smooth battle sequences on phones (5.4.2)", added: "u49", body: "In <b>5.4.2</b>, the world map pauses cleanly underneath while a battle sequence plays, and fighter stances, dash afterimages, HUD plates, and glow effects are pre-baked so clashes run smoothly on phones without losing any of the slashes, shockwaves, or crit zoom.", tip: "Tap anywhere during a battle scene to skip straight to the result, or adjust scene speed in the pause menu." },
        { title: "Fast loads & smooth mobile play (5.4.1)", added: "u48", body: "In <b>5.4.1</b>, the title screen opens right away, terrain art and battle backdrops load on demand for whichever mode you pick (<b>OT²</b> or <b>Last Call</b>), and the board only redraws what is inside your screen with lighter phone effects — cutting startup waits and making panning and unit taps feel instant.", tip: "All 5.4 painted art and 5.3.1 smooth audio stay active. On very old phones, <b>Settings → Graphics: Reduced</b> still gives extra headroom." },
      { title: "Hand-painted world map (5.4)", added: "u47", body: "Every hex on both the <b>OT² Fantasy</b> and <b>Last Call Bayou</b> boards now uses seamless hand-painted battle-mat artwork with delicate antique-gold hex hairlines, carved cliff and shoreline bevels, and engraved tabletop medallion rings under ready miniatures.", tip: "All 5.3.1 phone audio and frame-rate optimizations stay active — use <b>Settings → Graphics: Reduced</b> anytime if an older device needs extra headroom." },
        { title: "Smooth sound on phones (5.3.1)", added: "u46", body: "If music or sound effects ever sound <b>choppy or crackly</b> on a phone, 5.3.1 fixes the usual cause: the game now uses a safer audio buffer, prepares music further ahead, uses a lighter reverb on phones and keeps loud battle hits from clipping. Phones also draw the board a little lighter so frames finish in time and the sound stays steady.", tip: "Still choppy on an older phone? Set <b>Graphics: Reduced</b> in the pause menu or Sound &amp; Music for the lightest load." },
        { title: "Sound & Music: the soundtrack", body: "Open <b>Sound &amp; Music</b> from the title screen or the pause menu to set the <b>Music</b> and <b>Effects</b> volume separately, or tick <b>Mute everything</b>. Your settings are saved on this device, and sound starts after your first tap.<br>The music follows the game: the title theme on the menus, a calm board loop early in a match, your faction's theme from turn 12, and battle music during battle scenes, then a victory or defeat stinger. <b>Last Call</b> has its own eerie setup theme, a sparse bayou day, and a night theme that grows heavier with each night, plus rescue and overrun stingers. Themes crossfade smoothly.", added: "u38" },
      ],
    },
    {
      id: "online", icon: "flag", title: "Clan Names, Online & Ranked 1v1", blurb: "Your army's name, tables and the ladder.", added: "u33",
      steps: [
        { title: "Your clan / army name", body: "On the setup, Skirmish, Missions, 1v1, 2v2 and Join screens, type your <b>Clan / Army name</b> (optional, up to 24 letters). Versus the computer you can name their army too. Leave it blank to use the faction's own name.", tip: "Your name is remembered on this device for next time.", added: "u30", requires: ".clan-in" },
        { title: "Where your name shows", body: "Your clan's name rides on a <b>name plate</b> over your Tavern, and shows in the side panel, the <b>turn banner</b>, battle cards and the results screen.", added: "u30", requires: ".clan-in" },
        { title: "1v1: create or join a table", body: "Tap <b>1v1 Online</b> on the title screen. Pick your faction and hero, then tap <b>Create match</b> and share the five-letter code or link. Your friend taps <b>Join with a code</b> or opens the link, picks <b>their own</b> faction, hero and clan name on the Join screen, then taps <b>Join table</b>. Drop off? Reopen the link to rejoin.", tip: "Each player chooses their own race and hero. Pick before you tap Join table; it locks in when your first turn starts.", added: "u33" },
        { title: "Ranked 1v1", body: "Tick <b>Ranked 1v1</b> and save <b>your tavern name</b>. A match counts when both players turn Ranked on. Seasons run three months." },
        { title: "The Tavern Ladder", body: "Open <b>Leaderboard</b> from the title screen. Climb from <b>Copper Mug</b> to <b>Brass Tankard</b> (1150), <b>Silver Tap</b> (1275) and the <b>Golden Keg</b> (1400)." },
      ],
    },    {
      id: "teams", icon: "flag", title: "2v2 Team Battle", blurb: "Two teams of two, with your own race and hero.", added: "u33",
      steps: [
        { title: "What 2v2 is", body: "<b>2v2 Teams</b> seats four: <b>Team Emerald</b> against <b>Team Pale</b>, two players on each. Open it from its own button on the title screen. It is separate from <b>1v1 Online</b>, which is one player against one.", added: "u33" },
        { title: "Create a table", body: "On <b>2v2 · Team Battle</b>, pick your faction, hero and optional clan name, choose Standard or Skirmish, then tap <b>Create 2v2 table</b>. Share the code or link with up to three more players.", added: "u33", requires: "#online4" },
        { title: "Join a 2v2 table", body: "Tap <b>Join a 2v2 table with a code</b> or open the host's link. On the Join screen pick <b>your own</b> race, hero and clan name, then tap <b>Join table</b>. You land in the lobby, where you choose <b>Team Emerald</b> or <b>Team Pale</b>.", tip: "Every seat picks its own race and hero, all eight of each.", added: "u33" },
        { title: "Change your pick in the lobby", body: "Inside the lobby, open <b>Your race, hero and clan name</b> any time before the match starts. Your pick locks in when your first turn begins.", added: "u33", requires: "#lobby4" },
        { title: "Computers and starting", body: "Short on players? The host can tap <b>Add computer</b> on a team, and set how clever the computers are. Teams must be two and two. The host taps <b>Start match</b> once all four seats are filled.", added: "u33" },
      ],
    },

    {
      id: "teams31", icon: "flag", title: "3v1 Siege", blurb: "Three against one Lone Champion.", added: "4.0",
      steps: [
        { title: "Open a 3v1 table", body: "On the title screen tap <b>3v1 Siege</b>, then <b>Create 3v1 table</b>. Share the code like a 2v2 table and fill empty seats with <b>computers</b>.", tip: "Want to face the computer with your family? Put three players on and add one computer to Team Pale: it becomes the champion.", added: "4.0" },
        { title: "Set up the teams", body: "On the <b>3v1 Siege</b> screen every seat is listed: <b>You</b> and <b>Computer 2–4</b> (online: each seated player or computer). Each seat has two buttons: <b>Three</b> (one of the Three) and <b>Lone</b> (the Lone Champion). Tap <b>Lone</b> on whichever seat should stand alone; the other three automatically become the team of three. The summary under the seats shows <b>The Three</b> and the <b>Lone Champion</b>.", tip: "Presets: <b>3v1</b> puts you on the team of three; <b>1v3</b> makes you the Lone Champion against three.", added: "6.2.1" },
        { title: "Play 3v1 on this device", body: "Under the seats, tap <b>Apprentice</b>, <b>Adventurer</b> or <b>Legend</b> under <b>Play 3v1 here against computers</b>. The other three seats are played by the computer, and your allies fight alongside you. Use <b>Save</b> and <b>Load</b> during the match like any other game.", added: "6.2.1" },
        { title: "Online 3v1 tables", body: "Tap <b>Create 3v1 table</b> to host online. In the 3v1 lobby the host sees the same seat list with <b>Three</b> and <b>Lone</b> buttons and can <b>Add computer</b> to empty seats. Guests see the teams the host picked. Then the host taps <b>Start match</b>.", added: "6.2.1" },
        { title: "Who is the Lone Champion?", body: "Whoever the host (or you, on this device) marks <b>Lone</b>. Older 3v1 matches keep the old rule: if exactly one <b>computer</b> sits on Team Pale, it is the champion; otherwise it is the <b>first Team Pale seat</b>.", added: "4.0" },        { title: "A fair fight", body: "The champion gets <b>double income</b> every turn, <b>+120 gold</b>, extra guards (two Shieldhands, a Longbow and a Polearm) and <b>+40 keep HP</b>. Turn order stays the same as 2v2.", added: "4.0" },
        { title: "2v2 fix", body: "In 2v2 and 3v1 the <b>host's turn</b> used to be skipped when a computer played just before them. Fixed: every seat gets every turn.", added: "4.0" },
      ],
    },
    {
      id: "wanderers", icon: "boot", title: "Center Boss: Moss Troll", blurb: "The Moss Troll on the Mother Lode and The Troll's Boon.", added: "u92",
      steps: [
        { title: "The Moss Troll (Center)", body: "A towering <b>Moss Troll</b> (32 HP, AC 13) sleeps right on <b>The Mother Lode</b> (+15 gold each turn) in the exact center of the map. It hits hard in melee, resists <b>Blunt</b> (−25%), and is weak to <b>Fire</b> (+25%).", tip: "Bring a Fire mage or flank with melee and archers before rushing the center.", added: "5.5" },
        { title: "The Troll's Boon", body: "Land the killing blow on the Moss Troll to claim its <b>45 gold bounty</b>, <b>90 hero XP</b>, and <b>The Troll's Boon</b> — pick one lasting blessing for your whole army (<b>Defense, Health, Attack, or Crit</b>) that stays active for the rest of the match.", added: "5.5" },
        { title: "Older tables", body: "Saved games and online rooms created before 5.5 keep their original center rules so in-progress matches are never disrupted. Ben Hameen was retired in 7.9.6 (rules v25) and never appears in new games; older saves and online rooms where he is present, including any blessings already earned, keep their original rules.", added: "u92" },
      ],
    },
    {
      id: "damage", icon: "act-staff", title: "Damage Types & Smithy Upgrades", blurb: "Slash, pierce, blunt, magic; resist, weak and upgrades.", added: "4.0",
      steps: [
        { title: "Four kinds of hurt", body: "Every attack is <b>Slashing</b>, <b>Piercing</b>, <b>Blunt</b> or <b>Magic</b>. Magic comes as <b>Fire, Frost, Lightning, Holy</b> or <b>Shadow</b>. Swords slash, bows and lances pierce, maces and catapults bash; mages use their people's magic and healers strike with holy light.", added: "4.0" },
        { title: "Resisted and Weak!", body: "Each unit <b>resists</b> some types (<b>-25%</b>) and is <b>weak</b> to others (<b>+25%</b>). Plate shieldhands resist slashing but dent to blunt; cavalry and flyers fear arrows; the undead resist shadow but burn in holy light; trolls hate fire; buildings shrug off arrows but crumble to blunt and fire. Look for <b>Resisted</b> or <b>Weak!</b> over the hex.", tip: "Tap a unit: its info lists what it deals, resists and is weak to. The combat preview shows the type too.", added: "4.0" },
        { title: "The Smithy is the upgrade shop", body: "Build a <b>Smithy</b>, then open your Tavern's <b>Build</b> tab. Under <b>Smithy upgrades</b> pick a troop type and buy tiers I-III of <b>Attack</b> (+1 to hit per tier, extra damage), <b>Armor</b> (every hit on them deals 1 less per tier) or a <b>Ward</b> (10% less of one damage type per tier, you choose which).", added: "4.0" },
        { title: "Upgrades last all match", body: "Upgrades apply to every piece of that type, now and later, show in unit info, and sync to online players. The computer buys them too.", added: "4.0" },
      ],
    },
    {
      id: "stats", icon: "gold", title: "Match Stats & the End Screen", blurb: "Who raised, earned, spent and slew the most.", added: "4.0",
      steps: [
        { title: "Match Stats", body: "Tap the <b>bars button</b> in the top bar, or <b>Match Stats</b> in the pause menu, any time during a match: units raised, gold earned and spent, foes slain, units lost, buildings raised and razed, damage dealt (plus Ben encounters in older games), army size and hero level for every seat.", added: "4.0" },
        { title: "The end screen", body: "When the table is won you get a <b>winner banner</b>, a stat card for every army, and <b>Tavern honours</b>: Most Kills, Richest Purse, Drill Sergeant, Master Mason, Heaviest Hitter and Ironhide.", added: "4.0" },
        { title: "Smithy & Provision Cellar", body: "The <b>Smithy</b> and the <b>Provision Cellar</b> (the old Larder: +6 supply, +3 provisions a turn) are now painted miniatures on the board.", added: "4.0" },
      ],
    },
    {
      id: "lastcall", icon: "moon", title: "Last Call: Zombie Mode", blurb: "Survive the night at O'Neills: 19 classes, recruiting, bites, amputation, the vaccine and the radio", added: "u93",
      steps: [
        { title: "Bright &amp; Clear Board", added: "u93", body: "Last Call is lit for easy reading on a phone, <b>day or night</b>. The parish tiles are brighter and richer, the dark vignette and heavy night wash are gone, and warm <b>lantern light</b> and soft moonlight set the mood instead of darkness. Hex lines are a fine <b>antique-gold line with a dark edge</b>, and unexplored land is a dark teal mist. <b>Zombies</b> stand on pale bone-green bases with a dark rim, so they never look like your crew on emerald bases with gold rims (sapphire for Player 2). Last Call battle scenes and the defeat screen are brighter too.", tip: "Even when the generator runs out of fuel, the board stays readable." },
        { title: "Painted Parish, Lanterns &amp; Night Readability", added: "u90", body: "Last Call now plays on <b>512px seamless painted parish tiles</b> with soft bayou shorelines, a <b>2x fortified O'Neill's Tavern</b>, and <b>living miniatures</b> with subtle breathing and zombie shambling sway. At night, a clean moonlit emerald wash and wide <b>warm-gold lantern pools</b> around the Tavern, towers and your crew keep every unit and tile crisp and bright. Night waves announce with a <b>Horde Banner</b>, zombie hits spray dark-emerald ichor (0% red), and victory or defeat opens a <b>painted widescreen end scene</b>.", tip: "All particle bursts and idle sway respect Reduced Graphics and your phone's Reduce Motion setting." },
        { title: "Who controls which survivor?", added: "u70", body: "In <b>Last Call co-op</b> (an AI ally or hot-seat with a friend), <b>Player 1</b> stands on <b>emerald green</b> bases and <b>Player 2</b> on vivid <b>sapphire blue</b> bases, with matching health bars. Every survivor also wears a small <b>P1</b> or <b>P2</b> badge beside its health bar, and the unit panel shows the same pill next to <i>Survivors</i>. The same badges appear in 2v2 and 3v1 team games." },
        { title: "Sharing the Tavern in co-op", added: "u71", body: "In <b>Last Call co-op</b>, O'Neill's Tavern belongs to both survivors. On your turn, tap the <b>Tavern</b> to open its <b>Train</b> and <b>Build</b> tabs, whether you are Player 1 or Player 2. Survivors you recruit join <b>your</b> crew (emerald for Player 1, sapphire blue with a <b>P2</b> badge for Player 2), and you pay from <b>your own</b> scrap, food and supply. A <b>Workshop</b> built by either player unlocks Workshop recruits for both.", tip: "You can only move and command your own survivors." },
        { title: "Open the doors", body: "Tap <b>Last Call: Zombie Mode</b> on the title screen. Pick your <b>hero's class</b> (19 to choose from), who's with you (<b>Solo</b>, an <b>AI ally</b> or <b>hot-seat</b> with a friend), how many nights to survive (5, 7 or 10), the map and how bad it is out there.", tip: "Last Call has its own save slot. Your regular game's save is safe." },
        { title: "Eight classes", body: "<b>Soldier</b> (rifle, saves ammo), <b>Medic</b> (heals, cures bites), <b>Mechanic</b> (turrets, half-price barricades), <b>Scavenger</b> (fast, +50% loot), <b>Hunter</b> (bow, longer shooters), <b>Firefighter</b> (tough, fireproof crew), <b>Preacher</b> (holy light, steady at night) and <b>Chef</b>. Each class is a hero with 5 moves, plus a perk for every troop you raise." },
        { title: "The Chef's kitchen", body: "<b>Bayou Gumbo</b> heals everyone within 2 and gives bitten friends one more turn. <b>Jambalaya</b> gives the whole crew +2 damage. <b>Café Noir &amp; Beignets</b> give +2 to hit and +1 move. A <b>Crawfish Boil</b> gives +10 food, heals 6 and makes the crew Well Fed (+1 Armor). <b>Chef's Kiss</b> lands a guaranteed critical. The Chef also stretches breakfast: the crew eats half as much.", tip: "Gumbo on a bitten friend buys a turn to get them to O'Neill's Tavern for a cure kit." },
        { title: "Scrap, food, fuel, ammo", body: "<b>Scrap</b> (the gear) pays for troops and buildings. <b>Food</b> (the can) also gets eaten at dawn: one per survivor. <b>Fuel</b> runs the generator (1 per night turn keeps the lights on) and the Radio Tower. <b>Ammo</b> goes on every ranged shot or molotov. With no ammo left, shooters can only hit what's next to them.", tip: "Buy cure kits, ammo crates and fuel cans in O'Neill's Tavern's Build tab under Supplies." },
        { title: "Scavenge the town", body: "Move a Scavenger (or your hero) onto a <b>Scavenge Site</b> and tap <b>Search</b>. Roll a d20: scrap, food, fuel, ammo, sometimes a cure kit. On a 1-3, something was waiting inside. Sites refill after 5 turns. Hold Scrap Yards, Garden Plots and the Gas Station for income." },
        { title: "Day and night", body: "3 day turns, then 2 night turns. The top bar shows <b>Day N</b> or <b>Night N</b>. The horde comes in from the edges of the map every night, bigger each time. Without fuel the lights go out and your crew sees 1 hex less." },
        { title: "Know your dead", body: "<b>Walkers</b> are slow and endless. <b>Runners</b> move 5. <b>Brutes</b> have 34 HP and deal double damage to barricades. <b>Spitters</b> spit green acid from 3 hexes. <b>Screamers</b> call another Walker every turn they live, so kill them first. All of them take extra damage from <b>Blunt</b>, <b>Fire</b> and <b>Holy</b>, and resist Piercing and Slashing." },
        { title: "Bites", body: "A zombie that wounds a survivor may <b>bite</b> it. The green badge counts down the turns. At 0 the survivor turns into a Walker. A <b>Medic</b> (or a Field Medic, with a Medic hero) next to it cleans the bite, and a bitten survivor that starts its turn next to <b>O'Neill's Tavern</b> uses a cure kit if you have one." },
        { title: "Barricades and buildings", body: "Scavengers and O'Neill's Tavern build <b>Barricades</b> (hex walls the dead must smash), the <b>Watchtower</b> (a Shooter or Molotov inside gets range, aim and armor), the <b>Pantry</b> (food and supply), the <b>Workshop</b> (Armor, Attack and Resistance upgrades for each troop type, Bruisers, and ammo every turn) and the <b>Radio Tower</b>." },
        { title: "Three ways to win", body: "Survive the nights you picked, finish the <b>vaccine</b> (games from 4.2 on), or get rescued: build a <b>Radio Tower</b> and keep 2 fuel a turn in it for 4 turns, and the chopper lands 2 turns later. You lose if <b>O'Neill's Tavern</b> falls or every survivor is gone. The end screen shows zombies slain, nights survived, bitten and turned, resources scavenged and meals cooked." },
        { title: "Your hero and your troops", body: "The class you pick is your <b>hero</b>: the elite version with 5 moves that unlock as it levels, a gold glow on the board, and a perk for your whole crew. Every class, your hero's included, can also be recruited as a <b>troop</b> from O'Neill's Tavern's Train tab for scrap and food. Troops get a simpler kit of 1 to 3 moves.", tip: "Snipers need a Watchtower. Demolition and the Pickup need the Workshop.", added: "4.2" },
        { title: "Eleven new classes", body: "<b>Sniper</b> (range 5, needs a clear line of sight, spends ammo), <b>Demolition</b> (blasts that hit everything next to the target, friends and barricades too, and clear wrecked cars), <b>Surgeon</b> (heals and amputates), <b>K9 Handler</b> (a police dog that finds bites and lurking dead and pins zombies), <b>Riot Cop</b> (Armor 17, Shield Wall), <b>Lumberjack</b> (chainsaw sweep, fells cypress for scrap), <b>Swamp Guide</b> (wades the bayou, gator traps), <b>Scientist</b> (the vaccine), <b>Electrician</b> (shock traps, electric fences), <b>Trucker</b> (a pickup: move 6, carries 2, Floor It rams the dead) and <b>Farmer</b> (pitchfork reach 2, Farm Plots).", added: "4.2" },
        { title: "Hidden bites", body: "In 4.2 games a wounded survivor shows a <b>?</b>. You can't tell a scratch from a bite until a Medic or Surgeon stands next to them at the start of your turn, a police dog sniffs them, or a fever shows on the last turn. Cure kits and amputation only work on bites you've found.", added: "4.2" },
        { title: "Amputation", body: "A <b>Surgeon</b> next to someone with a found bite can <b>Amputate</b>. The dice tray rolls a d20: <b>1-10</b> the leg comes off (-2 move for life, a peg-leg badge), <b>11-20</b> the arm comes off (-1, or -2 on 16+, attack and to-hit for life, a sling badge). Either way the bite is gone for good.", added: "4.2" },
        { title: "The vaccine", body: "Build a <b>Field Lab</b> from O'Neill's Tavern's Build tab (within 2 of O'Neill's Tavern, one only). A <b>Scientist</b> who starts your turn next to it does 1 research (a Scientist hero does 2) for 2 fuel and 3 food. Reach <b>10</b> and the vaccine wins the game. While a Scientist lives, cure kits cost 15 scrap.", added: "4.2" },
        { title: "Turrets, fences and plots", body: "A Mechanic's <b>sentry turret</b> stays until destroyed: 1 per Mechanic troop (2 for a Mechanic hero), with a 6-turn cooldown. <b>Electric Fences</b> shock every zombie next to them at the end of your turn and burn 1 fuel between them each night turn. <b>Farm Plots</b> grow 3 food a turn, 2 more with a Farmer next to them.", added: "4.2" },
      ],
    },
    {
      id: "tavern-hub", icon: "heart", title: "Story Campaign: Tavern Hub", blurb: "All 8 Faction Campaigns, Meals, Smithy upgrades & Hero's Table.", added: "u62",
      steps: [
        { title: "Your base between battles", added: "u51", body: "In <b>OT² 6.0</b>, every Story Campaign mission launches from <b>O'Neill's Tavern Hub</b>. Switch between all <b>8 faction campaigns</b> at the top (Humans, Elves, Orcs, Undead, Dwarves, Lizardfolk, Dragonborn, and Goblins) — each keeps its own Campaign Gold, Tavern Renown, Trophy Shelf, Tavern Time regulars, Hero progression, and upgrades." },
        { title: "All 8 Faction Campaigns &amp; Signature Unlocks", added: "u62", body: "Every faction has a 4-chapter Story Campaign with its own <b>Ch. 1 Tavern Guest</b> (+15 starting gold or Wren the Ranger), <b>Ch. 2 Signature Hearth Dish</b> (like <i>Deepforge Ale &amp; Pie</i>, <i>Bayou Reed Broth</i>, <i>Goldflame Roast</i>, or <i>Scavenger's Mystery Skewer</i>), <b>Ch. 3 Smithy Blueprint</b> (<i>Runed Iron</i>, <i>Sunscale Edge</i>, <i>Drakescale Plate</i>, <i>Jagged Tinkering</i>), and <b>Ch. 4 Champion Crest</b> (+50g replay purse)." },
        { title: "Notice Board &amp; star medals", added: "u51", body: "Tap the gold <b>Start Chapter N</b> button at the top of the Tavern Hub (it works from any station), or pick a chapter on the <b>Notice Board</b> and tap <b>Start Chapter</b>. Winning earns <b>Campaign Gold</b>, Hero XP, Renown, and up to <b>3 stars</b> (Victory, clearing within Par turns, and zero hero deaths). Even a defeat awards a <b>+20g regroup stipend</b> back at O'Neill's so you can power up and strike back." },
        { title: "Chef O'Neill's Hearth &amp; Bar", added: "u51", body: "Order <b>1 Tavern Meal</b> before starting the chapter (consumed when the chapter starts; swap or refund freely beforehand): <b>Hearty Tavern Stew</b> (+3 Max HP), <b>Spiced Road Ale</b> (+1 Move Turn 1), <b>Iron Rations</b> (+25 Gold &amp; +8 Provisions), <b>Lucky Pint</b> (+1 to hit on every unit's first attack), or <b>Arcane Cider</b> (+20 Hero XP &amp; +1 Attack Turn 1)." },
        { title: "Smithy Bench &amp; Hero's Table", added: "u51", body: "Invest Campaign Gold at the <b>Smithy Bench</b> for permanent Story-only warband upgrades (Tempered Steel, Reinforced Shields, Veteran Quarters, Quartermaster's Ledger, and Tavern Banner). Visit the <b>Hero's Table</b> to pick your Hero's class &amp; Mage element, check carried-over Hero XP, and hear tips from Tavern Regulars.", tip: "Campaign upgrades and meals only apply inside Story chapters — Skirmish, Online, Ranked, and Last Call stay 100% pure." },
        { title: "Reading mission targets: Objective Beacons", added: "u53", body: "Every Story chapter and Mission shows its goal with a pulsing antique-gold <b>Objective Beacon</b>: a gold ring, a small gold diamond lantern and a tag that glows <b>even through the fog of war</b>. In rescue chapters follow the <b>WREN</b> beacon to her cage, then bring her to the <b>RETURN</b> beacon on your Tavern / Moonwell. Escort chapters mark the <b>WAYSTONE</b>, hold chapters mark the center <b>BEACON</b>, and slay chapters mark the <b>TROLL KING</b>. Since <b>6.1.1</b>, no-Tavern raid chapters such as <b>The Thornwood Maze</b> mark the enemy Barrow Spire with a <b>SPIRE</b> beacon. The quest text at the top of the board always repeats the goal.", tip: "On Lanterns in the Mire, two gold mines now sit right beside your Moonwell — send your Forager there first." },
        { title: "No-Tavern raids: a fixed enemy garrison", added: "u55", body: "In no-Tavern raid chapters like <b>The Thornwood Maze</b> (<b>The Thornwood Closes</b>), you bring a band with no Tavern of your own, so neither side trains or builds. Since <b>6.1.1</b> the enemy keeps a <b>fixed garrison</b> around the Barrow Spire and cannot train troops, raise towers or upgrade its hall, so every foe you drop stays down. Top up your band by hiring sellswords at the Sellsword Inn, follow the gold <b>SPIRE</b> beacon to the Spire, and keep your Warden alive.", tip: "Clear the garrison one fight at a time; they will not be replaced." },
        { title: "Living Tavern: Trophy Shelf, Rescued Allies &amp; Chapter Unlocks", added: "u56", body: "Since <b>6.2</b>, clearing a Story chapter changes the Tavern. The <b>Trophy Shelf</b> on the Notice Board and Hero's Table mounts a trophy for each cleared chapter. <b>Chapter 1</b> brings a guest to the bar — for the Elves, <b>Wren the Ranger</b> — and a one-time celebratory round (<b>+35g</b>; Wren's Three Rounds also include a <b>Free Meal</b>). Wren then <b>deploys with your Elves in Chapters 2–4</b> for <b>0 supply</b>. <b>Chapter 2</b> unlocks a signature Hearth dish (<b>Moonberry Venison</b> for Elves: +3 Max HP &amp; +1 Move on Turn 1), <b>Chapter 3</b> unlocks a Smithy blueprint (<b>Elven Starsteel</b>: +1 Attack for bows &amp; Hero), and <b>Chapter 4</b> earns the <b>Campaign Champion</b> crest plus a <b>+50g Victory Purse</b> on Chapter 4 replays. Humans, Orcs and Undead get their own guests, trophies, dishes and blueprints, and <b>+15 starting gold</b> in Chapters 2–4.", tip: "Already cleared chapters before 6.2? Your trophies, guests and unlocks appear right away — no need to replay." },
      ],
    },
    {
      id: "save-load", icon: "hall", title: "Manual Save & Load Slots", blurb: "Save any game to 4 slots and load it from anywhere.", added: "u54",
      steps: [
        { title: "Save your game", added: "u54", body: "During any local game (Skirmish, Versus Computer, Story Campaign, Missions or Last Call) tap the gold <b>Save</b> button just under the top bar, or open the pause menu and tap <b>Save Game</b>. Then tap <b>Save Here</b> on one of the <b>4 slots</b>. If a slot already holds a game, it asks before you <b>Overwrite</b> it. A small gold note confirms <b>Saved to Slot N</b>.", tip: "Your game still auto-saves at the start of every turn, so slots are for keeping extra games or a favourite moment." },
        { title: "Load a saved game", added: "u54", body: "Tap <b>Load</b> (or <b>Load Game</b>) to open the same window in Load mode. The <b>Autosave</b> is listed first, then Slots 1–4. Each one shows its mode (Story, Mission, Skirmish, Last Call), the chapter or match name, the turn and when it was saved. Tap <b>Load</b> to jump straight back in, even if you are in a different mode, such as Last Call.", tip: "<b>Clear</b> removes a slot you no longer need; it asks once before clearing." },
        { title: "Load from the title screen and Tavern Hub", added: "u54", body: "The <b>title screen</b> and the <b>Last Call</b> screen both have a <b>Load Game</b> button with a small gold count of your saved games. In the <b>Tavern Hub</b>, a <b>Load</b> button appears in the header next to <b>Title</b> whenever a saved game exists, so you can jump back into a mid-chapter save." },
        { title: "Online rooms", added: "u54", body: "Online matches save themselves to the live room, so manual slots are for local games. In an online room, <b>Save</b> explains this, and <b>Load</b> can still switch you to a local saved game." },
      ],
    },
    {
      id: "grand-frontier", icon: "ruins", title: "Grand Realm, Relics & Wandering NPCs", blurb: "Bigger 19×23 battles, unit-held Relics that drop on death, and 4 Neutral NPCs.", added: "u58",
      steps: [
        { title: "Grand Realm (19×23) Map Size", added: "u58", body: "On the <b>Skirmish</b> and <b>Versus Computer</b> setup screens, toggle <b>Map size</b> between <b>Classic</b> and <b>Grand Realm (19×23)</b>. Grand Realm adds wide flanks, extra gold mines and ruins, and guarantees all 4 Neutral NPCs on the frontier. Classic v23 tables also feature 2 Neutral NPCs so you can hunt or visit them on smaller boards too.", tip: "Your Map size preference is saved automatically, and Manual Save Slots remember which board size each save used." },
        { title: "Unit-Held Relics & Drop-on-Death Loot", added: "u58", body: "Any non-building unit can hold a <b>Relic</b> — marked with an antique-gold diamond pip on the board and detailed in the unit panel: <b>Sunforged Blade</b> (+2 Damage, +1 to Hit), <b>Hawk-Eye Scope</b> (+1 Range on ranged or +1 to Hit on melee, +1 Sight), <b>Aegis Charm</b> (+2 Armor, +4 Max HP), <b>Haste Draught</b> (+1 Move permanently), <b>Trollblood Vial</b> (Regenerate 3 HP each turn), or <b>Wayfarer Lantern</b> (+2 Sight, +1 Armor in forest/hills). If a relic-bearer falls, the relic drops onto that hex as glowing gold loot — the first unit to step onto it equips it immediately (swapping if it already holds one)!" },
        { title: "Relic Guardian", added: "u58", body: "The <b>Relic Guardian</b> is a tough neutral mini-boss (28 HP, AC 15, +5 to hit) holding a Sunforged Blade, Aegis Charm or Hawk-Eye Scope. It guards its post without building a base. Slay it for 75 XP, 30 gold and its dropped Relic!", tip: "Bring two units so one can scoop up the dropped Relic right after the finishing blow." },
        { title: "Peddler, Alchemist & Wayfarer Sage", added: "u58", body: "Three peaceful neutral NPCs roam the frontier and cannot be attacked. Move any non-building unit adjacent to them and tap the NPC (or the <b>Visit</b> button on your unit): the <b>Wandering Peddler</b> sells 2 held Relics for gold; the <b>Hedge Alchemist</b> brews permanent <b>Haste Draughts</b> (40g), <b>Trollblood Vials</b> (45g) and instant <b>Healing Salves</b> (+10 HP, 15g); and the <b>Wayfarer Sage</b> grants a free one-time blessing per side (+60 Hero XP, a 6-hex fog reveal and +2 Armor for 2 turns)." },
      ],
    },
  ];

  TUTORIAL_LESSONS.push({
    id: "endless-run", icon: "hall", title: "Endless Tavern Run (Roguelike Mode)", blurb: "Escalating streaks, carry-over Hero XP & Relics, Run Boons, and Boss Rounds.", added: "u59",
    steps: [
      { title: "Starting an Endless Tavern Run", added: "u59", body: "Tap <b>Play Solo</b> on the Title screen, then <b>Endless Tavern Run</b> (or <b>Endless Run</b> in the Campaign Tavern Hub header). Choose any of the <b>8 Factions</b> and any Hero Class, then tap <b>Begin Endless Run</b>. Your all-time Best Streak and per-faction bests are tracked automatically.", tip: "Endless Tavern Run saves separately from Story Campaign and Skirmish so you can jump between modes anytime." },
      { title: "Carry-Over Hero XP, Relics & Recruited Allies", added: "u59", body: "When you win a round, your Hero keeps their earned <b>XP</b> (up to Level 5) and whatever <b>Relic</b> they are holding when the round ends! Any 0-supply allies you recruit through Boons — such as <b>Wren the Ranger</b>, <b>Dwarf Axeman</b> or <b>Sellsword Captain</b> — automatically deploy beside your Tavern every round." },
      { title: "Run Boons, Hearth & Smithy", added: "u59", body: "Each victory awards <b>Run Gold</b> and offers a choice of <b>1 of 3 Run Boons</b> before the next fight. Between rounds, spend Run Gold at the <b>Hearth</b> for a one-round meal (Tavern Stew, Spiced Road Ale, War Feast) or at the <b>Smithy</b> for permanent run-long upgrades (Honed Blades, Tempered Mail, Tavern Banner)." },
      { title: "Round Modifiers & ★ Boss Rounds", added: "u59", body: "Check the <b>Next Round Contract</b> card to see your upcoming foe, board size and modifier: <b>Gold Rush</b> (+40 starting gold & +2 mine haul), <b>Relic Hunt</b> (2 extra Relic Guardians), <b>Fogless Blitz</b> (entire map revealed from Turn 1), or a <b>★ Boss Round</b> every 3rd round on Grand Realm (19×23) with a buffed Boss Hero, Champion escort and <b>Double Run Gold</b>!", tip: "You can save mid-round into any of the 4 Manual Save Slots — Endless saves are labeled Endless · Round N." },
    ],
  });


  TUTORIAL_LESSONS.push({
    id: "tavern-time", icon: "hall", title: "Tavern Time: Story Characters, d20 Events & Morale", blurb: "Branching tavern encounters, 5 loyal regulars, and the Tavern Morale meter.", added: "u61",
    steps: [
      { title: "What is Tavern Time?", added: "u61", body: "Between battles in both <b>Endless Tavern Run</b> and the <b>Story Campaign Tavern Hub</b>, open the <b>Tavern Time</b> tab (or tap the emerald-and-gold Tavern Time spotlight on the Notice Board). Each round or chapter brings a fresh branching encounter inspired by tabletop D&amp;D, Oregon Trail, and Death Road to Canada.", tip: "Encounters never repeat back-to-back, so every visit to O'Neill's brings a new road crisis, tavern brawl, wager, or hearth tale." },
      { title: "d20 Skill Checks &amp; Outcomes", added: "u61", body: "Many Tavern Time choices use a <b>d20 skill check</b> against a target DC. Your <b>Hero Class</b> adds <b>+2</b> when it fits the task, and the featured regular's <b>Loyalty rank</b> adds up to <b>+3</b>! Rolling a Natural 20 or beating the DC by 5+ triggers a <b>★ Critical</b> jackpot; meeting the DC scores a <b>✓ Success</b>; falling short triggers a flavorful <b>◌ Setback</b>.", tip: "Check the d20 bonus badge right on each choice button before you roll." },
      { title: "The 5 Tavern Regulars &amp; Loyalty Perks", added: "u61", body: "Build Loyalty (0–3) with <b>Bram the Barkeep</b> (+10g / +3 Hero HP), <b>Wren the Ranger</b> (+1 Sight / 0-supply allied Ranger), <b>Hilda the Anvil</b> (+1 Hero Attack / +1 melee damage), <b>Pip the Dice-Shark</b> (+15g gamble &amp; win bonus / starter Relic), and <b>Sera the Apothecary</b> (+1 Turn-1 Move / +1 Hero Armor). Tap <b>💬 Chat</b> anytime for tavern banter.", tip: "Loyalty perks carry into every battle once unlocked — and Wren never duplicates if she is already in your warband." },
      { title: "Tavern Morale &amp; Buying a Round", added: "u61", body: "Your <b>Tavern Morale (0–100)</b> reflects spirits at O'Neill's. At <b>80–100 (Roaring Hearth)</b> your Hero gets <b>+1 Attack, +2 Max HP, and +15 starting gold</b>! At <b>50–79 (Warm &amp; Steady)</b> you start with <b>+5 gold</b>. If spirits dip below 25 (<b>Cold Coals</b>), you start with <b>-10 gold</b> — tap <b>🍺 Buy a Round (20g → +15 Morale)</b> anytime to rally the room!", tip: "All Morale, Loyalty, and encounter rewards log cleanly at Turn 1 when your battle begins." }
    ],
  });

  TUTORIAL_LESSONS.push({
    id: "daily-mutators", icon: "flag", title: "Daily Tavern Challenge & Skirmish Mutators", blurb: "Seeded daily trials, streaks, and 5 mix-and-match battle mutators.", added: "u63",
    steps: [
      { title: "Daily Tavern Challenge", added: "u75", body: "Open <b>Play Solo → Daily Tavern Challenge</b> to see today's seeded match. Every player gets the exact same Faction, Hero, Opponent, Table Size, Difficulty, and Mutators each calendar day. Win to build your <b>Daily Streak</b> and replay anytime to beat your high score!", tip: "Check the gold badge on Play Solo to see whether Today's Challenge is ready or cleared. After you tap <b>Play Today's Challenge</b>, the button says <b>Setting today's table…</b> while the match loads — give it a moment, extra taps are ignored." },
      { title: "5 Mix-and-Match Skirmish Mutators", added: "u63", body: "In <b>Versus Computer</b> or <b>Skirmish</b>, toggle any combination of the 5 <b>Match Mutators</b> right below Map Size: <b>Gold Rush</b> (+40g start &amp; +2g mine hauls), <b>Relic Hunt</b> (+2 Relic Guardians), <b>Fogless Blitz</b> (full map visible from Turn 1), <b>Ironclad Heroes</b> (both Heroes +8 Max HP &amp; +1 Armor), and <b>Swift March</b> (+1 Move on Turn 1).", tip: "Mutators save automatically for Skirmish &amp; Vs Computer and never affect Story Campaign or Endless Run." }
    ],
  });

  TUTORIAL_LESSONS.push({
    id: "visual-overhaul", icon: "star", title: "Grand Visual Overhaul & Living Board", blurb: "Painted portraits, O'Neill's Tavern interior, tabletop props, standing Heroes, and combat FX.", added: "u64",
    steps: [
      { title: "Painted Portraits & O'Neill's Tavern", added: "u64", body: "Every <b>Faction Hero</b> and all 5 <b>Tavern Regulars</b> (Bram, Wren, Hilda, Pip, and Sera) now appear with custom hand-painted emerald-and-gold portraits in <b>Tavern Time</b>, the <b>Story Campaign Hub</b>, <b>Endless Tavern Run</b>, <b>Daily Tavern Challenge</b>, and the in-match <b>Unit Inspector</b> when you tap a Hero or Wren!", tip: "All 19 painted WebP assets stream lazily in the background so the game boots fast on mobile." },
      { title: "Tabletop Landmarks & Living Atmosphere", added: "u64", body: "On the board, painted <b>Taverns</b>, <b>Keeps</b>, <b>Gold Mines</b>, <b>Relic Shrines</b>, and <b>Forests</b> rise off the hexes, while <b>Heroes</b> stand as full figures, taller than regular troops, with a double gold ring and a level badge. Watch for glowing lantern halos, drifting emerald mist over mires and water, and golden weapon slash arcs when units strike!", tip: "Every visual upgrade keeps the classic emerald-and-gold tabletop palette with zero red and zero slowdown." },
      { title: "Painted Neutral NPCs & Punchier Animations", added: "u68", body: "The four <b>Neutral NPCs</b> — the <b>Wandering Peddler</b> with his pack of trinkets and lantern staff, the armored <b>Relic Guardian</b>, the hooded <b>Hedge Alchemist</b>, and the bearded <b>Wayfarer Sage</b> — now stand as hand-painted miniatures like the rest of the army. Board fights sweep glowing <b>slash smears</b> and spark streaks, crits burst into <b>shockwave rings</b> and gold starbursts, marches <b>squash and stretch</b> with dust puffs, and casters spin <b>rune circles</b>. In battle scenes, attackers crouch, stretch through the lunge and knock the defender back, arrows trail feathered contrails, and spells bloom from a rotating magic circle.", tip: "Prefer calmer motion? Switch <b>Graphics</b> to <b>Reduced</b> and the extra flourishes step aside." }
    ],
  });

  TUTORIAL_LESSONS.push({
    id: "custom-maps", icon: "act-hall", title: "Map Forge & SC2-Style Triggers", blurb: "Paint custom hex maps, script When → Then triggers, and share Arcade scenarios.", added: "u69",
    steps: [
      { title: "Opening Map Forge & Arcade", added: "u69", body: "Open <b>Play Solo → Map Forge &amp; Arcade</b> to enter the 4-tab scenario studio. Start by playing or remixing one of the <b>3 built-in Arcade Showcase</b> scenarios (<i>Siege of O'Neill's Crossing</i>, <i>The Peddler's Gauntlet</i>, or <i>Crown of the Troll King</i>), or tap <b>+ New Blank Map</b> to build from scratch.", tip: "Every custom scenario supports both <b>Play vs AI</b> and local <b>Pass &amp; Play</b>, plus autosave and manual save slots." },
      { title: "Painting Hexes, Units & Symmetry", added: "u69", body: "In the <b>Map &amp; Units</b> tab, tap or drag across the hex canvas to paint terrain (Plains, Forest, Hills, Crag, Ford, Mire, Water), landmarks (Road, Tavern, Gold Mine, Keep, Shrine, Objective Beacon), starting squads for Player / Enemy / Neutral, Neutral NPCs, and Relics. Toggle <b>Horizontal</b> or <b>Rotational Symmetry</b> to mirror every stroke automatically.", tip: "Watch the live <b>Hex (c, r)</b> readout above the canvas — you can use those coordinates directly in your triggers." },
      { title: "Custom Modes & Win Conditions", added: "u69", body: "In <b>Rules &amp; Mode</b>, name your scenario, pick factions &amp; AI difficulty, and choose from 5 win conditions: <b>Standard Conquest</b>, <b>Hold the Tavern</b> (survive N turns), <b>Boss Hunt</b> (slay the marked Boss or Troll King), <b>Relic Rush</b> (claim N Relics), or <b>King of the Hill</b> (hold a Beacon for N turns). Tune starting gold, grain, turn limits, Fog of War, Day/Night lock, and any of the 5 Skirmish Mutators.", tip: "During a match, the emerald-and-gold <b>Objective Pill</b> at the top of the HUD tracks your live scenario progress." },
      { title: "Scripting When → Then Triggers", added: "u69", body: "In the <b>Triggers</b> tab, add StarCraft II-style rules: pick a <b>WHEN</b> event (<i>Turn Reached</i>, <i>Player Enters Hex</i>, <i>Enemy Boss/Hero Falls</i>, or <i>Relic Claimed</i>) and a <b>THEN</b> action (<i>Spawn Units</i>, <i>Show Story Banner</i>, <i>Grant Gold</i>, <i>Drop Relic</i>, <i>Toggle Fog / Night</i>, or <i>Trigger Victory / Defeat</i>). Use <b>Once / Repeat</b> and <b>Pick Hex</b> to wire up ambushes and secret treasures in seconds.", tip: "Use the 1-tap <b>Quick Templates</b> at the top of the Triggers tab to drop in ready-made wave ambushes or hidden treasure hexes." },
      { title: "Saving & Sharing Map Codes", added: "u69", body: "Tap <b>Save</b> at the top of the Forge to store your map in your local Arcade library. On the <b>Arcade &amp; Saves</b> tab, tap <b>Generate Code for Current Map</b> to copy a compact <code>OT2F1:...</code> share code, or paste someone else's code and tap <b>Import Code into Editor</b> to play or remix it immediately." }
    ],
  });


  TUTORIAL_LESSONS.push({
    id: "hall-of-fame", icon: "star", title: "Hall of Fame, Story Arcs & Tap-Smithy", blurb: "Career stats, 18 Achievements, Hero Titles, 5 Regular Story Arcs & Heirlooms, and direct Smithy upgrades.", added: "u73",
    steps: [
      { title: "Tavern Hall of Fame & Career Ledger", added: "u73", body: "Open <b>Play Solo → Tavern Hall of Fame</b> to view your lifetime stats across every mode: wins, enemy defeats, Nat-20 crits, relics claimed, NPC trades, Endless Tavern Run best round, Daily &amp; Arcade clears, and which of the 8 factions you have led to victory.", tip: "Your Hall of Fame automatically backfills credit from existing Story, Endless, and Daily saves on first load." },
      { title: "18 Achievements & Hero Titles", added: "u73", body: "Unlock <b>18 emerald-and-gold Achievements</b> as you play — whenever you cross a milestone mid-match, a golden toast pops up at the top of the screen without interrupting your turn. Key achievements unlock <b>8 Hero Titles</b> you can equip in the <b>Hero Titles</b> tab to display on your Hero's unit card and battle scene nameplate.", tip: "The starter title <b>Regular of O'Neill's</b> is unlocked immediately so you can equip it right away." },
      { title: "5 Tavern Regular Story Arcs & Heirlooms", added: "u73", body: "Inside <b>Tavern Time</b> (in both <b>Story Campaign</b> and <b>Endless Tavern Run</b>), <b>Bram</b>, <b>Wren</b>, <b>Hilda</b>, <b>Pip</b>, and <b>Sera</b> each have a <b>3-chapter personal Story Arc</b> unlocking at Loyalty 1, 2, and 3. Tap <b>★ Story Arc Ready</b> on their card to play branching d20 chapters and earn their permanent <b>Signature Heirloom</b>!", tip: "All 5 Heirlooms — Bram's Oak Tankard, Wren's Moon-Fletched Quiver, Hilda's Runed Hammer, Pip's Emerald Die, and Sera's Sun-Distilled Vial — stack automatically in every battle of that run." },
      { title: "Tap-Smithy-to-Upgrade on the Board", added: "u73", body: "Once you build a <b>Smithy</b> (or a <b>Workshop</b> in Last Call), you no longer need to hunt through O'Neill's Tavern tabs to forge upgrades. Just <b>tap your Smithy right on the hex board</b> and the troop selector plus Attack, Armor, and Damage-Ward upgrade buttons appear directly in the bottom unit panel.", tip: "In Last Call 2-player co-op, both Player 1 and Player 2 can tap a friendly Workshop and buy upgrades using their own separate stash." }
    ],
  });

  TUTORIAL_LESSONS.push({
    id: "perks-weather",
    icon: "act-staff",
    title: "Hero Perks, Weather & Painted Miniatures",
    blurb: "Build your Hero on level-up and adapt to shifting Battlefield Weather",
    added: "u74",
    steps: [
      {
        title: "Hero Level-Up Skill Choices",
        added: "u74",
        body: "Every time your Hero gains a level in battle, a <b>2-choice emerald-and-gold perk picker</b> pops up. Pick from 8 tactical perks including <b>Cleave Strike</b> (melee splash), <b>Rallying Cry</b> (+1 DMG to adjacent allies), <b>Arcane Surge</b> (+2 ATK &amp; +1 ranged/spell DMG), <b>Stonewall Guard</b> (+2 AC &amp; +4 HP), <b>Forager's Favor</b> (+8g on kills/relics), <b>Swiftstep Stride</b> (+1 Move &amp; ignores rough terrain), <b>Vanguard Shield</b> (-2 DMG on first hit each turn), and <b>Gilded Luck</b> (19–20 crits &amp; +2 HP on crit).",
        tip: "Check the antique-gold perk pills on your Hero's unit card anytime to review your active build."
      },
      {
        title: "Dynamic Battlefield Weather",
        added: "u74",
        body: "Tap the <b>Weather pill</b> in the top bar to see the active tactical rule:<br>• <b>Clear Skies:</b> Balanced conditions.<br>• <b>Tavern Mist:</b> Ranged attacks beyond range 2 take -1 ATK; units in Forest or Ruins gain +1 AC.<br>• <b>Emerald Storm:</b> Mages &amp; Casters gain +1 ATK and +1 DMG; Cavalry &amp; Flyers lose 1 Move on open ground (min 2).<br>• <b>Moonlit Siege:</b> Melee flanking (2+ allies beside a foe) deals +2 bonus DMG, and Heroes heal +1 HP at the start of their turn.",
        tip: "Pick Dynamic (shifts every 4 turns) or lock a favorite weather in Skirmish setup or Arcade Forge."
      },
      {
        title: "Painted Buildings & Relics",
        added: "u74",
        body: "O'Neill's Tavern, Barracks, Smithy, Watchtower, the Last Call Workshop, and all 6 board Relics (<b>Sunforged Blade</b>, <b>Hawk-Eye Scope</b>, <b>Aegis Charm</b>, <b>Haste Draught</b>, <b>Trollblood Vial</b>, and <b>Wayfarer Lantern</b>) now appear as painted emerald-and-gold tabletop miniatures right on the hex board.",
        tip: "Claim dropped Relics with your Hero — especially with Forager's Favor for an instant +8 Gold bonus!"
      },
      {
        title: "Grand Painted Board & Living Miniatures",
        added: "u81",
        body: "The hex board uses high-detail 512×512 seamless painted ground, fuller forests, worn cobblestone tavern roads, sparkling water, and warm lantern pools around your Tavern, Smithy, and Watchtower. Standing troops gently breathe on the map, claimed flags wave in the wind, and Heroes glow with an antique-gold aura.",
        tip: "Want to save battery on an older phone? Toggle <b>Graphics: Reduced</b> in Guide &amp; Settings to pause idle animations while keeping all the painted art."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "epic-ffa",
    icon: "fit",
    title: "Epic Realm, Mini-Map & 4-Player FFA",
    blurb: "4-way Free-For-All, the 25×29 Epic Realm, and tap-to-jump Mini-Map.",
    added: "u76",
    steps: [
      {
        title: "4-Player Free-For-All (Last Tavern Standing)",
        added: "u76",
        body: "Select <b>4-Player FFA</b> in <b>Play Solo → New Game</b> or <b>Skirmish</b> to enter a 4-corner clash where every realm is its own team:<br>• <b>P1 (Emerald):</b> Your realm in the southwest corner.<br>• <b>P2 (Sapphire), P3 (Royal Lilac), P4 (Antique Gold):</b> Three independent AI realms that fight both you and each other!<br>Topple a rival's Tavern to eliminate their realm from the table. Outlast all three rivals to claim victory!",
        tip: "Watch the top seat bar to track whose turn it is and how many realms remain standing (X/4 left)."
      },
      {
        title: "Epic Realm (25×29 Frontier)",
        added: "u76",
        body: "Choose <b>Epic Realm</b> under <b>Map size</b> for a 725-hex tabletop frontier (over 2× larger than Classic) built for longer multi-front wars. All 4 Neutral NPCs (<b>Peddler</b>, <b>Alchemist</b>, <b>Sage</b>, and <b>Relic Guardian</b>) and all <b>6 board Relics</b> spawn across the contested mid-map.",
        tip: "Expand toward your nearest Gold Mines and claim mid-map Relics early while rivals clash over the central Mother Lode."
      },
      {
        title: "Tap-to-Jump Mini-Map & Home Snap",
        added: "u76",
        body: "On <b>Grand Realm</b> and <b>Epic Realm</b>, the emerald-and-gold <b>Realm Map</b> opens automatically on the left, under the Ready and Save buttons, on a phone and the top-right corner on a wider screen (toggle anytime with the map button or <b>M</b>).<br>• <b>Tap or drag</b> anywhere on the Mini-Map to jump the camera straight there.<br>• Tap the <b>⌂ Home</b> button to snap right back to your Hero or Tavern.",
        tip: "Keep an eye on the glowing gold viewport rectangle and colored Tavern squares on the Mini-Map to spot rival advances across the board."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "battle-cutscenes",
    icon: "act-sword",
    title: "Cinematic Battle Cutscenes",
    blurb: "Painted terrain arenas, weather lighting, rim-lit fighters, and crisp combat effects.",
    added: "u85",
    steps: [
      {
        title: "Painted Arenas & 3-Layer Parallax",
        added: "u85",
        body: "Every fight opens in a painted arena matching the hexes you stand on — including the sunlit <b>Meadow</b>, glowing <b>Emerald Crystal Mine</b> on Gold Mines, and lantern-lit <b>O'Neill's Tavern Courtyard</b> when battling at Taverns or buildings — with 3-layer parallax depth and volumetric light shafts. The game loads every painted arena in the background, and if one is ever still loading, the scene borrows another painted arena rather than showing plain drawn scenery.",
        tip: "Active Battlefield Weather (Tavern Mist, Emerald Storm, Moonlit Siege) shifts the lighting and atmosphere inside every combat scene too."
      },
      {
        title: "Crits, Parries, Spells & Quick Skip",
        added: "u85",
        body: "Watch for clean golden crescent slashes, glowing arrow and spell trails, rotating runic casting circles, and slow-mo <b>Critical!</b> gold stars. Since 7.8.3 the arenas are brighter, the hit effects are crisp antique gold and emerald, and the Critical! lettering and damage numbers are big and easy to read on a phone. Living troops dissolve into antique-gold spirit embers on defeat while undead and infected fall as emerald-green ichor.<br>• <b>Tap anywhere</b> (or press any key/button) to skip straight to the result.<br>• Adjust <b>Scene speed</b> or turn scenes off anytime under <b>Guide &amp; Settings</b>.",
        tip: "Battle scenes are 100% visual — your dice roll is already locked in, so skipping never changes the outcome."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "story-cutscenes",
    icon: "star",
    title: "Cinematic Story Cutscenes",
    blurb: "Painted backdrops, staged hero & companion portraits, and dialogue controls.",
    added: "u82",
    steps: [
      {
        title: "Painted Locations & Staged Characters",
        added: "u82",
        body: "Start any chapter in <b>Play Solo → Story Campaign</b> to enter the new full-screen cutscene stage. Each chapter opens on a painted backdrop matching the battlefield — from <b>The Millrace Ford</b> to <b>The Thornwood Maze</b> — with your faction's Hero and Companion staged left and right. Whoever is speaking steps forward in antique-gold lantern light while the other listens.",
        tip: "All 8 factions have their own unique Hero and Companion portraits across 32 story chapters."
      },
      {
        title: "Typewriter Controls & Skipping",
        added: "u82",
        body: "Dialogue reveals with a smooth typewriter cadence:<br>• <b>First tap / Space / Enter:</b> Instantly completes the current line if it is still typing.<br>• <b>Second tap / Next ›:</b> Advances to the next line or launches straight into battle.<br>• <b>Skip / Escape:</b> Smoothly fades out of the scene whenever you want to jump right onto the hex board.",
        tip: "If your device has Reduced Motion enabled, cutscenes automatically disable camera pan, particles, and typewriter pacing."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "relic-guardians-fair",
    icon: "relic",
    title: "Mirrored Relic Guardians & Neutral Pieces",
    blurb: "How to spot neutral sentinels at a glance and race fairly for relics.",
    added: "u90",
    steps: [
      {
        title: "Equal Shot at Every Relic",
        added: "u90",
        body: "Relic Guardians are neutral sentinels that hold powerful relics — whoever defeats one claims its relic. In <b>OT² v24</b>, Guardians spawn mirrored and equidistant for every seat across Classic, Grand, Epic, and 4-Player FFA maps, and each Guardian carries a distinct relic from the pool.",
        tip: "Peaceful NPCs (Peddler, Alchemist, Sage) also spawn on fair mirrored or center-line hexes."
      },
      {
        title: "Stone & Gold Neutral Pedestals",
        added: "u90",
        body: "Every neutral unit — Relic Guardians, wild beasts, and peaceful NPCs — stands on a <b>carved warm limestone pedestal</b> ringed with a <b>dashed antique-gold circle and diamond pips</b>. Your pieces wear Emerald (or Sapphire for P2) and enemies wear Royal Lilac, so you can always tell a neutral sentinel from an enemy at a glance.",
        tip: "Tap any unit on the board to confirm its side and see which relic it guards."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "end-cinematics",
    icon: "star",
    title: "Victory & Defeat Cinematics",
    blurb: "Painted faction end screens, match highlights, and quick rematch controls.",
    added: "u87",
    steps: [
      {
        title: "Faction Hero & Tavern Mood",
        added: "u87",
        body: "When any OT² match finishes, the painted <b>O'Neill's Great Hall</b> opens behind your faction's Hero portrait and crest. <b>Victory</b> bathes the hall in warm golden light with rising embers and a triumphant crest; <b>Defeat</b> shifts to cool emerald dusk with a fallen banner and drifting ash.",
        tip: "All 8 factions — Humans, Elves, Dwarves, Orcs, Goblins, Undead, Dragonborn, and Lizardfolk — have their own hero portrait and victory/defeat lines."
      },
      {
        title: "Stats, Ledger & Rematch",
        added: "u87",
        body: "Your headline stats (turns, foes defeated, hero level) and extra highlights (units lost, gold earned, buildings, and top Tavern Honour) sit right above the <b>Rematch</b>, <b>Continue</b>, and <b>Title screen</b> buttons so you can jump straight into your next round. Tap <b>Full Match Ledger &amp; Tavern Honours</b> anytime to expand the complete side-by-side breakdown.",
        tip: "Respects Reduced Motion on phones and desktop, pausing camera pan and particles automatically."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "realm-regions",
    icon: "map",
    title: "Painted Realm Regions",
    blurb: "Four seamless regions across every battlefield — purely visual, shared by both players.",
    added: "u88",
    steps: [
      {
        title: "Four Cohesive Biomes",
        added: "u88",
        body: "Every OT² map now blends four hand-painted regions across the board: <b>Emerald Heartlands</b>, <b>Golden Wheatlands</b>, <b>Autumn Amberwood</b> (with golden-leaf forest canopies), and <b>Misty Highland Stone</b> (with frosted highland peaks).",
        tip: "Regions are purely visual — a forest in Autumn Amberwood gives the exact same cover bonus as a forest in the Emerald Heartlands."
      },
      {
        title: "Deterministic & Phone-Fast",
        added: "u88",
        body: "The region layout is generated from the map's seed and baked once into the tabletop canvas, so online opponents always see the exact same realm and frame rates stay silky smooth on phones.",
        tip: "Tap any hex to inspect its terrain type and defense bonus as usual."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "living-board-units",
    icon: "sword",
    title: "Living Board Miniatures",
    blurb: "Hex-by-hex marches, attack lunges, hit staggers, and defeat embers on the tabletop.",
    added: "u89",
    steps: [
      {
        title: "Every Action Reads on the Board",
        added: "u89",
        body: "Watch your miniatures come alive between battle scenes: units march hex-to-hex with a lively step bob and lean, wind up and lunge with a golden slash when attacking, flinch and flash when struck, and dissolve into rising golden embers (or emerald ichor for undead and beasts) when defeated.",
        tip: "Off-screen AI moves automatically skip animations and long AI marches are time-capped so enemy turns stay brisk."
      },
      {
        title: "Reduced Graphics & Motion",
        added: "u89",
        body: "Prefer instant tabletop moves? Toggle <b>Graphics: Reduced</b> inside <b>Guide &amp; Settings</b> — or enable Reduce Motion on your phone — to turn off walking hops, lunges, staggers, and defeat embers.",
        tip: "Board animations are 100% visual and never alter rules or dice outcomes."
      }
    ]
  });

  TUTORIAL_LESSONS.push({
    id: "faction-taverns",
    icon: "tavern",
    title: "Faction Taverns & Visible Upgrades",
    blurb: "Unique painted headquarters for all 8 factions and upgrades you can spot on the board.",
    added: "u91",
    steps: [
      {
        title: "Eight Faction Headquarters",
        added: "u91",
        body: "Every faction now commands its own hand-painted Tavern miniature on the hex board — Elves gather in a living <b>Sylvan Tree-Tavern</b>, Dwarves fortify an <b>Ironhearth Stone Hall</b>, Orcs rally at a tusked <b>War-Lodge</b>, Undead haunt a <b>Gothic Crypt-Inn</b>, Lizardfolk hold a <b>Stepped Ziggurat</b>, Dragonborn rule a <b>Gilded Guildhall</b>, and Goblins tinker inside a <b>Brass Gear-Inn</b>.",
        tip: "Enemy bases also display their faction's painted Tavern with a Royal Lilac ground aura so every seat is unmistakable."
      },
      {
        title: "Upgrades Show Right on the Building",
        added: "u91",
        body: "As you invest in Tavern and Smithy upgrades, watch your base evolve on the board: the <b>Brewery</b> sets out a gilded ale cask, the <b>Kitchen</b> sends warm hearth wisps from the chimney, the <b>Minstrel Stage</b> lights a golden eave lantern, the <b>Hearth Oven</b> adds a fortified gold stone ring, and upgraded <b>Smithies</b> display golden forge pips.",
        tip: "Tap your Tavern or Smithy anytime to inspect and buy available upgrades."
      }
    ]
  });

  window.TT_GUIDE = { PATCH_NOTES, TUTORIAL_LESSONS, NEW_WINDOW: 3 };
})();
