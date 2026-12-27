# @heygrady/tone-harmony

Music theory as plain functions: scales, chords, voicings, voice leading and chord progressions. It is private to this repository.

It makes no sound. It works with MIDI note numbers, where 60 is middle C.

## Installation

Use it from another package in this repository:

```json
"@heygrady/tone-harmony": "workspace:^"
```

## Usage

```ts
import {
  buildTriad,
  computePitchSpace,
  getScaleNotes,
  keyToPitchClass,
  noteNameToMidi,
  quantizeToScale,
  voiceLeadProgressionMidi,
} from '@heygrady/tone-harmony'

const a3 = noteNameToMidi('A3') // 57
getScaleNotes(a3, 'minor') // [57, 59, 60, 62, 64, 65, 67]
quantizeToScale(58, a3, 'minor') // the nearest note of the scale

// Move from chord to chord with small steps.
const chords = [
  buildTriad(57, 'minor'),
  buildTriad(53, 'major'),
  buildTriad(60, 'major'),
]
export const progression = voiceLeadProgressionMidi(chords)

// Which notes a melody can use over a chord.
export const notes = computePitchSpace(
  buildTriad(57, 'minor'),
  keyToPitchClass('A'),
  'aeolian',
  'minor',
  57,
  81
)
```

## API Overview

| Area | Main exports |
| --- | --- |
| Pitch | `noteNameToMidi`, `midiToNoteName`, `midiToPitchClass`, `transposeNote`, `INTERVALS` |
| Scales | `getScaleNotes`, `quantizeToScale`, `isInScale`, `getRelativeScale`, `SCALES` |
| Chords | `buildTriad`, `buildSeventh`, `buildAdd9Voicing`, `buildQuartalVoicing`, `dropTwo`, `invertUp`, `spreadVoicing`, `voicingsInRange` |
| Voice leading | `voiceLeadProgressionMidi`, `voiceLeadLoopMidi` (also back to the first chord), `applyVoiceLeadingMidi`, `voiceLeadingDistanceMidi` |
| Melody | `computePitchSpace`, `getPitchClassStability`, `applyPitchGravity`, `findNearestChordTone` |
| Progressions | `buildWeightedGraph`, `randomWalk`, `ChordMarkov`, `PhraseRegistry`, `selectPhrase` |
| Measuring harmony | `calculateTIV`, `tivDistance`, `calculateTension`, `calculateBrightness` |
| Bass | `findBestPedal`, `getRecommendedPedal`, `computePowerPedal` |

A TIV (tonal interval vector) is a point that stands for a chord. Chords that sound alike are close to each other.

## License

[MIT](../../LICENSE)
