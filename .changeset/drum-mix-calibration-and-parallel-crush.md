---
'@heygrady/tone-core': minor
'@heygrady/tone-mixer': patch
'@heygrady/tone-rack': minor
'@heygrady/tone-session': patch
'@heygrady/tone-song': patch
---

- Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
- Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
- Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.
