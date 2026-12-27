# @heygrady/tone-session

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
