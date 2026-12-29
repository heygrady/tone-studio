# @heygrady/tone-sequencer

## 1.1.0

### Minor Changes

- 4be1d9c: Add optional `legato` and `articulation` (`normal | staccato | tenuto | accent`) fields to `ClipNote` and `legato` to `Midi` note-on events. Support true fingered legato overlap ordering (`on` before previous `off`) and articulation gate/loudness shaping in `createSequencer`. Give `lead` true L/C/R stereo staging (`-0.28..+0.28`) in `timbreDna`, add a `leadActive` clarity pocket (`chords -1.5 dB`, `arp -1.8 dB`), Verse→Chorus lead lift, and phrase-tail delay throws in `mixEngineer`.
- d73d0c1: Add `MeterSpec` (4/4, 3/4, 6/8, 5/4, 7/8), open `RoleId`, MIDI 2.0 per-note `ClipNote` attributes, meter-aware BBS and unified swing math, and meter-aware `createClock`/`createSequencer`.

### Patch Changes

- c4f9942: Add optional ascending `chordStrumMs` micro-roll to `createSequencer` (wired via `chordStrumForStyle` in `Soundtrack`), enable gentle stereo `chorus` inserts across all 5 rigs with style-tiered chord reverb, add subtle chord counter-pan / `chorus.wet` DNA jitter, and add Chorus chord `partTone` bloom.
- 0dc95ee: Add style-aware `grooveForStyle` swing and optional `backbeatDelayMs` snare/clap pocket delay (`+4..+7ms` on beats 2 & 4). Add `drums` to `CAST_POOLS` and deterministic per-song drum room archetypes (`dry-tight`, `vintage-plate`, `big-80s-hall`) in `timbreDna`. Add Verse→Chorus drum punch lift (`+0.08` tone, `+1.5 dB` plate) and `'riser-drop'` DJ HPF drum sweep using the permanent `ChannelFxRack` HPF slot in `mixEngineer`.
- Updated dependencies [4be1d9c]
- Updated dependencies [4d6438a]
- Updated dependencies [3e11456]
- Updated dependencies [d73d0c1]
  - @heygrady/tone-midi@0.3.0
  - @heygrady/tone-core@1.5.0

## 1.0.1

### Patch Changes

- 29784cc: Allow `Clock` `startAt` to accept a getter `() => number` and pass `startAt={() => resumeStep}` from `<Soundtrack>` so `Clock` resumes at the live step instead of step `0` after `AudioContext` `suspended -> running` or `playing` toggles; also guard `songWindow.advance()` to re-compose on backward seeks.
- 39176e3: Harden endless-run Web Audio memory and CPU discipline: cap `planPhrases` history (`128` phrases), `startSong` segments (`16` bars), and `known` sheets (`16` LRU); eliminate per-step array allocations in `createClock`; share one immutable `WaveShaper` tanh curve in `createColor`; quantize `createDrumMachine` decay into 5% buckets; slim `cinema-strings` (`voices: 5, copies: 3`) and `analog-brass` (`voices: 4, copies: 2`) to cut real-time oscillator load in half; structurally memoize `RigConsole` channel inserts; and export `estimateRigNodes` / `RIG_BUDGET_WARN`.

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

## 0.3.1

### Patch Changes

- c238f0a: Audio stability fixes, 24-pattern bass vocabulary, and shareable studio URLs:

  - **@heygrady/tone-core**: Guard `safeRamp` against Tone.js `cancelAndHoldAtTime` `RangeError: NaN` on overlapping same-tick/zero-duration ramps while preserving `-Infinity` dB mute.
  - **@heygrady/tone-sequencer**: End stale overlapping same-pitch `SoundingNote`s before emitting `on` and make `end()` idempotent so delayed `off` events never clip new notes.
  - **@heygrady/tone-rack**: Use `cancelScheduledValues` on instant pitch jumps (`seconds === 0`), guard `cancelAndHoldAtTime` on glides, and switch `playOneNote.end` to FIFO `held.indexOf(note)`.
  - **@heygrady/tone-mixer & @heygrady/tone-session**: Quantize mix-engineer updates to beat boundaries (`4x` less Web Audio parameter churn), memoize channel primitives & skip no-op `safeRamp` calls.
  - **@heygrady/tone-song**: Clamp and trim humanized note overlaps across rolling chunks, double the bass vocabulary with 12 brand-new distinct bass patterns (24 total) wired across all 7 styles, and gate `bassAnchor` injection to ~35% of generated songs.

- Updated dependencies [c238f0a]
  - @heygrady/tone-core@1.1.1

## 0.3.0

### Minor Changes

- b0e9c1c: 0.6.0 Studio parity, multi-instrument layering, and hybrid orchestral voices:

  - **@heygrady/tone-sequencer**: Multi-instrument `PatchBay` fan-out (`createPatchBay` routes each part to all plugged instruments with selective unplugging and per-instrument error isolation).
  - **@heygrady/tone-rack**: Added `createSampler` + `<Sampler>` backed by `Tone.Sampler` with full 4-knob control, plus the zero-asset `'hybrid-strings'` bowed orchestral synth profile.
  - **@heygrady/tone-session**: Unified offline `songSession` with `production="studio"` parity (`production.ts`, `--raw` CLI opt-out), added `<Soundtrack pack={...} />` with optional `library`, and added extensible role-based `rig.layers` with transpose, `RigConsole` strips, `MixEngineer`, and `mutateRig` support.

## 0.2.0

### Minor Changes

- 8b2fbdd: Publish `@heygrady/tone-sequencer` 0.2.0 above the legacy 0.1.x versions.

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
  - @heygrady/tone-midi@0.2.0
