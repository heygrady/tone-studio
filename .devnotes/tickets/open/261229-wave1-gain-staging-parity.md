---
title: Wave 1 — Gain staging, WASM mono parity, sub-mono fix & parallel FX compensation
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket E) and `yarn calibrate` identified four root causes behind stem-balance drift and `CAST_POOLS` loudness jumps:

1. `packages/tone-rack-wasm/src/createWasmSynth.ts` defaults `profile.voices ?? 8` and applies `voiceNormDbFor(8) = +11.13 dB` even for `mono-bass` and `mono-lead` (which ignore `max_voices` in `lib.rs`).
2. `CORE_MONO_BASS` lets wide stereo detune (`reese-dark`) decorrelate low frequencies, causing `forge-dark` to fail `subMonoCorr >= 0.85` (`0.691` measured).
3. Uncompensated parallel/nonlinear FX (`ParallelGrit`, `ParallelCrush`, `Master` `TapeStage`) add `+2.6..+3.2 dB` loudness jumps when driven.
4. `bass`/`arp`/`lead` WASM presets spread up to `±10.4 dB` from part medians without role-aware gain trims.

## Done when

- [ ] `mono-bass` and `mono-lead` use `maxVoices = 1` and `voiceNormDb = 0` in both `createWasmSynth` and `reconfigure`.
- [ ] `CORE_MONO_BASS` keeps sub/fundamental energy strictly mono (`subMonoCorr >= 0.85` across all 7 stations).
- [ ] `Master` `TapeStage`, `ParallelGrit`, and `ParallelCrush` are gain-compensated at unity slope.
- [ ] All 30 WASM presets pass `yarn calibrate` within `±2.2 dB` of their part median and pass stem hierarchy checks.

## Log

- 2026-12-29: Filed from Thicket E audit; Wave 1 implementation in flight on `feat/wave1-gain-parity`.
