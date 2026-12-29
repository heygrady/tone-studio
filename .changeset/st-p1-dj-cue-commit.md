---
"@heygrady/tone-dj": minor
"@heygrady/tone-song": minor
---

Song & Transition Phase 1 (Lane A): split `createDj` handoff into cue (`pendingHandoff`) vs. commit (`commitHandoff` / `switchBar`) so Deck A stays active through its lead-out bars, and tighten `startSong` default tempo glide (`DEFAULT_TEMPO_BARS = 2`) with optional `preGlide` finishing at `switchBar`.
