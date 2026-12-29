# Board

Open work, one row for each ticket. The details are in the ticket. The tracks are in [`tracks/`](tracks/).

**Now:** a whole song plays through the studio, from [the command](../packages/tone-analyst/README.md). Next is one component that plays it in a game, endlessly ([261226-studio-full-rig](tickets/open/261226-studio-full-rig.md) says where things stand). The design is in [docs/studio.md](../docs/studio.md).

**Running:** nothing.

**Waiting on the owner:** play the bass in the app ([261226-studio-one-sound](tickets/open/261226-studio-one-sound.md)); which of two recordings of a mix is better ([261225-studio-effect-inside-track](tickets/open/261225-studio-effect-inside-track.md)); two or three favourite songs for each style ([261226-music-first-style](tickets/open/261226-music-first-style.md)).

## audio

| Ticket | Summary |
| --- | --- |
| [261225-audio-first-release](tickets/open/261225-audio-first-release.md) | Publish `tone-core` 1.0.0 and `solid-tone` 2.0.0 |

## studio

In the order in which they are done, together with the ones from music.

| Ticket | Summary |
| --- | --- |
| [261225-studio-effect-inside-track](tickets/open/261225-studio-effect-inside-track.md) | 1. Effects inside a `Track` are skipped. Fixed; the owner compares two recordings |
| [261226-studio-one-sound](tickets/open/261226-studio-one-sound.md) | 1. One sound all the way, from a key to the speakers and to a file. Built; the owner plays it |
| [261226-studio-tape-and-analyst](tickets/open/261226-studio-tape-and-analyst.md) | 2. Recordings and reports, so that an agent can check what it made. Works for one sound |
| [261226-studio-full-rig](tickets/open/261226-studio-full-rig.md) | 2. All instruments, balanced, on a fixed test loop. They all play; the balance is open |
| [261226-studio-editor-app](tickets/open/261226-studio-editor-app.md) | The app, which grows with each step |
| [261225-studio-first-release](tickets/open/261225-studio-first-release.md) | 6. Make the packages ready to publish |

## music

| Ticket | Summary |
| --- | --- |
| [261226-music-song-sheet](tickets/open/261226-music-song-sheet.md) | 2. Sheets, patterns and composer, in a text format for people and agents. Built; waits for ears |
| [261226-music-agent-sessions](tickets/open/261226-music-agent-sessions.md) | 3. An agent makes music in several turns, with feedback |
| [261226-music-first-style](tickets/open/261226-music-first-style.md) | 4. The first style, up to a song of two minutes |
| [261226-music-endless](tickets/open/261226-music-endless.md) | 5. Endless music that flows between moods and styles. One style plays without end; more songs come next |
| [261226-music-in-hexagonoids](tickets/open/261226-music-in-hexagonoids.md) | 6. The soundtrack in Hexagonoids |
| [261227-music-hexagonoids-1-0-director](tickets/open/261227-music-hexagonoids-1-0-director.md) | 1.0: Hexagonoids music director consolidation and StingerPlayer deduplication |

## Waves (QC & Musicality Roadmap)

| Wave | Ticket | Summary |
| --- | --- | --- |
| 1 | [261229-wave1-gain-staging-parity](tickets/open/261229-wave1-gain-staging-parity.md) | Fix `+11.13 dB` WASM mono bug, sub-mono bass, parallel FX compensation & 30-preset pockets |
| 1 | [261229-wave1-dj-transitions-dsp](tickets/open/261229-wave1-dj-transitions-dsp.md) | Rebalance rigs (`bass`/`arp`/`chords`), Camelot modal fix, `targetMoods()`, deferred voice retire |
| 2 | [261229-wave2-band-interaction-groove](tickets/open/261229-wave2-band-interaction-groove.md) | Cross-bar `BandContext`, unified swing, register arbiter & role-based motifs |
| 2 | [261229-wave2-record-producer-ear-candy](tickets/open/261229-wave2-record-producer-ear-candy.md) | Unified `CueSheet`, zero-churn `EarCandy` FX voice & split `fx-sub`/`fx-air` bus |
| 3 | [261229-wave3-adaptive-dsp-mixing](tickets/open/261229-wave3-adaptive-dsp-mixing.md) | Key-tracked `ConsoleEq`/HPF, K-weighted PI stem-rider & lead-sidechain unmasking |
| 3 | [261229-wave3-game-music-director](tickets/open/261229-wave3-game-music-director.md) | Stateful `createMusicDirector`, quantized console-routed stingers & `GameMixBus` |
| 4 | [261229-wave4-evolutionary-mix-calibration](tickets/open/261229-wave4-evolutionary-mix-calibration.md) | Offline `CMAES` rig/cast calibrator & frozen CPPN macro-expression surfaces |

## Round 1 & Round 2 Burn-Down (Completed on `feat/studio-next`)

| Lane | Ticket | Status | Summary |
| --- | --- | --- | --- |
| 1 | [261229-r1-lane1-macro-unity-catalog](tickets/closed/261229-r1-lane1-macro-unity-catalog.md) | Closed | `MacroModulationSpec`, unity `space` blend, `/127` drums, `InstrumentDescriptor`, `CORE_FM_DX` KLS |
| 2 | [261229-r1-lane2-band-context-styles](tickets/closed/261229-r1-lane2-band-context-styles.md) | Closed | `BandBarContext` + `NoteIntent`, `StyleDescriptor`, `SECTION_MOMENTS`, zero orphaned patterns, `RANGES.arp.high = 86` |
| 3 | [261229-r1-lane3-session-wiring-hexagonoids](tickets/closed/261229-r1-lane3-session-wiring-hexagonoids.md) | Closed | 4-tier moods, `<DjSoundtrack>` unification, `rig.layers` UI, `<GameMixBus>`, Song/Transition Phase 1 (`f836e26`) |
| Study | [261229-r1-feature-rollout-adoption-study](tickets/open/261229-r1-feature-rollout-adoption-study.md) | Active | Feature rollout & adoption tracker (`tone-analyst` offline parity + `scoreTransition` complete; 3 P1 items remain) |

## Multi-Genre & Pure-Synthesis Architecture Roadmap (Waves A–C)

| Wave | Ticket | Summary |
| --- | --- | --- |
| A | [261229-wave-a-pure-synth-cores-and-pedals](tickets/closed/261229-wave-a-pure-synth-cores-and-pedals.md) | Closed (`3987668`): Rust/WASM `plucked-string` & `drawbar-organ`, 10 pure-synth profiles, 6-pedal zero-churn Stompbox Board |
| B | [261229-wave-b-song-arrangement-cue-sheets](tickets/closed/261229-wave-b-song-arrangement-cue-sheets.md) | Closed (`fa7de23`): Variable-length `buildArrangement`, `ArrangementCueSheet`, smooth mood envelopes, phrase-native motifs |
| B | [261229-wave-b-genre-pack-v2-decoupling](tickets/closed/261229-wave-b-genre-pack-v2-decoupling.md) | Closed (`fa7de23`): `MeterSpec` (4/4, 6/8, 3/4, 5/4, 7/8), open `RoleGraph`, `MixProfile`/`MasterProfile`, `GenreManifest` |
| C | [261229-wave-c-dual-deck-dj-mixer](tickets/open/261229-wave-c-dual-deck-dj-mixer.md) | True Dual-Deck `DeckMixer` (offline `scoreTransition` landed; live dual-deck runtime open) |
| C | [261229-wave-c-genre2-disco-and-genre3-space-prog](tickets/closed/261229-wave-c-genre2-disco-and-genre3-space-prog.md) | Closed: Genre #2 Disco / French House & Genre #3 80s Pink Floyd / Space-Prog (100% pure synthesis, passing `yarn calibrate`) |

## Parked

| Ticket | Comes back when |
| --- | --- |
| [261225-audio-web-audio-in-node](tickets/parked/261225-audio-web-audio-in-node.md) | `node-web-audio-api` has a version newer than 2.3.0 |
| [261225-music-parked-code](tickets/parked/261225-music-parked-code.md) | a ticket needs an idea from it |
| [261226-music-more-rhythm](tickets/parked/261226-music-more-rhythm.md) | a style needs swing, triplets or two notes at once |
