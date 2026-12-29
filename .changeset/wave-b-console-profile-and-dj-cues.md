---
"@heygrady/tone-session": minor
"@heygrady/tone-dj": minor
"@heygrady/tone-analyst": patch
---

Decouple `RigConsole`, `mixEngineer`, and `timbreDna` from hardcoded synthwave mastering/mix rules via optional `masterProfile` and `mixPolicy` on `RigSchema`; make `createDj` pluggable for custom stations, genre packs, and `useNaturalCueOut` cue-sheet handoffs; reuse shared `STEPS_PER_BAR` and accept custom `StationReferenceTarget` in `tone-analyst`.
