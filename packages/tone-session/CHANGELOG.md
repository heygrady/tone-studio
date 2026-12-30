# @heygrady/tone-session

## 1.5.1

### Patch Changes

- 9235e44: - Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
  - Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
  - Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.
- Updated dependencies [9235e44]
  - @heygrady/tone-core@1.6.0
  - @heygrady/tone-mixer@1.3.1
  - @heygrady/tone-rack@1.4.0
  - @heygrady/tone-song@1.3.1

## 1.5.0

### Minor Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.
- 6114ce4: Add genre-specific procedural `effects` profiles (`disco-sweep` for French Disco and `prog-wash` for Space Prog alongside `riser-fx`), wire true SSL unconditional solo-overrides-mute and `soloSafe` aux channel support in `Channel`, and mark `RigConsole`'s delay return `soloSafe` with SSL `subMute` parity for split effects.
- 6114ce4: Add genre-native song forms for French Disco (`disco-groove`, `french-filter`, `disco-anthem`) and Space Prog (`prog-suite`, `floyd-ballad`, `space-odyssey`), expand `SECTION_ROLES` to 13 semantic roles with `sectionRoleCategory`, add section-level harmonic modulation (`keyShift` / `modeShift`) via `effectiveSectionKey`, and wire solo/reprise/bridge/coda mix automation and live Studio timeline & modulation displays.

### Patch Changes

- Updated dependencies [6114ce4]
- Updated dependencies [6114ce4]
- Updated dependencies [6114ce4]
  - @heygrady/tone-mixer@1.3.0
  - @heygrady/tone-rack@1.3.0
  - @heygrady/tone-song@1.3.0
  - @heygrady/tone-dj@0.3.0

## 1.4.0

### Minor Changes

- 501f967: Counter-pan `arp` onto the opposite stereo side from `lead` in `mutateRig`, add Chorus `arp` sparkle lift (`partTone += 0.05`) and phrase-end `+1.5 dB` delay throw in `mixEngineer`, and tighten `outrun`/`grid` arp reverb sends to `-11 dB`.
- 4444fa2: Keep bass strictly bone-dry across rigs, `mutateRig`, and `mixEngineer` transitions; differentiate kick-bass sidechain `duck` depth by style; rotate bass profiles for `outrun`, `grid`, `tron`, and `rig.layers`; add Chorus bass tone bite lift, smoothstep `bass-swap`, and `'riser-drop'` bass HPF pull.
- 8306853: Add optional `eq`, `grit`, and `crush` channel schema fields with tailored per-rig 3-band Console EQ curves; wire live `spotlight` (`leadActive`, `bassSolo`, `drumBreak`, `sectionKind`) from `Soundtrack` into `mixEngineer` for clarity pocket, bass solo lean-in, drum break punch, and pre-chorus→chorus 3D bloom; and add permanent `PreDelay` (`32ms` Hall / `20ms` Plate) and band-limited `400 Hz–5 kHz` `PingPongDelay` returns in `RigConsole`.
- c4f9942: Add optional ascending `chordStrumMs` micro-roll to `createSequencer` (wired via `chordStrumForStyle` in `Soundtrack`), enable gentle stereo `chorus` inserts across all 5 rigs with style-tiered chord reverb, add subtle chord counter-pan / `chorus.wet` DNA jitter, and add Chorus chord `partTone` bloom.
- 8982aa4: Add opt-in `variableTrackLength` phrase-locked track durations in `createDj` and `<DjSoundtrack>`, wire live `<DeckIsolator>` 3-band kill EQ + Color FX transitions into `<Soundtrack>` / `<RigConsole>`, and refine synthwave station arcs (`synthwave-fm`, `nightdrive-radio`, `tron-grid`, `solar-flare`) for consistent multi-track energy.
- 4cfa940: Add tailored per-station DJ journey arcs, expand Timbral DNA into full compatible Instrument Cast rotation (`bass`, `chords`, `arp`, `lead`), drop dead `reverb.decay` jitter under Permanent Console, and add real DJ transition crossfade automation (`bass-swap`, `filter-wash`, `ambient-bridge`, `riser-drop`) in `MixEngineer`.
- 0dc95ee: Add style-aware `grooveForStyle` swing and optional `backbeatDelayMs` snare/clap pocket delay (`+4..+7ms` on beats 2 & 4). Add `drums` to `CAST_POOLS` and deterministic per-song drum room archetypes (`dry-tight`, `vintage-plate`, `big-80s-hall`) in `timbreDna`. Add Verse→Chorus drum punch lift (`+0.08` tone, `+1.5 dB` plate) and `'riser-drop'` DJ HPF drum sweep using the permanent `ChannelFxRack` HPF slot in `mixEngineer`.
- 615c950: Keep mounted `<Send>` nodes key-stable in `Channel` (ramping absent sends to `-Infinity` dB instead of tearing down `Tone.Gain`), add a permanent Dual-Aux `plate` return (`1.1s`) alongside the permanent `reverb` hall return in `RigConsole`, and crossfade `reverb`/`plate` send balance per song seed in `mutateRig` with zero `ConvolverNode` rebuilds.
- d7b324b: Replace recursive `<InsertChain>` in `<RigConsole>` with a permanent fixed-slot bypassable pedalboard (`ChannelFxRack`: `HPF → LPF → Chorus`) so rig swaps that change inserts never unmount channel instruments or WASM `AudioWorkletNode`s. Wire the `plate` aux return send into `defaultMixEngineer` so `space` sweeps and `filter-wash`/`ambient-bridge` transitions dynamically crossfade Hall vs Plate, and add a Node 24 multi-rig node-churn soak test.
- 4be1d9c: Add optional `legato` and `articulation` (`normal | staccato | tenuto | accent`) fields to `ClipNote` and `legato` to `Midi` note-on events. Support true fingered legato overlap ordering (`on` before previous `off`) and articulation gate/loudness shaping in `createSequencer`. Give `lead` true L/C/R stereo staging (`-0.28..+0.28`) in `timbreDna`, add a `leadActive` clarity pocket (`chords -1.5 dB`, `arp -1.8 dB`), Verse→Chorus lead lift, and phrase-tail delay throws in `mixEngineer`.
- a1b95ae: Add explicit 4-tier mood precedence (`baseMoods` on `<Soundtrack>`, `<DjSoundtrack>` `transitionStyle` + `outrunPack` alignment), strict `SectionRole` spotlight typing, exported `resolveBarMixState()` shared with offline calibration, exhaustive `StyleName` production tables, and split `createEffects` `subOutput`/`airOutput` routing in `RigConsole`.
- 8fc1b1b: Consolidate `<DjSoundtrack>` with `DjController` (`onController`), `autoRotate`, `initialTrack`, `pack`, `mutedParts`, `soloPart`, and `onHealthSnapshot`; wire native `<Channel solo>` across `rig.parts` and `rig.layers` in `RigConsole`; wire `grooveForStyle` + `resolveBarMixState` into `songSession`; and replace wildcard re-exports in `rigs/index.ts` with explicit named exports.
- 3e11456: Add pure zero-Tone `createHealthLogger` to `@heygrady/tone-core` (and `./nodes`), add typed `DJ_RIGS` / `getRigById` to `@heygrady/tone-session/rigs`, add high-level `<DjSoundtrack>` to `@heygrady/tone-session` (and `./soundtrack`), and reuse `getRigById` and `createHealthLogger` in `apps/studio` DJ.
- 9228cbc: Extend `ChannelInsertSchema` (backward-compatible) with typed stompbox pedalboard inserts (`overdrive`, `phaser` feedback, `rotary`, `autowah`, `tremolo`, `tapedelay`) ready for Wave A pedalboard wiring.
- eb69203: Decouple `RigConsole`, `mixEngineer`, and `timbreDna` from hardcoded synthwave mastering/mix rules via optional `masterProfile` and `mixPolicy` on `RigSchema`; make `createDj` pluggable for custom stations, genre packs, and `useNaturalCueOut` cue-sheet handoffs; reuse shared `STEPS_PER_BAR` and accept custom `StationReferenceTarget` in `tone-analyst`.
- 8a52fc8: Add pure-synthesis + stompbox pedalboard rigs `frenchDisco` (`french-disco`) and `spaceProg` (`space-prog`), genre-scoped Timbral DNA cast pools, `french-disco` and `space-prog` DJ radio stations, and matching calibration reference targets.
- e918d4b: Make `grooveForStyle`, `chordStrumForStyle`, and new tempo-proportional `backbeatDelayForStyle` update reactively per active sheet in `Soundtrack`; wire form-aware `phraseBars` (4 vs 8) into `phrasePhaseAt`; add intra-song pre-drop HPF/wash tension sweeps across the final 2 bars of `'build'` sections; wire `ParallelGrit` and `ParallelCrush` onto `LayerStrip` in `RigConsole`; and add subsonic HPF protection on `effects` channels across all 5 rigs.
- 12d72e9: Add key-tracked `ConsoleEq` frequency carving (`tonicHz` via `tonicSubHzFromKey`), smooth S-curve Verse/Chorus lift ramps in `mixEngineer`, live key-locked `rootMidi` routing to `EffectsRack` in `RigConsole`, `slewedCueMoods` propagation into `latestMoods` for cue-only callers, stateful `createMusicDirector` with hysteresis and dwell time, and optional `beatQuantize` / `quantizeDelayMs` on `StingerPlayer`.

### Patch Changes

- ce925d4: Extract the zero-Tone, zero-Solid generative DJ radio engine (`camelot`, `stations`, `createDj`, `createTelemetryEvent`) into `@heygrady/tone-dj`. `@heygrady/tone-session/dj` continues to re-export the full API for backwards compatibility.
- bd7540d: Calibrate full-band 5-stem mix across all 9 stations (`drumsCurve`, rebalanced rigs), tighten kick sidechain `PUSH` release (`0.18s`), add `AutoWah` `bandpass`/`lowpass` mode & `-22 dBFS` envelope scaling, and switch `RigConsole` `ChannelFxRack` to zero-churn one-way reactive pedal latches.
- a560fa1: Add permanent `AudioWorkletNode` hot-swap (`reconfigure`) and once-per-session `WebAssembly.compile()` caching in `@heygrady/tone-rack-wasm`, and wire in-place `reconfigure()` into `<RigConsole>` in `@heygrady/tone-session` so cast rotations across WASM synth profiles reuse the same worklet node in `<0.01ms` with zero teardown or WASM recompilation.
- ab39fde: Fix `SongWindow` lookahead blind spot by invalidating and recomposing unplayed transition bars on `transitionTo`/`setSheets`, replace split track identity signals with a single atomic `activeTrack` tuple in `<DjSoundtrack>` / `<Soundtrack>`, smooth non-drop transition release, and protect ringing `PingPongDelay` tails via a brief duck/feedback-clear before tempo retiming.
- Updated dependencies [9d3a955]
- Updated dependencies [4fbe44d]
- Updated dependencies [877afc4]
- Updated dependencies [186ac9b]
- Updated dependencies [f5b3446]
- Updated dependencies [82556a5]
- Updated dependencies [ddaff34]
- Updated dependencies [dc5cc55]
- Updated dependencies [c4f9942]
- Updated dependencies [0ab30d3]
- Updated dependencies [8982aa4]
- Updated dependencies [1b7ffa2]
- Updated dependencies [f76068b]
- Updated dependencies [7d5facb]
- Updated dependencies [0dc95ee]
- Updated dependencies [0e61ac1]
- Updated dependencies [615c950]
- Updated dependencies [ce925d4]
- Updated dependencies [bd7540d]
- Updated dependencies [4ae40b2]
- Updated dependencies [4be1d9c]
- Updated dependencies [c187ab4]
- Updated dependencies [3365b16]
- Updated dependencies [54d469d]
- Updated dependencies [4b80540]
- Updated dependencies [4d6438a]
- Updated dependencies [ece24b8]
- Updated dependencies [3e11456]
- Updated dependencies [dab28d0]
- Updated dependencies [76b2f2d]
- Updated dependencies [2bcd3d4]
- Updated dependencies [2493eba]
- Updated dependencies [542ec40]
- Updated dependencies [e7e053b]
- Updated dependencies [eb69203]
- Updated dependencies [d73d0c1]
- Updated dependencies [aa96664]
- Updated dependencies [8a52fc8]
- Updated dependencies [dc22ad8]
- Updated dependencies [4c1a3d5]
- Updated dependencies [7f58bf9]
- Updated dependencies [40bf91a]
  - @heygrady/tone-song@1.2.0
  - @heygrady/tone-rack@1.2.0
  - @heygrady/tone-mixer@1.2.0
  - @heygrady/tone-sequencer@1.1.0
  - @heygrady/tone-dj@0.2.0
  - @heygrady/tone-midi@0.3.0
  - @heygrady/tone-core@1.5.0
  - @heygrady/tone-math@0.4.0

## 1.3.0

### Minor Changes

- 571accc: Add `'solar-flare'` and `'forge-dark'` DJ stations to `@heygrady/tone-session/dj`.

## 1.2.0

### Minor Changes

- 9a56552: Wire the 8.2 KB Rust/WASM `AudioWorklet` synth cores (`va-supersaw`, `fm-dx`, `wavetable`) into `<Soundtrack>` / `<RigConsole>` via an optional, zero-coupling `synthFactory` prop and add `createWasmSynth`, `selectWasmCore`, and `prepareWasmSynthEngine` to `@heygrady/tone-rack-wasm`. Studio DJ defaults to `WASM 8KB` once loaded with an instant `WASM 8KB` / `Web Audio` A/B toggle.

## 1.1.6

### Patch Changes

- 27860d8: Add fixed O(1) Roland `'juno'` / `'solina'` 3-tap stereo BBD `createEnsemble` and the `SoundEngineBudget` / `resolveVoiceBudget` voice-budget contract; migrate `cinema-strings`, `hybrid-strings`, `analog-brass`, and `warm-pad` to BBD ensembles to cut polyphonic oscillator load dramatically while keeping wider stereo sound and LUFS calibration; update `estimateRigNodes` to match delivered voice budgets.
- Updated dependencies [90efdc0]
- Updated dependencies [8c24ffd]
- Updated dependencies [98450f8]
- Updated dependencies [c30a2fa]
- Updated dependencies [27860d8]
- Updated dependencies [90db2ec]
  - @heygrady/tone-rack@1.1.0
  - @heygrady/tone-mixer@1.1.0
  - @heygrady/tone-core@1.4.0

## 1.1.5

### Patch Changes

- 29784cc: Allow `Clock` `startAt` to accept a getter `() => number` and pass `startAt={() => resumeStep}` from `<Soundtrack>` so `Clock` resumes at the live step instead of step `0` after `AudioContext` `suspended -> running` or `playing` toggles; also guard `songWindow.advance()` to re-compose on backward seeks.
- 39176e3: Harden endless-run Web Audio memory and CPU discipline: cap `planPhrases` history (`128` phrases), `startSong` segments (`16` bars), and `known` sheets (`16` LRU); eliminate per-step array allocations in `createClock`; share one immutable `WaveShaper` tanh curve in `createColor`; quantize `createDrumMachine` decay into 5% buckets; slim `cinema-strings` (`voices: 5, copies: 3`) and `analog-brass` (`voices: 4, copies: 2`) to cut real-time oscillator load in half; structurally memoize `RigConsole` channel inserts; and export `estimateRigNodes` / `RIG_BUDGET_WARN`.
- Updated dependencies [29784cc]
- Updated dependencies [39176e3]
  - @heygrady/tone-sequencer@1.0.1
  - @heygrady/tone-song@1.1.2
  - @heygrady/tone-rack@1.0.3

## 1.1.4

### Patch Changes

- 5be2207: Refactor `<Soundtrack>` and `<RigConsole>` to a permanent console architecture: mount Master, Compressor, Tape Warmth, Reverb (`ConvolverNode`), PingPongDelay, Groups, Channels, and PatchBay once per session and swap only changed synth profiles in-place when switching rigs, eliminating Web Audio teardown spikes and impulse-response regeneration mid-session.

## 1.1.3

### Patch Changes

- 63d73a5: Add `createAudioMonitor` read-only master audio health watchdog (`nan-poison`, `silent-dropout`, `context-suspended`, `context-interrupted`, `node-budget-high`, `audio-error`) and `audioProbe` live node counters in `@heygrady/tone-core`, fix per-hit `ToneBufferSource` disposal leaks in `createDrumMachine` and `createEffects` in `@heygrady/tone-rack`, and wire `onHealthEvent` into `<Soundtrack>` and Studio's Audio Health LED.
- Updated dependencies [63d73a5]
  - @heygrady/tone-core@1.3.0
  - @heygrady/tone-rack@1.0.2

## 1.1.2

### Patch Changes

- 585680a: Tighten `breathe.ts` pre-drop pocket cuts from 2 beats to 1 beat (only before high-energy `>= 0.70` drops), slim `hybrid-strings` and remove the redundant `strings-halo` layer on `tron` to cut audio-thread CPU load, and apply 3D studio mix staging across all 5 rigs.
- Updated dependencies [585680a]
  - @heygrady/tone-song@1.1.1
  - @heygrady/tone-rack@1.0.1

## 1.1.1

### Patch Changes

- b352c26: Add DJ cue-in trimming for energetic transitions (`riser-drop` / `bass-swap`) so Track #2+ lands on its groove instead of a long drumless intro, and verify `outrun` → `tron` peak crossfades.

## 1.1.0

### Minor Changes

- ae792d1: Add `Song.findPlan(bar)` live planner introspection, four DJ transition styles (`riser-drop`, `bass-swap`, `filter-wash`, `ambient-bridge`), the `@heygrady/tone-session/dj` infinite DJ engine (Camelot harmonic mixing, 5 stations with 6-step journey arcs, Deck A/B lookahead, structured telemetry events), and live `<Soundtrack>` hooks (`onActivity`, `onLiveRig`, `transitionStyle`, and `status.plan`).

### Patch Changes

- Updated dependencies [ae792d1]
  - @heygrady/tone-song@1.1.0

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
  - @heygrady/tone-song@1.0.0
  - @heygrady/tone-rack@1.0.0
  - @heygrady/tone-sequencer@1.0.0
  - @heygrady/tone-mixer@1.0.0
  - @heygrady/tone-core@1.2.0
  - @heygrady/solid-tone@3.0.1

## 0.7.0

### Minor Changes

- 09fe127: Big library expansion, MIDI importer, 3 new bass synth voices, and multi-layer rigs:

  - **@heygrady/tone-song**: Expanded library to 52 distinct bass patterns, 40 drum grooves, and 24 fills wired across all 7 styles, plus a zero-dependency Standard MIDI (`.mid`) → `tone-song` `.txt` importer (`importMidiPattern`).
  - **@heygrady/tone-rack**: Added 3 distinct bass synth profiles (`moog-bass`, `sh101-bass`, `slap-bass`), all calibrated within `-20..-16 LUFS`.
  - **@heygrady/tone-session**: Added multi-layer `tron` rig (layering `hybrid-strings` + `cinema-strings` and `sub-drone` + `moog-bass` via `rig.layers`), warm nocturnal `dreamwave` rig, and deterministic bass-timbre rotation in `mutateRig`.

### Patch Changes

- Updated dependencies [09fe127]
  - @heygrady/tone-song@0.7.0
  - @heygrady/tone-rack@0.5.0

## 0.6.1

### Patch Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

- Updated dependencies [c238f0a]
  - @heygrady/tone-core@1.1.1
  - @heygrady/tone-sequencer@0.3.1
  - @heygrady/tone-rack@0.4.1
  - @heygrady/tone-mixer@0.1.1
  - @heygrady/tone-song@0.6.0

## 0.6.0

### Minor Changes

- b0e9c1c: 0.6.0 Studio parity, multi-instrument layering, and hybrid orchestral voices:

  - **@heygrady/tone-sequencer**: Multi-instrument `PatchBay` fan-out (`createPatchBay` routes each part to all plugged instruments with selective unplugging and per-instrument error isolation).
  - **@heygrady/tone-rack**: Added `createSampler` + `<Sampler>` backed by `Tone.Sampler` with full 4-knob control, plus the zero-asset `'hybrid-strings'` bowed orchestral synth profile.
  - **@heygrady/tone-session**: Unified offline `songSession` with `production="studio"` parity (`production.ts`, `--raw` CLI opt-out), added `<Soundtrack pack={...} />` with optional `library`, and added extensible role-based `rig.layers` with transpose, `RigConsole` strips, `MixEngineer`, and `mutateRig` support.

### Patch Changes

- Updated dependencies [b0e9c1c]
  - @heygrady/tone-sequencer@0.3.0
  - @heygrady/tone-rack@0.4.0

## 0.5.0

### Minor Changes

- 039dbdb: 0.5.0 Domain Cleanup & Musical Upgrade:

  - **@heygrady/tone-song**: Self-contained `SongSheet.patterns` & `SongSheet.progressions`, finished `GenrePack` migration with `StyleBlueprint` & `forms`, cross-part motif migration (`deriveArpEcho`, `deriveBassAnchor`), cross-key `V7` harmonic turnaround bridge in `startSong.transitionTo`, and reactive `Song.setOptions`.
  - **@heygrady/tone-session**: Studio-quality `production="studio"` default on `<Soundtrack>` with reactive `setOptions` forwarding, in-place per-song Timbral DNA (no graph rebuilds on song switches), pluggable `MixEngineer` (`createMixEngineer`, `defaultMixEngineer`), and semantic Music Director (`MusicCue`, `cueMoods`, `cue` prop).

### Patch Changes

- Updated dependencies [039dbdb]
  - @heygrady/tone-song@0.5.0

## 0.4.0

### Minor Changes

- 96a6e6c: Composition architecture upgrades: declarative song forms, 8-bar cadence periods, structural interlocking, pluggable genre packs, and per-song timbral DNA:

  - **@heygrady/tone-song**: Four declarative `FormBlueprint`s (`progressive`, `verse-chorus`, `ambient-drift`, `driving-opener`), 32 progressions with 8-bar antecedent/consequent cadence periods, modal interchange, and varying harmonic rhythm, opt-in structural interlocking (`interlock: true` for melody-aware chord voicing, lead-arp hocket, and kick-locked bass), and pluggable genre packs at `@heygrady/tone-song/packs`.
  - **@heygrady/tone-session**: Per-song deterministic Timbral DNA (`mutateRig`, exported from `@heygrady/tone-session` and `@heygrady/tone-session/rigs`), `timbreDna?: boolean | number` and `interlock?: boolean` props on `<Soundtrack>`.

### Patch Changes

- Updated dependencies [96a6e6c]
  - @heygrady/tone-song@0.4.0

## 0.3.0

### Minor Changes

- 71b57ad: Producer polish: acoustic realism, harmonic gravity, and performed automation:

  - **@heygrady/tone-song**: Harmonic gravity in the motif engine (barline anticipation push and tendency-tone suspensions) and opt-in arrangement breathing (`breathe: true` for lead/arp velocity conversation and 2-beat pre-drop pocket drops).
  - **@heygrady/tone-rack**: Stereo-swept drum kit staging (`tomhi` → `tommid` → `tomlo` L→C→R, centered kick/snare), deterministic round-robin hi-hat micro-variation, and delayed expressive vibrato on `analog-brass` and `neon-lead`.
  - **@heygrady/tone-session**: Performed 8-bar arp filter sweeps and final-bar lead/chords reverb & delay throws (`phrasePhaseAt` / `turnKnobs`), plus `breathe?: boolean` forwarded through `<Soundtrack>`.

### Patch Changes

- Updated dependencies [71b57ad]
  - @heygrady/tone-song@0.3.0
  - @heygrady/tone-rack@0.3.0

## 0.2.0

### Minor Changes

- f481950: Next-level soundtrack synthesis, composition, and playback upgrades:

  - **@heygrady/tone-song**: True motif engine (`generateMotif`, `transformMotif`, `synthesizeLeadPattern`, `assembleSongWithMotifs`), deterministic groove humanization (`humanize`), automated transition `effects` clips (risers, swells, drop booms), and the pluggable `GenrePack` contract (`outrunPack`).
  - **@heygrady/tone-rack**: Sample-accurate velocity-tracked filters (`velocityFilter`), analog pitch drift LFO (`drift`), octave-up pad shimmer (`shimmer`), and the deterministic `riser-fx` cinematic transition FX rack (`createEffects`, `EffectsRack`, `EFFECT_NOTES`).
  - **@heygrady/tone-session**: Data-driven channel inserts (`chorus`, `distortion`, `phaser`, `highpass`, `lowpass`), `riser-fx` wired into `nightdrive`, `grid`, and `outrun` rigs, first-class key-locked stingers (`@heygrady/tone-session/stingers`), `onKeyChange` + `humanize` + `effects` props on `<Soundtrack>`, and equal-power A/B rig crossfading.

### Patch Changes

- Updated dependencies [f481950]
  - @heygrady/tone-song@0.2.0
  - @heygrady/tone-rack@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [8b2fbdd]
  - @heygrady/tone-sequencer@0.2.0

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
  - @heygrady/tone-song@0.1.0
  - @heygrady/tone-mixer@0.1.0
  - @heygrady/tone-rack@0.1.0
  - @heygrady/tone-sequencer@0.1.0
