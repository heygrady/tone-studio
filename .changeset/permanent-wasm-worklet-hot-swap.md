---
'@heygrady/tone-rack-wasm': minor
'@heygrady/tone-session': patch
---

Add permanent `AudioWorkletNode` hot-swap (`reconfigure`) and once-per-session `WebAssembly.compile()` caching in `@heygrady/tone-rack-wasm`, and wire in-place `reconfigure()` into `<RigConsole>` in `@heygrady/tone-session` so cast rotations across WASM synth profiles reuse the same worklet node in `<0.01ms` with zero teardown or WASM recompilation.
