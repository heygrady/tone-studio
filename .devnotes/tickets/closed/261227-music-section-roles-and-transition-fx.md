---
title: Typed Section.role, transitionTo riser FX, and interlock bass clearance
status: closed
track: music
created: 2026-12-27
updated: 2026-12-27
---

`composeEffects` and `shouldPocketDrop` currently match hardcoded English section names (`DROP_SECTIONS`, `BREAK_SECTIONS`), breaking custom song sheets. Dynamic song switches via `startSong.transitionTo` emit no transition riser/impact FX. `interlockChordsUnderLead` drops chord tones down to MIDI 50 (`D3`), overlapping `RANGES.bass.high` (`55`), and `assembleSong` can rescale explicit `options.tempo` when reinterpreting styles.

## Done when

- [ ] `Section.role?: 'intro' | 'verse' | 'build' | 'peak' | 'breakdown' | 'outro'` added with automatic energy-delta fallback in `effects.ts` and `breathe.ts`.
- [ ] `startSong.transitionTo` emits optional transition riser/swell/impact FX across song-switch boundaries when `effects: true`.
- [ ] `interlockChordsUnderLead` keeps chords above bass ceiling (`>= 56`) when bass is present.
- [ ] `assembleSong` / `assembleSongWithMotifs` preserves explicit `options.tempo` verbatim without post-hoc patching.
- [ ] Unit tests cover all four fixes with 0 warnings/errors.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 1).

- 2026-12-27: Done in 1.0.0.
