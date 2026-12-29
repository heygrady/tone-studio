# @heygrady/tone-midi

## 0.3.0

### Minor Changes

- 4be1d9c: Add optional `legato` and `articulation` (`normal | staccato | tenuto | accent`) fields to `ClipNote` and `legato` to `Midi` note-on events. Support true fingered legato overlap ordering (`on` before previous `off`) and articulation gate/loudness shaping in `createSequencer`. Give `lead` true L/C/R stereo staging (`-0.28..+0.28`) in `timbreDna`, add a `leadActive` clarity pocket (`chords -1.5 dB`, `arp -1.8 dB`), Verse→Chorus lead lift, and phrase-tail delay throws in `mixEngineer`.
- d73d0c1: Add `MeterSpec` (4/4, 3/4, 6/8, 5/4, 7/8), open `RoleId`, MIDI 2.0 per-note `ClipNote` attributes, meter-aware BBS and unified swing math, and meter-aware `createClock`/`createSequencer`.

## 0.2.0

### Minor Changes

- 01c6f4c: Publish the studio runtime packages for live endless game soundtracks:

  - `@heygrady/tone-song`: 16 synthwave/Night Drive sheets, 72 patterns, 7 style presets (`reinterpretSheet`), dynamic phrase-boundary transitions (`startSong.transitionTo` / `setSheets` / `findKey`), and generative song assembly (`assembleSong`).
  - `@heygrady/tone-rack`: 12 LUFS-calibrated synth and drum profiles including `sub-drone`, `modular-arp`, `analog-brass`, `cinema-strings`, `cinema-drums`, `fm-bass`, `dream-bell`, true 3-stage gated-reverb snares, per-profile HPF carving, and Juno stereo chorus.
  - `@heygrady/tone-sequencer`: dedicated lookahead `Clock` (`createClock`) and rolling-window `Sequencer` (`from` bar offset, per-bar tempo functions).
  - `@heygrady/tone-session`: live endless `<Soundtrack>` player (`@heygrady/tone-session/soundtrack`), `nightdrive` / `grid` / `outrun` rigs (`@heygrady/tone-session/rigs`), master bus glue + tape warmth, and vertical stem layering with loudness compensation.
  - `@heygrady/tone-math`, `@heygrady/tone-midi`, `@heygrady/tone-harmony`, `@heygrady/tone-rhythm`, `@heygrady/tone-mixer`: foundational music math, MIDI, harmony, rhythm, and console packages.

## 0.1.1

### Patch Changes

- a665517: add explicit null checks in note parsing

## 0.1.0

### Minor Changes

- 704b011: add missing utilities and optimize validation
  implement utilities
  implement core types
  bootstrap package

### Patch Changes

- Updated dependencies [704b011]
  - @heygrady/tone-core@0.1.0
