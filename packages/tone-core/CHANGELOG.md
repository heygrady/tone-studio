# @heygrady/tone-core

## 1.6.0

### Minor Changes

- 9235e44: - Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
  - Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
  - Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.

## 1.5.0

### Minor Changes

- 3e11456: Add pure zero-Tone `createHealthLogger` to `@heygrady/tone-core` (and `./nodes`), add typed `DJ_RIGS` / `getRigById` to `@heygrady/tone-session/rigs`, add high-level `<DjSoundtrack>` to `@heygrady/tone-session` (and `./soundtrack`), and reuse `getRigById` and `createHealthLogger` in `apps/studio` DJ.

### Patch Changes

- 4d6438a: Round 2 DSP/engine hygiene: split `tone-rack/profiles` barrel into `registry.ts` + `catalog.ts`, lazy-allocate `Tone.Chorus` in `createEffects`, add Web Audio `pitchEnv` and WASM `turn(..., over)` ramping + `WASM_SYNTH_BUNDLE_*` metadata, promote `PreDelay` to `tone-mixer`, fix `safeMute` via `safeRamp`, and retire unused duplicate `tone-mixer` `devices`/`presets` subpaths.

## 1.4.0

### Minor Changes

- 90db2ec: Add gain-staged `createSummingBus` (`coherent` `1/N` and `uncorrelated` `1/√N` laws) and equal-power de-zippered `createParallelBlend` primitives to `@heygrady/tone-core/nodes` (type-only re-exports from `@heygrady/tone-core`), and refactor `createEnsemble` to reuse both.

## 1.3.1

### Patch Changes

- 8b331a7: Expose `contextTime`, `contextTimeAdvancing`, `destinationMuted`, and `destinationVolumeDb` in `AudioHealthSnapshot` / `AudioHealthEvent`, and add `'clock-frozen'` detection with rate-limited `suspend().then(resume)` recovery in `createAudioMonitor`.

## 1.3.0

### Minor Changes

- 63d73a5: Add `createAudioMonitor` read-only master audio health watchdog (`nan-poison`, `silent-dropout`, `context-suspended`, `context-interrupted`, `node-budget-high`, `audio-error`) and `audioProbe` live node counters in `@heygrady/tone-core`, fix per-hit `ToneBufferSource` disposal leaks in `createDrumMachine` and `createEffects` in `@heygrady/tone-rack`, and wire `onHealthEvent` into `<Soundtrack>` and Studio's Audio Health LED.

## 1.2.0

### Minor Changes

- c04d3d7: tone-studio 1.0.0 release:

  - **@heygrady/tone-song (1.0.0)**: Typed `Section.role` & `Progression.role` with energy-delta fallbacks, automatic transition FX on `startSong.transitionTo` / `setSheets`, interlock bass clearance (`>= 56`), explicit `tempo` preservation, zero-dependency SMF Format 1 `exportMidi`, +8 chord comping patterns (`18` total), and +10 arp figures (`22` total).
  - **@heygrady/tone-session (1.0.0)**: Clean `1.0` `SoundtrackProps` (dropped 5 redundant legacy boolean props in favor of `production`), smooth exponential `cue` slewing in `SoundtrackRoom`, `cue`/`mixEngineer` parity in `songSession`, and tempo-synced `<EffectsRack>` wired through `RigConsole`.
  - **@heygrady/tone-rack (1.0.0)**: Fixed `createDrumMachine` `ToneAudioBuffer` disposal leak, added tempo-synced `riser-fx` (`options.tempo` / `setTempo`), lazy `Tone.Chorus` allocation on `space > 0`, and shared `rightNow()`.
  - **@heygrady/tone-sequencer (1.0.0)**: O(1) algebraic tab-sleep fast-forward + `seek(step)` on `ClockControl`, plus `allNotesOff()` and read-only `tap()` listeners on `PatchBay`.
  - **@heygrady/tone-mixer (1.0.0)**: Solo-in-Place (`solo?: boolean`) support on `Console` / `Channel`.
  - **@heygrady/tone-core (minor)**: Exported shared `rightNow()` time helper from `@heygrady/tone-core/nodes`.
  - **@heygrady/solid-tone (patch)**: Fixed `Distortion.tsx` double `WaveShaper.curve` assignment on initial sync.

## 1.1.1

### Patch Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

## 1.1.0

### Minor Changes

- d05212c: `renderChannels` records in stereo, or with more channels, and can wait until everything is ready to play.

### Patch Changes

- 3fcd0fc: A recording from `renderOffline` no longer changes afterwards. In Node, its samples were memory that the audio engine used again.

## 1.0.1

### Patch Changes

- 03987f9: Fixed: sounds stay as they are when the browser interrupts audio and starts it again, for example for a phone call. Before, every setting was added once more each time, so sounds became higher, brighter and louder. A sound that is held while audio starts now begins only when everything is ready.

## 1.0.0

### Major Changes

- d88a141: This is a new package under an old name. It plays Tone.js sounds by name, without lost hits, clicks or clipping, and it works without a framework. Tone.js loads on the first key press, click or touch.

  The maths helpers that had this name are now in `tone-math`, which is not published.

  It has ES modules only, for Node 24.
