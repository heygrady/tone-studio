---
"@heygrady/tone-core": patch
---

A recording from `renderOffline` no longer changes afterwards. In Node, its samples were memory that the audio engine used again.
