# @heygrady/tone-song

## 1.1.2

### Patch Changes

- 39176e3: Harden endless-run Web Audio memory and CPU discipline: cap `planPhrases` history (`128` phrases), `startSong` segments (`16` bars), and `known` sheets (`16` LRU); eliminate per-step array allocations in `createClock`; share one immutable `WaveShaper` tanh curve in `createColor`; quantize `createDrumMachine` decay into 5% buckets; slim `cinema-strings` (`voices: 5, copies: 3`) and `analog-brass` (`voices: 4, copies: 2`) to cut real-time oscillator load in half; structurally memoize `RigConsole` channel inserts; and export `estimateRigNodes` / `RIG_BUDGET_WARN`.

## 1.1.1

### Patch Changes

- 585680a: Tighten `breathe.ts` pre-drop pocket cuts from 2 beats to 1 beat (only before high-energy `>= 0.70` drops), slim `hybrid-strings` and remove the redundant `strings-halo` layer on `tron` to cut audio-thread CPU load, and apply 3D studio mix staging across all 5 rigs.

## 1.1.0

### Minor Changes

- ae792d1: Add `Song.findPlan(bar)` live planner introspection, four DJ transition styles (`riser-drop`, `bass-swap`, `filter-wash`, `ambient-bridge`), the `@heygrady/tone-session/dj` infinite DJ engine (Camelot harmonic mixing, 5 stations with 6-step journey arcs, Deck A/B lookahead, structured telemetry events), and live `<Soundtrack>` hooks (`onActivity`, `onLiveRig`, `transitionStyle`, and `status.plan`).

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

## 0.7.0

### Minor Changes

- 09fe127: Big library expansion, MIDI importer, 3 new bass synth voices, and multi-layer rigs:

  - **@heygrady/tone-song**: Expanded library to 52 distinct bass patterns, 40 drum grooves, and 24 fills wired across all 7 styles, plus a zero-dependency Standard MIDI (`.mid`) → `tone-song` `.txt` importer (`importMidiPattern`).
  - **@heygrady/tone-rack**: Added 3 distinct bass synth profiles (`moog-bass`, `sh101-bass`, `slap-bass`), all calibrated within `-20..-16 LUFS`.
  - **@heygrady/tone-session**: Added multi-layer `tron` rig (layering `hybrid-strings` + `cinema-strings` and `sub-drone` + `moog-bass` via `rig.layers`), warm nocturnal `dreamwave` rig, and deterministic bass-timbre rotation in `mutateRig`.

## 0.6.0

### Minor Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

## 0.5.0

### Minor Changes

- 039dbdb: 0.5.0 Domain Cleanup & Musical Upgrade:

  - **@heygrady/tone-song**: Self-contained `SongSheet.patterns` & `SongSheet.progressions`, finished `GenrePack` migration with `StyleBlueprint` & `forms`, cross-part motif migration (`deriveArpEcho`, `deriveBassAnchor`), cross-key `V7` harmonic turnaround bridge in `startSong.transitionTo`, and reactive `Song.setOptions`.
  - **@heygrady/tone-session**: Studio-quality `production="studio"` default on `<Soundtrack>` with reactive `setOptions` forwarding, in-place per-song Timbral DNA (no graph rebuilds on song switches), pluggable `MixEngineer` (`createMixEngineer`, `defaultMixEngineer`), and semantic Music Director (`MusicCue`, `cueMoods`, `cue` prop).

## 0.4.0

### Minor Changes

- 96a6e6c: Composition architecture upgrades: declarative song forms, 8-bar cadence periods, structural interlocking, pluggable genre packs, and per-song timbral DNA:

  - **@heygrady/tone-song**: Four declarative `FormBlueprint`s (`progressive`, `verse-chorus`, `ambient-drift`, `driving-opener`), 32 progressions with 8-bar antecedent/consequent cadence periods, modal interchange, and varying harmonic rhythm, opt-in structural interlocking (`interlock: true` for melody-aware chord voicing, lead-arp hocket, and kick-locked bass), and pluggable genre packs at `@heygrady/tone-song/packs`.
  - **@heygrady/tone-session**: Per-song deterministic Timbral DNA (`mutateRig`, exported from `@heygrady/tone-session` and `@heygrady/tone-session/rigs`), `timbreDna?: boolean | number` and `interlock?: boolean` props on `<Soundtrack>`.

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

- Updated dependencies [01c6f4c]
  - @heygrady/tone-math@0.3.0
  - @heygrady/tone-midi@0.2.0
  - @heygrady/tone-harmony@0.3.0
  - @heygrady/tone-rhythm@0.2.0
