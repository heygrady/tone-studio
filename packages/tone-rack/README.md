# @heygrady/tone-rack

The live room of [the studio](../../docs/studio.md): MIDI in, sound out, for SolidJS and Tone.js. It is private to this repository. To play single sounds from events, use [`@heygrady/solid-tone`](../solid-tone/README.md).

An instrument knows no chords, no songs, and not how loud it is in the mix.

## Usage

```tsx
import { Channel, Console, Master } from '@heygrady/tone-mixer'
import { Synth } from '@heygrady/tone-rack'
import { createPatchBay } from '@heygrady/tone-sequencer'

export function OneBass() {
  const patchBay = createPatchBay()

  return (
    <Console>
      <Master>
        <Channel name="bass">
          <Synth
            profile="rolling-saw"
            knobs={{ tone: 0.7 }}
            plug={(instrument) => patchBay.plug('bass', instrument)}
          />
        </Channel>
      </Master>
    </Console>
  )
}
```

Without SolidJS, `createSynth(profile)` makes the same instrument.

## The four knobs

They go from 0 to 1, and mean the same on every instrument.

| Knob | From | To | In the middle |
| --- | --- | --- | --- |
| `tone` | dark | bright | as the profile says |
| `decay` | short | long | as the profile says. Heard from the next note on |
| `color` | clean | rough, but not louder | |
| `space` | narrow | wide. The lows stay in the middle | |

## Profiles

A profile is an instrument as plain data. `@heygrady/tone-rack/profiles` has them without loading Tone.js.

| Profile | What it is |
| --- | --- |
| `gated-80s` | A drum machine: a round kick, and a snare and toms in a big room that is cut off |
| `rolling-saw` | Two saws that open and close with every note, over a sub. For the bass |
| `warm-pad` | Soft chords of three saws each, that open slowly |
| `glass-pluck` | Short and bright, for notes that run |
| `neon-lead` | Three saws that sing over everything, and slide |

All but the bass are first guesses, and nobody has judged them yet.

To add one, put it into `src/profiles` and into the list there. The tests listen to every profile in the list: whether its notes start and end, whether each knob does what the table says, and whether it is about as loud as the others.

## The synth

`createSynth(profile)`, or `<Synth>`. With one voice, the newest key wins. When it is let go, the one before sounds again if it is still held, without a new start. Notes that overlap slide. With more `voices` it plays chords.

Its waves run all the time, like in an analog synth, so a new note never cuts one off and does not click.

## The drum machine

`createDrumMachine(profile)`, or `<DrumMachine>`. It works each drum out as a sample when it is first hit, from sines, noise and metal, and plays that. A note has no end: a drum rings for as long as it does. A closed hat cuts an open one off. The numbers of the notes are `DRUM_NOTES` in [`tone-midi`](../tone-midi/README.md).

Its second output, `trigger`, goes from 0 to 1 and back with every kick. It is for the ducker of the console.

## Installation

```json
"dependencies": { "@heygrady/tone-rack": "workspace:^" }
```

## License

[MIT](../../LICENSE)
