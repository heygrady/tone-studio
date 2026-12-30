# @heygrady/tone-rack

## 1.4.0

### Minor Changes

- 9235e44: - Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
  - Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
  - Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.

### Patch Changes

- Updated dependencies [9235e44]
  - @heygrady/tone-core@1.6.0

## 1.3.0

### Minor Changes

- 6114ce4: Add genre-specific procedural `effects` profiles (`disco-sweep` for French Disco and `prog-wash` for Space Prog alongside `riser-fx`), wire true SSL unconditional solo-overrides-mute and `soloSafe` aux channel support in `Channel`, and mark `RigConsole`'s delay return `soloSafe` with SSL `subMute` parity for split effects.

### Patch Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.

## 1.2.0

### Minor Changes

- 4fbe44d: Add 4 new zero-chirp cross-engine arp archetypes (`trance-pluck` on `va-supersaw`, `fm-marimba` on `fm-dx`, `chip-pulse` and `analog-harp` on `wavetable`) with matching Web Audio profiles, keeping `pitchEnv <= 0.04` and `resonance <= 0.45`, calibrated single-note `[69]` through the `nightdrive` Chorus arp fader.
- 186ac9b: Upgrade `CORE_MONO_BASS` to true mono last-note-priority fingered legato glide (zero envelope retrigger on overlap, single active voice, raised `k.min(3.3)` ladder resonance cap for `acid-303`). Map all 8 bass archetypes to WASM (`moog-bass`, `sh101-bass`, `acid-303`, `sub-drone`, `rolling-saw`, `reese-dark`, `fm-bass`, `slap-bass`), fix single-note bass RMS calibration (`[33]` A1, `maxVoices: 1`), and add matching Web Audio profiles `acid-303` and `reese-dark`.
- 0ab30d3: Add 4 new cross-engine chord/keys archetypes (`juno-poly` & `prophet-brass` on `va-supersaw`, `dx7-ep` on `fm-dx`, and `glass-pad` on `wavetable`) with matching Web Audio profiles, add `vibrato` parity on `hybrid-strings`, and calibrate 3-note chord RMS against `cinema-strings` through the `nightdrive` Chorus fader.
- 0e61ac1: Add 5 classic drum kit archetypes (`linndrum`, `tr-808`, `tr-909`, `simmons-hex`, `industrial-forge`) alongside `gated-80s` and `cinema-drums` (7 total, all 14 `DRUM_VOICES`). Upgrade `createDrumMachine` with per-voice deterministic round-robin across `snare`, `clap`, `shaker`, `tamb`, `rim`, and `toms`; dual baked soft/hard `snare` velocity layers + subtle velocity-to-rate tilt; and multi-open-hat choke tracking.
- 3365b16: Add the 5th zero-dependency Rust/WASM core (`mono-lead` with true last-note-priority fingered legato glide, PWM/saw/hard-sync oscillator modes, and ladder filter), shared control-rate expressive DSP (`vibrato`, `vibratoDelay`, `velocityFilter`, `pitchEnv`, `drift`), fix `dream-bell` → `fm-dx`, and ship matching Web Audio + WASM presets for all 8 lead archetypes (`neon-lead`, `sync-scream`, `analog-brass`, `cs80-sweep`, `dream-bell`, `fm-glass-lead`, `pwm-flute`, `formant-vox`).
- 4d6438a: Round 2 DSP/engine hygiene: split `tone-rack/profiles` barrel into `registry.ts` + `catalog.ts`, lazy-allocate `Tone.Chorus` in `createEffects`, add Web Audio `pitchEnv` and WASM `turn(..., over)` ramping + `WASM_SYNTH_BUNDLE_*` metadata, promote `PreDelay` to `tone-mixer`, fix `safeMute` via `safeRamp`, and retire unused duplicate `tone-mixer` `devices`/`presets` subpaths.
- 542ec40: Add `#![no_std]` Rust/WASM `plucked-string` (extended Karplus-Strong waveguide) and `drawbar-organ` (9-drawbar Hammond B3 / Farfisa additive bank) cores plus 10 calibrated pure-synth guitar, clavinet, organ, and Rhodes profiles with Web Audio fallback parity.
- 7f58bf9: Add key-locked, tempo-glide-safe ear-candy DSP voices (`downlifter`, `impact`) and split `subOutput`/`airOutput` routing in `createEffects` and `EffectsRack`.

### Patch Changes

- bd7540d: Calibrate full-band 5-stem mix across all 9 stations (`drumsCurve`, rebalanced rigs), tighten kick sidechain `PUSH` release (`0.18s`), add `AutoWah` `bandpass`/`lowpass` mode & `-22 dBFS` envelope scaling, and switch `RigConsole` `ChannelFxRack` to zero-churn one-way reactive pedal latches.
- Updated dependencies [4be1d9c]
- Updated dependencies [4d6438a]
- Updated dependencies [3e11456]
- Updated dependencies [d73d0c1]
  - @heygrady/tone-midi@0.3.0
  - @heygrady/tone-core@1.5.0
  - @heygrady/tone-math@0.4.0

## 1.1.0

### Minor Changes

- 90efdc0: Add 10 classic synth hardware platform profiles (`SYNTH_PLATFORMS`, `resolvePlatformBudget`) exported from both `@heygrady/tone-rack` and zero-Tone `@heygrady/tone-rack/profiles`.
- c30a2fa: Add Tier 2 offline-baked multisample synthesis engine (`bakeMultisampleBank`, `createBakedSynth`, `createBakedSynthFromProfile`) with equal-power crossfaded sustain loops, bounded polyphony with anti-click voice stealing (`oldest-released` → `oldest-active`), shared post-filter/`createEnsemble`, and zero per-note buffer allocations.
- 27860d8: Add fixed O(1) Roland `'juno'` / `'solina'` 3-tap stereo BBD `createEnsemble` and the `SoundEngineBudget` / `resolveVoiceBudget` voice-budget contract; migrate `cinema-strings`, `hybrid-strings`, `analog-brass`, and `warm-pad` to BBD ensembles to cut polyphonic oscillator load dramatically while keeping wider stereo sound and LUFS calibration; update `estimateRigNodes` to match delivered voice budgets.

### Patch Changes

- 8c24ffd: Fix 3-tap BBD ensemble crackling and pops in `createEnsemble`: normalize summed `wetBus` gain to `1/3` (preventing +9.5 dB overload on loud chords), switch delay LFOs to bipolar modulation around `center >= 0.006s` (eliminating double-offset jump), and smoothly ramp initial wet mix over `50ms`.
- 90db2ec: Add gain-staged `createSummingBus` (`coherent` `1/N` and `uncorrelated` `1/√N` laws) and equal-power de-zippered `createParallelBlend` primitives to `@heygrady/tone-core/nodes` (type-only re-exports from `@heygrady/tone-core`), and refactor `createEnsemble` to reuse both.
- Updated dependencies [90db2ec]
  - @heygrady/tone-core@1.4.0

## 1.0.3

### Patch Changes

- 39176e3: Harden endless-run Web Audio memory and CPU discipline: cap `planPhrases` history (`128` phrases), `startSong` segments (`16` bars), and `known` sheets (`16` LRU); eliminate per-step array allocations in `createClock`; share one immutable `WaveShaper` tanh curve in `createColor`; quantize `createDrumMachine` decay into 5% buckets; slim `cinema-strings` (`voices: 5, copies: 3`) and `analog-brass` (`voices: 4, copies: 2`) to cut real-time oscillator load in half; structurally memoize `RigConsole` channel inserts; and export `estimateRigNodes` / `RIG_BUDGET_WARN`.

## 1.0.2

### Patch Changes

- 63d73a5: Add `createAudioMonitor` read-only master audio health watchdog (`nan-poison`, `silent-dropout`, `context-suspended`, `context-interrupted`, `node-budget-high`, `audio-error`) and `audioProbe` live node counters in `@heygrady/tone-core`, fix per-hit `ToneBufferSource` disposal leaks in `createDrumMachine` and `createEffects` in `@heygrady/tone-rack`, and wire `onHealthEvent` into `<Soundtrack>` and Studio's Audio Health LED.
- Updated dependencies [63d73a5]
  - @heygrady/tone-core@1.3.0

## 1.0.1

### Patch Changes

- 585680a: Tighten `breathe.ts` pre-drop pocket cuts from 2 beats to 1 beat (only before high-energy `>= 0.70` drops), slim `hybrid-strings` and remove the redundant `strings-halo` layer on `tron` to cut audio-thread CPU load, and apply 3D studio mix staging across all 5 rigs.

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

## 0.5.0

### Minor Changes

- 09fe127: Big library expansion, MIDI importer, 3 new bass synth voices, and multi-layer rigs:

  - **@heygrady/tone-song**: Expanded library to 52 distinct bass patterns, 40 drum grooves, and 24 fills wired across all 7 styles, plus a zero-dependency Standard MIDI (`.mid`) → `tone-song` `.txt` importer (`importMidiPattern`).
  - **@heygrady/tone-rack**: Added 3 distinct bass synth profiles (`moog-bass`, `sh101-bass`, `slap-bass`), all calibrated within `-20..-16 LUFS`.
  - **@heygrady/tone-session**: Added multi-layer `tron` rig (layering `hybrid-strings` + `cinema-strings` and `sub-drone` + `moog-bass` via `rig.layers`), warm nocturnal `dreamwave` rig, and deterministic bass-timbre rotation in `mutateRig`.

## 0.4.1

### Patch Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

- Updated dependencies [c238f0a]
  - @heygrady/tone-core@1.1.1

## 0.4.0

### Minor Changes

- b0e9c1c: 0.6.0 Studio parity, multi-instrument layering, and hybrid orchestral voices:

  - **@heygrady/tone-sequencer**: Multi-instrument `PatchBay` fan-out (`createPatchBay` routes each part to all plugged instruments with selective unplugging and per-instrument error isolation).
  - **@heygrady/tone-rack**: Added `createSampler` + `<Sampler>` backed by `Tone.Sampler` with full 4-knob control, plus the zero-asset `'hybrid-strings'` bowed orchestral synth profile.
  - **@heygrady/tone-session**: Unified offline `songSession` with `production="studio"` parity (`production.ts`, `--raw` CLI opt-out), added `<Soundtrack pack={...} />` with optional `library`, and added extensible role-based `rig.layers` with transpose, `RigConsole` strips, `MixEngineer`, and `mutateRig` support.

## 0.3.0

### Minor Changes

- 71b57ad: Producer polish: acoustic realism, harmonic gravity, and performed automation:

  - **@heygrady/tone-song**: Harmonic gravity in the motif engine (barline anticipation push and tendency-tone suspensions) and opt-in arrangement breathing (`breathe: true` for lead/arp velocity conversation and 2-beat pre-drop pocket drops).
  - **@heygrady/tone-rack**: Stereo-swept drum kit staging (`tomhi` → `tommid` → `tomlo` L→C→R, centered kick/snare), deterministic round-robin hi-hat micro-variation, and delayed expressive vibrato on `analog-brass` and `neon-lead`.
  - **@heygrady/tone-session**: Performed 8-bar arp filter sweeps and final-bar lead/chords reverb & delay throws (`phrasePhaseAt` / `turnKnobs`), plus `breathe?: boolean` forwarded through `<Soundtrack>`.

## 0.2.0

### Minor Changes

- f481950: Next-level soundtrack synthesis, composition, and playback upgrades:

  - **@heygrady/tone-song**: True motif engine (`generateMotif`, `transformMotif`, `synthesizeLeadPattern`, `assembleSongWithMotifs`), deterministic groove humanization (`humanize`), automated transition `effects` clips (risers, swells, drop booms), and the pluggable `GenrePack` contract (`outrunPack`).
  - **@heygrady/tone-rack**: Sample-accurate velocity-tracked filters (`velocityFilter`), analog pitch drift LFO (`drift`), octave-up pad shimmer (`shimmer`), and the deterministic `riser-fx` cinematic transition FX rack (`createEffects`, `EffectsRack`, `EFFECT_NOTES`).
  - **@heygrady/tone-session**: Data-driven channel inserts (`chorus`, `distortion`, `phaser`, `highpass`, `lowpass`), `riser-fx` wired into `nightdrive`, `grid`, and `outrun` rigs, first-class key-locked stingers (`@heygrady/tone-session/stingers`), `onKeyChange` + `humanize` + `effects` props on `<Soundtrack>`, and equal-power A/B rig crossfading.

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
  - @heygrady/tone-midi@0.2.0
