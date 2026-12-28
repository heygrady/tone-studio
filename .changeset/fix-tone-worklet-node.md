---
'@heygrady/tone-rack-wasm': patch
---

Use `toneContext.addAudioWorkletModule()` and `toneContext.createAudioWorkletNode()` when targeting Tone.js's default `standardized-audio-context` wrapper so `AudioWorkletNode` constructs and connects cleanly in browsers. Never swallow construction errors into a silent zombie instrument — throw from `createWasmSynth` and return `undefined` from `prepareWasmSynthEngine`'s factory so `<RigConsole>` falls back cleanly to Web Audio `<Synth>`.
