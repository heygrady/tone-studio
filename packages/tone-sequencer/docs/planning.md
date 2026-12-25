# How notes are planned

`tone-sequencer` plays notes on time. It asks each clip for its notes a few bars ahead, and books them with Tone.js. It does not mix, it does not invent notes, and it leaves music theory to `tone-rhythm`, `tone-midi` and `tone-math`.

| Word | Means |
| --- | --- |
| Position | Bar, beat and sixteenth, counted from 0, such as `4:2:0`. Notes use positions, never seconds |
| Window | A range of bars that a clip is asked for, now one bar |
| Write head | The bar that is planned next. It stays `bufferAhead` bars (4) ahead of the bar that plays |
| Generator | Gives the notes of a window |
| Transformer | Takes the notes of a clip and returns changed ones |
| Event store | Gives the notes of any range of bars. An app writes its own by implementing `EventStore` |

## From clip to sound

1. The `Sequencer` moves the write head one bar at a time, so that a long plan never blocks the page.
2. Generators follow the write head and emit notes. Transformers change them, lowest priority first.
3. The `Clip` sends the notes on with a window key, `<clip>:<first bar>:<last bar>`. A window that was already sent is ignored.
4. `useTrack` books every note on the transport, and remembers its ID by step and by window.
5. At its time, each note plays on every instrument that is listed under the track.

While stopped, the first bar is planned already, so playback starts at once.

## Changing notes while they play

| Call | Replaces | Use it for |
| --- | --- | --- |
| `invalidate()` | Everything after the current bar | Another scene or preset |
| `invalidateImmediate()` | Everything from the start of the current bar | Moving, adding or deleting a note |

`invalidateImmediate` starts at the bar and not at the current step. Events on the transport play again at every round of a loop, so old notes before the current step would come back.

`StoreGenerator` calls it by itself when `getTrackVersion` of the store changes.

## What must stay true

- **Every booked note can be taken back.** `QuickLRU` calls `onEviction` when it runs out of room, but not for `delete` or `clear`. Clear the notes first.
- **Tempo and time signature go through `TransportService`.** Writing to `Tone.getTransport()` leaves signals such as `bpm` out of date.
- **Only a change of tempo writes the tempo.** Other props must not cause a write.
- **One writer decides the tempo.** Writes are `bootstrap` (a starting value) or `arrangement` (a song that changes tempo). While an arrangement is active, `bootstrap` writes do nothing.
- **The write head is a plain variable.** The code moves it and reads it back at once, and a signal only shows its new value after a flush.
- **`EventStore.rebuild` takes `unknown`,** so that an app's own types stay in the app.
- **Do not import `tone-mixer`.** Ask for the track with `useTrackId`.

## Known problems

- The first beat of a new round of a loop can still play notes from before an edit. Tone.js plays it before it reports the new bar.
- When two clips have a note on the same step, only the first clip's window is remembered for that step.

Both are in [the ticket for a first release](../../../.devnotes/tickets/open/261225-studio-first-release.md).
