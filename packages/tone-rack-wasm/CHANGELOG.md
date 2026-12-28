# @heygrady/tone-rack-wasm

## 0.3.1

### Patch Changes

- 2eac63d: Fix permanent `AudioWorkletProcessor` zombie leak on rig/track/planet swaps: add `{ type: 'dispose' }` to `WorkletMessage` and `ToneSynthWorkletProcessor` so `process()` returns `false` and lets the audio render thread terminate and GC disposed WASM synth instances immediately. Discard late-resolving `loadWasmSynth()` cores if disposed during init, and post `dispose` before disconnecting in `createWasmSynth.dispose()` and Studio's `WasmRack`.

## 0.3.0

### Minor Changes

- a4e4eb1: Expand the `#![no_std]` Rust/WASM synth core with `attack`, `sustain`, `filterEnv`, and `glide` parameters (`8,815 B` / `8.6 KB`), add curated per-profile `WASM_PROFILE_PRESETS` (`cinema-strings`, `hybrid-strings`, `warm-pad`, `analog-brass`, `neon-lead`, `glass-pluck`, `modular-arp`, `dream-bell`), and route `modular-arp` and `dream-bell` to the 4-frame morphing `wavetable` core.

## 0.2.3

### Patch Changes

- 5bc59cd: Calibrate `createWasmSynth` output gain to compensate `lib.rs` per-voice normalization (`norm = 1 / max(1, maxVoices * 0.45)`) and measured core RMS (`va-supersaw: +7 dB`, `fm-dx: -7 dB`, `wavetable: +1 dB`), eliminating the ~18–22 dB shortfall on WASM leads/chords. Queue `setParam`/`noteOn` messages in `createToneSynthWorkletClass` (capped at 64) while `loadWasmSynth()` resolves so initial knob turns are never dropped.

## 0.2.2

### Patch Changes

- 2b7b294: Use `toneContext.addAudioWorkletModule()` and `toneContext.createAudioWorkletNode()` when targeting Tone.js's default `standardized-audio-context` wrapper so `AudioWorkletNode` constructs and connects cleanly in browsers. Never swallow construction errors into a silent zombie instrument — throw from `createWasmSynth` and return `undefined` from `prepareWasmSynthEngine`'s factory so `<RigConsole>` falls back cleanly to Web Audio `<Synth>`.

## 0.2.1

### Patch Changes

- dba3e11: Fix silent WASM lead/chords in `createWasmSynth`: connect real `AudioWorkletNode` instances through `Tone.connect()` (unwrapping `Tone.Volume`), preserve normalized `0..1` `midi.loudness` values instead of dividing by `127`, and export the zero-`tone` worklet helpers at `@heygrady/tone-rack-wasm/worklet`.

## 0.2.0

### Minor Changes

- 9a56552: Wire the 8.2 KB Rust/WASM `AudioWorklet` synth cores (`va-supersaw`, `fm-dx`, `wavetable`) into `<Soundtrack>` / `<RigConsole>` via an optional, zero-coupling `synthFactory` prop and add `createWasmSynth`, `selectWasmCore`, and `prepareWasmSynthEngine` to `@heygrady/tone-rack-wasm`. Studio DJ defaults to `WASM 8KB` once loaded with an instant `WASM 8KB` / `Web Audio` A/B toggle.
