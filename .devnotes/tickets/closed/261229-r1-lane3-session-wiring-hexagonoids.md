---
title: Round 1 Lane 3 — 4-tier mood precedence, ActiveDeck handoff, resolveBarMixState, split effects & game wiring
status: closed
track: music
created: 2026-12-29
updated: 2026-12-29
---

Round 1 systemic burn-down for `@heygrady/tone-session`, `@heygrady/tone-analyst`, `apps/studio`, and host game music wiring (from Round 1 gremlin hunt).

## Done when

- [x] `<Soundtrack>` supports explicit 4-tier mood precedence (`sheetMoods < baseMoods < cueMoods < explicitMoods`) via `baseMoods`; `<DjSoundtrack>` passes `baseMoods={dj.targetMoods()}` and `moods={props.moods}`, supports optional `transitionStyle`, aligns on `outrunPack`, and has a regression test proving `cue` is never shadowed by `dj.targetMoods()`.
- [x] Unified `ActiveDeck` handoff in `DjPlayer.tsx` (`playingRigId`, `playingSeed`, `playingTransitionStyle` updated atomically on `switchBar`), `Soundtrack.tsx` removes `untrack()` on `props.transitionStyle` and avoids outer `playlist().sheets[0]?.style` churn, `production.ts` uses exhaustive `Record<StyleName, ...>` tables, and `urlState.ts` derives `VALID_RIGS` from `DJ_RIGS`.
- [x] `MixSpotlight.sectionKind` uses strict `SectionRole` (no stringly `'pre-chorus'`/`'chorus'`), and exported pure `resolveBarMixState()` is shared between `Soundtrack.tsx` and `tone-analyst` `renderTrackWindow`.
- [x] `RigConsole.tsx` routes `createEffects` `subOutput` dry to Master (bypassing Hall/Plate/Delay returns) and `airOutput` through the `effects` channel; `DjPlayer.tsx` applies role-aware Mute/Solo to `rig.layers`.
- [x] Host game wires `createMusicDirector()`, passes `beatQuantize` + live `tempo` to `<StingerPlayer>` on an un-ducked path, and passes `transitionStyleForContext` into `<DjSoundtrack>`.

## Log

- 2026-12-29: Filed from Round 1 systemic gremlin hunt.
- 2026-12-29: Closed — done and merged into `feat/studio-next` (`f836e26`).
