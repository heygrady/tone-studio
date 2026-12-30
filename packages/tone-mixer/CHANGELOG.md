# @heygrady/tone-mixer

## 1.3.1

### Patch Changes

- 9235e44: - Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
  - Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
  - Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.
- Updated dependencies [9235e44]
  - @heygrady/tone-core@1.6.0

## 1.3.0

### Minor Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.
- 6114ce4: Add genre-specific procedural `effects` profiles (`disco-sweep` for French Disco and `prog-wash` for Space Prog alongside `riser-fx`), wire true SSL unconditional solo-overrides-mute and `soloSafe` aux channel support in `Channel`, and mark `RigConsole`'s delay return `soloSafe` with SSL `subMute` parity for split effects.

## 1.2.0

### Minor Changes

- f5b3446: Add permanent zero-churn 3D mixing hardware components: `ConsoleEq` (3-band `lowshelf @ 80 Hz`, `peaking @ midHz`, `highshelf @ 10 kHz`), `ParallelGrit` (bone-dry mono sub `LPF 120 Hz` + parallel `HPF 180 Hz` `tanh` saturation), `ParallelCrush` (drum bus parallel NY compression), and optional `tapeDrive` soft-clipping harmonic tape warmth on `Master`.
- bd7540d: Calibrate full-band 5-stem mix across all 9 stations (`drumsCurve`, rebalanced rigs), tighten kick sidechain `PUSH` release (`0.18s`), add `AutoWah` `bandpass`/`lowpass` mode & `-22 dBFS` envelope scaling, and switch `RigConsole` `ChannelFxRack` to zero-churn one-way reactive pedal latches.
- 4d6438a: Round 2 DSP/engine hygiene: split `tone-rack/profiles` barrel into `registry.ts` + `catalog.ts`, lazy-allocate `Tone.Chorus` in `createEffects`, add Web Audio `pitchEnv` and WASM `turn(..., over)` ramping + `WASM_SYNTH_BUNDLE_*` metadata, promote `PreDelay` to `tone-mixer`, fix `safeMute` via `safeRamp`, and retire unused duplicate `tone-mixer` `devices`/`presets` subpaths.
- 2493eba: Add classic 6-pedal zero-churn stompbox pedalboard (`Overdrive`, `Phaser`, `Rotary`, `AutoWah`, `Tremolo`, `TapeDelay`) in `packages/tone-mixer/src/pedals/` with unity `createParallelBlend` compensation and bounded feedback/Q safety.
- dc22ad8: Add Pioneer/Rekordbox-inspired dual-deck DJ mixer primitives (`<DeckIsolator>`, `<DeckMixer>`, `computeDeckTransition`, `crossfaderToDeckGains`) with 4th-order Linkwitz-Riley 3-band kill EQ, bipolar Color FX filter, and 5 transition choreography tricks.
- 40bf91a: Add `PauseMuffle`, `GameMixBus`, and deterministic adaptive DSP control primitives (`createStemRider`, `computeDuganGains`, `iso226ContourDb`).

### Patch Changes

- 615c950: Keep mounted `<Send>` nodes key-stable in `Channel` (ramping absent sends to `-Infinity` dB instead of tearing down `Tone.Gain`), add a permanent Dual-Aux `plate` return (`1.1s`) alongside the permanent `reverb` hall return in `RigConsole`, and crossfade `reverb`/`plate` send balance per song seed in `mutateRig` with zero `ConvolverNode` rebuilds.
- Updated dependencies [4d6438a]
- Updated dependencies [3e11456]
- Updated dependencies [d73d0c1]
  - @heygrady/tone-core@1.5.0
  - @heygrady/tone-math@0.4.0

## 1.1.0

### Minor Changes

- 98450f8: Expose `ceiling?: number | false` (`-24..0` dBFS clamped, default `-1`) on `<Master>`'s zero-latency soft ceiling and add an optional `limiter?: boolean` prop (default `false`) to insert a lookahead `Tone.Limiter(ceiling)` ahead of the ceiling.

### Patch Changes

- Updated dependencies [90db2ec]
  - @heygrady/tone-core@1.4.0

## 1.0.0

### Major Changes

- c04d3d7: tone-studio 1.0.0 release:

  - **@heygrady/tone-song (1.0.0)**: Typed `Section.role` & `Progression.role` with energy-delta fallbacks, automatic transition FX on `startSong.transitionTo` / `setSheets`, interlock bass clearance (`>= 56`), explicit `tempo` preservation, zero-dependency SMF Format 1 `exportMidi`, +8 chord comping patterns (`18` total), and +10 arp figures (`22` total).
  - **@heygrady/tone-session (1.0.0)**: Clean `1.0` `SoundtrackProps` (dropped 5 redundant legacy boolean props in favor of `production`), smooth exponential `cue` slewing in `SoundtrackRoom`, `cue`/`mixEngineer` parity in `songSession`, and tempo-synced `<EffectsRack>` wired through `RigConsole`.
  - **@heygrady/tone-rack (1.0.0)**: Fixed `createDrumMachine` `ToneAudioBuffer` disposal leak, added tempo-synced `riser-fx` (`options.tempo` / `setTempo`), lazy `Tone.Chorus` allocation on `space > 0`, and shared `rightNow()`.
  - **@heygrady/tone-sequencer (1.0.0)**: O(1) algebraic tab-sleep fast-forward + `seek(step)` on `ClockControl`, plus `allNotesOff()` and read-only `tap()` listeners on `PatchBay`.
  - **@heygrady/tone-mixer (1.0.0)**: Solo-in-Place (`solo?: boolean`) support on `Console` / `Channel`.
  - **@heygrady/tone-core (minor)**: Exported shared `rightNow()` time helper from `@heygrady/tone-core/nodes`.
  - **@heygrady/solid-tone (patch)**: Fixed `Distortion.tsx` double `WaveShaper.curve` assignment on initial sync.

### Patch Changes

- Updated dependencies [c04d3d7]
  - @heygrady/tone-core@1.2.0
  - @heygrady/solid-tone@3.0.1

## 0.1.1

### Patch Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

- Updated dependencies [c238f0a]
  - @heygrady/tone-core@1.1.1

## 0.1.0

### Minor Changes

- 01c6f4c: Publish the studio runtime packages for live endless game soundtracks:

  - `@heygrady/tone-song`: 16 synthwave/Night Drive sheets, 72 patterns, 7 style presets (`reinterpretSheet`), dynamic phrase-boundary transitions (`startSong.transitionTo` / `setSheets` / `findKey`), and generative song assembly (`assembleSong`).
  - `@heygrady/tone-rack`: 12 LUFS-calibrated synth and drum profiles including `sub-drone`, `modular-arp`, `analog-brass`, `cinema-strings`, `cinema-drums`, `fm-bass`, `dream-bell`, true 3-stage gated-reverb snares, per-profile HPF carving, and Juno stereo chorus.
  - `@heygrady/tone-sequencer`: dedicated lookahead `Clock` (`createClock`) and rolling-window `Sequencer` (`from` bar offset, per-bar tempo functions).
  - `@heygrady/tone-session`: live endless `<Soundtrack>` player (`@heygrady/tone-session/soundtrack`), `nightdrive` / `grid` / `outrun` rigs (`@heygrady/tone-session/rigs`), master bus glue + tape warmth, and vertical stem layering with loudness compensation.
  - `@heygrady/tone-math`, `@heygrady/tone-midi`, `@heygrady/tone-harmony`, `@heygrady/tone-rhythm`, `@heygrady/tone-mixer`: foundational music math, MIDI, harmony, rhythm, and console packages.

### Patch Changes

- Updated dependencies [0d29763]
- Updated dependencies [c99dbd4]
- Updated dependencies [3fcd0fc]
- Updated dependencies [d05212c]
- Updated dependencies [01c6f4c]
  - @heygrady/solid-tone@3.0.0
  - @heygrady/tone-core@1.1.0
  - @heygrady/tone-math@0.3.0
