# @heygrady/tone-midi

MIDI values as types and plain functions: note numbers, names, frequencies, velocity curves and events. It is private to this repository.

It does not talk to MIDI devices, and it makes no sound. Music code uses MIDI numbers to say which note it means.

## Installation

Use it from another package in this repository:

```json
"@heygrady/tone-midi": "workspace:^"
```

## Usage

```ts
import {
  clampMidiVelocity,
  isValidMidiNote,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  transposeNote,
  velocityCurveExponential,
} from '@heygrady/tone-midi'

const middleC = noteNameToMidi('C4') // 60
midiToFrequency(middleC) // 261.63
midiToNoteName(transposeNote(middleC, 7)) // 'G4'

velocityCurveExponential(clampMidiVelocity(100)) // quieter, for more range

/** From a number that may be anything. */
export const nameOf = (value: unknown) =>
  isValidMidiNote(value) ? midiToNoteName(value) : undefined
```

A `MidiNote` is a number that TypeScript keeps apart from other numbers, and so are `MidiVelocity`, `MidiValue`, `MidiChannel` and `MidiController`. Get one from a function here: `clampMidiNote(value)` moves a number into range, and `isValidMidiNote(value)` checks it.

Middle C is `C4`, number 60. `A4` is 69 and 440 Hz.

## API Overview

| Area | Exports |
| --- | --- |
| Notes | `midiToFrequency`, `frequencyToMidi`, `frequencyToMidiWithCents`, `midiToNoteName`, `noteNameToMidi`, `parseNoteName`, `transposeNote`, `getPitchClass`, `getOctave` |
| Velocity | `velocityCurveLinear`, `velocityCurveExponential`, `velocityCurveLogarithmic`, `velocityCurveCustom`, `velocityTransform` |
| Checks | `isValidMidiNote`, `isValidMidiVelocity`, `isValidMidiValue`, `isValidMidiChannel`, `isValidMidiController`, `isValidNoteName`, `isValidPitchBend` |
| Into range | `clampMidiNote`, `clampMidiVelocity`, `clampMidiValue`, `clampMidiChannel`, `clampMidiController`, `clampPitchBend` |
| Constants | `MidiCC` (controller numbers), `NOTE_NAMES`, `FLAT_NOTE_NAMES`, `MIDDLE_C`, `A440_MIDI`, `DRUM_CHANNEL` and others |
| The studio | `Part` and `PARTS`, `Midi` (a note starts or ends), `Clip` and `ClipNote` (notes as data), `STEPS_PER_BAR`. [The studio](../../docs/studio.md) says who sends them |
| Types | the values above, `NoteName`, `MidiEventUnion` and each kind of event, `StepNote`, `ChannelConfig` |

## License

[MIT](../../LICENSE)
