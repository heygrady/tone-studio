# @heygrady/tone-sequencer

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
