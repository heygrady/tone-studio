---
'@heygrady/tone-core': minor
'@heygrady/tone-mixer': patch
'@heygrady/tone-rack': patch
'@heygrady/tone-session': patch
'@heygrady/tone-song': patch
---

- Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, wiring `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects` and RMS-normalizing all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
- Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
- Calibrate high-crest percussion (`hat`, `open`, `crash`, `ride`, `clap`, `shaker`, `tamb`) across all 7 drum kits to studio `rms80ms` pockets, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.
