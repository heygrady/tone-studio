# @heygrady/tone-dj

## 0.3.0

### Minor Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.
- 6114ce4: Add genre-native song forms for French Disco (`disco-groove`, `french-filter`, `disco-anthem`) and Space Prog (`prog-suite`, `floyd-ballad`, `space-odyssey`), expand `SECTION_ROLES` to 13 semantic roles with `sectionRoleCategory`, add section-level harmonic modulation (`keyShift` / `modeShift`) via `effectiveSectionKey`, and wire solo/reprise/bridge/coda mix automation and live Studio timeline & modulation displays.

### Patch Changes

- Updated dependencies [6114ce4]
- Updated dependencies [6114ce4]
  - @heygrady/tone-song@1.3.0

## 0.2.0

### Minor Changes

- 8982aa4: Add opt-in `variableTrackLength` phrase-locked track durations in `createDj` and `<DjSoundtrack>`, wire live `<DeckIsolator>` 3-band kill EQ + Color FX transitions into `<Soundtrack>` / `<RigConsole>`, and refine synthwave station arcs (`synthwave-fm`, `nightdrive-radio`, `tron-grid`, `solar-flare`) for consistent multi-track energy.
- f76068b: Add opt-in `autoRotate` station drifting (`setAutoRotate`, `snapshot.autoRotate`, and `track.stationId`) to `createDj`, rotating smoothly onto a new station every `everyTracks` tracks (default `3`) while resetting on manual `setStation()`.
- ce925d4: Extract the zero-Tone, zero-Solid generative DJ radio engine (`camelot`, `stations`, `createDj`, `createTelemetryEvent`) into `@heygrady/tone-dj`. `@heygrady/tone-session/dj` continues to re-export the full API for backwards compatibility.
- 54d469d: - `@heygrady/tone-dj`: Replace fixed modulo chapter cycling with a deterministic constrained Markov chapter walk (never repeating back-to-back chapters) and energy-delta driven transition selection (`riser-drop` on big lifts, `ambient-bridge`/`filter-wash` on big drops, `bass-swap`/`filter-wash` on steady grooves).
  - `@heygrady/tone-rack-wasm`: Add 4th `#![no_std]` Rust/WASM synth core `mono-bass` (`core_id = 3`: dual detuned PolyBLEP saws, tight mono sub-octave, snappy filter envelope, 24dB ZDF ladder filter) and map `moog-bass` & `sh101-bass` onto it.
- ece24b8: Round 2 rollout polish: fix `handoffTriggered` lifecycle, style-aware form picking, dynamic packs, cross-rig transitions, and `baseSeed` in `tone-dj`; implement `final-chorus-lift` and `stop-time` moments plus `.txt` round-trip for `moment`/`harmonicPush` in `tone-song`; wire `rig.layers`, offline `effects` stem, `relStems` reference checks, and `checkDnaSpread` in `tone-analyst`.
- 76b2f2d: Song & Transition Phase 1 (Lane A): split `createDj` handoff into cue (`pendingHandoff`) vs. commit (`commitHandoff` / `switchBar`) so Deck A stays active through its lead-out bars, and tighten `startSong` default tempo glide (`DEFAULT_TEMPO_BARS = 2`) with optional `preGlide` finishing at `switchBar`.
- eb69203: Decouple `RigConsole`, `mixEngineer`, and `timbreDna` from hardcoded synthwave mastering/mix rules via optional `masterProfile` and `mixPolicy` on `RigSchema`; make `createDj` pluggable for custom stations, genre packs, and `useNaturalCueOut` cue-sheet handoffs; reuse shared `STEPS_PER_BAR` and accept custom `StationReferenceTarget` in `tone-analyst`.
- 8a52fc8: Add pure-synthesis + stompbox pedalboard rigs `frenchDisco` (`french-disco`) and `spaceProg` (`space-prog`), genre-scoped Timbral DNA cast pools, `french-disco` and `space-prog` DJ radio stations, and matching calibration reference targets.

### Patch Changes

- Updated dependencies [9d3a955]
- Updated dependencies [877afc4]
- Updated dependencies [82556a5]
- Updated dependencies [ddaff34]
- Updated dependencies [dc5cc55]
- Updated dependencies [1b7ffa2]
- Updated dependencies [7d5facb]
- Updated dependencies [4ae40b2]
- Updated dependencies [c187ab4]
- Updated dependencies [4b80540]
- Updated dependencies [ece24b8]
- Updated dependencies [dab28d0]
- Updated dependencies [76b2f2d]
- Updated dependencies [2bcd3d4]
- Updated dependencies [e7e053b]
- Updated dependencies [d73d0c1]
- Updated dependencies [aa96664]
- Updated dependencies [4c1a3d5]
  - @heygrady/tone-song@1.2.0
  - @heygrady/tone-math@0.4.0
