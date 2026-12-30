# @heygrady/tone-song

## 1.3.1

### Patch Changes

- 9235e44: - Add Studio Gain-Staging Standard (`NOMINAL_RMS_DBFS = -18`, `velocityToGain`, `measureBufferRmsDb`, `measureBufferPeakDb`, `normalizeBufferToRms`) to `@heygrady/tone-core`, fix `safeRamp` to use linear ramps on raw signed-dB signals (`Tone.Filter.gain`) and jump immediately while `AudioContext` is suspended (preventing `ToneConstantSource._contextStarted` `NaN` crashes that left downstream `Tone.Filter` channels frozen at `0 Hz`), wire `/ 127` `velocityToGain` into `createDrumMachine` and `createEffects`, and RMS-normalize all 15 `(profile, voice)` `effects` buffers (`≤ 0.4 dB` spread).
  - Calibrate all 14 stompbox pedals & console bus processors in `@heygrady/tone-mixer` within `±2.0 dB` of unity gain (`ParallelCrush`, `ParallelGrit`, `Overdrive` muff, `Phaser`, `Rotary`, `Tremolo`) with a permanent `unityGainContract` test guard.
  - Normalize all 14 voices across all 7 drum kits by 25ms active-window RMS (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS`) in `makeDrum` (exported via `@heygrady/tone-rack/drums` and shared directly with `@heygrady/tone-analyst`), re-voice cymbals/hats/shakers into the `4.0–9.2 kHz` audible presence band with equal-power pan compensation and `activeHits` pruning, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.

## 1.3.0

### Minor Changes

- 6114ce4: - Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
  - Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
  - Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.
- 6114ce4: Add genre-native song forms for French Disco (`disco-groove`, `french-filter`, `disco-anthem`) and Space Prog (`prog-suite`, `floyd-ballad`, `space-odyssey`), expand `SECTION_ROLES` to 13 semantic roles with `sectionRoleCategory`, add section-level harmonic modulation (`keyShift` / `modeShift`) via `effectiveSectionKey`, and wire solo/reprise/bridge/coda mix automation and live Studio timeline & modulation displays.

## 1.2.0

### Minor Changes

- 9d3a955: Author 8 new signature arp patterns (`poly-three-1`, `poly-three-2`, `poly-five-1`, `poly-five-2`, `cascade-wide-1`, `cascade-wide-2`, `broken-pluck-1`, `broken-pluck-2`, bringing `arp` to 42 patterns), wire into `STYLE_BLUEPRINTS` (boosting `outrun.introArp` to 6), expand `FormSectionSpec.arp` with `'verse'` and `'chorus'` tiers via a dedicated RNG, and add `arp` `staccato`/`accent` articulation and subtle polymetric velocity lift under `effects`.
- 877afc4: Upgrade bass composition in `forms.ts`, `assembleSong.ts`, `composeTune.ts`, and `composeBars.ts`: add `'verse'` and `'chorus'` bass section tiers, extend `legato: true` tagging to connected stepwise/octave bass slides, emit `'staccato'`/`'accent'` bass articulations when `effects` is enabled, and add `addBassApproachNote()` weak-beat 5th approach pickups before chord-root changes (preserving default `compose()` golden snapshot `1877554231`).
- 82556a5: - `@heygrady/tone-analyst`: Add 4-band spectral balance (`spectral4Of`: `sub`/`lowMid`/`presence`/`air`), sub-120 Hz mono correlation (`subMonoCorrOf`), and crest factor (`crestDbOf`).
  - `@heygrady/tone-song`: Add 24 deluxe patterns across all 5 players (bringing `library/outrun` to 228 patterns + 62 progressions): +8 leads (`zenith-anthem-1`, `neon-crown-1`, `comet-run-1`, `aurora-soar-1`, `lydian-call-1`, `dorian-sigh-1`, `forge-bite-1`, `iron-hook-1`), +4 four-bar evolving arps, +6 drums (`halftime-*`, `disco-tom-lift-1`, `chorus-ride-drive-1`, `breakbeat-*`), +4 four-bar bass solo riffs, and +2 rhythmic comping chords (`ballad-ep-1`, `neosoul-juno-1`).
- ddaff34: Expand the Outrun pattern library with 12 new chord patterns (4-bar ambient pads, half-time darksynth stabs, radiant starlight swells, and cinematic grid string/brass ostinatos) and 12 new arp patterns (including 9 melodic `in: key` patterns covering Lydian `#4` shimmers, Phrygian/minor dark ostinatos, wide ambient bells, and 16th string ostinatos). Wire all new patterns into `STYLE_BLUEPRINTS`, expand `starlight.keys`, and add more `darksynth.introArp` options.
- dc5cc55: Upgrade chords composition in `forms.ts`, `assembleSong.ts`, `composeChords.ts`, and `composeBars.ts`: expand `FormSectionSpec.chords` with `'verse'` (sparser/sustained pads) and `'chorus'` (rhythmic comping/stabs) tiers using a dedicated RNG, and apply voice-weighted chord dynamics (`+5` top voice, `-5` inner voices) under `effects` while keeping default `compose()` golden snapshot `1877554231` unchanged.
- 1b7ffa2: Deepen Genre #2 (`french-disco` / `discoLibrary`) and Genre #3 (`space-prog` / `spaceProgLibrary`) with expanded drums, fills, basslines, chord voicings, guitar/clavinet arps, expressive leads, and modal progressions (Dorian, Mixolydian, Lydian, Major 7th/9th, Aeolian), plus full catalog validation tests.
- 7d5facb: Upgrade drum composition in `forms.ts`, `assembleSong.ts`, `composeDrums.ts`, and `composeBars.ts`: expand `FormSectionSpec.drums` with `'verse'`, `'build'`, and `'chorus'` tiers, increase the per-song fill pool from 3 to 6 (with 1-bar turnaround fills for break sections), add `buildPreDropRoll()` crescendo builds, guarantee bar-1 `crash`/`ride` landings on `peak`/`chorus` entries, and apply natural hi-hat/percussion velocity contour.
- 4ae40b2: Add 20 curated harmonic-rhythm progressions (`6+2`, `1-1-½-½`, `3+1`, `2-1-½-½`, and 8-bar asymmetric periods across `minor`, `major`, `dorian`, and `lydian`, bringing the library to 62 progressions) and add `harmonicPush?: boolean` on `Section` to anticipate bar-2 and bar-4 chord changes by 2 sixteenth steps (`& of 4`).
- c187ab4: Upgrade lead composition in `motif.ts` and `composeTune.ts`: replace the hardcoded ambient/dreamwave rhythm with a 5-template spacious pool, add chord-tone targeting (`chordDegreesAtStep`) on strong beats, add 5 melodic macro-structures (`period`, `sentence`, `call-rest-soar`, `a-a-b-cadence`, `hook-and-answer`) with `truncate`/`augment` transforms, generate distinct mid-register Verse vs lifted Chorus lead motifs, and softly thin ornamental lead notes at low section density.
- 4b80540: Round 1 band context & style descriptors: coordinate lead-arp hocket/breathe in a single pass with post-duck articulation, apply chord top-voice weighting after lead interlock, preserve `legato: true` under swing humanization, allow bass pocket-drops on `buildPreDropRoll`, preserve hat contour in `addFill`, export exhaustive `STYLE_DESCRIPTORS`, and wire all `outrun` library patterns (0 orphaned).
- ece24b8: Round 2 rollout polish: fix `handoffTriggered` lifecycle, style-aware form picking, dynamic packs, cross-rig transitions, and `baseSeed` in `tone-dj`; implement `final-chorus-lift` and `stop-time` moments plus `.txt` round-trip for `moment`/`harmonicPush` in `tone-song`; wire `rig.layers`, offline `effects` stem, `relStems` reference checks, and `checkDnaSpread` in `tone-analyst`.
- dab28d0: Backfill `role` metadata on all 32 progressions (with parser/writer support) and add 10 new Dorian, Lydian, and minor progressions; add 4 new macro song forms (`pre-chorus-drop`, `halftime-bridge`, `cinematic-build`, `minimal-hypnotic`); expand `motif.ts` from 4 to 12 `PHRASE_TEMPLATES`; add style-aware `V7sus4`/`bVII` modal turnarounds in `voiceSection.ts`.
- 76b2f2d: Song & Transition Phase 1 (Lane A): split `createDj` handoff into cue (`pendingHandoff`) vs. commit (`commitHandoff` / `switchBar`) so Deck A stays active through its lead-out bars, and tighten `startSong` default tempo glide (`DEFAULT_TEMPO_BARS = 2`) with optional `preGlide` finishing at `switchBar`.
- 2bcd3d4: Fix `verse-chorus` form (`chorus-a: 16`, `outro: 4`, still 64 bars) so 8-bar harmony progressions fit cleanly. Eliminate the throwaway `assembleSong()` double-build in `assembleSongWithMotifs` via exported `resolveSongForm()`. Harden `voiceSection.ts` `pickInversion` with `Math.floor()` for shifted `harmonicPush` boundaries, and expand `PACK_NAMES`/`PACKS` to all 7 styles/stations (`dreamwave`, `darksynth`, `starlight`).
- e7e053b: Add variable-length `buildArrangement` + `ArrangementCueSheet`, smooth built-in form mood cliffs, respect `drumBreathBars` silence unless `preDropRoll` is set, add phrase-native 4/8-bar section-harmonized motifs, and ship Genre Pack v2 contracts (`@heygrady/tone-song/genre`) with `SYNTHWAVE_MANIFEST` and genre registry.
- aa96664: Add Genre #2 Sophisticated Disco / French House (`disco` / `discoPack` / `DISCO_MANIFEST`) and Genre #3 80s Pink Floyd / Space-Prog (`space-prog` / `spaceProgPack` / `SPACE_PROG_MANIFEST`) pattern libraries, progressions, style descriptors, blueprints, and pre-registered Genre Pack v2 manifests.
- 4c1a3d5: Wave 2 band interaction & producer moments: unified band swing across bass/off-16th kicks, cross-bar interlock & bass-kick ordering, fixed pocket drops & pre-drop rolls, 8-form motif support without `reinterpretSheet` pattern clobber, and declarative `SectionMoment` (`bass-solo`, `drum-break`, `final-chorus-lift`).

### Patch Changes

- Updated dependencies [4be1d9c]
- Updated dependencies [d73d0c1]
  - @heygrady/tone-midi@0.3.0
  - @heygrady/tone-math@0.4.0
  - @heygrady/tone-rhythm@0.3.0
  - @heygrady/tone-harmony@0.3.1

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
