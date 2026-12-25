# @heygrady/tone-harmony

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
