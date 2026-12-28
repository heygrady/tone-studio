---
'@heygrady/tone-rack-wasm': patch
---

Calibrate `createWasmSynth` output gain to compensate `lib.rs` per-voice normalization (`norm = 1 / max(1, maxVoices * 0.45)`) and measured core RMS (`va-supersaw: +7 dB`, `fm-dx: -7 dB`, `wavetable: +1 dB`), eliminating the ~18–22 dB shortfall on WASM leads/chords. Queue `setParam`/`noteOn` messages in `createToneSynthWorkletClass` (capped at 64) while `loadWasmSynth()` resolves so initial knob turns are never dropped.
