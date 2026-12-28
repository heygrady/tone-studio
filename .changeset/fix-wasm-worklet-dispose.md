---
'@heygrady/tone-rack-wasm': patch
---

Fix permanent `AudioWorkletProcessor` zombie leak on rig/track/planet swaps: add `{ type: 'dispose' }` to `WorkletMessage` and `ToneSynthWorkletProcessor` so `process()` returns `false` and lets the audio render thread terminate and GC disposed WASM synth instances immediately. Discard late-resolving `loadWasmSynth()` cores if disposed during init, and post `dispose` before disconnecting in `createWasmSynth.dispose()` and Studio's `WasmRack`.
