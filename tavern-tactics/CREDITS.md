# O'Neills Onyx · Credits

Game design, code and art: **O'Neills on Wheels**.

## Music
All melodies and arrangements are composed for the game and sequenced live in the browser with the Web Audio API
(`js/audio.js`). No existing score is quoted. The instruments are small CC0 (public domain) samples from
**VSCO 2 Community Edition** (Sam Gossner) and the **Versilian Community Sample Library** (Versilian Studios),
plus a synthesized choir and a generated reverb. Every sample file is listed in `audio/SAMPLES.md`.

| Theme | Plays on |
|---|---|
| The Hearth and the Tankard | Title and menu screens (tavern theme) |
| Banners Over the Keep | Battles as the Humans |
| Moonwell Glade | Battles as the Elves |
| Ironjaw Drums | Battles as the Orcs |
| The Barrow Spire | Battles as the Undead |
| Anvils of the Deep | Battles as the Dwarves |
| Mirefang Hollow | Battles as the Lizardfolk |
| Storm Over the Aerie | Battles as the Dragonborn |
| Gears and Gold | Battles as the Goblins |

## Figures and battle scenes
The miniature figures (`img/figs/*.webp`) and the painted battle backdrops (`img/scenes/*.webp`) were
generated as original artwork for O'Neills Onyx with an AI image tool, then cut out, retouched and packed into
sprite sheets for the game. They contain no third-party artwork and no third-party licence applies.
The round bases, team colours, glows, battle effects and the fallback figures (used while the art loads, or if it
cannot load) are drawn in the browser (`js/figs.js`, `js/battle.js`).

## Sound effects
Dice rolls, hits, misses, critical hits, level-ups, building, training, hiring, befriending,
victory and defeat fanfares and UI clicks are all synthesized in the browser (`js/audio.js`).
No third-party audio files.

## Fonts (SIL Open Font License 1.1)
- Cinzel and Cinzel Decorative: Natanael Gama
- Cormorant Garamond: Christian Thalmann

## Libraries
- supabase-js (MIT License), used for online play.

## OT² 4.3 Music (2026-12-16)
New themes, all original compositions sequenced live in the browser (js/audio.js) in the same epic fantasy style, using the same CC0 instrument samples listed in audio/SAMPLES.md plus synthesized voices (choir, heartbeat, crickets, groans, wind). No third-party recordings or copyrighted melodies are used.

| Theme | Plays on |
|---|---|
| Roads Between the Keeps | Main game, early turns on the board |
| Charge of the Clans | Main game, battle scenes |
| The Table Is Ours / The Lantern Goes Out | Main game victory / defeat |
| Last Call at the Crossroads | Last Call setup |
| Bayou Daylight | Last Call day |
| The Horde After Dark | Last Call night (layers grow with the night number) |
| Rotors Over the Bayou / Overrun | Last Call rescue or cure / overrun |

## 3D board (OT² 5.0, 2026-12-17)
The 3D table (js/r3d.js, source js/r3d.src.js) is built with **three.js** r187 (MIT licence, (c) 2010-2025 three.js authors,
https://github.com/mrdoob/three.js), bundled with esbuild. The 3D models are by **Kay Lousberg (KayKit, www.kaylousberg.com)**,
all released under **Creative Commons Zero (CC0 1.0)**: free for personal, educational and commercial use, no attribution required
(credited here with thanks). Each pack's own LICENSE.txt was checked. Models were trimmed, recompressed (meshopt) and their
red tones shifted to amber/gold for the game's palette; they live in the 3d/ folder.

| Pack | Source | Licence | Used for |
|---|---|---|---|
| KayKit Medieval Hexagon Pack 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | CC0 1.0 | Hex tiles, trees, hills, crags, ruins, mines, farms, taverns, buildings, walls, props (3d/hex.glb) |
| KayKit Character Pack: Adventurers 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | CC0 1.0 | Knight, Barbarian, Mage, Rogue figures, weapons and all animations (3d/chars/, 3d/gear.glb) |
| KayKit Character Pack: Skeletons 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 | CC0 1.0 | Undead figures and their weapons |
| KayKit City Builder Bits 1.0 | https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 | CC0 1.0 | Last Call ruined town: buildings, cars, street lights, trash (3d/lc.glb) |
| KayKit Halloween Bits 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0 | CC0 1.0 | Last Call dead trees, fences, graves, lanterns |

Wolves and police dogs, team rings, health bars, water, fog mist, highlights and particles are made in code.
