---
title: Fix drum buffer leak, Distortion double-curve, clock sleep spin, and tempo-synced risers
status: closed
track: audio
created: 2026-12-27
updated: 2026-12-27
---

Lane 2 domain review found three mechanical P0 bugs and one musicality P1 bug in the audio engine:
1. `createDrumMachine` overwrites `pad.sample` on `decay` changes without disposing the old `ToneAudioBuffer`, and `dispose()` never disposes cached buffers.
2. `Distortion.tsx` in `solid-tone` can assign `WaveShaper.curve` twice on initial sync in `standardized-audio-context`.
3. `createClock` loops synchronously one 16th at a time after a long browser tab sleep instead of fast-forwarding algebraically, and lacks `seek(step)`.
4. `riser-fx` (`createEffects.ts`) hardcodes 120 BPM (`4.0s` riser, `2.0s` swell), causing risers to miss beat drops at other tempos.

## Done when

- [ ] `createDrumMachine` disposes replaced buffers on `decay` rebuild and disposes all cached buffers in `dispose()`.
- [ ] `Distortion.tsx` avoids double-assigning `WaveShaper.curve` on initial sync.
- [ ] `createClock` fast-forwards algebraically after sleep (`at < now - length * STEPS_PER_BAR`) and exposes `seek(step)`.
- [ ] `createEffects` supports tempo scaling (`setTempo` / `tempo` prop via `EffectsRack` & `RigConsole`) so 2-bar risers and 1-bar swells land dead-on the beat drop at any BPM.
- [ ] Unit tests verify all four fixes.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 2).

- 2026-12-27: Done in 1.0.0.
