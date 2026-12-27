# How a sound is played

`tone-core` owns everything between "play this now" and clean sound, so a caller only names a sound. This page explains the rules behind the code. The [README](../README.md) shows how to use it.

## The path of a hit

```text
play('shot')  →  sound board  →  SoundNode  →  VoicePool  →  one voice  →  its instruments
                 (by name)                     (which one)    (a Gain)

every SoundNode  →  SafeOutputNode (mute, limiter, ceiling)  →  speakers
```

| Word | Means |
| --- | --- |
| Sound | A named group of instruments that events play together (`SoundNode`) |
| Voice | One copy of a sound. Voices let hits overlap |
| Steal | Fade out a busy voice in 4 ms and play the new hit on it |
| Audible | Audio runs, is not muted, and the tab is visible |
| Control | What you can do to an instrument or a source without knowing its class (`InstrumentControl`, `SourceControl`) |

## Two entries

| Entry | Loads Tone.js | Holds |
| --- | --- | --- |
| `.` | No | `play`, `hold`, `release`, `registerPlayer`, `setAudible`, `AudioSession` |
| `./nodes` | Yes | The nodes and helpers that make the sound |

Event code loads the main entry with the page, long before audio may start. `test/entries.test.ts` checks the built files, so a stray import of Tone.js fails a test.

## What must stay true

- **Every hit is heard.** When voices run out, `VoicePool` steals a released one first, then the one that started longest ago. `Tone.PolySynth` drops notes, so `StealingPolySynth` replaces it.
- **A late sound is worse than none.** `play` does nothing while nothing can be heard. `hold` starts when it can.
- **Events never throw.** A sound that fails warns once in the console. A game loop would otherwise fill it.
- **Hits may tie, overlap or arrive out of order.** Tone.js throws when one source starts twice at the same time. The pool keeps a gap of 3 ms on each voice.
- **A hit booked for later does not block a voice now.** It waits in the pool until 0.1 seconds before its time.
- **Nothing jumps while it sounds.** `safeRamp` clears what was planned for a value before it ramps. Plain `rampTo` adds to the plan at every call, until audio crackles. A node that was just made is silent, so `withoutRamps` sets it at once.
- **The output cannot clip.** A limiter reacts too slowly for a sudden sound, so `createCeiling` comes after it and rounds off what is left. It adds no delay.
- **Who makes a node disposes it,** with `disposeNode`. `SoundNode` disposes its voices, not the instruments you added.

## Starting audio

Browsers allow sound only after a key press, a click or a touch. `AudioSession` waits for the first one, loads the sounds, and starts audio. The browser can refuse, or suspend audio later, for example during a phone call. So every gesture tries again until audio runs.

Call `connectSession` in the same go as you build the sounds, before audio runs. Tone.js replaces the signals of older nodes each time audio starts, and keeps the old ones, so every sound would become higher and louder with each interruption. `connectSession` lets that happen only once. It cannot undo what happened before it was called.

## Pitch

- Notes are names (`'C1'`) or numbers in Hz. A MIDI number is read as Hz: `24` is 24 Hz, not C1.
- Set the pitch of a drum with `fall`, in Hz. `MembraneSynth.octaves` means something else before Tone.js 15.3.5.
