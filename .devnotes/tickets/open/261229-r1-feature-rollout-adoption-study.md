---
title: Round 1 — Feature rollout & adoption study (partial and stranded features)
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Comprehensive inventory of features implemented across `tone-studio` packages that were only partially rolled out or stranded before reaching the live studio app, offline calibrator, or host game — plus a prioritized rollout burn-down checklist.

## Landed in Round 1 Integration

- [x] `createEffects` split `subOutput`/`airOutput` wired in `RigConsole` (`SplitEffectsPlayer`).
- [x] `createMusicDirector`, `transitionStyleForContext`, and quantized un-ducked `StingerPlayer` wired in the host game.
- [x] `defaultMixEngineer` spotlight/tonicHz/phrasePhase (`resolveBarMixState`) and `grooveForStyle` wired into offline `tone-analyst` `calibrate.ts`.
- [x] `<Sequencer>` forwards `backbeatDelayMs` and `chordStrumMs` (`packages/tone-sequencer/src/Sequencer.tsx`).
- [x] `GameMixBus` dual-follower gain scaling fixed (`0.5 / threshold`, `packages/tone-mixer/src/console/GameMixBus.tsx`).
- [x] `RIGS` covers all 7 styles (`darksynth`, `starlight`, `ambient` mapped in `packages/tone-session/src/rigs/index.ts`).
- [x] `tone-song` main barrel exports all 7 packs (`darksynthPack`, `dreamwavePack`, `starlightPack`).
- [x] `apps/studio` `djAdapter.ts` reads `layer.patterns` and formats `replayCommand` with base seed.
- [x] Single-source-of-truth `CAST_POOLS` / `INSTRUMENT_CATALOG` and `STYLE_DESCRIPTORS` wired across `tone-rack`, `tone-rack-wasm`, `tone-song`, `tone-session`, and `tone-analyst`.

## Remaining Rollout Burn-Down

### P0 — Silent Drops, Parity & Consumer Consolidation

- [x] **Adopt `<GameMixBus>` / `<PauseMuffle>` in host game** (replace custom `MusicRoomNode` now that dual-follower scaling is fixed).
- [x] **Unify Studio `DjPlayer` on `<DjSoundtrack>`** (expose `autoRotate`, `initialTrack`, imperative skip/station controls, and telemetry hooks on `<DjSoundtrack>` so Studio and game run the exact same controller).
- [x] **Render `rig.layers` in Studio `ConsoleStrip` & `DawRack`** (e.g., `tron`'s `bass-bite` strip) and wire native `Channel` `solo` through `RigConsole.tsx`.
- [x] **Derive `DawRack` keyboard ranges from `PROFILES[spec.profile].range`** (replace hardcoded `KEYBOARD_RANGES`) and unify WASM bundle size badge string (`15.0 KB` / `4.9 KB gz`).
- [x] **Fix `createDj` `handoffTriggered` always-`false` flag**, use `pickFormForStyle(style, rng)`, seed Track 1 key from `rng`, and choose station pack dynamically instead of hardcoding `outrunPack`.
- [x] **Lazy-allocate `Tone.Chorus` in `createEffects.ts`** when `space === 0` (matching `createSynth.ts`).

### P1 — Shared Modules, Offline Parity & Engine Symmetry

- [x] **Close remaining `calibrate.ts` & `songSession.ts` parity gaps:** include `effects` stem, `rig.layers` (`bass-bite`), `delay` return, `relStems` check in `compareStationToReference`, `checkDnaSpread` gate in `runAudit`, per-bar `resolveBarMixState` in `songSession.ts`, and offline `scoreTransition` handoff scorer.
- [x] **Extract shared Studio hooks & reuse `createMeter`:** move duplicated `pointerdown`/Spacebar unlock listeners into one shared hook; replace raw `ChannelSplitterNode`/`AnalyserNode` boilerplate in `ConsoleStrip.tsx` with `createMeter`; unify DJ & Soundtrack URL state codecs + telemetry payloads; share `prepareWasmSynthEngine` helper with `WasmRack.tsx`.
- [ ] **Close top Web Audio ↔ WASM parity gaps:** add `highpass` & `sub` params to WASM, honor `over` ramp duration in `createWasmSynth.turn()`, move WASM `noteOn`/`noteOff` off `setTimeout` onto sample-accurate worklet offsets, and add `pitchEnv` to Web Audio `SynthProfile`.
- [ ] **Expose `Master` `tapeDrive`, `ceiling`, `limiter` in `Rig` schema** and promote inline `PreDelay` from `RigConsole.tsx` into `tone-mixer/console`.
- [ ] **Wire or A/B-evaluate Wave 3 adaptive mixer utilities** (`createStemRider`, `computeDuganGains`, `iso226ContourDb`) and lead-sidechain unmasking in `RigConsole.tsx`.
- [x] **Implement `'final-chorus-lift'` and resolve `'stop-time'`** in `tone-song` `SECTION_MOMENTS`; add `moment`/`harmonicPush` round-trip to `.txt` format & `show`.

### P2 — Rationalize Stranded Subsystems & Cleanup

- [x] **Decide fate of stranded subpaths:** `@heygrady/tone-mixer/devices` & `@heygrady/tone-mixer/presets` retired (`4d6438a`); `safeMute`/`safeSet` in `@heygrady/tone-core/nodes` and MIDI validators/velocity curves in `@heygrady/tone-midi` audited and retained as documented published public APIs.
- [x] **Host game polish:** route `menuSounds.ts` through the `solid-tone` bus, trigger `'victory'` / `'danger'` stingers, remove dead `playlist.ts` (`buildPlacePlaylist`) & unused `rig: 'nightdrive'` metadata in `moods.ts`.

## Log

- 2026-12-29: Filed from Round 1 systemic gremlin hunt; populated with complete P0/P1/P2 burn-down from 3-slice Feature Rollout & Adoption Study (`DSP/Mixer`, `Song/DJ/Analyst`, `Studio/Game`).
- 2026-12-29: Completed Round 2 Lane 3 Studio + host game consolidation items.
- 2026-12-29: Closed remaining `tone-analyst` offline parity gaps (stereo `delay` return + `scoreTransition` handoff scorer), audited `tone-core` (`safeMute`/`safeSet`) and `tone-midi` (validators/velocity curves) and retained them as documented published public APIs, and reconciled completed rollout checkboxes.
