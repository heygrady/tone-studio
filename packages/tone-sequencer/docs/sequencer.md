# How the control room works

## One step ahead

The sequencer is called at every step, a sixteenth note. It looks in the clips for notes that start in this step, sends them, and sends the end of notes that are over. It plans nothing else.

So a change to a clip is heard at the next step. A deleted note cannot come back, because nothing was booked that would have to be taken out again.

A note may start or end between two steps, for swing and for playing that is not exact. It is booked for its place within the step, and that booking is taken back at a stop.

Tone.js calls a little before the time, so that the sound can start exactly on time. The message says when that is, in `at`.

## Every note ends

Whoever starts a note ends it. An instrument may rely on that.

- **The sequencer** remembers what sounds and at which step it ends. It ends all of it at a stop, at a pause and when the position jumps. A note never goes past the end of the round.
- **A stop arrives early.** Tone.js reports it before it runs the last steps that came ahead of it, so those are left out. Otherwise they would start notes that nobody ends.
- **The keyboard** ends all notes when the window loses the keyboard. It also does so when Command, Control or Alt goes down: macOS does not report a key that comes up while Command is held.
- **Nothing is sent before there is sound.** The browser starts audio a moment after the first click or key. The first key waits for it, and is left out if it is up by then. The clock waits as well. A note that starts before may never end: `watchAudio` in `tone-core` says why.
- **Octaves.** Each key ends the note that it began, also when the octave has changed since.
- **The same note twice.** A key and a clip may hold the same note. An instrument counts how often it was started, and ends with the last one.

`test/Sequencer.test.tsx` stops, starts, edits and changes the tempo at random, and then looks for a note without an end.

## Time

- **The clock is Tone.js's transport.** Only `Clock` writes to it.
- **Lengths are in steps, not seconds.** A held note keeps its place in the bar when the tempo changes.
- **A key does not wait.** Tone.js adds 0.1 seconds to its `now()`, for planning ahead. The keyboard uses `immediate()`.

## Clips

Clips of the same part play one after the other. All parts play together. The round is as long as the longest part.
