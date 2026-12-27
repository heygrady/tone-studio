---
title: Hexagonoids 1.0 music director consolidation and StingerPlayer deduplication
status: open
track: music
created: 2026-12-27
updated: 2026-12-27
---

Hexagonoids currently runs 3 separate `setInterval(..., 1000)` timers in `useMoods.ts` (`useMoods`, `useTrack`, `useCue`), duplicates `StingerPlayer.tsx` instead of importing `@heygrady/tone-session/stingers`, and patches `sheet.tempo` post-hoc in `playlist.ts`.

## Done when

- [ ] Hexagonoids upgraded to `tone-studio@1.0.0` packages.
- [ ] `useMoods`, `useTrack`, and `useCue` consolidated into a single `useMusicDirector()` timer loop with optional `?seed=` URL override.
- [ ] Duplicate local `StingerPlayer.tsx` removed in favor of `@heygrady/tone-session/stingers`.
- [ ] Post-hoc `sheet.tempo` patch removed from `playlist.ts`.
- [ ] All tests (including bit-for-bit SFX invariance), `yarn check`, and CI pass on `main`.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 3).
