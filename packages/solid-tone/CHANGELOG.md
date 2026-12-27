# @heygrady/solid-tone

## 3.0.1

### Patch Changes

- c04d3d7: tone-studio 1.0.0 release:

  - **@heygrady/tone-song (1.0.0)**: Typed `Section.role` & `Progression.role` with energy-delta fallbacks, automatic transition FX on `startSong.transitionTo` / `setSheets`, interlock bass clearance (`>= 56`), explicit `tempo` preservation, zero-dependency SMF Format 1 `exportMidi`, +8 chord comping patterns (`18` total), and +10 arp figures (`22` total).
  - **@heygrady/tone-session (1.0.0)**: Clean `1.0` `SoundtrackProps` (dropped 5 redundant legacy boolean props in favor of `production`), smooth exponential `cue` slewing in `SoundtrackRoom`, `cue`/`mixEngineer` parity in `songSession`, and tempo-synced `<EffectsRack>` wired through `RigConsole`.
  - **@heygrady/tone-rack (1.0.0)**: Fixed `createDrumMachine` `ToneAudioBuffer` disposal leak, added tempo-synced `riser-fx` (`options.tempo` / `setTempo`), lazy `Tone.Chorus` allocation on `space > 0`, and shared `rightNow()`.
  - **@heygrady/tone-sequencer (1.0.0)**: O(1) algebraic tab-sleep fast-forward + `seek(step)` on `ClockControl`, plus `allNotesOff()` and read-only `tap()` listeners on `PatchBay`.
  - **@heygrady/tone-mixer (1.0.0)**: Solo-in-Place (`solo?: boolean`) support on `Console` / `Channel`.
  - **@heygrady/tone-core (minor)**: Exported shared `rightNow()` time helper from `@heygrady/tone-core/nodes`.
  - **@heygrady/solid-tone (patch)**: Fixed `Distortion.tsx` double `WaveShaper.curve` assignment on initial sync.

- Updated dependencies [c04d3d7]
  - @heygrady/tone-core@1.2.0

## 3.0.0

### Major Changes

- c99dbd4: A component always connects to the one around it. Before, a track took the sound of everything inside it directly, and left out the effects on the way.

  - Removed: `RoutingContext`, `useRouting` and `useTrackId`. A component that wants the sound of its children provides `AudioContext`.
  - Removed from `InstrumentRegistry` and `SourceRegistry`: the track of each entry, `getForTrack`, `getTrackForNode` and `getAssociationsCount`.

### Minor Changes

- d05212c: `renderChannels` records in stereo, or with more channels, and can wait until everything is ready to play.

### Patch Changes

- 0d29763: `Chorus` moves. It was only a fixed delay, because its movement was never started.
- Updated dependencies [3fcd0fc]
- Updated dependencies [d05212c]
  - @heygrady/tone-core@1.1.0

## 2.0.1

### Patch Changes

- 03987f9: Fixed: sounds stay as they are when the browser interrupts audio and starts it again, for example for a phone call. Before, every setting was added once more each time, so sounds became higher, brighter and louder. A sound that is held while audio starts now begins only when everything is ready.
- Updated dependencies [03987f9]
  - @heygrady/tone-core@1.0.1

## 2.0.0

### Major Changes

- d88a141: `solid-tone` is now only the SolidJS side of `@heygrady/tone-core`.

  - New: `Sound` and `LazyAudio`, with `play`, `hold` and `release`. The main entry has these and does not load Tone.js.
  - Instruments, effects, sources, `AudioRoot` and the hooks are in `@heygrady/solid-tone/components`.
  - `createAudioNode`, `createInstrument`, `createSource`, the contexts and the registries are in `@heygrady/solid-tone/primitives`.
  - `safeRamp`, `safeMute`, `safeSet` and the control types are in `@heygrady/tone-core/nodes`.
  - Removed: tracks, buses, devices, presets, the sequencer, the transport, the generators, the conductor and the planner. The mixer and the sequencer live on in the private packages `tone-mixer` and `tone-sequencer`.
  - Removed: `AudioRegistry`. Use `InstrumentRegistry` or `SourceRegistry`.
  - It needs Solid 2: `solid-js` and `@solidjs/web` are peers.
  - Props take values, not accessors. Write `volume={volume()}`.
  - `createAudioNode`, `createInstrument` and `createSource` take the props first: `createAudioNode(props, { factory, sync })`.
  - `useInstrumentControl` and `useSourceControl` take the ID as a function and return a function.
  - `CrossFade` takes its two sounds as `a` and `b`.
  - An audio error is logged and never stops the page.
  - ES modules only, for Node 24.

### Patch Changes

- Updated dependencies [d88a141]
  - @heygrady/tone-core@1.0.0

## 1.13.0

### Minor Changes

- 279b2d8: add planner feature subpath export
  add progressionBank override to MusicalPlanProvider
  export pure plan generators for testing
  add phantom kick support to groove planner
  integrate plan consumption in MelodyGenerator
  integrate plan consumption in DrumGenerator
  integrate plan consumption in ChordGenerator
  integrate plan consumption in BassGenerator
  export planner utilities from barrel
  add optional plan consumption hooks
  implement constraint enforcement functions
  add groove utility modules
  implement groove plan generator
  update harmony plan provider context
  implement harmony plan generator
  add musical planning context provider

## 1.12.0

### Minor Changes

- 4c089d7: add sequencer feature subpath export
  convert bass and lead preset tests to data-driven
  convert pad preset tests to data-driven
  add tape, lofi, pluck, stabs, titan pad presets
  add jpx8, obxa, sh101, poly800, dx7ep pad presets
  add alpha, gated, outrun, pulsefilter, pumper, swell, tremolo pad presets
  add choir, dark, drone, glass, ice, rain, vangelis, vocal pad presets
  add chiptune, plucky, sawstack, stabs lead presets
  add axel, flute, pulse, steel, theremin lead presets

## 1.11.0

### Minor Changes

- 9972cea: add click, slap, and sync bass presets
  add dx, pluck, and wub bass presets
  add drone, moog, and reese bass presets
  add resolveMacroPath and validateMacroPaths
  add send-key vocabulary and focused validators
  add preset registry with category lookup helpers
  add lead preset catalog
  add taper annotations to pad presets
  add taper annotations to bass presets
  add MacroTaper type and resolveMacro utility
  add pad preset catalog
  add bass preset catalog
  add drum kit composition types and default kit
  export hihat, cymbal, and tom catalogs from drums barrel
  add tom preset catalog with macros
  add cymbal preset catalog with macros
  add hihat preset catalog with macros
  add snare drum preset catalog with macros
  add kick drum preset catalog with macros
  add preset boundary validator with normalized results
  add preset mapper and Miami kick reference preset
  add preset contracts and dedicated presets subpath export

## 1.10.0

### Minor Changes

- 11d214b: stabilize e2e host binding and retire findings document
  preserve ScriptedPlayer prop reactivity across macro updates
  scope transport timing sync effects to timing dependencies
  enforce arrangement timing authority in transport writes

## 1.9.0

### Minor Changes

- 4fe2521: stabilize E2E tests with polling fixtures and consolidated types
  make BassGenerator styles responsive to density
  implement seek detection in Sequencer de-duplication cache
  use getter for ConductorRoot children prop
  add song-harness for conductor e2e tests
  extract MockInstrument to shared e2e module
  remove BPM from StudioContext
  unify transport write path through TransportService

## 1.8.0

### Minor Changes

- 8b54a03: add setlist components
  wire transformers into pattern examples
  add transformer components
  add transformer components
  wire BassPatterns and DrumPatterns to generators
  implement generator components
  add STEPS_PER_BAR constant and reactivity docs
  add modeMapping helper for generators
  add createGenerator primitive and generator scaffolding

### Patch Changes

- Updated dependencies [8b54a03]
- Updated dependencies [8b54a03]
  - @heygrady/tone-harmony@0.2.0
  - @heygrady/tone-core@0.2.0
  - @heygrady/tone-rhythm@0.1.1

## 1.7.0

### Minor Changes

- 125e7ef: add safety checks for transport components
  modularize and restructure test suite
  use native setNote for portamento in VoiceAllocator
  extract position utilities from TransportService
  convert AudioRegistry to facade over specialized registries
  migrate components to use specialized registries directly
  extract specialized registries from AudioRegistry
  improve type safety in VoicePool tests and minor cleanup
  extract TransportService from TransportContext
  implement VoicePool for domain-driven polyphonic management

## 1.6.0

### Minor Changes

- e29f68c: extract pattern resolution helpers to shared module
  add ScriptedPlayer component and player module
  add example pattern libraries and custom players
  add macro binding strategies for custom players

## 1.5.0

### Minor Changes

- a665517: sync time signature from Arrangement to Transport
  expose timeSignature accessor from Song context
  add meter-aware transport tracking
  update NoiseSynth control types for number notes
  improve type safety in audio effects
  update tone core registry and primitive types
  improve type safety in routing and sequencer
  update instrument control types to accept number notes
  replace non-null assertions with explicit checks
  rename composition domain to conductor

### Patch Changes

- Updated dependencies [a665517]
  - @heygrady/tone-midi@0.1.1

## 1.4.0

### Minor Changes

- f207749: add window de-duplication for Sequencer scheduling
  rename transformer order to priority
  update source file examples to Sequencer/Clip
  remove ClipLauncher feature module
  make transformer order explicit
  add sequencer demo components
  add sequencer primitives and clip pipeline

## 1.3.1

### Patch Changes

- a5dc8e1: capture script at mount and add time signature support
  use wall-clock timeout for voice reset and safeRamp for parameters
  add Track AudioContext provider and registry reactivity
  implement DrumPadContext for child instrument registration
- Updated dependencies [a5dc8e1]
  - @heygrady/tone-core@0.1.0

## 1.3.0

### Minor Changes

- 005ec60: use createEffect in useOnBarChange for automatic callback
  pass channel props to Analyser and Meter constructors
  prevent AudioContext leak and correct Gain units
  use safeRamp for MetalSynth frequency and sync harmonicity
  use safeRamp for source component frequency/amplitude
  use safeRamp for all effect component Signal properties
  expand safeRamp type for Tone.js unit strings and TimeObject
  use safeRamp for DuoSynth and FMSynth reactive params
  add sync primitives to reduce instrument boilerplate
  use safeRamp across all audio components
  address code review findings for audio components
  add safeRamp and safeSet primitives

## 1.2.0

### Minor Changes

- ed8989a: replace polling with Tone.js event-driven patterns
  add CompositionRoot and Phase 03 integration tests
  add example scripts and composition barrel exports
  add ArrangementProvider for section tracking and macro sampling
  add SongProvider for song identity management
  add arrangement types and utilities for composition engine
  use bezier-easing for macro easing functions
  add macro types and utilities for composition engine

## 1.1.0

### Minor Changes

- 0ce7f03: add AudioRoot latencyHint prop
  add Transport bar/beat tracking with scheduleRepeat
  add DeviceChain mute with crossfade
  add DrumRack/DrumPad drum kit components
  add track-based instrument discovery for ClipLauncher
  add ReturnTrack shared effects bus component
  add sourceTrackId to Send for Remote Mode support
  add ChannelStrip headless mixer controller
  add DeviceChain container for instrument + effects
  add Studio root container component
  add StudioContext for session-level state management
  separate VoiceAllocator to devices, expand RoutingContext
  move routing to features/routing

## 1.0.0

### Major Changes

- 108bdb6: add Loop and Arpeggiator event components
  add creative & utility effects
  add modulation effects
  add drum synthesis components
  add essential synthesis components
  enhance AudioRegistry with type safety
  rename Sequencer to ClipLauncher
  audit and enforce primitive usage
  standardize MaybeAccessor pattern
  move analysis to tone/component/analysis
  remove deprecated backward compat exports
  migrate context and hooks to tone/
  migrate analysis and primitives to tone/ structure
  migrate sources and routing to tone/ structure
  migrate effects to tone/effect
  migrate instruments to tone/instrument/
  migrate core components to tone/core/

## 0.3.0

### Minor Changes

- c0ba34a: simplify barrel exports to use export \* pattern
  reorganize exports with clear sections
  implement sequencer integration with AudioRegistry
  rename VoicePool to VoiceAllocator
  remove RTK slice files from features
  add SolidJS context-based feature state management
  migrate source components to createSource
  migrate MonoNoiseSynth to Registry
  add explicit polyphonic flag to instruments
  add createSource primitive for source components
  update Track with RoutingContext and Registry
  update createInstrument with Registry integration
  update createAudioNode to use RoutingContext
  add RoutingContext for hierarchical mixing
  update exports for new context system
  update AudioRoot to compose new contexts
  add CoreContext and refactor TransportContext
  add registry control hooks
  add AudioRegistry for type-safe instrument control

## 0.2.0

### Minor Changes

- 499d51c: add sequencer feature for clip-based scheduling
  add generators feature for arpeggiators and patterns
  add routing components (Bus, Send, Track, VoicePool)
  add MonoNoiseSynth component and class

## 0.1.0

### Minor Changes

- 5ab6b5a: rename triggerNote to triggerAttackRelease and clean up types
  add analysis components
  add source components
  add effect components
  add instrument components and createInstrument primitive
  add core components and store helper
  add core hooks and primitives
  initialize package for SolidJS Tone.js components
