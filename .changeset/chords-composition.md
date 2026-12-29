---
"@heygrady/tone-song": minor
---

Upgrade chords composition in `forms.ts`, `assembleSong.ts`, `composeChords.ts`, and `composeBars.ts`: expand `FormSectionSpec.chords` with `'verse'` (sparser/sustained pads) and `'chorus'` (rhythmic comping/stabs) tiers using a dedicated RNG, and apply voice-weighted chord dynamics (`+5` top voice, `-5` inner voices) under `effects` while keeping default `compose()` golden snapshot `1877554231` unchanged.
