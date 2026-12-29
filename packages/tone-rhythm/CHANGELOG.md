# @heygrady/tone-rhythm

## 0.3.0

### Minor Changes

- d73d0c1: Add `MeterSpec` (4/4, 3/4, 6/8, 5/4, 7/8), open `RoleId`, MIDI 2.0 per-note `ClipNote` attributes, meter-aware BBS and unified swing math, and meter-aware `createClock`/`createSequencer`.

### Patch Changes

- Updated dependencies [d73d0c1]
  - @heygrady/tone-math@0.4.0

## 0.2.0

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

## 0.1.1

### Patch Changes

- Updated dependencies [8b54a03]
  - @heygrady/tone-core@0.2.0

## 0.1.0

### Minor Changes

- a5dc8e1: consolidate test directories
  correct cinquillo preset rotation for traditional pattern
  add complete barrel exports for all domains
  add barrel exports for density, patterns, groove
  add groove domain with three-layer GrooveGenerator
  add drum and melodic pattern templates
  add patterns domain with registry and feature matching
  add density domain with grid scaling and section profiles
  add barrel exports for swing, humanization, phraseArc
  add phraseArc domain with 4-region modulation
  add humanization domain with timing and presets
  add swing domain with offset calculations
  add barrel exports for velocity and articulation domains
  add articulation domain with gate time calculations
  add velocity domain with curves and accent patterns
  add barrel exports for euclidean and metric domains
  add euclidean domain with Bjorklund algorithm and presets
  add metric domain with strength hierarchy and syncopation
  add barrel exports for public API
  add time domain with BBS and phrase utilities
  add core types and probability domain
  scaffold new package for rhythm primitives

### Patch Changes

- Updated dependencies [a5dc8e1]
  - @heygrady/tone-core@0.1.0
