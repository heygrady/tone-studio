# @heygrady/tone-sequencer

The control room of [the studio](../../docs/studio.md): notes at the right time, from clips and from a keyboard, for SolidJS and Tone.js. It is private to this repository. To play single sounds from events, use [`@heygrady/solid-tone`](../solid-tone/README.md).

It passes on MIDI, and it makes no sound.

## The boxes

- **`Clock`** sets the tempo, and starts and stops the time. There is one.
- **`Sequencer`** plays clips: sends each note when it starts, and again when it ends.
- **`createKeyboard`** sends the same from keys that a person presses. `useComputerKeys` lets the computer's keys play it.
- **`createPatchBay`** knows which part goes to which instrument.

## Usage

```tsx
import {
  Clock,
  createKeyboard,
  createPatchBay,
  Sequencer,
  useComputerKeys,
} from '@heygrady/tone-sequencer'

export function ControlRoom(props) {
  const patchBay = createPatchBay()
  // Anything with `play(midi)` can be plugged in.
  patchBay.plug('bass', props.bass)

  const keyboard = createKeyboard(patchBay, () => 'bass')
  // The A key plays C2.
  useComputerKeys(keyboard, () => 36)

  return (
    <>
      <Clock tempo={96} playing={props.playing} />
      <Sequencer
        to={patchBay}
        clips={[
          {
            part: 'bass',
            bars: 1,
            notes: [{ step: 0, length: 2, note: 40, loudness: 100 }],
          },
        ]}
      />
    </>
  )
}
```

A clip is plain data. The types `Midi`, `Clip` and `Part` are in [`tone-midi`](../tone-midi/README.md). [How it works](docs/sequencer.md) has the rules behind it.

## Installation

```json
"dependencies": { "@heygrady/tone-sequencer": "workspace:^" }
```

## License

[MIT](../../LICENSE)
