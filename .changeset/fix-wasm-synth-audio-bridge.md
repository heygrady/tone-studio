---
'@heygrady/tone-rack-wasm': patch
---

Fix silent WASM lead/chords in `createWasmSynth`: connect real `AudioWorkletNode` instances through `Tone.connect()` (unwrapping `Tone.Volume`), preserve normalized `0..1` `midi.loudness` values instead of dividing by `127`, and export the zero-`tone` worklet helpers at `@heygrady/tone-rack-wasm/worklet`.
