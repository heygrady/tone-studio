# @heygrady/tone-harmony

## 0.3.1

### Patch Changes

- Updated dependencies [4be1d9c]
- Updated dependencies [d73d0c1]
  - @heygrady/tone-midi@0.3.0
  - @heygrady/tone-math@0.4.0

## 0.3.0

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

## 0.2.0

### Minor Changes

- 8b54a03: add major/minor aliases to ScaleFlavor

### Patch Changes

- Updated dependencies [8b54a03]
  - @heygrady/tone-core@0.2.0

## 0.1.1

### Patch Changes

- a665517: replace non-null assertions with explicit checks
- Updated dependencies [a665517]
  - @heygrady/tone-midi@0.1.1

## 0.1.0

### Minor Changes

- a5dc8e1: add id and cadence fields to HarmonicPhraseEntry
  add PhraseRegistry API methods for consistency
  move featureDistance to tiv domain
  replace Math.random with seeded Rng from tone-core
  normalize barrel exports with export _
  add bass pedal utilities and shared types
  add phrase registry and integration tests
  add Markov chains and graph-based progression generation
  add pitch gravity and CASM for melody generation
  simplify barrel exports with export _
  add melody domain with pitch space and stability
  add voice leading with smooth transitions and melodic constraints
  add TIV engine for DFT-based harmonic analysis
  add extended voicings and atmospheric helpers
  add chords domain with formulas and voicing builders
  normalize midi re-exports and use export \* in barrels
  add scales domain with definitions and operations
  add pitch domain with notes and intervals

### Patch Changes

- Updated dependencies [a5dc8e1]
  - @heygrady/tone-core@0.1.0
