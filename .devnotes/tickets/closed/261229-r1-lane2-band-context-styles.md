---
title: Round 1 Lane 2 — BandBarContext + NoteIntent, StyleDescriptor & zero orphaned patterns
status: closed
track: music
created: 2026-12-29
updated: 2026-12-29
---

Round 1 systemic burn-down for `@heygrady/tone-song` (from Round 1 gremlin hunt).

## Done when

- [x] `BandBarContext` and `NoteIntent` unify cross-part musical intent (chord tones, bass pocket, lead/arp breathing, articulation) across `compose` and `startSong`.
- [x] `StyleDescriptor` serves as the single typed source of truth for style defaults (tempo range, groove/swing, transitions, pattern pools).
- [x] Zero orphaned patterns in the outrun/genre libraries (every pattern is referenced or covered by style pools, verified by unit test).

## Log

- 2026-12-29: Filed from Round 1 systemic gremlin hunt.
- 2026-12-29: Closed — done and merged into `feat/studio-next`.
