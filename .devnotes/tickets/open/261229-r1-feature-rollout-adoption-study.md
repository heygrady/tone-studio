---
title: Round 1 — Feature rollout & adoption study (partial and stranded features)
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Tracks features implemented in lower packages that were only partially wired or stranded before reaching the live studio app, offline calibrator, or host game.

## Audited Gaps

- [x] `createEffects` split `subOutput`/`airOutput` existed in `tone-rack` but `RigConsole` only routed unified `output` through wet returns (fixed in Round 1 Lane 3).
- [x] `createMusicDirector` and `StingerPlayer` `beatQuantize` existed in `tone-session` but were not yet wired in the host game (fixed in Round 1 Lane 3).
- [x] `transitionStyleForContext` was exported in host game `moods.ts` without being passed into `<DjSoundtrack>` (fixed in Round 1 Lane 3).
- [x] `defaultMixEngineer` spotlight/tonicHz/phrasePhase and `grooveForStyle` existed in `tone-session` but offline `tone-analyst` `renderTrackWindow` called bare `turnKnobs(..., 0.5)` without spotlight/tonic/groove (fixed in Round 1 Lane 3).
- [ ] Macro parity & `InstrumentDescriptor` adoption across Web Audio and WASM engines (tracked in `261229-r1-lane1-macro-unity-catalog`).
- [ ] `BandBarContext` / `NoteIntent` & zero orphaned patterns across all styles (tracked in `261229-r1-lane2-band-context-styles`).

## Log

- 2026-12-29: Filed from Round 1 systemic gremlin hunt.
