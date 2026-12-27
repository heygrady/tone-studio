# Board

Open work, one row for each ticket. The details are in the ticket. The tracks are in [`tracks/`](tracks/).

**Now:** a whole song plays through the studio, from [the command](../packages/tone-analyst/README.md). Next is one component that plays it in a game, endlessly ([261226-studio-full-rig](tickets/open/261226-studio-full-rig.md) says where things stand). The design is in [docs/studio.md](../docs/studio.md).

**Running:** nothing.

**Waiting on the owner:** play the bass in the app ([261226-studio-one-sound](tickets/open/261226-studio-one-sound.md)); which of two recordings of a mix is better ([261225-studio-effect-inside-track](tickets/open/261225-studio-effect-inside-track.md)); two or three favourite songs for each style ([261226-music-first-style](tickets/open/261226-music-first-style.md)).

## audio

| Ticket | Summary |
| --- | --- |
| [261225-audio-first-release](tickets/open/261225-audio-first-release.md) | Publish `tone-core` 1.0.0 and `solid-tone` 2.0.0 |
| [261227-audio-engine-bugs-and-tempo-synced-fx](tickets/open/261227-audio-engine-bugs-and-tempo-synced-fx.md) | 1.0: Fix drum buffer leak, Distortion double-curve, clock sleep spin, and tempo-synced risers |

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
| [261227-studio-rack-mixer-polish](tickets/open/261227-studio-rack-mixer-polish.md) | 1.0: Lazy synth Chorus, PatchBay allNotesOff/tap, Mixer solo, and shared rightNow |
| [261227-studio-soundtrack-1-0-contract](tickets/open/261227-studio-soundtrack-1-0-contract.md) | 1.0: Clean Soundtrack contract, smooth cue slewing, and songSession parity |
| [261227-studio-analyst-true-peak-and-layers](tickets/open/261227-studio-analyst-true-peak-and-layers.md) | 1.0: True Peak dBTP, rig.layers validation, and scorecard columns |
| [261227-studio-audition-app-polish](tickets/open/261227-studio-audition-app-polish.md) | 1.0: Studio 4350 tron/dreamwave presets, stinger pads, and Export MIDI |

## music

| Ticket | Summary |
| --- | --- |
| [261226-music-song-sheet](tickets/open/261226-music-song-sheet.md) | 2. Sheets, patterns and composer, in a text format for people and agents. Built; waits for ears |
| [261226-music-agent-sessions](tickets/open/261226-music-agent-sessions.md) | 3. An agent makes music in several turns, with feedback |
| [261226-music-first-style](tickets/open/261226-music-first-style.md) | 4. The first style, up to a song of two minutes |
| [261226-music-endless](tickets/open/261226-music-endless.md) | 5. Endless music that flows between moods and styles. One style plays without end; more songs come next |
| [261226-music-in-hexagonoids](tickets/open/261226-music-in-hexagonoids.md) | 6. The soundtrack in Hexagonoids |
| [261227-music-section-roles-and-transition-fx](tickets/open/261227-music-section-roles-and-transition-fx.md) | 1.0: Typed Section.role, transitionTo riser FX, and interlock bass clearance |
| [261227-music-midi-export-and-chords-arp-expansion](tickets/open/261227-music-midi-export-and-chords-arp-expansion.md) | 1.0: Zero-dependency SMF MIDI exporter, Progression.role, and chords/arp expansion |
| [261227-music-hexagonoids-1-0-director](tickets/open/261227-music-hexagonoids-1-0-director.md) | 1.0: Hexagonoids music director consolidation and StingerPlayer deduplication |

## Parked

| Ticket | Comes back when |
| --- | --- |
| [261225-audio-web-audio-in-node](tickets/parked/261225-audio-web-audio-in-node.md) | `node-web-audio-api` has a version newer than 2.3.0 |
| [261225-music-parked-code](tickets/parked/261225-music-parked-code.md) | a ticket needs an idea from it |
| [261226-music-more-rhythm](tickets/parked/261226-music-more-rhythm.md) | a style needs swing, triplets or two notes at once |
