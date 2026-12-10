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
