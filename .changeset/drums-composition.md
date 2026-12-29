---
"@heygrady/tone-song": minor
---

Upgrade drum composition in `forms.ts`, `assembleSong.ts`, `composeDrums.ts`, and `composeBars.ts`: expand `FormSectionSpec.drums` with `'verse'`, `'build'`, and `'chorus'` tiers, increase the per-song fill pool from 3 to 6 (with 1-bar turnaround fills for break sections), add `buildPreDropRoll()` crescendo builds, guarantee bar-1 `crash`/`ride` landings on `peak`/`chorus` entries, and apply natural hi-hat/percussion velocity contour.
