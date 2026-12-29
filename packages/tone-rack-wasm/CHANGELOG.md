# @heygrady/tone-rack-wasm

## 0.5.0

### Minor Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.

## 0.4.0

### Minor Changes

- 4fbe44d: Add 4 new zero-chirp cross-engine arp archetypes (`trance-pluck` on `va-supersaw`, `fm-marimba` on `fm-dx`, `chip-pulse` and `analog-harp` on `wavetable`) with matching Web Audio profiles, keeping `pitchEnv <= 0.04` and `resonance <= 0.45`, calibrated single-note `[69]` through the `nightdrive` Chorus arp fader.
- 186ac9b: Upgrade `CORE_MONO_BASS` to true mono last-note-priority fingered legato glide (zero envelope retrigger on overlap, single active voice, raised `k.min(3.3)` ladder resonance cap for `acid-303`). Map all 8 bass archetypes to WASM (`moog-bass`, `sh101-bass`, `acid-303`, `sub-drone`, `rolling-saw`, `reese-dark`, `fm-bass`, `slap-bass`), fix single-note bass RMS calibration (`[33]` A1, `maxVoices: 1`), and add matching Web Audio profiles `acid-303` and `reese-dark`.
- 0ab30d3: Add 4 new cross-engine chord/keys archetypes (`juno-poly` & `prophet-brass` on `va-supersaw`, `dx7-ep` on `fm-dx`, and `glass-pad` on `wavetable`) with matching Web Audio profiles, add `vibrato` parity on `hybrid-strings`, and calibrate 3-note chord RMS against `cinema-strings` through the `nightdrive` Chorus fader.
- 3365b16: Add the 5th zero-dependency Rust/WASM core (`mono-lead` with true last-note-priority fingered legato glide, PWM/saw/hard-sync oscillator modes, and ladder filter), shared control-rate expressive DSP (`vibrato`, `vibratoDelay`, `velocityFilter`, `pitchEnv`, `drift`), fix `dream-bell` → `fm-dx`, and ship matching Web Audio + WASM presets for all 8 lead archetypes (`neon-lead`, `sync-scream`, `analog-brass`, `cs80-sweep`, `dream-bell`, `fm-glass-lead`, `pwm-flute`, `formant-vox`).
- 54d469d: - `@heygrady/tone-dj`: Replace fixed modulo chapter cycling with a deterministic constrained Markov chapter walk (never repeating back-to-back chapters) and energy-delta driven transition selection (`riser-drop` on big lifts, `ambient-bridge`/`filter-wash` on big drops, `bass-swap`/`filter-wash` on steady grooves).
  - `@heygrady/tone-rack-wasm`: Add 4th `#![no_std]` Rust/WASM synth core `mono-bass` (`core_id = 3`: dual detuned PolyBLEP saws, tight mono sub-octave, snappy filter envelope, 24dB ZDF ladder filter) and map `moog-bass` & `sh101-bass` onto it.
- a560fa1: Add permanent `AudioWorkletNode` hot-swap (`reconfigure`) and once-per-session `WebAssembly.compile()` caching in `@heygrady/tone-rack-wasm`, and wire in-place `reconfigure()` into `<RigConsole>` in `@heygrady/tone-session` so cast rotations across WASM synth profiles reuse the same worklet node in `<0.01ms` with zero teardown or WASM recompilation.
- 4d6438a: Round 2 DSP/engine hygiene: split `tone-rack/profiles` barrel into `registry.ts` + `catalog.ts`, lazy-allocate `Tone.Chorus` in `createEffects`, add Web Audio `pitchEnv` and WASM `turn(..., over)` ramping + `WASM_SYNTH_BUNDLE_*` metadata, promote `PreDelay` to `tone-mixer`, fix `safeMute` via `safeRamp`, and retire unused duplicate `tone-mixer` `devices`/`presets` subpaths.
- 542ec40: Add `#![no_std]` Rust/WASM `plucked-string` (extended Karplus-Strong waveguide) and `drawbar-organ` (9-drawbar Hammond B3 / Farfisa additive bank) cores plus 10 calibrated pure-synth guitar, clavinet, organ, and Rhodes profiles with Web Audio fallback parity.

### Patch Changes

- b0b2e86: Soft-clip the `plucked-string` voice output so pick transients no longer spike far above the RMS level, and retrim the plucked presets to keep loudness parity.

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
