# @heygrady/tone-rack-wasm

## 0.2.2

### Patch Changes

- 2b7b294: Use `toneContext.addAudioWorkletModule()` and `toneContext.createAudioWorkletNode()` when targeting Tone.js's default `standardized-audio-context` wrapper so `AudioWorkletNode` constructs and connects cleanly in browsers. Never swallow construction errors into a silent zombie instrument — throw from `createWasmSynth` and return `undefined` from `prepareWasmSynthEngine`'s factory so `<RigConsole>` falls back cleanly to Web Audio `<Synth>`.

## 0.2.1

### Patch Changes

- dba3e11: Fix silent WASM lead/chords in `createWasmSynth`: connect real `AudioWorkletNode` instances through `Tone.connect()` (unwrapping `Tone.Volume`), preserve normalized `0..1` `midi.loudness` values instead of dividing by `127`, and export the zero-`tone` worklet helpers at `@heygrady/tone-rack-wasm/worklet`.

## 0.2.0

### Minor Changes

- 9a56552: Wire the 8.2 KB Rust/WASM `AudioWorklet` synth cores (`va-supersaw`, `fm-dx`, `wavetable`) into `<Soundtrack>` / `<RigConsole>` via an optional, zero-coupling `synthFactory` prop and add `createWasmSynth`, `selectWasmCore`, and `prepareWasmSynthEngine` to `@heygrady/tone-rack-wasm`. Studio DJ defaults to `WASM 8KB` once loaded with an instant `WASM 8KB` / `Web Audio` A/B toggle.
