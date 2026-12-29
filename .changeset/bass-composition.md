---
"@heygrady/tone-song": minor
---

Upgrade bass composition in `forms.ts`, `assembleSong.ts`, `composeTune.ts`, and `composeBars.ts`: add `'verse'` and `'chorus'` bass section tiers, extend `legato: true` tagging to connected stepwise/octave bass slides, emit `'staccato'`/`'accent'` bass articulations when `effects` is enabled, and add `addBassApproachNote()` weak-beat 5th approach pickups before chord-root changes (preserving default `compose()` golden snapshot `1877554231`).
