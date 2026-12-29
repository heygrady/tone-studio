---
'@heygrady/tone-song': minor
---

Fix `verse-chorus` form (`chorus-a: 16`, `outro: 4`, still 64 bars) so 8-bar harmony progressions fit cleanly. Eliminate the throwaway `assembleSong()` double-build in `assembleSongWithMotifs` via exported `resolveSongForm()`. Harden `voiceSection.ts` `pickInversion` with `Math.floor()` for shifted `harmonicPush` boundaries, and expand `PACK_NAMES`/`PACKS` to all 7 styles/stations (`dreamwave`, `darksynth`, `starlight`).
